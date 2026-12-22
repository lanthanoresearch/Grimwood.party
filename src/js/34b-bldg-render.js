/* ===== Drawing buildings: shells and their parts, door leaves, furniture, wreckage =====
   An untouched building is one mesh (its plan's 'full'); once something has broken it is drawn as the shell plus
   each part whole or torn. Doors, furniture and loose wreckage are drawn as they stand now. */
function bldPristine(B) {
  const S = B.st, P = B.P;
  if (B.pr != null && B.prRev === B.rev) return B.pr;
  B.prRev = B.rev;
  return B.pr = !S.br.some(Boolean) && P.rf.every((q, i) => !!S.rf[i] == !!q.open);
}
/* the meshes of a building and their transforms, handed to put(mesh, x, y, z, q, sx, sy, sz, seed) */
function bldDraw(B, cam, put, detail) {
  const P = B.P, M = bldMeshes(P), S = B.st, q = qY(B.yaw), sd = frac(B.id * .37);
  if (bldPristine(B)) put(M.full, B.x, B.y, B.z, q, 1, 1, 1, sd);
  else {
    put(M.shell, B.x, B.y, B.z, q, 1, 1, 1, sd);
    P.ops.forEach((o, i) => { const m = M.op[i]; if (m) put(S.br[i] ? m.b : m.a, B.x, B.y, B.z, q, 1, 1, 1, sd) });
    P.rf.forEach((r, i) => put(S.rf[i] ? M.rf[i].b : M.rf[i].a, B.x, B.y, B.z, q, 1, 1, 1, sd));
  }
  if (detail < 1) return;
  /* door leaves: swing on the hinge (inward), the barn's slide aside on their rail */
  for (const o of P.doors) {
    if (S.br[o.id]) continue;
    const W = P.walls[o.wi], L_ = M.leaves[o.id], a = S.da[o.id], th = a * 1.75;
    const leaf = (m, c, dir, off = 0) => { const p = bpAt(W, c), [x, z] = bW(B, p[0] + W.n[0] * off, p[1] + W.n[1] * off); put(m, x, B.y + .01, z, qY(B.yaw + atan2(-dir[1], dir[0])), 1, 1, 1, sd) };
    const d = W.d, n = W.n;
    if (o.dk == 'slide') { const o2 = W.th + .05; leaf(L_[0], o.c - o.hw - a * o.hw, d, o2); leaf(L_[1], o.c + a * o.hw, d, o2) }
    else if (o.dk == 'double') { const th2 = th * .9; leaf(L_[0], o.c - o.hw, [d[0] * cos(th2) - n[0] * sin(th2), d[1] * cos(th2) - n[1] * sin(th2)]); leaf(L_[1], o.c + o.hw, [-d[0] * cos(th2) - n[0] * sin(th2), -d[1] * cos(th2) - n[1] * sin(th2)]) }
    else leaf(L_[0], o.c - o.hw, [d[0] * cos(th) - n[0] * sin(th), d[1] * cos(th) - n[1] * sin(th)]);
  }
  if (detail < 2) return;
  for (const f of B.fur) put(f.br ? MS['fx_' + f.k] : MS['f_' + f.k], f.x, f.y, f.z, qY(f.yaw), 1, 1, 1, frac(f.id * .31 + sd));
  for (const d of B.deb) put(d.m || MS.bdeb, d.p[0], d.p[1], d.p[2], d.q, d.s[0], d.s[1], d.s[2], d.sd);
}
/* into the frame's batches: the camera view, the dusk sun's shadow map and the torch's */
function bldBatches(cam, fr, list, bk, tp) {
  const G_ = new Map(), Gs = new Map(), Gt = new Map();
  const into = Mp => (m, x, y, z, q, a, b, c, s) => { if (!m) return; let L_ = Mp.get(m); if (!L_) Mp.set(m, L_ = []); L_.push(x, y, z, q, a, b, c, s) };
  const pv = into(G_), ps = into(Gs), pt = into(Gt);
  for (const B of BLD.list) {
    const d = hypot(B.x - cam[0], B.z - cam[2]);
    if (d < Q.R + 20 && inFr(fr, B.x, B.y + B.top / 2, B.z, B.R + 3)) bldDraw(B, cam, pv, d < 110 ? (d < 70 ? 2 : 1) : 0);
    if (!bk && hypot(B.x - sunFoc[0], B.z - sunFoc[2]) < 60) bldDraw(B, cam, ps, 1);
    if (tp && hypot(B.x - tp[0], B.z - tp[2]) < 30 + B.R) bldDraw(B, cam, pt, 2);
  }
  const flush = (Mp, o) => { for (const [m, A] of Mp) list(m, () => { for (let i = 0; i < A.length; i += 8) push(A[i], A[i + 1], A[i + 2], 1, A[i + 3], A[i + 4], A[i + 5], A[i + 6], A[i + 7]) }, o) };
  flush(G_, {}); flush(Gs, {sh: 1}); flush(Gt, {ts: 1});
}
/* moonlight bake: the building as it stands (32-bake) */
function bldBake(inT, list) {
  for (const B of BLD.list) if (inT(B.x, B.y + 3, B.z, B.R + 4)) {
    const A = [];
    bldDraw(B, B, (m, x, y, z, q, a, b, c, s) => A.push([m, x, y, z, q, a, b, c, s]), 0);
    for (const [m, x, y, z, q, a, b, c, s] of A) list(m, () => push(x, y, z, 1, q, a, b, c, s));
  }
}
