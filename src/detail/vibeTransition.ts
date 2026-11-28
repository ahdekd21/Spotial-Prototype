import data from '../data/olivia.json';
import { introTiming } from '../vibe/greetingTiming';

// 바이브토크를 열 때의 깊이 전환. 화면의 UI 모듈이 무작위 순서로 흐려지고 어두워지며 뒤로 물러난다.
// 닫을 때는 같은 방식으로 앞으로 돌아온다. 가장자리 빛이 들어오고 나가는 모션은 SpotlightFull.css의 .sf-vibe.
// "Hey Olivia, what are"가 뜨는 동안 전환이 이어지고, "you"가 올라올 때부터는 바이브토크의 바탕만 남는다.
export const VIBE_ENTER_MS = introTiming(data.persona.name).lines[1][0][0].delay;
export const VIBE_EXIT_MS = 700; // 바이브토크가 걷히기까지

const SPEED = 1.2; // 모듈이 사라지는 빠르기
const BEAT = VIBE_ENTER_MS / SPEED;
// 일부는 바로, 일부는 늦게까지 남다가 "you" 전에 모두 사라진다.
export const RECEDE = {
  start: 0,
  spread: BEAT * 0.42,
  duration: [BEAT * 0.5, BEAT * 0.58],
  ease: 'cubic-bezier(0.4, 0, 0.6, 1)',
} as const;
// 인사말이 뜨는 자리의 모듈은 먼저, 더 짧게 사라진다. 글자 뒤가 밝게 남지 않게.
const HURRY = 0.7; // 길이의 비율
const HURRY_MIDWAY_OPACITY = 0.5;
const TEXT_MARGIN = 12; // 인사말 위아래의 여유(px)
// 먼저 흐려지고 어두워지며, 옅어지는 것은 뒤에 몰린다. 그래야 인사말이 뜨는 동안 모듈이 남아 보인다.
const MIDWAY = { offset: 0.62, opacity: 0.88, blur: 0.45, brightness: 0.8 };
const EMERGE = { start: 120, spread: 300, duration: [500, 700], ease: 'cubic-bezier(0.2, 0.7, 0.2, 1)' } as const;
const SCALE = [0.78, 0.9] as const; // 물러난 크기. 작을수록 멀리 간다.
const BLUR = 18; // 440폭 단위
const BRIGHTNESS = 0.2;

// 따로따로 사라지는 단위. Full, Source View, 이미지 상세, 하단 입력 행, 핸들.
export const VIBE_PARTS = [
  '.sf-hero',
  '.sf-heading',
  '.sf-cell:not(.sf-cell-summary)',
  '.sf-summary li',
  '.sf-glow',
  '.sf-source-type',
  '.sf-source-actions',
  '.sf-source-saved',
  '.sf-source-app',
  '.sf-source-title',
  '.sf-capture',
  '.sf-gallery-track',
  '.sf-gallery-type',
  '.sf-gallery-actions',
  '.sf-gallery-saved',
  '.sf-gallery-app',
  '.sf-gallery-dots',
  '.sf-field',
  '.sf-input button',
  '.sf-handles svg',
].join(', ');

export type Scatter = { delay: number; duration: number; scale: number };

type Timing = { start: number; spread: number; duration: readonly [number, number] };

// 순서를 섞어 시작 시각을 고르게 나눈다. 몰리거나 한꺼번에 사라지지 않게.
// first로 표시한 것들은 섞인 순서 안에서도 맨 앞에 서고, 더 짧게 움직인다.
export function scatter(
  count: number,
  timing: Timing = RECEDE,
  random: () => number = Math.random,
  first: boolean[] = [],
): Scatter[] {
  const queue = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  queue.sort((a, b) => Number(Boolean(first[b])) - Number(Boolean(first[a])));
  const between = (min: number, max: number) => min + (max - min) * random();
  return Array.from({ length: count }, (_, i) => ({
    delay: timing.start + (count > 1 ? (queue.indexOf(i) / (count - 1)) * timing.spread : 0),
    duration: between(...timing.duration) * (first[i] ? HURRY : 1),
    scale: between(...SCALE),
  }));
}

function play(root: HTMLElement, away: boolean, seen = new Map<Element, Keyframe>()) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return [];
  const timing = away ? RECEDE : EMERGE;
  const width = document.documentElement.clientWidth;
  const height = document.documentElement.clientHeight;
  const u = Math.min(width, 402) / 440;

  // 화면 밖에 있는 것은 움직일 필요가 없다.
  const parts = Array.from(root.querySelectorAll<HTMLElement | SVGElement>(VIBE_PARTS))
    .map((element) => ({ element, box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.width && box.bottom > 0 && box.top < height);
  const text = away ? root.querySelector('.vt-greeting')?.getBoundingClientRect() : undefined;
  // 화면 전체를 덮는 것(핸들)은 글자 자리의 모듈로 치지 않는다.
  const behindText = parts.map(
    ({ box }) =>
      text !== undefined &&
      box.height < height * 0.9 &&
      box.top < text.bottom + TEXT_MARGIN &&
      box.bottom > text.top - TEXT_MARGIN,
  );
  const poses = scatter(parts.length, timing, Math.random, behindText);

  return parts.map(({ element, box }, i) => {
    const { delay, duration, scale } = poses[i];
    const style = getComputedStyle(element);
    const filter = style.filter === 'none' ? '' : `${style.filter} `;
    // 화면 가운데를 소실점으로 삼아, 작아지는 만큼 가운데로 모인다.
    // depth는 물러난 정도(0~1)만큼의 자세. 이미 translate로 자리를 잡은 요소는 크기만 바꾼다.
    const pose = (depth: number, opacity: number, blur: number, brightness: number): Keyframe => {
      const size = 1 - (1 - scale) * depth;
      const x = (width / 2 - (box.left + box.width / 2)) * (1 - size);
      const y = (height / 2 - (box.top + box.height / 2)) * (1 - size);
      return {
        opacity,
        filter: `${filter}blur(${BLUR * u * blur}px) brightness(${brightness})`,
        scale: String(size),
        ...(style.translate === 'none' && { translate: `${x}px ${y}px` }),
      };
    };
    const far = pose(1, 0, 1, BRIGHTNESS);
    const opacity = behindText[i] ? HURRY_MIDWAY_OPACITY : MIDWAY.opacity;
    const midway = { ...pose(MIDWAY.offset, opacity, MIDWAY.blur, MIDWAY.brightness), offset: MIDWAY.offset };
    // 지금 모습 쪽의 값은 적지 않아, 그 요소의 지금 모습이 된다(다른 전환 위에 얹힌다).
    return element.animate(away ? [midway, far] : [{ ...(seen.get(element) ?? far), offset: 0 }], {
      delay,
      duration,
      easing: timing.ease,
      fill: away ? 'forwards' : 'backwards',
    });
  });
}

// 모듈을 뒤로 보낸다. 돌려주는 애니메이션을 취소할 때까지 사라진 채로 있다.
export const recede = (root: HTMLElement) => play(root, true);

// 뒤에서 앞으로 돌아온다. 물러나던 도중에 닫으면 지금 보이는 모습에서 출발한다.
export function emerge(root: HTMLElement, receding: Animation[]) {
  const seen = new Map<Element, Keyframe>();
  receding.forEach((animation) => {
    const element = (animation.effect as KeyframeEffect).target;
    if (!element?.isConnected) return;
    const { opacity, filter, scale, translate } = getComputedStyle(element);
    seen.set(element, { opacity, filter, scale, translate });
  });
  receding.forEach((animation) => animation.cancel());
  return play(root, false, seen);
}
