// The second step of the body bake (after bake_human.py): turns the torso, hips and thighs of assets/models/human.bin
// into plain draped clothes, in the data itself. The base mesh is an anatomical figure; what the game ships must not
// be (owner message 104): no nipples, navel, cleft or creases in geometry, normals or baked shading, and a modest shape.
//   - the shirt (hem to armpits) is laid on the convex outline of the body at each height, and hangs from the chest and
//     the seat instead of following them in;
//   - each trouser leg likewise, from the crotch to the knee, hanging from the seat;
//   - the chest and shoulders above are smoothed; the woman's bust is reduced to a soft, single form;
//   - every body shape (woman, heavy, thin, strong) goes through the same treatment, so no mix brings anything back;
//   - the boots are made whole: a boot's shape instead of a squashed bare foot;
//   - normals are made again from the new shape and the baked shading (ambient occlusion, cavities) is evened out.
// Heights hardly change but at the seat and between the legs (which come lower: trousers do), and the shirt keeps a level
//     hem there. The seat is also weighted to the bones as cloth is: with the hips across its whole width, so a stride or a
//     crouch slants it but never folds it in the middle. Running it twice is refused.
// Usage: node scripts/human/modest.mjs [in.bin] [out.bin]
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const DEF = join(dirname(fileURLToPath(import.meta.url)), '../../assets/models/human.bin');
const src = process.argv[2] || DEF, dst = process.argv[3] || src;
const file = readFileSync(src), hl = file.readUInt32LE(4), H = JSON.parse(file.subarray(8, 8 + hl).toString());
if (H.modest) { console.log('already done'); process.exit(0) }
const nv = H.nv, ST = 44, vo = 8 + hl, mo = vo + nv * ST, io = mo + nv * 30, ni = H.lods.reduce((s, l) => s + l[1], 0);
const u8 = new Uint8Array(file.subarray(vo, mo)), mor = new Uint8Array(file.subarray(mo, io)), idx = new Uint16Array(new Uint8Array(file.subarray(io, io + ni * 2)).buffer);
const f32 = new Float32Array(u8.buffer), i8 = new Int8Array(u8.buffer), m16 = new Int16Array(mor.buffer), tris = idx.subarray(0, H.lods[0][1]);
const {hypot, atan2, sin, cos, max, min, abs, floor, round, PI} = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };

/* ---- facts per vertex: limbs, region fields ---- */
const arm = new Float32Array(nv), leg = new Float32Array(nv), head = new Float32Array(nv), neck = new Float32Array(nv), Y = new Float32Array(nv), body = new Uint8Array(nv);
const part = b => b < 18 ? b : b < 33 ? 7 : 10;
for (let i = 0; i < nv; i++) {
  Y[i] = f32[i * 11 + 1]; body[i] = u8[i * ST + 16] == 0 ? 1 : 0;
  for (let k = 0; k < 4; k++) { const w = u8[i * ST + 20 + k] / 255, b = part(u8[i * ST + 24 + k]); if (b >= 5 && b <= 10) arm[i] += w; if (b >= 11 && b <= 16) leg[i] += w; if (b == 4 || b == 17) head[i] += w; if (b == 3) neck[i] += w }
}
/* ---- the woman's morph also moves the skeleton: take each part's own mean shift out (what the loader used to do) ---- */
{
  const M = Array.from({length: 18}, () => [0, 0, 0, 0]);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 4; k++) { const w = u8[i * ST + 20 + k] / 255; if (w < .5) continue; const m = M[part(u8[i * ST + 24 + k])]; for (let a = 0; a < 3; a++) m[a] += w * m16[i * 15 + a]; m[3] += w }
  for (const m of M) if (m[3] > 0) for (let a = 0; a < 3; a++) m[a] /= m[3];
  for (let i = 0; i < nv; i++) { const d = [0, 0, 0]; let ws = 0; for (let k = 0; k < 4; k++) { const w = u8[i * ST + 20 + k] / 255; if (!w) continue; const m = M[part(u8[i * ST + 24 + k])]; ws += w; for (let a = 0; a < 3; a++) d[a] += w * m[a] } if (ws) for (let a = 0; a < 3; a++) m16[i * 15 + a] = clamp(round(m16[i * 15 + a] - d[a] / ws), -32767, 32767) }
}
/* ---- trousers hang lower than a body ends: the seat goes on straight down from hip to hip for a hand's breadth before the
   legs part. The middle of the body is drawn down there (most between the legs, nothing at the outside of the hips) ---- */
const DROP = .055, CROTCH = .83;
for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .1) { const y = Y[i], d = DROP * (1 - smooth(.03, .115, abs(f32[i * 11]))) * smooth(.66, .86, y) * (1 - smooth(.9, 1.04, y)); Y[i] = f32[i * 11 + 1] = y - d }
/* ---- neighbours ---- */
const adj = Array.from({length: nv}, () => new Set());
for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) { const a = tris[t + k], b = tris[t + (k + 1) % 3]; adj[a].add(b); adj[b].add(a) }
const AD = adj.map(s => [...s]);

/* ---- outlines: per height the convex hull of the cross-section, as a radius per angle round an axis ----
   sel(i): which vertices; hang(a): how fast cloth may come back in going down (m per m; the back hangs nearly straight) */
const DY = .004, Y0 = .3, NY = 330, NA = 128;
function outline(P, sel, hang, top) {
  const S = Array.from({length: NY}, () => []);
  for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = tris[t + k], b = tris[t + (k + 1) % 3]; if (a > b || !sel(a) || !sel(b)) continue;
    const ya = P[a * 3 + 1], yb = P[b * 3 + 1], j0 = max(0, Math.ceil((min(ya, yb) - Y0) / DY)), j1 = min(NY - 1, floor((max(ya, yb) - Y0) / DY));
    for (let j = j0; j <= j1; j++) { const f = yb != ya ? (Y0 + j * DY - ya) / (yb - ya) : 0; S[j].push([lerp(P[a * 3], P[b * 3], f), lerp(P[a * 3 + 2], P[b * 3 + 2], f)]) }
  }
  const cx = new Float32Array(NY), cz = new Float32Array(NY), has = new Uint8Array(NY);
  for (let j = 0; j < NY; j++) { if (S[j].length < 8) continue; let a = 9, b = -9, c = 9, d = -9; for (const [x, z] of S[j]) { a = min(a, x); b = max(b, x); c = min(c, z); d = max(d, z) } cx[j] = (a + b) / 2; cz[j] = (c + d) / 2; has[j] = 1 }
  for (let j = 1; j < NY; j++) if (!has[j]) { cx[j] = cx[j - 1]; cz[j] = cz[j - 1] }
  for (let j = NY - 2; j >= 0; j--) if (!has[j]) { cx[j] = cx[j + 1]; cz[j] = cz[j + 1] }
  for (let n = 0; n < 60; n++) for (const C of [cx, cz]) for (let j = 1; j < NY - 1; j++) C[j] = (C[j - 1] + 2 * C[j] + C[j + 1]) / 4;
  const R = new Float32Array(NY * NA);
  for (let j = 0; j < NY; j++) {
    if (S[j].length < 6) continue;
    const p = S[j].map(([x, z]) => [x - cx[j], z - cz[j]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = q => { const h = []; for (const x of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x) } h.pop(); return h }, hull = [...half(p), ...half([...p].reverse())];
    for (let q = 0; q < NA; q++) {
      const a = q / NA * TAU, dx = sin(a), dz = cos(a); let best = 0;
      hull.forEach((A, k) => { const B = hull[(k + 1) % hull.length], ex = B[0] - A[0], ez = B[1] - A[1], den = dx * ez - dz * ex; if (abs(den) < 1e-12) return; const t = (A[0] * ez - A[1] * ex) / den, u = (A[0] * dz - A[1] * dx) / den; if (u > -1e-6 && u < 1.000001 && t > best) best = t });
      R[j * NA + q] = best;
    }
  }
  const jt = min(NY - 1, round((top - Y0) / DY));
  for (let j = jt; j < NY; j++) for (let q = 0; q < NA; q++) R[j * NA + q] = 0;
  for (let j = jt - 2; j >= 0; j--) for (let q = 0; q < NA; q++) {
    /* measured from the axis, which leans a little: compare where the cloth is, not its radius */
    const a = q / NA * TAU, lean = (cx[j + 1] - cx[j]) * sin(a) + (cz[j + 1] - cz[j]) * cos(a), up = R[(j + 1) * NA + q];
    if (up) R[j * NA + q] = max(R[j * NA + q], up + lean - hang(a) * DY);
  }
  /* soft cloth has no corners: evened out round the body and up and down it */
  const T = new Float32Array(R.length);
  for (let n = 0; n < 24; n++) {
    for (let j = 0; j < NY; j++) for (let q = 0; q < NA; q++) { const o = j * NA, u = R[max(0, j - 1) * NA + q] || R[o + q], d = R[min(NY - 1, j + 1) * NA + q] || R[o + q]; T[o + q] = R[o + q] ? (R[o + q] * 4 + R[o + (q + 1) % NA] + R[o + (q + NA - 1) % NA] + u + d) / 8 : 0 }
    R.set(T);
  }
  const at = (y, a) => { const fy = clamp((y - Y0) / DY, 0, NY - 1.001), j = floor(fy), t = fy - j, fq = ((a / TAU % 1) + 1) % 1 * NA, q = floor(fq) % NA, r = (q + 1) % NA, s = fq - floor(fq); return lerp(lerp(R[j * NA + q], R[j * NA + r], s), lerp(R[(j + 1) * NA + q], R[(j + 1) * NA + r], s), t) };
  const c = y => { const fy = clamp((y - Y0) / DY, 0, NY - 1.001), j = floor(fy); return [lerp(cx[j], cx[j + 1], fy - j), lerp(cz[j], cz[j + 1], fy - j)] };
  return {at, c};
}
const HEM = CROTCH, TOPS = 1.45;
/* how much of each treatment a vertex gets */
const kT = new Float32Array(nv), kL = new Float32Array(nv), kS = new Float32Array(nv);
for (let i = 0; i < nv; i++) {
  if (!body[i]) continue;
  const y = Y[i], fr = smooth(-.03, .05, f32[i * 11 + 2]), na = 1 - smooth(.02, .25, arm[i]), nn = neck[i] + head[i] > .3 ? 0 : 1;
  kT[i] = na * nn * smooth(HEM - .11, HEM + .02, y) * (1 - lerp(smooth(1.1, 1.4, y), smooth(1.31, 1.46, y), fr));
  kL[i] = na * (1 - smooth(HEM - .11, HEM + .02, y)) * smooth(.5, .62, y);
  /* smoothing: all of the shirt and the thighs, a little into the shoulders, never the neck above the collar */
  kS[i] = nn * smooth(.5, .6, y) * (1 - lerp(smooth(1.28, 1.38, y), smooth(1.43, 1.47, y), fr)) * (1 - smooth(.35, .7, arm[i]));
}
/* one body shape through the treatment: P in, new P out (heights kept) */
function dress(P0, ANG) {
  /* the seat stands out behind the shoulder blades by a third of what it did: trousers and a loose shirt, not tights */
  let zb = 0; for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .2 && Y[i] > 1.2 && Y[i] < 1.38) zb = min(zb, P0[i * 3 + 2]);
  P0 = Float32Array.from(P0); zb += .012;
  for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .05) { const z = P0[i * 3 + 2], k = smooth(.6, .8, Y[i]) * (1 - smooth(1.02, 1.14, Y[i])); if (k && z < zb) P0[i * 3 + 2] = lerp(z, zb + (z - zb) * .3, k) }
  const P = Float32Array.from(P0), torso = outline(P0, i => body[i] && arm[i] < .2 && head[i] + neck[i] < .5, a => cos(a) < 0 ? lerp(.05, .08, smooth(.3, .8, -cos(a))) : lerp(.05, .12, cos(a)), TOPS);
  const legs = [1, -1].map(s => outline(P0, i => body[i] && arm[i] < .05 && P0[i * 3] * s > -.004 && Y[i] < 1.02, () => .22, 1.0));
  /* the crotch (the middle of the body, far inside its outline) and the insides of the thighs are not laid on it: smoothed only */
  const KT = Float32Array.from(kT), KL = Float32Array.from(kL);
  for (let i = 0; i < nv; i++) {
    const x = P0[i * 3], z = P0[i * 3 + 2];
    if (kT[i] && Y[i] < 1.0) { const c = torso.c(Y[i]), dx = x - c[0], dz = z - c[1], k = hypot(dx, dz) / (torso.at(Y[i], atan2(dx, dz)) || 1); KT[i] *= lerp(smooth(.3, .62, k), 1, smooth(.92, 1.0, Y[i])) }
    if (kL[i]) { const s = x >= 0 ? 1 : -1, c = legs[s > 0 ? 0 : 1].c(Y[i]), dx = x - c[0], dz = z - c[1]; KL[i] *= smooth(-.75, -.1, (dx * s + .9 * max(0, -dz)) / (hypot(dx, dz) || 1)) }
  }
  /* where each vertex goes on the outline: laid on it fully and evened out along it, over and over, so the walls of a
     crease that is bridged spread over the cloth instead of piling up; the surface itself is only ever the outline's
     (smoothing the mesh instead leaves points where it is dense) */
  const Q = new Float32Array(P.length), on = i => KT[i] > 0 || KL[i] > 0;
  for (let it = 0; it < (ANG.ok ? 0 : 60); it++) {
    Q.set(P);
    for (let i = 0; i < nv; i++) {
      if (!on(i)) continue;
      let x = 0, z = 0, n = 0; for (const j of AD[i]) { if (!body[j]) continue; x += P[j * 3]; z += P[j * 3 + 2]; n++ } if (!n) continue;
      let px = lerp(P[i * 3], x / n, .5), pz = lerp(P[i * 3 + 2], z / n, .5);
      const lay = (E, k, ease) => { const c = E.c(Y[i]), dx = px - c[0], dz = pz - c[1], r = hypot(dx, dz) || 1e-6, w = E.at(Y[i], atan2(dx, dz)) + ease; if (w <= ease) return; const s = lerp(1, w / r, k); px = c[0] + dx * s; pz = c[1] + dz * s };
      const kt = KT[i] / (KT[i] + KL[i]);
      if (kt < 1) lay(legs[P0[i * 3] >= 0 ? 0 : 1], 1, 0);
      if (kt > 0) lay(torso, kt, .003);
      Q[i * 3] = px; Q[i * 3 + 2] = pz;
    }
    P.set(Q);
  }
  /* the other shapes keep the places round the body found for the first one, each on its own outline: the difference
     between two shapes is then as smooth as they are (clothes built over the body take it from the nearest points) */
  for (let i = 0; i < nv; i++) if (KT[i] > 0) {
    const c = torso.c(Y[i]); if (!ANG.ok) { ANG[i] = atan2(P[i * 3] - c[0], P[i * 3 + 2] - c[1]); continue }
    const w = torso.at(Y[i], ANG[i]) + .003; if (w > .01) { P[i * 3] = c[0] + sin(ANG[i]) * w; P[i * 3 + 2] = c[1] + cos(ANG[i]) * w }
  }
  ANG.ok = 1;
  /* and only then mixed with the body's own surface where the treatment fades out (shoulders, armpits, knees, crotch) */
  for (let i = 0; i < nv; i++) {
    const k = clamp(KT[i] + KL[i]); if (!k) continue;
    let q = [P[i * 3], P[i * 3 + 2]];
    if (KL[i]) {/* a leg has no crease to spread: straight out from its axis, so its inside stays smooth */
      const x = P0[i * 3], z = P0[i * 3 + 2], E = legs[x >= 0 ? 0 : 1], c = E.c(Y[i]), dx = x - c[0], dz = z - c[1], r = hypot(dx, dz) || 1e-6, s = max(1, (E.at(Y[i], atan2(dx, dz)) || r) / r), t = KL[i] / (KT[i] + KL[i]);
      q = [lerp(q[0], c[0] + dx * s, t), lerp(q[1], c[1] + dz * s, t)];
    }
    P[i * 3] = lerp(P0[i * 3], q[0], k); P[i * 3 + 2] = lerp(P0[i * 3 + 2], q[1], k);
  }
  return P;
}
const base = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) base[i * 3 + k] = f32[i * 11 + k];
/* the woman's chest: what her shape adds forward there is mostly taken back (a soft single form remains) */
for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .4) { const y = Y[i], k = smooth(1.12, 1.2, y) * (1 - smooth(1.4, 1.47, y)) * smooth(.0, .06, base[i * 3 + 2]); if (k > 0 && m16[i * 15 + 2] > 0) m16[i * 15 + 2] = round(m16[i * 15 + 2] * (1 - .45 * k)) }
/* and her seat stands out less */
for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .1) { const k = smooth(.62, .8, Y[i]) * (1 - smooth(1.0, 1.1, Y[i])) * smooth(.0, -.06, base[i * 3 + 2]); if (k > 0 && m16[i * 15 + 2] < 0) m16[i * 15 + 2] = round(m16[i * 15 + 2] * (1 - .85 * k)) }
const ANG = new Float32Array(nv), out = dress(base, ANG);
for (let m = 0; m < 4; m++) {
  const S = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) S[i] = base[i] + m16[(i / 3 | 0) * 15 + m * 3 + i % 3] * 1e-4;
  /* the shape's own heights: its slices are cut where its surface is; the vertices keep the height change they had */
  const keepY = Float32Array.from(Y); for (let i = 0; i < nv; i++) Y[i] = S[i * 3 + 1];
  const D = dress(S, ANG); Y.set(keepY);
  for (let i = 0; i < nv; i++) if (body[i]) for (const k of [0, 2]) m16[i * 15 + m * 3 + k] = clamp(round((D[i * 3 + k] - out[i * 3 + k]) * 1e4), -32767, 32767);
}
/* ---- between the legs the base mesh is folded over itself (its left side reaches across the middle and back). That patch
   is drawn taut like the gusset of trousers: every point at the mean of its neighbours, held at the patch's edge; that
   unfolds it. The same sums on the shapes' differences do it for every body ---- */
{
  const Z = []; for (let i = 0; i < nv; i++) if (body[i] && AD[i].length && abs(out[i * 3]) < .034 && Y[i] > .8525 - DROP && Y[i] < .894 - DROP * .97 && out[i * 3 + 2] > -.1 && out[i * 3 + 2] < .078) Z.push(i);
  const taut = (V, st, o) => { const W = Float64Array.from(V); for (let it = 0; it < 1500; it++) for (const i of Z) for (let k = 0; k < 3; k++) { let s = 0; for (const j of AD[i]) s += W[j * st + o + k]; W[i * st + o + k] = s / AD[i].length } return W };
  out.set(taut(out, 3, 0)); for (let m = 0; m < 5; m++) { const W = taut(m16, 15, m * 3); for (const i of Z) for (let k = 0; k < 3; k++) m16[i * 15 + m * 3 + k] = round(W[i * 15 + m * 3 + k]) }
  for (const i of Z) f32[i * 11 + 1] = out[i * 3 + 1];
  console.log('drawn taut between the legs:', Z.length, 'points');
  /* and the insides of the thighs run up into it without a fold: evened out, most in the middle, nothing at the outside
     (in and out by turns, so the thighs keep their size) */
  const r = new Float32Array(nv), S_ = []; for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .1 && AD[i].length) { const y = out[i * 3 + 1]; r[i] = .6 * max((1 - smooth(.07, .13, abs(out[i * 3]))) * smooth(.46, .6, y) * (1 - smooth(.85, .9, y)), smooth(.7, .76, y) * (1 - smooth(.88, .94, y)));   /* and where the seat goes over into the legs, all round */ if (r[i] > .001) S_.push(i) }
  const even = (V, st, o, n) => { let W = Float64Array.from(V); for (let it = 0; it < n; it++) { const X = Float64Array.from(W); for (const i of S_) for (let k = 0; k < 3; k++) { let s = 0; for (const j of AD[i]) s += W[j * st + o + k]; X[i * st + o + k] = lerp(W[i * st + o + k], s / AD[i].length, it % 2 ? -r[i] * .98 : r[i]) } W = X } return W };
  out.set(even(out, 3, 0, 80)); for (let m = 0; m < 5; m++) { const W = even(m16, 15, m * 3, 80); for (const i of S_) for (let k = 0; k < 3; k++) m16[i * 15 + m * 3 + k] = round(W[i * 15 + m * 3 + k]) }
  for (const i of S_) f32[i * 11 + 1] = out[i * 3 + 1];
}
/* ---- boots. The first step only squashed the bare foot: its toes lay folded into each other, stuck out of a chopped
   toe end, and their undersides showed red (the inside of a body) at the soles. Below the ankle everything is taken
   away and a boot is built there instead, from the ring round the ankle down the sides and in under the sole: a grid of
   NC columns and NR rows, of which the farther bodies take every second and every fourth. It uses the vertices the foot
   had (their number stays), and far fewer triangles. ---- */
const NC = 48, NR = 16;
const boots = [];
for (const sd of [1, -1]) {
  const [an, ba] = [H.joints.anL, H.joints.baL].map(j => [j[0] * sd, j[1], j[2]]);
  const C = [], inC = new Uint8Array(nv), edge = new Set(); for (let i = 0; i < nv; i++) if (body[i] && f32[i * 11] * sd > 0 && abs(f32[i * 11]) < .4 && f32[i * 11 + 1] < .115) { C.push(i); inC[i] = 1 }
  for (const i of C) for (const j of AD[i]) if (!inC[j]) edge.add(j);
  const pt = i => [f32[i * 11], f32[i * 11 + 1], f32[i * 11 + 2]], R_ = [...edge], c = [0, 1, 2].map(k => R_.reduce((s, i) => s + pt(i)[k], 0) / R_.length);
  const ring = R_.map(i => { const p = pt(i); return {a: atan2(p[0] - c[0], p[2] - c[2]), r: hypot(p[0] - c[0], p[2] - c[2]), y: p[1]} }).sort((p, q) => p.a - q.a);
  const ringAt = a => { let k = ring.findIndex(q => q.a > a); if (k < 0) k = 0; const q = ring[k], p = ring[(k + ring.length - 1) % ring.length], d = ((q.a - p.a) % TAU + TAU) % TAU || 1, t = (((a - p.a) % TAU + TAU) % TAU) / d; return [lerp(p.r, q.r, t), lerp(p.y, q.y, t)] };
  /* the boot, solid: is (x, h, z) in it? heel, waist, ball and a round toe box, along the line from the ankle to the ball */
  const z0 = -.05, z1 = ba[2] + .062, W = [[0, .036], [.2, .037], [.42, .036], [.7, .047], [.85, .046], [1, .042]], TOP = [[0, .13], [.42, .125], [.52, .1], [.66, .078], [.82, .066], [1, .054]];
  const curve = (P, u) => { let k = 1; while (k < P.length - 1 && P[k][0] < u) k++; return lerp(P[k - 1][1], P[k][1], smooth(P[k - 1][0], P[k][0], u) * .5 + clamp((u - P[k - 1][0]) / (P[k][0] - P[k - 1][0])) * .5) };
  const solid = (x, h, z) => {
    const u = (z - z0) / (z1 - z0); if (u < 0 || u > 1) return false;
    const w = curve(W, u) + (h < .021 ? .003 : 0), t = max(0, (h - .026) / (curve(TOP, u) - .026)), q = abs(x - (an[0] + (ba[0] - an[0]) * (z - an[2]) / (ba[2] - an[2]))) / w;
    const e = u > .72 ? (u - .72) / .28 : u < .17 ? (.17 - u) / .17 : 0;
    return e ** 2.3 + q ** 2.3 + (u < .17 ? 0 : t ** 2.4) <= 1;
  };
  const out_ = (a, h) => { let r = .3; while (r > 0 && !solid(c[0] + sin(a) * r, h, c[2] + cos(a) * r)) r -= .003; if (r <= 0) return 0; let lo = r, hi = r + .003; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; solid(c[0] + sin(a) * m, h, c[2] + cos(a) * m) ? lo = m : hi = m } return lo };
  /* the way from the ring down to the middle of the sole, for each direction round the ankle, measured along it */
  const NA_ = 180, NH = 70, ways = [];
  for (let k = 0; k < NA_; k++) {
    const a = -PI + k / NA_ * TAU, [r0, y0] = ringAt(a), w = [[r0, y0, 0]];
    const add = (r, h) => { const l = w[w.length - 1]; w.push([r, h, l[2] + hypot(r - l[0], h - l[1])]) };
    for (let j = 1; j <= NH; j++) { const h = y0 * (1 - j / NH), sh = r0 * lerp(.9, 1, smooth(.05, y0, h)), f = out_(a, max(h, .0001)), m = clamp(.5 + .5 * (f - sh) / .014), top = smooth(y0, y0 - .012, h); add(lerp(r0, lerp(sh, f, m) + .014 * m * (1 - m), top) - (h < .004 ? .002 : 0), h) }
    for (let j = 1; j <= 12; j++) add(w[NH][0] * (1 - j / 12), 0);
    ways.push(w);
  }
  const way = (k, s) => { const w = ways[k], L = s * w[w.length - 1][2]; let j = 1; while (j < w.length - 1 && w[j][2] < L) j++; const t = clamp((L - w[j - 1][2]) / (w[j][2] - w[j - 1][2] || 1)); return [lerp(w[j - 1][0], w[j][0], t), lerp(w[j - 1][1], w[j][1], t)] };
  /* columns: closer together where the sole's outline is long (the toe), so they come down evenly spread */
  const cum = [0]; for (let k = 0; k < NA_; k++) { const p = ways[k][NH], q = ways[(k + 1) % NA_][NH], d = TAU / NA_, l = hypot(p[0] - q[0], d * (p[0] + q[0]) / 2); cum.push(cum[k] + l + .3 * d * .06) }
  const cols = []; for (let n = 0; n < NC; n++) { const L = n / NC * cum[NA_]; let k = 0; while (k < NA_ - 1 && cum[k + 1] < L) k++; cols.push(k + (L - cum[k]) / (cum[k + 1] - cum[k])) }
  boots.push({C, inC, c, an, ways, cols, NH, ringA: i => { const p = pt(i); return atan2(p[0] - c[0], p[2] - c[2]) }, NA_});
}
const lods = [], newIdx = [];
for (const [o, n] of H.lods) { const T = []; for (let t = o; t < o + n; t += 3) if (!boots.some(b => b.inC[idx[t]] || b.inC[idx[t + 1]] || b.inC[idx[t + 2]])) T.push(idx[t], idx[t + 1], idx[t + 2]); lods.push(T) }
for (const b of boots) {
  const {ways, cols, NH, c, an, C, NA_} = b, along = (w, L) => { let j = 1; while (j < w.length - 1 && w[j][2] < L) j++; const t = clamp((L - w[j - 1][2]) / (w[j][2] - w[j - 1][2] || 1)); return [lerp(w[j - 1][0], w[j][0], t), lerp(w[j - 1][1], w[j][1], t)] };
  /* rows: down to the sole's edge evenly, then the edge once more a little way in, and the middle */
  const at = (row, col) => {
    const q = cols[col], k = floor(q), t = q - k, a = -PI + q / NA_ * TAU, P2 = [ways[k], ways[(k + 1) % NA_]].map(w => { const L = w[NH][2]; return row < NR - 1 ? along(w, L * (row + 1) / (NR - 1)) : [w[NH][0] - .007, 0] });
    const r = lerp(P2[0][0], P2[1][0], t); return [c[0] + sin(a) * r, lerp(P2[0][1], P2[1][1], t), c[2] + cos(a) * r];
  };
  const mean = m => { const R_ = []; for (const i of C) for (const j of AD[i]) if (!b.inC[j]) R_.push(j); return [0, 1, 2].map(k => R_.reduce((s, i) => s + m16[i * 15 + m * 3 + k], 0) / R_.length) }, M = [0, 1, 2, 3, 4].map(mean);
  const B = an[0] > 0 ? [12, 13] : [15, 16], vid = (r, k) => C[r * NC + k % NC], mid = C[NR * NC]; if (C.length <= NR * NC) throw 'too few vertices for a boot';
  for (let n = 0; n < C.length; n++) {
    const i = C[n], p = n < NR * NC ? at(floor(n / NC), n % NC) : [c[0] + (H.joints.baL[0] * Math.sign(c[0]) - c[0]) * .3, 0, c[2] + .04], o = i * ST;
    kS[i] = 1; for (let k = 0; k < 3; k++) out[i * 3 + k] = p[k]; f32[i * 11 + 1] = p[1];
    /* a woman's foot is a little smaller; for the rest every body wears the same boot */
    const d = smooth(.115, .05, p[1]); for (let m = 0; m < 5; m++) for (let k = 0; k < 3; k++) m16[i * 15 + m * 3 + k] = round(M[m][k] - (m == 0 && k != 1 ? (p[k] - an[k]) * .06 * d * 1e4 : 0));
    /* the shin carries the top, the foot the rest */
    const w = round(.62 * smooth(.055, .125, p[1]) * 255); u8.set([255 - w, w, 0, 0, B[1], B[0], 0, 0], o + 20);
    /* leather all over: no ear, lip or nail, the boot's field by height */
    u8[o + 15] = 124; u8[o + 17] = u8[o + 18] = 0; u8[o + 19] = p[1] < .003 ? 190 : 245; i8[o + 30] = clamp(round((H.land.boot - p[1]) / .002), -127, 127); u8.fill(0, o + 36, o + 41);
  }
  lods.forEach((T, l) => {
    const st = [1, 2, 4, 4][l], rows = []; for (let r = 0; r < NR - 2; r += st) rows.push(r); rows.push(NR - 2, NR - 1);
    const cs = []; for (let k = 0; k < NC; k += st) cs.push(k);
    /* the hole left in this level's mesh, in order */
    const E = new Map(), [o, n] = H.lods[l]; for (let t = o; t < o + n; t += 3) { const v = [idx[t], idx[t + 1], idx[t + 2]]; if (v.some(i => b.inC[i])) for (let k = 0; k < 3; k++) { const x = v[k], y = v[(k + 1) % 3]; if (!b.inC[x] && !b.inC[y]) E.set(x, y) } }
    const loop = [...E.keys()].sort((x, y) => b.ringA(x) - b.ringA(y)), q = loop.length, m = cs.length, ang = k => -PI + cols[cs[k % m]] / NA_ * TAU + (k >= m ? TAU : 0), la = k => b.ringA(loop[k % q]) + (k >= q ? TAU : 0);
    /* sewn to the first row: whichever side is behind steps on (upward columns run the same way round on both) */
    let i = 0, j = 0; const tri = (x, y, z) => T.push(x, y, z);
    while (i < q || j < m) { const x = loop[i % q], y = vid(rows[0], cs[j % m]); if (j >= m || i < q && la(i + 1) + la(i) < ang(j + 1) + ang(j)) { tri(x, y, loop[(i + 1) % q]); i++ } else { tri(x, y, vid(rows[0], cs[(j + 1) % m])); j++ } }
    for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < m; k++) { const a = vid(rows[r], cs[k]), e = vid(rows[r], cs[(k + 1) % m]), f = vid(rows[r + 1], cs[k]), g = vid(rows[r + 1], cs[(k + 1) % m]); tri(a, f, e); tri(e, f, g) }
    for (let k = 0; k < m; k++) tri(vid(rows[rows.length - 1], cs[k]), mid, vid(rows[rows.length - 1], cs[(k + 1) % m]));
  });
}
{ let o = 0; H.lods = lods.map(T => { const r = [o, T.length]; o += T.length; for (const v of T) newIdx.push(v); return r }) }
const boot_ = new Uint8Array(nv); for (const b of boots) for (const i of b.C) boot_[i] = 1;
const idx2 = Uint16Array.from(newIdx), tris2 = idx2.subarray(0, H.lods[0][1]);
/* ---- normals of the new shape; the baked shading evened out (no dark lines where creases were) ---- */
const NN = new Float32Array(nv * 3);
for (let t = 0; t < tris2.length; t += 3) {
  const [a, b, c] = [tris2[t] * 3, tris2[t + 1] * 3, tris2[t + 2] * 3], u = [0, 1, 2].map(k => out[b + k] - out[a + k]), v = [0, 1, 2].map(k => out[c + k] - out[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (const o of [a, b, c]) for (let k = 0; k < 3; k++) NN[o + k] += n[k];
}
for (const [off, sc] of [[15, 127], [19, 255]]) {
  let A = new Float32Array(nv); for (let i = 0; i < nv; i++) A[i] = u8[i * ST + off] / sc;
  for (let it = 0; it < 60; it++) { const B = Float32Array.from(A); for (let i = 0; i < nv; i++) { if (!kS[i] || boot_[i]) continue; let s = 0; for (const j of AD[i]) s += A[j]; if (AD[i].length) B[i] = lerp(A[i], s / AD[i].length, .7 * kS[i]) } A = B }
  /* the seat and the front of the body are open to the light; only the inside of the thighs and the armpits stay darker */
  for (let i = 0; i < nv; i++) if (kS[i] && !boot_[i]) { const lo = max(kT[i], .0) * .86; u8[i * ST + off] = round(clamp(max(A[i], lerp(A[i], lo, kS[i]))) * sc) }
}
/* ---- the seat moves as one piece of cloth. The base mesh hangs each buttock on its own thigh and the middle on the
   pelvis, so a stride or a crouch opened a crease between them, however smooth the shape at rest. From the waist down
   to the crotch every point is carried by how high it is (the pelvis above, the thighs below) and by how far to a side
   (from one thigh to the other over the whole width of the seat), and by nothing else; below the crotch the two sides
   part over the length of a hand. The shirt's tail is cut level round the hips, over the seat. ---- */
const TAIL = .872;                     // the shirt's hem
for (let i = 0; i < nv; i++) {
  const x = out[i * 3], y = f32[i * 11 + 1], o = i * ST; if (!body[i] || arm[i] > .3 || y > 1.09 || y < .54) continue;
  const W = new Float32Array(18); for (let k = 0; k < 4; k++) W[part(u8[o + 24 + k])] += u8[o + 20 + k] / 255;
  const lw = 1 - smooth(.75, 1.06, y), side = smooth(-1, 1, x / lerp(.012, .135, smooth(.7, .845, y)));
  let up = 0; for (let b = 0; b < 11; b++) up += W[b];
  const N_ = new Float32Array(18), k = smooth(.54, .7, y);
  for (let b = 0; b < 11; b++) N_[b] = up > .02 ? W[b] / up * (1 - lw) : b == 0 ? 1 - lw : 0;
  N_[11] = lw * side; N_[14] = lw * (1 - side);
  const R = [...N_].map((v, b) => [lerp(W[b], v, k), b]).sort((a, b) => b[0] - a[0]).slice(0, 4), t = R.reduce((s, r) => s + r[0], 0);
  let left = 255; for (let j = 3; j >= 0; j--) { const w = j ? round(R[j][0] / t * 255) : left; left -= w; u8[o + 20 + j] = w; u8[o + 24 + j] = w || !j ? R[j][1] : 0 }
  if (y < 1.05) { i8[o + 28] = clamp(round((y - TAIL) / .002), -127, 127); if (y > .7) i8[o + 29] = 127 }
}
/* where the seat goes over into the legs, and between them, the light must find nothing to draw: the normals there are
   evened out over a hand's breadth, so trousers show no dark hollow in the middle and no arch under either side of the seat */
{
  const g = new Float32Array(nv), L = []; for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .1 && !boot_[i] && AD[i].length) { const y = f32[i * 11 + 1], x = abs(out[i * 3]); g[i] = .85 * smooth(.68, .76, y) * (1 - smooth(.86, .96, y)) * (1 - .6 * smooth(.09, .17, x)); if (g[i] > .001) L.push(i) }
  for (let i = 0; i < nv; i++) { const l = hypot(NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) NN[i * 3 + k] /= l }
  for (let it = 0; it < 40; it++) { const B = Float32Array.from(NN); for (const i of L) { let q = [0, 0, 0]; for (const j of AD[i]) for (let k = 0; k < 3; k++) q[k] += B[j * 3 + k]; q = q.map((v, k) => lerp(B[i * 3 + k], v / AD[i].length, g[i])); const l = hypot(...q) || 1; for (let k = 0; k < 3; k++) NN[i * 3 + k] = q[k] / l } }
}
let moved = 0;
for (let i = 0; i < nv; i++) {
  if (!(kS[i] || kT[i] || kL[i])) continue;
  const l = hypot(NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) i8[i * ST + 12 + k] = round(NN[i * 3 + k] / l * 127);
  moved = max(moved, hypot(out[i * 3] - base[i * 3], out[i * 3 + 2] - base[i * 3 + 2])); f32[i * 11] = out[i * 3]; f32[i * 11 + 2] = out[i * 3 + 2];
}
/* ---- written back: same layout, the header says it is done (and that the woman's skeleton shift is out) ---- */
H.modest = 1; H.femFixed = 1;
let hb = Buffer.from(JSON.stringify(H)); while (hb.length % 4) hb = Buffer.concat([hb, Buffer.from(' ')]);
const len = Buffer.alloc(4); len.writeUInt32LE(hb.length);
writeFileSync(dst, Buffer.concat([Buffer.from('GWH1'), len, hb, Buffer.from(u8.buffer), Buffer.from(mor.buffer), Buffer.from(idx2.buffer)]));
console.log('wrote', dst, '- moved up to', (moved * 1000).toFixed(0), 'mm');
