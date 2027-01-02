/* Cerrahi mantık: durumdan türetilen anatomi, destek, ölçüm ve denetimler */
{
const { min, max, abs, hypot, PI, acos, round, floor, exp } = Math, { clamp, lerp, smooth, v, interp } = RS;
const Y0 = 4, DY = .5, NR = 90;
/* iki durum arasındaki farkın adı: "Geri al" düğmesinde gösterilir */
RS.opName = (a, b) => { const d = k => JSON.stringify(a[k]) !== JSON.stringify(b[k]), n = k => b[k].length - a[k].length;
  if (!!a.closed !== !!b.closed) return b.closed ? 'kapama' : _t('yeniden açma'); if (a.skin.done !== b.skin.done || JSON.stringify(a.skin.v) !== JSON.stringify(b.skin.v)) return 'insizyon'; if (a.skin.flap !== b.skin.flap) return b.skin.flap > a.skin.flap ? _t('flebi kaldırma') : _t('flebi indirme');
  if (d('inf')) return 'infiltrasyon'; if (d('sep')) return _t('ULC ayırma'); if (d('rel')) return _t('krestten ayırma'); if (d('flp')) { const q = b.flp || {}, p = a.flp || {}; return (q.L || 0) + (q.R || 0) > (p.L || 0) + (p.R || 0) ? _t('spreader flep') : _t('flebi açma'); } if (d('plan')) return _t('dorsum çizgisi'); if (d('rh') || d('rub')) return a.rh && !b.rh ? _t('hump çıkarma') : _t('Rubin vuruşu'); if (d('Rs')) return _t('septum sırtı tıraşı'); if (d('R')) return _t('dorsum redüksiyonu'); if (d('hyd')) return _t('septal infiltrasyon'); if (d('pk')) return (a.pk || {}).e !== (b.pk || {}).e ? _t('ölü boşluk seçimi') : 'tampon'; if (d('tr') && !d('muc')) return _t('yırtık dikişi'); if (d('muc')) return _t('mukoza elevasyonu');
  if (d('ost')) return n('ost') ? _t('osteotomi hattı') : b.ost.some((o, i) => o.p !== a.ost[i].p) ? 'osteotomi' : _t('osteotomi hattı'); if (d('mv') || d('tl') || d('mi') || d('brk')) return _t('infraktür');
  if (d('grafts')) { if (n('grafts') > 0) return d('sept') ? _t('greft alma') : _t('greft kesme'); const m = b.grafts.find((g, i) => JSON.stringify(g) !== JSON.stringify(a.grafts[i])), o = m && a.grafts.find(g => g.id === m.id); return !m || m.gone ? _t('greft çıkarma') : m.place && !(o && o.place) ? _t('greft yerleştirme') : !m.place && o && o.place ? _t('grefti masaya alma') : m.place ? _t('greft konumu') : _t('greft kesme'); }
  if (d('sept')) return _t('septum kesisi'); if (d('sut')) return n('sut') > 0 ? _t('sütür') : n('sut') < 0 ? _t('sütür alma') : _t('sütür ayarı'); if (d('llc')) return _t('sefalik trim'); if (d('ulc')) return _t('ULC kesisi'); if (d('dome') || d('pin')) return _t('tip konumu'); return _t('son işlem'); };
RS.newState = c => { const B = RS.S.B, sep = B.sept0; return { v: 1, cs: c, stage: 0, skin: { v: null, done: false, flap: 0 }, plan: [0, 0, 0, 0, 0], R: new Array(NR).fill(0), sep: { L: 0, R: 0 }, muc: [[], []], mu: 1, tr: [], hyd: 0, pk: {}, opp: false, sept: [sep.cart], ost: [], brk: { L: false, R: false }, mv: { L: 0, R: 0 }, tl: { L: 0, R: 0 }, mi: { L: [0, 0], R: [0, 0] }, ulc: { L: [RS.ulcBase(B, 1)], R: [RS.ulcBase(B, -1)] }, llc: { L: [RS.llcBase()], R: [RS.llcBase()] }, grafts: [], sut: [], dome: [0, 0], pin: false, nid: 1, closed: false, rub: 21.5, sharp: 0, rel: 0, flp: { L: 0, R: 0 } }; };
/* dorsum indirilince ULC'nin septum üzerinde kalan fazlası (mm): spreader flep bunu içe katlar */
RS.ulcExtra = st => { let s = 0, n = 0; for (let y = 11; y <= 20; y += 1) { s += RS.Rat(st, y); n++; } return s / n; };
RS.FLAPMIN = 1.6;
RS.PLANY = [36, 29.5, 23, 16, 9];
RS.planR = (st, y) => max(0, RS.curve(-y, RS.PLANY.map(q => -q), st.plan) * smooth(43, 36, y) * smooth(4.5, 9, y));
RS.Rat = (st, y) => { const u = clamp((y - Y0) / DY, 0, NR - 1.001), i = u | 0; return lerp(st.R[i], st.R[i + 1], u - i); };
RS.Ry = i => Y0 + i * DY;
/* raspa geçişi: 11 mm'lik düz yüzey, altındaki kemik profilinin en çıkıntılı iki noktasına oturur ve yalnız değdiği yeri inceltir. Çukur derinleşmez, kenarları iner */
RS.raspAt = (B, st, y) => { const P = []; for (let i = 0; i < NR; i++) { const Y = RS.Ry(i); if (Y >= 20.5 && Y <= 46.5 && abs(Y - y) <= 5.5) P.push([Y, B.Zd(Y) - st.R[i], i]); } if (P.length < 3) return 0; const H = []; for (const q of P) { while (H.length > 1) { const a = H[H.length - 2], b = H[H.length - 1]; if ((b[0] - a[0]) * (q[1] - a[1]) >= (b[1] - a[1]) * (q[0] - a[0])) H.pop(); else break; } H.push(q); } let k = 1; while (k < H.length - 1 && H[k][0] < y) k++; const a = H[k - 1], b = H[k], m = (b[1] - a[1]) / (b[0] - a[0]); let mx = 0; for (const [Y, z, i] of P) { const g = max(0, a[1] + m * (Y - a[0]) - z), d = .03 * exp(-((g / .3) ** 2)) * smooth(20.5, 22.5, Y) * smooth(46.5, 44, Y); st.R[i] = min(7, st.R[i] + d); mx = max(mx, d); } return mx; };
/* yalnız septum sırtından alınan ek kıkırdak (mm). st.Rs toplam septum azaltmasını tutar: sonradan kemik ve ULC de indirilirse fark kendiliğinden kapanır */
RS.Rsx = (st, y) => { if (!st.Rs || y <= Y0 || y >= 48) return 0; const u = clamp((y - Y0) / DY, 0, NR - 1.001), i = u | 0; return max(0, lerp(st.Rs[i], st.Rs[i + 1], u - i) - RS.Rat(st, y)); };
/* yan duvarın (kaudalde ULC, kranialde kemik) septuma komşu üst kenarı */
RS.wallTop = (D, sd, y) => D.Zn(y) - .1 - D.sink[sd](max(1.2, D.a(y)), y) - (D.mob[sd] ? .35 * smooth(22, 18.5, y) : 0);
/* septum sırtı ile yan duvarların karşılaştırması: d > 0 septum yüksek. rec: yan duvarla eşitleyen toplam azaltma */
RS.sepAn = (B, st, D) => { let y1 = 21; while (y1 < 39 && D.a(y1 + .5) > .25) y1 += .5; const P = []; for (let y = 8; y <= y1; y += .5) { const L = RS.wallTop(D, 'L', y), R = RS.wallTop(D, 'R', y), z = D.Zs(y), w = (L + R) / 2; P.push({ y, z, L, R, w, d: z - w, dL: z - L, dR: z - R, rec: max(0, B.Zd(y) - min(z, w + .15)) }); } const hi = P.reduce((a, b) => b.d > a.d ? b : a), lo = P.reduce((a, b) => b.d < a.d ? b : a); return { P, hi, lo, y0: 8, y1, ok: hi.d <= .5 && lo.d >= -.5, ex: max(0, ...P.map(p => D.ex(p.y))) }; };
RS.DYER = y => y < 13 ? 'supratip' : y < 20 ? _t('orta çatı') : y < 26 ? 'rinion' : _t('kemik dorsum');
const toZY = (bed, g) => { const p = RS.pose(bed, g.place); return q => [p.O[2] + p.U[2] * q[0] + p.W[2] * q[1], p.O[1] + p.U[1] * q[0] + p.W[1] * q[1]]; };
RS.graftZY = (D, g) => { const f = toZY(D.beds[g.place.bed], g); return { o: g.r.o.map(f), h: [] }; };
RS.zone = s => s < 13 ? 'med' : s < 20 ? 'int' : s < 27.5 ? 'dom' : 'lat';

/* ---- Osteotomi planı: her tarafta tek lateral, tek medial, tek intermediate, tek transvers hat ----
   Yapılmamış hatlar birbirini kesmeyecek biçimde uydurulur; uçları aynı noktada buluşur.
   Yapılmış (p>0) ve kullanıcının elle değiştirdiği (ed) hatlara dokunulmaz. */
RS.slot = o => o.type === 'inter' || o.type === 'trv' || o.type === 'gs' ? o.type : o.grup;
const crossAt = (P, Q) => { let l = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = hypot(b[0] - a[0], b[1] - a[1]); for (let j = 1; j < Q.length; j++) { const c = Q[j - 1], e = Q[j], rx = b[0] - a[0], ry = b[1] - a[1], sx = e[0] - c[0], sy = e[1] - c[1], k = rx * sy - ry * sx; if (abs(k) < 1e-9) continue; const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { l: l + t * d, p: [a[0] + rx * t, a[1] + ry * t] }; } l += d; } return null; };
RS.crossAt = crossAt;
RS.fitOst = st => {
  /* aynı görevdeki yapılmamış hatlardan sonuncusu kalır; yapılmış hat varsa şablon plan düşer */
  st.ost = st.ost.filter((o, i) => o.p > 0 || o.type === 'gs' || !st.ost.some((q, j) => q !== o && q.sd === o.sd && RS.slot(q) === RS.slot(o) && (q.p > 0 ? o.type !== 'free' : j > i)));
  for (const sd of ['L', 'R']) {
    const get = k => st.ost.filter(o => o.sd === sd && RS.slot(o) === k).pop(), open = o => o && !o.p && !o.ed && o.type !== 'free', tpl = o => RS.OST[o.type].pts.map(p => p.slice()), dense = o => o ? RS.R.spline(o.pts, 14) : null, xAt = (P, y, d) => { if (!P) return d; let m = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) m = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return m === null ? d : m; };
    const lat = get('lat'), med = get('med'), inter = get('inter'), trv = get('trv'), end = o => o.pts[o.pts.length - 1];
    if (open(lat)) { lat.pts = tpl(lat); if (inter && !open(inter)) { const I = dense(inter), t = end(inter); lat.pts = lat.pts.map(p => [p[1] < inter.pts[0][1] - 2 ? p[0] : max(p[0], p[1] > t[1] ? t[0] + 1.4 : xAt(I, p[1], inter.pts[0][0]) + 2.4), p[1]]); } if (med && !open(med)) { const c = crossAt(dense(lat), dense(med)), e = end(lat), m = end(med); if (c) { const P = RS.R.sub(dense(lat), c.l), L = RS.R.len(P); lat.pts = [0, .25, .5, .75, 1].map(k => k ? RS.R.at(P, L * k) : P[0]); } else if (hypot(e[0] - m[0], e[1] - m[1]) < 1.6) lat.pts[lat.pts.length - 1] = m.slice(); } }
    if (open(med)) { med.pts = tpl(med); if (med.type === 'mob' && lat) { const e = end(lat), T = end(med), S = med.pts[0]; if (e[1] > 28 && e[1] < 36 && e[0] > 2.8) { const x = min(e[0], T[0]), y = e[0] <= T[0] ? e[1] : T[1]; med.pts = med.pts.map(p => [S[0] + (p[0] - S[0]) * (x - S[0]) / (T[0] - S[0]), S[1] + (p[1] - S[1]) * (y - S[1]) / (T[1] - S[1])]); } } if (lat) { const c = crossAt(dense(med), dense(lat)), L = RS.R.len(dense(med)); if (c && c.l < L - .4) { const P = RS.R.sub(dense(med), c.l), l = RS.R.len(P); med.pts = [0, .33, .67, 1].map(k => k ? RS.R.at(P, l * k) : P[0]); } } }
    if (open(inter)) { const P = dense(lat), Q = dense(med), lx = y => xAt(P, y, P && y > end(lat)[1] ? 0 : 12.5), mx = y => xAt(Q, y, Q && y > end(med)[1] ? 1.5 : 0), T = RS.R.spline(tpl(inter), 14); let top = 22; for (let y = 22; y <= 31; y += .5) { if (lx(y) - mx(y) < 4.4) break; top = y; } inter.pts = [0, .33, .67, 1].map(k => { const y = lerp(16.6, top, k); return [k ? clamp(xAt(T, y, 7), mx(y) + 1.8, max(mx(y) + 1.8, lx(y) - 2.4)) : min(7.4, lx(y) - 2.4), y]; }); }
    if (open(trv)) { const T = tpl(trv), a = lat ? end(lat).slice() : T[0], b = med ? end(med).slice() : T[2]; if (hypot(a[0] - b[0], a[1] - b[1]) < 1.6) { st.ost = st.ost.filter(o => o !== trv); (RS.fitOst.drop = RS.fitOst.drop || []).push(sd); } else trv.pts = [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .35], b]; }
  }
  return st;
};

/* ---- İnfraktür: yan duvarın mediale kayması (mm) ----
   mv: fragmanın bütünü. tl: üst uç ile alt uç arasındaki fark; parmak nereye basarsa o uç daha çok gelir.
   mi: çift seviyede medial parçanın ara hattan menteşelenerek ek kayması [ek, üst-alt farkı].
   u: kemik boyunca yer, alt uçta -1, üst uçta 1 */
RS.boneU = y => clamp((y - 20) / 14, -1.15, 1.15);
const hinge = (km, y) => lerp(1, km, smooth(20, 35, y)), FNG = .75; /* FNG: bir uca basınca öbür ucun geride kalma payı */
RS.boneShift = (D, st, sd) => {
  const mv = st.mv[sd], tl = (st.tl || {})[sd] || 0, mi = (st.mi || {})[sd] || [0, 0], X = D.dbl[sd];
  return (ax, y) => { const u = RS.boneU(y), s = mv * hinge(D.km[sd], y) + tl / 2 * u, d = s * lerp(s > 0 ? .8 : 1, 1.12, clamp(1 - ax / 13.5)); return X ? d + (mi[0] + mi[1] / 2 * u) * X.h(ax, y) : d; };
};
/* üst uç, alt uç ve medial parçanın ek kayması; kaydırıcılar bu değerlerle çalışır */
RS.boneEnds = (D, st, sd) => { const mv = st.mv[sd], t = ((st.tl || {})[sd] || 0) / 2; return { sup: mv * hinge(D.km[sd], 34) + t, inf: mv - t, med: D.dbl[sd] ? ((st.mi || {})[sd] || [0])[0] : 0 }; };
RS.setEnds = (D, st, sd, sup, inf) => { sup = clamp(sup, -3, 6); inf = clamp(inf, -3, 4.5); const mv = (sup + inf) / (1 + hinge(D.km[sd], 34)); st.mv = { ...st.mv, [sd]: mv }; st.tl = { L: 0, R: 0, ...st.tl, [sd]: 2 * (mv - inf) }; };
/* parmak (x, y) noktasında kemiği d mm iter: basılan yer parmakla gelir, uzak uç daha az oynar */
RS.pushBone = (D, st, sd, x, y, d, m0) => {
  const u = RS.boneU(y), X = D.dbl[sd], med = X && x < X.at(y), e = med ? .55 : 0, g = d / ((hinge(D.km[sd], y) + FNG * u * u) * (1 - e + e * (med ? max(.35, X.h(x, y)) : 0))), t = 2 * FNG * u * g;
  st.mv = { ...st.mv, [sd]: m0.mv + (1 - e) * g }; st.tl = { L: 0, R: 0, ...st.tl, [sd]: m0.tl + (1 - e) * t }; const k = RS.boneEnds(D, st, sd); RS.setEnds(D, st, sd, k.sup, k.inf);
  if (med) st.mi = { L: [0, 0], R: [0, 0], ...st.mi, [sd]: [clamp(m0.mi[0] + e * g, -1, 3), clamp(m0.mi[1] + e * t, -3, 3)] };
};
RS.boneM0 = (st, sd) => ({ mv: st.mv[sd], tl: (st.tl || {})[sd] || 0, mi: ((st.mi || {})[sd] || [0, 0]).slice() });

/* kenara 2,6 mm'den yakın başlayan kesi kemik kenarından girer */
const enter = (regs, P) => { const a = P[0], ins = p => regs.some(r => RS.R.has(r, p[0], p[1])); if (!ins(a)) return P; let b = null; for (let i = 0; i < 24; i++) { const c = Math.cos(i * PI / 12), s = Math.sin(i * PI / 12); for (let d = .2; d < 2.7; d += .2) if (!ins([a[0] + c * d, a[1] + s * d])) { if (!b || d < b.d) b = { d, c, s }; break; } } return b ? [[a[0] + b.c * (b.d + .4), a[1] + b.s * (b.d + .4)], ...P] : P; };

/* Isırık aralığının etkisi: çok dar ısırık kıkırdağı çevirmez, çok geniş ısırık onu dengesiz büker (lateral krusta ideal 6-8 mm) */
RS.SPAN = { td: s => interp(s, [1.5, 3.4, 5, 8, 10.5, 14], [.3, .75, 1, 1, .75, .45]), lcm: s => interp(s, [1.5, 4, 5.6, 8.4, 11, 14], [.2, .65, 1, 1, .65, .35]) };
const effS = q => q.t * (RS.SPAN[q.k] ? RS.SPAN[q.k](abs(q.a.u - q.b.u)) : 1);
/* transdomal sütürün orta noktası yeni domu belirler: doğal domun lateraline konursa lateral krustan medial bacağa kıkırdak çalınır */
RS.stealOf = q => { const x = (q.a.u + q.b.u) / 2 - 23.6; return clamp(x - clamp(x, -.4, .4), -2.5, 6) * clamp(q.t / .6); };

/* ---- Tip rotasyonu, derece ----
   Kolumella ve tip, subnazaledeki menteşe çevresinde döner; dom bu menteşeden ARM kadar öndedir, 1 mm yükselmesi yaklaşık 3,7 derecedir.
   STEAL: dom laterale alındığında mm başına ölçülen rotasyon (Pedroza 2018, 323 olgu: 1. haftada 3,6, 6. ayda 3,4 derece). */
const ARM = 15.5, STEAL = RS.STEAL = 3.6, DEG = 180 / PI;
RS.degOf = mm => Math.atan(mm / ARM) * DEG; RS.mmOf = a => Math.tan(a / DEG) * ARM;
/* düğüm sıkılığına göre iki ısırığın birbirine yaklaşma oranı */
RS.tight = t => interp(t, [0, .35, .7, 1], [0, .5, .8, 1]);
/* ameliyat öncesi krus eğrisi (sol); u ve v'den orta hat düzlemindeki [z, y] */
const crusAt = (B, u, w) => { const C = B.crus0 = B.crus0 || RS.llcCurve(B, 1, { d: [0, 0], gap: 0, sharp: .1, conv: .35, med: 0 }), i = clamp(round(u / 49.5 * 98), 0, 98), p = v.mad(C.pos[i], C.wid[i], w); return [p[2], p[1]]; };
/* Kolumella-septal ve tip rotasyon sütürü: krus ısırığı septumdaki ısırığa çekilir. Krusun kaudal septum kenarı boyunca ilerlediği mesafe (adv, mm)
   menteşeye göre açıya çevrilir. Aynı düzeye konan sütür destek verir ama tipi döndürmez. */
RS.csAn = (B, q) => { const a = q.a.o === 'llc' ? q.a : q.b, b = a === q.a ? q.b : q.a, K = B.sept0.caudal, E = (([z, y]) => { const l = hypot(z, y); return [z / l, y / l]; })([K[5][0] - K[20][0], K[5][1] - K[20][1]]), c = crusAt(B, a.u, a.v), d = [b.u - c[0], b.v - c[1]], adv = d[0] * E[0] + d[1] * E[1], gap = abs(d[0] * E[1] - d[1] * E[0]), r = [c[0] - 112, c[1] + 10.5], R = max(5, hypot(...r)), tan = (-r[1] * E[0] + r[0] * E[1]) / R * adv, raw = Math.atan(tan / R) * DEG * RS.tight(q.t) * interp(gap, [0, 12, 20], [1, 1, .4]) * (adv < 0 ? .55 : 1); /* aşağıya konan sütürde krus bir ölçüde gevşek kalır */ return { adv, gap, E, c, deg: 24 * Math.tanh(raw / 24) }; };
/* kaudal kenarın k mm gerisinde, kenara paralel hat üzerinde, krus ısırığına göre adv mm sefaliğe düşen septum noktası. Septumun dışındaysa en yakın iç noktaya iner */
RS.csAt = (B, st, a, adv, k = 2.4) => { const K = B.sept0.caudal, f = x => { const q = RS.csAn(B, { a, b: { o: 'sept', u: 0, v: 0 }, t: 1 }), E = q.E, n = [-E[1], E[0]], g = (p => (p[0] - q.c[0]) * n[0] + (p[1] - q.c[1]) * n[1])(K[12]) + k; return [q.c[0] + E[0] * x + n[0] * g, q.c[1] + E[1] * x + n[1] * g]; }; let x = adv, p = f(x); const ok = q => st.sept.some(r => RS.R.has(r, q[0], q[1]) && RS.R.pathd(q, r.o.concat([r.o[0]])) > .9); for (let i = 0; i < 40 && !ok(p); i++) p = f(x -= .25); return { o: 'sept', u: p[0], v: p[1], s: 0, adv: x }; };
/* steal'in katkısı: [derece, projeksiyon mm]. Destek yoksa bir bölümü kapamada geri döner; tipi SEG tutuyorsa dom yerinden oynamaz */
RS.stealDD = D => { const m = D.steal.m, k = D.segOK ? 0 : .8 + .2 * min(1, D.hold / .6); return [STEAL * m * k, (.42 * m - .05 * m * abs(m)) * k]; };

RS.derive = (B, st) => {
  const D = { maxR: max(...st.R) }; D.Zn = y => B.Zd(y) - (y > Y0 && y < 48 ? RS.Rat(st, y) : 0); /* planlanan çizgi: mukoza çıkarılacak bölgeden önceden sıyrılır */ D.Zp = y => min(D.Zn(y), B.Zd(y) - RS.planR(st, y));
  D.ex = y => RS.Rsx(st, y); D.Zs = y => D.Zn(y) - D.ex(y);
  D.dorsalCut = off => { const P = []; for (let y = 3; y <= 48; y += .5) P.push([D.Zn(y) - .3 - 1.7 * smooth(21, 25, y) + (RS.Rat(st, y) > .03 ? 0 : 1.2), y]); return [...P, [160, 48], [160, 3]]; };
  /* açık çatı */
  const hole = []; D.a = y => 0; { const A = []; for (let y = 21; y <= 47; y += .5) { let a = 0; const zn = D.Zn(y); if (RS.Rat(st, y) > .05) for (let x = 0; x < 12; x += .15) { if (B.Hb.at(x, y) - RS.boneThk(x, y) > zn - .05) a = x + .15; else break; } A.push([y, a]); if (a > .2) hole.push([a, y]); } D.a = y => interp(y, A.map(q => q[0]), A.map(q => q[1])); }
  const spread = {}; D.beds = RS.beds(B, B.sept0, { dome: [0, 3, 127], Zn: D.Zn });
  const placed = st.grafts.filter(g => g.place && !g.gone), rol = g => D.beds[g.place.bed].rol, nS = g => st.sut.filter(q => q.a.id === g.id && q.a.o === 'graft' || q.b.id === g.id && q.b.o === 'graft' || (q.thr || []).includes(g.id)).length;
  D.nS = nS; D.placed0 = placed; for (const sd of ['L', 'R']) { spread[sd] = placed.find(g => g.place.bed === 'spr' + sd); }
  D.medLim = {}; D.ulcOut = {}; D.spr = {}; D.sepd = { L: !!st.sep.L, R: !!st.sep.R }; const sutK = (k, f) => st.sut.filter(q => q.k === k && (!f || f(q)));
  D.flp = {}; for (const sd of ['L', 'R']) { const k = (st.flp || {})[sd] || 0; D.flp[sd] = k && st.sep[sd] && !spread[sd] ? { k, h: clamp(RS.ulcExtra(st), 1.4, 4), fix: st.sut.filter(q => q.k === 'us' && (q.a.s === sd || q.b.s === sd)).length } : null; }
  for (const sd of ['L', 'R']) { const g = spread[sd]; let top = -99, bot = 99, dz = 99; if (g) { const z = RS.graftZY(D, g); for (const p of z.o) { top = max(top, p[1]); bot = min(bot, p[1]); dz = min(dz, D.Zn(p[1]) - p[0]); } } D.spr[sd] = g ? { g, top, bot, dz, fix: nS(g), ok: top > 21 && bot < 12.5 && dz < 3.2 && dz > -.8 } : null; D.medLim[sd] = .8 + (g && top > 23 ? g.th : 0); D.ulcOut[sd] = (st.sep[sd] ? .35 : 0) + (g ? g.th * .85 : D.flp[sd] ? .95 * D.flp[sd].k : 0); }
  septal(B, st, D, nS); D.beds = RS.beds(B, B.sept0, { dome: [0, 3, 127], Zn: D.Zn, dv: D.dv, sx: D.sx });
  /* kemik parçaları */
  D.bone = {}; D.roof = {}; D.km = {}; D.mob = {}; D.dbl = {}; D.shf = {}; D.roofY = {}; D.low = {}; D.sink = {}; for (const sd of ['L', 'R']) D.km[sd] = st.ost.some(o => o.sd === sd && o.type === 'gs') ? .55 : .82; /* yeşil ağaç kırığında üst uç menteşe gibi kalır */
  for (const sd of ['L', 'R']) { const sg = sd === 'L' ? 1 : -1, sgn = P => P.map(p => [p[0] * sg, p[1]]); let rg = [RS.boneBase(B, sg)]; if (hole.length > 2) rg = rg.flatMap(r => RS.R.diff(r, [sgn([...hole, [-1, hole[hole.length - 1][1] + .4], [-1, hole[0][1] - 3], [hole[0][0], hole[0][1] - 3]])]));
    for (const o of st.ost) { if (o.sd !== sd || o.p <= 0) continue; const P0 = sgn(RS.R.spline(o.pts, 10)), P = o.type === 'inter' || o.type === 'trv' || o.type === 'gs' ? P0 : enter(rg, P0), L = RS.R.len(P), full = o.p >= .995; if (o.tech === 'perf' && !st.brk[sd]) { for (let a = .3; a < L * o.p; a += 3.6) { const q = RS.R.sub(P, min(L * o.p, a + 1.9)), b = RS.R.sub(P, a), seg = [b[b.length - 1], ...q.slice(b.length - 1)]; rg = rg.flatMap(r => RS.R.slit(r, seg, .22)); } } else { const q = full ? P.slice() : RS.R.sub(P, L * o.p); const w = o.tech === 'cont' ? .2 : o.tech === 'gs' ? .07 : .16; rg = rg.flatMap(r => RS.R.slit(r, q, w)); } }
    D.bone[sd] = rg.map(r => { const fixed = RS.R.has(r, sg * 20, -10); let c = 0; for (let y = 23.6; y < 46; y += .4) if (RS.R.has(r, sg * .3, y)) c += .4; return { r, mob: !fixed && c < 1.6 && RS.R.area(r) > 5, mid: c >= 1.6, fixed }; });
    D.mob[sd] = D.bone[sd].some(p => p.mob); const io = st.ost.find(o => o.sd === sd && o.type === 'inter' && o.p >= .995); if (io) { const P = RS.R.spline(io.pts, 10), at = y => { if (y <= P[0][1]) return P[0][0]; for (let i = 1; i < P.length; i++) if (P[i][1] >= y) return lerp(P[i - 1][0], P[i][0], clamp((y - P[i - 1][1]) / max(.01, P[i][1] - P[i - 1][1]))); return P[P.length - 1][0]; }; D.dbl[sd] = { at, h: (ax, y) => { const x = at(y); return clamp((x - ax) / max(1.5, x - max(.8, D.a(y)))); } }; }
    const sh = D.shf[sd] = RS.boneShift(D, st, sd); let gap = 0; for (let y = 23; y < 38; y += 1) { const a = D.a(y); if (a > .3) { const q = max(a - (D.mob[sd] ? sh(a, y) : 0), min(a, D.medLim[sd])) - D.medLim[sd]; if (q > gap) { gap = q; D.roofY[sd] = y; } } } D.roof[sd] = max(0, gap); D.sink[sd] = D.mob[sd] ? (ax, y) => .2 * max(0, sh(ax, y)) * smooth(13, 5, ax) : () => 0; D.low[sd] = D.mob[sd] ? st.mv[sd] + ((st.tl || {})[sd] || 0) / 2 * RS.boneU(14) : 0; }
  /* tip */
  const sutS = (k, sd) => max(0, ...st.sut.filter(q => q.k === k && q.a.s === sd).map(effS)), id = max(0, ...sutK('id').map(q => q.t)), mc = max(0, ...sutK('mc').map(q => q.t));
  D.sup = { seg: null, strut: null, cs: sutK('cs').length > 0 };
  for (const g of placed) { const r = rol(g); if (r === 'seg') { const z = RS.graftZY(D, g), ov = st.sept.reduce((s, q) => s + RS.R.inter(q, [z.o]).reduce((a, b) => a + RS.R.area(b), 0), 0); const f = st.sut.filter(q => (q.k === 'gs') && (q.a.id === g.id || q.b.id === g.id)).length, dg = st.sut.filter(q => (q.k === 'dg' && (q.a.id === g.id || q.b.id === g.id)) || ((q.k === 'id' || q.k === 'mc') && (q.thr || []).includes(g.id))).length; if (!D.sup.seg || dg + f > D.sup.seg.dg + D.sup.seg.f) D.sup.seg = { g, z, ov, f, dg, c: g.place.bed === 'segC' }; } if (r === 'strut') D.sup.strut = { g, f: nS(g) }; }
  const S = D.sup, segOK = S.seg && S.seg.f >= 2 && S.seg.dg >= 1 && (S.seg.c || S.seg.ov > 45), strOK = S.strut && S.strut.f >= 1, opened = st.skin.flap > .1 || st.closed;
  D.hold = segOK ? 1 : S.seg && S.seg.dg && S.seg.f ? .7 : strOK ? (S.strut.f > 1 ? .75 : .6) : S.cs ? .6 : 0; D.segOK = segOK; D.strOK = strOK;
  const live = st.pin && !st.closed ? 1 : D.hold, drop = opened && !st.pin ? 1 - D.hold : (st.closed ? 1 - D.hold : 0), stl = sd => { const q = st.sut.filter(z => z.k === 'td' && z.a.s === sd).pop(); return q ? RS.stealOf(q) : 0; };
  /* lateral krural steal: rotasyon belirgin, projeksiyon önce artar sonra azalır */
  const sL = stl('L'), sR = stl('R'), sm = (sL + sR) / 2; D.steal = { L: sL, R: sR, m: sm }; { const q = RS.stealDD(D), C = segOK ? [] : sutK('cs').map(z => [RS.csAn(B, z).deg, RS.tight(z.t)]), cw = C.reduce((n, z) => n + z[1], 0), cs = cw ? C.reduce((n, z) => n + z[0] * z[1], 0) / cw : 0, dm = RS.degOf(st.dome[0] * live), dp = -RS.degOf(.9 * drop), tip = cs > 0 ? max(cs, dm) : dm + cs; /* tip elle daha çok kaldırılmışsa sütür onu aşağı çekmez */
    D.rot = { steal: q[0], cs, dome: dm, drop: dp, all: tip + q[0] + dp }; D.dd = [RS.mmOf(D.rot.all), st.dome[1] * live - .9 * drop + q[1]]; }
  D.tip = {}; D.curves = {}; D.llcW = {}; const bulb = B.pre.bulb;
  for (const sd of ['L', 'R']) { let w = 99, at = 30; const inn = (s, t) => st.llc[sd].some(r => RS.R.has(r, s, t)); for (let s = 28; s <= 38; s += 1) { let c = 0; for (let t = -7; t < 7; t += .2) if (inn(s, t)) c += .2; if (c < w) { w = c; at = s; } } D.llcW[sd] = w; const td = sutS('td', sd), lc = sutS('lcm', sd), tq = st.sut.filter(z => z.k === 'td' && z.a.s === sd).pop(), f = tq ? tq.f ?? (tq.cep ? .85 : .5) : .5, as = (sd === 'L' ? 1 : -1) * (sL - sR) / 2 * (1 - .75 * id), sS = sd === 'L' ? sL : sR;
    /* sefalik yerleşim kaudal kenarı öne çevirir, kaudal yerleşim içe çöktürür */
    D.tip[sd] = { d: [D.dd[0] + as * .8, D.dd[1] + as * .4], sharp: .1 + td * .85 * (tq && tq.cep ? .85 : 1), gap: -1.7 * id - .25 * mc, conv: (.35 + max(0, bulb) * .3) * (1 - .9 * lc) * (1 - .08 * clamp(sS, 0, 5)), med: -.35 * mc, td, lc, steal: sS, tw: interp(f, [0, .28, .7, .9], [-.24, 0, 0, .24]) * td, cau: td * interp(f, [0, .28], [1, 0]), cep: !!(tq && tq.cep), sx: D.sx, dim: st.sut.filter(z => (z.k === 'td' || z.k === 'lcm') && z.a.s === sd).flatMap(z => [z.a, z.b].map(a => [a.u, a.v, .24 * z.t])) }; D.curves[sd] = RS.llcCurve(B, sd === 'L' ? 1 : -1, D.tip[sd]); }
  const ax = c => c.pos[clamp(round((c.apex - .27) / 49.5 * 98), 0, 98)], cL = ax(D.curves.L), cR = ax(D.curves.R); D.domeD = hypot(cL[1] - cR[1], cL[2] - cR[2]); D.arc = { L: RS.domArc(D.curves.L), R: RS.domArc(D.curves.R) }; D.div = RS.domDiv(D.curves); D.dome = v.mix(cL, cR, .5); D.idw = cL[0] - cR[0]; D.beds = RS.beds(B, B.sept0, { dome: D.dome, Zn: D.Zn, dv: D.dv, sx: D.sx });
  /* cilt */
  const L = D.L = { dv: D.dv, dev: D.dv && { d: D.dv.d - B.dev.d, c: D.dv.c - B.dev.c }, tip: [0, 0, D.dd[1]], rot: D.rot.all, bony: [0, 0], btl: [0, 0], bmi: [null, null], mid: [0, 0], pinch: [0, 0], rim: [0, 0], bulb: 0, define: 0, supra: 0 }; const T = D.tip, av = (T.L.td + T.R.td) / 2, lcv = (T.L.lc + T.R.lc) / 2, trim = clamp(1 - (D.llcW.L + D.llcW.R) / 2 / 10.4);
  L.tip[0] = (sL - sR) * .12 * (1 - .75 * id); L.tip[2] += av * .7 + id * .35; L.bulb = -(trim * 1.3 + av * .75 + id * .7 + lcv * .45); L.define = av * .45 + id * .2; const on = [];
  for (const g of placed) { const r = rol(g), bed = D.beds[g.place.bed]; if (r === 'shield') { const p = RS.pose(bed, g.place); let ld = -9; for (const q of g.r.o) { const X = v.add(p.O, v.add(v.mul(p.U, q[0]), v.mul(p.W, q[1]))); ld = max(ld, (X[1] - D.dome[1]) * .3 + (X[2] - D.dome[2]) * .95); } D.shield = { g, lead: ld, f: nS(g) }; L.tip[2] += clamp(ld * .8 + g.th * .4, 0, 4); L.define += .55; } if (r === 'cap') { D.cap = { g, f: nS(g) }; L.tip[2] += g.th * .75; L.rot += RS.degOf(g.th * .3); L.define += .3; } if (r === 'onlay') { const z = RS.graftZY(D, g); const ys = z.o.map(p => p[1]); on.push([min(...ys), max(...ys), g.th]); } }
  /* kalın cilt tip ayrıntısını örter, ince cilt gösterir */ L.define *= [1.2, 1, .7][RS.cilt(B.cs)]; L.facet = clamp(-L.bulb, 0, 3) * [.52, .44, .32][RS.cilt(B.cs)];
  /* septum yan duvardan yüksekken cilt septuma, alçakken yan duvar kenarlarına yaslanır */
  const sunk = y => { const e = D.ex(y); if (e < .01) return 0; const p = clamp(D.Zn(y) - (RS.wallTop(D, 'L', y) + RS.wallTop(D, 'R', y)) / 2, 0, e); return .8 * p + .4 * (e - p); };
  /* cilt iskelet basamağının üstünden köprü kurar; 3-4 mm'den dar çentiği olduğu gibi göstermez */
  const RD = st.R.map((_, i) => { let a = 0, w = 0; for (let k = -6; k <= 6; k++) { const j = i + k; if (j < 0 || j >= NR) continue; const g = exp(-((k / 3.4) ** 2)); a += g * st.R[j]; w += g; } return a / w; }), RdAt = y => { const u = clamp((y - Y0) / DY, 0, NR - 1.001), i = u | 0; return lerp(RD[i], RD[i + 1], u - i); };
  L.dors = y => { let d = -.8 * RdAt(y) - (st.Rs ? sunk(y) : 0); for (const [a, b, t] of on) d += t * .85 * smooth(a - 2, a + 2, y) * smooth(b + 2, b - 2, y); return d; };
  /* nazolabial açı = ameliyat öncesi açı + rotasyon. Tip öne uzadıkça kolumella yatıklaşır ve açı az kapanır (mm başına 0,8 derece, modelin varsayımı);
     transdomal sütürün kendi rotasyonu anlamlı değildir (Jang 2007). Alan, bu açıyı verecek biçimde iki adımda ayarlanır. */
  { const n0 = B.nla0 = B.nla0 ?? RS.metrics(B, null).nla; L.rot += .6 * av - .8 * L.tip[2]; D.rot.nla = L.rot; for (let i = 0, g = n0 + L.rot; i < 2; i++) L.rot += g - RS.metrics(B, L).nla; }
  const mids = ['L', 'R']; mids.forEach((sd, i) => { const m = D.mob[sd] ? st.mv[sd] : 0; L.bony[i] = m * .74; if (D.mob[sd]) { L.btl[i] = ((st.tl || {})[sd] || 0) * .37; if (D.dbl[sd]) L.bmi[i] = ((st.mi || {})[sd] || [0, 0]).map(x => x * .4); } const sp = D.spr[sd], us = st.sut.some(q => (q.k === 'us' || q.k === 'gu') && (q.a.s === sd || q.b.s === sd)); D['mv' + sd] = us; D.coll = D.coll || {}; D.coll[sd] = st.sep[sd] && !us && !(sp && sp.ok && sp.fix); L.mid[i] = -.3 * max(0, D.low[sd]) + (sp ? sp.g.th * .6 : D.flp[sd] ? (us ? .48 : .25) * D.flp[sd].k : 0) - (D.coll[sd] ? 1.1 : 0); if (D.roof[sd] > 1) L.bony[i] -= .35 * min(2.4, D.roof[sd]); const w = D.llcW[sd], prot = placed.some(g => ['rim' + sd, 'lcs' + sd, 'bat' + sd].includes(g.place.bed)); D.prot = D.prot || {}; D.prot[sd] = prot; const weak = clamp((5.2 - w) / 3.5) * (prot ? .35 : 1); L.pinch[i] = 1.9 * weak; L.rim[i] = 1.5 * weak - (D.tip[sd].cep ? .4 * D.tip[sd].td : 0); L.pinch[i] += 1.1 * D.tip[sd].cau; });
  const asaDrop = RS.Rat(st, 10); if (D.hold < .3 && opened && !st.tut /* tipTarget: tip greftle tutuluyor sayılır */) L.supra = .35 + .1 * asaDrop; D.placed = placed; D.rol = rol; D.strutP = { dorsal: B.sept0.dorsal.map(p => [min(p[0], D.Zs(p[1]) - .3 - 1.7 * smooth(21, 25, p[1])), p[1]]), caudal: B.sept0.caudal }; D.strut = RS.strut(D.strutP, st.sept);
  D.pk = RS.pocket(D);
  D.sig = { bone: JSON.stringify([D.bone, st.mv, st.tl, st.mi, D.medLim, st.R, D.km]), sept: JSON.stringify([st.sept, st.R, st.Rs, D.dv, D.maxR > .05 && [22, 26, 30, 34].map(D.a)]), ulc: JSON.stringify([st.ulc, D.sepd, st.Rs, D.ulcOut, st.R, D.dv, D.flp, D.mob, st.mv, st.tl, st.mi, D.km]), llc: JSON.stringify([st.llc, D.tip]), graft: JSON.stringify([st.grafts, D.dome, st.R, D.dv]), skin: JSON.stringify([L, st.R, st.Rs, on, D.pk && [D.tip, D.placed.filter(g => ['strut', 'seg'].includes(rol(g))).map(g => [g.r, g.place, g.th])]]) };
  return D;
};

/* ---- Eğri septum: her adım sapmanın ne kadarını geri bırakır (modelin varsayımı) ----
   Dorsal C: iki ULC'nin ayrılması germe kuvvetini, orta kıkırdağın alınması hafızayı azaltır; konkav yüze dikilen spreader atel görevi görür.
   Kaudal kayma: krestten ayırma serbestleştirir, alt kenardaki fazlalık alınmadıkça septum bükülür, spinaya sütür orta hatta tutar. */
const septal = (B, st, D, nS) => {
  D.dv = null; D.sx = 0; D.trim = 0; if (!B.dev) return; const conc = B.dev.d > 0 ? 'R' : 'L', conv = conc === 'L' ? 'R' : 'L', sp = D.spr, fl = D.flp, good = sd => sp[sd] && sp[sd].ok && sp[sd].fix >= 2, half = sd => sp[sd] && sp[sd].fix >= 1;
  const A0 = RS.R.area(B.sept0.cart), lost = A0 - st.sept.reduce((s, r) => s + RS.R.area(r), 0) - st.R.reduce((s, r) => s + r, 0) * DY;
  D.conc = conc; const rel = (st.sep.L ? .125 : 0) + (st.sep.R ? .125 : 0), take = .2 * clamp(lost / 220), atel = good(conc) ? .43 : half(conc) ? .22 : fl[conc] && fl[conc].fix ? .2 : 0, eş = good(conv) ? (good(conc) ? .12 : .16) : half(conv) ? .08 : fl[conv] && fl[conv].fix ? .08 : 0;
  D.kd = clamp(1 - rel - take - atel - eş, .03, 1);
  D.trim = RS.baseGap(st.sept); D.ans = st.sut.filter(q => q.k === 'an').length; const fr = (st.rel || 0) >= .6, tt = smooth(1, 2.2, D.trim), seg = D.placed0.some(g => D.beds[g.place.bed].rol === 'seg' && nS(g) >= 2);
  D.kc = (!fr ? (D.ans ? .92 : 1) : D.ans ? lerp(.5, .05, tt) : lerp(.85, .45, tt)) * (seg ? .85 : 1);
  D.dv = { d: B.dev.d * D.kd, c: B.dev.c * D.kc }; D.sx = .6 * D.dv.c;
};

/* dom yayı: domun kendi kesit düzleminde, tepenin 0,55 mm altındaki genişlik. Dom öne ya da arkaya gitse de değişmez (Rohrich: 4 mm üstü geniş) */
RS.domArc = c => { const m0 = clamp(round(c.apex / 49.5 * 98), 30, 78), O = c.pos[m0], w = c.wid[m0], fl = p => { const d = v.sub(p, O); return v.mad(d, w, -v.dot(d, w)); }, a = v.norm(fl(c.pos[m0 - 11])), b = v.norm(fl(c.pos[m0 + 11])), up = v.norm(v.mul(v.add(a, b), -1)), sd = v.norm(v.cross(w, up)), P = []; for (let i = m0 - 18; i < m0 + 18; i++) { const p = fl(c.pos[i]), q = fl(c.pos[i + 1]); for (let k = 0; k < 4; k++) { const r = v.mix(p, q, k / 4); P.push([v.dot(r, sd), v.dot(r, up)]); } } const top = max(...P.map(p => p[1])), X = P.filter(p => top - p[1] < .55).map(p => p[0]); return max(...X) - min(...X); };
/* orta krusların ayrışma açısı, bazal düzlemde */
RS.domDiv = C => { const d = k => { const c = C[k], a = c.pos[24], b = c.pos[43]; return v.norm(v.sub(b, a)); }; return acos(clamp(v.dot(d('L'), d('R')), -1, 1)) * 180 / PI; };

/* cilt ölçümleri: orta hat noktaları üzerinden */
RS.metrics = (B, L) => {
  /* orta hat noktaları dudaktan glabellaya, yüzey boyunca sıralıdır */
  const P = (B.midS = B.midS || B.mid.slice().sort((a, b) => B.V0[a * 3 + 1] - B.V0[b * 3 + 1])).map(i => { const p = [B.V[i * 3], B.V[i * 3 + 1], B.V[i * 3 + 2]]; return L ? v.add(p, RS.field([B.V0[i * 3], B.V0[i * 3 + 1], B.V0[i * 3 + 2]], L, [0, 0, 0])) : p; }), rg = (a, b) => P.filter(p => p[1] > a && p[1] < b && p[2] > 108 || (p[1] >= 32 && p[1] > a && p[1] < b && p[2] > 90)), best = (Q, f) => Q.reduce((a, b) => f(b) > f(a) ? b : a);
  const sel = best(rg(33, 52), p => -p[2]), tip = best(rg(-9, 12), p => p[2] + .25 * p[1]), sn = /* en derin noktanın çevresi ortalanır: yan yana düğümler eşit derinlikte olduğunda köşe sıçramaz */ (Q => { const z = min(...Q.map(p => p[2])); let o = [0, 0, 0], W = 0; for (const p of Q) { const w = exp(-(p[2] - z) / .12); o = v.mad(o, p, w); W += w; } return v.mul(o, 1 / W); })(rg(-17, -8.5)), ls = best(rg(-30, -20), p => p[2]), gl = best(rg(56, 78), p => p[2]); /* kolumella teğeti: subnazale-tip uzaklığının %21 ve %57'sindeki noktalar. Uzaklığa oranlı seçildiği için tip öne gidince aynı doku ölçülür; düğümler arasında ara değer alınır, yoksa açı küçük hareketlerde 2-3° sıçrar */ const cl = k => { const z = sn[2] + k * (tip[2] - sn[2]), n0 = P.findIndex(q => q[1] >= sn[1]), i = P.findIndex((q, n) => n > n0 && P[n - 1][2] <= z && q[2] > z); return i < 1 ? sn : v.mix(P[i - 1], P[i], (z - P[i - 1][2]) / (P[i][2] - P[i - 1][2])); }, c0 = cl(.21), c1 = cl(.57), nfD = best(rg(9, 30), p => -abs(p[1] - 15)), lineA = (a, b) => ({ x: b[2] - a[2], y: b[1] - a[1] }), dA = (p, q) => acos(clamp((p.x * q.x + p.y * q.y) / (hypot(p.x, p.y) * hypot(q.x, q.y)), -1, 1)) * 180 / PI;
  const ang = (a, o, b) => acos(clamp(v.dot(v.norm(v.sub(a, o)), v.norm(v.sub(b, o))), -1, 1)) * 180 / PI, alar = 103.2; const len = v.len(v.sub(sel, tip)), dl = v.norm(v.sub(tip, sel)), nd = [0, -dl[2], dl[1]]; if (nd[2] < 0) { nd[1] *= -1; nd[2] *= -1; } let hump = -9, dip = 9, hy = 0, hp = null; for (const p of rg(10, 36)) { const d = v.dot(v.sub(p, sel), nd); if (d > hump) { hump = d; hy = p[1]; hp = p; } if (p[1] < 28 && d < dip) dip = d; }
  /* orta hattan sapma: dorsum, tip ve kolumella boyunca en uzak nokta */ let dev = 0, dp = null; if (B.dev) for (const p of P) if (p[1] > -8 && p[1] < 32 && p[2] > 108 && abs(p[0]) > dev) { dev = abs(p[0]); dp = p; }
  const sup = best(rg(10, 14), p => p[2]); const supra = v.dot(v.sub(sup, sel), nd);
  return { nfa: ang(gl, sel, nfD), nla: dA(lineA(c0, c1), lineA(sn, ls)), goode: (tip[2] - alar) / len, proj: tip[2] - alar, len, hump, dip, hy, supra, dev, tip, sel, sn, prof: P.filter(p => p[1] > -30 && p[1] < 62 && p[2] > 90), /* çizim için ölçüm noktaları */ pt: { dp, mid: P, gl, nf: nfD, c0, c1, ls, hp, dz: rg(10, 40).sort((a, b) => b[1] - a[1]) } };
};
/* y=21 kemik taban cilt genişliği, orta hattan her yana: [sol, sağ] */
RS.sides = (B, L0) => [1, -1].map(sg => { const L = L0 && { ...L0, dev: null }; const x = 13.4 * sg, p = [x, 21, B.sk.at(x, 21)], a = x + RS.field(p, B.pre, [0, 0, 0])[0]; return abs(a + (L ? RS.field([a, 21, p[2]], L, [0, 0, 0])[0] : 0)); });
RS.width = (B, D, L) => { const s = RS.sides(B, L); return s[0] + s[1]; };
RS.ALAR = 37; /* yüz ağında alar taban genişliği, mm */

/* sütür sınıflandırması */
/* adı belirleyen anahtar: hemi-transdomal ve tip rotasyon sütürü ısırığın yerinden anlaşılır */
RS.sutKey = q => q.k === 'td' && q.cep ? 'htd' : q.k === 'cs' && (q.a && q.a.o === 'llc' ? q.a : q.b || {}).u > 15.5 ? 'rs' : q.k;
RS.SUT = { td: ['Transdomal', 'Dom açısını daraltır, projeksiyonu biraz artırır'], htd: ['Hemi-transdomal', 'Sefalik kenarda dom daralması, rim eversiyonu'], id: ['İnterdomal', 'Domları yaklaştırır, simetri ve tip gücü'], lcm: ['Lateral krural mattress', 'Lateral krus konveksitesini düzleştirir'], mc: ['Medial krural', 'Medial krusları birleştirir'], cs: ['Kolumella-septal', 'Medial krusları kaudal septuma asar, tip düşmesini önler'], rs: ['Tip rotasyon', 'Domların arkasını septal açıya asar, tipi sefaliğe döndürür'], dg: ['Dom-SEG', 'Domları septal extension grefte asar'], mg: ['Krus-strut', 'Medial krusları struta sabitler'], gs: ['Greft-septum', 'Grefti L-struta sabitler'], gu: ['ULC-spreader', 'ULC medial kenarını spreadera bağlar'], us: ['ULC-septum gerdirme', 'Orta çatıyı yeniden kurar'], an: ['Septum-spina', 'Kaudal septumu anterior nazal spinada tutar'], fix: ['Greft tespiti', 'Grefti yatağına sabitler'], x: ['Etkisiz sütür', 'Bu iki nokta yapısal bir etki oluşturmuyor'] };
/* bir tip sütürünün kapama sonrası tek başına katkısı: o sütür çıkarılınca açı ve projeksiyon ne kadar değişir */
RS.tipEff = (B, S, q) => { const o = { ...S, closed: true, pin: false }, m = s => RS.metrics(B, RS.derive(B, s).L), a = m(o), b = m({ ...o, sut: o.sut.filter(z => z.id !== q.id && !(q.k === 'dg' && z.k === 'dg')) }); return { nla: a.nla - b.nla, proj: a.proj - b.proj }; };
RS.classify = (st, D, a, b) => {
  const has = o => [a, b].find(q => q.o === o), g = has('graft'), G = g && st.grafts.find(q => q.id === g.id), rl = G && G.place && D.rol(G), other = a.o === 'graft' ? b : a;
  const thr = u => D.placed.filter(q => ['seg', 'strut'].includes(D.rol(q))).filter(q => { const z = RS.graftZY(D, q); const p = u; return RS.R.in1(z.o, p[0], p[1]) || RS.R.pathd(p, z.o.concat([z.o[0]])) < 1.8; }).map(q => q.id);
  if (a.o === 'llc' && b.o === 'llc') { const za = RS.zone(a.u), zb = RS.zone(b.u); if (a.s === b.s) { const lo = min(a.u, b.u), hi = max(a.u, b.u); /* laterale kaydırılmış transdomal (steal) de domu kurar */ if (lo < 26.6 && hi > 23 && lo > 15 && hi < 33.5 && hi + lo < 58.8 && hi - lo > 1) { const fr = q => { const [e0, e1] = RS.llcEdge(st.llc[q.s], q.u); return clamp((q.v - e0) / max(.5, e1 - e0)); }, f = (fr(a) + fr(b)) / 2; return { k: 'td', f, cep: f > .7 }; } if (lo > 25 && hi - lo > 2) return { k: 'lcm' }; return { k: 'x' }; } const p3 = q => { const c = D.curves[q.s], i = clamp(round(q.u / 49.5 * 98), 0, 98); return c.pos[i]; }, m = v.mix(p3(a), p3(b), .5), t = thr([m[2], m[1]]); if (za === 'lat' || zb === 'lat') return { k: 'x' }; if (za === 'med' && zb === 'med') return { k: 'mc', thr: t }; return { k: 'id', thr: t }; }
  if (has('ans')) { const q = has('sept'); return q && q.u > 98 && q.v < -3 ? { k: 'an' } : { k: 'x' }; }
  if (g && rl) { if (other.o === 'graft') { if (['seg', 'spreader'].includes(rl)) return { k: 'gs' }; return { k: 'fix' }; } if (other.o === 'sept') return { k: ['seg', 'spreader', 'strut'].includes(rl) ? 'gs' : 'fix' }; if (other.o === 'llc') return { k: rl === 'seg' ? 'dg' : rl === 'strut' ? 'mg' : 'fix' }; if (other.o === 'ulc') return { k: rl === 'spreader' ? 'gu' : 'fix' }; }
  if (has('ulc')) { if (a.o === 'ulc' && b.o === 'ulc' && a.s === b.s) return { k: 'x' }; if (a.o === 'ulc' && b.o === 'ulc' || has('sept')) return { k: 'us' }; }
  if (has('llc') && has('sept')) return { k: 'cs' }; return { k: 'x' };
};

/* sonuç denetimi. Başlıklar (b) her dilde Türkçe kaynak metindir: puanlama ve görevler onlara bakar, ekrana yazılırken dil.js çevirir */
RS.checks = (B, st, D) => {
  const C = [], add = (ok, b, t) => C.push({ ok, b, t }), f1 = x => x.toFixed(1).replace('.', _t.c), any = st.sept.reduce((s, r) => s + RS.R.area(r), 0) < RS.R.area(B.sept0.cart) - 40, S = D.strut;
  if (any) { const m = min(S.dorsal.w, S.caudal.w); add(m >= 10 ? 1 : m >= 8 ? .5 : 0, 'L-strut', m < 1 ? _t('L-strut devamlılığı bozuldu: eyer burun ve tip çökmesi riski. Rekonstrüksiyon gerekir.') : _t`Dorsal ${f1(S.dorsal.w)} mm, kaudal ${f1(S.caudal.w)} mm. ` + (m >= 10 ? _t('En az 10 mm korunmuş.') : _t('Önerilen 10 mm altında; direnç genişlikle birlikte düşer.'))); }
  if (any && st.sharp > 58) add(.5, 'Kesinin iç köşesi', _t('Köşeli dönüş var; iç köşenin kavisli bırakılması keystone ve kaudal strut üzerindeki stresi azaltır.'));
  for (const sd of ['L', 'R']) { const y = sd === 'L' ? 'sol' : 'sağ', lat = st.ost.filter(o => o.sd === sd && o.grup === 'lat' && o.type !== 'inter' && o.p > .9)[0]; if (lat) { const s0 = lat.pts[0], e = lat.pts[lat.pts.length - 1]; if (s0[1] < 5) add(1, 'Webster üçgeni, ' + y, _t('Hat alçak başladı. Üçgeni korumakla arasında solunum farkı gösterilmedi; valvi daraltan, alt ucun fazla mediale alınmasıdır.')); else add(1, 'Webster üçgeni, ' + y, _t('Osteotomi yüksek başladı, üçgen korunuyor.')); if (e[1] > 36.5) add(0, 'Rocker riski, ' + y, _t('Hat interkantal seviyenin belirgin üstünde bitiyor; kalın frontal kemikte rocker deformitesi oluşabilir.')); } }
  const med = st.ost.filter(o => o.grup === 'med' && o.p > .9 && o.pts.some(p => p[1] > 36.5)); if (med.length) add(0, 'Medial osteotomi seviyesi', _t('Medial kesi interkantal hattı aşıyor; rocker deformitesi riski.'));
  if (st.Rs) { const q = RS.sepAn(B, st, D); if (q.ex > .1) add(q.lo.d > -.7 ? 1 : q.lo.d > -1.4 ? .5 : 0, 'Septum sırtı', q.lo.d > -.7 ? _t`Yan duvarlarla aynı düzeyde; en çok ${f1(q.ex)} mm tıraşlandı.` : _t`Septum ${RS.DYER(q.lo.y)} düzeyinde yan duvarlardan ${f1(-q.lo.d)} mm alçak. Orta hatta oluk ve semer görünümü riski; spreader greft ya da onlay ile doldurun.`); }
  const rf = max(D.roof.L, D.roof.R); if (D.maxR > .3) { add(rf < .6 ? 1 : rf < 1.4 ? .5 : 0, 'Açık çatı', rf < .6 ? _t('Kapandı.') : _t`Kemik kenarlarla septum arasında ${f1(rf)} mm açıklık var. Osteotomi ve infraktür ile kapatın.`); }
  if (st.sep.L || st.sep.R) { const c = D.coll.L || D.coll.R; add(c ? 0 : 1, 'Orta çatı', c ? _t('ULC septuma ya da spreadera bağlanmadı; inverted-V ve internal valv kollapsı riski.') : _t('ULC yeniden sabitlendi.')); }
  if (B.dev) { const a = abs(D.dv.d), b = abs(D.dv.c), w = max(a, b), yan = x => x > 0 ? 'sola' : 'sağa'; add(w < .9 ? 1 : w < 1.9 ? .5 : 0, 'Septum orta hatta', w < .9 ? _t`Dorsal ve kaudal septum düz; kalan sapma ${f1(w)} mm.` : [a >= .9 && _t`dorsal kenarda ${f1(a)} mm ${yan(D.dv.d)} sapma kaldı`, b >= .9 && _t`kaudal uç ${f1(b)} mm ${yan(D.dv.c)} kaymış duruyor`].filter(Boolean).join(', ').replace(/^./, c => c.toLocaleUpperCase(_t.l)) + '.' + (b >= .9 ? (st.rel || 0) < .6 ? _t(' Septumu maksiller krestten ayırın.') : D.trim < 1.2 ? _t(' Alt kenardan 2-3 mm şerit çıkarın.') : !D.ans ? _t(' Spinaya sütürle sabitleyin.') : '' : _t` Konkav (${D.conc === 'L' ? 'sol' : 'sağ'}) yüze spreader dikin.`)); if (D.trim > 4.4) add(D.trim > 6 ? 0 : .5, 'Kaudal septum yüksekliği', _t`Alt kenardan ${f1(D.trim)} mm alındı; septum spinaya oturmaz, tip desteği azalır. 2-3 mm yeter.`); }
  for (const sd of ['L', 'R']) if (D.flp[sd] && !D.flp[sd].fix) add(0, 'Spreader flep, ' + (sd === 'L' ? 'sol' : 'sağ'), _t('Katlanan kıkırdak dikilmedi; açılır ve orta çatı daralır.'));
  for (const sd of ['L', 'R']) if (D.llcW[sd] < 9.4) { const w = D.llcW[sd]; add(w >= 5.8 ? 1 : w >= 4.6 ? .5 : 0, 'Lateral krus, ' + (sd === 'L' ? 'sol' : 'sağ'), _t`Kalan genişlik ${f1(w)} mm. ` + (w >= 8 ? _t('Yeterli; tip bulbözse 6 mm\'ye kadar trim yapılabilir.') : w >= 5.8 ? _t('Yaklaşık 6 mm hedefi karşılanıyor.') : _t('Eksternal valv zayıflığı ve alar retraksiyon riski.') + (D.prot[sd] ? _t(' Destek grefti konmuş.') : ''))); }
  if (st.skin.flap > .1 || st.closed) add(D.hold >= .9 ? 1 : D.hold >= .5 ? .5 : 0, 'Tip desteği', D.segOK ? _t('SEG septuma ve domlara sabit; tip pozisyonu korunuyor.') : D.sup.seg ? _t`SEG tespiti eksik: septuma ${D.sup.seg.f}/2, domlara ${D.sup.seg.dg}/1 sütür` + (!D.sup.seg.c && D.sup.seg.ov <= 45 ? _t`; septumla örtüşme ${round(D.sup.seg.ov)} mm² (en az ~45)` : '') + '.' : D.strOK ? _t('Kolumellar strut ile kısmi destek; uzun dönemde SEG kadar stabil değildir.') : D.sup.cs ? _t('Yalnızca kolumella-septal sütür.') : _t('Yapısal destek yok; kapamada tip ~1 mm düşer.'));
  for (const g of D.placed) if (!D.nS(g)) add(0, 'Sabitlenmemiş greft', _t`${D.beds[g.place.bed].ad}: sütür yok, migrasyon riski.`);
  if (D.shield && D.shield.lead > 3) add(.5, 'Shield', _t('Ön kenar domların 3 mm\'den fazla üstünde; arkasına destek (buttress) ve kamuflaj gerekir.'));
  if (D.domeD > .9) add(D.domeD > 2 ? 0 : .5, 'Dom simetrisi', _t`Domlar arasında ${f1(D.domeD)} mm konum farkı var. Transdomal sütürleri iki yanda aynı noktalara koyun; interdomal sütür kalan farkı azaltır.`);
  for (const sd of ['L', 'R']) { const q = D.tip[sd], y = sd === 'L' ? 'sol' : 'sağ', s = st.sut.filter(z => z.k === 'td' && z.a.s === sd).pop(); if (!s) continue; if (q.cau > .25) add(.5, 'Transdomal yerleşimi, ' + y, _t('Isırıklar kaudal kenarda; lateral krusun kaudal kenarı içe döner ve alar rim çöker. Sütürü sefalik yarıya alın.')); if (s.t > .92) add(.5, 'Transdomal gerginlik, ' + y, _t('Çok sıkı bağlandı; dom keskinleşir, ince ciltte sıkışmış (pinched) tip görünür.')); }
  if (D.steal.m > 5) add(.5, 'Lateral krural steal', _t`Dom ${f1(D.steal.m)} mm laterale alındı; lateral krus kısalır, aşırı rotasyon riski.`);
  /* kolumella-septal ve tip rotasyon sütürü */
  if (!D.segOK) for (const q of st.sut.filter(z => z.k === 'cs')) { const z = RS.csAn(B, q), n = RS.SUT[RS.sutKey(q)][0] + ' sütürü'; if (z.deg > 14) add(.5, n, _t`Krusu septumda ${f1(z.adv)} mm yukarı çekiyor, yaklaşık ${round(z.deg)}° rotasyon: aşırı rotasyon ve kolumella retraksiyonu riski. Septum ısırığını aşağı alın.`); else if (z.adv < -1) add(.5, n, _t`Septum ısırığı krusun ${f1(-z.adv)} mm altında kaldı; tipi kaudale çeker. Isırığı septal açıya doğru yukarı alın.`); }
  if (D.idw < 4) add(.5, 'İnterdomal mesafe', _t`${f1(D.idw)} mm: tip sıkışmış (pinched) görünebilir.`);
  return C;
};
}
