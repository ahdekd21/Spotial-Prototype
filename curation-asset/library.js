(() => {
  let cache;
  let file;
  const copy = value => JSON.stringify(value ?? null);
  async function open() {
    cache = await new Promise((resolve, reject) => {
      const req = indexedDB.open("spotial-raw-library", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("saves", {keyPath:"id"});
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const db = await window.SpotialCuration.loadDatabase();
    const edits = await new Promise((resolve,reject) => {
      const req = cache.transaction("saves").objectStore("saves").getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const saves = new Map(db.saves.map(s => [s.id,s]));
    edits.forEach(s => saves.set(s.id,s));
    return window.SpotialCuration.indexDatabase({...db, saves:[...saves.values()]});
  }
  async function readFile(handle) {
    const data = JSON.parse(await (await handle.getFile()).text());
    if (!Array.isArray(data.saves) || !Array.isArray(data.places) || !Array.isArray(data.spotlights)) throw Error("Spotial 로우데이터 DB 파일을 선택하세요.");
    return data;
  }
  async function connect() {
    const [handle] = await window.showOpenFilePicker({types:[{description:"Spotial DB",accept:{"application/json":[".json"]}}]});
    const db = window.SpotialCuration.indexDatabase(await readFile(handle));
    file = handle;
    return db;
  }
  async function save(record, previous) {
    const conflict = "다른 곳에서 이 항목이 변경되었습니다. 목록을 다시 열고 확인하세요.";
    if (file) {
      return navigator.locks.request("spotial-db-file-write", async () => {
        const data = await readFile(file);
        const idx = data.saves.findIndex(s => s.id === record.id);
        if (copy(data.saves[idx]) !== copy(previous)) throw Error(conflict);
        if (idx < 0) data.saves.push(record);
        else data.saves[idx] = record;
        const stream = await file.createWritable();
        await stream.write(JSON.stringify(data,null,2)+"\n");
        await stream.close();
        return window.SpotialCuration.indexDatabase(data);
      });
    }
    await new Promise((resolve,reject) => {
      const tx = cache.transaction("saves","readwrite");
      const store = tx.objectStore("saves");
      const req = store.get(record.id);
      req.onsuccess = () => {
        if (req.result && copy(req.result) !== copy(previous)) { tx.abort(); return; }
        store.put(record);
      };
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || Error(conflict));
      tx.onerror = () => reject(tx.error);
    });
  }
  function readImage(input) {
    const selected = input.files[0];
    if (!selected) return Promise.resolve(null);
    if (!["image/jpeg","image/png","image/webp","image/gif","image/avif"].includes(selected.type)) throw Error("JPG, PNG, WebP, GIF, AVIF 파일을 선택하세요.");
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(selected);
    });
  }
  window.StudioLibrary = {open,connect,save,readImage};
})();
