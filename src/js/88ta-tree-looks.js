/* ===== What a tree looks like while it is cut, as it falls, and lying there (88t-trees has the rules) =====
   A trunk that is cut into is drawn in three: the foot, a neck of a hand's height with the notch in it (made again at every blow), and all
   above it. Once it goes, the foot stays as a stump and the rest, branches and all, turns over as one. Each is cut from the tree's own
   mesh, once for a kind and a season (treeCutG), the first time one of that kind is struck. */
const TREEG = new Map(), TREENW = .2;   /* (half the height of the neck) */
const treeFineFree = F => { if (F.g) meshFree(F.g); if (F.g2) meshFree(F.g2); F.g = F.g2 = null };
function treeLooksFree() { for (const o of [...TREEF.cut.values(), ...TREEF.fell.values()]) treeFineFree(o) }
/* all that lies above (s 1) or below (s -1) the height c: triangles, those across it cut */
function treeSplit(m, c, s, out) {
  const V = m.v, I = m.i, id = new Map(), at = i => { let k = id.get(i); if (k == null) { k = out.n; id.set(i, k); for (let q = 0; q < 12; q++) out.v.push(V[i * 12 + q]); out.n++ } return k };
  for (let i = 0; i < I.length; i += 3) {
    const y = [0, 1, 2].map(k => (V[I[i + k] * 12 + 1] - c) * s); if (y[0] >= 0 && y[1] >= 0 && y[2] >= 0) { out.i.push(at(I[i]), at(I[i + 1]), at(I[i + 2])); continue } if (y[0] < 0 && y[1] < 0 && y[2] < 0) continue;
    const P = triSide([0, 1, 2].map(k => V.slice(I[i + k] * 12, I[i + k] * 12 + 12)), v => (v[1] - c) * s); if (P.length < 3) continue; const b = out.n; for (const v of P) { for (let q = 0; q < 12; q++) out.v.push(v[q]); out.n++ } for (let k = 1; k < P.length - 1; k++) out.i.push(b, b + k, b + k + 1);
  } return out;
}
/* the outline of the trunk at height c: K points round it, each as the bark is there */
function treeRing(m, c, K) {
  const V = m.v, I = m.i, S = []; let cx = 0, cz = 0;
  for (let i = 0; i < I.length; i += 3) { const L = []; for (let k = 0; k < 3; k++) { const a = I[i + k] * 12, b = I[i + (k + 1) % 3] * 12, p = V[a + 1] - c, q = V[b + 1] - c; if (p >= 0 != q >= 0) { const f = p / (p - q), v = []; for (let j = 0; j < 12; j++) v.push(lerp(V[a + j], V[b + j], f)); v[10] = V[a + 10]; L.push(v) } } if (L.length == 2 && hypot(L[0][0], L[0][2]) < 2.5) { S.push(L); for (const v of L) { cx += v[0]; cz += v[2] } } }
  const n = S.length * 2 || 1; cx /= n; cz /= n; const o = [];
  for (let k = 0; k < K; k++) { const a = k / K * TAU, dx = sin(a), dz = cos(a); let b = null, bd = 0; for (const [p, q] of S) { const px = p[0] - cx, pz = p[2] - cz, qx = q[0] - cx, qz = q[2] - cz, d0 = px * dz - pz * dx, d1 = qx * dz - qz * dx; if (d0 >= 0 == d1 >= 0) continue; const f = d0 / (d0 - d1), v = p.map((x, j) => lerp(x, q[j], f)), l = (v[0] - cx) * dx + (v[2] - cz) * dz; v[10] = p[10]; if (l > bd) { bd = l; b = v } } o.push(b || [cx + dx * .2, c, cz + dz * .2, dx, 0, dz, 0, 0, 1, 0, 1, 0]) }
  o.c = [cx, cz]; o.R = o.reduce((s, v) => s + hypot(v[0] - cx, v[2] - cz), 0) / K; return o;
}
/* the end of a trunk: bark up to a ragged edge, inside it the wood. s: 1 a stump, -1 the foot of what fell */
function treeEnd(m, O, s, rag, seed, lay) {
  const R = rng(seed), K = O.length, [cx, cz] = O.c, y0 = O[0][1], J = O.map((_, k) => (.012 + rag * (.25 * R() + .75 * pow(.5 + .5 * sin(k / K * TAU * 2 + seed), 2) * R())));
  const b = m.n; for (let k = 0; k <= K; k++) { const v = O[k % K]; for (const h of [0, J[k % K]]) m.vt([v[0], y0 + h * s, v[2]], [v[3], v[4], v[5]], v[6], v[7] + h * s * .42, v[8], 0, v[10]) }
  for (let k = 0; k < K; k++) { const a = b + k * 2; s > 0 ? m.i.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : m.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const at = (k, q) => { const v = O[k % K], h = J[k % K] * (q > .9 ? 1 : .7) - (1 - q) * rag * .28 + (R() - .5) * rag * .3 * (q < .9 ? 1 : 0); return [cx + (v[0] - cx) * q, y0 + h * s, cz + (v[2] - cz) * q] }, G_ = [1, .62, .3].map(q => O.map((_, k) => at(k, q))), C = [cx, y0 - rag * .2 * s, cz], uv = p => [.5 + (p[0] - cx) / O.R * .48, .5 + (p[2] - cz) / O.R * .48];
  const tri = (p, q, r) => { let n = norm(cross(sub(q, p), sub(r, p))); if (n[1] * s < 0) { n = mul(n, -1); [q, r] = [r, q] } const i = [p, q, r].map(v => m.vt(v, n, ...uv(v), .9, 0, lay)); m.i.push(...i) };
  for (let g = 0; g < 2; g++) for (let k = 0; k < K; k++) { const a = G_[g][k], c = G_[g][(k + 1) % K], d = G_[g + 1][k], e = G_[g + 1][(k + 1) % K]; tri(a, c, d); tri(c, e, d) } for (let k = 0; k < K; k++) tri(G_[2][k], G_[2][(k + 1) % K], C);
  /* long splinters that stayed on it */
  if (rag > .1) for (let i = 0; i < 12; i++) { const a = R() * TAU, q = .3 + .62 * R(), h = (.12 + .55 * R() * R()) * min(1.4, O.R * 4) * s, w = .012 + .018 * R(), v = O[floor(a / TAU * K) % K], p = [cx + (v[0] - cx) * q, y0 - .03 * s, cz + (v[2] - cz) * q]; m.tube([p, add(p, [(R() - .5) * .05, h * .6, (R() - .5) * .05]), add(p, [(R() - .5) * .1, h, (R() - .5) * .1])], [w, w * .7, .002], 4, L.DEAD, {ur: 1, vs: .8}) }
}
/* the parts of one kind of tree. rag: how its ends are torn (0 sawn through by an axe, 1 broken) */
function treeCutG(sp, lod) {
  const win = SEA.n == WINTER ? 1 : 0, k = (win * 2 + lod) * 100 + sp; let g = TREEG.get(k); if (!g) { const o = TREES[sp], m = (o.f || conifer)(o.seed, lod, win ? {...o, win} : o); TREEG.set(k, g = {m, O: [treeRing(m, TREEHC - TREENW, 32), treeRing(m, TREEHC, 32), treeRing(m, TREEHC + TREENW, 32)], p: {}}) }
  return g;
}
const treeMeshB = m => { const g = m.build(); g.stf = 1; return g };
function treePart(sp, lod, n, rag = 0) {
  const g = treeCutG(sp, lod), k = n + rag; if (g.p[k]) return g.p[k]; const m = new Mesh();
  if (n == 'foot') treeSplit(g.m, TREEHC - TREENW, -1, m); else if (n == 'top') treeSplit(g.m, TREEHC + TREENW, 1, m); else { treeSplit(g.m, TREEHC, n == 'stump' ? -1 : 1, m); treeEnd(m, g.O[1], n == 'stump' ? 1 : -1, rag ? .34 : .07, sp * 7 + (n == 'stump' ? 3 : 5), rag ? 29 : L.RINGS) }
  return g.p[k] = treeMeshB(m);
}
/* the neck with its notch, for one tree: all of it while it stands (o.d: how deep), the lower or the upper half once it has gone (s 1, -1), with
   the torn wood that held it to the last */
function treeNeckG(t, o, s) {
  const [A, , B] = treeCutG(t.sp, 0).O, K = A.length, N = 12, q = qTree(t), n = qTurn([-q[0], -q[1], -q[2], q[3]], [sin(o.a), 0, cos(o.a)]), D = (o.x || !s ? .74 : .42) * o.d, hw = min(TREENW * .9, .05 + .13 * o.d), R = rng(t.i * 31 + t.j * 7 + 5), rough = o.x ? .05 : .2, m = new Mesh(), lay = o.x ? L.RINGS : 29;
  const J = Array.from({length: (N + 1) * K}, () => (R() - .5) * rough), pt = (j, k) => {
    const f = j / N, a = A[k % K], b = B[k % K], v = a.map((x, i) => lerp(x, b[i], f)); v[10] = a[10]; if (abs(a[6] - b[6]) > .6) v[6] = a[6]; const cx = lerp(A.c[0], B.c[0], f), cz = lerp(A.c[1], B.c[1], f), r = lerp(A.R, B.R, f), h = max(0, 1 - abs(v[1] - TREEHC) / hw), X = r * (1 - 2 * D * h * (1 + J[j * K + k % K])), al = (v[0] - cx) * n[0] + (v[2] - cz) * n[2];
    if (h <= 0 || al <= X) return [v, 0]; const Q = [cx - n[0] * r * .9, cz - n[2] * r * .9], u = (X + r * .9) / (al + r * .9); v[0] = lerp(Q[0], v[0], u); v[2] = lerp(Q[1], v[2], u); return [v, 1];
  };
  for (let j = s < 0 ? N / 2 : 0; j < (s > 0 ? N / 2 : N); j++) for (let k = 0; k < K; k++) {
    const P = [pt(j, k), pt(j, k + 1), pt(j + 1, k), pt(j + 1, k + 1)], w = P[0][1] + P[1][1] + P[2][1] + P[3][1] > 1, p = P.map(x => x[0]); let i;
    if (w) { let N_ = norm(cross(sub(p[1], p[0]), sub(p[2], p[0]))); if (N_[0] * n[0] + N_[2] * n[2] < 0) N_ = mul(N_, -1); i = p.map(v => m.vt(v, N_, v[0] * 2.2 + v[1] * 3, v[2] * 2.2, .55 + .4 * min(1, abs(v[1] - TREEHC) / hw), 0, lay)) } else { const u = p[0][6]; i = p.map(v => m.vt(v, [v[3], v[4], v[5]], abs(v[6] - u) > .8 ? u : v[6], v[7], v[8], 0, v[10])) }
    m.i.push(i[0], i[1], i[2], i[1], i[3], i[2]);
  }
  /* what was left between the notch and the bark behind it: torn, with splinters standing up from it */
  if (s) {
    const O = A.map((_, k) => pt(N / 2, k)[0]), c = [0, 0]; for (const v of O) { c[0] += v[0] / K; c[1] += v[2] / K } const rag = o.x ? .07 : .2, H = O.map(() => R() * rag * s), C = [c[0], TREEHC + .5 * rag * s, c[1]];
    const tri = (p, q, r) => { let n = norm(cross(sub(q, p), sub(r, p))); if (n[1] * s < 0) { n = mul(n, -1); [q, r] = [r, q] } const i = [p, q, r].map(v => m.vt(v, n, v[0] * 2.2, v[2] * 2.2, .9, 0, 29)); m.i.push(...i) }, mid = k => { const v = O[k % K]; return [lerp(c[0], v[0], .55), TREEHC + (H[k % K] * 1.5 + rag * .1 * s), lerp(c[1], v[2], .55)] };
    for (let k = 0; k < K; k++) { const a = O[k], b = O[(k + 1) % K], p = [a[0], a[1], a[2]], q = [b[0], b[1], b[2]]; tri(p, q, mid(k)); tri(q, mid(k + 1), mid(k)); tri(mid(k), mid(k + 1), C) }
    for (let i = 0, I = o.x ? 7 : 15; i < I; i++) { const v = O[floor(R() * K)], q = .35 + .6 * R(), h = (.06 + (o.x ? .16 : .5) * R() * R()) * min(1.4, A.R * 4) * s, w = .008 + .014 * R(), p = [lerp(c[0], v[0], q), TREEHC - .02 * s, lerp(c[1], v[2], q)]; m.tube([p, add(p, [(R() - .5) * .04, h * .6, (R() - .5) * .04]), add(p, [(R() - .5) * .08, h, (R() - .5) * .08])], [w, w * .7, .002], 4, L.DEAD, {ur: 1, vs: .8}) }
  } const g = treeMeshB(m); g.ns = 1; return g;
}
function treeNeck(o) { if (o.g) meshFree(o.g); o.g = treeNeckG(o.t, o, 0); o.n = 0 }
/* where the fallen part is put: [middle of its foot, how it is turned] (its mesh stands on the tree's own foot) */
function treePut(F) { const t = F.t, P = treePose(F), d = [sin(F.y), cos(F.y)], q = [d[1] * sin(P.th / 2), 0, -d[0] * sin(P.th / 2), cos(P.th / 2)]; return [add(add(F.B, P.o), qTurn(q, sub([t.x, t.y, t.z], F.B))), qMul(q, qTree(t)), P] }
/* into the frame's batches and the still shadows, with the bridges (22b spanBatch) */
function treeBatch(list, keep, o, far) {
  const T = TREEF; if (T.of !== PROPS || !(T.cut.size + T.fell.size)) return; const by = new Map(), P = (g, tr, ...a) => { const k = tr < 0 ? 'n' : 's'; let m = by.get(g); if (!m) by.set(g, m = {}); (m[k] || (m[k] = {tr: tr > 0, nm: tr < 0 ? 1 : 0, a: []})).a.push(a) }, sd = t => frac(t.a * 3.1), sm = o && (o.ts || o.sh) || !o ? 1 : 0;
  for (const c of T.cut.values()) { const t = c.t; if (!keep({x: t.x, z: t.z, y0: t.y + t.H * .5, hl: t.H * .5})) continue; if (c.n || !c.g) treeNeck(c); const p = [t.x, t.y, t.z], q = qTree(t), l = sm || far && far({x: t.x, z: t.z, hl: 0}) ? 1 : 0; P(treePart(t.sp, l, 'foot'), 1, p, q, t.s, sd(t)); P(treePart(t.sp, l, 'top'), 1, p, q, t.s, sd(t)); P(c.g, 1, p, q, t.s, sd(t)) }
  for (const F of T.fell.values()) {
    const t = F.t, rag = F.ax ? 0 : 1, c = CAMV.pos, d = c ? hypot(t.x - c[0], t.z - c[2]) : 0, fine = o && !sm && d < 45;
    /* (near by each has its own notch; further off, and for shadows, those of its kind share theirs) */
    if (fine && !F.g) { const e = {a: F.ca, d: 1, x: F.ax}; F.g = treeNeckG(t, e, 1); F.g2 = treeNeckG(t, e, -1) } else if (F.g && o && !sm && d > 70) treeFineFree(F);
    if (d < 90 && keep({x: t.x, z: t.z, y0: t.y + .4, hl: 1})) { const p = [t.x, t.y, t.z], q = qTree(t); if (fine) { P(treePart(t.sp, 0, 'foot'), 0, p, q, t.s, sd(t)); P(F.g, 0, p, q, t.s, sd(t)) } else P(treePart(t.sp, sm, 'stump', rag), 0, p, q, t.s, sd(t)) }
    if (F.st == 3 || !o && F.st == 1) continue; const h = F.st == 1 ? t.H * .55 : t.H * .5, m = F.st == 1 ? [t.x, t.y + t.H * .4, t.z] : [F.B[0] + sin(F.y) * h, F.B[1], F.B[2] + cos(F.y) * h]; if (!keep({x: m[0], z: m[2], y0: m[1], hl: h + (F.st == 1 ? t.H * .5 : 0)})) continue;
    const [p, q] = treePut(F), l = sm || far && far({x: m[0], z: m[2], hl: h * .6}) ? 1 : 0; if (fine) { P(treePart(t.sp, l, 'top'), -1, p, q, t.s, sd(t)); P(F.g2, -1, p, q, t.s, sd(t)) } else P(treePart(t.sp, l, 'butt', rag), -1, p, q, t.s, sd(t));
  }
  for (const N of NATS) if (N.k == 'snag' && !N.st && N.cd && keep({x: N.x, z: N.z, y0: N.y + 1, hl: 1})) { const l = natPose(N), d = norm(sub(l.b, l.a)), n = [-sin(N.yaw), 0, -cos(N.yaw)], z = norm(cross(d, n)), k = 1.05 / max(.3, d[1]), f = .4 + .6 * N.cd; P(treeScar(), 0, madd(l.a, d, k), _nq(z, d, cross(z, d)), [N.r * .97, .3 * f, N.r * .97 + .012], .5) }
  for (const [g, m] of by) for (const q of Object.values(m)) list(g, () => { for (const [p, r, s, d] of q.a) Array.isArray(s) ? push(p[0], p[1], p[2], 1, r, ...s, d) : push(p[0], p[1], p[2], 1, r, s, s, s, d) }, q.tr ? {...o, tree: 1} : {...o, nm: q.nm});
}
/* a pale bite out of the bark of a trunk that has no mesh of its own */
function treeScar() { let g = TREEG.get('scar'); if (g) return g; const m = new Mesh(), R = rng(5), K = 12, b = m.n; for (let j = 0; j <= 6; j++) for (let k = 0; k <= K; k++) { const a = (k / K - .5) * 2.1, y = j / 3 - 1, e = max(0, 1 - y * y - (a / 1.1) ** 2), r = 1.02 - .3 * e + R() * .02 * e; m.vt([sin(a) * r, y, cos(a) * r], norm([sin(a), -y * e, cos(a)]), a * .5, y * .5, .5 + .4 * (1 - e), 0, L.RINGS) } for (let j = 0; j < 6; j++) for (let k = 0; k < K; k++) { const a = b + j * (K + 1) + k; m.i.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1) } TREEG.set('scar', g = m.build()); return g }
{ const f = spanBatch; spanBatch = (list, keep, o, far) => { f(list, keep, o, far); treeBatch(list, keep, o, far) } }

/* ---------- chips, dust, noise (every page) ---------- */
const treeNear = (p, r) => { const c = CAMV.pos; return !c || hypot(p[0] - c[0], p[2] - c[2]) < r };
function treeCutFx(e) {
  const t = treeAt(e.i, e.j); if (!t || G.sim) return; const T = trunkOf(t), k = trunkAt(T, trunkAtY(T, t.y + TREEHC * t.s)), n = [sin(e.a), 0, cos(e.a)], p = madd(k.c, n, k.r);
  if (e.x) sfx('chop', p, 1); else { sfx('crackb', p, .7 + .4 * e.d); sfx('thud', p, 1); if (e.d > .3) sfx('crunch', p, .6) } if (e.d > .5) sfx(e.d > .78 ? 'groanw' : 'creakb', add(p, [0, 1.5, 0]), .4 + .6 * e.d); if (!treeNear(p, 60)) return;
  /* chips of pale wood that fly out of the cut; what sat loose in the crown comes down */
  const c = TREES[t.sp].dead ? [.05, .044, .036, .95] : [.105, .075, .042, .95]; for (let i = 0; i < (e.x ? 13 : 20); i++) part({p: [p[0] + (random() - .5) * .12, p[1] + (random() - .5) * .14, p[2] + (random() - .5) * .12], v: [n[0] * (1 + random() * 2.6) + (random() - .5) * 2, .6 + random() * 2.4, n[2] * (1 + random() * 2.6) + (random() - .5) * 2], g: 7, life: .7 + random() * .5, s: .012 + .024 * random(), gr: 0, t: 4, c});
  { const m = G.me; if (m && m.state == 'tree' && m.tree && abs(m.tree.x - t.x) + abs(m.tree.z - t.z) < .05) { FX.shake = max(FX.shake, .18 + .3 * e.d); rumble(.3 + .4 * e.d, 120) } }   /* (whoever is up in it feels every blow) */
  if (MS.sp_s0) for (let i = 0; i < (e.x ? 2 : 3); i++) bit('sp_s' + (i & 1), p, qY(random() * TAU), [.05 + random() * .05, .4, .05 + random() * .07], [n[0] * (1 + random() * 2) + random() - .5, 1 + random() * 1.8, n[2] * (1 + random() * 2) + random() - .5], [random() * 16 - 8, random() * 8 - 4, random() * 16 - 8], 30);
  treeShed(t, [t.x, t.y + t.H * .55, t.z], 3 + 5 * e.d, 1.6);
}
/* needles, dust or snow out of the branches round p */
function treeShed(t, p, n, r) { const win = SEA.n == WINTER, c = win ? [.5, .54, .6, .5] : TREES[t.sp].dead ? DUST : [.018, .024, .011, .5]; for (let i = 0; i < n; i++) part({p: [p[0] + (random() - .5) * 2 * r, p[1] + (random() - .5) * 2 * r, p[2] + (random() - .5) * 2 * r], v: [(random() - .5) * .8, -.3 - random() * .7, (random() - .5) * .8], g: win ? .5 : .35, life: 2 + random() * 2, s: win ? .12 + random() * .25 : .04 + random() * .1, gr: win ? .5 : .15, t: 3, c}) }
/* a blow it stands: it trembles, bark and needles come down */
function treeShakeFx(e) {
  const t = treeAt(e.i, e.j); if (!t || G.sim) return; const p = [t.x, t.y + 1.3, t.z]; sfx('thud', p, .7 + .4 * e.p); sfx('rustle', [t.x, t.y + t.H * .5, t.z], .4 + .5 * e.p); if (!treeNear(p, 60)) return; treeShed(t, [t.x, t.y + t.H * .55, t.z], 6 + 10 * e.p, 1.7); treeShed(t, [t.x, t.y + 3, t.z], 4, .8);
  for (let i = 0; i < 9; i++) { const a = random() * TAU; part({p: [t.x + sin(a) * t.r, t.y + .8 + random() * 1.3, t.z + cos(a) * t.r], v: [sin(a) * random() * 1.6, random() * 1.2, cos(a) * random() * 1.6], g: 7, life: .8, s: .015 + .03 * random(), gr: 0, t: 4, c: [.03, .022, .015, .95]}) } if (G.me && G.me.state == 'tree' && G.me.tree && abs(G.me.tree.x - t.x) + abs(G.me.tree.z - t.z) < .05) FX.shake = max(FX.shake, .3 * e.p);
}
function treeGoFx(F) { const p = add(F.B, [0, .3, 0]); sfx('groanw', p, 1.5); sfx('crackb', p, 1.2) }
function treesFx(dt) {
  const T = TREEF; if (!(dt > 0) || T.of !== PROPS) return;
  for (const F of T.fell.values()) if (F.st == 1) {
    const t = G.t - F.t0, P = treePose(F), k = P.th / F.h; if (t > (F.ck || 0)) { F.ck = t + .28 + random() * .5 * (1 - k); sfx(random() < .55 ? 'crackb' : 'groanw', F.B, .7 + .7 * k) }
    /* through the branches of the others on its way */
    if (k > .22 && !(F.br_ > t)) { F.br_ = t + .22; const L = treeLine(F, P.th, P.o), q = L[max(1, floor(L.length * (.55 + .4 * random())))] || L[L.length - 1]; sfx(random() < .4 ? 'branchfall' : 'rustle', q[0], .8 + .5 * k); if (treeNear(q[0], 70)) treeShed(F.t, q[0], 7, 1.6) }
  }
}
function treeLandFx(F, L) {
  if (G.sim || typeof sfx != 'function') return; const m = L[floor(L.length * .5)][0], k = clamp(F.t.H * F.R / 5, .25, 1.4); sfx('fall', m, 1.2 + .6 * k); sfx('spfall', m, .7 + .7 * k); sfx('thud', L[1][0], 1); sfx('branchfall', L[L.length - 1][0], 1.2); if (G.me) FX.shake = max(FX.shake, k * exp(-dist2(m, G.me.pos) / 14)); if (!treeNear(m, 90)) return;
  const d = [cos(F.y), -sin(F.y)]; for (let i = 1; i < L.length; i++) for (let j = 0; j < 4; j++) { const p = mix3(L[i - 1][0], L[i][0], random()), w = waterAt(p[0], p[2]), s = random() < .5 ? 1 : -1; if (w != null && p[1] - w < .6) { if (!j) waterSplash(p[0], w, p[2], .4, 0, 0); continue } part({p: [p[0], terrainH(p[0], p[2]) + .15, p[2]], v: [d[0] * s * (1 + random() * 2.2), .3 + random() * 1.1, d[1] * s * (1 + random() * 2.2)], g: .2, life: 1.6 + random() * 1.6, s: .3 + random() * .5, gr: .8, t: 3, c: SEA.n == WINTER ? [.5, .54, .6, .4] : DUST}) }
  treeShed(F.t, m, 18, 2.4);
  if (MS.brt0) for (let i = 0; i < 6; i++) { const p = L[max(1, floor(L.length * (.4 + .6 * random())))] || L[1], s = .5 + random() * .7; bit('brt' + (TREES[F.t.sp].dead ? 1 : 0), add(p[0], [(random() - .5) * 1.5, .5 + random(), (random() - .5) * 1.5]), qY(random() * TAU), [s, s, s], [(random() - .5) * 5, 1.5 + random() * 2.5, (random() - .5) * 5], [random() * 8 - 4, random() * 8 - 4, random() * 8 - 4], 60) }
}
