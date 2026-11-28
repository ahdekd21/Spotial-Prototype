import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Span } from './chips';

const WORD_STAGGER_MS = 50;
const STAGGER_LIMIT_MS = 1200;
export const CHAR_FOCUS_MS = 600;

const delayStyle = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties;

// 길어지면 방금 들어온 줄이 보이도록 아래를 따라간다.
function Scroller({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
    element.toggleAttribute('data-scrolled', element.scrollTop > 0);
  });

  return (
    <div ref={box} className={className}>
      <p aria-hidden="true">{children}</p>
      {/* 화면 낭독기에는 움직이는 조각 대신 전체 문장을 한 번에 준다. */}
      <p className="vt-sr-only" aria-live="polite">
        {label}
      </p>
    </div>
  );
}

// 받아쓰기와 입력한 문장. 새로 들어온 단어만 블러에서 선명해진다.
export function SpokenText({ text, leaving }: { text: string; leaving: boolean }) {
  const words = text.split(/\s+/).filter(Boolean);
  // 한 번 정한 지연은 바꾸지 않는다. 바꾸면 이미 나온 단어가 다시 움직인다.
  const delays = useRef<number[]>([]);
  const added = words.length - delays.current.length;
  if (added > 0) {
    const stagger = Math.min(WORD_STAGGER_MS, STAGGER_LIMIT_MS / added);
    for (let i = 0; i < added; i += 1) delays.current.push(i * stagger);
  }

  return (
    <Scroller label={text} className={leaving ? 'vt-text vt-text-leaving' : 'vt-text'}>
      {words.map((word, index) => (
        // 중간 전사는 단어 내용이 고쳐지므로 자리(index)를 key로 쓴다.
        <span key={index}>
          <span className="vt-word" style={delayStyle(delays.current[index])}>
            {word}
          </span>{' '}
        </span>
      ))}
    </Scroller>
  );
}

const charStagger = (text: string) => Math.min(40, STAGGER_LIMIT_MS / Math.max(1, text.length));

// 영어 질의가 왼쪽부터 다 선명해지기까지 걸리는 시간.
export const queryFocusMs = (text: string) => text.length * charStagger(text) + CHAR_FOCUS_MS;

// 영어 질의. 글자가 왼쪽부터 초점이 맞고, 지정한 구간은 차례로 칩이 된다.
// 칩 자리는 처음부터 잡아 두어서 칩이 생겨도 줄이 바뀌지 않는다.
export function QueryText({ text, spans, chips }: { text: string; spans: Span[]; chips: number }) {
  const stagger = charStagger(text);

  // 단어 단위로 묶어야 글자 중간에서 줄이 바뀌지 않는다.
  const words = (from: number, to: number) =>
    text
      .slice(from, to)
      .split(/(\s+)/)
      .reduce<{ at: number; nodes: ReactNode[] }>(
        ({ at, nodes }, part) => {
          if (/^\s+$/.test(part)) nodes.push(part);
          else if (part) {
            nodes.push(
              <span key={at} className="vt-nowrap">
                {Array.from(part, (char, i) => (
                  <span key={i} className="vt-char" style={delayStyle((at + i) * stagger)}>
                    {char}
                  </span>
                ))}
              </span>,
            );
          }
          return { at: at + part.length, nodes };
        },
        { at: from, nodes: [] },
      ).nodes;

  const nodes: ReactNode[] = [];
  let at = 0;
  spans.forEach((span, order) => {
    nodes.push(...words(at, span.start));
    nodes.push(
      <mark
        key={`chip-${span.start}`}
        className={`vt-chip vt-chip-${Math.min(order, 3) + 1}${order < chips ? ' vt-chip-on' : ''}`}
      >
        {words(span.start, span.end)}
      </mark>,
    );
    at = span.end;
  });
  nodes.push(...words(at, text.length));

  return (
    <Scroller label={text} className="vt-text">
      {nodes}
    </Scroller>
  );
}
