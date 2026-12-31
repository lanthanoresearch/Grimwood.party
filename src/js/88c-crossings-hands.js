/* ===== Holding the rope across fast water =====
   The rope over a rapid is a way across that is none without it: with a hand on it (e.rp: its id + 1) the water that would
   take you off your feet only drags at you. Host rules, and the steering a player's own prediction shares (slopeMove). */

/* ---------- the rope ---------- */
/* a point on it, t from 0 to 1: it hangs, and gives where a hand has it (N.hp, N.hk: every page works that out, ropeFx) */
function ropePt(N, t) {
  const p = mix3(N.a, N.b, t); p[1] -= .3 * 4 * t * (1 - t);
  if (N.hk > .01) { const u = N.ht, q = t < u ? t / u : (1 - t) / (1 - u); p[1] -= (N.hp || .1) * q * N.hk; p[0] += N.hx * q * N.hk; p[2] += N.hz * q * N.hk }
  return p;
}
const ropeT = (N, x, z) => { const dx = N.b[0] - N.a[0], dz = N.b[2] - N.a[2]; return clamp(((x - N.a[0]) * dx + (z - N.a[2]) * dz) / (dx * dx + dz * dz)) };
/* which side of this body it is on: + left */
const ropeSide = (N, e, lf) => { const t = ropeT(N, e.pos[0], e.pos[2]), q = mix3(N.a, N.b, t); return (q[0] - e.pos[0]) * lf[0] + (q[2] - e.pos[2]) * lf[2] };
/* where a hand takes it, near (x, z): {p, d: the way it runs, turned to the way the body faces} */
function ropeGrab(N, x, z, on, fw) { const l = hypot(N.b[0] - N.a[0], N.b[2] - N.a[2]) || 1, d = [(N.b[0] - N.a[0]) / l, 0, (N.b[2] - N.a[2]) / l], s = d[0] * fw[0] + d[2] * fw[2] < 0 ? -1 : 1, t = clamp(ropeT(N, x, z) + s * (.16 + on) / l, .02, .98); return { p: ropePt(N, t), d: mul(d, s) } }
/* hand over hand along it: the push of the legs goes the way the rope runs, half a metre beside it */
function ropeSteer(e, wx, wz) {
  const N = NATS[e.rp - 1], l = hypot(wx, wz); if (!N) return [wx, wz];
  /* the arm holds against the drift, standing or moving along; push away from the rope and you let go of it */
  const hold = l < .05 ? 1 : smooth(.3, .6, abs(wx * (N.b[0] - N.a[0]) + wz * (N.b[2] - N.a[2])) / N.ln / l); e.wdx = (e.wdx || 0) * (1 - .92 * hold); e.wdz = (e.wdz || 0) * (1 - .92 * hold);
  if (l < .05) return [wx, wz]; const L = N.ln, dx = (N.b[0] - N.a[0]) / L, dz = (N.b[2] - N.a[2]) / L, al = (wx * dx + wz * dz) / l, k = smooth(.4, .65, abs(al)); if (!k) return [wx, wz];
  const off = (e.pos[0] - N.a[0]) * dz - (e.pos[2] - N.a[2]) * dx, s = al < 0 ? -1 : 1,
    /* (the hand on that side full, or gone: the other reaches across, so closer to it) */
    near = ropeSide(N, e, [dz * s, 0, -dx * s]) > 0 ? 0 : 1, w = okL(e, near) && (e.hold || [])[near] == null ? .42 * min(1, sizeOf(e)) ** 1.5 : .2, want = off < 0 ? -w : w, lat = clamp((want - off) * 2, -.6, .6); let x = dx * s + dz * lat, z = dz * s - dx * lat; const h = hypot(x, z);
  return [lerp(wx, x / h * l, k), lerp(wz, z / h * l, k)];
}
/* the give of each rope under the hands on it (every page) */
function ropeFx(dt) {
  for (const N of NATS) if (N.k == 'rope') {
    const e = G.ents.find(o => o.rp == N.id + 1 && !o.out), on = e ? 1 : 0; N.hk = damp(N.hk || 0, on, on ? 7 : 4, dt); if (!e) continue;
    const q = wQ(e.pos[0], e.pos[2]), v = q ? min(1, q.spd / 3) : 0, d = q && q.spd > .1 ? [q.vx / q.spd, q.vz / q.spd] : [0, 0], w = .03 * sin(T0 * 5.3) * v;
    N.ht = damp(N.ht ?? .5, clamp(ropeT(N, e.pos[0], e.pos[2]), .06, .94), 9, dt); /* it comes down as far as a short person's reach asks: to a little over the shoulder */
    N.hp = damp(N.hp || .1, clamp(lerp(N.a[1], N.b[1], N.ht) - 1.2 * N.ht * (1 - N.ht) - e.pos[1] - 1.5 * sizeOf(e), .1, .6), 6, dt); N.hx = d[0] * (.2 * v + w); N.hz = d[1] * (.2 * v + w);
  }
}

/* ---------- into the rest of the game ---------- */
{ const f = slopeMove; slopeMove = (e, wx, wz, spd, dt) => {
  if (e.rp && e.wL != null) [wx, wz] = ropeSteer(e, wx, wz); return f(e, wx, wz, spd, dt);
} }
{ const f = hunterStep; hunterStep = (e, I, dt) => {
  f(e, I, dt);
  /* a hand on the rope catches you before you go under */
  if (e.rp) e.bal = min(e.bal || 0, .45 * min(1, sizeOf(e)) ** 4);   // (a light one hangs on it all the more)
} }
{ const f = spansFx; spansFx = dt => { f(dt); if (dt > 0 && G.ents) ropeFx(dt) } }
