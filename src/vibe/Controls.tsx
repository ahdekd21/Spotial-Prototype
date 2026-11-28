import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import micIcon from './assets/orb-glyph.svg';
import listeningIcon from './assets/spot-listening.svg';
import { controlsPath, type Shape } from './goo';

export type ControlsLayout = 'solo' | 'split' | 'triple';

// 피그마 "선택지" 행(폭 359, 높이 46) 안의 좌표. L·R은 입력창의 양 끝, P·M은 일시정지와 마이크의 중심.
const LAYOUTS: Record<ControlsLayout, Shape> = {
  solo: { L: 156.5, R: 202.5, P: 179.5, M: 179.5 },
  split: { L: 0, R: 305, P: 282, M: 336 },
  triple: { L: 0, R: 251, P: 282, M: 336 },
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
// 목표를 살짝 지나쳤다가 돌아온다(쫀득한 끝).
const easeOutBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

const MOVE_MS = 560;
// 각 변이 조금씩 늦게 따라와야 그 사이에 물방울 목이 생긴다.
const DELAY: Shape = { L: 0, R: 70, P: 30, M: 0 };

type Props = {
  layout: ControlsLayout;
  hidden: boolean;
  listening: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  draft: string;
  onDraft: (value: string) => void;
  onSubmit: () => void;
  onPause: () => void;
  onMic: () => void;
};

export function Controls({ layout, hidden, listening, inputRef, draft, onDraft, onSubmit, onPause, onMic }: Props) {
  const shape = useRef<Shape>({ ...LAYOUTS[layout] });
  const frame = useRef(0);
  const fill = useRef<SVGPathElement>(null);
  const gradient = useRef<SVGLinearGradientElement>(null);
  const inputStop = useRef<SVGStopElement>(null);
  const field = useRef<HTMLInputElement | null>(null);
  const pause = useRef<HTMLButtonElement>(null);
  const mic = useRef<HTMLButtonElement>(null);

  const draw = () => {
    const { L, R, P, M } = shape.current;
    const unit = (value: number) => `calc(${value} * var(--u))`;
    fill.current?.setAttribute('d', controlsPath(shape.current));
    // 입력창은 흰색 70%, 버튼은 30%. 갈라지는 자리에서 자연스럽게 이어지게 한다.
    inputStop.current?.setAttribute('stop-opacity', String(0.3 + 0.4 * clamp((R - L - 46) / 200)));
    gradient.current?.setAttribute('x1', String(R - 4));
    gradient.current?.setAttribute('x2', String(R + 12));

    if (field.current) {
      field.current.style.left = unit(L);
      field.current.style.width = unit(R - L);
      field.current.style.opacity = String(clamp((R - L - 120) / 130));
    }
    if (mic.current) mic.current.style.left = unit(M - 23);
    if (pause.current) {
      // 입력창 밖으로 드러난 만큼 아이콘이 초점이 맞는다.
      const shown = clamp((P + 23 - R - 24) / 28);
      pause.current.style.left = unit(P - 23);
      pause.current.style.opacity = String(shown);
      pause.current.style.filter = shown < 1 ? `blur(${(1 - shown) * 5}px)` : '';
    }
  };

  useLayoutEffect(draw);

  useEffect(() => {
    const from = { ...shape.current };
    const to = LAYOUTS[layout];
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 입력창이 줄며 일시정지를 떨어뜨릴 때만 오른쪽 끝이 한 번 튕긴다.
    const bounce = to.R < from.R && layout === 'triple';
    const start = performance.now();

    const step = (now: number) => {
      let done = true;
      for (const key of ['L', 'R', 'P', 'M'] as const) {
        const t = instant ? 1 : clamp((now - start - DELAY[key]) / MOVE_MS);
        if (t < 1) done = false;
        const eased = key === 'R' && bounce ? easeOutBack(t) : easeOut(t);
        shape.current[key] = from[key] + (to[key] - from[key]) * eased;
      }
      draw();
      frame.current = done ? 0 : requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [layout]);

  const expanded = layout !== 'solo';

  return (
    <div className="vt-controls" data-layout={layout} data-hidden={hidden || undefined} data-listening={listening || undefined}>
      <svg className="vt-controls-shape" viewBox="0 0 359 46" aria-hidden="true">
        <linearGradient ref={gradient} id="vt-controls-fill" gradientUnits="userSpaceOnUse">
          <stop ref={inputStop} offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.3" />
        </linearGradient>
        <path ref={fill} fill="url(#vt-controls-fill)" />
      </svg>

      <input
        ref={(element) => {
          field.current = element;
          inputRef.current = element;
        }}
        className="vt-field"
        value={draft}
        placeholder="Ask Spotial anything..."
        aria-label="Ask Spotial anything"
        enterKeyHint="send"
        disabled={!expanded || hidden}
        onChange={(event) => onDraft(event.target.value)}
        onKeyDown={(event) => {
          // 한글 조합 중의 Enter는 글자 확정이므로 보내지 않는다.
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) onSubmit();
        }}
      />

      <button
        ref={pause}
        type="button"
        className="vt-pause"
        aria-label="Pause"
        disabled={layout !== 'triple' || hidden}
        onClick={onPause}
      >
        <span />
        <span />
      </button>

      <button
        ref={mic}
        type="button"
        className="vt-mic"
        aria-label={listening ? 'Stop listening' : 'Start voice input'}
        disabled={hidden}
        onClick={onMic}
      >
        {listening ? (
          <img className="vt-mic-listening" src={listeningIcon} alt="" />
        ) : (
          <img className="vt-mic-idle" src={micIcon} alt="" />
        )}
      </button>
    </div>
  );
}
