import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { matchUtterance, rankCandidates } from './match';
import { getSpeechRecognition, type SpeechRecognitionLike } from './speech';
import type { GuideQuery, MatchResult, VibeContext } from './types';
import './VibeTalk.css';

type Status = 'idle' | 'listening' | 'transcribing' | 'matched' | 'clarify';

type Props = {
  context: VibeContext;
  candidates: GuideQuery[];
  onMatch: (result: Extract<MatchResult, { status: 'matched' }>) => void;
  // 취소를 누르거나, 새 질문을 시작해 직전 매칭 결과를 버릴 때 호출한다.
  onCancel: () => void;
};

const SILENCE_MS = 1500; // 말이 멈춘 뒤 인식을 끝내기까지
const NO_RESPONSE_MS = 10000; // 인식기가 아무 반응이 없을 때(홈 화면 앱 모드 등)
const STOP_GRACE_MS = 2000; // stop() 뒤에 onend가 오지 않을 때
const TRANSCRIBING_MS = 450;

const STATUS_LABEL: Record<Status, string> = {
  idle: '',
  listening: 'Listening…',
  transcribing: 'Transcribing…',
  matched: '',
  clarify: '',
};

function errorNotice(reason: string) {
  if (reason === 'no-speech') return "I didn't catch that. Tap the logo to try again, or type.";
  if (reason === 'not-allowed') return 'Microphone access is off. Type your question instead.';
  return "Voice input isn't available. Type your question instead.";
}

export function VibeTalk({ context, candidates, onMatch, onCancel }: Props) {
  const [status, setStatus] = useState<Status>('idle');
  const [text, setText] = useState('');
  const [typed, setTyped] = useState(false);
  const [notice, setNotice] = useState('');
  const [suggestions, setSuggestions] = useState<GuideQuery[]>([]);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const session = useRef<{ recognition: SpeechRecognitionLike; transcript: string } | null>(null);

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

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
    field.scrollTop = field.scrollHeight;
  }, [text]);

  const discardResult = () => {
    if (status === 'matched') onCancel();
    setSuggestions([]);
    setNotice('');
  };

  const failTranscription = (reason: string) => {
    closeSession();
    console.warn('[vibe] transcription_error', {
      reason,
      secureContext: window.isSecureContext,
      standalone: window.matchMedia('(display-mode: standalone)').matches,
    });
    setStatus('idle');
    setText('');
    setNotice(errorNotice(reason));
  };

  const accept = (result: Extract<MatchResult, { status: 'matched' }>) => {
    setSuggestions([]);
    setText(result.query_en);
    setStatus('matched');
    onMatch(result);
  };

  const resolve = (transcript: string) => {
    setStatus('transcribing');
    setText(transcript);
    setTyped(false);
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
    }, TRANSCRIBING_MS);
  };

  const finishListening = () => {
    const transcript = session.current?.transcript.trim();
    if (transcript === undefined) return;
    if (!transcript) return failTranscription('no-speech');
    closeSession();
    resolve(transcript);
  };

  const stopListening = () => {
    setStatus('transcribing');
    schedule(finishListening, STOP_GRACE_MS);
    session.current?.recognition.stop();
  };

  // iOS Safari는 사용자 탭 안에서 동기로 start()를 불러야 한다.
  const startListening = () => {
    closeSession();
    discardResult();
    setText('');
    setTyped(false);

    const Recognition = getSpeechRecognition();
    if (!Recognition) return failTranscription('unsupported');

    const recognition = new Recognition();
    recognition.lang = 'ko-KR';
    recognition.interimResults = true;
    recognition.continuous = false;

    const current = { recognition, transcript: '' };
    const isCurrent = () => session.current === current;
    const waitForResponse = () => {
      if (isCurrent() && !current.transcript) schedule(() => failTranscription('timeout'), NO_RESPONSE_MS);
    };

    recognition.onstart = waitForResponse;
    recognition.onaudiostart = waitForResponse;
    recognition.onresult = (event) => {
      if (!isCurrent()) return;
      current.transcript = Array.from(event.results, (result) => result[0].transcript).join('');
      setText(current.transcript);
      schedule(stopListening, SILENCE_MS);
    };
    recognition.onspeechend = () => {
      if (isCurrent()) setStatus('transcribing');
    };
    recognition.onerror = ({ error }) => {
      if (!isCurrent()) return;
      if (current.transcript.trim()) finishListening();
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

  const submitTyped = () => {
    const transcript = text.trim();
    if (!transcript) return;
    closeSession();
    discardResult();
    fieldRef.current?.blur();
    resolve(transcript);
  };

  const cancel = () => {
    closeSession();
    setStatus('idle');
    setText('');
    setTyped(false);
    setSuggestions([]);
    setNotice('');
    onCancel();
  };

  const busy = status === 'listening' || status === 'transcribing';
  const willSend = typed && text.trim() !== '';

  return (
    <div className="vibe" data-status={status}>
      <div className="vibe-feedback" aria-live="polite">
        {STATUS_LABEL[status] && <p>{STATUS_LABEL[status]}</p>}
        {notice && <p>{notice}</p>}
        {status === 'clarify' && (
          <>
            <p>{suggestions.length ? 'Which one did you mean?' : 'Try asking another way.'}</p>
            {suggestions.map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                className="vibe-chip"
                onClick={() =>
                  accept({ status: 'matched', cardId: candidate.id, keywords: [], query_en: candidate.en })
                }
              >
                {candidate.en}
              </button>
            ))}
          </>
        )}
        {status !== 'idle' && (
          <button type="button" className="vibe-cancel" onClick={cancel}>
            Cancel
          </button>
        )}
      </div>

      <div className="vibe-bar">
        <div className="vibe-field">
          <textarea
            ref={fieldRef}
            rows={1}
            value={text}
            readOnly={busy}
            placeholder="Ask Spotial anything..."
            aria-label="Ask Spotial anything"
            enterKeyHint="send"
            onChange={(event) => {
              discardResult();
              setStatus('idle');
              setText(event.target.value);
              setTyped(true);
            }}
            onKeyDown={(event) => {
              // 한글 조합 중의 Enter는 글자 확정이므로 보내지 않는다.
              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
              event.preventDefault();
              submitTyped();
            }}
          />
        </div>
        <button
          type="button"
          className="vibe-logo"
          aria-label={status === 'listening' ? 'Stop listening' : willSend ? 'Send question' : 'Start voice input'}
          disabled={status === 'transcribing'}
          onClick={status === 'listening' ? stopListening : willSend ? submitTyped : startListening}
        >
          S
        </button>
      </div>
    </div>
  );
}
