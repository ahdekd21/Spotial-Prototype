(() => {
  function edit(host, source, db, commit) {
    const catalog = window.StudioCatalog;
    const api = window.SpotialCuration;
    let assetTab = "pill";
    const draft = structuredClone(source);
    draft.assets ||= {};
    const form = document.createElement("form");
    form.className = "record-editor";
    form.innerHTML = `
      <h3>저장 원본</h3>
      <div class="record-fields">
        <label>제목<input required name="title"></label>
        <label>출처 서비스<input required name="sourceApp"></label>
        <label>저장 시각 · 시간대<input name="savedAt" required placeholder="2026-12-01T15:00:00+09:00"></label>
        <label>저장 장소<select name="savedAtPlaceId"></select></label>
        <label>데이터 종류<input name="kind" required list="raw-kinds"></label><datalist id="raw-kinds"></datalist>
        <label>기본 조합에 추가<select name="studioGroup"></select></label>
      </div>
      <label>본문<textarea name="body" rows="4"></textarea></label>
      <label>인용문<input name="quote"></label>
      <label>태그<input name="tags" placeholder="쉼표로 구분"></label>
      <fieldset><legend>원본 이미지</legend><img class="raw-image" alt="등록된 원본">
        <small class="filename"></small>
        <label>이미지 경로<input name="image" placeholder="images/saves/…"></label>
        <label>파일 선택 · 교체<input type="file" name="upload" accept="image/png,image/jpeg,image/webp,image/gif,image/avif"></label>
        <button type="button" class="cur-ghost-btn" name="removeImage">이미지 비우기</button>
      </fieldset>
      <h3>에셋 변환</h3>
      <div class="asset-tabs"><button type="button" data-tab="pill">Pill</button><button type="button" data-tab="chunk">Chunk</button></div>
      <div class="asset-settings"><div class="asset-stage"></div><div class="asset-controls">
        <label>유형<select name="assetType"></select></label>
        <label>표시 제목<input name="assetTitle" placeholder="원본 제목 사용"></label>
        <label>표시 본문<textarea name="assetBody" placeholder="원본 인용문 또는 본문 사용"></textarea></label>
        <label>에셋 전용 이미지 경로<input name="assetImage" placeholder="원본 이미지 사용"></label>
        <label hidden>추가 이미지 경로 · 한 줄에 하나<textarea name="moreImages"></textarea></label>
        <label hidden>진행 값<input name="progress"></label><label hidden>목표 값<input name="goal"></label>
      </div></div>
      <div class="settings-footer"><button class="cur-submit-btn">변경 저장</button><output role="status"></output></div>`;
    host.replaceChildren(form);
    const f = form.elements;
    const preview = form.querySelector(".asset-stage");
    const output = form.querySelector("output");
    function options(select, rows) {
      select.replaceChildren(...rows.map(([id,text]) => new Option(text,id)));
    }
    options(f.savedAtPlaceId,[["","장소 미지정"],...db.places.map(p=>[p.id,p.name])]);
    options(f.studioGroup,[["","추가 연결 없음"],...db.spotlights.map(s=>[s.id,s.title])]);
    form.querySelector("datalist").replaceChildren(...[...new Set(db.saves.map(s=>s.kind))].map(k=>new Option(k,k)));
    for (const key of ["title","sourceApp","savedAt","savedAtPlaceId","studioGroup","body","quote","kind"]) f[key].value = draft[key] || "";
    f.tags.value = (draft.tags || []).join(", ");
    const expected = "images/saves/" + draft.id + ".jpg";
    form.querySelector(".filename").textContent = "파일명 규칙 · full-app/public/" + expected;
    const rawImage = form.querySelector(".raw-image");
    f.image.value = draft.image?.startsWith("data:") ? "" : draft.image || "";
    function collect() {
      for (const key of ["title","sourceApp","savedAt","savedAtPlaceId","studioGroup","body","quote","kind"]) {
        if (f[key].value || key in source) draft[key] = f[key].value;
      }
      draft.tags = f.tags.value.split(",").map(t=>t.trim()).filter(Boolean);
    }
    function draw() {
      const a = api.deriveSaveAssets(draft,db);
      if (assetTab === "chunk") catalog.renderChunk(preview,draft,a.chunkType,db);
      else preview.replaceChildren(catalog.preview(draft,a.pill.kind,true,db));
      const type = assetTab === "chunk" && a.chunkType;
      f.moreImages.parentElement.hidden = !["circle","folder","stack"].includes(type);
      f.progress.parentElement.hidden = f.goal.parentElement.hidden = type !== "ring";
      rawImage.hidden = !draft.image;
      if (draft.image) rawImage.src = api.resolveAssetUrl(draft.image);
      else rawImage.removeAttribute("src");
    }
    function showTab() {
      form.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab===assetTab)));
      const custom = draft.assets[assetTab] ||= {};
      options(f.assetType,[["","원본에 따라 자동"],...Object.entries(catalog[assetTab])]);
      f.assetType.value = custom.type || "";
      f.assetTitle.value = custom.title || "";
      f.assetBody.value = custom.body || "";
      f.assetImage.value = custom.image || "";
      f.moreImages.value = (custom.moreImages || []).join("\n");
      f.progress.value = custom.progress || "";
      f.goal.value = custom.goal || "";
      draw();
    }
    form.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{assetTab=b.dataset.tab;showTab();});
    form.oninput = e => {
      if (e.target === f.upload) return;
      collect();
      const custom = draft.assets[assetTab];
      Object.assign(custom,{type:f.assetType.value,title:f.assetTitle.value,body:f.assetBody.value,image:f.assetImage.value,moreImages:f.moreImages.value.split("\n").map(s=>s.trim()).filter(Boolean),progress:f.progress.value,goal:f.goal.value});
      if (e.target===f.image) { draft.image = f.image.value.trim() || null; f.upload.value=""; }
      draw();
    };
    f.removeImage.onclick = () => { f.upload.value=""; f.image.value=""; draft.image=null; draw(); };
    f.upload.onchange = async () => {
      const file = f.upload.files[0];
      if (!file) return;
      form.querySelector("[type=submit],.settings-footer button").disabled = true;
      try {
        draft.image = await window.StudioLibrary.readImage(f.upload);
        f.image.value = "";
        draw();
      } catch(e) { output.textContent=e.message; }
      finally { form.querySelector(".settings-footer button").disabled=false; }
    };
    form.onsubmit = async e => {
      e.preventDefault();
      collect();
      if (!Number.isFinite(Date.parse(draft.savedAt))) { output.textContent="저장 시각과 시간대를 확인하세요."; return; }
      const button = form.querySelector(".settings-footer button");
      button.disabled = true;
      try { await commit(draft); } catch(err) { output.textContent = err.message; } finally { button.disabled=false; }
    };
    showTab();
  }
  window.StudioEditor = {edit};
})();
