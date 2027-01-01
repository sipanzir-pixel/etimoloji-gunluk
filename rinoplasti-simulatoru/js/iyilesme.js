/* Ameliyat sonrası: iyileşme süreci, geç sonuç ve ameliyat notu.
   Sayısal dayanaklar: 1. yılda projeksiyon ve rotasyon kaybı (Bellamy 2023), piezo ile daha az ödem ve ekimoz (Tsikopoulos 2020),
   kalın ciltte uzayan ödem (Ozucer 2016). Ödemin mm karşılığı ve desteksiz tipteki kayıp modelin varsayımıdır. */
{
const { min, max, abs, exp, round } = Math, { clamp, lerp, smooth } = RS;
const f1 = x => (abs(x) < .05 ? 0 : x).toFixed(1).replace('.', ','), CAP = { L: 'Sol', R: 'Sağ' }, SD = ['L', 'R'];
RS.HEAL = ['Masada', '1. gün', '1. hafta', '1. ay', '1. yıl'];
RS.CILT = [['ince', 'Çilli ve ince cilt: tip kıkırdakları seçiliyor. Küçük düzensizlikler ve greft kenarları belli olur; kenarları yuvarlatın.'], ['orta', 'Orta kalınlıkta cilt.'], ['kalın', 'Kalın ve yağlı cilt: gözenekler belirgin. Ödem uzun sürer, tip ayrıntısı geç ve az belirir; güçlü iskelet desteği gerekir.']];

/* tip desteğine göre 1. yıldaki kayıp: [projeksiyon oranı, rotasyon derecesi, metin] */
const hold = D => D.segOK ? [.002, 1.3, 'SEG'] : D.strOK ? [.047, 4.9, 'kolumellar strut'] : D.sup.cs ? [.06, 6, 'yalnız kolumella-septal sütür'] : [.09, 8, 'desteksiz'];
/* k: RS.HEAL sırası. Dönen L, cilt alanı RS.field için D.L yerine geçer */
RS.heal = (B, st, D, k) => {
  const sk = RS.cilt(B.cs), L0 = D.L, G = [0, 0, .06, .35, 1][k], big = [.85, 1, 1.25][sk], E = [0, 1, .78, .42, [.02, .05, .16][sk]][k] * big;
  /* osteotomi yükü: piezo yarıya yakın ekimoz yapar */
  const load = SD.map(sd => { const L = st.ost.filter(o => o.sd === sd && o.p > .9 && o.type !== 'gs'); return L.length ? clamp(.55 + .25 * L.length, 0, 1.15) * (L.every(o => o.tech === 'piezo') ? .55 : 1) : D.maxR > .3 ? .2 : .08; });
  const L = { ...L0, tip: L0.tip.slice(), bony: L0.bony.slice(), mid: L0.mid.slice(), pinch: L0.pinch.slice(), rim: L0.rim.slice() }, N = [], add = (ok, b, t) => N.push({ ok, b, t });
  L.tip[2] += .9 * E; L.bulb += 1.25 * E; L.define *= 1 - clamp(.9 * E); L.supra += .85 * E; L.bony = L.bony.map((x, i) => x - E * (.5 + 1.1 * load[i])); L.mid = L.mid.map(x => x + .8 * E);
  L.lid = load.map(x => x * [0, 2.3, .8, 0, 0][k]);
  const br = load.map(x => min(1.1, x * [0, 1.1, .78, 0, 0][k])), look = { br, age: k > 1 ? .62 : 0, red: [.12, .55, .3, .08, 0][k] };
  /* geç yapısal değişiklikler */
  const [pr, dg, hn] = hold(D), m0 = RS.metrics(B, L0); L.tip[2] -= G * pr * m0.proj; L.rot -= G * dg;
  const any = st.sept.reduce((s, r) => s + RS.R.area(r), 0) < RS.R.area(B.sept0.cart) - 40, w = any ? min(D.strut.dorsal.w, D.strut.caudal.w) : 99, sad = w < 1 ? 3.4 : clamp((8 - w) * .4, 0, 2.6), coll = SD.map(sd => D.coll[sd]), roof = max(D.roof.L, D.roof.R), weak = SD.map(sd => clamp((5.8 - D.llcW[sd]) / 3.5) * (D.prot[sd] ? .3 : 1)), loose = D.placed.filter(g => !D.nS(g));
  const d0 = L0.dors; L.dors = y => d0(y) + .55 * E * smooth(44, 30, y) - G * sad * exp(-(((y - 15) / 6.5) ** 2)); if (w < 1) L.tip[2] -= 1.6 * G;
  coll.forEach((c, i) => { if (c) L.mid[i] -= 1.3 * G; }); if (roof > .6) { L.roof = G * min(2.4, roof) * .42 * [1.25, 1, .7][sk]; L.bony = L.bony.map(x => x - .3 * G * min(2.4, roof)); }
  weak.forEach((x, i) => { L.rim[i] += 1.5 * x * G; L.pinch[i] += 1.1 * x * G; }); if (loose.some(g => ['shield', 'cap'].includes(D.rol(g)))) L.tip[0] += 1.1 * G;
  if (sk === 2) L.supra += G * (D.hold < .5 ? .9 : .25);
  /* açıklama */
  const pz = st.ost.some(o => o.tech === 'piezo' && o.p > .9), os = st.ost.some(o => o.p > .9);
  if (k === 1) { add(1, 'Atel ve bant', 'Dorsum üzerinde termoplastik atel, altında bant.'); add(1, 'Göz çevresi', !os ? 'Osteotomi yok; ödem ve morarma az.' : pz ? 'Ödem ve morarma var; piezo ile osteotoma göre daha az.' : 'Osteotomi tarafında kapak ödemi ve taze morarma.'); }
  if (k === 2) { add(1, 'Atel ve sütürler', 'Atel ve kolumella sütürleri alındı; kolumella skarı pembe.'); add(1, 'Morarma', os ? 'Sararıp soluyor.' : 'Belirgin morarma yok.'); add(1, 'Ödem', 'Burun olduğundan geniş, tip yuvarlak görünür. Sonuç henüz değerlendirilmez.'); }
  if (k === 3) { add(1, 'Ödem', sk === 2 ? 'Kalın ciltte supratip ve tip hâlâ dolgun. Bantlama kalın ciltte ödemi azaltır.' : 'Dorsum oturdu, tip ve supratipte ödem sürüyor.'); }
  /* septum: karşılıklı yırtık ve ölü boşluk */
  const yp = RS.tearPair(st), e = (st.pk || {}).e, cut = any, f0 = yp && f1(min(yp[0].d, yp[1].d));
  if (k === 1 && e === 't') add(.5, 'Burun tamponu', 'Ağızdan soluma, baş ağrısı ve uyku bozukluğu. Tampon bugün ya da yarın çekilir.');
  if (k === 1 && e === 's') add(1, 'Silikon splint', 'Yerinde; septum yaprakları bastırılmış. Bir hafta sonra alınacak.');
  if (k === 1 && cut && e === 'q') add(1, 'Septum', 'Transseptal sütür tutuyor; burun tamponsuz, hasta burnundan soluyor.');
  if (k === 1 && cut && (!e || e === 'n')) add(.5, 'Septum', 'Ölü boşluk kapatılmadı. Artan tıkanıklık ve ağrıda septal hematom aranır; bulunursa boşaltılır.');
  if (k === 2 && e === 's') add(1, 'Silikon splint', 'Alındı; mukoza bütün.');
  if (k === 2 && yp) add(0, 'Septum mukozası', 'Karşılıklı iki yırtık açık; kenarlarda kabuk ve kuruluk var.');
  if (k >= 3 && yp) add(0, 'Septal perforasyon', `Karşılıklı yırtıklar iyileşmedi; yaklaşık ${f0} mm açıklık kaldı. Kabuklanma, kanama ve ıslık sesi yapabilir.`);
  if (k >= 3) {
    const mm = pr * m0.proj; add(D.segOK ? 1 : D.hold >= .5 ? .5 : 0, 'Tip', k === 3 ? D.segOK ? 'SEG ile konum korunuyor.' : 'Destek zayıf; tip düşmeye başladı.' : `${hn[0].toLocaleUpperCase('tr') + hn.slice(1)}: ${mm < .1 ? 'projeksiyon korunuyor, yaklaşık' : `yaklaşık ${f1(mm)} mm projeksiyon ve`} ${f1(dg)}° rotasyon kaybı.` + (D.hold < .5 ? ' Desteksiz tip için değer modelin varsayımıdır.' : ''));
    if (coll[0] || coll[1]) add(0, 'Orta çatı', 'Ödem çekilince inverted-V belirdi: ULC yeniden bağlanmamıştı.');
    if (roof > .6) add(roof < 1.4 ? .5 : 0, 'Açık çatı', 'Kemik kenarları cilt altında iki çizgi olarak seçiliyor.');
    if (sad > .3) add(0, 'Dorsum', w < 1 ? 'L-strut devamlılığı yok: eyer burun gelişti, tip geriledi.' : 'Dar L-strut nedeniyle dorsumda çökme.');
    if (max(...weak) > .1) add(max(...weak) > .5 ? 0 : .5, 'Alar kenar', 'Zayıf lateral krus yukarı çekildi: alar retraksiyon ve sıkışma.');
    if (B.dev) { const a = max(abs(D.dv.d), abs(D.dv.c)); add(a < .9 ? 1 : a < 1.9 ? .5 : 0, 'Orta hat', a < .9 ? 'Septum orta hatta kaldı.' : 'Septumda kalan eğrilik, ödem çekilince burun sırtında daha belirgin.'); }
    if (loose.length) add(.5, 'Sabitlenmemiş greft', 'Greft yer değiştirdi; asimetri ya da kenar belirginliği olabilir.');
    if (k === 4 && sk === 0 && D.shield) add(.5, 'Shield', 'İnce ciltte greft kenarı seçilebilir; kamuflaj gerekir.');
    if (k === 4 && sk === 2) add(.5, 'Supratip', 'Kalın ciltte hafif dolgunluk kaldı.');
    if (k === 4 && !N.some(x => x.ok < 1)) add(1, 'Geç sonuç', 'Yapısal bir bozulma beklenmiyor.');
  }
  /* kolumella teğeti tip geri çekilince yanıltır; açı doğrudan rotasyon kaybından hesaplanır */
  const m = RS.metrics(B, L); m.nla = m0.nla - G * dg - 4.8 * E;
  return { k, L, look, notes: N, m0, m };
};

/* ================= ameliyat notu ================= */
RS.note = (B, st, D, pre, dims) => {
  const c = B.cs, low = s => s[0].toLocaleLowerCase('tr') + s.slice(1), P = [], m = RS.metrics(B, D.L), sup = D.sup, has = k => st.sut.some(q => q.k === k), sid = f => { const s = SD.filter(f); return s.length === 2 ? 'iki taraflı' : s.length ? CAP[s[0]].toLowerCase() : ''; };
  if (RS.packDone(st, 'v')) P.push('Her iki nazal kaviteye vazokonstriktörlü pamuk kondu, insizyondan önce çıkarıldı.');
  if (st.inf) P.push('Adrenalinli lokal anestezik infiltre edildi.');
  P.push('Transkolumellar ters V ve iki taraflı marjinal insizyonla açık yaklaşım. Flep supraperikondriyal ve subperiostal planda kaldırıldı.');
  if (st.sep.L || st.sep.R) P.push(`Üst lateral kıkırdaklar septumdan ayrıldı (${sid(s => st.sep[s])}).`);
  if (D.maxR > .2) P.push(`Komponent dorsal redüksiyon yapıldı, en çok ${f1(D.maxR)} mm.`);
  if (st.Rs) { const q = RS.sepAn(B, st, D); if (q.ex > .1) P.push(`Septum sırtı yan duvar düzeyine getirildi, en çok ${f1(q.ex)} mm ek azaltma.`); }
  if ((st.rel || 0) >= .6) P.push(`Kaudal septum maksiller krest ve anterior nazal spinadan ayrıldı${D.trim > 1.2 ? `; alt kenardan ${f1(D.trim)} mm şerit çıkarıldı` : ''}${D.ans ? '; spinaya sütürle orta hatta sabitlendi' : ''}.`);
  const A = st.sept.reduce((s, r) => s + RS.R.area(r), 0), A0 = RS.R.area(B.sept0.cart); if (A < A0 - 40) P.push(`Mukoperikondriyum eleve edilerek septal kıkırdak alındı (yaklaşık ${round((A0 - A) / 10) * 10} mm², dorsal redüksiyon dahil). Kalan L-strut: dorsal ${D.strut.dorsal.w >= 20 ? '20 mm üzeri' : f1(D.strut.dorsal.w) + ' mm'}, kaudal ${D.strut.caudal.w >= 20 ? '20 mm üzeri' : f1(D.strut.caudal.w) + ' mm'}.`);
  const tr = RS.tears(st); if (tr.length) P.push(`Elevasyonda mukoza yırtığı: ${tr.map(t => `${t.s ? 'sağda' : 'solda'} ${f1(t.d)} mm, ${(t.n || 0) >= RS.tearN(t) ? 'emilebilir sütürle onarıldı' : 'onarılmadı'}`).join('; ')}.`);
  if (RS.packDone(st, 's')) P.push('Septuma geçici hemostaz tamponu uygulandı, osteotomiden önce çıkarıldı.');
  const T = { cont: '4 mm osteotom, sürekli', perf: '2 mm osteotom, perforan', piezo: 'piezo' }, O = st.ost.filter(o => o.p >= 1 && o.type !== 'gs'), by = {}; for (const o of O) { const k = `${low(RS.OST[o.type].ad)} (${T[o.tech]})`; (by[k] = by[k] || new Set()).add(o.sd); } for (const k in by) P.push(`${by[k].size > 1 ? 'İki taraflı' : CAP[[...by[k]][0]]} ${k}.`);
  if (SD.some(s => D.bone[s].some(p => p.mob))) P.push(`İnfraktür ile yan duvarlar mobilize edildi (${SD.filter(s => D.mob[s]).map(s => { const k = RS.boneEnds(D, st, s); return `${CAP[s].toLowerCase()} üst uç ${f1(k.sup)}, alt uç ${f1(k.inf)} mm mediale`; }).join('; ')}).`);
  if (RS.packDone(st, 'o')) P.push('Osteotomi sonrası geçici tampon ve dıştan bası ile hemostaz sağlandı, tamponlar çıkarıldı.');
  for (const g of D.placed) P.push(`${g.tpl ? RS.TPL[g.tpl].ad : 'Kıkırdak greft'}, ${dims(g)}: ${low(D.beds[g.place.bed].ad)}; ${D.nS(g) ? D.nS(g) + ' sütürle sabitlendi' : 'sütür konmadı'}.`);
  const fl = sid(s => D.flp[s]); if (fl) P.push(`ULC'nin dorsum üstünde kalan medial kenarı içe katlanarak spreader flep oluşturuldu (${fl}).`);
  const us = sid(s => D['mv' + s]); if (us) P.push(`ULC ${SD.some(s => D.spr[s]) ? 'spreader greft ve septuma' : 'septuma'} dikilerek orta çatı onarıldı (${us}).`);
  if (min(D.llcW.L, D.llcW.R) < 9.4) P.push(`Sefalik trim; lateral krusta solda ${f1(D.llcW.L)}, sağda ${f1(D.llcW.R)} mm bırakıldı.`);
  const tp = [['td', 'transdomal'], ['id', 'interdomal'], ['lcm', 'lateral krural mattress'], ['mc', 'medial krural'], ['cs', 'kolumella-septal']].filter(([k]) => has(k)).map(q => q[1]); if (tp.length) P.push(`Tip sütürleri: ${tp.join(', ')}.`); if (has('dg') && sup.seg) P.push('Domlar septal extension grefte asıldı.');
  const pe = (st.pk || {}).e, PE = { q: 'Septum yaprakları emilebilir transseptal sütürle birleştirildi; nazal tampon konmadı.', s: 'İki yana silikon splint kondu ve septuma sütürle tutturuldu.', t: 'İki yana nazal tampon kondu.' }[pe]; if (PE) P.push(PE);
  P.push('Flep redrape edildi, insizyonlar kapatıldı, nazal atel uygulandı.' + (['v', 's', 'o'].some(k => (st.pk || {})[k]) ? ' Geçici tamponların tümü çıkarıldı, sayım tam.' : ''));
  const C = RS.checks(B, st, D).filter(q => q.ok < 1), f = x => x.toFixed(2).replace('.', ',');
  return ['AMELİYAT NOTU (simülasyon kaydı)', '', `Hasta: ${c.cins === 'K' ? 'Kadın' : 'Erkek'}, ${c.yas} yaşında. ${c.yak}`, `Bulgular: ${c.not}. Cilt ${RS.CILT[RS.cilt(c)][0]}.`, 'Ameliyat: Açık rinoplasti. Genel anestezi, orotrakeal entübasyon.', '', 'Teknik', ...P.map((t, i) => `${i + 1}. ${t}`), '', 'Ölçümler (önce, sonra)', `Nazofrontal açı: ${round(pre.nfa)}°, ${round(m.nfa)}°`, `Nazolabial açı: ${round(pre.nla)}°, ${round(m.nla)}°`, `Projeksiyon / boy: ${f(pre.goode)}, ${f(m.goode)}`, `Hump: ${f1(max(0, pre.hump))} mm, ${f1(max(0, m.hump))} mm`, ...(B.dev ? [`Orta hattan sapma: ${f1(pre.dev)} mm, ${f1(m.dev)} mm`] : []), ...(C.length ? ['', 'İzlemde dikkat', ...C.map(q => `- ${q.b}: ${q.t}`)] : [])].join('\n');
};
}
