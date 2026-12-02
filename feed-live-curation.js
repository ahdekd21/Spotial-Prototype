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

  // 새로고침(↻) 시 카드에 속하지만 현재 보이지 않던 다른 saveIds를 우선 선택해 새 6칸 Pill 조합 구성
  function buildAlternatePills(bundle, db, excludeIds) {
    const allIds = Array.isArray(bundle?.full?.saveIds) ? bundle.full.saveIds : [];
    const unseen = allIds.filter(id => !excludeIds.has(id));
    const seen = allIds.filter(id => excludeIds.has(id));
    // 미노출 항목을 앞세우고, 6칸을 채울 만큼만 기존 항목 중 일부로 보충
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

    // 6칸 미만이면 액션/노트 변주로 빈칸 없이 패킹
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

  async function hydrate(flow, ctxEl) {
    const curation = window.SpotialCuration;
    const catalog = window.StudioCatalog;
    if (!flow || !curation || !catalog) return null;

    try {
      const [db] = await Promise.all([curation.loadDatabase(), catalog.load()]);
      const params = new URLSearchParams(window.location.search);
      const entryKey = params.get("entry") || "maps";
      const bundles = curation.getEntryPresetBundles(entryKey, db);
      if (!bundles.length) return null;

      // flow.cards 및 이미 마운트된 <spotial-card> 유닛을 최신 DB 번들로 하이드레이션
      const units = Array.from(flow.querySelectorAll("spotial-card"));
      flow.cards.forEach((card, idx) => {
        const b = bundles[idx % bundles.length];
        card.title = b.card.titleFeed;
        card.spotlightId = b.spotlightId || b.id;
        card.paletteId = b.paletteId;
        card.theme = b.theme;
        card.sources = [b.card.source1, b.card.source2].filter(Boolean);
        card.intent = b.card.intent;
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
        const liveWrap = unit.closest(".scf-live-card");
        if (liveWrap) liveWrap.style.setProperty("--card-theme", b.theme);

        unit.content = {
          ...unit.content,
          titleFeed: b.card.titleFeed,
          titleSummary: b.card.titleSummary,
          source1: b.card.source1,
          source2: b.card.source2,
          intent: b.card.intent,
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
        // Lazy Pill mount: 초기 부팅 시 활성 카드(0번)만 Pill DOM 생성, 나머지 카드는 활성화될 때 지연 생성해 초기 렉 제거
        unit._pillsMounted = false;
        if (idx === 0 && typeof unit.setSummaryPills === "function") {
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
        }
      });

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

      // 카드 하단 새로고침(↻) 클릭 시 미노출 Pill 조합으로 교체
      flow.addEventListener("spotial-card-refresh", e => {
        const unit = e.detail?.unit;
        if (!unit || !unit._bundle || typeof unit.setSummaryPills !== "function") return;
        const prevShown = unit._shownPillSaveIds instanceof Set ? unit._shownPillSaveIds : new Set();
        const nextPacked = buildAlternatePills(unit._bundle, db, prevShown);
        if (!nextPacked.length) return;
        unit._shownPillSaveIds = new Set(nextPacked.map(p => p.saveId));
        unit.setSummaryPills(nextPacked);
      });

      // 상단 맥락전달(spotial-context) 초기 동기화 + 카드 전환 시 자동 동기화
      let lastSyncedBundleId = null;
      const syncContextForIndex = index => {
        const len = flow.cards.length || 1;
        const normIdx = ((index % len) + len) % len;
        const b = bundles[normIdx % bundles.length];
        if (!b || b.id === lastSyncedBundleId) return;
        lastSyncedBundleId = b.id;
        applyBundleToContext(ctxEl, b);
      };

      syncContextForIndex(flow.activeIndex || 0);
      flow.addEventListener("card-frame", e => {
        const nextIdx = e.detail?.activeIndex;
        if (typeof nextIdx === "number") {
          ensurePillsMounted(nextIdx);
          syncContextForIndex(nextIdx);
        }
      });

      return { db, bundles, entryKey };
    } catch (err) {
      console.warn("[SpotialFeedLive] Live curation hydration skipped:", err);
      return null;
    }
  }

  window.SpotialFeedLive = { hydrate };
})();
