import { Fragment, type CSSProperties } from 'react';
import { greetingTiming } from './greetingTiming';

// 인사말. intro 동안에는 왼쪽부터 한 글자씩 타이핑되고, 각 글자는 푸른 흐림에서 선명해진다.
export function Greeting({ name, intro }: { name: string; intro: boolean }) {
  const { lines } = greetingTiming(name);

  return (
    <p className={intro ? 'vt-greeting vt-greeting-intro' : 'vt-greeting'}>
      <span aria-hidden="true">
        {lines.map((line, row) => (
          <Fragment key={row}>
            {row > 0 && <br />}
            {line.map(({ char, delay }, i) =>
              // 띄어쓰기를 inline-block으로 감싸면 폭이 사라지므로 그대로 둔다.
              char === ' ' ? (
                ' '
              ) : (
                <span key={i} className="vt-type" style={{ '--delay': `${delay}ms` } as CSSProperties}>
                  {char}
                </span>
              ),
            )}
          </Fragment>
        ))}
      </span>
      <span className="vt-sr-only">
        Hey {name}, what are you looking for today?
      </span>
    </p>
  );
}
