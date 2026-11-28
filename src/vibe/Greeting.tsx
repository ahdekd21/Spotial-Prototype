import { useLayoutEffect, useRef } from 'react';
import { playFocusIntro } from './focusIntro';

// 인사말. intro 동안에는 글자를 숨기고 캔버스에 초점 모션을 그린 뒤, 같은 자리의 글자로 바꾼다.
export function Greeting({ name, intro }: { name: string; intro: boolean }) {
  const text = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const animate = intro && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useLayoutEffect(() => {
    if (!animate || !canvas.current || !text.current) return;
    // 비교용: ?sweep=ltr이면 초점이 왼쪽에서 오른쪽으로 간다.
    const leftToRight = new URLSearchParams(window.location.search).get('sweep') === 'ltr';
    return playFocusIntro(canvas.current, text.current, leftToRight);
  }, [animate]);

  return (
    <p className={animate ? 'vt-greeting vt-greeting-intro' : 'vt-greeting'}>
      <span ref={text} className="vt-greeting-text">
        Hey {name}, what are
        <br />
        you looking for today?
      </span>
      {animate && <canvas ref={canvas} className="vt-greeting-canvas" aria-hidden="true" />}
    </p>
  );
}
