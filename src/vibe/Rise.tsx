import { Fragment, type CSSProperties } from 'react';
import { riseSentence, type Part } from './typeMotion';

export const riseStyle = ({ delay, duration }: Omit<Part, 'text'>) =>
  ({ '--delay': `${delay}ms`, '--duration': `${duration}ms` }) as CSSProperties;

// 단어(조각 묶음)들. 한 단어는 줄 중간에서 끊기지 않는다.
export function RiseWords({ words }: { words: Part[][] }) {
  return words.map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="vt-nowrap">
        {word.map((part, at) => (
          <span key={at} className="vt-rise" style={riseStyle(part)}>
            {part.text}
          </span>
        ))}
      </span>
    </Fragment>
  ));
}

// 한 문장짜리 글(라벨, 안내 문구). 문장이 바뀌면 key를 바꿔 처음부터 다시 올린다.
export function RiseText({ text }: { text: string }) {
  return (
    <span>
      <span aria-hidden="true">
        <RiseWords words={riseSentence(text)} />
      </span>
      {/* 화면 낭독기에는 움직이는 조각 대신 전체 문장을 한 번에 준다. */}
      <span className="vt-sr-only">{text}</span>
    </span>
  );
}
