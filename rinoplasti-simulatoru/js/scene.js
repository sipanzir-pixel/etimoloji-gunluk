/* Ameliyathane sahnesi: ışık, örtüler, masa, alet tepsisi, kamera, son işlem */
{
const { PI, sin, cos, abs, max, min, exp, sqrt, hypot } = Math, { clamp, lerp, smooth, v } = RS;
RS.makeScene = (T, X, canvas, B, lite) => {
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .86; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.localClippingEnabled = true;
  const s = new T.Scene(); s.background = new T.Color('#0d2422'); s.fog = new T.Fog('#0d2422', 1500, 4200);
  /* ortam yansıması: tepe lambaları ve yan panolar */
  { const e = new T.Scene(), bx = (w, h, d, x, y, z, c, i) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m); };
    e.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ color: '#20403c', side: T.BackSide })));
    for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; bx(3.4, 3.4, .5, 6 + 5 * cos(a), 8 + 5 * sin(a), 30, '#fff6e8', 16); bx(2.6, 2.6, .5, -18 + 4 * cos(a), -10 + 4 * sin(a), 26, '#eaf4ff', 10); }
    bx(.5, 16, 10, -34, 6, 8, '#cfe6e2', 1.6); bx(.5, 20, 8, 34, 0, 10, '#d8ece8', 1.3); bx(26, .5, 7, 0, 36, 10, '#cfe0dd', 1); bx(60, 60, .5, 0, 0, -20, '#0c2a27', 1);
    const p = new T.PMREMGenerator(r); s.environment = p.fromScene(e, .02).texture; s.environmentIntensity = .62; p.dispose(); }
  const key = new T.SpotLight('#fff1e0', 4.9, 0, .19, .55, 0); key.position.set(90, 170, 980); key.target.position.set(0, 12, 105); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); key.shadow.camera.near = 700; key.shadow.camera.far = 1150; key.shadow.bias = -.0006; key.shadow.normalBias = .25; key.shadow.radius = 5; s.add(key, key.target);
  const fill = new T.SpotLight('#dcebff', 1.5, 0, .3, .8, 0); fill.position.set(-330, -260, 760); fill.target.position.set(0, 5, 105); s.add(fill, fill.target);
  const amb = new T.SpotLight('#ffeede', 1.25, 0, .75, .9, 0); amb.position.set(-200, 260, 1500); amb.target.position.set(-120, -180, 0); s.add(amb, amb.target); const head = new T.SpotLight('#fff6ea', 1.15, 0, .5, .9, 0); s.add(head, head.target); s.add(new T.HemisphereLight('#d9eeea', '#4a2f28', .30));
  const det = RS.detailTexture(T, lite ? 256 : 512);

  /* --- kumaş --- */
  const cloth = (c, o = {}) => { const m = RS.tissue(T, det, { color: c, rough: .92, sheen: .5, sheenC: '#7fc2b4', spec: .25, scale: [.006, .55, .02], bump: [.9, .05, 0], wrap: [.15, .15, .15], env: .35, side: T.DoubleSide, ...o }); return m; };
  const green = cloth('#1e6b60'), blue = cloth('#2f7f8d');
  const coarse = (() => { /* yüzün tamamı için kaba yükseklik */ const W = 101, H = 141, a = new Float32Array(W * H).fill(-1e3), P = B.V, I = B.F.rest; for (const J of [I, B.F.flap]) for (let k = 0; k < J.length; k++) { const i = J[k] * 3, x = Math.round((P[i] + 100) / 2), y = Math.round((P[i + 1] + 170) / 2.2); if (x >= 0 && x < W && y >= 0 && y < H) { const q = y * W + x; if (P[i + 2] > a[q]) a[q] = P[i + 2]; } }
    for (let n = 0; n < 3; n++) for (let q = W + 1; q < a.length - W - 1; q++) if (a[q] < -900) { let m = 0, c = 0; for (const d of [-1, 1, -W, W]) if (a[q + d] > -900) { m += a[q + d]; c++; } if (c) a[q] = m / c; }
    for (let n = 0; n < 2; n++) { const b = a.slice(); for (let q = W + 1; q < a.length - W - 1; q++) if (b[q] > -900) { let m = 0, c = 0; for (const d of [0, -1, 1, -W, W]) if (b[q + d] > -900) { m += b[q + d]; c++; } a[q] = m / c; } } const g = (i, j) => { const z = a[clamp(j, 0, H - 1) * W + clamp(i, 0, W - 1)]; return z < -900 ? 20 : z; }; return (x, y) => { const X = (x + 100) / 2, Y = (y + 170) / 2.2, i = Math.floor(X), j = Math.floor(Y), u = X - i, w = Y - j; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w; }; })();
  const wrinkle = (x, y) => 5 * sin(x * .031 + 1.7 * sin(y * .017)) * sin(y * .026 + 1.3 * sin(x * .021)) + 3 * sin((x + y) * .05 + 2 * sin(x * .03)) + 1.6 * sin(x * .11 - y * .07);
  /* yüz açıklıklı örtü */
  { const nA = 160, nR = 60, P = [], I = []; for (let j = 0; j <= nR; j++) for (let i = 0; i < nA; i++) { const a = i / nA * 2 * PI, c = cos(a), q = sin(a), up = q > 0; const x0 = 61 * Math.sign(c) * abs(c) ** (q > 0 ? .8 : .92), y0 = q > 0 ? 6 + 69 * abs(q) ** .85 : 3 - 57 * abs(q) ** .96, t = j / nR, R = t < .12 ? t / .12 * 12 : 12 + ((t - .12) / .88) ** 1.7 * 760; const d = v.norm([c, q, 0]), x = x0 + d[0] * R, y = y0 + d[1] * R; let z;
      const zs = R > 5 ? max(coarse(x, y), coarse(x - 4, y), coarse(x + 4, y), coarse(x, y - 5), coarse(x, y + 5)) + 1 : coarse(x, y); const headTop = 118 - .0075 * x * x * .9 - .010 * max(0, y - 50) ** 2 * .8, chest = 78 + 26 * smooth(-120, -330, y) - .0011 * x * x; z = y > -70 ? headTop - 8 : lerp(min(headTop, 112), chest, smooth(-70, -210, y)); z = lerp(zs, z, smooth(4, 60, R)); z = max(z, R < 95 ? zs + 1.5 * smooth(20, 40, R) : -1e3) + 1.6 + 2.2 * smooth(0, 3, R) + 1.8 * exp(-(((R - 5) / 4) ** 2)) + (R < .5 ? -2.4 : 0); z += wrinkle(x, y) * smooth(8, 70, R) * .8; const side = abs(x); z = lerp(z, max(-160, z - (side - 250) * 1.6), smooth(230, 330, side) * (y < 40 ? 1 : 1)); if (y > 60) z = max(-60, z); P.push(x, y, z); }
    for (let j = 0; j < nR; j++) for (let i = 0; i < nA; i++) { const a = j * nA + i, b = j * nA + (i + 1) % nA; I.push(a, b, a + nA, b, b + nA, a + nA); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I.map((_, k) => I[k - k % 3 + [0, 2, 1][k % 3]])); g.computeVertexNormals(); RS.rest(T, g); const m = new T.Mesh(g, green); m.receiveShadow = m.castShadow = true; s.add(m); }
  /* vücut örtüsü uzantısı + masa */
  const box = (w, h, d, m, x, y, z) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; s.add(k); return k; };
  const std = (c, ro, me = 0, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: ro, metalness: me, ...o }), steel = std('#b9c0c4', .3, 1), pad = std('#1b2326', .7);
  { const g = new T.PlaneGeometry(640, 1150, 60, 90), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - 1150; let z = 86 + 30 * exp(-(((y + 380) / 260) ** 2)) - .0016 * x * x + wrinkle(x * .8, y * .8) * 1.5; z -= smooth(240, 320, abs(x)) * 190; p.setXYZ(i, x, y, z); } g.computeVertexNormals(); RS.rest(T, g); const m = new T.Mesh(g, green); m.receiveShadow = true; s.add(m); }
  box(560, 2050, 60, pad, 0, -820, -75); box(600, 2080, 24, steel, 0, -820, -118); box(260, 420, 700, std('#d6dcdb', .4, .3), 0, -900, -480); box(420, 900, 50, std('#d6dcdb', .4, .3), 0, -900, -850);
  /* oda */
  { const fl = std('#6d8f8a', .28), wl = std('#2f5b55', .8); const f = new T.Mesh(new T.PlaneGeometry(9000, 9000), fl); f.position.z = -880; f.receiveShadow = true; s.add(f);
    for (const [x, y, ry] of [[0, 3000, 0], [3200, 0, PI / 2], [-3200, 0, PI / 2]]) { const w = new T.Mesh(new T.BoxGeometry(7000, 40, 3200), wl); w.position.set(x, y, 700); w.rotation.z = ry; s.add(w); }
    /* anestezi monitörü */
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320; const c = cv.getContext('2d'); c.fillStyle = '#04100f'; c.fillRect(0, 0, 512, 320); const wave = (y, col, f) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let x = 0; x < 380; x++) c.lineTo(x + 10, y - f((x % 95) / 95)); c.stroke(); }; wave(80, '#5fe08a', t => 40 * exp(-(((t - .4) / .025) ** 2)) - 12 * exp(-(((t - .46) / .02) ** 2)) + 8 * exp(-(((t - .7) / .06) ** 2))); wave(170, '#ffd84a', t => 34 * exp(-(((t - .3) / .1) ** 2)) + 14 * exp(-(((t - .5) / .08) ** 2))); wave(260, '#7fd4ff', t => t > .2 && t < .7 ? 34 : 0); c.font = '600 44px sans-serif'; for (const [t, y, k] of [['72', 80, '#5fe08a'], ['99', 170, '#ffd84a'], ['35', 262, '#7fd4ff']]) { c.fillStyle = k; c.fillText(t, 420, y); }
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const mo = new T.Mesh(new T.PlaneGeometry(420, 262), new T.MeshBasicMaterial({ map: tx })); mo.position.set(760, 900, 420); mo.rotation.set(PI / 2, 0, 0); mo.rotation.order = 'ZXY'; mo.rotation.z = -.55; s.add(mo); const cs = box(450, 60, 300, std('#dfe5e3', .5), 775, 932, 420); cs.rotation.z = -.55; box(420, 380, 1100, std('#cfd8d6', .5), 820, 980, -330); }
  /* ameliyat lambaları */
  { const em = new T.MeshBasicMaterial({ color: '#fffaf0' }), sh = std('#e6ebea', .35, .2); const lamp = (x, y, z, R, tx, ty) => { const g = new T.Group(); const d = new T.Mesh(new T.CylinderGeometry(R, R * .86, 70, 48), sh); d.rotation.x = PI / 2; g.add(d); for (let i = 0; i < 19; i++) { const q = i ? (i < 7 ? 1 : 2) : 0, a = q === 1 ? i / 6 * 2 * PI : i / 12 * 2 * PI, k = new T.Mesh(new T.CircleGeometry(R * .13, 20), em); k.position.set(cos(a) * q * R * .36, sin(a) * q * R * .36, -37); k.rotation.x = PI; g.add(k); } g.position.set(x, y, z); g.lookAt(tx, ty, 100); g.rotateY(PI); const arm = new T.Mesh(new T.CylinderGeometry(22, 22, 900, 16), sh); arm.position.set(0, 0, 480); arm.rotation.x = PI / 2; g.add(arm); s.add(g); }; lamp(150, 330, 1500, 300, 0, 0); lamp(-620, -420, 1420, 230, 0, 0); }

  /* --- alet tepsisi (Mayo) ve greft masası --- */
  const TR = { x: -520, y: -120, z: 60 };
  { const g = new T.Group(); g.position.set(TR.x, TR.y, TR.z); const tr = new T.Mesh(new T.BoxGeometry(470, 330, 4), steel); g.add(tr); for (const [w, h, x, y] of [[474, 5, 0, 166], [474, 5, 0, -166], [5, 334, 236, 0], [5, 334, -236, 0]]) { const e = new T.Mesh(new T.BoxGeometry(w, h, 16), steel); e.position.set(x, y, 6); g.add(e); }
    const tg = new T.PlaneGeometry(462, 322, 50, 40), p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 4 + .35 * wrinkle(p.getX(i) * 1.4, p.getY(i) * 1.4) * .6); tg.computeVertexNormals(); RS.rest(T, tg); const tw = new T.Mesh(tg, blue); tw.position.z = 1; tw.receiveShadow = true; g.add(tw); const po = new T.Mesh(new T.CylinderGeometry(16, 16, 900, 20), steel); po.rotation.x = PI / 2; po.position.set(-250, 0, -450); g.add(po); s.add(g); }
  /* silikon kesme bloğu (mm kareli) */
  const BD = { x: -505, y: -232, z: 71, w: 110, h: 84 };
  { const cv = document.createElement('canvas'); cv.width = 1100; cv.height = 840; const c = cv.getContext('2d'); c.fillStyle = '#1c4a55'; c.fillRect(0, 0, 1100, 840); for (let i = 0; i <= 110; i++) { c.strokeStyle = i % 10 ? 'rgba(190,225,228,.10)' : 'rgba(190,225,228,.38)'; c.lineWidth = i % 10 ? 1 : 2; c.beginPath(); c.moveTo(i * 10, 0); c.lineTo(i * 10, 840); c.stroke(); if (i <= 84) { c.beginPath(); c.moveTo(0, i * 10); c.lineTo(1100, i * 10); c.stroke(); } } c.fillStyle = 'rgba(215,238,240,.85)'; c.font = '600 20px sans-serif'; for (let i = 1; i < 11; i++) c.fillText(i * 10, i * 100 + 4, 834);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const m = std('#fff', .5); m.map = tx; const sd = std('#235560', .5); const k = new T.Mesh(new T.BoxGeometry(BD.w, BD.h, 7), [sd, sd, sd, sd, m, sd]); k.position.set(BD.x, BD.y, BD.z - 3.5); k.receiveShadow = true; s.add(k); }
  const room = s.children.filter(o => !o.isLight), tray = [];
  const layInstruments = (inst, order) => {
    const it = order.map(id => { const g = inst[id].g.clone(), bb = new T.Box3().setFromObject(inst[id].g); return { id, g, bb, w: bb.max.x - bb.min.x }; }), tot = it.reduce((a, b) => a + b.w, 0), gap = (444 - tot) / (it.length - 1); let x = TR.x - 222;
    for (const { id, g, bb, w } of it) { const h = new T.Group(); h.add(g); g.position.set(-(bb.min.x + bb.max.x) / 2, -bb.max.y, -bb.min.z); h.position.set(x + w / 2, TR.y + 152, TR.z + 7); h.rotation.z = (tray.length % 3 - 1) * .015; h.traverse(o => { o.userData.tool = id; if (o.isMesh) o.castShadow = true; }); x += w + gap; s.add(h); tray.push(h); } };

  /* --- kamera --- */
  const cam = new T.PerspectiveCamera(24, 1, 8, 6000), rig = { t: [0, 8, 112], az: .5, el: .25, d: 330, g: null };
  cam.up.set(0, 1, 0);
  const place = () => { const e = clamp(rig.el, -1.45, 1.45); cam.position.set(rig.t[0] + rig.d * cos(e) * sin(rig.az), rig.t[1] + rig.d * sin(e), rig.t[2] + rig.d * cos(e) * cos(rig.az)); cam.lookAt(...rig.t); head.position.copy(cam.position); head.position.y += rig.d * .3; head.position.z += rig.d * .2; head.target.position.set(...rig.t); cam.updateMatrixWorld(); };
  const go = (o, ms = 900) => { const f = { t: rig.t.slice(), az: rig.az, el: rig.el, d: rig.d }; if (!ms) { Object.assign(rig, { t: o.t || rig.t, az: o.az ?? rig.az, el: o.el ?? rig.el, d: o.d ?? rig.d, g: null }); place(); return; } rig.g = { f, o: { t: o.t || f.t, az: o.az ?? f.az, el: o.el ?? f.el, d: o.d ?? f.d }, a: performance.now(), ms }; };
  /* süren geçişi son hâline getirir; görüntü belirgin kaydıysa true döner */
  const finish = () => { if (!rig.g) return false; const { o, a, ms } = rig.g; rig.g = null; go(o, 0); return performance.now() - a < ms * .86; };
  const step = now => { if (rig.g) { const k = clamp((now - rig.g.a) / rig.g.ms), e = k * k * (3 - 2 * k), { f, o } = rig.g; rig.t = v.mix(f.t, o.t, e); rig.az = lerp(f.az, o.az, e); rig.el = lerp(f.el, o.el, e); const far = hypot(...v.sub(f.t, o.t)) * .35 * sin(PI * e); rig.d = lerp(f.d, o.d, e) + far; if (k >= 1) rig.g = null; place(); return true; } return false; };
  /* --- son işlem --- */
  let comp = null, ao = null;
  const build = () => { if (lite) { comp = null; return; } const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); comp = new X.EffectComposer(r, rt); comp.addPass(new X.RenderPass(s, cam)); ao = new X.GTAOPass(s, cam, 4, 4); ao.output = X.GTAOPass.OUTPUT.Default; ao.updateGtaoMaterial({ radius: 5, distanceExponent: 1.4, thickness: 6, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1.5, rings: 2, samples: 12 }); ao.blendIntensity = .85; comp.addPass(ao); comp.addPass(new X.OutputPass()); };
  build();
  const size = (w, h, pr) => { r.setPixelRatio(pr); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (comp) { comp.setPixelRatio(pr); comp.setSize(w, h); } };
  const render = () => comp ? comp.render() : r.render(s, cam);
  place();
  return { get ao() { return ao; }, room: () => [...room, ...tray], green, head, r, s, cam, rig, go, finish, step, place, size, render, det, key, TR, BD, tray, layInstruments, coarse, setLite: on => { if (on) comp = null; else { lite = false; build(); } }, get lite() { return !comp; } };
};
}
