/* 趨光 — 開包流程、做包、送包 */
(() => {
  "use strict";
  const $ = s => document.querySelector(s), NUM = ["1", "2", "3", "4", "5"];
  const views = { open: $("#open-view"), make: $("#make-view"), sent: $("#sent-view") };
  const pick = (a, n) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  const show = v => { for (const k in views) views[k].hidden = k !== v; const trying = v === "open" && !!now && now.kind === "try"; $("#back").hidden = !trying; $("#to-make").hidden = v === "make" || trying; Stage && Stage.run(v !== "make"); scrollTo(0, 0); };
  let route = 0, now = null, backTo = 0;   /* now：目前這包 { label, cards, kind } */

  /* ---------- 文字與按鈕 ---------- */
  const say = (lead = "", sub = "") => { $("#lead").textContent = lead; const s = $("#sub"); s.textContent = ""; s.append(sub); };
  const acts = (...b) => { const kept = document.activeElement && $("#acts").contains(document.activeElement); $("#acts").replaceChildren(...b.map(([t, fn, quiet]) => { const e = document.createElement(typeof fn === "string" ? "a" : "button"); e.className = quiet ? "link" : "btn"; e.textContent = t; if (typeof fn === "string") e.href = fn; else { e.type = "button"; e.onclick = () => { Sound.wake(); fn(); }; } return e; })); if (kept && b.length) $("#acts").firstChild.focus(); };
  /* 卡名已經印在卡上，這裡只補一句話；讀屏時仍會唸出卡名 */
  const caption = c => { say(c.line || (c.isFoil ? "這張是閃卡" : "")); if (c.name) { const s = document.createElement("span"); s.className = "sr"; s.textContent = c.name + "。"; $("#lead").prepend(s); } };

  function onPhase(p, i) {
    if (views.open.hidden) return; const cs = Stage.cards, c = cs[i] && cs[i].c, skip = now && now.kind === "try" ? [["直接看 5 張", Stage.skip, true]] : [];
    if (p === "sealed") { say("沿著上緣滑過去，撕開它"); acts(["撕開", Stage.open], ...skip); }
    else if (p === "opening" || p === "gather" || p === "hush") { say(); acts(); }
    else if (p === "facedown") { say(c.isFoil ? "最後一張" : "", i === 0 ? "點一下卡片，翻過來" : ""); acts(["翻開", Stage.flip], ...skip); }
    else if (p === "turning") acts();
    else if (p === "faceup") { caption(c); i === cs.length - 1 ? acts(["看全部 5 張", () => Stage.next()]) : acts(["下一張", () => Stage.next()], ...skip); }
    else if (p === "passing") { say(); }
    else if (p === "final") ending();
  }
  function ending() { say(now.kind === "official" ? "這包的 5 張" : now.label.name, "點一張卡，拿近看");
    if (now.kind === "official") acts(["再開一包", official]);
    else if (now.kind === "try") acts(["再撕一次", () => begin(now)]);
    else { say(now.label.name, "關掉這個頁面，這包就清空了"); acts(["再撕一次", () => begin(now)]); } }
  function onLook(i) { if (Stage.phase !== "final") return; i >= 0 ? caption(Stage.cards[i].c) : ending(); }

  /* ---------- 開包 ---------- */
  async function begin(p) { const me = ++route; now = p; show("open"); say(); acts(); await Art.fontFor(p.label.name + p.label.from + p.cards.map(c => (c.name || "") + (c.line || "")).join("")); if (me !== route) return;
    /* 隨機閃卡每次撕都重抽；閃卡一律壓軸 */
    const f = p.foil >= 0 ? p.foil : Math.floor(Math.random() * p.cards.length), rest = p.cards.filter((_, i) => i !== f), list = [...(p.kind === "official" ? rest : pick(rest, rest.length)), p.cards[f]].map((c, i) => ({ ...c, film: p.label.film, isFoil: i === p.cards.length - 1 }));
    const shown = Stage.showPack(p.label); setTimeout(() => me === route && Stage.arm(list), 60); return shown; }
  function official() { const M = Art.MOTHS.map((m, i) => ({ ...m, idx: `${i + 1}／${Art.MOTHS.length}` })); return begin({ kind: "official", label: { official: true, film: "plum", name: "趨光", from: "" }, cards: [...pick(M.filter(m => !m.foil), 4), ...pick(M.filter(m => m.foil), 1)], foil: 4 }); }
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  async function gift(token) { const me = ++route; now = null; show("open"); say(Store.cloud ? "正在找這包卡" : ""); acts(); let h = null, net = false; try { h = await Store.head(token); } catch (e) { net = !!e.why && e.why !== "bad"; } if (me !== route) return;
    if (net) { Stage.clear(); Stage.run(true); say("現在連不上", "可能是網路不穩，等一下再試一次。"); acts(["再試一次", () => gift(token)]); return; }
    if (!h) { Stage.clear(); Stage.run(true); say("這包已經空了", "可能有人開過，或是超過 48 小時清空了。"); acts(["開一包趨光", "#"]); return; }
    await Art.fontFor(h.name + h.from); if (me !== route) return; await Stage.showPack(h, { locked: true }); if (me !== route) return;
    say(h.from ? `${h.from}送你一包卡` : "有人送你一包卡", "只能開一次，關掉頁面就清空"); const take = async () => { acts(); say("正在取出卡片");
      try { const b = await Store.claim(token); if (me !== route) return; if (!b) return gift(token); const cards = await Promise.all(b.cards.map(async c => ({ ...c, custom: true, graded: true, img: await loadImg(c.src) }))); if (me !== route) return;
        const f = b.foil >= 0 ? b.foil : Math.floor(Math.random() * 5); now = { kind: "gift", label: h, cards, foil: f }; await Art.fontFor(cards.map(c => c.name + c.line).join("")); if (me !== route) return;
        Stage.arm([...pick(cards.filter((_, i) => i !== f), 4), cards[f]].map((c, i) => ({ ...c, film: h.film, isFoil: i === 4 }))); Stage.unlock(); }
      catch (e) { console.error(e); if (me === route && e.why) { say("網路斷了一下", "先別關掉頁面，10 分鐘內都可以再試。"); acts(["再試一次", take]); } else if (me === route) { say("卡片取不出來", "連結可能不完整，請對方重新複製一次。"); acts(["開一包趨光", "#"]); } } }; acts(["收下這包", take]); }

  /* ---------- 做包 ---------- */
  const mk = () => ({ img: null, name: "", line: "", fx: .5, fy: .5, zoom: 1, custom: true });
  const D = { cards: Array.from({ length: 5 }, mk), sel: 0, mode: "pick", foil: 4, name: "", from: "", film: "plum", copies: 1 };
  const isFoil = i => D.mode === "pick" && D.foil === i, big = $("#big");
  D.cards.forEach((_, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "slot"; b.onclick = () => { D.sel = i; paint(); if (!D.cards[i].img) $("#file").click(); }; $("#slots").append(b);
    const n = document.createElement("button"); n.type = "button"; n.textContent = NUM[i]; n.onclick = () => { D.foil = i; paint(1); }; $("#foil-nums").append(n); });
  for (const k in Art.FILMS) { const b = document.createElement("button"); b.type = "button"; b.style.setProperty("--c", Art.FILMS[k].c); b.setAttribute("aria-label", Art.FILMS[k].name); b.title = Art.FILMS[k].name; b.onclick = () => { D.film = k; paint(); }; b.dataset.k = k; $("#films").append(b); }
  function slot(i) { const c = D.cards[i], b = $("#slots").children[i]; b.classList.toggle("has", !!c.img); b.classList.toggle("foil", !!c.img && isFoil(i)); b.setAttribute("aria-pressed", i === D.sel); b.setAttribute("aria-label", `第 ${NUM[i]} 張${c.img ? "" : "，還沒放照片"}${isFoil(i) ? "，閃卡" : ""}`);
    if (c.img) b.replaceChildren(Art.drawCard({ ...c, film: D.film }, { foil: isFoil(i), scale: .4 }).color); else { const s = document.createElement("span"); s.className = "no"; s.textContent = NUM[i]; b.replaceChildren(s); } }
  function bigCard() { const c = D.cards[D.sel], g = big.getContext("2d"); g.clearRect(0, 0, 600, 840); g.drawImage(Art.drawCard({ ...c, film: D.film }, { foil: isFoil(D.sel), scale: 2 / 3 }).color, 0, 0, 600, 840); if (!c.img) { g.fillStyle = "rgba(255,231,196,.05)"; g.fillRect(29, 29, 542, 640); g.fillStyle = "#9a8f9f"; g.textAlign = "center"; g.font = '400 30px "Iansui","PingFang TC",sans-serif'; g.fillText("這裡放照片", 300, 356); }
    big.classList.toggle("pan", !!c.img); $("#big-tip").textContent = c.img ? "拖曳照片可以調整位置。" : "可以一次選好幾張，會依序放進空格。"; }
  function paint(all) { const c = D.cards[D.sel]; D.cards.forEach((_, i) => slot(i)); bigCard(); $("#card-legend").textContent = `第 ${NUM[D.sel]} 張卡`; $("#pick").textContent = c.img ? "換照片" : "選照片"; $("#drop").hidden = $("#zoom-f").hidden = !c.img; $("#zoom").value = c.zoom; $("#c-name").value = c.name; $("#c-line").value = c.line;
    $("#foil-nums").hidden = D.mode !== "pick"; [...$("#foil-nums").children].forEach((b, i) => { b.setAttribute("aria-pressed", D.foil === i); b.setAttribute("aria-label", `第 ${NUM[i]} 張當閃卡`); }); $("#foil-tip").textContent = D.mode === "pick" ? `第 ${NUM[D.foil]} 張會最後出場，全場轉暗，只照著它。` : "撕開時才抽，你也不會知道是哪一張。"; [...$("#films").children].forEach(b => b.setAttribute("aria-pressed", b.dataset.k === D.film)); $("#copies").textContent = D.copies; }
  let q = 0; const soon = () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => { slot(D.sel); bigCard(); }); };
  /* 中文字型是分段下載的，字到了再畫一次 */
  const typed = e => { soon(); Art.fontFor(e.target.value).then(soon); };
  $("#c-name").oninput = e => { D.cards[D.sel].name = e.target.value; typed(e); }; $("#c-line").oninput = e => { D.cards[D.sel].line = e.target.value; typed(e); }; $("#zoom").oninput = e => { D.cards[D.sel].zoom = +e.target.value; soon(); };
  $("#p-name").oninput = e => D.name = e.target.value; $("#p-from").oninput = e => D.from = e.target.value;
  document.querySelectorAll("[name=foil]").forEach(r => r.onchange = () => { D.mode = r.value; paint(); });
  $("#pick").onclick = () => $("#file").click(); $("#drop").onclick = () => { Object.assign(D.cards[D.sel], { img: null, zoom: 1, fx: .5, fy: .5 }); paint(); };
  $("#less").onclick = () => { D.copies = Math.max(1, D.copies - 1); paint(); }; $("#more").onclick = () => { D.copies = Math.min(10, D.copies + 1); paint(); };
  /* 先縮到 1600px，手機的大照片才不會吃光記憶體 */
  async function read(file) { const u = URL.createObjectURL(file); try { const i = await loadImg(u), k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, i.naturalWidth * k); c.height = Math.max(1, i.naturalHeight * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); } }
  async function take(files) { files = [...files]; if (!files.length) return; const seats = [D.sel, ...D.cards.map((_, i) => i).filter(i => i !== D.sel && !D.cards[i].img)]; let bad = 0, n = 0; $("#seal-msg").textContent = "";
    for (const f of files) { if (n >= seats.length) break; try { const img = await read(f); Object.assign(D.cards[seats[n++]], { img, zoom: 1, fx: .5, fy: .5 }); } catch { bad++; } } paint(); if (bad) $("#big-tip").textContent = `有 ${bad} 個檔案打不開，請改用 JPG 或 PNG。`; }
  $("#file").onchange = e => { const f = [...e.target.files]; e.target.value = ""; take(f); };
  views.make.addEventListener("dragover", e => e.preventDefault()); views.make.addEventListener("drop", e => { e.preventDefault(); take([...e.dataTransfer.files].filter(f => f.type.startsWith("image/"))); });
  let pan = null; big.onpointerdown = e => { const c = D.cards[D.sel]; if (!c.img) return $("#file").click(); pan = { x: e.clientX, y: e.clientY, fx: c.fx, fy: c.fy }; big.setPointerCapture(e.pointerId); };
  big.onpointermove = e => { if (!pan) return; const c = D.cards[D.sel], P = Art.PH, s = Art.CW / big.getBoundingClientRect().width, k = Math.max(P.w / c.img.width, P.h / c.img.height) * c.zoom, ox = c.img.width * k - P.w, oy = c.img.height * k - P.h; if (ox > 1) c.fx = Art.clamp(pan.fx - (e.clientX - pan.x) * s / ox); if (oy > 1) c.fy = Art.clamp(pan.fy - (e.clientY - pan.y) * s / oy); soon(); };
  big.onpointerup = big.onpointercancel = () => pan = null;

  const label = () => ({ name: D.name.trim() || "給你的光", from: D.from.trim(), film: D.film });
  const full = () => { const n = D.cards.filter(c => !c.img).length; $("#seal-msg").textContent = n ? `還差 ${n} 張照片。` : ""; if (n) { D.sel = D.cards.findIndex(c => !c.img); paint(); } return !n; };
  $("#try").onclick = () => { if (!full()) return; Sound.wake(); backTo = scrollY; history.pushState(null, "", "#try"); begin({ kind: "try", label: label(), cards: D.cards.map(c => ({ ...c })), foil: D.mode === "pick" ? D.foil : -1 }); };
  $("#seal").onclick = async () => { if (!full()) return; const b = $("#seal"); b.disabled = true; $("#seal-msg").textContent = "正在封包"; await new Promise(r => setTimeout(r, 30));
    try { const h = label(), body = { foil: D.mode === "pick" ? D.foil : -1, cards: D.cards.map(c => ({ name: c.name.trim(), line: c.line.trim(), src: Art.bake(c) })) }, urls = []; for (let i = 0; i < D.copies; i++) { if (D.copies > 1) $("#seal-msg").textContent = `正在封包（${i + 1}／${D.copies}）`; urls.push(location.href.split("#")[0] + "#g=" + await Store.put(h, body)); } $("#seal-msg").textContent = ""; sent(h, urls); }
    catch (e) { console.error(e); $("#seal-msg").textContent = { net: "現在連不上，請檢查網路後再試一次。", full: "暫存的卡包已經滿了，請晚一點再試。", big: "這包太大了，請換幾張照片再試。" }[e.why] || (e.why ? "封包沒有成功，請晚一點再試。" : "封包沒有成功。瀏覽器的儲存空間可能滿了，或正在使用無痕模式。"); } b.disabled = false; };
  function sent(h, urls) { route++; history.pushState(null, "", "#sent"); show("sent"); $("#links").replaceChildren(...urls.map((u, i) => { const li = document.createElement("li"), n = document.createElement("span"), f = document.createElement("input"), b = document.createElement("button"); n.textContent = urls.length > 1 ? `第 ${i + 1} 份` : "連結"; f.readOnly = true; f.value = u; f.setAttribute("aria-label", `${n.textContent}的連結`); f.onfocus = () => f.select(); b.className = "link"; b.type = "button"; b.textContent = "複製"; b.onclick = async () => { try { await navigator.clipboard.writeText(u); b.textContent = "已複製"; } catch { f.focus(); b.textContent = "請手動複製"; } setTimeout(() => b.textContent = "複製", 2200); }; li.append(n, f, b); return li; })); Stage.showPack(h, { side: true }); }

  /* ---------- 啟動 ---------- */
  function go() { const h = location.hash; if (h.startsWith("#g=")) return gift(h.slice(3)); if (h === "#make") { route++; Stage.clear(); show("make"); paint(); scrollTo(0, backTo); backTo = 0; return Art.fontFor("這裡放照片閃卡").then(() => paint()); } if ((h === "#try" && now && now.kind === "try") || (h === "#sent" && $("#links").children.length)) return h === "#try" ? begin(now) : show("sent"); official(); }
  addEventListener("hashchange", go); $(".brand").onclick = e => { if (!location.hash) { e.preventDefault(); go(); } };
  if (!Stage) { document.body.insertAdjacentHTML("beforeend", '<p class="scene-off">3D 畫面載入失敗。請確認網路連線，並開啟瀏覽器的硬體加速，再重新整理。</p>'); return; }
  $("#local-note").hidden = Store.cloud;
  Stage.on({ phase: onPhase, hover: onLook, focus: onLook }); Store.sweep().catch(() => {}); Art.fonts().then(go);
})();
