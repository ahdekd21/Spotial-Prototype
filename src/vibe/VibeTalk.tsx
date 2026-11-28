import { useEffect, useRef, useState } from 'react';
import closeIcon from './assets/close.svg';
import orbGlow from './assets/orb-glow.svg';
import orbGlyph from './assets/orb-glyph.svg';
import orbRing from './assets/orb-ring.svg';
import retryIcon from './assets/retry.svg';
import data from '../data/olivia.json';
import { Glow } from './Glow';
import { querySpans } from './chips';
import { highlightSpans, matchUtterance, rankCandidates } from './match';
import { getSpeechRecognition, type SpeechRecognitionLike } from './speech';
import { Transcript } from './Transcript';
import type { GuideQuery, MatchResult, VibeContext } from './types';
import './VibeTalk.css';

type Status = 'idle' | 'listening' | 'transcribing' | 'matched' | 'clarify';
type Matched = Extract<MatchResult, { status: 'matched' }>;

type Props = {
  context: VibeContext;
  candidates: GuideQuery[];
  onMatch: (result: Matched) => void;
  // 닫기를 누르거나, 새 질문을 시작해 직전 매칭 결과를 버릴 때 호출한다.
  onCancel: () => void;
};

const SILENCE_MS = 2000; // 말이 멈춘 뒤 인식을 끝내기까지
const NO_RESPONSE_MS = 10000; // 인식기가 아무 반응이 없을 때(홈 화면 앱 모드 등)
const STOP_GRACE_MS = 2000; // stop() 뒤에 onend가 오지 않을 때
const MATCH_DELAY_MS = 1200; // 타이핑과 필을 보여준 뒤 영어 질의로 바꾸기까지

function errorNotice(reason: string) {
  if (reason === 'no-speech') return "I didn't catch that. Tap the button to try again, or type.";
  if (reason === 'not-allowed') return 'Microphone access is off. Type your question instead.';
  return "Voice input isn't available. Type your question instead.";
}

type Session = { recognition: SpeechRecognitionLike; transcript: string; stopping: boolean };

export function VibeTalk({ context, candidates, onMatch, onCancel }: Props) {
  const [status, setStatus] = useState<Status>('idle');
  const [spoken, setSpoken] = useState('');
  const [matched, setMatched] = useState<Matched | null>(null);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [suggestions, setSuggestions] = useState<GuideQuery[]>([]);
  const [round, setRound] = useState(0); // 새 질문마다 타이핑을 처음부터
  const timer = useRef<number | undefined>(undefined);
  const session = useRef<Session | null>(null);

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

  // 진행 중인 것을 멈추고 직전 결과를 지운다.
  const reset = () => {
    closeSession();
    if (matched) onCancel();
    setStatus('idle');
    setSpoken('');
    setMatched(null);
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

  const accept = (result: Matched) => {
    setSuggestions([]);
    setMatched(result);
    setStatus('matched');
    onMatch(result);
  };

  const resolve = (transcript: string) => {
    setStatus('transcribing');
    setSpoken(transcript);
    schedule(() => {
      const result = matchUtterance({ transcript, context, candidates });
      if (result.status === 'matched') return accept(result);

      const ranked = rankCandidates(transcript, candidates).filter((entry) => entry.score > 0);
      console.warn('[vibe] match_failure', {
        transcript,
        ranked: ranked.slice(0, 3).map((entry) => ({ id: entry.candidate.id, score: entry.score })),
      });
      setSuggestions(ranked.slice(0, 3).map((entry) => entry.candidate));
      setStatus('clarify');
    }, MATCH_DELAY_MS);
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
    if (!current) return;
    current.stopping = true;
    setStatus('transcribing');
    schedule(finishListening, STOP_GRACE_MS);
    current.recognition.stop();
  };

  // iOS Safari는 사용자 탭 안에서 동기로 start()를 불러야 한다.
  const startListening = () => {
    reset();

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
    resolve(transcript);
  };

  const close = () => {
    reset();
    setDraft('');
    onCancel();
  };

  // 음성이 안 되는 환경에서는 처음부터, 그 밖에는 실패한 뒤에 입력칸을 연다.
  const showField = status === 'idle' && (notice !== '' || !getSpeechRecognition());

  return (
    <div className="vt" data-status={status}>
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

      {status === 'idle' && !spoken && (
        <p className="vt-greeting" role="status">
          {notice || `Hey ${data.persona.name}, What are you looking for today?`}
        </p>
      )}

      <div className="vt-body">
        {matched ? (
          <Transcript
            key={`query-${round}`}
            text={matched.query_en}
            spans={querySpans(matched.cardId, matched.query_en)}
          />
        ) : (
          spoken && <Transcript key={`spoken-${round}`} text={spoken} spans={highlightSpans(spoken, candidates)} />
        )}

        {status === 'clarify' && (
          <div className="vt-clarify">
            <p>{suggestions.length ? 'Which one did you mean?' : 'Try asking another way.'}</p>
            {suggestions.map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                onClick={() => {
                  setRound((value) => value + 1);
                  accept({ status: 'matched', cardId: candidate.id, keywords: [], query_en: candidate.en });
                }}
              >
                {candidate.en}
              </button>
            ))}
          </div>
        )}

        {showField && (
          <input
            className="vt-field"
            value={draft}
            placeholder="Ask Spotial anything..."
            aria-label="Ask Spotial anything"
            enterKeyHint="send"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              // 한글 조합 중의 Enter는 글자 확정이므로 보내지 않는다.
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) submitDraft();
            }}
          />
        )}
      </div>

      <button
        type="button"
        className="vt-orb"
        aria-label={status === 'listening' ? 'Stop listening' : 'Start voice input'}
        disabled={status === 'transcribing'}
        onClick={status === 'listening' ? stopListening : startListening}
      >
        <img className="vt-orb-glow" src={orbGlow} alt="" />
        <img className="vt-orb-ring" src={orbRing} alt="" />
        <span className="vt-orb-core">
          <img src={orbGlyph} alt="" />
        </span>
      </button>
    </div>
  );
}
