/* Aletin duruşu: sap, görünen dokulara girmeyen en yakın yöne çevrilir.
   Görünen yüzeyler 1,25 mm'lik bir ızgaraya işlenir; alet boyunca örnekler bu ızgarada sınanır. */
{
const { min, max, abs, hypot, sqrt, ceil, exp, PI, cos, sin } = Math, v = RS.v;
const H = 1.25, O = [-62, -74, 58], N = [100, 140, 118], NX = N[0], NXY = N[0] * N[1];
/* kürede eşit dağılmış yönler */
const DIR = Array.from({ length: 420 }, (_, i) => { const y = 1 - 2 * (i + .5) / 420, r = sqrt(1 - y * y), a = i * PI * (3 - sqrt(5)); return [r * cos(a), y, r * sin(a)]; });

RS.makeAlet = A => {
  const T = A.T, ui = A.ui, occ = new Uint8Array(NXY * N[2]), Q = new T.Quaternion(), M4 = new T.Matrix4(), vx = new T.Vector3(), vy = new T.Vector3(), vz = new T.Vector3();
  let sig = -1, t0 = -1e9; const run = new Set();
  const at = (x, y, z) => { const i = (x - O[0]) / H | 0, j = (y - O[1]) / H | 0, k = (z - O[2]) / H | 0; return i < 0 || j < 0 || k < 0 || i >= NX || j >= N[1] || k >= N[2] ? 0 : occ[i + j * NX + k * NXY]; };
  /* görünen doku yüzeyleri */
  const list = () => { const M = A.M, L = [], add = o => o && o.visible && o.traverseVisible(m => { if (m.isMesh && m.geometry.attributes.position) L.push(m); }); for (const k of ['face', 'flapO', 'flapI', 'bed', 'muco', 'mucoR']) add(M[k]); for (const k of ['bone', 'ulc', 'llc', 'sept', 'graft', 'floor', 'hump']) add(M.G[k]); return L; };
  const field = force => { const now = performance.now(); if (!force && now - t0 < 220) return; const L = list(); let s = L.length + (ui.section ? .5 : 0) + (ui.skin < .5 ? .25 : 0); for (const m of L) { const g = m.geometry; s = (s * 31 + g.id * 7 + g.attributes.position.version * 3 + (g.index ? g.index.version : 0)) % 1e9; } if (s === sig && !force) return; sig = s; t0 = now; occ.fill(0); for (const m of L) put(m); };
  const put = m => { const g = m.geometry, P = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length : P.length / 3, e = m.matrixWorld.elements, mt = Array.isArray(m.material) ? m.material[0] : m.material, clip = mt.clippingPlanes && mt.clippingPlanes.length ? .02 : 1e9, w = mt.transparent && mt.opacity < .5 ? 1 : 4, V = new Float64Array(9);
    for (let t = 0; t < n; t += 3) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let c = 0; c < 3; c++) { const k = (I ? I[t + c] : t + c) * 3, a = P[k], b = P[k + 1], d = P[k + 2], x = e[0] * a + e[4] * b + e[8] * d + e[12], y = e[1] * a + e[5] * b + e[9] * d + e[13], z = e[2] * a + e[6] * b + e[10] * d + e[14]; V[c * 3] = x; V[c * 3 + 1] = y; V[c * 3 + 2] = z; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); z0 = min(z0, z); z1 = max(z1, z); }
      if (x1 < O[0] || x0 > O[0] + NX * H || y1 < O[1] || y0 > O[1] + N[1] * H || z1 < O[2] || z0 > O[2] + N[2] * H || x0 > clip) continue; const s = max(1, ceil(max(x1 - x0, y1 - y0, z1 - z0) / (H * .8)));
      for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const a = i / s, b = j / s, c = 1 - a - b, x = V[0] * c + V[3] * a + V[6] * b; if (x > clip) continue; const X = (x - O[0]) / H | 0, Y = (V[1] * c + V[4] * a + V[7] * b - O[1]) / H | 0, Z = (V[2] * c + V[5] * a + V[8] * b - O[2]) / H | 0; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= N[1] || Z >= N[2]) continue; const k = X + Y * NX + Z * NXY; if (occ[k] < w) occ[k] = w; } } };
  /* aletin boyunca kesitleri: [boy, merkez x, merkez z, yarı en x, yarı en z] */
  const prof = g => { if (g.userData.pf) return g.userData.pf; const B = [], ds = 1.4, inv = new T.Matrix4(); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); g.traverse(m => { if (!m.isMesh) return; const k = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld), G = m.geometry, P = G.attributes.position, I = G.index ? G.index.array : Array.from({ length: P.count }, (_, i) => i), W = []; for (let i = 0; i < P.count; i++) W.push(vx.fromBufferAttribute(P, i).applyMatrix4(k).toArray()); for (let t = 0; t < I.length; t += 3) for (let c = 0; c < 3; c++) { const a = W[I[t + c]], b = W[I[t + (c + 1) % 3]], n = ceil(abs(a[1] - b[1]) / ds) || 1; for (let i = 0; i <= n; i++) { const q = v.mix(a, b, i / n), j = q[1] / ds | 0; if (q[1] < 0 || j > 110) continue; const r = B[j] || (B[j] = [1e9, -1e9, 1e9, -1e9]); r[0] = min(r[0], q[0]); r[1] = max(r[1], q[0]); r[2] = min(r[2], q[2]); r[3] = max(r[3], q[2]); } } });
    const o = []; B.forEach((r, j) => o.push([(j + .5) * ds, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, (r[3] - r[2]) / 2])); return g.userData.pf = o; };
  const basis = (y, xh) => { const x = v.norm(v.sub(xh, v.mul(y, v.dot(xh, y)))); return [x, y, v.cross(x, y)]; };
  /* dokuya giren örnek sayısı. Uçtaki ilk s0 mm dokuya değer, sayılmaz */
  const hits = (pf, p, [X, Y, Z], k, s0, lim = 1e9) => { let c = 0; for (const q of pf) { const s = q[0] * k; if (s < s0) continue; const a = q[1] * k, b = q[2] * k, x = p[0] + X[0] * a + Y[0] * s + Z[0] * b, y = p[1] + X[1] * a + Y[1] * s + Z[1] * b, z = p[2] + X[2] * a + Y[2] * s + Z[2] * b; c += at(x, y, z); if (s > s0 + 4) { const h = q[3] * k, d = q[4] * k; c += .5 * (at(x + X[0] * h, y + X[1] * h, z + X[2] * h) + at(x - X[0] * h, y - X[1] * h, z - X[2] * h) + at(x + Z[0] * d, y + Z[1] * d, z + Z[2] * d) + at(x - Z[0] * d, y - Z[1] * d, z - Z[2] * d)); } if (c > lim) return c; } return c; };
  const Z = {
    hits: (g, k = 1, s0 = 4) => { field(); const e = M4.makeRotationFromQuaternion(g.userData.q1 || g.quaternion).elements; return hits(prof(g), g.position.toArray(), [[e[0], e[1], e[2]], [e[4], e[5], e[6]], [e[8], e[9], e[10]]], k, s0); },
    /* p ucunda, pref yönüne en yakın, dokuya girmeyen yön */
    dir(g, p, pref, roll, o = {}) { field(); const pf = prof(g), k = o.k || 1, s0 = o.s0 || 4, c = A.S.cam.position, w = v.norm([c.x - p[0], c.y - p[1], c.z - p[2]]), rl = typeof roll === 'function' ? roll : () => roll, u = g.userData, last = (o.keep ? u.ky === o.keep : g.visible) && u.y1;
      /* sap kameraya doğru uzanıp sahayı kapatmasın; el titremesin diye önceki yöne yakın kalsın */ const base = y => 9 * (1 - v.dot(y, pref)) + (last ? 16 * (1 - v.dot(y, last)) : 0) + 18 * max(0, v.dot(y, w) - .72) + (o.cost ? o.cost(y) : 0), cost = (y, lim) => { const b = base(y); return b >= lim ? b : b + hits(pf, p, basis(y, rl(y)), k, s0, lim - b); };
      let m = pref, mc = cost(pref, 1e9); const c0 = last ? cost(last, 1e9) : 1e9; for (const y of DIR) { if (v.dot(y, pref) < -.1) continue; const q = cost(y, mc); if (q < mc) { mc = q; m = y; } }
      const y = c0 < mc + 3 ? last : m; if (o.keep) { u.ky = o.keep; u.y1 = y; } return y; },
    /* ucu hemen taşır, sapı yumuşakça çevirir */
    pose(g, p, pref, roll, o = {}) { const y = Z.dir(g, p, v.norm(pref), roll, o), [X, Y, W] = basis(y, typeof roll === 'function' ? roll(y) : roll), u = g.userData; M4.makeBasis(vx.fromArray(X), vy.fromArray(Y), vz.fromArray(W)); Q.setFromRotationMatrix(M4); g.position.set(...p); if (!g.visible || !u.q1 || o.snap) g.quaternion.copy(Q); u.q1 = (u.q1 || new T.Quaternion()).copy(Q); u.y1 = y; g.visible = true; run.add(g); A.dirtyNow = 1; },
    /* kameranın önüne gelen alet görüntüyü kapatmasın */
    clear() { const c = A.S.cam.position; for (const k in A.inst) { const g = A.inst[k].g; if (!g || !g.visible && !g.userData.off) continue; vy.set(0, 1, 0).applyQuaternion(g.quaternion); vx.copy(c).sub(g.position); const t = min(200, max(0, vx.dot(vy))), off = g.visible && vx.addScaledVector(vy, -t).length() < (k === 'mallet' ? 36 : 9); if (off === !!g.userData.off) continue; g.userData.off = off; g.traverse(m => m.layers.set(off ? 1 : 0)); A.dirtyNow = 1; } },
    tick(now) { Z.clear(); const dt = min(.05, (now - (Z.t || now)) / 1000); Z.t = now; for (const g of run) { const q = g.userData.q1; if (!g.visible) { g.userData.q1 = null; run.delete(g); continue; } if (g.quaternion.angleTo(q) < .004) { g.quaternion.copy(q); continue; } g.quaternion.slerp(q, 1 - exp(-dt / .1)); A.dirtyNow = 1; } }
  };
  Z.field = field; return Z;
};
}
