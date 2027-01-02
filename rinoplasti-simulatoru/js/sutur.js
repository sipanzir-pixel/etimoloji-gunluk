/* Tip sütürü yakın planı: seçilen sütürün etkisini, önündeki dokuları kaldırıp sütürsüz hâliyle üst üste gösterir */
{
const { max, min, abs, round } = Math, v = RS.v, clamp = RS.clamp, smooth = RS.smooth, f1 = x => (abs(x) < .05 ? 0 : x).toFixed(1).replace('.', _t.c), mm = x => f1(x) + ' mm', up = x => (x < .05 ? '' : '+') + mm(x), deg = x => (x < .05 ? '' : '+') + f1(x) + '°';
const KINDS = ['td', 'id', 'lcm', 'mc', 'cs', 'dg'], ix = s => clamp(round(s / 49.5 * 98), 0, 98), apex = c => c.pos[clamp(round((c.apex - .27) / 49.5 * 98), 0, 98)];
/* dış yüzdeki nokta */
const on = (c, s, t, up = 0) => { const o = [0, 0, 0, 0, 0, 0]; RS.llcMap(c)(s, t, o); const n = v.norm([o[0] - o[3], o[1] - o[4], o[2] - o[5]]); return v.mad(o, n, up); };
/* lateral krusun iki ucu arasındaki kirişten en uzak noktası */
const bow = c => { const a = on(c, 27, 0), b = on(c, 43, 0), d = v.norm(v.sub(b, a)); let m = { x: -1 }; for (let s = 28; s < 43; s += .5) { const q = on(c, s, 0), k = v.mad(a, d, v.dot(v.sub(q, a), d)), x = v.len(v.sub(q, k)); if (x > m.x) m = { x, q, k }; } return { ...m, a, b }; };
/* dom yayının iki ucu: RS.domArc ile aynı tanım, üç boyutlu noktalarıyla */
const arcEnds = c => { const m0 = clamp(round(c.apex / 49.5 * 98), 30, 78), O = c.pos[m0], w = c.wid[m0], fl = p => { const d = v.sub(p, O); return v.mad(d, w, -v.dot(d, w)); }, up = v.norm(v.mul(v.add(v.norm(fl(c.pos[m0 - 11])), v.norm(fl(c.pos[m0 + 11]))), -1)), sd = v.norm(v.cross(w, up)), P = []; for (let i = m0 - 18; i <= m0 + 18; i++) { const r = fl(c.pos[i]); P.push([v.dot(r, sd), v.dot(r, up)]); } const top = max(...P.map(p => p[1])), X = P.filter(p => top - p[1] < .7).map(p => p[0]), at = x => v.add(O, v.add(v.mul(sd, x), v.mul(up, top + 1.1))); return [at(min(...X)), at(max(...X))]; };
/* her sütürün ölçüsü: C kıkırdak eğrileri. Değer, modeldeki çizgi ve bakış açısı */
const mid = C => v.mix(apex(C.L), apex(C.R), .5), lift = { ad: 'Tip yükselmesi', un: up, rel: 1, val: (C, s, C0) => v.len(v.sub(mid(C), mid(C0))), bar: (C, s, C0) => [mid(C0), mid(C)], cam: () => ({ az: 1.2, el: -.1, d: 84 }), rng: [6, 40] };
const KIND = {
  td: { ad: 'Dom yayı', un: mm, val: (C, s) => RS.domArc(C[s]), bar: (C, s) => arcEnds(C[s]), cam: f => ({ az: .42 * f, el: -.5, d: 66 }), one: 1, rng: [13, 36], t: 'Domun iki kolu birbirine yaklaşır, yuvarlak dom sivrilir.' },
  id: { ad: 'Domlar arası', un: mm, val: C => apex(C.L)[0] - apex(C.R)[0], bar: C => [v.add(apex(C.L), [0, 0, 1.6]), v.add(apex(C.R), [0, 0, 1.6])], cam: () => ({ az: 0, el: -.5, d: 72 }), rng: [13, 34], t: 'İki dom orta hatta yaklaşır.' },
  lcm: { ad: 'Lateral krus bombesi', un: mm, val: (C, s) => bow(C[s]).x, bar: (C, s) => { const b = bow(C[s]); return [b.k, b.q]; }, ax: (C, s) => { const b = bow(C[s]); return [b.a, b.b]; }, cam: f => ({ az: .16 * f, el: -1.02, d: 84 }), one: 1, rng: [24, 46], t: 'Lateral krusun dışa bombesi düzleşir. Beyaz çizgi krusun iki ucunu birleştirir.' },
  mc: { ad: 'Medial kruslar arası', un: mm, val: C => C.L.pos[ix(11)][0] - C.R.pos[ix(11)][0], bar: C => [v.add(C.L.pos[ix(11)], [0, -1.2, 1]), v.add(C.R.pos[ix(11)], [0, -1.2, 1])], cam: () => ({ az: 0, el: -.95, d: 66 }), rng: [3, 26], t: 'Medial kruslar birleşir, kolumella daralır.' },
  cs: { ...lift, t: 'Medial kruslar kaudal septuma asılır; tip bırakılınca daha az düşer. Septum ısırığı krustan ne kadar yukarıdaysa tip o kadar sefaliğe döner.' },
  dg: { ...lift, t: 'Domlar greftin ucunda durur; tipin yerini greft belirler. Sütürsüz hâlde iki dom da serbesttir.' }
};
RS.SUTK = KINDS;
RS.makeSut = (A, { h, btn, p, seg }, el) => {
  const ui = A.ui, M = () => A.M; let L = null, base = null, an = null, busy = 0, kNow = 1;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;
  const cur = () => ui.sf && A.st().sut.find(q => q.id === ui.sf.id) || null;
  const can = () => ui.stage === 7 && !ui.menu && !ui.before && !ui.air && ui.peek === null && ui.mode !== 'quiz' && !A.st().closed && A.st().skin.flap > .3;
  /* iki dom grefte birlikte asılıdır; etkisi ikisi sökülünce görülür */
  const without = (S, w) => ({ ...S, sut: S.sut.filter(q => q.id !== w.id && !(w.k === 'dg' && q.k === 'dg')) });
  /* kalkan, cap ve batten domun önünde durur; yakın planda geçici olarak gizlenir */
  const covers = id => { const g = A.st().grafts.find(q => q.id === id), r = g && g.place && A.D.beds[g.place.bed] && A.D.beds[g.place.bed].rol; return ['shield', 'cap', 'onlay', 'batten', 'rim'].includes(r); };
  const mixC = (a, b, k) => { const o = {}; for (const s of ['L', 'R']) { const x = a[s], y = b[s], m = f => x[f].map((q, i) => v.mix(q, y[f][i], k)); o[s] = { ...y, pos: m('pos'), nor: m('nor').map(v.norm), wid: m('wid').map(v.norm), apex: x.apex + (y.apex - x.apex) * k, dim: k > .5 ? y.dim : x.dim }; } return o; };
  /* sütürsüz durum bir kez hesaplanır; kıkırdak değişince yenilenir */
  const calc = (S = A.st(), D = A.D) => { const q = S.sut.find(z => z.id === ui.sf.id), S0 = without(S, q), D0 = RS.derive(A.B, S0), K = KIND[q.k], sd = q.a.s; base = { q, S, D, S0, D0, K, sd }; base.v0 = K.val(D0.curves, sd, D0.curves); base.v1 = K.val(D.curves, sd, D0.curves); base.rot = RS.metrics(A.B, D.L).nla - RS.metrics(A.B, D0.L).nla; };
  /* k: 0 sütürsüz, 1 sütürlü */
  const pose = k => { const { S, S0, D, D0, q } = base, m = M(), E = k >= 1 ? D : { ...D, curves: mixC(D0.curves, D.curves, k) }; kNow = k; m.llcs(S, E); const vis = z => !(ui.sf.iso && [z.a, z.b].some(a => a.o === 'graft' && covers(a.id))), T = k < .02 ? S0 : S; m.sutures({ ...T, sut: T.sut.filter(vis) }, E, k < 1 ? { id: q.id, k: 1 - k } : null); A.applyView(); Z.lines(E.curves); A.poke(); };
  /* etiket köşededir, kıkırdağı örtmez; mor ve sarı işaretler modeldeki çizgilerin anahtarıdır */
  const tag = (big, ad, sub, off) => { if (!L) return; L.b.textContent = big; L.s.textContent = ad; L.c.textContent = sub; L.c.className = off || !/^(Sütürsüz|Without)/.test(sub) ? '' : 'yel'; };
  const Z = {
    cur, busy: () => busy, can,
    /* sütürsüz kıkırdağın kenarları sarı, ölçü çizgisi mor */
    lines(C) { A.wipe(); const { K, sd, D0, S0, v0, v1 } = base, dr = A.draw, off = kNow < .02, tube = (P, r, m, o) => { const k = dr.tube(P, r, m, P.length * 2); if (k) k.renderOrder = o; return k; }, bar = (B, m, o) => { tube([B[0], v.mix(B[0], B[1], .5), B[1]], .2, dr.HM, o); tube([B[0], v.mix(B[0], B[1], .5), B[1]], .11, m, o + 1); for (const q of B) dr.dot(q, .3, m).renderOrder = o + 2; };
      if (!off && abs(v0 - v1) > .04) for (const s of K.one ? [sd] : ['L', 'R']) for (const e of [0, 1]) { const P = []; for (let u = K.rng[0]; u <= K.rng[1]; u += .75) { const E = RS.llcEdge(S0.llc[s], u); P.push(on(D0.curves[s], u, E[e], .05)); } tube(P, .11, dr.YM, 6); }
      if (K.ax) { const a = K.ax(C, sd); tube([a[0], v.mix(a[0], a[1], .5), a[1]], .09, dr.HM, 7); } const B = K.bar(C, sd, D0.curves); if (v.len(v.sub(B[0], B[1])) > .15) bar(B, M().M.plan, 9);
      const none = abs(v0 - v1) < .05; tag(none ? _t('Değişim yok') : K.un(K.val(C, sd, D0.curves)), K.ad, none ? K.rel ? _t('Tipi başka bir destek tutuyor') : _t('Sütür etkisiz kaldı') : off ? _t('Sütürlü ') + K.un(v1) : K.rel ? _t`Rotasyon ${deg(base.rot)}` : _t`Sütürsüz ${K.un(v0)}`, off); },
    /* yalnız kıkırdak: yüz, flep, kemik ve örten greftler kalkar. applyView her çağrıda buradan geçer */
    view() { const m = M(), iso = ui.sf && ui.sf.iso, k = base && base.q.k; m.bare(iso); if (!iso) { m.G.graft.children.forEach(c => { c.visible = true; }); return; } m.hideSkin(); for (const g of ['bone', 'raw', 'hump', 'lin']) m.G[g].visible = false; m.G.ulc.visible = false; m.G.sept.visible = ['cs', 'dg', 'mc'].includes(k); m.G.graft.children.forEach(c => { c.visible = !covers(c.userData.id); }); },
    /* o.np: kaydırıcı sürüklenirken panel yeniden çizilmez */
    open(id, o = {}) { if (!can()) return; const q = A.st().sut.find(z => z.id === id); if (!q || !KIND[q.k]) return; const same = ui.sf && ui.sf.id === id; A.stopDemo(); A.still(); ui.sf = { id, off: false, iso: ui.sf ? ui.sf.iso : true }; calc(); if (!L) { const e = h('div', { cls: 'big' }), b = h('b'), s = h('span'), c = h('span'); e.append(b, s, c); L = { e, b, s, c }; el.replaceChildren(e); } el.hidden = false; const sy = document.getElementById('say'); if (!/warn|bad/.test(sy.className)) sy.className = ''; A.hideTool();
      if (!same) { const B = base, pt = a => a.o === 'llc' ? on(B.D.curves[a.s], a.u, a.v) : apex(B.D.curves.L), f = B.sd === 'R' ? -1 : 1, c = B.K.cam(f), t = B.K.rel ? v.add(B.D.dome, [0, -3, -4]) : v.mix(pt(q.a), pt(q.b), .5); if (!B.K.one) t[0] = 0; else t[0] *= q.k === 'lcm' ? .72 : 1; busy = 1; A.VW.sut = { ad: _t('Sütür'), t: v.add(t, [0, 1.5, 0]), ...c }; A.go('sut'); busy = 0; }
      an = !o.still && !calm() ? { t: performance.now(), a: 0, b: 1, w: 750, ms: 1150 } : null; pose(an ? 0 : 1); if (!o.np) A.panel(); },
    /* sütürsüz ve sütürlü arasında geçiş */
    off(x) { if (!cur()) return; A.still(); ui.sf.off = x; const a = kNow, b = x ? 0 : 1; an = calm() ? null : { t: performance.now(), a, b, w: 0, ms: 800 }; if (!an) pose(b); A.panel(); },
    iso(x) { ui.sf.iso = x; pose(kNow); },
    tick(t) { if (!ui.sf) return; if (an) { const e = max(0, t - an.t - an.w), k = clamp(e / an.ms), q = smooth(0, 1, k); if (e > 0 || kNow !== an.a) pose(an.a + (an.b - an.a) * q); if (k >= 1) an = null; } },
    /* gerginlik sürüklenirken */
    live(S, D) { if (!cur()) return; an = null; ui.sf.off = false; calc(S, D); pose(1); },
    /* durum değişti: sütür duruyorsa çizgiler yenilenir, söküldüyse yakın plan kapanır */
    sync() { if (!ui.sf) return false; if (!cur() || !can()) { const back = ui.view === 'sut' && ui.stage === 7 && !ui.menu; Z.drop(); if (back) { busy = 1; A.go('tip'); busy = 0; } return false; } ui.sf.off = false; calc(); pose(an ? kNow : 1); return true; },
    drop() { if (!ui.sf) return; ui.sf = null; base = an = null; kNow = 1; el.hidden = true; A.M.bare(false); A.viewbar(); A.wipe(); A.M.llcs(A.st(), A.D); A.M.sutures(A.st(), A.D); A.M.G.graft.children.forEach(c => { c.visible = true; }); A.applyView(); A.overlay(); },
    close(go) { if (!ui.sf) return; Z.drop(); if (go) { busy = 1; A.go('tip'); busy = 0; } A.panel(); },
    /* paneldeki satırın altı */
    row(q) { const ef = ui.mode === 'exam' ? null : (e => abs(e.nla) < .05 && abs(e.proj) < .05 ? h('p', { cls: 'eff' }, _t('Rotasyonu ve projeksiyonu değiştirmez')) : h('p', { cls: 'eff' }, h('b', null, deg(e.nla)), _t(' rotasyon, '), h('b', null, up(e.proj)), _t(' projeksiyon')))(RS.tipEff(A.B, A.st(), q)); if (!ui.sf || ui.sf.id !== q.id) return h('div', { cls: 'sfr' }, ef, btn(_t('Etkisini göster'), () => Z.open(q.id), 'lk')); const K = KIND[q.k]; return h('div', { cls: 'sfr' }, ef, p(K.t), seg(_t('Karşılaştır'), [['0', _t('Sütürsüz')], ['1', _t('Sütürlü')]], ui.sf.off ? '0' : '1', k => Z.off(k === '0')), h('label', { cls: 'ck' }, h('input', { type: 'checkbox', id: 'sfiso', checked: !!ui.sf.iso, onchange: e => Z.iso(e.target.checked) }), _t('Çevre dokuyu gizle'))); }
  };
  return Z;
};
}
