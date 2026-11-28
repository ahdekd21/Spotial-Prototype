// 상단 이미지 상세의 전환. Full이 아래로 빠르게 미끄러져 내려가며(이즈아웃) 이미지가 제자리를 잡는다.
// 시작은 Full의 모습 그대로(대표 이미지 y0~275, 위젯 y217), 끝은 103:192(이미지 y88~792, 위젯 y837).
export const HERO_OPEN_MS = 1000;
export const HERO_CLOSE_MS = 750;
// 부드럽게 출발해 길게 감속하는 이즈아웃. 핸들도 같은 곡선을 쓴다.
export const HERO_BEZIER = [0.25, 0.75, 0.15, 1] as const;
const EASE = `cubic-bezier(${HERO_BEZIER.join(', ')})`;

export const GRID_DROP = 837 - 217; // 위젯이 내려가는 거리(440폭 단위)
const HERO = { w: 440, h: 275.3 };
const FRAME = { top: 88, w: 440, h: 704 }; // 상세의 이미지 자리

type Box = { left: number; top: number; width: number; height: number };

// 이미지를 원래 비율 그대로 자리 가운데에 놓았을 때의 상자.
export function containBox(ratio: number): Box {
  const width = Math.min(FRAME.w, FRAME.h * ratio);
  const height = width / ratio;
  return { left: (FRAME.w - width) / 2, top: FRAME.top + (FRAME.h - height) / 2, width, height };
}

// Full의 대표 이미지 자리. scrolled만큼 위로 올라가 있다.
export const heroBox = (scrolled: number): Box => ({ left: 0, top: -scrolled, width: HERO.w, height: HERO.h });

const px = (box: Box, u: number) => ({
  left: `${box.left * u}px`,
  top: `${box.top * u}px`,
  width: `${box.width * u}px`,
  height: `${box.height * u}px`,
});

// root 안의 요소들을 한 번에 움직인다. 돌려주는 함수는 움직임을 멈추고 되돌린다.
export function playHeroTransition(root: HTMLElement, index: number, closing: boolean) {
  const u = root.clientWidth / 440;
  const full = root.parentElement?.querySelector<HTMLElement>('.sf:not(.sf-source) .sf-scroll');
  const scrolled = (full?.scrollTop ?? 0) / u;
  const duration = closing ? HERO_CLOSE_MS : HERO_OPEN_MS;
  const animations: Animation[] = [];

  // 값은 [Full 모습, 상세 모습] 순서로 적는다. 닫을 때는 거꾸로 간다.
  const move = (element: Element | null | undefined, frames: Keyframe[]) => {
    if (!element) return;
    const ordered = closing ? [...frames].reverse().map((f) => ({ ...f, offset: f.offset == null ? f.offset : 1 - f.offset })) : frames;
    animations.push(element.animate(ordered, { duration, easing: EASE, fill: 'both' }));
  };

  const grid = root.querySelector('.sf-peek-grid');
  move(grid, [
    { transform: `translateY(${-(GRID_DROP + scrolled) * u}px)`, opacity: 1 },
    { transform: 'translateY(0px)', opacity: 0.5 },
  ]);
  move(root.querySelector('.sf-peek-shade'), [{ opacity: 0 }, { opacity: 1 }]);
  move(root.querySelector('.sf-peek-title'), [
    { transform: `translateY(${-scrolled * u}px)`, opacity: 1 },
    { opacity: 0, offset: 0.35 },
    { transform: `translateY(${(GRID_DROP - scrolled) * u}px)`, opacity: 0 },
  ]);
  root.querySelectorAll('[data-chrome]').forEach((element) => {
    move(element, [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: element.matches('[data-dim]') ? 0.5 : 1 }]);
  });

  // 움직이는 동안은 이미지 한 장(ghost)이 대표 이미지 자리와 상세 자리를 오간다.
  const track = root.querySelector<HTMLElement>('.sf-gallery-track');
  const ghost = root.querySelector<HTMLElement>('.sf-ghost');
  const shown = track?.querySelectorAll('figure')[index]?.querySelector('img');
  if (track && ghost && shown?.getAttribute('src')) {
    // 새로 만든 img는 아직 크기를 모를 수 있어, 같은 파일을 이미 불러온 img(Full의 대표 이미지)에서 읽는다.
    const loaded = Array.from(document.images).find((image) => image.src === shown.src && image.naturalWidth);
    const ratio = loaded ? loaded.naturalWidth / loaded.naturalHeight : FRAME.w / FRAME.h;
    ghost.querySelector('img')!.src = shown.src;
    ghost.style.display = 'block';
    track.style.visibility = 'hidden';
    move(ghost, [px(heroBox(scrolled), u), px(containBox(ratio), u)]);
    move(ghost.querySelector('span'), [{ opacity: 1 }, { opacity: 0 }]);
  }

  // 닫힐 때는 마지막에 아래의 Full로 겹쳐 사라진다(다른 이미지를 보던 중이어도 자연스럽게).
  if (closing) {
    animations.push(
      root.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration, fill: 'both' }),
    );
  }

  const settle = () => {
    animations.forEach((animation) => animation.cancel());
    if (ghost) ghost.style.display = '';
    if (track) track.style.visibility = '';
  };
  if (!closing) Promise.all(animations.map((a) => a.finished)).then(settle, () => {});
  return settle;
}
