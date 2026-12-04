// 왼쪽 위의 빛(color) 및 스팟 활성화 검은 언덕(black): 현실의 맥락을 끌어오는 어포던스
// (피그마 "1130 정헌 개발 명령"의 "Spotial Active" 219:153 및 스팟활성화.svg).
// 화면 가장자리에서 아주 옅은 빛(또는 검은 막)이 연기처럼 뿜어져 나온다.
// 아이폰 Safari는 큰 SVG 필터·마스크를 제대로 그리지 못하므로(잘린 선이 생긴다), 흐림까지 캔버스에 미리 그린다.
// 움직임은 entry-asset/feed-edge.css의 .edge-core, .edge-wisp가 transform과 불투명도로만 준다.
(() => {
  // .edge-wrap이 덮는 자리(피그마 좌표를 위로 맞춘 것): x -56..120, y -44..380
  const VIEW = { x: -56, y: -44, w: 176, h: 424 };
  const SCALE = 1.5;
  const W = Math.round(VIEW.w * SCALE);
  const H = Math.round(VIEW.h * SCALE);

  // 피그마 벡터는 눕혀 둔 모양이다: 화면의 x = height - ly, y = bottom - lx
  const NODE = { width: 334.513, height: 31.326, bottom: 336.513 };
  const OUTLINE = "M168.791 0C177.259 0 186.468 0 205.429 10.947C223.903 21.613 247.07 29.104 274.718 29.104" +
    "C320.974 29.104 334.513 6.238 334.513 6.238L334.513 31.326L0 31.326C0 31.326 11.582 31.33 33.282 30.762" +
    "C88.564 29.876 113.41 21.768 132.154 10.947C151.114 0 160.323 0 168.791 0Z";

  // 스팟 활성화 블랙 언덕(피그마 스팟활성화.svg filter2_f / filter3_f 원본 기하):
  // 상·하단 소멸 끝이 앱스크린 우측 경계선(x=0)에 접선으로 매끄럽게 이어지도록 단조 곡선 정리
  const BLACK_CORE_PATH =
    "M0 32.0C0 68.0 0.8 110.0 12.0 132.8C22.8 151.3 23.0 157.7 23.0 165.8" +
    "L23.0 167.3C23.0 175.4 22.8 183.2 12.0 202.6C0.8 225.4 0 267.4 0 303.4Z";
  const BLACK_BLOOM_PATH =
    "M0 79.22C0.5 96.0 2.0 130.9 19.473 144.403C36.892 156.76 37 160.998 37 166.436" +
    "L36.962 167.438C36.962 172.837 36.962 178.069 19.473 191.038C2.0 204.5 0.5 239.4 0 256.22Z";

  const LIME = [206, 255, 91];
  const CYAN = [194, 251, 255];
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const makeCanvas = () => Object.assign(document.createElement("canvas"), { width: W, height: H });

  /** 외곽선이 덮는 정도(0..1). 화면 밖(왼쪽)으로도 이어 그려, 흐려도 가장자리가 어두워지지 않는다. */
  function coverage() {
    const ctx = makeCanvas().getContext("2d", { willReadFrequently: true });
    ctx.setTransform(SCALE, 0, 0, SCALE, -VIEW.x * SCALE, -VIEW.y * SCALE);
    ctx.fillStyle = "#fff";
    ctx.fillRect(VIEW.x, NODE.bottom - NODE.width, -VIEW.x, NODE.width);
    ctx.transform(0, -1, -1, 0, NODE.height, NODE.bottom);
    ctx.fill(new Path2D(OUTLINE));
    const data = ctx.getImageData(0, 0, W, H).data;
    const out = new Float32Array(W * H);
    for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] / 255;
    return out;
  }

  /** 스팟 활성화 블랙 언덕용 슬릭한 외곽 커버리지 (좌측 x<0 베젤 영역까지 연속 채움) */
  function coverageDirect(pathStr, yMin, yMax) {
    const ctx = makeCanvas().getContext("2d", { willReadFrequently: true });
    ctx.setTransform(SCALE, 0, 0, SCALE, -VIEW.x * SCALE, -VIEW.y * SCALE);
    ctx.fillStyle = "#fff";
    ctx.fillRect(VIEW.x, yMin, -VIEW.x + 0.5, yMax - yMin);
    ctx.fill(new Path2D(pathStr));
    const data = ctx.getImageData(0, 0, W, H).data;
    const out = new Float32Array(W * H);
    for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] / 255;
    return out;
  }

  // 상자 흐림 세 번으로 가우시안(표준편차 sigma, 피그마 단위)에 가깝게
  function blur(source, sigma) {
    const s = sigma * SCALE;
    const radius = Math.round((Math.sqrt(4 * s * s + 1) - 1) / 2);
    if (radius < 1) return source;
    let from = Float32Array.from(source);
    let to = new Float32Array(from.length);
    const pass = (lines, length, step, stride) => {
      for (let line = 0; line < lines; line++) {
        const base = line * stride;
        const at = i => from[base + clamp(i, 0, length - 1) * step];
        let sum = 0;
        for (let i = -radius; i <= radius; i++) sum += at(i);
        for (let i = 0; i < length; i++) {
          to[base + i * step] = sum / (radius * 2 + 1);
          sum += at(i + radius + 1) - at(i - radius);
        }
      }
      [from, to] = [to, from];
    };
    for (let n = 0; n < 3; n++) {
      pass(H, W, 1, W);
      pass(W, H, W, 1);
    }
    return from;
  }

  // 연기의 결: 크게 일렁이는 값 잡음
  function noise(seed, cellX, cellY) {
    const random = (a, b) => {
      const n = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453;
      return n - Math.floor(n);
    };
    const ease = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const gx = x / cellX;
      const gy = y / cellY;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      const fx = ease(gx - ix);
      const fy = ease(gy - iy);
      return lerp(
        lerp(random(ix, iy), random(ix + 1, iy), fx),
        lerp(random(ix, iy + 1), random(ix + 1, iy + 1), fx),
        fy
      );
    };
  }

  let cachedFields = null;
  function getFields() {
    if (cachedFields) return cachedFields;
    const shape = coverage();
    // 화면 가장자리(x 0)는 또렷하고 봉우리(x 28)로 갈수록 흐려진다(피그마의 점진 흐림, 반경 22.56)
    const SIGMAS = [0.8, 3.5, 7, 11.3];
    const levels = SIGMAS.map(sigma => blur(shape, sigma));
    const halo = blur(shape, 20);
    const soft13 = blur(shape, 13);
    const soft17 = blur(shape, 17);
    const grainA = noise(3, 34, 58);
    const fineA = noise(4, 17, 29);
    const grainB = noise(11, 34, 58);
    const fineB = noise(12, 17, 29);
    cachedFields = { levels, halo, soft13, soft17, grainA, fineA, grainB, fineB };
    return cachedFields;
  }

  /** 알파에 피그마의 색(라임 → 하늘)과 위·아래 끝의 사라짐을 입힌다. */
  function paintColor(alphaAt, className) {
    const el = makeCanvas();
    el.className = className;
    const ctx = el.getContext("2d");
    const image = ctx.createImageData(W, H);
    for (let j = 0; j < H; j++) {
      const y = VIEW.y + (j + 0.5) / SCALE;
      const u = (NODE.bottom - y) / NODE.width;
      for (let i = 0; i < W; i++) {
        const x = VIEW.x + (i + 0.5) / SCALE;
        const v = clamp((NODE.height - x) / NODE.height);
        const cu = clamp(u);
        const fade = clamp(2.893 * cu - 0.132) * clamp(-2.459 * cu + 0.075 * v + 2.48);
        const alpha = clamp(alphaAt(j * W + i, x, y) * fade);
        if (alpha <= 0) continue;
        const t = clamp(0.925 * cu + 1.112 * v - 0.705);
        const p = (j * W + i) * 4;
        for (let c = 0; c < 3; c++) image.data[p + c] = lerp(LIME[c], CYAN[c], t);
        image.data[p + 3] = clamp(alpha * 255 + Math.random() - 0.5, 0, 255);
      }
    }
    ctx.putImageData(image, 0, 0);
    return el;
  }

  const variantTemplates = new Map();
  function getVariantCanvases(variant) {
    const key = variant === "black" ? "black" : variant === "green" ? "green" : "color";
    if (!variantTemplates.has(key)) {
      const { levels, halo, soft13, soft17, grainA, fineA, grainB, fineB } = getFields();

      if (key === "black" || key === "green") {
        // 슬릭하고 얄쌍한 2중 언덕: 소멸 끝(y=32, 303)은 앱스크린 우측 경계선(x=0)과 접선으로 이어지고,
        // 가운데로 올수록 부드럽게 프로그레시브 블러가 풀린다.
        const coreShape = coverageDirect(BLACK_CORE_PATH, 32.0, 303.4);
        const bloomShape = coverageDirect(BLACK_BLOOM_PATH, 79.22, 256.22);

        if (key === "black") {
          const coreSharp = blur(coreShape, 0.65);
          const coreMid = blur(coreShape, 4.4);
          const coreSoft = blur(coreShape, 8.8);
          const bloomSoft = blur(bloomShape, 10.6);
          const wispSoftA = blur(bloomShape, 13.0);
          const wispSoftB = blur(bloomShape, 16.5);

          const paintBlack = (alphaAt, className) => {
            const el = makeCanvas();
            el.className = className;
            const ctx = el.getContext("2d");
            const image = ctx.createImageData(W, H);
            for (let j = 0; j < H; j++) {
              const y = VIEW.y + (j + 0.5) / SCALE;
              const wingFade = clamp((y - 32) / 28) * clamp((303.4 - y) / 28);
              if (wingFade <= 0) continue;
              for (let i = 0; i < W; i++) {
                const x = VIEW.x + (i + 0.5) / SCALE;
                const alpha = clamp(alphaAt(j * W + i, x, y) * wingFade);
                if (alpha <= 0) continue;
                const p = (j * W + i) * 4;
                image.data[p] = 0;
                image.data[p + 1] = 0;
                image.data[p + 2] = 0;
                image.data[p + 3] = clamp(alpha * 255 + Math.random() - 0.5, 0, 255);
              }
            }
            ctx.putImageData(image, 0, 0);
            return el;
          };

          const core = paintBlack((p, x, y) => {
            const dy = Math.abs(y - 167.72);
            const peak = Math.pow(clamp(1 - dy / 102), 1.65);
            const body = peak < 0.5
              ? lerp(coreSharp[p], coreMid[p], peak * 2)
              : lerp(coreMid[p], coreSoft[p], (peak - 0.5) * 2);
            const bloomAlpha = bloomSoft[p] * (0.70 * Math.pow(peak, 0.75));
            return 1 - (1 - body) * (1 - bloomAlpha);
          }, "edge-core");

          const makeBlackWisp = (soft, strength, grain, fine, className) =>
            paintBlack((p, x, y) => {
              const dy = Math.abs(y - 167.72);
              const peak = Math.pow(clamp(1 - dy / 68), 1.9);
              const n = grain(x, y) * 0.7 + fine(x, y) * 0.3;
              return soft[p] * strength * peak * clamp(n * 2.1 - 0.45);
            }, className);

          const wispA = makeBlackWisp(wispSoftA, 0.38, grainA, fineA, "edge-wisp");
          const wispB = makeBlackWisp(wispSoftB, 0.32, grainB, fineB, "edge-wisp edge-wisp-late");
          variantTemplates.set(key, [core, wispA, wispB]);
        } else {
          // 추출 중일 때 블랙 언덕 꼭짓점 뒤로 자연스럽게 연결되는 그린 프로그레시브 블러
          // 상·하단 가장자리로 번지지 않도록 꼭짓점(y=167.72) 중심으로 밀도 있게 집중시킨다.
          const bloomNear = blur(bloomShape, 7.2);
          const bloomMid = blur(bloomShape, 13.5);
          const bloomWide = blur(bloomShape, 20.0);
          const wispSoftA = blur(bloomShape, 15.0);
          const wispSoftB = blur(bloomShape, 19.5);

          // 블랙 언덕과 맞닿는 안쪽은 깊은 다크 올리브, 바깥으로 확산될수록 부드러운 세이지 그린
          const GREEN_INNER = [58, 82, 42];
          const GREEN_OUTER = [154, 196, 102];

          const paintGreen = (alphaAt, className) => {
            const el = makeCanvas();
            el.className = className;
            const ctx = el.getContext("2d");
            const image = ctx.createImageData(W, H);
            for (let j = 0; j < H; j++) {
              const y = VIEW.y + (j + 0.5) / SCALE;
              const dy = Math.abs(y - 167.72);
              const peakMask = Math.pow(clamp(1 - dy / 76), 2.05);
              if (peakMask <= 0) continue;
              for (let i = 0; i < W; i++) {
                const x = VIEW.x + (i + 0.5) / SCALE;
                const alpha = clamp(alphaAt(j * W + i, x, y, peakMask) * peakMask);
                if (alpha <= 0) continue;
                const t = clamp((x - 10) / 36);
                const p = (j * W + i) * 4;
                for (let c = 0; c < 3; c++) image.data[p + c] = lerp(GREEN_INNER[c], GREEN_OUTER[c], t);
                image.data[p + 3] = clamp(alpha * 255 + Math.random() - 0.5, 0, 255);
              }
            }
            ctx.putImageData(image, 0, 0);
            return el;
          };

          const core = paintGreen((p, x, y, peakMask) => {
            const near = bloomNear[p] * 0.72;
            const mid = bloomMid[p] * (0.64 * Math.pow(peakMask, 0.35));
            const wide = bloomWide[p] * (0.42 * Math.pow(peakMask, 0.5));
            return 1 - (1 - near) * (1 - mid) * (1 - wide);
          }, "edge-core");

          const makeGreenWisp = (soft, strength, grain, fine, className) =>
            paintGreen((p, x, y) => {
              const dy = Math.abs(y - 167.72);
              const tight = Math.pow(clamp(1 - dy / 56), 1.8);
              const n = grain(x, y) * 0.7 + fine(x, y) * 0.3;
              return soft[p] * strength * tight * clamp(n * 2.1 - 0.44);
            }, className);

          const wispA = makeGreenWisp(wispSoftA, 0.28, grainA, fineA, "edge-wisp");
          const wispB = makeGreenWisp(wispSoftB, 0.22, grainB, fineB, "edge-wisp edge-wisp-late");
          variantTemplates.set(key, [core, wispA, wispB]);
        }
      } else {
        const core = paintColor((p, x) => {
          const at = clamp(x / 28.4) * (levels.length - 1);
          const i = Math.min(levels.length - 2, Math.floor(at));
          const body = lerp(levels[i][p], levels[i + 1][p], at - i);
          return 1 - (1 - body) * (1 - halo[p] * 0.34);
        }, "edge-core");

        const makeWisp = (soft, strength, grain, fine, className) =>
          paintColor((p, x, y) => {
            const n = grain(x, y) * 0.7 + fine(x, y) * 0.3;
            return soft[p] * strength * clamp(n * 2.1 - 0.45);
          }, className);

        const wispA = makeWisp(soft13, 0.62, grainA, fineA, "edge-wisp");
        const wispB = makeWisp(soft17, 0.55, grainB, fineB, "edge-wisp edge-wisp-late");
        variantTemplates.set(key, [core, wispA, wispB]);
      }
    }
    return variantTemplates.get(key).map(src => {
      const copy = makeCanvas();
      copy.className = src.className;
      copy.getContext("2d").drawImage(src, 0, 0);
      return copy;
    });
  }

  function render(wrap, options = {}) {
    if (!wrap) return;
    const variant = options.variant || wrap.dataset.edgeVariant || "color";
    if (wrap.dataset.edgeRendered === variant && wrap.childElementCount === 3) return;
    wrap.dataset.edgeVariant = variant;
    wrap.dataset.edgeRendered = variant;
    wrap.replaceChildren(...getVariantCanvases(variant));
  }

  function mountAll(root = document) {
    if (!root) return;
    const targets = root.querySelectorAll(".phone > .edge-wrap, spotial-entry .edge-wrap, [data-spotial-edge]");
    targets.forEach(el => render(el));
  }

  window.SpotialEdge = { render, mountAll };
  mountAll(document);
})();
