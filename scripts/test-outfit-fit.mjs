// Clothes never let skin through, and there is no nudity (owner message 104, docs/work/gear.md last section).
// Runs in Node (lib-node-game: the whole game, no browser); pictures are made by a small software renderer
// (lib-body-raster) that does what the vertex shader does: shapes, the tuck under cloth, bones, the depth offset.
//
// Part 1, clothes: for every garment, mix and hat or mask, on every kind of body, through a set of the game's own
// frames (standing, walking, running, crouching, crawling, holding a light, aiming, swimming, in the creature's hands,
// knocked down, dead) and seen from all round, above and below, a pixel fails when
//   - a covered part of the body is seen in front of the outside of the cloth it is under, or, deeply covered, with no
//     cloth behind it at all (close-fitting cloth: a skirt or a cape rides up as the limbs bend, and shows more of them); and going straight out from the body there meets no cloth that belongs over it. (With
//     cloth over it, it is only being looked at through an opening: up a sleeve, in at a slit or a neckline.) Parts
//     that face an opening even when standing still (the insides of the thighs over a coat's hem), with no cloth close
//     beneath them, are not held to that; or
//   - bare skin of the head shows with a hat, mask or hood close round it on all sides, and it is not at one of the
//     holes cut for the eyes or the face (whatever the garment itself claims to cover; masks: in front of the ears); or
//   - a piece of the body that was left out because it is covered would have been in sight: a hole is being looked into; or
//   - the clothes under the scarf come up through it: cloth just in front of the scarf with the scarf round it. (Along
//     the line where a roll rests on a shoulder it sinks in a little, as soft things do.)
// Part 2, the body: every triangle between the neck and the middle of the thigh, at every level of detail, is drawn as
// cloth (the shirt, the trousers, or the underclothes that belong to the body), never as skin; and the shape under them
// is plain: no small bumps, no hollows, no cleft, in any mix of the body shapes, nor dark lines baked into its shading.
//   and the clothes, whichever they are, bridge the hips: no crease at the seat, no crotch, measured on what is drawn (seatOf).
// On its own (as the release gate runs it) it does part 2 and a short round of part 1: every garment once, on bodies in
// turn, in the hardest poses. full: every garment, mix, hat and mask on every body in every pose (hours of one core). spread: the same
// looks and bodies, each in its own eighth of the poses and half of the views, a little coarser: all of it is met, in
// about half an hour of one core.
// Usage: node scripts/test-outfit-fit.mjs [seat|full|spread|spread=1..7 (other poses and views)] [only=poncho,...] [body=man,...] [part=1|2] [pose=stand,...] [lod] [shots=dir] [verbose] [why]
// poses=dir keeps the captured poses there for the next run (they take the longest; delete them when the rig changes)
import {existsSync, mkdirSync} from 'node:fs';
import {bootNode} from './lib-node-game.mjs';
import {skin, camera, frame, draw, png, hangOf, groundUnder} from './lib-body-raster.mjs';
import {SHORT_POSES, POSES_JS, LOOK_JS, BODIES, apOf, morphW, posesOf} from './lib-cloth.mjs';
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const only = arg('only').split(',').filter(Boolean), bodyOnly = arg('body').split(',').filter(Boolean), part = arg('part'), verbose = process.argv.includes('verbose'), shots = arg('shots'), poseOnly = arg('pose').split(',').filter(Boolean), why = process.argv.includes('why');
/* the short round: [look, body] pairs, and the poses that asked the most of the clothes */
const spread = process.argv.some(a => /^spread(=|$)/.test(a)), shift = +arg('spread') || 0;
const short = !process.argv.includes('full') && !process.argv.includes('seat') && !spread && !only.length && !bodyOnly.length && !poseOnly.length;
const SHORT = {man: ['poncho+scarf', 'hat5'], woman: ['shell+scarf', 'coat'], heavyman: ['plain', 'cloak', 'face9', 'giant'], heavywoman: ['coat+scarf', 'ghillie-hood', 'balaclava+goggles'], tallheavyman: ['poncho', 'vest', 'gasmask+goggles'], shortheavywoman: ['hunting', 'scarf', 'face3'],
  thinman: ['coat', 'hat2'], thinwoman: ['plain', 'cloak', 'sack+giant'], tallthinwoman: ['poncho', 'vest+scarf'], shortthinman: ['hunting+scarf', 'face2']};
/* seat: only the measuring of the hips, every garment on every body in every pose of SEAT (a few minutes) */
const seatOnly = process.argv.includes('seat');
if (short) poseOnly.push(...SHORT_POSES);
if (shots) mkdirSync(shots, {recursive: true});
/* (with every pose kept from before, only people and clothes are needed: no world, no night) */
const kept = arg('poses') && BODIES.every(([n]) => (bodyOnly.length ? !bodyOnly.includes(n) : short && !SHORT[n]) || existsSync(`${arg('poses')}/${n}.json`));
const g = await bootNode(kept ? {bare: true} : {role: 'h', seed: 7});
await g.E(`window.__FIT=1;0`);
let fails = 0;
/* a garment that is asked for must be there: a test of somebody who is not wearing it says ok to anything */
const worn = (ln, A, L) => { if ((A.ol || A.sc) && !(L.o && L.o.idx.length > 300)) { console.log(`  FAIL ${ln}: nobody is wearing it`); fails++; return false } return true };
const FEW = 10;   // what lies beneath showing through cloth fails at one pixel; a seam between two layers, an edge or a gap at up to this many (all twelve views of one pose together, about a square centimetre, in a body bent double) is written out only

if (!kept) await g.E(POSES_JS);

/* a look: its meshes and its cut body, built exactly as the game builds them; lod: which level of the body */
await g.E(LOOK_JS);
const HU = await g.E(`({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,idx:HUM.cpu.idx,lods:HUM.lods,T:COV_T,B:COV_B,F:HUMF,NECK:HUMNECK,SPLIT:HUMSPLIT,BN})`);
const HG = await g.E('({H:HANG,J:HJ,hand:[handEnd("L"),handEnd("R")],thumb:[thumbEnd("L"),thumbEnd("R")]})'), nv = HU.n, bf = new Float32Array(HU.u8.buffer, HU.u8.byteOffset, nv * 11), bi = new Int8Array(HU.u8.buffer, HU.u8.byteOffset, nv * 44);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
/* what the shader moves outward for hair and face coverings (charVS), and in for the tuck */
function moved(L) {
  const T = new Float32Array(nv), [h0, h1, h2] = L.hair, U = HU.F;
  for (let i = 0; i < nv; i++) {
    const o = i * 44, a = (c) => bi[o + c] * U, u = c => HU.u8[o + c] / 255;
    let d = h0 * sm(-.003, .012, a(31)) + h1 * sm(-.002, .008, a(32)) * (1 - u(36)) + h2 * u(38);
    d += L.cover[0] * .0045 * sm(-.004, .004, a(34)) + L.cover[1] * .0028 * (bf[i * 11 + 1] >= HU.NECK ? 1 : 0) * sm(0, -.006, a(35));
    T[i] = (L.c ? L.c.V[i * 4] / 255 * HU.T : 0) - d;
  }
  return T;
}
/* a body torn in two: each half on its own bones, as the vertex shader does it (uTorn), and what would span the tear not
   drawn (there the game draws the inside of the body, so what is left out is not missed) */
const tornC = new Map();
function tornBones(u8) {
  let r = tornC.get(u8); if (r) return r; r = Uint8Array.from(u8); const f = new Float32Array(r.buffer);
  for (let i = 0; i < r.length / 44; i++) for (let k = 0; k < 4; k++) { const b = r[i * 44 + 24 + k]; if (f[i * 11 + 1] < HU.SPLIT) { if (b == 1 || b == 2) r[i * 44 + 24 + k] = 0 } else if (b == 0) r[i * 44 + 24 + k] = 1 }
  tornC.set(u8, r); return r;
}
const halves = (ix, u8) => { const f = new Float32Array(u8.buffer, u8.byteOffset, u8.length >> 2), r = ix.slice(); for (let t = 0; t < ix.length; t += 3) { const y = [0, 1, 2].map(k => f[ix[t + k] * 11 + 1]); if (Math.min(...y) < HU.SPLIT + .05 && Math.max(...y) > HU.SPLIT - .05) for (let k = 0; k < 3; k++) r[t + k] = ix[t]; } return r };
const DIRS = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + .2, p = [-.15, .35, -.15, -.5][k % 4]; DIRS.push([Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)]) }
DIRS.push([.05, -.998, .02], [.3, .9, .2], [-.4, -.8, .4], [-.3, .75, -.55]);
for (const d of DIRS) { const l = Math.hypot(...d); for (let k = 0; k < 3; k++) d[k] /= l }
const W = spread ? 460 : 640, PX = spread ? 195 : 270, NONE = null, RING = Math.round(PX * .026);

/* does a line going out from point p along n (or leaning 25 degrees to a side) meet the mesh within far metres? Only cloth
   that hangs within own metres of the same place on the body counts (rest: that place; R0: the mesh at rest) */
function clothOver(p, n, rest, m, far, own) {
  if (!m) return false; const [P, X, R0] = m, l = Math.hypot(...n) || 1; n = n.map(c => c / l);
  const a = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dt = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  let s = cr(n, a); const sl = Math.hypot(...s); s = s.map(c => c / sl); const t = cr(n, s), R = [n, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => n.map((c, k) => c * .906 + (s[k] * x + t[k] * y) * .423))];
  for (let i = 0; i < X.length; i += 3) {
    const A = X[i] * 3, B = X[i + 1] * 3, C = X[i + 2] * 3, q = [P[A] - p[0], P[A + 1] - p[1], P[A + 2] - p[2]]; if (dt(q, q) > (far + .1) ** 2) continue;
    { const a = X[i] * 11, d = [R0[a] - rest[0], R0[a + 1] - rest[1], R0[a + 2] - rest[2]]; if (dt(d, d) > own * own) continue }
    const e = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], f = [P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]], T = [-q[0], -q[1], -q[2]], Q = cr(T, e);
    for (const d of R) { const h = cr(d, f), det = dt(e, h); if (Math.abs(det) < 1e-12) continue; const u = dt(T, h) / det, v = dt(d, Q) / det, w = dt(f, Q) / det; if (u >= 0 && v >= 0 && u + v <= 1 && w > -.002 && w < far) return true }
  }
  return false;
}
/* does body triangle t face an opening when standing still: no cloth straight out from it, nor just under it? */
function faces(L, bix, t) { const w = [1 / 3, 1 / 3, 1 / 3]; return !overAt(L, L.still, bix, t, w) && !overAt(L, L.still, bix, t, w, -1) }
function overAt(L, S, bix, t, w, dir = 1, far = .28) {
  const v = [bix[t], bix[t + 1], bix[t + 2]], at = (a, st) => [0, 1, 2].map(k => v.reduce((s, i, n) => s + a[i * st + k] * w[n], 0)), p = at(S.b.P, 3), n = at(S.b.N, 3).map(c => c * dir), r = at(bf, 11);
  return clothOver(p, n, r, S.o && [S.o.P, L.o.idx, L.of], dir > 0 ? far : .08, L.tent ? .4 : .2) || clothOver(p, n, r, S.k && [S.k.P, L.k.idx, L.kf], .06, .08);
}
/* No crease at the seat, no shape of the crotch (owner message 104: cloth bridges from hip to hip in any garment, body and
   pose). What is drawn there, whatever it is (shirt, trousers, coat), is measured in the frame of the hips, looking at them
   from straight behind, from behind and below, and from in front: along each line across, how far does the surface dip in
   under a straight edge twice REACH long? A stride slants the seat, which may be up to DIP; the cleft of the body as it was
   before this test was 20 to 55 mm. Down to just above where the legs part (the trousers' crotch); arms and hands in the way
   are left out. */
const SEAT = /^(stand|walk23|run11|run23|crouch|crouchwalk15|crawl19|torch|prone)$/, SEATV = [['behind', [0, 0, 1], .885], ['behind and below', [0, .5, .866], .885], ['in front', [0, 0, -1], .9]], REACH = .055, DIP = .018, STEP = .012, EDGE = 7;
let seatN = 0, seatBad = 0, seatWorst = [0, ''];
/* an arm, or something from below the knees? */
const armOf = (u8, v) => { let w = 0; for (let j = 0; j < 4; j++) { const b = u8[v * 44 + 24 + j]; if (b >= 5 && b <= 10 || b >= 18 || b == 12 || b == 13 || b == 15 || b == 16) w += u8[v * 44 + 20 + j] } return w > 100 };
function seatOf(L, ps, S, ln, bn) {
  const B = ps.B, k = Math.hypot(B[0], B[1], B[2]), dir = d => [0, 1, 2].map(c => (B[c] * d[0] + B[4 + c] * d[1] + B[8 + c] * d[2]) / k), at = q => [0, 1, 2].map(c => B[c] * q[0] + B[4 + c] * q[1] + B[8 + c] * q[2] + B[12 + c]);
  const bix = (L.c ? L.c.ix : HU.idx).subarray((L.c ? L.lods : HU.lods)[0][0], (L.c ? L.lods : HU.lods)[0][0] + (L.c ? L.lods : HU.lods)[0][1]);
  for (const [vn, d, y0] of SEATV) {
    if (d[2] < 0 && !/stand|torch/.test(ps.n)) continue;   // in front, a thigh swung forward is a thigh
    const w = 150, h = 130, px = 500, D = dir(d), R = dir([-Math.sign(d[2]), 0, 0]), U = [R[1] * D[2] - R[2] * D[1], R[2] * D[0] - R[0] * D[2], R[0] * D[1] - R[1] * D[0]], C = {D, C: at([0, .94, 0]), R, U, w, h, px}, F = frame(w, h);
    draw(F, C, S.b.P, bix, 0, {bias: L.bias, keep: (f, t) => f && !armOf(HU.u8, bix[t])}); if (S.o) draw(F, C, S.o.P, L.o.idx, 1, {keep: (f, t) => !armOf(L.o.u8, L.o.idx[t]) && L.o.u8[L.o.idx[t] * 44 + 16] != 17});
    let worst = 0, wy = 0, wx = 0;
    /* rows of pixels, from the waist down to the crotch. Each layer by itself (a poncho's edge on the shirt is a step, not
       a dip), and only what is on this side of the hips, by its place in their own frame (not a skirt seen through the legs) */
    const lo = (P, o) => (B[o] * (P[0] - B[12]) + B[o + 1] * (P[1] - B[13]) + B[o + 2] * (P[2] - B[14])) / k / k;
    for (let y = 0; y < h; y++) for (const id of S.o ? [0, 1] : [0]) {
      const X = []; let my = 0; for (let x = 0; x < w; x++) {
        const q = y * w + x; if (F.id[q] != id || Math.abs(x - w / 2) > .115 * px * k) continue;
        const u = q - EDGE * w, v = q + EDGE * w; if (u < 0 || v >= w * h || F.id[u] != id || F.id[v] != id || Math.abs(F.z[u] - F.z[v]) > (id ? .05 : .12)) continue;   // not the hem, nor what is seen up under it
        const z = F.z[q] - (id ? 0 : L.bias[bix[F.tri[q]]] * F.u[q] + L.bias[bix[F.tri[q] + 1]] * F.v[q] + L.bias[bix[F.tri[q] + 2]] * (1 - F.u[q] - F.v[q])), P = [0, 1, 2].map(c => C.C[c] + D[c] * z - U[c] * (y - h / 2) / px + R[c] * (x - w / 2) / px), hy = lo(P, 4);
        if (hy < y0 || hy > 1.02 || lo(P, 8) * d[2] > .02) continue; X.push([x, z]); my += hy }
      if (X.length < 40 || X[0][0] - w / 2 > -.05 * px || X[X.length - 1][0] - w / 2 < .05 * px) continue;
      my /= X.length;
      /* the straight edge, REACH long each way: how far below it is the cloth in its middle? */
      const Z = new Float32Array(w).fill(NaN); for (const [x, z] of X) Z[x] = z;
      const J = new Int16Array(w); for (let x = 1; x < w; x++) J[x] = J[x - 1] + !(Math.abs(Z[x] - Z[x - 1]) < STEP);   // where one piece ends in front of another
      const r = Math.round(REACH * px); for (const [x, z] of X) for (let e = r; e > r * .55; e -= 3) { if (J[x + e] != J[x - e]) continue; const dip = z - (Z[x - e] + Z[x + e]) / 2; if (dip > worst) { worst = dip; wy = my; wx = (x - w / 2) / px } }
    }
    seatN++; if (worst > seatWorst[0]) seatWorst = [worst, `${ln}, ${bn}, ${ps.n}, ${vn}`];
    if (worst > DIP * k) { seatBad++; if (verbose || seatBad < 12) console.log(`  FAIL seat: ${ln}, ${bn}, ${ps.n}, from ${vn}: a dip of ${(worst * 1000).toFixed(1)} mm, ${wy.toFixed(2)} m up, ${(wx * 100).toFixed(0)} cm to the side`) }
  }
}
/* one look in one pose: the failing pixels over all views */
function judge(L, l, S, save, turn = 0) {
  if (S.torn) { S = {...S, torn: 0}; const M = {...L, inner: null, o: L.o && {...L.o, idx: halves(L.o.idx, L.o.u8)}, k: L.k && {...L.k, idx: halves(L.k.idx, L.k.u8)}}; M.bix = halves((L.c ? L.c.ix : HU.idx).subarray((L.c ? L.lods : HU.lods)[l][0], (L.c ? L.lods : HU.lods)[l][0] + (L.c ? L.lods : HU.lods)[l][1]), HU.u8); return judge(M, l, S, save, turn) }
  const {b, o, k} = S, [i0, ni] = L.c ? L.lods[l] : HU.lods[l], bix = L.bix || (L.c ? L.c.ix : HU.idx).subarray(i0, i0 + ni), bad = {skin: 0, edge: 0, layer: 0, hole: 0, gap: 0}; let worst = 0, at = NONE;
  const back = i => L.c ? L.c.V[i * 4 + 1] / 255 : 0, tk = i => L.c ? L.c.V[i * 4] / 255 * HU.T : 0;
  const mid = [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let i = a; i < b.P.length; i += 3) { lo = Math.min(lo, b.P[i]); hi = Math.max(hi, b.P[i]) } return (lo + hi) / 2 });
  const gone = L.c && L.inner && L.inner[l] && L.inner[l][1] ? L.c.ix.subarray(L.inner[l][0], L.inner[l][0] + L.inner[l][1]) : null, faceIn = i => HU.u8[i * 44 + 16] != 0;
  for (const D of DIRS) {
    if (spread && (DIRS.indexOf(D) + turn) % 2) continue;
    const C = camera(D, mid, W, W, PX), F = frame(W, W);
    draw(F, C, b.P, bix, 0, {bias: L.bias}); if (o) draw(F, C, o.P, L.o.idx, 1, {bias: L.obias}); if (k) draw(F, C, k.P, L.k.idx, 2);
    /* pixels to look into: a covered bit of the body, or cloth that lies under the scarf */
    const Q = new Map(), G_ = new Map();
    for (let q = 0; q < W * W; q++) {
      if (F.id[q] == 0) { const t = F.tri[q], [x, y, z] = [bix[t], bix[t + 1], bix[t + 2]], bk = Math.min(back(x), back(y), back(z)); if (bk > .3) Q.set(q, {i: x, t, d: F.z[q] - bk * HU.B, deep: Math.min(tk(x), tk(y), tk(z)) >= (L.head[x] > .5 ? .0095 : .0145) && !(L.kind && L.kind[x] > 1), front: F.fr[q], nf: 9, nb: 9, v: 0, y: bf[x * 11 + 1]}) }
      else if (F.id[q] == 1 && L.scarf) { const t = F.tri[q], x = L.o.idx[t], m = L.o.u8[x * 44 + 16]; if (m != 22 && m != 23 && F.fr[q]) Q.set(q, {i: x, d: F.z[q], cloth: 1, nf: 9, nb: 9}) }
    }
    if (gone) draw(F, C, b.P, gone, 0, {bias: L.bias, each: (q, z, front, t) => {
      if (!front || z > F.z[q] - .002 || F.id[q] == 3) return;
      /* in front of the outside of the cloth over it: that is what it was left out for */
      const id = F.id[q], m = id == 1 ? L.o : id == 2 ? L.k : null; if (m && F.fr[q] && z > F.z[q] - .12) return;
      if (m && F.fr[q] && !L.out1(m, F.tri[q])) return; if (faceIn(gone[t])) return;
      if (!G_.has(q)) G_.set(q, [gone[t], t]);
    }});
    if (!Q.size && !L.hole && !G_.size) continue;
    const near = (m, P, id) => draw(F, C, P, m.idx, id, {each: (q, z, front, t) => {
      const e = Q.get(q); if (!e) return; const d = z - e.d; if (d < -.004) return;
      const v = m.idx[t]; if (e.cloth && (m.u8[v * 44 + 16] < 22 || m.u8[v * 44 + 16] > 23)) return;
      /* the garment's outside is made of its covering surfaces (o.cv); its lining and rolled edges are its inside */
      if (front && (!m.out || m.out[v] || m.out[m.idx[t + 1]] || m.out[m.idx[t + 2]])) { if (d < e.nf) { e.nf = d; e.v = v; e.id = id } } else if (d < e.nb) e.nb = d;
    }});
    if (o) near(L.o, o.P, 1); if (k) near(L.k, k.P, 2);
    const hit = [], seen = new Map();
    /* the scarf on both sides of a bit of cloth, in at least two directions, within 3 cm */
    const isSc = q => F.id[q] == 1 && [22, 23].includes(L.o.u8[L.o.idx[F.tri[q]] * 44 + 16]), look = (q, d) => { for (let k = 1; k <= 8; k++) if (isSc(q + d * k)) return true; return false };
    const ringed = q => [1, W, W + 1, W - 1].filter(d => look(q, d) && look(q, -d)).length > 1;
    /* is there cloth over the body at pixel q (body triangle t)? asked once per triangle */
    const over = (q, t) => { let r = seen.get(t); if (r == null) seen.set(t, r = overAt(L, S, bix, t, [F.u[q], F.v[q], 1 - F.u[q] - F.v[q]]) || faces(L, bix, t)); return r };
    /* (an arm comes out from under a cape in its own sleeve, whole: along the cape's edge that sleeve is no body coming through) */
    const sleeved = t => [0, 1, 2].every(n => armOf(HU.u8, bix[t + n]) && back(bix[t + n]) < .85);
    const kindOf = (q, e) => {
      const m = e.id == 2 ? L.kf : L.of, src = e.cloth ? L.of : bf;
      /* the outside of the cloth right behind it, and it is the cloth over that part (not a sleeve passing in front of a coat) */
      const same = e.nf < .09 && Math.hypot(m[e.v * 11] - src[e.i * 11], m[e.v * 11 + 1] - src[e.i * 11 + 1], m[e.v * 11 + 2] - src[e.i * 11 + 2]) < .12;
      /* (an inside seen first behind it means an opening is being looked into) */
      return same && e.nf <= e.nb ? (e.cloth ? (e.nf < .03 && ringed(q) ? 'layer' : 0) : over(q, e.t) ? 0 : L.tent && sleeved(e.t) ? 'edge' : 'skin') : !e.cloth && e.deep && e.nf > .5 && e.nb > .5 && !over(q, e.t) ? 'edge' : 0;
    };
    for (const [q, e] of Q) {
      let kind = kindOf(q, e); const m = e.id == 2 ? L.kf : L.of, src = e.cloth ? L.of : bf;
      /* cloth in the scarf: a patch of it (at the corner where a roll lies on a shoulder and hides the rest a single pixel is nothing) */
      if (kind == 'layer' && ![[1, W], [-1, W], [1, -W], [-1, -W]].some(([x, y]) => [q + x, q + y, q + x + y].every(p => Q.has(p) && kindOf(p, Q.get(p)) == 'layer'))) kind = 0;
      if (!kind) continue;
      bad[kind]++; hit.push(q);
      if (why && hit.length % 25 == 1) { const f = n => (n * 1000).toFixed(0), p3 = (a, i) => [0, 1, 2].map(k => a[i * 11 + k].toFixed(3)).join(' '); console.log(`      view ${DIRS.indexOf(D)} ${kind}: body ${p3(src, e.i)} tuck ${f(tk(e.i))} back ${f(back(e.i) * HU.B)} mm, cloth ${e.nf < 9 ? p3(m, e.v) : '-'} out ${e.nf < 9 && e.id == 1 ? L.o.out[e.v] : ''}, outside ${f(e.nf)} inside ${f(e.nb)} mm behind`) } if (e.nf < 9 && e.nf > worst || !at) { worst = Math.max(worst, e.nf < 9 ? e.nf : 0); at = [kind, ...[0, 1, 2].map(a => +src[e.i * 11 + a].toFixed(2))] }
    }
    /* (a chink thinner than two pixels, 7 mm, among folds, strips and the edges of hats is nothing to look into) */
    const wide = (M, q) => [[1, W], [-1, W], [1, -W], [-1, -W]].some(([x, y]) => M.has(q + x) && M.has(q + y) && M.has(q + x + y));
    if (L.hole && k) {
      const isK = q => F.id[q] == 2 && L.wm.includes(L.k.u8[L.k.idx[F.tri[q]] * 44 + 16]), near_ = (q, d) => { for (let n = 1; n <= RING; n++) if (isK(q + d * n)) return true; return false };
      const H_ = new Map();
      for (let q = W * 8; q < W * W - W * 8; q++) {
        if (F.id[q] || !F.fr[q]) continue; const t = F.tri[q], i = bix[t]; if (L.head[i] < .5 || L.hole[i] || L.hole[bix[t + 1]] || L.hole[bix[t + 2]] || surf(i)) continue;
        if ([1, W, W + 1, W - 1].every(d => near_(q, d) && near_(q, -d))) H_.set(q, i);
      }
      for (const [q, i] of H_) if (wide(H_, q)) { bad.hole++; hit.push(q); at = at || ['hole', ...[0, 1, 2].map(a => +bf[i * 11 + a].toFixed(3))] }
    }
    for (const [q, [i, t]] of G_) {
      /* with nothing but the far world there: a hole only if that part still has its cloth over it (without, an arm or a
         knee has pushed out past the edge of the cloth there, and being left out is what keeps it from being seen) */
      if (!wide(G_, q) || F.id[q] < 0 && !overAt(L, S, gone, t, [1 / 3, 1 / 3, 1 / 3], 1, .06)) continue;
      bad.gap++; hit.push(q); at = at || ['gap', ...[0, 1, 2].map(a => +bf[i * 11 + a].toFixed(3))] }
    if (save && hit.length) picture(`${save}-${DIRS.indexOf(D)}`, L, F, C, S, bix, hit);
  }
  return {...bad, worst: +(worst * 1000).toFixed(1), at};
}
/* a shaded picture of a frame (body tan or shirt blue, cloth green, scarf red, hats grey), failing pixels magenta */
function picture(name, L, F, C, S, bix, hit = []) {
  const rgb = new Uint8Array(W * W * 3).fill(30), Lt = [0, 1, 2].map(k => .4 * C.R[k] + .6 * C.U[k] - .7 * C.D[k]);
  for (let q = 0; q < W * W; q++) {
    if (F.id[q] < 0) continue; const id = F.id[q], M = id == 0 ? S.b : id == 1 ? S.o : S.k, ix = id == 0 ? bix : id == 1 ? L.o.idx : L.k.idx, t = F.tri[q], a = ix[t], b = ix[t + 1], c = ix[t + 2], u = F.u[q], v = F.v[q], w = 1 - u - v;
    const N = [0, 1, 2].map(k => M.N[a * 3 + k] * u + M.N[b * 3 + k] * v + M.N[c * 3 + k] * w), d = .25 + .75 * Math.max(0, (N[0] * Lt[0] + N[1] * Lt[1] + N[2] * Lt[2]) * (F.fr[q] ? 1 : -1));
    const s = id == 0 ? surf(a) : 0, m = id == 1 ? L.o.u8[a * 44 + 16] : 0, col = id == 0 ? (s == 0 ? [225, 175, 140] : s == 1 ? [90, 120, 190] : s == 2 ? [110, 95, 75] : s == 3 ? [90, 60, 40] : [150, 150, 150]) : id == 1 ? (m == 22 || m == 23 ? [190, 60, 50] : [95, 140, 80]) : [150, 150, 155];
    for (let k = 0; k < 3; k++) rgb[q * 3 + k] = col[k] * d;
  }
  for (const q of hit) { rgb[q * 3] = 255; rgb[q * 3 + 1] = 0; rgb[q * 3 + 2] = 255 }
  png(`${name}.png`, W, W, rgb);
}
/* the shader's choice of surface for a body vertex: 0 skin, 1 shirt, 2 trousers, 3 boots, 8 underclothes (charFS) */
function surf(i, n = 0) {
  const o = i * 44, fJ = bi[o + 28] * HU.F, fP = bi[o + 29] * HU.F, fB = bi[o + 30] * HU.F, y = bf[i * 11 + 1], x = Math.abs(bf[i * 11]);
  return fB + n > 0 ? 3 : fJ + n * .5 > 0 ? 1 : fP > 0 ? 2 : y < HU.NECK - .02 && y > .5 && x < .38 ? 8 : 0;
}

const OL = ['', 'poncho', 'ghillie', 'hunting', 'shell', 'coat', 'cloak', 'vest', 'giant'], looks = [];
for (let ol = 1; ol <= 8; ol++) looks.push([OL[ol], {ol, sc: 0, hat: 1}], [OL[ol] + '+scarf', {ol, sc: 1, hat: 0, beard: 2}]);
looks.push(['ghillie-hood', {ol: 2, hat: 0}], ['scarf', {sc: 1}]);
/* hats, hoods and masks (over a coat's collar where they reach it) */
for (let f = 2; f <= 9; f++) looks.push(['face' + f, {f, hat: 0, ol: f % 2 ? 5 : 0}]);
looks.push(['plain', {}]);
for (let hat = 1; hat <= 8; hat++) looks.push(['hat' + hat, {hat, f: 0, hair: 3, ol: hat == 3 ? 3 : 0}]);
/* whole-head masks now take the place of hats; goggles sit over them */
looks.push(['balaclava+goggles', {f: 4, fg: 1, ol: 4, sc: 1}], ['gasmask+goggles', {f: 3, fg: 1, ol: 1}], ['sack+giant', {f: 9, ol: 8, sc: 0}]);

if (part != '2') {
  const bodies = BODIES;
  const isHead = n => /^(face|hat)/.test(n);
  const poses = new Map(), headW = new Float32Array(nv); for (let i = 0; i < nv; i++) for (let k = 0; k < 4; k++) if ([3, 4, 17].includes(HU.u8[i * 44 + 24 + k])) headW[i] += HU.u8[i * 44 + 20 + k] / 255;
  for (const [bn, B] of bodies) {
    if (bodyOnly.length && !bodyOnly.includes(bn) || short && !SHORT[bn]) continue;
    const P = await posesOf(g, bn, B, arg('poses'), short && !arg('poses')); poses.set(bn, P);
    { const s = P.find(p => p.n == 'stand'), up = s.B[5] / Math.hypot(s.B[4], s.B[5], s.B[6]); if (up < .85) { console.log(`  FAIL ${bn}: the standing pose is not standing (${up.toFixed(2)})`); fails++ } }
    if (verbose) console.log(bn, P.map(p => p.n).join(' '));
    for (const [ln, A] of looks) {
      if (only.length && !only.includes(ln) || short && !SHORT[bn].includes(ln)) continue;
      const ap = await apOf(g, B, {hat: 0, f: 0, ol: 0, sc: 0, ...A});
      /* the fine clothes with the nearest body, and (with lod) the coarse ones with each body they are drawn on */
      for (const fine of process.argv.includes('lod') ? [1, 0] : [1]) {
        const L = await g.E(`__look(cleanAp(${JSON.stringify(ap)}),${fine})`);
        if (!worn(ln, A, L)) continue;
        L.out1 = (m, t) => !m.out || m.out[m.idx[t]] || m.out[m.idx[t + 1]] || m.out[m.idx[t + 2]]; L.head = headW; L.scarf = ap.sc; L.tent = A.ol == 1 || A.ol == 6; L.bias = new Float32Array(nv); if (L.c) for (let i = 0; i < nv; i++) L.bias[i] = L.c.V[i * 4 + 1] / 255 * HU.B;
        if (L.o) { L.o.out = new Uint8Array(L.o.u8.length / 44); for (const v of L.o.cv) L.o.out[v] = 1; L.of = new Float32Array(L.o.u8.buffer, L.o.u8.byteOffset, L.o.u8.length >> 2); L.obias = new Float32Array(L.o.u8.length / 44); for (let i = 0; i < L.obias.length; i++) { const m = L.o.u8[i * 44 + 16]; L.obias[i] = m == 22 || m == 23 ? -.032 * (1 - .9 * L.o.u8[i * 44 + 39] / 255) : 0 } }
        if (L.k) L.kf = new Float32Array(L.k.u8.buffer, L.k.u8.byteOffset, L.k.u8.length >> 2);
        const T = moved(L), mw = await morphW(g, ap);
        let tot = 0, worst = 0; const bad = [];
        const sk_ = (m, ps, t, h) => skin({...m, u8: ps.torn ? tornBones(m.u8) : m.u8, n: m.u8.length / 44}, ps.B, mw, t, h);
        const posed = ps => { const b = sk_(HU, ps, T); return {torn: ps.torn, b, o: L.o && sk_(L.o, ps, null, hangOf(HG, groundUnder(ps.n, b.P))), k: L.k && sk_(L.k, ps)} };
        L.still = posed(P.find(p => p.n == 'stand'));
        if (fine && !isHead(ln)) for (const ps of P) if (SEAT.test(ps.n) && !ps.torn) seatOf(L, ps, posed(ps), ln, bn);
        if (seatOnly) continue;
        const li = looks.findIndex(x => x[0] == ln) + bodies.findIndex(x => x[0] == bn) * 3 + shift;
        let over_ = 0;
        for (const l of fine ? [0, 2] : [1, 3]) for (const ps of P) {
          const pi = P.indexOf(ps); if (spread && (pi + li + l * 2) % 8 && !(l == 0 && /^(stand|held19)$/.test(ps.n))) continue;
          /* what the head wears moves with it: a few poses are enough; so are they for the coarser bodies */
          if (!spread && (isHead(ln) || l) && !/^(rest|stand|run11|run23|crouch|swim19|down26|dead35|held19)$/.test(ps.n)) continue;
          if (poseOnly.length && !poseOnly.includes(ps.n)) continue;
          const S = posed(ps);
          const r = judge(L, l, S, shots && `${shots}/${ln}-${bn}-${ps.n}-${l}`, pi + l / 2 + li), n = r.skin + r.edge + r.layer + r.hole + r.gap; tot += n; if (r.skin || n > FEW) over_++; worst = Math.max(worst, r.worst); if (n) bad.push(`${ps.n}/${l}: skin ${r.skin} edge ${r.edge} layer ${r.layer} hole ${r.hole} gap ${r.gap}, ${r.worst} mm at ${r.at}`);
        }
        console.log(`  ${over_ ? 'FAIL' : 'ok  '} ${(ln + ', ' + bn + (fine ? '' : ' (far)')).padEnd(34)} ${tot} pixels${tot ? `, worst ${worst} mm` : ''}`);
        if (tot) { if (over_) fails++; for (const b of verbose ? bad : bad.slice(0, 4)) console.log('         ' + b) }
      }
    }
  }
  if (seatN) { console.log(`  ${seatBad ? 'FAIL' : 'ok  '} cloth bridges from hip to hip: ${seatBad} of ${seatN} looks at the hips show a dip; the deepest ${(seatWorst[0] * 1000).toFixed(1)} mm (${seatWorst[1]})`); if (seatBad) fails++ }
}

/* a garment's cloth has its openings and no others: edges with cloth on one side only, joined into loops; a small loop
   (less than 15 cm round; a wrist is more) is a hole someone would see the body through. Loose strips are left out. */
function clothHoles(o) {
  const f = new Float32Array(o.u8.buffer, o.u8.byteOffset, o.u8.length >> 2), at = i => [0, 1, 2].map(k => f[i * 11 + k]), ids = new Map(), id = i => { const k = at(i).map(v => Math.round(v * 5e3)).join(); let r = ids.get(k); if (r == null) ids.set(k, r = ids.size); return r };
  const pt = [], up = [], root = i => { while (up[i] != i) i = up[i] = up[up[i]]; return i }, E = new Map(), count = new Map();
  for (let t = 0; t < o.idx.length; t += 3) {
    const v = [0, 1, 2].map(k => { const i = o.idx[t + k], w = id(i); pt[w] = pt[w] || at(i); if (up[w] == null) up[w] = w; return w });
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (a == b) continue; up[root(a)] = root(b); const key = a < b ? a + ',' + b : b + ',' + a; E.set(key, (E.get(key) || 0) + 1) }
  }
  for (let t = 0; t < o.idx.length; t += 3) { const r = root(id(o.idx[t])); count.set(r, (count.get(r) || 0) + 1) }
  /* the loops: open edges that share a point */
  const lp = pt.map((_, i) => i), lr = i => { while (lp[i] != i) i = lp[i] = lp[lp[i]]; return i }, open = [];
  for (const [k, n] of E) if (n == 1) { const [a, b] = k.split(',').map(Number); if (count.get(root(a)) < 40) continue; lp[lr(a)] = lr(b); open.push([a, b]) }
  const L = new Map(); for (const [a, b] of open) { const r = lr(a), e = L.get(r) || {l: 0, p: pt[a]}; e.l += Math.hypot(...pt[a].map((v, k) => v - pt[b][k])); L.set(r, e) }
  return [...L.values()].filter(e => e.l < .15 && e.l > .006);
}

if (part != '1') {
  /* the shader really has the rule the CPU copy above uses, and it is the last word before skin */
  const fs = await g.E('charFS()'), whole = 'if(gore&&uKind==0&&uPart.x==0.&&uOnly<0.&&dot(uCut,vec4(1.))<.5){gore=false;', rule = `if(surf==0&&p.y<${(HU.NECK - .02).toFixed(3)}&&p.y>.5&&abs(p.x)<.38)surf=8;`, i0 = fs.indexOf(rule), i1 = fs.indexOf('if(surf==0){/* skin */');
  const chk = (n, ok, x = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}${x ? '  ' + x : ''}`); if (!ok) fails++ };
  /* everything in the shape it was made in */
  const still = new Float32Array(HU.BN * 16); for (let b = 0; b < HU.BN; b++) for (let k = 0; k < 4; k++) still[b * 16 + k * 5] = 1;
  for (const [ln, A] of looks) if (A.ol || A.sc) for (const fine of [1, 0]) {
    const {o} = await g.E(`__look(cleanAp({...AP0,...${JSON.stringify({hat: 0, f: 0, sc: 0, ...A})}}),${fine})`); if (!worn(ln, A, {o})) continue;
    const H = clothHoles(o);
    if (H.length || fine) chk(`no holes in the cloth: ${ln}${fine ? '' : ' (far)'}`, !H.length, H.slice(0, 6).map(e => `${(e.l * 100).toFixed(1)} cm round at ${e.p.map(v => v.toFixed(2))}`).join('; '));
  }
  /* the body is whole: its inside (raw flesh, on a torn body) shows nowhere from outside, the boots
     least of all; and should the far, coarse ones have a fold somewhere, the shader draws it as cloth */
  for (const l of [0, 1]) {
    let n = 0, at = ''; const ix = HU.idx.subarray(HU.lods[l][0], HU.lods[l][0] + HU.lods[l][1]);
    for (const D of DIRS) { const F = frame(640, 640); draw(F, camera(D, [0, .9, .03], 640, 640, 330), skin({...HU, u8: HU.u8, n: nv}, still, {w: [0, 0, 0, 0, 0]}).P, ix, 0); for (let q = 0; q < F.id.length; q++) if (F.id[q] == 0 && !F.fr[q]) { const i = ix[F.tri[q]]; if (bf[i * 11 + 1] < HU.NECK) { n++; at = [0, 1, 2].map(k => bf[i * 11 + k].toFixed(2)) } } }
    chk(`the body and its boots are closed, detail ${l}`, n < 4, n ? n + ' pixels, last at ' + at : '');
  }
  chk('no flesh on a whole body (shader rule)', fs.includes(whole));
  chk('the body is never drawn without its underclothes (shader rule)', i0 > 0 && i1 > i0 && !/surf=0/.test(fs.slice(i0, i1)));
  /* every triangle from the collar to the middle of the thigh, at each level, with the shader's edge noise at its worst */
  let sk = 0, n = 0;
  HU.lods.forEach(([o, m]) => { for (let t = o; t < o + m; t += 3) { const v = [HU.idx[t], HU.idx[t + 1], HU.idx[t + 2]]; if (HU.u8[v[0] * 44 + 16] != 0) continue; const c = [0, 1, 2].map(k => (bf[v[0] * 11 + k] + bf[v[1] * 11 + k] + bf[v[2] * 11 + k]) / 3); if (c[1] > HU.NECK - .02 || c[1] < .74 || Math.abs(c[0]) > .37) continue; n++; if (v.some(i => surf(i, -.002) == 0 && bf[i * 11 + 1] < HU.NECK - .02 && Math.abs(bf[i * 11]) < .38)) sk++ } });
  chk('no body triangle between the neck and mid-thigh is drawn as skin', sk == 0 && n > 5000, `${sk} of ${n}`);
  /* the shape: how far any point of the torso, seat and thighs stands off the smooth surface through its surroundings
     (a quadratic fitted to everything within 3 cm), in every mix of body shapes */
  const L0 = HU.idx.subarray(0, HU.lods[0][1]), I = new Float32Array(HU.BN * 16); for (let b = 0; b < HU.BN; b++) I[b * 16] = I[b * 16 + 5] = I[b * 16 + 10] = I[b * 16 + 15] = 1;
  const arm = new Float32Array(nv), hd = new Float32Array(nv); for (let i = 0; i < nv; i++) for (let k = 0; k < 4; k++) { const b = HU.u8[i * 44 + 24 + k], w = HU.u8[i * 44 + 20 + k] / 255; if (b >= 5 && b <= 10 || b >= 18) arm[i] += w; if (b == 3 || b == 4 || b == 17) hd[i] += w }
  const shapes = [['strong woman', {w: [1, 0, 0, .7, 0]}]]; for (const [bn, B] of BODIES) shapes.push([bn, await morphW(g, await apOf(g, B))]);
  for (const [name, mw] of shapes) {
    const {P} = skin(HU, I, mw), sel = []; for (let i = 0; i < nv; i++) { const y = bf[i * 11 + 1]; if (HU.u8[i * 44 + 16] == 0 && arm[i] < .02 && hd[i] < .1 && y > .9 && y < 1.33) sel.push(i) }
    let worst = 0, wi = 0;
    for (const i of sel) {
      if (Math.abs(P[i * 3]) < .06 && P[i * 3 + 1] < .93 && Math.abs(P[i * 3 + 2]) < .06) continue;   // the bottom of the trunk, between the legs
      /* points round it, as height over the plane across the outward direction */
      const R = .03, q = []; const c = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], l = Math.hypot(c[0], c[2] + .02) || 1, nn = [c[0] / l, 0, (c[2] + .02) / l], tt = [nn[2], 0, -nn[0]];
      for (const j of sel) { const d = [P[j * 3] - c[0], P[j * 3 + 1] - c[1], P[j * 3 + 2] - c[2]]; if (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] > R * R) continue; q.push([d[0] * tt[0] + d[2] * tt[2], d[1], d[0] * nn[0] + d[2] * nn[2]]) }
      if (q.length < 14) continue; const r = quadRes(q); if (r > worst) { worst = r; wi = i }
    }
    chk(`plain shape: ${name}`, worst < .0016, `biggest bump or hollow ${(worst * 1000).toFixed(2)} mm at ${[0, 1, 2].map(k => P[wi * 3 + k].toFixed(2))}`);
  }
  /* baked shading: no dark spots or lines on the chest, belly and seat */
  let dark = 1; for (let i = 0; i < nv; i++) { const y = bf[i * 11 + 1], z = bf[i * 11 + 2]; if (HU.u8[i * 44 + 16] == 0 && arm[i] < .02 && y > .93 && y < 1.3) dark = Math.min(dark, bi[i * 44 + 15] / 127, HU.u8[i * 44 + 19] / 255) }
  chk('plain shading: no dark lines baked in', dark > .8, `darkest ${dark.toFixed(2)}`);
}
/* the centre point's distance from the best-fitting quadratic through its surroundings (weighted least squares, without it) */
function quadRes(q) {
  const A = Array.from({length: 6}, () => new Float64Array(7));
  for (const [x, y, z] of q) { if (x * x + y * y < 1e-6) continue; const X = x * 40, Y = y * 40, v = [1, X, Y, X * X, X * Y, Y * Y]; for (let a = 0; a < 6; a++) { for (let b = 0; b < 6; b++) A[a][b] += v[a] * v[b]; A[a][6] += v[a] * z } }
  for (let a = 0; a < 6; a++) { A[a][a] += 1e-6; let p = a; for (let b = a + 1; b < 6; b++) if (Math.abs(A[b][a]) > Math.abs(A[p][a])) p = b; [A[a], A[p]] = [A[p], A[a]]; for (let b = 0; b < 6; b++) if (b != a) { const f = A[b][a] / A[a][a]; for (let c = a; c < 7; c++) A[b][c] -= f * A[a][c] } }
  return Math.abs(A[0][6] / A[0][0]);
}
await g.close();
console.log(fails ? `${fails} FAILED` : 'all ok');
process.exit(fails || process.exitCode ? 1 : 0);
