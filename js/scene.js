/* 趨光 — 暗場、一束燈、卡包與卡片（three.js） */
const Stage = (() => {
  "use strict";
  const T = window.THREE, cv = document.getElementById("gl");
  if (!T) return null;
  const { clamp, smooth } = Art, reduce = matchMedia("(prefers-reduced-motion:reduce)").matches, coarse = matchMedia("(pointer:coarse)").matches;
  let R; try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" }); } catch { return null; }
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.5;
  const scene = new T.Scene(); scene.background = new T.Color("#08060b");
  const D = 14, cam = new T.PerspectiveCamera(30, 1, 4, 40); cam.position.z = D;
  let W = 10, H = 7.4, now = 0;
  const aniso = Math.min(8, R.capabilities.getMaxAnisotropy());
  const tex = (c, srgb) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };

  /* ---------- 補間 ---------- */
  const tweens = new Set(), io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out = t => 1 - Math.pow(1 - t, 3), inn = t => t * t;
  const tween = (d, fn, e = io) => new Promise(res => { d = reduce ? Math.min(d, .25) : d; tweens.add({ t: 0, d, fn, e, res }); });
  const wait = d => tween(d, () => {});

  /* ---------- 燈 ---------- */
  const L = { i: 0, x: 0, w: 1, env: 1, aim: 0 };            /* 亮度、落點、光束寬度 */
  const to = (o, v, d, e) => { const a = {}; for (const k in v) a[k] = o[k]; return tween(d, t => { for (const k in v) o[k] = a[k] + (v[k] - a[k]) * t; }, e); };
  const spot = new T.DirectionalLight("#ffe9cd", 3), rim = new T.DirectionalLight("#a9b6e6", .9), amb = new T.AmbientLight("#8a7a9a", .3);
  rim.position.set(-6, 2, -3); scene.add(spot, spot.target, rim, amb);
  const env = (() => { /* 反射環境：黑棚，幾條窄燈箱 */
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"), l = g.createLinearGradient(0, 0, 0, 512); l.addColorStop(0, "#3c3544"); l.addColorStop(.5, "#141017"); l.addColorStop(1, "#060508"); g.fillStyle = l; g.fillRect(0, 0, 1024, 512);
    const box = (x, y, w, h, a, col) => { g.shadowColor = g.fillStyle = `rgba(${col || "255,238,214"},${a})`; g.shadowBlur = 26; g.fillRect(x, y, w, h); };
    box(560, 0, 420, 70, 1); box(640, 110, 60, 190, 1); box(842, 90, 26, 300, .95); box(740, 150, 14, 200, .7, "200,214,255"); box(930, 200, 40, 180, .55, "200,214,255"); box(560, 180, 24, 190, .8); box(120, 60, 240, 60, .8); box(700, 390, 160, 18, .5);
    const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; const p = new T.PMREMGenerator(R), e = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); return e; })();
  const lit = new Set();   /* 會隨燈暗下來的材質 */
  const phys = o => { const m = new T.MeshPhysicalMaterial({ envMap: env, ...o }); m.userData.e = o.envMapIntensity ?? 1; lit.add(m); return m; };

  const beamGLSL = `
    uniform vec2 uA,uB; uniform float uI,uW,uT;
    float beam(vec2 p){ vec2 ax=uB-uA; float len=length(ax); ax/=len; vec2 d=p-uA; float al=dot(d,ax), ac=abs(d.x*ax.y-d.y*ax.x);
      float w=.10+al*.31*uW; float s=ac/max(w,.01); return smoothstep(1.06,.62,s)*(.55+.45*exp(-s*s*2.2))*mix(1.,.34,clamp(al/len,0.,1.))*step(0.,al); }`;
  const U = { uA: { value: new T.Vector2(0, 7) }, uB: { value: new T.Vector2(0, -3) }, uI: { value: 0 }, uW: { value: 1 }, uT: { value: 0 } };
  const FLOOR = -3.15;
  const beam = (z, k) => { const m = new T.Mesh(new T.PlaneGeometry(40, 24), new T.ShaderMaterial({ uniforms: { ...U, uK: { value: k } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: "varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: beamGLSL + `varying vec2 p; uniform float uK;
        float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);} float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ float s=n(p*.8+vec2(uT*.05,-uT*.07))*.6+n(p*2.1+vec2(-uT*.06,uT*.04))*.4; float b=beam(p)*(.72+.5*s)*smoothstep(${(FLOOR - 1.1).toFixed(2)},${(FLOOR + .9).toFixed(2)},p.y);
          vec3 c=mix(vec3(.56,.42,.52),vec3(1.,.86,.68),b); gl_FragColor=vec4(c*b*uI*uK+(h(gl_FragCoord.xy)-.5)/200.,1.); }` })); m.position.z = z; scene.add(m); return m; };
  beam(-1.8, .4); const front = beam(1.9, .025); front.renderOrder = 9;

  /* 地面光斑與影子 */
  const pool = new T.Mesh(new T.PlaneGeometry(44, 20), new T.ShaderMaterial({ uniforms: { uI: U.uI, uW: U.uW, uS: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: "varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float uI,uW,uS; void main(){ float r=length(v*vec2(1.,1.15))/(3.3*uW); float a=smoothstep(1.05,.72,r)*(.75-.4*r)+.10*exp(-r*r*.9); float sh=exp(-dot(v*vec2(.62,1.7),v*vec2(.62,1.7))*1.1); gl_FragColor=vec4(vec3(1.,.82,.66)*a*uI*.34*(1.-sh*uS),1.); }` }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = FLOOR; scene.add(pool);

  /* 塵 */
  const dustN = coarse ? 170 : 320, dg = new T.BufferGeometry(), dp = new Float32Array(dustN * 3), dr = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) { dp.set([(Math.random() - .5) * 9, Math.random() * 10 - 4, (Math.random() - .5) * 5], i * 3); dr[i] = Math.random(); }
  dg.setAttribute("position", new T.BufferAttribute(dp, 3)); dg.setAttribute("r", new T.BufferAttribute(dr, 1));
  const dust = new T.Points(dg, new T.ShaderMaterial({ uniforms: { ...U, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: beamGLSL + `attribute float r; varying float a; uniform float uPx; void main(){ vec3 p=position; float s=6.2832*r; p.y=mod(p.y+4.+uT*(.05+.08*r),10.)-4.; p.x+=sin(uT*.21+s*3.)*.5; p.z+=cos(uT*.17+s*5.)*.4; a=beam(p.xy)*uI*(.25+.75*pow(abs(sin(uT*.5+s*9.)),3.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*(1.1+2.*r*r); }`,
    fragmentShader: "varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.9,.76)*a*smoothstep(.5,.1,d),1.); }" })); dust.frustumCulled = false; scene.add(dust);

  /* 鱗粉：撕開、翻出閃卡時揚起 */
  const PN = 420, pg = new T.BufferGeometry(), pp = new Float32Array(PN * 3).fill(99), pc = new Float32Array(PN * 3), ps = Array.from({ length: PN }, () => ({ v: [0, 0, 0], l: 0, m: 1, c: [1, 1, 1] })); let pi = 0;
  pg.setAttribute("position", new T.BufferAttribute(pp, 3)); pg.setAttribute("color", new T.BufferAttribute(pc, 3));
  const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#fff"); r.addColorStop(.35, "rgba(255,255,255,.7)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  const pts = new T.Points(pg, new T.PointsMaterial({ size: .06, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
  function puff(x, y, z, n, sp, iris) { if (reduce) n = Math.ceil(n / 5); for (let i = 0; i < n; i++) { const k = pi++ % PN, q = ps[k], a = Math.random() * 6.283, s = sp * (.2 + Math.random()); pp.set([x + (Math.random() - .5) * .08, y, z], k * 3); q.v = [Math.cos(a) * s, Math.sin(a) * s * .8 + sp * .35, (Math.random() - .2) * s]; q.m = q.l = .9 + Math.random() * 1.5; const h = Math.random() * 6.283; q.c = iris ? [.6 + .4 * Math.cos(h), .6 + .4 * Math.cos(h + 2.1), .6 + .4 * Math.cos(h + 4.2)] : [.95, .88, .84]; } }

  /* ---------- 卡包 ---------- */
  const HW = 1.5, HH = 2.15, SE = 4.3 * .08, yt = HH - SE, yb = -HH + SE, NX = 150, NY = 74;
  /* 撕口是一條乾淨的直線，像沿著易撕線劃開 */
  const tearY = () => yt + .05, colX = i => -HW + 2 * HW * i / NX;
  function Pack(label) {
    const art = Art.drawPack(label), map = tex(art.color, 1), orm = tex(art.orm), bump = tex(art.bump);
    const print = { map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, bumpMap: bump, bumpScale: 1.6, iridescence: .55, iridescenceMap: orm, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 420], envMapIntensity: 1.5 };
    const mF = phys(print), mS = phys({ ...print, transparent: true }), mIn = phys({ color: "#b3adba", metalness: .85, roughness: .42, side: T.BackSide, envMapIntensity: .8, transparent: true }), mB = phys({ color: "#8d8794", metalness: .8, roughness: .5, side: T.DoubleSide, envMapIntensity: .55 }), mE = phys({ color: "#cfc3cf", metalness: 0, roughness: .8, side: T.DoubleSide, envMapIntensity: .4 });
    const grid = (nx, ny) => { const g = new T.PlaneGeometry(1, 1, nx, ny); return g; };
    const uv = g => { const P = g.attributes.position, V = g.attributes.uv; for (let i = 0; i < P.count; i++) V.setXY(i, (P.getX(i) + HW) / 3, (P.getY(i) + HH) / 4.3); };
    const bodyG = grid(NX, NY), backG = grid(40, 40), SN = 5, stripG = grid(NX, SN), base = [];
    function bodyZ(x, y, m) { const s = clamp((y - yb) / (yt - yb)), ev = Math.min(1, Math.min(s, 1 - s) / .17), eu = Math.min(1, (1 - Math.abs(x) / HW) / .17), pv = 1 - (1 - ev) * (1 - ev), pu = 1 - (1 - eu) * (1 - eu), dome = 1 - .3 * Math.pow(2 * s - 1, 2) - .25 * Math.pow(x / HW, 2);
      return .2 * pv * pu * dome + pv * pu * .014 * (Math.sin(x * 5.1 + y * 2.3) + Math.sin(y * 6.7 - x * 3.1)) + m * .24 * (1 - Math.pow(x / HW, 2)) * smooth(.45, 1, s); }
    const fill = (g, nx, ny, sign, m) => { const P = g.attributes.position; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = -HW + 2 * HW * i / nx, a = tearY(x) - (sign < 0 ? .02 : 0), b = -HH + (nx === NX ? 0 : .03), y = a + (b - a) * j / ny; P.setXYZ(j * (nx + 1) + i, x, y, sign * bodyZ(x, y, m) - (sign < 0 ? .012 : 0)); } P.needsUpdate = true; };
    fill(bodyG, NX, NY, 1, 0); uv(bodyG); fill(backG, 40, 40, -1, 0);
    for (let j = 0; j <= SN; j++) for (let i = 0; i <= NX; i++) { const x = colX(i), a = HH, b = tearY(x); base.push([x, a + (b - a) * j / SN]); }
    { const P = stripG.attributes.position; base.forEach((p, i) => P.setXYZ(i, p[0], p[1], 0)); uv(stripG); }
    const edgeG = new T.BufferGeometry(), eP = new Float32Array((NX + 1) * 6), eI = []; for (let i = 0; i < NX; i++) { const a = i * 2; eI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } edgeG.setAttribute("position", new T.BufferAttribute(eP, 3)); edgeG.setIndex(eI); edgeG.setDrawRange(0, 0);
    const edge = m => { for (let i = 0; i <= NX; i++) { const x = colX(i), y = tearY(x), z = bodyZ(x, y, m) + .004; eP.set([x, y - .014, z, x, y + .004, z], i * 6); } edgeG.attributes.position.needsUpdate = true; edgeG.computeVertexNormals(); };
    edge(0); bodyG.computeVertexNormals(); backG.computeVertexNormals(); stripG.computeVertexNormals();
    const grp = new T.Group(), body = new T.Mesh(bodyG, mF), back = new T.Mesh(backG, mB), sg = new T.Group(), s1 = new T.Mesh(stripG, mS), s2 = new T.Mesh(stripG, mIn), ed = new T.Mesh(edgeG, mE); sg.add(s1, s2); grp.add(body, back, sg, ed); [s1, s2, body].forEach(m => m.frustumCulled = false); scene.add(grp);
    const api = { grp, strip: sg, p: 0,
      tear(p, dir) { api.p = p; const P = stripG.attributes.position, xc = -HW + p * 2 * HW, RR = .46, mx = 2.5;
        base.forEach(([x, y], i) => { const X = x * dir, d = xc - X; if (d <= 0 || p <= 0) return P.setXYZ(i, x, y, 0); const th = Math.min(d / RR, mx), ex = Math.max(0, d - mx * RR);
          P.setXYZ(i, (xc - RR * Math.sin(th) - ex * Math.cos(th)) * dir, y + d * .16 + ex * .1 + (y - yt) * .1 * th, RR * (1 - Math.cos(th)) + ex * Math.sin(th) + .004); });
        P.needsUpdate = true; stripG.computeVertexNormals(); const n = Math.floor(p * NX); edgeG.setDrawRange(dir > 0 ? 0 : (NX - n) * 6, n * 6); },
      mouth(m) { fill(bodyG, NX, NY, 1, m); fill(backG, 40, 40, -1, m); bodyG.computeVertexNormals(); backG.computeVertexNormals(); edge(m); },
      fadeStrip(o) { mS.opacity = mIn.opacity = o; },
      dispose() { scene.remove(grp); [bodyG, backG, stripG, edgeG, map, orm, bump, mF, mS, mIn, mB, mE].forEach(o => { lit.delete(o); o.dispose(); }); } };
    return api;
  }

  /* ---------- 卡片 ---------- */
  const KW = 2.45, KH = 3.43, cardG = (() => { const s = new T.Shape(), w = KW / 2, h = KH / 2, r = .1; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
    const g = new T.ShapeGeometry(s, 8), P = g.attributes.position, V = g.attributes.uv; for (let i = 0; i < P.count; i++) V.setXY(i, P.getX(i) / KW + .5, P.getY(i) / KH + .5); return g; })();
  const backs = {};   /* 每種包裝顏色各一張卡背，畫過就留著 */
  function Card(c, i) {
    const a = Art.drawCard(c, { foil: c.isFoil, idx: c.idx, maps: true }), map = tex(a.color, 1), orm = tex(a.orm);
    const bk = c.film || "plum"; if (!backs[bk]) { const b = Art.drawBack(bk), o = tex(b.orm); backs[bk] = phys({ map: tex(b.color, 1), metalnessMap: o, roughnessMap: o, metalness: 1, roughness: 1, envMapIntensity: 1.2 }); }
    const m = phys({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, envMapIntensity: .75, clearcoat: c.isFoil ? .22 : .2, clearcoatRoughness: .16 });
    const grp = new T.Group(), f = new T.Mesh(cardG, m), b = new T.Mesh(cardG, backs[bk]); f.position.z = .004; b.position.z = -.004; b.rotation.y = Math.PI; grp.add(f, b);
    let holo = null, mt = null;
    if (c.isFoil) { mt = tex(a.mask); holo = new T.Mesh(cardG, new T.ShaderMaterial({ uniforms: { tM: { value: mt }, uR: { value: new T.Vector2() }, uI: U.uI, uG: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec2 v; uniform sampler2D tM; uniform vec2 uR; uniform float uI,uG; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
        void main(){ float m=texture2D(tM,v).r; float q=v.x*.75+v.y*1.05+uR.x*1.7+uR.y*1.3; vec3 c=.5+.5*cos(6.2832*(q*1.25+vec3(0.,.33,.67)));
          float b=pow(.5+.5*cos(6.2832*(q*.95+.1)),5.); vec2 g=floor(v*vec2(150.,210.)); float s=h(g), sp=smoothstep(.93,1.,sin(6.2832*(s*3.+q*2.6))) * step(.86,h(g+7.));
          gl_FragColor=vec4((c*(.10+.62*b)+vec3(1.,.95,.9)*sp*.85)*m*min(uI,1.3)*uG,1.); }` })); holo.position.z = .008; grp.add(holo); }
    grp.visible = false; scene.add(grp);
    const cur = { x: 0, y: 0, z: 0, rx: 0, ry: Math.PI, rz: 0, s: 1 };
    return { c, i, grp, f, holo, cur, tg: { ...cur }, k: 6, up: false, tilt: 0,
      set(o, snap) { Object.assign(this.tg, o); if (snap) Object.assign(cur, o); },
      dispose() { scene.remove(grp); lit.delete(m); [map, orm, m, mt, holo && holo.material].forEach(o => o && o.dispose()); } };
  }

  /* ---------- 流程 ---------- */
  let pack = null, cards = [], phase = "idle", cur = 0, tok = 0, cb = {}, focus = -1, hover = -1, showX = 0;
  const base = { x: 0, y: .32, s: 1, ry: 0, rx: 0, bob: 1 };
  const on = (n, ...a) => cb[n] && cb[n](...a), go = p => { phase = p; on("phase", p, cur); };
  function clear() { tok++; tweens.clear(); pack && pack.dispose(); cards.forEach(c => c.dispose()); pack = null; cards = []; cur = 0; focus = hover = -1; drag = null; pool.material.uniforms.uS.value = 0; }

  async function showPack(label, o = {}) { /* 燈先亮在旁邊，再掃到卡包上 */
    clear(); const me = tok; phase = "idle"; showX = o.side ? 1 : 0; pack = Pack(label); pack.grp.visible = true; Object.assign(base, { x: sideX(), y: sideY(), s: sideS(), rx: 0, ry: -.5, bob: 1 });
    Object.assign(L, { i: 0, w: .5, aim: base.x - 3.4 }); pool.material.uniforms.uS.value = .75;
    await wait(.35); if (me !== tok) return; to(L, { i: .75 }, .5, out); await wait(.4); if (me !== tok) return;
    tween(2, t => { base.ry = -.5 + .5 * t; }); await to(L, { aim: base.x, w: 1, i: 1 }, 1.7); if (me !== tok) return;
    go(o.side || o.locked ? "show" : "sealed");
  }
  const sideX = () => showX && W > H ? -W * .2 : 0, sideY = () => showX && W <= H ? 1.25 : .42, sideS = () => showX && W <= H ? .72 : W < 4.1 ? .94 : 1;

  function arm(list) { cards.forEach(c => c.dispose()); cards = list.map(Card); }  /* 卡片先備好，撕開時才不會卡頓 */
  let dir = 1;
  async function open() {
    if (phase !== "sealed" || !pack || !cards.length) return; Sound.wake(); Sound.snap(); const me = tok; go("opening"); drag = null;
    const p0 = pack.p; await tween(.42 * (1 - p0) + .05, t => { const p = p0 + (1 - p0) * t; ripFx(p); pack.tear(p, dir); }, t => t); if (me !== tok) return;
    buzz(24); const s = pack.strip, pk = pack;
    tween(1.1, t => { s.position.set(dir * 3.4 * t, 1.1 * t - 3.4 * t * t, 1.3 * t); s.rotation.set(-1.1 * t, .5 * t * dir, -1.9 * t * dir); pk.fadeStrip(1 - smooth(.55, 1, t)); }, t => t).then(() => { s.visible = false; });
    to(L, { i: .5, w: .82 }, .9); await tween(.8, t => pk.mouth(t), out); if (me !== tok) return;
    /* 整疊卡從袋口升起，袋子沉進黑暗 */
    cards.forEach((c, i) => { c.grp.visible = true; c.k = 40; c.set({ x: base.x, y: base.y - .06, z: .03 - i * .011, rx: 0, ry: Math.PI, rz: 0, s: base.s }, true); });
    base.bob = 0; to(L, { i: 1, w: 1 }, 1.8);
    const y0 = base.y, sc = base.s;
    await tween(1.9, t => { const up = smooth(0, .8, t) * 1.75 * sc, dn = smooth(.34, 1, t) * 6.6; cards.forEach(c => c.set({ y: y0 - .06 + up - smooth(.5, 1, t) * (y0 - .06 + up - revealY()) })); base.y = y0 - dn; base.rx = -.12 * smooth(.3, 1, t); pool.material.uniforms.uS.value = .75 * (1 - .4 * t); }, t => t); if (me !== tok) return;
    pack.dispose(); pack = null; cards.forEach(c => c.k = 7); stack(); arrive();
  }
  /* 扣掉上方導覽和下方文字按鈕，剩下的才是放卡片的地方 */
  const topH = () => 84 / innerHeight * H, footH = () => 204 / innerHeight * H, room = () => Math.max(1.6, H - topH() - footH()), midY = () => (footH() - topH()) / 2;
  const revealY = midY, revealS = () => Math.min(1.28, W * .8 / KW, room() / KH / 1.07);
  function stack() { cards.forEach((c, i) => { const d = i - cur; if (d < 0) return; c.set({ x: d ? (d % 2 ? .05 : -.045) * d : 0, y: revealY() - d * .045 - (d ? .04 : 0), z: d ? -.25 - d * .05 : .75, rz: d ? (d % 2 ? -.014 : .012) * d : 0, rx: 0, s: revealS(), ry: c.up ? 0 : Math.PI }); }); }
  async function arrive() { const me = tok, c = cards[cur];
    if (c.c.isFoil) { /* 停一拍：全場轉暗，光收成一線 */
      go("hush"); await to(L, { i: .05, w: .5 }, 1.1); if (me !== tok) return; await wait(.75); if (me !== tok) return; await to(L, { i: .8, w: .62 }, 1.3); if (me !== tok) return; }
    go("facedown"); }
  async function flip() { if (phase !== "facedown") return; const me = tok, c = cards[cur]; c.up = true; c.k = c.c.isFoil ? 3.6 : 6; c.set({ ry: 0, z: 1 }); go("turning"); buzz(8);
    if (c.c.isFoil) { await wait(.42); if (me !== tok) return; buzz([12, 50, 24]); puff(0, revealY(), .9, 190, 1.9, true); to(L, { i: 1.65 }, .28, out).then(() => me === tok && to(L, { i: 1.12, w: .95 }, 1.6)); tween(.9, t => { c.holo.material.uniforms.uG.value = t; }, out); tween(1.3, t => { c.tilt = Math.sin(t * Math.PI * 2) * .3 * (1 - t); }, t => t); await wait(.75); }
    else { puff(0, revealY() - 1, .8, 10, .5); await wait(.4); }
    if (me !== tok) return; c.k = 7; go("faceup"); }
  async function next(sx = cur % 2 ? 1 : -1, vy = 0) { if (phase !== "faceup") return; const me = tok, c = cards[cur];
    if (cur === cards.length - 1) return final();
    go("passing"); c.k = 4.2; c.set({ x: sx * (W / 2 + 2.4), y: revealY() + .3 + vy, rz: -sx * .4, rx: 0, z: 1.2 }); cur++; stack(); await wait(.32); if (me !== tok) return; c.grp.visible = false; arrive(); }
  async function final() { const me = tok; go("gather"); focus = -1; to(L, { i: 1, w: W > H ? 1.9 : 1.35 }, 1.4); cards.forEach((c, i) => { c.grp.visible = true; c.k = 4.4; }); lay(); await wait(1.1); if (me !== tok) return; cards.forEach(c => c.k = 7); go("final"); }
  /* 跳過逐張翻卡，直接攤開五張 */
  function skip() { if (!cards.length || ["idle", "show", "gather", "final"].includes(phase)) return; tok++; tweens.clear(); drag = null; if (pack) { pack.dispose(); pack = null; } pool.material.uniforms.uS.value = .45; cur = cards.length - 1;
    cards.forEach(c => { if (!c.grp.visible) c.set({ x: 0, y: revealY() - 1.2, z: -.2, rx: 0, ry: 0, rz: 0, s: .5 }, true); c.up = true; c.tilt = 0; if (c.holo) c.holo.material.uniforms.uG.value = 1; }); final(); }
  function lay() { const fit = (n, rows) => Math.min(.8, W * .9 / (n * KW * 1.1), room() / (rows * KH * 1.06)), row = fit(5, 1.1), grid = fit(3, 2), wide = row >= grid, s = Math.max(row, grid), gx = KW * s * 1.1, my = midY();
    cards.forEach((c, i) => { if (i === focus) return c.set({ x: 0, y: revealY(), z: 2, rx: 0, ry: 0, rz: 0, s: Math.min(1.1, revealS() * .87) });
      if (wide) { const d = i - 2; c.set({ x: d * gx, y: my + .08 - d * d * .045 + (i === hover ? .16 : 0), z: 0, rz: -d * .03, rx: 0, ry: 0, s }); }
      else { const r = i < 2 ? 1 : 0, col = r ? i - .5 : i - 3; c.set({ x: col * gx, y: my + (r ? .53 : -.53) * KH * s, z: i * .01, rz: 0, rx: 0, ry: 0, s }); } }); }

  /* ---------- 操作 ---------- */
  const ptr = { x: 0, y: 0, live: 0 }, ray = new T.Raycaster(), v2 = new T.Vector2(); let drag = null, lastRip = 0;
  const wpt = e => ({ x: (e.clientX / innerWidth - .5) * W, y: (.5 - e.clientY / innerHeight) * H });
  const hit = (e, objs) => { v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(v2, cam); return ray.intersectObjects(objs, true)[0]; };
  const cardAt = e => { const h = hit(e, cards.filter(c => c.grp.visible).map(c => c.grp)); return h ? cards.findIndex(c => c.grp === h.object.parent) : -1; };
  function ripFx(p) { if (p - lastRip > .03) { lastRip = p; buzz(4); const x = (-HW + p * 2 * HW) * dir * base.s + base.x; puff(x, base.y + (yt + .06) * base.s, .12, 5, .7); } }
  cv.addEventListener("pointerdown", e => { Sound.wake(); const w = wpt(e);
    if (phase === "sealed" && pack && hit(e, [pack.grp])) { drag = { k: "tear", x: w.x, p: pack.p }; if (pack.p === 0) lastRip = 0; }
    else if ((phase === "facedown" || phase === "faceup") && cardAt(e) === cur) drag = { k: "card", x: w.x, y: w.y, t: performance.now(), dx: 0, dy: 0 };
    else if (phase === "final") drag = { k: "tap", i: cardAt(e) };
    if (drag) try { cv.setPointerCapture(e.pointerId); } catch {} });
  cv.addEventListener("pointermove", e => { const w = wpt(e); ptr.x = clamp(w.x / (W / 2), -1, 1); ptr.y = clamp(w.y / (H / 2), -1, 1); ptr.live = 1;
    if (!drag) { let c = ""; if (phase === "sealed") c = pack && hit(e, [pack.grp]) ? "grab" : ""; else if (phase === "facedown" || phase === "faceup") c = cardAt(e) === cur ? "pointer" : ""; else if (phase === "final") { const i = e.pointerType === "mouse" ? cardAt(e) : -1; if (i !== hover) { hover = i; lay(); on("hover", i); } c = i >= 0 ? "pointer" : ""; } cv.style.cursor = c; return; }
    if (drag.k === "tear" && phase === "sealed") { const dx = w.x - drag.x; if (pack.p === 0 && Math.abs(dx) > .05) dir = Math.sign(dx); const p = clamp(drag.p + dx * dir / (2.55 * base.s)); cv.style.cursor = "grabbing"; if (p > pack.p) { ripFx(p); pack.tear(p, dir); on("tear", p); } if (pack.p > .9) open(); }
    else if (drag.k === "card") { drag.dx = w.x - drag.x; drag.dy = w.y - drag.y; if (phase === "faceup") cards[cur].set({ x: drag.dx, y: revealY() + drag.dy, rz: -drag.dx * .07 }); } });
  const up = () => { const d = drag; drag = null; cv.style.cursor = ""; if (!d) return;
    if (d.k === "tear") { if (phase === "sealed" && pack.p > .5) open(); }
    else if (d.k === "card") { const m = Math.hypot(d.dx, d.dy), q = m / Math.max(1, performance.now() - d.t); if (phase === "facedown") flip(); else if (phase === "faceup") { if (m < .1) next(); else if (Math.abs(d.dx) > 1 || q > .006) next(Math.sign(d.dx) || 1, d.dy); else stack(); } }
    else if (d.k === "tap" && phase === "final") { focus = d.i === focus ? -1 : d.i; if (d.i >= 0) lay(); on("focus", focus); } };
  cv.addEventListener("pointerup", e => { Sound.wake(); up(); if (e.pointerType !== "mouse") ptr.live = 0; }); cv.addEventListener("pointercancel", () => { if (drag && drag.k === "card" && phase === "faceup") stack(); drag = null; }); document.addEventListener("pointerleave", () => { ptr.live = 0; });
  const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };

  /* ---------- 畫面 ---------- */
  let q = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2), slow = 0, cnt = 0, sum = 0;
  function size() { const w = innerWidth, h = innerHeight, a = w / h; H = Math.max(7.4, 3.75 / a); W = H * a; cam.aspect = a; cam.fov = 2 * Math.atan(H / 2 / D) * 180 / Math.PI; cam.updateProjectionMatrix(); R.setPixelRatio(q); R.setSize(w, h, false); dust.material.uniforms.uPx.value = q * h / 420; if (pack && (phase === "show" || phase === "sealed")) Object.assign(base, { x: sideX(), y: sideY(), s: sideS() }), L.aim = base.x; if (cards.length && ["facedown", "faceup"].includes(phase)) stack(); if (phase === "final") lay(); }
  addEventListener("resize", size); size();
  let last = 0, on3d = true;
  function step(dt) {
    now += dt; for (const t of [...tweens]) { t.t += dt; const k = clamp(t.t / t.d); t.fn(t.e(k), k); if (k >= 1) { tweens.delete(t); t.res(); } }
    const damp = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * dt)), px = ptr.live ? ptr.x : 0, py = ptr.live ? ptr.y : 0;
    L.x = damp(L.x, L.aim + (phase === "sealed" || phase === "show" ? 0 : px * .15), 5); const ax = L.x * .3 + 1.1 + px * .5;
    U.uA.value.set(ax, H / 2 + 2.4); U.uB.value.set(L.x, FLOOR); U.uI.value = L.i; U.uW.value = L.w * Math.min(1, .55 + W * .06); U.uT.value = now; pool.position.x = L.x;
    spot.position.set(ax + px * 2.2, 5.6 + py, 7); spot.target.position.set(L.x, 0, 0);
    const off = pack ? smooth(3.2, .6, Math.abs(L.x - base.x)) : 1, lv = L.i * off; spot.intensity = 3 * lv; rim.intensity = .9 * lv; amb.intensity = .05 + .25 * lv; lit.forEach(m => m.envMapIntensity = m.userData.e * (.03 + .97 * lv));
    if (pack) { const g = pack.grp, idle = !ptr.live && !drag, b = reduce ? 0 : base.bob, tearing = drag && drag.k === "tear";
      const ry = base.ry + (tearing ? 0 : idle ? Math.sin(now * .75) * .2 * b : px * .5 * b), rx = base.rx + (tearing ? 0 : idle ? Math.sin(now * .6) * .035 * b : -py * .26 * b);
      g.rotation.y = damp(g.rotation.y, ry, 5); g.rotation.x = damp(g.rotation.x, rx, 5); g.rotation.z = damp(g.rotation.z, 0, 14); g.position.set(base.x, base.y + Math.sin(now * 1.05) * .05 * b, 0); g.scale.setScalar(base.s); }
    cards.forEach((c, i) => { if (!c.grp.visible) return; const o = c.cur, t = c.tg; for (const k in o) o[k] = damp(o[k], t[k], drag && i === cur && k !== "ry" ? 22 : c.k);
      const top = (i === cur && phase !== "final" && phase !== "gather" && phase !== "opening") || i === focus, a = top ? 1 : phase === "final" ? .45 : 0, idle = ptr.live ? 0 : Math.sin(now * .8 + i) * .11 * (reduce ? 0 : 1);
      const tx = a * (-py * .28), ty = a * (px * .42 + idle) + c.tilt; c.a = damp(c.a || 0, tx, 6); c.b = damp(c.b || 0, ty, 9);
      c.grp.position.set(o.x, o.y, o.z + Math.sin(Math.min(Math.PI, Math.abs(o.ry))) * .7); c.grp.rotation.set(o.rx + c.a, o.ry + c.b, o.rz); c.grp.scale.setScalar(o.s);
      if (c.holo) { c.holo.visible = Math.cos(o.ry + c.b) > 0; c.holo.material.uniforms.uR.value.set(c.b + o.x * .05, c.a + Math.sin(now * .35) * .05); } });
    const P = pg.attributes.position.array, C = pg.attributes.color.array; for (let k = 0; k < PN; k++) { const s = ps[k]; if (s.l <= 0) { C[k * 3] = C[k * 3 + 1] = C[k * 3 + 2] = 0; continue; } s.l -= dt; const f = Math.exp(-2.1 * dt); s.v[0] *= f; s.v[1] = s.v[1] * f - .32 * dt; s.v[2] *= f; for (let j = 0; j < 3; j++) { P[k * 3 + j] += s.v[j] * dt; C[k * 3 + j] = s.c[j] * Math.min(1, s.l / s.m * 1.4) * Math.min(1.2, L.i + .25); } } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
  }
  function frame(t) { requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (!on3d) return; step(Math.min(.05, Math.max(.001, raw))); R.render(scene, cam);
    if (raw < .25) { sum += raw; if (++cnt === 40) { slow = sum / cnt > .024 ? slow + 1 : 0; cnt = sum = 0; if (slow > 1 && q > 1) { q = Math.max(1, q * .8); slow = 0; size(); } } } }
  requestAnimationFrame(frame);

  return { showPack, arm, open, flip, next, skip, clear, unlock() { showX = 0; if (phase === "show") go("sealed"); }, on: o => cb = o, run: v => { on3d = v; }, get phase() { return phase; }, get cur() { return cur; }, get cards() { return cards; }, unfocus() { focus = -1; lay(); }, _step(n) { for (let i = 0; i < n; i++) step(1 / 60); R.render(scene, cam); } };
})();

/* ---------- 聲音：只有撕開卡包時才有，即時合成 ---------- */
const Sound = (() => {
  let A = null, late = 0;
  /* ambient：跟著 iPhone 的靜音開關走，也不會中斷使用者正在聽的音樂 */
  try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
  /* 瀏覽器規定要先有操作才能出聲；手機上手指放開才算，所以撕開的那一聲可能要補放 */
  function wake() { try { A = A || new (window.AudioContext || window.webkitAudioContext)(); if (A.state !== "running") A.resume().then(() => { if (late && performance.now() - late < 1200) snap(); late = 0; }).catch(() => {}); } catch {} }
  function noise(d, f0, f1, g, q, type) { if (!A || A.state !== "running") return false;
    const n = A.createBufferSource(), b = A.createBuffer(1, Math.ceil(A.sampleRate * d), A.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const f = A.createBiquadFilter(), v = A.createGain(), t = A.currentTime; n.buffer = b; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + .002); v.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(f).connect(v).connect(A.destination); n.start(); return true; }
  /* 清脆的一聲：極短的起音，接一道往上收的亮聲，約 0.1 秒 */
  const snap = () => { if (!noise(.018, 5200, 3000, .5, .8, "bandpass")) { late = performance.now(); return; } noise(.11, 2800, 8200, .42, 1.3, "bandpass"); };
  return { wake, snap };
})();
