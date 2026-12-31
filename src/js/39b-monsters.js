/* ===== The kinds of monster (docs/work/four-monsters.md, docs/work/monsters.md; owner messages 88, 113, 168, 342, 345) =====
   0 The Beast: the first one. Heavy, hairy, strong; sees heat (55c-monster-power).
   1 The Pale One: white, starved, on two legs. A touch quicker than the Beast; with its sight on it is quicker still, leaps a
     little further and gets at people from a little further off (on, monMul, snapMul). It hears far better and more exactly
     and sees sound (53b-pale-sense, 87c-echo). It has less life, its blows are lighter, it staggers and bleeds more
     easily, and while it sees sound whoever is still and quiet is not there for it.
   A night can have any mix of them. m.mtype holds the kind (m.kind is already the ground under a body's feet); a monster
   without one, from an older page or an older saved night, is the Beast.
   life, run, walk, leap, climb, hit: against the first one's. hear: how many times as far a noise reaches it. see: how well it
   sees in the dark without its own sight, people 1 (31-weather wxEyes, 53-sense). on: the same numbers while its sight is
   on; snap: how much further off it locks on to somebody then (46-monster-play). */
const MTYPES = [
  {k: 'b', n: 'The Beast', s: 'Sees heat', life: 1, run: 1, walk: 1, leap: 1, climb: 1, hit: 1, stag: 1, hear: 1, see: 1.25},
  {k: 'p', n: 'The Pale One', s: 'Sees sound', life: .8, run: 1.035, walk: 1.035, leap: 1, climb: 1, hit: .85, stag: 1.35, hear: 1.5, see: 1.25, on: {run: 1.14, walk: 1.14, leap: 1.15, climb: 1.15, snap: 1.3}}
];
const mtypeOf = m => m && (m.mtype === 1 || m.mt === 1) ? 1 : 0, mtOf = m => MTYPES[mtypeOf(m)];
const rigFor = e => new Rig(e.mon ? isPale(e) ? 2 : true : false);
const isPale = m => !!(m && m.mon && m.mtype === 1);
/* how fast it runs, walks, leaps or climbs right now, against the Beast. It comes and goes with its sight (eye, 0 to 1, which every
   page has), so it never lurches */
const monMul = (m, k) => { const T = mtOf(m); return T.on ? lerp(T[k], T.on[k] ?? T[k], clamp(m.eye || 0)) : T[k] };
/* the setup's choice for the night (SET.mk): b the Beast, p the Pale One, r either, each drawn by itself, o one of each
   (with two monsters or more). Anything else is the Beast, as before there was a choice. */
const MK_KEYS = ['b', 'p', 'r', 'o'];
const mkOf = c => { const k = c && c.mk; return MK_KEYS.includes(k) ? k == 'o' && setMon(c) < 2 ? 'r' : k : 'b' };
function castKinds(k, n, r = random) {
  const any = () => floor(r() * MTYPES.length), L = Array.from({length: n}, (_, i) => k == 'r' || k == 'o' && i >= MTYPES.length ? any() : k == 'o' ? i : k == 'p' ? 1 : 0);
  if (k == 'o') for (let i = n - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]] }
  return L;
}
/* what each of a night's monsters is called when nobody's name does it. L: the kinds of all of them, in order */
function kindName(i, L) {
  const n = L.length, t = L[i] | 0; if (!L.some(k => k > 0)) return monName(i, n);
  const same = L.filter(k => (k | 0) == t).length, w = L.slice(0, i).filter(k => (k | 0) == t).length;
  return same > 1 ? ['The first ', 'The second ', 'The third '][w] + MTYPES[t].n.slice(4) : MTYPES[t].n;
}
/* the kinds in a night's results, by their number there */
function resKinds(R) { const L = []; R.M.forEach((m, i) => { L[m.sk ?? i] = mtypeOf(m) }); for (let i = 0; i < L.length; i++) L[i] = L[i] || 0; return L }
const kindsNow = () => monsters().slice().sort((a, b) => (a.skin || 0) - (b.skin || 0)).map(mtypeOf);
const monCalled = m => { const L = kindsNow(); return kindName(clamp(m.skin | 0, 0, max(0, L.length - 1)), L.length ? L : [mtypeOf(m)]) };
/* the setup's kinds in a few words, for its folded line and the saved setups: 'two Beasts', 'the Beast and the Pale One' */
function mkTxt(c) {
  const K = mcKinds(c), n = K.length, num = x => NUMS[x]; if (K.every(k => k == 'r')) return n > 1 ? num(n) + ' monsters, random kinds' : 'one monster, random kind';
  const L = [...new Set(K)].sort((a, b) => (a == 'r') - (b == 'r')).map(k => { const x = K.filter(q => q == k).length, T = MTYPES[mcKind(k)]; return T ? x > 1 ? num(x) + ' ' + T.n.slice(4) + 's' : T.n.replace(/^The/, 'the') : num(x) + ' by chance' });
  return L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0];
}
