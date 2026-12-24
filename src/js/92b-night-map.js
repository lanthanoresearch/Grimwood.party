/* ===== The map of the night (docs/work/end-of-night.md) =====
   The stretch of woods a night was played in, as a map drawn in black ink on old paper (36c-ink-map: hills, woods, water,
   roads, houses where they really are), and over it the way each person and each monster went. The results open on it
   (92e-end-screen puts the marks on it).
   The host records the paths (trailStep, a point every few seconds) and packs them into the night's result
   (trailPack), so everyone who sees the results gets the same map. The land is not sent: it is drawn again from the
   night's seed (whoever shows the results has that world loaded). */

/* ---- recording (host) ---- */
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

/* ---- where it is on the screen ---- */
const NMAP = {land: 0, job: 0};   // land: there is a drawing of this night (it may still be growing)
/* A place on the map that is no place (a body the physics lost, a hole in what came over the network) or that lies far
   outside the world once made the land kilometres wide, and drawing it stopped the page for minutes: no button of the
   results answered (owner message 216). So whatever comes in is looked at once, here, before anything uses it */
const NM_FAR = 1300, nmNum = v => typeof v == 'number' && v > -1e7 && v < 1e7, nmPt = p => Array.isArray(p) && nmNum(p[0]) && nmNum(p[1]) ? [clamp(p[0], -NM_FAR, NM_FAR), clamp(p[1], -NM_FAR, NM_FAR)] : 0;
function nmClean(R) {
  if (!Array.isArray(R.P)) R.P = []; if (!Array.isArray(R.M)) R.M = []; R.P = R.P.filter(p => p && typeof p == 'object').slice(0, 40); R.M = R.M.filter(p => p && typeof p == 'object').slice(0, 8);
  for (const e of [...R.P, ...R.M]) {
    e.p0 = nmPt(e.p0); e.dp = nmPt(e.dp); const t = Array.isArray(e.tr) ? e.tr : [], o = [];
    for (let i = 0; i + 1 < t.length && o.length < 400; i += 2) { const q = nmPt([t[i], t[i + 1]]); if (q) o.push(q[0], q[1]) }
    e.tr = o.length ? o : 0;
  }
  return R;
}
/* the stretch of woods the night was played in: every path, start and death, with room round them */
function nmBox(R) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
  const take = (x, z) => { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); n++ };
  for (const e of [...R.P, ...R.M]) { if (e.p0) take(e.p0[0], e.p0[1]); if (e.dp) take(e.dp[0], e.dp[1]); const t = e.tr || []; for (let i = 0; i < t.length; i += 2) take(t[i], t[i + 1]) }
  if (!n || !isFinite(x0 + x1 + z0 + z1)) return {cx: 0, cz: 0, hw: 260, hh: 260, none: 1};
  return {cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hw: (x1 - x0) / 2 + 26, hh: (z1 - z0) / 2 + 26};
}
const NM_GORE = 1;       // how much blood is on it: 0 none, 1 all of it (for a setting to turn down)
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
   it is done */
function nmLand(V, sw, sh, q, done) {
  const job = ++NMAP.job, wc = G.worldCode, first = !NMAP.land, cv = first ? $('enM') : document.createElement('canvas'); cv.width = sw; cv.height = sh; cv.inkV = V;
  let it; const on = () => job == NMAP.job && G.worldCode == wc;   // (stops if another drawing begins or another night's woods are loaded)
  const later = () => setTimeout(() => {
    if (!on()) return; if (!endTurn()) return later();
    const t = performance.now(), ms = G.phase == 'rise' ? 4 : first ? 8 : 5; let end = false;
    try { it = it || inkSheetGen(cv.getContext('2d'), V, q); do end = it.next().done; while (!end && performance.now() - t < ms) } catch (x) { oops('night map', x); end = true }   // (what is drawn by then stays)
    endSpent(performance.now() - t, first ? .6 : 1.5); if (end) done(cv, first); else later();
  }, 12);
  if (first) NMAP.land = 1; later();
}
/* ---- the ways ----
   Everybody's way through the night over the land, on cv (its own view V, NM_OVER round the screen): a person's one unbroken line,
   a monster's long scratches. hi: the one picked, drawn firmly while the rest go faint (-1: none) */
function nmWays(cv, V, R, hi, L, B = []) {
  B = [...B];
  const c = cv.getContext('2d'), S = cv.width / (V.W * (1 + 2 * NM_OVER)), k = V.k * S, u = S, all = [...R.P.map((e, i) => ({e, i, mon: 0})), ...R.M.map((e, i) => ({e, i: R.P.length + i, mon: 1}))];
  cv.inkV = V; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, cv.width, cv.height); c.lineJoin = c.lineCap = 'round'; c.fillStyle = INK;
  const line = (q, w) => {
    const t = q.e.tr; if (!t || t.length < 4) return; let P = []; for (let i = 0; i < t.length; i += 2) { const x = (t[i] - V.x0) * k, y = (t[i + 1] - V.z0) * k, n = P.length; if (!n || hypot(x - P[n - 2], y - P[n - 1]) > 2.5 * u || i == t.length - 2) P.push(x, y) } if (P.length < 4) return; P = inkCurve(P, 3);
    /* a strip of clean paper under it, so that it can be followed through hatching and trees */
    c.strokeStyle = PAPER; c.lineWidth = (w + 3.4) * u; const a = c.globalAlpha; c.globalAlpha = a * .82; inkPath(c, P); c.stroke(); c.globalAlpha = a;
    c.beginPath(); if (!q.mon) inkPen(c, P, w * u, 0, 0, q.i);
    else { let D = [P[0], P[1]], L = 0, gap = 0; for (let i = 2; i < P.length; i += 2) { const x0 = P[i - 2], y0 = P[i - 1], dx = P[i] - x0, dy = P[i + 1] - y0, l = hypot(dx, dy) || 1e-3, n = max(1, ceil(l / (3 * u))); for (let j = 1; j <= n; j++) { const x = x0 + dx * j / n, y = y0 + dy * j / n; L += l / n; if (gap) { if (L > 5 * u) { gap = 0; L = 0; D = [x, y] } } else { D.push(x, y); if (L > 15 * u) { inkPen(c, D, w * 1.35 * u, 4 * u, 10 * u, i); gap = 1; L = 0 } } } } if (!gap) inkPen(c, D, w * 1.35 * u, 4 * u, 6 * u, 1) }
    c.fill();
  };
  /* jotted by whoever put it together: a ring round where they set out, and where it came from */
  const jot = (L, t, sd) => { const Q = L.map(e => e.p0).filter(p => p && nmNum(p[0]) && nmNum(p[1])); if (!Q.length) return; let x = 0, z = 0; for (const p of Q) { x += p[0] / Q.length; z += p[1] / Q.length } const f = max(...Q.map(p => hypot(p[0] - x, p[1] - z))); if (f > 70) return;
    const X = (x - V.x0) * k, Y = (z - V.z0) * k, r = max(11 * u, f * k + 7 * u), P = []; for (let i = 0; i <= 22; i++) { const a = -2.2 + i / 22 * (TAU + .5), q = r * (1 + i * .006); P.push(X + cos(a) * q * 1.1, Y + sin(a) * q * .92) }
    const h = 8.6 * u, w = inkWide(t, h), o = [V.W * NM_OVER, V.H * NM_OVER],
      /* the words where nothing else is written, or not at all */
      at = [[X - w / 2, Y + r + 5 * u], [X - w / 2, Y - r - 5 * u - h], [X + r * 1.15 + 5 * u, Y - h / 2], [X - r * 1.15 - 5 * u - w, Y - h / 2]].find(([a, b]) => { const x = a / S - o[0], y = b / S - o[1], F = V.F; return x > F.x + 4 && y > F.y + 4 && x + w / S < F.x + F.w - 4 && y + h / S < F.y + F.h - 4 && !B.some(q => x < q[0] + q[2] && q[0] < x + w / S && y < q[1] + q[3] && q[1] < y + h / S) }); if (at) B.push([at[0] / S - o[0], at[1] / S - o[1], w / S, h / S]); const go = () => { c.beginPath(); inkPen(c, inkCurve(P, 3), 1.5 * u, 6 * u, 14 * u, sd); if (at) inkWrite(c, t, at[0], at[1], h, 1.25 * u, sd) }; go(); c.strokeStyle = PAPER; c.lineWidth = 3.4 * u; c.stroke(); go(); c.fill() };
  c.globalAlpha = hi >= 0 ? .26 : 1; for (const m of [1, 0]) for (const q of all) if (q.mon == m && q.i != hi) line(q, hi >= 0 ? 1 : all.length > 7 ? 1.25 : 1.5);
  c.globalAlpha = hi >= 0 ? .3 : 1; jot(R.P, 'SET OUT HERE', 3); jot(R.M.filter(e => !e.lv), R.M.length > 1 ? 'THEY CAME FROM HERE' : 'IT CAME FROM HERE', 8);
  c.globalAlpha = 1; const one = all.find(q => q.i == hi); if (one) line(one, 2.5);
  if (one && one.e.p0) { const x = (one.e.p0[0] - V.x0) * k, y = (one.e.p0[1] - V.z0) * k; c.fillStyle = PAPER; c.beginPath(); c.arc(x, y, 5.6 * u, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x, y, 3.2 * u, 0, TAU); c.fill() }   // (where they began)
  /* the blood of the dead, over ink and paper alike. L: whose, where (px of the page), what it is */
  for (const q of L || []) { c.globalAlpha = hi >= 0 && hi != q.i ? .4 : 1; inkStain(c, (q.x + V.W * NM_OVER) * S, (q.y + V.H * NM_OVER) * S, 13 * u, q.sd, NM_GORE) } c.globalAlpha = 1;
}
const PAPER = '#e6d9bd';
/* marks that would lie on each other move apart until each can be hit with a thumb (d px between them), as near to
   their true place as that allows, inside F */
function nmFan(Q, d, F) {
  Q.forEach((q, i) => { const a = i * 2.4; q.mx = q.sx + cos(a) * .5; q.my = q.sy + sin(a) * .5 });
  for (let n = 0; n < 160; n++) {
    let mv = 0;
    for (let i = 0; i < Q.length; i++) for (let j = 0; j < i; j++) {
      const a = Q[i], b = Q[j]; let x = a.mx - b.mx, y = a.my - b.my, l = hypot(x, y); if (l >= d) continue;
      if (l < .01) { x = cos(i * 2.4); y = sin(i * 2.4); l = 1 } const s = (d - min(l, d)) * .5 / l + .001; a.mx += x * s; a.my += y * s; b.mx -= x * s; b.my -= y * s; mv = 1;
    }
    for (const q of Q) { if (n < 110) { q.mx += (q.sx - q.mx) * .03; q.my += (q.sy - q.my) * .03 } q.mx = clamp(q.mx, F.x + d * .5, F.x + F.w - d * .5); q.my = clamp(q.my, F.y + d * .5, F.y + F.h - d * .5) }
    if (!mv && n > 110) break;
  }
  /* alone where it is: exactly there */
  for (const q of Q) if (hypot(q.mx - q.sx, q.my - q.sy) < 1.5) { q.mx = q.sx; q.my = q.sy }
}
