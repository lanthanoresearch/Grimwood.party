/* ===== Holes in walls (owner message 197: "the monster can break nearly everything") =====
   A blow, both fists or a run at the wall of a barn, a cabin or the farmhouse tears a hole in it, wide enough for the creature. The
   boards are the building's own: each is torn across where the hole's edge meets it, the middles fly inward and stay on the floor.
   The corners always stand, so the roof stays up. One list says what is open (wallsOf): what stops you, what stops a look, a
   voice or a blow, the way the computer's people and the creature walk, and the picture all come from it. */
const WALL_TOUGH = {barn: 1.8, house: 2.6, inner: 1.4, cabin: 5.4};
/* the walls of each building: [lies across 'u' or 'w', where, from, to, which way is outside (0: inside the house)] */
const WALL_RUN = (() => { const four = B => [['u', -B.l, -B.w, B.w, -1], ['u', B.l, -B.w, B.w, 1], ['w', -B.w, -B.l, B.l, -1], ['w', B.w, -B.l, B.l, 1]]; return {barn: four(BARN), cabin: four(CABIN), house: FARMH.walls.map(w => w.slice(0, 5))} })();
/* where a hole's middle cannot be: posts, another wall that meets this one, the chimney, the stove: [wall, where, how far from it] */
const WALL_KEEP = {barn: [[0, 0, 1.3], [2, 0, 1.3], [3, 0, 1.3]], cabin: [[3, 1.9, 1.5]], house: [[3, 1.2, 1.8], [1, .6, 1.24], [2, -.4, 1.24], [3, -.4, 1.24], [4, .6, 1.24]]};
/* the doors that stand open beside a wall (they go with it): the same lines that stop you (20-world SEG) */
const WALL_LEAF = {barn: barnSeg.slice(-2), cabin: cabinSeg.slice(-1), house: FARMH.leaf};
const WALL_Y = {barn: [.06, 2.62], cabin: [0, 2.12], house: [.18, 2.5]}, WALL_HW = 1.12;
/* what is built into them (a table, a bed) and drawn with them: [x, z, half width, half length, top, how much it takes, 1: a post, it carries (88u)]. In the lists it is wall number 100 and up */
const WALL_FIT = {barn: [[2.9, -3.6, .8, 1.6, .5, 1.6], ...[-4.48, 0, 4.48].flatMap(x => [-6.45, 0, 6.45].filter(z => x || z < 1).map(z => [x, z, .11, .11, 3.3, 2.5, 1]))], cabin: [[1.75, -2.2, .72, .95, .66, 2], [-1.8, -1.2, .55, .85, .75, 1.4], [-1.2, .4, .18, .18, .42, .4]], house: []};
const wallKey = r => (r.i + 500) * 1000 + r.j + 500;
/* this night's broken walls: building -> {r, holes, seg, box, hol, way, dm} */
function wallsOf() { if (!PROPS.walls) PROPS.walls = new Map(); return PROPS.walls }
const wallOf = r => { const W = PROPS.walls; return W && W.size ? W.get(wallKey(r)) : null };
function segR(r) { const w = wallOf(r); return w && w.seg || SEG[r.t] }
function boxR(r) { if (r && r.t == 'wreck' && carG(r) & 1) return CAR_BOX; const w = r && wallOf(r); return w && w.box || BOXES }
/* openings with something over or under them [u, w, u, w, sill, lintel] */
function holR(r) { const w = wallOf(r); return w && w.hol || (r.t == 'house' ? FARMH_HOLE : []) }
const wallPt = (k, c, t) => k == 'u' ? [t, c] : [c, t];

/* where a hole goes when wall n is struck at t: [from, to], a whole window or door beside it goes too */
function wallSpan(r, n, t) {
  const [k, c, a, b] = WALL_RUN[r.t][n], hit = t; for (const [m, q, d] of WALL_KEEP[r.t]) if (m == n && abs(t - q) < d) t = q + (t < q ? -d : d);
  let t0 = max(a + .32, t - WALL_HW), t1 = min(b - .32, t + WALL_HW); if (t1 - t0 < 2.1) { if (t0 < a + .4) t1 = t0 + 2.1; else t0 = t1 - 2.1 }
  const L = segR(r).filter(s => wallOn(s, k, c)).map(s => k == 'u' ? [min(s[0], s[2]), max(s[0], s[2])] : [min(s[1], s[3]), max(s[1], s[3])]).sort((p, q) => p[0] - q[0]);
  /* what is left between two openings must be worth calling a wall */
  for (let i = 0; i < L.length - 1; i++) { const [g0, g1] = [L[i][1], L[i + 1][0]]; if (g1 - g0 < 1.1 && g1 > t0 - .3 && g0 < t1 + .3) { t0 = min(t0, g0); t1 = max(t1, g1) } }
  for (const [p, q] of L) { if (p < t0 && q > t0 && t0 - p < .4 && p > a + .3) t0 = p; if (q > t1 && p < t1 && q - t1 < .4 && q < b - .3) t1 = q }
  /* all of that is gone already: what still stands there, by a corner, a post or another wall, goes too (every wall can be knocked down) */
  if (!L.some(([p, q]) => min(q, t1) - max(p, t0) > .12)) { const m = L.find(([p, q]) => hit > p - .05 && hit < q + .05); if (m) return [max(m[0], min(hit - WALL_HW, m[1] - 2 * WALL_HW)), min(m[1], max(hit + WALL_HW, m[0] + 2 * WALL_HW))] }
  return [t0, t1];
}
const wallOn = (s, k, c) => k == 'u' ? abs(s[1] - c) < 1e-6 && abs(s[3] - c) < 1e-6 : abs(s[0] - c) < 1e-6 && abs(s[2] - c) < 1e-6;
/* the door leaves a hole takes with it */
function wallLeaves(t, n, t0, t1) {
  const [k, c] = WALL_RUN[t][n], T = k == 'u' ? 0 : 1; if (!WALL_RUN[t][n][4]) return [];
  return WALL_LEAF[t].filter(l => { const p = [l[T], l[T + 2]], q = [l[1 - T], l[3 - T]]; return min(abs(q[0] - c), abs(q[1] - c)) < .45 && min(...p) < t1 + .04 && max(...p) > t0 - .04 });
}
/* the hole is there from now on (everybody; old: it was there when you came) */
function wallDo(r, n, t0, t1, dx, dz, v, old) {
  if (n >= 300) return !!r && !!WALL_RUN[r.t] && downDo(r, n, t0, dx, dz, v, old);   /* all of it (88u) */
  if (n >= 200) return !!r && roofDo(r, n, t0, t1, dx, dz, v, old);   /* a piece of the roof (88m) */
  if (!r || !WALL_RUN[r.t] || !(n < 100 ? WALL_RUN[r.t][n] : WALL_FIT[r.t][n - 100])) return false; smashList(); const M = wallsOf(), key = wallKey(r); let W = M.get(key); if (!W) M.set(key, W = {r, holes: [], dm: {}, g: null});
  if (n >= 100) { const F = WALL_FIT[r.t][n - 100]; if (W.holes.some(h => h.n == n)) return false; const hole = {n, t0, t1, d: [dx, dz], v, lv: []}; W.holes.push(hole); W.box = boxR(r).filter(b => !(b[0] == r.t && abs(b[1] - F[0]) < .01 && abs(b[2] - F[1]) < .01)); W.seg = segR(r); W.hol = holR(r); wallHeap(W, hole, F[0], F[1], .4, old); return true }
  const [k, c, , , out] = WALL_RUN[r.t][n], [y0, y1] = WALL_Y[r.t], lv = wallLeaves(r.t, n, t0, t1), seg = [];
  for (const s of segR(r)) {
    if (lv.includes(s)) continue; if (!wallOn(s, k, c)) { seg.push(s); continue }
    const T = k == 'u' ? 0 : 1, a = min(s[T], s[T + 2]), b = max(s[T], s[T + 2]); if (b <= t0 + 1e-4 || a >= t1 - 1e-4) { seg.push(s); continue }
    for (const [p, q] of [[a, min(b, t0)], [max(a, t1), b]]) if (q - p > .02) seg.push([...wallPt(k, c, p), ...wallPt(k, c, q)]);
  }
  /* windows inside it are gone, sill and all */
  const inH = (u, w) => abs((k == 'u' ? w : u) - c) < .06 && (k == 'u' ? u : w) > t0 - .02 && (k == 'u' ? u : w) < t1 + .02;
  const box = boxR(r).filter(b => !(b[0] == r.t && b[5] < 1.3 && min(b[3], b[4]) < .13 && inH(b[1], b[2])));
  const hol = holR(r).filter(h => !inH((h[0] + h[2]) / 2, (h[1] + h[3]) / 2)); hol.push([...wallPt(k, c, t0), ...wallPt(k, c, t1), 0, y1]);
  /* what stands right behind it does not matter to the walkers; which rooms it joins does */
  const m = (t0 + t1) / 2, A = wallPt(k, c - 1.2, m), B = wallPt(k, c + 1.2, m), ra = r.t == 'house' ? farmRoom(...A) : 0, rb = r.t == 'house' ? farmRoom(...B) : 0;
  Object.assign(W, {seg, box, hol}); W.way = W.way || []; W.way.push(r.t == 'house' ? [ra, A, rb, B, min(1.1, (t1 - t0) / 2)] : {c: wallPt(k, c, m), n: k == 'u' ? [0, out] : [out, 0], h: (t1 - t0) / 2});
  const hole = {n, t0, t1, d: [dx, dz], v, lv}; W.holes.push(hole); wallHeap(W, hole, ...wallPt(k, c, m), 1.1, old); return true;
}
function wallHeap(W, hole, u, w, y, old) {
  const r = W.r, P = {id: 91000 + hole.n * 40 + W.holes.length + r.i * 7 + r.j * 13, k: 'wall', x: r.x, y: r.h, z: r.z, yaw: r.yaw, c: cos(r.yaw), s: sin(r.yaw), q: qY(r.yaw)}, [ox, oz] = pW(P, u, w);
  HEAPS.push({P, dx: hole.d[0], dz: hole.d[1], v: hole.v, old, t: 0, b: null, m: null, W, hole, o: [ox, r.h + y, oz]});
}
/* posts, a stove, a chimney, a table that is part of a building: in the way of a walker there? (50-ai steer) */
function fitAt(x, y, z, rad, M) { const r = structAt(x, z); if (!r || !HOUSE[r.t] || y > r.h + 2.5) return false; const [u, w] = toLoc(r, x, z); for (const [t, a, b, X, Z, top] of boxR(r)) if (t == r.t && y < r.h + top - .3 && abs(u - a) < X + rad && abs(w - b) < Z + rad && !(M && WALL_FIT[t].some(F => F[0] == a && F[1] == b && !F[6]))) return true; return false }
/* a cabin's door is narrower than the creature: it forces its way, and the frame comes out with part of the wall */
function doorForce(m, dt) {
  const r = structAt(m.pos[0], m.pos[2]); if (!r || r.t != 'cabin' || !m.ground || m.state != 'ok' || m.pos[1] > r.h + 1.2 || !m.wv) { m.dfT = 0; return } const [u, w] = toLoc(r, m.pos[0], m.pos[2]), al = w - CABIN.l; if (abs(u) > .75 || abs(al) > 1.9) { m.dfT = 0; return }
  const [X, Z] = toW(r, 0, CABIN.l - Math.sign(al) * 2), dx = X - m.pos[0], dz = Z - m.pos[2], l = hypot(dx, dz) || 1, push_ = m.wv[0] * dx / l + m.wv[1] * dz / l; if (push_ < .5 || !segR(r).some(s => wallOn(s, 'u', CABIN.l) && min(abs(abs(s[0]) - CABIN.door), abs(abs(s[2]) - CABIN.door)) < .01 && max(s[0], s[2]) < 0) || !segR(r).some(s => wallOn(s, 'u', CABIN.l) && min(s[0], s[2]) > 0 && abs(min(s[0], s[2]) - CABIN.door) < .01)) { m.dfT = 0; return }
  m.dfT = (m.dfT || 0) + dt * (push_ > 4 ? 6 : 1); if (m.dfT < .55) { if (!(m.dfS > G.t)) { m.dfS = G.t + 1; emit('snd', {n: 'crackb', p: [X, r.h + 1.5, Z], v: .7}) } return } m.dfT = 0; wallHurt(m, [r, 1, u < 0 ? -.8 : .8], 99, dx / l, dz / l, 3.5 + push_ * .3);
}
/* the host: the creature's body or a blow (at x, z, within d) on what is built in */
function fitHurt(m, x, z, d, pow, dx, dz, v) {
  const r = structAt(x, z), L = r && WALL_FIT[r.t]; if (!L || m.pos[1] > r.h + 1.6) return false; const [u, w] = toLoc(r, x, z); let hit = false;
  L.forEach((F, i) => {
    if (hypot(max(0, abs(u - F[0]) - F[2]), max(0, abs(w - F[1]) - F[3])) > d) return; smashList(); const M = wallsOf(), key = wallKey(r); let W = M.get(key); if (W && W.holes.some(h => h.n == 100 + i)) return; const [X, Z] = toW(r, F[0], F[1]), at = [X, r.h + F[4], Z]; if (wallCut(add(m.pos, [0, 1.4, 0]), [X, r.h + 1.2, Z])) return;
    if (!W) M.set(key, W = {r, holes: [], dm: {}, g: null}); const dm = W.dm['f' + i] = (W.dm['f' + i] || 0) + pow; if (dm < F[5]) { emit('snd', {n: 'crackb', p: at, v: .5}); return }
    const l = hypot(dx, dz) || 1; wallDo(r, 100 + i, 0, 0, dx / l, dz / l, v); hit = true; emit('wal', {r: [r.i, r.j], n: 100 + i, t: [0, 0], d: [r2(dx / l), r2(dz / l)], v: r2(v)}); emit('snd', {n: 'crackb', p: at, v: 1}); emit('snd', {n: 'crunch', p: at, v: .8});
    const over = p => { const [a, b] = toLoc(r, p[0], p[2]); return p[1] > r.h + F[4] - .25 && p[1] < r.h + F[4] + 1.6 && abs(a - F[0]) < F[2] + .15 && abs(b - F[1]) < F[3] + .15 };
    for (const it of G.items) if (!it.fly && !it.stuck && it.p && over(it.p)) { it.v = [dx / l * 2 + random() - .5, 1.6 + random(), dz / l * 2 + random() - .5]; it.w = 6; it.thr = 0; launchItem(it, m.id) }
    for (const e of G.ents) if (!e.mon && e.state == 'ok' && over([e.pos[0], e.pos[1] + .2, e.pos[2]])) fall(e, 'trip');
  }); return hit;
}
const wallPack = () => [...wallsOf().values()].flatMap(W => W.holes.map(h => [W.r.i, W.r.j, h.n, r2(h.t0), r2(h.t1), r2(h.d[0]), r2(h.d[1]), r2(h.v)]));
function wallUnpack(L) { for (const [i, j, n, a, b, x, z, v] of L || []) { const r = REGL.find(r => r.i == i && r.j == j), W = r && wallOf(r); if (r && !(W && W.holes.some(h => h.n == n && abs(h.t0 - a) < .02))) wallDo(r, n, a, b, x, z, v, 1) } }
/* the first standing wall between two places: [building, which wall, where along it, how far (0..1)].
   body: a window or a gap too narrow for the creature is a wall to it as well */
function wallMet(a, b, body) {
  let best = null; for (const p of [a, b]) {
    const r = structAt(p[0], p[2]); if (!r || !WALL_RUN[r.t] || best && best[0] === r) continue; const A = toLoc(r, a[0], a[2]), B = toLoc(r, b[0], b[2]), S = segR(r);
    WALL_RUN[r.t].forEach(([k, c, t0, t1], n) => { const [i, j] = k == 'u' ? [1, 0] : [0, 1], d = B[i] - A[i]; if (abs(d) < 1e-6) return; const q = (c - A[i]) / d; if (q < 0 || q > 1 || best && best[3] <= q) return; const t = lerp(A[j], B[j], q); if (t < t0 || t > t1) return; let l = -99, h = 99, on = false; for (const s of S) if (wallOn(s, k, c)) { const x = min(s[j], s[j + 2]), y = max(s[j], s[j + 2]); if (t >= x && t <= y) on = true; else if (y < t) l = max(l, y); else h = min(h, x) } if (!on && !(body && h - l < 1.45)) return; best = [r, n, t, q] });
  } return best;
}
/* the host: a blow of so much on that wall. True when it gives */
function wallHurt(m, [r, n, t], pow, dx, dz, v) {
  if (!G.host || G.phase != 'play') return false; smashList(); const M = wallsOf(), key = wallKey(r); let W = M.get(key); if (!W) M.set(key, W = {r, holes: [], dm: {}, g: null});
  const [k, c, , , out] = WALL_RUN[r.t][n], [t0, t1] = wallSpan(r, n, t), id = n + '_' + round((t0 + t1) / 2.4), tough = r.t == 'house' && !out ? WALL_TOUGH.inner : WALL_TOUGH[r.t];
  const dm = W.dm[id] = (W.dm[id] || 0) + pow, [x, z] = toW(r, ...wallPt(k, c, t)), at = [x, r.h + 1.3, z]; let nn = k == 'u' ? [0, 1] : [1, 0]; { const [a, b] = toW(r, ...nn); nn = [a - r.x, b - r.z]; if (nn[0] * dx + nn[1] * dz < 0) nn = [-nn[0], -nn[1]] }
  if (dm < tough) { emit('snd', {n: 'crackb', p: at, v: .8}); emit('snd', {n: 'thud', p: at, v: 1}); emit('wlk', {p: at.map(r2), d: nn.map(r2)}); return false }
  if (!wallDo(r, n, r2(t0), r2(t1), nn[0], nn[1], v)) return false;
  emit('wal', {r: [r.i, r.j], n, t: [r2(t0), r2(t1)], d: nn.map(r2), v: r2(v)});
  for (const s of ['crackb', 'crunch', 'crackb']) emit('snd', {n: s, p: at, v: 1});
  /* who stood right behind it is knocked back by the boards, no more */
  for (const e of G.ents) if (!e.mon && alive(e) && e.state == 'ok') { const [u, w] = toLoc(r, e.pos[0], e.pos[2]), q = k == 'u' ? u : w, g = (e.pos[0] - x) * nn[0] + (e.pos[2] - z) * nn[1]; if (q > t0 - .2 && q < t1 + .2 && g > 0 && g < 1.5 && abs(e.pos[1] - r.h) < 1.5) { e.life -= 4; e.hurtT = G.t; e.vel[0] += nn[0] * 3; e.vel[2] += nn[1] * 3; jolt(e, .8, [nn[0], 0, nn[1]], 'hit'); emit('snd', {n: 'grunt', p: e.pos, id: e.id}) } }
  return true;
}
/* a swing or a pair of fists that reaches so far in front of it */
function wallBlow(m, reach, pow, v) { if (!G.host || m.pos[1] > 1e4) return; const f = dirOf(m.yaw), h = wallMet(m.pos, madd(m.pos, f, reach), true); if (h && m.pos[1] < h[0].h + 1.4) { m.hbN = 1; wallHurt(m, h, pow, f[0], f[2], v) } }
/* running or leaping at one (40-sim moveBody): true when it went through */
function wallRun(m, n, vn) {
  if (!G.host || m.state == 'tree' || G.t < (m.wrT || 0) || m.usedE) return false; const h = wallMet(m.pos, [m.pos[0] - n[0] * 2.8, m.pos[1], m.pos[2] - n[1] * 2.8], true); if (!h || m.pos[1] > h[0].h + 1.6) return false; m.wrT = G.t + .5;
  const v = hypot(m.vel[0], m.vel[2]); if (!wallHurt(m, h, vn > 6 ? 3 : 1.5, -n[0], -n[1], 2.5 + v * .5)) return false;
  const k = h[0].t == 'barn' ? .8 : .62; m.vel[0] *= k; m.vel[2] *= k; if (m.wv) { m.wv[0] *= k; m.wv[1] *= k } return true;
}
{ const f = fxHook; fxHook = e => {
  if (e.type == 'wal' && !G.host) wallDo(REGL.find(r => r.i == e.r[0] && r.j == e.r[1]), e.n, e.t[0], e.t[1], e.d[0], e.d[1], e.v);
  if (e.type == 'wlk' && !G.sim) wallPuff(e.p, e.d, .5); return f(e) } }
/* dust and slivers from between the boards, on the far side of the blow */
function wallPuff(p, d, k) {
  const cam = G.me ? G.me.pos : p; if (hypot(p[0] - cam[0], p[2] - cam[2]) > 90 && !G.warm && alive(G.me)) return; const n = round(26 * k), sd = [d[1], -d[0]];
  for (let i = 0; i < n; i++) { const s = (random() - .5) * 2, o = random(); part({p: [p[0] + sd[0] * s, p[1] - 1.1 + random() * 2.2, p[2] + sd[1] * s], v: [d[0] * (.6 + o * 2.6 * k) + (random() - .5), random() * .9 - .2, d[1] * (.6 + o * 2.6 * k) + (random() - .5)], g: .12, life: 1.2 + random() * 1.8, s: .2 + random() * .4, gr: .9, t: 3, c: DUST}) }
  if (MS.sp_s0) for (let i = 0; i < 16 * k; i++) { const a = .05 + random() * .12, s = (random() - .5) * 1.7; bit('sp_s' + (i & 1), [p[0] + sd[0] * s, p[1] + (random() - .5) * 1.8, p[2] + sd[1] * s], qY(random() * TAU), [a * 1.6, .35, .12 + random() * .14], [d[0] * (1 + random() * 5 * k) + random() - .5, random() * 2.4, d[1] * (1 + random() * 5 * k) + random() - .5], [random() * 16 - 8, random() * 8 - 4, random() * 16 - 8], 26) }
}

/* ---------- the ways in and out, for the computer's people and the creature (50-ai via, 22f houseVia) ---------- */
/* a woodpile or the like stands in it: no way through, for now */
function wayShut(r, q) {
  if (!(G.t - (q.bt ?? -9) < 2 && G.t >= q.bt)) { q.bt = G.t; const [A, B] = q.c ? [[q.c[0] + q.n[0], q.c[1] + q.n[1]], [q.c[0] - q.n[0], q.c[1] - q.n[1]]] : [q[1], q[3]]; q.bl = [A, B, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]].some(p => { const [x, z] = toW(r, ...p); return propHit([x, r.h + .55, z], .28) }) }
  return q.bl;
}
/* in the hole itself: through it first, then on to wherever it goes */
function holePass(e, T) {
  const r = structAt(e.pos[0], e.pos[2]), W = r && wallOf(r); if (!W || !W.way || e.pos[1] > r.h + 1.5) return null; const p = toLoc(r, e.pos[0], e.pos[2]), t = toLoc(r, T[0], T[2]);
  for (const h of W.holes) { if (h.n >= 100) continue; const [k, c] = WALL_RUN[r.t][h.n], [i, j] = k == 'u' ? [1, 0] : [0, 1], m = (h.t0 + h.t1) / 2, R = e.mon ? 1.05 : .5; if (abs(p[i] - c) > R || abs(p[j] - m) > (h.t1 - h.t0) / 2 + .1) continue; const s = Math.sign(t[i] - c) || 1; if ((p[i] - c) * s > R - .05 || abs(t[i] - c) < .5) continue; const q = [0, 0]; q[i] = c + s * (R + .35); q[j] = clamp(p[j], min(m, h.t0 + R * .85), max(m, h.t1 - R * .85)); const [x, z] = toW(r, ...q); if (e.ai && r.t == 'house') e.ai.wst = G.t; return [x, r.h, z] }
  return null;
}
function wallVia(e, T, r, inside) {
  const W = wallOf(r); if (!W || !W.way || !W.way.length) return null; const B = HOUSE[r.t], a = toLoc(r, e.pos[0], e.pos[2]), b = toLoc(r, T[0], T[2]), D = (p, q) => hypot(p[0] - q[0], p[1] - q[1]); let o = null, bd = 1e9;
  for (const q of [{c: [0, B.l], n: [0, 1], h: B.door}, ...W.way.filter(q => !wayShut(r, q))]) { const O = [q.c[0] + q.n[0] * 1.5, q.c[1] + q.n[1] * 1.5], I = [q.c[0] - q.n[0] * 1.2, q.c[1] - q.n[1] * 1.2], [s, g] = inside ? [I, O] : [O, I], d = D(a, s) + D(s, g) + D(g, b) + (segBox(inside ? g : a, inside ? b : s, B.w, B.l) ? 5 : 0); if (d < bd) { bd = d; o = q } }
  const al = (a[0] - o.c[0]) * o.n[0] + (a[1] - o.c[1]) * o.n[1], off = abs((a[0] - o.c[0]) * o.n[1] - (a[1] - o.c[1]) * o.n[0]), P = s => { const [x, z] = toW(r, o.c[0] + o.n[0] * s, o.c[1] + o.n[1] * s); return [x, r.h, z] }, dc = o.h * .42, dq = o.h * .68;
  if (inside) return off < dc && al > -1.8 || off < dq && al > -.6 ? (via.thru = 1, P(2.6)) : (via.turn = 1, P(-1.2));
  if (al > -.1 && al < 3 && off < dc) { via.thru = al < 2.2; return P(-1.4) } const F = P(1.5); if (al > .4) via.turn = 1; return al > .4 ? F : viaRound(r, e.pos, F);
}
/* the computer's creature and somebody on the other side of a wall: it does not always go round by the door. It backs off a few
   steps from the wall nearest to them, and comes through it */
function wallHunt(m, A, I, h, face, set) {
  const K = A.know.get(h.id), H = K && K.p;   /* where it last knew them to be, never where they are */
  if (!H || A.mode != 'strike' || !m.ground || m.tool || m.state != 'ok') { A.wl = null; return false }
  const r = [structAt(H[0], H[2]), structAt(m.pos[0], m.pos[2])].find(r => r && WALL_RUN[r.t]), w = A.wl; if (!r || H[1] > r.h + 1.5 || m.pos[1] > r.h + 1.5) { A.wl = null; return false }
  const B = HOUSE[r.t], in_ = p => { const [u, v] = toLoc(r, p[0], p[2]); return abs(u) < B.w && abs(v) < B.l }, mi = in_(m.pos), hi = in_(H); if (!w || w.r !== r || w.mi != mi && G.t - w.t > 1) {
    if (mi == hi && !(r.t == 'house' && mi)) { A.wl = null; return false } if (!wallMet(m.pos, H) || dist2(m.pos, H) > 16) return false;
    /* made up its mind once for a while */
    if (!w || w.r !== r) { A.wl = {r, mi, t: G.t, n: -1}; if (!A.wlF && r01() > (r.t == 'cabin' ? .3 : .6) + .25 * nightQ()) return false }
    const p = toLoc(r, H[0], H[2]), q = toLoc(r, m.pos[0], m.pos[2]), S = segR(r); let b = null, bd = 1e9;
    WALL_RUN[r.t].forEach(([k, c, t0, t1, out], n) => {
      if (mi != hi && !out) return; const [i, j] = k == 'u' ? [1, 0] : [0, 1]; if ((q[i] - c) * (p[i] - c) >= 0 && !(mi != hi && !mi && (p[i] - c) * out < 0)) return; const [a0, a1] = wallSpan(r, n, clamp(p[j], t0 + .4, t1 - .4)), t = (a0 + a1) / 2; if (!S.some(s => wallOn(s, k, c) && t > min(s[j], s[j + 2]) && t < max(s[j], s[j + 2]))) return;
      const sg = mi != hi ? (mi ? -out : out) : Math.sign(q[i] - c) || 1, F = wallPt(k, c + sg * (mi ? 1.9 : 4.6), t), d = hypot(q[0] - F[0], q[1] - F[1]) + abs(p[i] - c) * .8 + (segBox(q, F, B.w, B.l) && !mi ? 6 : 0); if (d < bd) { bd = d; b = {n, F, C: wallPt(k, c, t), G: wallPt(k, c - sg * 1.5, t), sg, i, c} }
    }); if (!b) return false; A.wl = {r, mi, t: G.t, ...b, st: 0};
  }
  const g = A.wl; if (g.n < 0) return false; if (G.t - g.t > (g.st ? 7 : 11) || g.st && !wallMet(m.pos, add([0, m.pos[1], 0], (([x, z]) => [x, 0, z])(toW(r, ...g.G))))) { const late = g.st < 1; A.wl = late ? {...g, n: -1} : null; return false }
  const q = toLoc(r, m.pos[0], m.pos[2]), P = p => { const [x, z] = toW(r, ...p); return [x, r.h, z] }, far = (q[g.i] - g.c) * g.sg, off = abs(q[1 - g.i] - g.C[1 - g.i]); I.jumpHeld = 0;
  if (!g.st) { if (off < .55 && far > (mi ? 1.2 : 2.6) || hypot(q[0] - g.F[0], q[1] - g.F[1]) < .8) { g.st = 1; g.t = G.t; if (!mi && r01() < .5) I.roar = 1 } else { go(m, I, P(g.F), true, .4); face(H, 1.3); return true } }
  /* the run at it; what still stands is beaten down */
  const T = P(g.G), dx = T[0] - m.pos[0], dz = T[2] - m.pos[2], l = hypot(dx, dz) || 1; I.mx = dx / l; I.mz = dz / l; I.run = true; face([T[0], H[1], T[2]], 1.4); m.blocked = 0; if (far < 1.7 && hypot(m.vel[0], m.vel[2]) < 3 && !m.anim && !(m.cd > 0)) { I.atk = 1; A.aim = null } return true;
}

/* ---------- the picture: the building without those boards, and the boards ---------- */
const WALL_G = {};
function wallModel(t) { let g = WALL_G[t]; if (!g) { const m = {barn: barnMesh, cabin: cabinMesh, house: farmhouseMesh}[t](); g = WALL_G[t] = {m, P: meshParts(m, 1)} } return g }
/* what is drawn for a building */
function regMesh(r) { if (r.t == 'wreck' && carG(r)) return carDrawn(carG(r)); if (r.ru) return ruinMesh(r.ru); const w = wallOf(r); return w && w.g && w.g.m || MS[r.t] }
/* a triangle cut by a line: what lies on its far side (s >= 0) */
const triSide = (V, s) => { const o = []; for (let i = 0; i < V.length; i++) { const a = V[i], b = V[(i + 1) % V.length], p = s(a), q = s(b); if (p >= 0) o.push(a); if (p >= 0 != q >= 0) { const f = p / (p - q), m = a.map((x, k) => lerp(x, b[k], f)); m[10] = a[10]; o.push(m) } } return o };
/* one hole, cut: what stays goes back to the building, what comes out is returned as pieces */
function wallTear(W, hole) {
  if (hole.n >= 200) return roofTear(W, hole);
  const r = W.r, t = r.t, F = hole.n >= 100 ? WALL_FIT[t][hole.n - 100] : null, [k, c, , , out] = WALL_RUN[t][F ? 0 : hole.n], a = k == 'u' ? 0 : 2, n = 2 - a, {t0, t1} = hole, [y0, y1] = WALL_Y[t], D = wallModel(t), R = rng(hole.n * 97 + round((t0 + 40) * 100)), g = W.g || (W.g = {dead: new Uint8Array(D.P.length), X: [], m: null}), mids = [];
  const ph = R() * 9, edge = (y, s) => (s ? t1 : t0) + (s ? 1 : -1) * (.05 * sin(y * 3.1 + ph + s * 2) - .16 * smooth(1.5, 2.6, y));   /* a little narrower at the top */
  const leaf = p => hole.lv.some(([u0, w0, u1, w1]) => { const x = (p.lo[0] + p.hi[0]) / 2, z = (p.lo[2] + p.hi[2]) / 2, X = u1 - u0, Z = w1 - w0, q = clamp(((x - u0) * X + (z - w0) * Z) / (X * X + Z * Z)); return hypot(x - u0 - X * q, z - w0 - Z * q) < .2 && p.hi[1] < 2.8 && p.hi[1] - p.lo[1] > .015 && hypot(p.hi[0] - p.lo[0], p.hi[2] - p.lo[2]) < hypot(X, Z) + .3 });
  const work = p => {
    if (F) return abs((p.lo[0] + p.hi[0]) / 2 - F[0]) < F[2] + .06 && abs((p.lo[2] + p.hi[2]) / 2 - F[1]) < F[3] + .06 && p.lo[1] > -.1 && p.hi[1] < F[4] + .5 && p.hi[1] > .1 && p.hi[0] - p.lo[0] < F[2] * 2 + .3 && p.hi[2] - p.lo[2] < F[3] * 2 + .3 ? {in: [p], out: []} : null;
    if (hole.lv.length && leaf(p)) return {in: [p], out: []};
    if (p.lo[n] > c + .24 || p.hi[n] < c - .24 || abs((p.lo[n] + p.hi[n]) / 2 - c) > .19 || p.hi[n] - p.lo[n] > .5 || p.hi[a] < t0 - .3 || p.lo[a] > t1 + .3 || p.hi[1] < y0 || p.lo[1] > y1 + .1) return null;
    const dt = p.hi[a] - p.lo[a], dy = p.hi[1] - p.lo[1], mt = (p.lo[a] + p.hi[a]) / 2, my = (p.lo[1] + p.hi[1]) / 2;
    if (dt > .45 && dy > .45 && p.hi[n] - p.lo[n] < .02) return wallSheet(p, a, t0, t1, y0, y1, R);
    let I = [p]; const O = [];
    if (dy > dt) { if (mt < edge(my, 0) || mt > edge(my, 1)) return null; /* those at its edge are left as stubs, from the ground or hanging */ const e_ = min(mt - t0, t1 - mt), rag = e_ < .42 ? 1 - e_ / .42 : 0, low = R() < .5, q0 = y0 + R() * .13 + (low ? rag * (.35 + R() * .75) : 0), q1 = y1 - R() * R() * .55 + .05 - (low ? 0 : rag * (.3 + R() * .8)); if (p.lo[1] < y0 - .06) { const q = tear(p, 1, q0, R); if (q.length > 1) { O.push(q[1]); I = [q[0]] } else if (p.hi[1] < q0) return null } if (I[0].hi[1] > y1 + .12) { const q = tear(I[0], 1, q1, R); if (q.length > 1) { O.push(q[0]); I = [q[1]] } else if (I[0].lo[1] > q1) return null } }
    else { if (my < y0 || my > y1) return null; const e0 = edge(my, 0) + (R() - .5) * .26, e1 = edge(my, 1) + (R() - .5) * .26; if (p.hi[a] < e0 || p.lo[a] > e1) return null; if (p.lo[a] < e0 - .1) { const q = tear(p, a, e0, R); if (q.length > 1) { O.push(q[1]); I = [q[0]] } } if (I[0].hi[a] > e1 + .1) { const q = tear(I[0], a, e1, R); if (q.length > 1) { O.push(q[0]); I = [q[1]] } } }
    return {in: I, out: O};
  };
  const X = []; for (const p of g.X) { const q = work(p); if (!q) X.push(p); else { mids.push(...q.in); X.push(...q.out) } }
  D.P.forEach((p, i) => { if (g.dead[i]) return; const q = work(p); if (q) { g.dead[i] = 1; mids.push(...q.in); X.push(...q.out) } }); g.X = X;
  /* a board seen from one side only gets a back before it flies */
  const thick = p => { const j = [0, 1, 2].find(j => p.hi[j] - p.lo[j] < .004); if (j == null) return p; const m = new Mesh(), h = [0, 1, 2].map(q => q == j ? .011 : (p.hi[q] - p.lo[q]) / 2); box(m, [0, 1, 2].map(q => (p.lo[q] + p.hi[q]) / 2), h, I3, p.T[0][0][10], {us: .8, ou: p.T[0][0][6], ao: .8}); return meshParts(m)[0] };
  return mids.map(thick);
}
/* paper and laths, one flat sheet: it tears along a ragged line and is gone as dust */
function wallSheet(p, a, t0, t1, y0, y1, R) {
  const N = 14, T = []; let hit = 0; const st = Array.from({length: N}, (_, i) => { const e = min(i, N - 1 - i); return [y0 + R() * .12, y1 - R() * .16 - (e < 2 ? .22 - .1 * e : 0) + .02] }), at = i => lerp(t0, t1, i / N);
  const add_ = V => { for (let i = 1; i < V.length - 1; i++) T.push([V[0], V[i], V[i + 1]]) };
  for (const t of p.T) {
    if (max(...t.map(v => v[a])) < t0 || min(...t.map(v => v[a])) > t1 || max(...t.map(v => v[1])) < y0 || min(...t.map(v => v[1])) > y1) { T.push(t); continue } hit = 1;
    add_(triSide(t, v => t0 - v[a])); add_(triSide(t, v => v[a] - t1));
    for (let i = 0; i < N; i++) { const V = triSide(triSide(t, v => v[a] - at(i)), v => at(i + 1) - v[a]); if (V.length < 3) continue; add_(triSide(V, v => st[i][0] - v[1])); add_(triSide(V, v => v[1] - st[i][1])) }
  }
  return hit ? {in: [], out: T.length ? [partBox(T)] : []} : null;
}
function wallMeshOf(W) {
  const D = wallModel(W.r.t), g = W.g, m = new Mesh(), old = g.m; const I = []; D.P.forEach((p, i) => { if (!g.dead[i]) for (const j of p.ix) I.push(j) });
  m.v = D.m.v.slice(); m.i = I; m.n = D.m.n; for (const p of g.X) for (const t of p.T) m.i.push(...t.map(v => { for (let q = 0; q < 12; q++) m.v.push(v[q]); return m.n++ }));
  downSag(W, m); g.m = m.build(); if (old) meshFree(old);
}
/* a heap that is a hole in a wall (88g smashFrame): its boards, and the building drawn anew */
function wallPieces(H) {
  const W = H.W, h = H.hole; if (W.r.ru) { H.nil = 1; return null }   /* (the whole of it came down since) */ if (W.holes.indexOf(h) != (W.cut || 0)) return null; W.cut = (W.cut || 0) + 1; const M = wallTear(W, h); wallMeshOf(W);
  const L = snapParts(M, rng(H.P.id * 31 + 5), 9, {top: 26}); for (const x of L) x.g = x.m.build(); return L;
}
