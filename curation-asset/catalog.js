(() => {
  const pill = {
    map: "Map · Time",
    "map-destination": "Map · Destination",
    "map-destination-max": "Map · Destination Max",
    "map-open": "Map · Open",
    note: "Note · Short",
    "note-long": "Note · Long",
    calendar: "Calendar",
    action: "Action · Short",
    "action-long": "Action · Long Text",
    content: "Content · Stack",
    text: "Text · Stack"
  };
  const chunk = {
    note: "Note", map: "Map", article: "Article", memo: "Quick Notes", shadowing: "Shadowing",
    hero: "Hero", image: "Inset glow", "inset-caption": "Inset glow + caption", square: "Square hero",
    stack: "Photo stack", "hero-action": "Hero + action", video: "Tinted media", circle: "Circle stack",
    folder: "Recap folder", add: "Add card", ring: "Ring over photo"
  };
  // The fifty authored assignments in Figma, Data with Widget Modules / 30:13.
  const examples = {
  "note": [
    "sv_001",
    "sv_006",
    "sv_023",
    "sv_024",
    "sv_032",
    "sv_038",
    "sv_042"
  ],
  "map": [
    "sv_002",
    "sv_015",
    "sv_025",
    "sv_044"
  ],
  "article": [
    "sv_003",
    "sv_013",
    "sv_014",
    "sv_030",
    "sv_031",
    "sv_033",
    "sv_034",
    "sv_040",
    "sv_043",
    "sv_048"
  ],
  "hero": [
    "sv_004",
    "sv_005",
    "sv_007",
    "sv_011",
    "sv_012",
    "sv_016",
    "sv_017",
    "sv_018",
    "sv_019",
    "sv_020",
    "sv_022",
    "sv_029",
    "sv_035",
    "sv_036",
    "sv_039",
    "sv_041",
    "sv_046",
    "sv_047",
    "sv_049",
    "sv_050"
  ],
  "image": [
    "sv_008"
  ],
  "memo": [
    "sv_009",
    "sv_037",
    "sv_045"
  ],
  "shadowing": [
    "sv_010",
    "sv_021",
    "sv_026",
    "sv_027",
    "sv_028"
  ]
};
  const defaults = new Map(Object.entries(examples).flatMap(([type, ids]) => ids.map(id => [id, type])));
  const heights = { "map-pill":92, "note-pill":90, "calendar-pill":90, "content-pill":180, "text-pill":180, "action-pill":88,
    hero:252, image:282, "inset-caption":282, stack:252, "hero-action":252, video:252, memo:219, article:252 };
  let templates;
  async function load() {
    const res = await fetch("curation-asset/forms.html");
    if (!res.ok) throw Error("Figma 에셋을 읽을 수 없습니다.");
    templates = new DOMParser().parseFromString(await res.text(), "text/html");
  }
  function recordForDevice(record) {
    const absolute = path => path ? new URL(window.SpotialCuration.resolveAssetUrl(path),document.baseURI).href : null;
    const raw = {...record, body:record.body || "", title:record.title || "",savedAt:record.savedAt || "",
      actions:record.actions || [], targetPlaceIds:record.targetPlaceIds || [], entities:record.entities || {},
      intents:record.intents || [], relatedIds:record.relatedIds || [],image:absolute(record.image)};
    const chunk = record.assets?.chunk;
    if (chunk) raw.assets = {...record.assets,chunk:{...chunk,image:absolute(chunk.image),moreImages:(chunk.moreImages || []).map(absolute)}};
    return raw;
  }
  const pending = new WeakMap();
  window.addEventListener("message",event=>{
    if (event.origin !== location.origin || event.data?.type !== "studio-chunk-ready") return;
    const frame = Array.from(document.querySelectorAll("iframe.device-chunk")).find(f=>f.contentWindow===event.source);
    if (frame && event.source === frame.contentWindow && pending.has(frame)) frame.contentWindow.postMessage(pending.get(frame),location.origin);
  });
  function renderChunk(host,record,form,db) {
    let frame = host.querySelector("iframe.device-chunk");
    if (!frame) {
      frame = document.createElement("iframe");
      frame.loading = "lazy";
      frame.title = "디바이스 청크 미리보기";
      frame.className = "device-chunk";
      frame.src = "full-app/dist/index.html#/studio-chunk";
      host.replaceChildren(frame);
    }
    frame.style.height = (form === "circle" ? 164 : heights[form] || 200) + "px";
    const theme = db.spotlights.find(s=>s.saveIds.includes(record.id) || s.id===record.studioGroup)?.theme || "#0011ff";
    const message = {type:"studio-chunk",form,record:recordForDevice(record),theme};
    pending.set(frame,message);
    frame.contentWindow?.postMessage(message,location.origin);
  }
  const PLATFORM_SVGS = {
    instagram: '<svg viewBox="0 0 41 40" fill="none"><circle cx="20.5" cy="20" r="3.26" stroke="white" stroke-width="1.96"/><circle cx="25.07" cy="15.43" r="0.98" fill="white"/><path d="M28 20.46V19.54C28 16.61 28 15.14 27.25 14.11C27.01 13.78 26.72 13.49 26.39 13.25C25.36 12.5 23.89 12.5 20.96 12.5H20.04C17.11 12.5 15.64 12.5 14.61 13.25C14.28 13.49 13.99 13.78 13.75 14.11C13 15.14 13 16.61 13 19.54V20.46C13 23.39 13 24.86 13.75 25.89C13.99 26.22 14.28 26.51 14.61 26.75C15.64 27.5 17.11 27.5 20.04 27.5H20.96C23.89 27.5 25.36 27.5 26.39 26.75C26.72 26.51 27.01 26.22 27.25 25.89C28 24.86 28 23.39 28 20.46Z" stroke="white" stroke-width="1.96"/></svg>',
    chrome: '<svg viewBox="0 0 41 40" fill="none"><path d="M20.5 10.5C17.5 10.5 14.82 11.89 13.08 14.06L16.21 19.48C16.34 18.44 16.84 17.47 17.63 16.77C18.42 16.07 19.44 15.68 20.5 15.68H28.96C28.17 14.12 26.96 12.81 25.46 11.9C23.97 10.98 22.25 10.5 20.5 10.5ZM12.53 14.83C11.53 16.37 11 18.17 11 20C11 24.76 14.5 28.7 19.07 29.39L22.2 23.97C21.23 24.39 20.14 24.43 19.13 24.1C18.13 23.76 17.29 23.07 16.76 22.16L12.53 14.83ZM23.09 16.55C23.94 17.18 24.52 18.1 24.73 19.13C24.94 20.17 24.77 21.24 24.24 22.16L20.01 29.49C20.17 29.5 20.34 29.5 20.5 29.5C25.75 29.5 30 25.25 30 20C30 18.78 29.77 17.62 29.35 16.55H23.09ZM20.5 23.45C19.58 23.45 18.71 23.09 18.06 22.44C17.41 21.8 17.05 20.92 17.05 20C17.05 19.08 17.41 18.21 18.06 17.56C18.71 16.91 19.58 16.55 20.5 16.55C21.42 16.55 22.3 16.91 22.94 17.56C23.59 18.21 23.95 19.08 23.95 20C23.95 20.92 23.59 21.8 22.94 22.44C22.3 23.09 21.42 23.45 20.5 23.45Z" fill="white"/></svg>',
    camera: '<svg viewBox="0 0 41 40" fill="none"><path d="M14.5 15.5H17.5L19 13.5H22L23.5 15.5H26.5C26.9 15.5 27.28 15.66 27.56 15.94C27.84 16.22 28 16.6 28 17V25C28 25.4 27.84 25.78 27.56 26.06C27.28 26.34 26.9 26.5 26.5 26.5H14.5C14.1 26.5 13.72 26.34 13.44 26.06C13.16 25.78 13 25.4 13 25V17C13 16.6 13.16 16.22 13.44 15.94C13.72 15.66 14.1 15.5 14.5 15.5Z" stroke="white" stroke-width="1.6"/><circle cx="20.5" cy="21" r="3" stroke="white" stroke-width="1.6"/></svg>',
    spotify: '<svg viewBox="0 0 41 40" fill="none"><path d="M20.5 9.5C14.73 9.5 10 14.23 10 20C10 25.78 14.73 30.5 20.5 30.5C26.28 30.5 31 25.78 31 20C31 14.23 26.33 9.5 20.5 9.5ZM25.33 24.67C25.12 24.99 24.75 25.09 24.44 24.88C21.97 23.36 18.87 23.04 15.2 23.88C14.83 23.99 14.52 23.73 14.41 23.41C14.31 23.04 14.57 22.73 14.88 22.63C18.87 21.73 22.34 22.1 25.07 23.78C25.44 23.94 25.49 24.36 25.33 24.67ZM26.59 21.79C26.33 22.15 25.86 22.31 25.49 22.05C22.65 20.32 18.35 19.79 15.04 20.84C14.62 20.95 14.15 20.74 14.04 20.32C13.94 19.9 14.15 19.42 14.57 19.32C18.4 18.16 23.13 18.74 26.38 20.74C26.7 20.89 26.85 21.42 26.59 21.79ZM26.7 18.85C23.34 16.85 17.72 16.64 14.52 17.64C13.99 17.8 13.47 17.48 13.31 17.01C13.15 16.48 13.47 15.96 13.94 15.8C17.67 14.7 23.81 14.91 27.69 17.22C28.17 17.48 28.32 18.11 28.06 18.58C27.8 18.95 27.17 19.11 26.7 18.85Z" fill="white"/></svg>',
    youtube: '<svg viewBox="0 0 41 40" fill="none"><path d="M29.6 15.19C29.5 14.76 29.28 14.38 28.99 14.07C28.69 13.76 28.33 13.53 27.92 13.42C26.44 13 20.5 13 20.5 13C20.5 13 14.56 13 13.08 13.42C12.67 13.53 12.31 13.76 12.01 14.07C11.72 14.38 11.5 14.76 11.4 15.19C11 16.75 11 20 11 20C11 20 11 23.25 11.4 24.81C11.5 25.24 11.72 25.62 12.01 25.93C12.31 26.24 12.67 26.47 13.08 26.58C14.56 27 20.5 27 20.5 27C20.5 27 26.44 27 27.92 26.58C28.33 26.47 28.69 26.24 28.99 25.93C29.28 25.62 29.5 25.24 29.6 24.81C30 23.25 30 20 30 20C30 20 30 16.75 29.6 15.19ZM18.56 22.95V17.05L23.52 20L18.56 22.95Z" fill="white"/></svg>',
    pinterest: '<svg viewBox="0 0 41 40" fill="none"><path d="M20.51 9.5C14.72 9.5 10.03 14.2 10.03 19.99C10.03 24.43 12.79 28.23 16.69 29.76C16.6 28.93 16.52 27.65 16.73 26.75C16.92 25.93 17.96 21.53 17.96 21.53C17.96 21.53 17.64 20.9 17.64 19.98C17.64 18.52 18.49 17.43 19.54 17.43C20.44 17.43 20.87 18.1 20.87 18.91C20.87 19.81 20.3 21.15 20 22.4C19.75 23.44 20.53 24.29 21.55 24.29C23.42 24.29 24.85 22.33 24.85 19.49C24.85 16.99 23.05 15.23 20.47 15.23C17.48 15.23 15.74 17.47 15.74 19.78C15.74 20.68 16.08 21.66 16.51 22.18C16.6 22.28 16.61 22.38 16.59 22.48C16.51 22.81 16.33 23.53 16.3 23.67C16.25 23.87 16.15 23.91 15.94 23.82C14.64 23.21 13.82 21.3 13.82 19.75C13.82 16.45 16.22 13.41 20.75 13.41C24.38 13.41 27.21 16 27.21 19.46C27.21 23.08 24.93 25.99 21.76 25.99C20.7 25.99 19.7 25.44 19.35 24.79L18.69 27.28C18.46 28.19 17.81 29.34 17.38 30.03C18.36 30.33 19.4 30.5 20.49 30.5C26.27 30.5 30.97 25.81 30.97 20.01C30.97 14.22 26.27 9.52 20.49 9.52L20.51 9.5Z" fill="white"/></svg>',
    maps: '<svg viewBox="0 0 41 40" fill="none"><path d="M20.5 11C22.4 11 24.3 11.72 25.76 13.15C28.8 16.13 28.59 21.28 25.59 24.29C24.02 25.88 22.24 27.74 21.25 28.78C20.85 29.21 20.16 29.21 19.75 28.78C18.77 27.74 16.99 25.88 15.41 24.29C12.41 21.28 12.2 16.13 15.24 13.15C16.7 11.72 18.6 11 20.5 11ZM20.5 14.95C18.81 14.95 17.44 16.32 17.44 18.01C17.44 19.7 18.81 21.06 20.5 21.06C22.19 21.06 23.56 19.7 23.56 18.01C23.56 16.32 22.19 14.95 20.5 14.95Z" fill="white"/></svg>',
    messages: '<svg viewBox="0 0 41 40" fill="none"><path d="M20.5 11.5C15.5 11.5 11.5 14.8 11.5 19C11.5 21.1 12.5 23 14.2 24.3L13 28.2L17.1 26.3C18.2 26.6 19.3 26.8 20.5 26.8C25.5 26.8 29.5 23.4 29.5 19.1C29.5 14.8 25.5 11.5 20.5 11.5Z" stroke="white" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    notes: '<svg viewBox="0 0 41 40" fill="none"><rect x="13.5" y="11.5" width="14" height="17" rx="2.5" stroke="white" stroke-width="1.8"/><path d="M16.5 16.5H24.5M16.5 20H24.5M16.5 23.5H21.5" stroke="white" stroke-width="1.7" stroke-linecap="round"/></svg>',
    notion: '<svg viewBox="0 0 41 40" fill="none"><rect x="13" y="12" width="15" height="16" rx="2.5" stroke="white" stroke-width="1.8"/><path d="M17 24V16L24 24V16" stroke="white" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    reminders: '<svg viewBox="0 0 41 40" fill="none"><circle cx="15" cy="15.5" r="1.7" fill="white"/><path d="M19 15.5H26.5" stroke="white" stroke-width="1.8" stroke-linecap="round"/><circle cx="15" cy="20" r="1.7" fill="white"/><path d="M19 20H26.5" stroke="white" stroke-width="1.8" stroke-linecap="round"/><circle cx="15" cy="24.5" r="1.7" fill="white"/><path d="M19 24.5H26.5" stroke="white" stroke-width="1.8" stroke-linecap="round"/></svg>',
    calendar: '<svg viewBox="0 0 41 40" fill="none"><rect x="12.5" y="13.5" width="16" height="14.5" rx="2.5" stroke="white" stroke-width="1.8"/><path d="M12.5 18H28.5M16.5 11.5V14.5M24.5 11.5V14.5" stroke="white" stroke-width="1.8" stroke-linecap="round"/></svg>',
    shopping: '<svg viewBox="0 0 41 40" fill="none"><path d="M14.5 16.5H26.5L25.6 26.8C25.5 27.5 24.9 28 24.2 28H16.8C16.1 28 15.5 27.5 15.4 26.8L14.5 16.5Z" stroke="white" stroke-width="1.8" stroke-linejoin="round"/><path d="M17.5 16.5V14.8C17.5 13.1 18.8 11.8 20.5 11.8C22.2 11.8 23.5 13.1 23.5 14.8V16.5" stroke="white" stroke-width="1.8" stroke-linecap="round"/></svg>',
    voicememos: '<svg viewBox="0 0 41 40" fill="none"><path d="M14 20V20.01M17 16V24M20.5 12.5V27.5M24 15.5V24.5M27 18.5V21.5" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>',
    discord: '<svg viewBox="0 0 41 40" fill="none"><path d="M15.2 14.5C17 13.7 18.8 13.5 20.5 13.5C22.2 13.5 24 13.7 25.8 14.5L27.5 23.8C25.8 25.1 23.8 25.8 22.3 26L21.5 24.5C20.8 24.7 20.2 24.7 19.5 24.5L18.7 26C17.2 25.8 15.2 25.1 13.5 23.8L15.2 14.5Z" stroke="white" stroke-width="1.7" stroke-linejoin="round"/><circle cx="18" cy="19.8" r="1.2" fill="white"/><circle cx="23" cy="19.8" r="1.2" fill="white"/></svg>',
    default: '<svg viewBox="0 0 41 40" fill="none"><path d="M16 24.5L25 15.5M25 15.5H17.5M25 15.5V23" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  const SMALL_PIN_SVG = '<svg viewBox="0 0 10 11" fill="none" aria-hidden="true"><path d="M5 0.5C6.02 0.5 7.04 0.86 7.83 1.57C9.46 3.05 9.35 5.61 7.74 7.11C6.89 7.9 5.93 8.82 5.41 9.34C5.19 9.55 4.82 9.55 4.6 9.34C4.07 8.82 3.11 7.9 2.26 7.11C0.65 5.61 0.54 3.05 2.17 1.57C2.96 0.86 3.98 0.5 5 0.5ZM5 2.47C4.09 2.47 3.36 3.15 3.36 3.99C3.36 4.83 4.09 5.51 5 5.51C5.91 5.51 6.64 4.83 6.64 3.99C6.64 3.15 5.91 2.47 5 2.47Z" fill="white"/></svg>';
  function platformKey(name) {
    const raw = String(name || "").toLowerCase();
    if (raw.includes("insta") || raw.includes("dm")) return "instagram";
    if (raw.includes("message") || raw.includes("imessage") || raw.includes("sms") || raw.includes("chat")) return "messages";
    if (raw.includes("discord")) return "discord";
    if (raw.includes("notion")) return "notion";
    if (raw.includes("reminder") || raw.includes("task") || raw.includes("todo")) return "reminders";
    if (raw.includes("voice") || raw.includes("audio") || raw.includes("record")) return "voicememos";
    if (raw.includes("note") || raw.includes("memo")) return "notes";
    if (raw.includes("calendar") || raw.includes("schedule") || raw.includes("booking")) return "calendar";
    if (raw.includes("shop") || raw.includes("store") || raw.includes("buy") || raw.includes("amazon") || raw.includes("cart")) return "shopping";
    if (raw.includes("chrome") || raw.includes("safari") || raw.includes("web") || raw.includes("browser") || raw.includes("flight")) return "chrome";
    if (raw.includes("camera") || raw.includes("photo") || raw.includes("frame")) return "camera";
    if (raw.includes("spotify") || raw.includes("music")) return "spotify";
    if (raw.includes("youtube") || raw.includes("video")) return "youtube";
    if (raw.includes("pinterest")) return "pinterest";
    if (raw.includes("map")) return "maps";
    return "default";
  }
  function cardTintRgb(hex) {
    if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) return "238, 255, 221";
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    const mix = c => Math.round(255 * 0.78 + c * 0.22);
    return `${mix(r)}, ${mix(g)}, ${mix(b)}`;
  }
  function cardInkColor(hex) {
    if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) return "#1c1616";
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    const mix = c => Math.round(18 * 0.8 + c * 0.2);
    return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
  }
  function bindHorizontalScroll(el, track, dotsHost, dotClass, count, ariaLabel) {
    const syncDots = () => {
      const active = Math.max(0, Math.min(count - 1, Math.round(track.scrollLeft / 174)));
      dotsHost.querySelectorAll("." + dotClass).forEach((dot, i) => {
        dot.setAttribute("aria-current", String(i === active));
      });
    };
    track.addEventListener("scroll", syncDots, { passive: true });
    track.addEventListener("wheel", ev => {
      if (count <= 1) return;
      const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
      if (Math.abs(delta) < 4) return;
      ev.preventDefault();
      const active = Math.round(track.scrollLeft / 174);
      const next = Math.max(0, Math.min(count - 1, active + (delta > 0 ? 1 : -1)));
      track.scrollTo({ left: next * 174, behavior: "smooth" });
    }, { passive: false });
    let dragging = false, startX = 0, startScroll = 0;
    track.addEventListener("pointerdown", ev => {
      if (count <= 1) return;
      dragging = true;
      startX = ev.clientX;
      startScroll = track.scrollLeft;
      track.setPointerCapture(ev.pointerId);
    });
    track.addEventListener("pointermove", ev => {
      if (!dragging) return;
      track.scrollLeft = startScroll - (ev.clientX - startX);
    });
    const endDrag = () => { dragging = false; };
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    if (count > 1) {
      el.tabIndex = 0;
      el.setAttribute("aria-label", ariaLabel);
      el.addEventListener("keydown", ev => {
        if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
        ev.preventDefault();
        const active = Math.round(track.scrollLeft / 174);
        const next = Math.max(0, Math.min(count - 1, active + (ev.key === "ArrowRight" ? 1 : -1)));
        track.scrollTo({ left: next * 174, behavior: "smooth" });
      });
    }
  }
  function preview(save, type, isPill, db, override) {
    if (!isPill) {
      const host = document.createElement("div");
      renderChunk(host,save,type,db);
      return host;
    }
    const base = type.split("-")[0];
    const key = base + "-pill";
    const el = document.createElement("div");
    el.className = "asset-form";
    el.dataset.form = key;
    el.dataset.variant = type;
    el.style.width = "174px";
    el.style.height = (type === "map-open" ? 88 : heights[key] || 90) + "px";
    const theme = override?.theme || db?.spotlights?.find(s => s.saveIds?.includes(save.id) || s.id === save.studioGroup)?.theme;
    el.style.setProperty("--pill-card-rgb", cardTintRgb(theme));
    el.style.setProperty("--pill-ink-color", cardInkColor(theme));
    const template = templates.getElementById(key);
    el.append(template.content.cloneNode(true));
    const custom = { ...(save.assets?.pill || {}), ...(override || {}) };
    const place = db._placesById.get(save.targetPlaceIds?.[0] || save.savedAtPlaceId);
    const body = custom.body || save.quote || save.body || "";
    const dateLine = save.savedAt?.replace("T"," ").slice(0,16) || "";
    const calLines = body.split("\n").map(s => s.replace(/^[•·\-]\s*/, "").trim()).filter(Boolean);
    if (calLines.length < 2 && dateLine) calLines.push(dateLine);
    const fields = {
      title: custom.title || save.title,
      body,
      source: save.sourceApp,
      date: dateLine,
      place: place?.name,
      action: save.actions?.find(a => a.type !== "source_view")?.label,
      progress: custom.progress || save.entities?.progress,
      goal: custom.goal || save.entities?.goal,
      line0: calLines[0] || "",
      line1: calLines[1] || ""
    };
    for (const node of el.querySelectorAll("[data-field]")) {
      node.textContent = fields[node.dataset.field] ?? "";
      node.title = node.textContent;
    }
    const title = el.querySelector('[data-field=title]');
    const label = (text, cls) => Object.assign(document.createElement("span"), cls ? { textContent: text, className: cls } : { textContent: text });

    if (base === "map") {
      if (type === "map") {
        title.textContent = custom.title || save.entities?.walkTime || save.title || "3 min";
      } else if (type === "map-open") {
        const target = custom.title || place?.name || save.title || "restaurant";
        const cta = label("Open in Maps ↗", "sp-map-open-cta");
        const sub = document.createElement("span");
        sub.className = "sp-map-open-sub";
        sub.innerHTML = SMALL_PIN_SVG;
        sub.append(label(target));
        title.replaceChildren(cta, sub);
      } else {
        const target = custom.title || place?.name || save.title || "BUS STOP";
        title.replaceChildren(label("TO", "sp-map-prefix"), label(target, "sp-map-dest"));
      }
    }

    if (base === "action") {
      const act = save.actions?.find(a => !["source_view", "open_source"].includes(a.type));
      const badge = el.querySelector('[data-role="badge"]');
      const copy = el.querySelector('[data-role="copy"]');
      const platform = custom.platform || save.sourceApp || custom.body || act?.label || "";
      badge.innerHTML = PLATFORM_SVGS[platformKey(platform)] || PLATFORM_SVGS.default;
      const line1Text = custom.title || act?.label || save.title || "Open in";
      const line2Text = custom.body || place?.name || save.sourceApp || "Camera";
      [line1Text, line2Text].forEach((value, idx) => {
        const line = document.createElement("div");
        line.className = idx === 1 ? "sp-action-line sp-action-line--main" : "sp-action-line";
        const track = document.createElement("span");
        track.className = "sp-action-track";
        track.append(label(value));
        line.append(track);
        copy.append(line);
        if (idx === 1) {
          requestAnimationFrame(() => {
            if (!el.isConnected) return;
            const updateMarquee = () => {
              const first = track.firstElementChild;
              if (!line.clientWidth || !first) return;
              const overflow = type === "action-long" || first.scrollWidth > line.clientWidth - 2;
              line.classList.toggle("is-masked", overflow);
              if (overflow && track.children.length === 1) {
                const clone = first.cloneNode(true);
                clone.setAttribute("aria-hidden", "true");
                track.append(clone);
              }
              track.classList.toggle("moving", overflow);
              track.style.setProperty("--duration", Math.max(4.5, (first.scrollWidth + 24) / 22) + "s");
              if (!overflow && track.children.length > 1) track.lastChild.remove();
            };
            const observer = new ResizeObserver(updateMarquee);
            observer.observe(line);
            updateMarquee();
          });
        }
      });
    }

    if (type === "content") {
      const members = contentStack(save, db);
      const track = el.querySelector('[data-role="track"]');
      const badge = el.querySelector('[data-role="badge"]');
      const dotsHost = el.querySelector('[data-role="dots"]');
      badge.innerHTML = PLATFORM_SVGS[platformKey(save.sourceApp)] || PLATFORM_SVGS.instagram;

      members.forEach((item, idx) => {
        const slide = document.createElement("div");
        slide.className = "sp-clover-slide";
        const path = item.assets?.pill?.image || item.image;
        if (path) {
          const img = document.createElement("img");
          img.src = window.SpotialCuration.resolveAssetUrl(path);
          img.alt = item.assets?.pill?.title || item.title || "";
          slide.append(img);
        }
        const caption = document.createElement("p");
        caption.className = "sp-clover-caption";
        caption.textContent = item.assets?.pill?.title || item.title || "";
        slide.append(caption);
        track.append(slide);

        if (members.length > 1) {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "sp-clover-dot";
          dot.setAttribute("aria-label", `${idx + 1} / ${members.length}`);
          dot.setAttribute("aria-current", String(idx === 0));
          dot.addEventListener("click", ev => {
            ev.stopPropagation();
            track.scrollTo({ left: idx * 174, behavior: "smooth" });
          });
          dotsHost.append(dot);
        }
      });

      bindHorizontalScroll(el, track, dotsHost, "sp-clover-dot", members.length, `${save.sourceApp || "Content"} 저장 스택 (${members.length}건) · 좌우 스크롤로 이동`);
    }

    if (type === "text") {
      const members = override?.stackItems?.length ? override.stackItems : textStack(save, db);
      const track = el.querySelector('[data-role="track"]');
      const dotsHost = el.querySelector('[data-role="dots"]');

      members.forEach((item, idx) => {
        const slide = document.createElement("div");
        slide.className = "sp-text-slide";
        const heading = document.createElement("p");
        heading.className = "sp-text-title";
        heading.textContent = item.assets?.pill?.title || item.title || "Saved article";
        const excerpt = document.createElement("p");
        excerpt.className = "sp-text-body";
        excerpt.textContent = item.assets?.pill?.body || item.quote || item.body || "";
        slide.append(heading, excerpt);
        track.append(slide);

        if (members.length > 1) {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "sp-text-dot";
          dot.setAttribute("aria-label", `${idx + 1} / ${members.length}`);
          dot.setAttribute("aria-current", String(idx === 0));
          dot.addEventListener("click", ev => {
            ev.stopPropagation();
            track.scrollTo({ left: idx * 174, behavior: "smooth" });
          });
          dotsHost.append(dot);
        }
      });

      bindHorizontalScroll(el, track, dotsHost, "sp-text-dot", members.length, `아티클·텍스트 스택 (${members.length}건) · 좌우 스크롤로 이동`);
    }
    return el;
  }
  function textStack(save, db) {
    const isTextItem = s => s && (s.kind === "link" || s.kind === "article" || (s.body && s.body.length >= 60) || s.assets?.pill?.type === "text");
    const peers = (db?.saves || []).filter(s => s.id !== save.id && isTextItem(s) && s.sourceApp === save.sourceApp).slice(0, 2);
    return [save, ...peers];
  }
  function contentStack(save,db){
    const rows=[...db.saves.filter(s=>s.id!==save.id),save].sort((a,b)=>Date.parse(a.savedAt)-Date.parse(b.savedAt));
    const index=rows.indexOf(save);
    const adjacent=(a,b)=>a && b && a.sourceApp===save.sourceApp && b.sourceApp===save.sourceApp &&
      [a,b].every(s=>(s.assets?.pill?.type || (["photo","video","post","link","screenshot","product"].includes(s.kind)?"content":""))==="content") &&
      Date.parse(b.savedAt)-Date.parse(a.savedAt)<=15*60000;
    let first=index,last=index;
    while(adjacent(rows[first-1],rows[first]))first--;
    while(adjacent(rows[last],rows[last+1]))last++;
    return rows.slice(first,last+1);
  }
  window.StudioCatalog = { pill, chunk, defaults, contentStack, textStack, preview, load, renderChunk, recordForDevice };
})();
