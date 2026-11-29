import { describe, expect, it } from 'vitest';
import { fieldHeight, fieldPath, scrollThumb } from './inputShape';

const numbers = (path: string) => path.match(/-?\d+(\.\d+)?/g)!.map(Number);
const points = (path: string) => {
  const list = numbers(path);
  return Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2], list[i * 2 + 1]]);
};
const has = (path: string, x: number, y: number) =>
  points(path).some(([px, py]) => Math.abs(px - x) < 0.15 && Math.abs(py - y) < 0.15);

describe('여러 줄 입력창(피그마 135:1286)', () => {
  it('한 줄은 46, 다섯 줄은 145이고 더 길어지지 않는다', () => {
    expect(fieldHeight(1)).toBe(46);
    expect(fieldHeight(5)).toBe(145);
    expect(fieldHeight(12)).toBe(145);
  });

  it('다섯 줄의 모양이 피그마의 Union과 같다', () => {
    const path = fieldPath(317, 54, 146);
    // 피그마 경로(136:1477)의 점들
    const figma = [
      [335.8, 0], [358.987, 2.397], [368.603, 12.013], [371, 35.2], [371, 69], [369.365, 84.81], [362.81, 91.365],
      [347, 93], [346, 93], [329.984, 93], [317, 105.984], [317, 122], [315.365, 137.81], [308.81, 144.365],
      [293, 146], [35.2, 146], [2.397, 133.987], [0, 110.8], [0, 35.2], [12.013, 2.397], [35.2, 0],
    ];
    figma.forEach(([x, y]) => expect(has(path, x, y), `${x} ${y}`).toBe(true));
  });

  it('넓어지기 전에는 입력창의 폭을 벗어나지 않는다', () => {
    points(fieldPath(317, 0, 95)).forEach(([x, y]) => {
      expect(x).toBeLessThanOrEqual(317.01);
      expect(y).toBeGreaterThanOrEqual(-0.01);
      expect(y).toBeLessThanOrEqual(95.01);
    });
  });

  it('화면 배율만큼 키운다', () => {
    expect(numbers(fieldPath(317, 54, 146, 2))[0]).toBeCloseTo(70.4);
  });

  it('스크롤 표시는 처음에 위에, 끝에 아래에 있다', () => {
    expect(scrollThumb(6, 0).top).toBe(21.5);
    const end = scrollThumb(10, 1);
    expect(end.top + end.length).toBeCloseTo(123.5);
    expect(scrollThumb(100, 0).length).toBe(25.5);
  });
});
