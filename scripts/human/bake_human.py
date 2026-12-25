"""Bakes the game's human body from the CC0 MakeHuman base mesh.

    sh scripts/human/fetch-makehuman.sh            # once: sparse clone of the source data
    python3 scripts/human/bake_human.py [mhdir]    # writes assets/models/human.bin
    FEET=1 python3 scripts/human/bake_human.py ... # only the bare foot (assets/models/feet.bin)
    node scripts/human/modest.mjs                  # always: lays the torso, hips and thighs as plain draped clothes

What comes out (see the loader in src/js/12-human.js for the exact byte layout):
  * one skinned mesh (body, eyes, teeth, tongue, lashes) in the game's rest pose and units (metres,
    y up, +z forward, +x is the character's left), with 48 bones: the game's 18 + 15 finger bones per hand
  * morph targets applied in the vertex shader: feminine, heavy, thin, muscular, blink
  * per-vertex region fields (signed distances) that let the fragment shader draw clothes, hair, beards,
    masks and hems at full resolution on a single shared mesh: jacket, trousers, boots, scalp, beard,
    eyebrows, bandana, balaclava opening, plus lips/eyelid/nail/ear masks
  * clothes: the cloth areas are smoothed (no anatomy shows through) and inflated; boots are smoothed
    feet with a flat sole
  * baked ambient occlusion (from a voxel distance field)
  * four levels of detail as index lists over the same vertices
  * the joint table (HJ) and the finger chains, written into the file header
"""
import json
import os
import struct
import sys
import time

import numpy as np
from scipy import ndimage, sparse
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from mhio import load_obj, load_target, load_skeleton, joint_pos, load_proxy  # noqa: E402
import qem  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.cache', 'makehuman')
DATA = os.path.join(MH, 'makehuman', 'data')
MASKS = os.path.join(MH, 'mpfb', 'src', 'mpfb', 'data', 'textures')
OUT = os.path.join(ROOT, 'assets', 'models', 'human.bin')
t0 = time.time()


def log(*a):
    print('[%5.1fs]' % (time.time() - t0), *a, flush=True)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- source mesh and body shape
V0, UV, faces = load_obj(os.path.join(DATA, '3dobjs', 'base.obj'))
NB0 = len(V0)


def tgt(name):
    return load_target(os.path.join(DATA, 'targets', name + '.target'), NB0)


races = ['caucasian', 'african', 'asian']
male = sum(tgt('macrodetails/%s-male-young' % r) for r in races) / 3 \
    + tgt('macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions')
female = sum(tgt('macrodetails/%s-female-young' % r) for r in races) / 3 \
    + tgt('macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions')
U = 'macrodetails/universal-%s-young-%s.target'
fat = (tgt(U[:-7] % ('male', 'averagemuscle-maxweight')) + tgt(U[:-7] % ('female', 'averagemuscle-maxweight'))) / 2
thin = (tgt(U[:-7] % ('male', 'averagemuscle-minweight')) + tgt(U[:-7] % ('female', 'averagemuscle-minweight'))) / 2
mus = (tgt(U[:-7] % ('male', 'maxmuscle-averageweight')) + tgt(U[:-7] % ('female', 'maxmuscle-averageweight'))) / 2
EX = 'expression/units/caucasian/'
blink = tgt(EX + 'eye-left-closure') + tgt(EX + 'eye-right-closure')
V = V0 + male
dfem = female - male
log('targets applied')

sk, mhw = load_skeleton(os.path.join(DATA, 'rigs'))


def J(name, Vs=None):
    return joint_pos(sk, V if Vs is None else Vs, name)


body_v = sorted({i for g, vi, ti in faces if g == 'body' for i in vi})
foot_min = V[body_v, 1].min()
eyeL = (J('eye.L____head') + J('eye.R____head')) / 2
SOLE = 0.018           # boot sole thickness: the bare foot stands this far above the ground
EYE_Y = 1.672          # eye height standing in boots
S = (EYE_Y - SOLE) / (eyeL[1] - foot_min)
OFF = np.array([0, SOLE - foot_min * S, 0])


def tf(p):
    return np.asarray(p) * S + OFF


log('scale %.4f, height %.3f m' % (S, (V[body_v, 1].max() - foot_min) * S + SOLE))

# ---------------------------------------------------------------- which faces we keep
KEEP = {'body': 0, 'helper-upper-teeth': 2, 'helper-lower-teeth': 2, 'helper-tongue': 3,
        'helper-l-eyelashes-1': 4, 'helper-r-eyelashes-1': 4, 'helper-l-eyelashes-2': 4, 'helper-r-eyelashes-2': 4}
MAT_BODY, MAT_EYE, MAT_TOOTH, MAT_TONGUE, MAT_LASH = 0, 1, 2, 3, 4
used = sorted({i for g, vi, ti in faces if g in KEEP for i in vi})
remap = -np.ones(NB0, np.int64)
remap[used] = np.arange(len(used))
tris, tmat = [], []
vuv = np.full((NB0, 2), -1.0)
for g, vi, ti in faces:
    if g not in KEEP:
        continue
    for k in range(len(vi)):
        if ti[k] >= 0 and vuv[vi[k], 0] < 0:
            vuv[vi[k]] = UV[ti[k]]
    q = [remap[i] for i in vi]
    if len(q) == 4:  # split along the shorter diagonal
        a, b, c, d = [V[i] for i in vi]
        if np.linalg.norm(a - c) <= np.linalg.norm(b - d):
            tris += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
        else:
            tris += [[q[0], q[1], q[3]], [q[1], q[2], q[3]]]
        tmat += [KEEP[g]] * 2
    else:
        tris.append(q[:3])
        tmat.append(KEEP[g])
nb = len(used)
P = tf(V[used])
UVv = vuv[used]

# eyes: the high-poly eye proxy fitted to the shaped base mesh
epos, efaces, _, eref, ew = load_proxy(os.path.join(DATA, 'eyes', 'high-poly', 'high-poly.mhclo'),
                                       os.path.join(DATA, 'eyes', 'high-poly', 'high-poly.obj'), V)
ne = len(epos)
P = np.concatenate([P, tf(epos)])
for g, vi, ti in efaces:
    q = [nb + i for i in vi]
    if len(q) == 4:
        tris += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
        tmat += [MAT_EYE] * 2
    else:
        tris.append(q[:3])
        tmat.append(MAT_EYE)
F = np.array(tris, np.int64)
FM = np.array(tmat)
NV = len(P)
vmat = np.zeros(NV, np.int64)
for k in range(3):
    vmat[F[:, k]] = np.maximum(vmat[F[:, k]], FM)
log('mesh', NV, 'verts', len(F), 'tris')


def lift(d_base, d_eye=None):
    """A per-base-vertex array onto our vertex list (eyes interpolate their reference vertices)."""
    a = d_base[used]
    if d_eye is None:
        e = (d_base[eref[:, 0]] * ew[:, 0:1] + d_base[eref[:, 1]] * ew[:, 1:2] + d_base[eref[:, 2]] * ew[:, 2:3]) \
            if d_base.ndim == 2 else d_base[eref[:, 0]]
    else:
        e = d_eye
    return np.concatenate([a, e])


# ---------------------------------------------------------------- skeleton
# game bones: 0 pel 1 spi 2 che 3 nec 4 hea | 5 uaL 6 faL 7 haL | 8 9 10 R | 11 thL 12 shL 13 ftL | 14 15 16 R | 17 jaw
# 18..32 left fingers (thumb, index, middle, ring, pinky; 3 segments each), 33..47 right fingers
NBONE = 48


def game_bone(name):
    """MakeHuman bone -> list of (game bone, share)."""
    s = 1 if name.endswith('.R') else 0
    base = name.split('.')[0]
    arm = 3 * s
    leg = 3 * s
    if base in ('root', 'pelvis', 'spine05'):
        return [(0, 1)]
    if base in ('spine04', 'spine03'):
        return [(1, 1)]
    if base in ('spine02', 'spine01', 'breast', 'clavicle'):
        return [(2, 1)]
    if base == 'shoulder01':
        return [(2, .45), (5 + arm, .55)]
    if base in ('neck01', 'neck02'):
        return [(3, 1)]
    if base == 'neck03':
        return [(3, .5), (4, .5)]
    if base in ('upperarm01', 'upperarm02'):
        return [(5 + arm, 1)]
    if base in ('lowerarm01', 'lowerarm02'):
        return [(6 + arm, 1)]
    if base == 'wrist' or base.startswith('metacarpal'):
        return [(7 + arm, 1)]
    if base.startswith('finger'):
        f, seg = int(base[6]) - 1, int(base[8]) - 1
        return [(18 + 15 * s + 3 * f + seg, 1)]
    if base in ('upperleg01', 'upperleg02'):
        return [(11 + leg, 1)]
    if base in ('lowerleg01', 'lowerleg02'):
        return [(12 + leg, 1)]
    if base == 'foot' or base.startswith('toe'):
        return [(13 + leg, 1)]
    chain, b = [], name
    while b:
        chain.append(b)
        b = sk['bones'][b]['parent']
    if 'jaw' in chain:
        return [(17, 1)]
    return [(4, 1)]


Wb = np.zeros((NB0, NBONE))
for bname, lst in mhw.items():
    for gb, share in game_bone(bname):
        idx = np.array([a for a, w in lst], np.int64)
        w = np.array([w for a, w in lst])
        np.add.at(Wb[:, gb], idx, w * share)
Wv = lift(Wb)
Wv[nb:] = 0
Wv[nb:, 4] = 1  # eyes ride the head
Wv /= Wv.sum(1, keepdims=True) + 1e-12
bad = Wv.sum(1) < .5
Wv[bad, 2] = 1
log('weights', int(bad.sum()), 'unweighted verts')

side = {'L': '.L', 'R': '.R'}
JS = {}
JS['pel'] = tf(J('spine05____head'))
JS['spi'] = tf(J('spine04____head'))
JS['che'] = tf(J('spine02____head'))
JS['nec'] = tf(J('neck01____head'))
eyeC = {s: tf(J('eye%s____head' % side[s])) for s in 'LR'}
eyeT = {s: tf(J('eye%s____tail' % side[s])) for s in 'LR'}
eye_r = np.linalg.norm(P[nb:][P[nb:, 0] > 0] - eyeC['L'], axis=1).max()
eye_front_z = eyeC['L'][2] + eye_r
# the head joint keeps the old rig's relation to the eyes (camera, goggles and helmet offsets use it)
JS['hea'] = np.array([0, eyeC['L'][1] - .1135, eye_front_z - .0965])
JS['jaw'] = tf(J('jaw____head'))
for s in 'LR':
    x = side[s]
    JS['sh' + s] = tf(J('upperarm01%s____head' % x))
    JS['el' + s] = tf(J('lowerarm01%s____head' % x))
    JS['wr' + s] = tf(J('wrist%s____head' % x))
    JS['hi' + s] = tf(J('upperleg01%s____head' % x))
    JS['kn' + s] = tf(J('lowerleg01%s____head' % x))
    JS['an' + s] = tf(J('foot%s____head' % x))
    toes = np.array([tf(J('toe%d-1%s____head' % (i, x))) for i in (2, 3, 4)]).mean(0)
    JS['ba' + s] = np.array([toes[0], SOLE + .012, toes[2]])

# hands: knuckles, palm normal, the grip point and the finger chains
hand = {}
for s in 'LR':
    x = side[s]
    W_ = JS['wr' + s]
    K = {f: tf(J('finger%d-1%s____head' % (f, x))) for f in range(2, 6)}
    hdir = (K[3] + K[4]) / 2 - W_
    hdir /= np.linalg.norm(hdir)
    across = K[2] - K[5]  # pinky -> index
    pn = np.cross(across, hdir) if s == 'L' else np.cross(hdir, across)
    pn /= np.linalg.norm(pn)
    # the palm faces the side the thumb tip sits on
    th = tf(J('finger1-3%s____tail' % x))
    if np.dot(th - (W_ + K[3]) / 2, pn) < 0:
        pn = -pn
    kn = np.mean([K[f] for f in K], 0)
    grip = across / np.linalg.norm(across)
    ha = kn - hdir * .022 + pn * .021
    JS['ha' + s] = ha
    chains = []
    for f in range(1, 6):
        js = [tf(J('finger%d-%d%s____head' % (f, k, x))) for k in (1, 2, 3)] + [tf(J('finger%d-3%s____tail' % (f, x)))]
        axes = []
        for k in range(3):
            d = js[k + 1] - js[k]
            d /= np.linalg.norm(d)
            a = np.cross(d, pn)
            a /= np.linalg.norm(a)
            axes.append(a)
        if f == 1:  # the thumb swings across the palm about the hand's long axis first
            axes[0] = hdir * (1 if s == 'L' else -1)
            if np.dot(np.cross(axes[0], js[3] - js[0]), pn) < 0:
                axes[0] = -axes[0]
        chains.append({'j': [list(map(float, j)) for j in js[:3]], 'a': [list(map(float, a)) for a in axes],
                       'tip': list(map(float, js[3]))})
    hand[s] = {'pn': pn.tolist(), 'dir': hdir.tolist(), 'grip': grip.tolist(), 'f': chains}
log('palm normal L', np.round(hand['L']['pn'], 2), 'R', np.round(hand['R']['pn'], 2))

# ---------------------------------------------------------------- UV-space masks (MakeHuman's region paintings)
def mask(name):
    path = os.path.join(MASKS, 'mpfb_%s.jpg' % name)
    im = np.asarray(Image.open(path).convert('L'), np.float64) / 255
    im = ndimage.gaussian_filter(im, 2)
    h, w = im.shape
    u = np.clip(UVv[:, 0], 0, 1)
    v = np.clip(UVv[:, 1], 0, 1)
    m = im[np.clip(((1 - v) * (h - 1)).astype(int), 0, h - 1), np.clip((u * (w - 1)).astype(int), 0, w - 1)]
    m[UVv[:, 0] < 0] = 0
    return np.concatenate([m, np.zeros(ne)])


lips_m = mask('lips')
lid_m = mask('eyelids')
ear_m = mask('ears')
nail_m = np.maximum(mask('fingernails'), mask('toenails'))
mouth_m = mask('inside-mouth')
face_m = mask('face')
log('masks sampled')

# ---------------------------------------------------------------- adjacency, normals, smoothing
def adjacency(n, F):
    i = np.concatenate([F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]])
    j = np.concatenate([F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]])
    A = sparse.coo_matrix((np.ones(len(i)), (i, j)), shape=(n, n)).tocsr()
    A.data[:] = 1
    return A


def vnormals(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    N = np.zeros_like(P)
    for k in range(3):
        np.add.at(N, F[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


A = adjacency(NV, F)
deg = np.asarray(A.sum(1)).ravel() + 1e-12


def smooth_field(x, it=1):
    for _ in range(it):
        x = (A @ x) / (deg if x.ndim == 1 else deg[:, None])
    return x


def taubin(P, w, it, lam=.5, mu=-.53):
    """Smooths shapes where w>0 without shrinking them."""
    w = w[:, None]
    for _ in range(it):
        for f in (lam, mu):
            L = (A @ P) / deg[:, None] - P
            P = P + f * w * L
    return P


# ---------------------------------------------------------------- region fields (metres, + inside)
x, y, z = P[:, 0].copy(), P[:, 1].copy(), P[:, 2].copy()
ax = np.abs(x)
bw = lambda *bs: Wv[:, list(bs)].sum(1)  # noqa: E731
armL = bw(5, 6, 7, *range(18, 33))
armR = bw(8, 9, 10, *range(33, 48))
handW = bw(7, 10, *range(18, 48))
legW = bw(11, 12, 13, 14, 15, 16)
headW = bw(4, 17) + .5 * bw(3)
isbody = vmat == MAT_BODY

# sleeves end just above the wrist
sleeve = np.full(NV, 1.0)
for s, aw in (('L', armL), ('R', armR)):
    e, w_ = JS['el' + s], JS['wr' + s]
    d = w_ - e
    L = np.linalg.norm(d)
    t = ((P - e) @ d) / (L * L)
    v = (0.93 - t) * L
    sleeve = np.where(aw > .3, np.minimum(sleeve, v), sleeve)
neck_y = JS['nec'][1]
collar_y = neck_y - .045 + .05 * smoothstep(.06, -.06, z - JS['nec'][2])  # lower at the front
f_collar = collar_y - y
HEM_Y = .86
f_hem = y - HEM_Y + .03 * (1 - legW)  # the jacket covers the hips, the legs leave it at the hem
f_jacket = np.minimum.reduce([sleeve, f_collar, f_hem])
f_jacket[~isbody] = -.2
WAIST_Y = 1.0
f_pants = np.minimum(WAIST_Y - y, .2)
f_pants[legW + bw(0) < .2] = np.minimum(f_pants[legW + bw(0) < .2], -.01)
f_pants[~isbody] = -.2
BOOT_Y = JS['anL'][1] + .125
f_boot = np.where(legW > .5, BOOT_Y - y + .012 * np.sign(z - JS['anL'][2]), -.2)
f_boot[~isbody] = -.2

# head landmarks
hv = (headW > .6) & isbody
zc = eyeC['L'][2] - .085            # a point inside the skull: azimuth is measured around it
th_ = np.degrees(np.arctan2(ax, z - zc))  # 0 = straight ahead, 180 = back of the head
eyeY = eyeC['L'][1]
ear = ear_m > .35
earTop = y[ear & hv].max()
earBot = y[ear & hv].min()
earMid = (earTop + earBot) / 2
mouthY = y[(lips_m > .5)].mean()
lip_top = y[(lips_m > .5)].max()
lip_bot = y[(lips_m > .5)].min()
mouth_w = ax[(lips_m > .5)].max()
front = hv & (z > zc) & (th_ < 30)
nose_tip_i = np.argmax(np.where(front & (y < eyeY) & (y > mouthY), z, -9))
noseY = y[nose_tip_i]
nose_bot = noseY - .012
chin_front = hv & (ax < .01) & (z > zc + .05)
chinY = y[chin_front].min()
log('landmarks: eye %.3f nose %.3f mouth %.3f chin %.3f ear %.3f..%.3f' % (eyeY, noseY, mouthY, chinY, earBot, earTop))


def interp_deg(table, t):
    a = np.array(table)
    return np.interp(t, a[:, 0], a[:, 1])


# hairline height around the head
hair_line = interp_deg([(0, eyeY + .058), (25, eyeY + .056), (45, eyeY + .04), (62, eyeY + .012),
                        (72, earMid - .004), (80, earMid - .002), (86, earTop + .012), (100, earTop + .01),
                        (125, earTop - .01), (150, earBot - .022), (180, earBot - .03)], th_)
f_scalp = y - hair_line
f_scalp = np.minimum(f_scalp, .02 - ear_m * .05)
f_scalp[~hv] = np.minimum(f_scalp[~hv], -.05)
f_scalp[~isbody] = -.2

# beard: below the cheek line, above the neck, in front of the ears; not on the lips or nose
cheek = interp_deg([(0, nose_bot - .003), (12, nose_bot), (28, noseY - .004), (45, eyeY - .042),
                    (65, eyeY - .045), (78, earMid - .006), (84, earMid - .002), (92, earMid - .02), (110, earBot - .04)], th_)
neck_lim = interp_deg([(0, chinY - .045), (60, chinY - .03), (90, earBot - .05), (110, earBot - .05)], th_)
f_beard = np.minimum.reduce([cheek - y, y - neck_lim, (96 - th_) * .001])
f_beard = np.minimum(f_beard, .004 - lips_m * .02)
f_beard[~(isbody & (headW > .35))] = -.2
f_mous = np.minimum.reduce([nose_bot - .002 - y, y - lip_top + .0005, mouth_w + .004 - ax, (z - zc - .07)])
f_mous[~isbody] = -.2
# eyebrows: an arc above each eye
ex = eyeC['L'][0]
bx = ax - ex
brow_c = eyeY + .02 + .004 * np.cos(np.clip(bx / .03, -1.5, 1.5) * 1.1) - .006 * smoothstep(.01, .03, bx)
f_brow = np.minimum.reduce([.0042 * (1 - .4 * smoothstep(0, .028, bx)) - np.abs(y - brow_c), bx + .021, .028 - bx,
                            z - zc - .06])
f_brow[~(hv)] = -.2
# bandana: the lower face, from the bridge of the nose round to the back of the head
cov_top = interp_deg([(0, eyeY - .02), (30, eyeY - .03), (70, earBot - .002), (110, earBot - .01), (180, mouthY - .01)], th_)
cov_bot = interp_deg([(0, chinY - .075), (40, chinY - .06), (80, earBot - .07), (180, mouthY - .065)], th_)
f_cover = np.minimum(cov_top - y, y - cov_bot)
f_cover[~(isbody & ((headW > .2) | (bw(3) > .2)))] = -.2
# balaclava: everything above the neck except a slot for the eyes
slot = np.minimum.reduce([.018 - np.abs(y - eyeY - .002), .068 - ax, (z - zc - .04)])
f_eye = slot
f_eye[~isbody] = -.2

# ---------------------------------------------------------------- clothes: smooth away anatomy, then inflate
S_j = smoothstep(-.01, .01, f_jacket)
S_p = smoothstep(-.01, .01, f_pants) * (1 - S_j)
S_b = smoothstep(-.012, .012, f_boot)
foot = bw(13, 16)
P0 = P.copy()
P = taubin(P, np.clip(np.maximum(S_j * .9, S_p) * (1 - handW), 0, 1) * isbody, 14)
P = taubin(P, np.clip(foot * 1.2, 0, 1) * isbody, 40, lam=.6, mu=-.62)
N = vnormals(P, F)
infl = .0075 * S_j + .010 * S_j * smoothstep(1.08, .9, y) + S_p * (.007 + .008 * smoothstep(.75, .45, y)) * (1 - S_b) + .0045 * S_b * (1 - foot)
infl *= isbody
P = P + N * infl[:, None]
# the sole: flatten what is near the ground, push it down to y=0
sole = isbody & (foot > .5) & (P[:, 1] < SOLE + .02)
k = smoothstep(SOLE + .02, SOLE + .002, P[:, 1])
P[:, 1] = np.where(sole, P[:, 1] * (1 - k) + 0 * k, P[:, 1])
# work boots: melt the toes away, then pull the foot onto a boot shape (heel, toe box, shaft, flat sole)
toe = isbody & (foot > .5)
P[toe, 1] = np.maximum(P[toe, 1], 0)
bootW = np.clip(smoothstep(BOOT_Y + .01, BOOT_Y - .03, P[:, 1]) * legW, 0, 1) * isbody
for _ in range(30):
    L = (A @ P) / deg[:, None] - P
    P = P + .6 * np.clip(foot * 1.5, 0, 1)[:, None] * isbody[:, None] * L


def boot_sdf(Q, sd):
    an, ba = np.array(JS['an' + sd]), np.array(JS['ba' + sd])
    fv = isbody & (foot > .5) & (np.sign(P[:, 0]) == (1 if sd == 'L' else -1))
    zt, zh = P0[fv, 2].max() + .012, P0[fv, 2].min() - .008
    cx = lambda zz: an[0] + (ba[0] - an[0]) * np.clip((zz - an[2]) / (ba[2] - an[2]), 0, 1.3)  # noqa: E731

    def ell(c, r):
        q = (Q - c) / r
        k0 = np.linalg.norm(q, axis=1)
        return (k0 - 1) * r.min()

    heel = ell(np.array([an[0] + .002 * np.sign(an[0]), .05, zh + .046]), np.array([.043, .056, .05]))
    mid = ell(np.array([cx((zh + zt) / 2), .045, (zh + zt) / 2 + .01]), np.array([.05, .048, .085]))
    tz = zt - .058
    toe_ = ell(np.array([cx(tz), .038, tz]), np.array([.05, .04, .06]))
    # shaft: a vertical round tube round the ankle, a little wider than the leg
    d2 = np.hypot((Q[:, 0] - an[0]) / 1.0, (Q[:, 2] - an[2] - .004) / 1.12)
    shaft = np.maximum(d2 - .052, np.maximum(.045 - Q[:, 1], Q[:, 1] - BOOT_Y - .02))
    def smin(a, b, k):
        h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
        return b * (1 - h) + a * h - k * h * (1 - h)
    d = smin(smin(smin(heel, mid, .03), toe_, .03), shaft, .035)
    return np.maximum(d, -Q[:, 1])


for sd, sg in (('L', 1), ('R', -1)):
    sel = (bootW > .01) & (np.sign(P[:, 0]) == sg)
    Q = P[sel].copy()
    for _ in range(12):
        d0, e = boot_sdf(Q, sd), 1e-4
        g = np.stack([(boot_sdf(Q + np.eye(3)[k] * e, sd) - d0) / e for k in range(3)], 1)
        g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
        Q = Q - g * d0[:, None]
    w = bootW[sel][:, None]
    P[sel] = P[sel] * (1 - w) + Q * w
cloth_disp = np.linalg.norm(P - P0, axis=1)
log('clothes fitted')

# ---------------------------------------------------------------- the bare left foot, on its own (feet.bin)
# What a boot is made on, and what is there without one (src/js/14g-feet.js mirrors it for the right). It stands on the
# ground: the leg above it is a boot sole longer, taken up between the ankle and the calf.
def bake_foot():
    keep = isbody & (P0[:, 0] > 0) & (legW > .5) & (P0[:, 1] < .34)
    f = F[np.isin(FM, [MAT_BODY]) & keep[F].all(1)]
    ids = np.unique(f)
    inv = -np.ones(NV, np.int64)
    inv[ids] = np.arange(len(ids))
    B = P0.copy()
    B[:, 1] -= SOLE * smoothstep(.30, .10, B[:, 1])
    n_ = vnormals(B, F)
    # creases between the toes, under the arch: how much of the sky each point sees within two centimetres
    pts, nn = B[ids], n_[ids]
    d = pts[None] - pts[:, None]
    L = np.linalg.norm(d, axis=2) + 1e-9
    c = np.clip((d * nn[:, None]).sum(2) / L, 0, 1) * np.exp(-(L / .012) ** 2)
    c /= np.exp(-(L / .012) ** 2).sum(1)[:, None]
    ao_ = np.clip(1 - 5.5 * c.sum(1), .25, 1)
    o4 = np.argsort(-Wv, axis=1)[ids, :4]
    w = np.take_along_axis(Wv[ids], o4, 1)
    w = np.round(w / w.sum(1, keepdims=True) * 255).astype(np.int64)
    w[:, 0] += 255 - w.sum(1)
    out = np.zeros((len(ids), 26), np.uint8)
    out[:, 0:12] = pts.astype('<f4').view(np.uint8).reshape(-1, 12)
    out[:, 12:15] = np.clip(np.round(nn * 127), -127, 127).astype(np.int8).view(np.uint8)
    out[:, 15] = np.round(ao_ * 127).astype(np.uint8)
    out[:, 16] = np.clip(np.round(nail_m[ids] * 255), 0, 255).astype(np.uint8)
    out[:, 18:22] = w
    out[:, 22:26] = o4
    ix = inv[f].ravel().astype('<u2')
    dst = os.path.join(os.path.dirname(OUT), 'feet.bin')
    with open(dst, 'wb') as h:
        h.write(b'GWF1' + struct.pack('<II', len(ids), ix.size) + out.tobytes() + ix.tobytes())
    log('wrote', dst, len(ids), 'points', ix.size // 3, 'triangles', os.path.getsize(dst), 'bytes')


bake_foot()
if os.environ.get('FEET'):
    sys.exit(0)

# morph deltas follow the smoothing: smooth them the same way where cloth is
def morph(d_base):
    d = lift(d_base) * S
    d[:nb] = d[:nb]
    w = np.clip(np.maximum(S_j, S_p) * (1 - handW), 0, 1)[:, None]
    ds = smooth_field(d, 4)
    return d * (1 - w) + ds * w


M_fem, M_fat, M_thin, M_mus, M_blink = morph(dfem), morph(fat), morph(thin), morph(mus), lift(blink) * S
M_blink[nb:] = 0
# eyes follow the eye-socket shape changes of the body morphs (they would poke out otherwise)
for M_ in (M_fem, M_fat, M_thin, M_mus):
    for s, sg in (('L', 1), ('R', -1)):
        sel = (vmat == MAT_EYE) & (np.sign(P[:, 0]) == sg)
        near = (np.linalg.norm(P - eyeC[s], axis=1) < .03) & isbody
        if near.any():
            M_[sel] = M_[near].mean(0)

# ---------------------------------------------------------------- normals and ambient occlusion
N = vnormals(P, F)
VOX = .004
lo = P.min(0) - .06
dims = np.ceil((P.max(0) + .06 - lo) / VOX).astype(int) + 1
occ = np.zeros(dims, bool)
a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
for u in np.linspace(0, 1, 7):
    for v in np.linspace(0, 1 - u, max(1, int(round((1 - u) * 6)) + 1)):
        p = a + (b - a) * u + (c - a) * v
        ijk = np.round((p - lo) / VOX).astype(int)
        occ[ijk[:, 0], ijk[:, 1], ijk[:, 2]] = True
dist = ndimage.distance_transform_edt(~occ) * VOX


def sdist(p):
    ijk = (p - lo) / VOX
    return ndimage.map_coordinates(dist, ijk.T, order=1, mode='nearest')


ao = np.ones(NV)
for r, wgt in ((.012, .35), (.03, .35), (.07, .3)):
    ao -= wgt * (1 - np.clip(sdist(P + N * r) / r, 0, 1)) ** 1.3
ao = np.clip(ao, 0, 1)
ao[vmat == MAT_EYE] = np.clip(ao[vmat == MAT_EYE] * 1.3, 0, 1)
cav = np.clip(1 - (1 - np.clip(sdist(P + N * .005) / .005, 0, 1)) * 1.2, 0, 1)
log('ambient occlusion baked; voxels', dims.tolist())

# ---------------------------------------------------------------- weights to 4 influences
order = np.argsort(-Wv, axis=1)[:, :4]
w4 = np.take_along_axis(Wv, order, 1)
w4 /= w4.sum(1, keepdims=True)
wq = np.round(w4 * 255).astype(np.int64)
wq[:, 0] += 255 - wq.sum(1)

# ---------------------------------------------------------------- levels of detail
log('simplifying...')
imp = 1 + 6 * smoothstep(.3, .8, headW) + 4 * handW  # keep detail where people look
main = F[np.isin(FM, [MAT_BODY, MAT_EYE])]
small = F[~np.isin(FM, [MAT_BODY, MAT_EYE])]
lods = qem.simplify(P, main, [9000, 3600, 1400], weight=imp, verbose=True)
LOD = [np.concatenate([main, small]), np.concatenate([lods[0], small]), lods[1], lods[2]]
log('lods', [len(l) for l in LOD])

# ---------------------------------------------------------------- write
def i8(v, unit):
    return np.clip(np.round(v / unit), -127, 127).astype(np.int8)


def u8(v):
    return np.clip(np.round(v * 255), 0, 255).astype(np.uint8)


STRIDE = 44
buf = np.zeros((NV, STRIDE), np.uint8)
buf[:, 0:12] = P.astype('<f4').view(np.uint8).reshape(NV, 12)
buf[:, 12:15] = i8(N, 1 / 127).view(np.uint8)
buf[:, 15] = np.clip(np.round(ao * 127), 0, 127).astype(np.uint8)  # read as a normalized signed byte
buf[:, 16] = vmat
buf[:, 17] = u8(ear_m)
buf[:, 18] = u8(face_m)
buf[:, 19] = u8(cav)
buf[:, 20:24] = wq
buf[:, 24:28] = order
FU = .002  # field unit: 2 mm
for k, f_ in enumerate([f_jacket, f_pants, f_boot, f_scalp]):
    buf[:, 28 + k] = i8(f_, FU).view(np.uint8)
for k, f_ in enumerate([f_beard, f_brow, f_cover, f_eye]):
    buf[:, 32 + k] = i8(f_, FU).view(np.uint8)
for k, f_ in enumerate([lips_m, lid_m, smoothstep(-.002, .003, f_mous), nail_m]):
    buf[:, 36 + k] = u8(f_)
buf[:, 40] = u8(np.clip(mouth_m, 0, 1))
buf[:, 41] = u8(np.clip(cloth_disp / .02, 0, 1))
MU = 1e-4  # morph unit: 0.1 mm
morphs = np.stack([M_fem, M_fat, M_thin, M_mus, M_blink], 1)  # (NV,5,3)
mbuf = np.clip(np.round(morphs / MU), -32767, 32767).astype('<i2').reshape(NV, 15)
idx = np.concatenate([l.ravel() for l in LOD]).astype('<u2')
assert NV < 65536

r = lambda v: [round(float(q), 5) for q in v]  # noqa: E731
head = {
    'version': 1, 'nv': NV, 'stride': STRIDE, 'fieldUnit': FU, 'morphUnit': MU,
    'morphs': ['fem', 'fat', 'thin', 'mus', 'blink'],
    'lods': [], 'joints': {k: r(v) for k, v in JS.items()},
    'hand': {s: {'pn': r(hand[s]['pn']), 'dir': r(hand[s]['dir']), 'grip': r(hand[s]['grip']),
                 'f': [{'j': [r(j) for j in c['j']], 'a': [r(a) for a in c['a']], 'tip': r(c['tip'])} for c in hand[s]['f']]}
             for s in 'LR'},
    'eye': {s: {'c': r(eyeC[s]), 'ax': r((eyeT[s] - eyeC[s]) / np.linalg.norm(eyeT[s] - eyeC[s])), 'r': float(eye_r)} for s in 'LR'},
    'land': {'eyeY': eyeY, 'noseY': noseY, 'mouthY': mouthY, 'chinY': chinY, 'earTop': earTop, 'earBot': earBot,
             'zc': zc, 'hem': HEM_Y, 'waist': WAIST_Y, 'boot': BOOT_Y, 'top': float(P[:, 1].max()),
             'lipTop': lip_top, 'lipBot': lip_bot, 'mouthW': mouth_w},
    'source': 'MakeHuman 1.x base mesh, skeleton, weights and targets (CC0)',
}
off = 0
for l in LOD:
    head['lods'].append([off, int(l.size)])
    off += int(l.size)
hb = json.dumps(head, separators=(',', ':')).encode()
hb += b' ' * ((4 - len(hb) % 4) % 4)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'wb') as f:
    f.write(b'GWH1')
    f.write(struct.pack('<I', len(hb)))
    f.write(hb)
    f.write(buf.tobytes())
    f.write(mbuf.tobytes())
    f.write(idx.tobytes())
log('wrote', OUT, os.path.getsize(OUT), 'bytes')
print(json.dumps(head['joints']))
if os.environ.get('HEADINFO'):
    h = hv & (ear_m < .2)
    for lvl in (eyeY + .04, eyeY, mouthY, chinY + .03):
        s = h & (np.abs(y - lvl) < .006)
        print('level %.3f  halfwidth %.3f  back %.3f front %.3f' % (lvl, ax[s].max(), z[s].min(), z[s].max()))
    print('top', y[h].max(), 'neck at nec y: halfw', ax[isbody & (np.abs(y - JS['nec'][1]) < .006)].max())
