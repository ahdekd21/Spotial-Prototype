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
    const fullFrame = document.getElementById("curation-full-frame");
    const fullChunkBadge = document.getElementById("full-chunk-badge");
    const reloadFullBtn = document.getElementById("reload-full");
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
    let fullReady = false;
    let dbFilter = "all";
    let selectedSaveId = null;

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
      tabDb.setAttribute("aria-selected", String(!isSim));
      viewSim.hidden = !isSim;
      viewDb.hidden = isSim;
      if (!isSim && audit) renderDbList();
    }
    tabSim.addEventListener("click", () => setTab("sim"));
    tabDb.addEventListener("click", () => setTab("db"));

    // Full iframe 준비 신호 수신
    window.addEventListener("message", (e) => {
      const msg = e.data;
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "spotial-full-booted") {
        fullReady = true;
        syncFullIframe();
      }
    });
    fullFrame.addEventListener("load", () => {
      fullReady = true;
      window.setTimeout(syncFullIframe, 120);
    });
    reloadFullBtn.addEventListener("click", () => {
      fullReady = false;
      const b = bundles[activeIdx];
      fullFrame.src = `full-app/dist/index.html#/full?id=${encodeURIComponent(b?.spotlightId || "sp_bondi")}&t=${Date.now()}`;
    });

    function syncFullIframe() {
      const b = bundles[activeIdx];
      if (!b || !fullReady || !fullFrame.contentWindow) return;
      fullFrame.contentWindow.postMessage({ type: "spotial-show-full", bundle: b.full }, "*");
      fullChunkBadge.textContent = `${b.full.chunks.length}청크 · ${b.full.saveIds.length}건 연동`;
    }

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
        distance: b.card.distance,
        placeName: b.card.placeName,
        address: b.card.address,
        hours: b.card.hours,
        checkLine2: b.card.checkLine2,
        noteLabel: b.card.noteLabel,
        noteQuote: b.card.noteQuote,
        actionLabel: b.card.actionLabel,
        photoLabel: b.card.photoLabel
      };
      if (typeof cardUnit.syncContentDom === "function") cardUnit.syncContentDom();
      if (typeof cardUnit.applyPalette === "function") cardUnit.applyPalette();
      if (typeof cardUnit.setExpanded === "function") cardUnit.setExpanded(cardExpanded, true);
      if (typeof cardUnit.replayGeneration === "function") cardUnit.replayGeneration();
      cardStageLabel.textContent = `#${activeIdx + 1} ${b.card.titleSummary} · 연관성 ${Math.round(b.relevanceScore * 100)}%`;

      // 4) 핵심 Pill 리스트
      const hiSet = new Set(b.full.highlightSaveIds || []);
      pillsStrip.replaceChildren();
      pillCountLabel.textContent = `${b.card.pills.length}개`;
      b.card.pills.forEach((pill) => {
        const el = document.createElement("div");
        el.className = "cur-pill-card" + (hiSet.has(pill.saveId) ? " is-highlight" : "");
        const thumb = document.createElement("div");
        thumb.className = "cur-pill-thumb";
        if (pill.imageUrl) {
          const img = document.createElement("img");
          img.src = pill.imageUrl;
          img.alt = "";
          thumb.append(img);
        } else {
          thumb.textContent = pill.kind.toUpperCase();
        }
        const meta = document.createElement("div");
        meta.className = "cur-pill-meta";
        const badge = document.createElement("span");
        badge.className = "cur-pill-badge";
        badge.textContent = `${pill.badge} · ${pill.kind}`;
        const title = document.createElement("b");
        title.textContent = pill.label;
        const sub = document.createElement("small");
        sub.textContent = pill.sub || pill.quote || pill.saveId;
        meta.append(badge, title, sub);
        el.append(thumb, meta);
        pillsStrip.append(el);
      });

      // 5) 트레이스 패널 갱신
      traceReason.textContent = b.reason || "—";
      traceSaveIds.replaceChildren();
      b.full.saveIds.forEach((sid) => {
        const chip = document.createElement("span");
        chip.className = "cur-id-chip" + (hiSet.has(sid) ? " is-hi" : "");
        chip.textContent = sid;
        chip.title = hiSet.has(sid) ? "강조 Pill 우선 항목" : "묶음 포함 항목";
        traceSaveIds.append(chip);
      });

      traceChunks.replaceChildren();
      b.full.chunks.forEach((ch) => {
        const row = document.createElement("div");
        row.className = "cur-chunk-row";
        row.innerHTML = `<b>${ch.type}</b><span>${ch.saveIds.join(", ")}</span>`;
        traceChunks.append(row);
      });

      // 6) Full 스크린 iframe 즉시 동기화
      syncFullIframe();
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

      utteranceSubmit.disabled = false;
      bundles = result.bundles || [];
      activeIdx = 0;

      runStatus.dataset.mode = result.usedMode;
      runStatus.textContent =
        result.usedMode === "gemini"
          ? `Gemini · ${result.latencyMs}ms`
          : result.usedMode === "preset"
            ? "0ms 출발 프리셋"
            : `로컬 폴백 · ${result.latencyMs}ms`;
      traceSummary.textContent = `${result.trace} (${result.latencyMs}ms)`;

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
      const okCount = audit.total - errCount;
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
        if (dbFilter === "image" && !item.save.image) return false;
        if (q) {
          const hay = [
            item.save.id, item.save.title, item.save.sourceApp, item.save.kind,
            item.derived.chunkType, item.save.quote, item.save.body,
            ...(item.save.tags || [])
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
          thumb.textContent = item.imageStatus === "broken" ? "404" : "NONE";
        }

        const info = document.createElement("div");
        info.className = "cur-db-info";
        const top = document.createElement("div");
        top.className = "cur-db-info-top";
        top.innerHTML = `
          <span class="cur-tag">${item.save.id}</span>
          <span class="cur-tag is-chunk">${item.derived.chunkType}</span>
          <span class="cur-tag">${item.save.sourceApp || "—"}</span>
        `;
        const title = document.createElement("strong");
        title.textContent = item.save.title || "(제목 없음)";
        const sub = document.createElement("small");
        sub.textContent = item.derived.pill.sub || item.save.body || "—";
        info.append(top, title, sub);

        const statusTag = document.createElement("span");
        if (item.issues.length) {
          statusTag.className = "cur-tag is-err";
          statusTag.textContent = `오류 ${item.issues.length}`;
        } else if (item.warnings.length) {
          statusTag.className = "cur-tag is-warn";
          statusTag.textContent = `경고 ${item.warnings.length}`;
        } else {
          statusTag.className = "cur-tag is-ok";
          statusTag.textContent = "정상";
        }

        btn.append(thumb, info, statusTag);
        btn.addEventListener("click", () => {
          selectedSaveId = item.save.id;
          renderDbList();
          renderDbDetail(item);
        });
        dbList.append(btn);
      });
    }

    function renderDbDetail(item) {
      const s = item.save;
      const d = item.derived;
      dbDetailTitle.textContent = `${s.id} · ${s.sourceApp || "Saved"}`;
      dbDetailChunk.textContent = `Full: ${d.chunkType} / Pill: ${d.pill.kind}`;

      const issuesHtml = [
        ...item.issues.map((msg) => `<div class="cur-issue-line">오류: ${msg}</div>`),
        ...item.warnings.map((msg) => `<div class="cur-warn-line">참고: ${msg}</div>`)
      ].join("") || `<div class="cur-tag is-ok" style="display:inline-block;padding:4px 9px">모든 무결성 검사 통과</div>`;

      dbDetailBody.innerHTML = `
        <div class="cur-detail-preview">
          <div class="cur-detail-img">${d.imageUrl ? `<img src="${d.imageUrl}" alt="">` : "등록된 이미지 없음"}</div>
          <div style="font-size:11px;color:#9ea695">이미지 경로: ${s.image || "(없음)"} · 상태: ${item.imageStatus}</div>
          <div class="cur-pill-card is-highlight">
            <div class="cur-pill-meta">
              <span class="cur-pill-badge">사전 세팅 Pill · ${d.pill.badge} (${d.pill.kind})</span>
              <b>${d.pill.label}</b>
              <small>${d.pill.sub || d.pill.quote || "—"}</small>
            </div>
          </div>
        </div>
        <div class="cur-issues-box">${issuesHtml}</div>
        <label>제목 (title)<input id="ed-title" type="text"></label>
        <div class="field-grid">
          <label>출처 앱 (sourceApp)<input id="ed-app" type="text"></label>
          <label>유형 (kind)<input id="ed-kind" type="text"></label>
        </div>
        <label>이미지 경로 (image)<input id="ed-image" type="text"></label>
        <label>인용문 (quote)<input id="ed-quote" type="text"></label>
        <label>본문 (body)<textarea id="ed-body" rows="3"></textarea></label>
        <label>태그 (쉼표 구분)<input id="ed-tags" type="text"></label>
        <button type="button" id="ed-apply" class="cur-submit-btn" style="padding:10px">임시 DB 반영 & 재검사</button>
      `;

      dbDetailBody.querySelector("#ed-title").value = s.title || "";
      dbDetailBody.querySelector("#ed-app").value = s.sourceApp || "";
      dbDetailBody.querySelector("#ed-kind").value = s.kind || "";
      dbDetailBody.querySelector("#ed-image").value = s.image || "";
      dbDetailBody.querySelector("#ed-quote").value = s.quote || "";
      dbDetailBody.querySelector("#ed-body").value = s.body || "";
      dbDetailBody.querySelector("#ed-tags").value = (s.tags || []).join(", ");

      dbDetailBody.querySelector("#ed-apply").addEventListener("click", async () => {
        s.title = dbDetailBody.querySelector("#ed-title").value.trim();
        s.sourceApp = dbDetailBody.querySelector("#ed-app").value.trim();
        s.kind = dbDetailBody.querySelector("#ed-kind").value.trim();
        s.image = dbDetailBody.querySelector("#ed-image").value.trim() || null;
        s.quote = dbDetailBody.querySelector("#ed-quote").value.trim() || undefined;
        s.body = dbDetailBody.querySelector("#ed-body").value;
        s.tags = dbDetailBody.querySelector("#ed-tags").value.split(",").map((t) => t.trim()).filter(Boolean);

        db = api.indexDatabase(db);
        audit = api.auditDatabase(db);
        await api.verifyAuditImages(audit);
        renderDbStats();
        renderDbList();
        const refreshed = audit.items.find((x) => x.save.id === s.id);
        if (refreshed) renderDbDetail(refreshed);
        runCuration();
      });
    }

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
      const clean = {
        meta: db.meta,
        now: db.now,
        persona: db.persona,
        places: db.places,
        people: db.people,
        saves: db.saves,
        spotlights: db.spotlights,
        entryContexts: db.entryContexts,
        guideQueries: db.guideQueries
      };
      const blob = new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "olivia.patched.json";
      a.click();
      URL.revokeObjectURL(url);
    });

    // 초기 부트스트랩
    (async () => {
      try {
        db = await api.loadDatabase();
        audit = api.auditDatabase(db);
        renderDbStats();
        await runCuration();
        // 백그라운드 이미지 무결성 검사
        await api.verifyAuditImages(audit);
        renderDbStats();
        if (!viewDb.hidden) renderDbList();
      } catch (err) {
        traceSummary.textContent = `DB 로드 실패: ${err.message}`;
      }
    })();
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
