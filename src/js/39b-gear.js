/* ===== What you wear and what it does (docs/work/gear.md, owner messages 83-84) =====
   The base outfit is a shirt and trousers. Everything else is optional: an outer layer (poncho, ghillie suit,
   jackets, a thermal cloak, a hi-vis vest), a hat, something on the face, a scarf and shoes. Every piece changes
   real numbers, read by the simulation, the AI's senses and the creature's heat sight, and shown in plain words
   in the character screen:
   - see: how easy you are to make out by eye (people, the AI, the creature's normal sight): 1 is a plain shirt,
     lower is harder to see (ghillie best, dark colours good), higher is easier (hi-vis, bright colours, pale skin);
   - heat: how bright you are in the creature's heat sight and to its AI, per body part [head, torso, limbs];
   - spd, noise, foot: run speed, how far you are heard, sure-footedness;
   - head, neck: the chance a killing bite at the head or the throat is turned aside (46c scarfSave rolls exactly
     these: biteGuard; the Protection stat and the character screen show the same numbers).
   wearOf(ap) gives the totals (cached by look); heatOf(e) is what 35-heat and 53-sense read. */

/* outer-layer colours (rain poncho, rain shell, wool coat) */
const OUTC = [[.050, .056, .028], [.022, .045, .026], [.066, .042, .024], [.011, .011, .013], [.014, .021, .048], [.065, .066, .066], [.20, .15, .095], [.32, .03, .025], [.62, .14, .012]];
const OUTCN = ['Olive', 'Forest green', 'Brown', 'Black', 'Navy', 'Grey', 'Tan', 'Red', 'Blaze orange'];
/* per piece: name, a line about it, see (shape and pattern; col: its colour also counts), heat [head, torso, limbs],
   spd and foot multipliers, noise added, head/neck protection. "a bit of both" pieces are never the best at either */
/* the chance, once a night, that the teeth catch in a scarf at the head or the throat and you get away (46c MC.scarf) */
const SCARF_SAVE = .09;
/* a helmet on your head (the item, e.helm): the chance it turns a killing bite at the head; it flies off when it does */
const HELM_SAVE = .6;
const WEAR = {
  ol: [
    {txt: 'Just your shirt.', see: 1, heat: [1, 1, 1]},
    {txt: 'A loose waterproof cape: it breaks up your outline, and dark colours hide you. It rustles.', see: .84, col: 1, heat: [1, .82, .9], spd: .985, noise: .14, cover: 1},
    {txt: 'Shaggy strips in forest colours: the best way not to be seen. Heavy and slow; it hides only a little heat.', see: .5, heat: [.86, .78, .8], spd: .93, noise: .07, cover: 2},
    {txt: 'Camouflage with a quilted lining: a bit of both, the best at neither.', see: .74, heat: [1, .7, .84], spd: .99, noise: .03, cover: 1},
    {txt: 'Light and quick to move in. It swishes, and does little for your heat.', see: 1, col: 1, heat: [1, .9, .95], spd: 1, noise: .08, cover: 1},
    {txt: 'Thick wool keeps your heat in. Heavy, but quiet.', see: .97, col: 1, heat: [1, .55, .72], spd: .965, cover: 1},
    {txt: 'Foil-lined: your heat all but vanishes from the creature\'s heat sight. It crinkles loudly and slows you.', see: .9, heat: [.78, .26, .56], spd: .955, noise: .22, cover: 1},
    {txt: 'Reflective stripes. Everyone sees you, the creature too.', see: 1.45, heat: [1, .97, 1], cover: 1},
  ],
  /* None, Beanie, Cap, Hood, Wide brim, Trapper hat, Hard hat, Bucket hat, Cap backwards */
  hat: [
    {txt: 'Nothing on your head.'},
    {txt: 'Keeps some heat in.', heat: .85},
    {txt: 'Shades your eyes a little.', heat: .94, see: .99},
    {txt: 'Keeps heat in and shades your face.', heat: .8, see: .96},
    {txt: 'Its brim shades your face.', heat: .9, see: .95},
    {txt: 'Fur-lined: your head stays warm and hidden from heat sight.', heat: .72},
    {txt: 'Bright, but it can turn a blow to the head.', heat: .95, see: 1.1, head: .3},
    {txt: 'A soft brim that shades your face.', heat: .9, see: .97},
    {txt: 'Shades your neck.', heat: .94},
  ],
  /* Bare, Bandana, Hockey mask, Gas mask, Balaclava, Glasses, Sunglasses, Goggles, Bandana and shades, Sack */
  f: [
    {txt: 'Your face shows: warm, and pale skin catches light.'},
    {txt: 'Covers your nose and mouth.', heat: .88, hide: .5},
    {txt: 'A white shell: it can take a hit, but it shows.', heat: .85, hide: .8, see: 1.06, head: .12},
    {txt: 'Hides your breath and most of your face\'s heat.', heat: .7, hide: .8, head: .05},
    {txt: 'Knit over the whole face: much less heat shows.', heat: .6, hide: .9},
    {txt: 'Glasses.'},
    {txt: 'Dark lenses: you see a little less at night.'},
    {txt: 'Goggles.', heat: .95, hide: .2},
    {txt: 'Covers your nose and mouth; dark lenses.', heat: .86, hide: .6},
    {txt: 'Burlap over your head: no face shows at all.', heat: .7, hide: 1, see: .97},
  ],
  sh: [
    {txt: 'Sturdy and steady.'},
    {txt: 'Light: you run a little faster and step quieter, but slip more.', spd: 1.035, foot: .95, noise: -.05},
    {txt: 'Heavy soles: surer footing, a little slower.', spd: .985, foot: 1.08, noise: .02},
  ],
  sc: [
    {txt: 'Nothing round your neck.'},
    {txt: 'Wool round your neck: a little warmth kept in, and a ' + Math.round(SCARF_SAVE * 100) + '% chance, once a night, that a bite at your head or throat catches in it and you get away.', heat: .94, neck: SCARF_SAVE},
  ],
};
const lumOf = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
/* how a colour reads at night: dark and dull melts in, pale or saturated stands out */
function colSee(c) { const l = lumOf(c), s = max(...c) - min(...c); return clamp(.8 + l * 2.1 + s * .6, .8, 1.5) }
const wearKey = a => [a.ol, a.oc, a.hat, a.f, a.sc, a.sh, a.sk, a.c1, a.top, a.pc, a.tc, a.bc].join();
const WEARC = new Map();
function wearOf(a) {
  a = a || AP0;
  const k = wearKey(a); let w = WEARC.get(k); if (w) return w;
  const L = WEAR.ol[a.ol | 0] || WEAR.ol[0], H = WEAR.hat[a.hat | 0] || {}, F = WEAR.f[a.f | 0] || {}, S = WEAR.sh[a.sh | 0] || {}, C = WEAR.sc[a.sc ? 1 : 0];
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
  const hh = (L.heat[0]) * (H.heat || 1) * (F.heat || 1) * (C.heat || 1), ht = L.heat[1] * (a.sc ? .98 : 1), hl = L.heat[2];
  w = {
    see, heat: [hh, ht, hl], heatAll: .25 * hh + .5 * ht + .25 * hl,
    spd: (L.spd || 1) * (S.spd || 1), foot: S.foot || 1, noise: (L.noise || 0) + (S.noise || 0),
    head: min(.6, (H.head || 0) + (F.head || 0)), neck: C.neck || 0,
  };
  if (WEARC.size > 300) WEARC.clear();
  WEARC.set(k, w); return w;
}
/* the chance a killing bite is turned aside, as 46c scarfSave rolls it: at the throat only a scarf; at the head a hard
   hat, a mask, a helmet or the scarf, whichever is best (the Protection stat and the character screen show this) */
function biteGuard(a, head, helm) { const w = wearOf(a || AP0); return head ? max(w.neck, w.head, helm ? HELM_SAVE : 0) : w.neck }
/* the creature's heat sight reads this (35-heat heatVec): [head, torso, limbs]; mud and cold water hide heat for a while */
function heatOf(e) {
  const h = wearOf(e.ap).heat, wet = clamp(e.wet || e.mud || 0, 0, 1), k = 1 - .3 * wet;
  return [h[0] * k, h[1] * k, h[2] * k];
}
/* one number for the AI's heat sense (53-sense): how bright this person is overall */
const heatAllOf = e => { const h = heatOf(e); return .25 * h[0] + .5 * h[1] + .25 * h[2] };
/* how easy this person is to make out by eye, from what they wear and their skin (53-sense senseCloth) */
const seeOf = e => e.mon || !e.ap ? 1 : wearOf(e.ap).see;

/* ---------- the start kit ----------
   st: what is in your hands (START_KIT order, 39-stats); sg: head gear (NVG or a helmet); so: on your belt (a
   tourniquet) or in a pouch (a first-aid kit). Guns start EMPTY: ammo is
   found in the woods. The host's Advanced options can limit it: kit 0 anything, 1 no guns, 2 the basics only
   (a torch, nothing, a stick or a rock), 3 everyone starts with nothing but a torch. */
const KIT_RULES = ['Anything', 'No guns', 'Basics only', 'Torch only'];
function kitAllowed(st, rule) { const k = START_KIT[st] || 'none'; return rule == 3 ? k == 'torch' : rule == 2 ? ['torch', 'none', 'stick', 'rock'].includes(k) : rule == 1 ? !GUNS[k] : true }
function giveStartKit(e, opt) {
  const o = opt || (G.setup && G.setup.opt) || {}, rule = o.kit | 0, its = o.items || {};
  let st = e.ap.st | 0; if (!kitAllowed(st, rule) || its[CARRY_TO[START_KIT[st]] || START_KIT[st]] === false) st = 0;
  const k = START_KIT[st] || 'torch', id = 40000 + e.id * 4;
  e.lt = null; e.tool = null; e.nvg = null; e.helm = null; e.pk = {med: 0, rv: 0, sg: 0, tq: 0}; e.rl = 0; e.back = null;
  if (k == 'torch') e.lt = {id, k: 'torch', fuel: TORCH_T, lit: 0};
  else if (k == 'flashlight') e.lt = {id, k: 'flash', fuel: FLASH_T, lit: 1};
  else if (k != 'none') e.tool = {id: id + 1, k, ...(GUNS[k] ? {ammo: 0} : {})};
  const sg = e.ap.sg | 0, hk = sg == 1 ? 'nvg' : sg == 2 ? 'helm' : null;
  if (hk && rule < 2 && its[hk] !== false) e[hk] = {id: id + 2, k: hk};
  const so = e.ap.so | 0, sk = so == 1 ? 'tq' : so == 2 ? 'med' : null;
  if (sk && rule < 2 && its[sk] !== false) e.pk[sk] = 1;
  refreshHold(e);
}
/* sim item kinds by their CARRY name */
const CARRY_TO = {flashlight: 'flash'};
/* guns: how many they hold, and what their ammo is called (ammo is found in the woods, below) */
const GUNS = {revolver: {cap: 6, one: 'round', many: 'rounds'}, shotgun: {cap: 2, one: 'shell', many: 'shells'}};

/* ---------- things found in the woods (owner: "ammo for every gun found in the world", "medical kits that treat but
   never refill life", "a heat decoy") ----------
   Ammunition (rounds for the revolver, shells for the shotgun) and first-aid kits go into the pouches on your belt
   (e.pk, drawn on the body), never into your hands. A gun in your hands loads itself from the pouch, one at a time,
   whenever you are not aiming or shooting. A first-aid kit treats every wound (bleeding stops), but life only comes
   back with rest (43-health). The heat decoy is carried in a hand like a torch; set down (Attack, or dropped), it
   unfolds into a person-sized foil figure and warms up: to heat sight it is a person standing there, and an AI monster
   goes for it until it gets close enough to see what it is. It cools after a minute and a half. */
const AMMO_FOR = {rounds: 'revolver', shells: 'shotgun'}, PK_OF = {revolver: 'rv', shotgun: 'sg', rounds: 'rv', shells: 'sg'};
const PK_MAX = {med: 2, rv: 24, sg: 12, tq: 2};
const AMMO_N = {rounds: [0, 3, 6, 12], shells: [0, 2, 4, 8]};   // a box, by the host's Ammunition setting
const pkOf = e => e.pk || (e.pk = {med: 0, rv: 0, sg: 0, tq: 0});
const ammoOf = o => clamp((o && o.ammo) ?? 2, 0, 3);
/* nothing more of it fits (the take is not offered) */
function beltFull(e, it) { const k = it.k == 'med' ? 'med' : AMMO_FOR[it.k] ? PK_OF[it.k] : null; return !!k && pkOf(e)[k] >= PK_MAX[k] }
function beltTake(e, it) {
  const p = pkOf(e);
  if (it.k == 'med') { p.med = min(PK_MAX.med, p.med + 1); return true }
  if (AMMO_FOR[it.k]) { const k = PK_OF[it.k]; p[k] = min(PK_MAX[k], p[k] + (it.n ?? AMMO_N[it.k][2])); return true }
  return false;
}
const medN = e => e.pk ? e.pk.med | 0 : 0;
/* what the take prompt says for these */
const takeTxt = it => AMMO_FOR[it.k] ? 'Take ' + (it.n ?? 0) + ' ' + GUNS[AMMO_FOR[it.k]][(it.n ?? 0) == 1 ? 'one' : 'many'] + ' for the ' + AMMO_FOR[it.k]
  : it.k == 'med' ? 'Take first-aid kit' : it.k == 'decoy' ? 'Take heat decoy' + (it.on != null ? decoyHeat(it) > .2 ? ' (warm)' : ' (cold)' : '') : null;
/* each step, for a person: a gun in their hands loads itself from the pouch */
function gearStep(e, dt) {
  const t = e.tool, g = t && GUNS[t.k], p = e.pk;
  if (g && p && (t.ammo | 0) < g.cap && p[PK_OF[t.k]] > 0 && canUse(e) && !e.act && !e.aim && !(e.anim && e.anim.n == 'shot') && G.t - (e.shotT ?? -9) > 1) {
    e.rl = (e.rl || 0) + dt;
    if (e.rl >= (t.k == 'shotgun' ? .7 : .45)) { e.rl = 0; t.ammo = (t.ammo | 0) + 1; p[PK_OF[t.k]]--; emit('snd', {n: 'load', p: e.pos, id: e.id}) }
  } else e.rl = 0;
  /* an AI hunter with a loaded shotgun on its back and the creature about: it takes it in hand */
  const A = e.ai;
  if (A && e.back && (e.back.ammo > 0 || p && p.sg > 0) && !(t && GUNS[t.k] && t.ammo > 0) && A.threat && G.t - A.threat.t < 3 && canUse(e) && arms(e) == 2 && !e.act) slingSwap(e);
}
/* the decoy: how warm it is (0..1) from when it was set off */
const DECOY_T = 90;
function decoyHeat(it) { if (it.on == null) return 0; const a = G.t - it.on; return a < 0 ? 0 : smooth(0, 4, a) * (a < DECOY_T ? 1 : exp(-(a - DECOY_T) / 20)) * (it.cut ? .25 : 1) }
/* set it down in front of you, standing, and set it off */
function plantDecoy(e) {
  const it = e.tool; if (!it || it.k != 'decoy') return;
  e.tool = null; refreshHold(e);
  const f = [sin(e.yaw), 0, cos(e.yaw)], x = e.pos[0] + f[0] * .8, z = e.pos[2] + f[2] * .8;
  Object.assign(it, {p: [x, terrainH(x, z) + .02, z], yaw: e.yaw, fly: 0, lean: 0, q: null, stuck: 0, d: [0, 1, 0], up: 1});
  if (it.on == null) it.on = G.t;
  if (!G.items.includes(it)) G.items.push(it);
  itemDirty(it); emit('snd', {n: 'hiss', p: it.p});
}
/* the AI monster with its heat sight on: a warm decoy it can see pulls it in, as if a person stood there; close up it
   sees what it is, tears it and loses interest (a person close to it still counts as a person) */
function decoyLure(m, A, H) {
  A.fk = A.fk || new Set();
  let best = null, bd = 1e9;
  for (const it of G.items) {
    if (it.k != 'decoy' || it.fly || A.fk.has(it.id) || it.on == null) continue;
    const d = dist(it.p, m.pos);
    /* close enough to see it is no one (heat sight or not) */
    if (d < 4.5) { A.fk.add(it.id); if (it.up) { it.cut = 1; it.up = 0; itemDirty(it); emit('snd', {n: 'tear', p: it.p}) } A.tk = 0; continue }
    if (!(m.pow > 0)) continue;
    const h = decoyHeat(it); if (h < .3 || d > 62 * h || d > bd) continue;
    if (!los(add(m.pos, [0, 2.4, 0]), add(it.p, [0, 1.1, 0]))) continue;
    best = it; bd = d;
  }
  if (!best) return;
  /* whoever it was after and has not actually seen for a moment: it thinks this is them */
  for (const h of H) { const K = A.know.get(h.id); if (K && !(K.q == 2 && G.t - K.t < .5 && dist(K.p, h.pos) < 2)) { if (dist(h.pos, best.p) > 6) { K.p = [...best.p]; K.v = [0, 0, 0]; K.t = G.t; K.q = 2; K.dc = best.id } } }
}
/* the woods' extra things: ammunition, first-aid kits and decoys (after applyOpts in loadWorld), by the host's options */
function gearItems(o) {
  o = o || {}; const a = ammoOf(o), its = o.items || {}, gunsOff = o.guns === false;
  /* found guns hold what the Ammunition setting says: a revolver found in the woods is full (6) from Normal up (owner
     message 83: "revolvers start with 6 bullets instead of 3"; 20-world), half with Scarce, empty with None */
  for (const i of ITEMS) if (GUNS[i.k]) i.ammo = min(GUNS[i.k].cap, i.k == 'revolver' ? [0, 3, 6, 6][a] : [0, 1, 2, 2][a]);
  let id = 30000;
  const put = (r, k, x, z, y, ex) => { if (its[k] === false) return; const c = cos(r.yaw), s = sin(r.yaw); ITEMS.push({id: id++, k, p: [r.x + x * c + z * s, r.h + y, r.z - x * s + z * c], yaw: hsh(id, 3, 5) * TAU, ...ex}) };
  const box = (r, k, x, z, y) => { if (a > 0 && !gunsOff) put(r, k, x, z, y, {n: AMMO_N[k][a]}) };
  const ch = [0, .45, .7, .95][a];
  for (const r of REGL) {
    if (!r.S) continue; const q = k => hsh(r.i, r.j, 140 + k), inner = max(abs(r.i), abs(r.j)) == 1;
    if (r.t == 'barn') { if (inner || q(1) < ch) box(r, 'shells', 3.1, -3.45, .52); if (q(2) < ch * .7) box(r, 'rounds', 2.65, -4.2, .52); if (q(3) < .45) put(r, 'med', 2.6, -3.0, .52); if (q(4) < .3) put(r, 'decoy', 3.15, -4.15, .52) }
    if (r.t == 'wreck') { if (q(1) < ch) box(r, 'rounds', -.2, -.25, .76); if (q(2) < .35) put(r, 'med', .1, -.5, .76) }
    if (r.t == 'camp') { if (inner || q(1) < ch * .8) box(r, 'rounds', .6, .7, .08); if (q(2) < ch * .5) box(r, 'shells', -.7, .9, .08); if (q(3) < .4) put(r, 'med', -.6, .2, .08); if (q(4) < .35) put(r, 'decoy', 2.3, 1.5, .08) }
    if (r.t == 'cabin') { if (q(1) < ch) box(r, 'shells', -1.75, -1.15, .79); if (q(2) < ch * .6) box(r, 'rounds', -1.85, -.45, .79); if (q(3) < .6) put(r, 'med', 1.75, -1.95, .58); if (q(4) < .25) put(r, 'decoy', -1.55, -1.75, .79) }
  }
}

/* ---------- how the new things look (meshes; built with the other item meshes in 30-render) ---------- */
function gearMeshes() {
  const M = () => new Mesh();
  /* revolver rounds: a small carton, a dark band round it */
  const r = M(); box(r, [0, .016, 0], [.038, .016, .026], I3, 29); box(r, [0, .016, 0], [.039, .006, .027], I3, 21);
  /* shotgun shells: a bigger carton with a pale label and a row of brass ends showing at the open top */
  const sh = M(); box(sh, [0, .024, 0], [.052, .024, .034], I3, 30); box(sh, [0, .03, .0345], [.04, .01, .001], I3, 25);
  for (let i = 0; i < 4; i++) sh.tube([[-.03 + i * .02, .046, -.012], [-.03 + i * .02, .052, -.012]], [.0085, .0085], 8, 26, {cap: 26});
  /* first-aid kit: a dark red case with a white cross and a handle */
  const md = M(); box(md, [0, .035, 0], [.085, .035, .055], I3, 30); box(md, [0, .0705, 0], [.012, .001, .034], I3, 25); box(md, [0, .0705, 0], [.034, .001, .012], I3, 25);
  md.tube([[-.03, .07, 0], [-.025, .085, 0], [.025, .085, 0], [.03, .07, 0]], [.006, .006, .006, .006], 6, 21);
  /* the heat decoy, folded: a foil canister with dark end caps and a red band (along z, as it is held) */
  const dc = M(); dc.tube([[0, 0, -.11], [0, 0, .11]], [.04, .04], 14, 26, {cap: 21, flare: (t, a) => 1 + .05 * sin(a * 9 + t * 40)}); dc.tube([[0, 0, .02], [0, 0, .05]], [.0415, .0415], 14, 30);
  /* set off: a person-sized figure of crinkled foil sheet (dark, mirror-like: it shines only where a light catches
     it), pulled over a frame on a stake with three feet: head, shoulders, arms hanging, legs (what heat sight reads as
     somebody standing there) */
  const du = M(), prof = (y0, y1, rs) => rs.map((_, i) => [0, y0 + (y1 - y0) * i / (rs.length - 1), 0]);
  /* crinkled: the sheet bunches into many small folds that each catch a light differently */
  const foil = (sq, k) => (t, a) => sq * (1 + .07 * sin(a * 7 + t * k) + .05 * sin(a * 13 - t * k * 1.7) + .03 * sin(a * 23 + t * k * 3.1));
  du.tube([[0, 0, 0], [0, 1.66, 0]], [.011, .011], 6, 21);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; du.tube([[0, .32, 0], [sin(a) * .22, 0, cos(a) * .22]], [.008, .008], 5, 21) }
  { const rs = [.12, .135, .14, .15, .17, .185, .19, .17, .09, .05]; du.tube(prof(.78, 1.5, rs), rs, 18, 26, {flare: foil(1, 31)}) }
  { const rs = [.035, .075, .092, .095, .085, .055, .01]; du.tube(prof(1.49, 1.74, rs), rs, 14, 26, {flare: foil(1, 23)}) }
  for (const sx of [-1, 1]) {
    du.tube([[sx * .19, 1.41, 0], [sx * .235, 1.15, .015], [sx * .22, .9, .04]], [.05, .042, .035], 10, 26, {cap: 26, flare: foil(1, 19)});
    du.tube([[sx * .075, .8, 0], [sx * .09, .55, .01], [sx * .1, .3, 0]], [.065, .052, .042], 10, 26, {cap: 26, flare: foil(1, 17)});
  }
  return {rounds: r.build(), shells: sh.build(), med: md.build(), decoy: dc.build(), decoyUp: du.build()};
}

/* what you carry, small in a corner while playing: the gun's load, the rounds or shells in your pouch, first-aid kits */
let kitrS = null;
function gearHud(me, al) {
  let t = '';
  if (al && me && !me.mon) {
    const g = me.tool && GUNS[me.tool.k], p = me.pk || {}, b = [];
    if (g) b.push(NAMES[me.tool.k][0].toUpperCase() + NAMES[me.tool.k].slice(1) + ' ' + (me.tool.ammo | 0) + '/' + g.cap + (me.rl > 0 ? ' · loading' : ''));
    if (p.rv > 0) b.push(p.rv + (p.rv == 1 ? ' round' : ' rounds'));
    if (p.sg > 0) b.push(p.sg + (p.sg == 1 ? ' shell' : ' shells'));
    if (p.med > 0) b.push(p.med == 1 ? 'First-aid kit' : p.med + ' first-aid kits');
    if (p.tq > 0) b.push(p.tq == 1 ? 'Tourniquet on your belt' : p.tq + ' tourniquets on your belt');
    if (me.back) b.push(NAMES[me.back.k][0].toUpperCase() + NAMES[me.back.k].slice(1) + ' on your back' + (GUNS[me.back.k] ? ' ' + (me.back.ammo | 0) + '/' + GUNS[me.back.k].cap : ''));
    if (me.tool && me.tool.k == 'decoy') b.push('Heat decoy: Attack to set it down');
    t = b.join('   ');
  }
  if (t === kitrS) return; kitrS = t;
  let d = $('kitr'); if (!d) { d = el('div'); d.id = 'kitr'; d.setAttribute('aria-live', 'polite'); $('hud').append(d) }
  d.textContent = t; d.hidden = !t;
}

/* ---------- the belt's tourniquet and the shotgun slung on your back ----------
   A tourniquet picked up while your hands are full goes on the belt (two at most) and is used from there. A shotgun
   in your hands goes over your back when you pick up something else (instead of being dropped), and with nothing
   else to do, Use swaps it back into your hands. Both show on the body (85 heldProps). */
const pkTq = e => e.pk ? e.pk.tq | 0 : 0;
function stowTq(e, it) { if (it.k != 'tq' || !e.tool || e.tool.k == 'tq') return false; const p = pkOf(e); if ((p.tq | 0) >= PK_MAX.tq) return false; p.tq = (p.tq | 0) + 1; return true }
function sling(e) { if (!e.tool || e.tool.k != 'shotgun' || e.back) return false; e.back = e.tool; e.tool = null; return true }
function slingFor(e) {
  if (!e.back || arms(e) < 2 || e.state != 'ok') return null;
  const t = e.tool, lt = e.lt;
  return {a: 'sling', t: .5, s: 'Hold to take the shotgun off your back' + (t && t.k != 'shotgun' ? ' and drop the ' + NAMES[t.k] : '') + (lt ? ' and drop your light' : '')};
}
function slingSwap(e) {
  const g = e.back; if (!g) return;
  if (e.tool) dropItem(e, 'tool');
  if (e.lt) dropItem(e, 'lt');
  e.back = null; e.tool = g; refreshHold(e); emit('snd', {n: 'cloth', p: e.pos});
}
