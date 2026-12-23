/* ===== Gullies: dry ditches the rain has cut =====
   Two metres deep, a few metres wide, 30 to 60 m long, running down the lie of the land and open at both ends. Down one side
   and up the other is a scramble on hands and feet; round the end is a walk; or over it on what lies across (22c: a fallen
   tree, planks somebody laid, some of them rotten). Down in one you are out of sight. About half of them cut a trail.
   The shape is part of the ground (hFeat, 21-layout: gullyCut); it is made from the seed like everything else. */
let GULLIES = [];     /* {pts: [[x, z]], dep: [how deep at each], trail} */
const GULLY = { deep: 2.1, side: 1.55, floor: .4 };   /* the walls: metres out per metre up (a slope of about .7: past .85 nobody gets straight up it) */
const gullyHalf = (g, i) => GULLY.floor + g.dep[i] * g.sd[i];   /* from its middle line to the lip */

/* how far the ground at (x, z) is cut down by the segments in this cell */
function gullyCut(L, x, z) {
  let b = 1e9, dep = 0, sd = 1;
  for (const s of L) {
    const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = clamp(((x - s.a[0]) * dx + (z - s.a[1]) * dz) / s.l2), d = hypot(x - s.a[0] - dx * t, z - s.a[1] - dz * t);
    if (d < b) { b = d; dep = lerp(s.da, s.db, t); sd = lerp(s.sa, s.sb, t) }
  }
  if (b > 7 || dep < .01) return 0;
  /* crumbled sides: the lip wanders in and out */
  const d = max(0, b + (.3 * n2(x / 3 + 9, z / 3) + .05 * n2(x / .9, z / .9 + 4)) * min(1, dep)), t = clamp(1 - (d - GULLY.floor) / (dep * sd + .01));
  return dep * (.78 * t + .22 * t * t * (3 - 2 * t));
}
/* called at the end of buildLayout, when the water, the trails and the road are known */
function gulliesBuild() {
  GULLIES = []; const R = rng((SEED * 6007 + 77) >>> 0), sites = REGL.filter(r => r.S), o = {};
  const free = (x, z) => rimDist(x, z) < -60 && hypot(x, z) > 40 && sites.every(r => hypot(x - r.x, z - r.z) > (r.R || 8) + 24) && !CLIFFS.some(C => abs(hypot(x - C.x, z - C.z) - C.R) < 34)
    && (!ROAD || polyDist(ROAD.pts, x, z)[0] > 16) && !waterSample(x, z, o, 0) && !PONDS.some(p => hypot(p.x - x, p.z - z) < p.R + 26);
  /* (of the finished land: a river's valley may be cut twenty metres into what lay there before) */
  const grad = (x, z) => [(hFeat(x + 4, z) - hFeat(x - 4, z)) / 8, (hFeat(x, z + 4) - hFeat(x, z - 4)) / 8];
  const tp = TRAILS.filter(T => T.pts.length > 9);
  for (let k = 0, m = 0; k < 420 && m < 18; k++) {
    /* where: across a trail, or anywhere */
    let x, z, dir = null, T = null;
    if (m % 2 == 0 && tp.length) { T = tp[floor(R() * tp.length)]; const i = 4 + floor(R() * (T.pts.length - 8)), a = T.pts[i], b = T.pts[i + 1]; [x, z] = a; dir = atan2(b[0] - a[0], b[1] - a[1]) + PI / 2 + (R() - .5) * .5 }
    else { const a = R() * TAU, r = 90 + sqrt(R()) * (WORLD_R - 220); x = cos(a) * r; z = sin(a) * r }
    if (!free(x, z) || GULLIES.some(g => g.pts.some(p => hypot(p[0] - x, p[1] - z) < 95))) continue;
    const g0 = grad(x, z), s0 = hypot(...g0); if (s0 > .3 || !T && s0 < .02) continue;
    if (dir == null) dir = atan2(-g0[0], -g0[1]) + (R() - .5) * .5; else if (s0 > .1 && abs(sin(dir - atan2(-g0[0], -g0[1]))) > .75) continue;   /* (never along a hillside) */
    /* both ways from there, wandering */
    const half = 4 + floor(R() * 4), run = s => { let p = [x, z], a = dir + (s < 0 ? PI : 0); const L = []; for (let i = 0; i < half; i++) { a += (R() - .5) * .42; p = [p[0] + sin(a) * 4.2, p[1] + cos(a) * 4.2]; L.push(p) } return L };
    const pts = [...run(-1).reverse(), [x, z], ...run(1)], n = pts.length; if (!pts.every(p => free(...p) && hypot(...grad(...p)) < .36)) continue;
    /* (another trail that would run along it) */
    if (TRAILS.some(Q => Q !== T && pts.some(p => polyDist(Q.pts, ...p)[0] < 6)) || T && pts.some((p, i) => abs(i - half) > 2 && polyDist(T.pts, ...p)[0] < 5)) continue;
    const D = GULLY.deep * (.8 + .4 * R()), dep = pts.map((_, i) => D * smooth(0, 2.6, i) * smooth(0, 2.6, n - 1 - i) * (.88 + .24 * R()));
    /* where the land itself rises away from it, that side has worn back further: the two slopes add up */
    const sd = pts.map(([x, z], i) => {
      const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; let up = 0;
      for (const s of [-1, 1]) { let h0 = hFeat(x, z); for (let d = 1.3; d < 5.3; d += 1.3) { const h = hFeat(x + nx * s * d, z + nz * s * d); up = max(up, (h - h0) / 1.3); h0 = h } }
      return clamp(1.11 / (.76 - up), GULLY.side, 2.3);
    });
    GULLIES.push({ pts, dep, sd, trail: T, mid: half, D }); m++;
    for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1]; fgAdd(min(a[0], b[0]) - 7, min(a[1], b[1]) - 7, max(a[0], b[0]) + 7, max(a[1], b[1]) + 7, 'gu', { a, b, da: dep[i], db: dep[i + 1], sa: sd[i], sb: sd[i + 1], l2: (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 }) }
  }
}
/* the ways over each: on its trail a footbridge or a log somebody rolled across; elsewhere a fallen tree or two, or a dead
   one that could be pushed. (spansBuild, 22b: put(S) puts a bridge into the world; natLog and natSnag are in 22c) */
function gullyWays(put, HOW, q) {
  /* the crumbled lips are no made ground: only where the planks lie flush with them, from corner to corner */
  const lies = S => { const g = (u, w) => { const p = spW(S, u, w); return terrainH(p[0], p[1]) }; let m = 0; for (const u of [-.7, -.3, 0, .3, .7]) { const U = u * S.hw; for (const s of [-1, 1]) m = max(m, abs((s < 0 ? S.y[0] : S.y[S.n - 1]) + U * spRoll(S, s * S.hl) - g(U, s * (S.hl + .03))) * (abs(u) < .5 ? 1 : .6)); for (let i = 0; i < S.n; i++) { const w = -S.hl + (i + .5) * S.p; m = max(m, (g(U, w) - U * spRoll(S, w) - S.y[i]) * 2) } } return m < .045 };
  let k = 0;
  for (const g of GULLIES) {
    g.ways = []; if (!g.trail) continue; const i = g.mid, a = g.pts[i - 1], b = g.pts[i + 1], [x, z] = g.pts[i], yaw = atan2(b[0] - a[0], b[1] - a[1]) + PI / 2, W = gullyHalf(g, i) - .3, bed = terrainH(x, z), nr = k++;
    if (nr % 4 == 3) continue;   /* (a log lies here instead: gullyLogs) */
    const o = { creek: 1, small: 1, dry: g }, S = spanBest('plank', x, z, yaw, bed, W, o); if (!S || S.bad > .05 || !lies(S)) continue;   /* (then a log lies here) */
    S.L = bed; if (nr % 2) spanBreak(S, HOW[[1, 0, 3, 2, 4][(nr >> 1) % 5]], q); else { S.rot = .2 + q() * .6; for (let i = 2; i < S.n - 2; i++) if (q() < (S.rot - .3) * .3) S.b[i] = 2 }
    put(S); g.ways.push(S);
  }
}
function gullyLogs(q, add) {
  for (const g of GULLIES) {
    const n = g.pts.length, lay = (i, r, sn) => {
      const a = g.pts[i - 1], b = g.pts[i + 1], [x, z] = g.pts[i], an = atan2(b[0] - a[0], b[1] - a[1]) + PI / 2 + (q() - .5) * .5 + (q() < .5 ? PI : 0), s = sin(an), c = cos(an), W = gullyHalf(g, i) + .9 + q(), W2 = sn ? gullyHalf(g, i) + .7 : W + q() * .8;
      const A = [x - s * W2, z - c * W2], B = [x + s * W, z + c * W]; if (g.dep[i] < 1 || !natClear(...A, 1.2) || !natClear(...B, 1.2) || abs(terrainH(...A) - terrainH(...B)) > 1.1) return 0;
      if (sn) { natSnag(add({ k: 'snag', gully: 1 }), A, B, r, q); return 1 }
      const l = natLog(...A, ...B, r, { creek: 1, gully: 1 }); natTrim(l, q, q() * .3); NLOGS.push(l); g.ways.push(l); return 1;
    };
    const m = g.mid; if (!g.ways.length) for (const i of [m, m - 1, m + 1]) if (lay(i, .26 + q() * .14)) break;
    if (n > 10) { const i = m > 4 && q() < .5 ? m - 3 : m + 3; if (g.dep[i] && i < n - 2) lay(i, .19 + q() * .16, q() < .35) }
  }
}

/* ---------- an AI person at one ----------
   The scramble down and up costs time and breath: what lies across is taken when it is not far out of the way and the risk is
   worth it (wRisk, 49-water-ai: the same numbers as over a river). The walk along it is wNarrow's. */
function gullyWay(e, A, T) {
  const X = A.gx; if (X) {
    if (G.t > X.t || dist2(X.T, T) > 9 && dist2(T, e.pos) > 6 || X.S && !spOpen(X.S)) A.gx = null;
    else { const [al, , L] = wOnLine(e.pos, X.a, X.b); if (al > L - .5 || dist2(X.b, e.pos) < 1.3) A.gx = null; else { const n = A.wno && A.wno[X.key] > G.t; if (n) { A.gx = null; return T } if (al < 0 && dist2(X.a, e.pos) > 1.2) return X.a; A.wok = 0; return wNarrow(e, A, X, T) } }
    return T;
  }
  if (A.gck > G.t || !e.ground || e.state != 'ok') return T; A.gck = G.t + .6;
  const dx = T[0] - e.pos[0], dz = T[2] - e.pos[2], D = hypot(dx, dz); if (D < 4) return T; const u = min(1, 16 / D), a = [e.pos[0], e.pos[2]], b = [a[0] + dx * u, a[1] + dz * u];
  for (const g of GULLIES) {
    if (!g.ways.length || abs(g.pts[g.mid][0] - a[0]) > 60 || abs(g.pts[g.mid][1] - a[1]) > 60) continue; const h = spCrossAt(a, b, g.pts); if (!h || g.dep[h[2]] < .9) continue;
    const thr = A.threat && G.t - A.threat.t < 6 ? 1 : 0, no = A.wno || {}; let best = null, bc = D + (thr ? 9 : 26);
    for (const w of g.ways) { const S = w.b0 ? w : null; if (S && !spOpen(S)) continue; let p, q, y; if (S) { const [m, n] = spEnds(S); p = m; q = n; y = [m[1], n[1]] } else { p = w.a; q = w.b; y = [p[1] + w.r, q[1] + w.r] }
      if (dist2(p, e.pos) > dist2(q, e.pos)) { [p, q] = [q, p]; y.reverse() } const L = dist2(p, q) || 1, ex = (q[0] - p[0]) / L * NAR_E, ez = (q[2] - p[2]) / L * NAR_E, c = { key: 'g' + (S ? S.id : round(w.x * 10)), nar: S ? S.hw : w.r, S, y, a: [p[0] - ex, y[0], p[2] - ez], b: [q[0] + ex, y[1], q[2] + ez] };
      const v = dist2(c.a, e.pos) + dist2(c.a, c.b) + dist2(c.b, T) + wRisk(e, c, thr) * .5 + (no[c.key] > G.t ? 200 : 0); if (v < bc) { bc = v; best = c } }
    if (best) { A.gx = { ...best, T: [...T], t: G.t + 25 + dist2(best.a, e.pos) }; return best.a }
  }
  return T;
}
