import type { CSSProperties } from 'react';

// 참고 영상(FRA_MOTION_DESIGN)의 렌즈 초점 모션: 푸른 흐림이 먼저 떠오르고,
// 초점이 오른쪽에서 왼쪽으로 훑으며 한 글자 안에서도 흐린 곳과 선명한 곳이 함께 보인다.
// 같은 글자를 흐림 정도가 다른 세 겹으로 놓고, 겹마다 보이는 구간(--vt-f)을 옮긴다.
export function FocusSweep({ text, delay, duration }: { text: string; delay: number; duration: number }) {
  const style = { '--delay': `${delay}ms`, '--duration': `${duration}ms` } as CSSProperties;

  return (
    <span className="vt-sweep" style={style}>
      <span className="vt-sweep-sharp">{text}</span>
      <span className="vt-sweep-soft" aria-hidden="true">
        {text}
      </span>
      <span className="vt-sweep-haze" aria-hidden="true">
        {text}
      </span>
    </span>
  );
}
