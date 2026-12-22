/* ===== More things to fight with (owner messages 83-86): knives, hatchets, a machete, a spear, a bat, a shovel, a
   sledgehammer and a cast-iron pan =====
   Every one is a real item: found in the woods (barns, cabins, camps, wrecks), held the right way round in the right
   hand(s), swung or thrust along the aim like every other blow (88-weapons strikeAt/swingKeys), thrown with the
   secondary button (point first for a spear, end over end for the rest; blades stick in trunks), with its own weight,
   speed, breath, noise and damage. Damage to the creature follows the owner's spread (message 93, MON_MELEE): light
   things do little, heavy blades and the sledge real harm, guns the most.
   This file only adds rows to the shared tables (WPN, CARRY, ROD, ...) and hooks the item meshes and the woods'
   items; how a blow works is 88-weapons. */

/* per kind:
   name, two (both hands), d/r/t (damage to people, reach, swing time: WPN), mon (a blow on the creature: MON_MELEE),
   thr (thrown: THROWD), bash (the creature clubbing with it), rod (half length, radius, centre from the grip),
   w (sweep width of the striking part), sw (swing timing [wind-up, strike from, strike to]), en (breath per blow),
   gj/gr (from the ground: share of the force and of the reach), style (thrust, chop or swing), carry (stats),
   val (how much an AI hunter wants it), sharp (a blade: stabs and sticks in trunks), point (flies point first),
   spin (end over end when thrown), off (where the second hand holds, along the handle from the first) */
const ARSENAL = {
  knife: {name: 'knife', two: 0, d: 34, r: 2.05, t: .5, mon: 12, thr: 24, bash: 20, rod: [.14, .02, .08], w: .07, sw: [.12, .14, .24], en: 4, gj: .6, gr: .9, style: 'thrust',
    carry: {name: 'Knife', mass: .25, spd: 1, sta: 1, noise: 0}, val: 4, sharp: 1, spin: 13},
  hatchet: {name: 'hatchet', two: 0, d: 40, r: 2.25, t: .8, mon: 26, thr: 40, bash: 36, rod: [.25, .05, .05], w: .16, sw: [.26, .28, .4], en: 8, gj: .3, gr: .55, style: 'chop',
    carry: {name: 'Hatchet', mass: .8, spd: .995, sta: .99, noise: 0}, val: 5, sharp: 1, spin: 11},
  machete: {name: 'machete', two: 0, d: 36, r: 2.4, t: .66, mon: 22, thr: 22, bash: 30, rod: [.29, .03, .21], w: .14, sw: [.2, .22, .33], en: 7, gj: .3, gr: .55, style: 'swing',
    carry: {name: 'Machete', mass: .6, spd: 1, sta: .995, noise: 0}, val: 4.6, sharp: 1, spin: 10},
  spear: {name: 'spear', two: 1, d: 42, r: 3.3, t: .9, mon: 32, thr: 55, bash: 36, rod: [1.09, .035, .09], w: .1, sw: [.22, .24, .36], en: 9, gj: .45, gr: .62, style: 'thrust',
    carry: {name: 'Spear', mass: 2.0, spd: .975, sta: .96, noise: .02}, val: 5.5, sharp: 1, point: 1, off: .42},
  bat: {name: 'bat', two: 1, d: 24, r: 2.4, t: .8, mon: 12, thr: 14, bash: 34, rod: [.44, .035, .19], w: .18, sw: [.26, .28, .4], en: 8, gj: .25, gr: .55, style: 'swing',
    carry: {name: 'Bat', mass: 1.0, spd: .99, sta: .99, noise: 0}, val: 3.4, spin: 7, off: .1},
  shovel: {name: 'shovel', two: 1, d: 26, r: 2.6, t: .9, mon: 15, thr: 16, bash: 34, rod: [.65, .06, .1], w: .2, sw: [.28, .3, .44], en: 9, gj: .25, gr: .55, style: 'chop',
    carry: {name: 'Shovel', mass: 2.2, spd: .97, sta: .95, noise: .03}, val: 3.6, spin: 6, off: .4},
  sledge: {name: 'sledgehammer', two: 1, d: 60, r: 2.4, t: 1.4, mon: 50, thr: 34, bash: 60, rod: [.45, .06, .2], w: .2, sw: [.5, .54, .7], en: 16, gj: .1, gr: .5, style: 'chop',
    carry: {name: 'Sledgehammer', mass: 4.5, spd: .9, sta: .88, noise: .06}, val: 5.2, spin: 5, off: .34},
  pan: {name: 'frying pan', two: 0, d: 14, r: 2.15, t: .62, mon: 6, thr: 12, bash: 28, rod: [.22, .06, .1], w: .18, sw: [.2, .22, .34], en: 6, gj: .3, gr: .6, style: 'swing',
    carry: {name: 'Frying pan', mass: 1.8, spd: .985, sta: .98, noise: .04}, val: 2.6, spin: 8, clang: 1},
};
/* a hunting rifle: a gun (88-weapons GUN.rifle) that bashes with its butt like the others */
const RIFLE = {name: 'hunting rifle', two: 1, d: 22, r: 2.5, t: .9, mon: 12, thr: 18, bash: 34, rod: [.62, .04, .2], w: .16, sw: [.2, .21, .33], en: 8, gj: .3, gr: .55,
  carry: {name: 'Hunting rifle', mass: 3.6, spd: .94, sta: .93, noise: .06}, val: 8.5};
for (const k of [...Object.keys(ARSENAL), 'rifle']) {
  const a = ARSENAL[k] || RIFLE;
  WPN[k] = {d: a.d, r: a.r, t: a.t}; NAMES[k] = a.name; THROWD[k] = a.thr; ROD[k] = a.rod; MON_MELEE[k] = a.mon;
  BASHD[k] = a.bash; WFX_M[k] = .4 + a.carry.mass * .25; CARRY[k] = a.carry;
  /* thrown at the creature: a point or an edge bites nearly as deep as a swing, a blunt thing less (MON_THROW, 40-sim) */
  MON_THROW[k] = round(a.mon * (a.point ? .87 : a.sharp ? .72 : .6));
  if (a.two) TWO[k] = 1;
  BLOW_W[k] = a.w; SWING_T[k] = a.sw; BLOW_EN[k] = a.en; GROUND_JAB[k] = a.gj; GROUND_R[k] = a.gr;
}
/* the carton: a small thing you pocket (88-weapons AMMO_BOX), never a weapon; the creature has no use for it (THROWD under 10) */
MON_GUN.rifle = 190; /* one round, as GUN.rifle.mon (88-weapons) */
NAMES.carts = 'cartridges'; THROWD.carts = 4; ROD.carts = [.05, .03, 0]; BASHD.carts = 6; WFX_M.carts = .3; WPN.carts = WPN.none; MON_MELEE.carts = 1.5;
/* how each blow is shaped (88-weapons swingKeys): a thrust drives the point along the aim, a chop comes down through
   it from over the shoulder, a swing sweeps across it. A rock is brought down on what it hits. */
const SWING_STYLE = {fork: 'thrust', shotgun: 'thrust', rifle: 'thrust', revolver: 'thrust', flash: 'thrust', none: 'thrust', jab: 'thrust', axe: 'chop', rock: 'chop'};
for (const k in ARSENAL) SWING_STYLE[k] = ARSENAL[k].style;
const swingStyle = k => SWING_STYLE[k] || 'swing';
/* blades stab (the sound) and stick in a trunk when thrown hard; a fork or a spear flies point first */
const sharpK = k => k == 'fork' || k == 'axe' || !!(ARSENAL[k] && ARSENAL[k].sharp);
const pointFirst = k => k == 'fork' || !!(ARSENAL[k] && ARSENAL[k].point);
/* what a blow sounds like when it lands */
const blowSnd = k => ARSENAL[k] && ARSENAL[k].clang ? 'clang' : sharpK(k) ? 'stab' : 'thud';
/* how fast a thrown thing turns end over end */
const spinOf = k => pointFirst(k) ? 0 : k == 'rock' ? 2 : ARSENAL[k] ? ARSENAL[k].spin : 11;
/* where the second hand holds a two-handed thing, along the handle from the first */
const offHand = k => k == 'shotgun' ? .3 : k == 'rifle' ? .34 : k == 'fork' ? .42 : ARSENAL[k] && ARSENAL[k].off || .34;
/* held in both hands at rest (11-rig) */
const bigK = k => !!TWO[k];
/* carried low at rest, by the thigh, pointing ahead and down (11-rig): the short one-handed things */
const LOWK = {knife: 1, machete: 1, hatchet: 1, pan: 1};

/* ---------- how they look ----------
   Every mesh has its grip (where the hand closes) at the origin and runs along +z to the business end; +y is the way
   the edge (a blade, the face of a sledge or a shovel, the bottom of a pan) faces, so 85 heldProps turns it into the
   swing. A knife's edge is on -y: held for a thrust (+y up), the edge is down. */
/* a flat shape (a blade) from an outline in (y, z), hx: half thickness at each point (0 at a sharp edge) */
function bladeSlab(m, pts, hx, layer) {
  const n = pts.length, c = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), ch = hx.reduce((s, h) => s + h, 0) / n;
  for (const sx of [1, -1]) {
    const nn = [sx, 0, 0], b = m.n;
    m.vt([sx * ch, c[0], c[1]], nn, c[1] * 4, c[0] * 4, 1, 0, layer);
    for (let i = 0; i < n; i++) m.vt([sx * hx[i], pts[i][0], pts[i][1]], nn, pts[i][1] * 4, pts[i][0] * 4, 1, 0, layer);
    /* the outline goes round counter-clockwise seen from +x */
    for (let i = 0; i < n; i++) { const a = b + 1 + i, d = b + 1 + (i + 1) % n; sx > 0 ? m.i.push(b, a, d) : m.i.push(b, d, a) }
  }
  /* the thickness round the outline, where it has any */
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n; if (hx[i] < 1e-4 && hx[j] < 1e-4) continue;
    const p = pts[i], q = pts[j], e = [0, q[0] - p[0], q[1] - p[1]], nn = norm([0, e[2], -e[1]]), b = m.n;
    m.vt([hx[i], p[0], p[1]], nn, 0, 0, 1, 0, layer); m.vt([hx[j], q[0], q[1]], nn, 1, 0, 1, 0, layer);
    m.vt([-hx[j], q[0], q[1]], nn, 1, 1, 1, 0, layer); m.vt([-hx[i], p[0], p[1]], nn, 0, 1, 1, 0, layer);
    m.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
}
/* a hunting knife: a dark wooden handle with brass ends, a guard, a clip-point blade with its edge down */
function knifeMesh() {
  const m = new Mesh();
  m.tube([[0, 0, -.07], [0, .001, -.02], [0, 0, .045]], [.0125, .0145, .013], 9, L.OAK, {ur: 1, vs: 3, cap: 21});
  m.tube([[0, 0, -.078], [0, 0, -.068]], [.011, .0125], 9, 29, {cap: 29});
  box(m, [0, -.001, .052], [.007, .021, .004], I3, 26);
  /* the blade: spine (top) straight, dropping to the point; the edge (bottom) bellies up to it */
  const P = [[.011, .056], [.012, .15], [.006, .19], [-.002, .218], [-.009, .2], [-.015, .16], [-.016, .1], [-.014, .056]];
  bladeSlab(m, P, [.0028, .0028, .002, 0, 0, 0, 0, 0], 26);
  /* the bright bevel along the edge */
  bladeSlab(m, [[-.0105, .06], [-.011, .15], [-.006, .195], [-.002, .216], [-.0085, .199], [-.0145, .158], [-.0155, .1], [-.0135, .06]], [.0012, .0012, .001, 0, 0, 0, 0, .0006], 25);
  return m;
}
/* a hatchet: a short hickory handle, a forged head with the bit on +y and a flat poll behind */
function hatchetMesh() {
  const m = new Mesh();
  m.tube([[0, 0, -.2], [0, .006, .02], [0, -.002, .21]], [.016, .0145, .016], 8, L.OAK, {ur: 1, vs: 2, cap: L.RINGS});
  box(m, [0, .0, .2], [.015, .028, .03], I3, 20);
  box(m, [0, -.045, .2], [.014, .02, .024], I3, 20);
  bladeSlab(m, [[.025, .175], [.085, .145], [.11, .16], [.115, .2], [.11, .24], [.085, .256], [.025, .228]], [.013, .004, 0, 0, 0, .004, .013], 20);
  return m;
}
/* a machete: a black grip, a long thin blade widening a little toward the tip, the edge on +y */
function macheteMesh() {
  const m = new Mesh();
  m.tube([[0, 0, -.085], [0, .002, -.02], [0, -.004, .05]], [.014, .015, .013], 8, 24, {cap: 24});
  box(m, [0, -.002, .055], [.005, .018, .004], I3, 26);
  bladeSlab(m, [[-.016, .058], [.018, .06], [.024, .3], [.026, .45], [.016, .51], [-.004, .515], [-.018, .45], [-.019, .3]], [.0022, 0, 0, 0, 0, .0015, .002, .0022], 20);
  return m;
}
/* a spear: an ash shaft, a leaf-shaped iron head lashed on, a butt cap */
function spearMesh() {
  const m = new Mesh();
  m.tube([[0, 0, -1.0], [0, .006, -.2], [0, .002, .5], [0, 0, .96]], [.017, .0175, .017, .015], 8, L.OAK, {ur: 1, vs: 1.2, cap: L.RINGS});
  m.tube([[0, 0, -1.01], [0, 0, -.97]], [.019, .019], 8, 20, {cap: 20});
  m.tube([[0, 0, .9], [0, 0, .965]], [.019, .016], 8, 20, {cap: 20});
  m.tube([[0, 0, .84], [0, 0, .9]], [.0185, .0185], 8, 23);
  bladeSlab(m, [[0, .955], [.022, 1.0], [.03, 1.05], [.022, 1.12], [0, 1.185], [-.022, 1.12], [-.03, 1.05], [-.022, 1.0]], [.007, .002, 0, 0, 0, 0, 0, .002], 20);
  return m;
}
/* a baseball bat: knob, a thin handle with tape, a thick barrel */
function batMesh() {
  const m = new Mesh();
  m.tube([[0, 0, -.12], [0, 0, -.1], [0, 0, .12], [0, 0, .3], [0, 0, .46], [0, 0, .62]], [.022, .0135, .0155, .024, .032, .03], 12, 29, {cap: 29});
  m.tube([[0, 0, -.098], [0, 0, .08]], [.0148, .0157], 12, 24);
  return m;
}
/* a shovel: a long handle with a D grip, a steel blade (its face on +y), a footstep along the top */
function shovelMesh() {
  const m = new Mesh();
  m.tube([[0, 0, -.5], [0, .003, 0], [0, 0, .5]], [.016, .0165, .017], 8, L.OAK, {ur: 1, vs: 1.4, cap: L.RINGS});
  m.tube([[0, 0, -.5], [.055, 0, -.56], [.05, 0, -.66], [0, 0, -.67], [-.05, 0, -.66], [-.055, 0, -.56], [0, 0, -.5]], [.011, .011, .011, .012, .011, .011, .011], 6, 24);
  m.tube([[0, 0, .48], [0, -.004, .56]], [.02, .024], 8, 20, {cap: 20});
  /* the blade as a slab lying flat (its outline in x and z), a little dished */
  const P = [[-.11, .56], [.11, .56], [.115, .7], [.07, .8], [0, .84], [-.07, .8], [-.115, .7]], b = m.n;
  for (const [sy, nn] of [[.004, [0, 1, 0]], [-.004, [0, -1, 0]]]) {
    const c = m.n; m.vt([0, sy - .012, .68], nn, .5, .5, 1, 0, 20);
    for (const [x, z] of P) m.vt([x, sy - .03 * (x * x) / .013, z], nn, x * 4, z * 4, 1, 0, 20);
    for (let i = 0; i < P.length; i++) { const a = c + 1 + i, d = c + 1 + (i + 1) % P.length; sy > 0 ? m.i.push(c, d, a) : m.i.push(c, a, d) }
  }
  box(m, [0, -.004, .565], [.11, .006, .01], I3, 20);
  return m;
}
/* a sledgehammer: a long handle, a heavy square steel head across it (its faces on +y and -y) */
function sledgeMesh() {
  const m = new Mesh();
  m.tube([[0, 0, -.28], [0, .004, .1], [0, 0, .62]], [.017, .0165, .019], 8, L.OAK, {ur: 1, vs: 1.4, cap: L.RINGS});
  box(m, [0, 0, .64], [.038, .1, .038], I3, 26);
  box(m, [0, .101, .64], [.032, .004, .032], I3, 20);
  box(m, [0, -.101, .64], [.032, .004, .032], I3, 20);
  return m;
}
/* a cast-iron frying pan: a black handle, the pan's bottom facing +y (what hits) */
function panMesh() {
  const m = new Mesh();
  m.tube([[0, -.01, -.11], [0, -.012, .0], [0, -.018, .1]], [.011, .012, .013], 8, 22, {cap: 22});
  m.tube([[0, .0, .21], [0, -.012, .21], [0, -.045, .21]], [.112, .118, .122], 18, 22, {cap: 21});
  m.tube([[0, -.044, .21], [0, -.05, .21]], [.124, .12], 18, 22);
  return m;
}
/* a bolt-action hunting rifle: walnut stock with a pistol grip, blued receiver and barrel, a scope, the bolt handle on
   the right (grip at the wrist of the stock, like the shotgun) */
function rifleMesh() {
  const m = new Mesh(), M = 26;
  m.tube([[0, .03, .02], [0, .03, .96]], [.0105, .0085], 8, M, {ur: 1, cap: 24});
  box(m, [0, .028, .06], [.017, .02, .1], I3, M);
  box(m, [0, .0, .3], [.018, .017, .22], I3, L.OAK, {us: 2});
  box(m, [0, -.012, .06], [.016, .022, .08], I3, L.OAK, {us: 2});
  box(m, [0, -.04, -.21], [.017, .04, .2], rotYXZ(0, -.18, 0), L.OAK, {us: 2});
  box(m, [0, -.083, -.405], [.019, .055, .012], rotYXZ(0, -.18, 0), 24);
  m.tube([[0, .072, -.03], [0, .072, .2]], [.0125, .0125], 10, M, {cap: 22});
  m.tube([[0, .072, -.075], [0, .072, -.03]], [.017, .0125], 10, M, {cap: 22});
  m.tube([[0, .072, .2], [0, .072, .25]], [.0125, .019], 10, M, {cap: 22});
  for (const z of [.01, .15]) box(m, [0, .053, z], [.006, .008, .006], I3, M);
  m.tube([[.016, .034, -.005], [.045, .02, -.01]], [.004, .004], 6, M); m.tube([[.045, .02, -.01], [.05, .018, -.01]], [.008, .008], 6, M, {cap: M});
  box(m, [0, -.018, -.01], [.004, .012, .022], I3, M);
  return m;
}
/* a carton of rifle cartridges: a dark card box with a pale label band and brass tips showing at the torn-open end */
function cartsMesh() {
  const m = new Mesh();
  box(m, [0, .02, 0], [.03, .02, .052], I3, 29); box(m, [0, .02, .008], [.031, .021, .02], I3, 25);
  for (let i = 0; i < 3; i++) m.tube([[-.016 + i * .016, .03, .05], [-.016 + i * .016, .03, .064]], [.0045, .002], 6, 26, {cap: 26});
  return m;
}
const ARSENAL_MESH = {carts: cartsMesh, rifle: rifleMesh, knife: knifeMesh, hatchet: hatchetMesh, machete: macheteMesh, spear: spearMesh, bat: batMesh, shovel: shovelMesh, sledge: sledgeMesh, pan: panMesh};
{ const b0 = buildPropMeshes; buildPropMeshes = function () { b0(); for (const k in ARSENAL_MESH) MS[k] = ARSENAL_MESH[k]().build() } }

/* ---------- where they are found ----------
   After the woods' usual things are laid out (applyOpts, then the host's on/off list in loadWorld): a shovel and a
   sledgehammer in barns, knives and pans in cabins and camps, a hatchet by a camp's woodpile, a machete or a bat in a
   wreck, now and then a spear leaning at a camp. More with the "lots" amount. */
function arsenalItems(o) {
  o = o || {}; const a = o.amt ?? 1;
  const more = a >= 2 ? .3 : 0, few = a == 0 ? .5 : 1;
  let id = 26000;
  /* no hunting rifles in this night (Advanced options): no cartridges either */
  const carts = !(o.items && o.items.rifle === false) && o.guns !== false;
  const loc = (r, x, z, y) => { const c = cos(r.yaw), s = sin(r.yaw); return [r.x + x * c + z * s, r.h + y, r.z - x * s + z * c] };
  const put = (k, p, ex = {}) => ITEMS.push({id: id++, k, p, yaw: hsh(id, 3, 5) * TAU, ...ex});
  for (const r of REGL) {
    if (!r.S) continue; const q = k => hsh(r.i, r.j, 160 + k), ok = (k, ch) => q(k) < min(1, ch * few + more);
    /* a shovel leans blade down by the barn's pitchfork; the rest lie where the usual finds lie */
    if (r.t == 'barn') { if (ok(1, .7)) { const y = r.yaw + PI / 2; put('shovel', loc(r, -3.9, -.9, .76), {lean: 1, yaw: y, d: norm([-sin(y) * .28, -.96, -cos(y) * .28])}) } if (ok(2, .45)) put('sledge', loc(r, 2.3, -4.0, .52)); if (ok(3, .3)) put('hatchet', loc(r, 2.45, -3.4, .52)) }
    /* a hunting rifle on a cabin's rack or in a barn now and then, with a few cartridges in it */
    /* inside a cabin the bed (+x) and the table (-x) already carry the usual finds: the rifle lies on the floor along the
       back wall, the knife at the table's far corner, the pan on the stove, a machete or a bat on the floor by the wall */
    if (r.t == 'cabin' && ok(5, .3)) put('rifle', loc(r, .15, -2.95, .06), {ammo: 3, yaw: r.yaw + PI / 2});
    if (r.t == 'barn' && ok(5, .12)) put('rifle', loc(r, 2.3, -2.55, .52), {ammo: 3, yaw: r.yaw});
    if (r.t == 'cabin') { if (ok(1, .6)) put('knife', loc(r, -2.05, -1.35, .79)); if (ok(2, .55)) put('pan', loc(r, 2.2, 1.9, 1.12)); if (ok(3, .22)) put('machete', loc(r, -.9, -2.95, .06), {yaw: r.yaw + PI / 2}); else if (ok(4, .3)) put('bat', loc(r, 2.3, .4, .06), {yaw: r.yaw}) }
    /* boxes of rifle cartridges: on a cabin's floor by the bed, on a barn's bench, now and then at a camp */
    if (carts && r.t == 'cabin' && ok(6, .45)) put('carts', loc(r, .85, -2.6, .05), {ammo: 5});
    if (carts && r.t == 'barn' && ok(6, .35)) put('carts', loc(r, 2.35, -4.55, .52), {ammo: 5});
    if (carts && r.t == 'camp' && ok(6, .15)) put('carts', loc(r, -.9, .3, .08), {ammo: 5});
    if (r.t == 'camp') { if (ok(1, .5)) put('hatchet', loc(r, 3.5, 1.9, .06)); if (ok(2, .35)) put('knife', loc(r, .75, .15, .1)); if (ok(3, .3)) put('pan', loc(r, -.45, .85, .1)); if (ok(4, .5)) put('spear', loc(r, 2.4, -.9, .05)) }
    if (r.t == 'wreck') { if (ok(1, .55)) put('bat', loc(r, .55, -2.6, .06)); if (ok(2, .2)) put('machete', loc(r, -.3, -.5, .76)) }
  }
}
{ const a0 = applyOpts; applyOpts = function (o) { a0(o); arsenalItems(o) } }
