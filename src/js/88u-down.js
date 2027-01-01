/* ===== Houses that come down (owner message 301) =====
   A barn, a cabin or the farmhouse stands on its walls and posts. Every hole in them (88h) takes something of what carries it: the roof sags
   over that side, a piece of it falls in there, and when less than about half is left the whole of it groans, shakes for a second and a half
   and comes down on itself, leaning to the side that was weakest. What is left is a heap of its own boards to walk over, with the
   chimney standing in it where there was one.
   In the list of broken walls it is number 300: the hour it began, and which way (so it goes to everybody, and to who comes late, like any
   hole). From the moment the walls are gone the place is of another kind ('xbarn', 'xcabin', 'xhouse'): nothing that asks for a
   building finds one there any more, no wall, no roof, no shelter, no way in; ruinTop says how high the heap lies. */
const HDOWN = {of: null, L: [], T: 4.2, warn: 1.55, drop: 2.05}, RUIN_H = {barn: 1.3, cabin: 1.1, house: 1.3};
for (const t in RUIN_H) RT['x' + t] = RT[t];
const downsOf = () => { if (HDOWN.of !== PROPS) { HDOWN.of = PROPS; HDOWN.L = [] } return HDOWN.L };
/* what kind it was before */
const kindWas = r => r.t[0] == 'x' ? r.t.slice(1) : r.t;

/* ---------- what carries it (host) ---------- */
/* how much of each outer wall still stands, 0 to 1, and all of it together (posts count as well) */
function downLeft(r) {
  const S = segR(r), s = []; let a = 0, b = 0; for (const [n, [k, c, t0, t1, out]] of WALL_RUN[r.t].entries()) { const j = k == 'u' ? 0 : 1, len_ = q => q.reduce((v, x) => wallOn(x, k, c) ? v + abs(x[j + 2] - x[j]) : v, 0), all = len_(SEG[r.t]), now = len_(S), w = out ? 1 : .4; if (out) s.push(all ? now / all : 1); a += all * w; b += now * w }
  const P = WALL_FIT[r.t].filter(F => F[6]).length, W = wallOf(r), gone = W ? W.holes.filter(h => h.n >= 100 && h.n < 200 && WALL_FIT[r.t][h.n - 100][6]).length : 0; a += P * 1.4; b += (P - gone) * 1.4; return {s, all: b / a - (W && W.hvy || 0)};
}
/* the wall that lost the most: [k, c, from, to, outside] */
const downWeak = (r, s) => { const L = WALL_RUN[r.t].filter(w => w[4]); return L[s.indexOf(min(...s))] };
/* something of it was broken: does it hold? */
function downCheck(r, by) {
  if (!G.host || G.phase != 'play' || !r || !WALL_RUN[r.t]) return; const W = wallOf(r); if (!W || W.fall) return; if (by) W.by = by; const {s, all} = downLeft(r), wk = min(...s), d = downWeak(r, s);
  if (all < .52 || wk < .06 && all < .7) { const n = toW(r, d[0] == 'u' ? 0 : d[4], d[0] == 'u' ? d[4] : 0), l = hypot(n[0] - r.x, n[1] - r.z) || 1, v = [r2((n[0] - r.x) / l), r2((n[1] - r.z) / l)], t = r2(G.t); if (wallDo(r, 300, t, 0, v[0], v[1], 1)) { emit('wal', {r: [r.i, r.j], n: 300, t: [t, 0], d: v, v: 1}); downWarn(r) } }
}
/* a hole on a side that has lost much takes the roof over it along */
function downEdge(r, n, t) {
  const [k, c, , , out] = WALL_RUN[r.t][n] || [], W = wallOf(r), B = HOUSE[r.t]; if (!out || !B || !W || W.fall) return; const i = WALL_RUN[r.t].filter(w => w[4]).indexOf(WALL_RUN[r.t][n]), {s} = downLeft(r); if (s[i] > .5) return;
  const u = k == 'u' ? t : c * .8, w = k == 'u' ? c * .8 : t; if (!roofOpen(r, u, w)) roofBreak(r, u, clamp(w, -B.l + .6, B.l - .6), null);
}
/* those the computer plays run for the nearest way out */
function downWarn(r) {
  const B = HOUSE[r.t], W = wallOf(r); for (const e of G.ents) if (e.ai && !e.mon && alive(e) && e.state == 'ok') { const [u, w] = toLoc(r, e.pos[0], e.pos[2]); if (abs(u) > B.w + 1.5 || abs(w) > B.l + 1.5) continue; let b = [0, B.l], bd = hypot(u, w - B.l); for (const q of W.way || []) { const p = q.c || q[1]; if (p && hypot(p[0] - u, p[1] - w) < bd) { bd = hypot(p[0] - u, p[1] - w); b = p } } const [x, z] = toW(r, b[0] * 1.5, b[1] * 1.5); e.ai.gone = G.t + 2.6; e.ai.ga = atan2(x - e.pos[0], z - e.pos[2]); e.ai.hide = 0; scream(e, 1) }
}
{ const f = wallHurt; wallHurt = (m, h, pow, dx, dz, v) => { const r = f(m, h, pow, dx, dz, v); if (r && h[0]) { if (h[1] < 100) downEdge(h[0], h[1], h[2]); downCheck(h[0], m && m.mon ? m.id : 0) } return r } }
{ const f = fitHurt; fitHurt = (m, ...a) => { const r = f(m, ...a); if (r) downCheck(structAt(a[0], a[1]), m && m.mon ? m.id : 0); return r } }
/* somebody with an axe or a crowbar can hack a way through a wall: it takes them long (melee: 88t) */
const WALL_TOOL = {axe: .11, bar: .07};
function wallHack(e, k) {
  const pw = WALL_TOOL[k]; if (!pw || !G.host) return false; const f = dirOf(aimYaw(e)), h = wallMet(e.pos, madd(e.pos, f, 1.5)); if (!h || e.pos[1] > h[0].h + 1.4) return false;
  const p = madd(e.pos, f, .9); emit('snd', {n: 'chop', p: add(p, [0, 1.2, 0]), v: .9}); noiseMade(p, 75, 'steps', {g: 'wall' + e.id, by: e.id}); wallHurt(e, h, pw * strOf(e) * (e.anim.bad ? .5 : 1), f[0], f[2], 2.2); return true;
}
/* what the creature throws goes through a wall as well */
{ const f = smashHost; smashHost = dt => { f(dt); if (G.host && G.phase == 'play') for (const it of G.items) if (it.fly && it.v && it.thr && (it.k == 'boulder' || it.thr == 2 && bigCarry(it.k)) && !(it.wlT > G.t)) { const s = hypot(it.v[0], it.v[2]); if (s < 6) continue; const h = wallMet(it.p, [it.p[0] + it.v[0] * dt * 2.5, it.p[1], it.p[2] + it.v[2] * dt * 2.5]); if (!h || it.p[1] > h[0].h + 2.6) continue; it.wlT = G.t + .3; const by = src_(it); if (wallHurt(by, h, 3, it.v[0] / s, it.v[2] / s, s * .3)) { it.v[0] *= .5; it.v[2] *= .5; if (it.q) { it.q = null; it.d = norm(it.v) } } } } }

/* a roof that hangs over a side that is mostly gone, or the ragged edge of a hole in it, carries nobody: people go through it as well */
const roofSag = (r, u, w) => { const W = wallOf(r); return W && W.holes.length && !W.fall && sagOf(W) ? sagAt(W, u, w) : 0 };
function roofThin(dt) {
  if (!G.host || G.phase != 'play' || !PROPS.walls || !PROPS.walls.size) return; for (const e of G.ents) {
    if (e.mon || e.out || !alive(e)) continue; if (!e.ground) { e.rfV = min(e.rfV || 0, e.vel[1]); continue } const v = e.rfV || 0; e.rfV = 0; const r = e.pos[1] > terrainH(e.pos[0], e.pos[2]) + 1.5 ? roofOf(e.pos) : null; if (!r || !wallOf(r)) { e.rfT = 0; continue }
    const [u, w] = toLoc(r, e.pos[0], e.pos[2]), edge = [[.4, 0], [-.4, 0], [0, .4], [0, -.4]].some(([a, b]) => roofOpen(r, u + a, w + b)); if (roofOpen(r, u, w) || !(edge || roofSag(r, u, w) > .1)) { e.rfT = 0; continue }
    e.rfT = (e.rfT || 0) + dt * (v < -4 ? 9 : 1); if (!(e.rfS > G.t)) { e.rfS = G.t + .5; emit('snd', {n: 'crackb', p: e.pos, v: .6}) } if (e.rfT > .8) { e.rfT = 0; e.fallY = e.pos[1]; roofBreak(r, u, w, null); e.ground = false }
  }
}

/* ---------- it comes down (every page) ---------- */
/* (88h wallDo, number 300) */
function downDo(r, n, t, dx, dz, v, old) {
  smashList(); const M = wallsOf(), key = wallKey(r); let W = M.get(key); if (!W) M.set(key, W = {r, holes: [], dm: {}, g: null}); if (W.fall) return false; W.holes.push({n, t0: t, t1: 0, d: [dx, dz], v, lv: []}); const L = downsOf();
  const D = W.fall = {r, W, t0: t, d: [dx, dz], v: floor(hsh(r.i, r.j, 611) * 2), k: r.t, st: 0, a: atan2(dx, dz) - r.yaw, old: old && G.t > t + HDOWN.T}; L.push(D); if (D.old) { downDrop(D); D.st = 3; r.wob = null } else { const p = [r.x, r.h + 2, r.z]; if (!G.sim) { sfx('groanw', p, 1.8); sfx('crackb', p, 1.3) } noiseMade(p, 190, 'steps', {g: 'down' + r.i + '_' + r.j}) } return true;
}
/* the walls are gone: another kind of place from now on */
function downDrop(D) {
  const {r, W} = D, B = HOUSE[D.k], quiet = D.old; D.B = B; r.t = 'x' + D.k; r.ru = D; r.smk = 0; r.lamp = 0; if (XS.smkL) XS.smkL = XS.smkL.filter(q => q !== r);/* (no smoke from its chimney: 20c) */ W.seg = []; W.hol = []; W.way = null; W.rf = null;
  W.box = D.k == 'house' ? [['xhouse', 3.40, 1.2, .34, .80, 2.7], ['xhouse', 3.98, 1.2, .30, .56, 5.4]] : [];
  /* what stood in it is part of the heap; nothing is lost that somebody could want */
  const S = new Set(); for (let u = -B.w; u <= B.w + .1; u += B.w / 2) for (let w = -B.l; w <= B.l + 2.3; w += 1.5) { const [x, z] = toW(r, u, w); for (const P of propsAt(x, z)) S.add(P) } for (const P of S) { const [u, w] = toLoc(r, P.x, P.z); if (abs(u) < B.w + .5 && w > -B.l - .5 && w < B.l + (B.porch ? 2.4 : .5) && PT[P.k].r < 2.5 && P.k != 'silo') smashDo(P, 0, 0, -1) }
  /* the boards of its earlier holes lay in it or on its roof: they are in the heap now */
  HEAPS = HEAPS.filter(H => { if (H.W !== W) return true; heapFree(H); return false });
  bakeDirty(r.x, r.z); for (const q of [1, -1]) { bakeDirty(...toW(r, 0, q * B.l)); bakeDirty(...toW(r, q * B.w, 0)) } WIL.gone = -1;
  for (const e of G.ents) if (e.state == 'dead' && !e.kept && downIn(D, e.pos, 1)) { e.frozen = 0; e.stir = G.t + 3; const g = e.rig && e.rig.rag; if (g) { g.sleep = 0; g.still = 0; g.calm = 0 } }
  if (G.host && !quiet) downHits(D);
}
const downIn = (D, p, m = 0) => { const [u, w] = toLoc(D.r, p[0], p[2]), B = HOUSE[D.k]; return abs(u) < B.w + m && abs(w) < B.l + m && p[1] < D.r.h + B.top + 2.5 };
/* who is in it, on it or right beside it (host, once) */
function downHits(D) {
  const {r, W} = D, B = HOUSE[D.k], M = G.ents.find(e => e.id == W.by);
  for (const e of G.ents) {
    if (e.out || e.away || !alive(e) || !downIn(D, e.pos, 1.3)) continue; const [u, w] = toLoc(r, e.pos[0], e.pos[2]), y = e.pos[1] - r.h, up = y > B.h - .4, in_ = abs(u) < B.w && abs(w) < B.l, n = norm([e.pos[0] - r.x + .01, 0, e.pos[2] - r.z]);
    if (e.state == 'tree') setState(e, 'ok'); if (e.mon) { if (!in_) continue; const m = e; hurtMon(m, up ? 25 : 70, null, 'throw'); if (alive(m) && (m.state == 'ok' || m.state == 'hold')) { if (m.state == 'hold') { const v = G.ents.find(q => q.id == m.vic); if (v) monRelease(m, v, 'free') } m.anim = null; m.charge = 0; m.fallK = [n[0], -.2, n[2]]; setState(m, 'down'); m.deadDir = 1; m.downT = up ? 1.4 : 2.6; emit('snd', {n: 'mdown', p: m.pos, id: m.id}) } continue }
    /* under a table or a bed there is room to live; at its edge it is only the ends of the boards */
    const q = min(B.w - abs(u), B.l - abs(w)); let d = up ? 22 + random() * 20 : !in_ ? 12 + random() * 14 : q < .8 ? 40 + random() * 40 : 62 + random() * 80; if (in_ && !up && (e.und || e.inT)) d *= .3; if (e.helm) d *= .85; e.life -= d; e.hurtT = G.t; e.lastHow = 'house'; e.killer = null; e.lastMon = M && M.mon ? M.id : null; cancelAct(e); e.fl = 1; e.dz = max(e.dz || 0, min(1.4, d / 45)); e.ground = up ? false : e.ground;
    emit('snd', {n: d > 40 ? 'scream' : 'hurt', p: e.pos, id: e.id, v: .9}); if (d > 30) emit('blood', {p: e.pos, r: min(.5, d / 200)}); if (e.life <= 0) { killH(e, 'house'); continue } if (e.state == 'ok') { fall(e, 'hit'); e.fallK = [n[0] * 1.2, -.5, n[2] * 1.2] } if (d > 45 && random() < .5) breakLimb(e, floor(random() * 4));
  }
}
/* things that lay in it end up on top of the heap, where one can find them (host, when it has come to rest) */
function downLoot(D) {
  const {r} = D, B = HOUSE[D.k]; for (const it of G.items) if (it.p && !it.fly && downIn(D, it.p, .6)) { const s = surf(it.p[0], it.p[2], it.p[1] + 9); it.p = [it.p[0], s + .25, it.p[2]]; it.lean = 0; it.v = [(random() - .5) * .4, 0, (random() - .5) * .4]; it.w = 1; it.thr = 0; launchItem(it, 0) }
  /* and a piece of the night's work that somebody dropped up there (55f) */
  const S = pcS(), M = G.md; if (!S || !M || !M.cs) return; let n = 0;
  for (let i = 0; i < S.n; i++) { const c = M.d[i] && M.cs[i]; if (c && downIn(D, c, .6)) { M.cs[i] = [r2(c[0]), r2(surf(c[0], c[2], r.h + 3)), r2(c[2])]; n = 1 } }
  if (n) { pcSync(); modeSend({e: 'pcd', L: []}) }
}
/* how high the heap lies at (u, w) of the place's own frame: nothing outside it. The same for every one of its kind and variant */
function ruinH(k, v, u, w) {
  const B = HOUSE[k], e = min(B.w + 1.25 - abs(u), B.l + 1.35 - abs(w)); if (e <= 0) return 0; const s = v * 37 + (k == 'barn' ? 5 : k == 'cabin' ? 11 : 19), q = 1 - .3 * hypot(u / B.w, w / B.l);
  return RUIN_H[k] * smooth(0, 2.5, e) * q * (.86 + .5 * n2(u * .34 + s, w * .34) + .13 * n2(u * 1.05, w * 1.05 + s));
}
function ruinTop(r, u, w) { const D = r.ru, f = D.st > 2 ? 1 : smooth(HDOWN.drop, HDOWN.drop + 1, G.t - D.t0), B = HOUSE[D.k], fl = B.fl && abs(u) < B.w + .06 && w > -B.l - .06 && w < B.porch ? B.fl : D.k == 'cabin' && abs(u) < B.w && abs(w) < B.l ? .04 : 0; return max(fl, ruinH(D.k, D.v, u, w) * f) }
/* once a step: each that is on its way */
function houseStep() {
  if (HDOWN.of !== PROPS) return; for (const D of HDOWN.L) { if (D.st > 2) continue; const t = G.t - D.t0; if (t < -1) { D.t0 = G.t; continue } if (D.st < 2 && t >= HDOWN.drop) { D.st = 2; downDrop(D) } if (t >= HDOWN.T) { D.st = 3; D.r.wob = null; if (G.host) downLoot(D); for (const e of G.ents) if (e.ai) e.ai.stT = 0; bakeDirty(D.r.x, D.r.z) } }
}
{ const f = simStep; simStep = (dt, I) => { f(dt, I); fenced('houses fall', houseStep); fenced('thin roofs', roofThin, dt) } }
{ const f = spansFx; spansFx = dt => { f(dt); if (!G.host) houseStep(); fenced('houses', downsFx, dt) } }
/* does a heap hide b from a? (rayTree) */
{ const f = treeHides; treeHides = (a, b) => { if (f(a, b)) return true; if (HDOWN.of !== PROPS || !HDOWN.L.length) return false; for (const {r, st} of HDOWN.L) { if (!r.ru || abs(r.x - a[0]) > 90 || abs(r.z - a[2]) > 90) continue; const A = toLoc(r, a[0], a[2]), B_ = toLoc(r, b[0], b[2]); if (!segBox(A, B_, 5.6, 7.6)) continue; for (let i = 1; i < 14; i++) { const t = i / 14; if (lerp(a[1], b[1], t) - r.h < ruinTop(r, lerp(A[0], B_[0], t), lerp(A[1], B_[1], t)) - .1) return true } } return false } }
/* the camera, or anything else that asks for room there (20-world sweep) */
function ruinHit(r, u, w, y, rad) { return y < ruinTop(r, u, w) + rad * .7 || r.ru.k == 'house' && abs(w - 1.2) < .6 + rad && u > 3.0 - rad && u < 4.3 + rad && y < (u > 3.66 ? 5.5 : 2.7) + rad }
