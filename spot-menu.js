// On Screen Spot · 스팟 메뉴
// 스팟을 살짝 당긴 채 머무르거나 위아래로 밀면 메뉴가 열리고, 손가락 높이로 Ask to Spotial · Shadowing · Quick Memo를 고른다.
// 놓으면 고른 항목이 실행되고, 그냥 탭하면 메뉴가 열린 채 남아 항목을 눌러 고르거나 ✕로 닫는다.
// 리뷰용 주소: #menu #menu-shadow #menu-memo
(() => {
  const root = document.querySelector(".sm");
  const hit = root.querySelector(".spot-hit");
  const optEls = [...root.querySelectorAll(".opt")];
  const toastEl = root.querySelector(".toast");
  const ART_W = 440, ART_H = 956;

  const CFG = {
    pullDistance: 150,  // 끝까지 당기는 거리
    menuAt: .26,        // 메뉴가 열리는 당김 정도
    menuHoldMs: 260,    // 당긴 채 이만큼 머무르면 메뉴
    optionStep: 46,     // 한 칸 넘어가는 세로 거리
    openMs: 380,        // 메뉴 여닫는 시간
    spotFollow: .42,    // 스팟이 손가락을 따라오는 정도
    stiffness: 260, damping: 24
  };
  const OPTS = ["ask", "shadow", "memo"];
  const OPT_LABEL = { ask: "Ask to Spotial", shadow: "Shadowing", memo: "Quick Memo" };
  const OPT_Y = [537.67, 600.41, 663.13]; // 296:1624 항목 가운데 y

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  // ── 화면 맞춤 ──
  function fit() {
    const vw = innerWidth, vh = innerHeight;
    const phone = matchMedia("(pointer:coarse)").matches && vw < 600;
    root.dataset.device = phone ? "phone" : "desk";
    const scale = phone ? Math.max(vw / ART_W, vh / ART_H) : Math.min(vw / ART_W, (vh - 32) / ART_H, 1);
    root.style.setProperty("--fit", scale.toFixed(4));
  }
  addEventListener("resize", fit);
  fit();
  const artScale = () => parseFloat(root.style.getPropertyValue("--fit")) || 1;
  const step = () => root.dataset.step;

  // ── 당김 정도 p: 손가락이나 스프링이 움직인다 ──
  let p = 0, target = 0, vel = 0, sx = 0, raf = 0, last = 0, tween = null;
  const setVars = () => { root.style.setProperty("--p", p.toFixed(4)); root.style.setProperty("--sx", sx.toFixed(2) + "px"); };
  function tick(t) {
    const dt = Math.min(.032, (t - (last || t)) / 1000 || .016);
    last = t;
    if (tween) {
      const k = clamp((t - tween.start) / tween.ms, 0, 1);
      p = tween.from + (tween.to - tween.from) * easeInOut(k);
      if (k === 1) { tween = null; vel = 0; }
    } else if (!dragging) {
      vel += (-CFG.stiffness * (p - target) - CFG.damping * vel) * dt;
      p += vel * dt;
    }
    if (!dragging) sx += (0 - sx) * Math.min(1, dt * 12);
    setVars();
    if (dragging || tween || Math.abs(p - target) > .002 || Math.abs(vel) > .002 || Math.abs(sx) > .1) raf = requestAnimationFrame(tick);
    else { p = target; sx = 0; vel = 0; setVars(); raf = 0; last = 0; }
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const tweenTo = (to, dur) => { target = to; tween = { from: p, to, ms: dur, start: performance.now() }; run(); };

  // ── 메뉴 ──
  let menuIdx = 0, menuIdx0 = 0, menuY0 = 0, slid = false;
  function highlight(i) {
    menuIdx = clamp(i, 0, OPTS.length - 1);
    optEls.forEach((el, k) => el.setAttribute("aria-selected", k === menuIdx));
    root.style.setProperty("--dot-y", OPT_Y[menuIdx] + "px");
  }
  function openMenu(y) {
    clearTimeout(holdTimer);
    root.dataset.step = "menu";
    root.dataset.coached = "";
    menuY0 = y ?? startY; menuIdx0 = 0; slid = false;
    highlight(0);
    tweenTo(1, CFG.openMs);
  }
  function closeMenu() {
    root.dataset.step = "idle";
    tweenTo(0, CFG.openMs);
  }
  // 고른 기능의 다음 화면은 아직 이 페이지에 없다: 고른 것을 알려 주고 앱으로 돌아온다
  function choose(opt) {
    const el = optEls[OPTS.indexOf(opt)];
    el.classList.remove("picked"); void el.offsetWidth; el.classList.add("picked");
    toast(`${OPT_LABEL[opt]} 선택`);
    setTimeout(closeMenu, 360);
  }
  function toast(text) {
    toastEl.textContent = text; toastEl.dataset.show = "";
    clearTimeout(toast.t); toast.t = setTimeout(() => delete toastEl.dataset.show, 1600);
  }

  // ── 제스처 ──
  let dragging = false, startX = 0, startY = 0, lastX = 0, lastY = 0, lastT = 0, vx = 0, moved = false, holdTimer = 0;
  const armHold = () => {
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => { if (dragging && step() === "idle" && p >= CFG.menuAt) openMenu(lastY); }, CFG.menuHoldMs);
  };
  hit.addEventListener("pointerdown", e => {
    const s = step();
    if (s !== "idle" && s !== "menu") return;
    dragging = true; moved = false; tween = null;
    startX = lastX = e.clientX; startY = lastY = e.clientY; lastT = e.timeStamp; vx = 0;
    hit.setPointerCapture(e.pointerId);
    root.dataset.coached = "";
    if (s === "menu") { menuY0 = e.clientY; menuIdx0 = menuIdx; slid = false; }
    armHold();
    run();
  });
  hit.addEventListener("pointermove", e => {
    if (!dragging) return;
    const k = artScale();
    const dx = (startX - e.clientX) / k, dy = (e.clientY - startY) / k;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    vx = (lastX - e.clientX) / k / Math.max(1, e.timeStamp - lastT);
    lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
    if (step() === "menu") {
      const i = menuIdx0 + Math.round((e.clientY - menuY0) / k / CFG.optionStep);
      if (i !== menuIdx) { highlight(i); slid = true; navigator.vibrate?.(6); }
      if (Math.abs(e.clientY - menuY0) / k > 14) slid = true;
      return;
    }
    if (Math.abs(vx) > .02) armHold(); // 계속 당기는 중에는 머무르기로 보지 않는다
    const raw = Math.max(0, dx) / CFG.pullDistance;
    p = raw <= 1 ? raw : 1 + (1 - 1 / raw) * .15; // 끝에서 고무줄 저항
    sx = -Math.max(0, dx) * CFG.spotFollow;
    vel = 0;
    if (p >= CFG.menuAt && Math.abs(dy) > 16) openMenu(e.clientY);
  });
  const release = e => {
    if (!dragging) return;
    dragging = false;
    clearTimeout(holdTimer);
    hit.releasePointerCapture?.(e.pointerId);
    if (step() === "menu") {
      if (slid) choose(OPTS[menuIdx]); // 밀어서 고르고 놓으면 실행
      else run();                      // 그냥 놓으면 메뉴가 남는다
      return;
    }
    if (!moved || p >= CFG.menuAt) return openMenu(e.clientY); // 탭하거나 당기고 놓으면 메뉴
    target = 0; run();
  };
  hit.addEventListener("pointerup", release);
  hit.addEventListener("pointercancel", release);
  hit.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); step() === "menu" ? choose(OPTS[menuIdx]) : openMenu(); } });
  optEls.forEach((el, i) => {
    el.addEventListener("pointerenter", () => { if (!dragging) highlight(i); });
    el.addEventListener("click", () => { highlight(i); choose(OPTS[i]); });
  });
  root.querySelector(".menu-close").addEventListener("click", closeMenu);
  addEventListener("keydown", e => {
    if (step() !== "menu") return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); highlight(menuIdx + (e.key === "ArrowDown" ? 1 : -1)); }
    if (e.key === "Escape") closeMenu();
  });

  // 리뷰용: #menu #menu-shadow #menu-memo
  const fromHash = () => {
    const h = location.hash.slice(1);
    if (h.startsWith("menu")) { openMenu(); highlight({ "menu-shadow": 1, "menu-memo": 2 }[h] ?? 0); }
  };
  addEventListener("hashchange", fromHash);
  fromHash();
})();
