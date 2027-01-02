/* ===== The map of the night (docs/work/end-of-night.md) =====
   The stretch of woods a night was played in, as a map drawn in black ink on old paper (36c-ink-map: hills, woods, water,
   roads, houses where they really are), and over it the way each person went. The results open on it
   (92e-end-screen puts the marks on it).
   Every page records the paths (trailStep, a point every few seconds); the host packs its own into the night's result
   (trailPack), so everyone who sees the results gets the same map. The land is not sent: it is drawn again from the
   night's seed (whoever shows the results has that world loaded). */

/* ---- recording (every page: whoever takes the night over as its host has the ways as well, 72 nsFrame) ---- */
const TRAIL_DT = 3;
function trailStep(dt) {
  if (G.phase != 'play' || G.winner) return;
  G.trT = (G.trT ?? 0) - dt;
  if (G.trT > 0) return;
  G.trT = TRAIL_DT;
  for (const e of G.ents) {
    if (e.out) continue;
    const p = [round(e.pos[0]), round(e.pos[2])];
    if (!e.p0) e.p0 = p;
    const dead = !alive(e) || e.kst;
    if (dead) { if (!e.dp) e.dp = p; continue }
    /* e.trail, not e.tr: e.tr is the trunk radius of the tree a creature is climbing (40-sim latch), and it is sent */
    const T = e.trail || (e.trail = []), l = T[T.length - 1];
    if (!l || hypot(l[0] - p[0], l[1] - p[1]) > 2.5) T.push(p);
  }
}
/* a path in at most 100 points, flattened: small enough to keep in the history and to send */
function trailPack(e, ok) {
  const T = [...(e.trail || [])], p = [round(e.pos[0]), round(e.pos[2])];
  if (!ok && e.dp) T.push(e.dp); else T.push(p);
  const n = T.length, k = max(1, n / 100), out = [];
  for (let i = 0; i < n; i += k) { const q = T[floor(i)]; out.push(q[0], q[1]) }
  const L = T[n - 1]; if (out[out.length - 2] != L[0] || out[out.length - 1] != L[1]) out.push(L[0], L[1]);
  return {p0: e.p0 || T[0], dp: ok ? (e.out ? p : 0) : e.dp || p, tr: out};
}

/* the lives before the last one (55e-lives, owner message 276): each with its own way, start and end, the first one first. n:
   how many points one gets, fewer the more of them there are, so that a night of many lives is no bigger to send */
const LIFE_MAX = 20, LIFE_PTS = 60;
const lifePack = h => { const q = trailPack(h, false); return {p0: q.p0, dp: q.dp, tr: lifeThin(q.tr, LIFE_PTS)} };
/* somebody comes back in a new body (old: the dead one) */
const lifeKeep = (old, e) => { e.lvs = [...(old.lvs || []), lifePack(old)].slice(-LIFE_MAX) };
function lifeThin(t, n) {
  const m = t.length / 2; if (m <= n) return t; const o = [];
  for (let i = 0; i < n; i++) { const k = round(i * (m - 1) / (n - 1)) * 2; o.push(t[k], t[k + 1]) } return o;
}
const livesPack = L => { const n = clamp(floor(260 / L.length), 10, LIFE_PTS); return L.slice(-LIFE_MAX).map(q => ({...q, tr: lifeThin(q.tr, n)})) };
/* every way of somebody: [{p0, dp, tr}], the last life last */
const nmLives = e => [...(e.lvs || []), e];

/* ---- where it is on the screen ---- */
const NMAP = {land: 0, job: 0, busy: 0, sheet: 0};   // land: there is a drawing of this night (it may still be growing)
/* A place on the map that is no place (a body the physics lost, a hole in what came over the network) or that lies far
   outside the world once made the land kilometres wide, and drawing it stopped the page for minutes: no button of the
   results answered (owner message 216). So whatever comes in is looked at once, here, before anything uses it */
const NM_FAR = 1300, nmNum = v => typeof v == 'number' && v > -1e7 && v < 1e7, nmPt = p => Array.isArray(p) && nmNum(p[0]) && nmNum(p[1]) ? [clamp(p[0], -NM_FAR, NM_FAR), clamp(p[1], -NM_FAR, NM_FAR)] : 0;
function nmClean(R) {
  if (!Array.isArray(R.P)) R.P = []; if (!Array.isArray(R.M)) R.M = []; R.P = R.P.filter(p => p && typeof p == 'object').slice(0, 40); R.M = R.M.filter(p => p && typeof p == 'object').slice(0, 8);
  for (const e of [...R.P, ...R.M]) {
    if (e.lvs) e.lvs = (Array.isArray(e.lvs) ? e.lvs : []).filter(q => q && typeof q == 'object').slice(-2 * LIFE_MAX);
    for (const q of nmLives(e)) {
      q.p0 = nmPt(q.p0); q.dp = nmPt(q.dp); const t = Array.isArray(q.tr) ? q.tr : [], o = [];
      for (let i = 0; i + 1 < t.length && o.length < 400; i += 2) { const p = nmPt([t[i], t[i + 1]]); if (p) o.push(p[0], p[1]) }
      q.tr = o.length ? o : 0;
    }
  }
  return R;
}
/* the stretch of woods the night was played in: every path, start and death, with room round them */
function nmBox(R) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
  const take = (x, z) => { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); n++ };
  for (const e of (R.P.length ? R.P : R.M).flatMap(nmLives)) { if (e.p0) take(e.p0[0], e.p0[1]); if (e.dp) take(e.dp[0], e.dp[1]); const t = e.tr || []; for (let i = 0; i < t.length; i += 2) take(t[i], t[i + 1]) }
  if (!n || !isFinite(x0 + x1 + z0 + z1)) return {cx: 0, cz: 0, hw: 260, hh: 260, none: 1};
  return {cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hw: (x1 - x0) / 2 + 26, hh: (z1 - z0) / 2 + 26};
}
const NM_OVER = .14;   // the picture reaches this much past every edge of the screen: it can be pushed a little, and the camera leaves it sideways as it dives
/* a view of the map: k px per metre, (wx, wz) under the middle of the screen */
const nmAt = (F, W, H, k, wx, wz) => ({W, H, F, k, wx, wz, X: x => (x - wx) * k + W / 2, Y: z => (z - wz) * k + H / 2, x0: wx - W * (.5 + NM_OVER) / k, z0: wz - H * (.5 + NM_OVER) / k, w: W * (1 + 2 * NM_OVER) / k, h: H * (1 + 2 * NM_OVER) / k});
/* the whole night in F, the part of the screen that is free for the map (CSS px); the land goes on under everything else */
function nmView(R, F, W, H) {
  F = {x: F.x, y: F.y, w: max(60, F.w), h: max(60, F.h)};   // (a window too small for any map still gets one)
  const b = nmBox(nmClean(R)), k = min((F.w - 20) / 2 / b.hw, (F.h - 20) / 2 / b.hh, min(F.w, F.h) / 180);   // (never closer than 180 m across)
  return nmAt(F, W, H, k, b.cx - (F.x + F.w / 2 - W / 2) / k, b.cz - (F.y + F.h / 2 - H / 2) / k);
}

/* ---- the land ----
   The very sheet that people carry (36c inkSheetGen), a few milliseconds at a time and never while a finger is on the page (92e endTurn). The first
   drawing of a night grows where it can be seen; a later one (nearer, or further along) takes the place of the one before when
   it is done. Nothing else is done on the page while the map lies there, so most of the time goes into it (owner message 503: zoomed out on a
   phone it took half a minute, and two thirds of that was waiting between two strokes) */
function nmDraw(cv, V, q, on, turn, done) {
  let it; const later = () => setTimeout(() => {
    if (!on()) return; if (!turn()) return later();
    const t = performance.now(), ms = G.phase == 'rise' ? 4 : 12; let end = false;
    try { it = it || inkSheetGen(cv.getContext('2d'), V, q); do end = it.next().done; while (!end && performance.now() - t < ms) } catch (x) { oops('night map', x); end = true }   // (what is drawn by then stays)
    endSpent(performance.now() - t, .4); if (end) done(); else later();
  }, G.phase == 'rise' ? 12 : 4);
  later();
}
const nmCanvas = (V, sw, sh, cv = document.createElement('canvas')) => { cv.width = sw; cv.height = sh; cv.inkV = V; cv.full = 0; return cv };
/* (stops if another drawing begins or another night's woods are loaded) */
function nmLand(V, sw, sh, q, done) {
  const job = ++NMAP.job, wc = G.worldCode, first = !NMAP.land, cv = nmCanvas(V, sw, sh, first ? $('enM') : undefined);
  NMAP.busy = 1; if (first) NMAP.land = 1; nmDraw(cv, V, q, () => job == NMAP.job && G.worldCode == wc, endTurnMap, () => { NMAP.busy = 0; done(cv, first) });
}
const nmStop = () => { NMAP.job++; NMAP.busy = 0 };
/* The whole sheet, out of sight, as soon as the map of the night is there: zoomed out it only has to be laid down (92e endBest). It waits
   for whatever is being drawn for the view itself */
function nmSheet(V, sw, sh, q, done) {
  const job = ++NMAP.sheet, wc = G.worldCode, cv = nmCanvas(V, sw, sh);
  nmDraw(cv, V, q, () => job == NMAP.sheet && G.worldCode == wc, () => !NMAP.busy && endTurnMap(), () => done(cv));
}
/* ---- the ways ----
   Everybody's way through the night over the land, on cv (its own view V, NM_OVER round the screen), each one unbroken line. Never a
   monster's, and no words (owner message 250: only the ways, and an X where somebody died). hi: the one picked in the list, drawn
   firmly while the rest go faint (-1: none). All of it is ink on that paper: nearer it is bigger, further smaller, never another size (V.pu, owner message 422). lf: only that one of their lives (nmLives; -1: all of them) */
function nmWays(cv, V, R, hi, L, lf = -1) {
  const c = cv.getContext('2d'), S = cv.width / (V.W * (1 + 2 * NM_OVER)), k = V.k * S, pu = V.pu || 1, u = S * pu, all = R.P.flatMap((e, i) => { const S = nmLives(e); return S.map((e, n) => ({e, i, n, old: n < S.length - 1})) });
  cv.inkV = V; c.penU = u; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, cv.width, cv.height); c.lineJoin = c.lineCap = 'round'; c.fillStyle = INK;
  const line = (q, w) => {
    const t = q.e.tr; if (!t || t.length < 4) return; let P = []; for (let i = 0; i < t.length; i += 2) { const x = (t[i] - V.x0) * k, y = (t[i + 1] - V.z0) * k, n = P.length; if (!n || hypot(x - P[n - 2], y - P[n - 1]) > 2.5 * u || i == t.length - 2) P.push(x, y) } if (P.length < 4) return; P = inkCurve(P, 3);
    /* a strip of clean paper under it, so that it can be followed through hatching and trees */
    c.strokeStyle = PAPER; c.lineWidth = (w + 3.4) * u; const a = c.globalAlpha; c.globalAlpha = a * .82; inkPath(c, P); c.stroke(); c.globalAlpha = a;
    c.beginPath(); inkPen(c, P, max(w * u, .8 * S), 0, 0, q.i);
    c.fill();
  };
  const lit = hi >= 0 && hi < all.length; c.globalAlpha = lit ? .26 : 1; for (const q of all) if (q.i != hi) { if (!lit) c.globalAlpha = q.old ? .6 : 1; line(q, lit ? 1 : all.length > 7 ? 1.25 : 1.5) }
  const own = all.filter(q => q.i == hi), on = q => lf < 0 || q.n == lf; c.globalAlpha = .7; for (const q of own) if (!on(q)) line(q, 1.2);
  c.globalAlpha = 1; for (const q of own) if (on(q)) line(q, 2.5);
  for (const one of own) if (on(one) && one.e.p0) { const x = (one.e.p0[0] - V.x0) * k, y = (one.e.p0[1] - V.z0) * k; c.fillStyle = PAPER; c.beginPath(); c.arc(x, y, 5.6 * u, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x, y, 3.2 * u, 0, TAU); c.fill() }   // (where they began)
  /* the blood of the dead, over ink and paper alike. L: whose, where (px of the page) */
  /* (as big as the X there, in metres of the woods) */
  for (const q of L || []) { c.globalAlpha = lit && (hi != q.i || lf >= 0 && q.n != lf) ? .4 : 1; inkStain(c, (q.x + V.W * NM_OVER) * S, (q.y + V.H * NM_OVER) * S, (q.old ? .2 : .3) * endMk(EN.V0 || V) * k, q.sd, goreK('stain'))/* (less of it with less gore on: 80b) */ } c.globalAlpha = 1;
}
const PAPER = '#e6d9bd';
