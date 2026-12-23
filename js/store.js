/* 趨光 — 一次性卡包暫存。
   js/config.js 有填網址時，存在 Google 雲端硬碟（程式在 google/Code.gs）；留空時只存在自己的瀏覽器。
   內容先在瀏覽器裡用 AES-GCM 加密，鑰匙只放在連結的 # 後面，存放端看不到照片。 */
const Store = (() => {
  "use strict";
  const LIFE = 48 * 3600 * 1000;
  const b64 = u => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const rand = n => crypto.getRandomValues(new Uint8Array(n));
  const db = () => new Promise((ok, no) => { const r = indexedDB.open("quguang", 1); r.onupgradeneeded = () => r.result.createObjectStore("packs", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  /* 等整筆交易完成才回傳，確保「取出並刪除」不會只做一半 */
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("packs", mode); let out; fn(t.objectStore("packs"), v => out = v); t.oncomplete = () => { d.close(); ok(out); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
  const lock = async (key, obj) => { const iv = rand(12); return { iv, data: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj))) }; };
  const unlock = async (key, box) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: box.iv }, key, box.data)));
  const keyOf = raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  const sweep = () => tx("readwrite", s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (c.value.exp <= Date.now()) c.delete(); c.continue(); }; });

  /* ---------- 雲端 ---------- */
  const cloud = typeof CLOUD_URL === "string" && CLOUD_URL.trim(), text = b => b64(b.iv) + "." + b64(new Uint8Array(b.data)), box = t => { const [iv, data] = t.split("."); return { iv: un64(iv), data: un64(data) }; };
  /* why：net 連不上、full 暫存區滿了、big 太大、fail 其他 */
  const oops = why => Object.assign(new Error("cloud: " + why), { why });
  async function call(q) { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 90000); let r;
    /* 不加自訂標頭，瀏覽器才不會先送一次 Google 小程式不支援的預檢請求 */
    try { const a = await fetch(cloud, { method: "POST", body: JSON.stringify(q), signal: stop.signal }); if (!a.ok) throw 0; r = await a.json(); } catch { throw oops("net"); } finally { clearTimeout(t); }
    if (r.error) throw oops(r.error); return r; }
  /* 同一個分頁重試時要用同一個代號，暫存區才認得是同一個人 */
  const who = {};

  return {
    LIFE, cloud: !!cloud,
    async put(head, body) { const raw = rand(16), key = await keyOf(raw), id = b64(rand(9)), h = await lock(key, head), b = await lock(key, body);
      if (cloud) await call({ act: "put", id, head: text(h), body: text(b) }); else { await sweep(); await tx("readwrite", s => { s.add({ id, exp: Date.now() + LIFE, head: h, body: b }); }); }
      return id + "." + b64(raw); },
    /* 只看包裝，不會消耗這包 */
    async head(token) { const [id, k] = token.split("."), key = await keyOf(un64(k));
      if (cloud) { const r = await call({ act: "head", id }); return r.head ? unlock(key, box(r.head)) : null; }
      const rec = await tx("readonly", (s, r) => { s.get(id).onsuccess = e => r(e.target.result); }); return !rec || rec.exp <= Date.now() ? null : unlock(key, rec.head); },
    /* 取出並刪除，只有第一個人拿得到 */
    async claim(token) { const [id, k] = token.split("."), key = await keyOf(un64(k));
      if (cloud) { const me = who[id] = who[id] || b64(rand(16)), r = await call({ act: "claim", id, who: me }); if (!r.body) return null; const out = await unlock(key, box(r.body)); call({ act: "done", id, who: me }).catch(() => {}); return out; }
      const rec = await tx("readwrite", (s, r) => { s.get(id).onsuccess = e => { r(e.target.result); s.delete(id); }; }); return !rec || rec.exp <= Date.now() ? null : unlock(key, rec.body); },
    sweep
  };
})();
