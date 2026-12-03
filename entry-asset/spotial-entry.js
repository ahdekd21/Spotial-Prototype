(() => {
  const DEFAULT_SCREENSHOT = "entry-asset/feat/app-screen.png";

  const DEFAULT_CONFIG = {
    inwardScale: 0.9773,
    rimBlur: 14,
    rimDistort: 14,
    rimGlow: 1.0,
    pocketDepth: 1.0,
    spotY: 53.2,
    pullThreshold: 0.34,
    exitBlur: 26,
    transitionMs: 620,
    snapIntervalMs: 1180,
    handleStiffness: 230,
    handleDamping: 22,
    handleMass: 0.95,
    handleOffset: 10,
    handleStroke: 4.5,
    bgBlur: 13,
    focusBlur: 2.2,
    loopSplash: true,
    speed: 1,
    sourceApp: "Todomate",
    contextAxis: "FROM",
    phrases: [
      "Reading Todomate context",
      "Scanning related saves",
      "Grouping matching moments",
      "Spotting what matters now"
    ]
  };

  // Figma 스포셜레이어 진입화면.svg (440x956) 정확한 4x5 그리드 좌표
  const GRID_COLS = [-120, 40.2, 206.05, 372];
  const GRID_ROWS = [161.72, 325.0, 488.05, 650.51, 812.97];
  const BLOCK_SIZE = 146.67;
  const BLOCK_RADIUS = 42;

  const BLOCKS = [
    { c: 0, r: 0, ambient: true, bg: "linear-gradient(155deg,#253620,#0d140c)", label: "Context" },
    { c: 1, r: 0, ambient: true, bg: "linear-gradient(145deg,#35482e,#141d12)", label: "Trip prep" },
    { c: 2, r: 0, ambient: true, bg: "linear-gradient(150deg,#2d382a,#101510)", label: "Notes" },
    { c: 3, r: 0, ambient: true, bg: "linear-gradient(160deg,#1e311a,#0c120b)", label: "Calendar" },
    { c: 0, r: 1, ambient: true, bg: "linear-gradient(155deg,#5a7446,#1f2d19)", label: "Reminders" },
    { c: 1, r: 1, ambient: true, bg: "linear-gradient(145deg,#3f6327,#172611)", label: "Checklist" },
    { c: 2, r: 1, ambient: true, bg: "linear-gradient(150deg,#375223,#131e0f)", label: "Weather" },
    { c: 3, r: 1, ambient: true, bg: "linear-gradient(155deg,#4f7a2c,#1c3012)", label: "Flights" },
    { c: 0, r: 2, ambient: true, bg: "linear-gradient(145deg,#d89c2e,#59320c)", label: "Cafe" },
    { c: 1, r: 2, img: "full-app/public/images/saves/sv_011.jpg", label: "Trip gear" },
    { c: 2, r: 2, img: "full-app/public/images/saves/sv_014.jpg", label: "Warm outer" },
    { c: 3, r: 2, ambient: true, bg: "linear-gradient(155deg,#99f042,#3d7a18)", label: "Highlight" },
    { c: 0, r: 3, img: "full-app/public/images/saves/sv_004.jpg", label: "Street" },
    { c: 1, r: 3, img: "full-app/public/images/saves/sv_006.jpg", label: "Airport" },
    { c: 2, r: 3, img: "full-app/public/images/saves/sv_018.jpg", label: "Packing" },
    { c: 3, r: 3, img: "full-app/public/images/saves/sv_022.jpg", label: "Transfer" },
    { c: 0, r: 4, ambient: true, bg: "linear-gradient(150deg,#ff6eb8,#7b2152)", label: "Reel" },
    { c: 1, r: 4, img: "full-app/public/images/saves/sv_030.jpg", label: "Moments" },
    { c: 2, r: 4, ambient: true, bg: "linear-gradient(145deg,#7ef2ec,#246e75)", label: "Map pin" },
    { c: 3, r: 4, ambient: true, bg: "linear-gradient(145deg,#66ece5,#1f666c)", label: "Route" }
  ];

  const SCAN_SEQUENCE = [
    { c0: 1, r0: 2, c1: 1, r1: 2, chip: "Trip prep · 1 match", phraseIdx: 0 },
    { c0: 1, r0: 1, c1: 2, r1: 1, chip: "Checklist + Weather · 2", phraseIdx: 1 },
    { c0: 2, r0: 2, c1: 2, r1: 2, chip: "Pack warmer outer", phraseIdx: 1 },
    { c0: 1, r0: 2, c1: 1, r1: 3, chip: "Airport transfer · 2", phraseIdx: 2 },
    { c0: 2, r0: 2, c1: 3, r1: 2, chip: "Nearby saves · 2", phraseIdx: 2 },
    { c0: 1, r0: 2, c1: 2, r1: 3, chip: "4 memories clustered", phraseIdx: 3, isHeroCluster: true },
    { c0: 2, r0: 3, c1: 2, r1: 3, chip: "Packing note", phraseIdx: 1 },
    { c0: 1, r0: 3, c1: 2, r1: 3, chip: "Transfer + Packing · 2", phraseIdx: 2 },
    { c0: 1, r0: 2, c1: 2, r1: 3, chip: "Spotlight ready · 4", phraseIdx: 3, isHeroCluster: true }
  ];

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // Smart Animate용 Spot 오브 벡터 모핑 (동일한 6-세그먼트 베지어 토폴로지: 비활성 원 ↔ 활성 좌향 페블)
  // [mx,my, c1x,c1y, c2x,c2y, x1,y1, lx1,ly1, c3x,c3y, c4x,c4y, x2,y2, c5x,c5y, c6x,c6y, x3,y3, c7x,c7y, c8x,c8y, x4,y4]
  const ORB_IDLE_PTS = [
    9.4, 18.6,
    6.86, 16.06, 6.86, 11.94, 9.4, 9.4,
    9.4, 9.4,
    11.94, 6.86, 16.06, 6.86, 18.6, 9.4,
    21.14, 11.94, 21.14, 16.06, 18.6, 18.6,
    16.06, 21.14, 11.94, 21.14, 9.4, 18.6
  ];
  const ORB_ACTIVE_PTS = [
    4.87, 18.87,
    2.39, 16.10, 2.39, 11.91, 4.87, 9.14,
    6.76, 7.04,
    10.76, 2.57, 17.69, 2.38, 21.93, 6.62,
    26.01, 10.70, 26.01, 17.32, 21.93, 21.40,
    17.69, 25.64, 10.76, 25.45, 6.76, 20.98
  ];

  function buildOrbPath(t) {
    const p = ORB_IDLE_PTS.map((v, i) => lerp(v, ORB_ACTIVE_PTS[i], t).toFixed(2));
    return `M${p[0]} ${p[1]}C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}L${p[8]} ${p[9]}C${p[10]} ${p[11]} ${p[12]} ${p[13]} ${p[14]} ${p[15]}C${p[16]} ${p[17]} ${p[18]} ${p[19]} ${p[20]} ${p[21]}C${p[22]} ${p[23]} ${p[24]} ${p[25]} ${p[26]} ${p[27]}Z`;
  }

  function buildSwapWords(text, startAt, motionClass) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const last = words.pop();
    if (!last) return { frag: document.createDocumentFragment(), endMs: 0 };
    const frag = document.createDocumentFragment();
    let maxEnd = 0;
    const addSpan = (str, delay, duration) => {
      const span = document.createElement("span");
      span.className = motionClass;
      span.style.setProperty("--delay", `${delay}ms`);
      span.style.setProperty("--duration", `${duration}ms`);
      span.textContent = str;
      maxEnd = Math.max(maxEnd, delay + duration);
      return span;
    };
    words.forEach((word, i) => {
      if (i > 0) frag.append(" ");
      const wrap = document.createElement("span");
      wrap.className = "vt-nowrap";
      const d = Math.round(startAt + i * 150 * 0.4);
      const dur = Math.round(920 * 0.6);
      wrap.append(addSpan(word, d, dur));
      frag.append(wrap);
    });
    if (words.length) frag.append(" ");
    const tailBase = words.length * 150 + (words.length ? 40 : 0);
    const tailWrap = document.createElement("span");
    tailWrap.className = "vt-nowrap";
    const chars = Array.from(last);
    chars.forEach((ch, idx) => {
      const x = idx / Math.max(1, chars.length - 1);
      const rawDelay = tailBase + 380 * (1 - Math.pow(1 - x, 1 / 1.5));
      const d = Math.round(startAt + rawDelay * 0.4);
      const dur = Math.round(740 * 0.6);
      tailWrap.append(addSpan(ch, d, dur));
    });
    frag.append(tailWrap);
    return { frag, endMs: maxEnd };
  }

  function buildCornerPaths(x0, y0, x1, y1, offset, arcRadius) {
    const o = offset;
    const bx0 = x0 - o;
    const by0 = y0 - o;
    const bx1 = x1 + o;
    const by1 = y1 + o;
    const w = Math.max(40, bx1 - bx0);
    const h = Math.max(40, by1 - by0);
    const r = Math.min(arcRadius, w * 0.44, h * 0.44);
    const tail = 3.5;

    const tl = `M ${bx0.toFixed(2)} ${(by0 + r + tail).toFixed(2)} L ${bx0.toFixed(2)} ${(by0 + r).toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(bx0 + r).toFixed(2)} ${by0.toFixed(2)} L ${(bx0 + r + tail).toFixed(2)} ${by0.toFixed(2)}`;
    const br = `M ${bx1.toFixed(2)} ${(by1 - r - tail).toFixed(2)} L ${bx1.toFixed(2)} ${(by1 - r).toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(bx1 - r).toFixed(2)} ${by1.toFixed(2)} L ${(bx1 - r - tail).toFixed(2)} ${by1.toFixed(2)}`;
    return { tl, br, bx0, by0, bx1, by1, r };
  }

  class SpotialEntryElement extends HTMLElement {
    constructor() {
      super();
      this.config = {
        ...DEFAULT_CONFIG,
        phrases: [...DEFAULT_CONFIG.phrases]
      };
      this.screenshotUrl = DEFAULT_SCREENSHOT;
      this.phase = "idle";
      this.act = 0;
      this.actTarget = 0;
      this.actVel = 0;
      this.pull = 0;
      this.pullTarget = 0;
      this.pullVel = 0;
      this.dragging = false;
      this.dragStartX = 0;
      this.dragStartY = 0;
      this.dragStartPull = 0;
      this.dragMoved = false;
      this.dragLastX = 0;
      this.dragLastT = 0;
      this.dragVx = 0;

      this.snapIndex = 0;
      this.currentPhrase = "";
      this.scanTimer = 0;
      this.sensingTimer = 0;
      this.swapTimer = 0;
      this.raf = 0;
      this.lastFrame = 0;
      this._rimShader = null;

      const initRect = this._rectOfTarget(SCAN_SEQUENCE[0]);
      this.mag = {
        x0: initRect.x0, y0: initRect.y0, x1: initRect.x1, y1: initRect.y1,
        vx0: 0, vy0: 0, vx1: 0, vy1: 0,
        tx0: initRect.x0, ty0: initRect.y0, tx1: initRect.x1, ty1: initRect.y1
      };
      this.activeSnapTarget = SCAN_SEQUENCE[0];
    }

    connectedCallback() {
      if (this._built) return;
      this._built = true;
      const liveScreen = this.hasAttribute("live-screen") && this.firstElementChild;
      this._render();
      if (liveScreen) {
        this.$appShot.replaceWith(liveScreen);
      }

      if (window.SpotialEdge) {
        window.SpotialEdge.mountAll(this);
      }
      if (window.SpotialRimShader && this.$rimShaderCanvas) {
        this._rimShader = new window.SpotialRimShader(this.$rimShaderCanvas);
      }

      this._syncUnit();
      if (typeof ResizeObserver !== "undefined") {
        this._ro = new ResizeObserver(() => {
          this._syncUnit();
          this._rimShader?.resize();
        });
        this._ro.observe(this);
      }
      this._bindEvents();
      this._applyConfigStyles();
      this._applyVisuals();
      this._emitState();
    }

    disconnectedCallback() {
      this._ro?.disconnect();
      this._rimShader?.destroy();
      this._stopLoop();
      this._stopScan();
      window.clearTimeout(this.sensingTimer);
      window.clearTimeout(this.swapTimer);
    }

    _syncUnit() {
      const w = this.clientWidth;
      if (w > 0) this.style.setProperty("--eu", `${w / 440}px`);
    }

    _rectOfTarget(t) {
      return {
        x0: GRID_COLS[t.c0],
        y0: GRID_ROWS[t.r0],
        x1: GRID_COLS[t.c1] + BLOCK_SIZE,
        y1: GRID_ROWS[t.r1] + BLOCK_SIZE
      };
    }

    _render() {
      const shot = this.hasAttribute("live-screen") ? "" : encodeURI(this.screenshotUrl);
      this.innerHTML = `
        <div class="se-stage">
          <!-- LAYER 1: 스플래시(스포셜라이징) 탐색 화면 -->
          <section class="se-splash" aria-label="스플래시 탐색 화면">
            <div class="se-grid-viewport">
              <div class="se-grid"></div>
            </div>

            <svg class="se-magnet-svg" viewBox="0 0 440 956" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="se-tl-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
                  <stop offset="68%" stop-color="#ffffff" stop-opacity="0.92"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.22"/>
                </linearGradient>
              </defs>
              <path class="se-magnet-halo se-halo-tl" d=""/>
              <path class="se-magnet-halo se-halo-br" d=""/>
              <path class="se-magnet-path se-path-tl" stroke="url(#se-tl-grad)" d=""/>
              <path class="se-magnet-path se-path-br" stroke="#ffffff" d=""/>
            </svg>

            <!-- Spotial Feed 좌상단 그래픽 그대로 (feed-edge.js 캔버스 + 호흡·연기, FROM 뒤 정렬) -->
            <div class="edge-wrap se-splash-edge" data-spotial-edge data-edge-variant="color" aria-hidden="true"></div>

            <div class="se-context-wrap">
              <div class="se-ctx-row">
                <span class="se-axis-pill">FROM</span>
                <span class="se-source-group">
                  <img class="se-corner se-corner-tl" src="context-asset/icons/framing-left.svg" alt="">
                  <span class="se-source-pill">Todomate</span>
                  <img class="se-corner se-corner-br" src="context-asset/icons/framing-right.svg" alt="">
                </span>
              </div>
              <div class="se-ctx-sub">
                <span class="se-sense-chip">
                  <span class="se-sense-dot" aria-hidden="true"></span>
                  <span class="se-sense-label">Trip prep · Scanning</span>
                </span>
              </div>
            </div>

            <div class="se-floor-glow" aria-hidden="true"></div>

            <div class="se-bottom-status">
              <span class="se-spot-sigil" aria-hidden="true">
                <img src="context-asset/icons/spot.svg" alt="">
              </span>
              <span class="se-status-copy">
                <span class="vt-swap"><span>Spotting what matters now</span></span>
              </span>
            </div>
          </section>

          <!-- LAYER 2: 앱 스크린 + 상·하단 점진 블러 + WebGL 폴드 셰이더 + 우측 슬릭 블랙 언덕 & 유리 스팟 -->
          <section class="se-app-layer" aria-label="앱 화면 및 측면 스팟">
            <div class="se-app-frame">
              <img class="se-app-shot" ${shot ? `src="${shot}"` : ""} alt="App screen">
              <div class="se-app-veil" aria-hidden="true"></div>
            </div>

            <!-- 다중 단계 점진적 상·하단 외곽 블러 (중앙 좌우 경계는 선명 유지, 위·아래 끝으로 갈수록 점진 블러 믹스) -->
            <div class="se-pb se-pb-top se-pb-1" aria-hidden="true"></div>
            <div class="se-pb se-pb-top se-pb-2" aria-hidden="true"></div>
            <div class="se-pb se-pb-top se-pb-3" aria-hidden="true"></div>
            <div class="se-pb se-pb-top se-pb-4" aria-hidden="true"></div>
            <div class="se-pb se-pb-bottom se-pb-1" aria-hidden="true"></div>
            <div class="se-pb se-pb-bottom se-pb-2" aria-hidden="true"></div>
            <div class="se-pb se-pb-bottom se-pb-3" aria-hidden="true"></div>
            <div class="se-pb se-pb-bottom se-pb-4" aria-hidden="true"></div>

            <!-- WebGL 라운드-SDF 블랙 폴드 그라디언트 + 에메랄드·라임 광학 림 셰이더 -->
            <canvas class="se-rim-shader" aria-hidden="true"></canvas>

            <!-- 우측 측면 스팟 활성화 영역: feed-edge.js 블랙 언덕(Feed와 동일 브리딩·연기) + 유리 스팟 오브 -->
            <div class="se-spot-dock">
              <div class="se-spot-idle-aura" aria-hidden="true"></div>
              <div class="se-pocket-rig" aria-hidden="true">
                <div class="edge-wrap se-pocket-edge" data-spotial-edge data-edge-variant="black"></div>
              </div>

              <span class="se-pull-cue" aria-hidden="true">← 안쪽으로 당기기</span>
              <button type="button" class="se-spot-hit" aria-label="측면 스팟 활성화 및 당기기">
                <span class="se-spot-orb">
                  <span class="se-orb-glass" aria-hidden="true"></span>
                  <svg class="se-spot-orb-svg" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                    <defs>
                      <path id="se-orb-shape" d="M4.87 18.87C2.39 16.10 2.39 11.91 4.87 9.14L6.76 7.04C10.76 2.57 17.69 2.38 21.93 6.62C26.01 10.70 26.01 17.32 21.93 21.40C17.69 25.64 10.76 25.45 6.76 20.98L4.87 18.87Z"/>
                      <clipPath id="se-orb-pebble-clip" clipPathUnits="objectBoundingBox">
                        <path transform="scale(0.0357142857)" d="M4.87 18.87C2.39 16.10 2.39 11.91 4.87 9.14L6.76 7.04C10.76 2.57 17.69 2.38 21.93 6.62C26.01 10.70 26.01 17.32 21.93 21.40C17.69 25.64 10.76 25.45 6.76 20.98L4.87 18.87Z"/>
                      </clipPath>
                      <clipPath id="se-orb-inner-clip">
                        <use href="#se-orb-shape"/>
                      </clipPath>
                      <filter id="se-orb-bevel-blur" x="-25%" y="-25%" width="150%" height="150%">
                        <feGaussianBlur stdDeviation="1.15"/>
                      </filter>
                      <linearGradient id="se-orb-fill" x1="4" y1="5" x2="24" y2="23" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stop-color="#D4FF6E" stop-opacity="0.34"/>
                        <stop offset="48%" stop-color="#8FDD8E" stop-opacity="0.28"/>
                        <stop offset="100%" stop-color="#5B9E6B" stop-opacity="0.24"/>
                      </linearGradient>
                      <linearGradient id="se-orb-bevel-grad" x1="4" y1="4" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stop-color="#F8FFEB" stop-opacity="0.72"/>
                        <stop offset="32%" stop-color="#CEFF6B" stop-opacity="0.16"/>
                        <stop offset="68%" stop-color="#A6F5C4" stop-opacity="0.14"/>
                        <stop offset="100%" stop-color="#ECFFDF" stop-opacity="0.70"/>
                      </linearGradient>
                      <linearGradient id="se-orb-glass-stroke" x1="4.5" y1="3.5" x2="23.5" y2="24.5" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stop-color="#F7FFE8" stop-opacity="0.92"/>
                        <stop offset="26%" stop-color="#D7FF84" stop-opacity="0.44"/>
                        <stop offset="50%" stop-color="#A9FFDB" stop-opacity="0.16"/>
                        <stop offset="74%" stop-color="#D4FF94" stop-opacity="0.46"/>
                        <stop offset="100%" stop-color="#EEFFF2" stop-opacity="0.88"/>
                      </linearGradient>
                      <radialGradient id="se-orb-top-gloss" cx="32%" cy="24%" r="58%">
                        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22"/>
                        <stop offset="55%" stop-color="#D8FF8A" stop-opacity="0.06"/>
                        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
                      </radialGradient>
                    </defs>
                    <use class="se-orb-idle-fill" href="#se-orb-shape" fill="rgba(194,200,194,0.78)" stroke="rgba(255,255,255,0.38)" stroke-width="0.9"/>
                    <g class="se-orb-active-layers">
                      <use href="#se-orb-shape" fill="#A9FFDB" fill-opacity="0.16"/>
                      <use href="#se-orb-shape" fill="url(#se-orb-fill)"/>
                      <use href="#se-orb-shape" fill="url(#se-orb-top-gloss)"/>
                      <g clip-path="url(#se-orb-inner-clip)" filter="url(#se-orb-bevel-blur)">
                        <use href="#se-orb-shape" fill="none" stroke="url(#se-orb-bevel-grad)" stroke-width="2.1"/>
                      </g>
                      <use href="#se-orb-shape" fill="none" stroke="url(#se-orb-glass-stroke)" stroke-width="0.95"/>
                    </g>
                  </svg>
                </span>
              </button>
            </div>
          </section>
        </div>
      `;

      this.$splash = this.querySelector(".se-splash");
      this.$grid = this.querySelector(".se-grid");
      this.$magnetSvg = this.querySelector(".se-magnet-svg");
      this.$pathTl = this.querySelector(".se-path-tl");
      this.$pathBr = this.querySelector(".se-path-br");
      this.$haloTl = this.querySelector(".se-halo-tl");
      this.$haloBr = this.querySelector(".se-halo-br");
      this.$ctxWrap = this.querySelector(".se-context-wrap");
      this.$axisPill = this.querySelector(".se-axis-pill");
      this.$sourcePill = this.querySelector(".se-source-pill");
      this.$senseChip = this.querySelector(".se-sense-chip");
      this.$senseLabel = this.querySelector(".se-sense-label");
      this.$statusCopy = this.querySelector(".se-status-copy");

      this.$appLayer = this.querySelector(".se-app-layer");
      this.$appFrame = this.querySelector(".se-app-frame");
      this.$appShot = this.querySelector(".se-app-shot");
      this.$rimShaderCanvas = this.querySelector(".se-rim-shader");
      this.$pocketRig = this.querySelector(".se-pocket-rig");
      this.$spotDock = this.querySelector(".se-spot-dock");
      this.$spotHit = this.querySelector(".se-spot-hit");
      this.$spotIdleAura = this.querySelector(".se-spot-idle-aura");
      this.$orbShape = this.querySelector("#se-orb-shape");
      this.$orbClipPath = this.querySelector("#se-orb-pebble-clip path");
      this.$orbGlass = this.querySelector(".se-orb-glass");
      this.$orbSvg = this.querySelector(".se-spot-orb-svg");
      this.$orbIdleFill = this.querySelector(".se-orb-idle-fill");
      this.$orbActiveLayers = this.querySelector(".se-orb-active-layers");

      this.$blocks = [];
      BLOCKS.forEach((b, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "se-block" + (b.ambient ? " is-ambient" : "");
        btn.style.left = `calc(${GRID_COLS[b.c]} * var(--eu))`;
        btn.style.top = `calc(${GRID_ROWS[b.r]} * var(--eu))`;
        btn.dataset.col = String(b.c);
        btn.dataset.row = String(b.r);
        btn.dataset.idx = String(idx);
        btn.setAttribute("aria-label", b.label);

        if (b.img) {
          const img = document.createElement("img");
          img.src = b.img;
          img.alt = "";
          img.loading = "eager";
          btn.append(img);
        }
        if (b.bg) {
          const tint = document.createElement("span");
          tint.className = "se-block-tint";
          tint.style.background = b.bg;
          btn.append(tint);
        }

        btn.addEventListener("click", (e) => {
          if (this.phase !== "splash") return;
          const c0 = b.c;
          const r0 = b.r;
          const c1 = e.shiftKey ? Math.min(3, c0 + 1) : c0;
          const r1 = e.shiftKey ? Math.min(4, r0 + 1) : r0;
          this._snapToRectTarget({
            c0, r0, c1, r1,
            chip: e.shiftKey ? `${b.label} cluster` : `${b.label} · 1 match`,
            phraseIdx: idx % Math.max(1, this.config.phrases.length)
          });
          if (this.config.loopSplash) {
            this._scheduleNextScan(2200);
          }
        });

        this.$grid.append(btn);
        this.$blocks.push({ el: btn, ...b });
      });

      this._drawMagnetHandles();
    }

    _bindEvents() {
      this.$spotHit.addEventListener("pointerdown", (e) => {
        if (this.phase === "splash") return;
        e.preventDefault();
        e.stopPropagation();
        this.$spotHit.setPointerCapture(e.pointerId);
        this.dragging = true;
        this.dragMoved = false;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragStartPull = this.pull;
        this.dragLastX = e.clientX;
        this.dragLastT = performance.now();
        this.dragVx = 0;
        this.$appLayer.classList.add("is-dragging");
      });

      this.$spotHit.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dx = this.dragStartX - e.clientX;
        const now = performance.now();
        const dt = Math.max(8, now - this.dragLastT);
        this.dragVx = (this.dragLastX - e.clientX) / dt;
        this.dragLastX = e.clientX;
        this.dragLastT = now;

        if (Math.abs(dx) > 7 || Math.abs(e.clientY - this.dragStartY) > 7) {
          this.dragMoved = true;
        }
        if (!this.dragMoved) return;

        if (this.actTarget < 1) {
          this.actTarget = 1;
          this.phase = "active";
        }
        const scalePx = this.getBoundingClientRect().width / 440 || 1;
        const dragSpan = 215 * scalePx;
        const nextPull = clamp(this.dragStartPull + Math.max(0, dx) / dragSpan, 0, 1);
        this.pull = nextPull;
        this.pullTarget = nextPull;
        this.pullVel = 0;
        this._ensureLoop();
        this._applyVisuals();
        this._emitState();
      });

      const finishPointer = (e) => {
        if (!this.dragging) return;
        this.dragging = false;
        this.$appLayer.classList.remove("is-dragging");
        try { this.$spotHit.releasePointerCapture(e.pointerId); } catch {}

        if (!this.dragMoved) {
          if (this.phase === "idle") {
            this.setPhase("active");
          } else if (this.phase === "active") {
            this.pullVel = 1.6;
            this._ensureLoop();
          }
          return;
        }

        const fastFlick = this.dragVx > 0.45 && this.pull > 0.12;
        if (this.pull >= this.config.pullThreshold || fastFlick) {
          this.setPhase("splash");
        } else {
          this.pullTarget = 0;
          this.actTarget = 1;
          this.phase = "active";
          this._ensureLoop();
          this._emitState();
        }
      };
      this.$spotHit.addEventListener("pointerup", finishPointer);
      this.$spotHit.addEventListener("pointercancel", () => {
        if (!this.dragging) return;
        this.dragging = false;
        this.$appLayer.classList.remove("is-dragging");
        this.setPhase(this.phase === "idle" ? "idle" : "active");
      });

      this.$appFrame.addEventListener("click", () => {
        if (this.phase === "active" && !this.dragging && this.pull < 0.05) {
          this.setPhase("idle");
        }
      });
    }

    _applyConfigStyles() {
      const c = this.config;
      this.style.setProperty("--inward-scale", String(c.inwardScale));
      this.style.setProperty("--rim-blur", String(c.rimBlur));
      this.style.setProperty("--rim-distort", String(c.rimDistort));
      this.style.setProperty("--rim-glow", String(c.rimGlow));
      this.style.setProperty("--pocket-depth", String(c.pocketDepth));
      this.style.setProperty("--spot-y", `${c.spotY}%`);
      this.style.setProperty("--exit-blur", String(c.exitBlur));
      this.style.setProperty("--bg-blur", String(c.bgBlur));
      this.style.setProperty("--focus-blur", String(c.focusBlur));
      if (this.$axisPill) this.$axisPill.textContent = c.contextAxis || "FROM";
      if (this.$sourcePill) this.$sourcePill.textContent = c.sourceApp || "Todomate";
      if (this.$pathTl) {
        this.$pathTl.setAttribute("stroke-width", String(c.handleStroke));
        this.$pathBr.setAttribute("stroke-width", String(c.handleStroke));
        this.$haloTl.setAttribute("stroke-width", String(c.handleStroke + 4));
        this.$haloBr.setAttribute("stroke-width", String(c.handleStroke + 4));
      }
      this._drawMagnetHandles();
    }

    _applyVisuals() {
      const a = clamp(this.act, 0, 1);
      const easeAct = a * a * (3 - 2 * a);
      const p = clamp(this.pull, 0, 1);
      const splashVis = clamp((p - 0.14) / 0.86, 0, 1);

      this.style.setProperty("--act", easeAct.toFixed(4));
      this.style.setProperty("--pull", p.toFixed(4));
      this.style.setProperty("--splash", splashVis.toFixed(4));

      const baseScale = lerp(1, this.config.inwardScale, easeAct);
      const pullScale = lerp(baseScale, 0.84, Math.pow(p, 0.92));
      const pullShiftX = -p * 116;
      const pullBlur = Math.pow(p, 1.15) * this.config.exitBlur;
      const appOpacity = clamp(1 - Math.pow(p, 1.35) * 1.06, 0, 1);

      this.$appFrame.style.transform = `translate3d(calc(${pullShiftX.toFixed(2)} * var(--eu)), 0, 0) scale(${pullScale.toFixed(4)})`;
      this.$appFrame.style.filter = pullBlur > 0.1 ? `blur(calc(${pullBlur.toFixed(2)} * var(--eu)))` : "";
      this.$appFrame.style.opacity = appOpacity.toFixed(4);

      const blurVis = clamp(easeAct * (1 - Math.pow(p, 1.1) * 1.12), 0, 1);
      this.style.setProperty("--blur-vis", blurVis.toFixed(4));
      this.$appLayer.classList.toggle("has-prog-blur", blurVis > 0.002);

      if (this._rimShader) {
        this._rimShader.update({
          act: easeAct,
          pull: p,
          glow: this.config.rimGlow,
          spotY: (this.config.spotY ?? 53.2) / 100,
          radius: this.hasAttribute("live-screen") ? 56 / 402 : 62 / 440
        });
      }

      // 우측 스팟 블랙 언덕: 스프링 바운스 없이 앱스크린 우측 경계선(x=435)에 밀착한 채 은은하게 퍼지듯 등장
      const depth = this.config.pocketDepth;
      const appRightInset = (1 - baseScale) * 220;
      const pkTranslateX = -appRightInset - p * 54;
      const pkScaleX = (0.72 + easeAct * 0.28 + p * 0.95) * depth;
      const pkScaleY = 0.90 + easeAct * 0.10 + p * 0.22;
      const pkBlur = (1 - easeAct) * 10;
      const pkOpacity = clamp(Math.pow(easeAct, 0.85) * (1 - Math.max(0, p - 0.52) / 0.48), 0, 1);
      if (this.$pocketRig) {
        this.$pocketRig.style.transform = `translate3d(calc(${pkTranslateX.toFixed(2)} * var(--eu)), -50%, 0) scale(${pkScaleX.toFixed(3)}, ${pkScaleY.toFixed(3)})`;
        this.$pocketRig.style.filter = pkBlur > 0.15 ? `blur(calc(${pkBlur.toFixed(2)} * var(--eu)))` : "";
        this.$pocketRig.style.opacity = pkOpacity.toFixed(4);
        this.$pocketRig.style.visibility = pkOpacity > 0.002 ? "visible" : "hidden";
      }

      // 스팟 오브 Smart Animate 연속 모핑: 원(비활성) ↔ 좌향 유리 페블(활성), 위치·색·유리굴절·할로 연속 보간
      const morphD = buildOrbPath(easeAct);
      if (this.$orbShape) this.$orbShape.setAttribute("d", morphD);
      if (this.$orbClipPath) this.$orbClipPath.setAttribute("d", morphD);
      if (this.$orbIdleFill) this.$orbIdleFill.style.opacity = (1 - easeAct).toFixed(4);
      if (this.$orbActiveLayers) this.$orbActiveLayers.style.opacity = easeAct.toFixed(4);
      if (this.$orbGlass) this.$orbGlass.style.opacity = easeAct.toFixed(4);
      if (this.$orbSvg) {
        const haloAlpha = (0.26 * easeAct).toFixed(3);
        const shadowAlpha = (0.22 * (1 - easeAct)).toFixed(3);
        this.$orbSvg.style.filter = easeAct > 0.02
          ? `drop-shadow(0 0 calc(6.2 * var(--eu)) rgba(0,238,255,${haloAlpha}))`
          : `drop-shadow(0 1px calc(4 * var(--eu)) rgba(0,0,0,${shadowAlpha}))`;
      }

      const orbShiftX = lerp(9.5, -1.5, easeAct) - p * 145;
      const orbOpacity = clamp(1 - Math.max(0, p - 0.45) / 0.45, 0, 1);
      this.$spotHit.style.transform = `translate3d(calc(${orbShiftX.toFixed(2)} * var(--eu)), -50%, 0)`;
      this.$spotHit.style.opacity = orbOpacity.toFixed(4);
      this.$spotIdleAura.style.opacity = clamp(1 - easeAct * 1.4, 0, 1).toFixed(3);

      this.$appLayer.classList.toggle("is-active", easeAct > 0.35 && p < 0.85 && this.phase !== "splash");
      this.$appLayer.classList.toggle("is-pulling", p > 0.08 || this.phase === "splash");
      this.$appLayer.classList.toggle("is-gone", p >= 0.96);
      this.$splash.classList.toggle("is-live", p >= 0.72 || this.phase === "splash");
    }

    _drawMagnetHandles() {
      if (!this.$pathTl) return;
      const { x0, y0, x1, y1 } = this.mag;
      const offset = this.config.handleOffset;
      const { tl, br } = buildCornerPaths(x0, y0, x1, y1, offset, BLOCK_RADIUS + offset * 0.9);
      this.$pathTl.setAttribute("d", tl);
      this.$pathBr.setAttribute("d", br);
      this.$haloTl.setAttribute("d", tl);
      this.$haloBr.setAttribute("d", br);
    }

    _swapStatusText(nextText) {
      if (!this.$statusCopy || nextText === this.currentPhrase) return;
      const prevText = this.currentPhrase;
      this.currentPhrase = nextText;
      window.clearTimeout(this.swapTimer);

      if (!prevText) {
        const swap = document.createElement("span");
        swap.className = "vt-swap";
        const inLayer = document.createElement("span");
        const inRes = buildSwapWords(nextText, 40, "vt-rise");
        inLayer.append(inRes.frag);
        swap.append(inLayer);
        this.$statusCopy.replaceChildren(swap);
        return;
      }

      const swap = document.createElement("span");
      swap.className = "vt-swap";
      const outLayer = document.createElement("span");
      outLayer.setAttribute("aria-hidden", "true");
      const outRes = buildSwapWords(prevText, 0, "vt-lift");
      outLayer.append(outRes.frag);

      const inLayer = document.createElement("span");
      const inRes = buildSwapWords(nextText, 120, "vt-rise");
      inLayer.append(inRes.frag);

      swap.append(outLayer, inLayer);
      this.$statusCopy.replaceChildren(swap);
      this.swapTimer = window.setTimeout(() => outLayer.remove(), outRes.endMs + 40);
    }

    _snapToRectTarget(target) {
      this.activeSnapTarget = target;
      const rect = this._rectOfTarget(target);
      this.mag.tx0 = rect.x0;
      this.mag.ty0 = rect.y0;
      this.mag.tx1 = rect.x1;
      this.mag.ty1 = rect.y1;

      this.$blocks.forEach((b) => {
        const inside = b.c >= target.c0 && b.c <= target.c1 && b.r >= target.r0 && b.r <= target.r1;
        b.el.classList.toggle("is-snapped", inside);
      });

      const cx = (rect.x0 + rect.x1) * 0.5;
      const cy = (rect.y0 + rect.y1) * 0.5;
      const panX = clamp((220 - cx) * 0.08, -16, 16);
      const panY = clamp((620 - cy) * 0.06, -14, 14);
      this.$grid.style.transform = `translate3d(calc(${panX.toFixed(2)} * var(--eu)), calc(${panY.toFixed(2)} * var(--eu)), 0)`;
      this.$magnetSvg.style.transform = `translate3d(calc(${panX.toFixed(2)} * var(--eu)), calc(${panY.toFixed(2)} * var(--eu)), 0)`;
      this.$magnetSvg.style.transition = "transform 680ms cubic-bezier(.22,.85,.24,1), opacity 420ms cubic-bezier(.22,.8,.24,1)";

      if (this.$senseLabel && target.chip) {
        this.$senseLabel.textContent = this.config.scanContext || target.chip;
        this.$senseChip.classList.remove("is-pulse");
        void this.$senseChip.offsetWidth;
        this.$senseChip.classList.add("is-pulse");
        window.setTimeout(() => this.$senseChip?.classList.remove("is-pulse"), 420);
      }

      const phrases = this.config.phrases?.length ? this.config.phrases : DEFAULT_CONFIG.phrases;
      const phrase = phrases[target.phraseIdx % phrases.length];
      if (phrase) this._swapStatusText(phrase);

      this._ensureLoop();
      this._emitState();
    }

    _startScan() {
      this._stopScan();
      this.snapIndex = 0;

      this.$ctxWrap.classList.add("is-sensing");
      window.clearTimeout(this.sensingTimer);
      this.sensingTimer = window.setTimeout(() => {
        this.$ctxWrap?.classList.remove("is-sensing");
      }, Math.round(520 / this.config.speed));

      this._snapToRectTarget(SCAN_SEQUENCE[0]);
      this._scheduleNextScan();
    }

    _scheduleNextScan(overrideMs) {
      this._stopScan();
      const delay = Math.round((overrideMs ?? this.config.snapIntervalMs) / Math.max(0.15, this.config.speed));
      this.scanTimer = window.setTimeout(() => {
        if (this.phase !== "splash") return;
        const nextIdx = this.snapIndex + 1;
        if (nextIdx >= SCAN_SEQUENCE.length) {
          if (!this.config.loopSplash) return;
          this.snapIndex = 0;
        } else {
          this.snapIndex = nextIdx;
        }
        this._snapToRectTarget(SCAN_SEQUENCE[this.snapIndex]);
        this._scheduleNextScan();
      }, delay);
    }

    _stopScan() {
      window.clearTimeout(this.scanTimer);
      this.scanTimer = 0;
    }

    _ensureLoop() {
      if (this.raf) return;
      this.lastFrame = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
        this.lastFrame = now;
        const dt = rawDt * Math.max(0.15, this.config.speed);

        let alive = false;

        // 1) 활성화 전환 (스프링 바운스 없이 과감쇠로 은은하고 매끄럽게 확산)
        if (Math.abs(this.act - this.actTarget) > 0.0008 || Math.abs(this.actVel) > 0.0008) {
          const k = 120;
          const d = 24;
          const acc = k * (this.actTarget - this.act) - d * this.actVel;
          this.actVel += acc * dt;
          this.act = clamp(this.act + this.actVel * dt, 0, 1);
          alive = true;
        } else {
          this.act = this.actTarget;
          this.actVel = 0;
        }

        // 2) 당기기 전환 스프링
        if (!this.dragging) {
          if (Math.abs(this.pull - this.pullTarget) > 0.0008 || Math.abs(this.pullVel) > 0.0008) {
            const k = this.pullTarget > 0.5 ? 115 : 185;
            const d = this.pullTarget > 0.5 ? 20 : 22;
            const acc = k * (this.pullTarget - this.pull) - d * this.pullVel;
            this.pullVel += acc * dt;
            this.pull = clamp(this.pull + this.pullVel * dt, 0, 1);
            alive = true;
          } else {
            this.pull = this.pullTarget;
            this.pullVel = 0;
          }
        }

        // 3) 자석 핸들 4축 독립 스프링
        const mk = this.config.handleStiffness;
        const md = this.config.handleDamping;
        const mm = Math.max(0.2, this.config.handleMass);
        let magSpeed = 0;
        for (const [kPos, kVel, kTgt] of [
          ["x0", "vx0", "tx0"],
          ["y0", "vy0", "ty0"],
          ["x1", "vx1", "tx1"],
          ["y1", "vy1", "ty1"]
        ]) {
          const diff = this.mag[kTgt] - this.mag[kPos];
          const vel = this.mag[kVel];
          if (Math.abs(diff) > 0.08 || Math.abs(vel) > 0.08) {
            const acc = (mk * diff - md * vel) / mm;
            this.mag[kVel] = vel + acc * dt;
            this.mag[kPos] += this.mag[kVel] * dt;
            magSpeed += Math.abs(this.mag[kVel]) + Math.abs(diff);
            alive = true;
          } else {
            this.mag[kPos] = this.mag[kTgt];
            this.mag[kVel] = 0;
          }
        }

        this.$magnetSvg?.classList.toggle("is-locked", this.phase === "splash" && magSpeed < 12);

        this._applyVisuals();
        this._drawMagnetHandles();

        if (alive) {
          this.raf = requestAnimationFrame(tick);
        } else {
          this.raf = 0;
          this._emitState();
        }
      };
      this.raf = requestAnimationFrame(tick);
    }

    _stopLoop() {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }

    _emitState() {
      this.dispatchEvent(new CustomEvent("entry-state", {
        bubbles: true,
        detail: {
          phase: this.phase,
          act: this.act,
          pull: this.pull,
          snapIndex: this.snapIndex,
          snapCount: SCAN_SEQUENCE.length,
          snapChip: this.activeSnapTarget?.chip || ""
        }
      }));
    }

    setPhase(nextPhase) {
      this.phase = nextPhase;
      this.$splash?.classList.remove("is-exiting");
      if (nextPhase === "idle") {
        this._stopScan();
        this.actTarget = 0;
        this.pullTarget = 0;
      } else if (nextPhase === "active") {
        this._stopScan();
        this.actTarget = 1;
        this.pullTarget = 0;
      } else if (nextPhase === "splash") {
        this.actTarget = 1;
        this.pullTarget = 1;
        this._startScan();
      }
      this._ensureLoop();
      this._emitState();
    }

    setSplashExiting(exiting) {
      this.$splash?.classList.toggle("is-exiting", Boolean(exiting));
      if (exiting) this._stopScan();
    }

    // Feed에서 좌측 엣지를 오른쪽으로 스와이프해 복귀할 때: 스포셜라이징 없이 앱스크린만 리버스로 복귀
    setReverseReturn(progress) {
      const r = clamp(Number(progress) || 0, 0, 1);
      this._stopScan();
      this.$splash?.classList.remove("is-live", "is-exiting");
      this.dragging = true;
      this.act = 0;
      this.actTarget = 0;
      this.actVel = 0;
      this.pull = 1 - r;
      this.pullTarget = 1 - r;
      this.pullVel = 0;
      this._applyVisuals();
      // 스포셜라이징 레이어는 숨김 유지
      this.style.setProperty("--splash", "0");
    }

    finishReverseReturn(commit) {
      this.dragging = false;
      if (commit) {
        this.phase = "idle";
        this.actTarget = 0;
        this.pullTarget = 0;
        this.$splash?.classList.remove("is-live", "is-exiting");
        this._ensureLoop();
        this._emitState();
      } else {
        this.pull = 1;
        this.pullTarget = 1;
        this.act = 1;
        this.actTarget = 1;
        this._applyVisuals();
      }
    }

    setPullProgress(value) {
      const p = clamp(Number(value) || 0, 0, 1);
      this.dragging = false;
      this.pull = p;
      this.pullTarget = p;
      this.pullVel = 0;
      if (p > 0.01) {
        this.act = 1;
        this.actTarget = 1;
        this.actVel = 0;
      }
      if (p >= 0.95) {
        if (this.phase !== "splash") {
          this.phase = "splash";
          this._startScan();
        }
      } else if (p > 0.01) {
        this._stopScan();
        this.phase = "active";
      } else {
        this._stopScan();
        this.phase = this.actTarget > 0.5 ? "active" : "idle";
      }
      this._applyVisuals();
      this._emitState();
    }

    replayFullSequence() {
      this._stopScan();
      this.setPhase("idle");
      window.setTimeout(() => {
        if (this.phase === "idle") this.setPhase("active");
      }, Math.round(450 / this.config.speed));
      window.setTimeout(() => {
        if (this.phase === "active") this.setPhase("splash");
      }, Math.round(1550 / this.config.speed));
    }

    snapNext() {
      if (this.phase !== "splash") {
        this.setPhase("splash");
        return;
      }
      this.snapIndex = (this.snapIndex + 1) % SCAN_SEQUENCE.length;
      this._snapToRectTarget(SCAN_SEQUENCE[this.snapIndex]);
      if (this.config.loopSplash) this._scheduleNextScan();
    }

    setScreenshotUrl(url) {
      this.screenshotUrl = url || DEFAULT_SCREENSHOT;
      const safe = this.screenshotUrl.startsWith("blob:") || this.screenshotUrl.startsWith("data:")
        ? this.screenshotUrl
        : encodeURI(this.screenshotUrl);
      if (this.$appShot) this.$appShot.src = safe;
    }

    getConfig() {
      return {
        ...this.config,
        phrases: [...this.config.phrases]
      };
    }

    setConfig(partial) {
      if (!partial || typeof partial !== "object") return;
      this.config = {
        ...this.config,
        ...partial,
        phrases: Array.isArray(partial.phrases) ? [...partial.phrases] : this.config.phrases
      };
      this._applyConfigStyles();
      this._applyVisuals();
      if (this.phase === "splash") {
        if (this.config.loopSplash && !this.scanTimer) this._scheduleNextScan();
        if (!this.config.loopSplash) this._stopScan();
      }
    }

    resetConfig() {
      this.setConfig({
        ...DEFAULT_CONFIG,
        phrases: [...DEFAULT_CONFIG.phrases]
      });
      this.setScreenshotUrl(DEFAULT_SCREENSHOT);
    }
  }

  if (!customElements.get("spotial-entry")) {
    customElements.define("spotial-entry", SpotialEntryElement);
  }
  window.SPOTIAL_ENTRY_DEFAULTS = DEFAULT_CONFIG;
})();
