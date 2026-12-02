(() => {
  const DEFAULT_SCREENSHOT = "entry-asset/feat/app-screen.png"; // 사진에 박혀 있던 점·라임 글로우를 지운 버전 (영문 파일명: 맥에서 올린 한글 파일명은 주소가 깨질 수 있다)

  const DEFAULT_CONFIG = {
    inwardScale: 0.968,
    rimBlur: 10,
    rimDistort: 16,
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

  // 공간 데이터 블럭 메타데이터 (실제 저장 이미지 + 에메랄드/라임/시안 글래스 블럭 조합)
  const BLOCKS = [
    // Row 0 (y=161.72) — 상단 어두운 맥락 블럭
    { c: 0, r: 0, ambient: true, bg: "linear-gradient(155deg,#253620,#0d140c)", label: "Context" },
    { c: 1, r: 0, ambient: true, bg: "linear-gradient(145deg,#35482e,#141d12)", label: "Trip prep" },
    { c: 2, r: 0, ambient: true, bg: "linear-gradient(150deg,#2d382a,#101510)", label: "Notes" },
    { c: 3, r: 0, ambient: true, bg: "linear-gradient(160deg,#1e311a,#0c120b)", label: "Calendar" },
    // Row 1 (y=325.0) — 중단 반투명 글래스·그린 톤 블럭
    { c: 0, r: 1, ambient: true, bg: "linear-gradient(155deg,#5a7446,#1f2d19)", label: "Reminders" },
    { c: 1, r: 1, ambient: true, bg: "linear-gradient(145deg,#3f6327,#172611)", label: "Checklist" },
    { c: 2, r: 1, ambient: true, bg: "linear-gradient(150deg,#375223,#131e0f)", label: "Weather" },
    { c: 3, r: 1, ambient: true, bg: "linear-gradient(155deg,#4f7a2c,#1c3012)", label: "Flights" },
    // Row 2 (y=488.05) — 메인 포토 & 라이트 블럭
    { c: 0, r: 2, ambient: true, bg: "linear-gradient(145deg,#d89c2e,#59320c)", label: "Cafe" },
    { c: 1, r: 2, img: "full-app/public/images/saves/sv_011.jpg", label: "Trip gear" },
    { c: 2, r: 2, img: "full-app/public/images/saves/sv_014.jpg", label: "Warm outer" },
    { c: 3, r: 2, ambient: true, bg: "linear-gradient(155deg,#99f042,#3d7a18)", label: "Highlight" },
    // Row 3 (y=650.51) — 메인 포토 블럭
    { c: 0, r: 3, img: "full-app/public/images/saves/sv_004.jpg", label: "Street" },
    { c: 1, r: 3, img: "full-app/public/images/saves/sv_006.jpg", label: "Airport" },
    { c: 2, r: 3, img: "full-app/public/images/saves/sv_018.jpg", label: "Packing" },
    { c: 3, r: 3, img: "full-app/public/images/saves/sv_022.jpg", label: "Transfer" },
    // Row 4 (y=812.97) — 하단 블리드 블럭
    { c: 0, r: 4, ambient: true, bg: "linear-gradient(150deg,#ff6eb8,#7b2152)", label: "Reel" },
    { c: 1, r: 4, img: "full-app/public/images/saves/sv_030.jpg", label: "Moments" },
    { c: 2, r: 4, ambient: true, bg: "linear-gradient(145deg,#7ef2ec,#246e75)", label: "Map pin" },
    { c: 3, r: 4, ambient: true, bg: "linear-gradient(145deg,#66ece5,#1f666c)", label: "Route" }
  ];

  // 자석 핸들 탐색 시퀀스: 단일 박스 ↔ 가로 2개 ↔ 세로 2개 ↔ 2x2 조합 반복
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

  // 자석 핸들 TL / BR 아크 경로 (440x956 논리 좌표)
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

    // TL corner arc (하단 수직 끝 → 좌상단 라운드 → 우측 수평 끝)
    const tl = `M ${bx0.toFixed(2)} ${(by0 + r + tail).toFixed(2)} L ${bx0.toFixed(2)} ${(by0 + r).toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(bx0 + r).toFixed(2)} ${by0.toFixed(2)} L ${(bx0 + r + tail).toFixed(2)} ${by0.toFixed(2)}`;
    // BR corner arc (상단 수직 끝 → 우하단 라운드 → 좌측 수평 끝)
    const br = `M ${bx1.toFixed(2)} ${(by1 - r - tail).toFixed(2)} L ${bx1.toFixed(2)} ${(by1 - r).toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(bx1 - r).toFixed(2)} ${by1.toFixed(2)} L ${(bx1 - r - tail).toFixed(2)} ${by1.toFixed(2)}`;
    return { tl, br, bx0, by0, bx1, by1, r };
  }

  // 스팟 메뉴 (Figma 296:1624): 항목 가운데 y는 440 × 956 좌표
  const MENU_OPTS = ["ask", "shadow", "memo"];
  // Shadowing · Select (Figma 322:820 / 322:821): 섀도잉 중인 사파리 페이지와 고를 수 있는 정보 영역 (440 × 956 좌표)
  const SAFARI_SHOT = "entry-asset/feat/safari-tog.png";
  const SELECT_REGIONS = [
    { x: 17, y: 110, w: 405, h: 88 },   // Refer to our TOG Rating Guide…
    { x: 17, y: 223, w: 405, h: 429 },  // Nursery Temp 차트
    { x: 17, y: 745, w: 369, h: 163 }   // How to Check if Your Baby…
  ];
  const SELECT_TOP = 116;                              // 고른 영역이 올라와 앉는 높이
  const SELECT_MAX_H = 440;
  const ANSWER_FOCUS = { x: 141, y: 474, w: 280, h: 100 }; // 답에서 짚어 주는 부분 (3.0 TOG 줄)
  const ASK_SAMPLE = "How should I prepare starting next month?";
  const ANSWER_HTML = "Temperatures will <b>drop significantly,</b><br>so I’d recommend having at least<br><b>three outfits ready.</b>";
  const TOUCH = typeof matchMedia === "function" && matchMedia("(pointer:coarse)").matches;
  const MENU_LABEL = { ask: "Ask to Spotial", shadow: "Shadowing", memo: "Quick Memo" };
  const MENU_OPT_Y = [537.67, 600.41, 663.13];
  const MENU_STEP = 46;        // 위아래로 이만큼 밀면 한 칸
  const MENU_MIN_PULL = 0.06;  // 이만큼 당긴 채 머무르면 메뉴
  const MENU_MAX_PULL = 0.5;   // 이보다 깊게 당기면 메뉴 없이 스플래시로
  const MENU_HOLD_MS = 280;
  const MENU_OPEN_PX = 34;     // 안쪽으로 이만큼(논리 px)만 당겨도 메뉴가 열린다 (그동안 점 1 → 점 2로 변한다)

  // ── 스팟 점 모핑: 점 1(회색 원 16px) → 점 2(라임 물방울, 왼쪽으로 꼬리) ──
  // 점 2 경로(Figma 320:390, 47×46)를 모두 큐빅 6구간으로 맞추고, 같은 각도의 원 위 점과 보간한다.
  const ORB_C = [24.0, 22.9];
  const ORB_R = 7.69;
  const DROP_P0 = [14.3031, 27.7596];
  const DROP_SEGS = (() => {
    const L = (a, b) => [[a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3], [a[0] + (b[0] - a[0]) * 2 / 3, a[1] + (b[1] - a[1]) * 2 / 3], b];
    const p1 = [14.3031, 18.0309], p2 = [16.1891, 15.9241], p3 = [31.3662, 15.505], p4 = [31.3662, 30.2855], p5 = [16.1891, 29.8663];
    return [
      [[11.824, 24.9904], [11.824, 20.8], p1],
      L(p1, p2),
      [[20.1904, 11.4546], [27.1244, 11.2631], p3],
      [[35.4478, 19.5865], [35.4478, 26.2039], p4],
      [[27.1244, 34.5273], [20.1904, 34.3358], p5],
      L(p5, DROP_P0)
    ];
  })();
  const CIRCLE_SEGS = (() => {
    const ang = (pt) => Math.atan2(pt[1] - ORB_C[1], pt[0] - ORB_C[0]);
    const on = (t) => [ORB_C[0] + ORB_R * Math.cos(t), ORB_C[1] + ORB_R * Math.sin(t)];
    const anchors = [DROP_P0, ...DROP_SEGS.map((sg) => sg[2])];
    let angles = anchors.map(ang);
    // 물방울 경로의 진행 방향(화면 좌표에서 각도 증가)을 따라 한 바퀴로 맞춘다
    for (let i = 1; i < angles.length; i++) {
      while (angles[i] < angles[i - 1]) angles[i] += Math.PI * 2;
    }
    angles[angles.length - 1] = angles[0] + Math.PI * 2;
    const segs = [];
    for (let i = 0; i < 6; i++) {
      const a0 = angles[i], a1 = angles[i + 1], d = a1 - a0;
      const k = (4 / 3) * Math.tan(d / 4) * ORB_R;
      const s0 = on(a0), s1 = on(a1);
      segs.push([
        [s0[0] - k * Math.sin(a0), s0[1] + k * Math.cos(a0)],
        [s1[0] + k * Math.sin(a1), s1[1] - k * Math.cos(a1)],
        s1
      ]);
    }
    return { start: on(angles[0]), segs };
  })();
  const ease = (t) => t * t * (3 - 2 * t);
  function orbPath(t) {
    const m = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const f = (pt) => `${pt[0].toFixed(3)} ${pt[1].toFixed(3)}`;
    let d = `M${f(m(CIRCLE_SEGS.start, DROP_P0))}`;
    for (let i = 0; i < 6; i++) {
      const c = CIRCLE_SEGS.segs[i], q = DROP_SEGS[i];
      d += `C${f(m(c[0], q[0]))} ${f(m(c[1], q[1]))} ${f(m(c[2], q[2]))}`;
    }
    return d + "Z";
  }

  class SpotialEntryElement extends HTMLElement {
    constructor() {
      super();
      this.config = {
        ...DEFAULT_CONFIG,
        phrases: [...DEFAULT_CONFIG.phrases]
      };
      this.screenshotUrl = DEFAULT_SCREENSHOT;
      this.phase = "idle"; // idle | active | splash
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

      // 스팟 메뉴 (Ask to Spotial · Shadowing · Quick Memo)
      this.menuOpen = false;
      this.menuIdx = 0;
      this.menuIdx0 = 0;
      this.menuY0 = 0;
      this.menuSlid = false;
      this.holdTimer = 0;

      this.snapIndex = 0;
      this.currentPhrase = "";
      this.scanTimer = 0;
      this.sensingTimer = 0;
      this.swapTimer = 0;
      this.raf = 0;
      this.lastFrame = 0;

      // 자석 핸들 스프링 상태 (x0, y0, x1, y1)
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
      this._render();
      this._syncUnit();
      if (typeof ResizeObserver !== "undefined") {
        this._ro = new ResizeObserver(() => this._syncUnit());
        this._ro.observe(this);
      }
      this._bindEvents();
      this._bindFeatures();
      this._applyConfigStyles();
      this._applyVisuals();
      this._emitState();
    }

    disconnectedCallback() {
      this._ro?.disconnect();
      this._stopLoop();
      this._stopScan();
      window.clearTimeout(this.sensingTimer);
      window.clearTimeout(this.swapTimer);
    }

    _syncUnit() {
      const w = this.clientWidth;
      if (w > 0) { this.style.setProperty("--eu", `${w / 440}px`); this.style.setProperty("--eus", String(w / 440)); }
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
      const shot = encodeURI(this.screenshotUrl);
      this.innerHTML = `
        <svg class="se-svg-defs" aria-hidden="true">
          <defs>
            <!-- 위아래 외곽 광학 굴절·왜곡 필터 (레이어를 벗어나기 직전 킥 어포던스) -->
            <filter id="se-rim-displace" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.012 0.042" numOctaves="2" seed="7" result="noise"/>
              <feDisplacementMap id="se-displace-map" in="SourceGraphic" in2="noise" scale="16" xChannelSelector="R" yChannelSelector="G"/>
            </filter>
          </defs>
        </svg>

        <div class="se-stage">
          <!-- LAYER 1: 스플래시 탐색 화면 -->
          <section class="se-splash" aria-label="스플래시 탐색 화면">
            <!-- 좌상단 정적 엣지 글로우 (봉우리 넓게 확산 + 끝 라인 샤프) -->
            <div class="se-left-edge" aria-hidden="true">
              <svg viewBox="-56 -44 176 424" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <filter id="se-edge-wide" x="-56" y="-44" width="176" height="424" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="26"/>
                  </filter>
                  <filter id="se-edge-mid" x="-56" y="-44" width="176" height="424" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="11.5"/>
                  </filter>
                  <filter id="se-edge-sharp" x="-56" y="-44" width="176" height="424" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="0.9"/>
                  </filter>
                  <linearGradient id="se-eg-bloom" x1="0" y1="167.72" x2="58" y2="167.72" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#C2FBFF" stop-opacity="0.88"/>
                    <stop offset="0.46" stop-color="#CEFF5B" stop-opacity="0.92"/>
                    <stop offset="1" stop-color="#CEFF5B" stop-opacity="0.34"/>
                  </linearGradient>
                  <linearGradient id="se-eg-mid" x1="-1" y1="167.72" x2="32" y2="167.72" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#C2FBFF" stop-opacity="0.96"/>
                    <stop offset="0.56" stop-color="#CEFF5B" stop-opacity="0.94"/>
                    <stop offset="1" stop-color="#CEFF5B" stop-opacity="0.72"/>
                  </linearGradient>
                  <linearGradient id="se-eg-sharp" x1="0" y1="167.72" x2="11.5" y2="167.72" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#E6FEFF" stop-opacity="0.98"/>
                    <stop offset="0.34" stop-color="#C2FBFF" stop-opacity="0.94"/>
                    <stop offset="0.72" stop-color="#CEFF5B" stop-opacity="0.62"/>
                    <stop offset="1" stop-color="#CEFF5B" stop-opacity="0"/>
                  </linearGradient>
                  <linearGradient id="se-eg-vmid" x1="0" y1="4" x2="0" y2="334" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#fff" stop-opacity="0"/>
                    <stop offset="0.22" stop-color="#fff" stop-opacity="0.58"/>
                    <stop offset="0.5" stop-color="#fff" stop-opacity="1"/>
                    <stop offset="0.78" stop-color="#fff" stop-opacity="0.58"/>
                    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
                  </linearGradient>
                  <linearGradient id="se-eg-vsharp" x1="0" y1="10" x2="0" y2="326" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#fff" stop-opacity="0"/>
                    <stop offset="0.14" stop-color="#fff" stop-opacity="0.88"/>
                    <stop offset="0.5" stop-color="#fff" stop-opacity="0.8"/>
                    <stop offset="0.86" stop-color="#fff" stop-opacity="0.88"/>
                    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
                  </linearGradient>
                  <mask id="se-m-mid"><rect x="-56" y="-44" width="176" height="424" fill="url(#se-eg-vmid)"/></mask>
                  <mask id="se-m-sharp"><rect x="-56" y="-44" width="176" height="424" fill="url(#se-eg-vsharp)"/></mask>
                </defs>
                <g filter="url(#se-edge-wide)">
                  <path d="M-2 76C-2 76 7 110 24 134C36 150 52 159 52 167.722C52 176.4 36 185.5 24 201.5C7 225.5 -2 260 -2 260Z" fill="url(#se-eg-bloom)"/>
                </g>
                <g mask="url(#se-m-mid)" filter="url(#se-edge-mid)">
                  <path d="M31.3262 167.722C31.3262 159.254 31.3262 150.044 20.3792 131.084C9.7135 112.61 2.22241 89.4428 2.22241 61.7948C2.22241 15.5384 14 2 14 2L0 2L0 336.513C0 336.513 0.2 324.931 0.8 303.231C1.65 247.949 9.55777 223.102 20.3792 204.359C31.3262 185.398 31.3263 176.19 31.3262 167.722Z" fill="url(#se-eg-mid)"/>
                </g>
                <g mask="url(#se-m-sharp)" filter="url(#se-edge-sharp)">
                  <path d="M0 10C0 10 0.7 54 3.2 94C5.3 126 10.2 149 11.4 167.722C10.2 186.4 5.3 209.4 3.2 241.4C0.7 281.4 0 326 0 326Z" fill="url(#se-eg-sharp)"/>
                </g>
              </svg>
            </div>

            <!-- 공간 블럭 그리드 -->
            <div class="se-grid-viewport">
              <div class="se-grid"></div>
            </div>

            <!-- 자석 스냅 TL · BR 핸들 레이어 -->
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

            <!-- 상단 맥락칩 -->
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

            <!-- 하단 스팟 시길 + SwapText 문구 -->
            <div class="se-bottom-status">
              <span class="se-spot-sigil" aria-hidden="true">
                <img src="context-asset/icons/spot.svg" alt="">
              </span>
              <span class="se-status-copy">
                <span class="vt-swap"><span>Spotting what matters now</span></span>
              </span>
            </div>
          </section>

          <!-- LAYER 2: 앱 스크린샷 + 외곽 왜곡·블러·글로우 + 우측 봉긋 스팟 -->
          <section class="se-app-layer" aria-label="앱 화면 및 측면 스팟">
            <div class="se-outer-halo" aria-hidden="true"></div>

            <div class="se-app-frame">
              <img class="se-app-shot" src="${shot}" alt="App screen">
              <div class="se-app-veil" aria-hidden="true"></div>

              <!-- 상단 외곽 왜곡 + 블러 + 글로우 밴드 -->
              <div class="se-rim-band se-rim-top" aria-hidden="true">
                <div class="se-rim-warp" style="background-image:url('${shot}')"></div>
                <div class="se-rim-glow-top"></div>
              </div>

              <!-- 하단 외곽 왜곡 + 블러 + 글로우 밴드 -->
              <div class="se-rim-band se-rim-bottom" aria-hidden="true">
                <div class="se-rim-warp" style="background-image:url('${shot}')"></div>
                <div class="se-rim-glow-bottom"></div>
              </div>
            </div>

            <!-- 우측 측면 스팟 활성화 영역 (화면 밖에서 차오르듯 봉긋하게 올라오는 검은 포켓 + 글래스 오브) -->
            <div class="se-spot-dock">
              <div class="se-spot-idle-aura" aria-hidden="true"></div>
              <svg class="se-pocket-svg" viewBox="0 0 96 310" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <defs>
                  <filter id="se-pk-blur-out" x="-30" y="-20" width="150" height="350" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="8.5"/>
                  </filter>
                  <filter id="se-pk-blur-in" x="-30" y="-20" width="150" height="350" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="5.5"/>
                  </filter>
                  <linearGradient id="se-pk-rim" x1="48" y1="155" x2="96" y2="155" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#CEFF5B" stop-opacity="0.44"/>
                    <stop offset="0.32" stop-color="#050805" stop-opacity="0.98"/>
                    <stop offset="1" stop-color="#000000" stop-opacity="1"/>
                  </linearGradient>
                </defs>
                <!-- 외곽 소프트 라임-블랙 부풀림 -->
                <g filter="url(#se-pk-blur-out)">
                  <path d="M56 155C56 144 57 136 69 116C84 91 88 32 92 10L98 10L98 300L92 300C88 278 84 219 69 194C57 174 56 166 56 155Z" fill="url(#se-pk-rim)"/>
                </g>
                <!-- 내부 깊고 매끄러운 검은 메니스커스 곡선 -->
                <g filter="url(#se-pk-blur-in)">
                  <path d="M46 155C46 148 47 142 63 128C82 111 86 64 92 48L98 48L98 262L92 262C86 246 82 199 63 182C47 168 46 162 46 155Z" fill="#000000"/>
                </g>
              </svg>

              <button type="button" class="se-spot-hit" aria-label="측면 스팟 활성화 및 당기기">
                <svg class="se-spot-orb" viewBox="0 0 47 46" fill="none" aria-hidden="true">
                  <defs>
                    <filter id="se-orb-glow" x="-8" y="-8" width="63" height="62" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                      <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
                      <feGaussianBlur stdDeviation="6.22188"/>
                      <feComposite in2="hardAlpha" operator="out"/>
                      <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0.933334 0 0 0 0 1 0 0 0 0.24 0" result="glow"/>
                      <feBlend mode="normal" in="SourceGraphic" in2="glow"/>
                    </filter>
                    <linearGradient id="se-orb-lime" x1="15.9561" y1="15.2951" x2="31.1564" y2="30.4953" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#C7FF43"/><stop offset="1" stop-color="#9DFF8E"/>
                    </linearGradient>
                    <linearGradient id="se-orb-rim" x1="15.84" y1="20.18" x2="33.71" y2="27.17" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#fff"/><stop offset="0.182323" stop-color="#fff" stop-opacity="0.22"/><stop offset="1" stop-color="#fff"/>
                    </linearGradient>
                  </defs>
                  <!-- 점 1: 회색 반투명 원 + 흰 그라데이션 테두리 -->
                  <g class="se-orb-dot">
                    <path class="se-morph-path" fill="#323232" fill-opacity="0.41" stroke="url(#se-orb-rim)" stroke-opacity="0.4" stroke-width="0.8"/>
                  </g>
                  <!-- 점 2: 라임 물방울 + 시안 글로우 -->
                  <g class="se-orb-drop" filter="url(#se-orb-glow)">
                    <path class="se-morph-path" fill="#A9FFDB" fill-opacity="0.22"/>
                    <path class="se-morph-path" fill="url(#se-orb-lime)" fill-opacity="0.22" stroke="#CEFF5B" stroke-opacity="0.16" stroke-width="1.04"/>
                  </g>
                </svg>
              </button>
            </div>

            <!-- 스팟 메뉴 (Figma 296:1616 · 296:2227): 살짝 당긴 채 위아래로 밀어 고른다 -->
            <div class="se-menu" role="listbox" aria-label="Spotial 기능 선택">
              <button type="button" class="se-opt" data-opt="ask" role="option">Ask to Spotial</button>
              <button type="button" class="se-opt" data-opt="shadow" role="option">Shadowing</button>
              <button type="button" class="se-opt" data-opt="memo" role="option">Quick Memo</button>
              <span class="se-menu-dot" aria-hidden="true"></span>
              <button type="button" class="se-menu-close" aria-label="메뉴 닫기"><svg viewBox="0 0 14 14"><path d="M1.5 1.5l11 11M12.5 1.5l-11 11"/></svg></button>
            </div>
            <!-- Quick Memo · Shadowing 다음 화면 (Figma 01 · 02, 440 × 956 좌표를 --eus로 축소) -->
            <div class="sf" aria-hidden="false">
              <div class="sf-black" aria-hidden="true"></div>
              <div class="sf-live" aria-hidden="true"></div>
              <div class="sf-island" aria-hidden="true"><i></i></div>
              <span class="sf-saved" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg></span>

              <!-- 01 Quick Memo (296:1314 → 296:1515 → 296:1414 → 296:1646) -->
              <section class="sf-memo" aria-label="Quick Memo">
                <p class="sf-label"><img src="full-app/src/vibe/assets/spot-mark.svg" alt=""><span>Quick Memo...</span></p>
                <form class="sf-row sf-memo-row" autocomplete="off">
                  <label class="sf-field"><input type="text" class="sf-memo-input" placeholder="Write your context..." aria-label="Write your context" enterkeyhint="send"></label>
                  <button type="submit" class="sf-btn" aria-label="Save memo">
                    <img class="sf-i-spot" src="full-app/src/vibe/assets/spot-mark.svg" alt="">
                    <svg class="sf-i-send" viewBox="0 0 24 24"><path d="M3.5 11.6 20.3 4 13.9 20.6l-2.3-6.9z"/></svg>
                  </button>
                </form>
                <button type="button" class="sf-kbd" aria-label="Type the sample memo"><img src="entry-asset/feat/keyboard-kr.png" alt=""></button>
              </section>

              <!-- 02 Shadowing 설정 (296:2260) -->
              <section class="sf-shadow" aria-label="Spotial shadowing">
                <p class="sf-title"><b>spotial</b> shadowing</p>
                <button type="button" class="sf-round sf-gear" aria-label="Shadowing settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5"/></svg></button>
                <div class="sf-apps" aria-hidden="true"><img src="entry-asset/feat/shadow-apps.png" alt=""></div>
                <p class="sf-copy">Works across all apps<br>where Spotial has access.</p>
                <button type="button" class="sf-scope">This app only</button>
                <form class="sf-row sf-shadow-row" autocomplete="off">
                  <label class="sf-field"><input type="text" class="sf-shadow-input" placeholder="Tell us what you want to shadow" aria-label="Tell us what you want to shadow" enterkeyhint="go"></label>
                  <button type="submit" class="sf-start">Start</button>
                </form>
                <button type="button" class="sf-kbd" aria-label="Type the sample request"><img src="entry-asset/feat/keyboard-kr.png" alt=""></button>
              </section>

              <!-- 02 Shadowing 패널: 섀도잉 중 스팟을 다시 당기면 (296:2039) -->
              <section class="sf-panel" aria-label="Spotial shadowing panel">
                <p class="sf-title"><b>spotial</b> shadowing</p>
                <div class="sf-chips">
                  <div class="sf-chip-row">
                    <span class="sf-axis">At</span>
                    <span class="sf-arc"><img class="sf-arc-l" src="context-asset/icons/framing-left.svg" alt=""><span class="sf-chip-white">Home</span><span class="sf-chip-dim">09:52</span><img class="sf-arc-r" src="context-asset/icons/framing-right.svg" alt=""></span>
                    <span class="sf-arc"><img class="sf-arc-l" src="context-asset/icons/framing-left.svg" alt=""><span class="sf-chip-lime">Safari</span><img class="sf-arc-r" src="context-asset/icons/framing-right.svg" alt=""></span>
                  </div>
                  <div class="sf-chip-row">
                    <span class="sf-axis">FOR</span>
                    <span class="sf-arc"><img class="sf-arc-l" src="context-asset/icons/framing-left.svg" alt=""><span class="sf-chip-lime">Baby Winter Clothing</span><span class="sf-chip-lime sf-late">Shopping List</span><img class="sf-arc-r" src="context-asset/icons/framing-right.svg" alt=""></span>
                  </div>
                </div>
                <div class="sf-panel-bottom">
                  <form class="sf-row sf-panel-row" autocomplete="off" onsubmit="return false">
                    <label class="sf-field"><input type="text" placeholder="Ask Spotial anything..." aria-label="Ask Spotial anything"></label>
                    <button type="button" class="sf-btn" aria-label="Talk with Spotial"><img class="sf-i-spot" src="full-app/src/vibe/assets/spot-mark.svg" alt=""></button>
                  </form>
                  <div class="sf-actions">
                    <button type="button" data-act="memo">Add Memo</button>
                    <button type="button" data-act="select">Select</button>
                    <button type="button" data-act="extend">Extend</button>
                  </div>
                  <button type="button" class="sf-end">End Shadowing</button>
                </div>
              </section>

              <!-- 02 Shadowing › Select: 정보 영역을 탭하거나 드래그해서 고른다 (322:793) -->
              <section class="sf-select" aria-label="Select an area">
                <p class="sf-title"><b>Select an area</b> or <b>drag</b> to select.</p>
                <button type="button" class="sf-round sf-select-close" aria-label="Cancel select"><svg viewBox="0 0 14 14"><path d="M1.5 1.5l11 11M12.5 1.5l-11 11"/></svg></button>
                ${SELECT_REGIONS.map((r, i) => `<button type="button" class="sf-region" data-i="${i}" aria-label="Select area ${i + 1}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px"></button>`).join("")}
                <span class="sf-drag" aria-hidden="true"></span>
              </section>

              <!-- 고른 영역 + 질문/메모 → 답 (322:818 → 322:819) -->
              <section class="sf-ask" aria-label="Ask about the selected area">
                <p class="sf-title"><b>spotial</b> shadowing</p>
                <button type="button" class="sf-round sf-ask-close" aria-label="Save and close"><svg viewBox="0 0 14 14"><path d="M1.5 1.5l11 11M12.5 1.5l-11 11"/></svg></button>
                <div class="sf-crop sf-crop-sel"><img src="${SAFARI_SHOT}" alt=""><i class="sf-br sf-br-tl"></i><i class="sf-br sf-br-br"></i></div>
                <div class="sf-crop sf-crop-focus"><img src="${SAFARI_SHOT}" alt=""><i class="sf-br sf-br-tl"></i><i class="sf-br sf-br-br"></i></div>
                <p class="sf-answer" aria-live="polite"></p>
                <form class="sf-row sf-ask-row" autocomplete="off">
                  <label class="sf-field"><input type="text" class="sf-ask-input" placeholder="Ask Spotial anything..." aria-label="Ask Spotial anything" enterkeyhint="send"></label>
                  <button type="submit" class="sf-btn" aria-label="Send">
                    <img class="sf-i-spot" src="full-app/src/vibe/assets/spot-mark.svg" alt="">
                    <svg class="sf-i-send" viewBox="0 0 24 24"><path d="M3.5 11.6 20.3 4 13.9 20.6l-2.3-6.9z"/></svg>
                  </button>
                </form>
                <button type="button" class="sf-kbd" aria-label="Type the sample question"><img src="entry-asset/feat/keyboard-kr.png" alt=""></button>
              </section>
            </div>
            <p class="se-toast" role="status" aria-live="polite"></p>
          </section>
        </div>
      `;

      // DOM 참조 캐싱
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
      this.$rimWarps = Array.from(this.querySelectorAll(".se-rim-warp"));
      this.$displaceMap = this.querySelector("#se-displace-map");
      this.$pocketSvg = this.querySelector(".se-pocket-svg");
      this.$spotDock = this.querySelector(".se-spot-dock");
      this.$spotHit = this.querySelector(".se-spot-hit");
      this.$spotIdleAura = this.querySelector(".se-spot-idle-aura");
      this.$morphPaths = this.querySelectorAll(".se-morph-path");
      this.$orbDot = this.querySelector(".se-orb-dot");
      this.$orbDrop = this.querySelector(".se-orb-drop");
      this.morph = 0;
      this._setMorph(0);
      this.$menu = this.querySelector(".se-menu");
      this.$opts = Array.from(this.querySelectorAll(".se-opt"));
      this.$menuClose = this.querySelector(".se-menu-close");
      this.$toast = this.querySelector(".se-toast");
      this.$sf = this.querySelector(".sf");
      this.feat = null;        // null | "memo" | "memo-saved" | "shadow-setup" | "shadow-panel"
      this.shadowing = false;
      this.featTimers = [];

      // 공간 블럭 생성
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
          // Shift 클릭 시 2x2 클러스터, 일반 클릭 시 해당 블럭 단독 스냅
          const c0 = b.c;
          const r0 = b.r;
          const c1 = e.shiftKey ? Math.min(3, c0 + 1) : c0;
          const r1 = e.shiftKey ? Math.min(4, r0 + 1) : r0;
          this._snapToRectTarget({
            c0, r0, c1, r1,
            chip: e.shiftKey ? `${b.label} cluster` : `${b.label} · 1 match`,
            phraseIdx: idx % Math.max(1, this.config.phrases.length)
          });
          // 수동 클릭 후 자동 탐색 잠시 유예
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
      // 측면 스팟 탭(활성화) & 안쪽 드래그(당기기 전환)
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
        this.dragLastY = e.clientY;
        this.dragLastT = performance.now();
        this.dragVx = 0;
        this.$appLayer.classList.add("is-dragging");
        if (this.menuOpen) {
          // 메뉴가 열린 채로 다시 잡으면 그 자리에서 위아래로 고른다
          this.menuY0 = e.clientY;
          this.menuIdx0 = this.menuIdx;
          this.menuSlid = false;
        }
      });

      this.$spotHit.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dx = this.dragStartX - e.clientX; // 왼쪽(안쪽)으로 당길수록 양수
        const now = performance.now();
        const dt = Math.max(8, now - this.dragLastT);
        this.dragVx = (this.dragLastX - e.clientX) / dt; // px/ms (왼쪽 양수)
        this.dragLastX = e.clientX;
        this.dragLastT = now;

        if (Math.abs(dx) > 7 || Math.abs(e.clientY - this.dragStartY) > 7) {
          this.dragMoved = true;
        }
        if (!this.dragMoved) return;

        const unitPx = this.clientWidth / 440 || 1;
        const dy = (e.clientY - this.dragStartY) / unitPx;
        if (this.menuOpen) {
          // 메뉴: 손가락 높이로 항목을 고른다 (MENU_STEP 논리 px마다 한 칸)
          const i = this.menuIdx0 + Math.round((e.clientY - this.menuY0) / unitPx / MENU_STEP);
          if (i !== this.menuIdx) { this._highlight(i); this.menuSlid = true; navigator.vibrate?.(6); }
          if (Math.abs(e.clientY - this.menuY0) / unitPx > 14) this.menuSlid = true;
          return;
        }
        // 당기는 만큼 점 1 → 점 2(물방울)로 변한다
        cancelAnimationFrame(this.morphRaf);
        this._setMorph(Math.max(0, dx) / unitPx / MENU_OPEN_PX);
        // 살짝만 당겨도 바로 메뉴가 열린다. 그다음은 위아래로 밀어 고른다 (스플래시는 Ask to Spotial로)
        if (Math.max(0, dx) / unitPx >= MENU_OPEN_PX || Math.abs(dy) > 16) {
          this._openMenu(e.clientY);
          return;
        }
        // 살짝 당긴 채 머무르면 메뉴가 열린다
        window.clearTimeout(this.holdTimer);
        this.holdTimer = window.setTimeout(() => {
          if (this.dragging && !this.menuOpen && this.pull >= MENU_MIN_PULL && this.pull < MENU_MAX_PULL) this._openMenu(this.dragLastY);
        }, MENU_HOLD_MS);
        this.dragLastY = e.clientY;

        // 비활성 상태에서 바로 당겨도 활성화 + 당기기 자연스럽게 연결
        if (this.actTarget < 1) {
          this.actTarget = 1;
          this.phase = "active";
        }
        const scalePx = this.clientWidth / 440 || 1;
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
        window.clearTimeout(this.holdTimer);
        try { this.$spotHit.releasePointerCapture(e.pointerId); } catch {}

        if (!this.menuOpen) this._tweenMorph(0);
        if (this.menuOpen) {
          // 밀어서 고르고 놓으면 실행, 그냥 놓으면 메뉴가 남아 탭으로 고른다
          if (this.menuSlid) this._choose(MENU_OPTS[this.menuIdx]);
          return;
        }

        if (!this.dragMoved) {
          // 탭: 스팟이 활성화되며 메뉴가 열린 채 남는다
          if (this.phase === "idle" || this.phase === "active") {
            if (this.phase === "idle") this.setPhase("active");
            this._openMenu(e.clientY);
            return;
          }
        }

        if (!this.dragMoved) {
          // 깔끔한 탭: 비활성 ↔ 활성화 토글
          if (this.phase === "idle") {
            this.setPhase("active");
          } else if (this.phase === "active") {
            // 이미 활성 상태에서 다시 탭하면 스플래시로 바로 당겨 진입할지/비활성할지:
            // 안쪽 당기기가 주 인터랙션이지만, 비활성 복귀는 바깥 앱 화면 탭으로 분리하고
            // 활성 스팟 재탭 시 살짝 당김 힌트 바운스 제공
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
      this.$spotHit.addEventListener("pointercancel", finishPointer);

      // 메뉴 항목 · 닫기
      this.$opts.forEach((el, i) => {
        el.addEventListener("pointerenter", () => { if (!this.dragging && this.menuOpen) this._highlight(i); });
        el.addEventListener("click", (e) => { e.stopPropagation(); this._highlight(i); this._choose(MENU_OPTS[i]); });
      });
      this.$menuClose.addEventListener("click", (e) => { e.stopPropagation(); this._closeMenu(true); });
      this.addEventListener("keydown", (e) => {
        if (!this.menuOpen) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); this._highlight(this.menuIdx + (e.key === "ArrowDown" ? 1 : -1)); }
        if (e.key === "Enter") { e.preventDefault(); this._choose(MENU_OPTS[this.menuIdx]); }
        if (e.key === "Escape") this._closeMenu(true);
      });

      // 활성화된 상태에서 앱 화면 본체를 탭하면 비활성(idle)으로 부드럽게 복귀
      this.$appFrame.addEventListener("click", () => {
        if (this.menuOpen) { this._closeMenu(true); return; }
        if (this.phase === "active" && !this.dragging && this.pull < 0.05) {
          this.setPhase("idle");
        }
      });
    }

    // ── 스팟 점 모핑 (0 = 점 1, 1 = 점 2) ──
    _setMorph(t) {
      this.morph = clamp(t, 0, 1);
      const e = ease(this.morph);
      const d = orbPath(e);
      this.$morphPaths.forEach((el) => el.setAttribute("d", d));
      if (this.$orbDot) this.$orbDot.style.opacity = (1 - e).toFixed(3);
      if (this.$orbDrop) this.$orbDrop.style.opacity = e.toFixed(3);
    }

    _tweenMorph(to, ms = 320) {
      cancelAnimationFrame(this.morphRaf);
      const from = this.morph, t0 = performance.now();
      const step = (now) => {
        const k = clamp((now - t0) / ms, 0, 1);
        this._setMorph(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) this.morphRaf = requestAnimationFrame(step);
      };
      this.morphRaf = requestAnimationFrame(step);
    }

    // ── 스팟 메뉴 ──
    _highlight(i) {
      this.menuIdx = clamp(i, 0, MENU_OPTS.length - 1);
      this.$opts.forEach((el, k) => el.setAttribute("aria-selected", String(k === this.menuIdx)));
      this.style.setProperty("--menu-dot-y", String(MENU_OPT_Y[this.menuIdx]));
      if (this.menuOpen) this._emitState();
    }

    _openMenu(clientY) {
      window.clearTimeout(this.holdTimer);
      if (this.feat) return;
      // 섀도잉 중에는 메뉴 대신 섀도잉 패널이 열린다
      if (this.shadowing) {
        this.dragging = false;
        this.$appLayer.classList.remove("is-dragging");
        this._openFeat("shadow-panel");
        return;
      }
      this.menuOpen = true;
      this.menuY0 = clientY ?? this.dragStartY;
      this.menuIdx0 = 0;
      this.menuSlid = false;
      this._highlight(0);
      // 메뉴 뒤 앱은 '활성' 자세로 돌아와 어둡게 눌린다
      this.phase = "active";
      this.actTarget = 1;
      this.pullTarget = 0;
      this.$appLayer.classList.add("is-menu");
      this._ensureLoop();
      this._emitState();
    }

    _closeMenu(toIdle) {
      this.menuOpen = false;
      this._tweenMorph(0, 1);
      this.$appLayer.classList.remove("is-menu");
      if (toIdle) this.setPhase("idle");
      else this._emitState();
    }

    _choose(opt) {
      const el = this.$opts[MENU_OPTS.indexOf(opt)];
      el.classList.remove("is-picked"); void el.offsetWidth; el.classList.add("is-picked");
      if (opt === "ask") {
        // Ask to Spotial → 기존 스플래시(Spotializing)로
        window.setTimeout(() => { this._closeMenu(false); this.setPhase("splash"); }, 220);
        return;
      }
      // Shadowing · Quick Memo: 메뉴를 닫고 이어서 기능 화면으로
      window.setTimeout(() => {
        this._closeMenu(false);
        this._openFeat(opt === "memo" ? "memo" : "shadow-setup");
      }, 220);
    }

    // ── Quick Memo · Shadowing 화면 ──
    _later(fn, ms) { this.featTimers.push(window.setTimeout(fn, ms)); }
    _clearFeatTimers() { this.featTimers.forEach((t) => window.clearTimeout(t)); this.featTimers = []; }

    _setFeat(name) {
      this.feat = name;
      const L = this.$appLayer;
      L.classList.toggle("is-feat", !!name && name !== "memo-saved");
      if (name) L.dataset.feat = name; else delete L.dataset.feat;
      L.classList.toggle("is-shadowing", this.shadowing);
      this._emitState();
    }

    _openFeat(name) {
      this._clearFeatTimers();
      this.phase = "active";
      this.actTarget = 1;
      this.pullTarget = 0;
      this._ensureLoop();
      this._setMorph(0);
      if (name === "memo") { this.$memoInput.value = ""; this._syncMemo(); }
      if (name === "shadow-setup") this.$shadowInput.value = "";
      this._setFeat(name);
      const input = name === "memo" ? this.$memoInput : name === "shadow-setup" ? this.$shadowInput : null;
      if (input && !TOUCH) this._later(() => input.focus({ preventScroll: true }), 380);
    }

    _closeFeat() {
      this._clearFeatTimers();
      this.$sf.querySelectorAll("input").forEach((i) => i.blur());
      this._setFeat(null);
      this.setPhase("idle");
    }

    _bindFeatures() {
      const sf = this.$sf;
      this.$memoInput = sf.querySelector(".sf-memo-input");
      this.$shadowInput = sf.querySelector(".sf-shadow-input");
      const memoForm = sf.querySelector(".sf-memo-row");
      this._syncMemo = () => memoForm.classList.toggle("has-text", this.$memoInput.value.trim().length > 0);
      this.$memoInput.addEventListener("input", this._syncMemo);

      // 가짜 키보드: 탭할 때마다 예시 문장을 한 낱말씩 친다 (터치 기기에서는 입력창을 눌러 실제 키보드)
      const typer = (input, sentence) => () => {
        const words = sentence.split(" ");
        const have = input.value.trim() ? input.value.trim().split(/\s+/).length : 0;
        input.value = words.slice(0, Math.min(words.length, have + 1)).join(" ");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      const MEMO_SAMPLE = "Vacanza in Surry Hills. Get the margherita.";
      const SHADOW_SAMPLE = "Looking for places to visit in Sydney";
      sf.querySelector(".sf-memo .sf-kbd").addEventListener("click", typer(this.$memoInput, MEMO_SAMPLE));
      sf.querySelector(".sf-shadow .sf-kbd").addEventListener("click", typer(this.$shadowInput, SHADOW_SAMPLE));
      sf.querySelectorAll(".sf-field input").forEach((input) => {
        input.addEventListener("focus", () => { if (TOUCH) this.$appLayer.classList.add("is-native-kbd"); });
        input.addEventListener("blur", () => this.$appLayer.classList.remove("is-native-kbd"));
      });

      // 01 Quick Memo 저장: 메모가 스팟으로 빨려 들고, 스팟이 체크로 답한다
      memoForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!this.$memoInput.value.trim()) return typer(this.$memoInput, MEMO_SAMPLE)();
        this.$memoInput.blur();
        this._clearFeatTimers();
        this._setFeat("memo-saved");
        this.$appLayer.classList.add("is-sending");
        this._later(() => this.$appLayer.classList.add("is-saved"), 340);
        this._later(() => this.$appLayer.classList.remove("is-sending"), 820);
        this._later(() => { this.$appLayer.classList.remove("is-saved"); this._setFeat(null); this.setPhase("idle"); }, 2100);
      });

      // 02 Shadowing 시작 → 앱으로 돌아와 테두리 빛 + 녹화 점, 스팟을 다시 당기면 패널
      sf.querySelector(".sf-scope").addEventListener("click", (e) => {
        const b = e.currentTarget; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
      });
      sf.querySelector(".sf-shadow-row").addEventListener("submit", (e) => {
        e.preventDefault();
        if (!this.$shadowInput.value.trim()) this.$shadowInput.value = SHADOW_SAMPLE;
        this.$shadowInput.blur();
        this.shadowing = true;
        this._swapShot(SAFARI_SHOT);
        this._setFeat(null);
        this.setPhase("idle");
      });
      sf.querySelector(".sf-end").addEventListener("click", () => {
        this.shadowing = false;
        this._swapShot(this.screenshotUrl);
        this._closeFeat();
      });
      this._bindSelect(typer);
      sf.querySelectorAll(".sf-actions button").forEach((b) => b.addEventListener("click", () => {
        const act = b.dataset.act;
        if (act === "memo") return this._openFeat("memo");
        if (act === "select") return this._openFeat("select");
        sf.querySelectorAll(".sf-actions button").forEach((x) => x.setAttribute("aria-pressed", String(x === b && x.getAttribute("aria-pressed") !== "true")));
      }));
      // 기능 화면의 빈 곳을 탭하면 닫힌다 (섀도잉은 계속)
      sf.querySelectorAll(".sf-memo, .sf-shadow, .sf-panel").forEach((sec) => sec.addEventListener("click", (e) => {
        if (e.target === sec) this._closeFeat();
      }));
      this.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && this.feat && this.feat !== "memo-saved") this._closeFeat();
      });
    }

    // 앱 스크린샷 바꾸기 (섀도잉 중에는 사파리 페이지)
    _swapShot(url) {
      const safe = url.startsWith("blob:") || url.startsWith("data:") ? url : encodeURI(url);
      if (this.$appShot) this.$appShot.src = safe;
      this.$rimWarps?.forEach((el) => { el.style.backgroundImage = `url('${safe}')`; });
    }

    // ── Shadowing › Select: 영역 고르기 → 질문·메모 → 답과 함께 저장 ──
    _bindSelect(typer) {
      const sf = this.$sf;
      const sel = sf.querySelector(".sf-select");
      const drag = sf.querySelector(".sf-drag");
      this.$askInput = sf.querySelector(".sf-ask-input");
      this.$answer = sf.querySelector(".sf-answer");
      const askForm = sf.querySelector(".sf-ask-row");
      const syncAsk = () => askForm.classList.toggle("has-text", this.$askInput.value.trim().length > 0);
      this.$askInput.addEventListener("input", syncAsk);
      sf.querySelector(".sf-ask .sf-kbd").addEventListener("click", typer(this.$askInput, ASK_SAMPLE));
      this._syncAsk = syncAsk;

      // .sf 안의 440 × 956 좌표로 바꾼다
      const toLocal = (e) => {
        const r = sf.getBoundingClientRect();
        const k = r.width / 440 || 1;
        return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
      };
      let start = null, moved = false;
      sel.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".sf-round")) return;
        e.preventDefault();
        sel.setPointerCapture(e.pointerId);
        start = toLocal(e); moved = false;
        start.region = e.target.closest(".sf-region");
      });
      sel.addEventListener("pointermove", (e) => {
        if (!start) return;
        const p = toLocal(e);
        if (!moved && Math.hypot(p.x - start.x, p.y - start.y) < 8) return;
        moved = true;
        sel.classList.add("is-dragging");
        const x = Math.max(0, Math.min(start.x, p.x)), y = Math.max(0, Math.min(start.y, p.y));
        const w = Math.min(440, Math.max(start.x, p.x)) - x, h = Math.min(956, Math.max(start.y, p.y)) - y;
        Object.assign(drag.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
        this._dragRect = { x, y, w, h };
      });
      const end = (e) => {
        if (!start) return;
        try { sel.releasePointerCapture(e.pointerId); } catch {}
        sel.classList.remove("is-dragging");
        const region = start.region;
        start = null;
        if (moved && this._dragRect && this._dragRect.w > 24 && this._dragRect.h > 24) return this._selectArea(this._dragRect);
        if (!moved && region) return this._selectArea(SELECT_REGIONS[Number(region.dataset.i)]);
      };
      sel.addEventListener("pointerup", end);
      sel.addEventListener("pointercancel", end);
      sf.querySelector(".sf-select-close").addEventListener("click", () => this._openFeat("shadow-panel"));

      askForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!this.$askInput.value.trim()) return typer(this.$askInput, ASK_SAMPLE)();
        this.$askInput.blur();
        this._answer();
      });
      // ✕: 고른 영역을 질문·답(메모)과 함께 저장하고 섀도잉으로 돌아간다
      sf.querySelector(".sf-ask-close").addEventListener("click", () => this._saveSelection());
    }

    _selectArea(rect) {
      const r = { ...rect, h: Math.min(rect.h, SELECT_MAX_H) };
      this.selRect = r;
      const shift = Math.max(-420, Math.min(30, SELECT_TOP - r.y));
      this.style.setProperty("--sel-shift", String(shift));
      this._placeCrop(this.$sf.querySelector(".sf-crop-sel"), r, shift);
      // 답에서 짚어 줄 부분: 3.0 TOG 줄과 겹치면 그 줄, 아니면 고른 영역 가운데
      const f = ANSWER_FOCUS;
      const ix = Math.max(r.x, f.x), iy = Math.max(r.y, f.y);
      const iw = Math.min(r.x + r.w, f.x + f.w) - ix, ih = Math.min(r.y + r.h, f.y + f.h) - iy;
      const focus = iw > f.w * 0.5 && ih > f.h * 0.5
        ? { x: ix, y: iy, w: iw, h: ih }
        : { x: r.x + r.w * 0.2, y: r.y + r.h * 0.25, w: r.w * 0.6, h: r.h * 0.5 };
      this._placeCrop(this.$sf.querySelector(".sf-crop-focus"), focus, shift);
      this.$askInput.value = ""; this._syncAsk();
      this.$answer.innerHTML = "";
      this._openFeat("selected");
      if (!TOUCH) this._later(() => this.$askInput.focus({ preventScroll: true }), 420);
    }

    _placeCrop(el, r, shift) {
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y + shift}px`, width: `${r.w}px`, height: `${r.h}px` });
      const img = el.querySelector("img");
      Object.assign(img.style, { left: `${-r.x}px`, top: `${-r.y}px` });
    }

    _answer() {
      // 답이 한 낱말씩 흘러나오고, 고른 영역 중 답이 가리키는 부분만 또렷하게 남는다
      let i = 0;
      this.$answer.innerHTML = ANSWER_HTML.split("<br>").map((line) =>
        line.replace(/(<b>)?([^<\s]+)(<\/b>)?/g, (m, b1, w, b2) => {
          const word = `<span class="sf-w" style="--i:${i++}">${w}</span>`;
          return (b1 || "") + word + (b2 || "");
        })
      ).join("<br>");
      this.$askInput.value = ""; this._syncAsk();
      this._setFeat("answered");
    }

    _saveSelection() {
      this._clearFeatTimers();
      this.$sf.querySelectorAll("input").forEach((x) => x.blur());
      this._setFeat("memo-saved");
      this.$appLayer.classList.add("is-saved");
      this._later(() => { this.$appLayer.classList.remove("is-saved"); this._setFeat(null); this.setPhase("idle"); }, 1500);
    }

    _toast(text, ms = 1900) {
      this.$toast.textContent = text;
      this.$toast.classList.add("is-show");
      window.clearTimeout(this._toastTimer);
      this._toastTimer = window.setTimeout(() => this.$toast.classList.remove("is-show"), ms);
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
      const a = clamp(this.act, 0, 1.12);
      const aClamped = clamp(a, 0, 1);
      const p = clamp(this.pull, 0, 1);
      const splashVis = clamp((p - 0.14) / 0.86, 0, 1);
      // 활성화만 된 상태(안 당김)에서는 기본 화면 그대로 + 스팟 점만 뜬다.
      // 테두리 글로우·축소·포켓 같은 효과는 실제로 당기기 시작할 때부터 서서히 살아난다.
      const fx = aClamped * clamp(p / 0.3, 0, 1);

      this.style.setProperty("--act", fx.toFixed(4));
      this.style.setProperty("--pull", p.toFixed(4));
      this.style.setProperty("--splash", splashVis.toFixed(4));

      // 앱 스크린 안쪽 축소 + 당기기 시 좌측 이동·블러·페이드아웃
      const baseScale = lerp(1, this.config.inwardScale, fx);
      const pullScale = lerp(baseScale, 0.84, Math.pow(p, 0.92));
      const pullShiftX = -p * 116; // 논리 px (안쪽/왼쪽으로 끌려감)
      const pullBlur = Math.pow(p, 1.15) * this.config.exitBlur;
      const appOpacity = clamp(1 - Math.pow(p, 1.35) * 1.06, 0, 1);

      this.$appFrame.style.transform = `translate3d(calc(${pullShiftX.toFixed(2)} * var(--eu)), 0, 0) scale(${pullScale.toFixed(4)})`;
      this.$appFrame.style.filter = pullBlur > 0.1 ? `blur(calc(${pullBlur.toFixed(2)} * var(--eu)))` : "";
      this.$appFrame.style.opacity = appOpacity.toFixed(4);

      // 위아래 외곽 광학 왜곡 강도 실시간 반영 (활성화 시 살아나고 당기면 증폭)
      if (this.$displaceMap) {
        const dispScale = this.config.rimDistort * clamp(fx + p * 0.85, 0, 1.6);
        this.$displaceMap.setAttribute("scale", dispScale.toFixed(2));
      }

      // 우측 스팟 포켓: 화면 밖에서 차오르듯 봉긋하게 부풀어 오름 + 당길수록 깊게 신장
      const depth = this.config.pocketDepth;
      const pocketProgress = clamp(fx * 0.92 + p * 1.1, 0, 2.2);
      const pkTranslateX = lerp(52, -p * 54, fx);
      const pkScaleX = (0.18 + pocketProgress * 0.88 * depth);
      const pkScaleY = 0.86 + fx * 0.14 + p * 0.24;
      const pkOpacity = clamp(fx * 1.15 * (1 - Math.max(0, p - 0.55) / 0.45), 0, 1);
      this.$pocketSvg.style.transform = `translate3d(calc(${pkTranslateX.toFixed(2)} * var(--eu)), -50%, 0) scale(${pkScaleX.toFixed(3)}, ${pkScaleY.toFixed(3)})`;
      this.$pocketSvg.style.opacity = pkOpacity.toFixed(4);

      // 스팟 오브 위치: 당길수록 손가락 따라 왼쪽 이동 후 블러리하게 페이드아웃
      const orbShiftX = -p * 145;
      const orbOpacity = clamp(1 - Math.max(0, p - 0.45) / 0.45, 0, 1);
      this.$spotHit.style.transform = `translate3d(calc(${orbShiftX.toFixed(2)} * var(--eu)), -50%, 0)`;
      this.$spotHit.style.opacity = orbOpacity.toFixed(4);
      this.$spotIdleAura.style.opacity = clamp(1 - aClamped * 1.3, 0, 1).toFixed(3);

      this.$appLayer.classList.toggle("is-active", aClamped > 0.35 && p < 0.85);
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

      // 범위 안 블럭은 선명하게 부각, 나머지는 블러 유지
      this.$blocks.forEach((b) => {
        const inside = b.c >= target.c0 && b.c <= target.c1 && b.r >= target.r0 && b.r <= target.r1;
        b.el.classList.toggle("is-snapped", inside);
      });

      // 탐색 대상 중심으로 그리드 미세 패럴랙스 드리프트
      const cx = (rect.x0 + rect.x1) * 0.5;
      const cy = (rect.y0 + rect.y1) * 0.5;
      const panX = clamp((220 - cx) * 0.08, -16, 16);
      const panY = clamp((620 - cy) * 0.06, -14, 14);
      this.$grid.style.transform = `translate3d(calc(${panX.toFixed(2)} * var(--eu)), calc(${panY.toFixed(2)} * var(--eu)), 0)`;
      this.$magnetSvg.style.transform = `translate3d(calc(${panX.toFixed(2)} * var(--eu)), calc(${panY.toFixed(2)} * var(--eu)), 0)`;
      this.$magnetSvg.style.transition = "transform 680ms cubic-bezier(.22,.85,.24,1), opacity 420ms cubic-bezier(.22,.8,.24,1)";

      // 상단 맥락 서브칩 펄스 업데이트
      if (this.$senseLabel && target.chip) {
        this.$senseLabel.textContent = target.chip;
        this.$senseChip.classList.remove("is-pulse");
        void this.$senseChip.offsetWidth;
        this.$senseChip.classList.add("is-pulse");
        window.setTimeout(() => this.$senseChip?.classList.remove("is-pulse"), 420);
      }

      // 하단 SwapText 문구 교체
      const phrases = this.config.phrases?.length ? this.config.phrases : DEFAULT_CONFIG.phrases;
      const phrase = phrases[target.phraseIdx % phrases.length];
      if (phrase) this._swapStatusText(phrase);

      this._ensureLoop();
      this._emitState();
    }

    _startScan() {
      this._stopScan();
      this.snapIndex = 0;

      // 상단 맥락칩 초기 스켈레톤 쉬머 → 520ms 뒤 컨텍스트 리빌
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

        // 1) 활성화 스프링 (봉긋 차오름)
        if (Math.abs(this.act - this.actTarget) > 0.0008 || Math.abs(this.actVel) > 0.0008) {
          const k = 210;
          const d = 19;
          const acc = k * (this.actTarget - this.act) - d * this.actVel;
          this.actVel += acc * dt;
          this.act += this.actVel * dt;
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

        // 핸들이 자석처럼 안착했을 때 미세 라임 할로 발광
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
          menu: this.menuOpen ? MENU_OPTS[this.menuIdx] : null,
          feat: this.feat,
          shadowing: this.shadowing,
          act: this.act,
          pull: this.pull,
          snapIndex: this.snapIndex,
          snapCount: SCAN_SEQUENCE.length,
          snapChip: this.activeSnapTarget?.chip || ""
        }
      }));
    }

    // === Public Studio API ===
    setPhase(nextPhase) {
      if (this.menuOpen) { this.menuOpen = false; this.$appLayer?.classList.remove("is-menu"); }
      if (this.feat && this.feat !== "memo-saved" && this.$appLayer) { this._clearFeatTimers(); this.feat = null; this.$appLayer.classList.remove("is-feat"); delete this.$appLayer.dataset.feat; }
      this.phase = nextPhase;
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
      this.$rimWarps?.forEach((el) => {
        el.style.backgroundImage = `url('${safe}')`;
      });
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
