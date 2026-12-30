/* ===== The kinds of monster (docs/work/monsters.md; owner messages 88, 113, 114, 168, 177) =====
   0 The Beast: the first one. Heavy, hairy, strong; sees heat (55c-monster-power).
   1 The Pale One: white, starved, on two legs. Moves as the Beast does; with its sight on it is a little faster, leaps a
     little further and gets at people from a little further off (on, monMul, snapMul). It hears far better and more exactly
     and sees sound (53b-pale-sense, 87c-echo). It has less life, its blows are lighter, it staggers and bleeds more
     easily, and while it sees sound whoever is still and quiet is not there for it.
   A night can have any mix of them. m.mtype holds the kind (m.kind is already the ground under a body's feet); a monster
   without one, from an older page or an older saved night, is the Beast.
   life, run, walk, leap, climb, hit: against the first one's. hear: how many times as far a noise reaches it. on: what its
   sight adds to these while it is on; snap: how much further off it locks on to somebody (46-monster-play). */
const MTYPES = [
  {k: 'b', n: 'The Beast', s: 'Sees heat', life: 1, run: 1, walk: 1, leap: 1, climb: 1, hit: 1, stag: 1, hear: 1},
  {k: 'p', n: 'The Pale One', s: 'Sees sound', life: .8, run: 1, walk: 1, leap: 1, climb: 1, hit: .85, stag: 1.35, hear: 1.5, on: {run: 1.12, walk: 1.12, leap: 1.15, climb: 1.15, snap: 1.3}}
];
const mtypeOf = m => m && (m.mtype === 1 || m.mt === 1) ? 1 : 0, mtOf = m => MTYPES[mtypeOf(m)];
const rigFor = e => new Rig(e.mon ? isPale(e) ? 2 : true : false);
const isPale = m => !!(m && m.mon && m.mtype === 1);
/* how fast it runs, walks, leaps or climbs right now, against the Beast. It comes and goes with its sight (eye, 0 to 1, which every
   page has), so it never lurches */
const monMul = (m, k) => { const T = mtOf(m); return (T[k] ?? 1) * (T.on ? lerp(1, T.on[k] ?? 1, clamp(m.eye || 0)) : 1) };
/* the setup's choice for the night (SET.mk): b the Beast, p the Pale One, r either, each drawn by itself, o one of each
   (with two monsters or more). Anything else is the Beast, as before there was a choice. */
const MK_KEYS = ['b', 'p', 'r', 'o'];
const mkOf = c => { const k = c && c.mk; return MK_KEYS.includes(k) ? k == 'o' && setMon(c) < 2 ? 'r' : k : 'b' };
function castKinds(k, n, r = random) {
  const L = Array.from({length: n}, (_, i) => k == 'p' ? 1 : k == 'r' ? (r() < .5 ? 1 : 0) : k == 'o' ? i < 2 ? i : r() < .5 ? 1 : 0 : 0);
  if (k == 'o') for (let i = n - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]] }
  return L;
}
/* what each of a night's monsters is called when nobody's name does it. L: the kinds of all of them, in order */
function kindName(i, L) {
  const n = L.length, t = L[i] == 1 ? 1 : 0; if (!L.some(k => k == 1)) return monName(i, n);
  const same = L.filter(k => (k == 1 ? 1 : 0) == t).length, w = L.slice(0, i).filter(k => (k == 1 ? 1 : 0) == t).length;
  return same > 1 ? ['The first ', 'The second ', 'The third '][w] + (t ? 'Pale One' : 'Beast') : MTYPES[t].n;
}
/* the kinds in a night's results, by their number there */
function resKinds(R) { const L = []; R.M.forEach((m, i) => { L[m.sk ?? i] = mtypeOf(m) }); for (let i = 0; i < L.length; i++) L[i] = L[i] || 0; return L }
const kindsNow = () => monsters().slice().sort((a, b) => (a.skin || 0) - (b.skin || 0)).map(mtypeOf);
const monCalled = m => { const L = kindsNow(); return kindName(clamp(m.skin | 0, 0, max(0, L.length - 1)), L.length ? L : [mtypeOf(m)]) };
/* the setup's choice in a few words, for its folded line and the saved setups */
const mkTxt = c => { const n = setMon(c), k = mkOf(c); return k == 'r' ? (n > 1 ? n == 2 ? 'two' : 'three' : 'one') + ' monster' + (n > 1 ? 's' : '') + ', random kind' + (n > 1 ? 's' : '') : k == 'o' ? n > 2 ? 'three monsters, both kinds' : 'one of each' : n > 1 ? (n == 2 ? 'two ' : 'three ') + (k == 'p' ? 'Pale Ones' : 'Beasts') : k == 'p' ? 'the Pale One' : 'the Beast' };
