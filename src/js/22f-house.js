/* ===== The farmhouse in the world (owner message 197): where one stands, what is in it, and the way through its rooms =====
   02e-house has its walls and its picture. The furniture is props (22-props), so it is solid, casts a shadow, can be sat on and hidden
   under like everything else; the shapes are assets/models/house.bin (Poly Haven, CC0), plain ones stand in until they arrive. */

/* some cabins are farmhouses instead, most of them on farmland: at least one wherever there are two places to live, and never the last cabin */
function farmhouses(land) {
  const C = REGL.filter(r => r.t == 'cabin').sort((a, b) => hypot(a.x, a.z) - hypot(b.x, b.z)); let left = C.length, n = 0;
  const turn = r => { r.t = 'house'; r.R = 11; left--; n++ };
  for (const r of C) if (left > 1 && hsh(r.i, r.j, 18) < (land == 4 ? .72 : .42)) turn(r);
  if (!n && left > 1) turn(C[0]);
}
/* its floors, ceilings, lintels, sills and porch, for a ball of radius rad (the camera, a line of sight): 20-world sweep */
/* what is over and under the openings: lintels, sills (88h-walls holR) */
function holeSweep(r, u, w, y, rad) {
  for (const [a, b, c, d, y0, y1] of holR(r)) { if (y > y0 - rad * .5 && y < y1 + rad * .5 || y > HOUSE[r.t].h + .1) continue; const X = c - a, Z = d - b, q = clamp(((u - a) * X + (w - b) * Z) / (X * X + Z * Z)); if (hypot(u - a - X * q, w - b - Z * q) < rad + .1) return true }
  return false;
}
function farmSweep(u, w, y, rad, r) {
  const H = FARMH; if (abs(u) > H.w + 1 || w < -H.l - 1 || w > H.porch + 1) return false;
  const in_ = abs(u) < H.w && abs(w) < H.l;
  if (in_ && y < H.fl + rad * .8) return true;
  if (in_ && farmCeil(u, w) && abs(y - H.h - .09) < rad + .05) return true;
  if (abs(u) < H.w + .15 && w > H.l && w < H.porch + .2 && abs(y - farmPorchY(w)) < rad + .05) return true;
  return holeSweep(r, u, w, y, rad);
}

/* in a cabin or a farmhouse, or in the door of anything: too low for the creature to stand up in */
const LINTEL = {barn: 2.7, cabin: 2.1};
function lowRoof(p) { const r = structAt(p[0], p[2]); if (!r || !HOUSE[r.t] || p[1] > r.h + 1.9) return false; const [u, w] = toLoc(r, p[0], p[2]);
  if (r.t != 'house') { const B = HOUSE[r.t], W = wallOf(r); return r.t == 'cabin' && abs(u) < B.w && abs(w) < B.l || abs(u) < B.door + .7 && abs(w - B.l) < 2.4 || !!(W && W.way && W.way.some(q => abs((u - q.c[0]) * q.n[0] + (w - q.c[1]) * q.n[1]) < 2.4 && abs((u - q.c[0]) * q.n[1] - (w - q.c[1]) * q.n[0]) < q.h + .5)) }
  return abs(u) < FARMH.w + .1 && w > -FARMH.l - 1 && w < FARMH.porch + .4 }

/* ---- the furniture ---- */
/* a mattress gone grey, its blanket half off, a flat pillow: laid on the iron bed */
function bedSoft(m) {
  const r = rng(77), top = (x, z) => .555 + .018 * n2(x * 5, z * 5) - .02 * (abs(x) > .36 ? 1 : 0), sheet = (x0, x1, z0, z1, nx, nz, y, lay, ao) => { const b = m.n; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz), e = .02, p = y(x, z); m.vt([x, p, z], norm([(y(x - e, z) - y(x + e, z)) / (2 * e), 1, (y(x, z - e) - y(x, z + e)) / (2 * e)]), x * .9 + 3, z * .9, ao, 0, lay) } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; m.i.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) } };
  sheet(-.42, .42, -.93, .93, 10, 16, top, 29, .5);
  for (const [a, b, n] of [[[-.42, -.93], [.42, -.93], [0, 0, -1]], [[.42, -.93], [.42, .93], [1, 0, 0]], [[.42, .93], [-.42, .93], [0, 0, 1]], [[-.42, .93], [-.42, -.93], [-1, 0, 0]]]) { const k = m.n, K = 10; for (let i = 0; i <= K; i++) { const x = lerp(a[0], b[0], i / K), z = lerp(a[1], b[1], i / K); m.vt([x, .42, z], n, i / K, 0, .3, 0, 29); m.vt([x, top(x, z), z], n, i / K, .14, .48, 0, 29) } for (let i = 0; i < K; i++) { const q = k + i * 2; m.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) } }
  sheet(-.27, .25, -.90, -.55, 8, 6, (x, z) => top(x, z) + .085 * sqrt(max(0, 1 - ((x + .01) / .27) ** 4)) * sqrt(max(0, 1 - ((z + .725) / .18) ** 4)) - .004, 29, .7);
  /* the blanket: over one side, down to the floor boards */
  const b = m.n, NX = 14, NZ = 10, P = (i, j) => { const x = lerp(-.18, .455, min(i, 6) / 6), d = max(0, i - 6) / 8 * .53, z = lerp(-.12, .90, j / NZ) + .04 * sin(x * 4 + j) + .05 * d * sin(j * 2.3); return d ? [.458 + .022 * sin(z * 17 + d * 6) * min(1, d * 6), .585 - d, z] : [x, top(min(x, .36), z) + .034 + .010 * n2(x * 9, z * 7), z] };
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const p = P(i, j), A = sub(P(min(NX, i + 1), j), P(max(0, i - 1), j)), B = sub(P(i, min(NZ, j + 1)), P(i, max(0, j - 1))), n = norm(cross(B, A)); m.vt(p, n, i * .1, j * .1, .7, 0, 30) }
  for (const s of [0, 1]) { if (s) { const k = m.n; for (let q = 0; q < (NX + 1) * (NZ + 1); q++) { const [i, j] = [q % (NX + 1), q / (NX + 1) | 0], p = P(i, j); m.vt(sub(p, [.006, 0, 0]), [-1, 0, 0], i * .1, j * .1, .3, 0, 30) } for (let j = 0; j < NZ; j++) for (let i = 6; i < NX; i++) { const a = k + j * (NX + 1) + i; m.i.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1) } } else for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = b + j * (NX + 1) + i; m.i.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2) } }
}
/* what stands there until the models come (or if they never do): boxes [x, y, z, half sizes, material] */
const plainOf = (L_, more) => () => { const m = new Mesh(); for (const [x, y, z, a, b, c, l = L.PLANK] of L_) box(m, [x, y, z], [a, b, c], I3, l, {us: .8}); if (more) more(m); return m };
const legs4 = (x, z, h, w = .025) => [[-x, h / 2, -z, w, h / 2, w], [x, h / 2, -z, w, h / 2, w], [-x, h / 2, z, w, h / 2, w], [x, h / 2, z, w, h / 2, w]];
Object.assign(PT, {
  lantern:  {mesh: lanternMesh, r: .3, clear: 0, col: [], light: [0, .02, 0], far: 1, gl: .42},   /* at a door: 20c */
  bed:      {mesh: plainOf([...legs4(.43, .98, .5), [0, .8, -.98, .45, .3, .02, 26], [0, .6, .98, .45, .2, .02, 26], [0, .40, 0, .43, .02, .98, 26]], bedSoft), r: 1.3, col: [[0, 0, .46, .98, .56, 1, .35, .38], [0, -.98, .46, .03, 1.2, 0, .35, .38], [0, .98, .46, .03, .82, 0, .35, .38]], seats: [[.48, .54, .1, PI / 2]], sk: 'wood'},
  daybed:   {mesh: plainOf([[0, .34, 0, .42, .06, .98], [0, .46, 0, .4, .07, .95, 28], [-.39, .75, 0, .03, .36, .98]]), r: 1.2, col: [[0, 0, .43, .99, .50, 1], [-.36, 0, .07, .97, 1.05, 0]], seats: [[.22, .50, .35, PI / 2], [.22, .50, -.45, PI / 2]], sk: 'wood'},
  table:    {mesh: plainOf([[0, .78, 0, .47, .025, 1], [0, .4, .7, .06, .38, .04], [0, .4, -.7, .06, .38, .04]]), r: 1.3, col: [[0, 0, .47, 1.0, .81, 1, .35, .70], [0, .68, .07, .06, .7, 0], [0, -.68, .07, .06, .7, 0]], sk: 'wood'},
  chair:    {mesh: plainOf([...legs4(.18, .2, .44), [0, .45, 0, .2, .015, .22], [0, .72, -.24, .2, .24, .015]]), r: .5, col: [[0, .02, .20, .24, .46, 1], [0, -.24, .19, .03, .95, 0]], seats: [[0, .455, .06, 0]], sk: 'wood'},
  rocker:   {mesh: plainOf([...legs4(.2, .2, .42), [0, .43, 0, .24, .015, .24], [0, .72, -.27, .22, .28, .015]]), r: .6, col: [[0, 0, .31, .30, .44, 1], [0, -.27, .26, .06, .96, 0]], seats: [[0, .435, .08, 0]], sk: 'wood'},
  cupboard: {mesh: plainOf([[0, .59, 0, .58, .59, .29]]), r: .8, col: [[0, 0, .59, .30, 1.18, 1]], sk: 'wood'},
  shelf:    {mesh: plainOf([[-.66, 1, 0, .02, 1, .28], [.66, 1, 0, .02, 1, .28], ...[.06, .4, .67, 1.28, 2.04].map(y => [0, y, 0, .66, .015, .28])]), r: .9, col: [[0, 0, .68, .29, 2.06, 0]], sk: 'wood'},
  stove:    {mesh: plainOf([[0, .44, 0, .28, .42, .28, 26]]), r: .6, col: [[0, 0, .29, .29, .86, 1]], sk: 'metal'},
  bucket:   {mesh: plainOf([[0, .16, 0, .15, .16, .15]]), r: .4, col: [[0, 0, .15, .15, .33, 1]], sk: 'wood'},
  crate:    {mesh: plainOf([[0, .17, 0, .4, .17, .2]]), r: .6, col: [[0, 0, .40, .20, .34, 1]], sk: 'wood'},
});
/* what is where: [thing, side, forward, turned] in the house's frame, all of it clear of the way through (houseVia) */
const FARMH_IN = [
  ['table', -2.95, 2.35, 0], ['chair', -2.18, 3.08, -PI / 2 + .25], ['chair', -2.26, 1.48, -PI / 2 - .3], ['shelf', -3.32, .42, PI / 2],
  ['daybed', 3.18, 3.60, -PI / 2 * 2], ['rocker', 2.35, 2.30, .85], ['cupboard', .15, .02, 0],
  ['bed', -3.12, -3.72, 0], ['crate', -3.15, -2.42, .06], ['chair', -.35, -4.45, .5], ['bucket', -3.38, -.75, 0],
  ['stove', 3.3, -1.2, -PI / 2], ['cupboard', .98, -1.35, PI / 2], ['bucket', 3.35, -4.45, 0], ['crate', .95, -4.60, .1]];
const farmTable = p => p.k == 'table' ? .815 : p.k == 'bed' ? .60 : p.k == 'crate' ? .36 : p.k == 'cupboard' ? 1.195 : .47;
function houseProps(R, sites, put, free, slope) {
  for (const r of sites) {
    if (r.t != 'house') continue; const inner = max(abs(r.i), abs(r.j)) == 1, y = r.h + FARMH.fl, L_ = {};
    for (const [k, u, w, a] of FARMH_IN) { const [x, z] = toW(r, u, w), p = put(k, x, z, r.yaw + a, {y, ri: 1}); (L_[k] = L_[k] || []).push(p) }
    /* what somebody left on them */
    const on = (p, k, u, w, o = {}) => { const [x, z] = pW(p, u, w); p.loot = (p.loot || []).concat([[k, x, farmTable(p) + .01, z, o]]) }, T = L_.table[0];
    on(T, 'flash', .1, .5); if (R() < .7) on(T, 'tq', -.12, -.1); if (R() < .75) on(T, 'shells', .16, -.42); if (R() < .4) on(T, 'bar', 0, .82);
    if (inner || R() < .3) on(L_.bed[0], (q_ => q_ < .35 ? 'shotgun' : q_ < .65 ? 'rifle' : 'revolver')(R()), -.1, -.2, {}); if (R() < .6) on(L_.crate[0], 'rounds', 0, 0);
    if (R() < .65) on(L_.cupboard[1], 'med', .1, 0); if (R() < .35) on(L_.cupboard[0], 'decoy', -.25, 0); if (R() < .25) on(L_.cupboard[0], 'helm', .25, 0);
    /* round the house */
    const at = (u, w, k, rad, a) => { const [x, z] = toW(r, u, w); if (free(x, z, rad, r) && slope(x, z) < 1.8) return put(k, x, z, r.yaw + a) };
    at(-4.75, .35, 'woodpile', 1.2, PI / 2); at(5.5 + R() * 3, -9 - R() * 2, 'outhouse', 1.2, PI * (R() < .5 ? .5 : 1)); at(-6.5 - R() * 2, 7.5 + R() * 2, 'well', 1.4, R() * TAU);
    for (let i = -4; i <= 4; i++) if (i && R() < .88) at(i * 3.03, 12.6, R() < .2 ? 'fenceB' : 'fence', .9, (R() - .5) * .05);
    for (let i = 0; i < 6; i++) if (R() < .8) at(-13.6, 11.1 - i * 3.03, R() < .2 ? 'fenceB' : 'fence', .9, PI / 2);
  }
}

/* ---- the way through its rooms: O outside, P the porch, A the front room, B the bedroom, C the kitchen ---- */
const FARMH_WAY = [   /* [from, its spot, to, its spot, half the opening] */
  ['O', [0, 8.3], 'P', [0, 6.0], 1.2], ['P', [0, 6.0], 'A', [0, 3.75], .95], ['O', [2.25, -6.6], 'C', [2.25, -3.7], .85],
  ['A', [-1.75, .75], 'B', [-1.75, -1.6], .85], ['A', [2.1, .75], 'C', [2.1, -1.6], .9], ['B', [-.55, -3.35], 'C', [1.75, -3.35], .85]];
const farmRoom = (u, w) => abs(u) < 3.78 && w > 4.88 && w < 7.0 ? 'P' : abs(u) > FARMH.w || abs(w) > FARMH.l ? 'O' : w > -.4 ? 'A' : u < .6 ? 'B' : 'C';
/* where to walk next from p to T, when one of them is in or at the house: null when the straight way is the way */
function houseVia(e, T) {
  const r = [structAt(e.pos[0], e.pos[2]), structAt(T[0], T[2])].find(r => r && r.t == 'house'); if (!r) return null;
  const a = toLoc(r, e.pos[0], e.pos[2]), b = toLoc(r, T[0], T[2]), ra = farmRoom(...a), rb = farmRoom(...b); if (ra == rb) return null;
  if (e.pos[1] > r.h + 1.9) return null;   /* up on the roof: down first */
  const ways = wallOf(r) && wallOf(r).way ? [...FARMH_WAY, ...wallOf(r).way.filter(q => !wayShut(r, q))] : FARMH_WAY;
  /* the shortest chain of openings (at most four of them) */
  const D = (p, q) => hypot(p[0] - q[0], p[1] - q[1]); let best = null, bd = 1e9;
  const walk = (room, p, d, first, seen) => { if (d >= bd) return; if (room == rb) { const q = d + D(p, b); if (q < bd) { bd = q; best = first } return } for (const [x, xp, y, yp, half] of ways) for (const [f, fp, g, gp] of [[x, xp, y, yp], [y, yp, x, xp]]) if (f == room && !seen.includes(g)) walk(g, gp, d + (room == 'O' && r_far(p, fp) ? 6 : 0) + D(p, fp) + D(fp, gp), first || [fp, gp, half], seen + g) };
  const r_far = (p, q) => segBox(p, q, FARMH.w, FARMH.l); walk(ra, a, 0, null, ra); if (!best) return null;
  const [fp, gp, half] = best, l = D(fp, gp), d = [(gp[0] - fp[0]) / l, (gp[1] - fp[1]) / l], q = [a[0] - fp[0], a[1] - fp[1]], al = q[0] * d[0] + q[1] * d[1], off = abs(q[0] * d[1] - q[1] * d[0]);
  const W = (p, on) => { const [x, z] = toW(r, ...p); if (on && e.ai) e.ai.wst = G.t; return [x, r.h + .16, z] };
  /* lined up with the opening: straight through it; else to the spot before it */
  if (off < half - (e.mon ? .74 : .42) || al > -.25 && off < half * .9) return W([gp[0] + d[0] * .5, gp[1] + d[1] * .5], al > -.3);
  const F = W(fp); if (ra != 'O') return F; const v = viaRound(r, e.pos, F); return v;
}
