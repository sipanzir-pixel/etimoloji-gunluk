/* "Nasıl yapılır": bulunulan aşamadaki sıradaki hareketi belirler. Gösterim hiçbir şeyi değiştirmez.
   Dönen: { id: alet, v: bakış, t: açıklama, P: noktalar ya da () => noktalar, taps: dokunma, cur: yalnız imleç } */
{
const { max, min, abs, hypot } = Math, SG = { L: 1, R: -1 }, CAP = { L: 'sol', R: 'sağ' };
RS.demo = (A, K) => {
  const { chain, D, B, M, S, st, ui, R, v } = K, i = ui.stage, open = st.skin.flap > .3, cam = S.cam, e = cam.matrixWorld.elements, up = () => [cam.matrixWorld.elements[4], cam.matrixWorld.elements[5], cam.matrixWorld.elements[6]], px = () => 2 * S.rig.d * Math.tan(cam.fov * Math.PI / 360) / max(1, S.r.domElement.clientHeight), BD = (x, y) => [S.BD.x + x, S.BD.y + y, S.BD.z + 1.7], need = { t: _t('Önce flebi kaldırın: İnsizyon ve flep aşamasına dönün ya da paneldeki düğmeyi kullanın.') };
  const anc = a => { const q = M.anchor(a, D, st); return q && q.p; }, sel = st.grafts.find(g => g.id === ui.sel && !g.gone);
  /* dikiş gösterimi: iki nokta ekranda gerçekten istenen dokulara, parmak payı kalacak biçimde değmeli. Önce eldeki açı, sonra hazır bakışlar denenir.
     L1 ve L2 aday yerlerdir; her birinin iki yüzü ve kenarı denenir */
  const reach = (L1, L2, want, views) => { const cv = S.r.domElement, r = cv.getBoundingClientRect(), at = (x, y) => { const h = A.kit.stitchAt({ clientX: x + r.left, clientY: y + r.top }); return h && h.a ? h : null; }, same = (h, a) => h && h.a.o === a.o && (a.o !== 'graft' || h.a.id === a.id) && (!a.s || h.a.s === a.s);
    const pts = L => L.flatMap(a => { const p = anc({ ...a, f: false }), q = p && anc({ ...a, f: true }); return p ? [v.mix(p, q, .5), p, q].map(p => ({ a, p })) : []; }), see = ({ a, p }) => { const s = A.scr(p); if (s[0] < 16 || s[1] < 52 || s[0] > cv.clientWidth - 16 || s[1] > cv.clientHeight - 62) return null; const h = at(...s); if (!same(h, a)) return null; h.w = [6, 4, 2.5].find(d => [[d, 0], [-d, 0], [0, d], [0, -d]].every(([x, y]) => same(at(s[0] + x, s[1] + y), a))) || 0; return h.w ? h : null; };
    /* yeterince geniş n yer bulununca arama biter */
    const big = cv.clientWidth < 700 ? 4 : 6, pick = (L, n) => { const o = []; let k = 0; for (const c of L.slice(0, 48)) { const h = see(c); if (h) { o.push(h); if (h.w >= big && ++k >= n) break; } } return o.sort((x, y) => y.w - x.w).slice(0, 4); }, G1 = pts(L1), G2 = pts(L2); let m = null;
    for (const w of ['', ...views]) { if (w) { if (w === w0 && !cu) continue; A.go(w, 0); } for (const x of pick(G1, 2)) { const near = G2.map(c => ({ ...c, d: v.len(v.sub(c.p, x.p)) })).filter(c => c.d > 1.4 && c.d < 20).sort((p, q) => p.d - q.d + (p.a.o === 'graft' ? 99 : 0) - (q.a.o === 'graft' ? 99 : 0)); for (const y of pick(near, 2)) { const k = min(x.w, y.w); if ((!m || k > m.k) && v.len(v.sub(x.p, y.p)) > 1.2 && want.includes(RS.classify(st, D, x.a, y.a).k)) m = { k, w, P: [x.p, y.p] }; } if (m && m.k >= big) break; }
      if (m && m.k >= (w ? big : 4)) return m.P; }
    if (m) { A.go(m.w || w0, 0); return m.P; } A.go(w0, 0); return null; }, w0 = ui.view, cu = ui.cu;
  if (i === 1) {
    if (!st.skin.done) return { id: 'blade15', v: 'bazal', t: _t('Mor hattı baştan sona izleyin: alar kanattan nostril apeksine, medial krus kenarından kolumellaya, ters V, sonra öbür yanda aynı yay.'), P: chain.filter((_, k) => k % 3 === 0 || k === chain.length - 1).map(c => v.mad(c.p, c.n, .3)) };
    if (st.skin.flap < .8) return { id: 'scissors', v: 'bazal', t: _t('Burun ucundan tutup ekranda yukarı doğru sürükleyin; flep kalkar.'), P: () => { const p = [0, -3.5, 128.5]; return [p, v.mad(p, up(), 190 * px())]; } };
    return null;
  }
  if (ui.sd && open) return A.sd.demo(); if (ui.tr && open) return A.tr.demo();
  if (ui.pen && open) { const f = (o, s, u, w) => v.mad(...(q => [q.p, q.n, .2])(M.anchor({ o, s, u, v: w }, D, st))); return i === 7 ? { id: 'needle', v: 'tip', t: _t('Girişten basıp çıkışa kadar çizin. Delikler uygunsa "Dikişi at" düğmesine basın.'), P: [20, 21.5, 23, 24.5, 26.4].map(u => f('llc', 'L', u, 1.2)) } : { id: 'needle', v: 'dorsum', t: _t('Bir kenardan basıp karşı kenara kadar çizin. Delikler uygunsa "Dikişi at" düğmesine basın.'), P: [f('ulc', 'L', 2.6, 14), f('ulc', 'R', -2.6, 14)] }; }
  if (i === 2) {
    if (!open) return need; const sd = ['L', 'R'].find(k => !st.sep[k]);
    if (sd) { const f = M.top(M.ulcMap(sd, D), .45), P = []; /* ULC'nin kaudal ucu y = 8'de başlar; ilk nokta dokuya değmeli */ for (let y = 8.6; y <= 20.6; y += 1) P.push(f(SG[sd] * 1.1, y)); return { id: 'blade11', v: 'dorsum', t: _t`Orta hattın hemen ${CAP[sd]} yanından, supratipten rinion yönüne tek uzun hareketle kesin. ULC septumdan ayrılır.`, P }; }
    if (max(...st.plan) < .05) return { id: 'blade15', v: 'dyan', cur: 1, t: _t('Mor noktalardan birini tutup arkaya sürükleyin; yeni dorsum çizgisi oluşur.'), P: () => { const h = K.prep().find(q => q.i === 2); return h && [h.q, [h.q[0], h.q[1] + .4, h.q[2] - 3.2]]; } };
    const left = (a, b, t = .3) => st.R.some((r, k) => { const y = RS.Ry(k); return y > a && y < b && RS.planR(st, y) > r + t; });
    if (left(8.5, 20.5)) return { id: 'blade15', v: 'dyan', t: _t('Yeni çizgi üzerinden, supratipten rinion yönüne kesin; öndeki kıkırdak çıkar.'), P: () => { const P = []; for (let y = 6.5; y <= 21.5; y += 1) P.push([2.6, y, B.Zd(y) - RS.planR(st, y)]); return P; } };
    if (left(21, 44)) return { id: 'rubin', v: 'dyan', hit: 1, taps: 1, t: _t('Dorsum üzerine art arda dokunun; her vuruşta Rubin osteotom ilerler, hump üstünde ayrılır ve son vuruşta çıkar. Boşluk tuşu da vurur.'), P: () => { const p = [1.6, 27, D.Zn(27) + .4]; return [p, p, p, p]; } };
    if (!left(21, 44, .15)) return { t: _t('Dorsum planlanan çizgiye oturdu. Kenarda pürüz varsa raspayla bir iki geçiş yeter. Sırada septum grefti var.') };
    return { id: 'rasp', v: 'dyan', t: _t('Kemik dorsum üzerinde ileri geri sürükleyin; her geçiş ince bir tabaka alır.'), P: () => [25, 36, 25, 36, 25].map(y => [1.6, y, D.Zn(y) + .2]) };
  }
  if (i === 3) {
    if (!open) return need; const sx = ui.view === 'sagittal' ? A.sx() : 1, mid = (z, y) => [1.7 * sx, y, z];
    if (K.exposure() < .6) { if (A.mz.why()) return { t: A.mz.why() + _t(' Paneldeki düğmeyi kullanın.') }; const s = K.exposure(0) < .6 ? 0 : 1; if (!ui.mz || ui.mz.s !== s) A.go('ust', 0, s ? 'R' : 'L'); return A.mz.demo(); }
    const free = st.sept.filter(r => !A.strutPiece(r)).sort((a, b) => R.area(b) - R.area(a))[0];
    if (free) { const o = R.obb(free).c; return { id: 'forceps', v: 'sagittal', taps: 1, t: _t('Serbest kıkırdağa bir kez dokunun; greft masasına gider.'), P: [mid(...o), mid(...o)] }; }
    if (B.dev) { const on = (z, y, a = 1.3) => [sx * (a + max(0, sx * RS.devAt(D.dv, z, y))), y, z];
      if (!K.freed()) return { id: 'freer', v: 'sagittal', t: _t('Freer ucunu septumun alt kenarında, mor hat boyunca önden arkaya sürükleyin; kıkırdak maksiller krestten ve spinadan ayrılır.'), P: K.CR.filter((_, k) => k % 3 === 0).map(q => on(...q)) };
      if (D.trim < 1.2) return { id: 'blade15', v: 'sagittal', t: _t('Alt kenarın 2-3 mm üstünden, kaudal kenardan arkaya doğru kesin. Ayrılan şeridi sonra pensetle alın.'), P: R.resample(K.trimP(), 1.2).map(q => on(...q)) };
      if (!D.ans) { const q = K.sePt(); return { id: 'needle', v: 'sagittal', taps: 1, t: _t('Kaudal septumun alt köşesinden girin, anterior nazal spinadan çıkın. Septum orta hatta sabitlenir.'), P: [on(q.u, q.v), [1.3 * sx, RS.ANS[1], RS.ANS[2]]] }; } }
    if (!st.grafts.some(g => g.src === 'septum' && R.area(g.r) > 90)) return { id: 'blade15', v: 'sagittal', t: _t('Rehber hattı izleyerek tek parça kesin. Hattın iki ucu septumun kenarına ulaşmalı, yoksa parça bağlı kalır.'), P: () => { const P = K.guideP(ui.guide || 12); return P && P.filter((_, k) => k % 3 === 0 || k === P.length - 1); } };
    return { id: 'forceps', t: _t('Greft alındı. Sırada greft masası var.') };
  }
  if (i === 4) {
    const L = st.grafts.filter(g => !g.place && !g.gone).sort((a, b) => R.area(b.r) - R.area(a.r)), g = L.find(q => !q.tpl) || L[0]; if (!g) return { t: _t('Masada kıkırdak yok. Önce Septum grefti aşamasında greft alın.') };
    if (ui.tplOn) return { id: 'forceps', v: 'masa', cur: 1, t: _t('Mor şablonu kıkırdağın üzerine sürükleyin. Kenarı mor kalınca paneldeki "kes" düğmesine basın.'), P: [BD(ui.tpl.x + (hypot(ui.tpl.x - g.b.x, ui.tpl.y - g.b.y) < 4 ? 16 : 0), ui.tpl.y), BD(g.b.x, g.b.y)] };
    const b = R.bbox(R.xform(g.r, g.b.rot, g.b.x, g.b.y)), x = b[0] + (b[2] - b[0]) * .4; return { id: 'blade11', v: 'masa', t: _t('Parçayı bir kenarından öbür kenarına kadar boydan boya kesin. Ölçülü greft için panelden şablon seçin.'), P: [BD(x, b[3] + 2), BD(x + .4, (b[1] + b[3]) / 2), BD(x, b[1] - 2)] };
  }
  if (i === 5) {
    if (!open) return need; const top = sd => M.top(M.boneMap(sd, D, 0), .5), cur = K.curOst();
    if (ui.freeOn) { const sd = ui.side === 'R' ? 'R' : 'L', f = top(sd); return { id: ui.tech === 'perf' ? 'ost2' : ui.tech === 'piezo' ? 'piezo' : 'ost4', t: _t('Hattı kemik üzerinde, aşağıdan yukarıya sürükleyerek çizin.'), P: R.resample(R.spline(RS.OST.hlh.pts, 8), 2).map(p => f(p[0] * SG[sd], p[1])) }; }
    if (cur) { const p = R.at(R.spline(cur.pts, 10), R.len(R.spline(cur.pts, 10)) * cur.p + .2), q = top(cur.sd)(p[0] * SG[cur.sd], p[1]); return cur.tech === 'piezo' ? { id: 'piezo', t: _t('Kemiğe basılı tutun; kesi hat boyunca ilerler.'), taps: 1, P: [q, q, q] } : { id: 'mallet', hit: 1, taps: 1, t: _t('Kemiğe art arda dokunun; her vuruşta osteotom mor hat boyunca ilerler. Boşluk tuşu da vurur.'), P: [q, q, q, q] }; }
    if (!st.ost.some(o => o.p >= 1)) return { t: _t('Panelde taraf, teknik ve osteotomi tipini seçip "Hattı kemiğe yerleştir" düğmesine basın. Sonra mor noktaları sürükleyip tokmakla ilerleyin.') };
    const sd = ui.side === 'R' ? 'R' : 'L', f = top(sd); const y = D.maxR > .3 ? 30 : 20; return { id: 'hand', cur: 1, v: 'dorsum', t: _t('Parmağı kemiğin üst ucuna koyup orta hatta doğru itin. Bastığınız uç daha çok gelir; çatı kapanırken taban daha az daralır.'), P: [f((y > 25 ? 8 : 10.5) * SG[sd], y), f((y > 25 ? 4.5 : 6.5) * SG[sd], y)] };
  }
  if (i === 6) {
    if (!open) return need; const fo = ['L', 'R'].find(s => D.flp[s] && !D.flp[s].fix); if (fo) { const y = 14; return { id: 'needle', v: 'dorsum', taps: 1, t: _t('Katlanan ULC kenarına, sonra septumun sırtına dokunun; flep septuma dikilir.'), P: reach([14, 12, 16, 18, 10].map(y => ({ o: 'ulc', s: fo, u: SG[fo] * .9, v: y })), [14, 12, 16, 10, 18].flatMap(y => [.1, .6, 1.8].map(k => ({ o: 'sept', u: D.Zn(y) - k, v: y, s: 0 }))), ['us'], ['dorsum', 'oblik']) || [anc({ o: 'ulc', s: fo, u: SG[fo] * .9, v: y }), anc({ o: 'sept', u: D.Zn(y) - .6, v: y, s: 0 })] }; }
    if (!sel) return { t: _t('Panelde bir greft seçin, sonra yatağını belirleyin.') }; if (!sel.place) return { t: _t('Panelden yatak seçin; greft oraya yerleşir. Sonra pensetle konumlandırın.') };
    const bed = D.beds[sel.place.bed], bb = R.bbox(sel.r), L = bb[2] - bb[0], W = bb[3] - bb[1], a = { o: 'graft', id: sel.id, u: L * .12, v: 0 }, sd = bed.s < 0 ? 'R' : 'L', p = anc(a);
    if (!D.nS(sel)) { const G = [0, .3, -.3, .49, -.49].flatMap(w => [.12, .3, -.1, -.3, .42, -.42].map(u => ({ o: 'graft', id: sel.id, u: bb[0] + L / 2 + L * u, v: bb[1] + W / 2 + W * w }))), sep = [14, 11, 8, 17, 4, 1, -2, -5].flatMap(y => [.1, .8, 2.5, 5].map(k => ({ o: 'sept', u: min(D.Zn(max(y, 5)), y < 5 ? 109 + y * .5 : 200) - k, v: y, s: 0 }))), krus = (S, U) => S.flatMap(s => U.flatMap(u => [0, 1.5, -1.5].map(w => ({ o: 'llc', s, u, v: w })))), other = { spreader: () => [...sep, ...[12, 15, 9, 18].flatMap(y => [1.2, 2.4, 3.6].map(u => ({ o: 'ulc', s: sd, u: SG[sd] * u, v: y })))], onlay: () => [14, 17, 11, 20].flatMap(y => ['L', 'R'].flatMap(s => [3, 4.5, 6].map(u => ({ o: 'ulc', s, u: SG[s] * u, v: y })))), strut: () => krus(['L', 'R'], [12, 9, 15, 6]), shield: () => krus(['L', 'R'], [22.5, 20, 17, 14, 25]), cap: () => krus(['L', 'R'], [23.5, 21, 26, 18, 28]), seg: () => [...sep, ...G] }[bed.rol] || (() => krus([sd], [32, 28, 36, 40, 24, 44])), want = { spreader: ['gs', 'gu'], strut: ['mg', 'gs'], seg: ['gs'] }[bed.rol] || ['fix'], far = reach(G, other(), want, bed.rol === 'spreader' || bed.rol === 'onlay' ? ['dorsum', 'oblik', 'ost'] : bed.rol === 'seg' ? ['oblik', 'tip', 'sagittal', 'dorsum'] : ['tip', 'oblik', 'bazal', 'dorsum']), two = { spreader: () => anc({ o: 'ulc', s: sd, u: SG[sd] * 2.4, v: p[1] }), onlay: () => anc({ o: 'ulc', s: 'L', u: 3, v: 15 }), strut: () => anc({ o: 'llc', s: 'L', u: 12, v: 0 }), shield: () => anc({ o: 'llc', s: 'L', u: 22.5, v: 0 }), cap: () => anc({ o: 'llc', s: 'L', u: 23.5, v: 0 }), seg: () => anc({ o: 'graft', id: sel.id, u: -L * .36, v: 0 }) }[bed.rol] || (() => anc({ o: 'llc', s: sd, u: 32, v: 1 })); return { id: 'needle', taps: 1, t: bed.rol === 'seg' ? _t('Giriş için grefte, çıkış için septuma dokunun. Dönmemesi için en az iki sütür koyun.') : _t('Giriş için grefte, çıkış için komşu kıkırdağa dokunun. İkinci dokunuşta sütür bağlanır.'), P: far || [p, two()] }; }
    return { id: 'forceps', t: _t('Grefti pensetle tutup sürükleyin; yatağı içinde kayar. İnce ayar için paneldeki kaydırıcıları kullanın.'), P: [p, v.mad(p, bed.U, 4)] };
  }
  if (i === 7) {
    if (!open) return need; const strip = ['L', 'R'].find(k => st.llc[k].length > 1), has = (k, s) => st.sut.some(q => q.k === k && (!s || q.a.s === s)), llc = (s, u, w = 0) => anc({ o: 'llc', s, u, v: w });
    if (strip) { const r = st.llc[strip].slice().sort((a, b) => R.area(a) - R.area(b))[0], o = R.obb(r).c, p = llc(strip, ...o); return { id: 'forceps', taps: 1, t: _t('Ayrılan şeride dokunun; çıkar ve greft masasına gider.'), P: [p, p] }; }
    const wide = ['L', 'R'].find(k => D.llcW[k] > 9.2); if (wide) { const f = M.top(RS.llcMap(M.curves[wide]), .35), P = []; for (let q = 24; q < 47; q += 1) { const t = -RS.LLC.half(q) * .88 + 6; P.push(f(q, min(t, RS.LLC.half(q) * 1.12))); } return { id: 'blade15', v: 'tip', t: _t`Kaudalde 6 mm bırakarak ${CAP[wide]} lateral krusun sefalik kenarından şerit kesin.`, P }; }
    const s = ['L', 'R'].find(k => !has('td', k)); if (s) return { id: 'needle', v: 'tip', taps: 1, t: _t`Transdomal sütür: ${CAP[s]} domun bir yanından girin, öbür yanından çıkın.`, P: [llc(s, 20.6, .6), llc(s, 26.6, 1.1)] };
    if (!has('id')) return { id: 'needle', v: 'tip', taps: 1, t: _t('İnterdomal sütür: bir domdan girip karşı domdan çıkın.'), P: [llc('L', 19.4, .3), llc('R', 19.4, .3)] };
    if (!D.segOK) { const p = llc('L', 23.5); return { id: 'forceps', t: _t('Domu pensetle tutup taşıyın. Destek yoksa bırakınca geri yaylanır.'), P: [p, v.add(p, [0, 1.5, 3.5])] }; }
    return { t: _t('Tip sütürleri kondu. Paneldeki "Cildi örtüp bak" ile sonucu görün, gerekirse sütür gerginliğini değiştirin.') };
  }
  return null;
};
}
