import { memoLines } from '../saves';
import { squirclePath } from '../squircle';
import type { WidgetProps } from '../types';

// 점 목록 메모(30:13 "Sydney food list"). 어두운 카드에 스퀘어클 아웃라인과 제목, 적어 둔 줄.
export function MemoWidget({ save, size }: WidgetProps) {
  const outlinePath = squirclePath(size.w, size.h, [54, 54, 54, 54], 0.6);
  return (
    <div className="sf-widget sf-memo">
      <svg
        className="sf-memo-outline"
        viewBox={`0 0 ${size.w} ${size.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d={outlinePath}
          fill="none"
          stroke="rgba(255, 255, 255, 0.28)"
          strokeWidth="2.4"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <p className="sf-memo-title">{save.title}</p>
      <ul>
        {memoLines(save).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
