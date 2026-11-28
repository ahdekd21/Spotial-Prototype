import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Span } from './chips';

const WORD_STAGGER_MS = 50;
const STAGGER_LIMIT_MS = 1200;
export const CHAR_FOCUS_MS = 600;

const delayStyle = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties;

// 길어지면 방금 들어온 줄이 보이도록 아래를 따라간다.
type ScrollerProps = { label: string; className: string; children: ReactNode; extra?: ReactNode };

function Scroller({ label, className, children, extra }: ScrollerProps) {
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
      {extra}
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

type Piece = { start: number; end: number; chip: number | null };

// 띄어쓰기에서만 나눈 덩어리. 칩 안의 띄어쓰기는 나누지 않고, 칩에 붙은 문장부호는 같은 덩어리다.
function clusters(text: string, spans: Span[]) {
  const result: Piece[][] = [[]];
  const plain = (from: number, to: number) => {
    let at = from;
    text
      .slice(from, to)
      .split(/(\s+)/)
      .forEach((part) => {
        if (/^\s+$/.test(part)) result.push([]);
        else if (part) result.at(-1)!.push({ start: at, end: at + part.length, chip: null });
        at += part.length;
      });
  };
  let at = 0;
  spans.forEach((span, order) => {
    plain(at, span.start);
    result.at(-1)!.push({ ...span, chip: order });
    at = span.end;
  });
  plain(at, text.length);
  return result.filter((cluster) => cluster.length > 0);
}

// 영어 질의. 글자가 왼쪽부터 초점이 맞고, 지정한 구간은 차례로 칩이 된다.
// 칩이 생기며 자리가 벌어져도 단어가 다른 줄로 튀지 않도록, 칩이 모두 생긴 모습에서 줄바꿈 위치를 미리 잰다.
export function QueryText({ text, spans, chips }: { text: string; spans: Span[]; chips: number }) {
  const stagger = charStagger(text);
  const groups = clusters(text, spans);
  const measure = useRef<HTMLParagraphElement>(null);
  const [breaks, setBreaks] = useState('');

  useLayoutEffect(() => {
    const update = () => {
      const tops = Array.from(measure.current?.children ?? [], (child) => (child as HTMLElement).offsetTop);
      // 줄이 바뀌는 덩어리의 번호. 문자열이라 값이 같으면 다시 그리지 않는다.
      setBreaks(tops.flatMap((top, i) => (i > 0 && top > tops[i - 1] + 4 ? [i] : [])).join(','));
    };
    update();
    // 글꼴이 늦게 도착하면 폭이 달라지므로 다시 잰다.
    document.fonts.ready.then(update);
  }, [text]);

  const chars = (piece: Piece) =>
    Array.from(text.slice(piece.start, piece.end), (char, i) =>
      // 띄어쓰기를 inline-block으로 감싸면 폭이 사라지므로 그대로 둔다.
      char === ' ' ? (
        ' '
      ) : (
        <span key={i} className="vt-char" style={delayStyle((piece.start + i) * stagger)}>
          {char}
        </span>
      ),
    );

  const render = (isOn: (order: number) => boolean) => (cluster: Piece[]) => (
    <span className="vt-nowrap">
      {cluster.map((piece) =>
        piece.chip === null ? (
          <span key={piece.start}>{chars(piece)}</span>
        ) : (
          <mark
            key={piece.start}
            className={`vt-chip vt-chip-${Math.min(piece.chip, 3) + 1}${isOn(piece.chip) ? ' vt-chip-on' : ''}`}
          >
            {chars(piece)}
          </mark>
        ),
      )}
    </span>
  );

  const breakAt = new Set(breaks.split(',').map(Number));
  const visible = render((order) => order < chips);
  const final = render(() => true);

  return (
    <Scroller
      label={text}
      className="vt-text"
      extra={
        <p ref={measure} className="vt-measure" aria-hidden="true">
          {groups.map((cluster, i) => (
            <Fragment key={i}>
              {final(cluster)}{' '}
            </Fragment>
          ))}
        </p>
      }
    >
      {groups.map((cluster, i) => (
        <Fragment key={i}>
          {i > 0 && (breakAt.has(i) ? <br /> : ' ')}
          {visible(cluster)}
        </Fragment>
      ))}
    </Scroller>
  );
}
