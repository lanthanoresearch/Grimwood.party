/* ===== Lying in and under things (owner message 198) =====
   A lying person is a metre and a half long: the head, the shoulders, the hips and the feet are each kept out of walls, trunks
   and things, not only the middle. What has room under it (a bed, a table, a bench) stops only what is higher than that room
   (the last number of a box: BOXES, PT.col), so you can lie under it; while any part of you is under something, or in a tent,
   you stay lying. No room, no going in. The creature's sight meets the same shapes (covered). */
/* (y + how high they lie, a little over: a table on a slope is still a table you are under) */
const LIEP = [[.6, .17], [.25, .2], [-.3, .17], [-.8, .13]], LIEH = .29;   /* [how far in front of the middle, half width]; how high, pressed flat with the head down (the ground under a table is never quite level) */
/* how high the body is that is being tried against things (from its place): people standing, unless said */
const lowOf = () => collide.low ?? 1.9;
const isLow = e => !e.mon && (e.prone || e.state == 'crawl');
function lieFit(e, dt) {
  if (!isLow(e) || e.wsw) { e.lieU = 0; e.und = 0; e.lieP = null; return }
  if (!e.ground) return;
  e.lieU = min(1, (e.lieU || 0) + dt * 1.4);
  const ht = sizeOf(e) * e.lieU, P = [...e.pos], t0 = collide.low; let left = 0, yaw = e.yaw;
  collide.low = LIEH;
  const fit = y => {
    const s = sin(y), c = cos(y), p = [...e.pos]; let m = 0;
    for (let k = 0; k < 5; k++) {
      m = 0; let X = 0, Z = 0;
      for (const [f, r] of LIEP) {
        const a = [p[0] + s * f * ht, p[1], p[2] + c * f * ht], x0 = a[0], z0 = a[2]; a[1] = clamp(terrainH(x0, z0), p[1], p[1] + .4);   /* (uphill the room under a table runs out) */
        collide(a, r); if (e.inT) tentKeep(e, a, r);
        const d = hypot(a[0] - x0, a[2] - z0); if (d > m) { m = d; X = a[0] - x0; Z = a[2] - z0 }
      }
      if (m < .012) break; p[0] += X; p[2] += Z;
    }
    return [m, p];
  };
  let [m, p] = fit(yaw);
  if (m > .03 || hypot(p[0] - P[0], p[2] - P[2]) > .5) {
    /* wedged. Back to where, and how, you last fitted; if you never did (lying down in a narrow place), the nearest way round that fits */
    if (e.lieP) { p = [e.lieP[0], P[1], e.lieP[1]]; yaw = e.lieP[2]; left = 1 }
    else for (let k = 1; k < 9; k++) { const s = (k & 1 ? 1 : -1) * ceil(k / 2) * .39, q = fit(yaw + s); if (q[0] < .03) { p = q[1]; yaw += s; break } }
  } else if (e.lieU >= 1) e.lieP = [p[0], p[2], yaw];
  collide.low = t0;
  if (hypot(p[0] - P[0], p[2] - P[2]) > 1e-4) { if (left) { e.vel[0] *= .2; e.vel[2] *= .2 } e.pos[0] = p[0]; e.pos[2] = p[2] }
  e.yaw = yaw;
  /* anything over you? */
  e.und = 0; for (let f = -.85; f < .75; f += .16) if (underAt(e.pos[0] + sin(yaw) * f * ht, e.pos[1], e.pos[2] + cos(yaw) * f * ht, .12)) { e.und = 1; break }
}
/* in the tent: the walls slope, so a lying body keeps to the middle; the front is open */
function tentKeep(e, a, r) {
  const R = e.inT, [u, w] = toLoc(R, a[0], a[2]), M = TENT.w * (1 - LIEH / TENT.h) - r, U = w > TENT.l + .1 ? u : clamp(u, -M, M), V = max(w, -TENT.l + r + .04);
  if (U != u || V != w) { const [x, z] = toW(R, U, V); a[0] = x; a[2] = z }
}
/* every box near a place, in its own frame: f(local point of (x,z), its ground, the box as [u, w, half, half, top, under]) */
function boxesNear(x, z, f) {
  const s = structAt(x, z); if (s) { const q = toLoc(s, x, z); for (const [t, a, b, X, Z, top, un] of boxR(s)) if (t == s.t && f(q, s.h, [a, b, X, Z, top, un], (px, pz) => toLoc(s, px, pz))) return true }
  for (const P of propsAt(x, z)) { const T = PT[P.k]; for (const c of P.k == 'car' ? carCol(P) : T.col) if (Array.isArray(c) && c[5] != 2 && f(pL(P, x, z), P.y, [c[0], c[1], c[2], c[3], c[4], c[7]], (px, pz) => pL(P, px, pz))) return true }
  return false;
}
function underAt(x, y, z, r = 0) { return boxesNear(x, z, ([u, w], h, b) => b[5] && b[5] < 1.5 && y < h + b[4] - .12 && abs(u - b[0]) < b[2] + r && abs(w - b[1]) < b[3] + r) }
/* the walls of a barn or a cabin; its doorway and holes are open to the eye */
function wallsBetween(r, a, b) {
  const S = segR(r); if (!S) return false;
  const A = toLoc(r, a[0], a[2]), B = toLoc(r, b[0], b[2]), dx = B[0] - A[0], dz = B[1] - A[1];
  for (const [x0, z0, x1, z1] of S) {
    const ex = x1 - x0, ez = z1 - z0, D = dx * ez - dz * ex; if (abs(D) < 1e-6) continue;
    const t = ((x0 - A[0]) * ez - (z0 - A[1]) * ex) / D, q = ((x0 - A[0]) * dz - (z0 - A[1]) * dx) / D;
    if (t > 0 && t < 1 && q >= 0 && q <= 1 && lerp(a[1], b[1], t) < r.h + HOUSE[r.t].h) return true;
  }
  return false;
}
/* does the line from an eye to a body part meet something it is behind or under? (boards of a bed, the side of a car, the cloth of a tent) */
function covered(a, b) {
  const slab = (A, B, c, y0, y1) => {   /* where the line runs through the box: [in, out] or null */
    let t0 = 0, t1 = 1;
    for (const [p, q, lo, hi] of [[A[0], B[0], c[0] - c[2], c[0] + c[2]], [A[1], B[1], c[1] - c[3], c[1] + c[3]], [A[2], B[2], y0, y1]]) {
      const d = q - p; if (abs(d) < 1e-6) { if (p < lo || p > hi) return null; continue }
      let s = (lo - p) / d, e = (hi - p) / d; if (s > e) [s, e] = [e, s]; t0 = max(t0, s); t1 = min(t1, e); if (t0 >= t1) return null;
    }
    return [t0, t1];
  };
  if (boxesNear(b[0], b[2], (q, h, c, L) => { const s = slab([...L(a[0], a[2]), a[1] - h], [...q, b[1] - h], c, c[5] || 0, c[4]); return s && s[1] < .999 })) return true;
  const r = structAt(b[0], b[2]), r2_ = structAt(a[0], a[2]);
  if (r && wallsBetween(r, a, b) || r2_ && r2_ !== r && wallsBetween(r2_, a, b)) return true;
  if (r && tentUp(r)) {
    const A = [...toLoc(r, a[0], a[2]), a[1] - r.h], B = [...toLoc(r, b[0], b[2]), b[1] - r.h], c = [0, 0, TENT.w * .8, TENT.l], s = slab(A, B, c, 0, 1);
    if (s) { if (s[1] < .999) return true; const t = s[0], u = lerp(A[0], B[0], t), w = lerp(A[1], B[1], t), y = lerp(A[2], B[2], t); if (t > 0 && !(w > TENT.l - .02 && abs(u) < TENT.door && y < 1.1)) return true }
  }
  return false;
}
