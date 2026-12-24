/* ===== More to fight with (owner messages 165, 169, 243): a hunting knife, a machete, a spear and a bat =====
   What each is good for: the knife is quick and short; the machete cuts deep at an arm's length; the spear reaches
   furthest and flies best of all; the bat is light and breaks bones. The numbers stand between those of the things that
   were there before (40-sim, docs/work/balance.md): nothing here does the creature more harm than the axe.
   Metres, held as the others are: the fist at the origin, z along the thing, the side that strikes up (y). */
Object.assign(TWO, {spear: 1});
Object.assign(WPN, {knife: {d: 21, r: 1.75, t: .42}, machete: {d: 40, r: 2.3, t: .72}, spear: {d: 40, r: 3.2, t: .88}, bat: {d: 28, r: 2.35, t: .74}});
Object.assign(NAMES, {knife: 'hunting knife', machete: 'machete', spear: 'spear', bat: 'bat'});
Object.assign(THROWD, {knife: 28, machete: 26, spear: 60, bat: 20});
Object.assign(MON_MELEE, {knife: 15, machete: 30, spear: 33, bat: 20});
Object.assign(MON_THROW, {knife: 14, machete: 14, spear: 42, bat: 10});
Object.assign(ROD, {knife: [.13, .02, .075], machete: [.31, .025, .245], spear: [.98, .035, .13], bat: [.40, .035, .29]});
Object.assign(CARRY, {
  knife: {name: 'Hunting knife', mass: .3, spd: 1, sta: 1, noise: 0},
  machete: {name: 'Machete', mass: .7, spd: 1, sta: .99, noise: .01},
  spear: {name: 'Spear', mass: 1.7, spd: .975, sta: .96, noise: .02},
  bat: {name: 'Bat', mass: 1, spd: .99, sta: .99, noise: 0},
});
Object.assign(GRIPS, {knife: {r: .0145, c: [0, 0, 0]}, machete: {r: .0155, c: [0, .001, 0]}, spear: {r: .0155}, bat: {r: .0145}});
Object.assign(GRIPOFF, {spear: {r: .0155}});
Object.assign(SWLEN, {knife: [.06, .21], machete: [.08, .56], spear: [.85, 1.11], bat: [.11, .69]});

/* a blade lying in the y-z plane, its edge up: rows of [z, back, edge, thickness]; bev: how far down from the edge the
   ground part reaches (a share of the width). Flat sides dull and scratched, the ground part bright (material 48: its u
   says which) */
const HONED = 48;
function armBlade(m, rows, o = {}) {
  const bev = o.bev ?? .34, two = o.two, V = [];
  for (const s of [-1, 1]) {
    const b = m.n;
    for (const [z, y0, y1, th] of rows) {
      const w = y1 - y0, g = y1 - w * bev, g0 = two ? y0 + w * bev : y0, h = th / 2, nb = norm([w * bev || .001, h, 0]);
      const P = two ? [[0, y0, [s * nb[0], -nb[1], 0], 1], [h, g0, [s * nb[0], -nb[1], 0], 1], [h, g0, [s, 0, 0], 0], [h, g, [s, 0, 0], 0], [h, g, [s * nb[0], nb[1], 0], 1], [0, y1, [s * nb[0], nb[1], 0], 1]]
        : [[h, y0, [s, 0, 0], 0], [h, g, [s, 0, 0], 0], [h, g, [s * nb[0], nb[1], 0], 1], [0, y1, [s * nb[0], nb[1], 0], 1]];
      for (const [x, y, n, u] of P) m.vt([s * x, y, z], n, u, z * 6 + y * 9, 1, 0, HONED);
    }
    const N = two ? 6 : 4, pairs = two ? [0, 2, 4] : [0, 2];
    for (let j = 0; j < rows.length - 1; j++) for (const p of pairs) { const a = b + j * N + p, c = a + N; s > 0 ? m.i.push(a, a + 1, c, a + 1, c + 1, c) : m.i.push(a, c, a + 1, a + 1, c, c + 1) }
  }
  if (two) return;
  const b = m.n; for (const [z, y0, , th] of rows) for (const s of [-1, 1]) m.vt([s * th / 2, y0, z], [0, -1, 0], 0, z * 6, 1, 0, HONED);
  for (let j = 0; j < rows.length - 1; j++) { const a = b + j * 2; m.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
}
/* cord wound round a shaft of radius r from z0 to z1 */
function armCord(m, z0, z1, r, w = .0022) {
  const n = max(2, round((z1 - z0) / (w * 1.75))), P = [], K = 9;
  for (let i = 0; i <= n * K; i++) { const a = i / K * TAU; P.push([cos(a) * (r + w * .55), sin(a) * (r + w * .55), z0 + (z1 - z0) * i / (n * K)]) }
  m.tube(P, P.map(() => w), 5, 23, {ur: 1, vs: 30, cap: 23});
}
function knifeMesh() {
  const m = new Mesh();
  /* the handle: walnut slabs swelling in the palm, a pommel, two pins */
  gunLoft(m, [[-.060, 0, -.002, .0075, .0110, .3], [-.050, 0, -.002, .0098, .0142, .35], [-.020, 0, .000, .0104, .0132, .35], [.012, 0, .001, .0096, .0122, .35], [.040, 0, .000, .0092, .0130, .4], [.050, 0, 0, .0084, .0126, .5]], WALNUT, {sides: 14, vs: 3});
  gunLoft(m, [[-.072, 0, -.003, .0068, .0098, .4], [-.068, 0, -.003, .0098, .0140, .45], [-.058, 0, -.002, .0098, .0140, .45]], BRASS, {sides: 14});
  for (const s of [-1, 1]) for (const z of [-.034, .026]) screwHead(m, [s * .0098, .0005, z], s, .0026);
  gunLoft(m, [[.049, 0, .001, .0100, .0200, .6], [.050, 0, .001, .0110, .0215, .6], [.056, 0, .001, .0110, .0215, .6], [.057, 0, .001, .0100, .0200, .6]], BRASS, {sides: 14});
  /* the blade: straight back clipped to the point, a full belly */
  armBlade(m, [[.056, -.0115, .0125, .0042], [.062, -.0115, .0150, .0042], [.110, -.0115, .0160, .0040], [.138, -.0112, .0155, .0037], [.152, -.0085, .0138, .0033], [.168, -.0035, .0108, .0026], [.182, .0008, .0072, .0018], [.196, .0036, .0038, .0006]]);
  return m;
}
function macheteMesh() {
  const m = new Mesh();
  /* two scales of dark wood riveted to the tang, hooked at the end so it does not fly out of a wet hand */
  gunLoft(m, [[-.078, 0, .010, .0085, .0140, .3], [-.070, 0, .008, .0112, .0180, .35], [-.052, 0, .003, .0114, .0165, .35], [-.020, 0, 0, .0108, .0148, .35], [.030, 0, -.001, .0106, .0146, .35], [.056, 0, 0, .0104, .0168, .4], [.062, 0, 0, .0086, .0150, .4]], WALNUT, {sides: 14, vs: 3});
  for (const s of [-1, 1]) for (const z of [-.050, -.006, .040]) screwHead(m, [s * .0106, .001, z], s, .0034);
  armBlade(m, [[.060, -.0155, .0145, .0032], [.080, -.0160, .0190, .0032], [.200, -.0165, .0230, .0030], [.330, -.0160, .0300, .0028], [.420, -.0145, .0375, .0026], [.470, -.0120, .0400, .0025], [.505, -.0070, .0365, .0023], [.530, .0010, .0290, .0021], [.545, .0100, .0205, .0016], [.549, .0150, .0160, .0010]], {bev: .16});
  return m;
}
function spearMesh() {
  const m = new Mesh(), P = [], R = [];
  /* a peeled sapling, not quite straight, thinner toward the head, its butt cut across */
  for (let i = 0; i <= 14; i++) { const t = i / 14, z = lerp(-.85, .86, t); P.push([.004 * sin(t * 5 + .4) * sin(PI * t), .005 * sin(t * 4.1) * sin(PI * t), z]); R.push(lerp(.0168, .0140, t) * (1 + .05 * sin(t * 31))) }
  m.tube(P, R, 10, L.OAK, {ur: 1, vs: 1.6, cap: L.RINGS});
  armCord(m, .775, .858, .0148, .0019); armCord(m, -.08, .055, .0150, .0014);
  /* the head is let into the split end and tied in: a leaf with a rib down its middle */
  armBlade(m, [[.835, -.0085, .0085, .0060], [.865, -.0090, .0090, .0070], [.880, -.0190, .0190, .0070], [.905, -.0260, .0260, .0068], [.945, -.0250, .0250, .0060], [1.000, -.0185, .0185, .0050], [1.060, -.0095, .0095, .0036], [1.108, -.0004, .0004, .0008]], {two: 1, bev: .40});
  return m;
}
function batMesh() {
  const m = new Mesh(), at = [0, 0, 0];
  /* ash, turned: knob, thin handle, a long taper into the barrel, and the rounded end */
  const prof = [[-.1128, .0004], [-.112, .0135], [-.108, .0205], [-.100, .0225], [-.092, .0205], [-.083, .0142], [-.060, .0128], [.060, .0128], [.180, .0150], [.290, .0195], [.390, .0262], [.470, .0305], [.560, .0326], [.640, .0326], [.668, .0305], [.682, .0245], [.688, .0140], [.690, .0004]];
  m.tube(prof.map(q => [0, 0, q[0]]), prof.map(q => q[1]), 18, L.OAK, {ur: 1, vs: 1.1});
  /* old cloth tape round the handle, overlapping, with a loose end */
  for (let i = 0; i < 11; i++) { const z = -.078 + i * .0145; m.tube([[0, 0, z], [0, 0, z + .0008], [0, 0, z + .0158], [0, 0, z + .0162]], [.0126, .0144, .0138, .0126], 14, 21, {ur: 1, vs: 12}) }
  /* somebody has hit things with it: a crack bound with wire near the thick end */
  for (let i = 0; i < 5; i++) { const a = [], z = .432 + i * .0042; for (let k = 0; k <= 16; k++) { const q = k / 16 * TAU; a.push([cos(q) * .0294, sin(q) * .0294, z + .0042 * k / 16]) } m.tube(a, a.map(() => .0013), 5, 20, {ur: 1}) }
  return m;
}
const ARM_K = ['knife', 'machete', 'spear', 'bat'];
const armMeshes = () => ({knife: knifeMesh().build(), machete: macheteMesh().build(), spear: spearMesh().build(), bat: batMesh().build()});
