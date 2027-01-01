/* ===== Baked moonlight =====
   The moon hardly moves (32a), so the shadows of everything that never moves (terrain, trees, rocks, logs, branches,
   buildings, props) are rendered once into a cache and reused every frame. Only people, the monster and
   loose items go into the small per-frame shadow map.

   The cache is an oblique projection straight down the moonlight: a world point (x,y,z) lands at
   u = x - kx*y, v = z - kz*y, so a column of light is a single texel and depth is just height.
   u,v space is cut into 64 m tiles held in an N x N atlas with wrap-around addressing; tiles are baked
   as the camera moves (one per frame, all at once on a fresh world) and re-baked when something breaks. */

const SB = { N: 6, T: 64, res: 0, size: 0, tex: null, fb: null, slot: null, dirty: new Set(), k: [0, 0], m: 0, on: 0, count: 0 };
const SB_WM = 0, SB_WH = 700;     /* depth covers heights -700..700 */

function sbInit() {
  SB.res = Q === QUAL.low ? 256 : Q === QUAL.med ? 384 : 512;
  SB.size = SB.N * SB.res;
  SB.tex = tex2(SB.size, SB.size, gl.DEPTH_COMPONENT24, { cmp: 1 });
  SB.fb = fbo([], SB.tex);
  SB.slot = new Float32Array(SB.N * SB.N * 2).fill(-1e5);
  SB.m = 2 * SB.T / SB.res;      /* margin around each tile, so filtering never reads a neighbour's slot */
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
/* a new world: forget everything baked */
function sbReset() {
  if (!SB.slot) return;
  SB.slot.fill(-1e5); SB.dirty.clear();
  const L_ = env.moonD; SB.k = [L_[0] / L_[1], L_[2] / L_[1]];
}
const sbU = (x, y, z) => [x - SB.k[0] * y, z - SB.k[1] * y];
/* something at (x,z) changed: re-bake the tiles its shadow falls in */
function bakeDirty(x, z) {
  if (!SB.slot) return;
  const y = terrainH(x, z);
  for (const h of [0, 12, 30]) { const [u, v] = sbU(x, y + h, z); SB.dirty.add(floor(u / SB.T) + ',' + floor(v / SB.T)) }
  const b = SB.b; if (b && b.d) for (const h of [0, 12, 30]) b.dirty.add(floor((x - b.k[0] * (y + h)) / SB.T) + ',' + floor((z - b.k[1] * (y + h)) / SB.T));
}

function sbMatrix(a, b) {
  const T = SB.T, m = SB.m, s = 2 / (T + 2 * m), u0 = a * T - m, v0 = b * T - m;
  return new Float32Array([s, 0, 0, 0, -SB.k[0] * s, -SB.k[1] * s, -1 / SB_WH, 0, 0, s, 0, 0, -u0 * s - 1, -v0 * s - 1, SB_WM / SB_WH, 1]);
}

/* Bake what the camera needs. Call at the start of a frame (it uses the instance buffer). */
function bakeTick(cam, warm) {
  if (!SB.tex) return;
  if (!SB.k[0] && !SB.k[1]) sbReset();
  const gy = terrainH(cam[0], cam[2]), [uc, vc] = sbU(cam[0], gy, cam[2]), T = SB.T, N = SB.N;
  const a0 = floor(uc / T) - (frac(uc / T) < .5 ? 3 : 2), b0 = floor(vc / T) - (frac(vc / T) < .5 ? 3 : 2);
  const want = [];
  for (let b = b0; b < b0 + N; b++) for (let a = a0; a < a0 + N; a++) {
    const i = (((b % N) + N) % N) * N + (((a % N) + N) % N), key = a + ',' + b;
    const stale = SB.slot[i * 2] != a || SB.slot[i * 2 + 1] != b, dirty = SB.dirty.has(key);
    if (stale || dirty) want.push([hypot((a + .5) * T - uc, (b + .5) * T - vc) - (dirty ? 1e3 : 0), a, b, i, key]);
  }
  if (!want.length) return 0;
  want.sort((p, q) => p[0] - q[0]);
  let budget = warm ? 99 : 1;
  gl.bindFramebuffer(gl.FRAMEBUFFER, SB.fb);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  gl.enable(gl.SCISSOR_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
  for (const [, a, b, i, key] of want) {
    if (budget-- <= 0) break;
    const sx = (i % N) * SB.res, sy = floor(i / N) * SB.res;
    gl.viewport(sx, sy, SB.res, SB.res); gl.scissor(sx, sy, SB.res, SB.res); gl.clear(gl.DEPTH_BUFFER_BIT);
    sbDrawTile(a, b);
    SB.slot[i * 2] = a; SB.slot[i * 2 + 1] = b; SB.dirty.delete(key); SB.count++;
  }
  gl.disable(gl.SCISSOR_TEST); gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return max(0, want.length - (warm ? 99 : 1));   /* how many are still to do */
}

/* draw every static caster whose shadow can fall in tile (a,b) */
function sbDrawTile(a, b) {
  const TT = SB.T, m = SB.m, VP = sbMatrix(a, b), kx = SB.k[0], kz = SB.k[1];
  const u0 = a * TT - m, u1 = (a + 1) * TT + m, v0 = b * TT - m, v1 = (b + 1) * TT + m;
  /* where on the ground this tile is: solve for the height there */
  let cx = (u0 + u1) / 2, cz = (v0 + v1) / 2, y = 0;
  for (let k = 0; k < 3; k++) { y = terrainH((u0 + u1) / 2 + kx * y, (v0 + v1) / 2 + kz * y) }
  const ylo = y - 45, yhi = y + 60;
  const xa = u0 + min(kx * ylo, kx * yhi), xb = u1 + max(kx * ylo, kx * yhi), za = v0 + min(kz * ylo, kz * yhi), zb = v1 + max(kz * ylo, kz * yhi);
  const inT = (x, yy, z, r) => { const [u, v] = sbU(x, yy, z); return u > u0 - r && u < u1 + r && v > v0 - r && v < v1 + r };
  const cs = [];
  for (let j = floor(za / CH); j <= floor(zb / CH); j++) for (let i = floor(xa / CH); i <= floor(xb / CH); i++) cs.push(chunk(i, j));
  /* terrain */
  gl.useProgram(PR.teD.p); setU(PR.teD, { uVP: VP, uFar: 0, uCam: [0, 0, 0] });
  for (const c of cs) { if (!c.gl) terrainMesh(c, 16); gl.bindVertexArray(c.gl.va); gl.drawElements(gl.TRIANGLES, c.gl.n, gl.UNSIGNED_SHORT, 0) }
  /* instanced casters */
  iN = 0; const B = [];
  const list = (mm, f) => { const o = iN; f(); if (iN > o) B.push([mm, o, iN - o]) };
  const lod = Q === QUAL.high ? 0 : 1;
  const tr = SP.map(() => []), rk = [[], [], [], []], lg = [], lb = [], br = [[], [], []], pp = {};
  for (const c of cs) {
    for (const t of c.trees) if (!t.cu && inT(t.x, t.y + t.H * .5, t.z, t.H * .6 + 4)) tr[t.sp].push(t);
    for (const r of c.rocks) if (inT(r.x, r.y, r.z, max(...r.k) * 1.5 + 2)) rk[r.v].push(r);
    for (const l of c.logs) if (inT(l.x, l.a[1], l.z, l.l * .6 + 2)) lg.push(l);
    for (const l of c.limbs) if (inT(l.x, l.y, l.z, 4)) lb.push(l);
    for (const q of c.br) if (inT(q.base[0], q.base[1], q.base[2], 3)) br[q.kind].push(q);
    for (const p of c.props) if (inT(p.x, p.y, p.z, PT[p.k].r * 3 + 2)) (pp[p.mk || p.k] || (pp[p.mk || p.k] = [])).push(p);
  }
  for (let s = 0; s < SP.length; s++) list(MS.tree[s][lod], () => { for (const t of tr[s]) push(t.x, t.y, t.z, 1, qTree(t), t.s, t.s, t.s, frac(t.a * 3.1)) });
  rk.forEach((A, v) => list(MS.rock[v][1], () => { for (const r of A) push(r.x, r.y, r.z, 1, qY(r.yaw), r.k[0], r.k[1], r.k[2], frac(r.x)) }));
  list(MS.log[1], () => { for (const l of lg) push((l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2, (l.a[2] + l.b[2]) / 2, 1, logQ(l), l.r, l.r, l.l, frac(l.x)) });
  list(MS.limb, () => { for (const q of lb) push(q.x, q.y, q.z, 1, qY(q.a - PI / 2), q.l, 2.1, q.l, frac(q.x)) });
  br.forEach((A, k) => list(MS.br[k][1], () => { for (const q of A) push(q.base[0], q.base[1], q.base[2], 1, q.q, q.len, q.len, q.len, q.sd) }));
  for (const k in pp) list(propMesh(k), () => { for (const p of pp[k]) push(p.x, p.y, p.z, 1, p.q, 1, 1, 1, .4) });
  heapBatch(list, P => inT(P.x, P.y, P.z, 7));
  spanBatch(list, S => inT(S.x, S.y0, S.z, S.hl + 3), undefined, () => 1);
  for (const r of REGL) if (r.S && inT(r.x, r.h + 3, r.z, 16)) list(regMesh(r), () => push(r.x, r.h, r.z, 1, qY(r.yaw), 1, 1, 1, .2));
  if (!iN) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferData(gl.ARRAY_BUFFER, iA.subarray(0, iN * IF), gl.DYNAMIC_DRAW);
  gl.useProgram(PR.stD.p); setU(PR.stD, { uStf: 0, uVP: VP, uTime: 0, uFR: 0, uTreeS: 0, uBend: 0, uA: T(TA, 0, gl.TEXTURE_2D_ARRAY) });
  for (const [mm, o, n] of B) drawI(mm, o, n);
}
/* the log's rotation, cached on the log */
function logQ(l) {
  return l.q || (l.q = m3q((() => { const d = norm(sub(l.b, l.a)), x = norm(cross([0, 1, 0], d)), y = cross(d, x); return [...x, ...y, ...d] })()));
}
/* uniforms the lighting code needs to read the cache */
function sbUniforms(on) {
  return { uSB: T(SB.tex, 7), uSlot: SB.slot, uSBp: [SB.k[0], SB.k[1], SB.T, SB.res], uBk: on && SB.tex ? 1 : 0 };
}
/* the GLSL that reads the cache is shStat() in LIT (30-render) */
