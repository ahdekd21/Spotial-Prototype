import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Span } from './match';

const TICK_MS = 24;

// 글자를 투두둑 쳐 나간다. 밀린 글자가 많으면 한 번에 여러 자씩 따라잡는다.
function useTypedLength(length: number) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (count === length) return;
    // 중간 전사가 고쳐지며 짧아지면 바로 맞춘다.
    const next = count > length ? length : count + Math.ceil((length - count) / 16);
    const timer = window.setTimeout(() => setCount(next), TICK_MS);
    return () => window.clearTimeout(timer);
  }, [count, length]);

  return Math.min(count, length);
}

// 키워드는 끝 글자까지 다 쳐진 순간 필로 감싼다. 첫 번째 필만 단색 라임이다.
function segments(text: string, spans: Span[], visible: number) {
  const nodes: ReactNode[] = [];
  let at = 0;
  spans
    .filter((span) => span.end <= visible)
    .forEach((span, index) => {
      nodes.push(text.slice(at, span.start));
      nodes.push(
        <mark key={span.start} className={index === 0 ? 'vt-pill vt-pill-primary' : 'vt-pill'}>
          <span>{text.slice(span.start, span.end)}</span>
        </mark>,
      );
      at = span.end;
    });
  nodes.push(text.slice(at, visible));
  return nodes;
}

export function Transcript({ text, spans }: { text: string; spans: Span[] }) {
  const visible = useTypedLength(text.length);
  const box = useRef<HTMLDivElement>(null);

  // 길어지면 방금 친 줄이 보이도록 아래를 따라간다.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
    element.toggleAttribute('data-scrolled', element.scrollTop > 0);
  });

  return (
    <div ref={box} className="vt-text">
      {/* 화면 낭독기에는 타이핑 중인 조각 대신 전체 문장을 한 번에 준다. */}
      <p aria-hidden="true">{segments(text, spans, visible)}</p>
      <p className="vt-sr-only" aria-live="polite">
        {text}
      </p>
    </div>
  );
}
