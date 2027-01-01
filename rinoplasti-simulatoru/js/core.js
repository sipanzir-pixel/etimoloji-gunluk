/* Çekirdek: matematik, çokgen kesme (Clipper), levha örgüsü, doku malzemeleri */
const RS = window.RS = {};
{
const { min, max, abs, sqrt, floor, ceil, round, PI, hypot, exp } = Math;
RS.clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
RS.lerp = (a, b, t) => a + (b - a) * t;
RS.smooth = (a, b, x) => { const t = RS.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
RS.interp = (x, xs, ys) => {
  const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
  let i = 1; while (xs[i] < x) i++;
  return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
};
/* tekdüze C1 ara değerleme (dorsum profilleri için) */
RS.curve = (x, xs, ys) => {
  const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
  let i = 1; while (xs[i] < x) i++;
  const h = xs[i] - xs[i - 1], t = (x - xs[i - 1]) / h;
  const m = k => k <= 0 ? (ys[1] - ys[0]) / (xs[1] - xs[0]) : k >= n - 1 ? (ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]) : (ys[k + 1] - ys[k - 1]) / (xs[k + 1] - xs[k - 1]);
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i - 1] + (t3 - 2 * t2 + t) * h * m(i - 1) + (3 * t2 - 2 * t3) * ys[i] + (t3 - t2) * h * m(i);
};
const v = RS.v = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => hypot(a[0], a[1], a[2]),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
};
RS.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- 2B bölgeler: {o:[[x,y]..], h:[[[x,y]..]..]} ---------- */
const S = 1000, CL = ClipperLib;
const toC = p => p.map(q => ({ X: round(q[0] * S), Y: round(q[1] * S) }));
const frC = p => p.map(q => [q.X / S, q.Y / S]);
const treeRegions = tree => {
  const out = [];
  const walk = n => { for (const c of n.Childs()) { if (!c.IsHole()) out.push({ o: frC(c.Contour()), h: c.Childs().map(k => frC(k.Contour())) }); walk(c); } };
  walk(tree); return out;
};
const run = (op, subj, clip) => {
  const c = new CL.Clipper();
  for (const r of subj) { c.AddPath(toC(r.o), CL.PolyType.ptSubject, true); for (const h of r.h || []) c.AddPath(toC(h), CL.PolyType.ptSubject, true); }
  for (const p of clip) c.AddPath(p, CL.PolyType.ptClip, true);
  const t = new CL.PolyTree(); c.Execute(op, t, CL.PolyFillType.pftEvenOdd, CL.PolyFillType.pftNonZero); return treeRegions(t);
};
const buf = (path, w, closed) => {
  const o = new CL.ClipperOffset(2, 20); const out = new CL.Paths();
  o.AddPath(toC(path), CL.JoinType.jtRound, closed ? CL.EndType.etClosedPolygon : CL.EndType.etOpenRound); o.Execute(out, w * S); return out;
};
RS.R = {
  area1: p => { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; },
  area: r => abs(RS.R.area1(r.o)) - (r.h || []).reduce((s, h) => s + abs(RS.R.area1(h)), 0),
  slit: (r, path, w = .12) => run(CL.ClipType.ctDifference, [r], buf(path, w)).filter(q => RS.R.area(q) > .25),
  diff: (r, polys) => run(CL.ClipType.ctDifference, [r], polys.map(toC)).filter(q => RS.R.area(q) > .25),
  inter: (r, polys) => run(CL.ClipType.ctIntersection, [r], polys.map(toC)).filter(q => RS.R.area(q) > .05),
  union: rs => run(CL.ClipType.ctUnion, rs, []),
  grow: (p, w) => buf(p, w, true).map(frC),
  bbox: r => { let a = [1e9, 1e9, -1e9, -1e9]; for (const p of r.o) { a[0] = min(a[0], p[0]); a[1] = min(a[1], p[1]); a[2] = max(a[2], p[0]); a[3] = max(a[3], p[1]); } return a; },
  in1: (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; },
  has: (r, x, y) => RS.R.in1(r.o, x, y) && !(r.h || []).some(h => RS.R.in1(h, x, y)),
  segd: (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = RS.clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)); return hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); },
  pathd: (p, path) => { let d = 1e9; for (let i = 1; i < path.length; i++) d = min(d, RS.R.segd(p, path[i - 1], path[i])); return d; },
  resample: (path, h, closed) => {
    const out = [], n = path.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = path[i], b = path[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), k = max(1, ceil(l / h)); for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); }
    if (!closed) out.push(path[n - 1]); return out;
  },
  len: p => { let l = 0; for (let i = 1; i < p.length; i++) l += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; },
  sub: (p, L) => { const o = [p[0]]; let l = 0; for (let i = 1; i < p.length; i++) { const d = hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l + d >= L) { const t = (L - l) / d; o.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]); return o; } l += d; o.push(p[i]); } return o; },
  at: (p, L) => { const q = RS.R.sub(p, max(1e-4, L)); return q[q.length - 1]; },
  /* Catmull-Rom ile kontrol noktalarından yumuşak yol */
  spline: (P, k = 10) => {
    const o = [], n = P.length; if (n < 3) return P.slice();
    for (let i = 0; i < n - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n - 1, i + 2)];
      for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; o.push(b.map((_, m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3))); } }
    o.push(P[n - 1]); return o;
  },
  /* en küçük alanlı dikdörtgen: uzun eksen açısı, boy, en */
  obb: r => {
    let best = null; for (let k = 0; k < 90; k++) { const a = k * PI / 90, c = Math.cos(a), s = Math.sin(a); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of r.o) { const x = p[0] * c + p[1] * s, y = -p[0] * s + p[1] * c; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
      const A = (x1 - x0) * (y1 - y0); if (!best || A < best.A) best = { A, a, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; }
    let { a, w, h, cx, cy } = best; const c = Math.cos(a), s = Math.sin(a), C = [cx * c - cy * s, cx * s + cy * c]; if (h > w) { a += PI / 2;[w, h] = [h, w]; } return { a, L: w, W: h, c: C };
  },
  xform: (r, a, dx, dy, flip) => { const c = Math.cos(a), s = Math.sin(a), f = p => { const x = p[0], y = flip ? -p[1] : p[1]; return [x * c - y * s + dx, x * s + y * c + dy]; }; return { o: r.o.map(f), h: (r.h || []).map(q => q.map(f)) }; }
};

/* ---------- Levha örgüsü: 2B bölge + map(u,v)->üst/alt yüz ---------- */
/* map(u,v,out): out[0..2] üst, out[3..5] alt */
RS.sheet = (T, regions, map, { h = .8, edge = .45, nat } = {}) => {
  /* nat(u, w): doğal (kesilmemiş) kenar; kesi yüzü malzemesi yerine üst yüzün malzemesini alır */
  const P = [], N = [], U = [], I = [], IN = [], W = [], SD = [], A = new Float64Array(6), B = new Float64Array(6), C = new Float64Array(6);
  const e = .15, vert = (u, w, side) => {
    map(u, w, A); map(u + e, w, B); map(u, w + e, C); const o = side ? 3 : 0;
    let ax = B[o] - A[o], ay = B[o + 1] - A[o + 1], az = B[o + 2] - A[o + 2], bx = C[o] - A[o], by = C[o + 1] - A[o + 1], bz = C[o + 2] - A[o + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; if (hypot(nx, ny, nz) < 1e-6) { nx = A[0] - A[3]; ny = A[1] - A[4]; nz = A[2] - A[5]; } const s = (nx * (A[0] - A[3]) + ny * (A[1] - A[4]) + nz * (A[2] - A[5])) >= 0 ? 1 : -1, l = (side ? -s : s) / (hypot(nx, ny, nz) || 1);
    P.push(A[o], A[o + 1], A[o + 2]); N.push(nx * l, ny * l, nz * l); U.push(u, w); SD.push(side ? -1 : 1); return P.length / 3 - 1;
  };
  /* yüzey yönü: (du x dv) üst yüze bakıyor mu */
  const tri = (a, b, c, side) => { I.push(...(flipOf() !== !!side ? [a, c, b] : [a, b, c])); };
  let flip = null; const flipOf = () => flip;
  for (const r of regions) {
    const bb = RS.R.bbox(r), i0 = floor(bb[0] / h), i1 = ceil(bb[2] / h), j0 = floor(bb[1] / h), j1 = ceil(bb[3] / h), nx = i1 - i0, mark = new Set(), key = (i, j) => (j - j0) * (nx + 1) + (i - i0);
    { const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2; map(cx, cy, A); map(cx + e, cy, B); map(cx, cy + e, C); const n = v.cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]); flip = v.dot(n, [A[0] - A[3], A[1] - A[4], A[2] - A[5]]) < 0; }
    const conts = [r.o, ...(r.h || [])];
    for (const c of conts) for (let k = 0; k < c.length; k++) { const a = c[k], b = c[(k + 1) % c.length], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / (h * .2))); for (let q = 0; q <= n; q++) { const x = (a[0] + (b[0] - a[0]) * q / n) / h, y = (a[1] + (b[1] - a[1]) * q / n) / h, i = floor(x), j = floor(y); mark.add(key(i, j)); if (x - i < .06) mark.add(key(i - 1, j)); if (x - i > .94) mark.add(key(i + 1, j)); if (y - j < .06) mark.add(key(i, j - 1)); if (y - j > .94) mark.add(key(i, j + 1)); } }
    const top = new Map(), bot = new Map(), gv = (i, j, s) => { const m = s ? bot : top, k = key(i, j); let q = m.get(k); if (q === undefined) m.set(k, q = vert(i * h, j * h, s)); return q; };
    for (let j = j0; j < j1; j++) {
      let strip = null;
      for (let i = i0; i < i1; i++) {
        if (!mark.has(key(i, j))) { if (RS.R.has(r, (i + .5) * h, (j + .5) * h)) for (let s = 0; s < 2; s++) { const a = gv(i, j, s), b = gv(i + 1, j, s), c = gv(i + 1, j + 1, s), d = gv(i, j + 1, s); tri(a, b, c, s); tri(a, c, d, s); } continue; }
        if (!strip) strip = run(CL.ClipType.ctIntersection, [r], [toC([[bb[0] - 1, j * h], [bb[2] + 1, j * h], [bb[2] + 1, (j + 1) * h], [bb[0] - 1, (j + 1) * h]])]);
        const x0 = i * h, x1 = (i + 1) * h, near = strip.filter(q => { const b = RS.R.bbox(q); return b[2] > x0 && b[0] < x1; }); if (!near.length) continue;
        for (const q of run(CL.ClipType.ctIntersection, near, [toC([[x0, j * h - 1], [x1, j * h - 1], [x1, (j + 1) * h + 1], [x0, (j + 1) * h + 1]])])) {
          const cv = q.o.map(p => new T.Vector2(p[0], p[1])), hv = q.h.map(k => k.map(p => new T.Vector2(p[0], p[1]))); if (cv.length < 3) continue;
          if (T.ShapeUtils.isClockWise(cv)) cv.reverse(); hv.forEach(k => { if (!T.ShapeUtils.isClockWise(k)) k.reverse(); });
          const all = cv.concat(...hv), f = T.ShapeUtils.triangulateShape(cv, hv);
          for (let s = 0; s < 2; s++) { const id = all.map(p => vert(p.x, p.y, s)); for (const t of f) tri(id[t[0]], id[t[1]], id[t[2]], s); }
        }
      }
    }
    for (const c0 of conts) {
      const c = RS.R.resample(c0, edge, true), n = c.length, t = [], b = [], nn = [];
      for (let k = 0; k < n; k++) { map(c[k][0], c[k][1], A); t.push([A[0], A[1], A[2]]); b.push([A[3], A[4], A[5]]); }
      for (let k = 0; k < n; k++) nn.push(v.norm(v.cross(v.sub(t[(k + 1) % n], t[k]), v.sub(b[k], t[k]))));
      const ccw = (RS.R.area1(c) > 0) !== (c0 !== r.o), sg = 1;
      for (let k = 0; k < n; k++) {
        const k2 = (k + 1) % n, p = nn[(k + n - 1) % n], q = nn[k2], m = nn[k];
        const n1 = v.dot(p, m) > .7 ? v.norm(v.add(p, m)) : m, n2 = v.dot(q, m) > .7 ? v.norm(v.add(q, m)) : m, base = P.length / 3;
        /* dış yön denetimi: çokgenin dışına bakan 2B normal */
        const dx = c[k2][0] - c[k][0], dy = c[k2][1] - c[k][1], ox = ccw ? dy : -dy, oy = ccw ? -dx : dx, l = hypot(ox, oy) || 1; map(c[k][0] + ox / l * .05 * (c0 === r.o ? 1 : -1) * 1, c[k][1] + oy / l * .05 * (c0 === r.o ? 1 : -1), B);
        const outv = [B[0] - t[k][0], B[1] - t[k][1], B[2] - t[k][2]], g = v.dot(outv, m) * sg >= 0 ? 1 : -1;
        P.push(...t[k], ...t[k2], ...b[k2], ...b[k]); for (const z of [n1, n2, n2, n1]) N.push(z[0] * g, z[1] * g, z[2] * g); U.push(...c[k], ...c[k2], ...c[k2], ...c[k]); SD.push(1, 1, -1, -1);
        (nat && nat((c[k][0] + c[k2][0]) / 2, (c[k][1] + c[k2][1]) / 2) ? IN : W).push(...(g > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
      }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setIndex(I.concat(IN, W)); g.addGroup(0, I.length + IN.length, 0); g.addGroup(I.length + IN.length, W.length, 1); g.userData.side = SD; return g;
};

/* ---------- Ayrıntı dokusu (döşenebilir): R fbm, G gözenek, B damar, A ince tane ---------- */
RS.detailTexture = (T, n = 512) => {
  const rnd = RS.rng(7), grid = m => { const g = new Float32Array(m * m); for (let i = 0; i < g.length; i++) g[i] = rnd(); return g; };
  const vn = (g, m, x, y) => { const X = x * m, Y = y * m, i = floor(X), j = floor(Y), fx = X - i, fy = Y - j, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy), a = (i % m + m) % m, b = (a + 1) % m, c = ((j % m + m) % m) * m, d = (((j + 1) % m + m) % m) * m; return (g[a + c] * (1 - u) + g[b + c] * u) * (1 - w) + (g[a + d] * (1 - u) + g[b + d] * u) * w; };
  const os = [4, 8, 16, 32, 64, 128].map(m => [m, grid(m)]), rs = [3, 6, 12, 24].map(m => [m, grid(m)]), wa = [5, 10].map(m => [m, grid(m), grid(m)]);
  const k = 46, px = grid(k), py = grid(k), pr = grid(k), D = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, w = y / n; let f = 0, a = .5; for (const [m, g] of os) { f += a * vn(g, m, u, w); a *= .5; }
    let dx = 0, dy = 0; for (const [m, g, g2] of wa) { dx += (vn(g, m, u, w) - .5) * .12 * 5 / m; dy += (vn(g2, m, u, w) - .5) * .12 * 5 / m; }
    let r = 0; a = .6; for (const [m, g] of rs) { const q = 1 - abs(vn(g, m, u + dx, w + dy) * 2 - 1); r = max(r, a * Math.pow(q, 14)); a *= .85; }
    const cx = u * k, cy = w * k, ci = floor(cx), cj = floor(cy); let d1 = 9, pz = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = ((ci + i + k) % k) + ((cj + j + k) % k) * k, ex = ci + i + px[q] - cx, ey = cj + j + py[q] - cy, d = ex * ex + ey * ey; if (d < d1) { d1 = d; pz = pr[q]; } }
    const o = (y * n + x) * 4; D[o] = 255 * RS.clamp(f * 1.35 - .17); D[o + 1] = 255 * RS.clamp(1 - exp(-d1 * 14) * (.35 + .65 * pz)); D[o + 2] = 255 * RS.clamp(r * 1.6); D[o + 3] = 255 * rnd();
  }
  const t = new T.DataTexture(D, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};

/* ---------- Islak doku malzemesi ---------- */
RS.uBlood = { value: 0 };
/* ben konumları (dinlenme koordinatı, w: yarıçap); uSkin: [benekli kızarıklık, çil, kılcal damar] */
RS.noMole = T => RS.mole0 || (RS.mole0 = Array.from({ length: 5 }, () => new T.Vector4(0, 0, -999, .01)));
RS.tissue = (T, det, o) => {
  const m = new T.MeshPhysicalMaterial({ color: o.color, roughness: o.rough ?? .45, metalness: 0, clearcoat: o.coat ?? 0, clearcoatRoughness: o.coatR ?? .18, sheen: o.sheen ?? 0, sheenRoughness: .5, sheenColor: new T.Color(o.sheenC || '#fff'), specularIntensity: o.spec ?? .6, side: o.side ?? T.FrontSide, vertexColors: !!o.vc, transparent: !!o.transparent, opacity: o.opacity ?? 1, envMapIntensity: o.env ?? .55 });
  const U = m.userData.u = {
    uDet: { value: det }, uC2: { value: new T.Color(o.c2 || o.color) }, uC2a: { value: o.c2a ?? 0 }, uVes: { value: new T.Color(o.ves || '#a02020') }, uVesA: { value: o.vesA ?? 0 },
    uSc: { value: new T.Vector3(...(o.scale || [.03, .09, .05])) }, uB: { value: new T.Vector3(...(o.bump || [.2, .2, 0])) }, uWrap: { value: new T.Vector3(...(o.wrap || [.3, .12, .08])) },
    uMole: { value: o.mole || RS.noMole(T) }, uSkin: { value: new T.Vector3(...(o.skin || [0, 0, 0])) },
    uWet: { value: o.wet ?? 0 }, uBlood: RS.uBlood, uBl: { value: o.blood ?? 0 }, uEdge: { value: o.edge ?? 0 }, uGrain: { value: o.grain ?? 0 }, uPer: { value: new T.Vector3(...(o.per || [0, 0, 0])) }
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRest;attribute float aSeb;varying vec3 vR;varying float vSeb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aRest;vSeb=aSeb;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vR;varying float vSeb;uniform vec4 uMole[5];uniform vec3 uSkin,uPer;uniform sampler2D uDet;uniform vec3 uC2,uVes,uSc,uB,uWrap;uniform float uC2a,uVesA,uWet,uEdge,uGrain,uBlood,uBl;float bld,pr=0.;
vec3 tw;vec4 tri(vec3 p,float s){return texture2D(uDet,p.yz*s)*tw.x+texture2D(uDet,p.zx*s+.37)*tw.y+texture2D(uDet,p.xy*s+.71)*tw.z;}
float hgt(vec3 p){vec4 a=tri(p,uSc.x),b=tri(p,uSc.y);return a.r*uB.x*6.+b.g*uB.y*1.4*max(0.,1.+vSeb*1.5)+a.b*uB.z*2.;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 rn=cross(dFdx(vR),dFdy(vR));tw=pow(abs(rn/(length(rn)+1e-9)),vec3(4.));tw/=dot(tw,vec3(1.))+1e-6;
vec4 dA=tri(vR,uSc.x),dB=tri(vR,uSc.z),dC=tri(vR,uSc.y);
diffuseColor.rgb=mix(diffuseColor.rgb,uC2,uC2a*smoothstep(.35,.75,dA.r));
diffuseColor.rgb=mix(diffuseColor.rgb,uVes,uVesA*smoothstep(.2,.8,dB.b)*(.4+.6*dA.r));
diffuseColor.rgb*=1.-uGrain*(1.-dC.g)*max(0.,1.+vSeb*1.3)-uGrain*.35*(dA.r-.5);
if(uSkin.x>0.){diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,.86,.82),uSkin.x*(smoothstep(.42,.72,dB.r)*.6+smoothstep(.5,.85,dA.r)*.4));
float fm=exp(-pow((abs(vR.x)-20.)/24.,2.)-pow((vR.y-9.)/15.,2.))*smoothstep(-16.,-8.,vR.y);if(uSkin.y>0.){vec4 dF=tri(vR,.0135);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.47,.36),uSkin.y*fm*smoothstep(.34,.62,1.-dF.g)*smoothstep(.32,.6,dA.r));}
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.07,.06),uSkin.z*max(0.,vSeb)*.8*smoothstep(.66,1.,dC.b)*smoothstep(.45,.7,dA.r));
for(int i=0;i<5;i++){float md=distance(vR,uMole[i].xyz)/uMole[i].w;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.032,.018),.82*smoothstep(1.15,.7,md+(dC.r-.5)*.5));}}
if(uPer.x>0.){/* kıkırdak üstünde ince zar, kılcal damar; doğal kenarda yumuşak doku artığı */float ed=clamp(vSeb,0.,1.);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.80,.72),uPer.y*(ed*.55+.5*smoothstep(.45,.8,dA.r)*smoothstep(.3,.7,dB.r)));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.045,.05),uPer.z*(.25+.75*ed)*smoothstep(.55,.95,dB.b)*smoothstep(.3,.65,dA.r));
pr=uPer.x*smoothstep(.42,.95,ed*1.05+(dA.r-.5)*.8+(dC.r-.5)*.3);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.47,.085,.07),vec3(.60,.26,.15),smoothstep(.45,.8,dC.r)),pr*.85);}
float bk=uBlood*uBl;bld=smoothstep(1.02-bk,1.16-bk*.85,dA.r*.62+dB.r*.3+dC.r*.22);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.008,.012),bld*.86);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.+(.5-dA.r)*uWet*1.4),.06,1.);roughnessFactor=mix(roughnessFactor,.12,bld*.8);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 rx=dFdx(vR),ry=dFdy(vR);float h0=hgt(vR);vec2 dh=vec2(hgt(vR+rx)-h0,hgt(vR+ry)-h0);
vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);float fade=1./(1.+dot(sx,sx)*4.);normal=normalize(abs(dt)*normal-gr*fade);}`)
      .replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `{float nl=dot(geometryNormal,directLight.direction);vec3 iw=clamp((vec3(nl)+uWrap)/((1.+uWrap)*(1.+uWrap)),0.,1.)*directLight.color;reflectedLight.directDiffuse+=iw*BRDF_Lambert(material.diffuseColor);}`))
      .replace('#include <opaque_fragment>', `{float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=uEdge*fr*diffuseColor.rgb;}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tissue'; return m;
};
/* geometriye dokunun yapışacağı dinlenme konumunu ekle */
RS.rest = (T, g, arr) => { g.setAttribute('aRest', arr ? new T.BufferAttribute(arr, 3) : g.attributes.position.clone()); return g; };
}
