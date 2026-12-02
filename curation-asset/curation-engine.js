(() => {
  const DEFAULT_DB_URL = "full-app/src/data/olivia.json";
  const IMAGE_BASE = "full-app/public/";

  const PALETTE_CYCLE = ["color-a", "color-b", "color-c"];
  const THEME_TO_PALETTE = {
    "#E3361C": "color-b",
    "#3CA4CA": "color-c",
    "#0011FF": "cobalt",
    "#F08FA8": "color-a",
    "#F2A93B": "amber-sun",
    "#8A7CFF": "ultraviolet"
  };

  // 4개 출발 스크린별 0ms 기본 프리셋 (1위 메인 + 연관 보조 2장 = 최대 3장)
  const ENTRY_PRESET_ORDER = {
    maps: ["sp_bondi", "sp_eat", "sp_harbour"],
    instagram: ["sp_quay", "sp_harbour", "sp_bondi"],
    shopping: ["sp_kit", "sp_prep", "sp_bondi"],
    messages: ["sp_jordan", "sp_eat", "sp_bondi"]
  };

  const DEFAULT_SYSTEM_PROMPT = [
    "You are Spotial's contextual curation engine for Olivia's Sydney trip saved-info DB.",
    "Given the current entry context, accumulated user utterances (voice/typing), and Olivia's compact DB of saved items:",
    "1) Group ONLY valid existing saveIds from the DB into 1 to 3 distinct Spotlight bundles, sorted by relevanceScore (highest first).",
    "2) NEVER invent saveIds, places, times, or URLs. Use only facts present in the selected saves.",
    "3) Put the most directly relevant saveIds for the latest user utterance first in highlightSaveIds (used to prioritize Feed Card Pills).",
    "4) Generate concise, natural UI copy per bundle: titleFeed (2 short lines with \\n, <= 24 chars), titleSummary (1 line), summaryCopy (2 short lines with \\n using [[!accentChip]] and [[chip]] inline highlights tailored to this bundle), contextChips (place, time, source, intent), contextText (a rich 3-line narrative separated by \\n: Line 1 = what Olivia was doing / where she is right now; Line 2 = why these saves were grouped together for one clear purpose; Line 3 = how it helps right now and what to look at first, plus 2-3 exact highlight phrases)."
  ].join("\n");

  // Spotlight별 맞춤 2줄 카드 요약(인라인 칩 포함) & 3줄 맥락전달 서사 프리셋
  const SPOTLIGHT_NARRATIVES = {
    sp_bondi: {
      summaryCopy: "Along [[!Bondi Coast]]. [[4 spots]] ready.\nStart with [[Coastal Walk]] before noon.",
      speech: "You were checking the route toward Bondi.\nWe grouped your walk guide, ocean pool, and brunch stops into one coastal day.\nStart with Mia’s early-walk tip before the headland gets crowded.",
      highlights: ["toward Bondi", "one coastal day", "Mia’s early-walk tip"]
    },
    sp_eat: {
      summaryCopy: "Near [[!Surry Hills]]. [[Open late]] tonight.\n[[Margherita]] is Jordan’s top pick.",
      speech: "You’re around Crown St looking for dinner right now.\nYour friends’ pizza notes, menus, and local food picks are bundled for tonight.\nCheck Jordan’s Margherita recommendation first while kitchens are still open.",
      highlights: ["looking for dinner", "bundled for tonight", "Jordan’s Margherita"]
    },
    sp_harbour: {
      summaryCopy: "By [[!Sydney Harbour]]. [[Golden hour]] view.\nCatch [[ferry & lookout]] in one loop.",
      speech: "You’re mapping out the harbourfront for this afternoon.\nWe pulled your ferry timings, sunset viewpoints, and photo spots into one route.\nLook at the lookout angle first so you arrive right before golden hour.",
      highlights: ["harbourfront", "ferry timings", "before golden hour"]
    },
    sp_quay: {
      summaryCopy: "At [[!Circular Quay]]. [[Culture & drinks]] set.\nCheck [[gallery hours]] before sunset.",
      speech: "You were browsing Circular Quay reels and gallery posts.\nThis bundle pairs your exhibition saves with nearby dining so the evening flows smoothly.\nDouble-check the gallery closing time first before locking in your table.",
      highlights: ["Circular Quay", "exhibition saves", "gallery closing time"]
    },
    sp_kit: {
      summaryCopy: "Packing for [[!Sydney]]. [[Gear list]] ready.\nCompare [[film & essentials]] before checkout.",
      speech: "You were comparing travel gear and camera essentials.\nWe gathered your saved product links, packing notes, and store picks in one checklist.\nFocus on the camera film and adapter items you still need to pick up today.",
      highlights: ["travel gear", "one checklist", "camera film and adapter"]
    },
    sp_prep: {
      summaryCopy: "Before [[!Departure]]. [[Flight & hotel]] synced.\nCheck [[check-in time]] and transit pass.",
      speech: "You’re getting everything in order for your Sydney stay.\nYour flight details, hotel booking, and arrival reminders are grouped for quick access.\nConfirm your hotel check-in window and airport transfer note first.",
      highlights: ["Sydney stay", "flight details", "hotel check-in window"]
    },
    sp_jordan: {
      summaryCopy: "From [[!Jordan’s texts]]. [[Local picks]] saved.\nTry [[Crown St spots]] while nearby.",
      speech: "You were catching up on Jordan’s local recommendations in Messages.\nAll the spots, dishes, and neighborhood tips he sent are pulled together here.\nStart with the Crown St dinner spot he flagged as a must-visit.",
      highlights: ["Jordan’s local", "tips he sent", "Crown St dinner spot"]
    }
  };

  const KIND_TO_WIDGET = {
    message: "note",
    memo: "note",
    voice: "note",
    place: "map",
    link: "article",
    video: "video",
    post: "video",
    photo: "image",
    screenshot: "image",
    product: "circle",
    ticket: "image"
  };



  function resolveAssetUrl(path) {
    if (!path || typeof path !== "string") return "";
    if (/^(https?:|data:|blob:|\/)/i.test(path)) return path;
    const clean = path.replace(/^\.\//, "");
    if (clean.startsWith("full-app/")) return clean;
    return IMAGE_BASE + clean;
  }

  function hasChecklistItems(save) {
    const body = String(save.body || "");
    return /(?:^|\n)\s*(?:[-•☐☑\[\]]|\d+\.)\s+\S/.test(body) || save.kind === "todo";
  }

  function hasScheduleFact(save) {
    const text = `${save.title || ""} ${save.body || ""} ${save.quote || ""}`;
    return /\b\d{1,2}:\d{2}\b|\b(?:before|after|until|till)\s+\d{1,2}\b|\b(?:am|pm)\b/i.test(text);
  }

  // full-app/src/detail/compose.ts의 widgetFor 규칙과 1:1 동기화
  function widgetForSave(save) {
    if (!save) return "note";
    const catalog = window.StudioCatalog;
    if (catalog && Object.hasOwn(catalog.chunk, save.assets?.chunk?.type)) return save.assets.chunk.type;
    if (catalog?.defaults.has(save.id)) return catalog.defaults.get(save.id);
    if (save.kind === "memo" && String(save.body || "").includes("\n")) return "memo";
    if (save.kind === "screenshot" && save.quote) return "article";
    if (hasChecklistItems(save) || hasScheduleFact(save)) return "shadowing";
    return KIND_TO_WIDGET[save.kind] || "note";
  }

  function trimText(str, max = 52) {
    const s = String(str || "").replace(/\s+/g, " ").trim();
    if (!s) return "";
    return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
  }

  // DB 항목(Save) 1건 → 사전 세팅된 Feed Pill & Full Chunk 에셋 파생
  function deriveSaveAssets(save, db) {
    const placesById = db._placesById || new Map();
    const place = save.placeId ? placesById.get(save.placeId) : null;
    const action = (save.actions || []).find((a) => a && a.type !== "source_view") || null;
    const chunkType = widgetForSave(save);
    const imageUrl = resolveAssetUrl(save.image);

    let pillKind = "note";
    if (save.kind === "place") pillKind = save.entities?.walkTime ? "map" : save.title.length > 16 ? "map-destination-max" : "map-destination";
    else if (hasChecklistItems(save) || hasScheduleFact(save)) pillKind = "calendar";
    else if (["product","photo","video","post","link","screenshot"].includes(save.kind)) pillKind = "content";
    else if (action && !["open_source","source_view"].includes(action.type) && !save.quote) pillKind = "action";
    if(pillKind==="note" && (save.quote || save.body || "").length>45) pillKind="note-long";
    if (Object.hasOwn(window.StudioCatalog?.pill || {}, save.assets?.pill?.type)) pillKind = save.assets.pill.type;

    const shortLabel = trimText(
      save.title || place?.name || save.sourceApp || save.id,
      26
    );
    const shortSub = trimText(
      place?.area
        ? `${place.name} · ${place.area}`
        : action?.label || save.quote || save.body || save.sourceApp || "",
      44
    );

    return {
      saveId: save.id,
      chunkType,
      imageUrl,
      pill: {
        kind: pillKind,
        badge: save.sourceApp || save.kind || "Saved",
        label: save.assets?.pill?.title || shortLabel,
        sub: save.assets?.pill?.body || shortSub,
        quote: trimText(save.quote || save.body || "", 68),
        actionLabel: action?.label || "",
        placeName: place?.name || "",
        placeArea: place?.area || "",
        saveId: save.id,
        imageUrl: resolveAssetUrl(save.assets?.pill?.image || save.image)
      }
    };
  }

  function indexDatabase(raw) {
    const db = structuredClone(raw);
    db.saves = Array.isArray(db.saves) ? db.saves : [];
    db.places = Array.isArray(db.places) ? db.places : [];
    db.people = Array.isArray(db.people) ? db.people : [];
    db.spotlights = Array.isArray(db.spotlights) ? db.spotlights : [];
    db.entryContexts = db.entryContexts || {};

    db._savesById = new Map(db.saves.map((s) => [s.id, s]));
    db._placesById = new Map(db.places.map((p) => [p.id, p]));
    db._peopleById = new Map(db.people.map((p) => [p.id, p]));
    db._spotlightsById = new Map(db.spotlights.map(sp => [sp.id, {...sp,saveIds:[...sp.saveIds]}]));
    for (const save of db.saves) {
      const group = db._spotlightsById.get(save.studioGroup);
      if (group && !group.saveIds.includes(save.id)) group.saveIds.push(save.id);
    }
    db._assetsById = new Map(db.saves.map((s) => [s.id, deriveSaveAssets(s, db)]));
    return db;
  }

  async function loadDatabase(url = DEFAULT_DB_URL) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`DB load failed (${res.status}): ${url}`);
    const raw = await res.json();
    return indexDatabase(raw);
  }

  // DB 참조 무결성 + 필드 누락 + 스포트라이트 연결 상태 검사
  function auditDatabase(db) {
    const seen = new Set();
    const usedInSpotlights = new Set();
    for (const sp of db._spotlightsById.values()) {
      for (const id of sp.saveIds || []) usedInSpotlights.add(id);
    }

    const items = db.saves.map((save) => {
      const issues = [];
      const warnings = [];
      if (seen.has(save.id)) issues.push("중복 saveId");
      seen.add(save.id);

      if (!save.title || !String(save.title).trim()) issues.push("title 누락");
      if (!save.sourceApp) issues.push("sourceApp 누락");
      if (!save.kind) issues.push("kind 누락");
      if (!save.body && !save.quote) warnings.push("body/quote 모두 비어 있음");
      if (save.placeId && !db._placesById.has(save.placeId)) issues.push(`잘못된 placeId (${save.placeId})`);
      if (save.savedAtPlaceId && !db._placesById.has(save.savedAtPlaceId)) issues.push(`잘못된 savedAtPlaceId (${save.savedAtPlaceId})`);

      if (!usedInSpotlights.has(save.id)) warnings.push("기본 Spotlight 미포함 (자유 발화 후보)");

      const derived = db._assetsById.get(save.id) || deriveSaveAssets(save, db);
      return {
        save,
        derived,
        issues,
        warnings,
        imageStatus: save.image ? "pending" : "none",
        usedInSpotlights: usedInSpotlights.has(save.id)
      };
    });

    // Spotlight 참조 무결성
    const spotlightErrors = [];
    for (const sp of db.spotlights) {
      for (const sid of sp.saveIds || []) {
        if (!db._savesById.has(sid)) spotlightErrors.push(`${sp.id}: 존재하지 않는 ${sid}`);
      }
      if (sp.heroSaveId && !db._savesById.has(sp.heroSaveId)) {
        spotlightErrors.push(`${sp.id}: 존재하지 않는 heroSaveId ${sp.heroSaveId}`);
      }
    }

    return {
      total: items.length,
      errorCount: items.filter((it) => it.issues.length > 0).length + spotlightErrors.length,
      warningCount: items.filter((it) => it.warnings.length > 0).length,
      spotlightErrors,
      items
    };
  }

  function probeImage(url) {
    return new Promise((resolve) => {
      if (!url) return resolve("none");
      const img = new Image();
      const timer = window.setTimeout(() => resolve("broken"), 4500);
      img.onload = () => {
        window.clearTimeout(timer);
        resolve("ok");
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        resolve("broken");
      };
      img.src = url;
    });
  }

  async function verifyAuditImages(audit) {
    await Promise.all(
      audit.items.map(async (item) => {
        if (!item.derived.imageUrl) {
          item.imageStatus = "none";
          return;
        }
        const status = await probeImage(item.derived.imageUrl);
        item.imageStatus = status;
        if (status === "broken") {
          item.issues.push(`이미지 로드 실패 (${item.save.image})`);
        }
      })
    );
    audit.errorCount = audit.items.filter((it) => it.issues.length > 0).length + audit.spotlightErrors.length;
    audit.brokenImageCount = audit.items.filter((it) => it.imageStatus === "broken").length;
    return audit;
  }

  // saveId 목록에서 Full 청크 미리보기 구성
  function buildFullChunks(bundleId, saveIds, db) {
    const saves = saveIds.map((id) => db._savesById.get(id)).filter(Boolean);
    return saves.map(s => ({id:`${bundleId}:${s.id}`,type:widgetForSave(s),saveIds:[s.id]}));
  }

  // DB Save 목록 + API 생성 텍스트를 합쳐 Feed·Context·Full 통합 번들로 하이드레이션
  function hydrateBundle(rawBundle, idx, db, entryKey) {
    const validIds = [];
    const seen = new Set();
    for (const id of rawBundle.saveIds || []) {
      if (db._savesById.has(id) && !seen.has(id)) {
        seen.add(id);
        validIds.push(id);
      }
    }
    if (!validIds.length) return null;

    // highlightSaveIds 우선순위 적용 (카드 Pill & 대표 이미지 전면 배치)
    const highlightIds = (rawBundle.highlightSaveIds || []).filter((id) => seen.has(id));
    const orderedIds = [...highlightIds, ...validIds.filter((id) => !highlightIds.includes(id))];
    const orderedSaves = orderedIds.map((id) => db._savesById.get(id)).filter(Boolean);
    const orderedAssets = orderedIds.map((id) => db._assetsById.get(id)).filter(Boolean);

    const heroSave =
      (rawBundle.heroSaveId && db._savesById.get(rawBundle.heroSaveId)) ||
      orderedSaves.find((s) => s.image) ||
      orderedSaves[0];

    const entryCtx = db.entryContexts?.[entryKey] || db.entryContexts?.maps || {};
    const theme = rawBundle.theme || "#E3361C";
    const paletteId = rawBundle.paletteId || THEME_TO_PALETTE[theme] || PALETTE_CYCLE[idx % PALETTE_CYCLE.length];

    // 출처 앱 상위 2종 추출
    const uniqueSources = [...new Set(orderedSaves.map((s) => s.sourceApp).filter(Boolean))];
    const source1 = rawBundle.card?.source1 || uniqueSources[0] || entryCtx.context?.from || "Messages";
    const source2 = rawBundle.card?.source2 || uniqueSources[1] || "Map";
    const intent = rawBundle.card?.intent || rawBundle.intents?.[0] || entryCtx.context?.for?.[0] || "Plan";

    const placeObj = orderedSaves.map(s => db._placesById.get(s.targetPlaceIds?.[0] || s.placeId)).find(Boolean);

    // Hybrid Action Pill: Gemini 생성형 CTA 우선 → 정해진 맥락별 행동 베리에이션 프리셋(8종) Fallback
    const deriveContextualAction = () => {
      const anchorSave = orderedSaves[0];
      if (!anchorSave) return null;
      const gen = rawBundle.card?.actionPill;
      if (gen && gen.verb && gen.target) {
        const target = String(gen.target).trim();
        const verb = String(gen.verb).trim();
        const platform = String(gen.platform || anchorSave.sourceApp || "Chrome").trim();
        return {
          saveId: anchorSave.id,
          kind: target.length > 13 ? "action-long" : "action",
          label: verb,
          sub: target,
          override: { title: verb, body: target, platform }
        };
      }
      const srcs = orderedSaves.map(s => String(s.sourceApp || "").toLowerCase());
      const combinedText = `${rawBundle.title || ""} ${intent} ${orderedSaves.map(s => s.title).join(" ")}`.toLowerCase();
      const instaSave = orderedSaves.find(s => /insta/i.test(s.sourceApp || ""));
      const spotifySave = orderedSaves.find(s => /spotify|music/i.test(s.sourceApp || ""));
      const ytSave = orderedSaves.find(s => /youtube/i.test(s.sourceApp || ""));
      const pinSave = orderedSaves.find(s => /pinterest/i.test(s.sourceApp || ""));
      const msgSave = orderedSaves.find(s => /message|imessage|sms/i.test(s.sourceApp || "") || s.kind === "message");
      const notionSave = orderedSaves.find(s => /notion/i.test(s.sourceApp || ""));
      const reminderSave = orderedSaves.find(s => /reminder/i.test(s.sourceApp || ""));
      const noteSave = orderedSaves.find(s => /note/i.test(s.sourceApp || "") || s.kind === "memo");
      const voiceSave = orderedSaves.find(s => /voice|audio/i.test(s.sourceApp || "") || s.kind === "voice");
      const shopSave = orderedSaves.find(s => /shop|store|amazon/i.test(s.sourceApp || "") || s.kind === "product");
      const discordSave = orderedSaves.find(s => /discord/i.test(s.sourceApp || ""));
      const mapSave = orderedSaves.find(s => /map/i.test(s.sourceApp || "") || s.kind === "place");
      const webSave = orderedSaves.find(s => s.kind === "link" || /safari|chrome/i.test(s.sourceApp || ""));
      let verb, target, platform, refSave = anchorSave;

      if (shopSave || /buy|shop|gear|kit|pack|shoe|camera film|price/i.test(combinedText)) {
        verb = "Compare in";
        target = trimText((shopSave || anchorSave).title, 22);
        platform = "Shopping";
        refSave = shopSave || anchorSave;
      } else if (reminderSave) {
        verb = "Check off in";
        target = trimText(reminderSave.title, 22);
        platform = "Reminders";
        refSave = reminderSave;
      } else if (notionSave) {
        verb = "Review in";
        target = trimText(notionSave.title, 22);
        platform = "Notion";
        refSave = notionSave;
      } else if (voiceSave) {
        verb = "Replay in";
        target = trimText(voiceSave.title, 22);
        platform = "Voice Memos";
        refSave = voiceSave;
      } else if (spotifySave) {
        verb = "Listen on";
        target = trimText(spotifySave.title, 24);
        platform = "Spotify";
        refSave = spotifySave;
      } else if (ytSave) {
        verb = "Watch on";
        target = trimText(ytSave.title, 24);
        platform = "YouTube";
        refSave = ytSave;
      } else if (pinSave) {
        verb = "Explore on";
        target = trimText(pinSave.title, 24);
        platform = "Pinterest";
        refSave = pinSave;
      } else if (discordSave) {
        verb = "Check in";
        target = trimText(discordSave.title, 22);
        platform = "Discord";
        refSave = discordSave;
      } else if (msgSave && /jordan|mia|friend|reply|text|message|eat|dinner|pizza/i.test(combinedText)) {
        const sender = msgSave.title.includes("'s") ? msgSave.title.split("'s")[0] : "Messages";
        verb = "Reply to";
        target = `${sender} in Messages`;
        platform = "Messages";
        refSave = msgSave;
      } else if (/flight|hotel|book|ticket|reserv|check-in|schedule/i.test(combinedText)) {
        verb = "Confirm in";
        target = placeObj?.name || trimText((webSave || anchorSave).title, 22);
        platform = "Calendar";
        refSave = webSave || anchorSave;
      } else if (instaSave && /eat|dine|coffee|cafe|drink|food|brew|restaurant|quay|gallery/i.test(combinedText)) {
        verb = "Send a DM to";
        target = placeObj?.name || trimText(instaSave.title, 24);
        platform = "Instagram";
        refSave = instaSave;
      } else if (mapSave || placeObj) {
        verb = "Navigate to";
        target = placeObj?.name || trimText((mapSave || anchorSave).title, 22);
        platform = "Maps";
        refSave = mapSave || anchorSave;
      } else if (noteSave) {
        verb = "Open note";
        target = trimText(noteSave.title, 22);
        platform = "Notes";
        refSave = noteSave;
      } else if (/photo|view|beach|sunset|walk|lookout|bondi/i.test(combinedText)) {
        verb = "Frame it in";
        target = "Camera";
        platform = "Camera";
      } else if (srcs.some(s => s.includes("insta"))) {
        verb = "Send a DM to";
        target = trimText((instaSave || anchorSave).title, 24);
        platform = "Instagram";
        refSave = instaSave || anchorSave;
      } else {
        verb = "Continue in";
        target = anchorSave.sourceApp || "Chrome";
        platform = anchorSave.sourceApp || "Chrome";
      }
      return {
        saveId: refSave.id,
        kind: target.length > 13 ? "action-long" : "action",
        label: verb,
        sub: target,
        override: { title: verb, body: target, platform }
      };
    };

    // 핵심 Pill 후보: 2열×3행(총 6칸) 영역을 2×2(Content·Text=2칸)와 2×1(Map/Note/Calendar/Action=1칸) 조합으로 빈칸 없이 채움
    const included = new Set();
    const dedupedPills = [];
    for (const a of orderedAssets) {
      if (included.has(a.saveId)) continue;
      const saveObj = db._savesById.get(a.saveId);
      let pillItem = a.pill;
      // 웹 아티클이나 긴 텍스트 저장물(이미지 없거나 link/article)은 2×2 Text · Stack으로 승격
      if (saveObj && !saveObj.assets?.pill?.type && (saveObj.kind === "link" || saveObj.kind === "article" || (!saveObj.image && (saveObj.body || "").length >= 75))) {
        pillItem = { saveId: saveObj.id, kind: "text", label: saveObj.title, sub: saveObj.body || "" };
      }
      if (pillItem.kind === "content" && window.StudioCatalog?.contentStack) {
        window.StudioCatalog.contentStack(saveObj, db).forEach(s => included.add(s.id));
      } else if (pillItem.kind === "text" && window.StudioCatalog?.textStack) {
        window.StudioCatalog.textStack(saveObj, db).forEach(s => included.add(s.id));
      } else {
        included.add(a.saveId);
      }
      dedupedPills.push(pillItem);
    }

    const isLarge = p => p.kind === "content" || p.kind === "text";
    // 2×2 다양성 확보: Content와 Text가 모두 있으면 각 1개씩 우선 조합
    const contentPills = dedupedPills.filter(p => p.kind === "content");
    const textPills = dedupedPills.filter(p => p.kind === "text");
    const largeCandidates = [];
    if (textPills[0]) largeCandidates.push(textPills[0]);
    if (contentPills[0]) largeCandidates.push(contentPills[0]);
    for (const p of [...contentPills.slice(1), ...textPills.slice(1)]) {
      if (largeCandidates.length < 2) largeCandidates.push(p);
    }

    const smallCandidates = dedupedPills.filter(p => !isLarge(p));
    // Hybrid Action Pill이 아직 없으면 최우선으로 1개 제안 삽입
    if (!smallCandidates.some(p => p.kind === "action" || p.kind === "action-long")) {
      const ctxAct = deriveContextualAction();
      if (ctxAct) smallCandidates.unshift(ctxAct);
    }

    const usedKey = new Set(smallCandidates.map(p => `${p.saveId}:${p.kind}`));
    const pushDerived = (save, kind, label, sub, override) => {
      if (!save || usedKey.has(`${save.id}:${kind}`)) return;
      usedKey.add(`${save.id}:${kind}`);
      smallCandidates.push({ saveId: save.id, kind, label: label || save.title, sub: sub || save.sourceApp || "", ...(override ? { override } : {}) });
    };

    const targetLargeCount = Math.min(2, largeCandidates.length);
    const neededSmall = 6 - targetLargeCount * 2;
    if (smallCandidates.length < neededSmall) {
      const placeSave = orderedSaves.find(s => s.targetPlaceIds?.length || s.savedAtPlaceId);
      if (placeSave && !smallCandidates.some(p => p.kind === "map-open")) {
        const pObj = db._placesById.get(placeSave.targetPlaceIds?.[0] || placeSave.savedAtPlaceId);
        pushDerived(placeSave, "map-open", pObj?.name || placeSave.title, "Open in Maps");
      }
      if (placeSave && !smallCandidates.some(p => p.kind === "map" || p.kind === "map-destination")) {
        const pObj = db._placesById.get(placeSave.targetPlaceIds?.[0] || placeSave.savedAtPlaceId);
        pushDerived(placeSave, placeSave.entities?.walkTime ? "map" : "map-destination", placeSave.entities?.walkTime || pObj?.name || placeSave.title, pObj?.area || "");
      }
      for (const s of orderedSaves) {
        if (smallCandidates.length >= neededSmall) break;
        const txt = s.quote || s.body || "";
        if (txt) pushDerived(s, txt.length > 46 ? "note-long" : "note", "Your note", txt);
      }
      for (const s of orderedSaves) {
        if (smallCandidates.length >= neededSmall) break;
        pushDerived(s, "action", "Continue in", s.sourceApp || "Chrome", { title: "Continue in", body: s.sourceApp || "Chrome", platform: s.sourceApp || "Chrome" });
      }
    }

    const finalLarge = largeCandidates.slice(0, targetLargeCount);
    const finalSmall = smallCandidates.slice(0, 6 - finalLarge.length * 2);
    const pills = [...finalSmall, ...finalLarge];
    const textFor = kind => orderedSaves.find(s => db._assetsById.get(s.id)?.pill.kind === kind)?.assets?.pill;
    const noteSave = orderedSaves.find((s) => s.quote || s.kind === "message" || s.kind === "memo") || orderedSaves[0];
    const actionSave = orderedSaves.find((s) => (s.actions || []).some((a) => a.type !== "source_view"));
    const primaryAction = actionSave?.actions?.find((a) => a.type !== "source_view");

    // 대표 이미지 추출 (전체 이미지 보유 개수에 따라 1/2/3/4/5+ 레이아웃 결정)
    const allMediaSaves = orderedSaves.filter((s) => s.image);
    const mediaSaves = allMediaSaves.slice(0, 4);
    const mediaLabels = mediaSaves.map((s) => trimText(s.title, 14));
    const mediaImages = mediaSaves.map((s) => resolveAssetUrl(s.image));
    const mediaTotalCount = allMediaSaves.length;

    const titleSummary = rawBundle.card?.titleSummary || rawBundle.title || "Curated Spotlight";
    const titleFeed = rawBundle.card?.titleFeed || formatTwoLineTitle(titleSummary);
    const summaryText =
      rawBundle.card?.summary ||
      trimText(noteSave?.quote || noteSave?.body || `${orderedSaves.length} saved items ready for this moment.`, 92);

    const ctxChips = {
      place: rawBundle.context?.chips?.place || placeObj?.area || entryCtx.context?.at || "Surry Hills",
      time: rawBundle.context?.chips?.time || entryCtx.context?.time || "21:40",
      source: rawBundle.context?.chips?.source || source1,
      intent: rawBundle.context?.chips?.intent || intent
    };

    const spotlightPreset = SPOTLIGHT_NARRATIVES[rawBundle.spotlightId] || SPOTLIGHT_NARRATIVES[rawBundle.id] || null;
    const topSaveTitle = trimText(orderedSaves[0]?.title || titleSummary, 20);
    const dynamicSummaryCopy =
      rawBundle.card?.summaryCopy ||
      spotlightPreset?.summaryCopy ||
      `Around [[!${trimText(ctxChips.place, 16)}]]. [[${orderedSaves.length} saves]] ready.\nStart with [[${topSaveTitle}]] from ${source1}.`;

    const dynamicSpeech =
      rawBundle.context?.text?.speech ||
      spotlightPreset?.speech ||
      `You were exploring ${ctxChips.source} around ${ctxChips.place}.\nWe grouped ${orderedSaves.length} related saves for ${titleSummary} into one focused bundle.\nStart with ${topSaveTitle} first so everything you need is right at hand.`;

    const ctxText = {
      caption: rawBundle.context?.text?.caption || "Spotial Suggest",
      speech: dynamicSpeech,
      highlights:
        Array.isArray(rawBundle.context?.text?.highlights) && rawBundle.context.text.highlights.length
          ? rawBundle.context.text.highlights
          : (spotlightPreset?.highlights || [ctxChips.place, titleSummary, topSaveTitle])
    };

    const bundleId = rawBundle.id || `bundle_${idx + 1}`;
    const chunks = buildFullChunks(bundleId, orderedIds, db);

    return {
      id: bundleId,
      spotlightId: rawBundle.spotlightId || bundleId,
      relevanceScore: typeof rawBundle.relevanceScore === "number" ? rawBundle.relevanceScore : Number((0.96 - idx * 0.12).toFixed(2)),
      reason: rawBundle.reason || "Matched to current entry context",
      paletteId,
      theme,
      context: {
        chips: ctxChips,
        text: ctxText
      },
      card: {
        titleFeed,
        titleSummary,
        summary: summaryText,
        summaryCopy: dynamicSummaryCopy,
        source1,
        source2,
        intent,
        media0: mediaLabels[0] || pills[0]?.label || "Highlight",
        media1: mediaLabels[1] || pills[1]?.label || "Saved",
        media2: mediaLabels[2] || pills[2]?.label || "Reference",
        media3Feed: placeObj ? "Map" : (mediaLabels[3] || "View"),
        media3Summary: placeObj ? "Map" : (mediaLabels[3] || "View"),
        mediaImages,
        mediaTotalCount,
        distance: rawBundle.card?.distance || (placeObj?.area ? placeObj.area : "Nearby"),
        placeName: textFor("map")?.title || rawBundle.card?.placeName || placeObj?.name || pills[0]?.label || titleSummary,
        address: rawBundle.card?.address || (placeObj?.area ? `• ${placeObj.area}` : `• ${orderedSaves.length} saves`),
        hours: rawBundle.card?.hours || (hasScheduleFact(noteSave) ? "Open" : "Today"),
        checkLine2: textFor("calendar")?.body || rawBundle.card?.checkLine2 || `• ${pills[1]?.label || pills[0]?.sub || "Ready to open"}`,
        noteLabel: textFor("note")?.title || rawBundle.card?.noteLabel || `${noteSave?.sourceApp || "Saved"} · Key note`,
        noteQuote: textFor("note")?.body || rawBundle.card?.noteQuote || `“${trimText(noteSave?.quote || noteSave?.body || summaryText, 58)}”`,
        actionLabel: textFor("action")?.title || rawBundle.card?.actionLabel || (primaryAction ? `${primaryAction.label} ↗` : "Open Spotlight ↗"),
        photoLabel: textFor("content")?.title || rawBundle.card?.photoLabel || trimText(heroSave?.title || "Saved photo", 18),
        pills
      },
      full: {
        id: bundleId,
        title: titleSummary,
        intents: [intent],
        theme,
        heroSaveId: heroSave?.id || orderedIds[0],
        saveIds: orderedIds,
        highlightSaveIds: highlightIds.length ? highlightIds : orderedIds.slice(0, 3),
        chunks
      }
    };
  }

  function formatTwoLineTitle(title) {
    const clean = String(title || "").trim();
    if (clean.includes("\n") || clean.length <= 13) return clean;
    const words = clean.split(/\s+/);
    if (words.length < 2) return clean;
    const mid = Math.ceil(words.length / 2);
    return `${words.slice(0, mid).join(" ")}\n${words.slice(mid).join(" ")}`;
  }

  // 4개 출발 스크린용 0ms 정적 프리셋 생성 (API 연산 0회)
  function getEntryPresetBundles(entryKey, db) {
    const key = ENTRY_PRESET_ORDER[entryKey] ? entryKey : "maps";
    const entryCtx = db.entryContexts?.[key] || {};
    const order = ENTRY_PRESET_ORDER[key];
    const bundles = [];

    order.slice(0, 3).forEach((spId, idx) => {
      const sp = db._spotlightsById.get(spId);
      if (!sp) return;
      const isPrimary = idx === 0;
      const narrative = SPOTLIGHT_NARRATIVES[sp.id];
      const bundle = hydrateBundle(
        {
          id: sp.id,
          spotlightId: sp.id,
          title: sp.title,
          intents: sp.intents,
          theme: sp.theme,
          heroSaveId: sp.heroSaveId,
          saveIds: sp.saveIds,
          highlightSaveIds: sp.saveIds.slice(0, 3),
          relevanceScore: Number((0.98 - idx * 0.11).toFixed(2)),
          reason: isPrimary
            ? `[0ms 프리셋] ${key} 출발 화면(${entryCtx.context?.from || key}) 대표 스포트라이트`
            : `[0ms 프리셋] 연관 보조 스포트라이트 #${idx + 1}`,
          context: {
            chips: {
              place: entryCtx.context?.at || "Surry Hills",
              time: entryCtx.context?.time || "21:40",
              source: isPrimary ? (entryCtx.context?.from || "Maps") : undefined,
              intent: sp.intents?.[0] || entryCtx.context?.for?.[0] || "Plan"
            },
            text: {
              caption: "Spotial Suggest",
              speech: narrative?.speech || (isPrimary && entryCtx.cardSummary ? entryCtx.cardSummary : undefined),
              highlights: narrative?.highlights || (isPrimary && entryCtx.cardHeadline ? [entryCtx.cardHeadline] : [sp.title])
            }
          },
          card: {
            titleSummary: sp.title,
            summary: isPrimary && entryCtx.cardSummary ? entryCtx.cardSummary : undefined,
            summaryCopy: narrative?.summaryCopy
          }
        },
        idx,
        db,
        key
      );
      if (bundle) bundles.push(bundle);
    });

    return bundles;
  }

  // API에 넘길 초경량 DB 인덱스 (토큰·연산 최소화)
  function buildCompactDbIndex(db) {
    return db.saves.map((s) => {
      const place = db._placesById.get(s.targetPlaceIds?.[0] || s.savedAtPlaceId);
      const asset = db._assetsById.get(s.id);
      return {
        id: s.id,
        kind: s.kind,
        pill: asset?.pill.kind,
        savedAt: s.savedAt,
        chunk: asset?.chunkType || widgetForSave(s),
        sourceApp: s.sourceApp,
        place: place ? `${place.name} (${place.area})` : null,
        title: s.title,
        excerpt: trimText(s.quote || s.body || "", 110),
        tags: s.tags || [],
        hasImage: Boolean(s.image),
        action: (s.actions || []).find((a) => a.type !== "source_view")?.label || null
      };
    });
  }

  // 오프라인 / 네트워크 장애 / 로컬 테스트용 결정적 로컬 폴백 큐레이터
  function curateLocally({ entryKey, history = [], db }) {
    const started = performance.now();
    const queryText = history.join(" ").trim().toLowerCase();
    if (!queryText) {
      return {
        usedMode: "preset",
        latencyMs: Math.round(performance.now() - started),
        bundles: getEntryPresetBundles(entryKey, db),
        trace: "초기 출발 프리셋 (API 호출 없음)"
      };
    }

    // 한국어/영어 핵심 키워드 확장 매핑
    const SYNONYMS = [
      [["피자", "pizza", "논나", "nonna", "저녁", "먹", "식당", "맛집", "eat", "food", "조던", "jordan", "커피", "coffee"], ["pizza", "nonna", "jordan", "coffee", "crown", "eat", "food", "margherita", "cafe"]],
      [["본다이", "bondi", "바다", "해변", "beach", "산책", "walk", "내일", "tomorrow", "아침", "breakfast"], ["bondi", "coastal", "walk", "beach", "saltbush", "morning", "tomorrow"]],
      [["선셋", "노을", "sunset", "하버", "harbour", "사진", "구도", "photo", "camera", "촬영", "공원", "park"], ["harbour", "sunset", "botanic", "photo", "camera", "composition", "golden", "view"]],
      [["서큘러", "quay", "페리", "ferry", "새벽", "일출", "dawn", "sunrise", "인스타", "instagram", "맨리", "manly"], ["quay", "ferry", "manly", "dawn", "sunrise", "instagram", "october"]],
      [["선크림", "sunscreen", "쇼핑", "사야", "구매", "buy", "수건", "towel", "준비물", "짐", "pack", "kit", "체크"], ["sunscreen", "spf", "towel", "kit", "buy", "pack", "checklist", "todo", "ticket", "passport"]]
    ];

    const rawTokens = queryText.match(/[\p{L}\p{N}]+/gu) || [];
    const tokens = new Set(rawTokens);
    for (const [triggers, expanded] of SYNONYMS) {
      if (triggers.some((t) => queryText.includes(t))) {
        expanded.forEach((e) => tokens.add(e));
      }
    }

    // 각 Save 연관 점수 계산
    const scoredSaves = db.saves.map((s) => {
      const place = db._placesById.get(s.targetPlaceIds?.[0] || s.savedAtPlaceId);
      const hay = [
        s.id, s.title, s.quote, s.body, s.sourceApp, s.kind,
        place?.name, place?.area, ...(s.tags || [])
      ].filter(Boolean).join(" ").toLowerCase();

      let score = 0;
      for (const tok of tokens) {
        if (tok.length >= 2 && hay.includes(tok)) {
          score += (s.title || "").toLowerCase().includes(tok) ? 3 : 1.5;
        }
      }
      return { save: s, score };
    });

    // 기존 Spotlight 클러스터별로 점수 집계 + 상위 매칭 Save 우선 정렬
    const rankedSpotlights = [...db._spotlightsById.values()].map((sp) => {
      const memberScores = sp.saveIds.map((id) => {
        const hit = scoredSaves.find((x) => x.save.id === id);
        return { id, score: hit ? hit.score : 0 };
      });
      const titleHay = `${sp.title} ${(sp.intents || []).join(" ")}`.toLowerCase();
      let bonus = 0;
      for (const tok of tokens) {
        if (tok.length >= 2 && titleHay.includes(tok)) bonus += 4;
      }
      const total = bonus + memberScores.reduce((acc, m) => acc + m.score, 0);
      const sortedIds = [...memberScores].sort((a, b) => b.score - a.score).map((m) => m.id);
      return { sp, total, sortedIds, topHits: memberScores.filter((m) => m.score > 0).map((m) => m.id) };
    });

    const grouped = new Set([...db._spotlightsById.values()].flatMap(sp => sp.saveIds));
    const extra = scoredSaves.filter(hit => hit.score > 0 && !grouped.has(hit.save.id)).sort((a,b) => b.score-a.score);
    if (extra.length) {
      const ids = extra.map(hit => hit.save.id);
      rankedSpotlights.push({sp:{id:"studio_matches",title:extra[0].save.title}, total:extra.reduce((sum,hit)=>sum+hit.score,0), sortedIds:ids, topHits:ids});
    }
    rankedSpotlights.sort((a, b) => b.total - a.total);
    const matched = rankedSpotlights.filter((x) => x.total > 0).slice(0, 3);
    const chosen = matched.length ? matched : rankedSpotlights.slice(0, 3);
    const maxScore = Math.max(1, chosen[0]?.total || 1);
    const lastUtterance = history[history.length - 1] || "";

    const bundles = chosen
      .map((item, idx) => {
        const rel = Number(Math.min(0.99, Math.max(0.52, (item.total / maxScore) * 0.94 - idx * 0.06)).toFixed(2));
        const topSave = db._savesById.get(item.topHits[0] || item.sortedIds[0]);
        const topTitle = trimText(topSave?.title || item.sp.title, 22);
        const utterShort = trimText(lastUtterance, 30);
        return hydrateBundle(
          {
            id: `${item.sp.id}_local_${idx + 1}`,
            spotlightId: item.sp.id,
            title: item.sp.title,
            intents: item.sp.intents,
            theme: item.sp.theme,
            heroSaveId: item.topHits[0] || item.sp.heroSaveId,
            saveIds: item.sortedIds,
            highlightSaveIds: item.topHits.length ? item.topHits.slice(0, 3) : item.sortedIds.slice(0, 3),
            relevanceScore: rel,
            reason: `[로컬 폴백] "${trimText(lastUtterance, 26)}" 키워드 매칭 점수 ${item.total.toFixed(1)}`,
            context: {
              text: {
                caption: "Spotial Suggest",
                speech: `방금 “${utterShort}” 맥락을 찾고 있었어요.\n지금 목적에 맞는 ${item.sp.title}의 저장물 ${item.sortedIds.length}건을 한 카드로 묶어두었습니다.\n먼저 ‘${topTitle}’부터 확인하면 바로 다음 행동을 정하기 좋습니다.`,
                highlights: [utterShort, item.sp.title, topTitle]
              }
            },
            card: {
              titleSummary: item.sp.title,
              summary: `“${utterShort}” 요청에 맞춰 핵심 정보와 Pill을 재구성했습니다.`,
              summaryCopy: `Matched [[!${trimText(item.sp.intents?.[0] || "Context", 14)}]]. [[${item.sortedIds.length} saves]] ready.\nCheck [[${topTitle}]] first.`
            }
          },
          idx,
          db,
          entryKey
        );
      })
      .filter(Boolean);

    return {
      usedMode: "fallback",
      latencyMs: Math.round(performance.now() - started),
      bundles,
      trace: `로컬 규칙 폴백 완료 (${bundles.length}개 묶음, 매칭 토큰 ${tokens.size}개)`
    };
  }

  // 실제 Gemini API (/api/curate) 호출 + 검증 + 자동 폴백
  async function curateWithContext({
    entryKey = "maps",
    history = [],
    mode = "gemini",
    customSystemPrompt = "",
    apiEndpoint = "/api/curate",
    db
  }) {
    if (!history.length) {
      return {
        usedMode: "preset",
        latencyMs: 0,
        bundles: getEntryPresetBundles(entryKey, db),
        trace: "초기 4개 출발 스크린 프리셋 (API 연산 생략)"
      };
    }

    if (mode === "fallback") {
      return curateLocally({ entryKey, history, db });
    }

    const started = performance.now();
    try {
      const payload = {
        entryKey,
        entryContext: db.entryContexts?.[entryKey] || null,
        now: db.now || null,
        history,
        systemPrompt: customSystemPrompt || DEFAULT_SYSTEM_PROMPT,
        saves: buildCompactDbIndex(db),
        existingSpotlights: [...db._spotlightsById.values()].map((sp) => ({
          id: sp.id,
          title: sp.title,
          theme: sp.theme,
          intents: sp.intents,
          saveIds: sp.saveIds
        }))
      };

      const res = await fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.bundles) || !data.bundles.length) {
        const reason = data.error || `HTTP ${res.status}`;
        const fb = curateLocally({ entryKey, history, db });
        return {
          ...fb,
          latencyMs: Math.round(performance.now() - started),
          fallbackReason: reason,
          trace: `Gemini API 미연결/오류(${reason}) → 로컬 폴백 자동 전환`
        };
      }

      // 연관성 순 정렬 & 최대 3개 강제 & DB 기반 Pill/Chunk 하이드레이션
      const sorted = [...data.bundles]
        .sort((a, b) => (Number(b.relevanceScore) || 0) - (Number(a.relevanceScore) || 0))
        .slice(0, 3);

      const hydrated = sorted
        .map((b, idx) => hydrateBundle(b, idx, db, entryKey))
        .filter(Boolean);

      if (!hydrated.length) {
        const fb = curateLocally({ entryKey, history, db });
        return {
          ...fb,
          latencyMs: Math.round(performance.now() - started),
          fallbackReason: "유효한 saveId 없음",
          trace: "Gemini 응답에 유효한 saveId가 없어 로컬 폴백으로 전환됨"
        };
      }

      return {
        usedMode: "gemini",
        model: data.model || "gemini-2.5-flash",
        latencyMs: Math.round(performance.now() - started),
        bundles: hydrated,
        trace: `Gemini API (${data.model || "gemini-2.5-flash"}) · ${hydrated.length}개 묶음 생성 완료`
      };
    } catch (err) {
      const fb = curateLocally({ entryKey, history, db });
      return {
        ...fb,
        latencyMs: Math.round(performance.now() - started),
        fallbackReason: err?.message || "Network error",
        trace: `네트워크/로컬 서버 환경(${err?.message || "오프라인"}) → 로컬 폴백 자동 전환`
      };
    }
  }

  window.SpotialCuration = {
    DEFAULT_DB_URL,
    DEFAULT_SYSTEM_PROMPT,
    ENTRY_PRESET_ORDER,
    resolveAssetUrl,
    widgetForSave,
    deriveSaveAssets,
    indexDatabase,
    loadDatabase,
    auditDatabase,
    verifyAuditImages,
    getEntryPresetBundles,
    buildCompactDbIndex,
    curateLocally,
    curateWithContext
  };
})();
