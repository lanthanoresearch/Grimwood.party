/* ===== Many ways to go (docs/work/kills-helpers.md; owner messages 164, 165, 365) =====
   "the monster isn't always killing the same way."
   ENDS: the finishing moves from the hold. Each has its own beginning, blow, end, sound and view. Which one it is, a player
   decides: from the front, from behind, or somebody taken off the ground (H.gs, set as they are seized); and a tap or a
   longer press. Attack beside a trunk or a wall drives them into it; Throw at a drop puts them over it.
   An AI monster picks by the place and the moment (wayPick) and remembers: the last two ways are not used again while another
   one fits, and what it has done often it does less. HOW they die changes here, not how often: whether it finishes somebody
   it holds is still LEFT.bite (50c), a slam and a drive into a trunk take the same.
   The movements are moments in FMOV (46e: the same for every kind, on each one's own arms). On the wire the attack stays
   'kill' and 'slam' with a word more (way, dash), and kv says what a page of an older version should show for it. */
const ENDS = {
  /* mv: the movement; fat: when they die; out: when it lets go of them; len; how: the cause; lie: they lie on the ground, this far in front;
     kv: the nearest of the old three (0 the head: a helmet or a scarf can save them, 46c scarfSave); snd: [when, what, how loud];
     up: held upright from the front too; neck1: goes for the neck; beak: the upper half comes away in its beak; off: what comes off (head, half); grip: where its hands have them besides the chest; quiet: no blood, no roar over it */
  pull:  {mv: 'pull', kv: 0, fat: 2.05, out: 3.0, len: 3.7, how: 'pulled', off: 'head', snd: [[.9, 'growl', .8], [1.5, 'crunch', .5]]},
  crush: {mv: 'hugged', kv: 1, fat: 2.15, out: 3.1, len: 3.6, how: 'squeezed', quiet: 1, snd: [[1.1, 'snap', .8], [1.12, 'growl', .6], [1.9, 'crunch', .7], [2.1, 'snap', 1]]},
  knee:  {mv: 'knee', kv: 1, fat: 1.42, out: 2.1, len: 3.0, how: 'broken', quiet: 1, snd: [[.35, 'growl', 1], [1.4, 'snap', 1], [1.42, 'crunch', 1]]},
  rend:  {mv: 'rend', kv: 1, fat: 2.2, out: 2.9, len: 3.7, how: 'rent', off: 'half', lie: 1.0, snd: [[.62, 'tear', .8], [1.05, 'tear', .9], [1.5, 'growl', .9]]},
  choke: {mv: 'choke', kv: 1, fat: 2.7, out: 3.3, len: 3.9, how: 'choked', quiet: 1, neck: 1, snd: [[2.3, 'crunch', .35]]},
  press: {mv: 'press', kv: 2, fat: 2.4, out: 2.9, len: 3.5, how: 'choked', quiet: 1, lie: 1.05, snd: [[2.1, 'crunch', .35]]},
  snap:  {mv: 'twist', kv: 0, fat: 1.12, out: 1.75, len: 2.5, how: 'snapped', quiet: 1, snd: [[1.08, 'snap', 1]]},
  swipe: {mv: 'swiped', kv: 0, fat: 1.56, out: 2.4, len: 3.1, how: 'swiped', off: 'head', snd: [[.55, 'growl', .8], [1.42, 'mswing', 1]]},
  nape:  {mv: 'nape', kv: 0, fat: 2.32, out: 3.0, len: 3.6, how: 'nape', snd: [[.5, 'sniff', .7], [1.52, 'crunch', .5], [1.7, 'growl', .7]]},
};
/* what each kind does: from the front, from behind, off the ground; [tapped, held down]. bite, half and throat are the old three (40-sim killStep) */
const END_BY = [
  {f: ['bite', 'half'], b: ['pull', 'crush'], l: ['knee', 'rend']},      // the Beast: strength
  {f: ['throat', 'bite'], b: ['nape', 'snap'], l: ['throat', 'rend']},   // the Pale One: teeth and nails
  {f: ['choke', 'swipe'], b: ['snap', 'pull'], l: ['press', 'rend']},    // the Skinwalker: cold and slow, it watches them
];
const waysOf = m => END_BY[mtypeOf(m)] || END_BY[0], END_OLD = {bite: 0, half: 1, throat: 2};
/* more ways to die, in words (46c MON_DIE, 90 DIE) */
Object.assign(MON_DIE, {pulled: 'Head pulled off', squeezed: 'Crushed in its arms', broken: 'Back broken over its knee', rent: 'Clawed in two', choked: 'Strangled',
  snapped: 'Neck broken', swiped: 'Head swiped off', nape: 'Bitten through the neck from behind', dashTree: 'Smashed against a tree', dashWall: 'Smashed against a wall', over: 'Thrown over the edge'});

/* ---------- the movements (46e FMOV has the key to them) ---------- */
Object.assign(FMOV, {
  /* from behind: an arm round the chest, the other hand over the head; it strains, and strains, and has it */
  pull: [
    [0, {p: .30, np: .2, j: .3, k: .5, q: 0, H: ['v', .17, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.34, .92]}],
    [.5, {u: 1.02, p: .26, w: .12, np: .25, nr: .1, j: .4, k: .5, q: 0, A: ['t', .02, .20, .02, 'hea'], Ad: [-.3, -.7, .5], eA: [1, .6, 0], B: ['v', -.10, -.08, .16], Bd: [-.9, 0, .2], eB: [1, .1, .2], hug: [0, 1.28, .70]}, 's'],
    [1.2, {u: .98, p: .36, w: .22, r: -.05, np: .2, nr: .2, j: .7, k: .6, q: 0, shake: .12, A: ['t', .0, .22, .0, 'hea'], Ad: [-.3, -.7, .5], eA: [1, .8, -.1], B: ['v', -.12, -.10, .16], Bd: [-.9, 0, .2], eB: [1, 0, .2], hug: [0, 1.22, .66]}, 's'],
    [1.95, {u: .94, p: .42, w: .30, r: -.08, np: .1, nr: .3, j: 1, k: .7, q: 0, shake: .35, A: ['t', .0, .24, -.02, 'hea'], Ad: [-.3, -.7, .5], eA: [1, 1, -.2], B: ['v', -.12, -.14, .16], Bd: [-.9, 0, .2], eB: [1, 0, .2], hug: [0, 1.16, .66]}, 'l'],
    [2.15, {u: 1.08, p: .02, w: .55, r: .08, np: -.1, nr: .1, j: 1.1, k: .3, q: 0, A: ['b', .72, 2.30, .34], Ad: [.1, .7, .5], eA: [1, .6, -.2], B: ['v', -.10, -.10, .14], Bd: [-.9, 0, .2], eB: [1, 0, .2], hug: [0, 1.20, .70]}, 'x'],
    [2.75, {u: 1.06, p: .04, w: .5, r: .06, np: -.2, nr: -.1, j: .6, k: .3, q: 0, A: ['b', .74, 2.26, .36], Ad: [.1, .7, .5], eA: [1, .6, -.2], B: ['v', -.10, -.10, .14], Bd: [-.9, 0, .2], eB: [1, 0, .2], hug: [0, 1.14, .74]}, 'l'],
    [3.1, {p: .25, np: .3, j: .2, k: .4, q: 0, A: ['b', .70, 1.20, .30], B: ['b', .52, .90, .62], hug: [0, 1.0, .85]}, 's'],
    [3.7, {}, 's']],
  /* from behind: both arms right round them, pressed against its chest; once, a breath, and again until nothing moves */
  hugged: [
    [0, {p: .28, np: .2, j: .2, k: .5, q: 0, H: ['v', .17, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.36, .92]}],
    [.55, {u: 1.0, p: .32, np: .42, nr: .25, j: .2, k: .5, q: 0, A: ['v', -.12, .08, .17], Ad: [-1, .05, -.1], B: ['v', -.14, -.12, .18], Bd: [-1, -.05, -.1], eH: [1, .0, .35], hug: [0, 1.32, .56]}, 's'],
    [1.15, {u: .94, p: .46, np: .5, nr: .3, j: .1, k: .7, q: 0, shake: .14, A: ['v', -.20, .08, .13], Ad: [-1, .05, -.3], B: ['v', -.22, -.12, .14], Bd: [-1, -.05, -.3], eH: [1, -.1, .3], hug: [0, 1.24, .47]}, 'i'],
    [1.55, {u: 1.0, p: .34, np: .45, nr: .1, j: .5, k: .5, q: 0, A: ['v', -.13, .08, .17], Ad: [-1, .05, -.1], B: ['v', -.15, -.12, .18], Bd: [-1, -.05, -.1], eH: [1, .0, .35], hug: [0, 1.30, .54]}, 's'],
    [2.12, {u: .88, p: .56, np: .55, nr: -.2, j: .9, k: .9, q: 0, shake: .3, A: ['v', -.25, .08, .10], Ad: [-1, .05, -.4], B: ['v', -.27, -.12, .11], Bd: [-1, -.05, -.4], eH: [1, -.2, .25], hug: [0, 1.18, .43]}, 'i'],
    [2.5, {u: .90, p: .52, np: .6, nr: -.3, j: .4, k: .8, q: 0, A: ['v', -.22, .08, .12], Ad: [-1, .05, -.3], B: ['v', -.24, -.12, .13], Bd: [-1, -.05, -.3], eH: [1, -.1, .3], hug: [0, 1.18, .46]}, 'l'],
    [3.1, {u: 1.0, p: .26, np: .35, nr: .4, j: .1, k: .5, q: 0, H: ['v', .16, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.22, .86]}, 's'],
    [3.6, {}, 's']],
  /* off the ground: up over its head with both hands, a knee out, and down across it */
  knee: [
    [0, {p: .30, np: .2, j: .3, k: .5, q: 0, H: ['v', .17, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.34, .92], lay: 0}],
    [.75, {u: 1.10, p: -.16, np: .45, j: .9, k: .3, q: 0, A: ['v', .05, -.10, 0], Ad: [-.2, .8, .4], B: ['v', .47, -.10, 0], Bd: [-.2, .8, .4], eH: [1, .3, .3], hug: [.24, 2.12, .42], lay: 1}, 's'],
    [1.15, {u: 1.12, p: -.24, np: .5, j: 1.1, k: .3, q: 0, A: ['v', .05, -.10, 0], Ad: [-.2, .8, .4], B: ['v', .47, -.10, 0], Bd: [-.2, .8, .4], eH: [1, .3, .3], hug: [.24, 2.16, .30], lay: 1}, 'l'],
    [1.42, {u: .74, f: -.10, p: .66, np: .3, j: .6, k: .7, q: 0, A: ['v', .06, .10, 0], Ad: [-.2, -.8, .4], B: ['v', .48, .10, 0], Bd: [-.2, -.8, .4], eH: [1, .5, 0], FA: [.12, 0, .50], hug: [.26, .86, .66], lay: 1.25}, 'i'],
    [1.85, {u: .72, f: -.10, p: .72, np: .35, nr: .25, j: .3, k: .7, q: 0, A: ['v', .06, .10, 0], Ad: [-.2, -.8, .4], B: ['v', .48, .10, 0], Bd: [-.2, -.8, .4], eH: [1, .5, 0], FA: [.12, 0, .50], hug: [.26, .82, .68], lay: 1.3}, 'l'],
    [2.25, {u: .86, p: .50, np: .2, nr: .1, j: .2, k: .6, q: 0, H: ['b', .50, .70, .80], Hd: [0, -.6, .8], eH: [1, .3, 0], hug: [.2, .55, 1.0], lay: 0}, 's'],
    [3.0, {}, 's']],
  /* on the ground under it: one hand's claws, the other's, then both take hold and it opens its arms */
  rend: [
    [0, {u: .98, p: .7, np: .4, j: .4, k: .6, q: 0, H: ['v', .12, .02, .06], eH: [1, .3, .1]}],
    [.36, {u: .72, f: .04, p: 1.0, w: .45, r: -.1, np: .6, nr: .2, j: .6, k: 1, q: 1, A: ['b', .70, 1.50, .50], Ad: [.1, .5, .7], eA: [1, .7, -.3], B: ['t', .20, .10, .04, 'che'], Bd: [-.1, -.8, .5], eB: [1, 1, 0]}, 's'],
    [.62, {u: .60, f: .10, p: 1.22, w: -.25, r: .1, np: .8, nr: 0, j: .8, k: 1, q: 1, A: ['t', .0, .08, .10, 'spi'], Ad: [-.3, -.8, .5], eA: [1, .8, 0], B: ['t', .22, .10, .0, 'che'], Bd: [-.1, -.8, .5], eB: [1, 1, 0]}, 'i'],
    [.82, {u: .70, f: .04, p: 1.04, w: -.5, r: .1, np: .6, nr: -.2, j: .6, k: 1, q: 1, A: ['t', .22, .10, .0, 'che'], Ad: [-.1, -.8, .3], eA: [1, .9, 0], B: ['b', .70, 1.50, .50], Bd: [.1, .5, .7], eB: [1, .7, -.3]}, 's'],
    [1.05, {u: .60, f: .10, p: 1.22, w: .25, r: -.1, np: .8, nr: 0, j: .8, k: 1, q: 1, A: ['t', .20, .10, .0, 'che'], Ad: [-.1, -.8, .5], eA: [1, 1, 0], B: ['t', .0, .08, .10, 'spi'], Bd: [-.3, -.8, .5], eB: [1, .8, 0]}, 'i'],
    [1.55, {u: .62, f: .06, p: 1.18, w: 0, r: 0, np: .4, nr: 0, j: .5, k: 1, q: 1, H: ['b', .22, .26, 1.00], Hd: [-.2, -.8, .4], eH: [1, .8, 0], part: 0}, 's'],
    [2.1, {u: .70, f: .0, p: 1.06, w: 0, r: 0, np: .2, nr: .1, j: 1.1, k: 1, q: 1, shake: .3, H: ['b', .30, .44, .98], Hd: [-.2, -.8, .4], eH: [1, .9, 0], part: .4}, 'l'],
    [2.3, {u: .86, f: -.06, p: .74, w: 0, r: 0, np: .0, nr: .1, j: 1.2, k: .9, q: 0, H: ['b', .86, .92, .80], Hd: [.2, -.6, .5], eH: [1, .7, -.2], part: 1}, 'x'],
    [2.85, {u: .86, f: -.06, p: .72, w: 0, r: 0, np: -.1, nr: -.2, j: .7, k: .9, q: 0, H: ['b', .88, .86, .80], Hd: [.2, -.6, .5], eH: [1, .7, -.2], part: 1}, 'l'],
    [3.7, {}, 's']],
  /* by the throat, at the end of one long arm, up off their feet; the other arm hangs. It tilts its head and looks at them */
  choke: [
    [0, {p: .25, np: .1, j: .1, k: .4, q: 0, A: ['v', 0, 0, -.05], Ad: [-.2, .3, .9], eA: [1, -.2, 0], hug: [0, 1.50, 1.0]}],
    [.6, {u: 1.06, p: .10, w: -.22, np: .05, nr: .30, j: 0, k: .3, q: 0, A: ['v', 0, -.02, -.05], Ad: [-.1, .4, .9], eA: [1, -.3, 0], B: ['b', .40, .62, .06], Bd: [0, -1, .1], eB: [.6, .1, -1], hug: [0, 1.96, 1.10]}, 's'],
    [1.6, {u: 1.08, p: .06, w: -.26, np: 0, nr: .62, j: 0, k: .3, q: 0, A: ['v', 0, -.02, -.05], Ad: [-.1, .4, .9], eA: [1, -.3, 0], B: ['b', .40, .60, .06], Bd: [0, -1, .1], eB: [.6, .1, -1], hug: [0, 2.02, 1.10]}, 's'],
    [2.35, {u: 1.06, p: .10, w: -.22, np: .05, nr: -.45, j: .05, k: .3, q: 0, A: ['v', 0, -.02, -.05], Ad: [-.1, .4, .9], eA: [1, -.3, 0], B: ['b', .40, .60, .06], Bd: [0, -1, .1], eB: [.6, .1, -1], hug: [0, 1.98, 1.04]}, 's'],
    [2.7, {u: 1.02, p: .16, w: -.12, np: .12, nr: -.5, j: .5, k: .4, q: 0, shake: .1, A: ['v', 0, -.02, -.04], Ad: [-.1, .4, .9], eA: [1, -.2, 0], B: ['b', .42, .60, .06], Bd: [0, -1, .1], eB: [.6, .1, -1], hug: [0, 1.90, .92]}, 'i'],
    [3.3, {u: 1.02, p: .20, w: -.1, np: .3, nr: .1, j: .1, k: .4, q: 0, A: ['v', 0, -.02, -.05], Ad: [-.1, .2, .9], eA: [1, -.2, 0], B: ['b', .42, .60, .06], Bd: [0, -1, .1], eB: [.6, .1, -1], hug: [0, 1.62, 1.0]}, 's'],
    [3.9, {}, 's']],
  /* the same with somebody it took off the ground: down again, one hand on the throat, all of its weight behind it, its face over theirs */
  press: [
    [0, {u: .98, p: .6, np: .4, j: .2, k: .6, q: 0, H: ['v', .12, .02, .06], eH: [1, .3, .1]}],
    [.5, {u: .74, f: .02, p: 1.02, np: .7, nr: .2, j: 0, k: 1, q: 1, A: ['t', .0, .10, .02, 'nec'], Ad: [-.1, -.9, .4], eA: [1, .6, 0], B: ['g', .44, .86], Bd: [0, -.4, 1], eB: [1, .8, 0]}, 's'],
    [1.4, {u: .72, f: .06, p: 1.10, np: .75, nr: .65, j: 0, k: 1, q: 1, A: ['t', .0, .10, .02, 'nec'], Ad: [-.1, -.9, .4], eA: [1, .6, 0], B: ['g', .44, .86], Bd: [0, -.4, 1], eB: [1, .8, 0]}, 's'],
    [2.1, {u: .68, f: .10, p: 1.18, np: .8, nr: -.5, j: .1, k: 1, q: 1, shake: .06, A: ['t', .0, .09, .02, 'nec'], Ad: [-.1, -.9, .4], eA: [1, .7, 0], B: ['g', .44, .86], Bd: [0, -.4, 1], eB: [1, .8, 0]}, 's'],
    [2.4, {u: .62, f: .14, p: 1.26, np: .8, nr: -.4, j: .6, k: 1, q: 1, A: ['t', .0, .06, .02, 'nec'], Ad: [-.1, -.9, .4], eA: [1, .8, 0], B: ['g', .44, .86], Bd: [0, -.4, 1], eB: [1, .8, 0]}, 'i'],
    [2.95, {u: .66, f: .06, p: 1.12, np: .6, nr: .3, j: .1, k: 1, q: 1, A: ['t', .0, .08, .02, 'nec'], Ad: [-.1, -.9, .4], eA: [1, .7, 0], B: ['g', .44, .86], Bd: [0, -.4, 1], eB: [1, .8, 0]}, 's'],
    [3.5, {q: 1}, 's']],
  /* from behind: a hand on each side of the head, still for a moment, and round */
  twist: [
    [0, {p: .30, np: .2, j: .2, k: .4, q: 0, H: ['v', .17, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.34, .92]}],
    [.5, {u: 1.02, p: .30, w: 0, np: .25, nr: .15, j: 0, k: .5, q: 0, A: ['t', .10, .04, .0, 'hea'], Ad: [-.5, .2, .8], eA: [1, .5, 0], B: ['t', .10, -.04, .02, 'hea'], Bd: [-.5, .2, .8], eB: [1, .5, 0], hug: [0, 1.30, .72]}, 's'],
    [1.0, {u: 1.0, p: .34, w: .20, np: .3, nr: .40, j: 0, k: .5, q: 0, A: ['t', .10, .04, .0, 'hea'], Ad: [-.5, .2, .8], eA: [1, .6, 0], B: ['t', .10, -.04, .02, 'hea'], Bd: [-.5, .2, .8], eB: [1, .4, 0], hug: [0, 1.28, .70]}, 's'],
    [1.13, {u: .98, p: .38, w: -.55, np: .2, nr: -.35, j: .5, k: .5, q: 0, A: ['t', -.10, .02, .10, 'hea'], Ad: [-.9, .1, .3], eA: [1, .4, .5], B: ['t', .16, .02, -.10, 'hea'], Bd: [.3, .2, .9], eB: [1, .6, -.5], hug: [0, 1.28, .70]}, 'x'],
    [1.5, {u: 1.0, p: .34, w: -.50, np: .3, nr: -.5, j: .1, k: .5, q: 0, A: ['t', -.08, .02, .10, 'hea'], Ad: [-.9, .1, .3], eA: [1, .4, .5], B: ['t', .16, .02, -.08, 'hea'], Bd: [.3, .2, .9], eB: [1, .6, -.5], hug: [0, 1.24, .74]}, 'l'],
    [1.9, {p: .26, np: .3, nr: .1, j: .1, k: .4, q: 0, H: ['b', .44, 1.10, .74], Hd: [0, -.2, 1], eH: [1, .2, 0], hug: [0, 1.0, .9]}, 's'],
    [2.5, {}, 's']],
  /* held out at the end of an arm; the other drawn right back, still; and across */
  swiped: [
    [0, {p: .25, np: .2, j: .3, k: .4, q: 0, H: ['v', .17, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.36, .95]}],
    [.6, {u: 1.02, p: .16, w: .62, h: .2, np: .1, nr: .2, j: .5, k: .5, q: 0, A: ['b', 1.10, 1.92, -.42], Ad: [.6, .5, -.5], eA: [.8, .5, -.6], B: ['v', .02, -.02, -.02], Bd: [-.3, .1, 1], eB: [1, -.3, 0], hug: [-.14, 1.44, 1.12]}, 's'],
    [1.36, {u: 1.0, p: .12, w: .80, h: .25, np: .1, nr: .35, j: .8, k: .5, q: 0, A: ['b', 1.12, 2.02, -.52], Ad: [.6, .5, -.5], eA: [.8, .6, -.6], B: ['v', .02, -.02, -.02], Bd: [-.3, .1, 1], eB: [1, -.3, 0], hug: [-.14, 1.46, 1.12]}, 'l'],
    [1.56, {u: .98, p: .40, w: -.25, h: -.05, np: 0, nr: 0, j: 1, k: .5, q: 0, A: ['t', .02, .04, .0, 'hea'], Ad: [-.8, .1, .6], eA: [1, .4, .1], B: ['v', .02, -.02, -.02], Bd: [-.3, .1, 1], eB: [1, -.2, 0], hug: [-.10, 1.44, 1.08]}, 'i'],
    [1.70, {u: .94, p: .56, w: -1.0, h: -.3, r: -.12, np: -.05, nr: -.3, j: .8, k: .6, q: 0, A: ['b', -.92, 1.20, .46], Ad: [-.9, -.2, -.1], eA: [.4, .3, .9], B: ['v', .02, -.02, -.02], Bd: [-.3, .1, 1], eB: [1, -.2, -.2], hug: [.06, 1.36, 1.02]}, 'o'],
    [2.3, {u: .96, p: .44, w: -.80, h: -.25, r: -.1, np: .15, nr: -.4, j: .3, k: .5, q: 0, A: ['b', -.80, 1.10, .50], Ad: [-.9, -.2, -.1], eA: [.4, .3, .9], B: ['v', .02, -.02, -.02], Bd: [-.3, .1, 1], eB: [1, -.2, -.2], hug: [.04, 1.28, 1.04]}, 'l'],
    [3.1, {}, 's']],
  /* from behind: it smells their neck, opens its jaws over it, and shuts them; shakes; and tears back */
  nape: [
    [0, {p: .30, np: .2, j: .3, k: .5, q: 0, H: ['v', .17, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.34, .92]}],
    [.6, {u: 1.0, p: .46, np: .30, nr: .35, j: .2, k: .5, q: 0, H: ['v', .16, .02, .06], Hd: [-.7, 0, .7], eH: [1, .1, .3], hug: [0, 1.36, .66]}, 's'],
    [1.3, {u: 1.0, p: .44, np: .15, nr: .55, j: 1.1, k: .5, q: 0, H: ['v', .16, .02, .06], Hd: [-.7, 0, .7], eH: [1, .1, .3], hug: [0, 1.38, .62]}, 's'],
    [1.52, {u: .98, p: .66, np: .45, nr: .5, j: .15, k: .6, q: 0, H: ['v', .15, .02, .06], Hd: [-.7, 0, .7], eH: [1, .1, .3], hug: [0, 1.40, .54]}, 'i'],
    [2.05, {u: .98, p: .66, np: .45, nr: .4, j: .12, k: .6, q: 0, shake: .8, H: ['v', .15, .02, .06], Hd: [-.7, 0, .7], eH: [1, .1, .3], hug: [0, 1.40, .54]}, 'l'],
    [2.34, {u: 1.05, p: .16, np: -.25, nr: -.3, j: .3, k: .4, q: 0, H: ['v', .17, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, .2], hug: [0, 1.26, .80]}, 'x'],
    [3.0, {u: 1.02, p: .22, np: .1, nr: .1, j: .8, k: .4, q: 0, H: ['v', .17, 0, .04], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.14, .86]}, 's'],
    [3.6, {}, 's']],
  /* driven into the trunk or the wall in front of it: back over the hips, and all of its weight after them */
  dashed: [
    [0, {p: .28, np: .1, j: .3, k: .5, q: 0, H: ['v', .17, 0, .02], Hd: [-.6, 0, .8], eH: [1, .1, 0], hug: [0, 1.36, .92]}],
    [.28, {u: .92, f: -.22, p: -.02, w: .3, np: .25, j: .8, k: .7, q: 0, H: ['v', .17, 0, -.02], Hd: [-.6, .1, .8], eH: [1, .1, -.5], hug: [.12, 1.46, .52]}, 's'],
    [.34, {u: .92, f: -.24, p: -.04, w: .34, np: .25, j: .9, k: .7, q: 0, H: ['v', .17, 0, -.02], Hd: [-.6, .1, .8], eH: [1, .1, -.5], hug: [.12, 1.46, .50]}, 'l'],
    [.50, {u: .94, f: .30, p: .52, w: -.1, np: -.05, j: 1, k: .5, q: 0, H: ['v', .16, .02, -.04], Hd: [-.4, .1, 1], eH: [1, .2, 0], hug: [0, 1.30, 1.22]}, 'i'],
    [.72, {u: .94, f: .28, p: .52, w: -.1, np: .05, nr: .3, j: .6, k: .5, q: 0, shake: .1, H: ['b', .20, 1.30, 1.20], Hd: [-.2, .3, 1], eH: [1, .3, 0]}, 'l'],
    [1.1, {}, 's']]
});
for (const k of [...Object.values(ENDS).map(E => E.mv), "dashed"]) moveBoth(k);

/* ---------- on every page: which movement, where the hands have them, where the eye is ---------- */
const endOf = m => m.mon && m.state == 'kill' && m.anim && ENDS[m.anim.way] || null;
/* (46e fightNow) */
function wayMove(e) {
  const E = endOf(e), a = e.anim; if (E) return {k: E.mv, t: a.t || 0, arm: 1, v: e.vic};
  return e.mon && a && a.n == 'slam' && a.dash && (e.state == 'hold' || e.state == 'ok') ? {k: 'dashed', t: a.t || 0, arm: 1, v: e.vic} : null;
}
/* (46e fightGrip, 85 grips) by the chest; by the neck; laid across; on the ground; a half in each hand */
/* swung hard in its hands (over the knee, down into the ground, off through the air): they go with its hands and not after them. How fast
   they follow at most, m/s */
function swung(e) {
  const m = e.by != null && G.ents.find(x => x.id === e.by), a = m && m.anim; if (!a || m.vic !== e.id) return 0; const E = endOf(m);
  return E ? E.mv == 'knee' && a.t > 1.1 && a.t < 1.75 || E.beak && a.t > 1.6 ? 30 : 0 : m.state == 'hold' && (a.n == 'slam' && a.t > .3 || a.n == 'mthrow' && a.t > .2) ? 25 : 0;
}
/* taken from behind they hang upright before it, back straight, hips under the chest (by the chest alone they doubled over forward) */
const hangsUp = (m, v, c) => v.gs == 'b' && v.state != 'dead' ? {pel: add(c, [sin(m.yaw) * .07, -.4 * sizeOf(v), cos(m.yaw) * .07])} : null;
function endGrip(m, v, F, W) {
  const E = endOf(m), a = m.anim, on = F && !F.end; if (a && a.gs) v.gs = a.gs; if (!E) { if (!(a && a.dash && on && W.hug)) return false; v.an = {che: [...W.hug]}; return true }
  const c = on && W.hug ? [...W.hug] : mix3(W.haL, W.haR, .5), s = on ? F.sa : -1, lf = dirOf(m.yaw + PI / 2), HA = s > 0 ? W.haL : W.haR, HB = s > 0 ? W.haR : W.haL;
  if (E.lie) {
    const g = [m.kp[0], surf(m.kp[0], m.kp[2], m.kp[1] + .4) + .16, m.kp[2]], q = on ? lerp(F.c0.part || 0, F.c1.part || 0, F.u) : 0; v.an = {che: g};
    if (q > .02 && E.beak && W.tip) {/* (the Shrike: its beak has the upper half, its foot stands on the rest) */ const w = smooth(0, .5, q); v.an = {che: mix3(g, W.tip, w), pel: madd(g, dirOf(m.yaw), .1)} } else if (q > .02) { const w = smooth(0, .5, q); v.an = {che: mix3(g, HA, w), pel: mix3(v.rig.w.pel || g, HB, w)} }
    return true;
  }
  if (E.neck) { v.an = {nec: c}; return true }
  v.an = {che: c, ...(E.up && v.state != 'dead' ? {pel: add(c, [0, -.4 * sizeOf(v), 0])} : hangsUp(m, v, c))}; const L = on ? lerp(F.c0.lay || 0, F.c1.lay || 0, F.u) : 0;
  if (L > .02) { const l = min(1, L); v.an.pel = add(c, add(mul(lf, -s * .62 * l), [0, -.42 * (1 - l) - .5 * max(0, L - 1), 0])) }
  if (E.off == 'head' && E.mv == 'pull' && a.t > .5 && !m.fatal) v.an.top = [...HA];
  return true;
}
/* the view for each of them, round from behind its shoulder and nearer: [how far round, how near, how high] */
const END_CAM = {pull: [.7, .86, .1], hugged: [-.8, .84, -.3], knee: [1.0, .95, -.5], rend: [-.7, .85, .3], choke: [1.15, .85, -.4], press: [.9, .8, -.1], twist: [-.6, .84, 0], swiped: [.45, 1.05, 0], nape: [-.9, .85, 0], dashed: [.35, 1, 0]};
const endV = [0, 1, 0];
function endCam(e, dt) {
  const M = e.mon && wayMove(e), w = M && (END_CAM[isShrike(e) && M.k == 'dashed' ? 'wdrive' : M.k] || null), k = clamp(S.shake ?? 1, .3, 1), t = w && M.t < (e.anim.len || 3) - .5 ? w : [0, 1, 0];
  endV[0] = damp(endV[0], t[0] * k, 2.6, dt); endV[1] = damp(endV[1], t[1], 2.6, dt); endV[2] = damp(endV[2], t[2], 2.6, dt); return endV;
}

/* what a player reads while it has somebody (86-hud): the two ways there are now, tapped or held down */
const END_SAY = {bite: 'bite', half: 'tear in two', throat: 'bite the throat', pull: 'pull the head off', crush: 'crush', knee: 'break the back', rend: 'claw apart', choke: 'strangle', press: 'strangle', snap: 'break the neck', swipe: 'swipe the head off', nape: 'bite the neck'};
let holdD = {t: -9, d: null}, holdV = null;
function holdLine(m) {
  const v = G.ents.find(x => x.id === m.vic), E = waysOf(m)[v && v.gs || 'f'], dead = v && v.state == 'dead'; if (abs(T0 - holdD.t) > .15) holdD = {t: T0, d: dashAt(m)};
  /* (a phone has pictures on its buttons, no line of keys: a word, for each new one) */
  if (DEV == 'touch' && holdV !== m.vic && !dead && v && v.gs) { holdV = m.vic; say('Grab again to ' + END_SAY[E[0]] + ', or hold it to ' + END_SAY[E[1]] + '.', 3) }
  return '#' + jobLbl('slam') + '|' + (holdD.d ? 'Slam into the ' + (holdD.d.how == 'dashTree' ? 'tree' : 'wall') : 'Slam them down') + '. ' + jobLbl('athrow') + ': throw. ' + jobLbl('finish') + ': ' + (dead ? 'wrench' : END_SAY[E[0]] + ', hold to ' + END_SAY[E[1]]) + '. ' + jobLbl('mrel') + ': let go' + (isShrike(m) && !flyNo(m) ? '. ' + bindLbl('sight') + ': up with them' : '');
}

/* ---------- the host: finishing somebody it holds ---------- */
/* how they were as it took hold of them: from the front, from behind, or low on the ground */
function heldSide(m, H) { return lowBody(H) ? 'l' : dot(dirOf(H.look ?? H.yaw), norm([m.pos[0] - H.pos[0], 0, m.pos[2] - H.pos[2]])) < -.2 ? 'b' : 'f' }
/* which way it ends them. big: the button was held down. An AI's mind is made up already (wayHold) */
function wayEnd(m, v, big) {
  if (m.kvWant != null) return null; const E = waysOf(m)[v.gs || 'f'] || waysOf(m).f, P = m.ai && m.ai.hp;
  return P && (ENDS[P.w] || P.w in END_OLD) ? P.w : E[big ? 1 : 0];
}
function wayStep(m, dt) {
  const a = m.anim, E = ENDS[a.way], v = G.ents.find(x => x.id == m.vic), t = a.t, f = dirOf(m.yaw);
  if (!v && !m.fatal) { setState(m, 'ok'); m.anim = null; return }
  if (v && !m.fatal) {
    if (E.lie) { v.pos = [m.pos[0] + f[0] * E.lie, 0, m.pos[2] + f[2] * E.lie]; v.pos[1] = surf(v.pos[0], v.pos[2], m.pos[1] + .3); v.yaw = m.yaw + PI; m.kp = [v.pos[0], v.pos[1] + .22, v.pos[2]]; v.vel = [0, 0, 0] }
    else { holdPlace(m, v); v.vel = [0, 0, 0] }
  } else if (v) monWallHold(m);
  while (E.snd[a.sn || 0] && t >= E.snd[a.sn || 0][0]) { const s = E.snd[a.sn || 0]; a.sn = (a.sn || 0) + 1; emit('snd', {n: s[1], p: /growl|mswing/.test(s[1]) || !v ? m.pos : v.pos, v: s[2], ...(s[1] == 'growl' ? {id: m.id} : {})}) }
  if (v && !m.fatal && t >= E.fat) { if ((E.off == 'head' || a.way == 'nape' || E.neck1) && scarfSave(m, v)) return; endFatal(m, v, a, E) }
  if (v && m.fatal && t >= E.out) {
    if (endKeeps(m) && bodyWhole(v)) { endHold(m); return }
    v.by = null; m.vic = null;
  }
  if (t >= a.len) { setState(m, 'ok'); m.anim = null; m.vic = null; m.cd = .5; if (!E.quiet) emit('snd', {n: 'roar', p: m.pos, id: m.id}) }
}
function endFatal(m, v, a, E) {
  const P = v.rig && v.rig.w, f = dirOf(m.yaw), lf = [f[2], 0, -f[0]], hp = P && P.nec ? [...(E.off == 'half' ? P.spi || P.che : P.nec)] : add(v.pos, [0, 1.4, 0]);
  m.fatal = true; m.ate = G.t; m.sd = (m.sd || 0) + max(0, v.life); v.lastMon = m.id; v.life = 0; m.hs = .06;
  if (!E.quiet) { v.gore = 1; m.gore = min(1, (m.gore || 0) + .2); emit('burst', {p: hp, n: 1.4}); emit('snd', {n: E.off == 'half' ? 'tear' : 'crunch', p: v.pos}) }
  if (E.off == 'head') { v.headless = 1; emit('gib', {id: v.id, part: 'head', p: P && P.hea ? [...P.hea] : hp, d: a.way == 'pull' ? [f[0] * .6 - lf[0], 2.6, f[2] * .6 - lf[2]] : [lf[0] * 5, 1.8, lf[2] * 5]}) }
  for (const s of ['tool', 'lt']) if (v[s]) dropItem(v, s);
  const T = E.off == 'half' ? [0, -.02, 0] : null; if (T) v.torn = T;
  v.fallK = [f[0] * .3, -.2, f[2] * .3]; killH(v, v.taken ? 'taken' : E.how, -1); if (T) { v.torn = T; v.tornG = 1 }
  v.by = m.id; v.grabP = null; bodyLimp(m, v);
}
{ const f = killStep; killStep = (m, dt) => {
  if (endOf(m)) return wayStep(m, dt); const v = G.ents.find(x => x.id == m.vic); f(m, dt);
  /* (the old bite: a player has the rest of them in its hands still) */
  if (m.state == 'kill' && m.fatal && m.kv == 0 && v && v.state == 'dead' && endKeeps(m) && bodyWhole(v)) { v.by = m.id; bodyLimp(m, v); endHold(m) }
} }
/* a player has them still, for as long as they like; an AI lets go */
const endKeeps = m => !m.ai || m.human;
function endHold(m) { m.fatal = false; m.anim = null; m.ht = 1; m.usedE = 1; setState(m, 'hold') }

/* ---------- into the trunk, or the wall, right in front of it ---------- */
/* what stands there to drive somebody into: {p: where they meet it, how} or null */
function dashAt(m, far = 3.2) {
  if (!m.ground) return null; const f = dirOf(m.yaw), o = add(m.pos, [0, 1.6, 0]); let b = null, bd = far;
  treesNear(m.pos[0], m.pos[2], t => { const k = trunkSlice(t, [t.x, m.pos[1] + 1.5, t.z], .3); if (!k || k.r < .13) return; const x = k.c[0] - m.pos[0], z = k.c[2] - m.pos[2], d = hypot(x, z), s = abs(x * f[2] - z * f[0]); if (d - k.r < bd && x * f[0] + z * f[2] > 0 && s < k.r + .55) { bd = d - k.r; b = {p: [k.c[0] - x / d * k.r, m.pos[1] + 1.3, k.c[2] - z / d * k.r], how: 'dashTree'} } });
  const h = wallHit(o, madd(o, f, far)); if (h && (h.n[0] || h.n[2]) && h.t * far < bd) b = {p: madd(o, f, h.t * far), how: 'dashWall'};
  return b;
}
/* it goes those last steps with them (46c monHoldStep): how fast, along where it faces */
const dashGo = (m, a) => { const d = (a.dash[0] - m.pos[0]) * sin(m.yaw) + (a.dash[2] - m.pos[2]) * cos(m.yaw) - 1.62; return a.t > .16 && a.t < .54 ? clamp(d / max(.06, .5 - a.t), -1.5, 6) : 0 };
function dashHit(m, v, a) {
  const f = dirOf(m.yaw), P = v.rig && v.rig.w, at = P && P.che ? [...P.che] : [...a.dash], how = a.dw || 'dashTree';
  m.hs = .09; m.ate = G.t; emit('snd', {n: 'knock', p: at, v: 1}); emit('snd', {n: 'thud', p: at, v: 1}); emit('smash', {p: at, r: .5, n: .35, id: m.id});
  if (!alive(v)) { bodyLet(m, v); emit('fling', {id: v.id, v: [f[0] * 2.5, -1, f[2] * 2.5]}); bodyStruck(m, v, MC.slamD * .6, f, at, 1, .6); return }
  v.vel = [f[0] * 2.5, -1, f[2] * 2.5]; v.fallK = [-f[0] * .5, -.3, -f[2] * .5]; emit('fling', {id: v.id, v: v.vel});
  monHitH(m, v, MC.slamD * rnd(.9, 1.15), f, .3, how, at);
  if (alive(v)) { v.stun = max(v.stun || 0, 2); v.dz = min(1.5, (v.dz || 0) + .8); if (random() < .3) breakLimb(v, floor(random() * 2)) }
  if (how == 'dashWall') wallBlow(m, 2.3, 1.2, 4);
}

/* ---------- down onto somebody from above (46c trample, as it lands) ----------
   From a roof, out of a tree, off a rock: whoever stands where it comes down goes under it */
function leapLands(m) {
  const n = m.anim || m.state != 'ok' ? 0 : (m.topY ?? m.pos[1]) - m.pos[1]; m.topY = null; if (n < 2.6 || isShrike(m) && wingOf(m).stun/* (a fall that missed has missed: it is not counted a second time as a leap) */) return; const f = dirOf(m.yaw);
  for (const H of hunters()) {
    if (!alive(H) || H.kst || lowBody(H) && !(H.state == 'down' && H.st < .5)/* (its body met them first) */ || H.state == 'held' || H.state == 'pinned') continue; const v = sub(H.pos, m.pos), r = hypot(v[0], v[2]);
    if (r > 1.35 || abs(v[1]) > 1.5 || !monCanTouch(m, H)) continue; const P = H.rig && H.rig.w;
    monHitH(m, H, rnd(26, 34) * min(1.3, .85 + n * .05), r > .2 ? norm([v[0], 0, v[2]]) : f, 1.05, 'pounce', P && P.che ? [...P.che] : add(H.pos, [0, 1.2, 0])); emit('stomp', {id: H.id, p: add(H.pos, [0, .4, 0]), f: .9, m: m.id});
  }
}

/* ---------- a drop to throw somebody over ---------- */
/* the nearest edge from here within R: {p: where to stand, a: which way over} or null. A few looks round, no more */
function wayEdge(m, R = 13) {
  let b = null, bd = R; const [x, y, z] = m.pos;
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = sin(a), c = cos(a); for (let d = 4; d < bd; d += 3) { const X = x + s * d, Z = z + c * d, h = terrainH(X, Z); if (abs(h - y) > 3.2) { if (y - h > 3.2 || rimDist(X, Z) > -3) edgeSee(a, d); break } if (rimDist(X + s * 4, Z + c * 4) > 0) { edgeSee(a, d + 3); break } } }
  function edgeSee(a, d) { const X = x + sin(a) * (d + 3), Z = z + cos(a) * (d + 3), rim = rimDist(X, Z) > 0; if (!rim && y - terrainH(X, Z) < 5) return; if (d < bd) { bd = d; const q = max(0, d - (rim ? 6 : 4.5)); b = {p: [x + sin(a) * q, y, z + cos(a) * q], a, d} } }
  return b;
}
{ const f = killH; killH = (h, how, dir) => {
  if (h.state == 'dead') return;
  if (how == 'fell' && h.ovT > G.t) { h.lastMon = h.ovBy; how = 'over' }
  f(h, how, dir); if (h.state == 'dead' && h.lastMon != null) { const m = G.ents.find(x => x.id === h.lastMon); if (m && m.mon && m.ai) wayDid(m, h.how) }
} }

/* ---------- an AI monster's memory, and what it makes of the place ---------- */
/* (a claw is a claw, whichever hand) */
const WAY_FAM = {backhand: 'claw', crush: 'stomp', half: 'end', thrown: 'thrown', bowled: 'thrown', dashWall: 'dashTree', thrownWall: 'thrownTree'};
const wayFam = how => /^mb_/.test(how) ? 'club' : /^bled/.test(how) ? 'bled' : WAY_FAM[how] || how;
const wayMem = m => m.ai.wm || (m.ai.wm = {last: [], n: {}, all: 0});
function wayDid(m, how) { const M = wayMem(m), w = wayFam(how); if (w == 'bled') return; M.last = [w, M.last[0]]; M.n[w] = (M.n[w] || 0) + 1; M.all++ }
const wayUsed = (m, how) => wayMem(m).last.includes(wayFam(how));
/* one of [[way, how well it fits], ...]: never the last two while there is another, and the more often the seldomer */
function wayPick(m, L) {
  const M = wayMem(m), H = M.tried || [], fam = o => wayFam(mfHow(m, END_HOW(o[0]))); let Q = L.filter(o => o[1] > 0 && !M.last.includes(fam(o)) && !H.includes(o[0])); if (!Q.length) Q = L.filter(o => o[1] > 0 && !M.last.includes(fam(o))); if (!Q.length) Q = L.filter(o => o[1] > 0); if (!Q.length) return null;
  const W = Q.map(o => o[1] / (1 + (M.n[fam(o)] || 0)) ** 1.5); let r = r01() * W.reduce((a, b) => a + b, 0), i = 0; while (i < W.length - 1 && (r -= W[i]) > 0) i++;
  M.tried = [Q[i][0], H[0]]; return Q[i][0];
}
const END_HOW = w => ENDS[w] ? ENDS[w].how : w == 'bite' ? 'head' : w == 'half' ? 'half' : w == 'throat' ? 'neck' : w;
/* how steep an AI throws who it holds, to come down on somebody standing at p (from over its head: near by, that is downwards) */
const wayLob = (m, v, p) => Math.asin(clamp(throwDir(add(m.pos, [0, 2.7, 0]), add(p, [0, 1.1, 0]), MC.throwV * (1 - .08 * bodyOf(v.ap).b), 3, 0).d[1], MC.throwLow, .55));
/* somebody in its hands: what it does with them, from where they are. Whether it ends them there: 50c LEFT.bite */
function wayHold(m, A, v) {
  const k = hardOf(m), end = v.wsp > G.t - 20/* (a blow would have ended them: waySpare) */ || r01() < LEFT.bite[k], O = hunters().filter(o => alive(o) && o !== v && !isLeft(o) && dist(o.pos, m.pos) < 24), L = [], P = {t0: G.t}, E = waysOf(m)[v.gs || 'f'], home = structAt(m.pos[0], m.pos[2]);
  const mate = O.filter(o => o.state == 'ok' && dist(o.pos, m.pos) < 14 && dist(o.pos, m.pos) > 2.5 && los(add(m.pos, [0, 1.8, 0]), add(o.pos, [0, 1.2, 0]))).sort((a, b) => dist(a.pos, m.pos) - dist(b.pos, m.pos))[0];
  const edge = home ? null : wayEdge(m); let near = null, far = null, nd = 7, fd = 11;
  if (!home) treesNear(m.pos[0], m.pos[2], t => { const d = hypot(t.x - m.pos[0], t.z - m.pos[2]), q = [t.x, m.pos[1], t.z]; if (t.r < .15) return; if (d > 1.3 && d < nd) { nd = d; near = q } if (d > 3.2 && d < fd && !rayTree(add(m.pos, [0, 1.6, 0]), add(mix3(m.pos, q, (d - t.r - .6) / d), [0, 1.6, 0]))) { fd = d; far = q } });
  const wall = home && dashAt(m, 5);
  if (end) { L.push([E[0], 1], [E[1], 1]); if (v.gs != 'l') L.push(...waysOf(m).l.filter(w => !E.includes(w)).map(w => [w, .45]))/* (down on the ground with them first) */; if (!O.length && !home) L.push(['taken', 2.2]); if (edge) L.push(['over', 3]) }
  else { if (near) L.push(['dashTree', 1.3]); if (wall) L.push(['dashWall', 1.5]); if (far) L.push(['thrownTree', 1.3]); if (mate) L.push(['bowled', 1.6]); if (edge) L.push(['over', .5]); L.push(['slam', .8]) }
  P.w = wayPick(m, L) || 'slam';
  P.p = P.w == 'dashTree' ? near : P.w == 'dashWall' ? wall.p : P.w == 'thrownTree' ? far : P.w == 'over' ? edge.p : null; P.a = edge && edge.a; P.id = mate && mate.id;
  if (P.w == 'taken') { const o = hunters().filter(o => alive(o) && o !== v).sort((a, b) => dist(a.pos, m.pos) - dist(b.pos, m.pos))[0]; P.a = o ? atan2(m.pos[0] - o.pos[0], m.pos[2] - o.pos[2]) : r01() * TAU }
  return P;
}
/* 50-ai monAIHold: every step while it has somebody */
function wayHeld(m, A, I, dt) {
  const v = G.ents.find(x => x.id == m.vic); if (!v || m.anim && m.anim.n != 'lift') return; if (!alive(v)) { bodyAI(m, A, I, v, dt); return }
  if (!A.hp || A.hp.v !== v.id || A.hp.g !== v.grabT0) { A.hp = {v: v.id, g: v.grabT0, w0: G.t + .6 + .5 * r01()} } const P = A.hp; if (G.t < P.w0) return;
  if (!P.w) Object.assign(P, wayHold(m, A, v)); const t = G.t - P.t0, turn = (a, p = .1) => { A.wy = a; A.wp = p; return abs(wrapA(a - m.look)) < .1 && abs(wrapA(a - m.yaw)) < .7 };
  const to = p => atan2(p[0] - m.pos[0], p[2] - m.pos[2]), slam = () => { P.w = 'slam'; I.atk = 1 };
  if (ENDS[P.w] || P.w in END_OLD) { I.grab = 1; return }
  if (P.w == 'dashTree' || P.w == 'dashWall') {
    const d = dist2(P.p, m.pos), a = to(P.p); if (t > 5) { slam(); return } const on = turn(a);
    if (d < 3 && dashAt(m)) { if (abs(wrapA(a - m.yaw)) < .35) I.atk = 1; else { I.mx = sin(a) * .4; I.mz = cos(a) * .4 } } else { I.mx = sin(a); I.mz = cos(a); I.run = d > 4 ? 1 : 0 } return
  }
  if (P.w == 'thrownTree') { const a = to(P.p); if (turn(a, .02)) I.thr = 1; else { I.mx = sin(a) * .3; I.mz = cos(a) * .3 } if (t > 2.5) slam(); return }
  if (P.w == 'bowled') { const o = G.ents.find(x => x.id == P.id); if (!o || !alive(o) || t > 2.5 || dist(o.pos, m.pos) > 17) { slam(); return } const q = madd(o.pos, o.vel, .3), [a] = lookAt(m, q, 1); if (turn(a, wayLob(m, v, q))) I.thr = 1; else { I.mx = sin(a) * .3; I.mz = cos(a) * .3 } return }
  if (P.w == 'over') { const d = dist2(P.p, m.pos); if (t > 6) { slam(); return } if (d > 1.2 && t < 4.5) { const a = to(P.p); turn(a); I.mx = sin(a); I.mz = cos(a); I.run = 1; return } if (turn(P.a, .12)) I.thr = 1; return }
  if (P.w == 'taken') {
    /* off into the dark with them, away from everybody; then */
    if (v.grabP && hypot(m.pos[0] - v.grabP[0], m.pos[2] - v.grabP[2]) > 26.5 || t > 13) { P.w = waysOf(m)[v.gs || 'f'][r01() < .5 ? 0 : 1]; return }
    go(m, I, [m.pos[0] + sin(P.a) * 12, m.pos[1], m.pos[2] + cos(P.a) * 12], 1, 1); if (A.nogo > G.t - .1 || worldAvoid(m.pos[0] + sin(P.a) * 9, m.pos[2] + cos(P.a) * 9)) { P.a += 1.1; A.nogo = -9 } A.wy = atan2(I.mx, I.mz); A.wp = 0; return
  }
  I.atk = 1;
}
/* a blow would end them, and it ended the last ones like that: it stays its hand, and takes hold of them instead (46c monHitH) */
function waySpare(m, H, how) {
  if (!m.ai || m.human || !(H.life > 0) || !wayUsed(m, how) || (H.wsp > G.t - 20 && H.wsn > 1)) return false;
  H.wsn = H.wsp > G.t - 20 ? H.wsn + 1 : 1; H.wsp = G.t; H.lft = {go: 0, t: G.t + 40}; const A = m.ai; A.tg = H.id; A.sel = G.t + 7; A.wg = G.t + 8; A.rest = 0; return true;
}
/* does it take hold of them instead of striking (50-ai, while it strikes). p: how readily it would anyway */
function wayGrabs(m, A, h, p) {
  if (A.wg > G.t && h.wsp > G.t - 20) return .8; const low = h.life < 42; if (!low) return p;
  return h.state != 'ok' || h.prone ? max(p, wayUsed(m, 'stomp') || wayUsed(m, 'neck') && isPale(m) ? .7 : .4) : max(p, wayUsed(m, 'claw') ? .7 : .3);
}
/* something heavy near by, and somebody to use it on: it fetches it and comes back with it (50-ai, before what it does with a thing in its fist). true: this step is decided */
/* somebody up a silo, on a roof or in a tree: nothing in its hands reaches them, and it ran about below with a bar instead of going up */
const clubHigh = (m, h) => h.pos[1] - m.pos[1] > 4;
function wayClub(m, A, I, h, K, d, tp, face) {
  if (m.state != 'ok' || !m.ground || isShrike(m) && !m.tool/* (its hands are wings: it fetches nothing to hit with) */) return false;
  if (m.tool) {
    A.clP = null; if (m.tool.k == 'boulder' || m.tool.k.startsWith('h_')) return false;/* (too heavy to run with: that is thrown, 50-ai) */
    if (!(A.clT > G.t) || d > 30 || clubHigh(m, h)) return false; face(tp, 1.1); go(m, I, tp, d > 4 ? 1 : 0, 1.6); if (m.anim && m.anim.n == 'bash') { if (!A.clB) A.clB = 1; else if (m.anim.hit && A.clB < 9) { A.clB = 9; if (r01() < .5) A.clT = min(A.clT, G.t + 1.2) } } else if (A.clB == 9) A.clB = 0;
    if (d < 3.1 && K.q == 2 && m.cd <= 0 && !m.anim && abs(wrapA(A.wy - I.yaw)) < .3 && abs(h.pos[1] - m.pos[1]) < 2 && monCanTouch(m, h)) I.atk = 1; return true;
  }
  if (A.clP) {
    if (G.t > A.clE || A.mode != 'strike' && A.mode != 'prowl' || d < 3 || clubHigh(m, h)) { A.clP = null; return false }
    const q = dist2(A.clP, m.pos); go(m, I, A.clP, q > 3 ? 1 : 0, 1.2); A.wy = atan2(A.clP[0] - m.pos[0], A.clP[2] - m.pos[2]); A.wp = -.3; if (q < 2.3) { I.use = 1; if (m.usedE) m.usedE = 0; A.clT = G.t + 9; A.clB = 0; A.clE = min(A.clE, G.t + 1.2) } return true;
  }
  if (A.mode != 'strike' || A.clN > G.t || d < 6 || d > 26 || K.q != 2 || clubHigh(m, h)) return false; A.clN = G.t + 9 + r01() * 9; if (wayUsed(m, 'mb_') || r01() > (isPale(m) ? .3 : isSkin(m) ? .4 : .55)) return false;
  let b = null, bd = 9; for (const i of G.items) if (!i.fly && !i.stuck && NAMES[i.k] && THROWD[i.k] > 10 && abs(i.p[1] - m.pos[1]) < 1.5) { const q = dist2(i.p, m.pos); if (q < bd) { bd = q; b = i.p } }
  if (!isPale(m)) solids(m.pos[0], m.pos[2], bd, c => { for (const r of c.rocks) { const s = max(...r.k), q = hypot(r.x - m.pos[0], r.z - m.pos[2]); if (!r.st && s > .4 && s < 1.02 && q < bd) { bd = q; b = [r.x, r.y, r.z] } } }); const u = hurlSeek(m, tp, bd); if (u) b = [u.x, u.y, u.z];
  if (!b) return false; A.clP = [...b]; A.clE = G.t + 4.5; return true;
}
