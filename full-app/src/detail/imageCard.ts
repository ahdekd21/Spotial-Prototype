// Feed·Summary 카드의 이미지를 누르면, 카드가 이미지 상세의 틀(피그마 357:13, 384×592)로 천천히 모핑하고
// 눌렀던 이미지가 그 안을 채운다. 돌아올 때는 같은 길을 거꾸로 가서, 들어온 그 카드(Feed면 Feed, Summary면 Summary)가 된다.
// 카드의 바탕은 Feed 카드와 같은 그라디언트(field.ts)를 화면에 고정해 비춘다. 카드가 어디에 있든 이어져 보인다.
// 핸들은 같은 진행(e)과 카드의 모양을 받아, 카드의 테두리를 따라 손잡이 자리로 간다(feed-handles.js).
import { cardField, type CardSnapshot, type Field } from './cardSplit';
import { cubicBezier } from './ease';
import { HERO_BEZIER } from './heroTransition';
import { morphShape, type Shape } from './sourceMorph';
import { squirclePath } from './squircle';

export const IMAGE_CARD_MS = 900;
const ease = cubicBezier(...HERO_BEZIER);

// 440폭 피그마 단위
export const IMAGE_FRAME = { left: 28, top: 212, width: 384, height: 592, radius: 54, smoothing: 0.7 };
// Feed 카드의 모서리(둥근 사각형에 가깝다)
const SHELL_SMOOTHING = 0.6;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function frameShape(unit: number): Shape {
  const { left, top, width, height, radius, smoothing } = IMAGE_FRAME;
  const round = radius * unit;
  return { left: left * unit, top: top * unit, width: width * unit, height: height * unit, radii: [round, round, round, round], smoothing };
}

// 틀 안의 카드 그라디언트가 놓이는 자리, 그리고 화면 뒤쪽을 덮는 그라디언트의 자리(위에서부터)
export function frameField(unit: number): Field {
  const shape = frameShape(unit);
  return cardField({ box: shape, width: IMAGE_FRAME.width * unit, height: IMAGE_FRAME.height * unit });
}

type Play = {
  card: HTMLElement; // 모핑하는 틀(바탕 그라디언트 + 이미지)
  track: HTMLElement; // 틀 안의 이미지 줄
  back: HTMLElement; // 화면 뒤쪽의 그라디언트
  chrome: HTMLElement[]; // 칩, 단추, 글
  unit: number;
  shell: CardSnapshot; // Feed 카드의 자리
  closing: boolean;
  onProgress?: (e: number, shape: Shape, unit: number) => void; // 0은 카드, 1은 틀
  onNear?: () => void; // 카드에 거의 닿았을 때(닫을 때)
  onDone: () => void;
};

export function placeImageCard(play: Pick<Play, 'card' | 'track' | 'back' | 'unit'>, e: number, shell?: CardSnapshot) {
  const { card, track, back, unit } = play;
  const to = frameShape(unit);
  const toField = frameField(unit);
  const from: Shape = shell
    ? { ...shell.box, radii: new Array(4).fill(shell.radius) as Shape['radii'], smoothing: SHELL_SMOOTHING }
    : to;
  const fromField = shell ? cardField(shell) : toField;
  const shape = morphShape(from, to, e);
  const field = {
    left: mix(fromField.left, toField.left, e),
    top: mix(fromField.top, toField.top, e),
    width: mix(fromField.width, toField.width, e),
    height: mix(fromField.height, toField.height, e),
  };
  Object.assign(card.style, {
    left: `${shape.left}px`,
    top: `${shape.top}px`,
    width: `${shape.width}px`,
    height: `${shape.height}px`,
    clipPath: `path('${squirclePath(shape.width, shape.height, shape.radii, shape.smoothing)}')`,
    backgroundPosition: `${field.left - shape.left}px ${field.top - shape.top}px`,
    backgroundSize: `${field.width}px ${field.height}px`,
  });
  // 이미지는 카드가 틀에 가까워질 때 채워 들어온다. 살짝 커졌다가 자리를 잡는다.
  const shown = clamp((e - 0.3) / 0.55);
  // 이미지가 다 덮으면 바탕은 걷는다. 모서리의 안티앨리어싱에 바탕의 연두가 테두리처럼 비친다.
  card.toggleAttribute('data-filled', shown >= 1);
  track.style.opacity = String(shown);
  track.style.scale = String(1.07 - 0.07 * shown);
  back.style.opacity = String(clamp(e / 0.85));
  return shape;
}

export function playImageCard(play: Play) {
  const { card, track, back, chrome, unit, shell, closing } = play;
  const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animations: Animation[] = [];
  let cancelled = false;
  let frame = 0;
  let near = false;

  // 움직이는 동안 이미지 줄은 가만히 둔다. 크기가 바뀔 때 스크롤 스냅이 이웃 이미지로 다시 붙어 좌우로 흔들렸다.
  const pinned = track.scrollLeft;
  const lock = () => {
    track.style.overflowX = 'hidden';
    track.style.scrollSnapType = 'none';
    track.scrollLeft = pinned;
  };
  const unlock = () => {
    track.style.overflowX = '';
    track.style.scrollSnapType = '';
    track.scrollLeft = pinned;
  };
  lock();
  placeImageCard({ card, track, back, unit }, closing ? 1 : 0, shell);

  const run = () => {
    if (cancelled) return;
    // 글과 단추는 올라오며 선명해진다. 닫을 때는 카드보다 먼저 빠르게 걷힌다.
    chrome.forEach((element, i) => {
      if (instant) return;
      animations.push(
        closing
          ? element.animate([{}, { opacity: 0 }], { duration: 220, delay: i * 14, easing: 'ease-out', fill: 'forwards' })
          : element.animate(
              [{ opacity: 0, translate: `0 ${8 * unit}px`, filter: 'blur(6px)', offset: 0 }],
              { duration: 560, delay: 380 + Math.random() * 280, easing: 'cubic-bezier(0.16, 0.84, 0.3, 1)', fill: 'backwards' },
            ),
      );
    });
    // 시계는 첫 프레임에서 켠다. 이미지를 읽느라 늦어진 만큼 모핑이 줄어들지 않게.
    let start = 0;
    const step = (now: number) => {
      if (!start) start = now;
      const t = instant ? 1 : clamp((now - start) / IMAGE_CARD_MS);
      const e = closing ? 1 - ease(t) : ease(t);
      lock();
      const shape = placeImageCard({ card, track, back, unit }, e, shell);
      play.onProgress?.(e, shape, unit);
      if (closing && !near && e < 0.12) {
        near = true;
        play.onNear?.();
      }
      if (t < 1) frame = requestAnimationFrame(step);
      else {
        if (!closing) unlock();
        play.onDone();
      }
    };
    frame = requestAnimationFrame(step);
  };

  // 눌렀던 이미지가 그려질 수 있을 때 시작한다. 읽는 동안 틀은 카드 그 자리에 그대로 있다.
  const shown = track.querySelector<HTMLImageElement>('[data-on] img') ?? track.querySelectorAll('img')[Math.round(pinned / (track.clientWidth || 1))];
  if (closing || !shown || instant) run();
  else {
    const wait = new Promise((resolve) => window.setTimeout(resolve, 400));
    Promise.race([shown.decode?.().catch(() => {}) ?? Promise.resolve(), wait]).then(run);
  }
  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
    animations.forEach((animation) => animation.cancel());
    unlock();
  };
}
