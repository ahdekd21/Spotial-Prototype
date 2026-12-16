(() => {
  const DEFAULT_SCREENSHOT = "entry-asset/feat/app-screen.png";

  const DEFAULT_CONFIG = {
    inwardScale: 0.975,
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

  // ── On Screen Spot (Figma 294:123): 스팟 메뉴 · Quick Memo · Shadowing · Select ──
  const MENU_OPTS = ["ask", "shadow", "memo"];
  const MENU_OPT_Y = [537.67, 600.41, 663.13];  // 메뉴 항목 가운데 y (440 × 956)
  const MENU_STEP = 46;        // 위아래로 이만큼 밀면 한 칸
  const MENU_SLIDE_PX = 18;    // 당긴 채 위아래로 이만큼 밀면 메뉴
  const TOUCH = typeof matchMedia === "function" && matchMedia("(pointer:coarse)").matches;
  // 스크린샷 모드(entry.html 스튜디오)에서 섀도잉하는 사파리 페이지와 고를 수 있는 영역
  const SAFARI_SHOT = "entry-asset/feat/safari-tog.png";
  const SELECT_REGIONS = [
    { x: 17, y: 110, w: 405, h: 88 },
    { x: 17, y: 223, w: 405, h: 429 },
    { x: 17, y: 745, w: 369, h: 163 }
  ];
  const SELECT_TOP = 116;
  const SELECT_MAX_H = 440;
  const ANSWER_FOCUS = { x: 141, y: 474, w: 280, h: 100 };
  // 앱마다 섀도잉 패널 칩 · 질문 예시 · 답 (가상 홈의 실제 앱 화면 위에서)
  const APP_SHADOW = {
    Safari:    { for: ["Baby Winter Clothing", "Shopping List"], ask: "How should I prepare starting next month?",
                 answer: "Temperatures will <b>drop significantly,</b><br>so I’d recommend having at least<br><b>three outfits ready.</b>" },
    Shopping:  { for: ["Beach Kit", "Sydney Trip"], ask: "Is this enough for a week in Sydney?",
                 answer: "One <b>100ml tube</b> covers about<br>a week of beach days, and it’s<br><b>carry-on friendly.</b>" },
    Maps:      { for: ["Bondi Beach", "Day Plan"], ask: "When should I head out?",
                 answer: "Leave <b>before 9am</b> to beat<br>the sun and find parking<br><b>near the ocean pool.</b>" },
    Instagram: { for: ["Circular Quay", "Photo Spots"], ask: "When is the best light here?",
                 answer: "First ferries leave <b>around 6am,</b><br>so arrive <b>before sunrise</b><br>for the calmest water." },
    Messages:  { for: ["Jordan’s Pick", "Eat"], ask: "What did Jordan recommend?",
                 answer: "Jordan’s pick is the <b>burrata slice</b><br>at <b>Nonna’s Slice,</b><br>open till 22:00." },
    default:   { for: ["Saved Moment", "Later"], ask: "What should I remember about this?",
                 answer: "Saved <b>with your note.</b><br>I’ll bring it back<br><b>when it matters.</b>" }
  };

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

      // On Screen Spot 메뉴 · 기능 화면
      this.menuOpen = false;
      this.menuIdx = 0;
      this.menuIdx0 = 0;
      this.menuY0 = 0;
      this.menuSlid = false;
      this.feat = null;        // null | memo | memo-saved | shadow-setup | shadow-panel | select | selected | answered
      this.shadowing = false;
      this.featTimers = [];
      this.isLive = false;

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
        liveScreen.classList.add("se-live-shot");
        this.$liveScreen = liveScreen;
        this.isLive = true;
        this.$appLayer.classList.add("is-live");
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
      this._bindFeatures();
      this._applyConfigStyles();
      this._applyVisuals();
      this._emitState();
    }

    disconnectedCallback() {
      this._clearExtraction();
      this._ro?.disconnect();
      this._rimShader?.destroy();
      this._stopLoop();
      this._stopScan();
      window.clearTimeout(this.sensingTimer);
      window.clearTimeout(this.swapTimer);
    }

    _syncUnit() {
      const w = this.clientWidth;
      const h = this.clientHeight;
      if (w > 0) {
        const s = w / 440;
        this.style.setProperty("--eu", `${s}px`);
        this.style.setProperty("--eus", String(s));
        if (h > 0) this.style.setProperty("--efh", `${h / s}px`);
      }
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
            <svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="se-chroma" color-interpolation-filters="sRGB"><feImage href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22x%22%3E%3Cstop%20stop-color%3D%22%23000%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23f00%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22y%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%230f0%22%20stop-opacity%3D%220%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%230f0%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22256%22%20height%3D%22256%22%20fill%3D%22url%28%23x%29%22%2F%3E%3Crect%20width%3D%22256%22%20height%3D%22256%22%20fill%3D%22url%28%23y%29%22%20style%3D%22mix-blend-mode%3Ascreen%22%2F%3E%3C%2Fsvg%3E" preserveAspectRatio="none" x="0%" y="0%" width="100%" height="100%" result="field"/><feDisplacementMap in="SourceGraphic" in2="field" scale="4" xChannelSelector="R" yChannelSelector="G" result="shift0"/><feColorMatrix in="shift0" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="ch0"/><feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="ch1"/><feDisplacementMap in="SourceGraphic" in2="field" scale="-4" xChannelSelector="R" yChannelSelector="G" result="shift2"/><feColorMatrix in="shift2" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="ch2"/><feBlend in="ch0" in2="ch1" mode="screen" result="rg"/><feBlend in="rg" in2="ch2" mode="screen"/></filter></defs></svg>
            <div class="se-capture-light" aria-hidden="true"></div>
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
                <div class="edge-wrap se-pocket-edge se-pocket-green" data-spotial-edge data-edge-variant="green"></div>
                <div class="edge-wrap se-pocket-edge" data-spotial-edge data-edge-variant="black"></div>
              </div>

              <button type="button" class="se-spot-hit" aria-label="측면 스팟 활성화 및 당기기">
                <span class="se-spot-orb"><span class="se-extract-glass" aria-hidden="true"><span class="se-extract-ink"></span></span><span class="se-extract-saved" role="status"></span>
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
                    <span class="sf-arc"><img class="sf-arc-l" src="context-asset/icons/framing-left.svg" alt=""><span class="sf-chip-lime sf-chip-app">Safari</span><img class="sf-arc-r" src="context-asset/icons/framing-right.svg" alt=""></span>
                  </div>
                  <div class="sf-chip-row">
                    <span class="sf-axis">FOR</span>
                    <span class="sf-arc"><img class="sf-arc-l" src="context-asset/icons/framing-left.svg" alt=""><span class="sf-chip-lime sf-chip-for1">Baby Winter Clothing</span><span class="sf-chip-lime sf-late sf-chip-for2">Shopping List</span><img class="sf-arc-r" src="context-asset/icons/framing-right.svg" alt=""></span>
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
                <div class="sf-veil" aria-hidden="true"></div>
                <div class="sf-hole" aria-hidden="true"><i class="sf-br sf-br-tl"></i><i class="sf-br sf-br-br"></i></div>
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
      this.$captureLight = this.querySelector(".se-capture-light");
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
      this.$menu = this.querySelector(".se-menu");
      this.$opts = Array.from(this.querySelectorAll(".se-opt"));
      this.$menuClose = this.querySelector(".se-menu-close");
      this.$toast = this.querySelector(".se-toast");
      this.$sf = this.querySelector(".sf");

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
        if (this.dataset.extraction || this.phase === "splash" || (this.feat && this.feat !== "memo-saved")) return;
        e.preventDefault();
        e.stopPropagation();
        this.$spotHit.setPointerCapture(e.pointerId);
        this.dragging = true;
        this.dragMoved = false;
        this.dragDirection = null;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragStartPull = this.pull;
        this.dragLastX = e.clientX;
        this.dragLastY = e.clientY;
        this.dragLastT = performance.now();
        this.dragVx = 0;
        this.$appLayer.classList.add("is-dragging");
        if (this.menuOpen) {
          this.menuY0 = e.clientY;
          this.menuIdx0 = this.menuIdx;
          this.menuSlid = false;
        }
      });

      this.$spotHit.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dx = this.dragStartX - e.clientX;
        const now = performance.now();
        const dt = Math.max(8, now - this.dragLastT);
        this.dragVx = (this.dragLastX - e.clientX) / dt;
        this.dragLastX = e.clientX;
        this.dragLastY = e.clientY;
        this.dragLastT = now;

        if (Math.abs(dx) > 7 || Math.abs(e.clientY - this.dragStartY) > 7) {
          this.dragMoved = true;
        }
        if (!this.dragMoved) return;

        const unitPx = this.getBoundingClientRect().width / 440 || 1;
        if (this.menuOpen) {
          // 메뉴: 손가락 높이로 항목을 고른다
          const i = this.menuIdx0 + Math.round((e.clientY - this.menuY0) / unitPx / MENU_STEP);
          if (i !== this.menuIdx) { this._highlight(i); this.menuSlid = true; navigator.vibrate?.(6); }
          if (Math.abs(e.clientY - this.menuY0) / unitPx > 14) this.menuSlid = true;
          return;
        }
        if (this.phase !== "active") return;
        const dy = e.clientY - this.dragStartY;
        if (!this.dragDirection) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < MENU_SLIDE_PX * unitPx) return;
          this.dragDirection = Math.abs(dy) > Math.abs(dx)
            ? (dy > 0 ? "down" : "ignore") : (dx > 0 ? "left" : "ignore");
          if (this.dragDirection === "down") this._openMenu(e.clientY);
        }
        if (this.dragDirection !== "left") return;
        const dragSpan = 215 * unitPx;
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

        if (this.menuOpen) {
          // 밀어서 고르고 놓으면 실행, 그냥 놓으면 메뉴가 남아 탭으로 고른다
          if (this.menuSlid) this._choose(MENU_OPTS[this.menuIdx]);
          return;
        }

        if (!this.dragMoved) {
          this.tapSpot();
          return;
        }
        if (this.phase !== "active") return;
        const fastFlick = this.dragVx > 0.45 && this.pull > 0.12;
        if (this.dragDirection === "left" && (this.pull >= this.config.pullThreshold || fastFlick)) {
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
        if (!this.menuOpen) this.setPhase(this.phase === "idle" ? "idle" : "active");
      });

      // 메뉴 항목 · 닫기 · 키보드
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
      // 메뉴 바깥(빈 곳)을 탭하면 닫힌다
      this.$menu.addEventListener("click", (e) => { if (e.target === this.$menu) this._closeMenu(true); });

      this.$appFrame.addEventListener("click", () => {
        if (this.menuOpen) { this._closeMenu(true); return; }
        if (this.phase === "active" && !this.dragging && this.pull < 0.05 && !this.feat) {
          this.setPhase("idle");
        }
      });
    }

    tapSpot() {
      if (this.dataset.extraction || this.menuOpen || this.feat) return;
      if (this.phase === "idle") { this.setPhase("active"); return; }
      if (this.phase !== "active") return;
      this._startExtraction();
    }

    _startExtraction() {
      this._clearExtraction();
      this.dataset.extraction = "reading";
      this._highlightExtraction();
      this.extractTimer = setTimeout(() => {
        this.querySelector(".se-extract-saved").replaceChildren(buildSwapWords("Saved", 0, "vt-rise").frag);
        this.dataset.extraction = "saved";
        this.extractTimer = setTimeout(() => this.setPhase("idle"), 1000);
      }, 1300);
    }

    _highlightExtraction() {
      const selectors = {
        Maps: ".vas-maps-title,.vas-maps-meta,.vas-maps-card,.vas-maps-cta--primary,.vas-maps-photo",
        Instagram: ".vas-reels-media,.vas-reels-author,.vas-reels-caption",
        Shopping: ".vas-shop-hero,.vas-shop-title,.vas-shop-price",
        Messages: ".vas-msg-pill,.vas-msg-bubble"
      };
      const app = this.querySelector(".app-card.is-fullscreen");
      const selector = selectors[this.config.sourceApp];
      if (!app || !selector) return;
      const bounds = this.$appFrame.getBoundingClientRect();
      const orb = this.$spotHit.querySelector(".se-spot-orb").getBoundingClientRect();
      const sx = this.$appFrame.clientWidth / bounds.width;
      const sy = this.$appFrame.clientHeight / bounds.height;
      const boxes = Array.from(app.querySelectorAll(selector), el => el.getBoundingClientRect())
        .filter(r => r.width && r.height && r.top < bounds.bottom && r.bottom > bounds.top)
        .sort((a,b) => a.top - b.top || a.left - b.left);
      if (!boxes.length) return;
      const centerX = (orb.left + orb.width/2 - bounds.left) * sx;
      const centerY = (orb.top + orb.height/2 - bounds.top) * sy;
      const joinX = centerX - this.$appFrame.clientWidth * .24;
      const joinY = centerY;
      // All highlights converge in one moving coordinate system.
      const stream = document.createElement("div");
      stream.className = "se-extract-stream";
      stream.setAttribute("aria-hidden","true");
      stream.style.setProperty("--travel", (centerX - joinX) + "px");
      this.$appFrame.append(stream);
      // 투두둑: 채팅 열 때 타일이 빠지는 것과 같은 랜덤 스태거. transform/opacity만 쓴다.
      const rnd = () => Math.random();
      const n = boxes.length;
      const order = boxes.map((_,i) => i).sort(() => rnd() - .5);
      const faces = boxes.map((r,i) => {
        const face = document.createElement("span");
        face.className = "se-extract-face";
        face.setAttribute("aria-hidden","true");
        Object.assign(face.style,{
          left: (r.left - bounds.left) * sx + "px", top: (r.top - bounds.top) * sy + "px",
          width: r.width * sx + "px", height: r.height * sy + "px"
        });
        stream.append(face);
        return { face, dx: centerX - (r.left + r.width/2 - bounds.left) * sx, dy: centerY - (r.top + r.height/2 - bounds.top) * sy, rank: order[i] };
      });
      const cloud = document.createElement("span");
      cloud.className = "se-extract-cloud";
      cloud.setAttribute("aria-hidden","true");
      cloud.style.left = centerX + "px";
      cloud.style.top = centerY + "px";
      stream.append(cloud);
      this.$appFrame.append(stream);
      const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      // 앱 화면은 살짝 물러나 깊이가 생긴다
      // 카드를 투명하게 만들면 아래에 쌓인 다른 앱 화면이 비친다 → 어두운 막만 덮는다
      const dim = document.createElement("span");
      dim.setAttribute("aria-hidden","true");
      dim.style.cssText = "position:absolute;inset:0;background:rgba(0,0,0,.42);pointer-events:none;border-radius:inherit";
      stream.prepend(dim);
      this.extractDim = dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out", fill: "forwards" });
      faces.forEach(({ face, dx, dy, rank }) => {
        const t = n > 1 ? rank / (n - 1) : 0;
        const appear = 60 + t * 330 + rnd() * 70;      // 하이라이트가 투두둑 켜진다
        const collect = 700 + t * 90 + rnd() * 110;    // 투두둑 스팟으로 빨려든다
        const dur = 260 + rnd() * 120;
        face.animate([
          { opacity: 0, transform: "translateY(5px) scale(.96)" },
          { opacity: 1, transform: "none" }
        ], { duration: 170, delay: appear, easing: "cubic-bezier(.19,.85,.25,1)", fill: "both" });
        if (calm) return;
        face.animate([
          { opacity: 1, transform: "none", offset: 0 },
          { opacity: .9, transform: `translate(${dx * .35}px,${dy * .35}px) scale(.7)`, offset: .5 },
          { opacity: 0, transform: `translate(${dx}px,${dy}px) scale(.12)`, offset: 1 }
        ], { duration: dur, delay: collect, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" });
      });
      if (!calm) cloud.animate([
        { opacity: 0, transform: "scale(.8)" },
        { opacity: .85, transform: "scale(.94)", offset: .35 },
        { opacity: 0, transform: "scale(.16)" }
      ], { duration: 520, delay: 960, easing: "ease-in", fill: "both" });
      this.extractStream = stream;
    }

    _clearExtraction() {
      clearTimeout(this.extractTimer);
      this.extractStream?.remove();
      this.extractStream = null;
      this.extractDim?.cancel();
      this.extractDim = null;
      delete this.dataset.extraction;
    }

    _highlight(i) {
      this.menuIdx = clamp(i, 0, MENU_OPTS.length - 1);
      this.$opts.forEach((el, k) => el.setAttribute("aria-selected", String(k === this.menuIdx)));
      this.style.setProperty("--menu-dot-y", String(MENU_OPT_Y[this.menuIdx]));
      if (this.menuOpen) this._emitState();
    }

    _openMenu(clientY) {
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
      if (opt === "memo") {
        // Quick Memo: 사용자 탭 제스처 안에서 바로 포커스해 실제 키보드(Spotial Layer 키보드)를 올린다
        this._closeMenu(false);
        this._openFeat("memo");
        return;
      }
      // Shadowing: 메뉴를 닫고 이어서 기능 화면으로
      window.setTimeout(() => {
        this._closeMenu(false);
        this._openFeat("shadow-setup");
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

    // 지금 앱에 맞춘 섀도잉 내용 (가상 홈에서는 열린 앱, 스튜디오에서는 사파리)
    _appInfo() {
      const app = this.isLive ? (this.config.sourceApp || "Home") : "Safari";
      return { app, ...(APP_SHADOW[app] || APP_SHADOW.default) };
    }

    _openFeat(name) {
      this._clearFeatTimers();
      if (name === "shadow-panel") {
        const info = this._appInfo();
        const set = (sel, t) => { const el = this.$sf.querySelector(sel); if (el) el.textContent = t; };
        set(".sf-chip-app", info.app);
        set(".sf-chip-for1", info.for[0]);
        set(".sf-chip-for2", info.for[1]);
        const d = new Date();
        set(".sf-chip-dim", `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
      }
      if (name === "select") this._buildRegions();
      this.phase = "active";
      this.actTarget = 1;
      this.pullTarget = 0;
      this._ensureLoop();
      if (name === "memo") { this.$memoInput.value = ""; this._syncMemo(); }
      if (name === "shadow-setup") this.$shadowInput.value = "";
      this._setFeat(name);
      if (name === "memo") {
        this.$memoInput.focus({ preventScroll: true });
      } else if (name === "shadow-setup" && !TOUCH) {
        this._later(() => this.$shadowInput.focus({ preventScroll: true }), 380);
      }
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

      // 가짜 키보드(Shadowing · Select): 탭할 때마다 예시 문장을 한 낱말씩 친다
      const typer = (input, sentence) => () => {
        const words = sentence.split(" ");
        const have = input.value.trim() ? input.value.trim().split(/\s+/).length : 0;
        input.value = words.slice(0, Math.min(words.length, have + 1)).join(" ");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      const SHADOW_SAMPLE = "Looking for places to visit in Sydney";
      sf.querySelector(".sf-shadow .sf-kbd").addEventListener("click", typer(this.$shadowInput, SHADOW_SAMPLE));
      sf.querySelectorAll(".sf-field input").forEach((input) => {
        input.addEventListener("focus", () => { if (TOUCH) this.$appLayer.classList.add("is-native-kbd"); });
        input.addEventListener("blur", () => this.$appLayer.classList.remove("is-native-kbd"));
      });

      // 01 Quick Memo 저장: 키보드는 피드와 동일하게 내려가고, 이후 스팟 탭과 동일한 추출·Saved 연출로 이어진다
      memoForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!this.$memoInput.value.trim()) {
          this.$memoInput.focus({ preventScroll: true });
          return;
        }
        this.$memoInput.blur();
        this._clearFeatTimers();
        this._setFeat(null);
        this._startExtraction();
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
      if (this.isLive) return; // 가상 홈: 지금 열린 앱을 그대로 섀도잉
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
      sf.querySelector(".sf-ask .sf-kbd").addEventListener("click", () => typer(this.$askInput, this._appInfo().ask)());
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
        if (!moved && region) return this._selectArea(this.regions[Number(region.dataset.i)]);
      };
      sel.addEventListener("pointerup", end);
      sel.addEventListener("pointercancel", end);
      sf.querySelector(".sf-select-close").addEventListener("click", () => this._openFeat("shadow-panel"));

      askForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!this.$askInput.value.trim()) return typer(this.$askInput, this._appInfo().ask)();
        this.$askInput.blur();
        this._answer();
      });
      // ✕: 고른 영역을 질문·답(메모)과 함께 저장하고 섀도잉으로 돌아간다
      sf.querySelector(".sf-ask-close").addEventListener("click", () => this._saveSelection());
    }

    // 고를 수 있는 정보 영역: 가상 홈에서는 지금 앱 화면에서 찾고, 스튜디오(스크린샷)에서는 사파리 영역
    _buildRegions() {
      const sec = this.$sf.querySelector(".sf-select");
      sec.querySelectorAll(".sf-region").forEach((el) => el.remove());
      this.regions = this.isLive ? this._liveRegions() : SELECT_REGIONS;
      const drag = sec.querySelector(".sf-drag");
      this.regions.forEach((r, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "sf-region";
        b.dataset.i = String(i);
        b.setAttribute("aria-label", `Select area ${i + 1}`);
        Object.assign(b.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, transitionDelay: `${i * 40}ms` });
        sec.insertBefore(b, drag);
      });
    }

    _liveRegions() {
      const root = this.$liveScreen;
      if (!root) return [];
      const box = this.$sf.getBoundingClientRect();
      const k = box.width / 440 || 1;
      const H = box.height / k;
      const picks = [];
      // 사진·영상, 글이 직접 들어 있는 줄, 그리고 이름이 '덩어리'인 블록(hero, info, bubble, card…)이 후보
      const BLOCKY = /(hero|info|card|bubble|msg|message|post|media|photo|image|caption|map|title|price|tags|detail|body-row|row|item|cell|tile)/i;
      const CHROME = /(top|tabbar|tab-bar|status|navbar|nav|toolbar|buybar|dock|home-indicator)/i;
      const cands = root.querySelectorAll("*");
      cands.forEach((el) => {
        const cls = typeof el.className === "string" ? el.className : (el.className?.baseVal || "");
        if (CHROME.test(cls) || el.closest("[class*='tabbar'],[class*='-top'],[class*='buybar']")) return;
        // 뒤에 깔린 다른 앱 카드 제외 (지금 화면 전체가 잠시 inert인 것은 무시하고, 화면 안쪽 조상만 본다)
        for (let a = el; a && a !== root; a = a.parentElement) {
          if (a.inert || a.hidden || a.getAttribute("aria-hidden") === "true") return;
        }
        const media = /^(IMG|VIDEO|CANVAS|PICTURE)$/.test(el.tagName);
        const texty = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 2);
        if (!media && !texty && !BLOCKY.test(cls)) return;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.2) return;
        // 빈 상자는 빼고, 글이나 그림이 실제로 들어 있는 것만
        const hasContent = media || el.textContent.trim().length > 1 || el.querySelector("img,video,canvas,svg,picture") || cs.backgroundImage !== "none";
        if (!hasContent) return;
        const b = el.getBoundingClientRect();
        let x = (b.left - box.left) / k, y = (b.top - box.top) / k, w = b.width / k, h = b.height / k;
        // 화면 안(상단 상태줄·하단 입력 자리 제외)으로 자르기
        const x0 = Math.max(8, x), y0 = Math.max(96, y), x1 = Math.min(432, x + w), y1 = Math.min(H - 120, y + h);
        x = x0; y = y0; w = x1 - x0; h = y1 - y0;
        if (w < 90 || h < 22 || w * h > 440 * H * 0.42) return;
        picks.push({ x: x - 4, y: y - 4, w: w + 8, h: h + 8, a: w * h });
      });
      picks.sort((p, q) => q.a - p.a);
      const out = [];
      const overlap = (p, q) => {
        const iw = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x);
        const ih = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y);
        return iw > 0 && ih > 0 ? (iw * ih) / Math.min(p.a, q.a) : 0;
      };
      for (const p of picks) {
        if (out.length >= 6) break;
        if (out.some((q) => overlap(p, q) > 0.35)) continue;
        out.push(p);
      }
      return out.sort((p, q) => p.y - q.y).map(({ x, y, w, h }) => ({ x, y, w, h }));
    }

    // 가상 홈: 앱 화면은 그대로 두고, 고른 영역만 남기고 둘레를 흐리고 어둡게 덮는다
    _placeHole(r) {
      const veil = this.$sf.querySelector(".sf-veil");
      const hole = this.$sf.querySelector(".sf-hole");
      const H = this.$sf.getBoundingClientRect().height / ((this.$sf.getBoundingClientRect().width / 440) || 1);
      const R = 10, x0 = r.x, y0 = r.y, x1 = r.x + r.w, y1 = r.y + r.h;
      veil.style.height = `${H}px`;
      veil.style.clipPath = `path(evenodd, "M0 0H440V${H}H0Z M${x0 + R} ${y0}H${x1 - R}Q${x1} ${y0} ${x1} ${y0 + R}V${y1 - R}Q${x1} ${y1} ${x1 - R} ${y1}H${x0 + R}Q${x0} ${y1} ${x0} ${y1 - R}V${y0 + R}Q${x0} ${y0} ${x0 + R} ${y0}Z")`;
      Object.assign(hole.style, { left: `${x0}px`, top: `${y0}px`, width: `${r.w}px`, height: `${r.h}px` });
    }

    _selectArea(rect) {
      if (this.isLive) {
        this.selRect = rect;
        this._placeHole(rect);
        this.$askInput.value = ""; this._syncAsk();
        this.$answer.innerHTML = "";
        this._openFeat("selected");
        if (!TOUCH) this._later(() => this.$askInput.focus({ preventScroll: true }), 420);
        return;
      }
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
      this.$answer.innerHTML = this._appInfo().answer.split("<br>").map((line) =>
        line.replace(/(<b>)?([^<\s]+)(<\/b>)?/g, (m, b1, w, b2) => {
          const word = `<span class="sf-w" style="--i:${i++}">${w}</span>`;
          return (b1 || "") + word + (b2 || "");
        })
      ).join("<br>");
      this.$askInput.value = ""; this._syncAsk();
      if (this.isLive && this.selRect) {
        // 답은 고른 영역 위에 자리가 있으면 위, 아니면 아래, 둘 다 없으면 어두운 바탕을 깔고 위
        const r = this.selRect;
        const below = r.y + r.h + 14;
        let top = 118, boxed = false;
        if (r.y < 200) {
          if (below + 80 < 570) top = below; else boxed = true;
        }
        this.$answer.style.top = `${top}px`;
        this.$answer.classList.toggle("is-boxed", boxed);
      }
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
      const pullBlur = this._reverse ? 0 : Math.pow(p, 1.15) * this.config.exitBlur;
      const appOpacity = clamp(1 - Math.pow(p, 1.35) * 1.06, 0, 1);

      this.$appFrame.style.transform = `translate3d(calc(${pullShiftX.toFixed(2)} * var(--eu)), 0, 0) scale(${pullScale.toFixed(4)})`;
      this.$captureLight.style.transform = this.$appFrame.style.transform;
      this.$appFrame.style.filter = pullBlur > 0.1 ? `blur(calc(${pullBlur.toFixed(2)} * var(--eu)))` : "";
      this.$appFrame.style.opacity = appOpacity.toFixed(4);

      const blurVis = this._reverse ? 0 : clamp(easeAct * (1 - Math.pow(p, 1.1) * 1.12), 0, 1);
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
      const pkBlur = this._reverse ? 0 : (1 - easeAct) * 10;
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
      let { x0, y0, x1, y1 } = this.mag;
      const offset = this.config.handleOffset;
      const stroke = this.config.handleStroke;
      const { tl, br, bx1, by1, r } = buildCornerPaths(x0, y0, x1, y1, offset, BLOCK_RADIUS + offset * 0.9);
      this.$pathTl.setAttribute("d", tl);
      this.$haloTl.setAttribute("d", tl);
      const t = this._exitT || 0;
      if (t > 0 && this._exitFrom) {
        const e = 1 - Math.pow(1 - t, 2.4);
        // 피드가 알려준 실제 카드 핸들(원 근사). 아직 못 받았으면 실측해 둔 기본값.
        const H = this.config.feedHandle || { cx: 358.3, cy: 502.3, r: 67.47, a0: 10.2 * Math.PI / 180, a1: 79.8 * Math.PI / 180, w: 7.4 };
        const F = { bx: H.cx + H.r, by: H.cy + H.r, r: H.r, a0: H.a0, a1: H.a1, w: H.w };
        const cur = { bx: this._exitFrom.x1 + offset, by: this._exitFrom.y1 + offset, r: BLOCK_RADIUS + offset * 0.9 };
        const bx = lerp(cur.bx, F.bx, e), by = lerp(cur.by, F.by, e);
        const rr = lerp(cur.r, F.r, e);
        const a0 = lerp(0, F.a0, e), a1 = lerp(Math.PI / 2, F.a1, e);
        const cx = bx - rr, cy = by - rr;
        const tail = 3.5 * (1 - e);
        const px = cx + rr * Math.cos(a0), py = cy + rr * Math.sin(a0);
        const ex = cx + rr * Math.cos(a1), ey = cy + rr * Math.sin(a1);
        const d = `M ${(px + tail * Math.sin(a0)).toFixed(2)} ${(py - tail * Math.cos(a0)).toFixed(2)} L ${px.toFixed(2)} ${py.toFixed(2)} A ${rr.toFixed(2)} ${rr.toFixed(2)} 0 0 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
        const w = lerp(stroke, F.w, e);
        this.$pathBr.setAttribute("d", d);
        this.$haloBr.setAttribute("d", d);
        this.$pathBr.setAttribute("stroke-width", w.toFixed(2));
        this.$haloBr.setAttribute("stroke-width", (w + 4).toFixed(2));
        this.$haloBr.style.opacity = String(1 - e);
        return;
      }
      this.$pathBr.setAttribute("stroke-width", String(stroke));
      this.$haloBr.style.opacity = "";
      this.$pathBr.setAttribute("d", br);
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
        const was = b.el.classList.contains("is-snapped");
        // 투두둑: 타일마다 랜덤 지연·길이로 블러리하게 떠오르고(들어올 때), 가라앉는다(나갈 때)
        if (was !== inside) {
          const delay = Math.round(Math.random() * 260);
          const dur = 420 + Math.round(Math.random() * 260);
          b.el.style.transitionDuration = `${dur}ms`;
          b.el.style.transitionDelay = `${delay}ms`;
          if (inside) b.el.animate(
            [{ translate: "0 12px" }, { translate: "0 0" }],
            { duration: dur + 80, delay, easing: "cubic-bezier(.22,.85,.24,1)", fill: "backwards" }
          );
        }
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
          const d = 20;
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

    setPhase(nextPhase) {
      this._reverse = false;
      this._clearExtraction();
      if (this.menuOpen) { this.menuOpen = false; this.$appLayer?.classList.remove("is-menu"); }
      if (this.feat && this.feat !== "memo-saved" && this.$appLayer) { this._clearFeatTimers(); this.feat = null; this.$appLayer.classList.remove("is-feat"); delete this.$appLayer.dataset.feat; }
      this.phase = nextPhase;
      this.$splash?.classList.remove("is-exiting");
      if (this._morphing) this._resetHandleMorph();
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

    // 핸들 인계: 우하단 핸들은 피드 첫 카드의 핸들(두께 7.4·반경 67.5·오프셋)로 이즈아웃하며 옮겨가고,
    // 좌상단 핸들은 디졸브한다. 스플래시의 다른 것들은 그대로 둔다(걷히는 건 setSplashExiting).
    startHandleMorph() {
      if (this._exitT > 0 || this._morphing) return;
      this._morphing = true;
      this._stopScan();
      this.$splash?.classList.add("is-handoff");
      this._exitFrom = { x1: this.mag.x1, y1: this.mag.y1 };
      const t0 = performance.now();
      const step = (now) => {
        this._exitT = clamp((now - t0) / 1250, 0, 1);
        this._drawMagnetHandles();
        if (this._exitT < 1) this._exitRaf = requestAnimationFrame(step);
      };
      this._exitRaf = requestAnimationFrame(step);
    }

    _resetHandleMorph() {
      cancelAnimationFrame(this._exitRaf);
      this._exitT = 0;
      this._morphing = false;
      this.$splash?.classList.remove("is-handoff");
    }

    setSplashExiting(exiting) {
      this.$splash?.classList.toggle("is-exiting", Boolean(exiting));
      if (exiting) {
        this._stopScan();
        this.startHandleMorph(); // 이미 시작했으면 그대로 이어간다
      } else {
        this._resetHandleMorph();
        this._drawMagnetHandles();
      }
    }

    // Feed에서 좌측 엣지를 오른쪽으로 스와이프해 복귀할 때: 스포셜라이징 없이 앱스크린만 리버스로 복귀
    setReverseReturn(progress) {
      const r = clamp(Number(progress) || 0, 0, 1);
      this._reverse = true; // 끌고 있는 동안은 블러 필터를 쓰지 않는다(버벅임 방지)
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
