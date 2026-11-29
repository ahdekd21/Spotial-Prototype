// 아이폰의 키보드. iOS는 가려질 입력창에 들어가면 화면을 통째로 밀어 올린다. 그러면 문서가 키보드 윗선에서 끝나
// 바탕이 뚝 끊기고, 밀렸다가 되돌아오는 동안 화면이 버벅인다. 그래서 밀리지 않게 막고, 바탕은 키보드 뒤까지
// 그대로 둔 채 입력창만 키보드 위로 올린다.
const SMALLEST = 80; // 이보다 작은 차이는 브라우저 막대 같은 것이다.
const USUAL = 0.42; // 키보드를 아직 본 적이 없을 때, 가릴 것으로 보는 화면 높이의 비율
const WAIT_MS = 1000; // 이때까지 키보드가 안 보이면 올라오지 않는 것으로 본다(블루투스 키보드 등).
const TAP_MS = 600; // 누른 뒤 이 안에 들어간 초점은 손으로 누른 것으로 본다.
const MEMORY = 'spotial.keyboard';

export const KEYBOARD_EVENT = 'spotial:keyboard'; // --keyboard가 바뀔 때마다 window에 알린다.
// 키보드 위의 입력 행은 아이폰의 입력 보조 막대(∧ ∨ ✓)와 같은 너비다. 막대가 좌우에서 떨어진 거리(pt).
export const KEYBOARD_SIDE = 20;

type Viewport = { layoutHeight: number; visualHeight: number; offsetTop: number; scale: number };

export function keyboardState({ layoutHeight, visualHeight, offsetTop, scale }: Viewport) {
  const covered = Math.round(layoutHeight - visualHeight);
  const open = scale <= 1.01 && covered > SMALLEST;
  // covered: 아래에서 가려진 높이, pan: 화면이 위로 밀린 거리
  return open ? { covered, pan: Math.max(0, Math.round(offsetTop)) } : { covered: 0, pan: 0 };
}

// 키보드가 올라오기 전에 예상하는 높이. 지난번에 본 값이 그럴듯하면 그것을 쓴다.
export function expectedKeyboard(layoutHeight: number, remembered: number) {
  const plausible = remembered > layoutHeight * 0.25 && remembered < layoutHeight * 0.6;
  return plausible ? remembered : Math.round(layoutHeight * USUAL);
}

const isTextField = (target: EventTarget | null): target is HTMLElement =>
  target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && target.type === 'text');

const recall = () => {
  try {
    return Number(window.localStorage.getItem(MEMORY)) || 0;
  } catch {
    return 0; // 저장소를 못 쓰는 브라우저
  }
};
const remember = (covered: number) => {
  try {
    window.localStorage.setItem(MEMORY, String(covered));
  } catch {
    // 기억하지 못해도 다음에 다시 예상한다.
  }
};

// <html>에 --keyboard, --pan과 data-keyboard를 맞춘다.
export function watchKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const root = document.documentElement;
  // 화면에 키보드가 올라오는 아이폰·아이패드
  const onScreen = CSS.supports('-webkit-touch-callout', 'none') && window.matchMedia('(pointer: coarse)').matches;
  const layoutHeight = () => Math.max(root.clientHeight, window.innerHeight);
  let waiting = 0; // 올라오기를 기다리는 타이머
  let tapped: { on: Element; at: number } | null = null; // 마지막으로 누른 곳

  const show = (covered: number, pan: number) => {
    root.style.setProperty('--keyboard', `${covered}px`);
    root.style.setProperty('--pan', `${pan}px`);
    root.toggleAttribute('data-keyboard', covered > 0);
    window.dispatchEvent(new Event(KEYBOARD_EVENT));
  };
  const stopWaiting = () => {
    window.clearTimeout(waiting);
    waiting = 0;
  };
  const apply = () => {
    const state = keyboardState({
      layoutHeight: layoutHeight(),
      visualHeight: viewport.height,
      offsetTop: viewport.offsetTop,
      scale: viewport.scale,
    });
    // 입력창에 들어가 있지 않으면 키보드가 내려가는 중이다.
    if (!isTextField(document.activeElement)) return show(0, 0);
    if (state.covered) {
      stopWaiting();
      if (onScreen) remember(state.covered);
    } else if (waiting) return; // 아직 올라오기 전
    show(state.covered, state.pan);
  };

  // 손가락은 떼고 나서, 마우스는 누르는 순간에 초점이 옮겨 가므로 둘 다 적어 둔다.
  const note = ({ target }: Event) => {
    tapped = target instanceof Element ? { on: target, at: performance.now() } : null;
  };
  document.addEventListener('pointerdown', note, true);
  document.addEventListener('pointerup', note, true);
  // 키보드 없이 초점만 있는 입력창은 누르면 새로 들어가게 해, 위의 처리가 똑같이 걸리게 한다.
  document.addEventListener(
    'pointerdown',
    ({ target }) => {
      if (!onScreen || target !== document.activeElement || !isTextField(target)) return;
      if (!root.hasAttribute('data-keyboard')) target.blur();
    },
    true,
  );
  document.addEventListener('focusin', ({ target }) => {
    if (!onScreen || !isTextField(target)) return;
    // iOS는 투명한 입력창을 보이게 하려고 화면을 밀지 않는다. 들어가는 순간에만 투명하게 한다.
    const { opacity } = target.style;
    target.style.opacity = '0';
    window.setTimeout(() => (target.style.opacity = opacity));
    // iOS는 손으로 눌러 들어갈 때에만 키보드를 올린다. 코드가 옮긴 초점에는 먼저 올라가지 않는다.
    const field = tapped?.on.closest('label') ?? tapped?.on;
    if (!tapped || performance.now() - tapped.at > TAP_MS || !field?.contains(target)) return;
    // 높이는 키보드가 다 올라온 뒤에야 알 수 있어, 예상한 높이로 먼저 함께 올라간다.
    stopWaiting();
    waiting = window.setTimeout(() => {
      waiting = 0;
      apply();
    }, WAIT_MS);
    show(expectedKeyboard(layoutHeight(), recall()), 0);
  });
  document.addEventListener('focusout', ({ target, relatedTarget }) => {
    if (!isTextField(target) || isTextField(relatedTarget)) return;
    stopWaiting();
    show(0, 0); // 키보드와 함께 내려간다.
    if (onScreen) window.scrollTo(0, 0); // iOS 26에서 화면이 밀린 채 남는 일이 있다(WebKit 297779).
  });

  apply();
  viewport.addEventListener('resize', apply);
  viewport.addEventListener('scroll', apply);
}
