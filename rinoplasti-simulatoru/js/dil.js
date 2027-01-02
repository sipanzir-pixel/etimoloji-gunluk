/* Arayüz dili. Kaynak metin Türkçedir; İngilizcesi en.js'teki sözlükten gelir.
   _t('…') ve _t`… ${x} …` seçili dilde metin verir. Açılışta bir kez kurulan tablolar Türkçe kalır: bunları ağ() ekrana yazıldıkları anda çevirir. */
{
const KEY = 'rinoplasti-dil', BOS = /^\s*|\s*$/g, HARF = /\p{L}/u, NIT = ['aria-label', 'title', 'placeholder', 'aria-valuetext'];
/* büyük-küçük harfe bakmadan eşleme; Türkçe I/İ farkı yok sayılır */
const norm = s => s.replace(/[İIı]/g, 'i').toLowerCase().replace(/\u0307/g, '');
const ALT = s => /^(?:[A-Z][^a-z]|(?:Webster|Cottle|Freer|Rubin|Converse|Goode|Joseph|Adson|Aufricht|Frazier|Fomon|Castroviejo)\b)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1), UST = s => s.charAt(0).toUpperCase() + s.slice(1);
const YUZ = /%(\d+(?:[.,]\d+)?(?:-\d+)?)/g, sayi = s => s.replace(/(\d),(?=\d)/g, '$1.');
let en = false, acik = false, want = false, kirli = false, W = null, N, P, K;
try { want = localStorage.getItem(KEY) === 'en'; } catch (e) { }

/* ---- sözlük dizinleri ---- */
const kur = () => {
  if (W) return; W = _t.D; N = new Map(); P = []; K = new Map();
  for (const k in W) {
    if (/\{\d\}/.test(k)) {
      const sabit = k.split(/\{\d\}/), uzun = sabit.reduce((a, b) => b.length > a.length ? b : a, ''); if (k.replace(/\{\d\}/g, '').replace(/[^\p{L}]/gu, '').length < 3) continue;
      const sira = []; const re = '^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d)\}/g, (_, i) => { sira.push(+i); return '([^]*?)'; }) + '$'; P.push({ re: new RegExp(re), uzun, sira, e: W[k], n: k.length }); continue;
    }
    const t = k.replace(BOS, ''), n = norm(t); if (!N.has(n)) N.set(n, W[k].replace(BOS, ''));
    if (!HARF.test(t)) continue; const ilk = n.match(/[\p{L}\d]+/u); if (!ilk || ilk.index) continue; (K.get(ilk[0]) || K.set(ilk[0], []).get(ilk[0])).push(n);
  }
  for (const L of K.values()) L.sort((a, b) => b.length - a.length); P.sort((a, b) => b.n - a.n);
};
const doldur = (e, v) => e.replace(/\{(\d)(?:([~^])|\|([^|}]*)\|([^}]*))?\}/g, (_, i, f, tek, cok) => { const x = v[i]; if (tek !== undefined) return +String(x).replace(',', '.') === 1 ? tek : cok; const y = typeof x === 'string' ? cevir(x) : String(x); return f === '~' ? ALT(y) : f === '^' ? UST(y) : y; });

/* ---- hazır metni çevirme: tam eşleşme, kalıp, en sonunda sözcük öbekleri ---- */
const bellek = new Map(), cift = new Map();
const not = (e, t) => { if (e === t || e.length < 3) return e; cift.delete(e); cift.set(e, t); if (cift.size > 6000) cift.delete(cift.keys().next().value); return e; };
const bir = k => { if (Object.hasOwn(W, k)) return W[k]; const n = N.get(norm(k)); return n === undefined ? null : /^\p{Lu}/u.test(k) ? UST(n) : ALT(n); };
const obek = s => {
  const n = norm(s); if (n.length !== s.length) return s; let o = '', i = 0;
  while (i < s.length) {
    const m = /[\p{L}\d]+/uy; m.lastIndex = i; const w = m.exec(n); if (!w) { o += s[i++]; continue; }
    const k = (K.get(w[0]) || []).find(q => n.startsWith(q, i) && !/[\p{L}\d]/u.test(/[\p{L}\d]$/u.test(q) ? n[i + q.length] || '' : ''));
    if (k) { const e = N.get(k); o += /^\p{Lu}/u.test(s.slice(i)) ? UST(e) : ALT(e); i += k.length; } else { o += s.slice(i, i + w[0].length); i += w[0].length; }
  }
  return o;
};
const cevir = s => {
  if (!HARF.test(s)) return sayi(s).replace(YUZ, '$1%'); if (cift.has(s)) return s; const h = bellek.get(s); if (h !== undefined) return h;
  const [on, son] = [s.match(/^\s*/)[0], s.match(/\s*$/)[0]], k = s.slice(on.length, s.length - son.length); let r = Object.hasOwn(W, s) ? W[s] : null;
  if (r === null) { let e = bir(k); if (e === null) for (const p of P) { if (!k.includes(p.uzun.replace(BOS, ''))) continue; const m = p.re.exec(k); if (m) { const v = []; p.sira.forEach((q, i) => v[q] = m[i + 1]); e = doldur(p.e, v); break; } } r = on + (e === null ? obek(k).replace(YUZ, '$1%') : e) + son; }
  r = sayi(r); if (bellek.size > 4000) bellek.clear(); bellek.set(s, r); return not(r, s);
};
/* Türkçeye dönünce, İngilizceyken kurulup saklanmış metin kaynağına çevrilir */
const geri = s => { const t = cift.get(s); if (t !== undefined) return t; if (!HARF.test(s) || s.length < 4 || Object.hasOwn(W, s)) return s; let r = s; for (const [e, q] of cift) { const i = e.length > 7 ? r.indexOf(e) : -1; if (i >= 0 && !(HARF.test(e.at(-1)) && HARF.test(r[i + e.length] || ''))) r = r.slice(0, i) + q + r.slice(i + e.length); } return r; };

/* ---- kaynaktaki metin ---- */
const anah = new WeakMap(), _t = window._t = (s, ...v) => {
  if (typeof s === 'string') return en ? not(Object.hasOwn(W, s) ? W[s] : cevir(s), s) : s;
  let t = s[0]; for (let i = 0; i < v.length; i++) t += v[i] + s[i + 1]; if (!en) return t;
  let k = anah.get(s); if (k === undefined) { k = s[0]; for (let i = 0; i < v.length; i++) k += '{' + i + '}' + s[i + 1]; anah.set(s, k); }
  return not(Object.hasOwn(W, k) ? doldur(W[k], v) : cevir(t), t);
};

/* ---- ekrandaki metin ---- */
const asil = new WeakMap(), atla = e => !e || !!e.closest('[translate=no],script,style,textarea');
const dugum = n => { const s = n.data, q = asil.get(n); if (q && q.t === s && want || !/[\p{L}\d]/u.test(s) || atla(n.parentElement)) return; if (!want && q && q.t === s) { asil.delete(n); n.data = q.o; return; } const r = want ? cevir(s) : geri(s); if (r !== s) { if (want) asil.set(n, { o: s, t: r }); n.data = r; } };
const nitelik = e => { if (atla(e)) return; let m = asil.get(e); for (const a of NIT) { const s = e.getAttribute(a); if (!s) continue; const q = m && m[a]; if (q && q.t === s) { if (!want) { delete m[a]; e.setAttribute(a, q.o); } continue; } const r = want ? cevir(s) : geri(s); if (r !== s) { if (want) { m = m || asil.set(e, {}).get(e); m[a] = { o: s, t: r }; } e.setAttribute(a, r); } } };
const tara = e => { if (e.nodeType === 3) return dugum(e); if (e.nodeType !== 1) return; nitelik(e); const w = document.createTreeWalker(e, 5); for (let n; n = w.nextNode();) n.nodeType === 3 ? dugum(n) : nitelik(n); };
const goz = new MutationObserver(L => { for (const m of L) if (m.type === 'childList') m.addedNodes.forEach(n => n.isConnected && tara(n)); else if (m.type === 'characterData') m.target.isConnected && dugum(m.target); else nitelik(m.target); goz.takeRecords(); });

/* ---- düğme ve geçiş ---- */
const dug = document.getElementById('lang'), BAS = document.title;
const uygula = () => {
  if (want) kur(); en = want && acik; if (want) kirli = true; goz.disconnect(); document.documentElement.lang = want ? 'en' : 'tr'; document.title = want ? cevir(BAS) : BAS;
  dug.textContent = want ? 'Türkçe' : 'English'; dug.lang = want ? 'tr' : 'en'; dug.setAttribute('aria-label', want ? 'Arayüzü Türkçeye çevir' : 'Switch the interface to English'); if (!kirli) return;
  tara(document.body); goz.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: NIT });
};
/* hemen uygula: dili gözlemciyi beklemeden ekrana yansıtır */
_t.set = k => { want = k === 'en'; try { localStorage.setItem(KEY, want ? 'en' : 'tr'); } catch (e) { } uygula(); if (acik) window.RS.app.relang(); };
/* f, dil ne olursa olsun Türkçe kurulur: sonucu saklanan metinler için */
_t.tr = f => { const e = en; en = false; try { return f(); } finally { en = e; } };
/* açılış bitti: bundan sonra üretilen metin seçili dildedir */
_t.ready = () => { acik = true; if (want) { uygula(); window.RS.app.relang(); } };
Object.defineProperties(_t, { c: { get: () => en ? '.' : ',' }, l: { get: () => en ? 'en' : 'tr' }, en: { get: () => en } });
dug.onclick = () => _t.set(want ? 'tr' : 'en'); addEventListener('DOMContentLoaded', uygula);
}
