import { describe, expect, it } from 'vitest';
import { morphShape, type Shape } from './sourceMorph';

// 440폭에서의 캡처 카드와 Full의 정사각 타일
const card: Shape = { left: 28, top: 212, width: 384, height: 610, radii: [54, 54, 54, 54], smoothing: 0.7 };
const tile: Shape = { left: 18, top: 217, width: 200, height: 200, radii: [54, 20, 54, 54], smoothing: 0.6 };

describe('카드가 타일로 모핑', () => {
  it('카드에서 출발해 타일에서 끝난다', () => {
    expect(morphShape(card, tile, 0)).toEqual(card);
    expect(morphShape(card, tile, 1)).toEqual(tile);
  });

  it('자리, 크기, 모서리가 함께 바뀐다', () => {
    expect(morphShape(card, tile, 0.5)).toMatchObject({ left: 23, width: 292, height: 405, radii: [54, 37, 54, 54] });
  });
});
