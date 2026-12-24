/* ===== What goes with what: ordinary things, power items, and what can be worn together (docs/work/gear-rules.md) =====
   For every kind of thing (head, over your shirt, in your hands, belt) a person picks an ordinary one and, if they like,
   a power item: one that does a lot (a gun, a helmet, a ghillie suit). Both are kept in their look (ap):
     kind          ordinary   power item
     head          hat        sg   helmet
     face          f          fg   night vision goggles, heat vision goggles (owner message 145: they are face things)
     over          ol         op   ghillie suit, thermal cloak
     in your hands st         hp   revolver, shotgun, heat decoy
     belt          so         bp   first-aid kit
   A night that allows the power item uses it, any other uses the ordinary one. wornAp(ap, opt) is that answer: a look
   whose hat, ol, st and so are what this person really wears and carries tonight. Everything that draws people or
   plays by their clothes reads a worn look (mkHunter0 and giveStartKit make it); the picks themselves stay on
   G.setup and in the player's own look.
   The one table of what cannot be worn together is NOT_WITH, used by the character screen, the start kit, random and AI
   people, and whatever arrives over the network. */

/* by field: which ordinary field it stands in for, what each choice is there (0: no power item), and the CARRY names */
const POWER = {
  /* (1 and 3 were the goggles before they had a field of their own: splitPicks moves them) */
  sg: {of: 'hat', keys: [null, null, 'helm', null]},
  fg: {of: 'f', keys: [null, 'nvg', 'thg']},
  op: {of: 'ol', as: [0, 2, 6], keys: [null, 'ghillie', 'cloak'], cloth: 1},
  hp: {of: 'st', as: [0, 5, 6, 7], keys: [null, 'revolver', 'shotgun', 'decoy']},
  bp: {of: 'so', as: [0, 2], keys: [null, 'med']},
};
/* the other way round: the power field of an ordinary one */
const POWER_OF = Object.fromEntries(Object.entries(POWER).map(([k, p]) => [p.of, k]));
/* What a game says about people's own power items (opt.kit; owner message 168): guns, yes or no, and the other ones, yes or
   no. Never clothes: a ghillie suit or a cloak is always allowed. 0 both, 1 no guns, 4 guns only, 3 neither (and 2,
   from games set up before: basics) */
const kitGuns = o => { const k = (o && o.kit) | 0; return !k || k == 4 }, kitOthers = o => { const k = (o && o.kit) | 0; return k < 2 };
const kitRule = (guns, others) => guns ? others ? 0 : 4 : others ? 1 : 3;
function powerOk(f, i, opt) {
  const k = POWER[f] && POWER[f].keys[i], its = (opt && opt.items) || {};
  if (!k || its[k] === false) return false;
  return !!POWER[f].cloth || (GUNS[k] ? kitGuns(opt) : kitOthers(opt));
}
/* what cannot be worn together: by: the field of the thing that stays, on: whether it is worn, off: the field it takes
   off, of: which of its choices (all when left out), why: a few words for the screen. One thing on the head and one on the
   face at a time; goggles and a hat or a helmet go together, but for a brim. Everything else goes together: scripts/test-worn-pairs.mjs measures
   every pair of head things on several heads */
const gogOnAp = a => a.fg > 0;
const NOT_WITH = [
  {by: 'sg', on: a => a.sg == 2, off: 'hat', why: 'Not under a helmet'},
  /* the sack's knot stands up through any helmet */
  {by: 'sg', on: a => a.sg == 2, off: 'f', of: [9], why: 'Not under a helmet'},
  /* one thing on the face; a brim is in the way of the goggles' hinge */
  {by: 'fg', on: gogOnAp, off: 'f', why: 'Not with goggles'},
  {by: 'fg', on: gogOnAp, off: 'hat', of: [2, 4, 6, 7], why: 'Not with goggles'},
];
const clash = (r, a) => a[r.off] > 0 && (!r.of || r.of.includes(a[r.off])) && r.on(a);
/* why choice i of this field cannot be worn with the rest of the look, or '' */
const notWith = (a, k, i) => { const b = {...a, [k]: i}; return NOT_WITH.find(r => r.off == k && clash(r, b)) };
const whyNot = (a, k, i) => { const r = notWith(a, k, i); return r ? r.why : '' };
/* why this field is taken off by something else that is worn, or '' */
const takenOff = (a, k) => whyNot(a, k, a[k] | 0);

/* a look with the power picks an old save kept among the ordinary ones moved to their own fields (a gun was a choice
   of st, the ghillie suit one of ol): the same person with the same kit as before. Changes o */
function splitPicks(o) {
  if (o.sg == 1 || o.sg == 3) { if (!o.fg) o.fg = o.sg == 1 ? 1 : 2; o.sg = 0 }
  for (const f in POWER) { const p = POWER[f]; if (!p.as) continue; const i = p.as.indexOf(o[p.of]); if (i > 0) { if (!o[f]) o[f] = i; o[p.of] = 0 } }
  return o;
}
/* the picks behind a worn look */
const picksOf = a => a && a._p || a;
/* a worn look made for one opt is asked for again and again (every frame of the menu): kept per look */
const WORNC = new WeakMap();
function wornAp(ap, opt) {
  const p = picksOf(ap || AP0), its = opt && opt.items, key = ((opt && opt.kit) | 0) + (its ? JSON.stringify(its) : '');
  let c = WORNC.get(p); if (!c) WORNC.set(p, c = {});
  /* the character screen makes a new look for every step of a slider, so nothing here is ever stale */
  if (c[key]) return c[key];
  const a = {...p};
  for (const f in POWER) { const P = POWER[f]; if (!a[f]) continue; if (!powerOk(f, a[f], opt)) { a[f] = 0; continue } if (P.as) { a[P.of] = P.as[a[f]]; a[f] = 0 } }
  for (const r of NOT_WITH) if (clash(r, a)) a[r.off] = 0;
  Object.defineProperty(a, '_p', {value: p});   // not copied along by {...a}, nor sent
  return c[key] = a;
}
/* what someone in the woods has on their head now: a helmet found there goes on instead of the hat, goggles instead of
   what was on the face and of a hat with a brim (it goes in a pocket, and back on when they are gone). One look per person and head gear, so nothing
   drawn from it is built twice */
const BAREC = new WeakMap();
function apOn(e) {
  const a = e.ap; if (!a || !e.helm && !e.nvg) return a;
  const k = (e.helm ? 1 : 0) + (e.nvg ? 2 : 0);
  let m = BAREC.get(a); if (!m) BAREC.set(a, m = {});
  if (m[k]) return m[k];
  const b = {...a}; Object.defineProperty(b, '_p', {value: picksOf(a)});
  const on = {sg: e.helm ? 2 : 0, fg: e.nvg ? 1 : 0};
  for (const r of NOT_WITH) if (clash(r, {...b, ...on})) b[r.off] = 0;
  /* a helmet flattens hair that stands up, keeps a hood down and hides the top of a mask (14-kit) */
  if (e.helm) { b.helm = 1; if (b.hair == 5) b.hair = 2 }
  /* and the bands of goggles press the hair flat (17-hair) */
  if (e.nvg) b.gog = 1;
  return m[k] = b;
}
