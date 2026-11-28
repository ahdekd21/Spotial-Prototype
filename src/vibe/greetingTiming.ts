export const LOGO_APPEAR_MS = 1100; // 로고가 천천히 떠오르는 시간
export const UNFOLD_MS = 1450; // 로고에서 입력창이 펼쳐지는 시간(choreography.ts의 UNFOLD)

const WORD_RISE_MS = 950; // 한 단어가 아래에서 올라오며 선명해지는 시간
const CHAR_RISE_MS = 750; // 한 글자가 올라오는 시간
const HELLO_START_MS = 250; // "Hey"가 올라오기 시작
const HELLO_STEP_MS = 180;
const REST_START_MS = 1900; // 로고가 떠오르는 동안 나머지 문장이 이어진다
const WORD_STEP_MS = 150;
const CHAR_SPREAD_MS = 900; // 첫 글자부터 마지막 글자가 출발하기까지
const CHAR_EASE = 1.5; // 클수록 처음에 몰아치고 끝에서 느려진다

type Part = { text: string; delay: number; duration: number };

// 인트로 순서: "Hey Olivia," → 로고 → "what are"(단어) → 둘째 줄(글자) → 로고에서 입력창.
export function introTiming(name: string) {
  const hello = `Hey ${name},`.split(' ').map((text, i) => ({
    text,
    delay: HELLO_START_MS + i * HELLO_STEP_MS,
    duration: WORD_RISE_MS,
  }));
  const middle = ['what', 'are'].map((text, i) => ({
    text,
    delay: REST_START_MS + i * WORD_STEP_MS,
    duration: WORD_RISE_MS,
  }));

  // 둘째 줄은 글자 단위로 후두둑 쏟아지다가 끝에서 느려진다(ease-out).
  const tail = 'you looking for today?'.split(' ');
  const total = tail.join('').length;
  const charStart = REST_START_MS + middle.length * WORD_STEP_MS + 40;
  let index = 0;
  let lastChar = charStart;
  const tailWords: Part[][] = tail.map((word) =>
    Array.from(word, (text) => {
      const x = index / (total - 1);
      index += 1;
      lastChar = Math.round(charStart + CHAR_SPREAD_MS * (1 - (1 - x) ** (1 / CHAR_EASE)));
      return { text, delay: lastChar, duration: CHAR_RISE_MS };
    }),
  );

  const lines: Part[][][] = [[...hello, ...middle].map((part) => [part]), tailWords];
  const logoAt = hello[hello.length - 1].delay + WORD_RISE_MS - 200; // 인사가 거의 자리 잡았을 때
  const inputAt = logoAt + LOGO_APPEAR_MS + 450; // 로고가 다 뜨고 잠시 뒤
  const end = Math.max(lastChar + CHAR_RISE_MS, inputAt + UNFOLD_MS) + 100;
  return { lines, logoAt, inputAt, end };
}
