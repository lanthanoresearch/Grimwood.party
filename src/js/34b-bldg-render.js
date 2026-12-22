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
  clothBatches(cam, fr, list, bk, tp);
}
/* moonlight bake: the building as it stands (32-bake) */
function bldBake(inT, list) {
  for (const B of BLD.list) if (inT(B.x, B.y + 3, B.z, B.R + 4)) {
    const A = [];
    bldDraw(B, B, (m, x, y, z, q, a, b, c, s) => A.push([m, x, y, z, q, a, b, c, s]), 0);
    for (const [m, x, y, z, q, a, b, c, s] of A) list(m, () => push(x, y, z, 1, q, a, b, c, s));
  }
}
/* ---------- cloth (26-cloth): one dynamic two-sided mesh per piece, in world coordinates ---------- */
/* the GL side of a piece: front and back layers (normals opposite, a hair apart) in the 28-byte vertex format of
   Mesh.build (02-meshes); the index list leaves out torn quads */
function clGL(C) {
  const n = C.n, buf = C.buf || (C.buf = new ArrayBuffer(n * 2 * 28)), f = new Float32Array(buf), b = new Int8Array(buf), ub = new Uint8Array(buf);
  if (!C.gl) {
    for (let s = 0; s < 2; s++) for (let k = 0; k < n; k++) {
      const v = s * n + k, i = k % C.nu, j = floor(k / C.nu);
      f[v * 7 + 4] = i / (C.nu - 1) * 1.5; f[v * 7 + 5] = j / (C.nv - 1) * 1.5;
      ub[v * 28 + 24] = 255; ub[v * 28 + 25] = 0; ub[v * 28 + 26] = C.layer; ub[v * 28 + 27] = 0;
    }
    const va = gl.createVertexArray(); gl.bindVertexArray(va);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 28, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 28, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 28, 24);
    for (let k = 4; k < 7; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1) }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bindVertexArray(null);
    C.gl = {va, vb, ib, n: 0, t: gl.UNSIGNED_SHORT, r: C.R, ymin: -1e9, ymax: 1e9};
  }
  if (!C.idx) {
    const I = [], nu = C.nu;
    for (let j = 0; j < C.nv - 1; j++) for (let i = 0; i < nu - 1; i++) if (C.quad[j * (nu - 1) + i]) {
      const a = j * nu + i, b2 = a + 1, c = a + nu, d = c + 1;
      I.push(a, c, b2, b2, c, d, n + a, n + b2, n + c, n + b2, n + d, n + c);
    }
    C.idx = new Uint16Array(I); gl.bindVertexArray(C.gl.va); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, C.gl.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, C.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    C.gl.n = I.length;
  }
  if (C.dirty) {
    C.dirty = 0;
    const p = C.p, nu = C.nu, nv = C.nv;
    for (let k = 0; k < n; k++) {
      const i = k % nu, j = floor(k / nu), o = k * 3;
      const a = (j * nu + min(nu - 1, i + 1)) * 3, a2 = (j * nu + max(0, i - 1)) * 3, c = (min(nv - 1, j + 1) * nu + i) * 3, c2 = (max(0, j - 1) * nu + i) * 3;
      const u = [p[a] - p[a2], p[a + 1] - p[a2 + 1], p[a + 2] - p[a2 + 2]], v = [p[c] - p[c2], p[c + 1] - p[c2 + 1], p[c + 2] - p[c2 + 2]];
      let N = cross(v, u); const L_ = hypot(...N) || 1; N = [N[0] / L_, N[1] / L_, N[2] / L_];
      for (let s = 0; s < 2; s++) {
        const vv = s * n + k, sg = s ? -1 : 1;
        f[vv * 7] = p[o] + N[0] * .004 * sg; f[vv * 7 + 1] = p[o + 1] + N[1] * .004 * sg; f[vv * 7 + 2] = p[o + 2] + N[2] * .004 * sg;
        b[vv * 28 + 12] = N[0] * 127 * sg; b[vv * 28 + 13] = N[1] * 127 * sg; b[vv * 28 + 14] = N[2] * 127 * sg;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, C.gl.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf);
  }
  return C.gl;
}
/* the tarp's two sticks, the washing lines' posts are part of the buildings (24b); these are built once per piece */
function clExtMesh(C) {
  if (C.em !== undefined) return C.em;
  const X = C.ext; if (!X) return C.em = null;
  const m = new Mesh();
  for (const q of X.poles) m.tube([[q[0], q[1] - .2, q[2]], [q[0], q[1] + X.top + .08, q[2]]], [.035, .028], 6, L.DEAD, {ur: 1, cap: L.RINGS});
  return C.em = m.build();
}
function clothBatches(cam, fr, list, bk, tp) {
  CL.cam = cam;
  const id = [0, 0, 0, 1], pv = [], ps = [], pt = [];
  for (const C of CL.list) {
    const d = hypot(C.c[0] - cam[0], C.c[2] - cam[2]);
    const v = d < min(Q.R, 160) && inFr(fr, C.c[0], C.c[1], C.c[2], C.R + .5), sh = !bk && hypot(C.c[0] - sunFoc[0], C.c[2] - sunFoc[2]) < 50, ts = tp && hypot(C.c[0] - tp[0], C.c[2] - tp[2]) < 24;
    if (!v && !sh && !ts) continue;
    const m = clGL(C), e = clExtMesh(C);
    if (v) { pv.push(m); if (e) pv.push(e) }
    if (sh) { ps.push(m); if (e) ps.push(e) }
    if (ts) { pt.push(m); if (e) pt.push(e) }
  }
  const one = () => push(0, 0, 0, 1, id, 1, 1, 1, .5);
  for (const m of pv) list(m, one); for (const m of ps) list(m, one, {sh: 1}); for (const m of pt) list(m, one, {ts: 1});
}
