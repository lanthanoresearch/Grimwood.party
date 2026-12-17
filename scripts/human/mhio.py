"""Readers for the MakeHuman (CC0) source files used by the human bake."""
import json
import os
import numpy as np


def load_obj(path):
    """base.obj: positions, uvs, and quads grouped by name (per-corner position/uv indices)."""
    V, T, faces = [], [], []
    group = None
    with open(path) as f:
        for line in f:
            if line.startswith('v '):
                V.append([float(x) for x in line.split()[1:4]])
            elif line.startswith('vt '):
                T.append([float(x) for x in line.split()[1:3]])
            elif line.startswith('g '):
                group = line.split()[1]
            elif line.startswith('f '):
                vi, ti = [], []
                for tok in line.split()[1:]:
                    p = tok.split('/')
                    vi.append(int(p[0]) - 1)
                    ti.append(int(p[1]) - 1 if len(p) > 1 and p[1] else -1)
                faces.append((group, vi, ti))
    return np.array(V, np.float64), np.array(T, np.float64), faces


def load_target(path, nv):
    """A .target file: 'index dx dy dz' per moved vertex. Returns a dense (nv,3) delta."""
    d = np.zeros((nv, 3))
    with open(path) as f:
        for line in f:
            if not line.strip() or line[0] == '#':
                continue
            p = line.split()
            d[int(p[0])] = [float(p[1]), float(p[2]), float(p[3])]
    return d


def load_skeleton(rig_dir):
    sk = json.load(open(os.path.join(rig_dir, 'default.mhskel')))
    w = json.load(open(os.path.join(rig_dir, 'default_weights.mhw')))['weights']
    return sk, w


def joint_pos(sk, V, name):
    """Joint positions are the centroid of a list of reference vertices."""
    idx = sk['joints'][name]
    return V[idx].mean(0)


def load_proxy(mhclo, objpath, V):
    """Fits a proxy (e.g. the high-poly eyes) to the deformed base mesh V."""
    refs, scale = [], {}
    in_verts = False
    with open(mhclo) as f:
        for line in f:
            p = line.split()
            if not p or p[0].startswith('#'):
                continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'):
                scale[p[0][0]] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] == 'verts':
                in_verts = True
            elif in_verts and len(p) == 9:
                refs.append([float(x) for x in p])
            elif in_verts and len(p) == 1:
                refs.append([float(p[0]), 0, 0, 1, 0, 0, 0, 0, 0])
            elif in_verts:
                in_verts = False
    s = np.ones(3)
    for k, ax in (('x', 0), ('y', 1), ('z', 2)):
        if k in scale:
            a, b, ref = scale[k]
            s[ax] = abs(V[a, ax] - V[b, ax]) / ref
    R = np.array(refs)
    i = R[:, :3].astype(int)
    pos = (V[i[:, 0]] * R[:, 3:4] + V[i[:, 1]] * R[:, 4:5] + V[i[:, 2]] * R[:, 5:6]) + R[:, 6:9] * s
    PV, PT, faces = load_obj(objpath)
    return pos, faces, PT, i, R[:, 3:6]
