import { Fragment, type CSSProperties } from 'react';
import { introTiming } from './greetingTiming';

// 인사말. intro 동안에는 단어가 하나씩 아래에서 올라오며 푸른 흐림이 걷힌다.
export function Greeting({ name, intro }: { name: string; intro: boolean }) {
  const { lines } = introTiming(name);

  return (
    <p className={intro ? 'vt-greeting vt-greeting-intro' : 'vt-greeting'}>
      {lines.map((line, row) => (
        <Fragment key={row}>
          {row > 0 && <br />}
          {line.map(({ word, delay }, i) => (
            <Fragment key={i}>
              {i > 0 && ' '}
              <span className="vt-rise" style={{ '--delay': `${delay}ms` } as CSSProperties}>
                {word}
              </span>
            </Fragment>
          ))}{' '}
        </Fragment>
      ))}
    </p>
  );
}
