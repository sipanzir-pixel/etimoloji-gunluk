/* Sınav: süreli ve ipucusuz vaka. Önce plan yazılır, sonra ameliyat yapılır. Plan 30, ameliyat 70 puan.
   Önerilen plan vakanın ölçülerinden hesaplanır; sınırlar modelin hedefleridir (bkz. RS.goals, RS.checks). */
{
const { min, max, abs, round, floor } = Math, { clamp } = RS;
const f1 = x => (abs(x) < .05 ? 0 : x).toFixed(1).replace('.', _t.c), mm = x => f1(x) + ' mm', CAP = { L: 'sol', R: 'sağ' }, UP = t => t[0].toLocaleUpperCase(_t.l) + t.slice(1);
const BUL = { hump: 'Dorsal hump', wide: 'Geniş kemik taban', sym: 'Kemik asimetri', dev: 'Eğri septum', mid: 'Dar orta çatı', bulb: 'Bulböz tip', low: 'Düşük tip', up: 'Fazla rotasyonlu tip', az: 'Az projekte tip', cok: 'Aşırı projekte tip' };
const OPT = {
  ost: { yok: 'Gerekmez', hlh: 'Lateral high-low-high', ll: 'Lateral low-to-low', lh: 'Lateral low-to-high', asim: 'İki yana farklı daraltma' },
  orta: { yok: 'Onarım gerekmez', us: 'Yalnızca ULC dikişi', spr: 'Spreader greft', flp: 'Spreader flep' },
  sept: { yok: 'Dokunulmaz', greft: 'Yalnızca greft alınır', plasti: 'Septoplasti ve greft' },
  des: { yok: 'Gerekmez', cs: 'Kolumella-septal sütür', str: 'Kolumellar strut', seg: 'Septal extension greft' },
  rot: { art: 'Artır', koru: 'Koru', az: 'Azalt' }, prj: { art: 'Artır', koru: 'Koru', az: 'Azalt' },
  tip: { trim: 'Sefalik trim', td: 'Transdomal sütür', lcm: 'Lateral krural matris', id: 'İnterdomal sütür' }
};
RS.SINAV = { BUL, OPT };

/* vakanın gerektirdiği plan. line: dorsumu düzleştiren beş noktalı çizgi */
RS.planKey = (B, line) => {
  const c = B.cs, m = RS.metrics(B, null), G = Object.fromEntries(RS.goals(B, null).map(g => [g.k, g.p0])), man = c.cins === 'E', lo = man ? 91 : 93, hi = man ? 101 : 103, P = line(B), S = RS.newState(0); S.plan = P; S.R = S.R.map((_, i) => RS.planR(S, RS.Ry(i)));
  const h = max(...P), r14 = RS.Rat(S, 14), x = RS.ulcExtra(S), w = Array.isArray(c.wide) ? c.wide : [c.wide, c.wide], asim = abs(w[0] - w[1]) > 1.2;
  /* bulgunun şiddeti: 0 yok, 1 var; aradaki değerler tartışmalı sayılır ve puanı etkilemez */
  const F = { hump: max(m.hump > .8 ? 1 - G.dors : 0, h >= 1.2 ? .1 : 0), wide: m && G.wide < 1 && RS.width(B, null, null) / RS.ALAR > .8 ? 1 - G.wide : 0, sym: 'sym' in G ? 1 - G.sym : 0, dev: B.dev ? 1 : 0, mid: c.mid <= -.3 ? 1 : c.mid < -.05 ? .3 : 0, bulb: B.pre.bulb > .45 ? 1 - G.bulb : 0, low: m.nla < lo ? 1 - G.nla : 0, up: m.nla > hi ? 1 - G.nla : 0, az: m.goode < .545 ? 1 - G.proj : 0, cok: m.goode > .605 ? 1 - G.proj : 0 };
  const has = k => F[k] > .2, sev = k => F[k] > .2 || F[k] < .05, dirs = (a, b) => ({ art: has(a) ? 1 : F[a] > .05 ? .7 : 0, az: has(b) ? 1 : F[b] > .05 ? .7 : 0, koru: has(a) || has(b) ? 0 : 1 }), need = h >= 1.5 || has('wide') || has('sym') || asim, dar = has('mid') || !!B.dev;
  const V = {
    ost: !need ? { yok: 1, lh: .6, hlh: .5, ll: .3, asim: .3 } : asim ? { asim: 1, hlh: .5, ll: .5, lh: .3, yok: 0 } : has('wide') ? { ll: 1, hlh: 1, lh: .4, asim: .4, yok: 0 } : { hlh: 1, lh: 1, ll: .6, asim: .4, yok: 0 },
    orta: r14 < .8 && !dar ? { us: 1, yok: .8, spr: .7, flp: .3 } : { spr: 1, flp: x >= RS.FLAPMIN && !dar ? 1 : .5, us: r14 < 1.5 && !dar ? .5 : .2, yok: 0 },
    sept: B.dev ? { plasti: 1, greft: .2, yok: 0 } : { greft: 1, plasti: .4, yok: .2 },
    des: { seg: 1, str: has('low') || has('az') || has('cok') ? .6 : .9, cs: .3, yok: 0 }, rot: dirs('low', 'up'), prj: dirs('az', 'cok')
  };
  const best = (k, t) => Object.entries(V[k]).filter(([, s]) => s >= 1).map(([q]) => OPT[k][q]).join(_t(' ya da ')) + (t || '');
  const one = (k, b, w, why, did) => ({ k, b, w, s: p => p[k] ? V[k][p[k]] : 0, v: p => p[k] ? OPT[k][p[k]] : '', key: best(k), why, did });
  const many = (k, O) => p => (p[k] || []).map(q => O[q]).join(', ');
  return { h, r14, x, F, L: [
    { k: 'bul', b: _t('Bulgular'), w: 6, s: p => { const q = p.bul || [], T = Object.keys(BUL).filter(has); return q.length ? clamp((q.filter(has).length - .5 * q.filter(z => !has(z) && sev(z)).length) / max(1, T.length)) : 0; }, v: many('bul', BUL), key: Object.keys(BUL).filter(has).map(k => BUL[k]).join(', ') || _t('Belirgin bulgu yok'), why: _t('Yanlış işaretlenen her bulgu yarım puan düşürür.') },
    { k: 'mm', b: _t('Dorsumda en çok azaltma'), w: 4, s: p => p.mm === undefined ? 0 : clamp(1.6 - abs(p.mm - h) / 1.3), v: p => p.mm === undefined ? '' : mm(p.mm), key: mm(h), why: _t('İskeletten alınan miktar; cildin üstünde görülen hump yüksekliğinden biraz fazladır.'), did: (st, D) => mm(D.maxR) },
    one('ost', _t('Osteotomi'), 4, !need ? _t('Çatı açılmıyor ve taban dar.') : asim ? _t('Yan duvarlar eşit değil; her yan ayrı ölçüde daraltılır.') : has('wide') ? _t('Taban geniş; lateral hat alçak tutulur.') : _t('Açık çatının kapanması için gerekir.'), (st, D) => { const L = ['L', 'R'].filter(sd => st.ost.some(o => o.sd === sd && o.grup === 'lat' && o.p >= 1)); return !L.length ? _t('Yapılmadı') : `${L.length > 1 ? _t('İki yan') : _t('Yalnızca ') + CAP[L[0]]}, ${L.map(s => { const k = RS.boneEnds(D, st, s); return _t`${CAP[s].toLowerCase()} üst ${f1(k.sup)}, alt ${mm(k.inf)}`; }).join('; ')}`; }),
    one('orta', _t('Orta çatı'), 4, V.orta.us === 1 ? _t('Kıkırdak dorsum az iniyor.') : B.dev ? _t('Konkav yüze konan spreader greft septumu da düzeltir.') : V.orta.flp === 1 ? _t`ULC fazlası ${mm(x)}; flep için de yeterli.` : x < RS.FLAPMIN ? _t`ULC fazlası ${mm(x)}; flep dar kalır.` : _t('Orta çatı baştan dar; greft daha çok açar.'), (st, D) => UP(['L', 'R'].map(sd => `${CAP[sd]} ${D.spr[sd] ? 'greft' : D.flp[sd] ? 'flep' : D['mv' + sd] && st.sep[sd] ? _t('dikiş') : st.sep[sd] ? _t('açık') : _t('ayrılmadı')}`).join(', '))),
    one('sept', 'Septum', 3, B.dev ? _t('Kaudal septum spinadan kaymış; greft almak tek başına düzeltmez.') : _t('Septum orta hatta; kıkırdak greft için alınır.'), (st, D) => { const a = [st.grafts.some(g => g.src === 'septum') && _t('greft alındı'), st.rel >= .6 && _t('krestten ayrıldı'), D.ans > 0 && _t('spinaya dikildi')].filter(Boolean); return a.length ? UP(a.join(', ')) : _t('Dokunulmadı'); }),
    { k: 'str', b: _t('Bırakılacak L-strut'), w: 2, s: p => p.str === undefined ? 0 : p.str >= 10 && p.str <= 15 ? 1 : p.str >= 9 && p.str <= 18 ? .5 : 0, v: p => p.str === undefined ? '' : mm(p.str), key: '10-15 mm', why: _t('Dardan çökme, genişten greft yetersizliği doğar.'), did: (st, D) => { const a = min(D.strut.dorsal.w, D.strut.caudal.w); return a >= 20 ? _t('20 mm\'den geniş') : mm(a); } },
    one('des', _t('Tip desteği'), 2, _t('Açık yaklaşım tip desteğini azaltır; pozisyonu greft korur.'), (st, D) => D.segOK ? _t('SEG, domlar asılı') : D.sup.seg ? _t('SEG, domlar asılmadı') : D.placed.some(g => D.rol(g) === 'strut' && D.nS(g)) ? _t('Kolumellar strut') : _t('Destek grefti yok')),
    one('rot', _t('Tip rotasyonu'), 2, _t`Nazolabial açı ${round(m.nla)}°, hedef ${lo}-${hi}°.`, (st, D) => `${round(m.nla)}° → ${round(RS.metrics(B, D.L).nla)}°`),
    one('prj', _t('Tip projeksiyonu'), 1, _t`Projeksiyon / boy ${m.goode.toFixed(2).replace('.', _t.c)}, hedef 0,55-0,60.`, (st, D) => `${m.goode.toFixed(2)} → ${RS.metrics(B, D.L).goode.toFixed(2)}`.replace(/\./g, _t.c)),
    { k: 'tip', b: _t('Tip manevraları'), w: 2, s: p => { const q = p.tip || [], z = k => q.includes(k); return !q.length ? 0 : has('bulb') ? .4 * z('td') + .3 * (z('trim') || z('lcm')) + .3 * z('id') : .6 * z('id') + .4 * !z('trim'); }, v: many('tip', OPT.tip), key: has('bulb') ? _t('Transdomal, interdomal ve sefalik trim ya da matris sütür') : _t('İnterdomal sütür; sefalik trim gerekmez'), why: has('bulb') ? _t('Tip yuvarlak; dom yayı daralmalı.') : _t('Tip zaten ince; trim eksternal valvi zayıflatır.'), did: (st, D) => { const s = k => st.sut.some(q => q.k === k); return UP([min(D.llcW.L, D.llcW.R) < 7.6 && _t('sefalik trim'), s('td') && 'transdomal', s('lcm') && 'matris', s('id') && 'interdomal'].filter(Boolean).join(', ') || _t('yapılmadı')); } }
  ] };
};
RS.planScore = (K, p) => K.L.reduce((a, q) => a + q.w * clamp(q.s(p)), 0);

/* ================= akış ================= */
RS.makeSinav = (A, K) => {
  const { h, btn, p, sec, seg, stepper, quietly } = K, ui = A.ui, el = document.getElementById('clk'), scroll = () => { document.getElementById('panel').scrollTop = 0; }; let s = null, tm = 0, dk = 25, lastId = '';
  const on = () => ui.mode === 'exam' && s, left = () => max(0, s.end - Date.now()), fmt = t => { const q = Math.ceil(t / 1000); return floor(q / 60) + ':' + String(q % 60).padStart(2, '0'); }, used = () => min(s.dk * 60000, Date.now() - s.t0);
  const clock = () => { const v = on() && s.ph !== 'end' && !ui.menu; el.hidden = !v; if (!v) return; const t = left(); el.textContent = fmt(t); el.className = t < 60000 ? 'bad' : t < 300000 ? 'mid' : ''; }, tick = () => { if (!on() || s.ph === 'end') { clearInterval(tm); clock(); return; } clock(); const t = left(); for (const q of [5, 1]) if (t < q * 60000 && s.dk > q && !s['w' + q]) { s['w' + q] = 1; A.say(_t`${q} dakika kaldı.`, 'warn'); } /* eldeki hareket bitmeden puanlanmaz */ if (t <= 0 && A.idle()) X.finish(true); };
  const pick = () => { const L = RS.CASES.map((_, i) => i).filter(i => RS.CASES[i].id !== lastId); return Math.random() < .55 ? L[floor(Math.random() * L.length)] : RS.randCase(1000 + floor(Math.random() * 9000)); };
  const set = (k, v) => { s.p[k] = v; A.panel(); }, tog = (k, v) => { const L = s.p[k] || []; set(k, L.includes(v) ? L.filter(q => q !== v) : [...L, v]); };
  const opts = (k, O, multi) => h('div', { cls: 'opts', role: 'group' }, Object.entries(O).map(([q, t]) => btn(t, () => multi ? tog(k, q) : set(k, q), 'opt', { id: `px-${k}-${q}`, 'aria-pressed': String(multi ? (s.p[k] || []).includes(q) : s.p[k] === q) })));
  const empty = () => s.key.L.filter(q => !q.v(s.p)), mark = k => k >= .85 ? 'ok' : k >= .4 ? 'mid' : 'bad', summary = () => h('ul', { cls: 'did' }, s.key.L.map(q => h('li', null, h('b', null, q.b + ': '), q.v(s.p) || _t('boş'))), s.p.not && h('li', null, h('b', null, _t('Not: ')), s.p.not));
  const ask = () => s.ask && h('div', { cls: 'note' }, h('b', null, s.ask === 'quit' ? _t('Sınavdan çıkılsın mı?') : _t('Ameliyat bitirilsin mi?')), p(s.ask === 'quit' ? _t('Bu sınav puanlanmadan silinir.') : _t('Burun olduğu gibi kapatılır ve puanlanır.')), h('div', { cls: 'bt' }, btn(s.ask === 'quit' ? _t('Sınavdan çık') : _t('Bitir ve puanla'), () => s.ask === 'quit' ? X.quit() : X.finish(), 'pri'), btn(_t('Vazgeç'), () => { s.ask = null; A.panel(); })));
  const X = {
    on, done: () => !!on() && s.ph === 'end', live: () => !!on() && s.ph !== 'end',
    /* ana menüdeki bölüm */
    card: () => { const L = Object.values(A.E.P().x || {}), b = L.reduce((a, q) => max(a, q.b), 0), n = L.reduce((a, q) => a + q.n, 0); return sec(_t('Sınav'), p(_t('Süreli ve ipucusuz vaka. Hastayı inceleyip planınızı yazar, sonra ameliyatı yaparsınız. Plan 30, ameliyat 70 puandır.')), seg(_t('Sınav süresi'), [[15, '15 dk'], [25, '25 dk'], [40, '40 dk']], dk, k => { dk = k; A.panel(); }), btn([h('b', null, _t('Sınav vakası başlat')), h('span', null, n ? _t`${n} sınav tamamlandı, en iyi puan ${b}` : _t('Süre, hasta hazır olunca başlar'))], () => X.start(), 'card', { id: 'exgo' })); },
    async start(cs) { const c = cs ?? pick(); A.enter('exam'); A.E.z = A.E.k = null; s = null; ui.allow = null; ui.guide = 0; ui.trimG = false; await A.open(c, null, { msg: _t('Sınav hastası hazırlanıyor') }); lastId = A.B.cs.id; s = { c, dk, ph: 'plan', p: {}, t0: Date.now(), end: Date.now() + dk * 60000, }; { const B = A.B, z = {}; Object.defineProperty(s, 'key', { get: () => z[_t.l] || (z[_t.l] = RS.planKey(B, K.line)) }); } clearInterval(tm); tm = setInterval(tick, 400); ui.stage = 0; A.stage(0, 0); document.getElementById('say').className = ''; scroll(); clock(); },
    /* aşama değişimine izin: plan bitmeden ameliyat başlamaz */
    can: i => { if (s.ph === 'op' || s.ph === 'plan' && i === 0) return true; A.say(s.ph === 'plan' ? _t('Önce planınızı tamamlayın.') : _t('Sınav bitti.'), 'warn'); return false; },
    lock() { s.ph = 'op'; s.ask = null; A.undo.length = A.redo.length = 0; A.stage(1); scroll(); },
    /* burun olduğu gibi kapatılır ve puanlanır */
    finish(late) { if (!on() || s.ph === 'end') return; if (!late && !A.idle()) return; if (ui.air) A.air.off(true); clearInterval(tm); const t = used(), b = JSON.stringify(A.st()); s.ph = 'end'; s.ask = null; s.late = !!late; s.t = t; A.sim(b, q => { q.closed = true; q.pin = false; q.skin.flap = 0; }); const B = A.B, S = A.st(), D = A.D, r = RS.score(B, S, D), pl = RS.planScore(s.key, s.p); s.r = { get r() { return RS.score(B, S, D); }, pl, op: r.total * .7, n: round(pl + r.total * .7) }; A.E.put('x', A.B.cs.id, s.r.n); ui.menu = false; ui.before = false; ui.skin = 1; ui.stage = A.st().stage = 8; A.tool('cam'); A.go('oblik'); A.refresh({ skin: true }); clock(); scroll(); if (late) A.say(_t('Süre doldu. Burun olduğu gibi kapatıldı ve puanlandı.'), 'warn'); else { document.getElementById('say').className = ''; } },
    quit() { clearInterval(tm); s = null; el.hidden = true; A.E.menu(); },
    /* menüye dönüş: süren sınavda önce sorulur */
    menu() { if (!X.live()) { s = null; return true; } s.ask = 'quit'; if (ui.air) A.air.off(true); A.panel(); scroll(); return false; },
    /* ameliyat sırasında panelin üstündeki kısa bölüm */
    head: () => [ask(), !s.ask && h('div', { cls: 'xh' }, h('details', null, h('summary', null, _t('Planım')), summary()), btn(_t('Bitir'), () => { s.ask = 'end'; A.panel(); scroll(); }))],
    patient: () => p(_t`${A.B.cs.cins === 'K' ? _t('Kadın') : _t('Erkek')}, ${A.B.cs.yas} yaşında. ${A.B.cs.yak}`),
    panel() {
      if (!on() || ui.menu) return null; clock(); if (s.ph === 'op') return ui.stage === 0 ? [_t('Planım'), [X.head()[0], X.patient(), summary(), quietly(() => sec(_t('Yüz analizi'), K.table())), btn(_t('Ameliyata dön'), () => A.stage(1), 'pri')]] : null;
      if (s.ph === 'plan') { const e = empty(), P = s.p, lb = (t, ...k) => h('div', { cls: 'fld' }, h('h4', null, t), ...k), num = (k, t, d, st, lo, hi) => h('div', { cls: 'fld' }, P[k] === undefined ? h('div', { cls: 'row' }, h('h4', null, t), btn(_t('Değer gir'), () => set(k, d))) : stepper(t, P[k], st, x => set(k, clamp(round(x / st) * st, lo, hi))));
        return [_t('Sınav: plan'), [ask(), X.patient(), p(_t('Yüzü inceleyin, planınızı yazın. Ameliyat sırasında hedefler, denetimler ve otomatik adımlar görünmez.')), quietly(() => sec(_t('Yüz analizi'), K.table())), h('div', { cls: 'bt' }, btn(_t('Valv kesitini incele'), () => A.air.open('kesit')), btn(_t('Nostrillerden bak'), () => A.air.open('nostril'))),
          sec(_t('Bulgular'), p(_t('Gördüklerinizin hepsini işaretleyin.')), opts('bul', BUL, true)),
          sec(_t('Dorsum ve kemik'), num('mm', _t('Dorsumda en çok azaltma'), 1, .5, 0, 7), lb(_t('Osteotomi'), opts('ost', OPT.ost))),
          sec(_t('Septum ve orta çatı'), lb('Septum', opts('sept', OPT.sept)), num('str', _t('Bırakılacak L-strut'), 8, 1, 4, 22), lb(_t('Orta çatı onarımı'), opts('orta', OPT.orta))),
          sec('Tip', lb(_t('Rotasyon'), seg(_t('Tip rotasyonu'), Object.entries(OPT.rot), P.rot, k => set('rot', k))), lb(_t('Projeksiyon'), seg(_t('Tip projeksiyonu'), Object.entries(OPT.prj), P.prj, k => set('prj', k))), lb(_t('Destek'), opts('des', OPT.des)), lb(_t('Manevralar'), opts('tip', OPT.tip, true))),
          sec(_t('Notunuz'), h('textarea', { id: 'pnot', rows: '4', 'aria-label': _t('Plan notu'), placeholder: _t('Sıra, riskler, yedek plan. Puanlanmaz.'), oninput: e => { s.p.not = e.target.value.trim(); } }, s.p.not || '')),
          e.length ? p(_t`Boş alanlar puan almaz: ${e.map(q => q.b.toLocaleLowerCase(_t.l).replace('l-strut', 'L-strut')).join(', ')}.`) : null, /* uzun formda düğme hep görünür */ h('div', { cls: 'altn stick' }, btn(_t('Planı kilitle, ameliyata başla'), X.lock, 'pri'))]]; }
      const { r, pl, op, n } = s.r, c = A.B.cs, rw = s.key.L.map(q => { const k = clamp(q.s(s.p)); return h('li', { cls: mark(k) }, h('div', { cls: 'pr' }, h('b', null, q.b), h('em', null, `${f1(k * q.w).replace(_t.c + '0', '')} / ${q.w}`)), h('dl', null, h('dt', null, _t('Planınız')), h('dd', null, q.v(s.p) || _t('boş bırakıldı')), q.did && [h('dt', null, _t('Yaptığınız')), h('dd', null, q.did(A.st(), A.D))], h('dt', null, _t('Önerilen')), h('dd', null, q.key)), k < .85 && p(q.why)); });
      return [_t('Sınav sonucu'), [h('section', { cls: 'top' }, A.E.big(n), p(_t`${c.ad}. Süre ${fmt(s.t)} / ${s.dk}:00${s.late ? _t(', süre doldu') : ''}.`), A.E.bars([{ ad: 'Plan', got: pl, max: 30 }, { ad: _t('Ameliyat'), got: op, max: 70 }])), sec(_t('Planınız'), h('ul', { cls: 'pln' }, rw), s.p.not && p(_t('Notunuz: ') + s.p.not)),
        sec(_t`Ameliyat: ${r.total} / 100`, A.E.bars(r.cats), r.loss.length ? h('ul', { cls: 'loss' }, r.loss.slice(0, 7).map(l => h('li', null, h('b', null, l.b), h('em', null, '−' + (l.lost * .7 < 1 ? '1' : round(l.lost * .7))), h('span', null, l.t)))) : p(_t('Bütün hedefler karşılandı.'))),
        ...K.after(), h('div', { cls: 'bt' }, btn(_t('Yeni sınav vakası'), () => X.start(), 'pri'), btn(_t('Bu hastayı ipuçlarıyla çalış'), async () => { const q = s.c; await A.leave(); s = null; A.E.goCase(q); }), btn(_t('Bütün çalışmalar'), A.E.menu))]];
    },
    state: () => s
  };
  return X;
};
}
