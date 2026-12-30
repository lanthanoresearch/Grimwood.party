/* ===== The night around you =====
   Layers: wind (two stereo beds and gusts that travel through the trees), leaves, rain and the drumming of a roof, the
   chasm's moan near the rim; crickets in the grass, katydids up in the trees, fires that crackle where they burn; trunks
   creaking, twigs snapping somewhere out there. The night changes: busy at dusk, quieter as it goes on.
   One wind and one hush for the whole game: the weather's (31b wxAt, wxGust, wxHush), which also sway the trees and
   silence the animals. Water is 38c's, the animals' own calls are 34d's; both only start their sounds from where they are.
   The levels of wind, leaves and rain are the ones the game has always had. */
const AUA = { gustT: 8, beds: [], bedT: 0, roof: 0, rimK: 0 };

/* 0 at dusk, 1 at dawn */
function auNightP() { const p = G.phase; if (p == 'play' || p == 'over') return clamp(G.t / (G.len || 900)); return p == 'res' ? 1 : p == 'cut' ? 0 : .12 }
/* how much insects sing at this point of the night, and how late it is */
function auLife(np) { const late = smooth(.62, .88, np); return { insect: (1 - .7 * late) * (1 - smooth(.9, .985, np)), late } }
/* a place some way off, at a height above the ground */
function auAround(ear, r0, r1, h) { const a = random() * TAU, r = r0 + (r1 - r0) * random(), x = ear[0] + cos(a) * r, z = ear[2] + sin(a) * r; return [x, terrainH(x, z) + h, z] }
/* how silent the insects at p are, 0 singing .. 1 not a sound */
const auQuiet = p => max(wxHush(p), wilHush(p), wilCalm(p));

/* where insects sing round you: patches on a 28 m grid, more in open grass; looked up a few times a second */
function auBeds(ear) {
  const G_ = 28, ci = floor(ear[0] / G_), cj = floor(ear[2] / G_), L = [];
  for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) {
    if (hsh(i, j, 301) > .6) continue;
    const x = (i + hsh(i, j, 302)) * G_, z = (j + hsh(i, j, 303)) * G_, d = hypot(x - ear[0], z - ear[2]);
    if (d > 62 || rimDist(x, z) > -8 || waterAt(x, z) != null) continue;
    const [r = {}] = regionAt(x, z) || [], grass = max(RT[r.t] && RT[r.t].clr > 30 ? 1 : 0, maskAt(x, z, 3) * .8, .3);
    L.push({ k: 'cr' + i + '_' + j, bank: 'L_crickets', i: (i + j) & 1, s: d / grass, p: [x, terrainH(x, z) + .15, z], v: .34 * grass });
  }
  L.sort((a, b) => a.s - b.s); L.length = min(L.length, auLow() ? 2 : 4);
  if (AUE.dens > .2) {
    const i = floor(ear[0] / 40), j = floor(ear[2] / 40), x = (i + .5) * 40, z = (j + .5) * 40;
    L.push({ k: 'ka' + i + '_' + j, bank: 'L_katydid', i: 0, p: [x, terrainH(x, z) + 7, z], v: .2 * smooth(.2, .5, AUE.dens), early: 1 });
  }
  for (const b of L) b.q = auQuiet(b.p);
  AUA.beds = L;
}

function auAmbience(dt, ear, mons, S_) {
  const np = auNightP(), lf = auLife(np), W = wxAt(), b = W.w, gs = clamp(wxGust(ear[0], ear[2]) / 1.5), g2 = clamp(wxGust(ear[0] + 35, ear[2] - 20) / 1.5), dens = AUE.dens;
  /* plain rain is soft and even, a storm's comes in lashes; bare trees hardly rustle */
  const ro = AUA.roof = damp(AUA.roof, wxUnder(ear), 3, dt), rn = W.r > .004 ? pow(W.r, .65) * lerp(1.05, .8 + .6 * gs, W.s) : 0, st = 1 + .45 * W.s, bare = SEA.n ? .12 : 1, inLP = lerp(20000, 1400, ro);
  /* over the edge of the world the forest falls away (31e says how far) */
  const rk = AUA.rimK, wk = st * (1 - .45 * ro) / (1 + 1.5 * rk), lk = bare * (1 - .6 * ro) / (1 + 3.5 * rk), rr = 1.06 - .2 * W.s;
  /* ---- beds, in your head ---- */
  auEmit('wind0', 'L_wind', null, (.015 + .46 * b + .7 * gs) * wk, { i: 0, pan: -.6, send: 0, lp: inLP, tc: .6 });
  auEmit('wind1', 'L_wind', null, (.015 + .46 * b + .68 * g2) * wk, { i: 1, pan: .6, send: 0, lp: inLP, tc: .6 });
  auEmit('can0', 'L_canopy', null, (.2 * b + 1.05 * gs) * lk, { i: 0, pan: -.8, send: 0, lp: inLP, tc: .4 });
  auEmit('can1', 'L_canopy', null, (.2 * b + .98 * g2) * lk, { i: 1, pan: .8, send: 0, lp: inLP, tc: .6 });
  auEmit('rain0', 'L_rain', null, .73 * rn * (1 - .62 * ro), { i: 0, rate: rr, pan: -.7, send: 0, lp: inLP, tc: .5 });
  auEmit('rain1', 'L_rain', null, .69 * rn * (1 - .62 * ro), { i: 1, rate: rr, pan: .7, send: 0, lp: inLP, tc: .5 });
  auEmit('roof', 'L_roof', null, .8 * rn * ro, { i: 0, send: 0, tc: .4 });
  /* a storm howls: the wind once more, through a throat that opens with each gust */
  if (W.s > .02) auEmit('howl', 'L_wind', null, W.s * (.15 + 1.3 * gs * gs) * (1 - .4 * ro), { i: 1, ft: 'bandpass', q: 5, lp: 300 + 430 * gs, send: 0, tc: .6 });
  /* the chasm's breath, from the rim */
  if (AUE.rimP && AUE.rimD < 250) auEmit('chasm', 'L_chasm', AUE.rimP, .5 * smooth(250, 20, AUE.rimD) * (.5 + .5 * b), { ref: 30, send: .4, tc: 1, hrtf: false });
  auThunder(ear, S_);
  auFires(ear);
  /* ---- insects: silent in a hush, in rain, and round a monster ---- */
  AUA.bedT -= dt; if (AUA.bedT <= 0) { AUA.bedT = .3; auBeds(ear); AUA.hush = auQuiet(ear) }
  const qt = AUA.hush || 0, sing = SEA.n ? 0 : lf.insect * (1 - .55 * ro);
  auEmit('insFar', 'L_crickets', null, .07 * sing * (1 - qt), { i: 1, lp: 2600, send: 0, tc: 1.5 });
  for (const q of AUA.beds) auEmit(q.k, q.bank, q.p, q.v * sing * (1 - q.q) * (q.early ? 1 - smooth(.3, .6, np) : 1), { i: q.i, ref: 5, send: .25, tc: 1.2 });
  if (!S_.live) return;
  /* ---- one-shots out in the dark ---- */
  if (SEA.n) winterAir(dt, ear, (r, h = 0) => { const a = random() * TAU; return [ear[0] + cos(a) * r, ear[1] + h, ear[2] + sin(a) * r] }, ro);
  const once = r => random() < dt * r, away = (r0, r1, h) => auAround(ear, r0, r1, h);
  if (once(.4 * (1 - S_.dread) * (1 - qt) * sing)) sfx('cricket', away(8, 38, 0));
  if (once(.022 * (1 - .8 * W.calm))) sfx('twig', away(18, 58, 0));
  /* a calm: a drip, one far crack, and you */
  if (W.calm > .5 && once(.02)) sfx('twig', away(55, 95, 0), 1.6);
  if ((W.wet > .2 || W.calm > .5) && (W.r < .25 || W.s < .3) && once(.08 * W.calm + 1.6 * W.wet * (1 - canopyAt(ear[0], ear[2])))) sfx('drip', away(1.5, 8.5, 0), .4 + .6 * random());
  if (once((.012 + .05 * b * gs) * (.4 + dens))) sfx('treecreak', away(8, 34, 6), .6 + .6 * b);
  if (once((.002 + .012 * b) * (.4 + dens))) sfx('branchfall', away(25, 70, 4));
  /* a gust comes through upwind, crosses over and moves on: the front of what the beds and the trees do */
  AUA.gustT -= dt * b * 2;
  if (AUA.gustT <= 0) {
    AUA.gustT = 9 + random() * 12; const w = WX.wd, u = [w[0], 0, w[1]], o = (random() - .5) * 40, p = [ear[0] - u[0] * 45 - u[2] * o, 0, ear[2] - u[2] * 45 + u[0] * o];
    p[1] = terrainH(p[0], p[2]) + 9; auMover(sfx('gust', p, b * (.4 + dens)), mul(u, 13 + random() * 5));
  }
}
/* thunder comes after its flash, by how far off it is */
function auThunder(ear, S_) {
  if (!S_.live) return; const t1 = G.t, t0 = AUA.tt ?? t1; AUA.tt = t1;
  if (t1 > t0 && t1 - t0 < 1) for (const q of WXN.bolts) { const a = q.t + q.d / 340; if (!(a > t0 && a <= t1)) continue;
    const at = [ear[0] + cos(q.a) * 120, ear[1] + 20, ear[2] + sin(q.a) * 120], nr = smooth(1500, 350, q.d);
    if (nr > 0) sfx('thundc', at, .45 + .75 * nr); sfx('thunder', at, clamp(1.15 - .85 * q.d / 5200)) }
}
/* campfires, fires somebody made, burning props and people, and every lit torch and flare: in hands, on the ground, held by
   the creature, coming down out of the sky */
function auFires(ear) {
  const F = [], add_ = (d, k, bank, p, v, ref) => F.push({ d, k, bank, p, v, ref });
  for (const r of REGL) if (r.t == 'camp' && campLit(r)) { const p = fireP(r), d = dist2(p, ear); if (d < 60) add_(d, 'cf' + r.i + '_' + r.j, 'L_camp', p, .42, 2.5) }
  for (const q of PLIGHTS) if (q.fire) { const d = hypot(q.x - ear[0], q.z - ear[2]); if (d < 60) add_(d, 'pf' + q.id, 'L_camp', [q.x, q.y + .4, q.z], .4, 2.2) }
  for (const f of mfAll()) { const s = mfSize(f); if (s > 0) { const d = dist(f.p, ear); if (d < 60) add_(d, 'mf' + f.u, 'L_camp', add(f.p, [0, .3, 0]), .42 * (.4 + .6 * s), 2.3) } }
  for (const e of G.ents) if (e.brn > 0 && !e.out) { const d = dist(e.pos, ear); if (d < 50) add_(d, 'br' + e.id, 'L_camp', add(e.pos, [0, 1.1, 0]), .4, 2.4) }
  const flare = (k, p, v = .26) => { const d = dist(p, ear); if (d < 60) add_(d, 'fl' + k, 'L_flare', p, v, 3.2) };
  if (G.phase != 'menu') {
    for (const it of G.items || []) if (it.k == 'flare' && it.lit && it.p) flare(it.id, it.p);
    for (const e of G.ents) if (e.fh && e.fh.lit && e.state != 'dead') flare('h' + e.id, e.flp || add(e.pos, [0, 1.2, 0]));
    for (const f of skyFlares()) if (f.S[f.S.length - 1][0] == 2 && flareLum(f, G.t) > .1) flare('s' + f.u, flareAt(f, G.t));
  }
  const torch = it => it && it.k == 'torch' && it.lit;
  if (G.phase != 'menu') {
    for (const e of G.ents) for (const it of [e.lt, e.tool]) if (torch(it)) { const p = e.lp || add(e.pos, [0, e.mon ? 2 : 1.25, 0]), d = dist(p, ear); if (d < 25) add_(d, 'tc' + (it.id ?? 'e' + e.id), 'L_torch', p, .24, 1.2) }
    for (const it of G.items || []) if (torch(it) && it.p) { const d = dist(it.p, ear); if (d < 25) add_(d, 'tc' + it.id, 'L_torch', it.p, .22, 1.2) }
  }
  F.sort((a, b) => a.d - b.d); F.length = min(F.length, auLow() ? 2 : 5);
  for (const f of F) auEmit(f.k, f.bank, f.p, f.v, { ref: f.ref, roll: 1.2, send: .2, tc: .15 });
}
