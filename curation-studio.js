(() => {
  const PROMPT_KEY = "spotial.curation.prompt.v1";

  function init() {
    const api = window.SpotialCuration;
    if (!api) return;

    // 뷰 탭 전환
    const tabSim = document.getElementById("tab-sim");
    const tabDb = document.getElementById("tab-db");
    const viewSim = document.getElementById("view-sim");
    const viewDb = document.getElementById("view-db");

    // 시뮬레이션 DOM
    const entryBtns = Array.from(document.querySelectorAll("[data-entry]"));
    const modeGeminiBtn = document.getElementById("mode-gemini");
    const modeFallbackBtn = document.getElementById("mode-fallback");
    const runStatus = document.getElementById("run-status");
    const utteranceForm = document.getElementById("utterance-form");
    const utteranceInput = document.getElementById("utterance-input");
    const utteranceSubmit = document.getElementById("utterance-submit");
    const utteranceClear = document.getElementById("utterance-clear");
    const historyBar = document.getElementById("history-bar");
    const historyTags = document.getElementById("history-tags");
    const bundleTabs = document.getElementById("bundle-tabs");
    const bundleCountBadge = document.getElementById("bundle-count-badge");
    const ctxEl = document.getElementById("cur-context");
    const ctxModeChips = document.getElementById("ctx-mode-chips");
    const ctxModeText = document.getElementById("ctx-mode-text");
    const cardMount = document.getElementById("cur-card-mount");
    const cardStageLabel = document.getElementById("card-stage-label");
    const cardStateFeed = document.getElementById("card-state-feed");
    const cardStateSummary = document.getElementById("card-state-summary");
    const cardReplayGen = document.getElementById("card-replay-gen");
    const pillsStrip = document.getElementById("cur-pills-strip");
    const pillCountLabel = document.getElementById("pill-count-label");
    const fullChunkBadge = document.getElementById("full-chunk-badge");
    const traceSummary = document.getElementById("trace-summary");
    const traceReason = document.getElementById("trace-reason");
    const traceSaveIds = document.getElementById("trace-save-ids");
    const traceChunks = document.getElementById("trace-chunks");
    const promptArea = document.getElementById("system-prompt");
    const resetPromptBtn = document.getElementById("reset-prompt");
    const rerunCurateBtn = document.getElementById("rerun-curate");
    const copyBundleBtn = document.getElementById("copy-bundle-json");
    const copyStatus = document.getElementById("copy-status");

    // DB 검수 DOM
    const statTotal = document.getElementById("stat-total");
    const statOk = document.getElementById("stat-ok");
    const statErr = document.getElementById("stat-err");
    const statWarn = document.getElementById("stat-warn");
    const dbSearch = document.getElementById("db-search");
    const dbFilterBtns = Array.from(document.querySelectorAll("[data-db-filter]"));
    const dbList = document.getElementById("db-list");
    const dbDetailTitle = document.getElementById("db-detail-title");
    const dbDetailChunk = document.getElementById("db-detail-chunk");
    const dbDetailBody = document.getElementById("db-detail-body");
    const dbRecheckBtn = document.getElementById("db-recheck-imgs");
    const dbExportBtn = document.getElementById("db-export-json");

    // 상태
    let db = null;
    let audit = null;
    let entryKey = "maps";
    let engineMode = "gemini";
    let history = [];
    let bundles = [];
    let activeIdx = 0;
    let cardExpanded = false;
    let cardUnit = null;
    let runVersion = 0;
    let dbFilter = "all";
    let selectedSaveId = null;
    let openAppScreenForSave = () => setTab("apps");

    // 저장된 프롬프트 복원
    try {
      promptArea.value = localStorage.getItem(PROMPT_KEY) || api.DEFAULT_SYSTEM_PROMPT;
    } catch {
      promptArea.value = api.DEFAULT_SYSTEM_PROMPT;
    }
    promptArea.addEventListener("input", () => {
      try { localStorage.setItem(PROMPT_KEY, promptArea.value); } catch {}
    });
    resetPromptBtn.addEventListener("click", () => {
      promptArea.value = api.DEFAULT_SYSTEM_PROMPT;
      try { localStorage.removeItem(PROMPT_KEY); } catch {}
    });

    // 탭 전환
    function setTab(which) {
      const isSim = which === "sim";
      tabSim.setAttribute("aria-selected", String(isSim));
      viewSim.hidden = !isSim;
      viewDb.hidden = which !== "db";
      tabDb.setAttribute("aria-selected", String(which === "db"));
      document.getElementById("view-library").hidden = which !== "library";
      document.getElementById("tab-library").setAttribute("aria-selected", String(which === "library"));
      const viewApps = document.getElementById("view-apps");
      const tabApps = document.getElementById("tab-apps");
      if (viewApps && tabApps) {
        viewApps.hidden = which !== "apps";
        tabApps.setAttribute("aria-selected", String(which === "apps"));
      }
      if (which === "db" && audit) renderDbList();
    }
    document.getElementById("tab-library").onclick = ()=>setTab("library");
    const tabAppsBtn = document.getElementById("tab-apps");
    if (tabAppsBtn) tabAppsBtn.onclick = () => setTab("apps");
    function renderLibrary() {
      const specs = {
        pill:[
          "핀 아이콘과 이동 시간을 한 줄로 표시 (우하단 발자국)",
          "TO와 한 줄 목적지를 표시 (우하단 발자국)",
          "TO와 긴 목적지를 두 줄로 표시 (우하단 발자국)",
          "닫힌 라임 테두리 · 지도 앱 바로 열기 CTA",
          "짧은 인용문·메모를 큰 본문 두 줄로 표시",
          "긴 인용문·메모를 작은 본문 세 줄(말줄임)로 표시",
          "일정 제목과 불릿 2줄 세부 정보",
          "맥락상 추가 행동 CTA · 좌측 원형 플랫폼 아이콘",
          "긴 CTA 대상명 · 좌우 그라데이션 마스크 + 무한 가로 순환",
          "같은 플랫폼 연속 저장 스택 · 네잎클로버 마스크 + 좌우 스크롤",
          "웹 아티클·긴 텍스트 스택 · 이중 캡슐 + 고불투명 화이트·카드틴트 블랙 + 좌우 스크롤"
        ],
        chunk:["출처 칩과 인용문, 저장 정보","지도 배경과 장소 이름","출처, 제목, 본문 발췌","제목 아래 여러 줄의 메모 (스퀘어클 아웃라인)","저장한 시간·수치 목록 또는 인용문","사진 위 출처·제목·설명","안쪽 미디어와 하단 블러","안쪽 미디어(사진·캡처·회의 등)에 출처 칩과 제목·설명","정사각형 사진과 제목","여러 사진을 겹쳐 표시","미디어 아래 텍스트와 행동 버튼","범용 미디어/녹화 청크 (Discord 등 실제 출처 칩 반영)","원형 이미지를 가로로 겹침","사진을 폴더처럼 모아 표시","이미지와 추가 기호","사진 위 진행 값과 목표 값"]
      };
      const pillSamples = {
        map: { title: "3 min", body: "" },
        "map-destination": { title: "BUS STOP", body: "" },
        "map-destination-max": { title: "restaurant\nrestaurant", body: "" },
        "map-open": { title: "restaurant restaurant", body: "" },
        note: { title: "Your note", body: "Margherita. Stop by when nearby." },
        "note-long": { title: "Your note", body: "“Margherita. Stop by when nearby.” “Margherita. Stop by when nearby.” “Margherita. Stop by...”" },
        calendar: { title: "Lease renewal", body: "Due Jan 15\nAsk about the heater" },
        action: { title: "Frame it in", body: "Camera", platform: "Camera" },
        "action-long": { title: "Send a DM to", body: "Sunday Brew reservations team", platform: "Instagram" },
        content: { title: "Jordan's photo", body: "", sourceApp: "Instagram" },
        text: { title: "Rothko's most\nLatest works", body: "fill the third floor, lit low on purpose. Two of your saves point to that room. fill the third floor, lit low on purpose. Two of your saves point to", sourceApp: "Safari" }
      };
      const pillRefs = ["302-592","302-604","302-617","302-917","302-871","302-1029","302-874","302-672","302-851","302-591","87-995"];
      const chunkRefs = ["223-631","223-640","223-582","32-52","223-613","41-23","41-36","41-51","41-68","38-782","41-93","45-22","45-29","45-41","45-48","45-57"];
      for (const group of ["pill","chunk"]) {
        const gallery=document.getElementById(group+"-gallery");
        gallery.replaceChildren();
        Object.entries(StudioCatalog[group]).forEach(([type,name],i)=>{
          const record=db.saves.find(s=>group==="pill"?db._assetsById.get(s.id)?.pill.kind===type:StudioCatalog.defaults.get(s.id)===type) || db.saves.find(s=>s.kind==="photo") || db.saves[0];
          const card=document.createElement("article"), title=document.createElement("h3"), stage=document.createElement("div"), detail=document.createElement("p");
          title.textContent=name;
          detail.textContent=specs[group][i];
          stage.className="type-stage";
          if(record){
            const sample=structuredClone(record);
            sample.assets={};
            const photos=db.saves.filter(s=>s.kind==="photo" && s.image && s.image!==sample.image).slice(0,2).map(s=>s.image);
            if(group==="chunk") sample.assets.chunk={moreImages:photos,...(type==="ring"?{progress:"3",goal:"9"}:{})};
            if(group==="pill"){
              const preset = pillSamples[type] || {};
              sample.assets.pill = { type, title: preset.title ?? sample.title, body: preset.body ?? sample.body, ...(preset.platform ? { platform: preset.platform } : {}) };
              if (preset.sourceApp) sample.sourceApp = preset.sourceApp;
              if (type === "content" && !sample.image && photos[0]) sample.image = photos[0];
            }
            if(group==="pill") {
              const stackDb = type === "content"
                ? { ...db, saves: [sample, ...photos.map((image, idx) => ({ ...sample, id: "library-" + idx, title: idx === 0 ? "Jordan's reel" : "Jordan's story", assets: {}, kind: "screenshot", savedAt: new Date(Date.parse(sample.savedAt) + (idx + 1) * 60000).toISOString(), image }))] }
                : type === "text"
                ? { ...db, saves: [sample, { ...sample, id: "library-t1", title: "Curator's room notes", body: "Soft overhead tungsten balances the crimson canvas edge. Arrive before noon for quiet viewing.", assets: {}, kind: "link" }, { ...sample, id: "library-t2", title: "Exhibition map & hours", body: "Level 3 South Wing stays open until 8 PM on Wednesdays with guided lighting talks.", assets: {}, kind: "link" }] }
                : db;
              stage.append(StudioCatalog.preview(sample, type, true, stackDb));
            }
            else {
              if (["video","inset-caption"].includes(type)) {
                sample.sourceApp = "Discord";
                sample.title = "Design review";
                sample.assets.chunk.body = "Meeting capture · #product-sync";
                if (!sample.image && photos[0]) sample.image = photos[0];
              }
              StudioCatalog.renderChunk(stage,sample,type,db);
            }
          }
          const meta=document.createElement("small");
          const visual=stage.firstElementChild;
          meta.textContent=[type,visual && (group==="pill"?174:200)+" × "+parseInt(visual.style.height),record?.id].filter(Boolean).join(" · ");
          const refs=group==="pill"?pillRefs:chunkRefs;
          const link=document.createElement("a");
          link.href="https://www.figma.com/design/a43THTQxqVrtzWHShDIzZf/?node-id="+refs[i];
          link.target="_blank";link.rel="noreferrer";link.textContent="Figma 원본 ↗";link.style.display="block";
          card.append(title,stage,detail,meta,link);gallery.append(card);
        });
      }
    }
    tabSim.addEventListener("click", () => setTab("sim"));
    tabDb.addEventListener("click", () => setTab("db"));

    function openRecord(id) {
      const item = audit.items.find(x => x.save.id === id);
      if (!item) return;
      selectedSaveId = id;
      setTab("db");
      renderDbDetail(item);
    }

    const device = document.getElementById("studio-device");
    let screenMode = "current";
    function renderComposition(bundle) {
      if (!bundle) return;
      const hasContext = Boolean(history.length);
      document.getElementById("screen-comparison").hidden = !hasContext;
      const basic = hasContext && screenMode === "base";
      document.getElementById("screen-base").setAttribute("aria-pressed",String(basic));
      document.getElementById("screen-current").setAttribute("aria-pressed",String(!basic));
      const presets = basic ? api.getEntryPresetBundles(entryKey,db) : [];
      const visible = basic ? presets.find(b=>b.spotlightId === bundle.spotlightId) || presets[activeIdx] || presets[0] || bundle : bundle;
      const records = visible.full.saveIds.map(id=>StudioCatalog.recordForDevice(db._savesById.get(id)));
      device.contentWindow?.postMessage({type:"spotial-show-full",bundle:visible.full,records},location.origin);
      fullChunkBadge.textContent = visible.card.titleSummary + " · " + records.length + "건";
    }
    for (const mode of ["base","current"]) {
      document.getElementById("screen-"+mode).onclick = () => { screenMode=mode; renderComposition(bundles[activeIdx]); };
    }
    window.addEventListener("message",event=>{
      if (event.origin===location.origin && event.source===device.contentWindow && event.data?.type==="spotial-full-booted") renderComposition(bundles[activeIdx]);
    });

    function renderHistory() {
      historyBar.hidden = history.length === 0;
      historyTags.replaceChildren();
      history.forEach((text, idx) => {
        const tag = document.createElement("span");
        tag.className = "cur-history-tag";
        tag.textContent = text;
        const del = document.createElement("button");
        del.type = "button";
        del.setAttribute("aria-label", "발화 제거");
        del.textContent = "×";
        del.addEventListener("click", () => {
          history.splice(idx, 1);
          runCuration();
        });
        tag.append(del);
        historyTags.append(tag);
      });
    }

    function renderActiveBundle() {
      const b = bundles[activeIdx];
      if (!b) return;

      // 1) 번들 탭 활성화
      bundleTabs.querySelectorAll(".cur-bundle-tab").forEach((btn, i) => {
        btn.setAttribute("aria-selected", String(i === activeIdx));
      });

      // 2) 상단 맥락전달 동기화
      if (ctxEl && typeof ctxEl.setContent === "function") {
        ctxEl.setContent({
          place: b.context.chips.place,
          time: b.context.chips.time,
          source: b.context.chips.source,
          intent: b.context.chips.intent,
          caption: b.context.text.caption,
          speech: b.context.text.speech,
          highlights: b.context.text.highlights
        }, 0);
        if (typeof ctxEl.replay === "function") ctxEl.replay();
      }

      // 3) 실제 <spotial-card> 렌더링
      if (!cardUnit) {
        cardUnit = document.createElement("spotial-card");
        cardMount.replaceChildren(cardUnit);
      }
      cardUnit.activePaletteId = b.paletteId || "color-a";
      cardUnit.content = {
        ...cardUnit.content,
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
        mediaTotalCount: b.card.mediaTotalCount ?? (b.card.mediaImages?.length || 0),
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
      if (typeof cardUnit.syncContentDom === "function") cardUnit.syncContentDom();
      if (typeof cardUnit.setSummaryPills === "function" && Array.isArray(b.card.pills) && b.card.pills.length) {
        const isLarge = p => p.kind === "content" || p.kind === "text";
        const larges = b.card.pills.filter(isLarge).slice(0, 2);
        const smalls = b.card.pills.filter(p => !isLarge(p)).slice(0, 6 - larges.length * 2);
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
          const node = StudioCatalog.preview(rec, slot.pill.kind, true, db, { ...(slot.pill.override || {}), theme: b.full?.theme });
          node.querySelector(".sp-pill, .sp-text-pill")?.style.setProperty("--pill-glow-pos", slot.glow);
          packed.push({ node, col: slot.col, row: slot.row, rowSpan: slot.rowSpan });
        }
        cardUnit.setSummaryPills(packed);
      }
      if (typeof cardUnit.applyPalette === "function") cardUnit.applyPalette();
      if (typeof cardUnit.setExpanded === "function") cardUnit.setExpanded(cardExpanded, true);
      if (typeof cardUnit.replayGeneration === "function") cardUnit.replayGeneration();
      cardStageLabel.textContent = `#${activeIdx + 1} ${b.card.titleSummary} · 연관성 ${Math.round(b.relevanceScore * 100)}%`;

      // 4) 핵심 Pill 리스트
      const hiSet = new Set(b.full.highlightSaveIds || []);
      pillsStrip.replaceChildren();
      pillCountLabel.textContent = `${b.card.pills.length}개`;
      b.card.pills.forEach((pill, idx, arr) => {
        const record = db._savesById.get(pill.saveId);
        const el = document.createElement("button");
        el.className = "chunk-source";
        const previewEl = StudioCatalog.preview(record, pill.kind, true, db, { ...(pill.override || {}), theme: b.full?.theme });
        if (arr.length > 1) {
          const glowPos = idx === 0 ? "96% 50%" : idx === arr.length - 1 ? "4% 50%" : "50% 95%";
          previewEl.querySelector(".sp-pill, .sp-text-pill")?.style.setProperty("--pill-glow-pos", glowPos);
        }
        el.append(previewEl);
        const label = document.createElement("small");
        label.textContent = pill.saveId + " · " + (StudioCatalog.pill[pill.kind] || pill.kind);
        el.append(label);
        el.onclick = () => openRecord(pill.saveId);
        pillsStrip.append(el);
      });

      // 5) 트레이스 패널 갱신
      traceReason.textContent = b.reason || "—";
      traceSaveIds.replaceChildren();
      b.full.saveIds.forEach((sid) => {
        const chip = document.createElement("button");
        chip.onclick = () => openRecord(sid);
        chip.className = "cur-id-chip" + (hiSet.has(sid) ? " is-hi" : "");
        chip.textContent = sid;
        chip.title = hiSet.has(sid) ? "강조 Pill 우선 항목" : "묶음 포함 항목";
        traceSaveIds.append(chip);
      });

      traceChunks.replaceChildren();
      b.full.chunks.forEach((ch) => {
        const row = document.createElement("div");
        row.className = "cur-chunk-row";
        row.textContent = StudioCatalog.chunk[ch.type] + " · " + ch.saveIds.join(", ");
        traceChunks.append(row);
      });

      // 6) Full 스크린 iframe 즉시 동기화
      renderComposition(b);

      // 7) Spotlight Full 아래 "사용된 앱스크린 관리" 링크 칩 갱신
      const appLinksEl = document.getElementById("cur-appscreen-links");
      const openAllBtn = document.getElementById("open-appscreens-tab");
      if (openAllBtn) {
        openAllBtn.onclick = () => {
          const firstId = b.full.saveIds[0];
          if (firstId) openAppScreenForSave(firstId);
          else setTab("apps");
        };
      }
      if (appLinksEl) {
        appLinksEl.replaceChildren();
        const vasEngine = window.SpotialAppScreens;
        b.full.saveIds.forEach((sid) => {
          const save = db?._savesById?.get(sid);
          if (!save) return;
          const appKey = vasEngine?.detectAppForSave ? vasEngine.detectAppForSave(save) : "";
          const appLabel = vasEngine?.APPS?.[appKey]?.name || save.sourceApp || save.kind;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "cur-id-chip" + (hiSet.has(sid) ? " is-hi" : "");
          btn.textContent = `${sid} · ${appLabel} ↗`;
          btn.title = `${save.title} — 가상 앱스크린 관리에서 열기`;
          btn.onclick = () => openAppScreenForSave(sid);
          appLinksEl.append(btn);
        });
      }
    }

    function renderBundleTabs() {
      bundleTabs.replaceChildren();
      bundleCountBadge.textContent = `${bundles.length}개 묶음 (최대 3)`;
      bundles.forEach((b, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cur-bundle-tab";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(idx === activeIdx));
        btn.innerHTML = `
          <div class="cur-bundle-rank"><span>${idx + 1}위</span><span>${Math.round(b.relevanceScore * 100)}%</span></div>
          <strong></strong>
          <span>${b.full.saveIds.length} saves · ${b.full.chunks.length} chunks</span>
        `;
        btn.querySelector("strong").textContent = b.card.titleSummary;
        btn.addEventListener("click", () => {
          activeIdx = idx;
          renderActiveBundle();
        });
        bundleTabs.append(btn);
      });
    }

    async function runCuration() {
      if (!db) return;
      const version = ++runVersion;
      renderHistory();
      utteranceSubmit.disabled = true;
      runStatus.textContent = history.length ? "큐레이션 중…" : "0ms 프리셋";

      const result = await api.curateWithContext({
        entryKey,
        history,
        mode: engineMode,
        customSystemPrompt: promptArea.value,
        db
      });

      if (version !== runVersion) return;
      utteranceSubmit.disabled = false;
      bundles = result.bundles || [];
      activeIdx = 0;
      screenMode = "current";

      runStatus.dataset.mode = result.usedMode;
      runStatus.textContent =
        result.usedMode === "gemini"
          ? `Gemini · ${result.latencyMs}ms`
          : result.usedMode === "preset"
            ? "0ms 출발 프리셋"
            : `로컬 폴백 · ${result.latencyMs}ms`;
      traceSummary.textContent = `${result.trace} (${result.latencyMs}ms)`;

      const compare = document.getElementById("comparison");
      compare.hidden = !history.length;
      compare.replaceChildren();
      if (history.length) {
        const base = api.getEntryPresetBundles(entryKey, db);
        for (const [heading, items] of [["기본 맥락",base],["추가 맥락 · " + history.at(-1),bundles]]) {
          const col = document.createElement("section");
          const h = document.createElement("h3");
          h.textContent = heading;
          col.append(h);
          for (const item of items) {
            const row = document.createElement("p");
            row.textContent = item.card.titleSummary + " · " + item.full.saveIds.join(", ");
            const copy = document.createElement("small");
            copy.textContent = (items === base ? "기본 안내 · " : result.usedMode === "gemini" ? "Gemini 생성 안내 · " : "로컬 조합 안내 · ") + item.context.text.speech;
            row.append(copy);
            col.append(row);
          }
          if (items !== base) {
            const baseIds = new Set(base.flatMap(b => b.full.saveIds));
            const currentIds = new Set(items.flatMap(b => b.full.saveIds));
            const diff = document.createElement("small");
            diff.textContent = "추가된 원본 · " + ([...currentIds].filter(id=>!baseIds.has(id)).join(", ") || "없음")
              + " / 제외된 원본 · " + ([...baseIds].filter(id=>!currentIds.has(id)).join(", ") || "없음");
            col.append(diff);
          }
          compare.append(col);
        }
      }
      renderBundleTabs();
      renderActiveBundle();
    }

    // 출발 스크린 4종 전환
    entryBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        entryKey = btn.dataset.entry;
        entryBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        runCuration();
      });
    });

    // 엔진 모드 토글 (Gemini vs 로컬 폴백)
    modeGeminiBtn.addEventListener("click", () => {
      engineMode = "gemini";
      modeGeminiBtn.setAttribute("aria-pressed", "true");
      modeFallbackBtn.setAttribute("aria-pressed", "false");
      if (history.length) runCuration();
    });
    modeFallbackBtn.addEventListener("click", () => {
      engineMode = "fallback";
      modeGeminiBtn.setAttribute("aria-pressed", "false");
      modeFallbackBtn.setAttribute("aria-pressed", "true");
      if (history.length) runCuration();
    });

    // 가상 발화 추가
    utteranceForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = utteranceInput.value.trim();
      if (!text) return;
      history.push(text);
      utteranceInput.value = "";
      runCuration();
    });
    utteranceClear.addEventListener("click", () => {
      history = [];
      utteranceInput.value = "";
      runCuration();
    });
    document.querySelectorAll("[data-prompt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        history.push(chip.dataset.prompt);
        runCuration();
      });
    });
    rerunCurateBtn.addEventListener("click", () => runCuration());

    // 맥락칩 / 카드 상태 토글
    ctxModeChips.addEventListener("click", () => {
      ctxEl?.setMode?.("chips");
      ctxModeChips.setAttribute("aria-pressed", "true");
      ctxModeText.setAttribute("aria-pressed", "false");
    });
    ctxModeText.addEventListener("click", () => {
      ctxEl?.setMode?.("text");
      ctxModeChips.setAttribute("aria-pressed", "false");
      ctxModeText.setAttribute("aria-pressed", "true");
    });
    cardStateFeed.addEventListener("click", () => {
      cardExpanded = false;
      cardUnit?.setExpanded?.(false, false);
      cardStateFeed.setAttribute("aria-pressed", "true");
      cardStateSummary.setAttribute("aria-pressed", "false");
    });
    cardStateSummary.addEventListener("click", () => {
      cardExpanded = true;
      cardUnit?.setExpanded?.(true, false);
      cardStateFeed.setAttribute("aria-pressed", "false");
      cardStateSummary.setAttribute("aria-pressed", "true");
    });
    cardReplayGen.addEventListener("click", () => cardUnit?.replayGeneration?.());

    // 번들 JSON 복사
    copyBundleBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify({ entryKey, history, bundles }, null, 2));
        copyStatus.textContent = "번들 JSON이 클립보드에 복사되었습니다.";
      } catch {
        copyStatus.textContent = "클립보드 복사 권한이 필요합니다.";
      }
      window.setTimeout(() => { copyStatus.textContent = ""; }, 2000);
    });

    // ==================== VIEW 2: DB 관리 · 무결성 검수 ====================
    function renderDbStats() {
      if (!audit) return;
      const errCount = audit.items.filter((it) => it.issues.length > 0).length;
      const warnCount = audit.items.filter((it) => it.issues.length === 0 && it.warnings.length > 0).length;
      const okCount = audit.total - errCount - warnCount;
      statTotal.textContent = `전체 ${audit.total}건`;
      statOk.textContent = `정상 ${okCount}건`;
      statErr.textContent = `오류 · 이미지 깨짐 ${errCount}건`;
      statWarn.textContent = `경고 ${warnCount}건`;
    }

    function renderDbList() {
      if (!audit) return;
      const q = dbSearch.value.trim().toLowerCase();
      const filtered = audit.items.filter((item) => {
        if (dbFilter === "error" && item.issues.length === 0) return false;
        if (dbFilter === "warning" && item.warnings.length === 0) return false;
        const hasImage = item.save.image && item.imageStatus !== "broken";
        if (dbFilter === "missing" && hasImage) return false;
        if (dbFilter === "image" && !hasImage) return false;
        if (q) {
          const hay = [
            item.save.id, item.save.title, item.save.sourceApp, item.save.kind,
            item.derived.chunkType, item.save.quote, item.save.body,
            db._placesById.get(item.save.savedAtPlaceId)?.name, item.save.savedAt, item.derived.pill.kind, ...(item.save.tags || [])
          ].filter(Boolean).join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      dbList.replaceChildren();
      if (!filtered.length) {
        dbList.innerHTML = `<p style="padding:20px;margin:0;color:#62675b;font-size:13px">조건에 맞는 DB 항목이 없습니다.</p>`;
        return;
      }

      filtered.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cur-db-item";
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(item.save.id === selectedSaveId));

        const thumb = document.createElement("div");
        thumb.className = "cur-db-thumb";
        if (item.derived.imageUrl && item.imageStatus !== "broken") {
          const img = document.createElement("img");
          img.src = item.derived.imageUrl;
          img.alt = "";
          img.loading = "lazy";
          thumb.append(img);
        } else {
          thumb.textContent = "미등록";
        }

        const info = document.createElement("div");
        info.className = "cur-db-info";
        const top = document.createElement("div");
        top.className = "cur-db-info-top";
        for (const value of [item.save.id, item.save.sourceApp, StudioCatalog.pill[item.derived.pill.kind], StudioCatalog.chunk[item.derived.chunkType]]) {
          const tag = document.createElement("span");
          tag.className = "cur-tag";
          tag.textContent = value;
          top.append(tag);
        }
        const title = document.createElement("strong");
        title.textContent = item.save.title || "(제목 없음)";
        const sub = document.createElement("small");
        sub.textContent = item.save.body || item.save.quote || "본문 없음";
        const when = document.createElement("small");
        when.textContent = [item.save.savedAt, db._placesById.get(item.save.savedAtPlaceId)?.name].filter(Boolean).join(" · ");
        const filename = document.createElement("small");
        const path = "images/saves/" + item.save.id + ".jpg";
        filename.textContent = (item.save.image && item.imageStatus !== "broken" ? "이미지 등록" : "이미지 미등록") + " · " + (item.save.image && !item.save.image.startsWith("data:") ? item.save.image : path);
        info.append(top,title,sub,when,filename);
        btn.append(thumb,info);
        btn.addEventListener("click", () => {
          selectedSaveId = item.save.id;
          renderDbList();
          renderDbDetail(item);
        });
        dbList.append(btn);
      });
    }

    function renderDbDetail(item) {
      const original = item.save;
      dbDetailTitle.textContent = original.id;
      dbDetailChunk.textContent = item.derived ? item.derived.pill.kind + " · " + item.derived.chunkType : "새 원본";
      StudioEditor.edit(dbDetailBody, original, db, async record => {
        const previous = db._savesById.get(original.id);
        const updated = await StudioLibrary.save(record, item.derived ? original : null);
        db = updated || api.indexDatabase({...db,saves:previous ? db.saves.map(s=>s.id===record.id?record:s) : [...db.saves,record]});
        audit = api.auditDatabase(db);
        renderDbStats();
        renderLibrary();
        openRecord(record.id);
        document.getElementById("library-status").textContent = record.id + " 저장 완료";
        await Promise.all([api.verifyAuditImages(audit),runCuration()]);
        renderDbStats();
        renderDbList();
      });
    }

    document.getElementById("new-record").onclick = () => {
      if (!db) return;
      const id = "sv_" + crypto.randomUUID().slice(0,8);
      selectedSaveId = null;
      renderDbList();
      renderDbDetail({save:{id, savedAt:new Date().toISOString(),sourceApp:"",kind:"memo",title:"",body:"",image:null,actions:[],targetPlaceIds:[],entities:{},intents:[],relatedIds:[]}});
    };
    const connect = document.getElementById("connect-db");
    connect.disabled = !window.showOpenFilePicker;
    if (connect.disabled) connect.title = "파일 직접 연결은 데스크톱 Chrome 또는 Edge에서 사용할 수 있습니다.";
    connect.onclick = async () => {
      try {
        const next = await StudioLibrary.connect();
        db = next;
        audit = api.auditDatabase(db);
        renderDbStats();
        renderDbList();
        dbDetailBody.replaceChildren();
        renderLibrary();
        if (db.saves.length) { selectedSaveId=db.saves[0].id; renderDbDetail(audit.items[0]); }
        document.getElementById("storage-mode").textContent = "연결한 DB 파일에 직접 저장";
        document.getElementById("library-status").textContent = "선택한 파일의 데이터로 전환했습니다.";
        await runCuration();
      } catch(e) { if (e.name !== "AbortError") document.getElementById("library-status").textContent=e.message; }
    };

    dbSearch.addEventListener("input", renderDbList);
    dbFilterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        dbFilter = btn.dataset.dbFilter;
        dbFilterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        renderDbList();
      });
    });

    dbRecheckBtn.addEventListener("click", async () => {
      if (!db) return;
      dbRecheckBtn.disabled = true;
      audit = api.auditDatabase(db);
      await api.verifyAuditImages(audit);
      renderDbStats();
      renderDbList();
      dbRecheckBtn.disabled = false;
    });

    dbExportBtn.addEventListener("click", () => {
      if (!db) return;
      const clean = Object.fromEntries(Object.entries(db).filter(([key])=>!key.startsWith("_")));
      const blob = new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "olivia.patched.json";
      a.click();
      URL.revokeObjectURL(url);
    });

    // ==================== 가상 앱스크린 탭 (파일럿 4종) ====================
    function initAppScreensTab() {
      const engine = window.SpotialAppScreens;
      if (!engine || !db) return;
      const appTabsEl = document.getElementById("vas-app-tabs");
      const modeCleanBtn = document.getElementById("vas-mode-clean");
      const modeBoxBtn = document.getElementById("vas-mode-box");
      const saveSelect = document.getElementById("vas-save-select");
      const applySaveBtn = document.getElementById("vas-apply-save");
      const resetPresetBtn = document.getElementById("vas-reset-preset");
      const copyJsonBtn = document.getElementById("vas-copy-json");
      const statusEl = document.getElementById("vas-status");
      const phoneMount = document.getElementById("vas-phone-mount");
      const editorTitle = document.getElementById("vas-editor-title");
      const editorSub = document.getElementById("vas-editor-sub");
      const slotCountEl = document.getElementById("vas-slot-count");
      const slotFieldsEl = document.getElementById("vas-slot-fields");
      const thumbStripEl = document.getElementById("vas-thumb-strip");
      if (!appTabsEl || !phoneMount) return;

      const appIds = Object.keys(engine.APPS);
      let activeApp = appIds[0];
      let boxingMode = false;
      const stateByApp = Object.fromEntries(appIds.map((id) => [id, { ...engine.APPS[id].preset }]));

      // DB 저장물 선택 드롭다운 채우기
      saveSelect.replaceChildren();
      db.saves.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s.id;
        const recApp = engine.detectAppForSave(s);
        opt.textContent = `${s.id} · ${s.sourceApp || s.kind} · ${s.title.slice(0, 28)} → ${engine.APPS[recApp].name}`;
        saveSelect.append(opt);
      });

      function renderPhoneView() {
        phoneMount.replaceChildren(engine.renderPhone(activeApp, stateByApp[activeApp], { boxing: boxingMode }));
      }

      function renderThumbs() {
        thumbStripEl.replaceChildren();
        appIds.forEach((id) => {
          const app = engine.APPS[id];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "vas-thumb-card";
          btn.setAttribute("aria-pressed", String(id === activeApp));
          const vp = document.createElement("div");
          vp.className = "vas-thumb-viewport";
          vp.append(engine.renderPhone(id, stateByApp[id], { boxing: boxingMode }));
          const title = document.createElement("strong");
          title.textContent = app.name;
          const sub = document.createElement("small");
          sub.style.color = "#586050";
          sub.textContent = app.subtitle;
          btn.append(vp, title, sub);
          btn.addEventListener("click", () => {
            activeApp = id;
            renderAll();
          });
          thumbStripEl.append(btn);
        });
      }

      function renderEditor() {
        const app = engine.APPS[activeApp];
        editorTitle.textContent = app.name;
        editorSub.textContent = app.subtitle;
        slotCountEl.textContent = `${app.fields.length} slots`;
        slotFieldsEl.replaceChildren();
        app.fields.forEach((f) => {
          const wrap = document.createElement("label");
          wrap.className = `vas-slot-field ${f.full ? "vas-slot-field--full" : ""}`;
          wrap.textContent = f.label;
          const input = document.createElement(f.type === "textarea" ? "textarea" : "input");
          if (f.type !== "textarea") input.type = "text";
          input.value = stateByApp[activeApp][f.key] ?? "";
          input.addEventListener("input", () => {
            stateByApp[activeApp][f.key] = input.value;
            renderPhoneView();
            renderThumbs();
          });
          wrap.append(input);
          slotFieldsEl.append(wrap);
        });
      }

      function renderTabs() {
        appTabsEl.replaceChildren();
        appIds.forEach((id) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "cur-entry-btn";
          btn.setAttribute("aria-pressed", String(id === activeApp));
          btn.textContent = engine.APPS[id].name;
          btn.addEventListener("click", () => {
            activeApp = id;
            renderAll();
          });
          appTabsEl.append(btn);
        });
        modeCleanBtn.setAttribute("aria-pressed", String(!boxingMode));
        modeBoxBtn.setAttribute("aria-pressed", String(boxingMode));
      }

      function renderAll() {
        renderTabs();
        renderPhoneView();
        renderEditor();
        renderThumbs();
      }

      modeCleanBtn.onclick = () => { boxingMode = false; renderAll(); };
      modeBoxBtn.onclick = () => { boxingMode = true; renderAll(); };
      applySaveBtn.onclick = () => {
        const save = db._savesById.get(saveSelect.value);
        if (!save) return;
        const matchedApp = engine.detectAppForSave(save);
        if (engine.APPS[matchedApp]) activeApp = matchedApp;
        stateByApp[activeApp] = engine.mapSaveToAppScreen(activeApp, save, db);
        statusEl.textContent = `${save.id} 데이터를 ${engine.APPS[activeApp].name} 슬롯에 자동 매핑해 반영했습니다.`;
        renderAll();
      };
      resetPresetBtn.onclick = () => {
        stateByApp[activeApp] = { ...engine.APPS[activeApp].preset };
        statusEl.textContent = `${engine.APPS[activeApp].name} 영어 프리셋으로 초기화했습니다.`;
        renderAll();
      };
      copyJsonBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(JSON.stringify({ app: activeApp, slots: stateByApp[activeApp] }, null, 2));
          statusEl.textContent = "현재 변주 슬롯 JSON을 복사했습니다.";
        } catch {
          statusEl.textContent = "클립보드 복사에 실패했습니다.";
        }
      };

      openAppScreenForSave = (saveId) => {
        const save = db._savesById.get(saveId);
        setTab("apps");
        if (!save) return;
        saveSelect.value = saveId;
        const matchedApp = engine.detectAppForSave(save);
        if (engine.APPS[matchedApp]) activeApp = matchedApp;
        stateByApp[activeApp] = engine.mapSaveToAppScreen(activeApp, save, db);
        statusEl.textContent = `${save.id} (${save.title}) → ${engine.APPS[activeApp].name} 가상 앱스크린으로 이동했습니다.`;
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };

      renderAll();
    }

    // 초기 부트스트랩
    (async () => {
      try {
        await StudioCatalog.load();
        db = await StudioLibrary.open();
        audit = api.auditDatabase(db);
        renderDbStats();
        renderLibrary();
        initAppScreensTab();
        if (db.saves.length) { selectedSaveId=db.saves[0].id; renderDbDetail(audit.items[0]); }
        await runCuration();
        // 백그라운드 이미지 무결성 검사
        await api.verifyAuditImages(audit);
        renderDbStats();
        if (!viewDb.hidden) renderDbList();
      } catch (err) {
        document.getElementById("library-status").textContent = traceSummary.textContent = `DB 로드 실패: ${err.message}`;
      }
    })();
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
