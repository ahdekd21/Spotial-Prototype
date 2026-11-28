export const WORD_RISE_MS = 800; // 한 단어가 아래에서 올라오며 선명해지는 시간
export const LOGO_APPEAR_MS = 1100; // 로고가 천천히 떠오르는 시간

const HELLO_START_MS = 250; // "Hey"가 올라오기 시작
const HELLO_STEP_MS = 160;
const REST_START_MS = 1700; // 로고가 떠오르는 동안 나머지 문장이 이어진다
const REST_STEP_MS = 110;

// 인트로 순서: "Hey Olivia," → 로고 → 나머지 문장 → 로고에서 입력창.
export function introTiming(name: string) {
  let hello = HELLO_START_MS;
  let rest = REST_START_MS;
  let greeted = false; // 쉼표까지가 첫 인사
  const lines = [`Hey ${name}, what are`, 'you looking for today?'].map((line) =>
    line.split(' ').map((word) => {
      const delay = greeted ? rest : hello;
      if (greeted) rest += REST_STEP_MS;
      else hello += HELLO_STEP_MS;
      greeted ||= word.endsWith(',');
      return { word, delay };
    }),
  );

  const helloShown = hello - HELLO_STEP_MS + WORD_RISE_MS;
  const logoAt = helloShown - 150; // 인사가 거의 자리 잡았을 때
  const inputAt = logoAt + LOGO_APPEAR_MS + 600; // 로고가 다 뜨고 잠시 뒤
  const wordsShown = rest - REST_STEP_MS + WORD_RISE_MS;
  return { lines, logoAt, inputAt, end: Math.max(wordsShown, inputAt + 650) + 100 };
}
