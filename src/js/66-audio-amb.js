/* ===== The night around you =====
   Layers: wind in the canopy (two stereo beds plus gusts that travel through the trees on the same fronts that bend
   them on screen), leaves, the chasm's moan near the rim; crickets in the grass, katydids up in the trees, frogs at the
   ponds, water where the creeks run, fires that crackle where they burn; owls, coyotes and wolves far away, trunks
   creaking, twigs snapping somewhere out there. The night changes: busy at dusk, quieter and more dreadful as it goes on,
   birds at dawn. Animals near the creature fall silent. */
const AUA = { owlT: 0, owlP: null, gustT: 5, rate: {} };

/* 0 at dusk, 1 at dawn */
function auNightP() { const p = G.phase; if (p == 'play' || p == 'over') return clamp(G.t / (G.len || 900)); if (p == 'res') return 1; if (p == 'cut') return 0; return .12 }
/* how loud each kind of life is at this point of the night */
function auLife(np) {
  const late = smooth(.62, .88, np), dawn = smooth(.9, .985, np);
  return {
    insect: (1 - .75 * late) * (1 - dawn),
    frog: (1 - .55 * late) * (1 - .9 * dawn),
    owl: (.55 + .45 * smooth(.08, .3, np)) * (1 - .85 * late) * (1 - dawn),
    canine: smooth(.1, .3, np) * (1 - .6 * late) * (1 - dawn),
    wind: (1 - .3 * late) * (1 - .35 * dawn) + .15 * smooth(.95, 1, np),
    twig: 1 + 1.6 * late,
    dawn, late,
  };
}
/* how much the creature near p has hushed things (0 none, 1 silent) */
function auHush(p, mons) { let h = 0; if (mons) for (const m of mons) h = max(h, smooth(45, 12, dist2(m.pos, p))); return h }
const auRnd = (k, rate, dt) => random() < rate * dt;
function auAround(ear, r0, r1, h) { const a = random() * TAU, r = r0 + (r1 - r0) * random(), x = ear[0] + cos(a) * r, z = ear[2] + sin(a) * r; return [x, terrainH(x, z) + h, z] }
/* wind strength in time (b) and the gust fronts in space (gs): the same formulas the trees sway to */
const auWindB = T => .5 + .5 * sin(T * .137 + 1) * sin(T * .071);
const auGust = (p, T) => smooth(-.4, 1, sin(p[0] * .043 + p[2] * .027 - T * .85 + sin(p[2] * .031 - p[0] * .02 + T * .21) * 1.6));
const AU_WDIR = norm([.043, 0, .027]);

function auAmbience(dt, ear, T, mons) {
  const np = auNightP(), lf = auLife(np), cfg = auCfg(), b = auWindB(T), gs = auGust(ear, T), dens = AUE.dens, ins = AUE.inside ? .3 : 1;
  const hushHere = auHush(ear, mons), field = AUE.w.field || 0;
  /* ---- beds, in your head ---- */
  const wind = lf.wind * (.1 + .3 * b) * (.7 + .3 * dens + .3 * field) * ins, rimW = smooth(250, 20, AUE.rimD);
  const inLP = AUE.inside ? 900 : 20000;
  auEmit('wind0', 'L_wind', null, wind * (.85 + .3 * gs), { i: 0, pan: -.75, send: 0, lp: inLP, tc: .8 });
  auEmit('wind1', 'L_wind', null, wind * (.85 + .3 * smooth(-.2, 1, sin(T * .6 + 2))), { i: 1, pan: .75, send: 0, lp: inLP, tc: .8 });
  /* leaves need living trees: the dead stands mostly creak and whistle */
  const can = lf.wind * (.02 + .3 * b * gs) * (.35 + .9 * dens) * ins;
  auEmit('can0', 'L_canopy', null, can, { i: 0, pan: -.85, send: .15, lp: inLP, tc: .6 });
  auEmit('can1', 'L_canopy', null, can * .9, { i: 1, pan: .85, send: .15, lp: inLP, tc: .6 });
  /* a far chorus of insects everywhere, dull with distance */
  auEmit('insFar', 'L_crickets', null, .16 * lf.insect * (1 - .7 * hushHere) * ins, { i: 1, lp: 2600, send: .5, tc: 1.5 });
  /* the chasm's breath, from the rim */
  if (AUE.rimP) auEmit('chasm', 'L_chasm', AUE.rimP, .9 * rimW * (.6 + .4 * b), { ref: 30, send: .6, tc: 1, hrtf: false });

  /* ---- crickets in the grass: patches on a 28 m grid, the nearest few sing ---- */
  const G_ = 28, ci = floor(ear[0] / G_), cj = floor(ear[2] / G_), cand = [];
  for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) {
    if (hsh(i, j, 301) > .6) continue;
    const x = (i + hsh(i, j, 302)) * G_, z = (j + hsh(i, j, 303)) * G_, d = hypot(x - ear[0], z - ear[2]);
    if (d > 62 || rimDist(x, z) > -8 || (typeof waterAt == 'function' && waterAt(x, z) != null)) continue;
    const [r] = regionAt(x, z), open = RT[r.t] && RT[r.t].clr > 30 ? 1 : 0;
    const grass = max(open, typeof maskAt == 'function' ? maskAt(x, z, 3) * .8 : 0, .3);
    cand.push([d / grass, x, z, grass, i, j]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, x, z, grass, i, j] of cand.slice(0, cfg.emit > 8 ? 4 : 2)) {
    const p = [x, terrainH(x, z) + .15, z];
    auEmit('cr' + i + '_' + j, 'L_crickets', p, .55 * grass * lf.insect * (1 - auHush(p, mons)), { i: (i + j) & 1, ref: 5, send: .35, tc: 1.2 });
  }
  /* katydids up in the trees */
  if (dens > .2 && lf.insect > .05) {
    const i = floor(ear[0] / 40), j = floor(ear[2] / 40), x = (i + .5) * 40, z = (j + .5) * 40, p = [x, terrainH(x, z) + 7, z];
    auEmit('ka' + i + '_' + j, 'L_katydid', p, .4 * lf.insect * smooth(.2, .5, dens) * (1 - smooth(.3, .6, np)) * (1 - auHush(p, mons)), { ref: 6, send: .35, tc: 1.5 });
  }
  /* ---- water ---- */
  const waters = auWaters();
  waters.forEach((C, k) => {
    /* the nearest point on this creek, and one a little further along, so it has width */
    let bd = 1e9, bp = null, bi = 0;
    for (let i = 0; i < C.pts.length - 1; i++) { const a = C.pts[i], c = C.pts[i + 1], bx = c[0] - a[0], bz = c[1] - a[1], u = clamp(((ear[0] - a[0]) * bx + (ear[2] - a[1]) * bz) / (bx * bx + bz * bz || 1)), x = a[0] + bx * u, z = a[1] + bz * u, d = hypot(x - ear[0], z - ear[2]); if (d < bd) { bd = d; bp = [x, z]; bi = i } }
    if (!bp || bd > 110) return;
    const big = C.w > 4 || C.river ? 1.6 : 1;
    const wy = (x, z) => { const w = waterAt(x, z); return (w != null ? w : terrainH(x, z)) + .15 };
    auEmit('ck' + k, 'L_creek', [bp[0], wy(bp[0], bp[1]), bp[1]], .9 * big, { i: k & 1, ref: 4 * big, send: .3, tc: .5 });
    const q = C.pts[min(C.pts.length - 1, bi + 3)];
    if (cfg.emit > 8 && q) auEmit('ck2_' + k, 'L_creek', [q[0], wy(q[0], q[1]), q[1]], .7 * big, { i: (k + 1) & 1, ref: 4 * big, send: .3, tc: .5 });
  });
  for (const P of typeof PONDS != 'undefined' ? PONDS : []) {
    const d = hypot(P.x - ear[0], P.z - ear[2]); if (d > 170) continue;
    const k = PONDS.indexOf(P), dir = norm([ear[0] - P.x, 0, ear[2] - P.z]), edge = [P.x + dir[0] * P.R * .85, P.L + .3, P.z + dir[2] * P.R * .85];
    auEmit('pp' + k, 'L_peepers', [P.x, P.L + .4, P.z], .7 * lf.frog * (1 - auHush(edge, mons)), { ref: P.R, send: .4, tc: 1.5 });
    if (d < P.R + 45) auEmit('pl' + k, 'L_pond', edge, .55, { ref: 3, send: .3 });
    if (d < 100 && auRnd('frog', .22 * lf.frog * (1 - auHush(edge, mons)), dt)) { const a = random() * TAU; sfx('frog', [P.x + cos(a) * P.R, P.L + .1, P.z + sin(a) * P.R]) }
  }
  /* ---- fire ---- */
  auFires(ear);
  /* ---- one-shots out in the dark ---- */
  const calm = 1 - hushHere;
  /* an owl keeps its tree for a while, then moves on */
  AUA.owlT -= dt; if (AUA.owlT <= 0 || !AUA.owlP || dist2(AUA.owlP, ear) > 200) { AUA.owlT = 50 + random() * 90; AUA.owlP = auAround(ear, 50, 130, 14) }
  if (auRnd('owl', .016 * lf.owl * calm, dt)) sfx('owl', AUA.owlP);
  if (auRnd('coy', .0035 * lf.canine, dt)) sfx('coyotes', auAround(ear, 260, 480, 0));
  if (auRnd('wolf', .002 * lf.canine * (.5 + lf.late), dt)) sfx('wolf', auAround(ear, 420, 700, 0));
  if (auRnd('twig', .016 * lf.twig, dt)) sfx('twig', auAround(ear, 15, 48, .1), .5 + .5 * random());
  if (auRnd('creak', (.01 + .05 * b * gs) * (.35 + dens) * (1 - .5 * field), dt)) sfx('treecreak', auAround(ear, 8, 28, 6));
  if (auRnd('bfall', .004 * (1 + b) * (.3 + dens), dt)) sfx('branchfall', auAround(ear, 25, 60, 8));
  if (AUE.water < 35 && auRnd('mosq', .01 * lf.insect, dt)) { const a = random() * TAU, p = add(ear, [cos(a) * 1.4, -.1 + random() * .3, sin(a) * 1.4]); auMover(sfx('mosquito', p), [-sin(a) * 1.2, 0, cos(a) * 1.2]) }
  if (lf.dawn > .01 && auRnd('bird', .3 * lf.dawn, dt)) sfx('bird', auAround(ear, 14, 60, 7));
  /* a gust comes through upwind, crosses over and moves on */
  AUA.gustT -= dt * (.4 + 1.2 * b) * lf.wind;
  if (AUA.gustT <= 0) { AUA.gustT = 8 + random() * 10; const side = [-AU_WDIR[2], 0, AU_WDIR[0]], o = (random() - .5) * 40, p = madd(madd(ear, AU_WDIR, -45), side, o); p[1] = terrainH(p[0], p[2]) + 9; auMover(sfx('gust', p, (.5 + b) * (.4 + dens)), mul(AU_WDIR, 13 + random() * 5)) }
}
/* campfires and fire props, and every lit torch: in hands, on the ground, held by the creature */
function auFires(ear) {
  const cfg = auCfg(), F = [];
  if (typeof REGL != 'undefined' && typeof campLit == 'function') for (const r of REGL) if (r.t == 'camp' && campLit(r)) { const p = fireP(r), d = dist2(p, ear); if (d < 70) F.push([d, 'cf' + r.i + '_' + r.j, 'L_camp', p, .7, 3]) }
  if (typeof PLIGHTS != 'undefined') for (const q of PLIGHTS) if (q.fire) { const d = hypot(q.x - ear[0], q.z - ear[2]); if (d < 70) F.push([d, 'pf' + q.id, 'L_camp', [q.x, q.y + .4, q.z], .65, 2.5]) }
  const torch = it => it && it.k == 'torch' && it.lit;
  if (G.phase != 'menu' || G.ents.length) for (const e of G.ents) for (const it of [e.lt, e.tool]) if (torch(it)) { const p = e.lp || add(e.pos, [0, e.mon ? 2 : 1.25, 0]), d = dist(p, ear); if (d < 30) F.push([d, 'tc' + it.id, 'L_torch', p, .5, 1.2]) }
  for (const it of G.items || []) if (torch(it) && it.p) { const d = dist(it.p, ear); if (d < 30) F.push([d, 'tc' + it.id, 'L_torch', it.p, .45, 1.2]) }
  F.sort((a, b) => a[0] - b[0]);
  for (const [, k, bank, p, v, ref] of F.slice(0, cfg.emit > 8 ? 5 : 3)) auEmit(k, bank, p, v, { ref, send: .3, tc: .15, pri: 3 });
}
