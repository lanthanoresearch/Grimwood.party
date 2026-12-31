/* ===== Everything stands on its ground (owner: "a whole camp and stuff is into the ground because the ground is a hill") =====
   What was wrong: the ground of a place is levelled (20c siteH), but where the slope from there into the hillside would have been too steep to
   walk, a camp, a lamp or a wreck got no level ground at all, and was still drawn flat: half in the hill, half in the air. And
   things that stand about by themselves were put down wherever their middle fitted.
   Now, in a night with the mark 2 (opt.dens, the host's castNight; 1 and none: the woods from before, to the last thing):
     1. such a place gets level ground under all of it and a longer, softer slope round it, or else moves to the nearest spot that can have
        them, and the ends of its trails with it (siteSettle);
     2. a silo gets level ground of its own (PADS: part of terrainH, so everybody walks on what is drawn);
     3. everything else lies or stands as the land does (standLay); where the land is too crooked for it, it is moved a few steps to
        where it is not, and what finds no such spot is not there (standAll). */
const STAND = {v: 0, in: .13, over: .08};                       // on: this night has it; how deep in and how high over its ground a foot may be
/* how far from the middle a place needs its ground level (metres), where that is less than all it is given */
const SITE_FLAT = {camp: 5.3, lamp: 3, wreck: 3.4};
let PADS = new Map();                                          // 32 m cells (fgk) -> level ground under single things
function padAdd(P) { const m = P.R + P.B; for (let i = floor((P.x - m) / FG); i <= floor((P.x + m) / FG); i++) for (let j = floor((P.z - m) / FG); j <= floor((P.z + m) / FG); j++) { const k = i * 65536 + j, a = PADS.get(k); if (a) a.push(P); else PADS.set(k, [P]) } }
function padH(x, z, h) { const L = PADS.get(fgk(x, z)); if (L) for (const P of L) { const d = hypot(x - P.x, z - P.z); if (d < P.R + P.B) h = lerp(h, P.h, 1 - smooth(P.R, P.R + P.B, d)) } return h }

/* a place on a hillside: the height, the level ground and the slope round it that people can walk up, here or as near as may be.
   S: all places. False: there is no such spot (it stays, level, with the longest slope there is room for) */
function siteSettle(r, S) {
  const flat = SITE_FLAT[r.t] ? [r.R, SITE_FLAT[r.t]] : [r.R], o = {};
  const dry = (x, z, m) => { const w = waterSample(x, z, o, 0); return !w || w.out > m };
  /* room for slopes that reach m metres out: they may not bury water or a ditch, nor tilt another place's floor */
  const room = (x, z, m) => {
    for (const s of S) if (s !== r && hypot(s.x - x, s.z - z) < (s.lR ?? s.R) + m + .5) return false;
    for (const f of [.5, .8, 1]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, X = x + sin(a) * m * f, Z = z + cos(a) * m * f; if (!dry(X, Z, 3)) return false; const c = FGRID.get(fgk(X, Z)); if (c && c.gu.length) for (const s of c.gu) if (segD(s, X, Z) < 5) return false }
    return true;
  };
  const ways = (x, z, B_) => {
    const h = hFeat(x, z), R = r.R; let av = 0; for (let i = 0; i < 12; i++) av += hFeat(x + sin(i / 12 * TAU) * (R + 5), z + cos(i / 12 * TAU) * (R + 5)) / 12;
    for (const B of B_) { if (B > 16 && !room(x, z, flat[flat.length - 1] + B)) break; for (const L of flat) if (L + B < 44) for (const y of [h, (h + av) / 2, av]) if (siteWalk(x, z, y, L, B)) return [y, L, B] }
    return null;
  };
  const set = (q, x, z) => { r.x = x; r.z = z; r.h0 = r.h = q[0]; if (q[1] != r.R) r.lR = q[1]; if (q[2] != 16) r.B = q[2]; return true };
  let q = ways(r.x, r.z, [16, 21, 27, 33]); if (q) return set(q, r.x, r.z);
  if (!r.verge) {
    const T = TRAILS.filter(t => [t.pts[0], t.pts[t.pts.length - 1]].some(p => hypot(p[0] - r.x, p[1] - r.z) < .01)), d0 = hypot(r.x, r.z);
    for (let k = 1; k <= 16; k++) for (let a = 0; a < 14; a++) {
      const g = a / 14 * TAU + k * .7, x = r.x + sin(g) * k * 4, z = r.z + cos(g) * k * 4, R = r.R;
      if (hypot(x, z) < min(d0, 70) || rimDist(x, z) > -(R + 60) || x < 0 && x > -190 && abs(z) < -x * .55 + 9 + R) continue;
      if (S.some(s => s !== r && hypot(s.x - x, s.z - z) < s.R + R + 34) || CLIFFS.some(C => abs(hypot(x - C.x, z - C.z) - C.R) < R + 26) || ROAD && polyDist(ROAD.pts, x, z)[0] < R + 7 || !room(x, z, R + 14)) continue;
      const q = ways(x, z, [16, 21]); if (!q) continue;
      /* its trails end where it now stands: their last stretch bends over, on dry ground and no steeper than one can walk */
      const N = T.map(t => trailBend(t.pts, r.x, r.z, x - r.x, z - r.z)); if (N.some(P => !P || P.some(p => p[2] && !dry(p[0], p[1], 2)))) continue;
      T.forEach((t, i) => { t.pts = N[i].map(p => [p[0], p[1]]) }); return set(q, x, z);
    }
  }
  /* (a building is level in any case, and was: then its slope is steep) */
  if (!SITE_FLAT[r.t]) return false;
  const L = SITE_FLAT[r.t], h = hFeat(r.x, r.z); let B = 16; for (const b of [21, 27, 33]) if (room(r.x, r.z, L + b)) B = b; set([h, L, B], r.x, r.z); return false;
}
/* two that stand closer together than their slopes are long (by the road): the slope of one may not tilt the floor of the other */
function sitesApart(S) {
  for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) {
    const a = S[i], b = S[j], d = hypot(a.x - b.x, a.z - b.z), R = r => r.lR ?? r.R, B = r => r.B ?? 16; if (d >= R(a) + R(b) + max(B(a), B(b))) continue;
    for (const r of [a, b]) if (SITE_FLAT[r.t]) r.lR = min(R(r), SITE_FLAT[r.t]);
    const g = max(3, d - R(a) - R(b)); a.B = min(B(a), g); b.B = min(B(b), g);
  }
}
/* the points of a trail that ends at (x, z), its last sixty metres drawn over by (dx, dz); [2]: this one moved. Null when that bends it too sharply */
function trailBend(P, x, z, dx, dz) {
  const e = hypot(P[0][0] - x, P[0][1] - z) < .01 ? 0 : P.length - 1, D = hypot(dx, dz), W = max(40, D * 2), Q = P.map((p, i) => { const d = hypot(p[0] - x, p[1] - z), k = i == P.length - 1 - e ? 0 : 1 - smooth(0, W, d); return [p[0] + dx * k, p[1] + dz * k, k > 0] });
  return hypot(P[P.length - 1 - e][0] - x, P[P.length - 1 - e][1] - z) < W * .6 ? null : Q;
}

/* the ground under the silos, as soon as they are there. By a barn it is the barn's own height, so that its floor stays as it is */
function siloPads(S) {
  for (const p of SILOS) {
    const R = 4.4, B = 8, s = S.filter(s => hypot(s.x - p.x, s.z - p.z) < s.R + R + B + 2).sort((a, b) => hypot(a.x - p.x, a.z - p.z) - a.R - hypot(b.x - p.x, b.z - p.z) + b.R)[0];
    let av = 0; for (let i = 0; i < 12; i++) av += terrainH(p.x + sin(i / 12 * TAU) * 3.2, p.z + cos(i / 12 * TAU) * 3.2) / 12;
    p.pad = {x: p.x, z: p.z, h: s ? s.h ?? s.h0 ?? hFeat(s.x, s.z) : av, R, B};
  }
  for (const p of SILOS) padAdd(p.pad);
}

/* where a thing touches the ground, in its own frame */
function standFeet(p) {
  const T = PT[p.k], F = []; if (p.k == 'silo') return T.foot;
  if (p.k == 'gcrate') return [[-.32, -.68], [.32, -.68], [-.32, .68], [.32, .68], [0, 0], [-.32, 0], [.32, 0]];
  for (const q of T.foot || []) F.push(q);
  if (STAND_LAID(p.k)) F.mid = 1;                               // (nor may the ground come up through its middle)
  for (const q of T.col) if (!Array.isArray(q)) p.k == 'well' ? F.push([.95, 0], [-.95, 0], [0, .95], [0, -.95]) : F.push(q.c); else if (!(q[7] > .6)) F.push([q[0] - q[2], q[1] - q[3]], [q[0] + q[2], q[1] - q[3]], [q[0] - q[2], q[1] + q[3]], [q[0] + q[2], q[1] + q[3]]);
  if (p.k == 'fire' || p.k == 'fireCold') for (let i = 0; i < 6; i++) F.push([sin(i / 6 * TAU) * .62, cos(i / 6 * TAU) * .62]);
  if (LADDER_FOOT[p.k]) F.push(LADDER_FOOT[p.k]);
  return F;
}
const LADDER_FOOT = {stand: [0, 1.9], tower: [0, 3.05]};       // (the lowest rung too is within reach)
const STAND_LAID = k => LAID.has(k) || k == 'woodpile';
/* its height and lie at (p.x, p.z); returns how far it is from standing right there (0: it does) */
function standLay(p) {
  const F = standFeet(p), H = F.map(f => { const [x, z] = pW(p, f[0], f[1]); return terrainH(x, z) }); let lo = 1e9, hi = -1e9;
  if (STAND_LAID(p.k)) {
    /* the plane that lies best on it, and no steeper than the thing could */
    const cap = VEH[p.k] || p.k == 'car' ? .22 : p.k == 'woodpile' ? .16 : p.k == 'picnic' || p.k == 'bench' ? .26 : .34; let mu = 0, mw = 0, mh = 0; const n = F.length || 1;
    F.forEach((f, i) => { mu += f[0] / n; mw += f[1] / n; mh += H[i] / n }); let a = .02, b = 0, c = .02, d = 0, e = 0;
    F.forEach((f, i) => { const u = f[0] - mu, w = f[1] - mw, h = H[i] - mh; a += u * u; b += u * w; c += w * w; d += u * h; e += w * h }); const q = a * c - b * b;
    if (n > 2) { p.gu = clamp((d * c - e * b) / q, -cap, cap); p.gw = clamp((e * a - d * b) / q, -cap, cap) } else { const h = .4, T = (u, w) => terrainH(...pW(p, u, w)); p.gu = clamp((T(h, 0) - T(-h, 0)) / (2 * h), -cap, cap); p.gw = clamp((T(0, h) - T(0, -h)) / (2 * h), -cap, cap) }
    F.forEach((f, i) => { const v = H[i] - p.gu * f[0] - p.gw * f[1]; lo = min(lo, v); hi = max(hi, v) });
    if (F.mid) hi = max(hi, terrainH(p.x, p.z));
    p.y = min((lo + hi) / 2 - .01, lo + STAND.over); const off = max(0, hi - p.y - STAND.in); if (p.k == 'carFlip') p.y += 1.42; return off;
  }
  for (const h of H) { lo = min(lo, h); hi = max(hi, h) }
  if (p.k == 'gcrate') { p.y = crateY(p); return max(0, hi - lo - .3) }                     // (its lowest boards reach down that far: 40c)
  const D = DEEP[p.k] ? p.k == 'outhouse' ? .3 : DEEP[p.k] - .15 : .3;                       // how far its feet go down
  p.y = min(hi - .02, lo + D); return max(0, hi - p.y - STAND.in);
}
/* all of them, at the end of buildProps: laid where they are, else moved a little, else left out (p.off, as the panels of a fence over a drop:
   the numbers of the others stay). S: the places */
function standAll(S) {
  const path = []; for (const t of TRAILS) if (!t.xs) path.push(t.pts); const out = new Set();
  for (const p of PROPS) {
    if (p.y != null || p.off) continue;
    if (p.k == 'fence' || p.k == 'fenceB') { propLay(p); if (!p.off && terrainH(p.x, p.z) - p.y > .3) p.off = 1; continue }   /* (a hump that would swallow its lower rail) */
    if (!(standLay(p) > 0)) continue;
    const T = PT[p.k], x0 = p.x, z0 = p.z, big = p.k == 'tower' || p.k == 'stand', far = big ? 22 : 11, near = PROPS.filter(q => q !== p && !q.off && abs(q.x - x0) < far + 9 && abs(q.z - z0) < far + 9), sites = S.filter(s => abs(s.x - x0) < far + 26 && abs(s.z - z0) < far + 26);
    const roads = P => polyDist(P, x0, z0)[0], ways = [...path.filter(P => P.some(q => abs(q[0] - x0) < far + 12 && abs(q[1] - z0) < far + 12)).map(P => [P, 1]), ...(ROAD ? [[ROAD.pts, ROAD.w + .8]] : [])].map(([P, w]) => [P, min(roads(P), w + T.r)]).filter(w => w[1] < 1e8);
    /* (nothing stands closer to a building, a path or another thing than it may, or than it did before) */
    const clear = (x, z) => {
      if (hypot(x, z) < 20 || rimDist(x, z) > -30 || waterAt(x, z) != null || XS.on && xsPath(x, z, T.r) || spNear(x, z, T.r) || natNear(x, z, T.r)) return false;
      for (const q of near) { const d = hypot(q.x - x, q.z - z), m = (T.r + PT[q.k].r) * .95; if (d < m && d < hypot(q.x - x0, q.z - z0) + .01) return false }
      for (const s of sites) { const d = hypot(s.x - x, s.z - z), m = s.R + T.r + 3; if (d < m) { if (d < hypot(s.x - x0, s.z - z0)) return false; const [u, w] = toLoc(s, x, z); if (w > 0 && abs(u) < T.r + 1.5) return false } }
      if (CLIFFS.some(C => abs(hypot(x - C.x, z - C.z) - C.R) < 5 + T.r)) return false;
      return ways.every(([P, m]) => polyDist(P, x, z)[0] >= m - .01);
    };
    let ok = 0; for (let d = .8, k = 0; d <= far && !ok; d += big ? 1.6 : .9, k++) for (let i = 0; i < 12 && !ok; i++) { const a = (i + (k & 1) * .5) / 12 * TAU, x = x0 + sin(a) * d, z = z0 + cos(a) * d; if (!clear(x, z)) continue; p.x = x; p.z = z; if (!(standLay(p) > 0)) ok = 1 }
    if (ok) { for (const l of p.loot || []) { l[1] += p.x - x0; l[2] += p.z - z0 } } else { p.x = x0; p.z = z0; standLay(p); p.off = 1; p.loot = null; out.add(p) }
  }
  if (out.size) { PLIGHTS = PLIGHTS.filter(p => !out.has(p)); GCRATES = GCRATES.filter(p => !out.has(p)) }
}
