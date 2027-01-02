/* Anatomi: yüz, flep, iskelet yüzeyleri ve durumdan geometri üretimi. Birim mm; x hasta solu, y kraniyal, z anterior */
{
const { min, max, abs, sqrt, floor, ceil, round, PI, hypot, exp, cos, sin } = Math;
const { clamp, lerp, smooth, interp, curve, v } = RS;
const HINGE = RS.HINGE = 113.5; /* z */
const TIP = [0, 1, 130.8], TD = [0, -.79, .613], ND = [0, .613, .79];

/* ---- Vaka tanımları: nötr yüzün üzerine ameliyat öncesi biçim ---- */
RS.CASES = [
  { id: 'hump', cilt: 1, ton: 1, ad: 'Dorsal hump, düşük tip', not: 'Osseokartilajinöz hump, hafif pitotik ve bulböz tip, geniş kemik taban', cins: 'K', yas: 27, yak: 'Yandan görünen kemerden ve gülerken düşen burun ucundan yakınıyor.', hump: 3.4, hy: 23, hs: 9, tip: [0, -2.4, -1.0], bulb: 1.1, wide: 2.0, mid: .3 },
  { id: 'wide', cilt: 2, ton: 1, ad: 'Geniş piramit, bulböz tip', not: 'Düz dorsum, geniş kemik çatı, belirgin bulböz ve az projekte tip', cins: 'K', yas: 31, yak: 'Burnunu önden geniş, ucunu yuvarlak buluyor.', hump: .8, hy: 24, hs: 8, tip: [0, -.8, -2.0], bulb: 2.0, wide: 2.8, mid: 1.1 },
  { id: 'tension', cilt: 0, ton: 0, ad: 'Gergin (tension) burun', not: 'Yüksek kartilajinöz dorsum, aşırı projekte ve dar tip', cins: 'E', yas: 34, yak: 'Burnunun fazla öne çıktığını söylüyor, eforla burun tıkanıklığı var.', hump: 2.6, hy: 17, hs: 12, tip: [0, -.6, 2.6], bulb: -.2, wide: .2, mid: -.4 },
  { id: 'droop', cilt: 2, ton: 1, ad: 'Uzun burun, pitotik tip', not: 'Belirgin düşük ve az projekte tip, küçük hump, zayıf tip desteği', cins: 'E', yas: 52, yak: 'Yıllar içinde burun ucunun düştüğünü, nefesinin zorlaştığını söylüyor.', hump: 1.7, hy: 22, hs: 10, tip: [0, -4.2, -1.8], bulb: .5, wide: .8, mid: 0 },
  { id: 'big', cilt: 0, ton: 1, ad: 'Büyük hump, dar orta çatı', not: 'Yüksek kemik ve kıkırdak hump, kısa nazal kemik, inverted-V riski', cins: 'K', yas: 24, yak: 'Yandan görünümünden rahatsız.', hump: 4.3, hy: 22, hs: 10, tip: [0, -1.5, -.4], bulb: .4, wide: 2.5, mid: -.8 },
  { id: 'asym', cilt: 1, ton: 0, ad: 'Asimetrik kemik piramit', not: 'Eski travma: sol yan duvar geniş, sağ yan duvar dik; hafif hump', cins: 'E', yas: 29, yak: 'Travma sonrası burnunun önden eğri göründüğünü söylüyor.', hump: 2.2, hy: 25, hs: 8, tip: [0, -1.6, -.4], bulb: .7, wide: [3.0, .3], mid: .2 },
  { id: 'under', cilt: 2, ton: 2, ad: 'Az projekte, bulböz tip', not: 'Zayıf medial krus, yuvarlak ve basık tip, düz dorsum', cins: 'K', yas: 22, yak: 'Burun ucunun basık ve belirsiz olmasından yakınıyor.', hump: 1.0, hy: 24, hs: 9, tip: [0, -1.4, -4.0], bulb: 1.7, wide: .9, mid: .3 },
  { id: 'dev', cilt: 1, ton: 1, ad: 'Eğri septum, burun tıkanıklığı', not: 'Dorsal septum sola C biçiminde sapmış, kaudal septum spinadan sağa kaymış; küçük hump, hafif düşük tip', cins: 'E', yas: 26, yak: 'Çocukken burnuna top çarpmış. Burnu eğri görünüyor ve iki yandan da rahat nefes alamıyor.', hump: 2.3, hy: 22, hs: 9, tip: [0, -1.9, -.7], bulb: .6, wide: 1.5, mid: 0, dev: { d: 3.6, c: -3.4 } }
];
/* septum sapması. d: dorsal C eğrisinin, c: kaudal kaymanın genliği (mm, + hasta solu). dv: o anki değer {d, c} */
RS.devAt = (dv, z, y) => dv ? dv.d * exp(-(((y - 15) / 6.4) ** 2)) * smooth(84, 106, z) + dv.c * smooth(98, 111, z) * smooth(9, -1.5, y) : 0;
/* cilt iskeleti biraz daha az izler */
RS.devSkin = (dv, x, y, z) => { if (!dv) return 0; const ax = abs(x); return dv.d * .88 * exp(-(((y - 15) / 7) ** 2)) * smooth(17, 4, ax) * smooth(101, 110, z) + dv.c * .6 * smooth(11, 0, y) * smooth(-15, -8, y) * smooth(13, 4, ax) * smooth(107, 115, z); };
/* cilt kalınlığı: 0 ince, 1 orta, 2 kalın */
RS.cilt = c => c.cilt ?? 1;
RS.casePre = c => { const w = Array.isArray(c.wide) ? c.wide : [c.wide, c.wide]; return { dors: y => c.hump * exp(-(((y - c.hy) / c.hs) ** 2)), bony: [-w[0], -w[1]], mid: [c.mid, c.mid], tip: c.tip, bulb: c.bulb }; };
/* rastgele vaka: birbiriyle uyumlu 2-4 bulgu */
RS.randCase = n => {
  const r = RS.rng(n * 7919 + 13), u = (a, b) => Math.round((a + (b - a) * r()) * 10) / 10, cins = r() < .55 ? 'K' : 'E', N = [], c = { id: 'r' + n, ad: 'Rastgele vaka ' + n, cins, yas: Math.round(19 + r() * 32), hump: u(.3, .9), hy: u(21, 24), hs: u(8, 10), tip: [0, u(-1, -.2), u(-.6, .4)], bulb: u(0, .4), wide: u(.4, 1), mid: u(-.2, .3) };
  const F = [() => { c.hump = u(2.4, 4.8); c.hy = u(18, 25); N.push(c.hy < 20.5 ? 'ağırlıklı kartilajinöz hump' : 'osseokartilajinöz hump'); }, () => { c.tip[1] = u(-4.4, -2.4); N.push('düşük tip'); }, () => { c.bulb = u(1.2, 2.2); N.push('bulböz tip'); }, () => { if (r() < .35) { c.wide = r() < .5 ? [u(2.4, 3.2), u(.2, .6)] : [u(.2, .6), u(2.4, 3.2)]; N.push('asimetrik kemik taban'); } else { c.wide = u(1.9, 3); N.push('geniş kemik taban'); } }, () => { if (r() < .4) { c.tip[2] = u(1.4, 2.2); N.push('aşırı projekte tip'); } else { c.tip[2] = u(-4, -2.4); N.push('az projekte tip'); } }];
  for (let i = F.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[F[i], F[j]] = [F[j], F[i]]; } F.slice(0, 2 + Math.floor(r() * 2.6)).forEach(f => f());
  c.cilt = c.bulb > 1 ? (r() < .7 ? 2 : 1) : r() < .35 ? 0 : r() < .6 ? 1 : 2; const t = N.join(', '); c.not = t[0].toLocaleUpperCase('tr') + t.slice(1); c.yak = cins === 'K' ? 'Burnunun yüzüyle uyumlu ve doğal görünmesini istiyor.' : 'Burnunun düzelmesini ama doğal kalmasını istiyor.';
  /* ayrı dizi: öbür bulguların sırasını bozmaz */
  const r2 = RS.rng(n * 104729 + 7); if (r2() < .28) { const s = r2() < .5 ? 1 : -1; c.dev = { d: s * Math.round(24 + r2() * 14) / 10, c: -s * Math.round(22 + r2() * 14) / 10 }; c.not += ', eğri septum'; c.yak += ' Burnu tıkalı.'; } return c;
};

/* ---- Yumuşak doku yer değiştirme alanı (redrape) ---- */
RS.field = (p, L, out) => {
  const [x, y, z] = p, ax = abs(x), s = x < 0 ? 1 : 0, sg = x < 0 ? -1 : 1; let dx = 0, dy = 0, dz = 0;
  const nose = smooth(84, 101, z) * smooth(58, 44, y) * smooth(-16, -9, y);
  if (!nose) { out[0] = out[1] = out[2] = 0; return out; }
  if (L.dors) { const w = exp(-((ax / 7.6) ** 2)) * smooth(-2, 8, y); if (w > .001) { const d = L.dors(y) * w; dy += ND[1] * d; dz += ND[2] * d; } }
  const side = smooth(1, 9.5, ax) * smooth(26, 14, ax);
  if (L.bony) dx -= sg * L.bony[s] * side * smooth(9, 19, y) * smooth(40, 27, y);
  if (L.btl && L.btl[s]) dx -= sg * L.btl[s] * RS.boneU(y) * side * smooth(9, 19, y) * smooth(40, 27, y);
  if (L.bmi && L.bmi[s]) dx -= sg * (L.bmi[s][0] + L.bmi[s][1] / 2 * RS.boneU(y)) * smooth(1, 8, ax) * smooth(21, 10, ax) * smooth(13, 21, y) * smooth(40, 30, y);
  if (L.mid) dx += sg * L.mid[s] * smooth(.8, 5, ax) * smooth(18, 9, ax) * smooth(2, 9, y) * smooth(24, 15, y);
  if (L.tip) { const w = smooth(111.5, 127.5, z + max(0, y) * .25) * smooth(23, 5, y) * smooth(17, 7, ax); dx += L.tip[0] * w; dy += L.tip[1] * w; dz += L.tip[2] * w; }
  /* rotasyon (derece): kolumella ile tip, subnazaledeki menteşeden uzaklığıyla orantılı yükselir; projeksiyon değişmez */
  if (L.rot && z > HINGE) dy += Math.tan(L.rot * PI / 180) * (z - HINGE) * smooth(HINGE, HINGE + 3, z) * smooth(23, 5, y) * smooth(17, 7, ax);
  if (L.bulb) { const w = smooth(.6, 6, ax) * smooth(15, 8, ax) * exp(-(((y - 3) / 7) ** 2)) * smooth(113, 123, z); dx += sg * L.bulb * w; }
  if (L.supra) { const w = exp(-(((y - 10) / 4.5) ** 2)) * exp(-((ax / 7) ** 2)); dy += ND[1] * L.supra * w; dz += ND[2] * L.supra * w; }
  if (L.dev) dx += RS.devSkin(L.dev, x, y, z);
  if (L.pinch) { const w = smooth(6, 10, ax) * smooth(17, 12, ax) * exp(-(((y - 3) / 5) ** 2)) * smooth(106, 114, z); dx -= sg * L.pinch[s] * w; }
  if (L.rim) { const w = smooth(6, 10, ax) * smooth(18, 13, ax) * smooth(8, -2, y) * smooth(106, 114, z); dy += L.rim[s] * w; }
  /* nefes: negatif basınçta alar kanat ve supraalar yan duvar içeri çekilir; yanak çekme (Cottle) dışa açar */
  if (L.breath) { const b = L.breath[s], q = max(smooth(4.5, 8.5, ax) * smooth(21, 15, ax) * exp(-(((y - 5) / 7) ** 2)) * smooth(103, 110, z), .75 * smooth(4.5, 8.5, ax) * smooth(21, 16, ax) * smooth(4, -2, y) * smooth(-14, -9, y) * smooth(101, 108, z)); dx += sg * ((L.cot || 0) * .55 - b) * q; if (L.cot) dx += sg * L.cot * smooth(9, 17, ax) * smooth(46, 26, ax) * exp(-(((y - 2) / 13) ** 2)); }
  if (L.roof) { /* kapanmamış çatı: iki kemik kenarı, arada çukur */ const w = smooth(20, 25, y) * smooth(41, 35, y); if (w) dz += L.roof * (exp(-(((ax - 4.4) / 1.8) ** 2)) - .55 * exp(-((ax / 1.9) ** 2))) * w; }
  if (L.facet) { /* tip ile ala arasındaki yüz: kıkırdak daraldıkça ışık-gölge ayrışır */ const w = exp(-(((ax - 8) / 2.5) ** 2)) * exp(-(((y - 4.5) / 4) ** 2)) * smooth(111, 119, z); dx -= sg * L.facet * w; dz -= L.facet * .55 * w; }
  if (L.define) { const w = exp(-(((ax - 3.4) / 2.2) ** 2)) * exp(-(((y - 3.2) / 3) ** 2)) * smooth(122, 128, z); dz += L.define * 1.6 * w; dy += L.define * .45 * w; }
  out[0] = dx * nose; out[1] = dy * nose; out[2] = dz * nose; return out;
};

/* ---- Yüz verisi ---- */
RS.loadFace = () => {
  const D = window.FACE_DATA, bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const q = new Int16Array(bin(D.pos)), n = D.n, V = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) V[i] = q[i] / D.scale + D.off[i % 3];
  const I = D.wide ? Uint32Array : Uint16Array;
  return { n, base: V, cut: new Uint8Array(bin(D.cut)), rest: new Uint32Array(new I(bin(D.rest))), flap: new Uint32Array(new I(bin(D.flap))) };
};
const normals = (V, tris, N) => {
  N.fill(0); for (const I of tris) for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const j of [a, b, c]) { N[j] += nx; N[j + 1] += ny; N[j + 2] += nz; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
};
RS.normals = normals;

/* flep topolojisi: yerel köşeler, sınırlar, ağırlıklar */
RS.flapTopo = (F, V) => {
  const map = new Map(), src = []; const idx = new Uint32Array(F.flap.length);
  for (let i = 0; i < F.flap.length; i++) { let k = map.get(F.flap[i]); if (k === undefined) { k = src.length; map.set(F.flap[i], k); src.push(F.flap[i]); } idx[i] = k; }
  const n = src.length, ec = new Map(), nb = Array.from({ length: n }, () => []);
  for (let i = 0; i < idx.length; i += 3) for (let j = 0; j < 3; j++) { const a = idx[i + j], b = idx[i + (j + 1) % 3], k = min(a, b) * 65536 + max(a, b); const e = ec.get(k); if (e) e.c++; else { ec.set(k, { a, b, c: 1 }); nb[a].push(b); nb[b].push(a); } }
  const P = i => [V[src[i] * 3], V[src[i] * 3 + 1], V[src[i] * 3 + 2]], isCut = i => F.cut[src[i]] === 1;
  const cutE = [], cutV = new Set(), fixV = new Set();
  for (const e of ec.values()) if (e.c === 1) { if (isCut(e.a) && isCut(e.b)) { cutE.push([e.a, e.b]); cutV.add(e.a); cutV.add(e.b); } else { fixV.add(e.a); fixV.add(e.b); } }
  const dist = seeds => { const d = new Float32Array(n).fill(1e3), q = []; for (const s of seeds) { d[s] = 0; q.push(s); } let h = 0; while (h < q.length) { const a = q[h++], pa = P(a); for (const b of nb[a]) { const l = d[a] + v.len(v.sub(pa, P(b))); if (l < d[b] - 1e-3) { d[b] = l; q.push(b); } } } return d; };
  return { n, src, idx, cutE, cutV, dCut: dist(cutV), dFix: dist(fixV), P };
};

/* ---- Yükseklik ızgarası: z = f(x,y) ---- */
const GX = -26, GY = -24, GS = .5, GW = 105, GH = 153;
const Grid = RS.Grid = class {
  constructor(a) { this.a = a || new Float32Array(GW * GH); }
  at(x, y) { const X = clamp((x - GX) / GS, 0, GW - 1.001), Y = clamp((y - GY) / GS, 0, GH - 1.001), i = X | 0, j = Y | 0, u = X - i, w = Y - j, a = this.a, k = j * GW + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - w) + (a[k + GW] * (1 - u) + a[k + GW + 1] * u) * w; }
  static from(f) { const g = new Grid(); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) g.a[j * GW + i] = f(GX + i * GS, GY + j * GS, j * GW + i); return g; }
  blur(k = 1) { for (; k--;) { const b = this.a.slice(); for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const q = j * GW + i; this.a[q] = (b[q] * 4 + (b[q - 1] + b[q + 1] + b[q - GW] + b[q + GW]) * 2 + b[q - GW - 1] + b[q - GW + 1] + b[q + GW - 1] + b[q + GW + 1]) / 16; } } return this; }
};
const skinGrid = (V, tris) => {
  const g = new Grid(); g.a.fill(-1e3);
  for (const I of tris) for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, x0 = V[a], y0 = V[a + 1], x1 = V[b], y1 = V[b + 1], x2 = V[c], y2 = V[c + 1], det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (det <= 1e-6) continue;
    const i0 = max(0, ceil((min(x0, x1, x2) - GX) / GS)), i1 = min(GW - 1, floor((max(x0, x1, x2) - GX) / GS)), j0 = max(0, ceil((min(y0, y1, y2) - GY) / GS)), j1 = min(GH - 1, floor((max(y0, y1, y2) - GY) / GS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = GX + i * GS, y = GY + j * GS, u = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / det, w = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / det; if (u < -1e-4 || w < -1e-4 || u + w > 1.0002) continue; const z = V[a + 2] + u * (V[b + 2] - V[a + 2]) + w * (V[c + 2] - V[a + 2]), q = j * GW + i; if (z > g.a[q]) g.a[q] = z; }
  } return g;
};
/* yarıçapı t(x,y) olan küreyle aşındırma = normal boyunca içe kaydırma */
const erode = (g, tf) => Grid.from((x, y, q) => {
  const t = tf(x, y), r = ceil(t / GS), i = q % GW, j = (q / GW) | 0; let m = 1e9;
  for (let b = -r; b <= r; b++) { const jj = clamp(j + b, 0, GH - 1); for (let a = -r; a <= r; a++) { const d2 = (a * a + b * b) * GS * GS; if (d2 > t * t) continue; const z = g.a[jj * GW + clamp(i + a, 0, GW - 1)] - sqrt(t * t - d2); if (z < m) m = z; } }
  return m;
});
const TY = [-15, -4, 4, 9, 13, 18, 24, 30, 36, 42, 52], TT = [6, 6, 5.4, 5.0, 3.8, 2.6, 1.9, 2.5, 3.5, 4.6, 5];
RS.sste = (x, y) => interp(y, TY, TT) + smooth(5, 16, abs(x)) * 1.6;

/* ---- Tüm sabit anatomi (vaka başına) ---- */
RS.buildBase = cs => {
  const F = RS.loadFace(), n = F.n, pre = RS.casePre(cs), V0 = new Float32Array(F.base), o = [0, 0, 0];
  for (let i = 0; i < n; i++) { const p = [V0[i * 3], V0[i * 3 + 1], V0[i * 3 + 2]]; if (p[2] < 84 || abs(p[0]) > 30) continue; RS.field(p, pre, o); V0[i * 3] += o[0]; V0[i * 3 + 1] += o[1]; V0[i * 3 + 2] += o[2]; }
  /* V0 sapmasız yüz: iskelet ızgaraları ve alan hesapları bunun üzerinden; V görünen yüz */
  const dev = cs.dev || null, V = dev ? V0.slice() : V0; if (dev) for (let i = 0; i < n; i++) if (V0[i * 3 + 2] > 100 && abs(V0[i * 3]) < 20) V[i * 3] += RS.devSkin(dev, V0[i * 3], V0[i * 3 + 1], V0[i * 3 + 2]);
  const N = normals(V, [F.rest, F.flap], new Float32Array(n * 3)), topo = RS.flapTopo(F, V);
  const sk = skinGrid(V0, [F.rest, F.flap]), H0 = erode(sk, RS.sste).blur(2);
  /* kemik: aşağıda maksilla ön yüzüne yumuşak geçiş */
  const maxilla = (x, y) => 104.5 - .012 * max(0, abs(x) - 9) ** 2 - .06 * max(0, -y);
  const Hb = Grid.from((x, y, q) => { const k = smooth(15, 3, y); return lerp(H0.a[q], min(H0.a[q], maxilla(x, y)), k); }).blur(2);
  const B = { cs, F, V, V0, dev, N, topo, sk, H: H0, Hb, pre };
  B.Zd = y => H0.at(0, y);
  B.disp = (p, L) => { const q = RS.field(p, L, [0, 0, 0]); return v.add(p, q); };
  /* orta hat cilt profili (x=0) */
  const mid = []; for (let i = 0; i < n; i++) if (abs(V0[i * 3]) < .02 && V0[i * 3 + 2] > 60) mid.push(i); mid.sort((a, b) => V0[b * 3 + 1] - V0[a * 3 + 1]); B.mid = mid;
  return B;
};

/* flebin bükülerek kaldırılması: t 0..1 */
RS.peel = (p, w, t, out) => {
  const th = max(1e-4, 2.62 * t), hy = 38, hz = 106.8, sb = 15, dy = p[1] - hy, dz = p[2] - hz; const s = dy * TD[1] + dz * TD[2], n = dy * ND[1] + dz * ND[2];
  let cy, cz, a; const R = sb / th;
  if (s <= 0) { a = 0; cy = s; cz = 0; } else if (s < sb) { a = s / R; cy = R * sin(a); cz = R * (1 - cos(a)); } else { a = th; cy = R * sin(a) + (s - sb) * cos(a); cz = R * (1 - cos(a)) + (s - sb) * sin(a); }
  const S = cy - n * sin(a), M = cz + n * cos(a), k = clamp(w), hug = 1 - .30 * t * k * smooth(6, 24, s);
  const X = p[0] * lerp(1, .93, t * k), Y = hy + S * TD[1] + M * ND[1], Z = hz + S * TD[2] + M * ND[2] * hug + 1.2 * t;
  /* yan duvar: sabit kenar ile çevrilmiş flep arasında gergin zar */
  const g = k * (1 + .35 * t * (1 - k)), gz = lerp(g, k ** 1.9, t); out[0] = X * lerp(1, .82, t * k * smooth(18, 40, s)) + Math.sign(p[0]) * 3.4 * sin(PI * k) * t * smooth(3, 10, abs(p[0])); out[1] = lerp(p[1], Y, g); out[2] = lerp(p[2], Z, gz) + (1.2 * sin(PI * k) + .7 * smooth(0, .06, k) + 2 * k * k) * t; return out;
};

/* ================= Septum (düzlem x=0, bölge koordinatı [z,y]) ================= */
RS.septumBase = B => {
  const d = [], Z = y => B.Zd(y) - .3 - 1.7 * smooth(21, 25, y);
  for (let y = 32; y >= 8.5; y -= 1) d.push([Z(y), y]);                       /* dorsal kenar: K noktasından ASA'ya */
  const asa = [Z(8.5), 8.5], tipz = B.disp([0, 1, 130.8], B.pre)[2] - 130.8, q = clamp(tipz * .6, -1.5, 2);
  const caud = RS.R.spline([[asa[0] - .2 + q * .3, 7.0], [118.2 + q, 3.2], [114.8 + q, -2.5], [111.2 + q * .6, -7.2], [107.6, -10.4]], 6);
  const base = [[104.5, -10.9], [99, -10.7], [93, -9.8], [87, -8.2]], post = [[84.6, -4], [84.6, 5], [87.6, 14], [92.6, 22.5], [98, 29.5]];
  const cart = { o: [...d, ...caud, ...base, ...post], h: [] };
  const dorsal = d.concat([asa]), caudal = [asa, ...caud];
  const ppe = { o: [[97.6, 29.7], [92.2, 22.7], [87.2, 14.2], [84.2, 5], [84.2, -3.8], [66, -1.5], [52, 2], [44, 9], [43, 24], [52, 40], [70, 50], [88, 50], [97, 45], [Z(38) - 2, 38], [Z(32.4), 32.4]], h: [] };
  const vom = { o: [[84.2, -4.2], [86.7, -8.5], [92.8, -10.2], [98.8, -11], [104.4, -11.3], [104, -14], [80, -13.5], [56, -13], [47, -12], [44, 8.6], [52, 1.6], [66, -1.9]], h: [] };
  return { cart, dorsal, caudal, ppe, vom, asa, K: d[0] };
};
/* L-strut genişlikleri: kalan kıkırdağın dorsal/kaudal kenara dik ölçümü */
RS.strut = (sep, regs) => {
  const inside = (x, y) => regs.some(r => RS.R.has(r, x, y)), meas = (path, dir) => { let m = 99, at = null; const P = RS.R.resample(path, 1.2), L = []; /* L: her noktada kenar, içe dik yön ve genişlik */ for (let i = 2; i < P.length - 2; i++) { const a = P[i - 1], b = P[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty); let nx = -ty / l * dir, ny = tx / l * dir, s = null, k = .1; for (; k < 5 && s === null; k += .2) if (inside(P[i][0] + nx * k, P[i][1] + ny * k)) s = k; if (s === null) { if (m > 0) { m = 0; at = P[i]; } L.push({ p: P[i], n: [nx, ny], s: 0, e: 0, w: 0 }); continue; } let e = s; while (e < 34 && inside(P[i][0] + nx * e, P[i][1] + ny * e)) e += .25; L.push({ p: P[i], n: [nx, ny], s, e, w: e - s }); if (e - s < m) { m = e - s; at = P[i]; } } return { w: m, at, L, P }; };
  const D = sep.dorsal.filter(p => p[1] < 26 && p[1] > 11), C = sep.caudal.filter(p => p[1] < 5 && p[1] > -6);
  return { dorsal: meas(D, -1), caudal: meas(C, -1) };
};
RS.septMap = (th, dv) => (z, y, o) => { const d = RS.devAt(dv, z, y); o[0] = d + th; o[1] = y; o[2] = z; o[3] = d - th; o[4] = y; o[5] = z; };
/* septumun maksiller krest ve spina üzerindeki oturma kenarı (önden arkaya) ve alttan çıkarılan şeridin ortalama yüksekliği */
RS.CREST = [[107.6, -10.4], [104.5, -10.9], [99, -10.7], [93, -9.8]]; RS.ANS = [.35, -11.9, 106.9];
RS.baseGap = regs => { let s = 0, n = 0; for (let z = 98; z <= 106; z += 1) { const y0 = interp(z, [93, 99, 104.5, 107.6], [-9.8, -10.7, -10.9, -10.4]); let g = 0; while (g < 9 && !regs.some(r => RS.R.has(r, z, y0 + g + .25))) g += .25; if (g < 9) { s += g; n++; } } return n ? s / n : 9; };

/* ================= Kemik piramit (bölge [x,y], yan başına) ================= */
RS.boneBase = (B, s) => {                                                       /* s: +1 hasta solu, -1 sağı */
  const m = p => p.map(q => [q[0] * s, q[1]]);
  const pir = RS.R.spline([[.05, 23], [3.4, 22], [7.2, 17.5], [10, 10.5], [11.6, 3.5], [11.4, -3], [8.6, -8.6], [4, -11], [.05, -12.2]], 6);
  return { o: m([[.05, 47], ...pir, [.05, -19], [22, -19], [22.5, 0], [20, 18], [15.5, 32], [12, 47]]), h: [] };
};
RS.boneThk = (x, y) => { const a = abs(x); return lerp(1.15, 2.4, smooth(5, 12, a)) + .9 * smooth(33, 42, y) + .5 * smooth(3.5, 0, a) * smooth(20, 30, y); };
RS.PIR = y => interp(y, [-3, 3.5, 10.5, 17.5, 22, 23], [11.4, 11.6, 10, 7.2, 3.4, 0]);
RS.PIRY = x => interp(x, [0, 3.4, 7.2, 10, 11.6], [23, 22, 17.5, 10.5, 3.5]);
/* piriform kenara uzaklık (mm), kemiğin doğal kenarında 0 */
RS.pirD = (() => { const W = 47, H = 133, a = new Float32Array(W * H); let ok = 0; return (x, y) => { if (!ok) { const P = RS.R.spline([[-3, 23.2], [.05, 23], [3.4, 22], [7.2, 17.5], [10, 10.5], [11.6, 3.5], [11.4, -3], [8.6, -8.6], [4, -11], [.05, -12.2], [-3, -12.3]], 6); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) a[j * W + i] = RS.R.pathd([i / 2, j / 2 - 19], P); ok = 1; } const X = clamp(abs(x) * 2, 0, W - 1.001), Y = clamp((y + 19) * 2, 0, H - 1.001), i = X | 0, j = Y | 0, u = X - i, w = Y - j; return (a[j * W + i] * (1 - u) + a[j * W + i + 1] * u) * (1 - w) + (a[(j + 1) * W + i] * (1 - u) + a[(j + 1) * W + i + 1] * u) * w; }; })();
RS.CANTHUS_Y = 32.5;
/* Osteotomi şablonları — kontrol noktaları [|x|,y] */
RS.OST = {
  hlh: { ad: 'Lateral: high-low-high', grup: 'lat', pts: [[10.7, 7.5], [12.8, 13.5], [12.2, 21], [9.6, 28], [6.6, 32.5]], not: 'Webster üçgeni korunarak apertura kenarında yüksek başlar, nazomaksiller olukta alçak ilerler, medial kantus hizasında yüksek biter.' },
  ll: { ad: 'Lateral: low-to-low', grup: 'lat', pts: [[11.8, 3.8], [13.2, 11], [13.0, 20], [11.6, 27], [9.8, 32.5]], not: 'Boydan boya alçak seyreder. En çok mobilite ve taban daralması; geniş kemik taban için. Webster üçgenini keser; üçgeni koruyan hatla karşılaştırıldığında solunum farkı gösterilmedi.' },
  lh: { ad: 'Lateral: low-to-high', grup: 'lat', pts: [[11.8, 3.8], [12.2, 12], [9.6, 21], [6.8, 28], [4.6, 32]], not: 'Alçak başlar, dorsuma doğru yükselerek biter. Küçük açık çatı ve orta derecede genişlik için; çoğu kez yeşil ağaç kırığıyla tamamlanır.' },
  dbl: { ad: 'Double: lateral + intermediate', grup: 'lat', pts: null, not: 'Aynı yan duvara iki paralel hat: önce intermediate, sonra lateral. Yan duvar iki parçaya ayrılır; medial parça ara hattan menteşelenip çatıyı kapatırken taban daha az daralır. Kalın maksiller çıkıntı, belirgin asimetri ve çok geniş burun için.' },
  inter: { ad: 'İntermediate', grup: 'lat', pts: [[7.4, 16.6], [8.4, 20], [7.8, 26], [6.6, 31.5]], not: 'Lateral hatta paralel ikinci kesi. Aşırı konveks ya da asimetrik yan duvar için, lateral osteotomiden önce yapılır.' },
  mob: { ad: 'Medial oblik', grup: 'med', pts: [[1.4, 22.6], [2.6, 26], [4.6, 29.6], [7.0, 32.8]], not: 'Orta hattan yaklaşık 15-20 derece laterale açılır, lateral hattın üst ucuyla buluşur. Rocker deformitesini önler.' },
  par: { ad: 'Medial paramedian', grup: 'med', pts: [[1.4, 22.6], [1.5, 27], [1.7, 32]], not: 'Septuma paralel düz medial kesi. İnterkantal hattın üstüne çıkarsa kalın frontal kemiğe girer.' },
  trv: { ad: 'Superior transvers (perkütan 2 mm)', grup: 'med', pts: [[8.6, 32.6], [5.4, 33.2], [1.2, 33.4]], not: 'Medial ve lateral hatları interkantal seviyede birleştirir; tam mobilizasyon istenen deviye burunda.' },
  free: { ad: 'Serbest çizim', grup: 'free', pts: null, not: 'Hattı kemik üzerinde kendiniz çizin.' }
};

/* ================= ULC ================= */
RS.ulcBase = (B, s) => ({ o: RS.R.spline([[.45, 29], [.45, 22], [.45, 14], [.55, 9.4], [3.2, 7.6], [6.4, 7.2], [9.4, 9.2], [11.2, 13], [10.4, 19], [7.6, 25], [4.2, 29.4]], 6).concat([[.45, 29.4]]).map(q => [q[0] * s, q[1]]), h: [] });

/* ================= LLC şeridi (bölge [s,t]) ================= */
const LP = [[4.5, -9.4, 112.5], [2.15, -7.15, 116.2], [1.55, -5.4, 121.1], [2.1, -2.6, 125.2], [4.5, 2.4, 127.0], [8.9, 5.6, 123.9], [12.6, 7.9, 118.6], [14.9, 8.8, 112.4], [15.0, 8.4, 106.6]];
const LN = [[-1, 0, 0], [-1, 0, 0], [-1, -.1, .15], [-.75, -.35, .55], [.1, .2, .97], [.62, .3, .72], [.84, .3, .45], [.95, .28, .1], [.97, .2, -.1]];
const LWK = [0, 5, 11, 17, 23.5, 30, 37, 43.5, 49.5], LW = [3.6, 4.4, 4.8, 5.4, 7.4, 10.6, 11.2, 9.2, 5];
RS.LLC = { len: 49, dome: 23.5, half: s => interp(s, LWK, LW) / 2, ca: s => -RS.LLC.half(s) * .88, ce: s => RS.LLC.half(s) * 1.12 };
/* dış hat: lateral uç yuvarlanarak incelir, sefalik kenar hafif dalgalıdır (s 24-39 arası ölçü bölgesi düz kalır) */
RS.llcBase = () => { const a = [], b = []; for (let s = 0; s <= 49; s += 1) { const d = 49.5 - s, w = RS.LLC.half(s) * sqrt(clamp((s + .6) / 2.2)) * (d < 7 ? sqrt(max(.03, 1 - (1 - d / 7) ** 2)) : 1), k = 1 - smooth(20, 24, s) * smooth(43, 39, s); a.push([s, -w * .88]); b.push([s, w * 1.12 + k * (.16 * Math.sin(s * 1.1 + .6) + .1 * Math.sin(s * 2.3)) * min(1, w / 2)]); } return { o: [...a, ...b.reverse()], h: [] }; };
/* kalan kıkırdağın s hizasındaki kaudal ve sefalik kenarı */
RS.llcEdge = (regs, s) => { let a = null, b = null; for (let t = -7; t <= 7; t += .2) if (regs.some(r => RS.R.has(r, s, t))) { if (a === null) a = t; b = t; } return a === null ? [RS.LLC.ca(s), RS.LLC.ce(s)] : [a, b]; };
const avg = (A, r) => A.map((_, i) => { let s = [0, 0, 0]; for (let k = -r; k <= r; k++) s = v.add(s, A[clamp(i + k, 0, A.length - 1)]); return v.mul(s, 1 / (2 * r + 1)); });
/* tip durumu -> eğri. q: {d:[dy,dz] dom yer değişimi, gap (interdomal yarı ek), sharp 0..1, conv konveksite, steal: dom tepesinin laterale kayması (mm),
   tw: lateral krusun uzun ekseni çevresinde dönmesi (+ kaudal kenar öne), dim: sütürün kıkırdağı büzdüğü noktalar [s,t,derinlik]} */
RS.llcCurve = (B, sd, q) => {
  const P = LP.map((p, i) => { let r = p.slice(); r = B.disp(r, { tip: B.pre.tip, bulb: B.pre.bulb * .9 }); return r; });
  const N = LN.map(n => n.slice()), k = [0, .12, .38, .75, 1, .72, .4, .15, 0];
  P.forEach((p, i) => { p[1] += q.d[0] * k[i]; p[2] += q.d[1] * k[i]; });
  const g = q.gap; P[4][0] = max(1.9, P[4][0] + g); P[3][0] = max(1.3, P[3][0] + g * .7); P[5][0] += g * .55; P[6][0] += g * .2; P[2][0] = max(1.1, P[2][0] + min(0, q.med || 0));
  /* transdomal: dom açısını daralt */
  P[3][0] = lerp(P[3][0], P[4][0] - 1.5, q.sharp * .75); P[5][0] = lerp(P[5][0], P[4][0] + 3.1, q.sharp * .6); P[4][2] += q.sharp * .8; P[4][1] += q.sharp * .3;
  /* konveksite / LCMS */
  const cv = q.conv; P[5][0] += cv * .55; P[5][2] += cv * .45; P[6][0] += cv; P[6][1] += cv * .3; P[6][2] += cv * .4;
  P.forEach(p => p[0] *= sd); N.forEach(n => n[0] *= sd); if (q.sx) P.forEach((p, i) => { p[0] += q.sx * [.7, .95, 1, .95, .8, .45, .18, .05, 0][i]; }); /* kaudal sapma kolumellayı ve domları birlikte çeker */
  /* dom tepesinin iki yanına birer ara nokta: gevşekken doğal yay üzerindedir, sütür sıktıkça bacaklara yaslanır ve eğrilik tepede toplanır.
     Bulböz tipte yay geniş ve basık, dar tipte kendiliğinden belirgindir. */
  const P0 = RS.R.spline(P, 24), N0 = RS.R.spline(N, 24), K = LWK.slice(), tg = clamp(.34 - .2 * (B.pre.bulb || 0) + q.sharp * .95), leg = (a, l) => v.mad(P[4], v.norm(v.sub(P[a], P[4])), l), bx = .55 * clamp(B.pre.bulb || 0, 0, 2) * (1 - q.sharp);
  const pm = v.mix(P0[Math.round((3 + 4.2 / 6.5) * 24)], leg(3, 2.25), tg), pl = v.mix(P0[Math.round((4 + 2.3 / 6.5) * 24)], leg(5, 2.25), tg); pl[2] += bx * .8; pl[0] += sd * bx * .35; pm[2] += bx * .35;
  P.splice(5, 0, pl); P.splice(4, 0, pm); N.splice(5, 0, N0[Math.round((4 + 2.3 / 6.5) * 24)]); N.splice(4, 0, N0[Math.round((3 + 4.2 / 6.5) * 24)]); K.splice(5, 0, 25.8); K.splice(4, 0, 21.2);
  const T = 98, pos = [], nor = [], wid = [], pts = RS.R.spline(P, 24), nn = RS.R.spline(N, 24);
  for (let i = 0; i <= T; i++) { /* düğümleri LWK ile hizala: dom daima s=23.5 */
    const s0 = i / T * 49.5, s = clamp(s0 - (q.steal || 0) * smooth(0, 20, s0) * smooth(49.5, 28, s0), 0, 49.5), seg = K.findIndex((q2, z) => z && s <= q2 + 1e-6), f = (s - K[seg - 1]) / (K[seg] - K[seg - 1]), u = (seg - 1 + f) * 24, a = min(pts.length - 2, floor(u)), w = u - a;
    pos.push(v.mix(pts[a], pts[a + 1], w)); nor.push(v.norm(v.mix(nn[a], nn[a + 1], w)));
  }
  for (let i = 0; i <= T; i++) { const t = v.norm(v.sub(pos[min(T, i + 1)], pos[max(0, i - 1)])); let w = v.norm(v.cross(nor[i], t)); if (w[1] < 0) w = v.mul(w, -1); const n = v.norm(v.cross(t, w)); nor[i] = v.dot(n, nor[i]) < 0 ? v.mul(n, -1) : n; wid.push(w); }
  /* şerit kendi üstüne katlanmasın: genişlik yönü boyuna yumuşatılır */
  { const W2 = avg(wid, 5); for (let i = 0; i <= T; i++) { const t = v.norm(v.sub(pos[min(T, i + 1)], pos[max(0, i - 1)])), w = v.norm(v.mad(W2[i], t, -v.dot(W2[i], t))), n = v.norm(v.cross(t, w)); wid[i] = w; nor[i] = v.dot(n, nor[i]) < 0 ? v.mul(n, -1) : n; } }
  if (q.tw) for (let i = 0; i <= T; i++) { const s = i / T * 49.5, a = q.tw * smooth(20, 25, s) * smooth(44, 33, s), c = Math.cos(a), k = Math.sin(a), n = nor[i], w = wid[i]; wid[i] = v.add(v.mul(w, c), v.mul(n, -k)); nor[i] = v.add(v.mul(n, c), v.mul(w, k)); }
  return { pos, nor, wid, T, apex: 23.5 + (q.steal || 0), dim: q.dim || [] };
};
/* enine biçim: lateral krus dışa konveks, sefalik kenarı scroll'a doğru içe kıvrılır; kıkırdak doğal kenarına doğru incelir */
const bendOf = (s, t) => -(.012 + .034 * smooth(18, 25, s) + .008 * smooth(28, 36, s)) * t * t - .05 * max(0, t - 2.8) ** 2 * smooth(17, 25, s);
RS.llcThk = (s, t) => lerp(.13, .43, smooth(-.15, 1.7, min(t - RS.LLC.ca(s), RS.LLC.ce(s) - t, s * .8 + .3, 49.8 - s)));
RS.llcMap = (c, th) => (s, t, o) => {
  const u = clamp(s / 49.5 * c.T, 0, c.T - .001), i = u | 0, f = u - i, p = v.mix(c.pos[i], c.pos[i + 1], f), n = v.norm(v.mix(c.nor[i], c.nor[i + 1], f)), w = v.norm(v.mix(c.wid[i], c.wid[i + 1], f));
  let b = bendOf(s, t); for (const d of c.dim) { const r = (s - d[0]) ** 2 + (t - d[1]) ** 2; if (r < 6) b -= d[2] * Math.exp(-r / .75); }
  const q = v.mad(v.mad(p, w, t), n, b), h = th ?? RS.llcThk(s, t);
  for (let k = 0; k < 3; k++) { o[k] = q[k] + n[k] * h; o[k + 3] = q[k] - n[k] * h; }
};
/* Vestibüler astar: kıkırdağın alt yüzüne yapışık deri ve mukoza. Kıkırdak kenarını geçince aşağı döner; şerit çıkarılınca altından bu görünür. */
RS.llcLin = c0 => { const c = { T: c0.T, dim: [], pos: avg(c0.pos, 9), nor: avg(avg(c0.nor, 9), 5), wid: avg(avg(c0.wid, 9), 5) }, m = RS.llcMap(c, .3), q = [0, 0, 0, 0, 0, 0]; return (s, t, o) => { m(clamp(s, .2, 49.3), t, q); const a = RS.LLC.ca(s), e = RS.LLC.ce(s), out = max(0, a + .25 - t, t - e + .35), d = .28 + min(3.2, out * .42 + out * out * .16), n = v.norm([q[0] - q[3], q[1] - q[4], q[2] - q[5]]); for (let k = 0; k < 3; k++) { o[k] = q[k + 3] - n[k] * d; o[k + 3] = o[k] - n[k] * .5; } }; };
RS.llcLinR = () => { const a = [], b = []; for (let s = 11; s <= 49.4; s += 1.2) { const k = smooth(10, 16, s); a.push([s, RS.LLC.ca(s) * lerp(.2, 1, k) - k * lerp(.3, 2.2, smooth(15, 26, s))]); b.push([s, RS.LLC.ce(s) * lerp(.2, 1, k) + k * lerp(1.2, 2.6, smooth(12, 23, s))]); } return { o: [...a, ...b.reverse()], h: [] }; };

/* Medial kruslar arası cep: strut ya da SEG konurken orta hattaki yumuşak doku greftin arkasına kadar diseke edilir.
   Greftsiz halde interdomal doku krusların arasında, kaudal kenardan 2 mm kadar geride durur.
   Doku, krusların iç yüzünü ve greftin kaudal kenarını açıkta bırakacak derinliğe çekilir. Dönen f(p) noktayı yerinde değiştirir. */
RS.pocket = D => {
  const G = D.placed.filter(g => ['strut', 'seg'].includes(D.rol(g))), sh = !G.length; /* greft yoksa doku yalnızca krusların kaudal kenarından biraz geride durur */
  const sx = D.sx || 0, O = D.beds.strut.O, U = D.beds.strut.U, W = D.beds.strut.W, uw = p => [v.dot(v.sub(p, O), U), v.dot(v.sub(p, O), W)], q = [0, 0, 0, 0, 0, 0], SS = [4, 8, 12, 16, 20, 23.5];
  const side = [1, -1].map(sg => { const mp = RS.llcMap(D.curves[sg > 0 ? 'L' : 'R']), K = [], T = { x0: [], w0: [], x1: [], w1: [] }; for (const s of SS) { const h = RS.LLC.half(s); mp(s, 0, q); K.push(uw(q)[0]); mp(s, h, q); T.x0.push(min(abs(q[0] - sx), abs(q[3] - sx))); T.w0.push(uw(q)[1]); mp(s, -h * .88, q); T.x1.push(min(abs(q[0] - sx), abs(q[3] - sx))); T.w1.push(uw(q)[1]); } return Object.assign(u => ({ x0: RS.interp(u, K, T.x0), w0: RS.interp(u, K, T.w0), x1: RS.interp(u, K, T.x1), w1: RS.interp(u, K, T.w1) }), { K }); });
  /* greftin kaudal kenarı: u boyunca en küçük w; hx: orta hattan dış yüzüne uzaklık */
  const EU = [], EW = []; let hx = .65; const out = G.map(g => { const ps = RS.pose(D.beds[g.place.bed], g.place); hx = max(hx, abs(ps.O[0]) + g.th / 2); return RS.R.resample([...g.r.o, g.r.o[0]], .5).map(a => uw(v.add(ps.O, v.add(v.mul(ps.U, a[0]), v.mul(ps.W, a[1]))))); }).flat();
  const uD = (side[0].K[5] + side[1].K[5]) / 2; for (let u = -4; u <= 18; u++) { let w = 99; for (const e of out) if (abs(e[0] - u) < .8) w = min(w, e[1]); if (w > 90 && EW.length && EW[EW.length - 1] < 90) w = EW[EW.length - 1] - .7; /* greftin ucundan sonra cep yavaş kapanır */ EU.push(u); EW.push(w); }
  /* Domlar arasındaki sırt alçalır, sonra doku krusların kaudal kenarından (greft varsa greftin arkasına kadar) geriye alınır. İkisi de noktaların sırasını korur; doku kendi üstüne katlanmaz */
  return p => {
    const [u, w] = uw(p), ax = abs(p[0] - sx); if (ax > 7 || u < -6 || w > (sh ? 4.5 : 9)) return; const c = side[p[0] < sx ? 1 : 0](min(u, uD)), k = smooth(c.x1 + .6, c.x1 - .2, ax); if (k <= 0) return;
    const e = sh ? 0 : RS.interp(min(u, uD), EU, EW.map(q => q > 90 ? c.w0 : q)), deep = sh ? lerp(c.w1, c.w0, .5 + .16 * Math.sin(u * 1.1 + ax) + .1 * Math.sin(u * 2.3 - p[0] * 1.7)) + .35 * max(0, 1 - ax / 2) : max(c.w0 + .3, min(e + 2.8, 9));
    const wall = lerp(c.w0 + .5, c.w1 + .5, clamp((ax - c.x0) / max(.3, c.x1 - c.x0))), hw = sh ? max(.4, c.x0 - .9) : hx + .5, d = max(0, lerp(deep, wall, smooth(hw, hw + .9, ax)) - w) * k, b = -max(0, u - uD + 2.4) * .72 * k * (sh ? smooth(4.5, 2.2, w + d) : smooth(9, 5, w + d));
    p[1] += W[1] * d + U[1] * b; p[2] += W[2] * d + U[2] * b;
  };
};

/* ================= Greft yatakları: düzlem + başlangıç duruşu ================= */
/* her yatak: {O,U,W,N}: yerel (u,w) -> O+u*U+w*W, kalınlık N boyunca */
RS.beds = (B, sep, tip) => {
  const Zd = tip.Zn || B.Zd, dv = tip.dv, sx = tip.sx || 0, onS = dv ? (z, y) => RS.devAt(dv, z, y) : null, onC = sx ? () => sx : null, mid = 17, slope = v.norm([0, -1, (Zd(12) - Zd(24)) / 12]), perp = [0, slope[2], -slope[1]], o = {};
  const dome = tip.dome, c = [0, dome[1] - 4.8, dome[2] - 1.2];
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', yan = s > 0 ? 'Sol' : 'Sağ';
    o['spr' + n] = { ad: yan + ' spreader yatağı', rol: 'spreader', O: [s * 1.25, mid, Zd(mid) - 2.4], U: slope, W: perp, N: [s, 0, 0], s, dx: onS };
    o['seg' + n] = { ad: `Kaudal septum, ${yan.toLowerCase()} yüz (SEG)`, rol: 'seg', O: [s * 1.25, 1.5, 119.5], U: v.norm([0, -.35, .94]), W: v.norm([0, .94, .35]), N: [s, 0, 0], s, dx: onS };
    o['rim' + n] = { ad: yan + ' alar rim cebi', rol: 'rim', O: [s * 11.6, -.6, 119.2], U: v.norm([s * .45, -.25, -.86]), W: v.norm([s * .1, .95, -.2]), N: v.norm([s * .86, 0, .45]), s };
    o['lcs' + n] = { ad: yan + ' lateral krus altı (strut)', rol: 'lcs', O: [s * 10.9, 6.6, 118.9], U: v.norm([s * .5, .2, -.85]), W: v.norm([-s * .2, .97, .1]), N: v.norm([s * .84, .1, .5]), s };
    o['bat' + n] = { ad: yan + ' alar batten cebi', rol: 'batten', O: [s * 14.4, 9.4, 115.4], U: v.norm([s * .25, -.45, -.85]), W: v.norm([-s * .3, .85, -.45]), N: v.norm([s * .9, .3, .32]), s };
  }
  o.segC = { ad: 'Kaudal septum, uç uca (SEG)', rol: 'seg', O: [0, .5, 121.5], U: v.norm([0, -.35, .94]), W: v.norm([0, .94, .35]), N: [1, 0, 0], s: 0, dx: onS };
  o.strut = { ad: 'Medial kruslar arası (kolumellar strut)', rol: 'strut', O: B.disp([0, -6, 118.6], { tip: B.pre.tip }), U: v.norm([0, .32, .95]), W: v.norm([0, .95, -.32]), N: [1, 0, 0], s: 0, dx: onC };
  o.shield = { ad: 'İnfratip lobül (shield)', rol: 'shield', O: v.add(c, [0, -.6, 1.6]), U: v.norm([0, .62, .78]), W: [1, 0, 0], N: v.norm([0, -.78, .62]), s: 0, dx: onC };
  o.cap = { ad: 'Dom üstü (cap)', rol: 'cap', O: [0, dome[1] + .6, dome[2] + 1.0], U: [1, 0, 0], W: v.norm([0, .85, -.53]), N: v.norm([0, .53, .85]), s: 0, dx: onC };
  o.onlay = { ad: 'Dorsum üstü (onlay)', rol: 'onlay', O: [0, mid, tip.Zn(mid) + .9], U: slope, W: [1, 0, 0], N: v.mul(perp, 1), s: 0, dx: onS && ((z, y) => onS(z - 1.5, y)) };
  if (o.onlay.N[2] < 0) o.onlay.N = v.mul(o.onlay.N, -1); return o;
};
RS.pose = (bed, g) => { const c = cos(g.rot), s = sin(g.rot), f = g.flip ? -1 : 1; const U = v.add(v.mul(bed.U, c), v.mul(bed.W, s)), W = v.mul(v.add(v.mul(bed.U, -s), v.mul(bed.W, c)), f), O = v.add(v.add(bed.O, v.mul(bed.U, g.du)), v.add(v.mul(bed.W, g.dv), v.mul(bed.N, g.dn || 0))); return { O, U, W, N: bed.N, dx: bed.dx }; };
RS.graftMap = (ps, th) => (a, b, o) => { for (let k = 0; k < 3; k++) { const c = ps.O[k] + ps.U[k] * a + ps.W[k] * b; o[k] = c + ps.N[k] * th; o[k + 3] = c - ps.N[k] * th; } /* septuma yaslanan greft onun eğrisini izler */ if (ps.dx) { const d = ps.dx((o[2] + o[5]) / 2, (o[1] + o[4]) / 2); o[0] += d; o[3] += d; } };

/* ================= Greft şablonları (mm) ================= */
const box = (L, W, r = .5) => ({ o: [[-L / 2 + r, -W / 2], [L / 2 - r, -W / 2], [L / 2, -W / 2 + r], [L / 2, W / 2 - r], [L / 2 - r, W / 2], [-L / 2 + r, W / 2], [-L / 2, W / 2 - r], [-L / 2, -W / 2 + r]], h: [] });
RS.TPL = {
  spr: { ad: 'Spreader', L: 24, W: 3.5, f: (L, W) => ({ o: [[-L / 2, -W / 2 + .8], [-L / 2 + 2, -W / 2], [L / 2 - .5, -W / 2], [L / 2, -W / 2 + .5], [L / 2, W / 2], [-L / 2, W / 2]], h: [] }) },
  seg: { ad: 'Septal extension (SEG)', L: 20, W: 10, f: (L, W) => ({ o: RS.R.spline([[-L / 2, -W * .32], [0, -W * .42], [L / 2 - 1.5, -W * .22], [L / 2, W * .1], [L / 2 - 1.8, W * .42], [0, W / 2], [-L / 2, W * .42], [-L / 2, -W * .32]], 5).slice(0, -1), h: [] }) },
  str: { ad: 'Kolumellar strut', L: 20, W: 3.5, f: (L, W) => box(L, W) },
  shd: { ad: 'Shield (Sheen)', L: 11, W: 8, f: (L, W) => ({ o: RS.R.spline([[-L / 2, -W * .22], [0, -W * .36], [L / 2 - 1, -W / 2], [L / 2, -W * .3], [L / 2 - .3, 0], [L / 2, W * .3], [L / 2 - 1, W / 2], [0, W * .36], [-L / 2, W * .22], [-L / 2 - .3, 0], [-L / 2, -W * .22]], 4).slice(0, -1), h: [] }) },
  cap: { ad: 'Cap', L: 9, W: 4, f: (L, W) => box(L, W, 1.4) },
  rim: { ad: 'Alar rim', L: 14, W: 2.5, f: (L, W) => box(L, W, .8) },
  lcs: { ad: 'Lateral krus strut', L: 22, W: 3.5, f: (L, W) => box(L, W, .8) },
  bat: { ad: 'Alar batten', L: 15, W: 7, f: (L, W) => box(L, W, 2) }
};
}
