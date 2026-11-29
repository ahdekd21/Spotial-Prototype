import { describe, expect, it } from 'vitest';
import { expectedKeyboard, keyboardState } from './keyboard';

const phone = { layoutHeight: 932, visualHeight: 932, offsetTop: 0, scale: 1 };

describe('키보드', () => {
  it('닫혀 있으면 아무것도 옮기지 않는다', () => {
    expect(keyboardState(phone)).toEqual({ covered: 0, pan: 0 });
    expect(keyboardState({ ...phone, visualHeight: 880 })).toEqual({ covered: 0, pan: 0 });
  });

  it('열리면 가려진 높이와 화면이 밀린 거리를 알려 준다', () => {
    expect(keyboardState({ ...phone, visualHeight: 520, offsetTop: 340 })).toEqual({ covered: 412, pan: 340 });
  });

  it('확대해서 보이는 영역이 줄어든 것은 키보드가 아니다', () => {
    expect(keyboardState({ ...phone, visualHeight: 520, scale: 1.8 })).toEqual({ covered: 0, pan: 0 });
  });
});

describe('키보드가 올라오기 전의 예상 높이', () => {
  it('지난번에 본 높이를 쓴다', () => {
    expect(expectedKeyboard(932, 390)).toBe(390);
  });

  it('본 적이 없거나 그럴듯하지 않으면 화면의 42%', () => {
    expect(expectedKeyboard(932, 0)).toBe(391);
    expect(expectedKeyboard(932, 90)).toBe(391);
    expect(expectedKeyboard(932, 700)).toBe(391);
  });
});

