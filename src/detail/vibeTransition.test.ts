import { describe, expect, it } from 'vitest';
import data from '../data/olivia.json';
import { introTiming } from '../vibe/greetingTiming';
import { RECEDE, scatter, VIBE_ENTER_MS, VIBE_PARTS } from './vibeTransition';

const timing = { start: 100, spread: 300, duration: [400, 600] as const };

describe('바이브토크 전환의 박자', () => {
  const { lines } = introTiming(data.persona.name);

  it('"you"가 올라오는 순간에 끝난다', () => {
    expect(lines[1][0][0].text.startsWith('y')).toBe(true);
    expect(VIBE_ENTER_MS).toBe(lines[1][0][0].delay);
  });

  it('"what are"가 뜨는 동안에도 남아 있는 모듈이 있고, "you" 전에는 모두 사라진다', () => {
    const ends = scatter(12, RECEDE, () => 0.99).map((pose) => pose.delay + pose.duration);
    const whatAt = lines[0][2][0].delay;
    expect(Math.max(...ends)).toBeGreaterThan(whatAt);
    expect(Math.max(...ends)).toBeLessThanOrEqual(VIBE_ENTER_MS);
  });
});

describe('scatter', () => {
  it('시작 시각을 겹치지 않게 정해진 범위에 고르게 나눈다', () => {
    const delays = scatter(7, timing).map((pose) => pose.delay);
    expect(new Set(delays).size).toBe(7);
    expect([...delays].sort((a, b) => a - b)).toEqual([100, 150, 200, 250, 300, 350, 400]);
  });

  it('화면 순서와 다르게 섞인다', () => {
    const delays = scatter(5, timing, () => 0).map((pose) => pose.delay);
    expect(delays).not.toEqual([...delays].sort((a, b) => a - b));
  });

  it('길이와 물러나는 크기가 범위 안이다', () => {
    scatter(30, timing).forEach(({ duration, scale }) => {
      expect(duration).toBeGreaterThanOrEqual(400);
      expect(duration).toBeLessThanOrEqual(600);
      expect(scale).toBeGreaterThanOrEqual(0.78);
      expect(scale).toBeLessThanOrEqual(0.9);
    });
  });

  it('글자 자리의 모듈은 어떻게 섞여도 먼저 출발해 먼저 끝난다', () => {
    const first = [false, false, true, false, true, false];
    [0, 0.3, 0.6, 0.99].forEach((value) => {
      const poses = scatter(first.length, timing, () => value, first);
      const behind = poses.filter((_, i) => first[i]);
      const others = poses.filter((_, i) => !first[i]);
      const latest = (list: typeof poses, key: (pose: (typeof poses)[number]) => number) => Math.max(...list.map(key));
      expect(latest(behind, (pose) => pose.delay)).toBeLessThan(Math.min(...others.map((pose) => pose.delay)));
      expect(latest(behind, (pose) => pose.delay + pose.duration)).toBeLessThan(
        Math.min(...others.map((pose) => pose.delay + pose.duration)),
      );
    });
  });

  it('하나뿐이거나 없어도 된다', () => {
    expect(scatter(1, timing)[0].delay).toBe(100);
    expect(scatter(0, timing)).toEqual([]);
  });

  it('바이브토크 자신의 요소는 고르지 않는다', () => {
    expect(VIBE_PARTS).not.toContain('.vt');
  });
});
