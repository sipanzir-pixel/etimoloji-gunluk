/* Hava yolu: burun sırtına dik internal valv kesiti, nefesle hareket eden yan duvar, sol ve sağ hava akımı.
   Dayanaklar: valv açısı beyaz hastalarda ortalama 11,4 derece (Suh 2008); spreader greft ve spreader flep sonrası açı ve akım benzer (Keyhan 2022).
   Açı değişimlerinin mm ve derece karşılığı, yan duvar esnekliği ve akım yüzdesi modelin varsayımıdır; ölçüm yerine geçmez. */
{
const { min, max, abs, round, tan, atan, sin, cos, exp, PI, hypot, sqrt } = Math, { clamp, lerp, smooth, interp, v, R } = RS;
const SD = ['L', 'R'], SG = { L: 1, R: -1 }, CAP = { L: 'Sol', R: 'Sağ' }, f1 = x => (abs(x) < .05 ? 0 : x).toFixed(1).replace('.', _t.c);
const Y0 = 14, WB = 20.6, WM = 22, YL = -11.5, CH = 4.5, NORM = 11.5;

/* kesit düzlemi: O ameliyat öncesi dorsal septum kenarı, t dorsum boyunca yukarı, n içeri (derinlik w). Burun tabanı yerinde kaldığı için derinlik hep buradan ölçülür */
RS.airPlane = B => { const Z = B.Zd, s = clamp((Z(Y0 - 4) - Z(Y0 + 4)) / 8, .5, .9), t = v.norm([0, 1, -s]); return { O: [0, Y0, Z(Y0) - .3], t, n: [0, t[2], -t[1]] }; };

/* ---- her yan için valv: açı, orta çatı onarımı, yan duvar esnekliği, nostril darlığı ---- */
RS.airway = (B, st, D, rep) => {
  const c = B.cs, pre = RS.casePre(c), P = RS.airPlane(B), dv = D.dv, x0 = dv ? RS.devAt(dv, P.O[2] - 3, Y0) : 0, drop = max(0, -(pre.tip[1] + D.dd[0]) - 1.2), r14 = RS.Rat(st, Y0), out = { P, dv, w0: r14 * .85 };
  const has = (rl, sd) => D.placed.some(g => D.rol(g) === rl && D.beds[g.place.bed].s === SG[sd] && D.nS(g));
  SD.forEach((sd, i) => {
    const sg = SG[sd], why = [], m = pre.mid[i], e = x0 * sg, sp = D.spr[sd], fl = D.flp[sd]; let k = rep || (sp ? 'spr' : fl ? 'flp' : st.sep[sd] ? 'us' : ''), a = NORM + (m < 0 ? 4.5 : 1.8) * m, g = 0, gh = 3.5, comp = .8, fix = true;
    a += e > 0 ? -1.55 * e : -.45 * e; if (e > .9) why.push(_t`septum ${f1(e)} mm bu yana sapmış`);
    if (m < -.3) why.push(_t('orta çatı yapısal olarak dar'));
    const coll = !rep && D.coll[sd]; if (k === 'spr') { const ok = rep || sp.ok && sp.fix > 0; fix = ok; g = rep ? 1.3 : sp.g.th; gh = rep ? 3.5 : clamp(R.obb(sp.g.r).W, 2, 5); a += ok ? 3.4 : 1; if (!ok) why.push(_t('spreader yerinde ya da dikili değil')); }
    if (k === 'flp') { fix = rep || fl.fix > 0; g = 1.05 * (rep ? 1 : fl.k); gh = rep ? 2.6 : fl.h; a += fix ? 3.2 * (rep ? 1 : clamp(fl.h / 2, .6, 1)) : .6; if (!fix) why.push(_t('flep dikilmemiş')); }
    if (k === 'us' && !coll) { a -= 1 + .55 * min(2.5, r14); why.push(_t('ULC greftsiz dikilmiş, çatı daraldı')); }
    if (k === '' && r14 > .4) a -= .5 * min(2.5, r14);
    if (coll && k !== 'spr' && k !== 'flp') { a -= 4.5; comp += 1.6; why.push(_t('ULC septuma bağlı değil')); }
    const weak = clamp((6.2 - D.llcW[sd]) / 2.6); comp += 2.6 * weak; if (weak > .15) why.push(_t`lateral krus ${f1(D.llcW[sd])} mm kalmış`);
    if (c.yas > 45) { comp += 1; why.push(_t('yan duvar gevşek')); } if (m < -.3) comp += .5;
    const bat = has('batten', sd), lcs = has('lcs', sd), rim = has('rim', sd); comp *= (bat ? .38 : 1) * (lcs ? .5 : 1) * (rim ? .78 : 1) * (g > .5 && fix ? .85 : 1);
    const mv = D.low[sd]; /* valvi kemiğin alt ucu daraltır */ if (mv > 2.2) { a -= (mv - 2.2) * .8; why.push(_t('kemik duvar fazla içeri alınmış')); } if (!rep && st.ost.some(o => o.sd === sd && o.grup === 'lat' && o.p > .9 && o.pts[0][1] < 5)) { a -= 1.4; why.push(_t('osteotomi Webster üçgenini geçmiş')); }
    const cs = dv ? dv.c * sg : 0; if (cs > .9) why.push(_t`kaudal septum ${f1(cs)} mm nostrile taşıyor`); if (drop > 1.5) why.push(_t('düşük tip nostrili daraltıyor'));
    out[sd] = { a: clamp(a, 1.5, 24), g, gh, k, coll: coll && k !== 'spr' && k !== 'flp', fix, comp, mv, turb: e < -1 ? .9 : 0, ext: clamp(1 - .115 * max(0, cs) - .05 * drop, .2, 1), bat, lcs, rim, why };
  }); return out;
};

/* ---- kesitteki şekiller. Koordinat [x, w]; p: inspiryum 0-1, cot: yanak çekme 0-1 ---- */
const TW = [0, 6, 11, 15, 17.5, 20, WB], TX = [5.2, 5.6, 6.6, 6.2, 5.2, 5.6, 5];
const strip = (P, h) => { const a = [], b = []; for (let i = 0; i < P.length; i++) { const q = P[max(0, i - 1)], r = P[min(P.length - 1, i + 1)], l = hypot(r[0] - q[0], r[1] - q[1]) || 1, x = -(r[1] - q[1]) / l * h, y = (r[0] - q[0]) / l * h, e = i === 0 || i === P.length - 1 ? .55 : 1; a.push([P[i][0] + x * e, P[i][1] + y * e]); b.push([P[i][0] - x * e, P[i][1] - y * e]); } return [...a, ...b.reverse()]; };
RS.airSect = (A, st, p = 0, cot = 0) => {
  const { O, n } = A.P, w0 = A.w0 || 0, xs = w => A.dv ? RS.devAt(A.dv, O[2] + n[2] * w, O[1] + n[1] * w) : 0, W = []; for (let w = 0; w <= WB + .01; w += .4) W.push(w); const S = { sept: [], ulc: {}, gr: {}, lum: {}, ang: {}, area: {}, top: {}, exc: {}, apex: {}, wide: 0 };
  /* kalan septal kıkırdak: greft alınan yerde yalnızca iki mukoza yaprağı kalır */
  let run = []; const flush = () => { if (run.length > 1) S.sept.push([...run.map(w => [xs(w) - .65, w]), ...run.slice().reverse().map(w => [xs(w) + .65, w])]); run = []; }; for (let w = w0 + .1; w < WB + 2; w += .4) st.sept.some(r => R.has(r, O[2] + n[2] * w, O[1] + n[1] * w)) || w < w0 + 1 ? run.push(w) : flush(); flush();
  for (const sd of SD) {
    const q = A[sd], sg = SG[sd], X = w => xs(w) * sg, wA = w0 + (q.coll ? 2.6 : 1.5), sw = w => X(w) + 1.55 + q.g * smooth(q.gh + 1, q.gh - .1, w - w0), base = w => X(w) - X(wA) + sw(wA), ta = tan(q.a * PI / 180), ex = q.comp * p, bump = w => exp(-(((w - 11) / 4.7) ** 2));
    const lat = w => { const d = max(0, w - wA), T = interp(w, TW, TX) + .3 * q.g - q.turb * exp(-(((w - 17.5) / 2.4) ** 2)) - .25 * max(0, q.mv) * bump(w); let x = lerp(base(w) + ta * d, T, smooth(CH, 12.5 - w0 * .7, d)); x += (1.7 * cot - ex) * bump(w); return max(x, sw(w) + .18 * smooth(0, 1, d)); };
    const ws = [wA, ...W.filter(w => w > wA + .1)], lum = [...ws.map(w => [sw(w) * sg, w]), [(sw(WB) + .6) * sg, WB + .6], [(lat(WB) - .6) * sg, WB + .6], ...ws.slice().reverse().map(w => [lat(w) * sg, w])];
    S.lum[sd] = lum; S.area[sd] = R.area({ o: lum, h: [] }); S.top[sd] = ws.reduce((a, w) => w < wA + 9 ? a + .4 * (lat(w) - sw(w)) : a, 0); S.ang[sd] = atan((lat(wA + CH) - base(wA + CH)) / CH) * 180 / PI; S.exc[sd] = ex; S.apex[sd] = { p: [sw(wA) * sg, wA], s: [base(wA + 8) * sg, wA + 8], l: [(base(wA + 8) + tan(S.ang[sd] * PI / 180) * 8) * sg, wA + 8] };
    /* ULC: medial uçtan yan duvara; flepte medial kenar içe döner */
    const C = W.filter(w => w > wA + 1.3 && w < 13.6).map(w => [lat(w) + 1.5, w]), x0 = X(w0 + .5) + .65, top = (q.k === 'flp' ? [[x0 + .5, .5 + q.gh], [x0 + .46, 1.5], [x0 + .62, .55], [x0 + 1.15, .25], [x0 + 1.65, .75]] : q.coll ? [[x0 + 1.5, 2.3]] : q.k === 'spr' ? [[x0 + q.g + .3, .55]] : [[x0 + .25, .4]]).map(a => [a[0], a[1] + w0]);
    S.ulc[sd] = strip(R.resample(R.spline([...top, ...C.filter((_, i) => i % 4 === 0 || i === C.length - 1)], 5), .35).map(a => [a[0] * sg, a[1]]), .5);
    if (q.k === 'spr') { const G = []; for (let w = w0 + .35; w <= w0 + q.gh + .35; w += .45) G.push(w); S.gr[sd] = [...G.map(w => [(X(w) + .68) * sg, w]), ...G.slice().reverse().map(w => [(X(w) + .68 + q.g) * sg, w])]; }
    S.wide += C.length ? abs(C.reduce((a, b) => abs(b[1] - w0 - 4) < abs(a[1] - w0 - 4) ? b : a)[0]) + .5 : 0;
  } return S;
};
/* hava akımı: nostril ve valv art arda iki darlık gibi ele alınır, sağlıklı buruna göre yüzde */
let ref = 0; const neutral = { a: NORM, g: 0, gh: 0, k: '', comp: .8, mv: 0, turb: 0, ext: 1, why: [] };
RS.airFlow = (A, st, p = 0, cot = 0) => { const S = RS.airSect(A, st, p, cot); if (!ref) ref = RS.airSect({ P: A.P, dv: null, L: neutral, R: neutral }, st, 0); S.flow = {}; for (const sd of SD) { const q = A[sd], a = .65 * S.top[sd] / ref.top.L + .35 * S.area[sd] / ref.area.L, an = clamp(1 - .07 * S.exc[sd]), e = max(.12, q.ext * an); S.flow[sd] = round(100 * min(1.15, 1 / sqrt(.62 / (a * a) + .38 / (e * e)))); } return S; };

/* ================= arayüz ================= */
RS.makeAir = (A, K) => {
  const { h, s, btn, p, sec, seg } = K, ui = A.ui, el = document.getElementById('air'), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches; let g = null, cand = null, back = null, L = [], t0 = 0, last = 0, now = null, pre = null, out = null, busy = 0;
  const T = () => A.T, M = () => A.M, pl = [null, null, null];
  const preSt = () => { const S = RS.newState(0); if (A.B.cs.id[0] === 'r') S.cp = A.B.cs; return S; };
  /* ameliyat öncesi ve şimdiki hava yolu; cilt kapanmış gibi alınır */
  const calc = () => { const B = A.B, S0 = preSt(), D0 = RS.derive(B, S0), S = A.st(); pre = { st: S0, D: D0, A: RS.airway(B, S0, D0) }; /* henüz dokunulmamış burunda iki durum aynıdır */ if (!S.skin.done && !S.ost.length && !S.sut.length) { now = pre; return; } const D = RS.derive(B, S.closed ? S : { ...S, closed: true, pin: false }); now = { st: S, D, A: RS.airway(B, S, D) }; };
  const cur = () => { const u = ui.air, q = u.pre ? pre : now; return u.rep && !u.pre ? { ...q, A: RS.airway(A.B, q.st, q.D, u.rep) } : q; };

  /* ---- cilt dilimi: düzlemi kesen üçgenlerden dış hat ---- */
  const NX = 133, X0 = -33, DX = .5;
  const near = P => { const V = M().V1, F = A.B.F, o = []; for (const I of [F.rest, F.flap]) for (let k = 0; k < I.length; k += 3) { const i = I[k] * 3, q = [V[i], V[i + 1] - P.O[1], V[i + 2] - P.O[2]]; if (abs(q[0]) > 37 || V[i + 2] < 84) continue; const d = P.t[1] * q[1] + P.t[2] * q[2], w = P.n[1] * q[1] + P.n[2] * q[2]; if (abs(d) < 7 && w > -6 && w < 30) o.push([0, I[k], I[k + 1], I[k + 2]]); if (abs(w - WM) < 7 && d < 6 && d > -30) o.push([1, I[k], I[k + 1], I[k + 2]]); } return o; };
  const slice = P => { const V = M().V1, m = new Float32Array(NX).fill(99), nb = min(48, Math.floor((P.O[1] + P.n[1] * WM - YL) / P.t[1] / .5) + 1), lo = new Float32Array(48).fill(99), hi = new Float32Array(48).fill(-99), q = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], E = [[0, 0], [0, 0]];
    for (const [f, a, b, c] of cand) { [a, b, c].forEach((j, k) => { const y = V[j * 3 + 1] - P.O[1], z = V[j * 3 + 2] - P.O[2]; q[k][0] = V[j * 3]; q[k][1] = P.t[1] * y + P.t[2] * z; q[k][2] = P.n[1] * y + P.n[2] * z - f * WM; }); const ix = f ? 2 : 1, oy = f ? 1 : 2; let n = 0; for (let k = 0; k < 3 && n < 2; k++) { const u = q[k], r = q[(k + 1) % 3]; if (u[ix] > 0 === r[ix] > 0) continue; const e = u[ix] / (u[ix] - r[ix]); E[n][0] = lerp(u[0], r[0], e); E[n++][1] = lerp(u[oy], r[oy], e); } if (n < 2) continue;
      if (!f) { const [u, r] = E[0][0] < E[1][0] ? E : [E[1], E[0]], i0 = max(0, Math.ceil((u[0] - X0) / DX)), i1 = min(NX - 1, (r[0] - X0) / DX); for (let i = i0; i <= i1; i++) { const x = X0 + i * DX, w = lerp(u[1], r[1], clamp((x - u[0]) / (r[0] - u[0] || 1))); if (w < m[i]) m[i] = w; } }
      else for (const u of E) { const i = round(-u[1] / .5); if (i >= 0 && i < nb) { lo[i] = min(lo[i], u[0]); hi[i] = max(hi[i], u[0]); } } }
    const P1 = []; for (let i = 0; i < NX; i++) { let w = m[i]; if (w > 90) w = WM; P1.push([X0 + i * DX, min(w, WM)]); } for (let t = 0; t < 2; t++) for (let i = 1; i < NX - 1; i++) P1[i][1] = (P1[i - 1][1] + 2 * P1[i][1] + P1[i + 1][1]) / 4;
    const a = P1.findIndex(r => r[1] < WM - .05), b = NX - 1 - P1.slice().reverse().findIndex(r => r[1] < WM - .05), B2 = []; for (let i = 0; i < nb; i++) if (hi[i] > lo[i] + 1) B2.push([-i * .5, lo[i], hi[i]]); return { top: P1.slice(max(0, a - 1), b + 2), base: B2 }; };

  /* ---- 3B kesit yüzeyi ---- */
  const geo = (P, map) => { const S = new (T().Shape)(P.map(q => new (T().Vector2)(...map(q)))), k = new (T().ShapeGeometry)(S); RS.rest(T(), k); return k; }, mats = {};
  const mat = k => mats[k] || (mats[k] = { dermis: new (T().MeshStandardMaterial)({ color: '#eebfa4', roughness: .62 }), lum: new (T().MeshBasicMaterial)({ color: '#2b0e12', toneMapped: false }), muco: new (T().MeshStandardMaterial)({ color: '#e27f7c', roughness: .35 }), graft: new (T().MeshStandardMaterial)({ color: '#f7e7b4', roughness: .45 }), cart: new (T().MeshStandardMaterial)({ color: '#dfe6e2', roughness: .4 }), edge: new (T().MeshBasicMaterial)({ color: '#5c8f96' }) }[k]);
  const add = (P, m, z) => { if (!P || P.length < 3) return null; const k = new (T().Mesh)(geo(P, q => [q[0], -q[1]]), m); k.position.z = z; k.receiveShadow = true; g.add(k); return k; };
  const line = (a, b, r, m, o) => { const k = new (T().Mesh)(new (T().TubeGeometry)(new (T().LineCurve3)(new (T().Vector3)(a[0], -a[1], .5), new (T().Vector3)(b[0], -b[1], .5)), 1, r, 6), m); k.renderOrder = o; g.add(k); };
  const wipe = () => { if (!g) return; g.traverse(k => k.geometry && k.geometry.dispose()); M().root.remove(g); g = null; };
  const world = (P, x, w, z = .5) => [x, P.O[1] + P.n[1] * w - P.t[1] * z, P.O[2] + P.n[2] * w - P.t[2] * z];
  const cut = (C, S) => { wipe(); const P = C.A.P, th = T(); g = new th.Group(); g.matrixAutoUpdate = false; const k = new th.Matrix4().makeBasis(new th.Vector3(1, 0, 0), new th.Vector3(...v.mul(P.n, -1)), new th.Vector3(...v.mul(P.t, -1))); k.setPosition(...P.O); g.matrix.copy(k); M().root.add(g);
    const sl = slice(P), top = sl.top, MM = M().M; if (top.length < 4) return;
    /* yan duvar içeri çekildikçe cilt de hafifçe izler; dilim zaten hareket etmiş ciltten alınır */
    const inn = top.map((q, i) => { const a = top[max(0, i - 1)], b = top[min(top.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * 1.5, min(WM, q[1] + (b[0] - a[0]) / l * 1.5)]; });
    add([...top, [top[top.length - 1][0], WM], [top[0][0], WM]], MM.soft, 0); add([...top, ...inn.reverse()], mat('dermis'), .04);
    for (const sd of SD) for (const r of R.grow(S.lum[sd], .9)) add(r.map(q => [q[0], min(q[1], WM)]), mat('muco'), .08); for (const sd of SD) add(S.lum[sd], mat('lum'), .12);
    for (const r of S.sept) { add(r.map(q => [q[0], min(q[1], WM)]), mat('cart'), .16); } for (const sd of SD) { add(S.gr[sd], mat('graft'), .18); add(S.ulc[sd], mat(C.A[sd].k === 'flp' ? 'graft' : 'cart'), .2); }
    /* burun tabanı yüzeyi: kesilen lobülün altı */
    if (sl.base.length > 3) { const b = sl.base, o = [...b.map(q => [q[2], q[0]]), ...b.slice().reverse().map(q => [q[1], q[0]])], kk = new th.Mesh(geo(o, q => q), MM.soft), m2 = new th.Matrix4().makeBasis(new th.Vector3(1, 0, 0), new th.Vector3(0, 0, -1), new th.Vector3(0, 1, 0)); m2.setPosition(0, -WM - .02, 0); kk.matrixAutoUpdate = false; kk.matrix.copy(m2); kk.material = MM.soft; g.add(kk); }
    /* açı: septum mukozası ile yan duvar arasında */
    for (const sd of SD) { const a = S.apex[sd], HM = A.draw.HM, PM = MM.plan, k0 = atan((a.s[0] - a.p[0]) / 8), k1 = atan((a.l[0] - a.p[0]) / 8); line(a.p, a.s, .2, HM, 8); line(a.p, a.l, .2, HM, 8); line(a.p, a.s, .11, PM, 9); line(a.p, a.l, .11, PM, 9); let q0 = null; for (let i = 0; i <= 8; i++) { const q = lerp(k0, k1, i / 8), c = [a.p[0] + sin(q) * 6.6, a.p[1] + cos(q) * 6.6]; if (q0) line(q0, c, .1, PM, 9); q0 = c; } } };

  /* ---- nostrillerden görünüm: hava akımı noktaları ---- */
  let dots = []; const flowDots = (S, t, amp) => { if (!dots.length) { const th = T(); g = new th.Group(); M().root.add(g); const m = new th.MeshBasicMaterial({ color: '#8fe3ff', transparent: true, opacity: .9 }), gm = new th.SphereGeometry(.36, 8, 6); for (const sd of SD) for (let i = 0; i < 14; i++) { const k = new th.Mesh(gm, m); k.userData = { sd, f: i / 14, a: i * 2.4, r: .5 + .5 * ((i * 7) % 5) / 4 }; g.add(k); dots.push(k); } }
    for (const k of dots) { const u = k.userData, f = S.flow[u.sd] / 100, q = ((t * (.25 + .9 * f) + u.f) % 1), sg = SG[u.sd], R0 = lerp(6.5, 1.9 * clamp(f, .35, 1), smooth(0, .75, q)); k.visible = amp > .03 && u.f < clamp(f * 1.15, .12, 1); k.position.set(sg * lerp(10, 7.2, q) + cos(u.a) * R0 * u.r, lerp(-31, -3.5, q) + sin(u.a) * R0 * u.r * .8, lerp(133, 113, q)); k.scale.setScalar(lerp(1.15, .7, q)); } };

  /* ---- etiketler ---- */
  const tags = Q => { L = Q; el.replaceChildren(...Q.map(q => { const e = document.createElement('div'), b = document.createElement('b'), i = document.createElement('span'); e.className = 'big ' + (q.c || ''); b.textContent = q.t; i.textContent = q.s; e.append(b, i); q.e = e; q.b = b; return e; })); el.hidden = !Q.length; }, place = () => { if (!L.length) return; const c = A.S.r.domElement, W = c.clientWidth, H = c.clientHeight; for (const q of L) { const r = A.scr(q.p), w = q.e.offsetWidth, k = q.e.offsetHeight; q.e.style.transform = `translate(${round(clamp(q.dx < 0 ? r[0] - w : r[0], 6, W - w - 6))}px,${round(clamp(r[1] - k / 2, 50, H - k - 6))}px)`; } };
  const cl = f => f >= 80 ? 'ok' : f >= 55 ? 'mid' : 'bad', ca = a => a >= 9 ? 'ok' : a >= 6.5 ? 'mid' : 'bad';

  /* ---- bir kare: p inspiryum, cot yanak çekme ---- */
  const frame = (pp, cot, t) => { const u = ui.air, C = cur(), S = RS.airFlow(C.A, C.st, pp, cot); out = S; const br = SD.map(sd => S.exc[sd]); M().skinUpdate({ ...C.D.L, breath: br, cot: cot * 3 }, 0, true, C.D.Zn, null);
    if (u.v === 'kesit') { if (!cand) cand = near(C.A.P); cut(C, S); } else flowDots(S, t, pp);
    for (const q of L) { const x = u.v === 'kesit' ? round(S.ang[q.sd]) + '°' : '%' + S.flow[q.sd]; if (q.b.textContent !== x) { q.b.textContent = x; q.e.className = 'big ' + (u.v === 'kesit' ? ca(S.ang[q.sd]) : cl(S.flow[q.sd])); } } A.poke(); };
  const AMP = { rest: 0, sakin: .38, derin: 1, cottle: .38 };
  const Z = {
    busy: () => busy,
    /* klip düzlemleri: yalnızca kesitin önünde ve burun derinliğinde kalan kısım çıkar */
    view() { const u = ui.air, th = T(), MM = M().M; if (!u) return; if (u.v !== 'kesit') { MM.skin.clippingPlanes = null; return; } const { O, t, n } = cur().A.P; pl[0] = pl[0] || new th.Plane(); pl[1] = pl[1] || new th.Plane(); pl[0].normal.set(...t); pl[0].constant = -v.dot(t, O); pl[1].normal.set(...n); pl[1].constant = -(v.dot(n, O) + WM); /* dudak kalır; eğik düzlem düşük burun ucunu dudaktan ayırır */ pl[2] = pl[2] || new th.Plane(new th.Vector3(0, -.912, -.41), .912 * YL + .41 * 111); MM.skin.clippingPlanes = pl; MM.skin.clipIntersection = true; MM.skin.clipShadows = true; if (A.S.ao) A.S.ao.enabled = false; },
    open(vw = 'kesit', rep) { if (ui.before) A.before(false); A.stopDemo(); A.cmp(false); if (ui.heal) A.heal(0); A.olc.off(); if (!ui.air) back = { view: ui.view, tool: ui.tool, skin: ui.skin }; busy = 1; ui.air = { v: vw, m: calm() ? 'rest' : 'sakin', pre: false, rep: null, cmp: rep === 'cmp' }; ui.skin = 1; A.tool('cam'); calc(); Z.show(); busy = 0; document.getElementById('panel').scrollTop = 0; },
    /* soru sahnesi: kesit panelsiz açılır, p inspiryumun sabit derinliğidir */
    embed(vw, p = 0, cam) { busy = 1; const pre = ui.air; if (pre) Z.drop(); ui.air = { v: vw, m: 'rest', hold: p, pre: false, rep: null, q: 1 }; ui.skin = 1; calc(); Z.show(0, !cam); busy = 0; },
    /* görünümü kurar */
    show(ms, still) { const u = ui.air, b0 = busy; busy = 1; wipe(); dots = []; cand = null; t0 = performance.now(); const P = cur().A.P; if (u.v === 'kesit') { const c = v.add(P.O, v.mul(P.n, 9)); A.VW.valv = { ad: _t('Valv'), t: c, az: 0, el: -Math.asin(P.t[1]), d: 104 }; if (!still) A.go('valv', ms); } else if (!still) A.go('bazal', ms); A.applyView(); A.overlay();
      tags(SD.map(sd => u.v === 'kesit' ? { sd, p: world(P, SG[sd] * 15.5, 3), t: '', s: _t`${CAP[sd]} valv açısı`, dx: SG[sd] } : { sd, p: [SG[sd] * 15, -8, 139], t: '', s: _t`${CAP[sd]} hava akımı`, dx: SG[sd] })); Z.still(); if (!u.q) A.panel(); busy = b0; },
    still() { const m = ui.air.m; frame(m === 'rest' ? ui.air.hold || 0 : calm() ? AMP[m] : 0, m === 'cottle' ? 1 : 0, .4); place(); },
    set(o) { Object.assign(ui.air, o); const b = o.v || 'pre' in o || 'rep' in o; if (b) Z.show(o.v ? undefined : 0); else { t0 = performance.now(); Z.still(); A.panel(); } },
    /* nefes döngüsü: hareket yalnızca inspiryumda yan duvarı içeri çeker */
    tick(t) { const u = ui.air; if (!u || document.hidden) return; place(); if (u.m === 'rest' || calm()) return; if (t - last < 32) return; last = t; const T1 = u.m === 'derin' ? 3.1 : 3.8, /* çizim saati açılış anından biraz geride olabilir */ e = max(0, t - t0) / 1000, q = e % T1 / T1, w = q < .5 ? sin(q / .5 * PI) ** .8 : 0, c = u.m === 'cottle' ? smooth(0, .5, e) : 0; frame(AMP[u.m] * w, c, e); },
    /* görünümü kapatır; refresh çağıran zaten yeniden çizer */
    drop() { if (!ui.air) return; ui.air = null; wipe(); dots = []; cand = null; tags([]); const MM = M().M; MM.skin.clippingPlanes = null; MM.skin.clipIntersection = false; if (A.S.ao) A.S.ao.enabled = true; },
    off(quiet) { if (!ui.air) return; const b = back; Z.drop(); ui.skin = b ? b.skin : 1; A.refresh({ skin: true, np: quiet }); if (!quiet && b) { A.tool(b.tool); A.go(A.VW[b.view] && b.view !== 'valv' ? b.view : 'oblik'); } },
    /* küçük kesit çizimi, karşılaştırma için */
    thumb(AA, S, top) { const k = 5.2, X = x => (x + 17) * k, Y = w => (w + 2.5) * k, d = P => 'M' + P.map(q => X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('L') + 'Z', pa = (P, c) => P && s('path', { d: d(P), class: c }); return s('svg', { viewBox: `0 0 ${34 * k} ${15 * k}`, class: 'vlv', 'aria-hidden': 'true' }, ...[pa([...top, [17, 30], [-17, 30]], 'so'), ...SD.map(sd => R.grow(S.lum[sd], .9).map(r => pa(r, 'mu'))).flat(), ...SD.map(sd => pa(S.lum[sd], 'lu')), ...S.sept.map(r => pa(r, 'ca')), ...SD.map(sd => pa(S.gr[sd], 'gr')), ...SD.map(sd => pa(S.ulc[sd], AA[sd].k === 'flp' ? 'gr' : 'ca'))].filter(Boolean)); },
    /* iki yanın özet sayıları: dinlenme ve derin inspiryum */
    sum() { calc(); const f = C => { const a = RS.airFlow(C.A, C.st, 0), b = RS.airFlow(C.A, C.st, 1); return { a, b, A: C.A }; }; return { pre: f(pre), now: f(now) }; },
    table(u) { const Q = u || Z.sum(), chg = SD.some(sd => abs(Q.now.a.ang[sd] - Q.pre.a.ang[sd]) > .6 || abs(Q.now.b.flow[sd] - Q.pre.b.flow[sd]) > 3), cell = (n, o, un, c) => h('td', { cls: c || '' }, h('b', null, un === '%' ? '%' + n : n + un), chg && h('small', null, _t('önce ') + (un === '%' ? '%' + o : o + un))), rw = (t, f, un, c) => h('tr', null, h('td', null, t), SD.map(sd => cell(f(Q.now, sd), f(Q.pre, sd), un, c && c(Q.now, sd)))); return h('table', { cls: 'hv' }, h('thead', null, h('tr', null, h('th', null, _t('Ölçüm')), h('th', null, _t('Sol')), h('th', null, _t('Sağ')))), h('tbody', null, rw(_t('İnternal valv açısı'), (q, sd) => round(q.a.ang[sd]), '°', (q, sd) => ca(q.a.ang[sd])), rw(_t('Yan duvar çökmesi'), (q, sd) => f1(q.A[sd].comp), ' mm', (q, sd) => q.A[sd].comp > 2.6 ? 'bad' : q.A[sd].comp > 1.6 ? 'mid' : 'ok'), rw(_t('Hava akımı, sakin nefes'), (q, sd) => q.a.flow[sd], '%', (q, sd) => cl(q.a.flow[sd])), rw(_t('Hava akımı, derin inspiryum'), (q, sd) => q.b.flow[sd], '%', (q, sd) => cl(q.b.flow[sd] + 10)))); },
    why(C) { const L = SD.map(sd => C.A[sd].why.length ? h('li', null, `${CAP[sd]}: ${C.A[sd].why.join(', ')}.`) : null).filter(Boolean); return L.length ? h('ul', { cls: 'did' }, L) : p(_t('İki yanda da belirgin darlık nedeni yok.')); },
    /* analiz, orta çatı ve sonuç panelindeki kısa bölüm */
    sec() { return sec(_t('Hava yolu'), Z.table(), h('div', { cls: 'bt' }, btn(_t('Valv kesitini göster'), () => Z.open('kesit')), btn(_t('Nostrillerden izle'), () => Z.open('nostril')))); },
    panel() { const u = ui.air; if (!u || u.q) return null; const S = A.st(), ex = A.X.live(), Q = Z.sum(), C = cur(), did = S.sep.L || S.sep.R || S.grafts.length || S.sut.length || S.rel, both = S.sep.L && S.sep.R, acts = { rest: _t('Dinlenme'), sakin: _t('Sakin nefes'), derin: _t('Derin inspiryum'), cottle: _t('Cottle manevrası') };
      const rp = !ex && both && !u.pre && u.v === 'kesit' ? (() => { const sl = cand ? slice(now.A.P).top : [[-17, 20], [0, -2], [17, 20]], W = [['', _t('Ameliyattaki durum')], ['us', _t('Greftsiz dikiş')], ['spr', _t('Spreader greft')], ['flp', _t('Spreader flep')]].map(([k, t]) => { const a = k ? RS.airway(A.B, now.st, now.D, k) : now.A, q = RS.airFlow(a, now.st, 0); return btn([Z.thumb(a, q, sl), h('b', null, t), h('span', null, _t`Sol ${round(q.ang.L)}°, sağ ${round(q.ang.R)}°`), h('span', null, _t`Orta çatı ${f1(q.wide)} mm`)], () => Z.set({ rep: k || null }), 'card', { 'aria-pressed': String((u.rep || '') === k) }); }); return sec(_t('Orta çatı seçenekleri'), p(_t('Aynı burunda üç onarım yan yana. Seçtiğiniz, modeldeki kesitte görünür; ameliyatınız değişmez.')), h('div', { cls: 'vls' }, W), p(RS.ulcExtra(S) < RS.FLAPMIN ? _t`Bu burunda ULC fazlası ${f1(RS.ulcExtra(S))} mm; flep için az, greft daha uygun.` : _t`ULC fazlası ${f1(RS.ulcExtra(S))} mm; flep için yeterli. Flep septal kıkırdağı başka greftlere bırakır.`), K.src(['keyhan', 'flap', 'yoo'])); })() : null;
      const bt = btn(_t('Hava yolunu kapat'), () => Z.off(), 'pri');
      return [_t('Hava yolu'), [h('div', { cls: 'bt' }, bt), u.cmp && rp, seg(_t('Görünüm'), [['kesit', _t('Valv kesiti')], ['nostril', _t('Nostrillerden')]], u.v, k => Z.set({ v: k, rep: null })), h('div', { cls: 'opts', role: 'group', 'aria-label': _t('Nefes') }, Object.entries(acts).map(([k, t]) => btn(t, () => Z.set({ m: k }), 'opt', { 'aria-pressed': String(u.m === k) }))), did && seg(_t('Durum'), [['', _t('Şimdi')], ['1', _t('Ameliyat öncesi')]], u.pre ? '1' : '', k => Z.set({ pre: !!k, rep: null })), !ex && p(u.m === 'cottle' ? _t('Yanaklar yana çekilince valv açılır. Yöntem duyarlıdır ama özgüllüğü düşüktür: sağlıklı gönüllülerin %97\'si de rahatladığını söylemiştir.') : u.m === 'derin' ? _t('Negatif basınç yan duvarı içeri çeker. Zayıf lateral krus ve bağlanmamış ULC çökmeyi artırır; alar batten, lateral krus strut ve rim greft azaltır.') : u.v === 'kesit' ? _t('Kesit burun sırtına diktir; alttan, kafaya doğru bakıyorsunuz. Koyu alanlar hava yolu, pembe çerçeve mukozadır.') : _t('Noktaların sıklığı ve hızı her yanın hava akımını gösterir.')), sec(_t('Ölçümler'), Z.table(Q), !ex && h('h4', null, u.pre ? _t('Ameliyat öncesi darlık nedenleri') : _t('Darlık nedenleri')), !ex && Z.why(C)), !u.cmp && rp, !ex && sec(_t('Yorum'), p(_t('Beyaz hastalarda açı ortalama 11° bulunmuştur. Açı ile hastanın yakınması arasındaki ilişki zayıftır; kararı muayene ve semptomla birlikte verin. Akım yüzdesi ve çökme miktarı bu modelin tahminidir.')), K.src(['suh', 'alpay', 'shafik', 'cottle', 'toriumi']))]]; }
  };
  return Z;
};
}
