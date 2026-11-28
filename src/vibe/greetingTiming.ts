export const LOGO_APPEAR_MS = 1100; // 로고가 천천히 떠오르는 시간
export const UNFOLD_MS = 900; // 로고에서 입력창이 펼쳐지는 시간(choreography.ts의 UNFOLD)

const WORD_RISE_MS = 950; // 한 단어가 아래에서 올라오며 선명해지는 시간
const CHAR_RISE_MS = 750; // 한 글자가 올라오는 시간
const HELLO_START_MS = 250; // "Hey"가 올라오기 시작
const HELLO_STEP_MS = 180;
const REST_START_MS = 1900; // 로고가 떠오르는 동안 나머지 문장이 이어진다
const WORD_STEP_MS = 150;
const CHAR_STEP_MS = 70; // "what are"의 글자 간격
const WORD_GAP_MS = 60; // 글자 단위로 갈 때 단어 사이에 더 쉬는 시간
const LINE_PAUSE_MS = 90; // 둘째 줄로 넘어가며 한 박 쉰다
const CHAR_SPREAD_MS = 420; // 마지막 단어의 첫 글자부터 끝 글자가 출발하기까지
const CHAR_EASE = 1.5; // 클수록 처음에 몰아치고 끝에서 느려진다

type Part = { text: string; delay: number; duration: number };

// 인트로 순서: "Hey Olivia," → 로고 → "what are"(글자) → 단어 박자 → 마지막 단어(글자) → 로고에서 입력창.
export function introTiming(name: string) {
  const beat = (words: string[], startAt: number, step: number) =>
    words.map((text, i) => ({ text, delay: startAt + i * step, duration: WORD_RISE_MS }));

  const hello = beat(`Hey ${name},`.split(' '), HELLO_START_MS, HELLO_STEP_MS);
  // "what are"는 글자 하나마다 차례로 떠오른다.
  let next = REST_START_MS;
  const middle: Part[][] = ['what', 'are'].map((word) => {
    const parts = Array.from(word, (text, i) => ({ text, delay: next + i * CHAR_STEP_MS, duration: CHAR_RISE_MS }));
    next += word.length * CHAR_STEP_MS + WORD_GAP_MS;
    return parts;
  });
  const secondStart = next + LINE_PAUSE_MS;
  const second = beat(['you', 'looking', 'for'], secondStart, WORD_STEP_MS);

  // 마지막 단어는 글자 단위로 후두둑 쏟아지다가 끝에서 느려진다(ease-out).
  const last = Array.from('today?');
  const charStart = secondStart + second.length * WORD_STEP_MS + 40;
  const tail: Part[] = last.map((text, i) => {
    const x = i / (last.length - 1);
    const delay = Math.round(charStart + CHAR_SPREAD_MS * (1 - (1 - x) ** (1 / CHAR_EASE)));
    return { text, delay, duration: CHAR_RISE_MS };
  });
  const lastChar = tail[tail.length - 1].delay;

  const single = (parts: Part[]) => parts.map((part) => [part]);
  const lines: Part[][][] = [[...single(hello), ...middle], [...single(second), tail]];
  const logoAt = hello[hello.length - 1].delay + WORD_RISE_MS - 200; // 인사가 거의 자리 잡았을 때
  const inputAt = logoAt + LOGO_APPEAR_MS + 450; // 로고가 다 뜨고 잠시 뒤
  const end = Math.max(lastChar + CHAR_RISE_MS, inputAt + UNFOLD_MS) + 100;
  return { lines, logoAt, inputAt, end };
}
