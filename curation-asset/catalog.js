(() => {
  const pill = { map: "Map · Time", note: "Note · Short", calendar: "Calendar", action: "Action", content: "Content · Stack", "note-long":"Note · Long", "map-destination":"Map · Destination", "map-destination-max":"Map · Destination Max", "map-open":"Map · Open" };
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
  const heights = { "map-pill":92, "note-pill":90, "calendar-pill":90, "content-pill":180, "action-pill":88,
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
  function preview(save, type, isPill, db) {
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
    el.style.height = (heights[key] || 200) + "px";
    const template = templates.getElementById(key);
    el.append(template.content.cloneNode(true));
    const custom = save.assets?.pill || {};
    const place = db._placesById.get(save.targetPlaceIds?.[0] || save.savedAtPlaceId);
    const body = custom.body || save.quote || save.body || "";
    const fields = { title: custom.title || save.title, body, source: save.sourceApp, date: save.savedAt?.replace("T"," ").slice(0,16),
      place: place?.name, action: save.actions?.find(a => a.type !== "source_view")?.label,
      progress: custom.progress || save.entities?.progress, goal: custom.goal || save.entities?.goal };
    body.split("\n").forEach((line,i) => { fields["line"+i] = line; });
    for (const node of el.querySelectorAll("[data-field]")) {
      node.textContent = fields[node.dataset.field] ?? "";
      node.title = node.textContent;
    }
    const photos = [custom.image || save.image, ...(custom.moreImages || [])];
    for (const [index,img] of [...el.querySelectorAll("[data-photo]")].entries()) {
      const image = photos[index];
      if (image) img.src = window.SpotialCuration.resolveAssetUrl(image);
      else img.hidden = true;
    }
    const title = el.querySelector('[data-field=title]');
    const label = text => Object.assign(document.createElement("span"),{textContent:text});
    if(base==="map" && type!=="map"){
      const target = custom.title || place?.name || save.title;
      title.replaceChildren(label(type==="map-open"?"Open in Maps ↗":"TO"),label(target));
      el.style.height = type==="map-open"?"88px":"92px";
    } else if(type==="map") title.textContent=custom.title || save.entities?.walkTime || save.title;
    if(type==="action"){
      const act=save.actions?.find(a=>!["source_view","open_source"].includes(a.type));
      el.replaceChildren();
      const glyph=label(custom.platform || save.sourceApp || "↗");glyph.className="pill-glyph";
      const copy=document.createElement("div");copy.className="cta-copy";
      for(const value of [custom.title || act?.label || save.title,custom.body || place?.name || save.sourceApp]){
        const line=document.createElement("div"), track=document.createElement("span");
        track.append(label(value));line.append(track);copy.append(line);
        requestAnimationFrame(()=>{if(!el.isConnected)return;const observer=new ResizeObserver(()=>{
          const first=track.firstElementChild;
          if(!line.clientWidth)return;
          const overflow=first.scrollWidth>line.clientWidth;
          if(overflow && track.children.length===1){const clone=first.cloneNode(true);clone.setAttribute("aria-hidden","true");track.append(clone);}
          track.classList.toggle("moving",overflow);
          track.style.setProperty("--duration",((first.scrollWidth+24)/22)+"s");
          if(!overflow && track.children.length>1)track.lastChild.remove();
        });observer.observe(line);});
      }
      el.append(glyph,copy);
    }
    if(type==="content"){
      const members=contentStack(save,db);
      const image=el.querySelector(".content-photo");
      const badge=label(save.sourceApp);badge.className="stack-source";
      const counter=label("");counter.className="stack-counter";
      el.querySelectorAll('[data-name="Group"],[data-name="IGM"]').forEach(n=>n.hidden=true);
      el.append(badge,counter);
      let at=0;
      function show(){
        const item=members[at], path=item.assets?.pill?.image || item.image;
        image.hidden=!path;
        if(path)image.src=window.SpotialCuration.resolveAssetUrl(path);
        title.textContent=item.assets?.pill?.title || item.title;
        counter.textContent=members.length>1?(at+1)+" / "+members.length:"";
      }
      show();
      if(members.length>1){
        el.tabIndex=0;el.setAttribute("aria-label",save.sourceApp+" 저장 묶음 · 다음 저장 보기");
        const next=event=>{event.preventDefault();event.stopPropagation();at=(at+1)%members.length;show();};
        el.onclick=next;el.onkeydown=event=>{if(["Enter"," ","ArrowRight"].includes(event.key))next(event);};
      }
    }
    return el;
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
  window.StudioCatalog = { pill, chunk, defaults, contentStack, preview, load, renderChunk, recordForDevice };
})();
