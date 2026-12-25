/* ===== Lying in and under things (owner message 198) =====
   A lying person is a metre and a half long: the head, the shoulders, the hips and the feet are each kept out of walls, trunks
   and things, not only the middle. What has room under it (a bed, a table, a bench) stops only what is higher than that room
   (the last number of a box: BOXES, PT.col), so you can lie under it; while any part of you is under something, or in a tent,
   you stay lying. No room, no going in. The creature's sight meets the same shapes (covered). */
/* (LIEH: how high the body is, pressed flat with the head down; the ground under a table is never quite level) */
const LIEP = [[.76, .14], [.45, .31], [.12, .28], [-.25, .23], [-.6, .18], [-.96, .13]], LIEH = .29;   /* [how far in front of the middle, half width]: head, shoulders, hips, thighs, knees, feet */
/* what is no higher than this over the ground is crawled over (a stone, a root); anything higher stops a lying body: it does not climb a stump, a log or a boulder on its belly */
const LIE_UP = .15;
/* for surf(): is a top at t, over ground at h, a thing beside the lying body rather than the ground under it? */
function lieOver(t, h) { return surf.lie != null && t > max(surf.lie, h) + LIE_UP }
/* the rocks, stumps and logs near a lying body (what surf() knows as ground and collide() does not know), looked up again when it has moved or after a while. C: where they are kept */
function lieNear(x, y, z, C) {
  if (C.x == null || abs(x - C.x) + abs(z - C.z) > .2 || ++C.age > 40) {
    C.x = x; C.z = z; C.age = 0; const R = C.R = [], L = C.L = [], b = max(y, terrainH(x, z)) + .05;
    solids(x, z, 4, c => {
      for (const r of c.rocks) if (hypot(r.x - x, r.z - z) < max(r.k[0], r.k[2]) * 1.05 + 1.9 && r.y + r.k[1] * .93 > b) R.push(r);
      for (const l of c.clogs || c.logs) if (!L.includes(l) && spSeg(l, x, z) < l.r + 1.9) L.push(l);
    });
  }
  /* lying on top of a boulder: it is the ground */
  C.on = null; for (const r of C.R) if (!r.st) { const dx = x - r.x, dz = z - r.z, u = (dx * r.c - dz * r.s) / r.k[0], w = (dx * r.s + dz * r.c) / r.k[2], q = u * u + w * w; if (q < .93 && abs(r.y + r.k[1] * .93 * sqrt(1 - q / .93 * .96) - y) < .15 && y > terrainH(x, z) + LIE_UP) C.on = r }
  return C;
}
/* a round part of a lying body, r thick, out of the rocks, stumps and logs near it. b: the height of what it lies on there */
function lieOut(p, r, b, C) {
  for (const q of C.R) {
    const dx = p[0] - q.x, dz = p[2] - q.z, top = q.y + q.k[1] * .93; if (top < b + LIE_UP) continue;
    if (q.st) { const d = hypot(dx, dz), R = q.k[0] * max(.97, .82 + .56 * exp(-3.45 * max(0, (b - q.y) / q.k[1] + .5)))/* its roots spread below: downhill of it they are out of the ground */ + r; if (d < R && d > 1e-4) { p[0] = q.x + dx / d * R; p[2] = q.z + dz / d * R } continue }
    const m = clamp((b + .07 - q.y) / (.93 * q.k[1]), 0, 1), k = sqrt(max(0, .93 / .96 * (1 - m * m))), a = q.k[0] * k + r, c = q.k[2] * k + r, u = (dx * q.c - dz * q.s) / a, w = (dx * q.s + dz * q.c) / c, d = hypot(u, w);
    if (d < 1 && d > 1e-4) { const U = u / d * a, V = w / d * c; p[0] = q.x + U * q.c + V * q.s; p[2] = q.z - U * q.s + V * q.c }
  }
  for (const l of C.L) {
    const dx = (l.b[0] - l.a[0]) / l.l, dz = (l.b[2] - l.a[2]) / l.l, X = p[0] - l.a[0], Z = p[2] - l.a[2], n = hypot(dx, dz) || 1, a = (X * dx + Z * dz) / (n * n), s = (X * dz - Z * dx) / n, t = clamp(a / l.l), m = lerp(l.a[1], l.b[1], t), R = l.r * (1 - .25 * t);
    if (m + R < b + LIE_UP || m - R > b + (collide.low ?? LIEH) + .02) continue;
    const e = max(a < 0 ? -a : a - l.l, 0) * n, g = abs(s) - R; if (e > r || g > r) continue;
    /* beside it, or at the end of it */
    if (e <= 0 && !(min(a, l.l - a) * n + r < r - g)) { const k = (s < 0 ? -1 : 1) * (r - g); p[0] += dz / n * k; p[2] -= dx / n * k }
    else if (g <= 0) { const k = (a < l.l / 2 ? -1 : 1) * (e > 0 ? r - e : r + min(a, l.l - a) * n); p[0] += dx / n * k; p[2] += dz / n * k }
    else { const d = hypot(e, g); if (d < r) { const k = (r - d) / d, h = (a < l.l / 2 ? -1 : 1) * e * k, v = (s < 0 ? -1 : 1) * g * k; p[0] += (dx * h + dz * v) / n; p[2] += (dz * h - dx * v) / n } }
  }
  return p;
}
/* the same for a hand, a knee or a foot of the drawn body, in its own scale (k), with everything else that stands there */
function lieClear(p, r, k, y, C, low = LIEH) {
  const l0 = collide.low; collide.low = low; const q = [p[0] * k, y, p[2] * k], x0 = q[0], z0 = q[2]; collide(q, r * k); lieOut(q, r * k, max(y, min(terrainH(q[0], q[2]), y + .3)), C); collide.low = l0;
  if (abs(q[0] - x0) + abs(q[2] - z0) > 1e-5) { p[0] = q[0] / k; p[2] = q[2] / k } return p;
}
/* how high the body is that is being tried against things (from its place): people standing, unless said */
const lowOf = () => collide.low ?? 1.9;
const isLow = e => !e.mon && (e.prone || e.state == 'crawl');
/* e.lieS: u how far down they are, p where and how they last fitted, n and nt what the head or the shoulders are up against */
function lieFit(e, dt) {
  const S = e.lieS || (e.lieS = {u: 0});
  if (!isLow(e) || e.wsw) { S.u = 0; e.und = 0; S.p = null; S.nt = 0; return }
  if (!e.ground) return;
  S.u = min(1, S.u + dt * 1.4); S.nt = max(0, (S.nt || 0) - dt);
  const ht = sizeOf(e) * S.u, P = [...e.pos], C = lieNear(P[0], P[1], P[2], S), t0 = collide.low; collide.low = LIEH;
  const fit = (P, yaw) => {
    const p = [...P]; let m = 0, N = null;
    for (let k = 0; k < 6; k++) {
      const s = sin(yaw), c = cos(yaw); let X = 0, Z = 0, F = 0; m = 0;
      for (const [f, r] of LIEP) {
        const a = [p[0] + s * f * ht, p[1], p[2] + c * f * ht], x0 = a[0], z0 = a[2]; a[1] = clamp(terrainH(x0, z0), p[1], p[1] + .4);   /* (uphill the room under a table runs out) */
        collide(a, r); if (C.R.length || C.L.length) lieOut(a, r, a[1] + (C.on ? .15 + .5 * abs(f) : 0), C); if (e.inT) tentKeep(e, a, r);
        const x = a[0] - x0, z = a[2] - z0, d = hypot(x, z); if (d > m) { m = d; X = x; Z = z; F = f } if (f > .3 && d > .002 && !k) N = [x / d, z / d];
      }
      if (m < .0015) break;
      /* an end that is pushed sideways swings the body round as well as shoving it along */
      const g = F * ht; if (abs(g) > .2) { const v = X * c - Z * s, w = clamp(v / g * .5, -.15, .15); yaw += w; X -= c * w * g; Z += s * w * g } p[0] += X; p[2] += Z;
    }
    return {m, p, yaw, N};
  };
  let r = fit(P, e.yaw), left = 0;
  if (r.m > .03 || hypot(r.p[0] - P[0], r.p[2] - P[2]) > .5) {
    /* wedged. Back to where, and how, you last fitted; if you never did (lying down in a narrow place), or something stands there now, the nearest way round that fits */
    if (S.p) { const q = fit([S.p[0], P[1], S.p[1]], S.p[2]); if (q.m < .03) { r = {...q, N: r.N}; left = 1 } else S.p = null }
    if (!left) for (let k = 1; k < 9; k++) { const q = fit(P, e.yaw + (k & 1 ? 1 : -1) * ceil(k / 2) * .39); if (q.m < .03) { r = q; break } }
  } else if (S.u >= 1) S.p = [r.p[0], r.p[2], r.yaw];
  collide.low = t0;
  if (r.N) { if (!(S.nt > 0)) S.sd = null; S.n = r.N; S.nt = .6 }
  /* out of a thing at the pace of someone who shoves themselves off it, never in a jump; and what pushed back takes that much of the way they were going */
  let X = r.p[0] - P[0], Z = r.p[2] - P[2]; const d = hypot(X, Z), k = d > 3 * dt ? 3 * dt / d : 1;
  if (d > 1e-4) { const v = (e.vel[0] * X + e.vel[2] * Z) / d; if (v < 0) { e.vel[0] -= X / d * v; e.vel[2] -= Z / d * v } if (left) { e.vel[0] *= .2; e.vel[2] *= .2 } e.pos[0] += X * k; e.pos[2] += Z * k }
  const w = wrapA(r.yaw - e.yaw); if (abs(w) > 1e-5) e.yaw = wrapA(e.yaw + clamp(w, -3 * dt, 3 * dt));
  /* anything over you? */
  e.und = 0; for (let f = -.85; f < .75; f += .16) if (underAt(e.pos[0] + sin(e.yaw) * f * ht, e.pos[1], e.pos[2] + cos(e.yaw) * f * ht, .12)) { e.und = 1; break }
}
/* crawling up against something: the body goes round it, on the side that is nearer and free (40c lowMove). go: the way they want to go; back: the way to turn to, or the same */
function lieRound(e, go) {
  const S = e.lieS; if (!S || !(S.nt > 0) || !S.n) return go; const n = S.n, dx = sin(go), dz = cos(go), a = dx * n[0] + dz * n[1]; if (a > -.12) return go;
  const s = dx * n[1] - dz * n[0];   /* (which way along it one is going already) */
  if (S.sd == null) {
    const h = sizeOf(e), t0 = collide.low, free = k => { let m = 0; for (const [f, u] of [[1.05, .55], [.75, .6]]) { const q = [e.pos[0] + (sin(e.yaw) * f + n[1] * k * u) * h, e.pos[1], e.pos[2] + (cos(e.yaw) * f - n[0] * k * u) * h], x = q[0], z = q[2]; q[1] = clamp(terrainH(x, z), q[1], q[1] + .4); collide.low = LIEH; collide(q, .14); collide.low = t0; lieOut(q, .14, q[1], S); m = max(m, hypot(q[0] - x, q[2] - z)) } return m < .05 };
    const k = s < 0 ? -1 : 1; S.sd = abs(s) > .5 ? k : free(k) ? k : free(-k) ? -k : 0;
  }
  if (!S.sd) return go; const to = atan2(n[1] * S.sd + n[0] * .1, -n[0] * S.sd + n[1] * .1); return go + wrapA(to - go) * smooth(0, .3, S.nt);
}
/* in the tent: the walls slope, so a lying body keeps to the middle; the front is open */
function tentKeep(e, a, r) {
  const R = e.inT, [u, w] = toLoc(R, a[0], a[2]), M = TENT.w * (1 - LIEH / TENT.h) - r, U = w > TENT.l + .1 ? u : clamp(u, -M, M), V = max(w, -TENT.l + r + .04);
  if (U != u || V != w) { const [x, z] = toW(R, U, V); a[0] = x; a[2] = z }
}
/* every box near a place, in its own frame: f(local point of (x,z), its ground, the box as [u, w, half, half, top, under]) */
function boxesNear(x, z, f) {
  const s = structAt(x, z); if (s) { const q = toLoc(s, x, z); for (const [t, a, b, X, Z, top, un] of boxR(s)) if (t == s.t && f(q, s.h, [a, b, X, Z, top, un], (px, pz) => toLoc(s, px, pz))) return true }
  for (const P of propsAt(x, z)) { const T = PT[P.k]; for (const c of carCol(P)) if (Array.isArray(c) && c[5] != 2 && f(pL(P, x, z), propY(P, ...pL(P, x, z)), [c[0], c[1], c[2], c[3], c[4], c[7]], (px, pz) => pL(P, px, pz))) return true }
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
