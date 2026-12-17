"""Quadric-error mesh simplification by half-edge collapse.

Every collapse moves a vertex onto one of its neighbours, so each level of detail is just a new
index list over the same vertex buffer: no new vertices, every attribute stays valid.
"""
import heapq
import numpy as np


def _plane_quadrics(P, F):
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
    n = np.cross(b - a, c - a)
    area = np.linalg.norm(n, axis=1) + 1e-30
    n = n / area[:, None]
    d = -(n * a).sum(1)
    p = np.concatenate([n, d[:, None]], 1)  # (m,4)
    K = p[:, :, None] * p[:, None, :] * (area * .5)[:, None, None]
    return K, n


def simplify(P, F, targets, weight=None, boundary_w=50.0, verbose=False):
    """Returns a list of triangle arrays, one per target triangle count (descending)."""
    P = np.asarray(P, np.float64)
    F = np.asarray(F, np.int64).copy()
    nv = len(P)
    K, _ = _plane_quadrics(P, F)
    Q = np.zeros((nv, 4, 4))
    for k in range(3):
        np.add.at(Q, F[:, k], K)
    # boundary edges: a plane through the edge, perpendicular to the face, keeps the outline
    edges = {}
    for fi, (a, b, c) in enumerate(F):
        for u, v in ((a, b), (b, c), (c, a)):
            key = (min(u, v), max(u, v))
            edges.setdefault(key, []).append(fi)
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    fn /= np.linalg.norm(fn, axis=1)[:, None] + 1e-30
    for (u, v), fl in edges.items():
        if len(fl) == 1:
            e = P[v] - P[u]
            L = np.linalg.norm(e) + 1e-30
            n = np.cross(e / L, fn[fl[0]])
            n /= np.linalg.norm(n) + 1e-30
            p = np.append(n, -n.dot(P[u]))
            q = np.outer(p, p) * boundary_w * L * L
            Q[u] += q
            Q[v] += q
    if weight is not None:  # important vertices (face, hands) cost more to move
        Q *= np.asarray(weight)[:, None, None]

    vf = [set() for _ in range(nv)]
    for fi, f in enumerate(F):
        for v in f:
            vf[v].add(fi)
    alive = np.ones(len(F), bool)
    ver = np.zeros(nv, np.int64)
    dead_v = np.zeros(nv, bool)
    Ph = np.concatenate([P, np.ones((nv, 1))], 1)

    def cost(u, v):  # move u onto v
        q = Q[u] + Q[v]
        x = Ph[v]
        return float(x @ q @ x)

    heap = []

    def push_edges(v):
        nb = set()
        for fi in vf[v]:
            nb.update(F[fi])
        nb.discard(v)
        for w in nb:
            for a, b in ((v, w), (w, v)):
                heapq.heappush(heap, (cost(a, b), a, b, ver[a], ver[b]))

    for (u, v) in edges:
        heapq.heappush(heap, (cost(u, v), u, v, 0, 0))
        heapq.heappush(heap, (cost(v, u), v, u, 0, 0))

    nf = int(alive.sum())
    out = []
    targets = sorted(targets, reverse=True)
    ti = 0
    while ti < len(targets) and heap:
        if nf <= targets[ti]:
            out.append(F[alive].copy())
            ti += 1
            continue
        c, u, v, vu, vv = heapq.heappop(heap)
        if dead_v[u] or dead_v[v] or ver[u] != vu or ver[v] != vv:
            continue
        shared = vf[u] & vf[v]
        if not shared:
            continue
        # link condition: u and v may share only the neighbours of their common faces
        nu = set(); nvv = set()
        for fi in vf[u]:
            nu.update(F[fi])
        for fi in vf[v]:
            nvv.update(F[fi])
        common = (nu & nvv) - {u, v}
        opp = set()
        for fi in shared:
            opp.update(F[fi])
        if len(common - opp) > 0:
            continue
        # reject collapses that flip or squash a face
        ok = True
        for fi in vf[u] - shared:
            f = F[fi]
            a, b, cc = [P[v] if x == u else P[x] for x in f]
            n1 = np.cross(b - a, cc - a)
            l1 = np.linalg.norm(n1)
            if l1 < 1e-14 or n1.dot(fn[fi]) / l1 < 0.25:
                ok = False
                break
        if not ok:
            continue
        for fi in shared:
            alive[fi] = False
            nf -= 1
            for x in F[fi]:
                if x != u:
                    vf[x].discard(fi)
        for fi in vf[u] - shared:
            f = F[fi]
            f[f == u] = v
            vf[v].add(fi)
            a, b, cc = P[f[0]], P[f[1]], P[f[2]]
            n1 = np.cross(b - a, cc - a)
            fn[fi] = n1 / (np.linalg.norm(n1) + 1e-30)
        vf[u] = set()
        dead_v[u] = True
        Q[v] += Q[u]
        ver[v] += 1
        push_edges(v)
    while ti < len(targets):
        out.append(F[alive].copy())
        ti += 1
    if verbose:
        print('lods', [len(o) for o in out])
    return out
