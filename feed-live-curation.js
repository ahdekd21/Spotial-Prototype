(() => {
  function packPillsFromList(pillList, theme, db) {
    const catalog = window.StudioCatalog;
    if (!catalog || !Array.isArray(pillList) || !pillList.length) return [];
    const isLarge = p => p.kind === "content" || p.kind === "text";
    const larges = pillList.filter(isLarge).slice(0, 2);
    const smalls = pillList.filter(p => !isLarge(p)).slice(0, 6 - larges.length * 2);
    const layout = larges.length === 2
      ? [
          { pill: larges[0], col: 0, row: 0, rowSpan: 2, glow: "88% 18%" },
          { pill: smalls[0], col: 1, row: 0, rowSpan: 1, glow: "8% 82%" },
          { pill: larges[1], col: 1, row: 1, rowSpan: 2, glow: "8% 50%" },
          { pill: smalls[1], col: 0, row: 2, rowSpan: 1, glow: "92% 18%" }
        ]
      : larges.length === 1
      ? [
          { pill: smalls[0], col: 0, row: 0, rowSpan: 1, glow: "92% 82%" },
          { pill: smalls[1], col: 1, row: 0, rowSpan: 1, glow: "8% 82%" },
          { pill: smalls[2], col: 0, row: 1, rowSpan: 1, glow: "94% 50%" },
          { pill: larges[0], col: 1, row: 1, rowSpan: 2, glow: "8% 50%" },
          { pill: smalls[3], col: 0, row: 2, rowSpan: 1, glow: "90% 15%" }
        ]
      : [
          { pill: smalls[0], col: 0, row: 0, rowSpan: 1, glow: "92% 82%" },
          { pill: smalls[1], col: 1, row: 0, rowSpan: 1, glow: "8% 82%" },
          { pill: smalls[2], col: 0, row: 1, rowSpan: 1, glow: "94% 50%" },
          { pill: smalls[3], col: 1, row: 1, rowSpan: 1, glow: "6% 50%" },
          { pill: smalls[4], col: 0, row: 2, rowSpan: 1, glow: "90% 15%" },
          { pill: smalls[5], col: 1, row: 2, rowSpan: 1, glow: "10% 15%" }
        ];
    const packed = [];
    for (const slot of layout) {
      if (!slot.pill) continue;
      const rec = db._savesById.get(slot.pill.saveId);
      if (!rec) continue;
      const node = catalog.preview(rec, slot.pill.kind, true, db, {
        ...(slot.pill.override || {}),
        theme
      });
      node.querySelector(".sp-pill, .sp-text-pill")?.style.setProperty("--pill-glow-pos", slot.glow);
      packed.push({ node, col: slot.col, row: slot.row, rowSpan: slot.rowSpan, saveId: slot.pill.saveId });
    }
    return packed;
  }

  function packPillsForCard(bundle, db) {
    return packPillsFromList(bundle?.card?.pills || [], bundle?.full?.theme || bundle?.theme, db);
  }

  // ---- 재생성: 2열 × 3행(6칸)을 무작위로 나눠 채운다 ----
  // 한 열은 [1,1,1](알약 셋), [2,1]·[1,2](사각형 하나 + 알약 하나), [3](세로 세 칸을 다 쓰는 메모)로 나뉜다.
  // 그래서 알약만 6개일 수도, 알약 2개 + 사각형 2개일 수도, 메모 한 장이 한 열을 다 차지할 수도 있다.
  const COLUMN_SPLITS = [[1, 1, 1], [1, 1, 1], [2, 1], [1, 2], [2, 1], [1, 2], [3]];
  const shuffle = list => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const pick = list => list[Math.floor(Math.random() * list.length)];

  // 이 카드의 맥락에 맞는 저장들: 묶음의 저장이 먼저, 그다음 이어진 저장, 같은 의도의 저장.
  function poolFor(bundle, db) {
    const first = [];
    const add = (target, id) => {
      if (id && !first.includes(id) && !target.includes(id) && db._savesById.has(id)) target.push(id);
    };
    const own = [];
    (bundle?.full?.saveIds || []).forEach(id => add(own, id));
    const related = [];
    own.forEach(id => (db._savesById.get(id)?.relatedIds || []).forEach(rid => { if (!own.includes(rid)) add(related, rid); }));
    const intents = new Set([...(bundle?.full?.intents || []), bundle?.card?.intent].filter(Boolean));
    const same = [];
    db.saves.forEach(s => {
      if (!own.includes(s.id) && !related.includes(s.id) && (s.intents || []).some(i => intents.has(i))) add(same, s.id);
    });
    return [...shuffle(own), ...shuffle(related), ...shuffle(same)];
  }

  const isLargeSave = s => Boolean(s.image) || (s.body || "").length >= 75 || s.kind === "link" || s.kind === "article";
  const isTallSave = s => s.kind === "memo" || s.kind === "message" || Boolean(s.quote) || (s.body || "").length >= 24;

  function smallPillFor(save) {
    if (save.kind === "place" || /map/i.test(save.sourceApp || "")) {
      return { saveId: save.id, kind: Math.random() < 0.3 ? "map-open" : "map-destination", label: save.title, sub: "" };
    }
    if (save.kind === "memo" || save.kind === "message" || save.quote) {
      return { saveId: save.id, kind: "note", label: save.sourceApp || "Note", sub: save.quote || save.body || save.title };
    }
    return { saveId: save.id, kind: "calendar", label: save.title, sub: save.body || save.sourceApp || "Saved" };
  }
  const largePillFor = save =>
    save.image
      ? { saveId: save.id, kind: "content", label: save.title, sub: "" }
      : { saveId: save.id, kind: "text", label: save.title, sub: save.body || "" };
  const tallPillFor = save => ({
    saveId: save.id,
    kind: "note-tall",
    label: save.sourceApp || "Note",
    sub: save.quote || save.body || save.title
  });

  const GLOW = { 0: "92% ", 1: "8% " };
  function packRandom(bundle, db, previous) {
    const theme = bundle?.full?.theme || bundle?.theme;
    const catalog = window.StudioCatalog;
    const pool = poolFor(bundle, db).map(id => db._savesById.get(id));
    if (!catalog || pool.length < 3) return null;
    const larges = pool.filter(isLargeSave);
    const talls = pool.filter(isTallSave);

    let best = null;
    for (let attempt = 0; attempt < 14; attempt++) {
      const columns = [pick(COLUMN_SPLITS), pick(COLUMN_SPLITS)];
      // 알약만 여섯 개인 구성은 예쁘지 않아 막는다. 적어도 한 칸은 큰 것이 있어야 한다.
      if (columns.every(split => split.length === 3)) continue;
      const needLarge = columns.flat().filter(n => n === 2).length;
      const needTall = columns.flat().filter(n => n === 3).length;
      if (needLarge > larges.length || needTall > talls.length || needTall > 1 && Math.random() < 0.7) continue;

      const used = new Set();
      const take = (cands, count = 1) => {
        const found = cands.find(s => !used.has(s.id));
        if (!found) return null;
        used.add(found.id);
        return found;
      };
      // 큰 것부터 정해야 모자라지 않는다.
      const bigOnes = [];
      columns.forEach((split, col) => {
        let row = 0;
        split.forEach(span => {
          if (span > 1) bigOnes.push({ col, row, span });
          row += span;
        });
      });
      const placed = [];
      const fail = bigOnes.some(slot => {
        const save = take(slot.span === 3 ? shuffle(talls) : shuffle(larges));
        if (!save) return true;
        placed.push({ ...slot, pill: slot.span === 3 ? tallPillFor(save) : largePillFor(save) });
        return false;
      });
      if (fail) continue;
      const smallPool = shuffle(pool);
      let broken = false;
      columns.forEach((split, col) => {
        let row = 0;
        split.forEach(span => {
          if (span === 1) {
            const save = take(smallPool);
            if (!save) broken = true;
            else placed.push({ col, row, span: 1, pill: smallPillFor(save) });
          }
          row += span;
        });
      });
      if (broken) continue;
      const signature = placed
        .map(p => `${p.col}${p.row}${p.span}${p.pill.saveId}`)
        .sort()
        .join("|");
      best = { placed, signature };
      if (signature !== previous) break; // 바로 앞과 같은 구성은 피한다.
    }
    if (!best) return null;

    const packed = [];
    for (const slot of best.placed) {
      const rec = db._savesById.get(slot.pill.saveId);
      if (!rec) continue;
      const node = catalog.preview(rec, slot.pill.kind, true, db, { ...(slot.pill.override || {}), theme });
      node.style.height = slot.span * 90 + "px";
      node.querySelector(".sp-pill, .sp-text-pill")?.style.setProperty(
        "--pill-glow-pos",
        GLOW[slot.col] + (10 + Math.round(Math.random() * 80)) + "%"
      );
      packed.push({ node, col: slot.col, row: slot.row, rowSpan: slot.span, saveId: slot.pill.saveId });
    }
    return { packed, signature: best.signature };
  }

  function buildAlternatePills(bundle, db, excludeIds) {
    const allIds = Array.isArray(bundle?.full?.saveIds) ? bundle.full.saveIds : [];
    const unseen = allIds.filter(id => !excludeIds.has(id));
    const seen = allIds.filter(id => excludeIds.has(id));
    const rotated = [...unseen, ...seen.slice().reverse()];
    const pillList = [];
    const usedIds = new Set();

    const makePillForSave = (saveId, preferSmall = false) => {
      const save = db._savesById.get(saveId);
      const asset = db._assetsById?.get(saveId);
      if (!save) return null;
      if (preferSmall) {
        if (save.kind === "place" || /map/i.test(save.sourceApp || "")) {
          return { saveId, kind: "map-destination", label: save.title, sub: "" };
        }
        if (save.kind === "memo" || save.kind === "message" || save.quote) {
          return { saveId, kind: "note", label: save.sourceApp || "Note", sub: save.quote || save.body || save.title };
        }
        return { saveId, kind: "calendar", label: save.title, sub: save.body || save.sourceApp || "Saved" };
      }
      if (asset?.pill) {
        let p = asset.pill;
        if (!save.assets?.pill?.type && (save.kind === "link" || save.kind === "article" || (!save.image && (save.body || "").length >= 75))) {
          p = { saveId, kind: "text", label: save.title, sub: save.body || "" };
        }
        return p;
      }
      return {
        saveId,
        kind: save.image ? "content" : "note",
        label: save.title,
        sub: save.quote || save.body || ""
      };
    };

    let units = 0;
    let largeCount = 0;
    for (const sid of rotated) {
      if (units >= 6) break;
      if (usedIds.has(sid)) continue;
      const preferSmall = largeCount >= 2 || units >= 5;
      const p = makePillForSave(sid, preferSmall);
      if (!p) continue;
      const isLarge = p.kind === "content" || p.kind === "text";
      const cost = isLarge ? 2 : 1;
      if (units + cost > 6) {
        const smallP = makePillForSave(sid, true);
        if (smallP) {
          pillList.push(smallP);
          usedIds.add(sid);
          units += 1;
        }
        continue;
      }
      pillList.push(p);
      usedIds.add(sid);
      units += cost;
      if (isLarge) largeCount += 1;
    }

    let padIdx = 0;
    while (units < 6 && rotated.length) {
      const sid = rotated[padIdx % rotated.length];
      padIdx++;
      const smallP = makePillForSave(sid, true);
      if (!smallP) break;
      pillList.push(smallP);
      units += 1;
    }

    return packPillsFromList(pillList, bundle?.full?.theme || bundle?.theme, db);
  }

  function applyBundleToContext(ctxEl, bundle) {
    if (!ctxEl || !bundle || typeof ctxEl.setContent !== "function") return;
    ctxEl.setContent({
      place: bundle.context.chips.place,
      time: bundle.context.chips.time,
      source: bundle.context.chips.source,
      intent: bundle.context.chips.intent,
      caption: bundle.context.text.caption,
      speech: bundle.context.text.speech,
      highlights: Array.isArray(bundle.context.text.highlights)
        ? bundle.context.text.highlights.join("\n")
        : String(bundle.context.text.highlights || "")
    });
    if (typeof ctxEl.replay === "function") ctxEl.replay();
  }

  // 단일 시나리오 라이브 상태 ("호텔에서 내일 여행 마저 준비 · Maps 진입")
  const liveState = {
    flow: null,
    ctxEl: null,
    db: null,
    bundles: [],
    history: [],
    entryKey: "maps",
    lastSyncedKey: null
  };

  function applyBundlesToFeed(bundles, db, { replayActive = false } = {}) {
    const { flow, ctxEl } = liveState;
    if (!flow || !Array.isArray(bundles) || !bundles.length) return;
    liveState.bundles = bundles;
    liveState.lastSyncedKey = null;

    const units = Array.from(flow.querySelectorAll("spotial-card"));
    const activeIdx = flow.activeIndex || 0;
    // 상단의 맥락(At·For)은 스포셜이 지금의 시공간과 탐색 맥락으로 정한 것이라, 카드를 넘겨도 바뀌지 않는다.
    // 사용자가 입력으로 바꿀 때에만 새 묶음의 첫 맥락으로 바뀐다. 그 의도가 이 피드 카드들의 의도 칩이다.
    const contextBundle = bundles[0];
    const feedIntent = contextBundle?.context?.chips?.intent || contextBundle?.card?.intent;

    flow.cards.forEach((card, idx) => {
      const b = bundles[idx % bundles.length];
      card.title = b.card.titleFeed;
      card.spotlightId = b.spotlightId || b.id;
      card.paletteId = b.paletteId;
      card.theme = b.theme;
      card.sources = [b.card.source1, b.card.source2].filter(Boolean);
      card.intent = feedIntent || b.card.intent;
      card.placeName = b.card.placeName;
      card.address = b.card.address;
      card.hours = b.card.hours;
      card.noteQuote = b.card.noteQuote;
      card._bundle = b;

      const unit = units[idx];
      if (!unit) return;
      unit.activePaletteId = b.paletteId;
      unit.fieldId = b.spotlightId || b.id;
      unit._bundle = b;
      unit._pillsMounted = false;
      const liveWrap = unit.closest(".scf-live-card");
      if (liveWrap) liveWrap.style.setProperty("--card-theme", b.theme);

      unit.content = {
        ...unit.content,
        titleFeed: b.card.titleFeed,
        titleSummary: b.card.titleSummary,
        source1: b.card.source1,
        source2: b.card.source2,
        intent: feedIntent || b.card.intent,
        media0: b.card.media0,
        media1: b.card.media1,
        media2: b.card.media2,
        media3Feed: b.card.media3Feed,
        media3Summary: b.card.media3Summary,
        mediaImages: b.card.mediaImages || [],
        mediaSaveIds: b.card.mediaSaveIds || [],
        mediaTotalCount: b.card.mediaTotalCount ?? (b.card.mediaImages || []).length,
        distance: b.card.distance,
        placeName: b.card.placeName,
        address: b.card.address,
        hours: b.card.hours,
        checkLine2: b.card.checkLine2,
        noteLabel: b.card.noteLabel,
        noteQuote: b.card.noteQuote,
        actionLabel: b.card.actionLabel,
        photoLabel: b.card.photoLabel,
        summaryCopy: b.card.summaryCopy
      };
      if (typeof unit.syncContentDom === "function") unit.syncContentDom();
      if ((idx === activeIdx || !unit.dormant) && typeof unit.setSummaryPills === "function") {
        const packed = packPillsForCard(b, db);
        if (packed.length) {
          unit._shownPillSaveIds = new Set(packed.map(p => p.saveId));
          unit.setSummaryPills(packed);
          unit._pillsMounted = true;
        }
      }
      if (typeof unit.applyPalette === "function") unit.applyPalette();
      if (!unit.dormant) {
        if (typeof unit.measureDynamicMetrics === "function") unit.measureDynamicMetrics();
        if (typeof unit.render === "function") unit.render();
        if (replayActive && idx === activeIdx && typeof unit.replayGeneration === "function") {
          unit.replayGeneration();
        }
      }
    });

    if (contextBundle && ctxEl) applyBundleToContext(ctxEl, contextBundle);
  }

  async function hydrate(flow, ctxEl) {
    const curation = window.SpotialCuration;
    const catalog = window.StudioCatalog;
    if (!flow || !curation || !catalog) return null;

    liveState.flow = flow;
    liveState.ctxEl = ctxEl;

    try {
      const [db] = await Promise.all([curation.loadDatabase(), catalog.load()]);
      liveState.db = db;
      liveState.entryKey = "maps";
      liveState.history = [];
      const bundles = curation.getEntryPresetBundles("maps", db);
      if (!bundles.length) return null;

      applyBundlesToFeed(bundles, db, { replayActive: false });

      const units = Array.from(flow.querySelectorAll("spotial-card"));
      const ensurePillsMounted = index => {
        const len = units.length || 1;
        const normIdx = ((index % len) + len) % len;
        const unit = units[normIdx];
        if (!unit || unit._pillsMounted || !unit._bundle || typeof unit.setSummaryPills !== "function") return;
        const packed = packPillsForCard(unit._bundle, db);
        if (packed.length) {
          unit._shownPillSaveIds = new Set(packed.map(p => p.saveId));
          unit.setSummaryPills(packed);
          unit._pillsMounted = true;
        }
      };

      // 카드 하단 새로고침(↻): 칸을 새로 나누고 알약을 새로 짠다. 지금 알약은 빠르게 물러나고 새 알약이 떠오른다.
      flow.addEventListener("spotial-card-refresh", e => {
        const unit = e.detail?.unit;
        if (!unit || !unit._bundle || typeof unit.setSummaryPills !== "function") return;
        const next = packRandom(unit._bundle, db, unit._pillSignature) || { packed: buildAlternatePills(unit._bundle, db, unit._shownPillSaveIds instanceof Set ? unit._shownPillSaveIds : new Set()) };
        if (!next.packed.length) return;
        e.preventDefault(); // 처리했다고 알린다(생성 전체를 다시 재생하지 않는다).
        unit._pillSignature = next.signature;
        unit._shownPillSaveIds = new Set(next.packed.map(p => p.saveId));
        if (typeof unit.replacePills === "function") unit.replacePills(next.packed);
        else unit.setSummaryPills(next.packed);
      });

      // 카드를 넘길 때에는 그 카드의 알약만 준비한다. 상단 맥락은 그대로 둔다.
      flow.addEventListener("card-frame", e => {
        const nextIdx = e.detail?.activeIndex;
        if (typeof nextIdx !== "number" || !liveState.bundles.length) return;
        ensurePillsMounted(nextIdx);
      });

      return { db, bundles, entryKey: "maps" };
    } catch (err) {
      console.warn("[SpotialFeedLive] Live curation hydration skipped:", err);
      return null;
    }
  }

  // 시뮬레이터 텍스트/음성 발화로 실시간 맥락 구체화 (Gemini 우선 → 로컬 폴백)
  async function refineContext(utterance) {
    const text = String(utterance || "").trim();
    const curation = window.SpotialCuration;
    if (!text || !curation || !liveState.db || !liveState.flow) return null;

    liveState.history.push(text);
    try {
      const result = await curation.curateWithContext({
        entryKey: liveState.entryKey,
        history: liveState.history,
        mode: "gemini",
        db: liveState.db
      });
      if (result?.bundles?.length) {
        if (typeof liveState.flow.scrollToCard === "function" && liveState.flow.activeIndex !== 0) {
          liveState.flow.scrollToCard(0);
        }
        applyBundlesToFeed(result.bundles, liveState.db, { replayActive: true });
      }
      return result;
    } catch (err) {
      console.warn("[SpotialFeedLive] Context refinement failed:", err);
      return null;
    }
  }

  function applyExternalBundles(rawBundles, queryText) {
    const curation = window.SpotialCuration;
    if (!curation || !liveState.db || !liveState.flow || !Array.isArray(rawBundles) || !rawBundles.length) return false;
    if (queryText) liveState.history.push(queryText);
    const hydrated = rawBundles
      .map((rb, idx) => (typeof curation.hydrateBundle === "function" ? curation.hydrateBundle(rb, idx, liveState.db, liveState.entryKey) : null))
      .filter(Boolean);
    if (!hydrated.length) {
      if (queryText) void refineContext(queryText);
      return false;
    }
    if (typeof liveState.flow.scrollToCard === "function" && liveState.flow.activeIndex !== 0) {
      liveState.flow.scrollToCard(0);
    }
    applyBundlesToFeed(hydrated, liveState.db, { replayActive: true });
    return true;
  }

  function resetContext() {
    if (!liveState.db || !window.SpotialCuration) return;
    liveState.history = [];
    const bundles = window.SpotialCuration.getEntryPresetBundles("maps", liveState.db);
    applyBundlesToFeed(bundles, liveState.db, { replayActive: true });
  }

  window.SpotialFeedLive = { hydrate, refineContext, applyExternalBundles, resetContext };
})();
