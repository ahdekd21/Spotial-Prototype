import { Fragment, type CSSProperties } from 'react';
import { introTiming } from './greetingTiming';

// 인사말. intro 동안에는 앞부분은 단어씩, 끝부분은 글자씩 아래에서 올라오며 흐림이 걷힌다.
export function Greeting({ name, intro }: { name: string; intro: boolean }) {
  const { lines } = introTiming(name);
  const label = lines.map((line) => line.map((word) => word.map((part) => part.text).join('')).join(' ')).join(' ');

  return (
    <p className={intro ? 'vt-greeting vt-greeting-intro' : 'vt-greeting'}>
      <span aria-hidden="true">
        {lines.map((line, row) => (
          <Fragment key={row}>
            {row > 0 && <br />}
            {line.map((word, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <span className="vt-nowrap">
                  {word.map(({ text, delay, duration }, at) => (
                    <span
                      key={at}
                      className="vt-rise"
                      style={{ '--delay': `${delay}ms`, '--duration': `${duration}ms` } as CSSProperties}
                    >
                      {text}
                    </span>
                  ))}
                </span>
              </Fragment>
            ))}
          </Fragment>
        ))}
      </span>
      <span className="vt-sr-only">{label}</span>
    </p>
  );
}
