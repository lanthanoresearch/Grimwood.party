"""Bakes the game's human body from the CC0 MakeHuman base mesh (format 2).

    sh scripts/human/fetch-makehuman.sh            # once: sparse clone of the source data
    python3 scripts/human/bake_human.py [mhdir]    # writes assets/models/human.bin + human-morphs.bin

What comes out (see src/js/16-body.js for the exact byte layout and how it is used):
  * one skinned mesh (body, eyes, teeth, tongue, lashes) in the game's units (metres, y up, +z forward,
    +x is the character's left), with 48 bones: the game's 18 + 15 finger bones per hand.
  * the bind pose has the ARMS DOWN: MakeHuman's raised-arm rest pose is reposed with dual-quaternion
    skinning, then the shoulders and elbows are rebuilt from the original surface detail (Laplacian
    editing) so they are round and natural where the arms hang most of the time.
  * shape morphs (sparse, quantized) in human-morphs.bin: female body, weight, muscle, age, seven head
    shapes, jaw, cheekbones, nose size and width, eye size, lips, ears, brow ridge. Each morph also says
    how it moves the joints, so every body gets a skeleton that fits it.
  * three dressing deltas (torso, legs, boots) that smooth anatomy away under clothes: the game applies
    them per outfit and inflates the cloth itself.
  * per-vertex region fields (signed distances) for the scalp, beard, eyebrows, bandana, balaclava slot
    and neckline, plus lips/eyelid/nail/ear/mouth masks; blink as a small GPU morph.
  * baked ambient occlusion and four levels of detail as index lists over the same vertices.
"""
import json
import os
import struct
import sys
import time

import numpy as np
from scipy import ndimage, sparse
from scipy.sparse.linalg import factorized
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from mhio import load_obj, load_target, load_skeleton, load_proxy  # noqa: E402
import qem  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.cache', 'makehuman')
DATA = os.path.join(MH, 'makehuman', 'data')
MASKS = os.path.join(MH, 'mpfb', 'src', 'mpfb', 'data', 'textures')
OUT = os.path.join(ROOT, 'assets', 'models', 'human.bin')
OUTM = os.path.join(ROOT, 'assets', 'models', 'human-morphs.bin')
t0 = time.time()


def log(*a):
    print('[%5.1fs]' % (time.time() - t0), *a, flush=True)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def nrm(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


# ---------------------------------------------------------------- source mesh and the base (male) body
V0, UV, faces = load_obj(os.path.join(DATA, '3dobjs', 'base.obj'))
NB0 = len(V0)


def tgt(name):
    return load_target(os.path.join(DATA, 'targets', name + '.target'), NB0)


def tgt_lr(name):
    """a left/right pair of targets (l-..., r-...) as one symmetric delta"""
    d, n = os.path.split(name)
    return tgt(os.path.join(d, 'l-' + n)) + tgt(os.path.join(d, 'r-' + n))


races = ['caucasian', 'african', 'asian']
MD = 'macrodetails/'
male = sum(tgt(MD + '%s-male-young' % r) for r in races) / 3 \
    + tgt(MD + 'proportions/male-young-averagemuscle-averageweight-idealproportions')
female = sum(tgt(MD + '%s-female-young' % r) for r in races) / 3 \
    + tgt(MD + 'proportions/female-young-averagemuscle-averageweight-idealproportions')
U = MD + 'universal-%s-%s-%s'
fat = (tgt(U % ('male', 'young', 'averagemuscle-maxweight')) + tgt(U % ('female', 'young', 'averagemuscle-maxweight'))) / 2
thin = (tgt(U % ('male', 'young', 'averagemuscle-minweight')) + tgt(U % ('female', 'young', 'averagemuscle-minweight'))) / 2
mus = (tgt(U % ('male', 'young', 'maxmuscle-averageweight')) + tgt(U % ('female', 'young', 'maxmuscle-averageweight'))) / 2
lean = (tgt(U % ('male', 'young', 'minmuscle-averageweight')) + tgt(U % ('female', 'young', 'minmuscle-averageweight'))) / 2
# age: the old macro targets (90 years) relative to the young ones; the game uses up to about 60% of it
old_m = sum(tgt(MD + '%s-male-old' % r) - tgt(MD + '%s-male-young' % r) for r in races) / 3 \
    + tgt(U % ('male', 'old', 'averagemuscle-averageweight')) - tgt(U % ('male', 'young', 'averagemuscle-averageweight'))
old_f = sum(tgt(MD + '%s-female-old' % r) - tgt(MD + '%s-female-young' % r) for r in races) / 3 \
    + tgt(U % ('female', 'old', 'averagemuscle-averageweight')) - tgt(U % ('female', 'young', 'averagemuscle-averageweight'))
EX = 'expression/units/caucasian/'
blink = tgt(EX + 'eye-left-closure') + tgt(EX + 'eye-right-closure')
V = V0 + male
dfem = female - male
HEADS = ['oval', 'round', 'rectangular', 'square', 'triangular', 'invertedtriangular', 'diamond']
head_t = [tgt('head/head-' + h) for h in HEADS]


def pm(inc, dec):
    return inc, dec


face_t = {
    'jaw': pm(tgt('chin/chin-bones-incr') + .6 * tgt('chin/chin-width-incr') + .4 * tgt('chin/chin-prominent-incr'),
              tgt('chin/chin-bones-decr') + .6 * tgt('chin/chin-width-decr') + .3 * tgt('chin/chin-prominent-decr')),
    'cheek': pm(tgt_lr('cheek/cheek-bones-incr') + .4 * tgt_lr('cheek/cheek-volume-decr'),
                tgt_lr('cheek/cheek-bones-decr') + .5 * tgt_lr('cheek/cheek-volume-incr')),
    'nose': pm(tgt('nose/nose-scale-vert-incr') + .7 * tgt('nose/nose-scale-horiz-incr') + .8 * tgt('nose/nose-scale-depth-incr'),
               tgt('nose/nose-scale-vert-decr') + .7 * tgt('nose/nose-scale-horiz-decr') + .8 * tgt('nose/nose-scale-depth-decr')),
    'nosew': pm(tgt('nose/nose-width1-incr') + tgt('nose/nose-width2-incr') + .7 * tgt('nose/nose-flaring-incr'),
                tgt('nose/nose-width1-decr') + tgt('nose/nose-width2-decr') + .7 * tgt('nose/nose-flaring-decr')),
    'eye': pm(tgt_lr('eyes/eye-scale-incr'), tgt_lr('eyes/eye-scale-decr')),
    'lips': pm(tgt('mouth/mouth-lowerlip-volume-incr') + tgt('mouth/mouth-upperlip-volume-incr'),
               tgt('mouth/mouth-lowerlip-volume-decr') + tgt('mouth/mouth-upperlip-volume-decr')),
    'ears': pm(tgt_lr('ears/ear-scale-incr') + .8 * tgt_lr('ears/ear-flap-incr'),
               tgt_lr('ears/ear-scale-decr') + .8 * tgt_lr('ears/ear-flap-decr')),
    'brow': pm(tgt('eyebrows/eyebrows-trans-forward') + .6 * tgt('forehead/forehead-nubian-incr'),
               tgt('eyebrows/eyebrows-trans-backward') + .6 * tgt('forehead/forehead-nubian-decr')),
}
log('targets loaded')

sk, mhw = load_skeleton(os.path.join(DATA, 'rigs'))


def jpos(Vx, name):
    return Vx[sk['joints'][name]].mean(0)


body_v = sorted({i for g, vi, ti in faces if g == 'body' for i in vi})
foot_min = V[body_v, 1].min()
eyeL0 = (jpos(V, 'eye.L____head') + jpos(V, 'eye.R____head')) / 2
SOLE = 0.018           # boot sole thickness: the bare foot stands this far above the ground
EYE_Y = 1.672          # eye height standing in boots
S = (EYE_Y - SOLE) / (eyeL0[1] - foot_min)
OFF = np.array([0, SOLE - foot_min * S, 0])


def tf(p):
    return np.asarray(p) * S + OFF


# ---------------------------------------------------------------- game bones and weights (on the source vertices)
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
Wb /= Wb.sum(1, keepdims=True) + 1e-12
Wb[Wb.sum(1) < .5, 2] = 1


# ---------------------------------------------------------------- the arms-down repose (in source units)
def rotmat(axis, ang):
    a = nrm(np.asarray(axis, float))
    x, y, z = a
    c, s, u = np.cos(ang), np.sin(ang), 1 - np.cos(ang)
    return np.array([[c + x * x * u, x * y * u - z * s, x * z * u + y * s],
                     [y * x * u + z * s, c + y * y * u, y * z * u - x * s],
                     [z * x * u - y * s, z * y * u + x * s, c + z * z * u]])


def rot_between(a, b):
    a, b = nrm(a), nrm(b)
    ax = np.cross(a, b)
    s = np.linalg.norm(ax)
    if s < 1e-9:
        return np.eye(3)
    return rotmat(ax, np.arctan2(s, np.dot(a, b)))


# a bone transform is (R, t): x' = R x + t. The rotations come from the base body; every shape (a morph)
# is reposed with the same rotations about its own shoulders and elbows.
ARM_DOWN = {'L': [.20, -1, -.01], 'R': [-.20, -1, -.01]}    # upper arm: about 11 degrees out from the body
ELBOW_BEND = np.radians(20)                                  # forearm: a relaxed bend forward
ROT = {}
for sd in 'LR':
    x = '.' + sd
    sh, el, wr = jpos(V, 'upperarm01%s____head' % x), jpos(V, 'lowerarm01%s____head' % x), jpos(V, 'wrist%s____head' % x)
    u0, f0 = nrm(el - sh), nrm(wr - el)
    Rs = rot_between(u0, np.array(ARM_DOWN[sd], float))
    hinge = nrm(np.cross(u0, f0))
    bend = np.arccos(np.clip(np.dot(u0, f0), -1, 1))
    ROT[sd] = (Rs, rotmat(hinge, -(bend - ELBOW_BEND)))
    log('arm %s: lowered %.0f deg, elbow %.0f -> %.0f deg' % (sd, np.degrees(np.arccos(np.clip(np.dot(u0, nrm(ARM_DOWN[sd])), -1, 1))),
                                                            np.degrees(bend), np.degrees(ELBOW_BEND)))


def bone_tf(Vx):
    """the repose transforms for the source shape Vx"""
    BT = [(np.eye(3), np.zeros(3)) for _ in range(NBONE)]
    for sd, sg in (('L', 1), ('R', -1)):
        x = '.' + sd
        sh, el = jpos(Vx, 'upperarm01%s____head' % x), jpos(Vx, 'lowerarm01%s____head' % x)
        Rs, Re = ROT[sd]
        Ts = (Rs, sh - Rs @ sh)
        te = el - Re @ el
        Tf = (Rs @ Re, Rs @ te + Ts[1])                       # elbow first, then the shoulder
        a = 3 * (sg < 0)
        BT[5 + a] = Ts
        for b in [6 + a, 7 + a] + list(range(18 + 15 * (sg < 0), 33 + 15 * (sg < 0))):
            BT[b] = Tf
    return BT


def quat(R):
    """rotation matrix -> quaternion (w, x, y, z)"""
    t = np.trace(R)
    if t > 0:
        s = np.sqrt(t + 1) * 2
        return np.array([.25 * s, (R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s])
    i = np.argmax(np.diag(R))
    if i == 0:
        s = np.sqrt(1 + R[0, 0] - R[1, 1] - R[2, 2]) * 2
        return np.array([(R[2, 1] - R[1, 2]) / s, .25 * s, (R[0, 1] + R[1, 0]) / s, (R[0, 2] + R[2, 0]) / s])
    if i == 1:
        s = np.sqrt(1 + R[1, 1] - R[0, 0] - R[2, 2]) * 2
        return np.array([(R[0, 2] - R[2, 0]) / s, (R[0, 1] + R[1, 0]) / s, .25 * s, (R[1, 2] + R[2, 1]) / s])
    s = np.sqrt(1 + R[2, 2] - R[0, 0] - R[1, 1]) * 2
    return np.array([(R[1, 0] - R[0, 1]) / s, (R[0, 2] + R[2, 0]) / s, (R[1, 2] + R[2, 1]) / s, .25 * s])


def qmul(a, b):
    w1, x1, y1, z1 = np.moveaxis(a, -1, 0)
    w2, x2, y2, z2 = np.moveaxis(b, -1, 0)
    return np.stack([w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2, w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2,
                     w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2], -1)


def qmat(q):
    w, x, y, z = np.moveaxis(q, -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], -1),
                     np.stack([2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], -1),
                     np.stack([2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], -1)], -2)


def dqs(W, P, BT):
    """dual-quaternion skinning of points P (n,3) with bone weights W (n,NBONE); also returns the rotations"""
    DQr = np.array([quat(R) for R, t in BT])
    DQd = .5 * qmul(np.concatenate([np.zeros((NBONE, 1)), np.array([t for R, t in BT])], 1), DQr)
    piv = DQr[np.argmax(W, 1)]
    s = np.sign((DQr[None, :, :] * piv[:, None, :]).sum(-1))
    s[s == 0] = 1
    r = np.einsum('nb,nb,bk->nk', W, s, DQr)
    d = np.einsum('nb,nb,bk->nk', W, s, DQd)
    ln = np.linalg.norm(r, axis=1, keepdims=True)
    r, d = r / ln, d / ln
    R = qmat(r)
    conj = r * np.array([1, -1, -1, -1])
    t = 2 * qmul(d, conj)[:, 1:]
    return np.einsum('nij,nj->ni', R, P) + t, R


# the eyes come from a proxy fitted to the unposed mesh; the head does not move in the repose
KEEP = {'body': 0, 'helper-upper-teeth': 2, 'helper-lower-teeth': 2, 'helper-tongue': 3,
        'helper-l-eyelashes-1': 4, 'helper-r-eyelashes-1': 4, 'helper-l-eyelashes-2': 4, 'helper-r-eyelashes-2': 4}
MAT_BODY, MAT_EYE, MAT_TOOTH, MAT_TONGUE, MAT_LASH = 0, 1, 2, 3, 4
used = sorted({i for g, vi, ti in faces if g in KEEP for i in vi})
remap = -np.ones(NB0, np.int64)
remap[used] = np.arange(len(used))

# ---------------------------------------------------------------- repose: DQS, then rebuild the bent regions
# Laplacian editing over the kept mesh: keep each vertex's local shape (rotated with it) and stay close
# to the DQS result outside the shoulders and elbows
tri_src = []
for g, vi, ti in faces:
    if g not in KEEP:
        continue
    if len(vi) == 4:
        tri_src += [[vi[0], vi[1], vi[2]], [vi[0], vi[2], vi[3]]]
    else:
        tri_src.append(vi[:3])
tri_src = np.array(tri_src)


def adjacency(n, F):
    i = np.concatenate([F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]])
    j = np.concatenate([F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]])
    A = sparse.coo_matrix((np.ones(len(i)), (i, j)), shape=(n, n)).tocsr()
    A.data[:] = 1
    return A


A0 = adjacency(NB0, tri_src)
deg0 = np.asarray(A0.sum(1)).ravel()
deg0s = np.maximum(deg0, 1)
Lap = sparse.identity(NB0) - sparse.diags(1 / deg0s) @ A0
armw = {sd: Wb[:, [5 + a, 6 + a, 7 + a] + list(range(18 + 15 * (a > 0), 33 + 15 * (a > 0)))].sum(1) for sd, a in (('L', 0), ('R', 3))}
mixw = np.zeros(NB0)
for sd, a in (('L', 0), ('R', 3)):
    aw = armw[sd]
    mixw = np.maximum(mixw, 4 * aw * (1 - aw))                      # shoulder: arm and chest share the vertex
    fw = Wb[:, [6 + a, 7 + a] + list(range(18 + 15 * (a > 0), 33 + 15 * (a > 0)))].sum(1)
    mixw = np.maximum(mixw, 4 * fw * (1 - fw) * (aw > .5))            # elbow
for _ in range(6):                                                    # grow the region a few rings
    mixw = np.maximum(mixw, (A0 @ mixw) / deg0s * .92)
reg = np.clip(mixw * 1.6, 0, 1)
reg[deg0 == 0] = 0
cw = .02 + .98 * (1 - reg) ** 2                                       # how strongly a vertex keeps its DQS place
solve = factorized((Lap.T @ Lap + sparse.diags(cw)).tocsc())


def repose(Vx):
    """the source shape Vx with its arms down: DQS, then the bent regions rebuilt from their own detail"""
    Vp, Rv = dqs(Wb, Vx, bone_tf(Vx))
    dR = np.einsum('nij,nj->ni', Rv, np.asarray(Lap @ Vx))
    Vr = np.stack([solve(np.asarray(Lap.T @ dR[:, k]).ravel() + cw * Vp[:, k]) for k in range(3)], 1)
    Vr[deg0 == 0] = Vp[deg0 == 0]
    return Vr, Rv, Vp


Vrest = V                    # unposed source (for joints and targets)
Vr, Rv, Vp = repose(V)
log('reposed: %d vertices rebuilt, max move %.1f mm' % (int((reg > .05).sum()), np.abs(Vr - Vp).max() * S * 1000))
V = Vr                       # from here on: the reposed body
BT0 = bone_tf(Vrest)


def posed_joint(name, Vx=None):
    """a skeleton joint moved with its bone (Vx: the unposed source shape to read it from)"""
    p = jpos(Vrest if Vx is None else Vx, name)
    bone = name.split('____')[0]
    g = max(game_bone(bone), key=lambda q: q[1])[0] if bone in sk['bones'] else 2
    R, t = (BT0 if Vx is None else bone_tf(Vx))[g]
    return R @ p + t


def J(name, Vx=None):
    return posed_joint(name, Vx)


log('scale %.4f, height %.3f m' % (S, (V[body_v, 1].max() - foot_min) * S + SOLE))

# ---------------------------------------------------------------- which faces we keep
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

epos, efaces, _, eref, ew = load_proxy(os.path.join(DATA, 'eyes', 'high-poly', 'high-poly.mhclo'),
                                       os.path.join(DATA, 'eyes', 'high-poly', 'high-poly.obj'), Vrest)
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
Rvv = np.concatenate([Rv[used], np.repeat(np.eye(3)[None], ne, 0)])   # the repose rotation of each vertex
log('mesh', NV, 'verts', len(F), 'tris')


def lift(d_base):
    """a per-source-vertex array onto our vertex list (eyes interpolate their reference vertices)"""
    a = d_base[used]
    e = (d_base[eref[:, 0]] * ew[:, 0:1] + d_base[eref[:, 1]] * ew[:, 1:2] + d_base[eref[:, 2]] * ew[:, 2:3]) \
        if d_base.ndim == 2 else d_base[eref[:, 0]]
    return np.concatenate([a, e])


Wv = lift(Wb)
Wv[nb:] = 0
Wv[nb:, 4] = 1  # eyes ride the head
Wv /= Wv.sum(1, keepdims=True) + 1e-12


# ---------------------------------------------------------------- joints
side = {'L': '.L', 'R': '.R'}


def joints(Vx=None):
    """the game's joint table for a source shape (Vx = unposed source vertices; None = the base)"""
    Jx = lambda n: tf(J(n, Vx))  # noqa: E731
    JS = {'pel': Jx('spine05____head'), 'spi': Jx('spine04____head'), 'che': Jx('spine02____head'), 'nec': Jx('neck01____head')}
    eC = Jx('eye.L____head')
    # the head joint keeps the old rig's relation to the eyes (camera, goggles and helmet offsets use it)
    JS['hea'] = np.array([0, eC[1] - .1135, eC[2] + EYE_R - .0965])
    JS['jaw'] = Jx('jaw____head')
    for s in 'LR':
        x = side[s]
        JS['sh' + s] = Jx('upperarm01%s____head' % x)
        JS['el' + s] = Jx('lowerarm01%s____head' % x)
        JS['wr' + s] = Jx('wrist%s____head' % x)
        JS['hi' + s] = Jx('upperleg01%s____head' % x)
        JS['kn' + s] = Jx('lowerleg01%s____head' % x)
        JS['an' + s] = Jx('foot%s____head' % x)
        toes = np.array([Jx('toe%d-1%s____head' % (i, x)) for i in (2, 3, 4)]).mean(0)
        JS['ba' + s] = np.array([toes[0], SOLE + .012, toes[2]])
        K = [Jx('finger%d-1%s____head' % (f, x)) for f in range(2, 6)]
        hdir = nrm((K[1] + K[2]) / 2 - JS['wr' + s])
        across = K[0] - K[3]
        pn = nrm(np.cross(across, hdir) if s == 'L' else np.cross(hdir, across))
        th = Jx('finger1-3%s____tail' % x)
        if np.dot(th - (JS['wr' + s] + K[1]) / 2, pn) < 0:
            pn = -pn
        JS['ha' + s] = np.mean(K, 0) - hdir * .022 + pn * .021
    return JS


eyeC = {s: tf(J('eye%s____head' % side[s])) for s in 'LR'}
eyeT = {s: tf(J('eye%s____tail' % side[s])) for s in 'LR'}
EYE_R = np.linalg.norm(P[nb:][P[nb:, 0] > 0] - eyeC['L'], axis=1).max()
JS = joints()

# hands: knuckles, palm normal, the grip point and the finger chains (in the reposed bind pose)
hand = {}
for s in 'LR':
    x = side[s]
    W_ = JS['wr' + s]
    K = {f: tf(J('finger%d-1%s____head' % (f, x))) for f in range(2, 6)}
    hdir = nrm((K[3] + K[4]) / 2 - W_)
    across = K[2] - K[5]  # pinky -> index
    pn = nrm(np.cross(across, hdir) if s == 'L' else np.cross(hdir, across))
    th = tf(J('finger1-3%s____tail' % x))
    if np.dot(th - (W_ + K[3]) / 2, pn) < 0:
        pn = -pn
    grip = nrm(across)
    chains = []
    for f in range(1, 6):
        js = [tf(J('finger%d-%d%s____head' % (f, k, x))) for k in (1, 2, 3)] + [tf(J('finger%d-3%s____tail' % (f, x)))]
        axes = []
        for k in range(3):
            d = nrm(js[k + 1] - js[k])
            axes.append(nrm(np.cross(d, pn)))
        if f == 1:  # the thumb swings across the palm about the hand's long axis first
            axes[0] = hdir * (1 if s == 'L' else -1)
            if np.dot(np.cross(axes[0], js[3] - js[0]), pn) < 0:
                axes[0] = -axes[0]
        chains.append({'j': [list(map(float, j)) for j in js[:3]], 'a': [list(map(float, a)) for a in axes],
                       'tip': list(map(float, js[3]))})
    hand[s] = {'pn': pn.tolist(), 'dir': hdir.tolist(), 'grip': grip.tolist(), 'f': chains}
log('palm normal L', np.round(hand['L']['pn'], 2), 'hand dir', np.round(hand['L']['dir'], 2))


# ---------------------------------------------------------------- UV-space masks (MakeHuman's region paintings)
def mask(name):
    im = np.asarray(Image.open(os.path.join(MASKS, 'mpfb_%s.jpg' % name)).convert('L'), np.float64) / 255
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

# ---------------------------------------------------------------- adjacency, normals, smoothing (our vertex list)
A = adjacency(NV, F)
deg = np.asarray(A.sum(1)).ravel() + 1e-12


def vnormals(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    N = np.zeros_like(P)
    for k in range(3):
        np.add.at(N, F[:, k], n)
    return nrm(N)


def smooth_field(x, it=1):
    for _ in range(it):
        x = (A @ x) / (deg if x.ndim == 1 else deg[:, None])
    return x


def taubin(P, w, it, lam=.5, mu=-.53):
    """smooths shapes where w>0 without shrinking them"""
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
handW = bw(7, 10, *range(18, 48))
legW = bw(11, 12, 13, 14, 15, 16)
armW = bw(5, 6, 7, 8, 9, 10, *range(18, 48))
headW = bw(4, 17) + .5 * bw(3)
isbody = vmat == MAT_BODY

neck_y = JS['nec'][1]
collar_y = neck_y - .045 + .05 * smoothstep(.06, -.06, z - JS['nec'][2])  # lower at the front
f_collar = np.where(isbody, collar_y - y, -.2)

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
noseZ = z[nose_tip_i]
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
f_brow[~hv] = -.2
# bandana: the lower face, from the bridge of the nose round to the back of the head
cov_top = interp_deg([(0, eyeY - .02), (30, eyeY - .03), (70, earBot - .002), (110, earBot - .01), (180, mouthY - .01)], th_)
cov_bot = interp_deg([(0, chinY - .075), (40, chinY - .06), (80, earBot - .07), (180, mouthY - .065)], th_)
f_cover = np.minimum(cov_top - y, y - cov_bot)
f_cover[~(isbody & ((headW > .2) | (bw(3) > .2)))] = -.2
# balaclava: everything above the neck except a slot for the eyes
f_eye = np.minimum.reduce([.018 - np.abs(y - eyeY - .002), .068 - ax, (z - zc - .04)])
f_eye[~isbody] = -.2

# ---------------------------------------------------------------- dressing deltas: what clothes smooth away
WAIST_Y = 1.0
BOOT_Y = JS['anL'][1] + .125
wTop = np.clip(smoothstep(-.01, .02, f_collar) * smoothstep(WAIST_Y - .14, WAIST_Y - .02, y) * (1 - handW)
               * (1 - legW * smoothstep(WAIST_Y - .02, WAIST_Y - .1, y)), 0, 1) * isbody
wLeg = np.clip(smoothstep(WAIST_Y + .03, WAIST_Y - .03, y) * (1 - armW) * smoothstep(BOOT_Y - .06, BOOT_Y + .02, y), 0, 1) * isbody
P_top = taubin(P, wTop * .9, 14)
P_leg = taubin(P, wLeg, 14)
D_top = (P_top - P) * wTop[:, None]
D_leg = (P_leg - P) * wLeg[:, None]
Pd = P + D_top + D_leg

# boots: every foot vertex is carried out from the foot's axis onto a boot shape (heel, toe box, shaft,
# flat sole), so the toes' gaps never fold up; then the mesh is relaxed over that surface
foot = bw(13, 16)
P0 = Pd.copy()
Pb = Pd.copy()
bootW = np.clip(smoothstep(BOOT_Y + .01, BOOT_Y - .03, Pb[:, 1]) * legW, 0, 1) * isbody


def boot_sdf(Q, sd):
    an, ba = np.array(JS['an' + sd]), np.array(JS['ba' + sd])
    fv = isbody & (foot > .5) & (np.sign(P0[:, 0]) == (1 if sd == 'L' else -1))
    zt, zh = P0[fv, 2].max() + .012, P0[fv, 2].min() - .008
    cx = lambda zz: an[0] + (ba[0] - an[0]) * np.clip((zz - an[2]) / (ba[2] - an[2]), 0, 1.3)  # noqa: E731

    def ell(c, r):
        q = (Q - c) / r
        return (np.linalg.norm(q, axis=1) - 1) * r.min()

    heel = ell(np.array([an[0] + .002 * np.sign(an[0]), .05, zh + .046]), np.array([.043, .056, .05]))
    mid = ell(np.array([cx((zh + zt) / 2), .045, (zh + zt) / 2 + .01]), np.array([.05, .048, .085]))
    tz = zt - .058
    toe_ = ell(np.array([cx(tz), .038, tz]), np.array([.05, .04, .06]))
    d2 = np.hypot(Q[:, 0] - an[0], (Q[:, 2] - an[2] - .004) / 1.12)
    shaft = np.maximum(d2 - .052, np.maximum(.045 - Q[:, 1], Q[:, 1] - BOOT_Y - .02))

    def smin(a, b, k):
        h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
        return b * (1 - h) + a * h - k * h * (1 - h)
    d = smin(smin(smin(heel, mid, .03), toe_, .03), shaft, .035)
    return np.maximum(d, -Q[:, 1])


def boot_axis(sd):
    an, ba = np.array(JS['an' + sd]), np.array(JS['ba' + sd])
    fv = isbody & (foot > .5) & (np.sign(P0[:, 0]) == (1 if sd == 'L' else -1))
    zt = P0[fv, 2].max()
    return [np.array([an[0], BOOT_Y + .08, an[2]]), np.array([an[0], .07, an[2] - .01]),
            np.array([an[0] + (ba[0] - an[0]) * 1.1, .04, zt - .035])]


def radial_wrap(Q, sd):
    """moves points along the ray from the nearest point of the foot's axis to where it meets the boot"""
    ax = boot_axis(sd)
    best = np.full(len(Q), 9.)
    C = np.zeros_like(Q)
    for a, b in zip(ax[:-1], ax[1:]):
        ab = b - a
        t = np.clip(((Q - a) @ ab) / (ab @ ab), 0, 1)
        c = a + t[:, None] * ab
        dd = np.linalg.norm(Q - c, axis=1)
        m = dd < best
        best[m] = dd[m]
        C[m] = c[m]
    D = nrm(Q - C)
    lo, hi = np.zeros(len(Q)), np.full(len(Q), .2)
    for _ in range(28):
        mid = (lo + hi) / 2
        inside = boot_sdf(C + D * mid[:, None], sd) < 0
        lo = np.where(inside, mid, lo)
        hi = np.where(inside, hi, mid)
    return C + D * lo[:, None]


selS = {sd: (bootW > .01) & (np.sign(Pb[:, 0]) == sg) for sd, sg in (('L', 1), ('R', -1))}
wB = bootW[:, None]


def project(Q, sd):
    d0, e = boot_sdf(Q, sd), 1e-4
    g = nrm(np.stack([(boot_sdf(Q + np.eye(3)[i] * e, sd) - d0) / e for i in range(3)], 1))
    return Q - g * d0[:, None]


for sd in 'LR':
    sel = selS[sd]
    Pb[sel] = Pb[sel] * (1 - wB[sel]) + radial_wrap(Pb[sel], sd) * wB[sel]
for it in range(12):
    L = (A @ Pb) / deg[:, None] - Pb
    Pb = Pb + .35 * wB * isbody[:, None] * L
    for sd in 'LR':
        sel = selS[sd]
        Pb[sel] = Pb[sel] * (1 - wB[sel]) + project(Pb[sel], sd) * wB[sel]
footW = np.clip(np.maximum(bootW, foot * (Pb[:, 1] < BOOT_Y + .03)), 0, 1)
D_boot = (Pb - Pd) * isbody[:, None]
log('dressing deltas: top %.1f mm, legs %.1f mm, boots %.1f mm (max)' % tuple(np.abs(D).max() * 1000 for D in (D_top, D_leg, D_boot)))


# ---------------------------------------------------------------- shape morphs (rotated into the reposed bind pose)
def eye_follow(M):
    """eyes follow the socket: a translation and uniform scale fitted to the eyelid ring"""
    for s, sg in (('L', 1), ('R', -1)):
        c = eyeC[s]
        sel = (vmat == MAT_EYE) & (np.sign(P[:, 0]) == sg)
        dd = np.linalg.norm(P - c, axis=1)
        ring = isbody & (dd < EYE_R * 1.6) & (dd > EYE_R * .8)
        if ring.sum() < 6:
            continue
        r = P[ring] - c
        dm = M[ring]
        # minimise sum |k r_i + t - d_i|^2 over k (scale-1) and t
        Am = np.zeros((4, 4))
        bm = np.zeros(4)
        for i in range(len(r)):
            row = np.zeros((3, 4))
            row[:, 0] = r[i]
            row[:, 1:] = np.eye(3)
            Am += row.T @ row
            bm += row.T @ dm[i]
        sol = np.linalg.solve(Am + np.eye(4) * 1e-9, bm)
        kk = np.clip(sol[0], -.35, .35)
        M[sel] = kk * (P[sel] - c) + sol[1:]
    return M


def morph(d_base, smooth_cloth=True):
    if np.abs(d_base[:, 0][Wb[:, [5, 6, 7, 8, 9, 10]].sum(1) > .01]).max() > 1e-6:
        d = lift(repose(Vrest + d_base)[0] - V) * S           # moves the arms: repose it about its own joints
        e = lift(d_base)[nb:] * S
        d[nb:] = e
    else:
        d = np.einsum('nij,nj->ni', Rvv, lift(d_base)) * S
    if smooth_cloth:  # under clothes the shape change is smoothed the same way the clothes are
        w = np.clip(np.maximum(wTop, wLeg), 0, 1)[:, None]
        d = d * (1 - w) + smooth_field(d, 4) * w
    return eye_follow(d)


MORPHS = []          # (name, delta (NV,3), sparse?)
MORPHS.append(('fem', morph(dfem), False))
MORPHS.append(('fat', morph(fat), False))
MORPHS.append(('thin', morph(thin), False))
MORPHS.append(('mus', morph(mus), False))
MORPHS.append(('lean', morph(lean), False))
MORPHS.append(('oldm', morph(old_m), False))
MORPHS.append(('oldf', morph(old_f), False))
for h, t in zip(HEADS, head_t):
    MORPHS.append(('head_' + h, morph(t, False), True))
for k, (inc, dec) in face_t.items():
    MORPHS.append((k + '+', morph(inc, False), True))
    MORPHS.append((k + '-', morph(dec, False), True))
MORPHS.append(('dtop', D_top, False))
MORPHS.append(('dleg', D_leg, False))
MORPHS.append(('dboot', D_boot, True))
log('morphs', len(MORPHS))

# joints: how each morph moves the skeleton
JKEYS = list(JS.keys())
mj = {}
for name, src in [('fem', dfem), ('fat', fat), ('thin', thin), ('mus', mus), ('lean', lean), ('oldm', old_m), ('oldf', old_f)] + \
        [('head_' + h, t) for h, t in zip(HEADS, head_t)] + [(k + s, v) for k, (i_, d_) in face_t.items() for s, v in (('+', i_), ('-', d_))]:
    Jm = joints(Vrest + src)
    dj = {k: [round(float(q), 5) for q in (Jm[k] - JS[k])] for k in JKEYS if np.abs(Jm[k] - JS[k]).max() > 4e-4}
    if dj:
        mj[name] = dj
log('joint moves:', {k: len(v) for k, v in mj.items()})
# eye centres per morph (the shader draws irises around them)
me = {}
for name, M, sp in MORPHS:
    for s, sg in (('L', 1), ('R', -1)):
        sel = (vmat == MAT_EYE) & (np.sign(P[:, 0]) == sg)
        d = M[sel].mean(0)
        if np.abs(d).max() > 2e-4:
            me.setdefault(name, {})[s] = [round(float(q), 5) for q in d]

# ---------------------------------------------------------------- normals and ambient occlusion (on the dressed body)
Pdress = Pd + D_boot
N = vnormals(Pdress, F)
infl = (.008 * wTop + .009 * wLeg) * isbody
Pao = Pdress + N * infl[:, None]
N = vnormals(Pao, F)
VOX = .004
lo = Pao.min(0) - .06
dims = np.ceil((Pao.max(0) + .06 - lo) / VOX).astype(int) + 1
occ = np.zeros(dims, bool)
a, b, c = Pao[F[:, 0]], Pao[F[:, 1]], Pao[F[:, 2]]
for u in np.linspace(0, 1, 7):
    for v in np.linspace(0, 1 - u, max(1, int(round((1 - u) * 6)) + 1)):
        p = a + (b - a) * u + (c - a) * v
        ijk = np.round((p - lo) / VOX).astype(int)
        occ[ijk[:, 0], ijk[:, 1], ijk[:, 2]] = True
dist = ndimage.distance_transform_edt(~occ) * VOX


def sdist(p):
    return ndimage.map_coordinates(dist, ((p - lo) / VOX).T, order=1, mode='nearest')


ao = np.ones(NV)
for r, wgt in ((.012, .35), (.03, .35), (.07, .3)):
    ao -= wgt * (1 - np.clip(sdist(Pao + N * r) / r, 0, 1)) ** 1.3
ao = np.clip(ao, 0, 1)
ao[vmat == MAT_EYE] = np.clip(ao[vmat == MAT_EYE] * 1.3, 0, 1)
cav = np.clip(1 - (1 - np.clip(sdist(Pao + N * .005) / .005, 0, 1)) * 1.2, 0, 1)
N0 = vnormals(P, F)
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
lods = qem.simplify(Pao, main, [9000, 3600, 1400], weight=imp, verbose=True)
LOD = [np.concatenate([main, small]), np.concatenate([lods[0], small]), lods[1], lods[2]]
log('lods', [len(l) for l in LOD])


# ---------------------------------------------------------------- write
def i8(v, unit):
    return np.clip(np.round(v / unit), -127, 127).astype(np.int8)


def u8(v):
    return np.clip(np.round(v * 255), 0, 255).astype(np.uint8)


FU = .002  # field unit: 2 mm
STRIDE = 32
buf = np.zeros((NV, STRIDE), np.uint8)
buf[:, 0:4] = wq
buf[:, 4:8] = order
buf[:, 8] = vmat
buf[:, 9] = u8(ear_m)
buf[:, 10] = u8(face_m)
buf[:, 11] = u8(cav)
for k, f_ in enumerate([f_scalp, f_beard, f_brow, f_cover, f_eye, f_collar]):
    buf[:, 12 + k] = i8(f_, FU).view(np.uint8)
buf[:, 18] = u8(footW)
# lashes carry how far out along the lash each point is (0 at the lid, 1 at the tips) in the nail byte
nail_l = nail_m.copy()
for s_, sg_ in (('L', 1), ('R', -1)):
    sel_ = (vmat == MAT_LASH) & (np.sign(P[:, 0]) == sg_)
    if sel_.any():
        d_ = np.linalg.norm(P[sel_] - eyeC[s_], axis=1)
        nail_l[sel_] = np.clip((d_ - np.percentile(d_, 3)) / max(np.percentile(d_, 97) - np.percentile(d_, 3), 1e-4), 0, 1)
for k, f_ in enumerate([lips_m, lid_m, smoothstep(-.002, .003, f_mous), nail_l, np.clip(mouth_m, 0, 1)]):
    buf[:, 20 + k] = u8(f_)
M_blink = lift(blink) * S
M_blink[nb:] = 0
BU = max(np.abs(M_blink).max() / 127, 1e-5)
buf[:, 28:31] = i8(M_blink, BU).view(np.uint8)

posb = P.astype('<f4').tobytes()
nrmb = np.concatenate([i8(N0, 1 / 127), np.clip(np.round(ao * 127), 0, 127).astype(np.int8)[:, None]], 1).tobytes()
idx = np.concatenate([l.ravel() for l in LOD]).astype('<u2')
assert NV < 65536

# morphs: dense ones as int8 xyz, sparse ones as (u16 index, int8 xyz); each with its own unit
mblob = bytearray()
mhead = []
for name, M, sp in MORPHS:
    mag = np.abs(M).max(1)
    unit = max(mag.max() / 127, 1e-6)
    if sp:
        sel = np.nonzero(mag > max(unit * .6, 5e-5))[0].astype('<u2')
        q = i8(M[sel], unit)
        mhead.append({'n': name, 'u': float(unit), 'o': len(mblob), 'c': int(len(sel)), 's': 1})
        mblob += sel.tobytes() + q.tobytes()
    else:
        q = i8(M, unit)
        mhead.append({'n': name, 'u': float(unit), 'o': len(mblob), 'c': NV, 's': 0})
        mblob += q.tobytes()
    while len(mblob) % 4:
        mblob += b'\0'

r5 = lambda v: [round(float(q), 5) for q in v]  # noqa: E731
head = {
    'version': 2, 'nv': NV, 'stride': STRIDE, 'fieldUnit': FU, 'blinkUnit': float(BU),
    'lods': [], 'joints': {k: r5(v) for k, v in JS.items()},
    'hand': {s: {'pn': r5(hand[s]['pn']), 'dir': r5(hand[s]['dir']), 'grip': r5(hand[s]['grip']),
                 'f': [{'j': [r5(j) for j in c['j']], 'a': [r5(a) for a in c['a']], 'tip': r5(c['tip'])} for c in hand[s]['f']]}
             for s in 'LR'},
    'eye': {s: {'c': r5(eyeC[s]), 'ax': r5(nrm(eyeT[s] - eyeC[s])), 'r': float(EYE_R)} for s in 'LR'},
    'land': {'eyeY': eyeY, 'noseY': noseY, 'noseZ': noseZ, 'mouthY': mouthY, 'chinY': chinY, 'earTop': earTop, 'earBot': earBot,
             'zc': zc, 'hem': .86, 'waist': WAIST_Y, 'boot': BOOT_Y, 'top': float(P[:, 1].max()),
             'lipTop': lip_top, 'lipBot': lip_bot, 'mouthW': mouth_w},
    'morphs': mhead, 'mj': mj, 'me': me, 'mbytes': len(mblob),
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
    f.write(b'GWH2')
    f.write(struct.pack('<I', len(hb)))
    f.write(hb)
    f.write(buf.tobytes())
    f.write(posb)
    f.write(nrmb)
    f.write(idx.tobytes())
with open(OUTM, 'wb') as f:
    f.write(b'GWM2')
    f.write(bytes(mblob))
log('wrote', OUT, os.path.getsize(OUT), 'bytes and', OUTM, os.path.getsize(OUTM), 'bytes')
print(json.dumps(head['joints']))
