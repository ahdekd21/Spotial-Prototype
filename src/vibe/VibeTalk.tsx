import { useEffect, useRef, useState, type CSSProperties } from 'react';
import closeIcon from './assets/close.svg';
import retryIcon from './assets/retry.svg';
import labelIcon from './assets/spot-label.svg';
import data from '../data/olivia.json';
import { querySpans } from './chips';
import { Controls, type ControlsLayout } from './Controls';
import { FocusSweep } from './FocusSweep';
import { Glow } from './Glow';
import { matchUtterance, rankCandidates } from './match';
import { noiseImage } from './noise';
import { getSpeechRecognition, type SpeechRecognitionLike } from './speech';
import { QueryText, queryFocusMs, SpokenText } from './Transcript';
import type { GuideQuery, MatchResult, VibeContext } from './types';
import './VibeTalk.css';

type Status = 'intro' | 'idle' | 'listening' | 'thinking' | 'spotializing' | 'clarify';
type Matched = Extract<MatchResult, { status: 'matched' }>;

type Props = {
  context: VibeContext;
  candidates: GuideQuery[];
  onMatch: (result: Matched) => void;
  // 닫기를 누르거나, 새 질문을 시작해 직전 매칭 결과를 버릴 때 호출한다.
  onCancel: () => void;
};

const INTRO_INPUT_MS = 1900; // 인트로에서 입력창이 로고에서 밀려 나오는 시점
const INTRO_MS = 2600;
const SILENCE_MS = 1500; // 말이 멈춘 뒤 인식을 끝내기까지
const NO_RESPONSE_MS = 10000; // 인식기가 아무 반응이 없을 때(홈 화면 앱 모드 등)
const STOP_GRACE_MS = 2000; // stop() 뒤에 onend가 오지 않을 때
const THINKING_MS = 1200; // 매칭이 바로 끝나도 생각 중 화면은 이만큼 보여 준다
const LEAVE_MS = 300; // 원문이 흐려지며 사라지는 시간
const FIRST_CHIP_MS = 300; // 영어 문장이 선명해진 뒤 첫 칩까지
const CHIP_INTERVAL_MS = 140;
const HANDOFF_MS = 1500; // 마지막 칩 뒤 결과를 넘기기까지

// 못 알아들었을 때 비슷한 후보가 모자라면 채우는 예시 질문(사양 12장 순서).
const EXAMPLE_IDS = ['gq_01', 'gq_02', 'gq_05'];

const NOISE = { '--vt-noise': noiseImage() } as CSSProperties;

const NOT_HEARD = "I didn't hear anything. Tap the mic or type.";
const NOT_UNDERSTOOD = "I didn't catch that. Try again, or type.";

function errorNotice(reason: string) {
  if (reason === 'no-speech' || reason === 'timeout') return NOT_HEARD;
  if (reason === 'not-allowed') return 'Microphone access is off. Type your question instead.';
  return "Voice input isn't available. Type your question instead.";
}

type Session = { recognition: SpeechRecognitionLike; transcript: string; stopping: boolean };

export function VibeTalk({ context, candidates, onMatch, onCancel }: Props) {
  const [status, setStatus] = useState<Status>('intro');
  const [introInput, setIntroInput] = useState(false);
  const [introRun, setIntroRun] = useState(0); // X를 누를 때마다 인트로를 처음부터
  const [spoken, setSpoken] = useState('');
  const [matched, setMatched] = useState<Matched | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [chips, setChips] = useState(0);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [suggestions, setSuggestions] = useState<GuideQuery[]>([]);
  const [round, setRound] = useState(0); // 새 질문마다 글자 모션을 처음부터
  const timer = useRef<number | undefined>(undefined);
  const session = useRef<Session | null>(null);
  const input = useRef<HTMLInputElement | null>(null);

  // 타이머는 한 번에 하나만 필요하다: 새로 걸면 이전 것은 무효.
  const schedule = (run: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(run, ms);
  };

  // session을 먼저 비워서, abort 뒤에 늦게 오는 이벤트가 무시되게 한다.
  const closeSession = () => {
    window.clearTimeout(timer.current);
    const current = session.current;
    session.current = null;
    current?.recognition.abort();
  };

  useEffect(() => closeSession, []);

  // 인트로는 화면을 처음 열 때와 X를 누를 때. 도중에 마이크를 누르면 바로 듣기로 넘어간다.
  useEffect(() => {
    if (status !== 'intro') return;
    const field = window.setTimeout(() => setIntroInput(true), INTRO_INPUT_MS);
    const end = window.setTimeout(() => setStatus('idle'), INTRO_MS);
    return () => {
      window.clearTimeout(field);
      window.clearTimeout(end);
    };
  }, [status, introRun]);

  // 실패한 뒤에는 바로 입력할 수 있게 한다(아이폰은 키보드까지는 안 올라올 수 있다).
  useEffect(() => {
    if (notice) input.current?.focus({ preventScroll: true });
  }, [notice]);

  // 진행 중인 것을 멈추고 직전 결과를 지운다.
  const reset = () => {
    closeSession();
    if (matched) onCancel();
    setStatus('idle');
    setSpoken('');
    setMatched(null);
    setLeaving(false);
    setChips(0);
    setNotice('');
    setSuggestions([]);
    setRound((value) => value + 1);
  };

  const failTranscription = (reason: string) => {
    closeSession();
    console.warn('[vibe] transcription_error', {
      reason,
      secureContext: window.isSecureContext,
      standalone: window.matchMedia('(display-mode: standalone)').matches,
    });
    setStatus('idle');
    setSpoken('');
    setNotice(errorNotice(reason));
  };

  // 영어 질의를 선명하게 만든 뒤 칩을 하나씩 만들고, 마지막에 결과를 넘긴다.
  const spotialize = (result: Matched) => {
    setSpoken('');
    setSuggestions([]);
    setNotice('');
    setLeaving(false);
    setChips(0);
    setMatched(result);
    setStatus('spotializing');

    const total = querySpans(result.cardId, result.query_en).length;
    const showChip = (count: number) => {
      setChips(count);
      if (count < total) schedule(() => showChip(count + 1), CHIP_INTERVAL_MS);
      else schedule(() => onMatch(result), HANDOFF_MS);
    };
    schedule(() => showChip(1), queryFocusMs(result.query_en) + FIRST_CHIP_MS);
  };

  const resolve = (transcript: string) => {
    const result = matchUtterance({ transcript, context, candidates });
    setStatus('thinking');
    setSpoken(transcript);

    schedule(() => {
      if (result.status === 'matched') {
        setLeaving(true);
        return schedule(() => spotialize(result), LEAVE_MS);
      }
      const ranked = rankCandidates(transcript, candidates).filter((entry) => entry.score > 0);
      console.warn('[vibe] match_failure', {
        transcript,
        ranked: ranked.slice(0, 3).map((entry) => ({ id: entry.candidate.id, score: entry.score })),
      });
      const examples = candidates.filter((candidate) => EXAMPLE_IDS.includes(candidate.id));
      const picks = new Set([...ranked.map((entry) => entry.candidate), ...examples]);
      setSuggestions([...picks].slice(0, 3));
      setSpoken('');
      setNotice(NOT_UNDERSTOOD);
      setStatus('clarify');
    }, THINKING_MS);
  };

  const finishListening = () => {
    const current = session.current;
    if (!current) return;
    const transcript = current.transcript.trim();
    if (!transcript) return failTranscription('no-speech');
    closeSession();
    resolve(transcript);
  };

  const stopListening = () => {
    const current = session.current;
    if (!current || current.stopping) return;
    current.stopping = true;
    schedule(finishListening, STOP_GRACE_MS);
    current.recognition.stop();
  };

  // iOS Safari는 사용자 탭 안에서 동기로 start()를 불러야 한다.
  const startListening = () => {
    reset();
    input.current?.blur();

    const Recognition = getSpeechRecognition();
    if (!Recognition) return failTranscription('unsupported');

    const recognition = new Recognition();
    recognition.lang = 'ko-KR';
    recognition.interimResults = true;
    // 문장 중간에 잠깐 쉬어도 이어서 듣고, 끝은 SILENCE_MS로 판단한다.
    recognition.continuous = true;

    const current: Session = { recognition, transcript: '', stopping: false };
    const isCurrent = () => session.current === current;
    const waitForResponse = () => {
      if (isCurrent() && !current.transcript && !current.stopping) {
        schedule(() => failTranscription('timeout'), NO_RESPONSE_MS);
      }
    };

    recognition.onstart = waitForResponse;
    recognition.onaudiostart = waitForResponse;
    recognition.onresult = (event) => {
      if (!isCurrent()) return;
      current.transcript = Array.from(event.results, (result) => result[0].transcript).join('');
      setSpoken(current.transcript.trimStart());
      if (!current.stopping) schedule(stopListening, SILENCE_MS);
    };
    recognition.onerror = ({ error }) => {
      if (!isCurrent()) return;
      if (current.transcript.trim() || current.stopping) finishListening();
      else failTranscription(error);
    };
    recognition.onend = () => {
      if (isCurrent()) finishListening();
    };

    session.current = current;
    setStatus('listening');
    waitForResponse();
    try {
      recognition.start();
    } catch (error) {
      failTranscription(error instanceof Error ? error.name : 'start-failed');
    }
  };

  const submitDraft = () => {
    const transcript = draft.trim();
    if (!transcript) return;
    reset();
    setDraft('');
    input.current?.blur();
    resolve(transcript);
  };

  const close = () => {
    reset();
    setDraft('');
    input.current?.blur();
    setIntroInput(false);
    setIntroRun((value) => value + 1);
    setStatus('intro');
    onCancel();
  };

  const solo = status === 'listening' || (status === 'intro' && !introInput);
  const layout: ControlsLayout = solo ? 'solo' : status === 'thinking' ? 'triple' : 'split';
  const label = status === 'thinking' ? 'Spotial is thinking' : status === 'spotializing' ? 'Spotializing' : '';

  return (
    <div className="vt" data-status={status} style={NOISE}>
      <Glow speech={status === 'listening' ? spoken : ''} />
      <div className="vt-blur" />

      <header className="vt-header">
        <button type="button" className="vt-close" aria-label="Close" onClick={close}>
          <img src={closeIcon} alt="" />
        </button>
        <h1>Spotial AI</h1>
        <button type="button" className="vt-retry" aria-label="Start over" onClick={startListening}>
          <img src={retryIcon} alt="" />
        </button>
      </header>

      {/* intro와 idle이 같은 요소를 써야 모션이 끝난 글자가 그대로 남는다. */}
      {(status === 'intro' || status === 'idle') && !notice && (
        <p key={`greeting-${introRun}`} className={status === 'intro' ? 'vt-greeting vt-greeting-intro' : 'vt-greeting'}>
          <FocusSweep text={`Hey ${data.persona.name},`} delay={300} duration={1400} />{' '}
          <FocusSweep text="what are" delay={1000} duration={1300} />
          <br />
          <FocusSweep text="you looking for today?" delay={1100} duration={1300} />
        </p>
      )}

      {notice && (
        <div className="vt-notice" role="status">
          <p>{notice}</p>
          {suggestions.map((candidate) => (
            <button
              key={candidate.id}
              type="button"
              onClick={() => {
                reset();
                spotialize({ status: 'matched', cardId: candidate.id, keywords: [], query_en: candidate.en });
              }}
            >
              {candidate.en}
            </button>
          ))}
        </div>
      )}

      <div className="vt-body">
        {matched ? (
          <QueryText
            key={`query-${round}`}
            text={matched.query_en}
            spans={querySpans(matched.cardId, matched.query_en)}
            chips={chips}
          />
        ) : (
          spoken && <SpokenText key={`spoken-${round}`} text={spoken} leaving={leaving} />
        )}
      </div>

      {label && (
        <p className="vt-label" key={label} role="status">
          <img src={labelIcon} alt="" />
          <span>{label}</span>
        </p>
      )}

      {/* key가 바뀌면 로고가 가운데에서 다시 나타난다. */}
      <Controls
        key={`controls-${introRun}`}
        layout={layout}
        hidden={status === 'spotializing'}
        listening={status === 'listening'}
        inputRef={input}
        draft={draft}
        onDraft={setDraft}
        onSubmit={submitDraft}
        onPause={reset}
        onMic={status === 'listening' ? stopListening : startListening}
      />
    </div>
  );
}
