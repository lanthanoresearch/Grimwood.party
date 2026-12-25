/* ===== Nowhere out of its reach (owner messages 222, 226, 244: "just make sure that it can get you no matter where you go") =====
     walls     it climbs the wall of a barn, a cabin, the farmhouse or a silo hand over hand, as it climbs a trunk (45-climb), and hauls
               itself over the edge onto the roof
     the silo  its tin roof gives way under the creature like any other (88m), and whoever is up there goes down with it into the grain
     leaps     the AI loads a leap for the distance and the height it wants, and only where the way through the air is open
     ways      reachHunt: it knows where somebody is and gets no nearer: another way, never the same one twice running */

/* ---------- a wall as a trunk ----------
   The state is the trunk's ('tree', 45-climb): m.tree then says wl (1 flat, 2 the silo), its axis x, z, the foot y, the radius r (a flat wall is a
   very thick trunk), the height H of its upper edge over the foot and ov, how far the eave stands out. All of it goes over the wire as it is. */
const WALLR = 12, WALLUP = 1.2;
const WALLT = new WeakMap();
function wallTrunk(t) { let T = WALLT.get(t); if (!T) { /* (lx, lz: it leans, as a ladder does; dy: its line lies that much lower, so that its face comes out where it should) */ const lx = t.lx || 0, lz = t.lz || 0, dy = t.dy || 0, h = t.H + 1, u = norm([lx, 1, lz]); T = {p: [[t.x - lx, t.y - dy - 1, t.z - lz], [t.x + lx * h, t.y - dy + h, t.z + lz * h]], r: [t.r, t.r], a: [-1, h], u: [u, u], top: max(.3, t.H - WALLUP), key: 'w' + t.x + ',' + t.z, reach: t.r + hypot(lx, lz) * h}; WALLT.set(t, T) } return T }
/* the last of it is a pull-up: slower, its whole weight on its arms */
const wallPull = (m, T) => lerp(1, .5, smooth(T.top - 1.3, T.top - .2, m.tax || 0)) * (m.st < .25 ? .3 : 1);
/* its holds: a shoulder's width apart on the flat, and at the top the edge itself, out where the eave is */
const wallGrip = (t, k, grip) => t.wl == 3 ? /* the poles of a ladder (88q) */(a, ang, sg, out) => grip(min(a, (t.H + .9) / k), .25 / t.r, sg, out * .6) : (a, ang, sg, out) => { const E = t.H / k, q = smooth(E - .55, E - .05, a); return grip(min(a, E + .03), (.2 + .22 * ang) * k / t.r, sg, out + q * (t.ov || 0) / k) };
const wallFace = (r, k, c, t, sg, H) => {   /* the wall k (u or w) = c of a building at t along it, seen from the side sg */
  const [x, z] = toW(r, ...(k == 'u' ? [c, t] : [t, c])), [ax, az] = toW(r, ...(k == 'u' ? [c + sg, t] : [t, c + sg])), n = [ax - x, az - z], [ox, oz] = toW(r, ...(k == 'u' ? [c + sg * 1.35, t] : [t, c + sg * 1.35])), y = terrainH(ox, oz);
  return {r, n, at: [ox, y, oz], t: {x: x - n[0] * WALLR, z: z - n[1] * WALLR, y, r: WALLR, H: r.h + H - y, ov: .22, wl: 1, sp: -1}, in: toW(r, ...(k == 'u' ? [c - sg * 1.1, t] : [t, c - sg * 1.1])), Y: r.h + H};
};
/* does the wall stand there, whole, over the creature's width? */
const wallWhole = (r, k, c, t) => { const [i, j] = k == 'u' ? [0, 1] : [1, 0]; return segR(r).some(s => abs(s[i] - c) < .02 && abs(s[i + 2] - c) < .02 && min(s[j], s[j + 2]) < t - .6 && max(s[j], s[j + 2]) > t + .6) };
/* the walls of a building one can climb from outside, near (u, w) in its own frame: [k, c, along, side, height of the edge] */
function wallSides(r, u, w) {
  const B = HOUSE[r.t], L = clamp(w, -B.l + .9, B.l - .9), U = clamp(u, -B.w + 1, B.w - 1), o = []; for (const s of [1, -1]) for (const d of [0, 1.6, -1.6, 3.2, -3.2]) { const t = L + d; if (abs(t) <= B.l - .85 && wallWhole(r, 'u', s * B.w, t)) o.push(['u', s * B.w, t, s, B.h + .08]) }
  if (wallWhole(r, 'w', -B.l, U)) o.push(['w', -B.l, U, -1, roofLine(B, U) + .08]); return o;
}
/* the wall right in front of it (within R of its middle), or null */
function wallNear(m, R) {
  if (m.tool || m.state != 'ok') return null; const f = dirOf(m.yaw);
  for (const P of SILOS) {
    const [u, w] = pL(P, m.pos[0], m.pos[2]), d = hypot(u, w), a = siloA(u, w), y = m.pos[1] - P.y; if (d < SILO.r + .2 || d > SILO.r + R || y < -1 || y > SILO.H - 1.5) continue;
    const g = carG(P), t = siloStair(a, g); if (a > SILO.a1 - .2 && a < SILO.a2 || t != null && t > y + .6 || y < SILO.hh && siloHole(a, -.25)) return null;   /* (the landing or the stairs are over its head, or the hole before it) */
    const [ox, oz] = pW(P, sin(a), cos(a)), n = [ox - P.x, oz - P.z], k = pW(P, sin(a) * (g & 4 ? 1.2 : 1.6), cos(a) * (g & 4 ? 1.2 : 1.6)); return {P, n, t: {x: P.x, z: P.z, y: P.y, r: SILO.r, H: SILO.H + .25, ov: .2, wl: 2, sp: -1}, in: k, Y: P.y + SILO.H + .3};
  }
  const r = structAt(m.pos[0], m.pos[2]), B = r && HOUSE[r.t]; if (!B) return null; const [u, w] = toLoc(r, m.pos[0], m.pos[2]); if (m.pos[1] > r.h + 1.2 || abs(u) < B.w && abs(w) < B.l) return null;
  let b = null; if (abs(u) > B.w && abs(u) < B.w + R && abs(w) < B.l - .5) b = ['u', Math.sign(u) * B.w, w, Math.sign(u), B.h + .08]; else if (w < -B.l && w > -B.l - R && abs(u) < B.w - .6) b = ['w', -B.l, u, -1, roofLine(B, u) + .08];
  if (!b || !wallWhole(r, b[0], b[1], b[2])) return null; const W = wallFace(r, ...b); return f[0] * W.n[0] + f[2] * W.n[1] < .1 || m.ai ? W : null;
}
function wallLatch(m, w) {
  setState(m, 'tree'); m.tree = {...w.t}; for (const k of ['x', 'y', 'z', 'H']) m.tree[k] = round(m.tree[k] * 1000) / 1000; m.wlO = {p: w.in, y: w.Y, n: w.n}; m.anim = null; m.charge = 0;
  const T = trunkOf(m.tree); m.tax = clamp(m.pos[1] - m.tree.y, .05, T.top); m.ta = atan2(w.n[0], w.n[1]); m.tn = [w.n[0], w.n[1]]; m.tr = m.tree.r; m.vel = [0, 0, 0]; m.wv = [0, 0]; m.ground = false; m.cp = 0; emit('snd', {n: 'latch', p: m.pos, id: m.id}); emit('snd', {n: 'crackb', p: m.pos, v: .5});
}
/* over the edge: one last heave, up and in */
function wallOver(m) {
  const o = m.wlO, n = m.tn; setState(m, 'ok'); m.ground = false; m.vel = [-n[0] * .6, 8.2, -n[1] * .6]; m.wv = [0, 0]; m.noLatch = .9; m.leapT = 0; m.hvO = o && {...o, t: G.t + 1.1}; emit('snd', {n: 'mswing', p: m.pos, id: m.id}); emit('snd', {n: 'crackb', p: m.pos, v: .8});
}
/* (in the air over the edge: in, once its feet are clear of it) */
{ const f = monPounce; monPounce = (m, dt) => { const r = f(m, dt), o = m.hvO; if (o) { if (m.ground || G.t > o.t || m.state != 'ok') m.hvO = null; else { const k = m.pos[1] > o.y - .1 ? 3.6 : .5, x = o.p[0] - m.pos[0], z = o.p[1] - m.pos[2], l = hypot(x, z) || 1, v = min(k, l * 6); m.vel[0] = damp(m.vel[0], x / l * v, 16, dt); m.vel[2] = damp(m.vel[2], z / l * v, 16, dt); m.wv = [m.vel[0], m.vel[2]] } } return r } }

/* ---------- the roof of a silo ---------- */
function siloHost(dt) {
  if (!G.host || G.phase != 'play') return; for (const m of G.ents) {
    if (!m.mon || m.state != 'ok') continue; const P = SILOS.find(P => abs(P.x - m.pos[0]) < 4 && abs(P.z - m.pos[2]) < 4); if (!P || carG(P) & 4) { m.srT = 0; continue }
    const r = hypot(P.x - m.pos[0], P.z - m.pos[2]), y = m.pos[1] - P.y; if (!m.ground) { m.srV = min(m.srV || 0, m.vel[1]); continue } if (r > SILO.r - .1 || abs(y - siloRoof(r)) > .5) { m.srT = 0; m.srV = 0; continue }
    const hard = (m.srV || 0) < -5.5; m.srV = 0; m.srT = (m.srT || 0) + dt; const at = [...m.pos]; if (!(m.rfS > G.t)) { m.rfS = G.t + .5; emit('snd', {n: 'crackb', p: at, v: .7}); emit('snd', {n: 'clang', p: at, v: .8}) } if (!hard && m.srT < .8) continue; m.srT = 0; siloCave(P, m);
  }
}
function siloCave(P, m) {
  const d = m ? norm([m.pos[0] - P.x, 0, m.pos[2] - P.z]) : [1, 0, 0]; if (!carDo(P, 4, d[0], d[2], 1)) return false; emit('car', {k: P.id, b: 4, d: [r2(d[0]), r2(d[2])], v: 1});
  const at = [P.x, P.y + SILO.H + .6, P.z]; for (const n of ['crackb', 'crunch', 'clang', 'crunch', 'thud']) emit('snd', {n, p: at, v: 1});
  /* everything on it goes down with it: the creature, whoever it was after, what lay there */
  for (const e of G.ents) { const r = hypot(e.pos[0] - P.x, e.pos[2] - P.z), y = e.pos[1] - P.y; if (r > SILO.eave || y < SILO.H - .4) continue; if (r > SILO.r - .05 && siloStair(siloA(...pL(P, e.pos[0], e.pos[2])), carG(P)) == SILO.H) continue;
    const k = r > 1.4 ? 1.3 / r : 1; if (e.mon) { e.rfIn = {x: P.x + (e.pos[0] - P.x) * k, z: P.z + (e.pos[2] - P.z) * k, t: G.t + 1.2}; e.vel = [0, -1, 0]; e.wv = [0, 0]; e.ground = false; continue }
    e.vel = [(P.x - e.pos[0]) * .5 * (r > 1.4 ? 1 : 0), -.5, (P.z - e.pos[2]) * .5 * (r > 1.4 ? 1 : 0)]; e.pos[0] = P.x + (e.pos[0] - P.x) * k; e.pos[2] = P.z + (e.pos[2] - P.z) * k; e.wv = [0, 0]; e.ground = false; e.fallY = e.pos[1]; if (e.state == 'ok') { fall(e, 'trip'); scream(e, 1) } }
  for (const it of G.items) if (!it.fly && !it.stuck && it.p && hypot(it.p[0] - P.x, it.p[2] - P.z) < SILO.r && it.p[1] > P.y + SILO.H - .3) { it.v = [0, -.3, 0]; it.w = 3; it.thr = 0; launchItem(it, m && m.id) }
  /* tin and iron come down on whoever is inside */
  for (const e of G.ents) if (!e.mon && alive(e) && e.state == 'ok' && hypot(e.pos[0] - P.x, e.pos[2] - P.z) < SILO.r - .2 && e.pos[1] < P.y + 4) { e.life -= 9; e.hurtT = G.t; e.lastHow = 'fell'; if (e.life <= 0) killH(e, 'fell', 1); else { fall(e, 'trip'); emit('snd', {n: 'hurt', p: e.pos, id: e.id}) } }
  return true;
}
{ const f = smashHost; smashHost = dt => { f(dt); siloHost(dt) } }
/* the grain takes some of a fall */
const inSilo = p => SILOS.some(P => hypot(p[0] - P.x, p[2] - P.z) < SILO.r && p[1] - P.y < 3);
function siloSoft(p) { return inSilo(p) ? .68 : 1 }
{ const f = wCush; wCush = e => f(e) * siloSoft(e.pos) }

/* the picture: what stays of the sheets round the edge, torn, two of them hanging in; and the sheets that come down */
function siloSheet(m, a0, a1, q0, q1, y0, y1, r, dq = 0) {
  const Y = L.RUST, S = SILO, P = (a, q, y) => [sin(a) * q, y, cos(a) * q], N = 6, nl = norm([0, 1, S.slope]); for (const s of [1, -1]) { const b = m.n; for (let i = 0; i <= N; i++) { const a = lerp(a0, a1, i / N), e = dq * (hash1(a * 53) - .5), qi = q0 + e; for (const [q, y] of [[qi, y0 - e * S.slope], [q1, y1]]) m.vt(P(a, q, y - (s < 0 ? .012 : 0)), [sin(a) * nl[2] * s, nl[1] * s, cos(a) * nl[2] * s], (a - a0) * 2.4 + r * .37, q * .4, s > 0 ? .8 + .2 * r : .5, 0, Y) } for (let i = 0; i < N; i++) { const a = b + i * 2; s > 0 ? m.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) : m.i.push(a, a + 2, a + 1, a + 2, a + 3, a + 1) } }
}
const hash1 = x => { const v = sin(x * 127.1) * 43758.5453; return v - floor(v) };
function siloRim(m) {
  const S = SILO, r = rng(41); for (let i = 0; i < 20; i++) { const a0 = i / 20 * TAU, a1 = (i + 1.04) / 20 * TAU, q = 2.02 + r() * .3, o = r(); siloSheet(m, a0, a1, q, S.eave + .06, siloRoof(q) - .015, siloRoof(S.eave + .06) - .015, o, .22); m.tube([[sin(a0) * q, siloRoof(q) + .01, cos(a0) * q], [sin(a0) * (S.eave + .06), siloRoof(S.eave + .06) + .01, cos(a0) * (S.eave + .06)]], [.022, .022], 5, 26, {ur: 1});
    if (i % 6 == 2) { /* bent in and hanging by its edge */ const l = .9 + r() * .8; siloSheet(m, a0 + .03, a1 - .05, q - .28 - r() * .2, q + .02, siloRoof(q) - l, siloRoof(q) - .02, o, .16) } }
}
function siloRoofPieces() {
  const m = new Mesh(), r = rng(43), cap = .42; for (let i = 0; i < 10; i++) { const a0 = i / 10 * TAU + .02, q1 = 2.0 + r() * .2, cut = 1 + r() * .5; siloSheet(m, a0, a0 + .6, cap, cut, siloRoof(cap), siloRoof(cut), r(), .1); siloSheet(m, a0, a0 + .6, cut + .02, q1, siloRoof(cut), siloRoof(q1), r(), .16) }
  m.tube([[0, siloRoof(cap) + .02, 0], [0, siloRoof(cap) + .18, 0], [0, siloRoof(cap) + .36, 0]], [cap + .02, cap + .12, .05], 14, L.RUST, {ur: 3, cap: L.RUST});
  const L_ = snapParts(meshParts(m), rng(47), 0, {top: 22, cap: 26}); for (const p of L_) p.g = p.m.build(); return L_;
}

/* ---------- a leap that lands where it wants to ----------
   How far one with so much loaded (c, 0 to 1) and so steep a look (p) carries before it comes down dy higher (40-sim monsterStep: the push; moveBody:
   the air), or 0. It used to load by a rule of thumb and flew ten metres past whoever stood still. */
function leapFar(c, p, dy) { const vy = 6.5 + 8.5 * c + max(0, sin(p)) * 4, q = vy * vy - 40 * dy; if (q <= 0) return 0; const t = (vy + sqrt(q)) / 20, v = 5 + 11 * c; return v * t - (v > 8.6 ? 1.1 * t * t : 0) }
/* is the way through the air open, from o to T? What it is after may stand on something: the last bit does not count */
function leapOpen(o, T, c, p) {
  const d = dist2(o, T), dx = (T[0] - o[0]) / d, dz = (T[2] - o[2]) / d, vy = 6.5 + 8.5 * c + max(0, sin(p)) * 4, v = 5 + 11 * c; let a = [o[0], o[1] + 1.6, o[2]];
  for (let t = .1; t < 2.4; t += .1) {
    const s = v * t; if (s > d - 1.3) return true; const x = o[0] + dx * s, z = o[2] + dz * s, y = o[1] + vy * t - 10 * t * t, b = [x, y + 1.6, z]; let no = y < terrainH(x, z) - .3 || propHit([x, y + .5, z], .5) || propHit(b, .5) || wallCut(a, b);
    if (!no) { const r = structAt(x, z), B = r && HOUSE[r.t]; if (B) { const [u, w] = toLoc(r, x, z); if (abs(u) < B.w + .5 && abs(w) < B.l + .5 && y < r.h + roofLine(B, u) + .1) no = true } }
    if (!no) treesNear(x, z, q => { if (y < q.y + q.H * .8 && hypot(q.x - x, q.z - z) < q.r + .8) no = true }); if (no) return false; a = b;
  }
  return false;
}
/* the leap from o that comes down on T: {c, p}, or null */
function leapPlan(o, T, run = 0) {
  const dy = T[1] - o[1], d = dist2(o, T) - .8; if (d < 2.5) return null; for (const p of dy > 1.2 ? [.9, .3] : [0]) for (let c = .36; c <= 1; c += .08) if (leapFar(c, p, dy) >= d - run * c) return leapOpen(o, T, c, p) ? {c, p} : null; return null;
}
/* loading and letting go. true: at it */
function leapDo(m, A, I, T) {
  const L = A.lj; if (!L) return false; if (!m.ground || m.state != 'ok' || G.t > L.t + 1.6) { A.lj = null; return false }
  const dx = T[0] - m.pos[0], dz = T[2] - m.pos[2], d = hypot(dx, dz) || 1, a = atan2(dx, dz); A.wy = a; I.pitch = A.wp = L.p; if (L.run) { I.mx = dx / d; I.mz = dz / d; I.run = 1 } else { I.mx = I.mz = 0; I.yaw = I.yaw + clamp(wrapA(a - I.yaw), -.25, .25); if (abs(wrapA(a - m.yaw)) > .3 && !(m.charge > 0)) { I.jumpHeld = 0; return true } }
  I.jumpHeld = 1; if (leapFar(max(.35, m.charge || 0), L.p, T[1] - m.pos[1]) >= (d - .8) * L.k || m.charge >= 1) { if (m.charge > 0) { I.jumpHeld = 0; I.yaw = a; A.lj = null } } return true;
}
/* how well it judges it: easy nights less so */
const leapEye = () => 1 + (r01() - .3) * [.7, .3, .14, .06][hardOf()];

/* ---------- the ways to somebody ---------- */
/* on whose roof are they? */
function roofOf(p) { const r = structAt(p[0], p[2]), B = r && HOUSE[r.t]; if (!B) return null; const [u, w] = toLoc(r, p[0], p[2]); return abs(u) < B.w + .4 && abs(w) < B.l + .4 && p[1] > r.h + roofLine(B, u) - .5 ? r : null }
const roomFor = q => { const c = collide([...q], .75); return hypot(c[0] - q[0], c[2] - q[2]) < .3 };
/* can: how good it looks from here (0: not at all); go: one step of it, false when it is over */
const WAYS = {
  /* up the wall of what they stand on */
  wall: {
    can(m, A, h, X) {
      if (!X.r) return 0; const l = toLoc(X.r, h.pos[0], h.pos[2]), no = X.wno || (X.wno = []); let b = null, bs = 1e9;
      for (const q of wallSides(X.r, ...l)) { const F = wallFace(X.r, ...q); if (F.t.H < 1.6 || F.t.H > 9 || !roomFor(F.at) || no.some(n => dist2(n, F.at) < 1.5)) continue; const s = dist2(F.at, m.pos) + dist2(F.at, h.pos) * .8; if (s < bs) { bs = s; b = F } }
      X.F = b; return b ? 3.2 : 0;
    },
    go(m, A, I, h, X) {
      const F = X.F, d = dist2(F.at, m.pos), y = atan2(-F.n[0], -F.n[1]); if (G.t - X.w0 > 12) { X.wno.push(F.at); return false }
      if (d > .9 && !X.on) { go(m, I, F.at, d > 4, .4); A.wy = atan2(I.mx, I.mz); return true } X.on = 1; A.wy = y; A.wp = .5; const u = (m.pos[0] - F.at[0]) * F.n[0] + (m.pos[2] - F.at[2]) * F.n[1]; if (d > 2) { X.on = 0; return true }
      I.mx = -F.n[0]; I.mz = -F.n[1]; I.run = 0; if (abs(wrapA(m.yaw - y)) > .5) return true; if (u > .3 && hypot(m.vel[0], m.vel[2]) > .3) return true; wallLatch(m, F); A.up = 0; return false;
    }
  },
  /* a leap up on to it, from where the air is open */
  leap: {
    can(m, A, h, X) {
      const T = h.pos, dy = T[1] - m.pos[1]; if (dy > 7 || dy < -9) return 0; let P = leapPlan(m.pos, T); X.L = P && {...P, at: null}; if (P) return 3;
      let b = null, bs = 1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2, R = 6.5 + (i % 3) * 1.8, x = T[0] + sin(a) * R, z = T[2] + cos(a) * R, y = terrainH(x, z), q = [x, y, z], s = dist2(q, m.pos); if (s > bs || structAt(x, z) && roofOf([x, y + 9, z]) || !roomFor(q) || waterAt(x, z) > y + .6) continue; P = leapPlan(q, T); if (P) { bs = s; b = {...P, at: q} } }
      X.L = b; return b ? 2.6 : 0;
    },
    go(m, A, I, h, X) {
      const L = X.L; if (G.t - X.w0 > 11) return false; if (X.up) return !m.ground || G.t < X.up + .3; if (L.at && !A.lj) { if (!go(m, I, L.at, dist2(L.at, m.pos) > 4, .9)) { A.wy = atan2(I.mx, I.mz); return true } L.at = null }
      if (!A.lj) { const P = leapPlan(m.pos, h.pos); if (!P) return false; A.lj = {t: G.t, p: P.p, k: 1, run: 0} } if (!leapDo(m, A, I, h.pos) || !A.lj) X.up = G.t; return true;
    }
  },
  /* from under them: both fists up through the boards */
  under: {
    can(m, A, h, X) { const r = X.r; if (!r || r.t == 'barn') return 0; const B = HOUSE[r.t], [u, w] = toLoc(r, h.pos[0], h.pos[2]); if (roofLine(B, u) > 4.7 || abs(u) > B.w - .5 || abs(w) > B.l - .5) return 0; const q = toLoc(r, m.pos[0], m.pos[2]); return abs(q[0]) < B.w && abs(q[1]) < B.l && m.pos[1] < r.h + 1.5 ? 4.5 : 1.8 },
    go(m, A, I, h, X) {
      const r = X.r, T = [h.pos[0], r.h, h.pos[2]], a = m.anim; if (G.t - X.w0 > 12) return false; A.wp = 1; if (a && a.n == 'smash') { I.ah = a.t < .3 ? 1 : 0; if (!X.br && a.t > .24) { X.br = 1; roofBreak(r, ...toLoc(r, h.pos[0], h.pos[2]), null) } return true } if (X.br) return false;
      if (dist2(T, m.pos) > 1 || m.pos[1] > r.h + 1.5) { go(m, I, T, dist2(T, m.pos) > 5, .7); return true } if (a && a.n == 'claw') I.ah = 1; else if (!a && !(m.cd > 0)) { I.atk = 1; I.ah = 1 } return true;
    }
  },
  /* they stand higher than its head, but not higher than its hands: up, take hold, and pull */
  reach: {
    can(m, A, h, X) {
      const T = h.pos; if (X.r && X.r.t != 'cabin' || T[1] - terrainH(T[0], T[2]) < 1.2) return 0; let b = null, bs = 1e9;
      for (let i = 0; i < 24; i++) { const a = i / 12 * TAU, R = i < 12 ? 1.75 : 2.2, x = T[0] + sin(a) * R, z = T[2] + cos(a) * R, y = surf(x, z, m.pos[1] + 1), q = [x, y, z]; if (T[1] - y > 3.4 || T[1] - y < -1 || !roomFor(q) || !monCanTouch({pos: q}, h)) continue; const s = dist2(q, m.pos); if (s < bs) { bs = s; b = q } }
      X.R = b; return b ? 3.4 : 0;
    },
    go(m, A, I, h, X) {
      if (G.t - X.w0 > 8 || (X.gn || 0) > 2) return false; const d = dist2(X.R, m.pos), [a, b] = lookAt(m, h.pos, .9); if (d > .8 && !m.anim) { go(m, I, X.R, d > 5, .5); A.wy = atan2(I.mx, I.mz); return true }
      A.wy = a; A.wp = clamp(b, -1, 1); if (!m.anim && !(m.cd > 0) && abs(wrapA(a - m.yaw)) < .5) { X.gn = (X.gn || 0) + 1; A.aim = null; if (X.gn == 2) I.atk = 1; else I.grab = 1 } return true;
    }
  },
  /* what they are on, in or behind comes apart */
  smash: {
    can(m, A, h, X) {
      const no = X.sno || (X.sno = new Set()), ok = P => BREAKS[P.k] && !smashList().has(P.id) && !no.has(P); let P = propsAt(h.pos[0], h.pos[2]).find(P => ok(P) && smashGap(P, h.pos[0], h.pos[1], h.pos[2], .6) < .4);
      if (!P) { const d = dist2(m.pos, h.pos); for (let s = .6; s < min(d, 9) && !P; s += .6) { const q = mix3(m.pos, h.pos, s / d); P = propsAt(q[0], q[2]).find(P => ok(P) && abs(P.y - q[1]) < 2.5 && smashGap(P, q[0], q[1], q[2], .5) < .5) } } X.P = P; return P ? 2.4 : 0;
    },
    go(m, A, I, h, X) { const P = X.P; if (smashList().has(P.id)) return false; if (G.t - X.w0 > 7) { X.sno.add(P); return false } const T = [P.x, P.y, P.z], d = dist2(T, m.pos); go(m, I, T, d > 4, .2); A.wy = atan2(T[0] - m.pos[0], T[2] - m.pos[2]); A.wp = -.1; if (d < PT[P.k].r + 1.6) { if (!m.anim && !(m.cd > 0)) I.atk = 1; I.ah = 1 } return true }
  },
  /* the wall between: it comes through it */
  through: { can(m, A, h, X) { return !X.r && wallMet(m.pos, h.pos) ? 2.8 : 0 }, go(m, A, I, h, X, face, set) { if (!X.wl) { X.wl = 1; A.wl = null; A.wlF = 1 } if (G.t - X.w0 > 16) return false; const r = wallHunt(m, A, I, h, face, set); A.wlF = 0; return r } },
  /* something heavy at them */
  hurl: { can(m, A, h, X) { return m.ground && !(A.nt > G.t) ? 1.4 : 0 }, go(m, A, I, h, X, face, set) { if (X.h1) return false; X.h1 = 1; set('fetch'); return false } },
  /* and from another side */
  round: { can() { return .6 }, go(m, A, I, h, X) { if (!X.D) { X.D = 1; A.dto = null; const o = aiDetour(m, h.pos); if (!o) return false; X.q = o.p } if (G.t - X.w0 > 5 || go(m, I, X.q, true, 1.5)) return false; A.wy = atan2(I.mx, I.mz); return true } },
};
/* Called while it is after somebody it knows the place of. Up on a roof: at once the way that fits. Anybody else: when it has got no nearer for a few seconds. */
function reachHunt(m, A, I, h, K, face, set) {
  if (A.mode != 'strike' || m.tool || m.state != 'ok' || K.q < 1 || G.t - K.t > 8) { if (A.rx && G.t - (A.rx.l || 0) > 12) A.rx = null; if (A.rx) A.rx.way = null; return false }
  if (m.ground && inSilo(m.pos) && !inSilo(h.pos)) { go(m, I, h.pos, false, 1); A.wy = atan2(I.mx, I.mz); A.why = 'out of the silo'; return true }   /* (out by its hole, not against its wall) */
  let X = A.rx; if (!X || X.id != h.id || dist(X.p, h.pos) > 4) X = A.rx = {id: h.id, p: [...h.pos], t: G.t, best: 1e9, n: {}}; X.l = G.t; const gap = dist(m.pos, h.pos), near = gap < 3 && abs(h.pos[1] - m.pos[1]) < 2.2 && monCanTouch(m, h);
  if (gap < X.best - .7) { X.best = gap; X.t = G.t } if (near && !X.way) { X.t = max(X.t, G.t - 2.5); return false }
  if (X.way) { X.way = X.way && WAYS[X.way].go(m, A, I, h, X, face, set) ? X.way : null; if (X.way) { A.why = 'way ' + X.way; return true } X.t = G.t - (X.r ? 2.6 : 1); X.best = dist(m.pos, h.pos); A.lj = null; return false }
  if (!m.ground || m.anim) return false; X.r = roofOf(h.pos); if (X.r && roofOf(m.pos) == X.r && !(G.t - X.t > 3)) return false; if (G.t - X.t < (X.r && !X.any ? 0 : 3.2)) return false;
  let b = null, bs = -9; for (const k in WAYS) { const c = WAYS[k].can(m, A, h, X); if (!c) continue; const s = c - 1.7 * (X.n[k] || 0) - (X.last == k ? 1.5 : 0) + r01() * .5; if (s > bs) { bs = s; b = k } }
  X.any = 1; X.t = G.t; if (!b) return false; X.n[b] = (X.n[b] || 0) + 1; X.last = X.way = b; X.w0 = G.t; for (const k of ['on', 'up', 'br', 'gn', 'wl', 'h1', 'D']) X[k] = 0; A.dto = null; return reachHunt(m, A, I, h, K, face, set);
}
/* on a wall: up it, or off it again on to whoever came down meanwhile */
function wallClimbAI(m, A, I, h, tp) { A.why = 'climb'; A.wy = atan2(-m.tn[0], -m.tn[1]); A.wp = .5; I.fw = 1; A.up = 0; if (m.st > 1 && h.pos[1] < m.pos[1] - 2.2 && dist2(h.pos, m.pos) < 11) { if (dist2(h.pos, m.pos) > 3) leapAt(m, A, I, h, tp); else I.crouch = 1 } else if (m.st > 9) I.crouch = 1 }
