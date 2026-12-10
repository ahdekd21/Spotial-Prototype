(() => {
  const device = document.querySelector("#device");
  const deck = document.querySelector("#deck");
  const wallpaper = document.querySelector("#wallpaper");
  const handle = document.querySelector("#handle");
  const entry = device.querySelector("spotial-entry");
  const screen = document.querySelector("#screen-content");
  const returnButton = document.querySelector("#spot-return");
  const feedOverlay = document.querySelector("#feed-overlay");
  const feedFrame = document.querySelector("#feed-frame");
  const spot = entry.querySelector(".se-spot-hit");
  entry.setConfig({inwardScale: 0.975, scanContext: "Bondi Beach", sourceApp: "Home",
    phrases: ["Reading screen context", "Scanning related saves", "Grouping matching moments", "Spotting what matters now"]});
  const contexts = {
    Maps: ["maps", "Bondi Beach"],
    Instagram: ["instagram", "Circular Quay at dawn"],
    Shopping: ["shopping", "Beach kit"],
    Messages: ["messages", "Jordan's pizza pick"]
  };
  const SPOTIALIZING_MS = 3000;
  const RECEDE_LEAD_MS = 360;
  const HANDLE_LEAD_MS = 1250; // 핸들은 더 일찍, 천천히 옮겨 간다
  let recedeTimer = 0;
  let handleTimer = 0;
  let feedTimer = 0;
  let feedReady = false;
  let feedEnterPending = false;
  let feedLive = false;
  let swipeR = 0;
  let swipeRaf = 0;

  function clearFeedTimers() {
    clearTimeout(recedeTimer);
    clearTimeout(handleTimer);
    clearTimeout(feedTimer);
    recedeTimer = 0;
    feedTimer = 0;
  }

  function revealFeedOverlay() {
    if (!feedOverlay || !feedFrame) return;
    feedLive = true;
    returnButton.hidden = true;
    feedOverlay.hidden = false;
    requestAnimationFrame(() => {
      feedOverlay.classList.add("is-live");
      try {
        feedFrame.contentWindow?.postMessage({ type: "spotial-feed-enter" }, location.origin);
      } catch {}
    });
  }

  function preloadFeed(key) {
    if (!feedOverlay || !feedFrame) return;
    feedReady = false;
    feedEnterPending = false;
    feedLive = false;
    feedOverlay.classList.remove("is-live");
    feedOverlay.hidden = false;
    const url = `feed.html?entry=${encodeURIComponent(key)}&staged=1&t=${Date.now()}`;
    feedFrame.src = url;
  }

  function closeFeedOverlay() {
    clearFeedTimers();
    feedReady = false;
    feedEnterPending = false;
    feedLive = false;
    if (feedOverlay) {
      feedOverlay.classList.remove("is-live");
      feedOverlay.hidden = true;
    }
    if (feedFrame) feedFrame.src = "about:blank";
  }

  window.addEventListener("message", e => {
    if (e.source !== feedFrame?.contentWindow) return;
    const msg = e.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "spotial-feed-staged") {
      if (msg.handle && Number.isFinite(msg.handle.r)) entry.config.feedHandle = msg.handle;
      feedReady = true;
      if (feedEnterPending) {
        feedEnterPending = false;
        revealFeedOverlay();
      }
    } else if (msg.type === "spotial-feed-swipe" && feedLive && feedOverlay) {
      const r = Math.max(0, Math.min(1, Number(msg.progress) || 0));
      swipeR = r;
      if (!swipeRaf) swipeRaf = requestAnimationFrame(() => {
        swipeRaf = 0;
        feedOverlay.style.transition = "none";
        // 두 스크린이 한 쌍처럼: 피드는 손가락을 따라 오른쪽으로, 홈은 왼쪽에서 들어온다
        feedOverlay.style.transform = `translate3d(${(swipeR * feedOverlay.clientWidth).toFixed(1)}px,0,0)`;
        entry.setReverseReturn?.(swipeR);
      });
    } else if (msg.type === "spotial-feed-return-commit" && feedLive && feedOverlay) {
      feedLive = false;
      cancelAnimationFrame(swipeRaf); swipeRaf = 0;
      feedOverlay.style.pointerEvents = "none";
      feedOverlay.style.transition = "transform 900ms cubic-bezier(.3,1.12,.4,1)";
      feedOverlay.style.transform = `translate3d(${feedOverlay.clientWidth + 8}px,0,0)`;
      entry.finishReverseReturn?.(true);
      setTimeout(() => {
        feedOverlay.getAnimations().forEach(x => x.cancel());
        for (const k of ["transition", "opacity", "transform", "filter", "borderRadius", "pointerEvents"]) feedOverlay.style[k] = "";
        closeFeedOverlay();
      }, 940);
    } else if (msg.type === "spotial-feed-return-cancel" && feedLive && feedOverlay) {
      cancelAnimationFrame(swipeRaf); swipeRaf = 0;
      feedOverlay.style.transition = "transform 700ms cubic-bezier(.3,1.2,.4,1)";
      feedOverlay.style.transform = "translate3d(0,0,0)";
      entry.finishReverseReturn?.(false);
      setTimeout(() => {
        if (feedLive) { feedOverlay.style.transition = ""; feedOverlay.style.transform = ""; }
      }, 740);
    }
  });

  entry.addEventListener("entry-state", () => {
    if (entry.phase === "splash" && !feedTimer && !feedLive) {
      const [key] = contexts[entry.config.sourceApp] || contexts.Maps;
      preloadFeed(key);
      recedeTimer = setTimeout(() => {
        if (entry.phase === "splash") entry.setSplashExiting(true);
      }, SPOTIALIZING_MS - RECEDE_LEAD_MS);
      handleTimer = setTimeout(() => {
        if (entry.phase === "splash") entry.startHandleMorph?.();
      }, SPOTIALIZING_MS - HANDLE_LEAD_MS);
      feedTimer = setTimeout(() => {
        if (entry.phase !== "splash") return;
        if (feedReady) {
          revealFeedOverlay();
        } else {
          feedEnterPending = true;
          // 피드 준비가 지연돼도 최대 900ms 뒤에는 반드시 진입
          setTimeout(() => {
            if (feedEnterPending && entry.phase === "splash") {
              feedEnterPending = false;
              revealFeedOverlay();
            }
          }, 900);
        }
      }, SPOTIALIZING_MS);
    } else if (entry.phase !== "splash") {
      clearFeedTimers();
      entry.setSplashExiting(false);
      if (feedLive || !feedOverlay?.hidden) closeFeedOverlay();
    }
    screen.inert = entry.phase !== "idle";
    returnButton.hidden = entry.phase !== "splash" || feedLive;
    spot.disabled = entry.phase === "splash";
    entry.querySelector(".se-splash").inert = entry.phase !== "splash";
    spot.setAttribute("aria-pressed", String(entry.phase !== "idle"));
  });
  entry.setPhase("idle");
  spot.addEventListener("click", e => {
    if (!e.detail) entry.tapSpot();
  });
  function leaveSpot() {
    closeFeedOverlay();
    entry.setPhase("idle");
    spot.focus({preventScroll:true});
  }
  returnButton.onclick = leaveSpot;
  const engine = window.SpotialAppScreens;
  const photo = id => `full-app/public/images/saves/sv_${id}.jpg`;
  const apps = [
    ["maps", "Maps", {photoMain: photo("025"), photoSub1: photo("021"), photoSub2: photo("022")}],
    ["reels", "Instagram", {media: photo("010"), caption: "Circular Quay at dawn, before the first ferry to Manly."}],
    ["shopping", "Shopping", {photo: photo("033"), brand: "Sunday Shore", title: "Sunday Shore Sunscreen SPF 50"}],
    ["messages", "Messages", {contact: "Jordan", msg1Title: "Nonna’s Slice", msg1Body: "Save this pizza spot for Sydney.", msg2Body: "Try the burrata slice.", photo: photo("004")}]
  ];
  let mode = "home";
  let index = 0;
  let fit = 1;
  let gesture = null;
  // Sample the underdamped unit-step response for CSS transform interpolation.
  const stiffness = 120, damping = 20, mass = 1;
  const decay = damping / (2 * mass);
  const frequency = Math.sqrt(stiffness / mass - decay * decay);
  const duration = 1;
  const samples = Array.from({length: 101}, (_, i) => {
    const t = duration * i / 100;
    return i === 100 ? 1 : (1 - Math.exp(-decay * t) *
      (Math.cos(frequency * t) + decay / frequency * Math.sin(frequency * t))).toFixed(6);
  });
  device.style.setProperty("--release-spring", `linear(${samples.join(",")})`);
  const cards = apps.map(([id, name, content]) => {
    const card = document.createElement("div");
    card.className = "app-card";
    const label = document.createElement("span");
    label.className = "app-name";
    label.textContent = name;
    const select = document.createElement("button");
    select.className = "app-select";
    select.setAttribute("aria-label", name + " 열기");
    select.onclick = e => { if (!e.detail && mode === "deck") open(cards.findIndex(c => c.select === select)); };
    card.append(engine.renderPhone(id, content), label, select);
    deck.append(card);
    return {card, label, select};
  });

  function draw(lift = 0, position = index, sideBySide = false) {
    const overview = mode === "deck" ? 1 : lift;
    const blur = mode === "app" ? 1 : overview;
    wallpaper.style.filter = `blur(${14 * blur}px) brightness(${1 - .22 * blur})`;
    wallpaper.style.transform = `scale(${1 + .09 * blur})`;
    cards.forEach(({card, select, label}, i) => {
      const distance = i - position;
      const depth = Math.min(3, Math.max(0, distance));
      const selected = mode === "app" && i === index;
      card.classList.toggle("is-fullscreen", selected && !sideBySide && overview === 0);
      if (sideBySide) {
        // 아이폰 하단 바 프레스 중: 앱스크린들이 나란히 배치되어 수평 스와이프로 자연스럽게 교체 가능
        const scale = 1 - 0.24 * lift;
        const cardW = device.clientWidth || 402;
        const stride = cardW * scale + 20;
        const x = -distance * stride;
        const y = -lift * 24;
        card.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
        card.style.zIndex = String(apps.length + 2 - Math.min(apps.length, Math.abs(Math.round(distance))));
        card.style.pointerEvents = "none";
        select.hidden = true;
        card.inert = true;
        label.style.opacity = String(clamp((lift - 0.28) / 0.52, 1) * Math.max(0, 1 - Math.abs(distance)));
        return;
      }
      const offset = distance < 0 ? -distance * 360 : -62 * Math.min(1, depth) - 22 * Math.max(0, depth - 1);
      // While held, compress the stack at the left edge regardless of the last app.
      const heldOffset = -202 - 18 * Math.abs(distance);
      const destination = mode === "home" ? heldOffset : offset;
      // Returning from an app reveals the stack underneath the shrinking foreground.
      const x = mode === "app" ? offset : -420 + (destination + 420) * overview;
      const size = .74 - .035 * depth;
      if (mode !== "app" || selected || overview > 0) {
        card.style.transform = `translateX(${x}px) scale(${selected ? 1 + (size - 1) * overview : size})`;
      }
      card.style.zIndex = String(selected ? 10 : apps.length - i);
      card.style.pointerEvents = mode === "deck" || selected ? "auto" : "none";
      select.hidden = mode !== "deck";
      card.inert = mode !== "deck" && !selected;
      label.style.opacity = String(overview * Math.max(0, 1 - Math.abs(distance)));
    });
    handle.setAttribute("aria-label", mode === "deck" ? "홈으로 돌아가기" : "앱 전환기 열기");
    const source = mode === "app" ? cards[index].label.textContent : mode === "deck" ? "App Switcher" : "Home";
    if (entry.config.sourceApp !== source) entry.setConfig({sourceApp: source, scanContext: (contexts[source] || contexts.Maps)[1]});
  }
  function open(i) {
    // Capture the visible stack even when the tap interrupts a settling spring.
    const poses = cards.map(({card}) => getComputedStyle(card).transform);
    cards.forEach(({card}, j) => { card.style.transform = poses[j]; });
    device.classList.add("tracking");
    void device.offsetWidth;
    device.classList.remove("tracking", "releasing");
    const [opened] = cards.splice(i, 1);
    cards.unshift(opened);
    index = 0;
    mode = "app";
    draw();
    handle.focus({preventScroll:true});
  }
  function resize() {
    if (innerWidth <= 540 || matchMedia("(pointer: coarse)").matches) {
      fit = 1;
      device.style.setProperty("--fit", 1);
      return;
    }
    fit = Math.min(innerWidth / 402, innerHeight / 874);
    device.style.setProperty("--fit", fit);
  }
  // 지정된 인터랙션 외 브라우저 기본 스크롤·러버밴딩·풀투리프레시 완전 차단
  document.addEventListener("touchmove", e => {
    if (!feedLive) e.preventDefault();
  }, { passive: false });
  function down(e) {
    if (entry.phase !== "idle") return;
    if (gesture || !e.isPrimary || e.button !== 0) return;
    const vertical = e.target === handle;
    if (!vertical && (mode !== "deck" || !e.target.closest(".app-select"))) return;
    gesture = {id:e.pointerId, x:e.clientX, y:e.clientY, vertical, target:e.target};
    e.target.setPointerCapture(e.pointerId);
  }
  const clamp = (v, max) => Math.min(max, Math.max(0, v));
  function move(e, finish = false) {
    if (!gesture || e.pointerId !== gesture.id) return;
    const dx = (e.clientX - gesture.x) / fit;
    const dy = (gesture.y - e.clientY) / fit;
    if (!finish) {
      if (!gesture.dragging && Math.hypot(dx, dy) < 9) return;
      gesture.dragging = true;
      device.classList.remove("releasing");
      device.classList.add("tracking");
      if (gesture.vertical) {
        if (mode === "app") {
          const lift = clamp(Math.max(0, dy) / 210, 1);
          const pos = clamp(index + dx / 360, cards.length - 1);
          draw(lift, pos, true);
        } else {
          const lift = mode === "home" ? 1 - Math.exp(-Math.max(0, dy) / 108) : clamp(dy / 190, 1);
          draw(lift, index);
        }
      } else {
        draw(1, clamp(index + dx / 245, cards.length - 1));
      }
      return;
    }
    const {vertical, target} = gesture;
    gesture = null;
    device.classList.remove("tracking");
    if (e.type === "pointerup") {
      if (vertical) {
        if (Math.hypot(dx, dy) < 7) {
          device.classList.toggle("releasing", mode === "home");
          mode = mode === "deck" ? "home" : "deck";
        } else if (dy > 46) {
          // 살짝 올린 채 손을 떼면 나란히 있던 카드들이 스프링으로 모이며 스택 뷰로 전환
          device.classList.add("releasing");
          if (mode === "app") {
            index = clamp(Math.round(index + dx / 320), cards.length - 1);
          }
          mode = mode === "deck" ? "home" : "deck";
        } else if (mode === "app" && Math.abs(dx) > 48) {
          // 수평으로 프레스 이동 후 손을 떼면 인접 앱스크린으로 자연스럽게 즉시 교체
          const moved = Math.round(dx / 320);
          const step = moved !== 0 ? moved : Math.sign(dx);
          const nextIdx = clamp(index + step, cards.length - 1);
          if (nextIdx !== index) {
            open(nextIdx);
            return;
          }
        }
      }
      else if (!vertical && Math.hypot(dx,dy) < 9) open(cards.findIndex(c => c.select === target));
      else if (!vertical && Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) index = clamp(index + Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / 245)), cards.length - 1);
    }
    draw();
  }
  device.addEventListener("pointerdown", down);
  device.addEventListener("pointermove", e => move(e));
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) device.addEventListener(type, e => move(e, true));
  handle.onclick = e => { if (!e.detail) { mode = mode === "deck" ? "home" : "deck"; draw(); } };
  let lastWheel = 0;
  device.addEventListener("wheel", e => {
    if (mode !== "deck" || gesture || entry.phase !== "idle") return;
    e.preventDefault();
    const amount = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(amount) < 4 || performance.now() - lastWheel < 250) return;
    lastWheel = performance.now();
    device.classList.remove("releasing");
    index = clamp(index + Math.sign(amount), cards.length - 1);
    draw();
  }, {passive:false});
  document.addEventListener("keydown", e => {
    if (entry.phase !== "idle") {
      if (e.key === "Escape") { e.preventDefault(); leaveSpot(); }
      return;
    }
    if (gesture) return;
    device.classList.remove("releasing");
    if (e.key === "Escape") mode = mode === "app" ? "deck" : "home";
    else if (mode === "deck" && ["ArrowLeft","ArrowRight"].includes(e.key)) {
      index = clamp(index + (e.key === "ArrowLeft" ? 1 : -1), cards.length - 1);
      cards[index].select.focus({preventScroll:true});
    } else return;
    e.preventDefault();
    draw();
  });
  if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) {
    document.documentElement.classList.add("is-standalone");
  }
  addEventListener("pageshow", e => { if (e.persisted) leaveSpot(); });
  addEventListener("resize", resize);
  resize();
  draw();
})();
