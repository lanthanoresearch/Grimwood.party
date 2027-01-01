/* ===== What people pick and what they start with: one list per kind of thing (docs/work/character-lists.md) =====
   What somebody picked is their look (ap), and one thing of a kind is picked at a time:
     head   hat, or sg 2 the helmet            face   f, or fg the goggles (1 night vision, 2 heat vision)
     top    top the shirt, ol over it          belt   so for when you are hurt, bo to pull out
     hands  st the ordinary thing AND hp the gun: 1 revolver, 2 shotgun, 4 rifle, always one of them; pg 1: the gun rather than the
            ordinary thing. The guns are the only power items there are.
   A game says what people start with, in three ways and no more (opt.kit, startRule): anything they picked, no guns, or
   nothing. wornAp(ap, opt) is the answer for one night: a look whose st is the one thing in this person's hands and whose
   so, bo and fg are what comes along. Everything that draws people or plays by their clothes reads a worn look
   (mkHunter0 and giveStartKit make it); the picks themselves stay on G.setup and in the player's own look.
   The one table of what cannot be worn together is NOT_WITH, used by the character screen, random and AI people, and
   whatever arrives from a save or over the network. */

/* the head gear that is a thing of its own (CARRY names), by field and choice */
const GEAR_ON = {sg: [null, null, 'helm', null], fg: [null, 'nvg', 'thg']};
/* fields that are one kind: picking from one puts the other away */
/* (f and fg are separate: the whole-head masks leave the eyes free for goggles; the NOT_WITH rules below keep the eye and lower-face pieces apart) */
const KIND_OF = {hat: ['hat', 'sg'], sg: ['hat', 'sg'], f: ['f'], fg: ['fg']};
/* opt.kit: 0 anything they picked, 1 no guns, 5 nothing. Games set up before had other power items as well: 4 (guns, not
   the others) is anything, 2 and 3 (neither) are no guns */
const START_ANY = 0, START_NOGUN = 1, START_NONE = 5, START_TORCH = 6, START_FLASH = 7, START_FLARE = 8, START_GUN = 9;
/* what the host can say about the start: their own picks (0), no guns (1), or one basic thing for everybody (5..8).
   Older saves: 2 and 3 (power items off) are no guns now, 4 is their own picks */
const startRule = o => { const k = (o && o.kit) | 0; if (k == 8 && o.hunt) return START_ANY; return k == 9 ? START_GUN : k == 5 ? START_NONE : k == 6 ? START_TORCH : k == 7 ? START_FLASH : k == 8 ? START_FLARE : k > 0 && k < 4 ? START_NOGUN : START_ANY };
/* what the setup shows for it. In a hunt everybody has their gun anyway, so Everyone gets a gun says nothing new there, and nobody sets
   out to hunt with a flare gun (owner message 320): those two are not offered (94-play-flow) */
const HUNT_NOKIT = [START_FLARE, START_GUN];
const startShown = c => { const r = startRule(c.opt); return c.mode == 'hunt' && HUNT_NOKIT.includes(r) ? START_ANY : r };
/* what cannot be worn together: by: the field of the thing that stays, on: whether it is worn, off: the field it takes
   off, of: which of its choices (all when left out), why: a few words, read out. One thing on the head and one on the
   face at a time; goggles and a hat or a helmet go together, but for a brim. Everything else goes together:
   scripts/test-worn-pairs.mjs measures every pair of head things on several heads */
const gogOnAp = a => a.fg > 0;
/* the face things that cover the whole head: hockey mask, gas mask, balaclava, sack. They are picked on the Head tab with
   the hats and the helmet (93-customize), and a hat cannot go on with any of them. The eye and lower-face things stay on
   the Mask tab. */
const HEAD_F = [2, 3, 4, 9];
/* what is over the eyes already, so no goggles with it: everything on the face but a balaclava. (A gas mask, goggles and a
   helmet all at once went on before, each pair being allowed: owner message 471) */
const NO_GOG = [1, 2, 3, 5, 6, 7, 8, 9];
const NOT_WITH = [
  {by: 'sg', on: a => a.sg == 2, off: 'hat', why: 'Not under a helmet'},
  /* the sack's knot stands up through any helmet */
  {by: 'sg', on: a => a.sg == 2, off: 'f', of: [9], why: 'Not under a helmet'},
  /* a whole-head mask or a hat, never both (a beanie under a balaclava only hid the face). A mask chosen before wins
     when an old look is cleaned, so a whole-head outfit keeps its face covering and loses the hat */
  {by: 'f', on: a => HEAD_F.includes(a.f | 0), off: 'hat', why: 'Not with a face mask'},
  {by: 'hat', on: a => a.hat > 0, off: 'f', of: HEAD_F, why: 'Not with headwear'},
  /* one thing over the eyes at a time; only a balaclava leaves them free for goggles */
  {by: 'fg', on: gogOnAp, off: 'f', of: NO_GOG, why: 'Not with goggles'},
  {by: 'f', on: a => NO_GOG.includes(a.f | 0), off: 'fg', why: 'Not with that on the face'},
  {by: 'fg', on: gogOnAp, off: 'hat', of: [2, 4, 6, 7], why: 'Not with goggles'},
];
const clash = (r, a) => a[r.off] > 0 && (!r.of || r.of.includes(a[r.off])) && r.on(a);
/* the look with choice i of field k put on: the other things of its kind go away, and so does what cannot be worn with it */
function putOn(ap, k, i) {
  const a = {...ap}; for (const q of KIND_OF[k] || []) a[q] = 0; a[k] = i;
  for (const r of NOT_WITH) if (r.off == k && clash(r, a)) a[r.by] = 0; else if (r.by == k && clash(r, a)) a[r.off] = 0;
  return a;
}
/* what choice i of field k would take off that is of another kind: [field, its choice], or null */
function takesOff(ap, k, i) {
  const K = KIND_OF[k] || [k], a = {...ap}; for (const q of K) a[q] = 0; a[k] = i;
  for (const r of NOT_WITH) if (clash(r, a)) { const o = r.off == k ? r.by : r.by == k ? r.off : ''; if (o && !K.includes(o)) return [o, a[o]] }
  return null;
}
/* of what was worn together before the lists were joined (or comes from a page that has them apart) only what was in sight
   stays: the helmet over the hat, the goggles over the mask. Changes o */
function onePerKind(o) {
  if (o.sg != 2) o.sg = 0; if (!o.hp) o.hp = 1;
  for (const r of NOT_WITH) if (clash(r, o)) o[r.off] = 0;
  return o;
}
/* A look as it is kept now, from one of any age: what they wore and had in their hands on an ordinary night stays. Before
   there was a "which do you prefer" (pg) there were lists of power items beside the ordinary ones:
   op over the coat, bp over the belt, hp over the hands (3: the heat decoy, now a thing to pull out), and before that
   the guns and the decoy stood among the ordinary things (st 5, 6, 7) and the goggles beside the helmet (sg 1, 3).
   No gun picked: the revolver, and the ordinary thing rather than it */
function apNow(a) {
  if (!a || typeof a != 'object') return a;
  const o = {...a}, n = k => floor(+a[k]) || 0, old = a.pg == null, hp = n('gn') || n('hp'), st = n('st'), gun = hp == 1 || hp == 2 || hp == 4;
  if (n('sg') == 1 || n('sg') == 3) { if (!n('fg')) o.fg = n('sg') == 1 ? 1 : 2; o.sg = 0 }
  if (n('op') == 1 || n('op') == 2) o.ol = n('op') == 1 ? 2 : 6;
  if (n('bp') > 0) o.so = 2;
  if (old) o.pg = gun ? 1 : 0;
  if (st == 5 || st == 6) { if (!(old && gun)) o.hp = st - 4; o.pg = 1; o.st = 0 }
  if (st == 16) { o.hp = 4; o.pg = 1; o.st = 0; return o }
  if (hp == 3 || st == 7) { if (!n('bo')) o.bo = 3; if (st == 7) o.st = 0 }
  if (st == 15) { if (!n('bo')) o.bo = 4; o.st = 1 }   // (a map that was carried in the hands now hangs on the belt)
  if (hp == 3) { o.hp = 1; o.pg = 0 }
  else if (!(st == 5 || st == 6)) o.hp = max(1, hp);
  return o;
}
/* a look as it is saved and sent. A page from before starts everybody who has an hp with it: it hears of the gun only where
   it is the thing they prefer, and gn is which gun it is for all others */
const outAp = a => a && a.hp ? {...a, hp: a.pg ? a.hp : 0, gn: a.hp} : a;
/* the picks behind a worn look */
const picksOf = a => a && a._p || a;
/* a worn look made for one rule is asked for again and again (every frame of the menu): kept per look */
const WORNC = new WeakMap();
/* what this person wears and starts with tonight: at most one thing in the hands (st). Clothes are always theirs, a helmet
   too. In a hunt (opt.hunt, set when the night starts) everybody has their gun unless guns are not allowed */
function wornAp(ap, opt) {
  const p = picksOf(ap || AP0), rule = startRule(opt), key = rule + (opt && opt.hunt ? 'h' : '');
  let c = WORNC.get(p); if (!c) WORNC.set(p, c = {});
  /* the character screen makes a new look for every step of a slider, so nothing here is ever stale */
  if (c[key]) return c[key];
  /* kit 9: everybody starts with the gun they chose for this loadout (hp), even if they meant to carry the other thing */
  const a = {...p}, gun = rule == START_GUN || rule == START_ANY && !!(p.pg || opt && opt.hunt);
  if (gun) a.st = p.hp == 4 ? 16 : p.hp == 2 ? 6 : 5;
  a.pg = gun ? 1 : 0;
  if (rule == START_NONE) { a.st = 1; a.so = a.bo = a.fg = 0 }
  else if (rule == START_TORCH || rule == START_FLASH || rule == START_FLARE) { a.st = 1; a.pg = 0 }
  for (const r of NOT_WITH) if (clash(r, a)) a[r.off] = 0;
  Object.defineProperty(a, '_p', {value: p});   // not copied along by {...a}, nor sent
  return c[key] = a;
}
/* what someone in the woods has on their head now: a helmet found there goes on instead of the hat, goggles instead of
   what was on the face and of a hat with a brim (it goes in a pocket, and back on when they are gone). One look per person and head gear, so nothing
   drawn from it is built twice */
const BAREC = new WeakMap();
function apOn(e) {
  const a = e.ap; if (!a || !e.helm && !e.nvg && !e.amr) return a;
  const k = (e.helm ? 1 : 0) + (e.nvg ? 2 : 0) + (e.amr ? 4 : 0);
  let m = BAREC.get(a); if (!m) BAREC.set(a, m = {});
  if (m[k]) return m[k];
  const b = {...a}; Object.defineProperty(b, '_p', {value: picksOf(a)});
  const on = {sg: e.helm ? 2 : 0, fg: e.nvg ? 1 : 0};
  for (const r of NOT_WITH) if (clash(r, {...b, ...on})) b[r.off] = 0;
  /* a helmet flattens hair that stands up, keeps a hood down and hides the top of a mask (14-kit) */
  if (e.helm) { b.helm = 1; if (b.hair == 5) b.hair = 2 }
  /* and the bands of goggles press the hair flat (17-hair) */
  if (e.nvg) b.gog = 1;
  /* body armour goes on over the shirt: a coat, a ghillie suit or a vest comes off for it (39p) */
  if (e.amr) b.ol = 0;
  return m[k] = b;
}
