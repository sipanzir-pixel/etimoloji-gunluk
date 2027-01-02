/* Sefalik trim yakın planı: tek lateral krus, öndeki dokular kalkmış hâlde. Kalan genişlik ve kesilecek şerit üzerinde okunur */
{
const { abs } = Math, { v, clamp } = RS, f1 = x => x.toFixed(1).replace('.', _t.c), ca = u => RS.LLC.ca(u), ce = u => RS.LLC.ce(u), LR = ['L', 'R'];
RS.makeTrim = (A, lb) => {
  const ui = A.ui, K = A.kit, st = () => A.st(), quiet = () => ui.mode === 'exam', W = () => ui.trimW || 6, top = (s, up) => A.M.top(RS.llcMap(A.M.curves[s]), up);
  const wide = s => A.D.llcW[s] > 9.2, loose = s => st().llc[s].length > 1, can = () => ui.stage === 7 && !ui.menu && !ui.before && !ui.air && !ui.sf && !ui.pen && ui.peek === null && ui.mode !== 'quiz' && !st().closed && st().skin.flap > .3;
  /* kalan kıkırdağın en dar yeri: [u, alt kenar, üst kenar] */
  const narrow = s => { let m = null; for (let u = 28; u <= 38; u += .5) { const [a, b] = RS.llcEdge([main(s)], u); if (!m || b - a < m[2] - m[1]) m = [u, a, b]; } return m; }, main = s => st().llc[s].slice().sort((a, b) => RS.R.area(b) - RS.R.area(a))[0];
  /* hedef çizgi: kaudal kenardan W mm; yalnız kıkırdağın üzerindeki bölümü */
  const goal = s => { const L = []; for (let u = 24.5; u < 47; u += .5) { const t = ca(u) + W(); if (t < ce(u) - .4) L.push([u, t]); } return L; };
  const Z = {
    can, wide, loose, goal,
    /* kesiye ilk dokunulduğunda yakın plan açılır; kullanıcı genel görünümü seçtiyse açılmaz */
    want: () => !ui.tum && !ui.trNo && !ui.tr && can(),
    side: () => LR.find(s => loose(s)) || LR.find(wide) || 'L',
    open(s, o = {}) { if (ui.sf) A.sv.drop(); if (ui.pen) A.pn.off(); if (!can()) return; A.stopDemo(); A.hideTool(); ui.tr = { s }; ui.trNo = 0; if (!ui.tum) ui.alt = 'tri'; const f = top(s, 0), c = f(34.5, .6), a = f(28, .6), b = f(42, .6), n = v.norm(v.sub(top(s, 1)(34, 1.4), f(34, 1.4))), az = Math.atan2(n[0], n[2]), el = Math.asin(clamp(n[1], -1, 1)); A.VW.trim = { ad: _t('Sefalik trim'), t: v.mix(c, v.mix(a, b, .5), .4), az, el: clamp(el, -1.2, 1), d: 62 }; /* alçak tuvalde kıkırdak yukarı alınır, bildirim kutusu kesi çizgisini örtmez */ if (A.cv.clientHeight < 460) { const o = A.VW.trim, k = -4.6; o.t = v.add(o.t, [-Math.sin(o.el) * Math.sin(o.az) * k, Math.cos(o.el) * k, -Math.sin(o.el) * Math.cos(o.az) * k]); o.d = 67; } if (!['blade15', 'forceps'].includes(ui.tool) || o.tool) A.tool('blade15'); A.go('trim'); A.overlay(); A.applyView(); A.viewbar(); },
    drop() { if (!ui.tr) return; ui.tr = null; A.M.bare(false); lb.set([]); A.mark(null); for (const k of ['llc', 'sut']) { A.M.G[k].visible = true; A.M.G[k].children.forEach(c => { c.visible = true; }); } A.applyView(); A.overlay(); A.viewbar(); },
    off(no) { if (!ui.tr) return; const back = ui.view === 'trim'; Z.drop(); if (no) ui.trNo = 1; if (back) A.go('tip'); },
    /* yalnız bakılan kıkırdak kalır */
    view() { const m = A.M; if (!can()) return; m.bare(true); m.hideSkin(); for (const g of ['bone', 'raw', 'hump', 'lin', 'ulc', 'sept', 'graft', 'sut']) m.G[g].visible = false; m.G.llc.visible = true; m.G.llc.children.forEach(c => { c.visible = c.userData.sd === ui.tr.s; }); },
    draw() { if (!can()) { Z.drop(); return; } const s = ui.tr.s, dr = A.draw, f = top(s, .22), g = top(s, .3), L = [], R = [main(s)], tube = (P, r, m, o) => { const k = dr.tube(P, r, m, P.length * 2); if (k) k.renderOrder = o; }, ed = (e, r, m, o) => { const P = [], w = []; for (let u = 23; u <= 47; u += .5) w.push(RS.llcEdge(R, u)[e]); for (let i = 4; i < w.length - 4; i++) P.push(g(23 + i / 2, (w[i - 4] + w[i - 2] + w[i] + w[i + 2] + w[i + 4]) / 5 + .1)); tube(P, r, m, o); };
      if (!quiet()) { ed(0, .07, dr.HM, 5); const G = goal(s).filter(([u, t]) => RS.llcEdge(st().llc[s], u)[1] > t + .35), at = 32;
        if (G.length > 4 && !loose(s)) { /* çıkarılacak şerit ve kesi çizgisi */ const V = [], I = []; G.forEach(([u, t], i) => { V.push(...f(u, t), ...f(u, RS.llcEdge(R, u)[1])); if (i) { const n = i * 2; I.push(n - 2, n - 1, n, n, n - 1, n + 1); } }); dr.mesh(V, I, dr.BF); const P = G.map(q => g(...q)); tube(P, .27, dr.HM, 6); tube(P, .15, A.M.M.plan, 7); const q = G.find(z => z[0] >= at) || G[G.length >> 1]; L.push({ p: f(q[0], (q[1] + RS.llcEdge(R, q[0])[1]) / 2), t: '', s: _t('Çıkacak şerit'), dx: 0, dy: -8 }); }
        L.push({ p: f(40, RS.llcEdge(R, 40)[0]), t: '', s: _t('Kaudal kenar'), dx: 0, dy: 12 }); }
      /* en dar yerin ölçüsü */
      const [u, a, b] = narrow(s), M = []; for (let i = 0; i <= 8; i++) M.push(g(u, a + (b - a) * i / 8)); tube(M, .22, dr.HM2, 8); tube(M, .11, dr.HM, 9); for (const q of [M[0], M[8]]) { dr.dot(q, .36, dr.HM2).renderOrder = 10; dr.dot(q, .24, dr.HM).renderOrder = 11; } L.push({ p: M[2], t: f1(b - a) + ' mm', s: loose(s) || b - a < 8.6 ? _t('Kalan genişlik') : _t('Şimdiki genişlik'), dx: 14, dy: 0, big: 1 }); lb.set(L); },
    /* çizgiye yakın geçen el hareketi çizgiye oturur */
    cut(e) { const s = ui.tr.s, h = K.prox(e, 'llc', s); if (!h) return null; A.hush(); if (loose(s)) { A.say(_t('Önce ayrılan şeridi çıkarın.'), 'warn'); return K.NOP; } const snap = (u, t) => { const g = ca(u) + W(); return !quiet() && abs(t - g) < .75 && g < ce(u) + .6 ? g : t; }, act = K.llcCut(s, q => [q[0], snap(...q)], .19); return { first: 1, move(e2) { const q = K.prox(e2, 'llc', s); if (q && !quiet()) { const u = q.uv.x, t = snap(u, q.uv.y); if (u > 25 && u < 46 && t > ca(u) && t < ce(u) + .3) A.mark(top(s, .3)(u, t), _t`Kalan ${f1(t - ca(u))} mm`); } act.move(e2); }, up() { A.mark(null); act.up(); } }; },
    /* rehber çizgi boyunca kesi */
    auto() { const s = ui.tr ? ui.tr.s : Z.side(); if (loose(s)) return Z.strip(s); K.llcDo(s, goal(s)); },
    strip(s) { A.commit(q => { for (const k of s ? [s] : LR) { const r = q.llc[k].slice().sort((a, b) => RS.R.area(b) - RS.R.area(a)); q.llc[k] = r.slice(0, 1); } K.snd('snap'); }); },
    /* iki yan sırayla: biten taraftan ötekine geçiş önerisi */
    next() { const s = ui.tr && ui.tr.s; if (!s) return null; const o = s === 'L' ? 'R' : 'L'; return loose(s) ? { t: _t('Şerit ayrıldı'), b: _t('Şeridi çıkar'), f: () => { Z.strip(s); A.step.tip(Z.next); } } : !wide(s) && (wide(o) || loose(o)) ? { t: s === 'L' ? _t('Sol trim tamam') : _t('Sağ trim tamam'), b: o === 'R' ? _t('Sağ tarafa geç') : _t('Sol tarafa geç'), f: () => { Z.open(o, { tool: 1 }); A.panel(); } } : null; },
    hover(e) { const h = K.prox(e, 'llc', ui.tr.s), g = A.toolG(); if (!g) return; if (!h || A.S.rig.g) { g.visible = false; A.poke(); return; } const a = K.axis(0), b = K.axis(1), c = K.axis(2), x = a[0] * (ui.tr.s === 'L' ? 1 : -1) > 0 ? 1 : -1; /* sap çıkacak şeridin üzerinden gelir, kesi çizgisini örtmez */ A.al.pose(g, top(ui.tr.s, .15)(h.uv.x, h.uv.y), v.norm(v.add(v.add(v.mul(b, .9), v.mul(a, .35 * x)), v.mul(c, .55))), c); },
    demo() { const s = ui.tr.s, f = top(s, .35); if (loose(s)) { const r = st().llc[s].slice().sort((a, b) => RS.R.area(a) - RS.R.area(b))[0], o = RS.R.obb(r).c, q = f(...o); return { id: 'forceps', taps: 1, v: 'trim', t: _t('Ayrılan şeride dokunun; çıkar ve greft masasına gider.'), P: [q, q] }; } return { id: 'blade15', v: 'trim', t: _t('Mor çizgi boyunca sürükleyin; bistüri çizgiye yaklaşınca üzerine oturur.'), P: goal(s).filter((_, i) => i % 2 === 0).map(q => f(...q)) }; }
  };
  return Z;
};
}
