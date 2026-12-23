/* 趨光 — 圖稿：蛾、卡片、卡包。全部用 canvas 畫，沒有外部圖檔。 */
const Art = (() => {
  "use strict";
  const TYPE = '"Iansui","PingFang TC","Microsoft JhengHei",sans-serif'; /* 芫荽體，只有 400 一種粗細 */

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const band = (v, c, w) => 1 - smooth(w * .55, w, Math.abs(v - c));
  const hexCache = {};
  const hex = h => hexCache[h] || (hexCache[h] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const mix = (a, b, t) => { a = typeof a === "string" ? hex(a) : a; b = typeof b === "string" ? hex(b) : b; return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t); };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const eye = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) / r;

  /* ---------- 圖鑑。座標以身體為中心，x 向外、y 向上，翅展一半約 1 ---------- */
  const F_WIDE = [[.05, .14], [.3, .42], [.62, .58], [.94, .6], [.87, .38], [.74, .12], [.58, -.08], [.3, -.1], [.06, 0]];
  const F_LONG = [[.05, .12], [.35, .3], [.7, .38], [1, .36], [.9, .14], [.7, -.08], [.5, -.2], [.25, -.14], [.06, -.02]];
  const F_TRI = [[.05, .14], [.3, .34], [.65, .48], [.95, .5], [.92, .26], [.78, .04], [.55, -.1], [.28, -.1], [.06, 0]];
  const H_SMALL = [[.1, -.02], [.4, -.1], [.58, -.24], [.5, -.42], [.32, -.5], [.14, -.42], [.04, -.2]];
  const H_ROUND = [[.1, 0], [.42, -.04], [.66, -.16], [.68, -.4], [.5, -.58], [.3, -.58], [.12, -.44], [.04, -.2]];

  const MOTHS = [
    { id: "luna", name: "月蛾", latin: "Actias luna", line: "成蟲沒有可用的口器，羽化後只活一週左右。", paper: "#8d6a72", body: ["#f1efe6", "#d9dccb"], bw: .075, bl: .42, scale: .86, oy: .3,
      F: F_WIDE, H: [[.1, .02], [.45, 0], [.58, -.2], [.5, -.42], [.42, -.62], [.47, -.92], [.52, -1.2], [.4, -1.28], [.32, -.95], [.25, -.6], [.12, -.42], [.04, -.2]],
      color(w, u, t, x, y) {
        let c = mix("#c3dcb4", "#e2ecca", smooth(.1, .9, u)); c = mix(c, "#9fc4a0", .5 * smooth(.35, 0, u));
        if (w === "f") { c = mix(c, "#7c3a55", smooth(.93, .985, u) * (t < .44 ? 1 : 0)); c = mix(c, "#e9d9a8", band(u, .86, .03) * (t > .45 ? .7 : 0)); }
        else c = mix(c, "#efe3b0", smooth(.86, .98, u) * .7);
        const e = w === "f" ? eye(x, y, .5, .34, .062) : eye(x, y, .34, -.22, .062);
        if (e < 1) c = e < .42 ? hex("#f4efd6") : e < .66 ? hex("#d59a5c") : hex("#5c3348");
        return c; } },
    { id: "atlas", name: "皇蛾", latin: "Attacus atlas", line: "翅端的花紋像蛇頭，受到驚擾時會慢慢擺動翅膀。", paper: "#9aa7a6", body: ["#b4552f", "#efdcc4"], bw: .075, bl: .34, scale: .95, oy: .08,
      F: [[.05, .14], [.3, .46], [.62, .62], [.9, .58], [1, .42], [.9, .3], [.75, .26], [.67, .02], [.6, -.16], [.3, -.12], [.06, 0]],
      H: [[.1, .02], [.5, 0], [.7, -.2], [.66, -.5], [.5, -.74], [.3, -.72], [.12, -.5], [.04, -.2]],
      color(w, u, t, x, y) {
        const wav = u + .018 * Math.sin(t * 46);
        let c = mix("#8f3b1e", "#c06a35", smooth(.2, .75, u));
        c = mix(c, "#f0dcc3", band(wav, .34, .035)); c = mix(c, "#3d1714", band(wav, .375, .02));
        c = mix(c, "#f3e3cf", band(wav, .72, .035)); c = mix(c, "#4a1b18", band(wav, .685, .022)); c = mix(c, "#b98b86", band(wav, .78, .07) * .8);
        c = mix(c, "#d9a052", smooth(.86, .93, u)); c = mix(c, "#5a2417", band(wav, .945, .014));
        const px = w === "f" ? .44 : .36, py = w === "f" ? .27 : -.27, d = Math.abs(x - px) * 1.5 + Math.abs(y - py) * .95;
        if (d < .13) c = d < .1 ? hex("#efe6da") : hex("#2f1210");
        if (w === "f") { const s = eye(x, y, .9, .47, .03); if (s < 1) c = hex("#1e0f12"); c = mix(c, "#d98d86", smooth(.16, .06, Math.hypot(x - .93, y - .47)) * .65); }
        return c; } },
    { id: "skull", name: "鬼臉天蛾", latin: "Acherontia atropos", line: "會鑽進蜂巢偷蜜，還能發出老鼠般的吱吱聲。", paper: "#a7988a", body: ["#2c2220", "#d49a36"], bw: .115, bl: .58, scale: .97, oy: .02, skull: true, bands: true,
      F: F_LONG, H: H_SMALL,
      color(w, u, t, x, y, n) {
        if (w === "h") { let c = mix("#dc9d2e", "#f0c25c", u); c = mix(c, "#2a1b18", band(u + .02 * Math.sin(t * 20), .62, .05)); c = mix(c, "#2a1b18", smooth(.77, .84, u) * (.65 + .35 * Math.sin(t * 60))); return c; }
        let c = mix("#241b1d", "#4a3830", smooth(.1, .9, u) * .8 + n * .25);
        const wv = u + .035 * Math.sin(t * 24);
        c = mix(c, "#b98b4e", band(wv, .32, .025) * .75); c = mix(c, "#cfb48a", band(wv, .64, .018) * .7); c = mix(c, "#93642f", band(wv, .8, .06) * .55); c = mix(c, "#8c95a0", band(wv, .5, .09) * .35);
        if (eye(x, y, .5, .2, .017) < 1) c = hex("#f1dfb4"); return c; } },
    { id: "oleander", name: "夾竹桃天蛾", latin: "Daphnis nerii", line: "幼蟲吃有毒的夾竹桃長大，自己卻沒事。", paper: "#c3a09a", body: ["#73805a", "#c4bc97"], bw: .105, bl: .58, scale: .97, oy: .02,
      F: F_LONG, H: H_SMALL,
      color(w, u, t, x, y) {
        if (w === "h") { let c = mix("#4a4540", "#7d8560", u); return mix(c, "#e3d9c0", band(u + .03 * Math.sin(t * 9), .68, .03)); }
        const g = x + y * .35 + .05 * Math.sin(y * 19);
        let c = mix("#4c5c3a", "#8d9a62", smooth(.15, .9, x) * .8);
        c = mix(c, "#e2b7ac", band(g, .36, .075)); c = mix(c, "#f1e4d4", band(g, .29, .016)); c = mix(c, "#f1e4d4", band(g, .445, .013));
        c = mix(c, "#5b4a5e", band(g, .72, .1) * .75); c = mix(c, "#efd9cc", band(g - y * .5, .79, .018)); c = mix(c, "#cf9f9a", smooth(.94, 1.12, g) * .7);
        const e = eye(x, y, .13, .1, .05); if (e < 1) c = e < .45 ? hex("#2f3a26") : hex("#efe6d6"); return c; } },
    { id: "maple", name: "玫瑰楓蛾", latin: "Dryocampa rubicunda", line: "一身粉紅配鵝黃，幼蟲靠楓葉長大。", paper: "#55485f", body: ["#f3d269", "#f7e2a0"], bw: .125, bl: .42, scale: .95, oy: .02,
      F: F_TRI, H: H_ROUND,
      color(w, u, t, x, y, n) {
        if (w === "h") return mix(mix("#f6df94", "#fbeec2", u), "#e58aa0", smooth(.76, .9, u) * .85);
        const v = u + (n - .5) * .07; let c = mix("#e0688c", "#f0a0b2", u * .6); c = mix(c, "#f8dd84", smooth(.3, .4, v) * smooth(.76, .67, v)); return c; } },
    { id: "tiger", name: "豹燈蛾", latin: "Arctia caja", line: "亮橘色的後翅，是在警告天敵牠不好吃。", paper: "#7e8c86", body: ["#5a3322", "#d9571f"], bw: .125, bl: .46, scale: .95, oy: .02, bands: true,
      F: F_TRI, H: H_ROUND,
      color(w, u, t, x, y) {
        if (w === "h") { let c = mix("#d8501c", "#f0813a", u);
          for (const [a, b, r] of [[.3, -.14, .06], [.47, -.24, .078], [.33, -.36, .075], [.53, -.43, .062], [.18, -.3, .05], [.41, -.52, .05]]) { const e = eye(x, y, a, b, r); if (e < 1) c = e < .72 ? mix("#1a2440", "#35538a", smooth(.7, 0, e)) : hex("#241418"); } return c; }
        const a = Math.sin(x * 15 + Math.sin(y * 13) * 1.7) + Math.sin(y * 17 - x * 6 + 1.2) * .85;
        return mix("#4c2a1c", "#f2e8d6", band(a, 0, .4)); } },
    { id: "sunset", foil: true, name: "日落蛾", latin: "Chrysiridia rhipheus", line: "翅上的虹彩來自鱗片的結構，不是色素。牠在白天飛。", paper: "#0b0a10", body: ["#17181f", "#c98545"], bw: .062, bl: .36, scale: .95, oy: .16,
      F: [[.05, .14], [.35, .42], [.7, .58], [.97, .57], [.86, .3], [.7, .06], [.5, -.06], [.28, -.08], [.06, 0]],
      H: [[.1, .02], [.45, 0], [.6, -.16], [.56, -.34], [.66, -.44], [.53, -.5], [.5, -.66], [.57, -1], [.44, -.72], [.38, -.74], [.37, -.95], [.28, -.68], [.12, -.46], [.04, -.2]],
      color(w, u, t, x, y, n) {
        let c = hex("#0d0f16");
        if (w === "f") { const s = Math.sin(x * 33 + y * 7 + Math.sin(y * 10) * 1.1); c = mix(c, mix("#1f8f6b", "#8ed07a", clamp(x * 1.1 + n * .2)), smooth(.1, .55, s) * .95); c = mix(c, "#5cc4c4", band(u, .9, .04) * .5); }
        else { const ir = [["#1e9c8c", .2], ["#5fc07a", .38], ["#e7c95a", .55], ["#e8793a", .7], ["#c8406e", .85], ["#6a55b5", 1]]; let k = clamp(u * .85 + t * .32 - .1), col = hex(ir[0][0]);
          for (let i = 1; i < ir.length; i++) col = mix(col, ir[i][0], smooth(ir[i - 1][1], ir[i][1], k));
          c = mix(col, "#0d0f16", smooth(.25, .75, Math.sin(x * 25 - y * 21 + Math.sin(x * 9) * 2)) * .95); c = mix(c, "#f1ead9", smooth(.95, .985, u) * .8); }
        return c; } },
    { id: "comet", foil: true, name: "彗星蛾", latin: "Argema mittrei", line: "拖著長長的尾突，用來干擾蝙蝠的回聲定位。", paper: "#0b0a10", body: ["#f1dc92", "#e8c65a"], bw: .075, bl: .3, scale: .74, oy: .52,
      F: F_WIDE, H: [[.1, .02], [.45, 0], [.57, -.2], [.46, -.42], [.33, -.66], [.32, -1.1], [.4, -1.62], [.46, -1.86], [.32, -1.92], [.24, -1.62], [.22, -1.1], [.2, -.66], [.12, -.42], [.04, -.2]],
      color(w, u, t, x, y) {
        const wv = u + .012 * Math.sin(t * 60); let c = mix("#efc94a", "#f8e48c", smooth(.1, .8, u));
        if (w === "f") { c = mix(c, "#a8502c", band(wv, .8, .02)); c = mix(c, "#8d3f2a", smooth(.94, .985, u) * (t < .44 ? 1 : .45)); }
        else c = mix(c, "#b4533a", smooth(-.5, -.75, y) * smooth(-1.55, -1.3, y) * .85);
        const e = w === "f" ? eye(x, y, .5, .3, .085) : eye(x, y, .32, -.22, .085);
        if (e < 1) c = e < .24 ? hex("#17131a") : e < .62 ? hex("#c4572f") : e < .78 ? hex("#f7e7a6") : hex("#5e2a22"); return c; } }
  ];

  /* ---------- 蛾 ---------- */
  function spline(pts, n = 220) {
    const out = [], L = pts.length - 1;
    for (let i = 0; i <= n; i++) {
      const s = i / n * L, k = Math.min(L - 1, Math.floor(s)), f = s - k;
      const p = [pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(L, k + 2)]];
      out.push([0, 1].map(d => .5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * f + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * f * f + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * f * f * f)));
    }
    return out;
  }
  const outline = (g, root, m) => { g.beginPath(); g.moveTo(...root); m.forEach(p => g.lineTo(...p)); g.closePath(); };

  function wing(g, m, which, S, R) {
    const root = which === "f" ? [.05, .08] : [.05, 0], M = spline(m[which === "f" ? "F" : "H"]);
    g.save();
    if (which === "f") { g.save(); outline(g, root, M); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = S * .05; g.shadowOffsetY = S * .02; g.fillStyle = "#222"; g.fill(); g.restore(); }
    outline(g, root, M); g.fillStyle = `rgb(${m.color(which, .5, .5, root[0] + .25, root[1], .5).map(Math.round)})`; g.fill();
    g.save(); outline(g, root, M); g.clip();
    /* 依面積分配鱗片，翅膀外緣才不會稀疏 */
    const cum = [0]; for (let i = 1; i < M.length; i++) cum.push(cum[i - 1] + Math.abs((M[i - 1][0] - root[0]) * (M[i][1] - root[1]) - (M[i][0] - root[0]) * (M[i - 1][1] - root[1])));
    const tot = cum[cum.length - 1], N = Math.round(tot * S * S / 7.5);
    g.lineWidth = 1.7 / S; g.lineCap = "round";
    for (let i = 0; i < N; i++) {
      const v = R() * tot; let a = 0, b = cum.length - 1; while (b - a > 1) { const k = a + b >> 1; cum[k] < v ? a = k : b = k; }
      const q = M[a], u = Math.sqrt(R()), t = a / (M.length - 1), dx = q[0] - root[0], dy = q[1] - root[1], x = root[0] + dx * u, y = root[1] + dy * u;
      const c = m.color(which, u, t, x, y, R()), j = (R() - .5) * 34, d = Math.hypot(dx, dy) || 1, l = (4 + R() * 7) / S;
      g.strokeStyle = `rgb(${c.map(k => clamp(k + j, 0, 255) | 0)})`;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx / d * l, y + dy / d * l); g.stroke();
    }
    /* 翅脈與靠近身體的陰影 */
    g.strokeStyle = "rgba(30,12,18,.2)"; g.lineWidth = 2.2 / S;
    for (let k = 1; k < 9; k++) { const q = M[Math.round(k / 9 * (M.length - 1))]; g.beginPath(); g.moveTo(...root); g.quadraticCurveTo(root[0] + (q[0] - root[0]) * .5, root[1] + (q[1] - root[1]) * .5 + .025, q[0], q[1]); g.stroke(); }
    const sh = g.createRadialGradient(...root, 0, ...root, .5); sh.addColorStop(0, "rgba(25,8,18,.42)"); sh.addColorStop(1, "rgba(25,8,18,0)"); g.fillStyle = sh; g.fillRect(-1, -2.2, 3, 4);
    g.restore();
    outline(g, root, M); g.strokeStyle = "rgba(30,14,20,.4)"; g.lineWidth = 1.8 / S; g.stroke();
    g.restore();
  }

  function body(g, m, S, R) {
    const fur = (cx, cy, rx, ry, cols, n, len) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, r = Math.sqrt(R()), x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r, c = mix(cols[0], cols[1], R() * .7), k = 1.14 - .62 * r + (R() - .5) * .22;
      g.strokeStyle = `rgb(${c.map(v => clamp(v * k, 0, 255) | 0)})`; g.lineWidth = (1.4 + R() * 1.6) / S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - cx) * .5 + (R() - .5) * len, y - len * (.5 + R())); g.stroke(); } };
    const w = m.bw, L = m.bl;
    for (const s of [-1, 1]) { /* 羽狀觸角 */
      g.strokeStyle = `rgb(${mix(m.body[1], "#8a5a34", .5).map(Math.round)})`;
      for (let i = 0; i < 46; i++) { const k = i / 45, x = s * (.025 + k * .25 + k * k * .06), y = .24 + k * .21 - k * k * .03, l = Math.sin(Math.PI * Math.pow(k, .7)) * .045 + .004; g.lineWidth = 1.7 / S; g.beginPath(); g.moveTo(x - s * l * .35, y + l); g.lineTo(x, y); g.lineTo(x + s * l * .9, y - l * .5); g.stroke(); }
    }
    g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = S * .04; g.fillStyle = `rgb(${mix(m.body[0], "#201018", .4).map(Math.round)})`;
    g.beginPath(); g.ellipse(0, -L * .5, w * .72, L * .55, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, .1, w, .13, 0, 0, 7); g.fill(); g.restore();
    fur(0, -L * .48, w * .68, L * .52, [m.body[1], m.body[0]], 1500, .02);
    for (let i = 0; i < 7; i++) { const y = -.06 - i * L * .125; g.strokeStyle = m.bands ? "rgba(22,10,14,.75)" : "rgba(40,20,24,.25)"; g.lineWidth = (m.bands ? 7 : 3) / S; const r = w * .68 * Math.sqrt(Math.max(.05, 1 - Math.pow((y + L * .48) / (L * .54), 2))); g.beginPath(); g.moveTo(-r, y); g.quadraticCurveTo(0, y - .022, r, y); g.stroke(); }
    fur(0, .1, w, .125, m.body, 2400, .035); fur(0, .235, w * .5, .045, m.body, 500, .015);
    g.fillStyle = "#120b10"; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * w * .42, .25, .014, 0, 7); g.fill(); }
    if (m.skull) { g.fillStyle = "#d8b06a"; g.beginPath(); g.ellipse(0, .115, .05, .056, 0, 0, 7); g.fill(); g.fillRect(-.027, .04, .054, .05); g.fillStyle = "#1d1214"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * .021, .115, .0125, .0155, 0, 0, 7); g.fill(); } g.fillRect(-.004, .08, .008, .014); for (const x of [-.014, 0, .014]) g.fillRect(x - .0015, .044, .003, .02); }
  }

  const cache = {};
  function moth(m, S) {
    const key = m.id + S; if (cache[key]) return cache[key];
    const W = Math.ceil(S * 2.3), H = Math.ceil(S * 2.9), R = rng(m.id.length * 97 + m.id.charCodeAt(0)), half = mk(W, H), h = half.getContext("2d");
    const set = g => { g.translate(W / 2, S * .8); g.scale(S, -S); };
    set(h); wing(h, m, "h", S, R); wing(h, m, "f", S, R);
    const c = mk(W, H), g = c.getContext("2d"); g.drawImage(half, 0, 0); g.translate(W, 0); g.scale(-1, 1); g.drawImage(half, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); set(g); body(g, m, S, R);
    return cache[key] = c;
  }
  function putMoth(g, m, cx, cy, S) { const c = moth(m, S); g.drawImage(c, cx - c.width / 2, cy - S * .8); }

  /* 燙箔用的線刻蛾：同一套翅形，改成放射細線 */
  function etched(g, m, cx, cy, S, col, lw = 1) {
    g.save(); g.translate(cx, cy); g.scale(S, -S); g.strokeStyle = col; g.fillStyle = col; g.lineCap = "round";
    for (const s of [1, -1]) { g.save(); g.scale(s, 1);
      for (const w of ["h", "f"]) {
        const root = w === "f" ? [.05, .08] : [.05, 0], M = spline(m[w === "f" ? "F" : "H"], 400);
        if (w === "f") { g.save(); g.globalCompositeOperation = "destination-out"; outline(g, root, M); g.fill(); g.restore(); }
        g.save(); outline(g, root, M); g.clip(); g.lineWidth = 1.5 * lw / S;
        for (let i = 3; i < M.length; i += 3) { const q = M[i], at = k => [root[0] + (q[0] - root[0]) * k, root[1] + (q[1] - root[1]) * k], wob = .02 * Math.sin(i * .16);
          const e0 = w === "f" ? [.5, .34] : [.34, -.22]; let on = false; g.beginPath();
          for (let k = .14 + (i % 2) * .16; k < 1; k += .012) { const p = at(k), v = k + wob, gap = Math.abs(v - .52) < .022 || Math.abs(v - .84) < .02 || Math.hypot(p[0] - e0[0], p[1] - e0[1]) < .085; if (gap) on = false; else { on ? g.lineTo(...p) : g.moveTo(...p); on = true; } } g.stroke(); }
        g.restore(); outline(g, root, M); g.lineWidth = 3 * lw / S; g.stroke();
        const e = w === "f" ? [.5, .34] : [.34, -.22]; g.beginPath(); g.arc(...e, .058, 0, 7); g.stroke(); g.beginPath(); g.arc(...e, .028, 0, 7); g.fill();
      }
      g.lineWidth = 2 * lw / S; for (let i = 0; i < 30; i++) { const k = i / 29, x = .02 + k * .25 + k * k * .06, y = .24 + k * .21, l = Math.sin(Math.PI * Math.pow(k, .7)) * .042; g.beginPath(); g.moveTo(x - l * .3, y + l); g.lineTo(x, y); g.lineTo(x + l * .9, y - l * .5); g.stroke(); }
      g.restore(); }
    g.beginPath(); g.ellipse(0, .1, .062, .14, 0, 0, 7); g.fill();
    for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(0, -.075 - i * .048, .05 - i * .0042, .018, 0, 0, 7); g.fill(); }
    g.restore();
  }

  const spaced = (g, t, x, y, gap, align = "center") => {
    const ch = [...t], ws = ch.map(c => g.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + gap * (ch.length - 1);
    let p = align === "center" ? x - tot / 2 : align === "right" ? x - tot : x; const al = g.textAlign; g.textAlign = "left"; ch.forEach((c, i) => { g.fillText(c, p, y); p += ws[i] + gap; }); g.textAlign = al; return tot;
  };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const grain = (g, W, H, a) => { const n = mk(256, 256), q = n.getContext("2d"), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = a; } q.putImageData(d, 0, 0); g.save(); g.globalCompositeOperation = "overlay"; g.fillStyle = g.createPattern(n, "repeat"); g.fillRect(0, 0, W, H); g.restore(); };

  /* ---------- 卡片 900×1260 ---------- */
  const CW = 900, CH = 1260, PH = { x: 44, y: 44, w: 812, h: 960 };
  function photo(g, c) { /* 裁切 + 統一調色，讓不同照片待在同一個場子裡 */
    const im = c.img, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(PH.w / iw, PH.h / ih) * (c.zoom || 1), w = iw * k, h = ih * k;
    g.drawImage(im, PH.x - (w - PH.w) * (c.fx ?? .5), PH.y - (h - PH.h) * (c.fy ?? .5), w, h);
    if (c.graded) return;
    const fill = (op, col, a) => { g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = col; g.fillRect(PH.x, PH.y, PH.w, PH.h); };
    fill("saturation", "#8a8088", .22); fill("soft-light", "#ffdcb0", .2);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    const v = g.createRadialGradient(CW / 2, 420, 260, CW / 2, 470, 760); v.addColorStop(0, "rgba(12,6,14,0)"); v.addColorStop(1, "rgba(12,6,14,.55)"); g.fillStyle = v; g.fillRect(PH.x, PH.y, PH.w, PH.h);
  }
  /* 燙箔層：顏色圖、材質圖、閃卡遮罩共用同一組形狀 */
  function cardFoil(g, c, foil, col, idx) {
    g.strokeStyle = g.fillStyle = col; g.lineWidth = foil ? 5 : 2.5; rr(g, 24, 24, CW - 48, CH - 48, 26); g.stroke();
    if (foil) { g.lineWidth = 2; rr(g, 36, 36, CW - 72, CH - 72, 17); g.stroke(); }
    if (foil) { g.font = `400 40px ${TYPE}`; g.textAlign = "right"; g.fillText("閃卡", CW - 66, 1196); }
  }
  function drawCard(c, { foil = false, idx = "", scale = 1, maps = false } = {}) {
    const col = mk(CW * scale, CH * scale), g = col.getContext("2d"); g.scale(scale, scale);
    const pic = !!(c.img || c.custom), film = FILMS[c.film] || FILMS.plum, paper = c.paper && !c.custom ? (foil ? "#0b0a10" : c.paper) : film.p;
    g.fillStyle = paper; g.fillRect(0, 0, CW, CH);
    const l = g.createRadialGradient(CW / 2, 480, 60, CW / 2, 520, 900); l.addColorStop(0, foil && !pic ? "rgba(70,58,96,.34)" : pic ? "rgba(255,235,220,.07)" : "rgba(255,240,222,.34)"); l.addColorStop(1, foil ? "rgba(0,0,0,.3)" : "rgba(20,6,18,.42)"); g.fillStyle = l; g.fillRect(0, 0, CW, CH);
    if (c.img) { g.save(); rr(g, PH.x, PH.y, PH.w, PH.h, 10); g.clip(); photo(g, c); g.restore(); }
    else if (!c.custom) { g.save(); putMoth(g, c, CW / 2, 500 - c.oy * 392 * c.scale * .9, Math.round(392 * c.scale)); g.restore(); }
    if (!pic) grain(g, CW, CH, 26);
    const light = foil || pic || c.id === "maple"; g.fillStyle = light ? "#ece8ee" : "#1d1219"; g.textAlign = "left"; g.textBaseline = "alphabetic";
    let fs = 78; g.font = `400 ${fs}px ${TYPE}`; const nm = c.name || ""; while (fs > 38 && g.measureText(nm).width > (foil ? 640 : 720)) g.font = `400 ${fs -= 2}px ${TYPE}`;
    if (c.img || !c.custom) { spaced(g, nm, 64, pic ? 1106 : 1128, 5, "left"); }
    if (c.latin) { g.font = `400 40px ${TYPE}`; g.globalAlpha = .86; g.fillText(c.latin, 66, 1196); g.globalAlpha = 1; }
    else if (c.line) { let ls = 36; g.font = `400 ${ls}px ${TYPE}`; while (ls > 24 && g.measureText(c.line).width > (foil ? 670 : 768)) g.font = `400 ${--ls}px ${TYPE}`; g.globalAlpha = .88; g.fillText(c.line, 66, 1176); g.globalAlpha = 1; }
    if (idx && !foil) { g.font = `400 32px ${TYPE}`; g.textAlign = "right"; g.globalAlpha = .8; g.fillText(idx, CW - 66, 1194); g.globalAlpha = 1; }
    cardFoil(g, c, foil, light ? "#cfd3dc" : "#e6dfe2", idx);
    if (!maps) return { color: col };
    const ms = .5, orm = mk(CW * ms, CH * ms), o = orm.getContext("2d"); o.scale(ms, ms); o.fillStyle = `rgb(0,${foil ? 175 : 150},0)`; o.fillRect(0, 0, CW, CH); cardFoil(o, c, foil, "rgb(255,55,255)", idx);
    let mask = null;
    if (foil) { mask = mk(CW * ms, CH * ms); const k = mask.getContext("2d"); k.scale(ms, ms); k.fillStyle = "#000"; k.fillRect(0, 0, CW, CH);
      if (c.img) { k.fillStyle = "#5c5c5c"; k.fillRect(PH.x, PH.y, PH.w, PH.h); }
      else { const t = mk(CW * ms, CH * ms), q = t.getContext("2d"); q.scale(ms, ms); putMoth(q, c, CW / 2, 500 - c.oy * 392 * c.scale * .9, Math.round(392 * c.scale)); q.globalCompositeOperation = "source-in"; q.fillStyle = "#fff"; q.fillRect(0, 0, CW, CH); k.fillStyle = "#0e0e0e"; k.fillRect(0, 0, CW, CH); k.drawImage(t, 0, 0, CW, CH); }
      cardFoil(k, c, true, "#fff", idx); }
    return { color: col, orm, mask };
  }

  /* ---------- 光環：以燈為中心的細密短線，卡包與卡背共用 ---------- */
  function halo(g, cx, cy, r0, r1, n, col, lw) {
    g.strokeStyle = col; g.lineCap = "round";
    for (let i = 0; i < n; i++) { const r = r0 + (r1 - r0) * i / (n - 1), seg = Math.round(r * .42), k = i / (n - 1); g.lineWidth = lw * (1.25 - k * .75);
      for (let j = 0; j < seg; j++) { const a = (j + (i % 2) * .5) / seg * 6.2832, d = 6.2832 / seg * (.62 - .46 * k); g.beginPath(); g.arc(cx, cy, r, a, a + d); g.stroke(); } }
  }

  /* c、d：袋子的亮部與暗部；p：卡面；b：卡背中心與邊緣 */
  const FILMS = {
    plum: { name: "暗梅", c: "#55204f", d: "#280e2d", p: "#4c1f48", b: ["#42234a", "#170b20"] },
    ink: { name: "墨藍", c: "#274a8c", d: "#101f49", p: "#1c4299", b: ["#1f4aa6", "#0c2264"] },
    moss: { name: "苔綠", c: "#33664c", d: "#123024", p: "#22603f", b: ["#256645", "#0c3020"] },
    wine: { name: "酒紅", c: "#8c2038", d: "#430b18", p: "#7a1c32", b: ["#7c1d33", "#380914"] },
    gold: { name: "金黃", c: "#c78f1e", d: "#6b430a", p: "#8f6a1c", b: ["#b98a2b", "#5f4110"] },
    ash: { name: "霧灰", c: "#88808c", d: "#4b4550", p: "#625b67", b: ["#77707b", "#3e3943"] }
  };
  const PW = 1200, PHH = 1720;
  /* 光環往下淡出讓位給字，封口不燙 */
  function clearFoil(g, y0, y1) { g.save(); g.globalCompositeOperation = "destination-out"; const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, "rgba(0,0,0,0)"); l.addColorStop(1, "#000"); g.fillStyle = l; g.fillRect(0, y0, PW, PHH - y0); g.fillStyle = "#000"; g.fillRect(0, 0, PW, PHH * .092); g.restore(); }
  function packFoil(g, p, col, ink = col) {
    g.fillStyle = g.strokeStyle = col; g.textAlign = "center"; g.textBaseline = "alphabetic";
    const cx = PW / 2;
    if (p.official) {
      halo(g, cx, 640, 430, 900, 21, col, 3.2);
      clearFoil(g, 900, 1200);
      /* 蛾停在光環前面，翅膀範圍內不留環線 */
      g.save(); g.globalCompositeOperation = "destination-out"; g.translate(cx, 560); g.scale(450, -450); for (const sx of [1, -1]) { g.save(); g.scale(sx, 1); for (const w of ["F", "H"]) { outline(g, w === "F" ? [.05, .08] : [.05, 0], spline(MOTHS[0][w])); g.lineWidth = .05; g.lineJoin = "round"; g.fill(); g.stroke(); } g.restore(); } g.restore();
      const t = mk(PW, PHH), q = t.getContext("2d"); etched(q, MOTHS[0], cx, 560, 450, col, 1.25); g.drawImage(t, 0, 0);
      g.fillStyle = ink; g.font = `400 196px ${TYPE}`; spaced(g, "趨光", cx, 1382, 44);
      g.font = `400 42px ${TYPE}`; spaced(g, "5 張卡，1 張是閃卡", cx, 1486, 4);
    } else {
      halo(g, cx, 700, 120, 860, 30, col, 3.4); g.beginPath(); g.arc(cx, 700, 82, 0, 7); g.fill();
      clearFoil(g, 900, 1200);
      g.fillStyle = ink; let fs = 176; const t = p.name || "給你的光"; g.font = `400 ${fs}px ${TYPE}`; while (g.measureText(t).width + (t.length - 1) * 18 > 960) g.font = `400 ${fs -= 4}px ${TYPE}`;
      spaced(g, t, cx, 1368, 18); g.font = `400 44px ${TYPE}`; spaced(g, p.from ? p.from + "　封" : "5 張卡，1 張是閃卡", cx, 1486, 4);
    }
  }
  function layer(fn, W, H) { const c = mk(W, H); fn(c.getContext("2d")); return c; }
  function drawPack(p) {
    const f = FILMS[p.film] || FILMS.plum, foilCol = layer(g => packFoil(g, p, "#dadde6", "#f3f1f4"), PW, PHH), foilOrm = layer(g => packFoil(g, p, "rgb(255,46,255)", "rgb(120,105,150)"), PW, PHH);
    const color = mk(PW, PHH), g = color.getContext("2d"), l = g.createLinearGradient(0, 0, PW * .4, PHH); l.addColorStop(0, f.c); l.addColorStop(1, f.d); g.fillStyle = l; g.fillRect(0, 0, PW, PHH);
    grain(g, PW, PHH, 20); g.drawImage(foilCol, 0, 0);
    const orm = mk(PW, PHH), o = orm.getContext("2d"); o.fillStyle = "rgb(0,108,40)"; o.fillRect(0, 0, PW, PHH);
    const sh = PHH * .08; o.fillStyle = "rgb(0,92,120)"; o.fillRect(0, 0, PW, sh); o.fillRect(0, PHH - sh, PW, sh); o.drawImage(foilOrm, 0, 0);
    /* 凹凸：皺褶、壓紋封口、燙箔微微下壓 */
    const W = 800, H = 1147, bump = mk(W, H), b = bump.getContext("2d"), s = H * .08, R = rng(11); b.fillStyle = "#808080"; b.fillRect(0, 0, W, H);
    const blob = (x, y, a, len, w, v, al) => { b.save(); b.translate(x, y); b.rotate(a); b.scale(len / 2, w); const gr = b.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${v},${v},${v},${al})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); b.fillStyle = gr; b.fillRect(-1, -1, 2, 2); b.restore(); };
    const crease = (x0, y0, x1, y1, w, al) => { const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0) * 1.15, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; blob(cx, cy, a, len, w, 255, al); blob(cx + nx, cy + ny, a, len, w, 0, al * .9); };
    for (let i = 0; i < 9; i++) { const v = R() < .5 ? 255 : 0; blob(R() * W, s + R() * (H - 2 * s), R() * 3, 340 + R() * 300, 90 + R() * 120, v, .13); }
    for (const sd of [0, 1]) for (let i = 0; i < 9; i++) { const y = s + 60 + i * (H - 2 * s - 120) / 8 + R() * 40 - 20, len = 50 + R() * R() * 190; crease(sd ? W : 0, y, sd ? W - len : len, y + R() * 60 - 30, 9 + R() * 10, .42); }
    for (const top of [1, 0]) for (let i = 0; i < 9; i++) { const x = 40 + i * 90 + R() * 40, len = 50 + R() * R() * 190, y0 = top ? s : H - s; crease(x, y0, x + R() * 50 - 25, top ? y0 + len : y0 - len, 9 + R() * 11, .42); }
    for (const y0 of [0, H - s]) { b.fillStyle = "#808080"; b.fillRect(0, y0, W, s); for (let y = y0 + 1; y < y0 + s; y += 8) { b.fillStyle = "#b4b4b4"; b.fillRect(0, y, W, 4); b.fillStyle = "#565656"; b.fillRect(0, y + 4, W, 3); } }
    return { color, orm, bump, film: f };
  }

  function drawBack(film) { /* 卡背：同一盞燈，顏色跟著包裝 */
    const f = FILMS[film] || FILMS.plum;
    const color = mk(CW, CH), g = color.getContext("2d"), l = g.createRadialGradient(CW / 2, CH / 2, 40, CW / 2, CH / 2, 800); l.addColorStop(0, f.b[0]); l.addColorStop(1, f.b[1]); g.fillStyle = l; g.fillRect(0, 0, CW, CH); grain(g, CW, CH, 20);
    const art = (q, col) => { q.save(); rr(q, 44, 44, CW - 88, CH - 88, 16); q.clip(); halo(q, CW / 2, CH / 2, 74, 720, 30, col, 2.8); q.restore(); q.fillStyle = q.strokeStyle = col; q.beginPath(); q.arc(CW / 2, CH / 2, 46, 0, 7); q.fill(); q.lineWidth = 2.5; rr(q, 24, 24, CW - 48, CH - 48, 26); q.stroke(); };
    art(g, "#b9b3c4"); const orm = mk(CW, CH), o = orm.getContext("2d"); o.fillStyle = "rgb(0,140,0)"; o.fillRect(0, 0, CW, CH); art(o, "rgb(255,60,255)"); return { color, orm };
  }

  const fontFor = (t, ms = 2500) => Promise.race([document.fonts.load(`400 70px ${TYPE}`, t || "光").catch(() => {}), new Promise(r => setTimeout(r, ms))]);
  const fonts = () => fontFor("趨光閃卡給你的光封張，是0123456789／" + MOTHS.map(m => m.name + m.latin).join(""), 4000);
  /* 做包封存用：把裁切與調色烘成一張小圖 */
  function bake(c) { const t = mk(PH.w, PH.h), g = t.getContext("2d"); g.fillStyle = "#1a141d"; g.fillRect(0, 0, PH.w, PH.h); g.translate(-PH.x, -PH.y); photo(g, c); return t.toDataURL("image/jpeg", .84); }

  return { MOTHS, FILMS, PH, CW, drawCard, drawPack, drawBack, fonts, fontFor, bake, clamp, smooth };
})();
