import { describe, expect, it } from 'vitest';
import { containBox, GRID_DROP, heroBox } from './heroTransition';

describe('상단 이미지 전환', () => {
  it('Full의 대표 이미지 자리에서 시작한다', () => {
    expect(heroBox(0)).toMatchObject({ left: 0, top: -0, width: 440, height: 275.3 });
    expect(heroBox(100).top).toBe(-100);
  });

  it('끝에서는 원래 비율로 이미지 자리(y88, 440×704) 가운데에 놓인다', () => {
    const portrait = containBox(3 / 4);
    expect(portrait.width).toBe(440);
    expect(portrait.top + portrait.height / 2).toBeCloseTo(440);
    const tall = containBox(0.4);
    expect(tall.height).toBe(704);
    expect(tall.left).toBeCloseTo((440 - 704 * 0.4) / 2);
  });

  it('위젯은 103:192의 y837까지 내려간다', () => {
    expect(217 + GRID_DROP).toBe(837);
  });
});
