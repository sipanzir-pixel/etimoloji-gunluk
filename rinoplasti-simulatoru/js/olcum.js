/* Yüz analizi: tablodan seçilen ölçümü, hesaplandığı noktalardan modelin üstüne çizer */
{
const { max, min, abs, round, atan2, cos, sin, PI } = Math, v = RS.v, f1 = x => (abs(x) < .05 ? 0 : x).toFixed(1).replace('.', _t.c), mm = x => f1(x) + ' mm';
RS.OLC = {
  nfa: { ad: 'Nazofrontal açı', hd: () => '115-135°', t: 'Köşe radiksin en derin noktasıdır. Bir kol glabellaya, öbür kol burun sırtına uzanır.', c: { t: [0, 36, 113], d: 200 } },
  nla: { ad: 'Nazolabial açı', hd: c => c.cins === 'E' ? '91-101°' : '93-103°', t: 'Kolumella teğeti ile subnazaleden üst dudağa inen çizgi arasındaki açıdır.', c: { t: [0, -6, 120], d: 150 } },
  goode: { ad: 'Tip projeksiyonu / burun boyu', hd: () => _t('0,55-0,60'), t: 'Alar kıvrımdan burun ucuna olan uzaklık, radiksten uca olan uzaklığa bölünür (Goode oranı).', c: { t: [0, 19, 118], d: 205 } },
  hump: { ad: 'Hump yüksekliği', hd: () => '0 mm', t: 'Radiks ile burun ucunu birleştiren çizginin üstünde kalan en yüksek noktadır.', c: { t: [0, 22, 117], d: 175 } },
  width: { ad: 'Kemik taban genişliği', hd: () => _t('alar tabanın %75-80\'i'), hk: '%75-80', t: 'Kemik yan duvarın yüzle birleştiği iki nokta arasıdır. Alar taban genişliğiyle karşılaştırılır.', v: 'on', c: { t: [0, 9, 110], d: 205 } },
  dev: { ad: 'Orta hattan sapma', hd: () => _t('en çok 0,9 mm'), hk: '≤ 0,9 mm', t: 'Burun sırtı, tip ve kolumella boyunca yüz orta hattından en uzak noktadır.', v: 'on', c: { t: [0, 12, 110], d: 195 } }
};
RS.olcum = (A, el) => {
  const ui = A.ui; let L = [], scale = 1;
  const ok = () => ui.ms && ui.mode !== 'quiz' && !ui.menu && !ui.heal && !ui.cmp && (ui.stage === 0 || ui.stage === 8 && A.st().closed);
  const top = k => { if (k) k.renderOrder = 8; return k; };
  /* çizgi: her zeminde okunması için beyaz kenarlı mor; kesik olanlar yardımcı hat */
  const line = (a, b, w = 1) => { const P = [a, v.mix(a, b, .5), b]; top(A.draw.tube(P, .34 * w * scale, A.draw.HM, 12)); const k = A.draw.tube(P, .19 * w * scale, A.M.M.plan, 12); k.renderOrder = 9; };
  const aux = (a, b) => A.draw.dash(RS.R.resample([a, b], .5), 1.3, 1, .15 * scale, A.M.M.plan);
  const dot = p => { A.draw.dot(p, .95 * scale, A.draw.HM).renderOrder = 10; A.draw.dot(p, .62 * scale, A.M.M.plan).renderOrder = 11; };
  const fill = r => A.draw.sheet({ o: r.map(p => [p[2], p[1]]), h: [] }, (z, y, o) => { o[0] = .05; o[1] = y; o[2] = z; o[3] = -.05; o[4] = y; o[5] = z; }, A.draw.FM);
  const say = (p, t, s, dx, dy, big = true) => L.push({ p, t, s, dx, dy, big });
  /* açı: O köşesinden a ve b yönlerine iki kol, arada dolu yay. Profil düzleminde (x = 0) */
  const angle = (O, a, b, la, lb, r) => { const an = q => atan2(q[1], q[2]), a0 = an(a); let d = an(b) - a0; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; const arc = [...Array(25).keys()].map(i => { const q = a0 + d * i / 24; return [0, O[1] + r * sin(q), O[2] + r * cos(q)]; }); fill([O, ...arc]); top(A.draw.tube(arc, .16 * scale, A.M.M.plan, 40)); line(O, v.mad(O, v.norm(a), la)); line(O, v.mad(O, v.norm(b), lb)); dot(O); const q = a0 + d / 2; return [0, O[1] + r * sin(q), O[2] + r * cos(q)]; };
  const draw = {
    nfa(m, val) { const a = v.sub(m.pt.gl, m.sel), b = v.sub(m.pt.nf, m.sel), p = angle(m.sel, a, b, v.len(a) + 5, v.len(b) + 5, 10); dot(m.pt.gl); dot(m.pt.nf); say(p, val, _t('Nazofrontal açı'), -14, 0); },
    nla(m, val) { /* kolların kesişimi subnazaledir */ const { c0, c1, ls } = m.pt, a = v.sub(c1, c0), b = v.sub(ls, m.sn), x = a[2] * b[1] - a[1] * b[2], w = v.sub(m.sn, c0), k = abs(x) > 1e-3 ? (w[2] * b[1] - w[1] * b[2]) / x : 0, O = v.mad(c0, a, k), p = angle(O, a, b, 19, v.len(v.sub(ls, O)) + 5, 7.5); dot(ls); say(p, val, _t('Nazolabial açı'), -14, 0); },
    goode(m, val) { const t = m.tip, a = [0, t[1], t[2] - m.proj]; aux([0, -10, a[2]], [0, t[1] + 6, a[2]]); line(a, t); line(m.sel, t); dot(a); dot(t); dot(m.sel); say(v.mix(a, t, .42), mm(m.proj), _t('Projeksiyon'), 0, 12, false); say(v.mix(m.sel, t, .4), mm(m.len), _t('Boy'), -34, -8, false); say(t, val, _t('Projeksiyon / boy'), -16, 6); },
    hump(m, val) { const Q = m.pt.dz; line(m.sel, m.tip, .8); dot(m.sel); dot(m.tip); const d = v.norm(v.sub(m.tip, m.sel)), on = q => v.mad(m.sel, d, v.dot(v.sub(q, m.sel), d)); if (m.hump > .15) { const up = Q.filter(q => v.dot(v.sub(q, on(q)), v.sub(m.pt.hp, on(m.pt.hp))) > 0); if (up.length > 2) { fill([...up, ...up.slice().reverse().map(on)]); top(A.draw.tube(up, .16 * scale, A.draw.YM, 60)); } line(on(m.pt.hp), m.pt.hp, .8); dot(m.pt.hp); } say(m.pt.hp, val, m.hump > .15 ? _t('Hump yüksekliği') : _t('Hump yok'), -18, 0); },
    width(m, val, L0) { const s = RS.sides(A.B, L0), y = 21, z = A.B.sk.at(0, y) - 3, a = [s[0], y, z], b = [-s[1], y, z], h = RS.ALAR / 2, yA = -6, zA = 108; for (const q of [a, b]) { line(v.add(q, [0, 2.4, 0]), v.add(q, [0, -2.4, 0]), .8); } line(a, b); for (const k of [h, -h]) aux([k, yA, zA], [k, y + 3, zA]); line([h, yA, zA], [-h, yA, zA], .7); dot([h, yA, zA]); dot([-h, yA, zA]); say([0, y, z], val, _t`Alar tabana oranı %${round((s[0] + s[1]) / RS.ALAR * 100)}`, 0, -24); say([0, yA, zA], mm(RS.ALAR), _t('Alar taban'), 0, 14, false); }
  };
  draw.dev = (m, val) => { const P = m.pt.mid.filter(p => p[1] > -12 && p[1] < 44 && p[2] > 106).sort((a, b) => b[1] - a[1]), zf = y => { let b = P[0]; for (const p of P) if (abs(p[1] - y) < abs(b[1] - y)) b = p; return b[2]; }; aux([0, 64, zf(44) + 4], [0, 38, zf(38) + 2]); aux([0, 38, zf(38) + 2], [0, -24, 124]); top(A.draw.tube(P.map(p => [p[0], p[1], p[2] + .25]), .2 * scale, A.draw.YM, 60)); if (m.pt.dp) { const q = m.pt.dp, a = [0, q[1], q[2] + .4]; line(a, [q[0], q[1], q[2] + .4]); dot([q[0], q[1], q[2] + .4]); say([q[0], q[1], q[2] + .4], val, _t('Orta hattan sapma'), q[0] > 0 ? 16 : -16, 0); } };
  const fmt = { dev: m => mm(m.dev), nfa: m => round(m.nfa) + '°', nla: m => round(m.nla) + '°', goode: m => m.goode.toFixed(2).replace('.', _t.c), hump: m => mm(max(0, m.hump)), width: (m, L0) => mm(RS.width(A.B, null, L0)) };
  const Z = {
    /* her çizim turunda: ölçüm görünen yüzden (önce ya da sonra) yeniden hesaplanır */
    draw() { L = []; if (!ok()) { el.replaceChildren(); el.hidden = true; return; } const k = ui.ms, L0 = ui.stage === 0 || ui.before ? null : A.D.L, m = RS.metrics(A.B, L0), o = RS.OLC[k]; scale = A.S.r.domElement.clientHeight < 430 ? 1.35 : 1; draw[k](m, fmt[k](m, L0), L0);
      el.replaceChildren(...L.map(q => { const e = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); e.className = q.big ? 'big' : ''; b.textContent = q.t; s.textContent = q.s; if (q.s === _t(o.ad) || q.s === _t('Projeksiyon / boy')) s.className = 'ad'; e.append(b, s); if (q.big && !A.X?.live()) { const h = document.createElement('span'); h.textContent = _t('Hedef ') + (o.hk || o.hd(A.B.cs)); e.append(h); } q.e = e; return e; })); el.hidden = false; Z.tick(); },
    /* etiketler kamerayla birlikte taşınır, görüntünün dışına çıkmaz */
    tick() { if (!L.length) return; const c = A.S.r.domElement, W = c.clientWidth, H = c.clientHeight; for (const q of L) { const s = A.scr(q.p), w = q.e.offsetWidth, h = q.e.offsetHeight, x = q.dx < 0 ? s[0] + q.dx - w : q.dx ? s[0] + q.dx : s[0] - w / 2; q.e.style.transform = `translate(${round(max(6, min(W - w - 6, x)))}px,${round(max(50, min(H - h - 6, q.dx ? s[1] + q.dy - h / 2 : q.dy < 0 ? s[1] + q.dy - h : s[1] + q.dy)))}px)`; } },
    off() { if (!ui.ms) return; ui.ms = null; if (ui.stage === 0 && ui.before) { A.before(false); return; } A.overlay(); },
    set(k) { if (ui.ms === k) { Z.off(); A.panel(); return; } A.stopDemo(); if (ui.heal) A.heal(0); if (ui.cmp) A.cmp(false); ui.ms = k; if (ui.stage === 0 && !ui.before) A.before(true); else { A.overlay(); A.panel(); } const o = RS.OLC[k], c = A.S.r.domElement, dar = c.clientWidth < c.clientHeight * 1.3; /* dar ekranda yüz sağa (önden bakışta aşağı) kayar, etikete yer açılır */ A.go(o.v || 'profil', undefined, null, { t: [o.c.t[0], o.c.t[1] + (dar && o.v ? 9 : 0), o.c.t[2] + (dar && !o.v ? 7 : 0)], d: o.c.d }); },
    ok
  };
  return Z;
};
}
