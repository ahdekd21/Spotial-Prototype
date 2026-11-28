import { describe, expect, it } from 'vitest';
import { RECEDE, scatter, VIBE_ENTER_MS, VIBE_PARTS } from './vibeTransition';

// 되풀이해도 같은 값이 나오는 무작위
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const endOf = (pose: { delay: number; duration: number }) => pose.delay + pose.duration;
const behind = [false, false, true, true, false, true, false, false, false, false, false, false];
const rounds = Array.from({ length: 50 }, (_, i) => scatter(behind.length, RECEDE, seeded((i + 1) * 7919), behind));

describe('바이브토크로 들어가는 전환', () => {
  it('2초에 마지막 모듈이 사라진다', () => {
    expect(VIBE_ENTER_MS).toBe(2000);
    rounds.forEach((poses) => expect(Math.max(...poses.map(endOf))).toBeCloseTo(2000));
  });

  it('"Hey Olivia,"가 올라오는 1초에는 모든 모듈이 아직 남아 있다', () => {
    rounds.flat().forEach((pose) => expect((1000 - pose.delay) / pose.duration).toBeLessThan(0.75));
  });

  it('모듈마다 따로 뽑아, 화면 순서대로 사라지지 않는다', () => {
    const ordered = rounds.filter((poses) => poses.every((pose, i) => i === 0 || pose.delay >= poses[i - 1].delay));
    expect(ordered).toHaveLength(0);
  });

  it('함께 사라지는 것도 허용한다', () => {
    const poses = scatter(5, RECEDE, () => 0.5);
    expect(new Set(poses.map((pose) => pose.delay)).size).toBe(1);
  });

  it('인사말 자리의 모듈은 조금 먼저(1.7초 안에) 사라진다', () => {
    rounds.forEach((poses) => {
      poses.filter((_, i) => behind[i]).forEach((pose) => expect(endOf(pose)).toBeLessThanOrEqual(1700));
    });
  });

  it('물러나는 크기가 범위 안이다', () => {
    rounds.flat().forEach(({ scale }) => {
      expect(scale).toBeGreaterThanOrEqual(0.78);
      expect(scale).toBeLessThanOrEqual(0.9);
    });
  });

  it('하나뿐이거나 없어도 된다', () => {
    expect(endOf(scatter(1)[0])).toBeCloseTo(2000);
    expect(scatter(0)).toEqual([]);
  });

  it('바이브토크 자신의 요소는 고르지 않는다', () => {
    expect(VIBE_PARTS).not.toContain('.vt');
  });
});
