/* Aşama geçişi: aşamada kalan işleri izler, tamamlanınca bildirir ve sıradaki aşamaya götürür */
{
const { max, abs } = Math, f1 = x => x.toFixed(1).replace('.', ','), SD = ['L', 'R'], YAN = { L: 'sol', R: 'sağ' };
const two = (L, t) => L.length === 2 ? 'iki yanda ' + t : L.length ? YAN[L[0]] + ' ' + t : null;
const GO = [, 'İnsizyona geç', 'Dorsuma geç', 'Septum greftine geç', 'Greft masasına geç', 'Osteotomiye geç', 'Greft yerleştirmeye geç', 'Tipe geç', 'Kapamaya geç'];
const NE = [, , 'ULC\'leri septumdan ayırın, yeni dorsum çizgisini çizip kıkırdak ve kemik hump\'ı indirin.', 'Mukozayı kaldırın ve L-strut bırakarak septal kıkırdak alın.', 'Aldığınız kıkırdaktan spreader, strut ya da SEG kesin.', 'Osteotomi hatlarını seçin, yan duvarları mediale alıp açık çatıyı kapatın.', 'Greftleri yataklarına oturtup dikin, orta çatıyı onarın.', 'Domları sütürlerle şekillendirin.', 'Flebi örtüp dikin; sonucu ve puanı görün.'];
/* planlanan çizgiye göre kalan kıkırdak ve kemik (mm). 0,6 mm'ye kadar olan el sapması bitmiş sayılır */
RS.dorsRest = S => { const q = { kik: 0, kem: 0 }; S.R.forEach((r, i) => { const y = RS.Ry(i); if (y > 8.5) { const k = y < 21 ? 'kik' : 'kem'; q[k] = max(q[k], RS.planR(S, y) - r); } }); return { ...q, ok: max(q.kik, q.kem) <= .6 }; };
/* her aşamada kalan işler; boş liste aşamanın bittiğini gösterir */
const LEFT = {
  1: (A, S) => [!S.skin.done && RS.packIn(S).length > 0 && 'burundaki pamukların çıkarılması', !S.skin.done && 'insizyon', S.skin.flap <= .8 && 'flebin kaldırılması'],
  2: (A, S, D) => { const cut = max(...S.R) > .05, pl = max(...S.plan) > .05, hump = RS.metrics(A.B, null).hump > .8, q = RS.dorsRest(S), now = !pl && cut ? RS.metrics(A.B, D.L).hump : 0; return [two(SD.filter(k => !S.sep[k]), 'ULC ayrılması'), hump && !pl && !cut && 'yeni dorsum çizgisi', ...(pl && cut || S.rh ? [q.kik > .6 && `kıkırdakta ${f1(q.kik)} mm redüksiyon`, q.kem > .6 && `kemikte ${f1(q.kem)} mm redüksiyon`, S.rh && q.ok && 'hump\'ın çıkarılması'] : [!cut && (pl || hump) && 'kıkırdak ve kemik redüksiyonu', now > .8 && `kalan hump (${f1(now)} mm)`])]; },
  3: (A, S, D) => { const dv = A.B.dev && abs(D.dv.c) >= .9; return [!S.grafts.some(g => g.src === 'septum' && (!A.B.dev || RS.R.area(g.r) > 90)) && 'septal greft alınması', dv && (S.rel || 0) < .6 && 'septumun krestten ayrılması', dv && D.trim < 1.2 && 'alt kenardan şerit', dv && !D.ans && 'spinaya sütür', RS.tearPair(S) && 'karşılıklı yırtığın dikilmesi']; },
  4: (A, S) => [!S.grafts.some(g => g.tpl && !g.gone) && 'en az bir greftin kesilmesi'],
  5: (A, S, D) => { const L = S.ost.filter(o => o.type !== 'gs'), rf = max(D.roof.L, D.roof.R), lat = L.filter(o => o.grup === 'lat'); return [RS.packIn(S).some(q => q[0] !== 'o') && 'burundaki tamponun çıkarılması', !lat.length && needOst(A, D) && 'lateral osteotomi', L.some(o => o.p < 1) && 'başlanan hatların tamamlanması', two(SD.filter(k => lat.some(o => o.sd === k && o.p >= 1) && !D.bone[k].some(z => z.mob)), 'infraktür'), D.maxR > .3 && rf >= .6 && `açık çatının kapatılması (${f1(rf)} mm)`]; },
  6: (A, S, D) => { const n = S.grafts.filter(g => g.tpl && !g.place && !g.gone).length, u = D.placed.filter(g => !D.nS(g)).length; return [RS.packIn(S).length > 0 && 'burundaki tamponun çıkarılması', !D.placed.length && !n && !SD.some(k => D.flp[k]) && 'greft yerleştirilmesi', n > 0 && `masada bekleyen ${n} greft`, u > 0 && `${u} greftin dikilmesi`, two(SD.filter(k => S.sep[k] && D.coll[k]), 'orta çatı onarımı')]; },
  7: (A, S, D) => [RS.packIn(S).length > 0 && 'burundaki tamponun çıkarılması', two(SD.filter(k => D.arc[k] > 4.05 && !S.sut.some(q => q.k === 'td' && q.a.s === k)), 'dom daraltma (transdomal sütür)'), D.div > 30.5 && !S.sut.some(q => q.k === 'id') && 'domların yaklaştırılması (interdomal sütür)', D.hold < .5 && 'tip desteği (SEG, strut ya da kolumella-septal sütür)']
};
/* açık çatı, geniş taban ya da belirgin asimetri yoksa osteotomi gerekmez */
const needOst = (A, D) => D.maxR > .3 && max(D.roof.L, D.roof.R) >= .6 || RS.goals(A.B, null).some(g => (g.k === 'wide' || g.k === 'sym') && g.p0 < .8);
RS.stepLeft = (A, i = A.ui.stage) => LEFT[i] ? LEFT[i](A, A.st(), A.D).filter(Boolean) : [];
RS.makeStep = (A, { h, btn, p }, el) => {
  const ui = A.ui; let key = '', was = true, pop = false;
  const on = () => ui.stage > 0 && ui.stage < 8 && !ui.menu && ui.mode !== 'quiz' && !(ui.mode === 'task' && A.E.k?.r) && !(ui.mode === 'exam' && A.X.state()?.ph !== 'op');
  const next = () => ui.mode === 'task' ? ui.allow.find(k => k > ui.stage) : ui.stage + 1;
  const go = c => { const n = next(); return n ? btn(GO[n], () => A.stage(n), c) : btn('Bitir ve puanla', A.E.finish, c); };
  const title = s => ui.stage === 5 && !A.st().ost.some(o => o.type !== 'gs') ? 'Bu hastada osteotomi gerekmiyor' : ui.stage === 4 ? (n => `${n} greft hazır`)(A.st().grafts.filter(g => g.tpl && !g.gone).length) : RS.STAGES[ui.stage] + (s ? '' : ' aşaması') + ' tamamlandı';
  return {
    /* panelin sonundaki bölüm. Sınavda yalnızca geçiş düğmesi kalır */
    row() { if (!on()) return null; const n = next(); if (ui.mode === 'exam' || A.st().closed) return n && h('section', null, go('')); const L = RS.stepLeft(A); if (!n && L.length) return null;
      return L.length ? h('section', { cls: 'nxs' }, h('h3', null, `Sıradaki aşama: ${RS.STAGES[n]}`), p(`Bu aşamada kalan: ${L.join(', ')}.`), go('')) : h('section', { cls: 'nxs ok' }, h('h3', null, title()), p(n ? `Sırada ${RS.STAGES[n].toLocaleLowerCase('tr')} var. ${NE[n]}` : 'Görevi bitirip puanınızı görebilirsiniz.'), go('pri')); },
    /* modelin üstündeki bildirim: aşama bu oturumda tamamlandığı anda çıkar */
    sync() { const k = [ui.mode, A.B.cs.id, ui.stage].join(), use = on() && ui.mode !== 'exam' && !A.st().closed, done = use && !RS.stepLeft(A).length; if (k !== key) { key = k; pop = false; } else if (use && done && !was && ui.stage !== 4) pop = true; if (use) { if (!done) pop = false; was = done; }
      const show = pop && use && !ui.air && !ui.sf && !ui.sd && !ui.pen && !ui.before && !ui.cmp && ui.peek === null; el.hidden = !show; if (show) el.replaceChildren(h('b', null, title(1)), go('pri'), btn('×', () => { pop = false; el.hidden = true; }, 'x', { 'aria-label': 'Bildirimi kapat' })); }
  };
};
}
