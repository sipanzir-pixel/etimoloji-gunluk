/* Model üzerindeki etiketler ve septumda kalan L-strutun cetveli */
{
const { max, min, round, hypot } = Math, { v, clamp } = RS, f1 = x => x.toFixed(1).replace('.', _t.c), mm = w => w >= 20 ? '20+ mm' : f1(w) + ' mm';
/* q: {p: üç boyutlu nokta, t: sayı, s: açıklama, dx, dy: kayma, big} */
RS.makeLabels = (A, el) => { let L = []; const Z = { set(l) { if (!l.length && !L.length) return; L = l; el.replaceChildren(...L.map(q => { const e = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); e.className = [q.big ? 'big' : '', q.c || ''].join(' ').trim(); b.textContent = q.t; s.textContent = q.s || ''; if (q.t) e.append(b); if (q.s) e.append(s); q.e = e; return e; })); el.hidden = !L.length; Z.tick(); },
  tick() { if (!L.length) return; const c = A.cv, W = c.clientWidth, H = c.clientHeight, B = []; for (const q of L) { const s = A.scr(q.p), w = q.e.offsetWidth, h = q.e.offsetHeight, dx = q.dx || 0, dy = q.dy || 0; let x = dx < 0 ? s[0] + dx - w : dx ? s[0] + dx : s[0] - w / 2, y = dx ? s[1] + dy - h / 2 : dy < 0 ? s[1] + dy - h : s[1] + dy; x = max(6, min(W - w - 6, x)); y = max(50, min(H - h - 52, y)); /* üst üste binen etiket aşağı kayar */ for (const o of B) if (x < o[0] + o[2] && x + w > o[0] && y < o[1] + o[3] && y + h > o[1]) y = o[1] + o[3] + 3; B.push([x, y, w, h]); q.e.style.transform = `translate(${round(x)}px,${round(y)}px)`; } } }; return Z; };

RS.makeStrut = (A, lb, { h, s, slider }) => {
  const ui = A.ui, st = () => A.st(), R = RS.R, quiet = () => ui.mode === 'exam', cls = w => quiet() ? '' : w >= 10 ? 'ok' : w >= 8 ? 'mid' : 'bad';
  const taken = () => st().sept.reduce((a, r) => a + R.area(r), 0) < R.area(A.B.sept0.cart) - 40 || st().sept.length > 1, on = () => !ui.lsOff && ui.stage === 3 && ui.alt === 'kes' && ui.section && !ui.tum && !ui.menu && !ui.before && !ui.air && ui.mode !== 'quiz' && !st().closed && st().skin.flap > .3 && taken();
  /* strutun uzunluğu: kenar boyunca arkasında kıkırdak kalan bölüm (sırt: keystone-septal açı, kaudal: septal açı-arka açı) */
  const edge = k => { const P = R.resample(A.D.strutP[k], 1), dir = -1, L = []; let mm = 0; for (let i = 1; i < P.length - 1; i++) { const tx = P[i + 1][0] - P[i - 1][0], ty = P[i + 1][1] - P[i - 1][1], l = hypot(tx, ty) || 1, n = [-ty / l * dir, tx / l * dir]; let ok = 0; for (let d = .2; d < 5 && !ok; d += .3) ok = st().sept.some(r => R.has(r, P[i][0] + n[0] * d, P[i][1] + n[1] * d)); if (ok) { L.push([P[i][0] - n[0] * 1.3, P[i][1] - n[1] * 1.3]); mm += (hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) + hypot(P[i][0] - P[i + 1][0], P[i][1] - P[i + 1][1])) / 2; } } return { L, mm: round(mm) }; };
  const all = () => [...A.D.strut.dorsal.L.map(q => ({ ...q, k: 'd' })), ...A.D.strut.caudal.L.map(q => ({ ...q, k: 'k' }))];
  const end = (q, e) => [q.p[0] + q.n[0] * e, q.p[1] + q.n[1] * e], lowest = L => L.reduce((a, b) => b.w < a.w ? b : a);
  /* alınan kıkırdağın ölçüsü */
  const gap = () => { const r = R.diff(A.B.sept0.cart, st().sept.map(r => r.o)).sort((a, b) => R.area(b) - R.area(a))[0]; if (!r || R.area(r) < 40) return null; const o = R.obb(r); return { L: max(o.L, o.W), W: min(o.L, o.W), a: R.area(r) }; };
  let near = 0;
  const Z = {
    taken, on,
    draw() { if (!on()) { if (!ui.tr) lb.set([]); return; } const X = 2.3 * A.sx(), dr = A.draw, D = A.D.strut, L = [], to = p => [X, p[1], p[0]], tube = (P, r, m, o) => { const k = dr.tube(P, r, m, max(4, P.length * 2)); if (k) k.renderOrder = o; }, bar = (q, big, name) => { const a = to(end(q, q.s)), b = to(end(q, min(q.e, 20))), d = v.norm(v.sub(b, a)), x = v.norm(v.cross(d, [1, 0, 0])), m = quiet() ? dr.HM2 : q.w >= 10 ? dr.OKM : q.w >= 8 ? dr.MIM : dr.BAM, r = big ? .24 : .1; if (big) tube([a, v.mix(a, b, .5), b], .42, dr.HM, 9); tube([a, v.mix(a, b, .5), b], r, m, big ? 10 : 8); for (const e of [a, b]) tube([v.mad(e, x, big ? -1.3 : -.6), e, v.mad(e, x, big ? 1.3 : .6)], r, m, big ? 10 : 8); return v.mix(a, b, .5); };
      if (near) { near = 0; A.mark(null); } const wide = A.cv.clientWidth > 460;
      for (const [k, name] of [['dorsal', 'Dorsal strut'], ['caudal', _t('Kaudal strut')]]) { const P = D[k].L; if (!P.length) continue; const q = lowest(P), E = edge(k);
        /* ara ölçüler ince, en dar yer kalın; uzunluk çizgisi kenarın dışında */
        { let o = null; for (const z of P) { if (z.w <= 0 || o && hypot(z.p[0] - o.p[0], z.p[1] - o.p[1]) < 3.4 || hypot(z.p[0] - q.p[0], z.p[1] - q.p[1]) < 2.6) continue; o = z; bar(z, 0); } } if (q.w < 20) { const c = bar(q, 1); L.push({ p: c, t: mm(q.w), s: name + _t(', en dar'), dx: k === 'dorsal' ? A.sx() * 22 : 0, dy: k === 'dorsal' ? 0 : 16, big: 1, c: cls(q.w) }); }
        if (E.L.length > 3) { const Q = E.L.map(to), t = e => { const a = Q[e ? Q.length - 1 : 0], b = Q[e ? Q.length - 2 : 1], x = v.norm(v.cross(v.sub(b, a), [1, 0, 0])); tube([v.mad(a, x, -1), a, v.mad(a, x, 1)], .12, dr.HM, 8); }; tube(Q, .24, dr.HM2, 7); tube(Q, .12, dr.HM, 8); t(0); t(1); if (wide) L.push({ p: Q[round(Q.length * (k === 'dorsal' ? .5 : .62))], t: E.mm + ' mm', s: _t('uzunluk'), dx: A.sx() * -12, dy: 0 }); } }
      if (ui.lsq != null) { const P = all(), q = P[clamp(round(ui.lsq * (P.length - 1)), 0, P.length - 1)], c = bar(q, 1); L.unshift({ p: c, t: mm(q.w), s: _t('Cetvel'), dx: 0, dy: -12, c: 'rul' }); }
      lb.set(L); },
    /* bistüri gezerken dorsal ya da kaudal kenara uzaklığı */
    near(p) { const go = p && ui.stage === 3 && ui.section && ui.tool === 'blade15' && !ui.tum && !quiet() && ui.mode !== 'quiz' && !ui.mz && st().skin.flap > .3 && A.B.sept0 && st().sept.some(r => R.has(r, p[2], p[1])); if (!go) { if (near) { near = 0; A.mark(null); } return; } const q = [p[2], p[1]], d = R.pathd(q, A.D.strut.dorsal.P), c = R.pathd(q, A.D.strut.caudal.P); near = 1; A.mark([p[0], p[1], p[2]], d <= c ? _t`Dorsale ${f1(d)} mm` : _t`Kaudale ${f1(c)} mm`); },
    /* kalan septumun haritası: burun solda, sırt üstte */
    map() { const D = A.D, Hx = z => (122 - z) * 3.5, Hy = y => (37 - y) * 3.5, g = s('svg', { viewBox: '0 0 140 180', class: 'lsm', role: 'img', 'aria-label': _t`Kalan septum: dorsal strut ${mm(D.strut.dorsal.w)}, kaudal strut ${mm(D.strut.caudal.w)}` }), path = r => [r.o, ...(r.h || [])].map(o => 'M' + o.map(p => Hx(min(p[0], p[1] > 5 ? D.Zs(p[1]) : 200)).toFixed(1) + ' ' + Hy(p[1]).toFixed(1)).join('L') + 'Z').join('');
      g.append(s('path', { d: path(A.B.sept0.cart), class: 'c0' })); for (const r of st().sept) g.append(s('path', { d: path(r), class: A.strutPiece(r) ? 'c1' : 'c2', 'fill-rule': 'evenodd' }));
      const ln = (q, c) => { const a = end(q, q.s), b = end(q, min(q.e, 20)); g.append(s('line', { x1: Hx(a[0]), y1: Hy(a[1]), x2: Hx(b[0]), y2: Hy(b[1]), class: 'w ' + c })); };
      for (const k of ['dorsal', 'caudal']) { const P = D.strut[k].L; if (!P.length) continue; const q = lowest(P); if (q.w < 20) ln(q, cls(q.w)); } if (ui.lsq != null) { const P = all(); ln(P[clamp(round(ui.lsq * (P.length - 1)), 0, P.length - 1)], 'rul'); } return g; },
    sec() { const D = A.D.strut, row = (t, k) => { const q = D[k]; return h('div', { cls: 'lsr ' + cls(q.w) }, h('span', null, t), h('b', null, mm(q.w)), h('small', null, _t`en dar yer; uzunluk ${edge(k).mm} mm`)); }, g = gap();
      return [h('div', { cls: 'lsb' }, Z.map(), h('div', null, row('Dorsal strut', 'dorsal'), row(_t('Kaudal strut'), 'caudal'), g && h('div', { cls: 'lsr' }, h('span', null, _t('Alınan kıkırdak')), h('b', null, `${round(g.L)} × ${round(g.W)} mm`), h('small', null, `${round(g.a)} mm²`)))),
        slider('lsq', _t('Cetveli gezdir'), 0, 1, .01, ui.lsq ?? 0, x => { if (ui.lsq == null && !x) return '-'; const P = all(), q = P[clamp(round(x * (P.length - 1)), 0, P.length - 1)]; return (q.k === 'd' ? 'dorsal ' : _t('kaudal ')) + mm(q.w); }, x => { ui.lsq = x; A.overlay(); const e = document.querySelector('.lsm'); if (e) e.replaceWith(Z.map()); }, () => A.panel())]; }
  };
  return Z;
};
}
