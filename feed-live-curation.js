(() => {
  function packPillsForCard(bundle, db) {
    const catalog = window.StudioCatalog;
    if (!catalog || !Array.isArray(bundle?.card?.pills) || !bundle.card.pills.length) return [];
    const isLarge = p => p.kind === "content" || p.kind === "text";
    const larges = bundle.card.pills.filter(isLarge).slice(0, 2);
    const smalls = bundle.card.pills.filter(p => !isLarge(p)).slice(0, 6 - larges.length * 2);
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
        theme: bundle.full?.theme || bundle.theme
      });
      node.querySelector(".sp-pill, .sp-text-pill")?.style.setProperty("--pill-glow-pos", slot.glow);
      packed.push({ node, col: slot.col, row: slot.row, rowSpan: slot.rowSpan });
    }
    return packed;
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
        if (typeof unit.setSummaryPills === "function") {
          const packed = packPillsForCard(b, db);
          if (packed.length) unit.setSummaryPills(packed);
        }
        if (typeof unit.applyPalette === "function") unit.applyPalette();
        if (typeof unit.measureDynamicMetrics === "function") unit.measureDynamicMetrics();
        if (typeof unit.render === "function") unit.render();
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
        if (typeof nextIdx === "number") syncContextForIndex(nextIdx);
      });

      // 상단 맥락전달 탭 시 칩 ↔ 3줄 텍스트 모드 전환 지원
      if (ctxEl && !ctxEl.dataset.liveToggleBound) {
        ctxEl.dataset.liveToggleBound = "true";
        ctxEl.style.cursor = "pointer";
        ctxEl.addEventListener("click", () => {
          if (typeof ctxEl.setMode === "function") {
            ctxEl.setMode(ctxEl.mode === "text" ? "chips" : "text");
          }
        });
      }

      return { db, bundles, entryKey };
    } catch (err) {
      console.warn("[SpotialFeedLive] Live curation hydration skipped:", err);
      return null;
    }
  }

  window.SpotialFeedLive = { hydrate };
})();
