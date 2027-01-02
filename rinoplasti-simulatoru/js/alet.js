/* Aletin duruşu. Sapın yönü alete ve bakışa göre sabittir; parmak gezerken değişmez. */
{
const { min, max, sqrt, exp, cos, sin } = Math, v = RS.v;
RS.makeAlet = A => {
  const T = A.T, Q = new T.Quaternion(), M4 = new T.Matrix4(), vx = new T.Vector3(), vy = new T.Vector3(), vz = new T.Vector3(), run = new Set();
  const basis = (y, xh) => { const x = v.norm(v.sub(xh, v.mul(y, v.dot(xh, y)))); return [x, y, v.cross(x, y)]; };
  /* uçtan sonra sap dokunun önünde çizilir: ucu gören göz sapı da görür, yüzeyden içeri giriyor gibi durmaz.
     uAl[i]: i. aletin ucu ve öne alma payı (mm); uAs[i]: uçta olduğu gibi kalan boy (0: alet bütünüyle öne alınır). Renk geçişinde piksel başına, gölgeleme (AO) geçişinde köşe başına uygulanır */
  const K = Object.keys(A.inst).filter(k => k !== 'hand' && A.inst[k].g), UP = { value: K.map(() => new T.Vector4()) }, US = { value: new Float32Array(K.length).fill(6) }, UB = new Map(), FAR = 46;
  K.forEach((k, n) => { const C = new Map(); A.inst[k].g.traverse(m => { if (!m.isMesh) return; m.geometry.setAttribute('aAl', new T.BufferAttribute(new Float32Array(m.geometry.attributes.position.count).fill(n + 1), 1)); let c = C.get(m.material); if (!c) { c = m.material.clone(); c.defines = { ...c.defines, AL: n, ALN: K.length }; c.onBeforeCompile = s => { s.uniforms.uAl = UP; s.uniforms.uAs = US;
    s.vertexShader = 'varying vec3 vAw; varying vec4 vAp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vAw = (modelMatrix * vec4(transformed, 1.)).xyz; vAp = vec4(projectionMatrix[2][2], projectionMatrix[3][2], projectionMatrix[2][3], projectionMatrix[3][3]);');
    s.fragmentShader = 'varying vec3 vAw; varying vec4 vAp; uniform vec4 uAl[ALN]; uniform float uAs[ALN];\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  { vec4 al = uAl[AL]; float az = -vViewPosition.z; az += min(al.w * (uAs[AL] < .01 ? 1. : smoothstep(uAs[AL], uAs[AL] + 9., distance(vAw, al.xyz))), -.35 * az); gl_FragDepth = clamp(.5 + .5 * (vAp.x * az + vAp.y) / (vAp.z * az + vAp.w), 0., 1.); }'); }; C.set(m.material, c); UB.set(c, n); } m.material = c; }); });
  let aoM = null; const patchAO = () => { const q = A.S.ao && A.S.ao.normalMaterial; if (!q || q === aoM) return; aoM = q; q.onBeforeCompile = s => { s.uniforms.uAl = UP; s.uniforms.uAs = US; s.vertexShader = `attribute float aAl; uniform vec4 uAl[${K.length}]; uniform float uAs[${K.length}];\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  if (aAl > .5) { int ai = int(aAl - .5); vec4 al = uAl[ai]; float az = mvPosition.z; az += min(al.w * (uAs[ai] < .01 ? 1. : smoothstep(uAs[ai], uAs[ai] + 9., distance((modelMatrix * vec4(transformed, 1.)).xyz, al.xyz))), -.35 * az); vec4 ac = projectionMatrix * vec4(mvPosition.xy, az, 1.); gl_Position.z = ac.z / ac.w * gl_Position.w; }`); }; q.customProgramCacheKey = () => 'aletAO'; q.needsUpdate = true; };
  const front = (g, p, s0) => { let n = -1; g.traverse(m => { if (n < 0 && m.isMesh && UB.has(m.material)) n = UB.get(m.material); }); if (n < 0) return; UP.value[n].set(p[0], p[1], p[2], s0 < 0 ? 0 : FAR); US.value[n] = max(0, s0); };
  const Z = {
    front,
    /* elde tutuş: sağ alttan, bakışa göre sabit. Parmağın yerine bağlı değildir, bu yüzden alet sürüklenirken dönmez. Yakın bakışta sap kameraya daha az uzanır */
    aim(a = -.56) { const m = A.S.cam.matrixWorld.elements, s = min(.5, max(.1, .42 * A.S.rig.d / 165)), c = sqrt(1 - s * s), x = c * cos(a), y = c * sin(a); return [m[0] * x + m[4] * y + m[8] * s, m[1] * x + m[5] * y + m[9] * s, m[2] * x + m[6] * y + m[10] * s]; },
    /* ucu hemen taşır, sapı yumuşakça çevirir */
    pose(g, p, pref, roll, o = {}) { const y = v.norm(pref), [X, Y, W] = basis(y, typeof roll === 'function' ? roll(y) : roll), u = g.userData; M4.makeBasis(vx.fromArray(X), vy.fromArray(Y), vz.fromArray(W)); Q.setFromRotationMatrix(M4); g.position.set(...p); if (!g.visible || !u.q1 || o.snap) g.quaternion.copy(Q); u.q1 = (u.q1 || new T.Quaternion()).copy(Q); u.y1 = y; g.visible = true; front(g, p, o.far ?? 5); run.add(g); A.dirtyNow = 1; },
    /* kameranın önüne gelen alet görüntüyü kapatmasın */
    clear() { const c = A.S.cam.position; for (const k in A.inst) { const g = A.inst[k].g; if (!g || !g.visible && !g.userData.off) continue; vy.set(0, 1, 0).applyQuaternion(g.quaternion); vx.copy(c).sub(g.position); const t = min(200, max(0, vx.dot(vy))), off = g.visible && vx.addScaledVector(vy, -t).length() < (k === 'mallet' ? 36 : 9); if (off === !!g.userData.off) continue; g.userData.off = off; g.traverse(m => m.layers.set(off ? 1 : 0)); A.dirtyNow = 1; } },
    tick(now) { patchAO(); Z.clear(); const dt = min(.05, (now - (Z.t || now)) / 1000); Z.t = now; for (const g of run) { const q = g.userData.q1; if (!g.visible) { g.userData.q1 = null; run.delete(g); continue; } if (g.quaternion.angleTo(q) < .004) { g.quaternion.copy(q); continue; } g.quaternion.slerp(q, 1 - exp(-dt / .1)); A.dirtyNow = 1; } }
  };
  return Z;
};
}
