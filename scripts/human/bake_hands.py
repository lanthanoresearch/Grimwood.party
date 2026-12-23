"""Bakes the near hands: the CC0 MakeHuman hand at four times its resolution, with a skin map of its own.

    sh scripts/human/fetch-makehuman.sh             # once: the source data
    python3 scripts/human/bake_hands.py [mhdir]     # writes assets/models/hands.bin and assets/models/hands.webp

hands.bin has the left hand (the right one is its mirror image, made at load): the hand and five centimetres of forearm,
subdivided once (Catmull-Clark), with the body's own vertex layout (12-human.js), so it is skinned, shaped and lit by the
same shader. Its material is 5, and three bytes groups are used for other things than on the body:
  cC (36..39)  texture coordinates, two bytes each      cM.y (17) palm (1) or back (0)
  cM.z (18)    how far up the forearm (0 at the wrist)  cM.w (19) cavity
hands.webp (1024 x 2048): above, the slope of the skin (creases, knuckles, tendons, veins) along u and v; below, its
colour relative to the person's skin tone (redder knuckles and fingertips, veins, nails).
"""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(__file__))
from mhio import load_obj, load_target, load_skeleton, joint_pos  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.cache', 'makehuman')
DATA, MASKS = os.path.join(MH, 'makehuman', 'data'), os.path.join(MH, 'mpfb', 'src', 'mpfb', 'data', 'textures')
OUT = os.path.join(ROOT, 'assets', 'models')
RES = 1024
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)  # noqa: E731


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- the same shaped body as bake_human.py
V0, UV, faces = load_obj(os.path.join(DATA, '3dobjs', 'base.obj'))
N0 = len(V0)
tgt = lambda n: load_target(os.path.join(DATA, 'targets', n + '.target'), N0)  # noqa: E731
R3 = ['caucasian', 'african', 'asian']
ideal = 'macrodetails/proportions/%s-young-averagemuscle-averageweight-idealproportions'
male = sum(tgt('macrodetails/%s-male-young' % r) for r in R3) / 3 + tgt(ideal % 'male')
female = sum(tgt('macrodetails/%s-female-young' % r) for r in R3) / 3 + tgt(ideal % 'female')
U = 'macrodetails/universal-%s-young-%s'
both = lambda k: (tgt(U % ('male', k)) + tgt(U % ('female', k))) / 2  # noqa: E731
fat, thin, mus = both('averagemuscle-maxweight'), both('averagemuscle-minweight'), both('maxmuscle-averageweight')
V = V0 + male
sk, mhw = load_skeleton(os.path.join(DATA, 'rigs'))
J = lambda n: joint_pos(sk, V, n)  # noqa: E731
body_v = sorted({i for g, vi, ti in faces if g == 'body' for i in vi})
foot = V[body_v, 1].min()
SOLE, EYE_Y = .018, 1.672
S = (EYE_Y - SOLE) / (((J('eye.L____head') + J('eye.R____head')) / 2)[1] - foot)
tf = lambda p: np.asarray(p) * S + np.array([0, SOLE - foot * S, 0])  # noqa: E731
WR, EL = tf(J('wrist.L____head')), tf(J('lowerarm01.L____head'))

# ---------------------------------------------------------------- bones: 6 forearm, 7 hand, 18.. fingers
WB = np.zeros((N0, 48))
for b, lst in mhw.items():
    if not b.endswith('.L'):
        continue
    n = b[:-2]
    g = 6 if n.startswith('lowerarm') else 7 if n == 'wrist' or n.startswith('metacarpal') else \
        18 + 3 * (int(n[6]) - 1) + int(n[8]) - 1 if n.startswith('finger') else -1
    if g >= 0:
        for a, w in lst:
            WB[a, g] += w

# ---------------------------------------------------------------- the faces: the hand and a little forearm
arm = unit(WR - EL)
P0 = tf(V)
up = (WR - P0) @ arm                      # metres up the forearm from the wrist
hw = WB[:, 7] + WB[:, 18:33].sum(1)
near = (P0[:, 0] > .3) & (np.linalg.norm(P0 - WR, axis=1) < .3)
keep = near & ((hw > .3) | ((WB[:, 6] > .4) & (up < .062)))
quads = [vi for g, vi, ti in faces if g == 'body' and all(keep[i] for i in vi)]
used = sorted({i for q in quads for i in q})
at = {v: k for k, v in enumerate(used)}
Q = np.array([[at[i] for i in q] for q in quads])


def nail_mask():
    im = np.asarray(Image.open(os.path.join(MASKS, 'mpfb_fingernails.jpg')).convert('L'), np.float64) / 255
    h, w = im.shape
    m = np.zeros(N0)
    for g, vi, ti in faces:
        if g == 'body':
            for a, t in zip(vi, ti):
                m[a] = im[int((1 - UV[t, 1]) * (h - 1)), int(UV[t, 0] * (w - 1))]
    return m


# everything a vertex carries, in one array, so subdivision treats it all alike: position 0:3, five morphs 3:18,
# weights 18:66, nail 66
att = np.concatenate([P0, (female - male) * S, fat * S, thin * S, mus * S, np.zeros((N0, 3)), WB, nail_mask()[:, None]], 1)[used]


def catmull(X, Q, smooth=slice(0, 18)):
    """One step of Catmull-Clark subdivision (open edges stay put); what is not in `smooth` is only averaged."""
    n = len(X)
    fc = X[Q].mean(1)
    e = np.concatenate([Q[:, [k, (k + 1) % 4]] for k in range(4)])
    ef = np.tile(np.arange(len(Q)), 4)
    key = np.sort(e, 1)
    ue, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    inv = inv.ravel()
    mid = X[ue].mean(1)
    fs = np.zeros((len(ue), X.shape[1]))
    np.add.at(fs, inv, fc[ef])
    ep = np.where((cnt == 2)[:, None], (mid * 2 + fs) / 4, mid)
    val = np.zeros(n)
    np.add.at(val, ue.ravel(), 1)
    F_ = np.zeros_like(X)
    fcn = np.zeros(n)
    for k in range(4):
        np.add.at(F_, Q[:, k], fc)
        np.add.at(fcn, Q[:, k], 1)
    E_ = np.zeros_like(X)
    for k in range(2):
        np.add.at(E_, ue[:, k], mid)
    v = val[:, None]
    new = (F_ / fcn[:, None] + 2 * E_ / v + (v - 3) * X) / v
    bnd = np.zeros(n, bool)
    bnd[ue[cnt == 1].ravel()] = True
    new[bnd] = X[bnd]
    out = np.concatenate([X, fc, ep])
    out[:n, smooth] = new[:, smooth]
    out[n + len(Q):][:, 18:] = mid[:, 18:]
    m = len(Q)
    ei = (n + m + inv).reshape(4, m).T    # the edge point after each corner
    c = n + np.arange(m)
    Q2 = np.concatenate([np.stack([Q[:, k], ei[:, k], c, ei[:, (k + 3) % 4]], 1) for k in range(4)])
    return out, Q2


# the body's file has had the skeleton's shift taken out of the woman's shape (femFix, modest.mjs): the same here, bone by
# bone, measured against the vertices both meshes share
def like_body(att):
    raw = open(os.path.join(OUT, 'human.bin'), 'rb').read()
    n = struct.unpack('<I', raw[4:8])[0]
    nv_ = json.loads(raw[8:8 + n])['nv']
    vt = np.frombuffer(raw, np.uint8, nv_ * 44, 8 + n).reshape(-1, 44)
    pp = vt[:, :12].copy().view('<f4')
    mo = np.frombuffer(raw, '<i2', nv_ * 15, 8 + n + nv_ * 44).reshape(-1, 15) * 1e-4
    from scipy.spatial import cKDTree
    d, i = cKDTree(pp).query(att[:, :3])
    ok = d < 1e-4
    W = att[:, 18:66]
    for b_ in range(6, 33):
        m_ = ok & (W[:, b_] > .5)
        if m_.any():
            print('bone', b_, int(m_.sum()), np.round((att[m_][:, 3:6] - mo[i[m_], 0:3]).mean(0) * 1000, 1)) if b_ < 9 else None
    # shared vertices take the body's own values; the few others (under the sleeve) the nearest one's
    att[:, 3:15] = mo[i, 0:12]


like_body(att)
X, Q = catmull(att, Q)
P, WT, nail = X[:, :3].copy(), X[:, 18:66], X[:, 66]
WT /= WT.sum(1, keepdims=True) + 1e-9
NV = len(P)


def normals(P, Q):
    n = np.cross(P[Q[:, 2]] - P[Q[:, 0]], P[Q[:, 3]] - P[Q[:, 1]])
    N = np.zeros_like(P)
    for k in range(4):
        np.add.at(N, Q[:, k], n)
    return unit(N)


N = normals(P, Q)

# ---------------------------------------------------------------- the hand's own directions
FJ = [[tf(J('finger%d-%d.L____head' % (f, k))) for k in (1, 2, 3)] + [tf(J('finger%d-3.L____tail' % f))] for f in range(1, 6)]
FJ = np.array(FJ)
fw_ = np.stack([WT[:, 18 + 3 * f:21 + 3 * f].sum(1) for f in range(5)], 1)
K = FJ[:, 0]
hdir = unit((K[2] + K[3]) / 2 - WR)
across = unit(K[1] - K[4])                # little finger -> index
pn = unit(np.cross(across, hdir))         # out of the palm
if ((FJ[0, 3] - (WR + K[2]) / 2) @ pn) < 0:
    pn = -pn
# each finger's back: the way its nail faces, kept square to every bone
dors, tipP = np.zeros((5, 3, 3)), np.zeros((5, 3))
for f in range(5):
    sel = (nail > .6) & (fw_[:, f] > .6)
    nd = unit(N[sel].mean(0))
    own = fw_[:, f] > .6
    d3 = unit(FJ[f, 3] - FJ[f, 2])
    tipP[f] = P[own][np.argmax((P[own] - FJ[f, 2]) @ d3)]
    for k in range(3):
        d = unit(FJ[f, k + 1] - FJ[f, k])
        # a finger bends in one plane: turned only as far as the bone's direction asks
        ax = np.cross(unit(FJ[f, 2] - FJ[f, 1]), nd)
        dors[f, k] = unit(np.cross(ax, d))
        dors[f, k] = unit(dors[f, k] - d * (dors[f, k] @ d))
print('verts', NV, 'quads', len(Q), 'nail dirs', np.round(dors[:, 2], 2).tolist())

SEG = np.linalg.norm(FJ[:, 1:] - FJ[:, :-1], axis=2)
DIRS = unit(FJ[:, 1:] - FJ[:, :-1])
LATS = np.cross(DIRS, dors)               # sideways across each bone


def finger_xy(p, f):
    """Along the finger (metres from its first joint), the angle from its back, the distance from its axis."""
    k = np.zeros(len(p), int)
    for j in (1, 2):
        k[(p - FJ[f, j]) @ unit(DIRS[f, j - 1] + DIRS[f, j]) > 0] = j
    q = p - FJ[f, k]
    s = np.concatenate([[0], np.cumsum(SEG[f])])[k] + (q * DIRS[f, k]).sum(1)
    la, he = (q * LATS[f, k]).sum(1), (q * dors[f, k]).sum(1)
    return s, np.arctan2(la, he), np.hypot(la, he)


def palm_xy(p):
    q = p - WR
    return q @ hdir, q @ unit(np.cross(hdir, np.cross(across, hdir))), q @ pn


# ---------------------------------------------------------------- texture layout: each finger opens into a back and a
# front half (a sinusoidal map, so the ends stay whole), the palm and the back of the hand unfold round their edges
fq = fw_[Q].mean(1)
fc = np.where(fq.max(1) > .5, fq.argmax(1), 5)
cen = P[Q].mean(1)
chart = np.zeros(len(Q), int)
cuv = np.zeros((len(Q), 4, 2))
_, _, dpt = palm_xy(P)
for f in range(5):
    m = fc == f
    _, ph, _ = finger_xy(cen[m], f)
    back = np.abs(ph) < np.pi / 2
    chart[m] = 2 * f + (~back)
    for k in range(4):
        s, a, r = finger_xy(P[Q[m, k]], f)
        a = np.where(back, a, (a % (2 * np.pi)) - np.pi)       # measured from the half's own middle, no jump
        cuv[m, k] = np.stack([a * r, s], 1)
m = fc == 5
fn = unit(np.cross(P[Q[:, 2]] - P[Q[:, 0]], P[Q[:, 3]] - P[Q[:, 1]]))
chart[m] = 10 + ((fn[m] @ pn) > 0)
for c in (10, 11):
    m = chart == c
    sg = 1 if c == 11 else -1
    for k in range(4):
        al, la, de = palm_xy(P[Q[m, k]])
        wide = np.interp(al, [-.06, 0, .03, .1], [.024, .024, .03, .036])
        t = np.maximum(0, np.abs(la) - .55 * wide)
        cuv[m, k] = np.stack([la + np.sign(la) * np.maximum(0, .012 - sg * de) * sstep(0, .4 * wide, t), al], 1)

boxes = []
for c in range(12):
    q = cuv[chart == c]
    lo, hi = q.reshape(-1, 2).min(0), q.reshape(-1, 2).max(0)
    boxes.append((c, lo, hi - lo))
PAD = 5


def pack(scale):
    """Skyline packing of the charts' boxes at this many texels a metre; None when they do not fit."""
    sky, pos = np.zeros(RES, int), {}
    for c, lo, wh in sorted(boxes, key=lambda b: -b[2][1]):
        w, h = [int(np.ceil(v * scale)) + 2 * PAD for v in wh]
        best = None
        for x0 in range(0, RES - w + 1, 4):
            y0 = sky[x0:x0 + w].max()
            if y0 + h <= RES and (best is None or y0 < best[1]):
                best = (x0, y0)
        if best is None:
            return None
        pos[c] = best
        sky[best[0]:best[0] + w] = best[1] + h
    return pos


SCALE = next(s_ for s_ in range(6000, 1500, -40) if pack(s_))
pos = pack(SCALE)
tx = np.zeros((len(Q), 4, 2))             # texels
for c, lo, wh in boxes:
    m = chart == c
    tx[m] = (cuv[m] - lo) * SCALE + PAD + np.array(pos[c])
print('texture: %.2f mm a texel' % (1000 / SCALE))

# split the vertices where the texture is cut
key = np.concatenate([Q.reshape(-1, 1), np.round(tx.reshape(-1, 2) * 16)], 1).astype(np.int64)
uq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
inv = inv.ravel()
src, QS, TX = uq[:, 0], inv.reshape(-1, 4), tx.reshape(-1, 2)[first]

# ---------------------------------------------------------------- the skin, texel by texel
TRI = np.concatenate([QS[:, [0, 1, 2]], QS[:, [0, 2, 3]]])
tri_ch = np.concatenate([chart, chart])
A_ = np.concatenate([P[src], N[src], fw_[src], nail[src][:, None], WT[src][:, 6:7]], 1)
buf = np.zeros((RES, RES, A_.shape[1]), np.float32)
own = -np.ones((RES, RES), int)
for t, c in zip(TRI, tri_ch):
    a, b, d = TX[t]
    x0, y0 = np.maximum(np.floor(np.min([a, b, d], 0)).astype(int) - 1, 0)
    x1, y1 = np.minimum(np.ceil(np.max([a, b, d], 0)).astype(int) + 1, RES - 1)
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    det = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
    if abs(det) < 1e-9:
        continue
    u = ((gx - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (gy - a[1])) / det
    v = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / det
    w = 1 - u - v
    e = 1e-4
    ins = (u >= -e) & (v >= -e) & (w >= -e)
    yy, xx = gy[ins].astype(int), gx[ins].astype(int)
    buf[yy, xx] = np.outer(w[ins], A_[t[0]]) + np.outer(u[ins], A_[t[1]]) + np.outer(v[ins], A_[t[2]])
    own[yy, xx] = c
# carry every chart a few texels past its edge, so creases do not stop at a cut
hole = own < 0
di, ii = ndimage.distance_transform_edt(hole, return_indices=True)
own2 = own[ii[0], ii[1]]
sel = np.nonzero(di < 60)
p = buf[ii[0], ii[1]][sel][:, :3].astype(np.float64)
rest = buf[ii[0], ii[1]][sel]
nrm, fwt, nl = unit(rest[:, 3:6].astype(np.float64)), rest[:, 6:11], rest[:, 11].astype(np.float64)
ch = own2[sel]
rng = np.random.default_rng(5)
vol = rng.random((64, 64, 64)).astype(np.float32)
noise = lambda q, f, o=0: ndimage.map_coordinates(vol, ((q * f + o) % 64).T, order=1, mode='grid-wrap').astype(np.float64)  # noqa: E731
fbm = lambda q, f, o=0: (noise(q, f, o) * .5 + noise(q, f * 2.1, o + 7) * .3 + noise(q, f * 4.3, o + 13) * .2)  # noqa: E731
line = lambda d, w: np.exp(-(d / w) ** 2)  # noqa: E731
H = np.zeros(len(p))                      # millimetres
C = np.ones((len(p), 3))
tint = lambda m, r, g, b: C.__imul__(1 + np.clip(m, 0, 1)[:, None] * (np.array([r, g, b]) - 1))  # noqa: E731
al, la, de = palm_xy(p)
wob = (fbm(p, 130) - .5) * 3              # millimetres of wander for every drawn line
dash = sstep(.30, .55, fbm(p, 210, 3))
palmar = nrm @ pn
crease = np.zeros(len(p))
for f in range(5):
    m = np.nonzero(ch // 2 == f)[0]
    s, a, r = finger_xy(p[m], f)
    s, bk, x = s * 1000, np.cos(a), np.sin(a) * r * 1000
    j1, j2, end = SEG[f, 0] * 1000, (SEG[f, 0] + SEG[f, 1]) * 1000, SEG[f].sum() * 1000
    B, F_ = sstep(-.1, .55, bk), sstep(.15, -.5, bk)
    h, w_ = np.zeros(len(m)), wob[m]
    dv = dash[m]
    big = f == 0
    # the back: folds over the middle knuckle, bowed round it, and finer ones over the last joint
    for ctr, offs, dep, wid, bow in ((j1, (-6.6, -4.7, -3, -1.3, .4, 2.1, 4, 6.1), .30, .55, .05), (j2, (-2.6, -1, .7, 2.2), .17, .42, .035)):
        d = s - ctr - (1.0 if ctr == j1 else 0)
        for n_, o in enumerate(offs):
            fade = np.exp(-(o / (offs[-1] * 1.25)) ** 2)
            c = d - o * (1 - np.clip(np.abs(x) / 14, 0, .6) ** 2) - w_ * .5 - .6 * np.sin(x * .5 + n_ * 2.3) * .5
            L = line(c, wid) * B * fade * (.35 + .65 * dv) * sstep(8.5, 5, np.abs(x))
            h -= dep * L
            crease[m] = np.maximum(crease[m], L * .55 * dep / .3)
        h += (.75 if ctr == j1 else .3) * np.exp(-(d / (6.5 if ctr == j1 else 4)) ** 2 - (x / 7) ** 2) * B
    # the front: a double crease at the middle joint, one at the last, one where the finger leaves the palm
    front = [(j1, .22, .6), (j2, .45, .55), (j2 + 1.8, .18, .4)] if big else [(j1 - 1.2, .5, .6), (j1 + 1.5, .42, .55), (j2, .45, .55), (j2 + 1.6, .18, .4)] + ([] if big else [(j1 * .47, .6, .7), (j1 * .47 - 2.2, .25, .45)])
    for n_, (ctr, dep, wid) in enumerate(front):
        c = s - ctr - w_ * .7 - np.sin(x * .28 + n_) * .5
        L = line(c, wid) * F_
        h -= dep * L * (.6 + .4 * dv)
        crease[m] = np.maximum(crease[m], L * .7 * dep / .5)
        h -= .25 * np.exp(-(c / 2.4) ** 2) * F_
    # soft pads between the creases
    for ctr, amp, wid in (((j1 + j2) / 2, .5, 6), ((j2 + end) / 2 + 1, .7, 8)):
        h += amp * np.exp(-((s - ctr) / wid) ** 2) * F_
    H[m] += h
    # colour: redder over the knuckles and at the tip, a paler middle
    tint_m = np.zeros(len(p))
    tint_m[m] = (np.exp(-((s - j1 - 1) / 7) ** 2) * .9 + np.exp(-((s - j2) / 5) ** 2) * .5) * B
    tint(tint_m, 1.05, .80, .76)
    tint_m[m] = np.exp(-((s - end) / 11) ** 2) * (.45 + .55 * F_)
    tint(tint_m, 1.08, .80, .80)
    # the nail: a pink bed, its pale moon, the pale free edge, a dark line round it
    nm = nl[m]
    on = sstep(.42, .62, nm)
    core = nm > .5
    s0, s1 = np.percentile(s[core], [1, 99])
    xw = np.percentile(np.abs(x[core]), 97)
    t = (s - s0) / (s1 - s0)
    q = np.zeros((len(p), 6))
    moon = sstep(.30, .22, np.hypot(t - .02, x / xw * .42)) * on * (1 if f != 4 else .4)
    edge = sstep(.80, .86, t + .07 * (x / xw) ** 2 * -1 + w_ * .012) * on
    rim = np.exp(-((nm - .40) / .13) ** 2) * B
    H[m] = np.where(on > .5, H[m] * (1 - on), H[m]) - .22 * rim + .03 * on * np.sin(x * 5.2 + w_)
    for c_, col in ((on, (1.02, .92, .90)), (moon, (1.13, 1.16, 1.18)), (edge, (1.22, 1.34, 1.34)), (rim * .8, (.72, .56, .52))):
        tm = np.zeros(len(p))
        tm[m] = c_
        tint(tm, *col)
    dirt = np.zeros(len(p))
    dirt[m] = np.exp(-((t - .84 - w_ * .01) / .035) ** 2) * on * .55 + sstep(.90, 1.0, t) * on * .25
    tint(dirt, .5, .42, .36)

m = np.nonzero(ch >= 10)[0]
AL, LA = al * 1000, la * 1000
KA, KL, _ = palm_xy(K)
KA, KL = KA * 1000, KL * 1000
BK = np.where(ch == 10, sstep(-.05, -.5, palmar), 0)
PL = np.where(ch == 11, sstep(.05, .5, palmar), 0)


def seg_line(pts, w):
    """How near a bent line (points in the palm's plane, millimetres) every texel is."""
    pts = np.array(pts, float)
    q = np.stack([LA + wob * .9, AL + (fbm(p, 90, 21) - .5) * 3], 1)
    best = np.full(len(p), 1e9)
    for a_, b_ in zip(pts[:-1], pts[1:]):
        ab = b_ - a_
        t_ = np.clip(((q - a_) @ ab) / (ab @ ab), 0, 1)
        best = np.minimum(best, np.linalg.norm(q - a_ - t_[:, None] * ab, axis=1))
    return line(best, w)


def spline(pts, n=14):
    pts = np.array([pts[0]] + list(pts) + [pts[-1]], float)
    out = []
    for i in range(1, len(pts) - 2):
        a_, b_, c_, d_ = pts[i - 1:i + 3]
        for t_ in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * b_ + (c_ - a_) * t_ + (2 * a_ - 5 * b_ + 4 * c_ - d_) * t_ ** 2 + (3 * b_ - a_ - 3 * c_ + d_) * t_ ** 3))
    return out + [pts[-2]]


# the back of the hand: knuckles, the tendons fanning out to them, veins
for f in range(1, 5):
    kx, ky = KL[f], KA[f]
    H += BK * 1.1 * np.exp(-((LA - kx) / 7) ** 2 - ((AL - ky + 1) / 8) ** 2)
    H -= BK * .5 * np.exp(-((LA - (kx + KL[min(f + 1, 4)]) / 2) / 3.5) ** 2 - ((AL - ky - 1) / 9) ** 2) * (f < 4)
    H += BK * .45 * seg_line([(kx * .28, 6), (kx * .72, ky * .55), (kx, ky - 6)], 2.3) * sstep(4, 22, AL)
    tint(BK * .85 * np.exp(-((LA - kx) / 8) ** 2 - ((AL - ky) / 9) ** 2), 1.05, .80, .76)
    for o in (-3.4, -1.2, 1.1, 3.2):
        L = BK * line(AL - ky - o - .03 * (LA - kx) ** 2 * np.sign(o) - wob * .7, .5) * np.exp(-((LA - kx) / 6) ** 2) * dash
        H -= .16 * L
        crease = np.maximum(crease, L * .35)
veins = [[(-24, 74), (-20, 56), (-13, 40), (-11, 18), (-14, -10), (-12, -60)], [(2, 78), (-2, 60), (-13, 40)],
         [(20, 76), (15, 58), (17, 38), (10, 18), (13, -14), (10, -60)], [(2, 78), (8, 62), (15, 58)], [(17, 38), (24, 24), (22, 0)],
         [(-11, 18), (0, 10), (10, 18)]]
vein = np.zeros(len(p))
for n_, v_ in enumerate(veins):
    vein = np.maximum(vein, seg_line(spline(v_), 1.7) * (1 if n_ in (0, 2) else .7))
vein *= np.where(ch == 10, sstep(.1, -.4, palmar), 0) * sstep(82, 66, AL)
H += .30 * vein
tint(vein * .55, .80, .93, .97)
# the palm: its three lines, creases at the wrist, the pads of thumb and little finger
iL, pL = KL[1], KL[4]
lines = [([(pL - 7, KA[4] - 16), (pL + 8, KA[4] - 13), (0, KA[2] - 17), (iL - 12, KA[1] - 5)], .75, .8),
         ([(iL + 9, KA[1] - 23), (iL - 8, KA[1] - 27), (-2, KA[2] - 38), (pL + 7, KA[4] - 40)], .65, .75),
         ([(iL + 9, KA[1] - 24), (iL - 7, KA[1] - 36), (iL - 16, 38), (iL - 17, 20), (iL - 12, 6)], .8, .85),
         ([(1, KA[2] - 20), (-1, 44), (1, 24)], .2, .5), ([(-20, -1), (-6, -3.5), (8, -3), (20, 0)], .5, .6), ([(-19, 5), (-5, 2.5), (9, 3), (19, 6)], .35, .5)]
for pts, dep, wid in lines:
    L = PL * seg_line(spline(pts), wid)
    H -= dep * L + .25 * dep * PL * seg_line(spline(pts), wid * 4)
    crease = np.maximum(crease, L * .85 * dep / .7)
fine = np.zeros(len(p))
for n_ in range(26):
    x_, y_, t_ = rng.uniform(-28, 26), rng.uniform(8, 88), rng.uniform(-1, 1) + (1.57 if n_ % 2 else 0)
    l_ = rng.uniform(6, 15)
    fine = np.maximum(fine, seg_line([(x_, y_), (x_ + np.cos(t_) * l_, y_ + np.sin(t_) * l_)], .4) * rng.uniform(.3, .8))
H -= .16 * fine * PL
crease = np.maximum(crease, fine * PL * .3)
tint(PL * np.clip(.55 * fbm(p, 70, 40) + .35 * sstep(50, 80, AL) + .4 * sstep(8, 24, LA) * sstep(60, 30, AL), 0, 1), 1.08, .82, .82)

# all over: a net of tiny folds (cells about a millimetre across), mottled colour, pores
cells = np.concatenate([p + (np.stack([noise(p, 300, o) for o in (1, 11, 21)], 1) - .5) * .0008], 1) * 1000 / np.array([1.15] * 3)


def worley(q):
    """Distance to the border between the two nearest random points: the skin's fine net."""
    base = np.floor(q)
    d1, d2 = np.full(len(q), 9.), np.full(len(q), 9.)
    for i in range(27):
        g = base + np.array([i % 3, i // 3 % 3, i // 9]) - 1
        k = (g.astype(np.int64) * np.array([73856093, 19349663, 83492791])).sum(1)
        rnd = np.stack([((k ^ (k >> 13)) * m_ % 9973) / 9973. for m_ in (127, 311, 743)], 1)
        d = np.linalg.norm(q - g - rnd, axis=1)
        d2 = np.where(d < d1, d1, np.minimum(d2, d))
        d1 = np.minimum(d1, d)
    return d2 - d1


net = np.exp(-(worley(cells) / .16) ** 2)
offnail = 1 - sstep(.3, .5, nl)
pal_all = np.where(ch >= 10, PL, 0)
for f in range(5):
    mm = ch == 2 * f + 1
    pal_all[mm] = 1
H -= (.055 - .02 * pal_all) * net * offnail
H += (fbm(p, 500, 5) - .5) * .06 * offnail
C *= (1 + (fbm(p, 60, 9) - .5) * .34 * np.array([[.55, 1.0, 1.05]]).T).T if False else 1 + (fbm(p, 60, 9) - .5)[:, None] * .34 * np.array([[.5, 1.0, 1.05]])
C *= 1 + (noise(p, 900, 2) - .5)[:, None] * .09
C *= 1 - .10 * (net * offnail)[:, None]
tint(crease, .74, .55, .50)

# ---------------------------------------------------------------- slopes in texture space, and the picture
Hm = np.zeros((RES, RES))
Hm[sel] = H
Hm = ndimage.gaussian_filter(Hm, .5)
gu, gv = np.gradient(Hm, axis=1), np.gradient(Hm, axis=0)
KS = .25                                  # the picture's full range: millimetres of height a texel
st = lambda g: np.clip(127.5 + g / KS * 127.5, 0, 255)  # noqa: E731
Cm = np.ones((RES, RES, 3))
Cm[sel] = C
top = np.stack([st(gu), st(gv), np.clip(127.5 + Hm * 90, 0, 255)], 2)
img = np.concatenate([top, np.clip(Cm * 127.5, 0, 255)], 0)
Image.fromarray(np.round(img).astype(np.uint8)).save(os.path.join(OUT, 'hands.webp'), quality=88, method=6)
print('hands.webp', os.path.getsize(os.path.join(OUT, 'hands.webp')))

# ---------------------------------------------------------------- the mesh file
FC = np.concatenate([QS[:, [0, 1, 2]], QS[:, [0, 2, 3]]])
g3 = np.zeros((RES, RES))
nv = len(src)
Pv, Nv = P[src], N[src]
al, la, de = palm_xy(Pv)
isP = np.zeros(nv)
for f in range(5):
    mm = fw_[src][:, f] > .5
    s, a, r = finger_xy(Pv[mm], f)
    isP[mm] = sstep(.25, -.35, np.cos(a))
mm = fw_[src].max(1) <= .5
isP[mm] = sstep(-.35, .3, Nv[mm] @ pn)
isP *= sstep(-.025, .004, al)
# ambient occlusion from the open hand would be wrong once it closes: only the clefts between the fingers and the palm's cup
lap = np.zeros(NV)
cnt = np.zeros(NV)
for k in range(4):
    np.add.at(lap, Q[:, k], ((P[Q].mean(1) - P[Q[:, k]]) * N[Q[:, k]]).sum(1))
    np.add.at(cnt, Q[:, k], 1)
cav = np.clip(1 - np.maximum(0, lap / cnt) * 1500, .35, 1)
order = np.argsort(-WT[src], axis=1)[:, :4]
w4 = np.take_along_axis(WT[src], order, 1)
w4 /= w4.sum(1, keepdims=True)
wq = np.round(w4 * 255).astype(np.int64)
wq[:, 0] += 255 - wq.sum(1)
b = np.zeros((nv, 44), np.uint8)
b[:, 0:12] = Pv.astype('<f4').view(np.uint8).reshape(nv, 12)
b[:, 12:15] = np.round(Nv * 127).astype(np.int8).view(np.uint8)
b[:, 15] = np.round(np.clip(.55 + .45 * cav[src], 0, 1) * 127)
b[:, 16] = 5
b[:, 17] = np.round(isP * 255)
b[:, 18] = np.round(np.clip(-al / .05, 0, 1) * 255)
b[:, 19] = np.round(cav[src] * 255)
b[:, 20:24], b[:, 24:28] = wq, order
b[:, 28:36] = np.int8(-127).view(np.uint8)
uv = np.round(TX / RES * 65535).astype(int)
for k in range(2):
    b[:, 36 + 2 * k], b[:, 37 + 2 * k] = uv[:, k] >> 8, uv[:, k] & 255
b[:, 43] = np.round(np.clip(nail[src], 0, 1) * 255)
mor = np.clip(np.round(X[src][:, 3:18] / 1e-4), -32767, 32767).astype('<i2')
r5 = lambda v: [round(float(q), 5) for q in v]  # noqa: E731
rad = []
for f in range(5):
    row = []
    for k in range(3):
        mm = (WT[:, 18 + 3 * f + k] > .6)
        q = P[mm] - FJ[f, k]
        row.append(round(float(np.percentile(-(q @ dors[f, k]), 85)), 5))
    rad.append(row)
head = {'nv': nv, 'ni': int(FC.size), 'pn': r5(pn), 'dir': r5(hdir), 'across': r5(across),
        'f': [{'j': [r5(j) for j in FJ[f, :3]], 'tip': r5(tipP[f]), 'back': [r5(d) for d in dors[f]], 'pad': rad[f]} for f in range(5)]}
hb = json.dumps(head, separators=(',', ':')).encode()
hb += b' ' * (-len(hb) % 4)
with open(os.path.join(OUT, 'hands.bin'), 'wb') as f_:
    f_.write(b'GWHD' + struct.pack('<I', len(hb)) + hb + b.tobytes() + mor.tobytes() + b'\0' * (-(nv * 74) % 4) + FC.astype('<u2').tobytes())
print('hands.bin', nv, 'verts', len(FC), 'tris', os.path.getsize(os.path.join(OUT, 'hands.bin')), 'bytes', 'pads', rad)
