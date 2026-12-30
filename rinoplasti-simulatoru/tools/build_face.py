"""ICT-FaceKit (MIT, (c) 2020 USC ICT) nötr yüzünden data/face.js üretir.
Kullanım: python3 build_face.py <ict-facekit/FaceXModel> <cikti face.js>
Adımlar: göz kapaklarını kapat, bir kez Catmull-Clark böl, nostril halka alanını ve
kolumella kesisini hesapla, üçgenleri 'sabit yüz' ve 'cilt flebi' olarak ayır."""
import sys, base64, json
import numpy as np
from collections import defaultdict
src, out = sys.argv[1].rstrip('/') + '/', sys.argv[2]

def rd(n, faces=False):
    v, f = [], []
    for l in open(src + n):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif faces and l.startswith('f '): f.append([int(t.split('/')[0]) - 1 for t in l.split()[1:]])
    return np.array(v), f

V, F = rd('generic_neutral_mesh.obj', True)
V = V + 1.06 * (rd('eyeBlink_L.obj')[0] - V) + 1.06 * (rd('eyeBlink_R.obj')[0] - V)
V = V[:9409] * 10.0                       # cm -> mm
F = np.array(F[:9230])

nb = defaultdict(set)
for f in F:
    for i in range(4):
        nb[f[i]].add(f[(i + 1) % 4]); nb[f[(i + 1) % 4]].add(f[i])
ring = np.full(len(V), 99.0)
for seed in (5459, int(np.argmin(np.linalg.norm(V - V[5459] * [-1, 1, 1], axis=1)))):
    ring[seed] = 0; fr = [seed]
    for k in range(1, 40):
        n = []
        for v in fr:
            for u in nb[v]:
                if ring[u] > k: ring[u] = k; n.append(u)
        fr = n

def cc(V, F, attr):
    """Bir adım Catmull-Clark; attr doğrusal taşınır."""
    fp, fa = V[F].mean(1), attr[F].mean(1)
    ed, ef = {}, defaultdict(list)
    for fi, f in enumerate(F):
        for i in range(4):
            e = tuple(sorted((f[i], f[(i + 1) % 4]))); ed.setdefault(e, len(ed)); ef[e].append(fi)
    E = np.array(list(ed)); nV, nE = len(V), len(E)
    ep = V[E].mean(1); ea = attr[E].mean(1)
    bnd = np.array([len(ef[tuple(e)]) == 1 for e in E])
    for i, e in enumerate(E):
        if not bnd[i]:
            a, b = ef[tuple(e)]; ep[i] = (V[e[0]] + V[e[1]] + fp[a] + fp[b]) / 4
    val = np.zeros(nV); Q = np.zeros_like(V); R = np.zeros_like(V); nf = np.zeros(nV)
    for fi, f in enumerate(F):
        for v in f: Q[v] += fp[fi]; nf[v] += 1
    mid = V[E].mean(1); bsum = np.zeros_like(V); bc = np.zeros(nV)
    for i, (a, b) in enumerate(E):
        for v in (a, b):
            R[v] += mid[i]; val[v] += 1
            if bnd[i]: bsum[v] += mid[i]; bc[v] += 1
    Q /= nf[:, None]; R /= val[:, None]
    nVp = (Q + 2 * R + (val[:, None] - 3) * V) / val[:, None]
    b = bc >= 2; nVp[b] = (bsum[b] / bc[b][:, None] + V[b]) / 2
    nVp[bc == 1] = V[bc == 1]
    NV = np.vstack([nVp, ep, fp]); NA = np.concatenate([attr, ea, fa]); NF = []
    for fi, f in enumerate(F):
        e = [nV + ed[tuple(sorted((f[i], f[(i + 1) % 4])))] for i in range(4)]
        for i in range(4): NF.append([f[i], e[i], nV + nE + fi, e[i - 1]])
    return NV, np.array(NF), NA

V, F, ring = cc(V, F, ring)
T = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])

# --- kesi alanları: f>0 flep tarafı
def patch_x(y):                            # flep yan sınırı (nazofasiyal oluk)
    return np.interp(y, [-13, -9, 0, 10, 20, 32, 40, 47], [15, 18.5, 20.5, 20.5, 18, 13, 9.5, 7.5])
x, y, z = V.T
in_nose = (np.abs(x) < patch_x(y)) & (y < 46) & (y > -13) & (z > 96)
N = np.zeros_like(V)
for t in T: N[t] += np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]])
N /= np.linalg.norm(N, axis=1)[:, None]
r = np.stack([x - np.sign(x) * 7.0, 0 * x, z - 110.5], 1); r /= np.linalg.norm(r, axis=1)[:, None] + 1e-9
f_ring = np.where(ring < 15.5, ((N * r).sum(1) + .42) * 3, 50.0)   # marjinal insizyon: rimin hemen içi
zc = 121.2 + 1.7 * np.clip(1 - np.abs(x) / 1.6, 0, 1)      # ters-V transkolumellar
colm = (np.abs(x) < 7.5) & (y < -2.0) & (z < 127)
f_col = np.where(colm, z - zc, 50.0)
f_low = np.where((y < -3) & (np.abs(x) < 11.5) & (z < 115.5), -5.0, 50.0)       # nostril tabanı sabit
f = np.minimum(np.minimum(f_ring, f_col), f_low)

V = list(map(tuple, V)); R = [0] * len(V); fl = list(f); lo = list(f_low < 0); cache = {}
def cut(a, b):
    k = (min(a, b), max(a, b))
    if k not in cache:
        t = fl[a] / (fl[a] - fl[b]); t = min(max(t, .02), .98)
        cache[k] = len(V); V.append(tuple(np.array(V[a]) * (1 - t) + np.array(V[b]) * t))
        R.append(0 if lo[a] or lo[b] else 1); fl.append(0.0); lo.append(False)
    return cache[k]
inn = list(in_nose); flap, rest = [], []
for t in T:
    if not (inn[t[0]] and inn[t[1]] and inn[t[2]]): rest.append(t); continue
    s = [fl[i] > 0 for i in t]
    if all(s): flap.append(t); continue
    if not any(s): rest.append(t); continue
    i = next(i for i in range(3) if s[i] != s[(i + 1) % 3] and s[i] != s[(i + 2) % 3])
    a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; p, q = cut(a, b), cut(a, c)
    (flap if s[i] else rest).append([a, p, q])
    (rest if s[i] else flap).extend([[p, b, c], [p, c, q]])
V = np.array(V); rest = np.array(rest); flap = np.array(flap)
# flep adacığı temizliği: yalnızca en büyük bağlı bileşen
par = {int(i): int(i) for i in np.unique(flap)}
def fd(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for a, b, c in flap: par[fd(int(a))] = fd(int(b)); par[fd(int(b))] = fd(int(c))
cnt = defaultdict(int)
for t in flap: cnt[fd(int(t[0]))] += 1
big = max(cnt, key=cnt.get); keep = np.array([fd(int(t[0])) == big for t in flap])
rest = np.vstack([rest, flap[~keep]]); flap = flap[keep]
print('verts', len(V), 'rest', len(rest), 'flap', len(flap), 'comps', len(cnt))

b64 = lambda a: base64.b64encode(a.tobytes()).decode()
o = np.array([0, 0, 60.0]); q = np.round((V - o) * 150).astype('<i2')
assert np.abs((V - o) * 150).max() < 32767
d = dict(scale=150, off=o.tolist(), n=len(V), pos=b64(q), cut=b64(np.array(R, dtype='u1')),
         rest=b64(rest.astype('<u4').astype('<u2') if len(V) < 65536 else rest.astype('<u4')),
         flap=b64(flap.astype('<u2') if len(V) < 65536 else flap.astype('<u4')), wide=len(V) >= 65536)
open(out, 'w').write('/* Yüz modeli: ICT-FaceKit nötr yüzü, MIT lisansı, (c) 2020 USC Institute for Creative Technologies.\n'
  '   tools/build_face.py ile üretildi. */\nwindow.FACE_DATA=' + json.dumps(d) + ';\n')
