/* ===== What you wear and what it does (docs/work/gear.md, owner messages 83-84) =====
   The base outfit is a shirt and trousers. Everything else is optional: an outer layer (poncho, ghillie suit,
   jackets, a thermal cloak, a hi-vis vest), a hat, something on the face, a scarf and shoes. Every piece changes
   real numbers, read by the simulation, the AI's senses and the creature's heat sight, and shown in plain words
   in the character screen:
   - see: how easy you are to make out by eye (people, the AI, the creature's normal sight): 1 is a plain shirt,
     lower is harder to see (ghillie best, dark colours good), higher is easier (hi-vis, bright colours, pale skin);
   - heat: how bright you are in the creature's heat sight and to its AI, per body part [head, torso, limbs];
   - spd, noise, foot: run speed, how far you are heard, sure-footedness;
   - head, neck: the chance a killing bite or blow to the head or neck is turned aside.
   wearOf(ap) gives the totals (cached by look); heatOf(e) is what 35-heat and 53-sense read. */

/* outer-layer colours (rain poncho, rain shell, wool coat) */
const OUTC = [[.050, .056, .028], [.022, .045, .026], [.066, .042, .024], [.011, .011, .013], [.014, .021, .048], [.065, .066, .066], [.20, .15, .095], [.32, .03, .025], [.62, .14, .012]];
const OUTCN = ['Olive', 'Forest green', 'Brown', 'Black', 'Navy', 'Grey', 'Tan', 'Red', 'Blaze orange'];
/* per piece: name, a line about it, see (shape and pattern; col: its colour also counts), heat [head, torso, limbs],
   spd and foot multipliers, noise added, head/neck protection. "a bit of both" pieces are never the best at either */
const WEAR = {
  ol: [
    {txt: 'Just your shirt.', see: 1, heat: [1, 1, 1]},
    {txt: 'A loose waterproof cape: it breaks up your outline, and dark colours hide you. It rustles.', see: .9, col: 1, heat: [1, .82, .9], spd: .985, noise: .14, cover: 1},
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
    {txt: 'Knit over the whole face: much less heat shows.', heat: .6, hide: .9, neck: .03},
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
    {txt: 'Wool round your neck: a little warmth kept in, and a tiny bit more of a chance a bite to the neck catches cloth.', heat: .94, neck: .14},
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
    head: min(.6, (H.head || 0) + (F.head || 0)), neck: min(.4, (C.neck || 0) + (F.neck || 0)),
  };
  if (WEARC.size > 300) WEARC.clear();
  WEARC.set(k, w); return w;
}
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
   st: what is in your hands (START_KIT order, 39-stats); sg: head gear (NVG or a helmet). Guns start EMPTY: ammo is
   found in the woods. The host's Advanced options can limit it: kit 0 anything, 1 no guns, 2 the basics only
   (a torch, nothing, a stick or a rock), 3 everyone starts with nothing but a torch. */
const KIT_RULES = ['Anything', 'No guns', 'Basics only', 'Torch only'];
function kitAllowed(st, rule) { const k = START_KIT[st] || 'none'; return rule == 3 ? k == 'torch' : rule == 2 ? ['torch', 'none', 'stick', 'rock'].includes(k) : rule == 1 ? !GUNS[k] : true }
function giveStartKit(e, opt) {
  const o = opt || (G.setup && G.setup.opt) || {}, rule = o.kit | 0, its = o.items || {};
  let st = e.ap.st | 0; if (!kitAllowed(st, rule) || its[CARRY_TO[START_KIT[st]] || START_KIT[st]] === false) st = 0;
  const k = START_KIT[st] || 'torch', id = 40000 + e.id * 4;
  e.lt = null; e.tool = null; e.nvg = null; e.helm = null;
  if (k == 'torch') e.lt = {id, k: 'torch', fuel: TORCH_T, lit: 0};
  else if (k == 'flashlight') e.lt = {id, k: 'flash', fuel: FLASH_T, lit: 1};
  else if (k != 'none') e.tool = {id: id + 1, k, ...(GUNS[k] ? {ammo: 0} : {})};
  const sg = e.ap.sg | 0, hk = sg == 1 ? 'nvg' : sg == 2 ? 'helm' : null;
  if (hk && rule < 2 && its[hk] !== false) e[hk] = {id: id + 2, k: hk};
  refreshHold(e);
}
/* sim item kinds by their CARRY name */
const CARRY_TO = {flashlight: 'flash'};
/* guns: how many they hold, and what their ammo is called (ammo is found in the woods, 44c-gear-items) */
const GUNS = {revolver: {cap: 6, one: 'round', many: 'rounds'}, shotgun: {cap: 2, one: 'shell', many: 'shells'}};
