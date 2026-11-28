import { describe, expect, it } from 'vitest';
import { noticeTiming } from './Notice';
import { riseSettleMs } from './typeMotion';

describe('못 알아들었을 때의 안내', () => {
  const timing = noticeTiming("I didn't quite catch that. Try again, type it out, or try asking...");

  it('첫 문장과 나머지를 두 줄로 나눈다', () => {
    expect(timing.first).toBe("I didn't quite catch that.");
    expect(timing.rest).toBe('Try again, type it out, or try asking...');
  });

  it('첫 문장이 자리 잡은 뒤에 둘째 줄이, 그 뒤에 예시 질문이 차례로 올라온다', () => {
    expect(timing.restAt).toBeGreaterThan(riseSettleMs(timing.first));
    expect(timing.suggestionAt(0)).toBeGreaterThan(timing.restAt);
    expect(timing.suggestionAt(2)).toBeGreaterThan(timing.suggestionAt(1));
  });

  it('한 문장이면 기다리지 않는다', () => {
    expect(noticeTiming('Microphone access is off.')).toMatchObject({ rest: '', restAt: 0 });
  });
});
