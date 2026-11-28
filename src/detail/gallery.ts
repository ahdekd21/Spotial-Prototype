// 상세 갤러리의 점: 최대 5개를 그리며, 보고 있는 자리가 가운데에 오도록 창을 옮긴다.
export const MAX_DOTS = 5;

export function dotWindow(count: number, index: number) {
  const shown = Math.min(count, MAX_DOTS);
  const start = Math.min(Math.max(index - 2, 0), count - shown);
  return { shown, active: index - start };
}
