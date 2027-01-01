/* ===== What you wear and what it does (docs/work/gear.md, owner messages 83-84) =====
   The base outfit is a shirt and trousers. Everything else is optional: an outer layer (poncho, ghillie suit,
   jackets, a thermal cloak, a hi-vis vest), a hat, something on the face, a scarf and shoes. Every piece changes
   real numbers, read by the simulation, the AI's senses and the creature's heat sight. No card says what a piece does:
   the character screen shows it in your stats (owner message 108):
   - see: how easy you are to make out by eye (people, the AI, the creature's normal sight): 1 is a plain shirt,
     lower is harder to see (ghillie best, dark colours good), higher is easier (hi-vis, bright colours, pale skin);
   - heat: how bright you are in the creature's heat sight and to its AI, per body part [head, torso, limbs];
   - spd, noise, foot: run speed, how far you are heard, sure-footedness;
   - claw: the share of a claw's blow the cloth takes; feet: how much of thorns and sharp rock the soles keep out; hand:
     how quick and sure the hands are in these gloves (39h-wear-guard);
   - head: the chance a killing bite to the head is turned aside (biteGuard); lens: how much light dark lenses let in.
   wearOf(ap) gives the totals (cached by look); heatOf(e) is what 35-heat and 53-sense read. */

/* outer-layer colours (rain poncho, rain shell, wool coat) */
const OUTC = [[.050, .056, .028], [.022, .045, .026], [.066, .042, .024], [.011, .011, .013], [.014, .021, .048], [.065, .066, .066], [.20, .15, .095], [.32, .03, .025], [.62, .14, .012]];
const OUTCN = ['Olive', 'Forest green', 'Brown', 'Black', 'Navy', 'Grey', 'Tan', 'Red', 'Blaze orange'];
/* per piece, in the order of APN: see (shape and pattern; col: its colour also counts), heat [head, torso, limbs],
   spd and foot multipliers, noise added, head protection. "a bit of both" pieces are never the best at either */
const WEAR = {
  ol: [
    {see: 1, heat: [1, 1, 1]},
    {see: .84, col: 1, heat: [1, .82, .9], spd: .985, noise: .14, claw: .02, cover: 1},
    {see: .5, heat: [.86, .78, .8], spd: .93, noise: .07, claw: .05, cover: 2},
    {see: .74, heat: [1, .7, .84], spd: .99, noise: .03, claw: .06, cover: 1},
    {see: 1, col: 1, heat: [1, .9, .95], spd: 1, noise: .08, claw: .03, cover: 1},
    {see: .97, col: 1, heat: [1, .55, .72], spd: .965, noise: -.02, claw: .12, cover: 1},/* wool is a quiet cloth */
    {see: .9, heat: [.78, .26, .56], spd: .955, noise: .22, claw: .03, cover: 1},
    {see: 1.45, heat: [1, .97, 1], claw: .04, cover: 1},
    /* Giant coat: the warmest thing to wear, and it traps a little of your heat in (never as well as the thermal cloak) */
    {see: .96, col: 1, heat: [1, .82, .9], spd: .95, noise: .05, claw: .15, cover: 1},
  ],
  /* None, Beanie, Cap, Hood, Wide brim, Trapper hat, Hard hat, Bucket hat, Cap backwards */
  hat: [
    {},
    {heat: .85},
    {heat: .94, see: .99},
    {heat: .8, see: .96},
    {heat: .9, see: .95},
    {heat: .72},
    {heat: .95, see: 1.1, head: .3},
    {heat: .9, see: .97},
    {heat: .94},
  ],
  /* Bare, Bandana, Hockey mask, Gas mask, Balaclava, Glasses, Sunglasses, Goggles, Bandana and shades, Sack */
  f: [
    {},
    {heat: .88, hide: .5},
    {heat: .85, hide: .8, see: 1.06, head: .22, claw: .02},/* Hockey mask: a shell over the face, a little more protection */
    {heat: .7, hide: .8, head: .05, stam: 1.1, breath: .85},/* Gas mask: clean air through its filter, a little more wind */
    {heat: .6, hide: .9},
    {},
    {lens: .93},
    {heat: .95, hide: .2},
    {heat: .86, hide: .6, lens: .93},
    {heat: .7, hide: 1, see: .97},
  ],
  /* Work boots, Trail runners, Hiking boots, Barefoot. feet: how much the sole keeps out (thorns, sharp rock, a hard landing) */
  sh: [
    {feet: .9, claw: .03},
    {feet: .6, spd: 1.035, foot: .95, noise: -.05},
    {feet: 1, claw: .03, spd: .985, foot: 1.08, noise: .02},
    {feet: 0, foot: 1.14, noise: -.13, limb: 1.05},
  ],
  /* Bare hands, Work gloves, Wool gloves, Fingerless gloves. hand: how quick and sure the hands stay in them */
  gl: [
    {},
    {claw: .07, hand: .85, limb: .95},
    {claw: .02, hand: .88, limb: .88},
    {claw: .03, hand: .95, limb: .97},
  ],
  sc: [
    {},
    {heat: .94},
  ],
};
const lumOf = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
/* how a colour reads at night: dark and dull melts in, pale or saturated stands out */
function colSee(c) { const l = lumOf(c), s = max(...c) - min(...c); return clamp(.8 + l * 2.1 + s * .6, .8, 1.5) }
const wearKey = a => [a.ol, a.oc, a.hat, a.f, a.sc, a.sh, a.gl, a.sk, a.c1, a.top, a.pc, a.tc, a.bc].join();
const WEARC = new Map();
function wearOf(a) {
  a = a || AP0;
  const k = wearKey(a); let w = WEARC.get(k); if (w) return w;
  const L = WEAR.ol[a.ol | 0] || WEAR.ol[0], H = WEAR.hat[a.hat | 0] || {}, F = WEAR.f[a.f | 0] || {}, S = WEAR.sh[a.sh | 0] || {}, C = WEAR.sc[a.sc ? 1 : 0], V = WEAR.gl[a.gl | 0] || {};
  /* the eye: torso (the outer layer if any, else the shirt), legs (trousers; the ghillie covers them), head */
  const shirt = (a.top == 3 ? .82 : 1) * clamp(.84 + lumOf(CLOTH[a.c1] || CLOTH[0]) * 1.4, .84, 1.2);
  const torso = L.cover ? L.see * (L.col ? colSee(OUTC[a.oc | 0] || OUTC[0]) : 1) : shirt;
  const legs = L.cover == 2 ? L.see : clamp(.86 + lumOf(TROU[a.pc] || TROU[0]) * 1.6, .86, 1.12);
  /* skin a little: pale skin catches the light, dark skin less, as much as shows (hands always) */
  const sk = lumOf(SKINC[a.sk] || SKINC[1]), bare = .35 + .65 * (1 - (F.hide || 0)) * (a.hat == 3 || L.cover == 2 && !a.hat ? .7 : 1);
  const skin = 1 + (sk - .17) * .55 * bare;
  const head = (H.see || 1) * (F.see || 1) * skin * (a.hat && a.hat != 3 ? clamp(.9 + lumOf(CLOTH[a.tc] || CLOTH[0]) * 1.2, .9, 1.15) : 1);
  const see = (.52 * torso + .3 * legs + .18 * head) * (L.cover == 2 ? .92 : 1) * (a.sc ? clamp(.97 + lumOf(CLOTH[a.bc] || CLOTH[0]) * .6, .97, 1.08) : 1);
  /* heat: [head, torso, limbs] */
  const hh = (L.heat[0]) * (H.heat || 1) * (F.heat || 1) * (C.heat || 1), ht = L.heat[1] * (a.sc ? .98 : 1), hl = L.heat[2] * (S.limb || 1) * (V.limb || 1);
  w = {
    see, heat: [hh, ht, hl], heatAll: .25 * hh + .5 * ht + .25 * hl,
    spd: (L.spd || 1) * (S.spd || 1), foot: S.foot || 1, noise: (L.noise || 0) + (S.noise || 0),
    head: (H.head || 0) + (F.head || 0), lens: F.lens || 1,
    claw: [L, H, F, S, V].reduce((s, x) => s + (x.claw || 0), 0), feet: S.feet || 0, hand: V.hand || 1,
    /* the gas mask: a little more wind (stamina) and slower to tire while running (breath < 1, see breathOf) */
    stam: F.stam || 1, breath: F.breath || 1,
  };
  if (WEARC.size > 300) WEARC.clear();
  WEARC.set(k, w); return w;
}
/* the chance the creature's killing bite is turned aside (46c scarfSave): a scarf catches the teeth at the head and at
   the neck; at the head (kv 0) a helmet, a hard hat or a mask can turn them too */
const HELM_GUARD = .6;
/* the chance, once a night, that the teeth catch in a scarf at the head or the throat (46c MC.scarf) */
const SCARF_SAVE = .09;
const biteGuard = (ap, helm, kv) => max(ap && ap.sc ? MC.scarf : 0, kv == 0 ? min(.6, wearOf(ap).head + (helm ? HELM_GUARD : 0)) : 0);
/* the creature's heat sight reads this (35-heat heatVec): [head, torso, limbs]; mud and cold water hide heat for a while */
function heatOf(e) {
  /* a big body gives off more, a small one less (39-stats BODY_K heat): the same number the character screen shows */
  const h = wearOf(apOn(e)).heat, wet = clamp(e.wet || e.mud || 0, 0, 1), k = (1 - .3 * wet) * bodyMul(e.ap).heat;
  return [h[0] * k, h[1] * k, h[2] * k];
}
/* one number for the AI's heat sense (53-sense): how bright this person is overall */
const heatAllOf = e => { const h = heatOf(e); return .25 * h[0] + .5 * h[1] + .25 * h[2] };
/* how easy this person is to make out by eye: what they wear, their skin, and how big a target they are (53-sense senseCloth) */
const seeOf = e => e.mon || !e.ap ? 1 : wearOf(apOn(e)).see * bodyMul(e.ap).seen;

/* ---------- the start kit ----------
   What they picked, as far as the game lets them bring it (39e-wear-rules wornAp: anything, no guns, or nothing). Guns
   start EMPTY: ammo is found in the woods. What lies out there ("Things to find") is another matter and takes nothing
   away from anybody. It goes where it is carried (39m-slots): the main weapon in the hands, on the belt one thing for when
   they are hurt (so) and one to pull out (bo), nothing on the back */
function giveStartKit(e, opt) {
  const o = opt || (G.setup && G.setup.opt) || {}, A = e.ap = wornAp(e.ap, o), rule = startRule(o), k = START_KIT[A.st | 0] || 'torch';
  /* guns start empty except when the host says Start their guns full (opt.gunfull; on by default in Hunt, can be turned off) */
  const fullGun = !!o.gunfull;
  const id = 40000 + e.id * 4;
  e.lt = null; e.tool = null; e.nvg = null; e.helm = null; e.amr = null; e.pk = {med: 0, rv: 0, sg: 0, tq: 0, fkit: 0}; e.rl = 0; e.back = e.wt = null; e.hip = [];
  if (k == 'torch') e.lt = {id, k: 'torch', fuel: TORCH_T, lit: opt && opt.lit === 0 ? 0 : 1};   // (burning in both seasons: owner messages 64, 137)
  else if (k == 'flashlight') e.lt = {id, k: 'flash', fuel: FLASH_T, lit: 1};
  else if (k != 'none' && k != 'decoy') e.tool = {id: id + 1, k, ...(GUNS[k] ? {ammo: fullGun ? GUNS[k].cap : 0} : {})};
  headPicks(A).forEach((hk, i) => e[HEADK[hk]] = {id: id + 2 + i, k: hk, ...(HEADK[hk] == 'nvg' ? {up: 1} : {})});
  const so = BELT_KIT[A.so | 0]; if (so) e.pk[so] = so == 'fkit' ? MKF.kit : 1;
  /* some AI people carry a fire kit of their own (54d) */ if (!so && e.ai && !e.human && hsh(e.id, SEED & 1023, 61) < .2) e.pk.fkit = MKF.kit;
  flareKit(e, o);   // 54c
  /* one basic thing for everybody, when the host says so (39e startRule) */
  if (rule == START_TORCH) e.lt = {id, k: 'torch', fuel: TORCH_T, lit: 1};
  else if (rule == START_FLASH) e.lt = {id, k: 'flash', fuel: FLASH_T, lit: 1};
  else if (rule == START_FLARE) { e.pk.fg = FLG.n; e.fh = {id: id + 1, k: 'flaregun'}; }
  if (A.bo == 3 || k == 'decoy') e.hip.push({id: 46000 + e.id, k: 'decoy'});
  if (A.bo == 4) e.hip.push({id: 46100 + e.id, k: 'map'});
  refreshHold(e);
}
/* what is on the belt, in a pouch or clipped on, by APN.so */
const BELT_KIT = [null, 'tq', 'med', 'fkit', 'walkie'];
/* sim item kinds by their CARRY name */
const CARRY_TO = {flashlight: 'flash'};
/* guns: how many they hold, how long between two shots (s), and what their ammo is called (ammo is found in the woods, below) */
const GUNS = {revolver: {cap: 6, cd: .75, one: 'round', many: 'rounds'}, shotgun: {cap: 2, cd: 1.1, one: 'shell', many: 'shells'}, rifle: {cap: 5, cd: .95, one: 'round', many: 'rounds'}};
const LONGG = {shotgun: 1, rifle: 1};   // held and aimed from the shoulder

/* ---------- things found in the woods (owner: "ammo for every gun found in the world", "medical kits that treat but
   never refill life", "a heat decoy") ----------
   Ammunition (rounds for the revolver, shells for the shotgun) only ever refills a gun you have, in your hands or on
   your back; nobody carries spare bullets (owner message 192). First-aid kits go into the pouches on your belt (e.pk,
   drawn on the body), never into your hands. A first-aid kit treats every wound (bleeding stops), but life only comes
   back with rest (43-health). The heat decoy is carried in a hand like a torch and set up with some
   work: 39i-decoy. */
const AMMO_FOR = {rounds: 'revolver', shells: 'shotgun', rrounds: 'rifle'}, PK_OF = {revolver: 'rv', shotgun: 'sg', rifle: 'rf', rounds: 'rv', shells: 'sg', rrounds: 'rf'};
const PK_MAX = {med: 2, rv: 6, sg: 2, tq: 2};
const AMMO_N = {rounds: [0, 3, 6, 12], shells: [0, 2, 4, 8], rrounds: [0, 3, 5, 10]};   // a box, by the host's Ammunition setting
const pkOf = e => e.pk || (e.pk = {med: 0, rv: 0, sg: 0, tq: 0});
/* (39c amounts: None is none at all, also in the guns that lie about; otherwise a box is a normal one) */
const ammoOf = o => amtOn(o) ? amtLv(o, 'na') ? 2 : 0 : clamp((o && o.ammo) ?? 2, 0, 3);
/* the gun of yours that takes these, wherever you carry it */
const gunFor = (e, gun) => { const w = whereIs(e, gun); return w == null ? null : atPlace(e, w) };
/* what still fits in the gun: nothing without the gun, never more than it holds */
function ammoRoom(e, k) { const gun = k == 'rv' ? 'revolver' : k == 'rf' ? 'rifle' : 'shotgun', g = gunFor(e, gun); return g ? max(0, GUNS[gun].cap - (g.ammo | 0)) : 0 }
/* nothing more of it fits (the take is not offered) */
function beltFull(e, it) { if (it.k == 'fshell' || it.k == 'flare') return flareFull(e, it); if (it.k == 'med') return pkOf(e).med >= PK_MAX.med; if (it.k == 'fkit') return kitFull(e); return !!AMMO_FOR[it.k] && ammoRoom(e, PK_OF[it.k]) <= 0 }
function beltTake(e, it) {
  const p = pkOf(e); if (it.k == 'fshell' || it.k == 'flare') return flareTakes(e, it);
  if (it.k == 'fkit') return kitTakes(e, it);
  if (it.k == 'med') { p.med = min(PK_MAX.med, p.med + 1); return true }
  if (AMMO_FOR[it.k]) {/* straight into the gun; what does not fit stays where it lies */
    const k = PK_OF[it.k], n = it.n ?? AMMO_N[it.k][2], t = min(n, ammoRoom(e, k)), g = gunFor(e, AMMO_FOR[it.k]);
    if (g) g.ammo = (g.ammo | 0) + t;
    if (t) emit('snd', {n: 'load', p: e.pos, id: e.id});
    if (n > t) { it.n = n - t; G.items.push(it); G.dirty.set(it.id, it) } return true;
  }
  return false;
}
const medN = e => e.pk ? e.pk.med | 0 : 0;
/* what the take prompt says for these */
const takeTxt = it => flareTxt(it) || (AMMO_FOR[it.k] ? 'Load the ' + AMMO_FOR[it.k]
  : it.k == 'med' ? 'Pick up first-aid kit' : it.k == 'fkit' ? 'Pick up fire kit' : it.k == 'walkie' ? 'Pick up walkie-talkie' : it.k == 'decoy' ? 'Pick up heat decoy' + (it.on != null ? decoyHeat(it) > .2 ? ' (warm)' : ' (cold)' : '') : null);
/* the woods' extra things: ammunition, first-aid kits and decoys (after applyOpts in loadWorld), by the host's options */
function gearItems(o) {
  o = o || {}; const a = ammoOf(o), its = o.items || {}, gunsOff = o.guns === false;
  /* found guns hold what the Ammunition setting says: a revolver found in the woods is full (6) from Normal up (owner
     message 83: "revolvers start with 6 bullets instead of 3"; 20-world), half with Scarce, empty with None */
  for (const i of ITEMS) if (GUNS[i.k]) i.ammo = min(GUNS[i.k].cap, i.k == 'revolver' ? [0, 3, 6, 6][a] : i.k == 'rifle' ? [0, 3, 5, 5][a] : [0, 1, 2, 2][a]);
  let id = 30000;
  const put = (r, k, x, z, y, ex) => { if (its[k] === false) return; const c = cos(r.yaw), s = sin(r.yaw); ITEMS.push({id: id++, k, p: [r.x + x * c + z * s, r.h + y, r.z - x * s + z * c], yaw: hsh(id, 3, 5) * TAU, ...ex}) };
  const box = (r, k, x, z, y) => { if (a > 0 && !gunsOff) put(r, k, x, z, y, {n: AMMO_N[k][a]}) };
  const ch = [0, .45, .7, .95][a];
  for (const r of REGL) {
    if (!r.S) continue; const q = k => hsh(r.i, r.j, 140 + k), inner = max(abs(r.i), abs(r.j)) == 1;
    if (r.t == 'barn') { if (inner || q(1) < ch) box(r, 'shells', 3.1, -3.45, .52); if (q(2) < ch * .7) box(r, 'rounds', 2.65, -4.2, .52); if (q(6) < ch * .6) box(r, 'rrounds', 3.3, -4.0, .52); if (q(3) < .45) put(r, 'med', 2.6, -3.0, .52); if (q(4) < .3) put(r, 'decoy', 3.15, -4.15, .52) }
    if (r.t == 'wreck') { if (q(1) < ch) box(r, 'rounds', -.2, -.25, .76); if (q(2) < .35) put(r, 'med', .1, -.5, .76) }
    if (r.t == 'camp') { if (inner || q(1) < ch * .8) box(r, 'rounds', .6, .7, .08); if (q(2) < ch * .5) box(r, 'shells', -.7, .9, .08); if (q(6) < ch * .35) box(r, 'rrounds', -.3, 1.1, .08); if (q(3) < .4) put(r, 'med', -.6, .2, .08); if (q(4) < .35) put(r, 'decoy', 2.3, 1.5, .08) }
    if (r.t == 'cabin') { if (q(1) < ch) box(r, 'shells', -1.75, -1.15, .79); if (q(2) < ch * .6) box(r, 'rounds', -1.85, -.45, .79); if (q(6) < ch * .6) box(r, 'rrounds', -1.6, -.75, .79); if (q(3) < .6) put(r, 'med', 1.75, -1.95, .58); if (q(4) < .25) put(r, 'decoy', -1.55, -1.75, .79) }
  }
  /* one pair of heat vision goggles in the whole woods, a good walk out, never where the night vision goggles are (20-world) */
  const far = REGL.filter(r => r.S && r.t != 'lamp' && hypot(r.x, r.z) > 200 && hypot(r.x, r.z) < 640).sort((p, q) => hsh(p.i, p.j, 90) - hsh(q.i, q.j, 90));
  const r = far[far.length > 2 ? 1 + floor(hsh(far.length, SEED & 1023, 91) * (far.length - 1)) : 1];
  if (r) r.t == 'barn' ? put(r, 'thg', 2.7, -3.6, .54) : r.t == 'wreck' ? put(r, 'thg', -.05, -1.0, .78) : r.t == 'cabin' ? put(r, 'thg', 1.8, -1.2, .6) : put(r, 'thg', .9, -.7, .08);
  /* and what lies in the old crates (40b) */
  gunInCrate(o, (k, p, ex) => { if (its[k] !== false) ITEMS.push({id: id++, k, p, yaw: hsh(id, 3, 5) * TAU, ...ex}) });
}

/* ---------- how the new things look (meshes; built with the other item meshes in 30-render) ---------- */
function gearMeshes() {
  const fl_ = flareMeshes();
  const M = () => new Mesh();
  /* revolver rounds: a small carton, a dark band round it */
  const r = M(); box(r, [0, .016, 0], [.038, .016, .026], I3, 29); box(r, [0, .016, 0], [.039, .006, .027], I3, 21);
  /* shotgun shells: a bigger carton with a pale label and a row of brass ends showing at the open top */
  const sh = M(); box(sh, [0, .024, 0], [.052, .024, .034], I3, 30); box(sh, [0, .03, .0345], [.04, .01, .001], I3, 29);
  for (let i = 0; i < 4; i++) sh.tube([[-.03 + i * .02, .046, -.012], [-.03 + i * .02, .052, -.012]], [.0085, .0085], 8, 26, {cap: 26});
  /* first-aid kit: a red tin with a lid, a white cross on top and on both long sides (it hangs on edge at a belt), two
     clasps and a handle */
  const md = M(), RED = 47; box(md, [0, .0215, 0], [.085, .0215, .055], I3, RED); box(md, [0, .0445, 0], [.083, .0025, .053], I3, 21); box(md, [0, .0575, 0], [.086, .0115, .056], I3, RED);
  box(md, [0, .0695, 0], [.012, .001, .034], I3, 29); box(md, [0, .0695, 0], [.034, .001, .012], I3, 29);
  for (const z of [-1, 1]) { box(md, [0, .034, z * .0562], [.0085, .025, .001], I3, 29); box(md, [0, .034, z * .0562], [.025, .0085, .001], I3, 29); for (const x of [-.06, .06]) box(md, [x, .046, z * .0565], [.007, .01, .002], I3, 20) }
  md.tube([[-.03, .069, 0], [-.025, .084, 0], [.025, .084, 0], [.03, .069, 0]], [.0055, .0055, .0055, .0055], 8, 21);
  /* a tourniquet as it is carried: the strap folded back and forth into a flat bundle, its rod along it and the buckle
     round the middle (lying about it is a loose ring, 02-meshes tqMesh) */
  const tq = M(); for (let i = 0; i < 4; i++) { const y = -.0105 + i * .007; tq.tube([[0, y, -.058 + (i & 1) * .004], [0, y + .001, 0], [0, y, .058 - (i & 1) * .004]], [.0165, .0172, .0165], 8, 24, {cap: 24, ur: 1, flare: (t, a) => .22 + .78 * abs(cos(a))}) }
  tq.tube([[0, .0165, -.045], [0, .0165, .045]], [.0052, .0052], 8, 20, {cap: 20}); box(tq, [0, .001, 0], [.0185, .0165, .011], I3, 21);
  return {tqr: tq.build(), rounds: r.build(), shells: sh.build(), rrounds: rifleRounds().build(), med: md.build(), ...decoyMeshes(), ...fl_, ...madeFireMeshes(), ...doingMeshes(), walkie: walkieMesh()};
}

/* what you carry out of sight, small in a corner while playing. Not what is in your hands, and never how many bullets
   are left: you have to remember that yourself (owner message 191) */
let kitrS = null;
function gearHud(me, al) {
  let t = '';
  if (al && me && !me.mon && tells('kitw')) {
    t = carryList(me).filter(q => q[0] != 'Hands').map(([w, L]) => w + ': ' + L.map(([k, n]) => NAMES[k] + (n > 1 ? ' (' + n + ')' : '')).join(', ')).join('   ');   // (86d)
    if (mapHeld(me) && G.mapSay !== me.tool.id) { G.mapSay = me.tool.id; say((TOUCH ? 'The Use button' : bindLbl('use')) + ' opens the map and folds it again', 4) }   // (once: how it works)
  }
  if (t === kitrS) return; kitrS = t;
  let d = $('kitr'); if (!d) { d = el('div'); d.id = 'kitr'; d.setAttribute('aria-live', 'polite'); $('hud').append(d) }
  d.textContent = t; d.hidden = !t;
}

/* the tourniquets on the belt */
const pkTq = e => e.pk ? e.pk.tq | 0 : 0;
