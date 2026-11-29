import { useEffect, useLayoutEffect, useRef } from 'react';
import { cubicBezier } from './ease';
import { dropPose, easeOut, HANDLE_MS, handlePose, INPUT_MOTION, inputPose, linePath, type Row } from './handles';
import { HERO_BEZIER, HERO_CLOSE_MS, HERO_OPEN_MS } from './heroTransition';
import { themeVars } from './theme';

// full: 기기 모서리, source: 카드 모서리, images: 위 핸들이 손잡이로, hidden: 없음
export type HandlesMode = 'full' | 'source' | 'images' | 'hidden';

// typing: 하단 입력창에 입력하는 동안. 핸들이 화면 가장자리를 타고 가서 입력창을 감싼다.
type Props = { mode: HandlesMode; theme: string; typing?: boolean; onBack: () => void };

const FOLLOW_MS = 700; // 입력창이 키보드를 따라 움직이는 동안 핸들도 따라 그린다.

const heroEase = cubicBezier(...HERO_BEZIER);
const inputEase = cubicBezier(0.4, 0, 0.25, 1);

// value를 to까지 옮기며 매 프레임 draw한다. 도중에 방향이 바뀌면 지금 자리에서 다시 출발한다.
function useProgress(to: number, draw: () => void, timing: (to: number) => { ms: number; ease: (t: number) => number }) {
  const value = useRef(to);

  useEffect(() => {
    const from = value.current;
    if (from === to) return;
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { ms, ease } = timing(to);
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = instant ? 1 : Math.min(1, (now - start) / ms);
      value.current = t === 1 ? to : from + (to - from) * ease(t);
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);

  return value;
}

// 하단 입력창 줄의 지금 자리를 핸들 좌표(440폭 단위)로 잰다.
function inputRow(frame: HTMLElement): Row | null {
  const field = document.querySelector('.sf-bar .sf-field')?.getBoundingClientRect();
  const button = document.querySelector('.sf-bar .sf-input button')?.getBoundingClientRect();
  if (!field || !button) return null;
  const box = frame.getBoundingClientRect();
  const unit = frame.clientWidth / 440;
  return {
    fieldLeft: (field.left - box.left) / unit,
    buttonX: (button.left + button.width / 2 - box.left) / unit,
    centerY: (field.top + field.height / 2 - box.top) / unit,
  };
}

// 화면들이 함께 쓰는 핸들 한 쌍.
export function Handles({ mode, theme, typing = false, onBack }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const top = useRef<SVGPathElement>(null);
  const bottom = useRef<SVGPathElement>(null);
  const topFade = useRef<SVGLinearGradientElement>(null);
  const bottomFade = useRef<SVGLinearGradientElement>(null);

  const draw = () => {
    const element = box.current;
    if (!element?.clientWidth) return;
    const height = element.clientHeight / (element.clientWidth / 440);
    const pose = handlePose(toSource.current, height);
    const drop = toImages.current;
    svg.current?.setAttribute('viewBox', `0 0 440 ${height}`);
    const typed = drop > 0 ? 0 : toInput.current;
    const row = typed > 0 ? inputRow(element) : null;
    const paint = (path: SVGPathElement | null, d: string, width: number) => {
      path?.setAttribute('d', d);
      path?.setAttribute('stroke-width', String(width));
      path?.removeAttribute('stroke');
    };
    if (row) {
      // 장면마다 모양이 다르고, 가는 동안에는 앞쪽이 옅어지는 꼬리가 된다.
      ([
        [top.current, pose.top, 'top', topFade.current],
        [bottom.current, pose.bottom, 'bottom', bottomFade.current],
      ] as const).forEach(([path, rest, side, fade]) => {
        const moved = inputPose(rest, side, row, height, typed, pose.width);
        paint(path, linePath(moved.points), moved.width);
        const [tail, head] = [moved.points[0], moved.points.at(-1)!];
        fade?.setAttribute('x1', String(tail[0]));
        fade?.setAttribute('y1', String(tail[1]));
        fade?.setAttribute('x2', String(head[0]));
        fade?.setAttribute('y2', String(head[1]));
        fade?.lastElementChild?.setAttribute('stop-opacity', String(moved.head));
        path?.setAttribute('stroke', `url(#${fade?.id})`);
      });
    } else {
      paint(top.current, drop > 0 ? dropPose(drop).path : pose.topPath, drop > 0 ? dropPose(drop).width : pose.width);
      paint(bottom.current, pose.bottomPath, pose.width);
    }
    // 아래 핸들은 손잡이로 바뀌는 동안 먼저 사라진다.
    bottom.current?.setAttribute('opacity', String(Math.max(0, 1 - drop * 3)));
  };

  const toSource = useProgress(mode === 'source' ? 1 : 0, draw, () => ({ ms: HANDLE_MS, ease: easeOut }));
  // 화면(heroTransition)과 같은 시간, 같은 곡선으로 함께 움직인다.
  const toImages = useProgress(mode === 'images' ? 1 : 0, draw, (to) => ({
    ms: to ? HERO_OPEN_MS : HERO_CLOSE_MS,
    ease: heroEase,
  }));

  const toInput = useProgress(typing && (mode === 'full' || mode === 'source') ? 1 : 0, draw, () => ({
    ms: INPUT_MOTION.ms,
    ease: inputEase,
  }));

  // 입력창은 CSS로 움직이므로, 입력을 시작하고 끝낼 때와 키보드가 바뀔 때 잠시 따라 그린다.
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      const until = performance.now() + FOLLOW_MS;
      const step = (now: number) => {
        draw();
        if (now < until) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    follow();
    window.visualViewport?.addEventListener('resize', follow);
    return () => {
      cancelAnimationFrame(frame);
      window.visualViewport?.removeEventListener('resize', follow);
    };
  }, [typing, mode]);

  useLayoutEffect(() => {
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="sf-handles" data-hidden={mode === 'hidden' || undefined} style={themeVars(theme)}>
      <svg ref={svg} preserveAspectRatio="none" aria-hidden="true">
        {[
          [topFade, 'sf-handle-fade-top'] as const,
          [bottomFade, 'sf-handle-fade-bottom'] as const,
        ].map(([ref, id]) => (
          <linearGradient key={id} ref={ref} id={id} gradientUnits="userSpaceOnUse">
            <stop offset="0" />
            <stop offset="0.4" />
            <stop offset="1" />
          </linearGradient>
        ))}
        <path ref={top} />
        <path ref={bottom} />
      </svg>
      {/* Source View에서는 핸들이 뒤로 가기 버튼이다. */}
      {mode === 'source' && (
        <>
          <button type="button" className="sf-back sf-back-top" aria-label="Back" onClick={onBack} />
          <button type="button" className="sf-back sf-back-bottom" aria-label="Back" onClick={onBack} />
        </>
      )}
    </div>
  );
}
