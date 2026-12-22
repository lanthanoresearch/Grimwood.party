/* ===== Furniture: beds, tables, wardrobes, pews... (world-buildings.md) =====
   Every piece has a mesh (built once), colliders in its own frame, maybe a top you can stand on, maybe a place to hide
   (under a bed or a table, inside a wardrobe, a locker or the confessional), and how many blows the creature needs to
   smash it. Light and heavy pieces can be dragged (a person shoves a wardrobe across a door; 43b-bldg-play).
   Pieces live in world coordinates (they move); each belongs to its building. A smashed piece becomes a low pile of
   boards: no hiding in it any more, and whoever was inside is out in the open.
   Extra material numbers (30-render SFS): 32 shingles; flat 35 glass, 36 blue tarp, 37 canvas, 38 red cloth,
   39 pale cloth, 40 orange nylon; painted boards 41 barn red, 42 forest green, 43 white; 44 dark stained wood. */
const MAT = {SHINGLE: 32, GLASS: 35, TARP: 36, CANVAS: 37, RED: 38, WHITE: 39, ORANGE: 40, BARNRED: 41, GREEN: 42, WHITEP: 43, STAIN: 44, BOARD: 45, SOOT: 46, BOARDG: 47, METAL: 20, ASH: 21, BLACK: 22, TICK: 23, LGREY: 25, IRON: 26, CLOTH: 28, HAY: 31};

/* --- meshes --- (origin on the floor at the piece's centre, front toward +z) */
function legsMesh(m, hx, hz, h, r, layer, inset = .05) { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(m, [x * (hx - inset), h / 2, z * (hz - inset)], [r, h / 2, r], I3, layer, {us: .6}) }
function furBedMesh(bunk) {
  const m = new Mesh(), R = rng(bunk ? 52 : 51), W = .5, Lh = 1.0, I = MAT.IRON;
  const deck = (y) => {
    /* an iron bedstead: posts, rails, a sagging mattress, a grey blanket hanging down the sides, a pillow */
    for (const [x, z] of [[-W, -Lh], [W, -Lh], [-W, Lh], [W, Lh]]) m.tube([[x, y - .45, z], [x, y + (z < 0 ? .55 : .3), z]], [.022, .022], 6, I, {ur: 1});
    for (const z of [-Lh, Lh]) { const t = z < 0 ? .55 : .3; m.tube([[-W, y + t, z], [W, y + t, z]], [.018, .018], 6, I, {ur: 1}); for (let i = 1; i < 6; i++) m.tube([[-W + i * W / 3, y + .1, z], [-W + i * W / 3, y + t, z]], [.009, .009], 4, I, {ur: 1}) }
    for (const x of [-W, W]) m.tube([[x, y + .08, -Lh], [x, y + .08, Lh]], [.018, .018], 6, I, {ur: 1});
    box(m, [0, y + .17, 0], [W - .03, .08, Lh - .04], I3, MAT.TICK, {us: 1});
    /* a wool blanket (red on a cabin's bed, navy on a bunk) with a pale stripe across the foot, turned back at the head
       over a white sheet; it hangs down the sides in a few folds */
    const bl = bunk ? MAT.TARP : MAT.RED;
    box(m, [0, y + .25, .18], [W + .02, .025, Lh - .2], rotYXZ(0, (R() - .5) * .04, 0), bl, {us: 1.2});
    box(m, [0, y + .262, -Lh + .5], [W + .01, .03, .07], rotYXZ(0, .05, 0), MAT.WHITE, {us: 1});
    for (const z of [Lh - .32, Lh - .22]) box(m, [0, y + .277, z], [W + .025, .004, .025], I3, MAT.WHITE);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(m, [s * (W + .03 + .008 * (k % 2)), y + .05, -.25 + k * .38], [.012, .2, .2], rotYXZ(0, 0, s * (.05 + .04 * (k % 2))), bl, {us: 1.2});
    for (const z of [Lh - .32, Lh - .22]) for (const s of [-1, 1]) box(m, [s * (W + .045), y + .05, z], [.004, .2, .025], rotYXZ(0, 0, s * .05), MAT.WHITE);
    box(m, [0, y + .3, -Lh + .28], [.3, .07, .17], rotYXZ(.1, .08, 0), MAT.WHITE, {us: 1});
  };
  deck(.42); if (bunk) { deck(1.55); for (const x of [-W, W]) for (const z of [-Lh, Lh]) m.tube([[x, 0, z], [x, 1.1, z]], [.022, .022], 6, I, {ur: 1}); for (let i = 0; i < 5; i++) m.tube([[W + .02, .3 + i * .3, Lh - .3], [W + .02, .3 + i * .3, Lh - .02]], [.012, .012], 4, I, {ur: 1}) }
  return m;
}
function furTableMesh(cloth) {
  const m = new Mesh(), R = rng(53), P = MAT.STAIN;
  for (let i = 0; i < 5; i++) board(m, [-.78, .74, -.4 + i * .2], [.78, .74 + (R() - .5) * .006, -.4 + i * .2], .19, .04, P, [0, 1, 0], {ou: R()});
  for (const s of [-1, 1]) { board(m, [-.7, .66, s * .4], [.7, .66, s * .4], .09, .03, P, [0, 0, s]); board(m, [s * .7, .66, -.4], [s * .7, .66, .4], .09, .03, P, [s, 0, 0]) }
  legsMesh(m, .7, .42, .72, .035, P, .03);
  if (cloth) { box(m, [0, .77, 0], [.84, .01, .48], I3, MAT.WHITE, {us: 1}); for (const s of [-1, 1]) box(m, [0, .45, s * .49], [.84, .32, .008], rotYXZ(0, s * .03, 0), MAT.WHITE, {us: 1}) }
  else { /* a lamp and a plate left on it */ m.tube([[.4, .76, .1], [.4, .79, .1], [.4, .9, .1], [.4, .95, .1]], [.06, .065, .04, .02], 8, MAT.IRON, {ur: 1}); m.tube([[-.3, .76, -.1], [-.3, .775, -.1]], [.11, .12], 10, MAT.LGREY, {ur: 1, cap: MAT.LGREY}) }
  return m;
}
function furChairMesh() {
  const m = new Mesh(), P = MAT.STAIN;
  box(m, [0, .45, 0], [.21, .02, .2], I3, P);
  legsMesh(m, .2, .19, .45, .018, P, .02);
  for (const s of [-1, 1]) box(m, [s * .18, .7, -.18], [.02, .27, .02], I3, P);
  for (let i = 0; i < 3; i++) box(m, [0, .62 + i * .12, -.185], [.18, .025, .012], I3, P);
  return m;
}
/* a tall wardrobe / locker / closet: a box with doors in front (louvred slats on the closet), room inside to stand */
function furCabMesh(kind) {
  const m = new Mesh(), R = rng(54), W = kind == 'locker' ? .34 : .58, D = kind == 'locker' ? .3 : .34, H = kind == 'locker' ? 1.9 : 2.05;
  const L_ = kind == 'locker' ? MAT.GREEN : kind == 'closet' ? MAT.WHITEP : MAT.STAIN, t = .018;
  if (kind == 'locker') { box(m, [0, H / 2, -D], [W, H / 2, t], I3, MAT.METAL); for (const s of [-1, 1]) box(m, [s * W, H / 2, 0], [t, H / 2, D], I3, MAT.METAL); box(m, [0, H, 0], [W, t, D], I3, MAT.METAL); box(m, [0, .03, 0], [W, .03, D], I3, MAT.METAL) }
  else { box(m, [0, H / 2, -D], [W, H / 2, t], I3, L_, {us: .8}); for (const s of [-1, 1]) box(m, [s * W, H / 2, 0], [t, H / 2, D], I3, L_, {us: .8}); box(m, [0, H + .03, 0], [W + .04, .035, D + .04], I3, L_); box(m, [0, .05, 0], [W, .05, D], I3, L_) }
  /* the doors: two leaves, one standing a little open */
  for (const s of [-1, 1]) {
    const a = s > 0 ? -.18 - R() * .2 : 0, hx = s * W, R_ = rotYXZ(a * s, 0, 0), o = m3v(R_, [-s * W / 2, 0, 0]);
    const c = [hx + o[0], H / 2 + .02, D + o[2]];
    if (kind == 'locker') { box(m, c, [W / 2 - .01, H / 2 - .04, .012], R_, MAT.METAL); for (let i = 0; i < 4; i++) box(m, add(c, m3v(R_, [0, .6 + i * .04, .013])), [W / 2 - .08, .006, .004], R_, MAT.BLACK) }
    else if (kind == 'closet') { box(m, add(c, m3v(R_, [0, 0, -.01])), [W / 2 - .01, H / 2 - .05, .006], R_, MAT.WHITEP); for (let i = 0; i < 26; i++) box(m, add(c, m3v(R_, [0, -H / 2 + .14 + i * .07, .012])), [W / 2 - .06, .012, .018], rotYXZ(a * s, -.6, 0), MAT.WHITEP) }
    else { box(m, c, [W / 2 - .01, H / 2 - .05, .02], R_, L_, {us: .7}); box(m, add(c, m3v(R_, [0, .3, .022])), [W / 2 - .1, H / 4, .006], R_, L_, {us: .7}); m.tube([add(c, m3v(R_, [-s * (W / 2 - .07), 0, .03])), add(c, m3v(R_, [-s * (W / 2 - .07), 0, .045]))], [.012, .012], 5, MAT.IRON, {ur: 1}) }
  }
  /* hanging coats inside (seen through the gap) */
  if (kind != 'locker') for (let i = 0; i < 3; i++) box(m, [-.3 + i * .3, H - .55, 0], [.13, .4, .06], rotYXZ(R() * .3, 0, 0), i == 1 ? MAT.RED : MAT.CLOTH, {us: 1});
  return m;
}
function furStoveMesh() {
  const m = new Mesh(), I = MAT.IRON;
  box(m, [0, .55, 0], [.32, .27, .26], I3, I); box(m, [0, .84, 0], [.36, .02, .3], I3, I);
  legsMesh(m, .3, .24, .3, .025, I, .02);
  box(m, [0, .55, .265], [.17, .13, .01], I3, MAT.BLACK);
  m.tube([[0, .86, -.1], [0, 2.2, -.1], [0, 2.4, -.25], [0, 3.6, -.25]], [.07, .07, .07, .07], 10, I, {ur: 1});
  return m;
}
function furShelfMesh() {
  const m = new Mesh(), R = rng(55), P = L.PLANK;
  for (const s of [-1, 1]) box(m, [s * .55, .9, 0], [.02, .9, .17], I3, P);
  for (let i = 0; i < 5; i++) box(m, [0, .08 + i * .42, 0], [.55, .015, .17], I3, P);
  /* jars, cans, a book stack */
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) if (R() < .7) { const x = -.42 + k * .35 + R() * .1, y = .1 + i * .42; m.tube([[x, y, 0], [x, y + .12 + R() * .1, 0]], [.045, .045], 8, R() < .5 ? MAT.GLASS : MAT.METAL, {ur: 1, cap: MAT.IRON}) }
  return m;
}
function furCrateMesh() {
  const m = new Mesh(), R = rng(56), P = L.PLANK;
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) box(m, [0, .07 + i * .14, s * .3], [.36, .06, .015], I3, P, {ou: R()}); for (let i = 0; i < 3; i++) box(m, [s * .35, .07 + i * .14, 0], [.015, .06, .29], I3, P, {ou: R()}) }
  for (let i = 0; i < 4; i++) box(m, [0, .43, -.24 + i * .16], [.36, .015, .07], I3, P, {ou: R()});
  return m;
}
function furBenchMesh() {   /* a workbench: thick top, a vice, tools on it, a shelf below */
  const m = new Mesh(), R = rng(57), P = L.PLANK;
  for (let i = 0; i < 4; i++) box(m, [0, .88, -.27 + i * .18], [1.0, .04, .085], I3, P, {ou: R()});
  legsMesh(m, .95, .3, .86, .045, P, .03); box(m, [0, .2, 0], [.95, .015, .3], I3, P);
  box(m, [.75, .95, .32], [.08, .06, .06], I3, MAT.IRON); m.tube([[-.3, .91, .1], [.1, .92, .15]], [.015, .015], 5, L.OAK, {ur: 1}); box(m, [.15, .925, .15], [.05, .025, .02], I3, MAT.METAL);
  box(m, [-.5, .95, -.1], [.12, .07, .1], rotYXZ(.3, 0, 0), MAT.RED, {us: .5});
  return m;
}
function furBarrelMesh() { const m = new Mesh(); m.tube([[0, 0, 0], [0, .45, 0], [0, .9, 0]], [.3, .33, .3], 14, L.PLANK, {ur: 3, cap: L.PLANK}); for (const y of [.12, .78]) m.tube([[0, y, 0], [0, y + .04, 0]], [.31, .31], 14, MAT.IRON, {ur: 2}); return m }
function furHayMesh() { const m = new Mesh(); box(m, [0, .27, 0], [.55, .27, .38], I3, MAT.HAY, {us: 1.2}); for (const x of [-.25, .25]) box(m, [x, .27, 0], [.008, .275, .385], I3, MAT.ASH); return m }
function furStallMesh() {  /* a stall partition: a low plank wall with a post and a top rail, open in front */
  const m = new Mesh(), R = rng(58), P = MAT.BOARD;
  for (let i = 0; i < 6; i++) box(m, [0, .12 + i * .24, 0], [1.1, .11, .025], I3, P, {ou: R()});
  for (const x of [-1.1, 1.1]) box(m, [x, .8, 0], [.06, .8, .06], I3, P);
  box(m, [0, 1.6, 0], [1.15, .04, .05], I3, P);
  return m;
}
function furChestMesh() { const m = new Mesh(), P = MAT.STAIN; box(m, [0, .3, 0], [.5, .3, .3], I3, P); box(m, [0, .62, -.02], [.52, .03, .32], rotYXZ(0, -.04, 0), P); for (const x of [-.4, .4]) box(m, [x, .3, .305], [.03, .29, .005], I3, MAT.IRON); return m }
function furWagonMesh() {
  const m = new Mesh(), P = MAT.BOARD, R = rng(59);
  for (let i = 0; i < 5; i++) box(m, [0, .75, -1.0 + i * .5], [.7, .03, .24], I3, P, {ou: R()});
  for (const s of [-1, 1]) box(m, [s * .72, .95, 0], [.03, .2, 1.25], I3, P);
  for (const [x, z] of [[-.85, -.75], [.85, -.75], [-.85, .75], [.85, .75]]) { const p = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU; p.push([x, .45 + cos(a) * .44, z + sin(a) * .44]) } m.tube(p, p.map(() => .03), 5, P, {ur: 1}); for (let k = 0; k < 6; k++) { const a = k / 6 * PI; m.tube([[x, .45 + cos(a) * .42, z + sin(a) * .42], [x, .45 - cos(a) * .42, z - sin(a) * .42]], [.015, .015], 4, P, {ur: 1}) } }
  m.tube([[0, .6, 1.25], [0, .35, 2.6]], [.04, .035], 6, P, {ur: 1});
  return m;
}
function furPewMesh() {
  const m = new Mesh(), P = MAT.STAIN, Wd = 1.35;
  box(m, [0, .45, 0], [Wd, .025, .2], I3, P); box(m, [0, .78, -.21], [Wd, .3, .02], rotYXZ(0, -.08, 0), P);
  for (const s of [-1, 1]) box(m, [s * Wd, .48, -.05], [.03, .48, .26], I3, P);
  box(m, [0, .72, .24], [Wd - .05, .03, .06], I3, P);   /* the book rest on the back of the next */
  return m;
}
function furAltarMesh() { const m = new Mesh(); box(m, [0, .5, 0], [.9, .5, .4], I3, L.STONE, {us: .7}); box(m, [0, 1.02, 0], [.98, .03, .46], I3, L.STONE); box(m, [0, .7, .41], [.6, .3, .01], I3, MAT.RED); m.tube([[0, 1.05, -.2], [0, 1.65, -.2]], [.02, .02], 5, MAT.IRON, {ur: 1}); m.tube([[-.17, 1.47, -.2], [.17, 1.47, -.2]], [.018, .018], 5, MAT.IRON, {ur: 1}); for (const x of [-.6, .6]) m.tube([[x, 1.05, 0], [x, 1.32, 0]], [.035, .03], 8, MAT.WHITE, {ur: 1, cap: MAT.WHITE}); return m }
function furLecternMesh() { const m = new Mesh(), P = MAT.STAIN; box(m, [0, .55, 0], [.08, .55, .08], I3, P); box(m, [0, .04, 0], [.25, .04, .25], I3, P); box(m, [0, 1.12, 0], [.3, .02, .22], rotYXZ(0, .35, 0), P); box(m, [0, 1.15, .02], [.22, .02, .16], rotYXZ(0, .35, 0), MAT.WHITE); return m }
/* the confessional: a tall wooden booth with a curtained door: stand in it */
function furConfessMesh() {
  const m = new Mesh(), P = MAT.STAIN, W = .55, D = .55, H = 2.25;
  box(m, [0, H / 2, -D], [W, H / 2, .025], I3, P); for (const s of [-1, 1]) box(m, [s * W, H / 2, 0], [.025, H / 2, D], I3, P);
  box(m, [0, H, 0], [W + .08, .05, D + .08], I3, P); box(m, [0, H + .2, 0], [.08, .2, .08], I3, P);
  for (const s of [-1, 1]) box(m, [s * (W - .06), H / 2, D], [.06, H / 2, .03], I3, P);
  box(m, [0, H - .12, D], [W, .1, .03], I3, P);
  for (let i = 0; i < 7; i++) box(m, [-W + .12 + i * .145, 1.1, D + .01 + (i % 2) * .015], [.075, .95, .008], rotYXZ((i % 2 - .5) * .3, 0, 0), MAT.RED, {us: 1});
  box(m, [0, .5, -D + .2], [W - .04, .03, .16], I3, P);
  return m;
}
function furDeskMesh() {
  const m = new Mesh(), P = MAT.STAIN;
  box(m, [0, .76, 0], [.75, .025, .38], I3, P);
  for (const s of [-1, 1]) box(m, [s * .55, .38, 0], [.2, .37, .36], I3, P);
  box(m, [0, .5, -.35], [.35, .25, .015], I3, P);
  /* drawers down both pedestals: a dark gap round each front, a brass pull */
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const y = .15 + k * .22; box(m, [s * .55, y, .362], [.185, .1, .006], I3, MAT.BLACK); box(m, [s * .55, y, .37], [.175, .09, .01], I3, P, {us: .6});
    m.tube([[s * .55 - .05, y + .03, .38], [s * .55 + .05, y + .03, .38]], [.008, .008], 4, MAT.IRON, {ur: 1});
  }
  box(m, [0, .7, .37], [.33, .04, .008], I3, MAT.BLACK);
  /* the radio: a box with dials and a handset */
  box(m, [.25, .89, -.1], [.25, .11, .15], I3, MAT.METAL); for (let i = 0; i < 3; i++) m.tube([[.1 + i * .13, .9, .05], [.1 + i * .13, .9, .065]], [.025, .025], 8, MAT.BLACK, {ur: 1, cap: MAT.BLACK});
  box(m, [-.35, .79, .05], [.2, .01, .14], rotYXZ(.2, 0, 0), MAT.WHITE);
  return m;
}
function furCouchMesh() {
  const m = new Mesh(), C = MAT.CLOTH;
  box(m, [0, .22, 0], [.85, .2, .4], I3, C, {us: 1}); box(m, [0, .48, .02], [.78, .08, .36], I3, C, {us: 1});
  box(m, [0, .7, -.32], [.85, .3, .1], rotYXZ(0, -.1, 0), C, {us: 1}); for (const s of [-1, 1]) box(m, [s * .82, .5, 0], [.09, .18, .4], I3, C, {us: 1});
  return m;
}
function furCounterMesh() {
  const m = new Mesh(), P = MAT.STAIN;
  box(m, [0, .45, 0], [.9, .45, .3], I3, P); box(m, [0, .92, 0], [.93, .025, .32], I3, MAT.LGREY);
  for (let i = 0; i < 3; i++) box(m, [-.6 + i * .6, .45, .305], [.27, .38, .008], I3, P);
  box(m, [.4, .9, 0], [.25, .03, .2], I3, MAT.METAL);
  return m;
}
function furRubbleMesh() {
  const m = new Mesh(), R = rng(60);
  for (let i = 0; i < 14; i++) { const a = R() * TAU, d = R() * .9, s = .12 + R() * .22; box(m, [cos(a) * d, s * .6, sin(a) * d * .8], [s, s * .7, s * .9], rotYXZ(R() * 6, (R() - .5) * .8, (R() - .5) * .8), L.STONE, {us: .6, ou: R()}) }
  for (let i = 0; i < 4; i++) board(m, [(R() - .5) * 1.6, .05 + R() * .3, (R() - .5) * 1.4], [(R() - .5) * 1.6, .02, (R() - .5) * 1.4], .14, .05, MAT.ASH, [0, 1, 0]);
  return m;
}
function furBeamMesh() { const m = new Mesh(); box(m, [0, .55, 0], [.12, .12, 2.1], rotYXZ(0, .25, .1), MAT.ASH, {us: .5}); box(m, [.5, .2, .9], [.1, .1, .9], rotYXZ(.8, .1, 0), MAT.ASH, {us: .5}); return m }
/* what a smashed piece leaves: boards and splinters in a low heap */
function furWreckMesh(seed, sz, layer) {
  const m = new Mesh(), R = rng(seed);
  for (let i = 0; i < 9; i++) { const x = (R() - .5) * sz[0] * 1.6, z = (R() - .5) * sz[1] * 1.6, a = R() * TAU, l = .25 + R() * .55;
    board(m, [x, .03 + R() * .12, z], [x + cos(a) * l, .02 + R() * .05, z + sin(a) * l], .07 + R() * .08, .025, layer, [R() - .5, 1, R() - .5], {ou: R()}) }
  for (let i = 0; i < 5; i++) { const x = (R() - .5) * sz[0], z = (R() - .5) * sz[1]; box(m, [x, .04, z], [.03, .02, .12 + R() * .1], rotYXZ(R() * 6, 0, .3), layer) }
  return m;
}

/* --- types ---
   box: colliders [cx, cz, hx, hz, y0, y1] (y from the floor); top: you can stand on it; hide: where a person tucks
   in (local x, z, facing, pose, how well it hides them 0..1); hp: the creature's blows to smash it (0 = cannot);
   mv: can be dragged (1 light, 2 heavy, 0 fixed); see: blocks sight (big solid pieces) */
const FT = {
  bed:      {mesh: () => furBedMesh(0), box: [[0, 0, .55, 1.05, .08, .7]], top: .67, hide: [0, .1, 0, 'prone', .93], hp: 3, mv: 2, see: 1, wl: MAT.TICK},
  bunk:     {mesh: () => furBedMesh(1), box: [[0, 0, .55, 1.05, .08, 1.95]], hide: [0, .1, 0, 'prone', .9], hp: 4, mv: 0, see: 1, wl: MAT.IRON},
  table:    {mesh: () => furTableMesh(0), box: [[0, 0, .8, .45, .7, .78], [-.68, -.38, .05, .05, 0, .72], [.68, -.38, .05, .05, 0, .72], [-.68, .38, .05, .05, 0, .72], [.68, .38, .05, .05, 0, .72]], top: .78, hide: [0, 0, 0, 'prone', .5], hp: 2, mv: 1, wl: MAT.STAIN},
  tablec:   {mesh: () => furTableMesh(1), box: [[0, 0, .82, .47, .08, .78]], top: .78, hide: [0, 0, 0, 'prone', .82], hp: 2, mv: 1, see: 1, wl: MAT.STAIN},
  chair:    {mesh: furChairMesh, box: [[0, 0, .2, .2, 0, .9]], hp: 1, mv: 1, seat: [0, .47, .02, 0], wl: MAT.STAIN},
  wardrobe: {mesh: () => furCabMesh('wardrobe'), box: [[0, 0, .6, .37, 0, 2.1]], hide: [0, -.02, 0, 'stand', .96], hp: 3, mv: 2, see: 1, wl: MAT.STAIN},
  locker:   {mesh: () => furCabMesh('locker'), box: [[0, 0, .36, .32, 0, 1.92]], hide: [0, 0, 0, 'stand', .94], hp: 3, mv: 2, see: 1, wl: MAT.METAL, narrow: 1},
  closet:   {mesh: () => furCabMesh('closet'), box: [[0, 0, .6, .37, 0, 2.1]], hide: [0, -.02, 0, 'stand', .9], hp: 2, mv: 0, see: 1, wl: MAT.WHITEP},
  stove:    {mesh: furStoveMesh, box: [[0, 0, .36, .3, 0, .88]], hp: 0, mv: 0, heat: 1},
  shelf:    {mesh: furShelfMesh, box: [[0, 0, .57, .19, 0, 1.85]], hp: 2, mv: 2, see: 1, wl: L.PLANK},
  crate:    {mesh: furCrateMesh, box: [[0, 0, .37, .31, 0, .45]], top: .45, hp: 1, mv: 1, wl: L.PLANK},
  bench:    {mesh: furBenchMesh, box: [[0, 0, 1.02, .36, .82, .92], [-.92, -.27, .05, .05, 0, .9], [.92, -.27, .05, .05, 0, .9], [-.92, .27, .05, .05, 0, .9], [.92, .27, .05, .05, 0, .9]], top: .92, hide: [0, 0, 0, 'prone', .45], hp: 2, mv: 2, wl: L.PLANK},
  barrel:   {mesh: furBarrelMesh, box: [[0, 0, .3, .3, 0, .9]], top: .9, hp: 1, mv: 1, wl: L.PLANK},
  hay:      {mesh: furHayMesh, box: [[0, 0, .55, .38, 0, .54]], top: .54, hp: 1, mv: 1, wl: MAT.HAY, stack: 1},
  stall:    {mesh: furStallMesh, box: [[0, 0, 1.15, .06, 0, 1.6]], hp: 2, mv: 0, see: 1, wl: MAT.BOARD},
  chest:    {mesh: furChestMesh, box: [[0, 0, .5, .3, 0, .62]], top: .64, hp: 2, mv: 1, wl: MAT.STAIN},
  wagon:    {mesh: furWagonMesh, box: [[0, 0, .75, 1.3, .7, 1.15]], top: .78, hide: [0, 0, 0, 'prone', .45], hp: 3, mv: 0, wl: MAT.BOARD},
  pew:      {mesh: furPewMesh, box: [[0, -.05, 1.38, .27, 0, .48], [0, -.21, 1.38, .04, .48, 1.08]], hide: [0, .5, PI, 'prone', .55], hp: 2, mv: 0, seat: [0, .47, .05, 0], wl: MAT.STAIN},
  altar:    {mesh: furAltarMesh, box: [[0, 0, .98, .46, 0, 1.05]], top: 1.05, hp: 0, mv: 0, see: 1},
  lectern:  {mesh: furLecternMesh, box: [[0, 0, .25, .25, 0, 1.2]], hp: 1, mv: 1, wl: MAT.STAIN},
  confess:  {mesh: furConfessMesh, box: [[0, 0, .6, .6, 0, 2.3]], hide: [0, -.12, 0, 'stand', .95], hp: 3, mv: 0, see: 1, wl: MAT.STAIN, cab: 1},
  desk:     {mesh: furDeskMesh, box: [[0, 0, .76, .39, 0, .8]], top: .8, hide: [0, .1, 0, 'prone', .6], hp: 2, mv: 2, wl: MAT.STAIN},
  couch:    {mesh: furCouchMesh, box: [[0, 0, .9, .42, 0, .62]], top: .62, hp: 2, mv: 2, seat: [0, .52, .05, 0], wl: MAT.CLOTH},
  counter:  {mesh: furCounterMesh, box: [[0, 0, .93, .32, 0, .94]], top: .94, hp: 0, mv: 0, see: 1},
  rubble:   {mesh: furRubbleMesh, box: [[0, 0, .8, .65, 0, .45]], top: .45, hp: 0, mv: 0},
  beam:     {mesh: furBeamMesh, box: [[0, 0, .2, 1.9, 0, .7]], hp: 0, mv: 0},
};
function buildFurMeshes() {
  for (const k in FT) {
    MS['f_' + k] = FT[k].mesh().build();
    if (FT[k].hp) { const b = FT[k].box[0]; MS['fx_' + k] = furWreckMesh(k.length * 7 + 3, [b[2], b[3]], FT[k].wl || L.PLANK).build() }
  }
}

/* --- placing, from a building's plan --- */
function furPlace(B) {
  const out = [];
  for (const q of B.P.furn) {
    let [k, u, w, yaw, alt] = q;
    if (k == 'table' && hsh(B.id, out.length, 160) < .4) k = 'tablec';            /* some tables wear a cloth down to the floor */
    if (k == 'hay' && alt) continue;                                               /* (stacked bales are drawn on the stack) */
    const [x, z] = bW(B, u, w), a = B.yaw + yaw;
    out.push({id: out.length, k, T: FT[k], B, x, z, y: B.y, yaw: a, c: cos(a), s: sin(a), hp: FT[k].hp, br: 0, x0: x, z0: z, yaw0: a});
  }
  return out;
}
const fL = (f, x, z) => { const X = x - f.x, Z = z - f.z; return [X * f.c - Z * f.s, X * f.s + Z * f.c] };
const fW = (f, u, w) => [f.x + u * f.c + w * f.s, f.z - u * f.s + w * f.c];
/* boxes of a piece as it stands (a smashed one is a low heap) */
const furBoxes = f => f.br ? [[0, 0, f.T.box[0][2] * .8, f.T.box[0][3] * .8, 0, .18]] : f.T.box;
function furCollide(B, p, rad, y, H) {
  let hit = 0;
  /* the creature climbing in from the ground below a raised floor (a trailer on blocks) steps up as it comes: what it can
     step over is judged from the floor, or a low bed under a torn hole holds it outside for ever */
  if (rad > .6) y = max(y, -.05);
  for (const f of B.fur) {
    if (abs(p[0] - f.x) > 2.6 + rad || abs(p[2] - f.z) > 2.6 + rad) continue;
    let [u, w] = fL(f, p[0], p[2]), ch = 0;
    const fy = f.y - B.y;
    for (const b of furBoxes(f)) {
      const top = fy + b[5], bot = fy + b[4];
      if (y > top - .4 || y + (rad > .6 ? .9 : .4) > top || y + H < bot + .05) continue;          /* on top of it, low enough to step over, or (a raised slab) under it */
      if (bot > y + .55 && rad < .6) continue;                   /* a person ducks under a table top (the legs still stop them) */
      const a = u - b[0], c = w - b[1], r = min(rad, .5), px = b[2] + r - abs(a), pz = b[3] + r - abs(c);
      if (px > 0 && pz > 0) { if (px < pz) u += (a < 0 ? -1 : 1) * px; else w += (c < 0 ? -1 : 1) * pz; ch = 1 }
    }
    if (ch) { const q = fW(f, u, w); p[0] = q[0]; p[2] = q[1]; hit = 1 }
  }
  return hit;
}
function furSurf(B, x, z, y, h) {
  for (const f of B.fur) {
    if (abs(x - f.x) > 2.6 || abs(z - f.z) > 2.6) continue;
    const [u, w] = fL(f, x, z);
    for (const b of furBoxes(f)) {
      if (!f.br && !f.T.top) continue;
      const t = f.y + (f.br ? .18 : f.T.top);
      if (abs(u - b[0]) < b[2] && abs(w - b[1]) < b[3] && y > t - .55 && t > h) h = t;
    }
  }
  return h;
}
function furHit(B, p, rad) {
  for (const f of B.fur) {
    if (abs(p[0] - f.x) > 2.6 + rad || abs(p[2] - f.z) > 2.6 + rad) continue;
    const [u, w] = fL(f, p[0], p[2]), y = p[1] - f.y;
    for (const b of furBoxes(f)) if (abs(u - b[0]) < b[2] + rad && abs(w - b[1]) < b[3] + rad && y > b[4] - rad && y < b[5] + rad) return true;
  }
  return false;
}
/* the first big piece on the line a-b (only pieces that hide what is behind them: wardrobes, beds with their
   blankets, shelves, pews' backs). Slab test in each piece's frame. */
function furRay(B, a, b) {
  let best = null;
  for (const f of B.fur) {
    if (!f.T.see || f.br) continue;
    const [ua, wa] = fL(f, a[0], a[2]), [ub, wb] = fL(f, b[0], b[2]), ya = a[1] - f.y, yb = b[1] - f.y;
    for (const bx of f.T.box) {
      let t0 = 0, t1 = 1, ok = true;
      for (const [p0, p1, lo, hi] of [[ua, ub, bx[0] - bx[2], bx[0] + bx[2]], [wa, wb, bx[1] - bx[3], bx[1] + bx[3]], [ya, yb, bx[4], bx[5]]]) {
        const d = p1 - p0;
        if (abs(d) < 1e-9) { if (p0 < lo || p0 > hi) { ok = false; break } continue }
        let s0 = (lo - p0) / d, s1 = (hi - p0) / d; if (s0 > s1) [s0, s1] = [s1, s0];
        t0 = max(t0, s0); t1 = min(t1, s1); if (t0 > t1) { ok = false; break }
      }
      /* the far end inside the piece (someone hiding in it) counts as hidden; the near end inside (looking out) does not */
      if (ok && t1 > .001 && t0 < .999 && t0 > .0005 && (best == null || t0 < best)) best = t0;
      else if (ok && t1 >= .999 && t0 <= .999 && t0 > .0005 && (best == null || t0 < best)) best = t0;
    }
  }
  return best;
}
/* hiding places of a building that are still whole: [piece, world position, facing, pose, cover] */
function furHides(B) {
  const out = [];
  for (const f of B.fur) {
    const h = f.T.hide; if (!h || f.br) continue;
    const [x, z] = fW(f, h[0], h[1]);
    out.push({f, B, p: [x, f.y + .02, z], yaw: f.yaw + h[2], pose: h[3], cov: h[4], k: f.k});
  }
  return out;
}
/* what moved or broke, for joiners: [[id, x, z, yaw, broken]] of pieces not where they started */
function furState(B) { const a = B.fur.filter(f => f.br || f.x != f.x0 || f.z != f.z0).map(f => [f.id, +f.x.toFixed(2), +f.z.toFixed(2), +f.yaw.toFixed(3), f.br]); return a.length ? a : 0 }
function furApply(B, L) { for (const [id, x, z, yaw, br] of L) { const f = B.fur[id]; if (!f) continue; furMoveTo(f, x, z, yaw); if (br && !f.br) furBreak(f, null, 1) } }
function furMoveTo(f, x, z, yaw = f.yaw) { f.x = x; f.z = z; f.yaw = yaw; f.c = cos(yaw); f.s = sin(yaw); f.y = f.B.y }
