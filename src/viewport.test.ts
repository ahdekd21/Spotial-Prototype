import { describe, expect, it } from 'vitest';
import { appHeight } from './viewport';

// 아이폰 16 Plus: 430×932, 홈 화면 앱에서 높이가 873으로 잡힌 경우
const plus = { standalone: true, screenHeight: 932, innerWidth: 430, innerHeight: 873 };

describe('화면 높이', () => {
  it('홈 화면 앱에서 짧게 잡히면 기기 화면 높이를 쓴다', () => {
    expect(appHeight(plus)).toBe(932);
  });

  it('이미 가득 차 있거나, Safari이거나, 가로 방향이면 손대지 않는다', () => {
    expect(appHeight({ ...plus, innerHeight: 932 })).toBeNull();
    expect(appHeight({ ...plus, standalone: false, innerHeight: 750 })).toBeNull();
    expect(appHeight({ ...plus, innerWidth: 932, innerHeight: 430 })).toBeNull();
  });
});
