import { useEffect, useRef, useState, type CSSProperties } from 'react';
import closeIcon from './assets/close.svg';
import retryIcon from './assets/retry.svg';
import labelIcon from './assets/spot-label.svg';
import data from '../data/olivia.json';
import { querySpans } from './chips';
import { Controls, type ControlsLayout } from './Controls';
import { Glow } from './Glow';
import { Floor } from './Floor';
import { Greeting } from './Greeting';
import { introTiming } from './greetingTiming';
import { LONG_QUERIES } from './longQueries';
import { matchUtterance, rankCandidates } from './match';
import { Notice } from './Notice';
import { noiseImage } from './noise';
import { getSpeechRecognition, type SpeechRecognitionLike } from './speech';
import { RiseText } from './Rise';
import { QueryText, SpokenText } from './Transcript';
import { queryStep, riseSettleMs } from './typeMotion';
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

const INTRO = introTiming(data.persona.name);
const SILENCE_MS = 1500; // 말이 멈춘 뒤 인식을 끝내기까지
const NO_RESPONSE_MS = 10000; // 인식기가 아무 반응이 없을 때(홈 화면 앱 모드 등)
const STOP_GRACE_MS = 2000; // stop() 뒤에 onend가 오지 않을 때
const THINKING_MS = 1200; // 매칭이 바로 끝나도 생각 중 화면은 이만큼 보여 준다
const LEAVE_MS = 300; // 원문이 흐려지며 사라지는 시간
const FIRST_CHIP_MS = 300; // 영어 문장이 자리 잡은 뒤 첫 칩까지
const CHIP_INTERVAL_MS = 140;
const SETTLE_MS = 800; // 마지막 칩 뒤 칩만 남기 시작하기까지
const HANDOFF_MS = 3200; // 마지막 칩 뒤 결과를 넘기기까지

// CSS에서 쓰는 값: 칩의 입자 질감과 인트로에서 로고가 뜨는 때.
const STYLE = {
  '--vt-noise': noiseImage(),
  '--logo-delay': `${INTRO.logoAt}ms`,
  '--logo-duration': `${INTRO.logoMs}ms`,
} as CSSProperties;

const NOT_HEARD = "I didn't hear anything. Tap the mic or type.";
const NOT_UNDERSTOOD = "I didn't catch that. Try one of these or type.";
const EXAMPLE_IDS = ['gq_01', 'gq_02', 'gq_04'];

const IS_IOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

function errorNotice(reason: string) {
  if (reason === 'no-speech' || reason === 'timeout') return NOT_HEARD;
  if (reason === 'insecure') return 'Voice input requires HTTPS. Type your question instead.';
  if (reason === 'not-allowed') return 'Microphone access is off. Type your question instead.';
  if (reason === 'audio-capture') return 'No microphone found. Type your question instead.';
  if (reason === 'network') return "Voice input can't connect right now. Type your question instead.";
  if (reason === 'unsupported') return "Microphone recording isn't supported here. Type your question instead.";
  return "Voice input isn't available. Type your question instead.";
}

// 전사 오류를 가를 때 쓴다: 마이크가 어디까지 받았는지.
type Heard = 'nothing' | 'audio' | 'sound' | 'speech';
type Session = { recognition: SpeechRecognitionLike; transcript: string; stopping: boolean; heard: Heard };
type AudioRecorderSession = { recorder: MediaRecorder; stream: MediaStream; chunks: Blob[]; cancelled: boolean };

const COMPACT_SAVES = data.saves.map((s) => ({
  id: s.id,
  title: s.title,
  kind: s.kind,
  sourceApp: s.sourceApp,
  body: (s.body || '').slice(0, 140),
  quote: (s.quote || '').slice(0, 100),
  intents: s.intents || [],
}));

const COMPACT_SPOTLIGHTS = data.spotlights.map((sp) => ({
  id: sp.id,
  title: sp.title,
  intents: sp.intents,
  saveIds: sp.saveIds,
}));

function fallbackTranslateKoToEn(ko: string): { en: string; phrases: string[]; cardId: string } | null {
  const q = ko.trim().toLowerCase();
  if (/배고|음식|맛집|피자|식당|저녁|먹|hungry|food|pizza|dinner|eat/.test(q)) {
    return { en: "I'm hungry — what food spots are nearby?", phrases: ['food spots', 'nearby'], cardId: 'gq_01' };
  }
  if (/유튜브|영상|브런치|youtube|video|brunch/.test(q)) {
    return { en: 'Is the YouTube brunch spot worth visiting tomorrow?', phrases: ['YouTube brunch', 'tomorrow'], cardId: 'gq_02' };
  }
  if (/오늘|갔던|방문|노을|선셋|사진|하버|today|visited|sunset|harbour/.test(q)) {
    return { en: 'Where were the harbour spots I visited today?', phrases: ['harbour spots', 'today'], cardId: 'gq_04' };
  }
  if (/특별|일정|예약|호텔|체크인|비행|schedule|booking|hotel/.test(q)) {
    return { en: 'Any special bookings or plans for tomorrow?', phrases: ['special bookings', 'tomorrow'], cardId: 'gq_08' };
  }
  if (/본다이|바다|해변|산책|bondi|beach|walk/.test(q)) {
    return { en: 'Show my Bondi coastal walk plan for tomorrow.', phrases: ['Bondi coastal walk', 'tomorrow'], cardId: 'gq_02' };
  }
  if (/조던|친구|문자|jordan|message/.test(q)) {
    return { en: "What spots did Jordan recommend in Messages?", phrases: ['Jordan', 'Messages'], cardId: 'gq_05' };
  }
  if (/준비물|쇼핑|선크림|사야|체크|pack|kit|buy/.test(q)) {
    return { en: 'What items do I still need to pack for tomorrow?', phrases: ['need to pack', 'tomorrow'], cardId: 'gq_07' };
  }
  if (!/[가-힣]/.test(ko) && /[a-zA-Z]/.test(ko)) {
    return { en: ko.trim(), phrases: [], cardId: 'gq_02' };
  }
  return null;
}

async function callGeminiCurate(payload: { history?: string[]; audioBase64?: string; audioMimeType?: string }) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 11000);
  try {
    const res = await fetch('/api/curate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        entryKey: 'maps',
        entryContext: data.entryContexts.maps,
        history: payload.history || [],
        audioBase64: payload.audioBase64,
        audioMimeType: payload.audioMimeType,
        saves: COMPACT_SAVES,
        existingSpotlights: COMPACT_SPOTLIGHTS,
      }),
    });
    window.clearTimeout(timeout);
    if (!res.ok) return null;
    return (await res.json()) as {
      transcriptKo?: string;
      translatedQueryEn?: string;
      highlightPhrases?: string[];
      bundles?: unknown[];
    };
  } catch {
    window.clearTimeout(timeout);
    return null;
  }
}

export function VibeTalk({ context, candidates, onMatch, onCancel }: Props) {
  const [status, setStatus] = useState<Status>('intro');
  const [introInput, setIntroInput] = useState(false);
  const [introRun, setIntroRun] = useState(0); // X를 누를 때마다 인트로를 처음부터
  const [spoken, setSpoken] = useState('');
  const [matched, setMatched] = useState<Matched | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [chips, setChips] = useState(0);
  const [settled, setSettled] = useState(false); // 칩만 남은 상태
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [suggestions, setSuggestions] = useState<GuideQuery[]>([]);
  const [round, setRound] = useState(0); // 새 질문마다 글자 모션을 처음부터
  const timer = useRef<number | undefined>(undefined);
  const session = useRef<Session | null>(null);
  const audioSession = useRef<AudioRecorderSession | null>(null);
  const resolveToken = useRef(0);
  const input = useRef<HTMLInputElement | null>(null);
  const handedOff = useRef(false); // 결과를 onMatch로 넘겼는지

  // 타이머는 한 번에 하나만 필요하다: 새로 걸면 이전 것은 무효.
  const schedule = (run: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(run, ms);
  };

  // session을 먼저 비워서, abort 뒤에 늦게 오는 이벤트가 무시되게 한다.
  const closeSession = () => {
    window.clearTimeout(timer.current);
    resolveToken.current += 1;
    const current = session.current;
    session.current = null;
    current?.recognition.abort();
    const rec = audioSession.current;
    audioSession.current = null;
    if (rec) {
      rec.cancelled = true;
      try {
        if (rec.recorder.state !== 'inactive') rec.recorder.stop();
      } catch {
        // ignore
      }
      rec.stream.getTracks().forEach((t) => t.stop());
    }
  };

  useEffect(() => closeSession, []);

  // 인트로는 화면을 처음 열 때와 X를 누를 때. 도중에 마이크를 누르면 바로 듣기로 넘어간다.
  useEffect(() => {
    if (status !== 'intro') return;
    const field = window.setTimeout(() => setIntroInput(true), INTRO.inputAt);
    const end = window.setTimeout(() => setStatus('idle'), INTRO.end);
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
    // 넘긴 결과가 있을 때만 버렸다고 알린다. 넘기기 전에 다시 물으면 부모는 알 것이 없다.
    if (handedOff.current) onCancel();
    handedOff.current = false;
    setStatus('idle');
    setSpoken('');
    setMatched(null);
    setLeaving(false);
    setChips(0);
    setSettled(false);
    setNotice('');
    setSuggestions([]);
    setRound((value) => value + 1);
  };

  const failTranscription = (reason: string) => {
    const heard = session.current?.heard ?? 'nothing';
    closeSession();
    console.warn('[vibe] transcription_error', {
      reason,
      heard,
      secureContext: window.isSecureContext,
      standalone: window.matchMedia('(display-mode: standalone)').matches,
    });
    setStatus('idle');
    setSpoken('');
    setNotice(errorNotice(reason));
  };

  // 영어 질의를 올려 보여 준 뒤 칩을 하나씩 만들고, 칩만 남긴 다음 결과를 넘긴다.
  // text는 화면에 올릴 문장. 넘기는 결과는 바꾸지 않는다.
  const spotialize = (result: Matched, text = result.query_en) => {
    setSpoken('');
    setSuggestions([]);
    setNotice('');
    setLeaving(false);
    setChips(0);
    setSettled(false);
    setMatched({ ...result, query_en: text });
    setStatus('spotializing');

    const total = querySpans(result.cardId, text, result.highlightPhrases).length;
    const showChip = (count: number) => {
      setChips(count);
      if (count < total) schedule(() => showChip(count + 1), CHIP_INTERVAL_MS);
      else {
        schedule(() => {
          setSettled(true);
          schedule(() => {
            handedOff.current = true;
            onMatch(result);
          }, HANDOFF_MS - SETTLE_MS);
        }, SETTLE_MS);
      }
    };
    schedule(() => showChip(1), riseSettleMs(text, queryStep(text)) + FIRST_CHIP_MS);
  };

  // 기존 한글 전사 → 영어 번역(spotializing) 플로우를 100% 유지하면서,
  // 하드코딩 사전(match.ts)에 없는 모든 자유 발화("배고파." 등)도 Gemini(/api/curate)로 실시간 번역·큐레이션!
  const resolve = (transcript: string, preloaded?: { translatedQueryEn?: string; highlightPhrases?: string[]; bundles?: unknown[] }) => {
    const token = ++resolveToken.current;
    const localMatch = matchUtterance({ transcript, context, candidates });
    setStatus('thinking');
    setSpoken(transcript);

    const run = async () => {
      const minWait = new Promise((r) => window.setTimeout(r, THINKING_MS));
      const apiPromise = preloaded ? Promise.resolve(preloaded) : callGeminiCurate({ history: [transcript] });
      const [apiRes] = await Promise.all([apiPromise, minWait]);
      if (resolveToken.current !== token) return;

      const fb = fallbackTranslateKoToEn(transcript);
      const hasGeminiEn = Boolean(apiRes?.translatedQueryEn && apiRes.translatedQueryEn.trim());
      if (!hasGeminiEn && localMatch.status !== 'matched' && !fb) {
        const ranked = rankCandidates(transcript, candidates).filter((entry) => entry.score > 0);
        const examples = candidates.filter((candidate) => EXAMPLE_IDS.includes(candidate.id));
        const picks = new Set([...ranked.map((entry) => entry.candidate), ...examples]);
        setSuggestions([...picks].slice(0, 3));
        setSpoken('');
        setNotice(NOT_UNDERSTOOD);
        setStatus('clarify');
        return;
      }

      const queryEn = hasGeminiEn
        ? apiRes!.translatedQueryEn!.trim()
        : localMatch.status === 'matched'
          ? localMatch.query_en
          : fb!.en;
      const highlightPhrases =
        hasGeminiEn && Array.isArray(apiRes?.highlightPhrases) && apiRes.highlightPhrases.length
          ? apiRes.highlightPhrases
          : localMatch.status === 'matched'
            ? undefined
            : fb?.phrases.length
              ? fb.phrases
              : undefined;
      const cardId = localMatch.status === 'matched' ? localMatch.cardId : fb?.cardId || 'gq_02';
      const result: Matched = {
        status: 'matched',
        cardId,
        keywords: localMatch.keywords,
        query_en: queryEn,
        transcript,
        highlightPhrases,
        bundles: Array.isArray(apiRes?.bundles) ? apiRes.bundles : undefined,
      };

      setLeaving(true);
      schedule(() => spotialize(result, queryEn), LEAVE_MS);
    };

    void run();
  };

  const finishListening = () => {
    const current = session.current;
    if (!current) return;
    const transcript = current.transcript.trim();
    if (!transcript) return failTranscription('no-speech');
    closeSession();
    resolve(transcript);
  };

  const stopAudioFallback = () => {
    const rec = audioSession.current;
    if (!rec) return;
    window.clearTimeout(timer.current);
    try {
      if (rec.recorder.state !== 'inactive') rec.recorder.stop();
    } catch {
      // ignore
    }
  };

  const stopListening = () => {
    if (audioSession.current) {
      stopAudioFallback();
      return;
    }
    const current = session.current;
    if (!current || current.stopping) return;
    current.stopping = true;
    schedule(finishListening, STOP_GRACE_MS);
    current.recognition.stop();
  };

  // SpeechRecognition이 차단/미지원인 브라우저·iOS iframe/PWA에서도 동작하는 Gemini 멀티모달 오디오 전사
  const startAudioFallback = async () => {
    if (!window.isSecureContext) {
      return failTranscription('insecure');
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return failTranscription('unsupported');
    }
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
      const mimeType =
        candidates.find(
          (type) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(type),
        ) || '';
      let recorder: MediaRecorder;
      try {
        recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      } catch {
        // 일부 iOS WebKit에서 isTypeSupported가 true여도 옵션 지정 시 예외가 나므로 무옵션으로 폴백
        recorder = new MediaRecorder(stream);
      }
      const activeStream = stream;
      const recSession: AudioRecorderSession = { recorder, stream: activeStream, chunks: [], cancelled: false };
      audioSession.current = recSession;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recSession.chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        activeStream.getTracks().forEach((t) => t.stop());
        if (audioSession.current === recSession) audioSession.current = null;
        if (recSession.cancelled) return;
        const rawMime = recorder.mimeType || mimeType || (IS_IOS ? 'audio/mp4' : 'audio/webm');
        const cleanMime = rawMime.split(';')[0].trim() || (IS_IOS ? 'audio/mp4' : 'audio/webm');
        const blob = new Blob(recSession.chunks, { type: rawMime });
        if (blob.size < 400) return failTranscription('no-speech');
        setStatus('thinking');
        setSpoken('음성을 해석하고 있습니다…');
        const base64 = await new Promise<string>((resolveB64) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const raw = String(reader.result || '');
            resolveB64(raw.includes(',') ? raw.split(',')[1] : raw);
          };
          reader.onerror = () => resolveB64('');
          reader.readAsDataURL(blob);
        });
        if (!base64) return failTranscription('no-speech');
        const apiRes = await callGeminiCurate({ audioBase64: base64, audioMimeType: cleanMime });
        if (!apiRes) return failTranscription('network');
        if (!apiRes.transcriptKo && !apiRes.translatedQueryEn) return failTranscription('no-speech');
        const ko = (apiRes.transcriptKo || apiRes.translatedQueryEn || '').trim();
        resolve(ko, apiRes);
      };

      setStatus('listening');
      recorder.start();
      schedule(stopAudioFallback, 8000);
    } catch (err) {
      stream?.getTracks().forEach((t) => t.stop());
      const name = err instanceof Error ? err.name : 'not-allowed';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        failTranscription('not-allowed');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        failTranscription('audio-capture');
      } else {
        failTranscription('unsupported');
      }
    }
  };

  // iOS Safari는 사용자 탭 안에서 동기로 start()를 불러야 한다.
  // 말하는 대로 실시간 한국어 전사(interimResults)를 띄우기 위해 SpeechRecognition을 최우선으로 사용한다.
  const startListening = () => {
    reset();
    input.current?.blur();

    if (!window.isSecureContext) {
      failTranscription('insecure');
      return;
    }

    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      void startAudioFallback();
      return;
    }

    const recognition = new Recognition();
    recognition.lang = 'ko-KR';
    recognition.interimResults = true;
    // iOS Safari에서는 continuous=true가 즉시 오류를 내는 경우가 있어 데스크톱·Android에서만 켠다.
    recognition.continuous = !IS_IOS;

    const current: Session = { recognition, transcript: '', stopping: false, heard: 'nothing' };
    const isCurrent = () => session.current === current;
    const waitForResponse = () => {
      if (isCurrent() && !current.transcript && !current.stopping) {
        schedule(() => failTranscription('timeout'), NO_RESPONSE_MS);
      }
    };

    recognition.onstart = waitForResponse;
    recognition.onaudiostart = () => {
      current.heard = 'audio';
      waitForResponse();
    };
    recognition.onsoundstart = () => {
      current.heard = 'sound';
    };
    recognition.onspeechstart = () => {
      current.heard = 'speech';
    };
    recognition.onresult = (event) => {
      if (!isCurrent()) return;
      current.transcript = Array.from(event.results, (result) => result[0].transcript).join('');
      setSpoken(current.transcript.trimStart());
      if (!current.stopping) schedule(stopListening, SILENCE_MS);
    };
    recognition.onerror = ({ error }) => {
      if (!isCurrent()) return;
      if (current.transcript.trim() || current.stopping) {
        finishListening();
      } else if (error !== 'no-speech') {
        closeSession();
        void startAudioFallback();
      } else {
        failTranscription(error);
      }
    };
    recognition.onend = () => {
      if (isCurrent()) finishListening();
    };

    session.current = current;
    setStatus('listening');
    waitForResponse();
    try {
      recognition.start();
    } catch {
      closeSession();
      void startAudioFallback();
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
    <div className="vt" data-status={status} style={STYLE}>
      {/* 인사말이 올라오는 동안에도 가장자리가 약하게 숨쉰다. */}
      <Glow
        speech={status === 'listening' ? spoken : ''}
        breatheMs={status === 'intro' ? INTRO.textEnd : 0}
        breatheKey={introRun}
        breathePace={INTRO.pace}
      />
      {/* 키보드 뒤의 빛(VibeTalk.css). 평소에는 보이지 않는다. */}
      <div className="vt-underlight" aria-hidden="true" />
      <div className="vt-blur" />
      {status === 'spotializing' && <Floor shown={settled} />}

      <header className="vt-header">
        <button type="button" className="vt-close" aria-label="Close" onClick={close}>
          <img src={closeIcon} alt="" />
        </button>
        <h1>Spotial AI</h1>
        <button type="button" className="vt-retry" aria-label="Start over" onClick={startListening}>
          <img src={retryIcon} alt="" />
        </button>
      </header>

      {(status === 'intro' || status === 'idle') && !notice && (
        <Greeting key={`greeting-${introRun}`} name={data.persona.name} intro={status === 'intro'} />
      )}

      {notice && (
        <Notice
          key={notice}
          text={notice}
          suggestions={suggestions}
          onPick={(candidate) => {
            reset();
            spotialize(
              { status: 'matched', cardId: candidate.id, keywords: [], query_en: candidate.en },
              LONG_QUERIES[candidate.id]?.text,
            );
          }}
        />
      )}

      <div className="vt-body">
        {matched ? (
          <QueryText
            key={`query-${round}`}
            text={matched.query_en}
            spans={querySpans(matched.cardId, matched.query_en, matched.highlightPhrases)}
            chips={chips}
            settled={settled}
          />
        ) : (
          spoken && <SpokenText key={`spoken-${round}`} text={spoken} leaving={leaving} />
        )}
      </div>

      {label && (
        <p className="vt-label" key={label} role="status">
          <img src={labelIcon} alt="" />
          <RiseText text={label} />
        </p>
      )}

      {/* key가 바뀌면 로고가 가운데에서 다시 나타난다. */}
      <Controls
        key={`controls-${introRun}`}
        layout={layout}
        hidden={status === 'spotializing'}
        listening={status === 'listening'}
        pace={status === 'intro' ? INTRO.pace : 1}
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
