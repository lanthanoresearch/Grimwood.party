/* ===== The cliff at the end of the world: its broken line and its face =====
   21-layout makes the land fall away past the rim; this file says exactly where, and draws the rock.
   The lip is a line round the world (rimLine): a slow wander, then blocks of rock a metre or three wide that have broken
   off further in or out along their joints, and here and there a notch. Everything asks the same line: the ground
   (rimJ, hFeat), falling bodies and cameras (rimClear), the waterfalls (38b) and the rock itself.
   The rock: a square grid of ground cannot make a cliff (its lip is a staircase, its texture smeared down the drop), so
   the ground ends a little way in from the lip (rimGround) and a mesh of its own takes over: over the last metre of the
   top, over the edge and down the face, layer by layer and joint by joint (rimFace), textured from the side. */

const RIM_N = 28900;       // samples of the line, one every quarter of a metre
const RIM_IN = -6;         // the lip never lies further in than this (metres from rimR)
let RIML = null;           // the line of this world; null: not drawn yet (buildLayout)

/* a value of one of the line's tables at angle a, eased between its samples */
function rimAt(A, a) { const u = (a / TAU + 2) % 1 * RIM_N, i = floor(u) % RIM_N, f = u - floor(u); return A[i] * (1 - f) + A[(i + 1) % RIM_N] * f }
function rimLine() {
  if (RIML) return RIML;
  const N = RIM_N, F = () => new Float32Array(N), out = F(), blk = F(), riv = F().fill(1), tmp = F();
  const near = (A, w, f) => { for (let i = 0; i < N; i++) { let v = A[i]; for (let k = -w; k <= w; k++) v = f(v, A[(i + k + N) % N]); tmp[i] = v } A.set(tmp) };
  const blur = (A, w) => { for (let i = 0; i < N; i++) { let v = 0; for (let k = -w; k <= w; k++) v += A[(i + k + N) % N]; tmp[i] = v / (2 * w + 1) } A.set(tmp) };
  /* the blocks between the joints */
  for (let i = 0, n = 0; i < N; n++) {
    const h = k => hsh(n, 57, 200 + k), notch = h(0) < .1, w = min(N - i, round((notch ? .9 + .9 * h(1) : 1 + 2.8 * h(1) * h(1) + .8 * h(2)) * 4)), o = notch ? -1.1 - 1.2 * h(3) : (h(3) - .5) * 1.7;
    /* a block does not break off square: its front is skewed one way or the other */
    const sk = (h(4) - .5) * .5;
    for (let k = 0; k < w; k++) blk[i + k] = o + sk * (k / w - .5) * 2;
    i += w;
  }
  blur(blk, 1);
  /* chips out of their edges */
  for (let i = 0, n = 0; i < N; n++) { const w = min(N - i, 1 + floor(3.2 * hsh(n, 58, 200))), o = (hsh(n, 58, 201) - .5) * .42; for (let k = 0; k < w; k++) blk[i + k] += o; i += w }
  /* where a river pours over, the lip curves in a little and is only slightly broken: the water leaves it all along */
  const bow = F();
  for (const R of RIVERS) {
    const n = R.n - 1, x = R.X[n], z = R.Z[n]; if (!R.WL || rimDist(x, z) < -8) continue;
    /* (many meet the rim at a slant: their mouth is wider than they are) */
    const W = max(R.WL[n], R.WR[n], 1) / max(.35, (R.TX[n] * x + R.TZ[n] * z) / hypot(x, z)), i0 = round(atan2(z, x) / TAU * N), m = ceil((W + 14) * 4);
    for (let k = -m; k <= m; k++) { const i = (i0 + k + 2 * N) % N, d = abs(k) / 4; riv[i] = min(riv[i], smooth(W + 1, W + 12, d)); bow[i] = -.7 * (1 - smooth(W, W + 5, d)) }
  }
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, x = cos(a) * WORLD_R, z = sin(a) * WORLD_R, k = riv[i];
    out[i] = max(RIM_IN + .3, bow[i] - k * (3 * n2(x / 10, z / 10 + 3) + .5 * n2(x / 3.3, z / 3.3)) + max(blk[i], lerp(-.9, -9, k)) * (.28 + .72 * k));
  }
  /* the line the ground's own mesh ends at: a smoother one, inside every notch */
  const inn = Float32Array.from(out); near(inn, 6, min); blur(inn, 5); for (let i = 0; i < N; i++) inn[i] -= .25;
  return RIML = { out, inn, blk, riv };
}
/* how far out from the lip the rock of the face stands, dn metres below the edge at angle a. It leans out as it goes down
   (you see it when you look over), in layers that stand out or lie back, broken along joints that differ in each */
const RIM_LAY = (() => { const L = [0]; let y = 0; for (let i = 0; i < 60; i++) { const s = sin(i * 78.233 + 1.3) * 43758.5453; y += (1 + 2.6 * (s - floor(s))) * (1 + y * .018); L.push(y) } return L })();
function rimFace(a, dn) {
  const L = rimLine(), x = cos(a) * WORLD_R, z = sin(a) * WORLD_R, k = .3 + .7 * rimAt(L.riv, a);
  const w = dn + min(1, dn) * 1.3 * n2(x / 17, z / 17 + 50);             // the layers dip and rise along the cliff
  let l = 0; while (l < RIM_LAY.length - 2 && RIM_LAY[l + 1] < w) l++;
  /* each layer has come away in slabs of its own, five to twelve metres long */
  const arc = (a / TAU + 1) % 1 * RIM_N / 4, slab = q => { const v = arc / (5 + 7 * hsh(q, 7, 213)) + 40 * hsh(q, 8, 214), i = floor(v), f = smooth(.9, 1, v - i); return lerp(hsh(q, i, 215), hsh(q, i + 1, 215), f) };
  const one = q => q <= 0 ? rimAt(L.blk, a) * .25 : hsh(q, 5, 211) * .9 + slab(q) * 1.1 + rimAt(L.blk, a + hsh(q, 6, 212) * 5) * .4;
  const f = clamp((w - RIM_LAY[l]) / .35);                               // a ledge's edge is worn, not a knife
  const o = lerp(one(l - 1), one(l), f) + (n2(x / 13 + dn * .02, z / 13 + dn * .05) + 1) * 1.1 * smooth(1, 9, dn) + n2(x / 1.9 + dn * .7, z / 1.9 - dn * .5) * .16;
  return .12 + .06 * min(1, dn) + .085 * dn + max(0, k * o * smooth(0, 1.1, dn));
}
/* the height of the ground at the lip nearest to (x, z), and how far (x, z) is past the lip */
const RCL = { j: 0, y: 0, a: 0 };
function rimBy(x, z) {
  const d = hypot(x, z) || 1; RCL.a = atan2(z, x); RCL.j = d - rimR(x, z) - rimAt(rimLine().out, RCL.a);
  const k = (d - RCL.j - .1) / d; RCL.y = hFeat(x * k, z * k, 1); return RCL;
}
/* a point that has gone over the edge stays out in the air: it is pushed out of the rock (p is changed). r: how near the
   face it may come. Returns how far below the edge it is, or 0 when it is not out there */
function rimClear(p, r) {
  const e = rimDist(p[0], p[2]); if (e < RIM_IN || e > 80) return 0;
  const q = rimBy(p[0], p[2]), dn = q.y - p[1];
  /* (behind the lip only what is deep inside the rock has come from out there: anything else stands on the land) */
  if (dn < .5 || q.j < -.3 && p[1] > hFeat(p[0], p[2], 1) - 2.5) return 0;
  const g = rimFace(q.a, dn) + r - q.j;
  if (g > 0) { const d = hypot(p[0], p[2]), k = (d + g) / d; p[0] *= k; p[2] *= k }
  return dn;
}

/* how far below the edge of the world this point hangs in the open air (0: not at all; m: less than this does not count) */
function rimOver(p, m = 1.5) {
  const e = rimDist(p[0], p[2]); if (e < RIM_IN || e > 80) return 0;
  const q = rimBy(p[0], p[2]), dn = q.y - p[1]; return q.j > 0 && dn > m ? dn : 0;
}
/* one of the dead who went over: they never come to rest on the slope the land's numbers have down there. They fall on out
   of sight (their body with them: 41-ragdoll), and stay where they were last seen. Returns false for anybody else */
function rimGoneOver(e, dt) {
  const dn = rimOver(e.pos); if (!dn) return false;
  e.overV = min(38, (e.overV || 12) + 9.8 * dt);
  const B = e.rig && e.rig.rag && G.host && e.rig.lieInfo().pel;
  if (B && dist(B, e.pos) < 25) { e.pos[0] = damp(e.pos[0], B[0], 6, dt); e.pos[2] = damp(e.pos[2], B[2], 6, dt) }
  if (dn < 180) e.pos[1] -= e.overV * dt;
  return true;
}

/* the view of somebody who is falling (85). Both start from where the camera was a frame ago and let go of that place in a
   moment, so nothing jumps as the ground is left; o is where it would like to be (changed), id who is falling.
   What stands out of the face further down is given way to before it comes, never all at once */
function rimViewStart(o, dt, id) {
  const C = CAMV; if (!(T0 - (C.ovT ?? -9) < .3 && C.ovId === id)) { C.over = C.bow = C.oj = C.ojv = 0; C.od = C.pos && dist(C.pos, o) < 5 ? sub(C.pos, o) : [0, 0, 0] }
  C.ovT = T0; C.ovId = id; C.od = mul(C.od, exp(-7 * dt)); for (let i = 0; i < 3; i++) o[i] += C.od[i];
}
function rimViewOut(o, dt, r, hard) {
  const q = rimBy(o[0], o[2]), y = q.y, a = q.a, j = q.j, d = hypot(o[0], o[2]), f = h => rimFace(a, max(0, y - h)) + r;
  let need = 0; for (let h = 0; h < 7; h += 1.5) need = max(need, f(o[1] - h));
  const C = CAMV, w = 11, h = hard ? f(o[1]) - r + .25 - j : 0;
  C.ojv += (w * w * (max(0, need + .3 - j) - C.oj) - 2 * w * C.ojv) * dt; C.oj = max(C.oj + C.ojv * dt, h, 0);
  const k = (d + C.oj) / d; o[0] *= k; o[2] *= k; return j + C.oj - f(o[1]);
}
/* their own eyes */
function rimEye(o, dt, id) { rimViewStart(o, dt, id); rimViewOut(o, dt, .5, 1); return o }
/* from behind: it waits above the lip until it is clear of the rock, then goes down the outside after them. Once over, it
   never comes up again */
function rimChase(o, dt, id) {
  const C = CAMV; rimViewStart(o, dt, id); if (C.over) o[1] = min(o[1], C.oy);
  const y = rimBy(o[0], o[2]).y, want = o[1]; if (!C.over) o[1] = max(want, y + .4, rimBy(o[0], o[2]).j < 0 ? terrainH(o[0], o[2]) + .16 : -1e9);
  if (!C.over && want < o[1]) { const w = [o[0], want, o[2]]; if (rimViewOut(w, dt, .5) > -.2) C.over = 1; o[0] = w[0]; o[2] = w[2] }
  else rimViewOut(o, dt, .5, C.over);
  C.oy = C.over && C.oy != null ? max(o[1], damp(C.oy, o[1], 12, dt)) : o[1]; o[1] = C.oy; return o;
}

/* the rock holds that view out over their head: it tips down after them (never round), or they would fall out of the picture */
function rimBow(D, dt) {
  const C = CAMV; C.bow = damp(C.bow, smooth(.2, 2, C.oj), 3.5, dt);
  const h = hypot(D[0], D[2]) || 1, p = atan2(D[1], h), q = lerp(p, min(p, -1), .9 * C.bow), c = cos(q) / h; return [D[0] * c, sin(q), D[2] * c];
}

/* ---- the last view: over the edge ----
   Falling, you see what you see. When it is over for you, you stop falling and your body does not: the view slows, away from
   the rock, and watches it sink until it is one more light among the stars. Then it lifts and drifts, slowly, with all of the
   sky under the world to look round in, for as long as you stay (Use goes on to the others, as always). Used by camFor (85) for
   anyone dead down there; a hand on the mouse or the glass always takes the view over. */
const RFC = { id: null, t: 0, p: null, v: null, yaw: 0, pitch: 0, hold: 0 };
function rimFallCam(e, dt) {
  const a = atan2(e.pos[2], e.pos[0]), c = cos(a), s = sin(a), F = RFC, B = e.rig.w && e.rig.w.pel || e.pos;
  if (F.id !== e.id || F.st !== e.deadAt) {
    /* whoever was looking on goes on from where they were; a fall come upon later is watched from out in the open */
    const own = (e === G.me ? (e.deadT || 0) < .5 : CAMV.ovId === e.id && T0 - (CAMV.ovT ?? -9) < .3) && CAMV.pos && dist(CAMV.pos, e.pos) < 14, q = rimBy(e.pos[0], e.pos[2]), r = rimR(e.pos[0], e.pos[2]) + 13;
    F.id = e.id; F.st = e.deadAt; F.t = own ? 0 : 6; F.p = own ? [...CAMV.pos] : [c * r, q.y - 26, s * r]; F.v = own ? [c * 3, clamp(e.fallK ? e.fallK[1] : -13, -17, -8), s * 3] : [0, 0, 0]; F.hold = 0; F.w = 0;
    if (own && CAMV.D) { IN.yaw = atan2(CAMV.D[0], CAMV.D[2]); IN.pitch = asin(clamp(CAMV.D[1], -1, 1)) }
    F.yaw = IN.yaw; F.pitch = IN.pitch;
  }
  dt = min(dt, .05); F.t += dt;
  const q = rimBy(F.p[0], F.p[2]), out = q.j, dn = q.y - F.p[1], late = smooth(4, 9, F.t);
  /* slows over some three seconds, close above the body; then goes further out from the face, with the slightest drift */
  const go = clamp((lerp(rimFace(a, max(1, dn)) + 3.2, 14, late) - out) * .5, -1, 2.4), want = [c * go, -.12 * (dn < 40 ? 1 : 0) * late, s * go];
  F.v = F.v.map((v, i) => damp(v, want[i], i == 1 ? .2 + .34 * F.t : 1.2, dt)); F.p = madd(F.p, F.v, dt);
  F.p[0] += -s * .22 * late * dt; F.p[2] += c * .22 * late * dt; rimClear(F.p, 1.1);
  /* where it looks: down after the body; then out, over the stars. Any hand on it, and it is yours */
  if (abs(wrapA(IN.yaw - F.yaw)) + abs(IN.pitch - F.pitch) > .002) { F.hold = F.t < 5 ? .9 : 1e9 }
  F.hold -= dt; F.w = damp(F.w, F.hold > 0 ? 0 : 1, 2, dt);
  if (F.w > .002) {
    /* (straight down past its own feet: the body low in the picture, the deep all round it, never the wall behind) */
    const k = smooth(4.6, 7.5, F.t), y = atan2(c, s) + .35 * sin(F.t * .045) * k, p = lerp(-1.04, -.30 + .06 * sin(F.t * .07), k), g = F.w * smooth(0, .8, F.t) * (1 - .55 * k);
    const f = 1 - exp(-lerp(4.6, 3.2, k) * g * dt); IN.yaw += wrapA(y - IN.yaw) * f; IN.pitch += (p - IN.pitch) * f;
  }
  F.yaw = IN.yaw; F.pitch = IN.pitch;
  const cp = cos(IN.pitch); return [[...F.p], norm([sin(IN.yaw) * cp, sin(IN.pitch), cos(IN.yaw) * cp])];
}

/* the line as a picture for the shaders that need it exactly (the water's surface ends on it): how far past WORLD_R, a sample
   every 70 cm round the world */
const RIM_LINE_GL = `uniform highp sampler2D uRimL;float rimPast(vec2 p){return length(p)-${WORLD_R}.-textureLod(uRimL,vec2(atan(p.y,p.x)/6.2831853,.5),0.).r;}`;
const RIMT = { t: null, w: null };
function rimLineTex() {
  const L = rimLine(); if (RIMT.w === L) return RIMT.t;
  const N = 4096, D = new Float32Array(N); for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU, x = cos(a) * WORLD_R, z = sin(a) * WORLD_R; D[i] = rimR(x, z) - WORLD_R + rimAt(L.out, a) }
  if (!RIMT.t) { RIMT.t = tex2(N, 1, gl.R16F); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT) }
  gl.bindTexture(gl.TEXTURE_2D, RIMT.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 1, gl.RED, gl.FLOAT, D); RIMT.w = L; return RIMT.t;
}

/* ---- the ground's mesh, where the land ends ----
   Its points past the inner line: those next to the land are drawn back onto it, so the ground runs right up to the line;
   the rest hang down inside the cliff, out of sight. Changes H (the heights of the W x W grid) to the land as if it went on, so
   the ground is lit as land right to the end; returns the function that moves one point, or null to leave it */
function rimGround(ox, oz, st, W, H) {
  const J = new Float32Array(W * W), L = rimLine();
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const x = ox + (i - 2) * st, z = oz + (j - 2) * st, e = rimDist(x, z), q = j * W + i;
    if (e > RIM_IN - 6) { H[q] = hFeat(x, z, 1); J[q] = e - rimAt(L.inn, atan2(z, x)) } else J[q] = -9;
  }
  return (i, j, x, z, y) => {
    const q = j * W + i, o = J[q]; if (o <= 0) return null;
    let by = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (J[q + b * W + a] <= 0) by = 1;
    const d = hypot(x, z), dn = by ? 0 : min(400, max(10, o * 20)), k = (d - o + min(o, dn * .05)) / d;
    return [x * k, by ? hFeat(x * k, z * k, 1) : y - dn, z * k];
  };
}

/* ---- the rock ---- */
const RIM_SEG = 85, RIM_ST = 28900 / 2;       // columns to a piece of cliff, and columns round the world (one each half metre): 170 pieces
const RIM_ROWS = [0, .1, .28, .55, .9, 1.35, 1.9, 2.5, 3.2, 4, 5, 6.2, 7.6, 9.3, 11.4, 14, 17.3, 21.5, 27, 34, 43, 55, 71, 92, 120, 160];
const RIMS = new Map();                       // pieces made so far: number -> { va, vb, n, x, y, z, r, use }
let RIMP = null, RIMIB = null;
/* metres along the broken line of the lip, in and out of every notch: the stone on the short faces that run inland is then
   as fine as on the long ones, not one column of it drawn out into a plank */
const RIMAL = { w: null, t: null };
function rimAlong(i) {
  const L = rimLine();
  if (RIMAL.w !== L) {
    const t = RIMAL.t = new Float32Array(RIM_ST + 1); let q = 0; RIMAL.w = L;
    for (let n = 0; n <= RIM_ST; n++) { const a = n / RIM_ST * TAU, r = rimR(cos(a) * WORLD_R, sin(a) * WORLD_R) + rimAt(L.out, a); if (n) t[n] = t[n - 1] + hypot(.5, r - q); q = r }
  }
  const n = ((i % RIM_ST) + RIM_ST) % RIM_ST; return RIMAL.t[n] + (i - n) / RIM_ST * RIMAL.t[RIM_ST];
}
function rimPiece(k) {
  const C = RIM_SEG + 3, T_ = 5, Rn = RIM_ROWS.length + T_ - 1, P = new Float32Array(C * Rn * 3), SD = new Float32Array(C * Rn * 2), O = new Float32Array(C * Rn), L = rimLine();
  for (let i = 0; i < C; i++) {
    const a = (k * RIM_SEG + i - 1) / RIM_ST * TAU, c = cos(a), s = sin(a), R = rimR(c * WORLD_R, s * WORLD_R), rl = R + rimAt(L.out, a), ri = min(R + rimAt(L.inn, a), rl - .3), dry = rimAt(L.riv, a);
    const top = r => hFeat(c * r, s * r, 1), y = top(rl), up = dry * (.03 + .1 * clamp(rimAt(L.blk, a) + .5) + .05 * n2(c * WORLD_R / 1.3, s * WORLD_R / 1.3)) - (1 - dry) * .04;
    const put = (j, r, h, dn, o) => { const q = j * C + i; P.set([c * r, h, s * r], q * 3); SD.set([rimAlong(k * RIM_SEG + i - 1), dn - (r < rl ? rl - r : 0)], q * 2); O[q] = o };
    /* over the last metre of the top: out of the ground, up a hand's breadth, to the edge */
    put(0, ri - .9, top(ri - .9) - .3, 0, 0); put(1, ri - .25, top(ri - .25) - .02 + up * .3, 0, 0); put(2, lerp(ri - .25, rl, .5), top(lerp(ri - .25, rl, .5)) + up * .8 + .02, 0, 0); put(3, rl - .12, top(rl - .12) + up, 0, 0);
    RIM_ROWS.forEach((dn, j) => { const o = j ? rimFace(a, dn) : .06; put(j + T_ - 1, rl + o, y + up - dn, dn, o - .085 * dn) });
  }
  /* normals from the neighbours; hollows are darker than what stands out */
  const nV = (RIM_SEG + 1) * Rn, B = new ArrayBuffer(nV * 24), f = new Float32Array(B), b = new Int8Array(B), ub = new Uint8Array(B);
  let x0 = 0, y0 = 0, z0 = 0;
  for (let j = 0; j < Rn; j++) for (let i = 0; i <= RIM_SEG; i++) {
    const q = j * C + i + 1, v = j * (RIM_SEG + 1) + i, l = q - 1, r = q + 1, u = j ? q - C : q, d = j < Rn - 1 ? q + C : q, g = (A, m, n) => [P[m * 3] - P[n * 3], P[m * 3 + 1] - P[n * 3 + 1], P[m * 3 + 2] - P[n * 3 + 2]];
    let N = norm(cross(g(P, r, l), g(P, d, u)));
    /* (up on the top, out on the face) */if (N[1] * .6 + (N[0] * P[q * 3] + N[2] * P[q * 3 + 2]) / WORLD_R < 0) N = mul(N, -1);
    const lo = (O[l] + O[r] + O[u] + O[d]) / 4, ao = clamp(.82 + (O[q] - lo) * .9, .3, 1) * (j > 4 ? 1 : .95);
    f.set([P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], v * 6); for (let n = 0; n < 3; n++) b[v * 24 + 12 + n] = N[n] * 127; ub[v * 24 + 15] = ao * 255; f[v * 6 + 4] = SD[q * 2]; f[v * 6 + 5] = SD[q * 2 + 1];
    x0 += P[q * 3]; y0 += P[q * 3 + 1]; z0 += P[q * 3 + 2];
  }
  x0 /= nV; y0 /= nV; z0 /= nV; let rr = 0; for (let v = 0; v < nV; v++) rr = max(rr, hypot(f[v * 6] - x0, f[v * 6 + 1] - y0, f[v * 6 + 2] - z0));
  if (!RIMIB) {
    const I = []; for (let j = 0; j < Rn - 1; j++) for (let i = 0; i < RIM_SEG; i++) { const q = j * (RIM_SEG + 1) + i, w = q + RIM_SEG + 1; I.push(q, w, q + 1, q + 1, w, w + 1) }
    RIMIB = { b: gl.createBuffer(), n: I.length }; gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, RIMIB.b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
  }
  const va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, B, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, true, 24, 15);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, RIMIB.b); gl.bindVertexArray(null);
  return { va, vb, x: x0, y: y0, z: z0, r: rr, use: 0 };
}
const RIMC_V = `layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;layout(location=3)in float aE;uniform mat4 uVP;out vec3 vP,vN;out vec2 vS;out float vO;void main(){vP=aP;vN=aN.xyz;vS=aU;vO=aE;gl_Position=uVP*vec4(aP,1.);}`;
/* textured from above on the top and from the side on the face; worn joints, bands of darker and lighter rock, wet streaks,
   and dark torn earth just under the edge. RIM_ROCK (21b) is the stone the ground turns to: the two meet on the top */
const RIMC_F = () => `in vec3 vP,vN;in vec2 vS;in float vO;out vec4 o;uniform sampler2DArray uA,uN;uniform sampler2D uNo;${LIT}${RIM_ROCK}
#define NOWOOD
${SNOW_GLSL}
void main(){vec3 G=normalize(vN),F=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(F,uCam-vP)<0.)F=-F;G=normalize(mix(G,F,.6*step(0.,dot(F,G))));
 float dn=vS.y,up=max(smoothstep(.45,.75,G.y)*smoothstep(3.,.4,dn),smoothstep(.12,.0,dn)*smoothstep(.0,.3,G.y));vec3 A,N=G;float R,ao=vO;
 vec3 ot=normalize(vec3(vP.x,0.,vP.z)),tg=vec3(-ot.z,0.,ot.x);
 /* the side */
 {vec2 u=vec2(vS.x,-dn);float bd=texture(uNo,vec2(u.x*.006,u.y*.055)).r,b2=texture(uNo,u*.033).g,st=texture(uNo,vec2(u.x*.21,u.y*.012)).r;
  vec4 a=texture(uA,vec3(u*vec2(.15,.17)+b2*.06,20.)),n=texture(uN,vec3(u*vec2(.15,.17)+b2*.06,20.)),a2=texture(uA,vec3(u*vec2(.47,.53)+.3,20.)),n2=texture(uN,vec3(u*vec2(.47,.53)+.3,20.));
  A=mix(a.rgb*a.rgb,a2.rgb*a2.rgb,.4)*(.45+.75*smoothstep(.36,.66,bd))*(.75+.5*b2);A*=mix(1.,.5,smoothstep(.55,.70,st));R=mix(.9,.55,smoothstep(.55,.70,st));
  float e=smoothstep(.75,.1,dn+(b2-.5)*1.2);vec4 d=texture(uA,vec3(u*.8,5.));A=mix(A,d.rgb*d.rgb*.8,e*.8);
  vec2 t=(n.xy*2.-1.)*1.0+(n2.xy*2.-1.)*.7;N=normalize(G+tg*t.x+vec3(0.,-t.y,0.));ao*=n.a*n2.a;}
 /* the top */
 if(up>.01){vec3 M;float ab=vO;vec3 q=rimRock(vP.xz,G,ab,M);A=mix(A,q,up);N=normalize(mix(N,M,up));ao=mix(ao,ab,up);R=mix(R,.88,up);}
#ifdef WINTER
 {float q=texture(uNo,vP.xz*.13+vP.y*.09).r,q2=texture(uNo,vP.xz*.7+vP.y*.5).g,k=smoothstep(.42,.7,G.y+(q-.5)*.6+(q2-.5)*.3);/* blown thin on the lip */k*=mix(1.,smoothstep(.40,.62,q2*.6+q*.4),.75*smoothstep(.80,.95,G.y));A=mix(A,snowC(vP),k);N=normalize(mix(N,G,k*.6));R=mix(R,.75,k);ao=mix(ao,max(ao,.7),k);}
#endif
 o=vec4(lit(vP,N,G,A,R,ao,0.,.05),1.);}`;
/* draw what is in view; one new piece a frame (all of them at once at the start of a night). Called from renderScene */
function rimCliffDraw(LU, cam, fr, warm) {
  if (RIMS.w !== RIML) { for (const p of RIMS.values()) { gl.deleteVertexArray(p.va); gl.deleteBuffer(p.vb) } RIMS.clear(); RIMS.w = rimLine() }
  const D = hypot(cam[0], cam[2]), far = Q.R; if (D < WORLD_R - far - 30) return;
  const n = RIM_ST / RIM_SEG, k0 = floor((atan2(cam[2], cam[0]) / TAU + 1) % 1 * RIM_ST / RIM_SEG), m = ceil((far + 40) / (RIM_SEG * .5)); let make = warm ? 99 : 1; const P = [];
  for (let i = 0; i <= 2 * m; i++) {
    const k = ((k0 + (i & 1 ? (i + 1) >> 1 : -(i >> 1))) % n + n) % n, a = (k + .5) * RIM_SEG / RIM_ST * TAU;
    if (hypot(cos(a) * WORLD_R - cam[0], sin(a) * WORLD_R - cam[2]) > far + 40) continue;
    let p = RIMS.get(k); if (!p) { if (make-- <= 0) continue; RIMS.set(k, p = rimPiece(k)) }
    p.use = frameNo; if (inFr(fr, p.x, p.y, p.z, p.r)) P.push(p);
  }
  if (frameNo % 200 == 0) for (const [k, p] of RIMS) if (frameNo - p.use > 900) { gl.deleteVertexArray(p.va); gl.deleteBuffer(p.vb); RIMS.delete(k) }
  if (!P.length) return;
  const G = RIMP || (RIMP = prog(RIMC_V, RIMC_F(), SEA.n == WINTER ? 'WINTER' : '')); gl.useProgram(G.p); setU(G, LU);
  for (const p of P) { gl.bindVertexArray(p.va); gl.drawElements(gl.TRIANGLES, RIMIB.n, gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += RIMIB.n / 3 }
  gl.bindVertexArray(null);
}
