/* ===== What cannot be worn together, and what is done about it (docs/work/face-wear.md, owner messages 145, 167, 168) =====
   Nearly everything goes together and fits: hair under a hat, a beard under a mask, a scarf under a hood. What is left is
   what nobody could put on in real life. Nothing is greyed out for it: the later choice stays, the other goes back to None
   at once, and one short line says so ("Hockey mask off"). Old saved people and the random person follow the same table, so
   nobody ever stands there with a clash.
   Each line: two things, each a field and which of its choices (none given: any but the first). In a look from outside, where
   nobody knows which came last, the first of the two stays. scripts/test-wear-pairs.mjs reads it */
const ONE_OR_OTHER = [
  /* goggles are strapped where a mask or glasses sit, and hinge up where a brim is. (Where goggles and helmets are power
     items with a list of their own (39e-wear-rules wornAp), both picks are kept and the night's rules choose) */
  [['sg', [1]], ['f']], [['sg', [1]], ['hat', [2, 4, 6, 7]]], [['sg', [2]], ['hat']], [['sg', [2]], ['f', [9]]],
];
const wearsIt = (o, [k, of]) => o[k] > 0 && (!of || of.includes(o[k]));
/* puts right the look o (changes it): kept: the fields picked just now. Gives back what came off, as [field, choice] */
function wearSettle(o, kept = []) {
  const off = [];
  for (const [a, b] of ONE_OR_OTHER) {
    if (a[0] == 'sg' && 'fg' in AP0 || !wearsIt(o, a) || !wearsIt(o, b)) continue;
    const out = kept.includes(b[0]) && !kept.includes(a[0]) ? a : b; off.push([out[0], o[out[0]]]); o[out[0]] = 0;
  }
  return off;
}
/* "Hockey mask off" */
const wearOffSay = off => off.map(([k, i], n) => (n ? APN[k][i].toLowerCase() : APN[k][i])).join(' and ') + ' off';

/* ---------- colours that go together, for people made at random ----------
   Each set: shirts, the trousers for them, what goes with both on the head and round the neck, and coats. Indices into CLOTH,
   TROU, CLOTH and OUTC. One strong colour at a time, the rest quiet */
const COLOUR_SETS = [
  {c1: [0], pc: [0, 2, 4, 7], x: [0, 3, 5, 7, 8, 11], oc: [0, 2, 3, 4, 6]},          // red
  {c1: [1, 4], pc: [1, 3, 4, 6, 7], x: [1, 5, 6, 8, 11], oc: [0, 1, 2, 3, 6]},       // greens
  {c1: [2, 3], pc: [0, 1, 3, 4, 6], x: [2, 3, 5, 7, 8, 9], oc: [3, 4, 5, 6, 8]},     // blues
  {c1: [6, 9], pc: [0, 2, 3, 4, 5], x: [1, 5, 8, 9, 11], oc: [0, 2, 3, 4]},          // rust and brown
  {c1: [5, 7, 8, 11], pc: [0, 1, 2, 3, 4, 5, 6], x: [0, 5, 8, 11], oc: [0, 1, 3, 4, 7, 8]},   // quiet, with a red or a bright coat
  {c1: [5, 7, 8, 11], pc: [0, 1, 2, 4, 6], x: [2, 3, 6, 7, 11], oc: [2, 3, 4, 5, 6]},
  {c1: [10], pc: [0, 2, 4, 7], x: [3, 5, 7, 10, 11], oc: [3, 4, 5]},                 // plum
];
/* (the hat and the scarf are the same colour now and then) */
function randColours(r = random) {
  const pk = a => a[floor(r() * a.length)], S = pk(COLOUR_SETS), tc = pk(S.x), bc = r() < .35 ? tc : pk(S.x);
  return {c1: pk(S.c1), pc: pk(S.pc), oc: pk(S.oc), tc, bc};
}
