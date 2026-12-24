"""Bakes what makes faces differ, move and look like skin.

    sh scripts/human/fetch-makehuman.sh              # once: the source data
    python3 scripts/human/bake_faces.py [mhdir]      # after bake_human.py; writes assets/models/faces.bin and face.webp

faces.bin: for the vertices of human.bin (same order): where each is on the face's skin map, and shape targets for the
head (MakeHuman's, CC0): what the faces of three ancestries and of old age add to the average one, and the parts of a
face (nose, jaw, cheeks, eyes, lips, brow, ears), each as a list of vertices and small moves; three expressions.
face.webp (1024 x 2048): above, the skin's slope along the map's two axes, and in blue the brows (over .5) and the lines
that age and feeling draw (under .5); below, its colour relative to the person's skin tone.
"""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(__file__))
from mhio import load_obj, load_target, load_skeleton, joint_pos  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.cache', 'makehuman')
DATA, MASKS = os.path.join(MH, 'makehuman', 'data'), os.path.join(MH, 'mpfb', 'src', 'mpfb', 'data', 'textures')
OUT = os.path.join(ROOT, 'assets', 'models')


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- the same body as bake_human.py
V0, UV, faces = load_obj(os.path.join(DATA, '3dobjs', 'base.obj'))
N0 = len(V0)
tgt = lambda n: load_target(os.path.join(DATA, 'targets', n + '.target'), N0)  # noqa: E731
R3 = ['caucasian', 'african', 'asian']
ideal = 'macrodetails/proportions/%s-young-averagemuscle-averageweight-idealproportions'
young = {(s, r): tgt('macrodetails/%s-%s-young' % (r, s)) for s in ('male', 'female') for r in R3}
mean = {s: sum(young[s, r] for r in R3) / 3 for s in ('male', 'female')}
V = V0 + mean['male'] + tgt(ideal % 'male')
sk, _ = load_skeleton(os.path.join(DATA, 'rigs'))
J = lambda n: joint_pos(sk, V, n)  # noqa: E731
body_v = sorted({i for g, vi, ti in faces if g == 'body' for i in vi})
foot = V[body_v, 1].min()
SOLE, EYE_Y = .018, 1.672
S = (EYE_Y - SOLE) / (((J('eye.L____head') + J('eye.R____head')) / 2)[1] - foot)
P0 = V * S + np.array([0, SOLE - foot * S, 0])

raw = open(os.path.join(OUT, 'human.bin'), 'rb').read()
hl = struct.unpack('<I', raw[4:8])[0]
HEAD = json.loads(raw[8:8 + hl])
nv = HEAD['nv']
vt = np.frombuffer(raw, np.uint8, nv * 44, 8 + hl).reshape(-1, 44)
P = vt[:, :12].copy().view('<f4').astype(np.float64)
mat = vt[:, 16]
bones, wts = vt[:, 24:28], vt[:, 20:24] / 255
KEEP = ('body', 'helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue', 'helper-l-eyelashes-1', 'helper-r-eyelashes-1',
        'helper-l-eyelashes-2', 'helper-r-eyelashes-2')
used = np.array(sorted({i for g, vi, ti in faces if g in KEEP for i in vi}))
nb = len(used)
assert np.abs(P[:nb][P[:nb, 1] > 1.6] - P0[used][P[:nb, 1] > 1.6]).max() < 1e-4, 'human.bin and the base mesh disagree'
land, eyeC = HEAD['land'], {s: np.array(HEAD['eye'][s]['c']) for s in 'LR'}
eyeY, noseY, mouthY, chinY = land['eyeY'], land['noseY'], land['mouthY'], land['chinY']
neckY = HEAD['joints']['nec'][1]

# how much of a face shape reaches a vertex: all of it on the head, none by the collar
hw = ((bones == 4) * wts + (bones == 17) * wts).sum(1)
mask = np.where(mat > 0, 1.0, sstep(neckY + .005, neckY + .055, P[:, 1]) * np.clip(hw * 1.6, 0, 1))
eye_v = {s: np.nonzero((mat == 1) & (np.sign(P[:, 0]) == g))[0] for s, g in (('L', 1), ('R', -1))}
near_eye = {s: np.nonzero((np.linalg.norm(P[:nb] - eyeC[s], axis=1) < .026) & (mat[:nb] == 0))[0] for s in 'LR'}


def carry(d_base, align=False):
    """A base-mesh target on human.bin's vertices (metres); eyeballs move with their sockets, never change shape."""
    d = np.zeros((nv, 3))
    d[:nb] = d_base[used] * S
    if align:                              # a whole-body target: only what it does to the head's shape, not where the head is
        ring = (np.abs(P[:nb, 1] - (neckY + .05)) < .015) & (mat[:nb] == 0) & (hw[:nb] > .2)
        d[:nb] -= d[:nb][ring].mean(0)
        d[:, 0] -= 0
    for s in 'LR':
        d[eye_v[s]] = d[near_eye[s]].mean(0)
    return d * mask[:, None]


T = {}
for s in ('male', 'female'):
    for r in R3:
        T[r[:2] + s[0]] = carry(young[s, r] - mean[s], True)
    old = sum(tgt('macrodetails/%s-%s-old' % (r, s)) for r in R3) / 3 - mean[s]
    T['old' + s[0]] = carry(old, True)
for k in T:                                # the eyes keep their height: hats, goggles and the camera sit by them
    e = np.mean([T[k][near_eye[s]].mean(0) for s in 'LR'], 0)
    T[k] -= np.array([0, e[1], e[2] * .7]) * mask[:, None]


def lr(fmt):
    return tgt(fmt % 'l') + tgt(fmt % 'r')


def pair(name, plus, minus):
    """One number both ways: plus for +1, minus for -1."""
    T[name + '+'], T[name + '-'] = carry(plus), carry(minus)


N, M, C = 'nose/nose-', 'mouth/mouth-', 'chin/chin-'
pair('nw', tgt(N + 'width1-incr') + tgt(N + 'width2-incr') * .6, tgt(N + 'width1-decr') + tgt(N + 'width2-decr') * .6)
pair('nb', tgt(N + 'width3-incr') + tgt(N + 'flaring-incr') * .5, tgt(N + 'width3-decr') + tgt(N + 'flaring-decr') * .5)
pair('nl', tgt(N + 'scale-vert-incr'), tgt(N + 'scale-vert-decr'))
pair('nd', tgt(N + 'scale-depth-incr'), tgt(N + 'scale-depth-decr'))
pair('nh', tgt(N + 'hump-incr'), tgt(N + 'curve-concave'))
pair('nt', tgt(N + 'point-up'), tgt(N + 'point-down'))
pair('mw', tgt(M + 'scale-horiz-incr'), tgt(M + 'scale-horiz-decr'))
pair('ul', tgt(M + 'upperlip-volume-incr') + tgt(M + 'upperlip-height-incr'), tgt(M + 'upperlip-volume-decr') + tgt(M + 'upperlip-height-decr') * .7)
pair('ll', tgt(M + 'lowerlip-volume-incr') + tgt(M + 'lowerlip-height-incr'), tgt(M + 'lowerlip-volume-decr') + tgt(M + 'lowerlip-height-decr') * .7)
pair('ma', tgt(M + 'angles-up'), tgt(M + 'angles-down'))
pair('cw', tgt(C + 'width-incr') + tgt(C + 'bones-incr'), tgt(C + 'width-decr') + tgt(C + 'bones-decr'))
pair('ch', tgt(C + 'height-incr'), tgt(C + 'height-decr'))
pair('cp', tgt(C + 'prominent-incr') + tgt(C + 'cleft-incr') * .5, tgt(C + 'prominent-decr'))
pair('cb', lr('cheek/%s-cheek-bones-incr'), lr('cheek/%s-cheek-bones-decr'))
pair('cv', lr('cheek/%s-cheek-volume-incr'), lr('cheek/%s-cheek-volume-decr') + lr('cheek/%s-cheek-inner-decr') * .5)
pair('es', lr('eyes/%s-eye-scale-incr'), lr('eyes/%s-eye-scale-decr'))
pair('et', lr('eyes/%s-eye-corner1-up') + lr('eyes/%s-eye-corner2-down') * .4, lr('eyes/%s-eye-corner1-down') + lr('eyes/%s-eye-corner2-up') * .4)
pair('ef', lr('eyes/%s-eye-eyefold-down') + lr('eyes/%s-eye-eyefold-convex') * .6, lr('eyes/%s-eye-eyefold-up') + lr('eyes/%s-eye-eyefold-concave') * .6)
pair('eb', lr('eyes/%s-eye-bag-incr') + lr('eyes/%s-eye-bag-out') * .5, lr('eyes/%s-eye-bag-decr'))
pair('br', tgt('eyebrows/eyebrows-trans-forward') + tgt('eyebrows/eyebrows-trans-down') * .5, tgt('eyebrows/eyebrows-trans-backward') + tgt('eyebrows/eyebrows-trans-up') * .4)
pair('ba', tgt('eyebrows/eyebrows-angle-up'), tgt('eyebrows/eyebrows-angle-down'))
pair('hf', tgt('head/head-fat-incr'), tgt('head/head-fat-decr'))
pair('hs', tgt('head/head-square'), tgt('head/head-oval'))
pair('ht', tgt('head/head-triangular'), tgt('head/head-invertedtriangular'))
pair('er', lr('ears/%s-ear-scale-incr') + lr('ears/%s-ear-wing-incr') * .7, lr('ears/%s-ear-scale-decr'))

# expressions: worry and fear; strain, pain and anger; lips drawn forward (speech)
EX = lambda n: carry(tgt('expression/units/caucasian/' + n))  # noqa: E731
two = lambda n: EX(n % 'left') + EX(n % 'right')  # noqa: E731
# (fear: the inner ends of the brows up and together, the lids wide, the lips drawn sideways over the teeth and a little
# apart; pain: brows down over eyes squeezed nearly shut, the cheeks up, the lips stretched off the teeth, never a sneer)
E = [two('eyebrows-%s-inner-up') * 1.5 + two('eyebrows-%s-up') * .35 + two('eyebrows-%s-down') * .15 + two('eye-%s-opened-up') * 1.0 + EX('mouth-retraction') * .30
     + EX('mouth-depression-retraction') * .30 + T['ma-'] * .55 + two('nose-%s-dilatation') * .8,
     two('eyebrows-%s-down') * .85 + two('eyebrows-%s-inner-up') * .55 + two('eye-%s-slit') * .8 + EX('nose-compression') * .40 + two('nose-%s-elevation') * .35
     + EX('mouth-retraction') * .30 + EX('mouth-upward-retraction') * .12 + EX('mouth-depression-retraction') * .30 + T['ma-'] * .95,
     EX('mouth-protusion') * .6 + EX('mouth-pursing') * .55]
for e in E:
    for s in 'LR':
        e[eye_v[s]] = 0

# ---------------------------------------------------------------- where the face is on its map: a window of the base mesh's own layout
U0, U1, W0, W1 = .752, .994, .297, .669    # u of the base mesh runs down the face, v across it
vuv = np.full((N0, 2), -1.)
seen = {}
for g, vi, ti in faces:
    if g in KEEP:
        for a, t in zip(vi, ti):
            if t >= 0:
                seen.setdefault(a, []).append(UV[t])
                if vuv[a, 0] < 0:
                    vuv[a] = UV[t]
split = np.array([len(seen.get(a, [])) > 1 and np.ptp(np.array(seen[a]), 0).max() > .01 for a in range(N0)])
to_map = lambda q: np.stack([(q[:, 1] - W0) / (W1 - W0), (q[:, 0] - U0) / (U1 - U0)], 1)  # noqa: E731
muv = np.zeros((nv, 2))
muv[:nb] = to_map(vuv[used])
mw = np.zeros(nv)
edge = np.minimum(np.minimum(muv[:nb, 0], 1 - muv[:nb, 0]), np.minimum(muv[:nb, 1], 1.02 - muv[:nb, 1]))
mw[:nb] = sstep(.0, .05, edge) * (mat[:nb] == 0) * ~split[used] * (hw[:nb] > .02)
muv[mw <= 0] = 0
# eyelashes: metres along the lid, and 0 at the root .. 1 at the tip
for g in [k for k in KEEP if 'lash' in k]:
    ids = np.array(sorted({i for gg, vi, ti in faces if gg == g for i in vi}))
    s = 'L' if '-l-' in g else 'R'
    k = np.searchsorted(used, ids)
    q = P[k] - eyeC[s]
    r = np.linalg.norm(q, axis=1)
    a = np.arctan2(q[:, 0], q[:, 2])
    t = np.zeros(len(k))
    for i in range(len(k)):                # against its neighbours at the same place along the lid
        n_ = np.abs(a - a[i]) < .09
        t[i] = (r[i] - r[n_].min()) / max(1e-5, np.ptp(r[n_]))
    muv[k] = np.stack([(a * .018 + .05) / .1, np.clip(t, 0, 1)], 1)
print('on the map:', int((mw > 0).sum()), 'vertices')

# ---------------------------------------------------------------- the skin map
RES = 1024
F_ = [(vi, ti) for g, vi, ti in faces if g == 'body']
tri, tuv = [], []
for vi, ti in F_:
    q = np.array([UV[t] for t in ti])
    if q[:, 0].max() < U0 or q[:, 1].max() < W0 - .01 or q[:, 1].min() > W1 + .01 or q[:, 0].min() < .6:
        continue
    for a, b, c in ((0, 1, 2), (0, 2, 3)):
        tri.append([vi[a], vi[b], vi[c]])
        tuv.append(q[[a, b, c]])
tri, tuv = np.array(tri), np.array(tuv)
tx = to_map(tuv.reshape(-1, 2)).reshape(-1, 3, 2) * RES
pos = np.zeros((RES, RES, 3))
have = np.zeros((RES, RES), bool)
for t, q in zip(tri, tx):
    x0, y0 = np.clip(np.floor(q.min(0)).astype(int) - 1, 0, RES - 1)
    x1, y1 = np.clip(np.ceil(q.max(0)).astype(int) + 1, 0, RES - 1)
    if x1 <= x0 or y1 <= y0:
        continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    a, b, c = q
    det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(det) < 1e-9:
        continue
    u = ((gx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (gy - a[1])) / det
    v = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / det
    ins = (u > -1e-3) & (v > -1e-3) & (u + v < 1.001)
    yy, xx = gy[ins].astype(int), gx[ins].astype(int)
    w = np.stack([1 - u[ins] - v[ins], u[ins], v[ins]], 1)
    pos[yy, xx] = w @ P0[t]
    have[yy, xx] = True
ii = ndimage.distance_transform_edt(~have, return_distances=False, return_indices=True)
pos = pos[ii[0], ii[1]]
p = pos.reshape(-1, 3)
x, y, z = p.T
ax = np.abs(x)
gyy, gxx = np.mgrid[0:RES, 0:RES] + .5


def mask_at(name, blur=1.5):
    im = np.asarray(Image.open(os.path.join(MASKS, 'mpfb_%s.jpg' % name)).convert('L'), np.float64) / 255
    h, w = im.shape
    im = ndimage.gaussian_filter(im, blur)
    bu, bv = U0 + gyy / RES * (U1 - U0), W0 + gxx / RES * (W1 - W0)
    return ndimage.map_coordinates(im, [(1 - bv) * (h - 1), bu * (w - 1)], order=1, mode='nearest').ravel()


lips, lids, ears = mask_at('lips', 2.5), mask_at('eyelids', 3), mask_at('ears', 3)
soft = lambda m, s_: ndimage.gaussian_filter(m.reshape(RES, RES), s_).ravel()  # noqa: E731
rng = np.random.default_rng(11)
vol = rng.random((64, 64, 64))
noise = lambda f, o=0: ndimage.map_coordinates(vol, ((p * f + o) % 64).T, order=1, mode='grid-wrap')  # noqa: E731
fbm = lambda f, o=0: noise(f, o) * .5 + noise(f * 2.1, o + 7) * .3 + noise(f * 4.3, o + 13) * .2  # noqa: E731
blob = lambda cx, cy, rx, ry, both=True: np.exp(-(((ax if both else x) - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)  # noqa: E731
H = np.zeros(len(p))                       # millimetres
Cc = np.ones((len(p), 3))


def tint(m, r, g, b):
    global Cc
    Cc = Cc * (1 + np.clip(m, 0, 1)[:, None] * (np.array([r, g, b]) - 1))


front = sstep(.03, .06, z - land['zc'])
EX_ = eyeC['L'][0]
# pores: small pits, plainest on the nose and the cheeks beside it
face_i = np.nonzero(front > .1)[0]
pick = rng.choice(face_i, 26000, replace=False)   # by place on the skin itself, so they are round on the cheeks too
deep = rng.uniform(.25, 1, len(pick))
pores = np.zeros(len(p))
d, near = cKDTree(p[pick]).query(p[face_i], distance_upper_bound=.0010)
ok_ = np.isfinite(d)
pores[face_i[ok_]] = np.exp(-(d[ok_] / .00030) ** 2) * deep[near[ok_]]
# (and finer ones everywhere else on the face)
fine = .55 * front * (1 - .6 * np.exp(-((ax - EX_) / .02) ** 2 - ((y - eyeY + .004) / .014) ** 2))
oily = np.clip(fine + blob(0, noseY + .004, .016, .022) + blob(.026, noseY + .006, .016, .018) * .9 + blob(0, eyeY + .05, .035, .02) * .45 + blob(0, chinY + .012, .018, .012) * .6, 0, 1)
bare = (1 - sstep(.2, .6, lips)) * (1 - sstep(.3, .8, lids))
H -= .13 * pores * oily * bare
# the net of fine furrows between the pores, and the soft unevenness under it
net = np.minimum(np.abs(noise(760, 3) - .5), np.abs(noise(700, 31) - .5)) * 2
H += ((fbm(620, 3) - .5) * .13 + (fbm(300, 23) - .5) * .14 + (fbm(130, 27) - .5) * .16 - .07 * (1 - net) ** 6) * bare
# lines that are always a little there and deepen with age and feeling
warp = (fbm(55, 30) - .5) * .008
wr = np.zeros(len(p))
for k, (yy, rx, amp) in enumerate([(.044, .036, .7), (.053, .042, 1), (.062, .040, .9), (.071, .032, .6)]):
    c = y - eyeY - yy - warp * .8 - .004 * np.cos(x / rx * 1.2) + .002 * np.sin(x * 160 + k)
    wr = np.maximum(wr, np.exp(-(c / .00075) ** 2) * amp * sstep(1.15, .55, ax / rx) * sstep(.25, .5, fbm(90, 60 + k)))
for sx, amp in ((.0075, .9), (.0125, .4)):     # between the brows
    c = ax - sx - (y - eyeY - .02) * .16 - warp * .9
    wr = np.maximum(wr, np.exp(-(c / .0011) ** 2) * amp * .7 * sstep(.010, .019, y - eyeY) * sstep(.036, .024, y - eyeY) * sstep(.3, .6, fbm(80, 52)))
ox, oy = ax - (EX_ + .0175), y - eyeY + .001   # crow's feet
rad, ang = np.hypot(ox, oy), np.arctan2(oy, ox)
for a0, amp in ((.62, .7), (.25, 1), (-.12, .9), (-.5, .7)):
    wr = np.maximum(wr, np.exp(-((ang - a0 - warp * 8) * np.maximum(rad, .004) / .0006) ** 2) * amp * sstep(.004, .008, rad) * sstep(.022, .012, rad) * (ox > 0))
for k, (dy, amp) in enumerate(((-.0135, .8), (-.0175, .5))):  # under the eyes
    c = y - eyeY - dy - .35 * (ax - EX_) ** 2 / .02 - warp * .3
    wr = np.maximum(wr, np.exp(-(c / .0006) ** 2) * amp * sstep(.017, .009, np.abs(ax - EX_)))
nl = np.array([(.0165, noseY + .002), (.0215, noseY - .008), (.0275, mouthY + .014), (.0315, mouthY + .002), (.032, mouthY - .006)])
dn = np.full(len(p), 9.)
for a, b in zip(nl[:-1], nl[1:]):
    ab = b - a
    q = np.stack([ax, y], 1) - a
    t = np.clip(q @ ab / (ab @ ab), 0, 1)
    dn = np.minimum(dn, np.linalg.norm(q - t[:, None] * ab, axis=1))
wr = np.maximum(wr, np.exp(-(dn / .0030) ** 2) * .15 * sstep(.2, .6, fbm(70, 44))) * bare * front
H -= .07 * wr + .16 * np.exp(-(dn / .0055) ** 2) * front
# lips: fine upright grooves, a soft edge, a darker line where they meet
lp = sstep(.25, .7, lips)
gro = np.abs(noise(1, 0) * 0 + ndimage.map_coordinates(vol, (np.stack([x * 1050 + (fbm(120, 5) - .5) * 3, y * 90, z * 90]) % 64), order=1, mode='grid-wrap') - .5) * 2
H -= .13 * (1 - gro) ** 2 * lp
# the red of the lips has no outline: it fades into the skin over a few millimetres, unevenly, is deepest towards where
# they meet and palest in the middle of the lower one
lc = np.clip(sstep(.12, .95, soft(lips, 9) + (fbm(210, 41) - .5) * .30), 0, 1)
tint(lc * (.76 + .4 * np.exp(-((y - mouthY) / .0055) ** 2)), .90, .63, .62)
tint(lc * np.exp(-(ax / .014) ** 2 - ((y - mouthY + .0065) / .0038) ** 2) * .5, 1.08, 1.12, 1.10)
tint(lc * (1 - gro) * .55, .88, .82, .84)
tint(lp * (fbm(260, 8) - .35), .86, .80, .82)
# colour: redder cheeks, nose, chin and ears; brown-violet round the eyes; a yellower brow
mott = fbm(75, 4)
tint(blob(.044, noseY + .006, .020, .017) * (.45 + .75 * mott) * front, 1.05, .80, .76)
tint(blob(0, noseY + .001, .014, .011) * .85 * front, 1.05, .78, .74)
tint(blob(.0145, noseY - .002, .005, .007) * .7 * front, 1.0, .74, .70)
tint(blob(0, chinY + .013, .017, .010) * .4 * front, 1.04, .84, .82)
tint(sstep(.1, 1., soft(ears, 14)) * (.25 + .5 * fbm(60, 71)), 1.05, .78, .74)
tint(np.exp(-((ax - EX_) / .019) ** 2 - ((y - eyeY + .010) / .0085) ** 2) * .55 * front, .84, .76, .82)
tint(sstep(.1, 1., soft(lids, 7)) * (.2 + .4 * fbm(150, 72)), .93, .77, .75)
tint(blob(0, eyeY + .055, .05, .022) * .35 * front, 1.0, 1.0, .92)
Cc *= 1 + (fbm(60, 9) - .5)[:, None] * np.array([[.10, .26, .28]])
Cc *= 1 + (fbm(420, 19) - .5)[:, None] * np.array([[.14, .20, .22]])
Cc *= 1 + (fbm(26, 47) - .5)[:, None] * np.array([[.10, .20, .24]])
# small broken veins beside the nose and on the cheeks; faint freckles across the cheeks and the nose
vein = sstep(.045, .0, np.abs(fbm(150, 81) - .5)) * sstep(.45, .7, fbm(48, 83))
tint(vein * np.clip(blob(.022, noseY + .002, .016, .014) + blob(0, noseY, .012, .010) + .5 * blob(.045, noseY + .004, .018, .014), 0, 1) * .55 * front, 1.0, .72, .70)
fr = sstep(.70, .80, noise(330, 85)) * sstep(.35, .6, fbm(40, 87))
tint(fr * np.clip(blob(.03, noseY + .012, .030, .014) + blob(0, noseY + .012, .014, .012), 0, 1) * .42 * front, .80, .68, .60)
Cc *= 1 - (pores * oily * bare)[:, None] * np.array([[.15, .22, .23]])
tint(wr * .3, .88, .76, .72)
# a few moles and old marks, no two alike in size
for k in range(16):
    cx, cy, r = rng.uniform(-.05, .05), rng.uniform(chinY + .024, eyeY + .06), rng.uniform(.0005, .0013)
    m = np.exp(-(np.hypot(x - cx, y - cy) / r) ** 4) * front * bare
    tint(m * rng.uniform(.25, .75), .55, .42, .38)

# ---------------------------------------------------------------- eyebrows, hair by hair
sel = np.nonzero((front > .3) & (np.abs(y - eyeY - .02) < .03) & (ax < .075))[0][::7]
to_uv = LinearNDInterpolator(p[sel][:, :2], np.stack([gxx.ravel()[sel], gyy.ravel()[sel]], 1))
SS = 2
brow = np.zeros((RES * SS, RES * SS))
x_in, x_out = .0112, EX_ + .0225


def centre(t):
    return eyeY + .0164 + .0034 * np.sin(np.pi * np.minimum(1, t * 1.05)) - .0026 * sstep(.70, 1, t)


for s in (1, -1):
    for k in range(390):
        t = rng.beta(1.05, 1.3)
        th = np.interp(t, [0, .12, .5, 1], [.0034, .0049, .0042, .0021])
        o = np.clip(rng.normal(0, .5), -1, 1)
        x0 = x_in + (x_out - x_in) * t
        y0 = centre(t) + o * th
        # hairs stand up at the inner end, lie along the brow in the middle, point down at the outer end
        a = np.interp(t, [0, .15, .45, 1], [1.25, .75, .28, -.28]) - o * .38 + rng.normal(0, .12)
        L = rng.uniform(.0045, .0085) * np.interp(t, [0, .2, 1], [.8, 1, .75])
        cur = rng.uniform(-.5, -.1)
        n_ = 16
        q = [[x0, y0]]
        for i in range(n_):
            q.append([q[-1][0] + np.cos(a + cur * i / n_) * L / n_, q[-1][1] + np.sin(a + cur * i / n_) * L / n_])
        q = np.array(q)
        q[:, 0] *= s
        uv = to_uv(q) * SS
        if np.isnan(uv).any():
            continue
        dens = rng.uniform(.35, .95) * (1 if abs(o) < .7 else .55) * np.interp(t, [0, .16, .72, 1], [.40, 1, .95, .42])
        for i in range(n_ * 5):
            f = i / (n_ * 5 - 1) * n_
            j = min(n_ - 1, int(f))
            c = uv[j] + (uv[j + 1] - uv[j]) * (f - j)
            r = .85 * (1 - .65 * (f / n_) ** 2)
            xi, yi = int(c[0]), int(c[1])
            if not (3 < xi < RES * SS - 4 and 3 < yi < RES * SS - 4):
                continue
            gx, gy = np.meshgrid(np.arange(xi - 2, xi + 3) + .5, np.arange(yi - 2, yi + 3) + .5)
            v = np.clip(r + .5 - np.hypot(gx - c[0], gy - c[1]), 0, 1) * dens
            brow[yi - 2:yi + 3, xi - 2:xi + 3] = np.maximum(brow[yi - 2:yi + 3, xi - 2:xi + 3], v)
brow = brow.reshape(RES, SS, RES, SS).mean((1, 3))

Hm = ndimage.gaussian_filter(H.reshape(RES, RES), .5)
gu, gv = np.gradient(Hm, axis=1), np.gradient(Hm, axis=0)
KS = .25
st = lambda g: np.clip(127.5 + g / KS * 127.5, 0, 255)  # noqa: E731
wm = wr.reshape(RES, RES)
blue = np.where(brow > .02, 127.5 + 127.5 * np.clip(brow * 1.15, 0, 1), 127.5 - 127.5 * np.clip(wm, 0, 1))
img = np.concatenate([np.stack([st(gu), st(gv), blue], 2), np.clip(Cc.reshape(RES, RES, 3) * 127.5, 0, 255)], 0)
Image.fromarray(np.round(img).astype(np.uint8)).save(os.path.join(OUT, 'face.webp'), quality=88, method=6)

# ---------------------------------------------------------------- the file
blob_, table, off = [], [], 0
for k, d in T.items():
    m = np.nonzero(np.linalg.norm(d, axis=1) > .00012)[0]
    un = max(1e-6, np.abs(d[m]).max() / 127)
    b = m.astype('<u2').tobytes() + np.round(d[m] / un).astype(np.int8).tobytes()
    b += b'\0' * (-len(b) % 4)
    table.append([k, off, len(m), round(float(un), 9)])
    blob_.append(b)
    off += len(b)
ex = np.zeros((nv, 10), '<i2')
for k, e in enumerate(E):
    ex[:, k * 3:k * 3 + 3] = np.round(e / 1e-4)
m = np.nonzero(np.abs(ex).sum(1))[0]
exb = m.astype('<u2').tobytes() + b'\0' * (len(m) * 2 % 4) + ex[m][:, :9].tobytes()
exb += b'\0' * (-len(exb) % 4)
uvb = np.concatenate([np.round(np.clip(muv, 0, 1) * 65535).astype('<u2').tobytes(), np.round(mw * 255).astype(np.uint8).tobytes()]) if False else \
    np.round(np.clip(muv, 0, 1) * 65535).astype('<u2').tobytes() + np.round(mw * 255).astype(np.uint8).tobytes()
uvb += b'\0' * (-len(uvb) % 4)
head = json.dumps({'nv': nv, 'uv': len(uvb), 'ne': int(len(m)), 'ex': len(exb), 'targets': table}, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
with open(os.path.join(OUT, 'faces.bin'), 'wb') as f:
    f.write(b'GWFC' + struct.pack('<I', len(head)) + head + uvb + exb + b''.join(blob_))
print('faces.bin', os.path.getsize(os.path.join(OUT, 'faces.bin')), 'face.webp', os.path.getsize(os.path.join(OUT, 'face.webp')))
for t in table:
    print(t[0], t[2], 'max %.1f mm' % (t[3] * 127000), end='; ')
