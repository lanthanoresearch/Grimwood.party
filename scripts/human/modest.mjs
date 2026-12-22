// The second step of the body bake (after bake_human.py): turns the torso, hips and thighs of assets/models/human.bin
// into plain draped clothes, in the data itself. The base mesh is an anatomical figure; what the game ships must not
// be (owner message 104): no nipples, navel, cleft or creases in geometry, normals or baked shading, and a modest shape.
//   - the shirt (hem to armpits) is laid on the convex outline of the body at each height, and hangs from the chest and
//     the seat instead of following them in;
//   - each trouser leg likewise, from the crotch to the knee, hanging from the seat;
//   - the chest and shoulders above are smoothed; the woman's bust is reduced to a soft, single form;
//   - every body shape (woman, heavy, thin, strong) goes through the same treatment, so no mix brings anything back;
//   - normals are made again from the new shape and the baked shading (ambient occlusion, cavities) is evened out.
// Heights never change (but for the few points between the legs), so the painted hems, collars and seams stay where they were. Running it twice is refused.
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
const HEM = .86, TOPS = 1.45;
/* how much of each treatment a vertex gets */
const kT = new Float32Array(nv), kL = new Float32Array(nv), kS = new Float32Array(nv);
for (let i = 0; i < nv; i++) {
  if (!body[i]) continue;
  const y = Y[i], fr = smooth(-.03, .05, f32[i * 11 + 2]), na = 1 - smooth(.02, .25, arm[i]), nn = neck[i] + head[i] > .3 ? 0 : 1;
  kT[i] = na * nn * smooth(HEM - .05, HEM + .02, y) * (1 - lerp(smooth(1.1, 1.4, y), smooth(1.31, 1.46, y), fr));
  kL[i] = na * (1 - smooth(HEM - .05, HEM + .02, y)) * smooth(.5, .62, y);
  /* smoothing: all of the shirt and the thighs, a little into the shoulders, never the neck above the collar */
  kS[i] = nn * smooth(.5, .6, y) * (1 - lerp(smooth(1.28, 1.38, y), smooth(1.43, 1.47, y), fr)) * (1 - smooth(.35, .7, arm[i]));
}
/* one body shape through the treatment: P in, new P out (heights kept) */
function dress(P0, ANG) {
  /* the seat stands out behind the shoulder blades by less than half of what it did: trousers and a loose shirt, not tights */
  let zb = 0; for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .2 && Y[i] > 1.2 && Y[i] < 1.38) zb = min(zb, P0[i * 3 + 2]);
  P0 = Float32Array.from(P0); zb += .012;
  for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .05) { const z = P0[i * 3 + 2], k = smooth(.6, .8, Y[i]) * (1 - smooth(1.02, 1.14, Y[i])); if (k && z < zb) P0[i * 3 + 2] = lerp(z, zb + (z - zb) * .4, k) }
  const P = Float32Array.from(P0), torso = outline(P0, i => body[i] && arm[i] < .2 && head[i] + neck[i] < .5, a => cos(a) < 0 ? lerp(.3, .12, smooth(.3, .8, -cos(a))) : lerp(.3, .2, cos(a)), TOPS);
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
for (let i = 0; i < nv; i++) if (body[i] && arm[i] < .1) { const k = smooth(.62, .8, Y[i]) * (1 - smooth(1.0, 1.1, Y[i])) * smooth(.0, -.06, base[i * 3 + 2]); if (k > 0 && m16[i * 15 + 2] < 0) m16[i * 15 + 2] = round(m16[i * 15 + 2] * (1 - .6 * k)) }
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
  const Z = []; for (let i = 0; i < nv; i++) if (body[i] && AD[i].length && abs(out[i * 3]) < .034 && Y[i] > .8525 && Y[i] < .894 && out[i * 3 + 2] > -.1 && out[i * 3 + 2] < .078) Z.push(i);
  const taut = (V, st, o) => { const W = Float64Array.from(V); for (let it = 0; it < 1500; it++) for (const i of Z) for (let k = 0; k < 3; k++) { let s = 0; for (const j of AD[i]) s += W[j * st + o + k]; W[i * st + o + k] = s / AD[i].length } return W };
  out.set(taut(out, 3, 0)); for (let m = 0; m < 5; m++) { const W = taut(m16, 15, m * 3); for (const i of Z) for (let k = 0; k < 3; k++) m16[i * 15 + m * 3 + k] = round(W[i * 15 + m * 3 + k]) }
  for (const i of Z) f32[i * 11 + 1] = out[i * 3 + 1];
  console.log('drawn taut between the legs:', Z.length, 'points');
}
/* ---- normals of the new shape; the baked shading evened out (no dark lines where creases were) ---- */
const NN = new Float32Array(nv * 3);
for (let t = 0; t < tris.length; t += 3) {
  const [a, b, c] = [tris[t] * 3, tris[t + 1] * 3, tris[t + 2] * 3], u = [0, 1, 2].map(k => out[b + k] - out[a + k]), v = [0, 1, 2].map(k => out[c + k] - out[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (const o of [a, b, c]) for (let k = 0; k < 3; k++) NN[o + k] += n[k];
}
for (const [off, sc] of [[15, 127], [19, 255]]) {
  let A = new Float32Array(nv); for (let i = 0; i < nv; i++) A[i] = u8[i * ST + off] / sc;
  for (let it = 0; it < 60; it++) { const B = Float32Array.from(A); for (let i = 0; i < nv; i++) { if (!kS[i]) continue; let s = 0; for (const j of AD[i]) s += A[j]; if (AD[i].length) B[i] = lerp(A[i], s / AD[i].length, .7 * kS[i]) } A = B }
  /* the seat and the front of the body are open to the light; only the inside of the thighs and the armpits stay darker */
  for (let i = 0; i < nv; i++) if (kS[i]) { const lo = max(kT[i], .0) * .86; u8[i * ST + off] = round(clamp(max(A[i], lerp(A[i], lo, kS[i]))) * sc) }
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
writeFileSync(dst, Buffer.concat([Buffer.from('GWH1'), len, hb, Buffer.from(u8.buffer), Buffer.from(mor.buffer), Buffer.from(idx.buffer)]));
console.log('wrote', dst, '- moved up to', (moved * 1000).toFixed(0), 'mm');
