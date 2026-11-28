// 참고 영상(FRA_MOTION_DESIGN)의 렌즈 초점 모션을 캔버스로 옮긴 것.
// 1) 문장 전체가 크게 번진 빛으로 떠오르고  2) 한 덩어리로 모이며 글자꼴이 비치고
// 3) 초점면 하나가 대각선으로 훑는다. 흐림 정도는 거리에 따라 끊김 없이 변한다.

// 흐림 단계(CSS px)와 그 색. 흐릴수록 푸르다. 이웃한 두 단계를 섞어 중간 흐림을 만든다.
const SIGMA = [0, 0.7, 1.5, 2.6, 4.2, 6.4, 9.5, 14];
const COLOR = ['#ffffff', '#f4faff', '#dcedff', '#bedcfa', '#9ac6ef', '#7db1e3', '#6c9fd4', '#5f8fc4'];

const DELAY = 200; // 시작 전 지연. 전체 길이는 DELAY + SWEEP[1]
const APPEAR = [0, 380]; // 빛이 떠오름
const GATHER = [250, 800]; // 번진 빛이 모임
const SWEEP = [760, 2050]; // 초점이 훑음
const SOFT = 0.62; // 초점이 맞은 곳에서 최대 흐림까지의 거리(문장 폭 대비)
const TILT = 0.85; // 초점면의 기울기: 아래쪽이 위쪽보다 먼저 선명해진다
const FAR = 20000; // 그림자만 남기려고 원본 글자를 화면 밖에 그리는 거리

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const phase = (t: number, [from, to]: number[]) => clamp((t - from) / (to - from));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Glyph = { char: string; x: number; y: number };

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// 화면의 실제 글자 위치를 그대로 읽어, 모션이 끝나고 글자로 바뀔 때 어긋나지 않게 한다.
function readGlyphs(text: HTMLElement, origin: DOMRect, ascent: number) {
  const glyphs: Glyph[] = [];
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const value = node.textContent ?? '';
    for (let i = 0; i < value.length; i += 1) {
      if (!value[i].trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = range.getBoundingClientRect();
      glyphs.push({ char: value[i], x: box.left - origin.left, y: box.top - origin.top + ascent });
    }
  }
  return glyphs;
}

// canvas 위에 text 요소의 초점 모션을 그린다. 돌려주는 함수를 부르면 멈춘다.
export function playFocusIntro(canvas: HTMLCanvasElement, text: HTMLElement, leftToRight: boolean) {
  let frame = 0;
  let stopped = false;
  const style = getComputedStyle(text);
  const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

  document.fonts.load(font).then(() => {
    const out = canvas.getContext('2d');
    if (stopped || !out) return;

    const origin = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.round(origin.width * ratio);
    const height = Math.round(origin.height * ratio);
    canvas.width = width;
    canvas.height = height;

    out.font = font;
    const glyphs = readGlyphs(text, origin, out.measureText('H').fontBoundingBoxAscent);
    if (!glyphs.length) return;

    // 흐림 단계마다 문장을 한 번씩 미리 그려 둔다.
    // canvas의 filter는 사파리에서 안 되므로 그림자(shadowBlur)로 흐림을 만든다.
    const levels = SIGMA.map((sigma, i) => {
      const level = makeCanvas(width, height);
      const context = level.getContext('2d')!;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.font = font;
      context.fillStyle = COLOR[i];
      if (sigma) {
        context.shadowColor = COLOR[i];
        context.shadowBlur = sigma * 2 * ratio;
        context.shadowOffsetX = FAR * ratio;
      }
      // 중간 이상으로 흐린 단계는 두 번 겹쳐 번진 빛이 묻히지 않게 한다.
      for (let pass = i >= 3 ? 2 : 1; pass > 0; pass -= 1) {
        for (const glyph of glyphs) context.fillText(glyph.char, glyph.x - (sigma ? FAR : 0), glyph.y);
      }
      return level;
    });

    // 초점면이 움직이는 축: 글자 상자 위의 대각선. u=1이 먼저 선명해지는 쪽.
    const xs = glyphs.map((glyph) => glyph.x);
    const ys = glyphs.map((glyph) => glyph.y);
    const size = parseFloat(style.fontSize);
    const box = {
      left: Math.min(...xs),
      right: Math.max(...xs) + size * 0.6,
      top: Math.min(...ys) - size,
      bottom: Math.max(...ys) + size * 0.3,
    };
    const length = Math.hypot(1, TILT);
    const axis = { x: (leftToRight ? -1 : 1) / length, y: TILT / length };
    const centre = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
    const span = (box.right - box.left) * Math.abs(axis.x) + (box.bottom - box.top) * Math.abs(axis.y);
    // u 위치의 캔버스 좌표
    const at = (u: number) => [
      (centre.x + axis.x * (u - 0.5) * span) * ratio,
      (centre.y + axis.y * (u - 0.5) * span) * ratio,
    ];
    const [x0, y0] = at(-0.5);
    const [x1, y1] = at(1.5);

    const layer = makeCanvas(width, height);
    const brush = layer.getContext('2d')!;
    const STOPS = 32;
    const start = performance.now();

    const draw = (now: number) => {
      const t = now - start - DELAY;
      const appear = smooth(phase(t, APPEAR));
      const gather = smooth(phase(t, GATHER));
      const sweep = smooth(phase(t, SWEEP));
      const widest = mix(mix(13.5, 4.6, gather), 3, sweep);
      const focus = mix(1 + SOFT, -0.05, sweep);

      // 축 위 지점마다 흐림 정도를 단계 번호(소수)로 바꾼다.
      const index = Array.from({ length: STOPS + 1 }, (_, s) => {
        const u = -0.5 + (2 * s) / STOPS;
        // 모이는 동안에는 반대쪽 끝(영상의 B)이 먼저 형태를 드러낸다.
        const uneven = 1 + 0.45 * clamp(u) * (1 - sweep) * (1 - 0.4 * gather);
        const sigma = widest * uneven * clamp((focus - u) / SOFT) ** 0.9;
        const upper = SIGMA.findIndex((value) => value >= sigma);
        if (upper === 0) return 0;
        if (upper < 0) return SIGMA.length - 1;
        return upper - 1 + (sigma - SIGMA[upper - 1]) / (SIGMA[upper] - SIGMA[upper - 1]);
      });

      out.globalCompositeOperation = 'source-over';
      out.clearRect(0, 0, width, height);
      out.globalCompositeOperation = 'lighter';
      levels.forEach((level, i) => {
        const weights = index.map((value) => Math.max(0, 1 - Math.abs(value - i)));
        if (!weights.some((weight) => weight > 0)) return;
        const gradient = brush.createLinearGradient(x0, y0, x1, y1);
        weights.forEach((weight, s) => gradient.addColorStop(s / STOPS, `rgb(0 0 0 / ${weight})`));
        brush.globalCompositeOperation = 'source-over';
        brush.clearRect(0, 0, width, height);
        brush.drawImage(level, 0, 0);
        brush.globalCompositeOperation = 'destination-in';
        brush.fillStyle = gradient;
        brush.fillRect(0, 0, width, height);
        out.globalAlpha = appear;
        out.drawImage(layer, 0, 0);
      });
      // 선명해진 글자 둘레의 옅은 푸른 번짐. 끝에서는 사라진다.
      out.globalAlpha = 0.4 * appear * Math.sin(Math.PI * sweep);
      out.drawImage(levels[5], 0, 0);
      out.globalAlpha = 1;

      // 영상처럼 아주 살짝 다가온다.
      canvas.style.transform = `scale(${mix(1.045, 1, smooth(phase(t, [0, SWEEP[1]])))})`;
      if (t < SWEEP[1]) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
  });

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
}
