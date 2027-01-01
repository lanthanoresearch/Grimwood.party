/* ===== The farm (owner message 197): grain silos with stairs up the outside, a tractor that broke down for good, old pickups, hay wagons =====
   The tractor and the pickup are models (scripts/gear/make_farm.py, read by 02d-gear); until they arrive plain ones stand in.
   A silo is a round wall with a hole rusted through its side (big enough for the creature), a heap of old grain in it, stairs that
   climb once round it to a landing under the eave, and a tin roof you can walk out on. Angles run from the foot of the stairs (0, on the
   side of +z) toward +x. Everything about its shape is asked of three functions: siloPush (walls), siloTop (what you stand on), siloHit
   (sight, camera, thrown things). The creature climbs the same stairs, and so do the computer's people (siloVia). */
const SILO = {r: 2.4, R: 3.52, H: 10.6, a1: 4.45, a2: TAU - .02, h0: 1.62, h1: 2.42, hh: 2.6, eave: 2.62, slope: .5};
const siloA = (u, w) => { const a = atan2(u, w); return a < 0 ? a + TAU : a };
/* the height of the stairs or the landing at an angle; null where there is neither */
/* the lowest four stretches of the stairs, a metre each: the creature can knock them down from the ground (88i); SILOB: their bits, g: which are gone */
const SILOD = .336, SILOB = [1, 2, 8, 16], siloGap = (a, g) => { const i = floor(a / SILOD); return g && i >= 0 && i < 4 && !!(g & SILOB[i]) };
/* which stretches of this one's stairs are down (bit 4 is its roof: 88p) */
const siloCut = P => carG(P) & 27;
/* where the stairs begin to be whole all the way up */
const siloFoot = g => { for (let i = 3; i >= 0; i--) if (g & SILOB[i]) return (i + 1) * SILOD; return 0 };
const siloStair = (a, g) => siloGap(a, g) ? null : a < SILO.a1 ? a / SILO.a1 * SILO.H : a < SILO.a2 ? SILO.H : null;
const siloRoof = r => SILO.H + .25 + (SILO.eave - r) * SILO.slope;
const siloGrain = (u, w) => { const m = (SILO.h0 + SILO.h1) / 2, d = hypot(u + sin(m) * .9, w + cos(m) * .9); return max(0, 1.05 - d * .52) };
const siloHole = (a, m) => a > SILO.h0 + m && a < SILO.h1 - m;
function siloTop(u, w, y, G_) {
  const g = carG(G_);
  const r = hypot(u, w); if (r > SILO.R) return null;
  if (g & 4) { if (r < SILO.r - .02) return siloGrain(u, w); const t = siloStair(siloA(u, w), g); return t != null && y > t - .7 ? t : null }   /* the roof has caved in (88p) */
  if (r > SILO.r - .02) { const t = siloStair(siloA(u, w), g); let h = t != null && y > t - .7 ? t : null; if (r < SILO.eave) { const c = siloRoof(r); if (y > c - .7) h = c } return h }
  const c = siloRoof(r); return y > c - .7 ? c : siloGrain(u, w);
}
function siloPush(u, w, y, rad, G_) {
  let r = hypot(u, w), a = siloA(u, w), ch = 0; const S = SILO, low = lowOf(), k = min(rad, .8);
  if (r > S.R + k || r < 1e-3) return null;
  /* the wall, but for its hole */
  if (y < S.H - .1 && abs(r - S.r) < k + .05 && !(y + min(low, 1.4) < S.hh && siloHole(a, min(k, .6) / S.r))) {
    if (y < S.hh - .4 && r < S.r + .3 && siloHole(a, -.02)) { const m = min(k, .6) / S.r, b = clamp(a, S.h0 + m, S.h1 - m); if (abs(b - a) * r < .5) { a = b; ch = 1 } else { r = r < S.r ? S.r - k - .05 : S.r + k + .05; ch = 1 } }
    else { r = r < S.r ? S.r - k - .05 : S.r + k + .05; ch = 1 }
  }
  /* the low part of the stairs, from beside or behind: round the outside of them, or back out from under */
  if (r > S.r) {
    const g = carG(G_), t = siloStair(a, g);
    if (t != null && y < t - .4 && y + low > t - .14) {
      const b = min(S.a2, (y + low + .16) / S.H * S.a1), out = S.R + k - r, on = (b - a) * r;
      if (t < S.H - .01 && on < out && on < .6 && !siloGap(b, g)) a = b; else r = S.R + k; ch = 1;
    }
  }
  return ch ? [sin(a) * r, cos(a) * r] : null;
}
function siloHit(u, w, y, rad, feet, G_) {
  const S = SILO, r = hypot(u, w); if (r > S.R + rad) return false;
  if (r < S.eave + rad && !(r < S.r - rad * .5 && carG(G_) & 4) && abs(y - siloRoof(r)) < .07 + rad) return true;
  if (r < S.r - .4 && y < siloGrain(u, w) + rad * .7) return true;
  const a = siloA(u, w);
  if (abs(r - S.r) < .05 + rad && y < S.H + .25 && !(y < S.hh - rad && siloHole(a, rad / S.r))) return true;
  if (r > S.r) { const t = siloStair(a, carG(G_)); if (t != null && abs(y - t + .07) < .1 + rad && !(feet != null && t - feet < .6)) return true }
  return false;
}
const siloIn = p => { for (const P of propsAt(p[0], p[2])) if (P.k == 'silo') { const [u, w] = pL(P, p[0], p[2]), r = hypot(u, w), y = p[1] - P.y; if (r < SILO.r && y < siloRoof(r) && !(carG(P) & 4)) return true } return false };

/* the next step of a way that begins or ends on a silo's stairs, or in it: straight to it, or null when no silo has to do with it */
function siloVia(e, T) {
  for (const P of SILOS) {
    const gone = siloCut(P);
    const far = hypot(P.x - e.pos[0], P.z - e.pos[2]); if (far > 60 || (e.mon || far > 4) && hypot(P.x - T[0], P.z - T[2]) > 60) continue;   /* (people on it or in it: by its stairs or its hole, however far away they want to be) */
    const S = SILO, m = (S.h0 + S.h1) / 2, R = e.mon ? 3.24 : 2.98;
    const at = p => { const [u, w] = pL(P, p[0], p[2]), r = hypot(u, w), y = p[1] - P.y; return {r, y, a: siloA(u, w), on: y > .5 && r < S.R + .3 && (r > S.r || y > S.H - .5), in: r < S.r && y < S.H - .5} };
    const pt = (a, r, y = 0) => { const [x, z] = pW(P, sin(a) * r, cos(a) * r); return [x, P.y + y, z] }, E = at(e.pos), G_ = at(T), go_ = p => { if (e.ai) e.ai.wst = G.t; return p }; if (G_.on && e.ai) e.ai.sv = G.t;   /* (what they are after is up here: 51b) */
    if (E.on) {
      if (G_.on && G_.r < S.r && E.a > S.a1 + (E.r < S.r ? 0 : .45)) return null;                          /* both up there, on the roof: straight */
      if (E.r < S.r) return go_(pt(max(E.a, S.a1 + .3), 3));                       /* off the roof, on to the landing */
      const to = G_.on ? G_.r < S.r ? max(G_.a, S.a1 + .9) : G_.a : 0, d = to - E.a;   /* (somebody out on the roof: up to the landing first, not to the stairs below them) */ if (G_.on && abs(d) < .3) return null;
      if (!G_.on && E.a < .16) return go_(pt(-.35, 5.3));
      if (!G_.on && e.mon && E.y < 3) return null;                                 /* it jumps the last of it */
      const a = E.a + clamp(d, -.34, .34); return go_(pt(a, R, siloStair(clamp(a, 0, S.a2 - .01))));
    }
    if (!G_.on && !G_.in && (E.a < .6 || E.a > TAU - .7) && E.y < .7 && E.y > -.5 && E.r > S.r && E.r < S.R + .5) return go_(pt(-.35, 5.3));   /* off the bottom step, and clear of it */
    /* round it on the ground: from angle E.a to b, by the shorter side */
    const round = (b, r) => { let d = ((b - E.a) % TAU + TAU * 1.5) % TAU - PI; if (abs(d) < .5 && E.r < r + 2.5) return null; const vis = acos(clamp(4.4 / max(4.5, E.r))); if (abs(d) < vis) return pt(b, r); return pt(E.a + clamp(d, -.6, .6), 5.1) };
    if (E.in && !G_.in) return E.r > S.r - 1.5 && abs(E.a - m) < .2 ? go_(pt(m, 4.6)) : go_(pt(m, S.r - .9));
    if (G_.in && !E.in) { if (abs(E.a - m) < .3 && E.r < 5.4) return go_(pt(m, 1)); return round(m, 4.6) || go_(pt(m, 4.4)) }
    if (G_.on && gone) { const q = siloFoot(gone) + .1; return round(q, 5.5) || go_(pt(q, 5.5)) }   /* the bottom of the stairs is down: under the end of what is left (the creature leaps from there: siloHunt) */
    if (G_.on) { const b = TAU - .42; if ((E.a > b - .35 || E.a < .2) && E.r < S.R + .5 && E.r > S.r) return go_(pt(E.a > PI && E.a < TAU - .2 ? .12 : .3, R, .3)); return round(b, R) || pt(b, R) }
    /* neither up nor in: round it, when it stands in the way */
    if (!G_.in && E.r < 9 && E.r > S.r) { const [u, w] = pL(P, e.pos[0], e.pos[2]), [p, q] = pL(P, T[0], T[2]), l = hypot(p - u, q - w) || 1, k = clamp(-(u * (p - u) + w * (q - w)) / l / l); if (k > 0 && hypot(u + (p - u) * k, w + (q - w) * k) < S.R + .5) { const o = round(G_.a, 5.1); if (o) return o } }
  }
  return null;
}

/* is p up on a silo (its stairs above a leap, the landing, the roof)? */
const siloUp = (p, h = 3) => SILOS.find(P => hypot(P.x - p[0], P.z - p[2]) < SILO.R + .3 && p[1] - P.y > h);
/* The creature, going for somebody up there: no leaping about underneath. It makes for the foot of the stairs and climbs, and once it
   has begun it does not lose heart because the wall hides them; with somebody out on the roof it may leave the stairs half way and go up
   the wall (88p). Close to them it does what it always does. */
function siloHunt(m, A, I, h, tp, face, set) {
  const P = siloUp(h.pos); if (!P || m.tool || !/strike|prowl|bluff/.test(A.mode)) { A.sup = 0; return false }
  if (A.mode == 'strike' && !(A.sup > G.t) && !(A.supN > G.t)) { A.sup = G.t + 45; A.supN = G.t + 50; A.swY = r01() < .55 ? 2.4 + r01() * 3 : 99 }
  if (!(A.sup > G.t)) { if (A.mode == 'strike') set('prowl', {rest: 3 + r01() * 3}); return false }
  if (dist(h.pos, m.pos) < 3.2) { if (A.mode != 'strike') set('strike', {pl: G.t}); return false }
  const up = !!siloUp(m.pos, .4), gone = siloCut(P), [hu, hw] = pL(P, h.pos[0], h.pos[2]); I.jumpHeld = 0; if (!m.ground) { face(tp, 1.2); return true }
  if (up && hypot(hu, hw) < SILO.r && m.pos[1] - P.y > A.swY) { const w = wallNear(m, 1.6); if (w && w.P === P) { wallLatch(m, w); A.up = 0; A.swY = 99; return true } }
  /* out on the tin: straight at them over the top (nothing up there to walk round) */
  { const [u, w] = pL(P, m.pos[0], m.pos[2]); if (hypot(hu, hw) < SILO.eave && hypot(u, w) < SILO.eave && m.pos[1] - P.y > SILO.H && !(carG(P) & 4)) { const dx = h.pos[0] - m.pos[0], dz = h.pos[2] - m.pos[2], l = hypot(dx, dz) || 1; I.mx = dx / l; I.mz = dz / l; I.run = 0; face(tp, 1.6); return true } }
  /* from the landing on to the tin: hands on the eave and up */
  if (hypot(hu, hw) < SILO.r + .1 && !(carG(P) & 4) && m.pos[1] - P.y > SILO.H - .4) { const [u, w] = pL(P, m.pos[0], m.pos[2]), a = siloA(u, w), l = hypot(u, w); if (l > SILO.r && a > SILO.a1 + .4) { const [x, z] = pW(P, sin(a), cos(a)), n = [x - P.x, z - P.z], y = atan2(-n[0], -n[1]); A.wy = y; I.mx = I.mz = 0; if (abs(wrapA(y - m.yaw)) < .5) { m.tn = n; m.wlO = {p: pW(P, sin(a) * 1.5, cos(a) * 1.5), y: P.y + SILO.H + .3, n}; wallOver(m); m.vel[1] = 6 } return true } }
  /* the lower stairs are down: up onto what is left of them in one leap, from beside it */
  if (!up && gone) {
    const a = siloFoot(gone) + .34, [x, z] = pW(P, sin(a) * 5.5, cos(a) * 5.5);
    if (hypot(m.pos[0] - x, m.pos[2] - z) < 1) {
      const [tx, tz] = pW(P, sin(a) * 3.1, cos(a) * 3.1); I.yaw = A.wy = atan2(tx - m.pos[0], tz - m.pos[2]); I.pitch = A.wp = siloLeap.p; I.mx = I.mz = 0;
      if (G.t > (A.slp || 0)) { /* loads as much as the height wants, then lets go */ if ((m.charge || 0) < siloLeap.c + siloLeap.h * siloStair(a)) I.jumpHeld = 1; else A.slp = G.t + 1.6 } return true
    }
    go(m, I, [x, terrainH(x, z), z], true, .5); return true;
  }
  go(m, I, h.pos, !up && hypot(P.x - m.pos[0], P.z - m.pos[2]) > 9, 1); face(up ? madd(m.pos, [I.mx, 0, I.mz], 4) : tp, up ? 1.6 : 1.2); return true;
}

/* Off a seat that is closed in by the thing it stands on (a tractor's, between its wheels): down over the side they want to go to,
   or the one with room. wx, wz: which way they press. */
function seatOff(e, wx, wz) {
  const s = e.seat; if (!s || !s[4]) return;
  const c = cos(s[3]), n = sin(s[3]); let best = null, bs = 1e9;
  for (const side of [1, -1]) for (const f of [.45, .9]) {
    const x = s[0] + c * side * 1.55 + n * f, z = s[2] - n * side * 1.55 + c * f, y = terrainH(x, z), q = collide([x, y, z], .32), b = hypot(q[0] - x, q[2] - z) * 9 + abs(y - e.pos[1]) - (c * wx - n * wz) * side + f * .1;
    if (b < bs) { bs = b; best = [q[0], q[2]] }
  }
  if (e.state == 'ok') e.offs = {p: best, a: [e.pos[0], e.pos[2]], t: 0}; else { e.pos[0] = best[0]; e.pos[2] = best[1]; e.pos[1] = terrainH(best[0], best[1]) }
}
function seatDown(e, dt) {
  const o = e.offs; if (e.state != 'ok' || e.fl > .5) o.t = 1;
  o.t = min(1, o.t + dt / .5); const k = o.t * o.t * (3 - 2 * o.t); e.pos[0] = lerp(o.a[0], o.p[0], k); e.pos[2] = lerp(o.a[1], o.p[1], k); e.pos[1] = terrainH(e.pos[0], e.pos[2]); e.vel = [0, 0, 0]; e.ground = true;
  if (o.t < 1) return true; e.offs = null; return false;
}

/* --- meshes --- */
const siloLeap = {p: .9, c: .3, h: .09};
function siloMesh(g = 0) {
  const m = new Mesh(), S = SILO, Y = L.RUST, I = 26, r = rng(97), n = 48, P = (a, q, y) => [sin(a) * q, y, cos(a) * q];
  /* the wall in rolled sheets, each lapped over the one below; both its faces, and the ragged hole */
  const rag = a => { const t = (a - S.h0) / (S.h1 - S.h0); return t <= 0 || t >= 1 ? 0 : S.hh * (.90 + .10 * sin(t * PI)) + .10 * n2(a * 19, 3) + .05 * n2(a * 61, 9) }, A = [];
  for (let i = 0; i <= n; i++) A.push(i / n * TAU); for (let i = 0; i <= 26; i++) A.push(lerp(S.h0, S.h1, i / 26)); A.sort((a, b) => a - b); for (let i = A.length - 1; i > 0; i--) if (A[i] - A[i - 1] < .004) A.splice(i, 1);
  const sheet = 1.06, N_ = ceil(S.H / sheet + .3);
  for (const s of [1, -1]) for (let k = 0; k < N_; k++) {
    const y0 = k ? k * sheet - .04 : -.5, y1 = min(S.H + .26, (k + 1) * sheet), b0 = m.n, du = r() * 3, sh = .82 + .18 * r();
    for (const a of A) for (const q of [0, 1]) {
      const cut = rag(a), y = max(q ? y1 : y0, min(y1, cut)), R_ = S.r + s * .008 + (q ? 0 : .014) + (cut > 0 && y == cut ? .05 * n2(a * 23, 5) : 0);
      m.vt(P(a, R_, y), [sin(a) * s, 0, cos(a) * s], a * S.r * .42 + du, y * .42 + k * .13, (s > 0 ? 1 : .55) * sh * (.72 + .28 * smooth(0, 1.2, y)), 0, Y);
    }
    for (let i = 0; i < A.length - 1; i++) { const c = rag((A[i] + A[i + 1]) / 2); if (c >= y1) continue; const a = b0 + i * 2; s > 0 ? m.i.push(a, a + 2, a + 1, a + 2, a + 3, a + 1) : m.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) }
  }
  /* uprights with their bolts, a foundation, the eave */
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; if (a > S.h0 - .05 && a < S.h1 + .05) { m.tube([P(a, S.r + .03, S.hh + .15), P(a, S.r + .03, S.H + .2)], [.035, .035], 5, I, {ur: 1}); continue } m.tube([P(a, S.r + .03, -.3), P(a, S.r + .03, S.H + .2)], [.035, .035], 5, I, {ur: 1}) }
  { const c = m.n; for (let i = 0; i <= n; i++) { const a = i / n * TAU; for (const [q, y, ny] of [[S.r + .30, -.5, 0], [S.r + .30, .07, 0], [S.r + .30, .07, 1], [S.r - .02, .07, 1]]) m.vt(P(a, q, y), ny ? [0, 1, 0] : [sin(a), 0, cos(a)], ny ? sin(a) * q * .5 : a * q * .5, ny ? cos(a) * q * .5 : y * .5, .8, 0, L.STONE) } for (let i = 0; i < n; i++) for (const o of [0, 2]) { const a = c + i * 4 + o; m.i.push(a, a + 4, a + 1, a + 4, a + 5, a + 1) } }
  /* the grain, sunk and grey, run out through the hole */
  { const c = m.n, K = 9; for (let j = 0; j <= K; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = j / K * (S.r - .01), u = sin(a) * q, w = cos(a) * q, y = siloGrain(u, w) + .02 + .03 * n2(u * 3, w * 3); const g = (x, z) => siloGrain(x, z), nx = g(u - .1, w) - g(u + .1, w), nz = g(u, w - .1) - g(u, w + .1); m.vt([u, y, w], norm([nx, .2, nz]), u * .35, w * 5, .55, 0, 35) } for (let j = 0; j < K; j++) for (let i = 0; i < n; i++) { const a = c + j * (n + 1) + i, b = a + n + 1; m.i.push(a, b, a + 1, a + 1, b, b + 1) } }
  /* the roof: tin in twenty sheets, one slipped, round a cap; its underside too */
  const cap = .42; if (g & 4) siloRim(m); else for (const s of [1, -1]) for (let i = 0; i < 20; i++) {
    const a0 = i / 20 * TAU, a1 = (i + 1.04) / 20 * TAU, slip = i == 13 ? .22 : 0, b = m.n, nl = norm([0, 1, S.slope]);
    for (const [a, q] of [[a0, cap], [a1, cap], [a0, S.eave + .06], [a1, S.eave + .06]]) { const y = siloRoof(q + slip) - .015 + (a == a1 ? .012 : 0) - (s < 0 ? .012 : 0); m.vt(P(a, q + slip, y), [sin(a) * nl[2] * s, nl[1] * s, cos(a) * nl[2] * s], (a - a0) * 2.4 + i * .37, q * .4, s > 0 ? .8 + .2 * r() : .5, 0, Y) }
    s > 0 ? m.i.push(b, b + 2, b + 1, b + 1, b + 2, b + 3) : m.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    if (s > 0) m.tube([P(a0, cap, siloRoof(cap) + .01), P(a0, S.eave + .06, siloRoof(S.eave + .06) + .01)], [.022, .022], 5, I, {ur: 1});
  }
  if (!(g & 4)) m.tube([[0, siloRoof(cap) - .05, 0], [0, siloRoof(cap) + .16, 0], [0, siloRoof(cap) + .18, 0], [0, siloRoof(cap) + .36, 0]], [cap + .02, cap + .02, cap + .12, .05], 20, Y, {ur: 3, cap: Y});
  /* the stairs: treads of plank on iron, a bracket under every fourth, a stringer on each side, a rail along the wall */
  const nt = 50, rm = (S.r + S.R) / 2 + .01, hw = (S.R - S.r) / 2 - .03;
  for (let i = 0; i < nt; i++) {
    const a = (i + .5) / nt * S.a1, ro = r(); if (siloGap(a, g)) { r(); r(); r(); continue } const y = siloStair(a) + .02, R_ = rotYXZ(a, (r() - .5) * .03, (ro - .5) * .03);
    box(m, P(a, rm, y - .025), [.155, .022, hw], [cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)], L.PLANK, {ou: r(), us: .9, ao: .75 + .25 * r()});
    if (i % 4 == 2) { m.tube([P(a, S.r + .02, y - .07), P(a, S.R - .02, y - .07)], [.028, .024], 5, I, {ur: 1}); m.tube([P(a, S.R - .12, y - .08), P(a, S.r + .03, max(.02, y - .95))], [.022, .022], 5, I, {ur: 1}) }
  }
  const strip = (q, h, y0) => { const c = m.n, K = 64; for (let i = 0; i <= K; i++) { const a = i / K * S.a1, y = siloStair(a) + y0; for (const s of [1, -1]) for (const v of [0, 1]) m.vt(P(a, q + s * .012, y + v * h), [sin(a) * s, 0, cos(a) * s], a * q * .5, v * .2, .9, 0, I) } for (let i = 0; i < K; i++) { if (siloGap((i + .5) / K * S.a1, g)) continue; const a = c + i * 4; m.i.push(a, a + 4, a + 1, a + 4, a + 5, a + 1, a + 2, a + 3, a + 6, a + 6, a + 3, a + 7) } };
  strip(S.R - .02, .20, -.17); strip(S.r + .10, .16, -.15);
  /* the landing: planks on brackets */
  const nl_ = 20; for (let i = 0; i < nl_; i++) { const a = lerp(S.a1, S.a2, (i + .5) / nl_); if (i == 7) continue; box(m, P(a, rm, S.H - .005 + (r() - .5) * .012), [(S.a2 - S.a1) / nl_ * rm * .5 - .008 + .012, .022, hw + .02], [cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)], L.PLANK, {ou: r(), us: .9, ao: .8 + .2 * r()}); if (i % 5 == 2) { m.tube([P(a, S.r, S.H - .06), P(a, S.R, S.H - .06)], [.032, .03], 5, I, {ur: 1}); m.tube([P(a, S.R - .1, S.H - .08), P(a, S.r + .03, S.H - 1.1)], [.026, .026], 5, I, {ur: 1}) } }
  { const p = [], a0 = max(.1, siloFoot(g) + .05); for (let i = 0; i <= 60; i++) { const a = lerp(a0, S.a2 - .1, i / 60); p.push(P(a, S.r + .085, siloStair(a) + .92)) } m.tube(p, p.map(() => .017), 6, I, {ur: 1}); for (let i = 3; i <= 60; i += 6) { const a = lerp(a0, S.a2 - .1, i / 60), y = siloStair(a) + .92; m.tube([P(a, S.r, y - .05), P(a, S.r + .085, y)], [.010, .010], 4, I, {ur: 1}) } }
  return m;
}
/* one of the low stretches on its own, to come down in pieces (88i) */
function siloStretch(i) {
  const m = new Mesh(), S = SILO, r = rng(31 + i), rm = (S.r + S.R) / 2 + .01, hw = (S.R - S.r) / 2 - .03, P = (a, q, y) => [sin(a) * q, y, cos(a) * q], a0 = i * SILOD, a1 = a0 + SILOD;
  for (let k = 0; k < 50; k++) { const a = (k + .5) / 50 * S.a1; if (a < a0 || a >= a1) continue; box(m, P(a, rm, siloStair(a) - .005), [.155, .022, hw], [cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)], L.PLANK, {ou: r(), us: .9, ao: .85}) }
  for (const q of [S.R - .02, S.r + .10]) { const c = P(a0 + .02, q, siloStair(a0 + .02) - .08), d = P(a1 - .02, q, siloStair(a1 - .02) - .08); m.tube([c, mix3(c, d, .5), d], [.05, .05, .05], 4, 26, {ur: 1, cap: 26}) }
  { const a = a0 + SILOD * .5, y = siloStair(a); if (y > .5) m.tube([P(a, S.R - .12, y - .08), P(a, S.r + .05, max(.05, y - .95))], [.022, .022], 5, 26, {ur: 1, cap: 26}) } return m;
}
/* a flat hay wagon on four old wheels, its pole on the ground */
function wagonMesh() {
  const m = new Mesh(), r = rng(53), D = L.DEAD, P = L.PLANK, I = 26;
  for (let i = 0; i < 9; i++) if (i != 6) board(m, [-.94 + i * .235, .95, -1.95 - r() * .06], [-.94 + i * .235, .95, 1.95 + r() * .06], .22, .04, P, [0, 1, 0], {ou: r()});
  for (const x of [-.55, .55]) board(m, [x, .86, -1.9], [x, .86, 1.9], .09, .13, D, [0, 1, 0], {ou: r()});
  for (const z of [-1.7, -.6, .6, 1.7]) board(m, [-1.02, .915, z], [1.02, .915, z], .08, .05, D, [0, 1, 0], {ou: r()});
  for (const s of [-1, 1]) for (const z of [-1.9, 1.9]) if (s < 0 || z < 0) pole(m, [s * .95, .9, z], [s * 1.02, 1.75, z + (z < 0 ? -.1 : .1)], .035, D, 60 + s + z, {n: 2});
  board(m, [-1.02, 1.45, -1.99], [1.02, 1.48, -1.99], .14, .025, P, [0, 0, 1], {ou: r()});
  for (const z of [-1.25, 1.2]) {
    board(m, [-.98, .47, z], [.98, .47, z], .10, .10, D, [0, 1, 0]); board(m, [0, .5, z], [0, .84, z], .5, .10, D, [0, 0, 1]);
    for (const s of [-1, 1]) {   /* spoked wheels with iron tyres */
      const x = s * 1.03, R_ = .47, ring = []; for (let i = 0; i <= 22; i++) ring.push([x, R_ + cos(i / 22 * TAU) * (R_ - .03), z + sin(i / 22 * TAU) * (R_ - .03)]);
      m.tube(ring, ring.map(() => .036), 6, D, {ur: 1, vs: .8}); m.tube(ring.map(q => [q[0], R_ + (q[1] - R_) * 1.075, z + (q[2] - z) * 1.075]), ring.map(() => .017), 5, I, {ur: 1}); m.tube([[x - .10, R_, z], [x + .10, R_, z]], [.075, .065], 10, D, {ur: 1, cap: I});
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + z; m.tube([[x, R_ + cos(a) * .06, z + sin(a) * .06], [x, R_ + cos(a) * .42, z + sin(a) * .42]], [.020, .016], 5, D, {ur: 1}) }
    }
  }
  pole(m, [0, .46, 1.3], [.12, .06, 3.5], .045, D, 66, {n: 4});
  m.tube([[-.35, 1.44, -1.45], [-.35, 1.44, -.25]], [.47, .47], 18, 35, {ur: 3, vs: .8, cap: 35});   /* one bale left on it */
  return m;
}
/* what stands there until the models come (or if they never do) */
function plainTractor() {
  const m = new Mesh(), I = 26; box(m, [0, 1.05, .5], [.27, .3, .65], I3, L.RUST, {}); box(m, [0, .75, -.2], [.18, .2, .9], I3, I, {}); box(m, [0, 1.1, -.95], [.22, .03, .2], I3, I, {});
  for (const [x, y, z, r, w] of [[-.8, .7, -.8, .7, .16], [.8, .7, -.8, .7, .16], [.7, .36, 1, .36, .09], [-.3, .1, .92, .1, .15]]) m.tube([[x - w, y, z], [x + w, y, z]], [r, r], 18, 21, {ur: 1, cap: 21});
  m.tube([[0, 1.1, -.1], [0, 1.4, -.42]], [.02, .02], 5, I, {ur: 1}); m.tube([[.19, 1, .55], [.19, 1.95, .55]], [.04, .03], 6, I, {ur: 1}); return m;
}
function plainPickup() {
  const m = new Mesh(); box(m, [0, .85, 1.2], [.6, .33, .75], I3, L.RUST, {}); box(m, [0, 1.12, 0], [.78, .58, .6], I3, L.RUST, {}); box(m, [0, .68, -1.42], [.7, .03, .8], I3, L.PLANK, {}); for (const s of [-1, 1]) box(m, [s * .71, .9, -1.42], [.02, .22, .8], I3, L.RUST, {});
  for (const [x, z] of [[-.8, -1.42], [.8, -1.42], [.76, 1.4]]) m.tube([[x - .09, .365, z], [x + .09, .365, z]], [.365, .365], 16, 21, {ur: 1, cap: 21}); return m;
}
Object.assign(PT, {
  silo:    {mesh: siloMesh, r: 3.6, clear: 6.5, col: [], cf: siloPush, sf: siloTop, hf: siloHit, far: 2, foot: [[0, 3.4], [3.4, 0], [0, -3.4], [-3.4, 0]]},
  tractor: {mesh: plainTractor, r: 2, clear: 3.2, col: [[0, .55, .30, .72, 1.34, 1, .35, .42], [0, -.45, .24, .62, .98, 1, .35, .46], [.80, -.80, .19, .72, 1.52, 1], [-.80, -.80, .19, .72, 1.50, 1], [.70, 1.0, .17, .34, .72, 1], [-.36, 1.0, .30, .16, .55, 1], [-1.22, 1.30, .36, .36, .20, 1], [0, 1.08, .29, .14, 1.34, 1]], seats: [[0, 1.12, -.90, 0, .5]], far: 1},
  pickup:  {mesh: plainPickup, r: 2.6, clear: 3.4, col: [[0, -.01, .80, .62, 1.70, 1, .35, .52], [0, 1.22, .50, .68, 1.20, 1, .35, .52], [.72, 1.42, .23, .62, .98, 1], [-.72, 1.42, .23, .62, .98, 1], [0, -1.42, .72, .82, .71, 1, .35, .52], [.72, -1.42, .03, .82, 1.15, 0, .35, .52], [-.72, -1.42, .03, .82, 1.15, 0, .35, .52], [0, -.63, .72, .03, 1.15, 0, .35, .52], [.83, -1.42, .13, .46, .94, 1], [-.83, -1.42, .13, .46, .94, 1], [0, -2.42, .66, .18, .62, 1, .35, .48], [0, 2.04, .84, .10, .57, 1, .35, .52]], far: 1},
  wagon:   {mesh: wagonMesh, r: 2.4, clear: 3.2, col: [[0, 0, 1.04, 1.98, .97, 1, .35, .76], ...[-1.25, 1.2].flatMap(z => [[1.03, z, .06, .46, .94, 0], [-1.03, z, .06, .46, .94, 0], [0, z, .95, .05, .52, 0, 0, .42]]), [0, -1.99, 1.0, .03, 1.52, 0, .35, 1.36], [-.35, -.85, .40, .60, 1.88, 1, .35, .97]], sk: 'wood', far: 1},
});
let SILOS = [];
/* round the barns and cabins, on the farm's own ground; and a few that were left where they stopped */
function farmProps(R, sites, put, free, slope) {
  SILOS = []; const farm = FLD.on, loot = (p, k, u, y, w, o = {}) => { const [x, z] = pW(p, u, w); p.loot = (p.loot || []).concat([[k, x, y, z, o]]) };
  /* room to walk all round it: no bank, no drop, no river's edge beside it */
  const level = (x, z, k) => { const y = terrainH(x, z), n = k == 'silo' ? [[4.6, .9], [7, 1.7], [10, 3.2]] : [[1.3, .2], [3.4, 1.1], [6, 2.4]]; for (const [r, m] of n) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; if (abs(terrainH(x + sin(a) * r, z + cos(a) * r) - y) > m) return false } return true };
  /* (yaw null, the silo: the foot of its stairs and its hole on the side away from the building) */
  const near = (r, k, spots, yaw, o) => { for (const [u, w] of spots) { const [x, z] = toW(r, u, w); if (free(x, z, PT[k].r, r) && slope(x, z) < 1.6 && level(x, z, k)) return put(k, x, z, yaw == null ? atan2(r.x - x, r.z - z) - 3.94 : r.yaw + yaw, o) } return null };
  const barns = sites.filter(s => s.t == 'barn').sort((a, b) => hypot(a.x, a.z) - hypot(b.x, b.z)), first = {silo: 0, tractor: 0, wagon: 0};
  const silo = p => { if (!p) return; SILOS.push(p); first.silo++; const q = R(), a = lerp(SILO.a1, SILO.a2, .72), k = q < .22 ? 'shotgun' : q < .44 ? 'rifle' : q < .62 ? 'revolver' : q < .84 ? 'tq' : 'helm'; loot(p, k, sin(a) * 2.95, SILO.H + .06, cos(a) * 2.95, k == 'shotgun' ? {ammo: 2} : k == 'rifle' ? {ammo: 5} : k == 'revolver' ? {ammo: 6} : {}); if (R() < .6) loot(p, R() < .5 ? 'fork' : 'bar', -.5, 1.0, .3) };
  for (const r of barns) {
    if (!first.silo || R() < (farm ? .75 : .45)) silo(near(r, 'silo', [[-1.5, -13.8], [2.5, -14], [-12.4, -8.4], [12.6, -11.5]], null));
    if (!first.tractor || R() < (farm ? .7 : .4)) { const p = near(r, 'tractor', [[-6.8, 9.6], [6.5, 11.5], [-9.6, 7]], -.6 + R() * 1.2); if (p) { first.tractor++; if (R() < .6) loot(p, 'bar', -1.0, .06, .5) } }
    if (!first.wagon || R() < .5) { const p = near(r, 'wagon', [[7.6, 9.4], [-8.4, 6], [9, 12]], 1.2 + R() * .8); if (p) { first.wagon++; if (R() < .6) loot(p, 'fork', .5, 1.0, .6) } }
  }
  for (const r of sites) if (r.t == 'cabin' && R() < .4 || r.t == 'house' && R() < .8) { const p = near(r, 'pickup', r.t == 'house' ? [[8.2, 7.4], [7.6, 1], [8, -4]] : [[6.4, 5.4], [-6.6, 6.2], [6.8, -1]], .4 + R() * 1.2); if (p) loot(p, R() < .5 ? 'axe' : 'flash', .2, .75, -1.5) }
  /* out where someone left them */
  const lone = (k, n, r0) => { for (let i = 0, t = 0; i < n && t < 240; t++) { const a = R() * TAU, d = r0 + sqrt(R()) * (WORLD_R - 180 - r0), x = cos(a) * d, z = sin(a) * d; if (!free(x, z, PT[k].r + 1) || slope(x, z) > 1.3 || !level(x, z, k)) continue; const p = put(k, x, z, R() * TAU); if (k == 'silo') silo(p); i++ } };
  if (!first.silo) lone('silo', 1, 140); lone('tractor', farm ? 4 : 1, 110); lone('wagon', farm ? 3 : 1, 130); lone('pickup', 1, 160); if (farm) lone('silo', 1, 260);
}
/* what lies on and in them; called once the heights are known */
function farmLoot() { let id = 60000; for (const p of PROPS) for (const [k, x, y, z, o] of p.loot || []) ITEMS.push({id: id++, k, p: [x, p.y + y, z], yaw: hsh(id, 3, 5) * TAU, ...o}) }
