/* ===== The two monsters (docs/work/monsters.md, owner message 88) =====
   0 The Beast: the heavy, strong, hairy one, with heat sight (a game setup option, on by default).
   1 The Pale One: white and skinny, much faster and frailer, nearly blind. It "sees" sound: footsteps, shots,
     voices, things dropped, doors and splashes ripple out as visible waves in its view (87c-echo), and it hears
     far better and more precisely where a sound came from. A quiet, slow, still person is almost invisible to it.
   A night can have any mix of the two (game setup: which monster, per monster). m.mtype holds the kind
   (m.kind is already the ground under a body's feet). */
const MTYPES = [
  {k: 'b', name: 'The Beast', short: 'Beast', life: 1, run: 1, walk: 1, leap: 1, hear: 1, blurb: 'Heavy and strong, with heat sight'},
  {k: 'p', name: 'The Pale One', short: 'Pale One', life: .82, run: 1.34, walk: 1.28, leap: 1.18, hear: 2.6, blurb: 'Much faster, nearly blind, sees by sound'}
];
const mtypeOf = m => m && m.mtype === 1 ? 1 : 0, mtOf = m => MTYPES[mtypeOf(m)];
const isPale = m => !!(m && m.mon && m.mtype === 1);
/* the Beast's heat sight can be switched off for a night (Advanced options, opt.mnv; the Pale One has its own sense) */
const heatOK = () => !(G.setup && G.setup.opt && G.setup.opt.mnv === false);
/* setup letters to kinds: b Beast, p Pale One, r either (drawn when the night is cast) */
const mtypeFromKey = (k, r = random) => k == 'p' ? 1 : k == 'r' ? (r() < .5 ? 1 : 0) : 0;
/* the monster's own name for the HUD, results and kill lines: its kind, and which one when there are two alike */
function monTitle(m) {
  const M = G.ents ? G.ents.filter(e => e.mon) : [m], same = M.filter(e => mtypeOf(e) == mtypeOf(m));
  if (same.length > 1) return ['The first ', 'The second '][same.indexOf(m)] + (isPale(m) ? 'Pale One' : 'monster');
  return isPale(m) ? 'The Pale One' : M.length > 1 ? 'The Beast' : 'The monster';
}
