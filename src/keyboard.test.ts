import { describe, expect, it } from 'vitest';
import { expectedKeyboard, keyboardCover, park } from './keyboard';

const phone = { layoutHeight: 932, visualHeight: 932, scale: 1 };

describe('키보드', () => {
  it('닫혀 있으면 가린 높이가 없다', () => {
    expect(keyboardCover(phone)).toBe(0);
    expect(keyboardCover({ ...phone, visualHeight: 880 })).toBe(0);
  });

  it('열리면 아래에서 가린 높이를 알려 준다', () => {
    expect(keyboardCover({ ...phone, visualHeight: 520 })).toBe(412);
  });

  it('확대해서 보이는 영역이 줄어든 것은 키보드가 아니다', () => {
    expect(keyboardCover({ ...phone, visualHeight: 520, scale: 1.8 })).toBe(0);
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


describe('iOS가 화면을 밀지 않게 입력칸 숨기기', () => {
  const field = () => {
    const marks = new Set<string>();
    return {
      marks,
      style: { transform: '' },
      setAttribute: (name: string) => marks.add(name),
      removeAttribute: (name: string) => marks.delete(name),
      getBoundingClientRect: () => ({ top: 880 }),
    };
  };

  it('투명하게 해 화면 위쪽에 두었다가 제자리로 돌린다', () => {
    const element = field();
    const back = park(element as unknown as HTMLElement);
    expect(element.marks.has('data-parked')).toBe(true);
    expect(element.style.transform).toBe('translateY(-800px)');
    back();
    expect(element.marks.size).toBe(0);
    expect(element.style.transform).toBe('');
  });
});
