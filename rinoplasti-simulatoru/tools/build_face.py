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

# --- kesi: kolumella ortasında ters V, 2-3 mm vestibüle dönüş, medial krus kaudal kenarı boyunca yay,
#     apekste rimin 3 mm gerisi, sonra lateral krus kaudal kenarı. Hat rimden laterale doğru uzaklaşır.
#     (Rohrich ve ark. 2020, 10.1097/GOX.0000000000002679)
def patch_x(y):                            # flep yan sınırı (nazofasiyal oluk)
    return np.interp(y, [-13, -9, 0, 10, 20, 32, 40, 47], [15, 18.5, 20.5, 20.5, 18, 13, 9.5, 7.5])
x, y, z = V.T
in_nose = (np.abs(x) < patch_x(y)) & (y < 46) & (y > -13) & (z > 96)
N = np.zeros_like(V)
for t in T: N[t] += np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]])
N /= np.linalg.norm(N, axis=1)[:, None]
EL = 1.12; fw = np.array([0, np.sin(EL), -np.cos(EL)]); up = np.array([0, np.cos(EL), np.sin(EL)])      # bazal bakış: derinlik ve yukarı
OR = np.array([0, -3, 119.]); CX, CV = 7.6, -3.5                                                      # nostril merkezi (+x yarı)
near = T[(V[T][:, :, 0].min(1) > -1.5) & (V[T][:, :, 0].max(1) < 30) & (V[T][:, :, 1].min(1) > -19) & (V[T][:, :, 1].max(1) < 16) & (V[T][:, :, 2].min(1) > 90)]
def ray(o, d):
    """En yakın üçgen: nokta ve düzgünleştirilmiş normal."""
    a, e1, e2 = V[near[:, 0]], V[near[:, 1]] - V[near[:, 0]], V[near[:, 2]] - V[near[:, 0]]
    h = np.cross(d, e2); q = (e1 * h).sum(1); q[np.abs(q) < 1e-9] = 1e-9; s = o - a; u = (s * h).sum(1) / q
    k = np.cross(s, e1); w = (k @ d) / q; t = (e2 * k).sum(1) / q
    ok = (u > -1e-4) & (w > -1e-4) & (u + w < 1.0001) & (t > 1e-3)
    if not ok.any(): return None
    i = np.where(ok)[0][np.argmin(t[ok])]; n = (1 - u[i] - w[i]) * N[near[i, 0]] + u[i] * N[near[i, 1]] + w[i] * N[near[i, 2]]
    return o + d * t[i], n / np.linalg.norm(n)
def wall(deg):
    """Vestibül duvarı: nostril kenarından içeri doğru noktalar ve yay uzunluğu. 180 medial, 90 apeks, 0 lateral."""
    a = np.radians(deg); d = np.array([np.cos(a), 0, 0]) + up * np.sin(a); P = []
    for s in np.arange(14, -12, -.12):
        h = ray(OR + np.array([CX, 0, 0]) + up * CV + fw * s, d)
        if h is None or h[1] @ d > -.6:
            if len(P) and s < 8: break
            continue
        P.append(h)
    P = P[::-1]; L = np.r_[0, np.cumsum([np.linalg.norm(P[i + 1][0] - P[i][0]) for i in range(len(P) - 1)])]
    return P, L
def vest(deg, dep):
    P, L = wall(deg); i = int(np.searchsorted(L, dep)); return P[min(i, len(P) - 1)]
def colu(xx, sv): return ray(OR + np.array([xx, 0, 0]) - 60 * fw + up * sv, fw)
LV = -3.7                                  # kolumella ortası (bazal bakışta, mm)
way = [colu(a, LV + b) for a, b in ((.001, 1.9), (.55, 1.25), (1.1, .6), (1.6, .05), (2.2, 0), (2.8, .02))]
vst = [(178, .4), (174, 1.4), (167, 2.1), (157, 2.4), (146, 2.5), (134, 2.6), (121, 2.8), (107, 3.0), (93, 3.1), (79, 3.3), (65, 3.6), (51, 4.0), (37, 4.6), (23, 5.2), (10, 5.6), (-2, 5.8)]
ext = [(-11, 4.6), (-16, 3.0), (-19, 1.4), (-21, .1)]
way += [vest(*q) for q in vst]; nI = len(way) - 1; way += [vest(*q) for q in ext]; nR = len(way) - 1
# menteşe: kesinin bittiği yerden supraalar oluğa. Alar tabanlar yüzde kalır, flep buradan döner (kesi değil)
way += [ray(np.array([40., a, b]), np.array([-1., 0, 0])) for a, b in ((-3.6, 111.5), (-1.6, 109.2), (1, 106.6), (4, 104), (7.5, 101), (11, 98))]
def spline(P, k=24):
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for j in range(k):
            t = j / k; o.append(.5 * (2 * Q[i] + (Q[i + 1] - Q[i - 1]) * t + (2 * Q[i - 1] - 5 * Q[i] + 4 * Q[i + 1] - Q[i + 2]) * t * t + (3 * Q[i] - Q[i - 1] - 3 * Q[i + 1] + Q[i + 2]) * t ** 3))
    return np.array(o + [Q[-2]])
WP, WN = np.array([w[0] for w in way]), np.array([w[1] for w in way]); WP[0, 0] = 0
K = 24; cP, cN = np.vstack([WP[0] + (WP[3] - WP[0]) * np.linspace(0, 1, 3 * K, endpoint=False)[:, None], spline(WP[3:], K)]), spline(WN, K)   # V kolları düz
cN /= np.linalg.norm(cN, axis=1)[:, None]; tan = np.gradient(cP, axis=0); tan /= np.linalg.norm(tan, axis=1)[:, None]
side = np.cross(tan, cN); nInc = nI * K                         # flep tarafı
if side[2 * K] @ up < 0: side = -side
Q = np.abs(V) * [1, 0, 0] + V * [0, 1, 1]; f_cur = np.full(len(V), -9.0); par_c = np.zeros(len(V))
zone = np.where((np.abs(x) < 20) & (y > -17) & (y < 9) & (z > 98) & (z < 130))[0]
jR = nR * K; lat = np.zeros(len(V), bool)
def near_c(i, j0, j1):
    df = Q[i] - cP[j0:j1]; d2 = (df ** 2).sum(1); j = int(np.argmin(d2)); return np.sqrt(d2[j]) * (1 if df[j] @ side[j0 + j] > 0 else -1), j0 + j
sv = (V - OR) @ up
th = np.degrees(np.arctan2(sv - CV, np.abs(x) - CX))
rr = np.array([1., 0, 0]) * (np.abs(x) - CX)[:, None] + up * (sv - CV)[:, None]; rr /= np.linalg.norm(rr, axis=1)[:, None] + 1e-9
nr = (N * [1, 1, 1] * np.stack([np.sign(x) + (x == 0), 0 * x + 1, 0 * x + 1], 1) * rr).sum(1)
f_ring = np.where(ring < 15.5, (nr + .42) * 3, 50.0)
inside = (ring < 15.5) & (nr < .1)
colm = (np.abs(x) < 4.6) & (y < -2.0) & (z < 125) & (z > 105)
for i in zone:
    if inside[i] or colm[i]: f_cur[i], par_c[i] = near_c(i, 0, jR + 6)
    elif abs(x[i]) > 9 and y[i] < 9: f_cur[i], par_c[i] = near_c(i, jR - 6, len(cP)); lat[i] = True
f_cur[inside & (y > 4)] = -5                                                                      # derin vestibül
f_up = np.where(inside | colm | lat, f_cur, np.maximum(f_ring, .6))
f_low = np.where((y < -3) & (np.abs(x) < 11.5) & (z < 115.5) & ~((f_cur > 0) & inside), -5.0, 50.0)       # nostril tabanı sabit
f = np.minimum(f_up, f_low)

V = list(map(tuple, V)); R = [0] * len(V); fl = list(f); lo = list(f_low < 0); cache = {}
def cut(a, b):
    k = (min(a, b), max(a, b))
    if k not in cache:
        t = fl[a] / (fl[a] - fl[b]); t = min(max(t, .02), .98)
        cache[k] = len(V); V.append(tuple(np.array(V[a]) * (1 - t) + np.array(V[b]) * t))
        R.append(1 if par_c[a] <= nInc and par_c[b] <= nInc and abs(fl[a]) < 3 and abs(fl[b]) < 3 and not (lo[a] or lo[b]) else 0); fl.append(0.0); lo.append(False)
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
