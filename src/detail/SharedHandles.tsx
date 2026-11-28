import { useEffect, useLayoutEffect, useRef } from 'react';
import { easeOut, HANDLE_MS, handlePose } from './handles';
import { themeVars } from './theme';

type Props = { source: boolean; hidden?: boolean; theme: string; onBack: () => void };

// Full과 Source View가 함께 쓰는 핸들 한 쌍. 화면이 바뀌면 새 모서리로 이즈아웃하며 옮겨 간다.
export function Handles({ source, hidden = false, theme, onBack }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const top = useRef<SVGPathElement>(null);
  const bottom = useRef<SVGPathElement>(null);
  const progress = useRef(source ? 1 : 0);

  const draw = () => {
    const element = box.current;
    if (!element?.clientWidth) return;
    const height = element.clientHeight / (element.clientWidth / 440);
    const pose = handlePose(progress.current, height);
    svg.current?.setAttribute('viewBox', `0 0 440 ${height}`);
    svg.current?.setAttribute('stroke-width', String(pose.width));
    top.current?.setAttribute('d', pose.topPath);
    bottom.current?.setAttribute('d', pose.bottomPath);
  };

  useLayoutEffect(() => {
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  // 도중에 방향이 바뀌면 지금 자리에서 다시 출발한다.
  useEffect(() => {
    const from = progress.current;
    const to = source ? 1 : 0;
    if (from === to) return;
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = instant ? 1 : Math.min(1, (now - start) / HANDLE_MS);
      progress.current = t === 1 ? to : from + (to - from) * easeOut(t);
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [source]);

  return (
    <div ref={box} className="sf-handles" data-hidden={hidden || undefined} style={themeVars(theme)}>
      <svg ref={svg} preserveAspectRatio="none" aria-hidden="true">
        <path ref={top} />
        <path ref={bottom} />
      </svg>
      {/* Source View에서는 핸들이 뒤로 가기 버튼이다. */}
      {source && (
        <>
          <button type="button" className="sf-back sf-back-top" aria-label="Back" onClick={onBack} />
          <button type="button" className="sf-back sf-back-bottom" aria-label="Back" onClick={onBack} />
        </>
      )}
    </div>
  );
}
