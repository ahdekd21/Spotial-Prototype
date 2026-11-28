const START_MS = 250; // 첫 글자까지
const STEP_MS = 45; // 글자 간격
const COMMA_PAUSE_MS = 220; // 쉼표 뒤에 한 박자
export const TYPE_FOCUS_MS = 650; // 한 글자가 흐림에서 선명해지는 시간

// 인사말을 줄과 글자로 나누고, 글자마다 타이핑되는 시점을 정한다.
export function greetingTiming(name: string) {
  let at = START_MS;
  let last = at;
  const lines = [`Hey ${name}, what are`, 'you looking for today?'].map((line) =>
    Array.from(line, (char) => {
      const delay = at;
      last = delay;
      at += STEP_MS + (char === ',' ? COMMA_PAUSE_MS : 0);
      return { char, delay };
    }),
  );
  return { lines, total: last + TYPE_FOCUS_MS };
}
