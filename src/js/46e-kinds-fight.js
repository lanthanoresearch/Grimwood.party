/* ===== How each kind of monster fights (docs/work/monster-combat.md; owner messages 365, 366) =====
   What a button does is the same for all of them (46c-monster-combat): a quick blow, an attack at a run, somebody on the
   ground, a held attack, a grab and what follows. HOW it is done is each kind's own: MFIGHT below has a row for each input and
   a column for each kind (39b-monsters MTYPES); a kind without a column of its own does it as the Beast does. To give a kind its
   own way: add its column here, and its movements to FMOV.
   0 The Beast: the huge ape. Its movements are in the rig itself (11-rig), its times and numbers in MC (46c).
   2 The Skinwalker has no column yet: as itself it fights as the Beast does, with the arms its own rig gives it (11g); as a person
     it does not come here at all, it hits as people do, only harder (53e-skin-form).
   1 The Pale One: starved, long-armed, sudden. It coils, whips, and is dead still. It is never a weight coming down on them: it
     slashes with stretched fingers, springs on them with all fours, crouches over whoever is down, clings and bites.
   Only the movement, the times and the sound are the kind's; on the wire an attack keeps the name it always had, so a page of
   an older version shows the Beast's movement for it and nothing breaks. */
const MFIGHT = {
  /* mv: the movement; t0: how far into it a blow that follows another begins; chain: when the next may follow; len: how long it
     lasts; from: its hand is there, and not before (46c swipeStep), at: and what it finds; D: its share of what a claw takes (MC); kn: how hard it knocks (.95 and more: off their feet); all before the kind's own share (MTYPES hit) */
  claw: [{from: .26, at: ['che', 'che', 'che'], t0: [0, 0, 0], chain: [.58, .58, .58], len: [.9, .9, .9], kn: [1, 1, 1.35], D: [1, 1, 1]},
    /* the three together last as long as the Beast's three and take as much, but the first two come quick and only stagger;
       after the third it is still for a moment */
    {mv: ['rise', 'face', 'rake'], t0: [0, .06, .04], chain: [.5, .5, .9], len: [.86, .86, 1.12], kn: [.6, .6, 1.3], D: [.88, .74, .76], from: .36, at: ['che', 'nec', 'nec']}],
  /* attack at a run. hop: how it goes for them; ride: the share that is the bite once they are under it */
  barge: [{len: .8}, {mv: 'spring', len: 1.3, miss: .86, wide: 1.05, bite: .4, biteAt: .80}],
  /* somebody on the ground. off: how far behind them it stands; hits: [when, share of the blow, a bite] */
  stomp: [{len: 1, off: .95, side: .34, by: .36}, {mv: 'maul', len: 1.36, off: 1.05, side: 0, by: .24, hits: [[.25, .30, 0], [.42, .33, 0], [.72, .68, 1]]}],
  /* held: dust and shake of it against the Beast's; at: how far in front it comes down; under: they go down where they stand */
  smash: [{fx: 1, at: 2.05}, {mv: 'fold', fx: .4, at: 1.6, under: 1}],
  /* stop: how near it goes to take hold of them */
  grab: [{stop: 1.1}, {mv: 'snatch', stop: 1.5}],
  lift: [{}, {mv: 'cling'}], hold: [{}, {mv: 'cling', go: 'haul'}],
  slam: [{}, {mv: 'shake', fx: .45}], mthrow: [{}, {mv: 'sling'}], kill: [{}, {mv: ['headb', 'throat', 'throat']}],
  bash: [{}, {mv: 'stab'}], throw: [{}, {mv: 'fling'}],
  /* how an AI of this kind goes at somebody on their feet: side, how far round it comes in; then a few quick blows, off again for
     so long, and still for so long [Easy .. Brutal], listening, before it comes again */
  ai: [{}, {side: .75, cuts: [2, 3], off: [.95, .8, .6, .45], still: [1.5, .9, .4, .12]}],
  /* struck; down from a leap */
  hurt: [{}, {mv: 'skit', side: 4.2}], land: [{}, {mv: 'pounce'}],
  /* where a blow lands: what it sounds like [light, hard], and how long the arm hangs on it: a heavy one stops, a thin one goes through */
  hit: [{snd: ['thud', 'crunch'], v: 1, stop: .07}, {snd: ['tear', 'tear'], v: .7, stop: .03}]
};
const mfOf = (m, k) => { const r = MFIGHT[k]; return r[mtypeOf(m)] || r[0] };
/* what killed them, where the Beast's own words would be wrong (46c MON_DIE) */
const MF_DIE = {backhand: 'claw', smash: 'pounce', ram: 'pounce', crush: 'claw', slam: 'neck'};
let mfHow = (m, how) => mfOf(m, 'claw').mv && MF_DIE[how] || how;   // (a kind that moves as the Beast kills as it does)

/* ---------- the movements ----------
   A movement is moments [t, what, how it gets there]; between two of them everything glides, before the first and where nothing
   is said it is the body as it stands or runs. In the rig's scale, from the middle of its feet; A is the side the blow comes from,
   B the other; sideways + is toward A.
   u hips above the ground, f forward, s sideways; p bent forward, r leaning (+ A up), w chest turned (+ A back), h hips turned
   np, ny, nr: the head's nod, turn, tilt; j the jaw; k knees out; q 1 on all fours, 0 not
   A, B, or H for both alike: a hand: ['b', side, up, forward], at the ground under it ['g', side, forward], or on
     who it goes for ['t', side, up, forward, which part]; .d which way its fingers point [side, up, forward]
   FA, FB: a foot [side, up, forward]; eA, eB, eH: the elbow's side
   VA, VB, VH: the same hand as its own eyes see it (first person): out where they are looking, not over or behind them
   How: i gathers speed, o arrives, s both, x snaps (faster than the eye), l even */
const FEASE = {s: u => u * u * (3 - 2 * u), i: u => u * u, o: u => 1 - (1 - u) ** 2.2, x: u => { const q = min(1, u * 1.15); return q * q * q * (q * (6 * q - 15) + 10) }, l: u => u};
const FMOV = {
  /* 1: down on one hand, the other drawn back low by its own foot; then up across them with a flick, and it stays there, stretched */
  rise: [
    [0, {}],
    [.15, {u: .66, f: -.10, p: 1.12, w: .62, h: .25, r: -.18, np: .15, nr: .35, j: .1, k: .8, q: 1, A: ['b', .74, .20, -.42], Ad: [.3, -.5, -.8], eA: [.9, .6, -.6], B: ['g', .44, .62], eB: [1, .8, 0]}, 'o'],
    [.26, {u: .62, f: -.14, p: 1.16, w: .72, h: .3, r: -.22, np: .05, nr: .5, j: .2, k: .9, q: 1, A: ['b', .80, .16, -.52], Ad: [.3, -.5, -.8], eA: [.9, .6, -.6], B: ['g', .44, .62], eB: [1, .8, 0]}, 'l'],
    [.36, {u: .86, f: .22, p: .72, w: -.30, h: -.1, r: .12, np: -.05, nr: -.1, j: .9, k: .6, q: 0, A: ['t', .10, -.05, 0, 'che'], Ad: [-.4, .5, .8], eA: [1, -.4, -.2], B: ['g', .44, .62], eB: [1, .8, 0]}, 'i'],
    [.45, {u: 1.02, f: .20, p: .36, w: -.95, h: -.3, r: .30, np: .2, nr: -.35, j: .7, k: .4, q: 0, A: ['b', -.78, 1.95, .62], VA: ['b', -.30, 1.66, 1.34], Ad: [-.5, .8, .3], eA: [.7, .3, .6], B: ['b', .60, .42, .10], Bd: [.3, -.9, -.2], eB: [1, .2, -.5]}, 'o'],
    [.60, {u: 1.0, f: .18, p: .38, w: -.98, h: -.3, r: .30, np: .25, nr: -.45, j: .5, k: .4, q: 0, A: ['b', -.80, 1.98, .60], VA: ['b', -.34, 1.68, 1.32], Ad: [-.5, .8, .3], eA: [.7, .3, .6], B: ['b', .62, .40, .06], Bd: [.3, -.9, -.2], eB: [1, .2, -.5]}, 'l'],
    [.86, {}, 's']],
  /* 2: the other arm, cocked back at the height of their face, elbow high; flat across it, the body flung round after the hand */
  face: [
    [.04, {}],
    [.21, {u: .94, f: -.12, p: .30, w: .95, h: .3, r: .16, np: .12, ny: 0, nr: .4, j: .3, k: .5, q: 0, A: ['b', .92, 1.62, -.62], VA: ['b', .66, 1.62, 1.16], Ad: [.6, .5, -.5], eA: [.7, .9, -.4], B: ['b', .40, .74, .62], Bd: [-.2, -.6, .7], eB: [1, .2, 0]}, 'o'],
    [.265, {u: .92, f: -.14, p: .30, w: 1.05, h: .34, r: .18, np: .12, ny: 0, nr: .5, j: .4, k: .5, q: 0, A: ['b', .92, 1.66, -.70], VA: ['b', .72, 1.66, 1.10], Ad: [.6, .5, -.5], eA: [.7, .9, -.4], B: ['b', .40, .70, .62], Bd: [-.2, -.6, .7], eB: [1, .2, 0]}, 'l'],
    [.36, {u: .90, f: .24, p: .58, w: -.20, h: 0, r: 0, np: 0, nr: 0, j: .9, k: .5, q: 0, A: ['t', .12, .02, .02, 'hea'], Ad: [-.7, .05, .7], eA: [1, .5, .1], B: ['b', .56, .60, .10], Bd: [.3, -.8, -.3], eB: [1, .3, -.4]}, 'i'],
    [.44, {u: .84, f: .26, p: .80, w: -1.05, h: -.35, r: -.2, np: -.1, ny: .1, nr: -.4, j: .6, k: .6, q: 0, A: ['b', -.95, .96, .42], VA: ['b', -.62, 1.20, 1.30], Ad: [-.9, -.2, -.2], eA: [.4, .3, .9], B: ['b', .74, .62, -.40], Bd: [.4, -.7, -.6], eB: [1, .4, -.4]}, 'o'],
    [.62, {u: .82, f: .24, p: .84, w: -1.08, h: -.35, r: -.2, np: -.15, ny: .15, nr: -.5, j: .4, k: .6, q: 0, A: ['b', -.96, .92, .38], VA: ['b', -.70, 1.16, 1.26], Ad: [-.9, -.2, -.2], eA: [.4, .3, .9], B: ['b', .76, .60, -.42], Bd: [.4, -.7, -.6], eB: [1, .4, -.4]}, 'l'],
    [.86, {}, 's']],
  /* 3: up on its toes, both arms high; both hands down the front of them, and it is on all fours at their feet, looking up, not moving */
  rake: [
    [.04, {}],
    [.24, {u: 1.13, f: -.06, p: -.12, w: 0, r: 0, np: .75, nr: 0, j: .9, k: .3, q: 0, H: ['b', .46, 2.72, .16], VH: ['b', .42, 1.52, 1.34], Hd: [.1, .75, .6], eH: [1, .3, .2]}, 'o'],
    [.275, {u: 1.14, f: -.08, p: -.16, w: 0, r: 0, np: .8, nr: 0, j: 1, k: .3, q: 0, H: ['b', .50, 2.76, .08], VH: ['b', .44, 1.58, 1.32], Hd: [.1, .8, .5], eH: [1, .3, .2]}, 'l'],
    [.365, {u: .96, f: .30, p: .62, w: 0, r: 0, np: .1, nr: 0, j: 1, k: .5, q: 0, H: ['t', .13, .10, .02, 'nec'], Hd: [-.1, -.55, .8], eH: [1, .4, 0]}, 'i'],
    [.47, {u: .60, f: .22, p: 1.26, w: 0, r: 0, np: -.35, nr: 0, j: .6, k: 1, q: 1, H: ['g', .34, 1.02], Hd: [0, -.35, 1], eH: [1, .9, -.1]}, 'o'],
    [.92, {u: .56, f: .20, p: 1.28, w: 0, r: 0, np: -.5, nr: .45, j: .15, k: 1, q: 1, H: ['g', .34, 1.02], Hd: [0, -.35, 1], eH: [1, .9, -.1]}, 's'],
    [1.12, {}, 's']],
  /* at a run: gathers, and is on them with hands and feet at once; then it rides them down and has its teeth in them (at .30 it has
     them: palePounce holds the movement there until it does) */
  spring: [
    [0, {}],
    [.09, {u: .50, f: -.05, p: 1.2, np: -.3, j: .4, k: 1, q: 1, H: ['b', .40, .22, .20], Hd: [0, -.4, 1], eH: [1, .8, -.3]}, 'o'],
    [.20, {u: 1.02, f: .15, p: .95, np: -.25, j: 1, k: 1, q: 0, H: ['b', .52, 1.42, 1.25], Hd: [.1, .15, 1], eH: [1, .5, 0], FA: [.36, .62, .42], FB: [.36, .54, .30]}, 's'],
    [.30, {u: 1.00, f: .20, p: .80, np: 0, j: 1, k: 1, q: 0, H: ['t', .20, .16, 0, 'che'], Hd: [-.3, -.1, 1], eH: [1, .6, 0], FA: [.30, .60, .66], FB: [.30, .52, .60]}, 's'],
    [.52, {u: .54, f: .08, p: 1.22, np: .8, j: .5, k: 1, q: 1, H: ['t', .24, .10, .04, 'che'], Hd: [-.2, -.7, .6], eH: [1, 1, 0], FA: [.42, .10, -.06], FB: [.42, .10, -.16]}, 's'],
    [.73, {u: .60, f: .02, p: 1.10, np: .4, j: 1.1, k: 1, q: 1, H: ['t', .24, .10, .04, 'che'], Hd: [-.2, -.7, .6], eH: [1, 1, 0], FA: [.42, .10, -.06], FB: [.42, .10, -.16]}, 'o'],
    [.81, {u: .46, f: .14, p: 1.40, np: 1.3, j: .2, k: 1, q: 1, H: ['t', .24, .10, .04, 'che'], Hd: [-.2, -.7, .6], eH: [1, 1, 0], FA: [.42, .10, -.06], FB: [.42, .10, -.16]}, 'i'],
    [1.06, {u: .48, f: .12, p: 1.38, np: 1.2, j: .15, k: 1, q: 1, shake: .5, H: ['t', .24, .10, .04, 'che'], Hd: [-.2, -.7, .6], eH: [1, 1, 0], FA: [.42, .10, -.06], FB: [.42, .10, -.16]}, 'l'],
    [1.3, {q: 1}, 's']],
  /* sprang and had nobody: down on all fours, sliding */
  spring0: [
    [0, {}],
    [.09, {u: .50, f: -.05, p: 1.2, np: -.3, j: .4, k: 1, q: 1, H: ['b', .40, .22, .20], Hd: [0, -.4, 1], eH: [1, .8, -.3]}, 'o'],
    [.20, {u: 1.02, f: .15, p: .95, np: -.25, j: 1, k: 1, q: 0, H: ['b', .52, 1.42, 1.25], Hd: [.1, .15, 1], eH: [1, .5, 0], FA: [.36, .62, .42], FB: [.36, .54, .30]}, 's'],
    [.40, {u: .86, f: .12, p: 1.1, np: -.35, j: .8, k: 1, q: 0, H: ['b', .44, .62, 1.10], Hd: [0, -.5, 1], eH: [1, .8, 0], FA: [.38, .34, .10], FB: [.38, .30, .0]}, 's'],
    [.52, {u: .50, f: .02, p: 1.28, np: -.5, j: .3, k: 1, q: 1, H: ['g', .46, .86], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 'i'],
    [.86, {q: 1}, 's']],
  /* somebody on the ground: over them, face to face; one hand, the other, then the teeth, and the head shaken */
  maul: [
    [0, {}],
    [.13, {u: .66, f: .02, p: 1.12, w: .35, r: -.1, np: .7, nr: .3, j: .5, k: 1, q: 1, A: ['b', .62, 1.36, .62], Ad: [.1, .5, .7], eA: [1, .7, -.3], B: ['t', -.20, .10, .04, 'che'], Bd: [-.1, -.8, .5], eB: [1, 1, 0]}, 'o'],
    [.25, {u: .56, f: .10, p: 1.26, w: -.25, r: .1, np: .95, nr: -.1, j: .7, k: 1, q: 1, A: ['t', .06, .10, .02, 'che'], Ad: [-.3, -.8, .5], eA: [1, .8, 0], B: ['t', -.22, .10, .02, 'che'], Bd: [-.1, -.8, .5], eB: [1, 1, 0]}, 'i'],
    [.34, {u: .62, f: .04, p: 1.16, w: -.45, r: .15, np: .8, nr: -.35, j: .5, k: 1, q: 1, A: ['t', -.10, .10, -.22, 'che'], Ad: [-.3, -.8, -.1], eA: [1, .8, 0], B: ['b', .60, 1.30, .60], Bd: [.1, .5, .7], eB: [1, .7, -.3]}, 's'],
    [.42, {u: .54, f: .10, p: 1.28, w: .25, r: -.1, np: .95, nr: .1, j: .7, k: 1, q: 1, A: ['t', .22, .10, -.04, 'che'], Ad: [-.1, -.8, .5], eA: [1, 1, 0], B: ['t', .02, .10, .06, 'che'], Bd: [-.3, -.8, .5], eB: [1, .8, 0]}, 'i'],
    [.58, {u: .70, f: -.02, p: .98, w: 0, r: 0, np: .45, nr: .2, j: 1.15, k: 1, q: 1, H: ['t', .24, .10, -.02, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 'o'],
    [.72, {u: .46, f: .16, p: 1.42, w: 0, r: 0, np: 1.3, nr: 0, j: .15, k: 1, q: 1, H: ['t', .24, .10, -.02, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 'i'],
    [.90, {u: .48, f: .14, p: 1.38, w: 0, r: 0, np: 1.2, nr: 0, j: .1, k: 1, q: 1, shake: .8, H: ['t', .24, .10, -.02, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 'l'],
    [1.0, {u: .62, f: .0, p: 1.05, w: 0, r: 0, np: -.35, nr: .3, j: .3, k: 1, q: 1, H: ['t', .24, .10, -.02, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 'x'],
    [1.2, {u: .61, f: .0, p: 1.05, w: 0, r: 0, np: -.4, nr: -.4, j: .2, k: 1, q: 1, H: ['t', .24, .10, -.02, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 'l'],
    [1.36, {q: 1}, 's']],
  /* held: it unfolds, taller than it ever stands, the arms out wide and hanging from the wrists, and sways (rear); let go, it folds up
     over them, arms and all, down to the ground (fold: times from there) */
  rear: [
    [0, {}],
    [.12, {u: .74, f: -.10, p: 1.0, np: .1, j: .1, k: .7, q: 0, H: ['b', .50, .34, .34], Hd: [0, -.9, .3], eH: [1, .5, -.3]}, 'o'],
    [.42, {u: 1.18, f: -.08, p: -.22, np: .85, nr: .15, j: .7, k: .2, q: 0, H: ['b', 1.12, 2.30, .12], VH: ['b', .58, 1.44, 1.34], Hd: [.35, -.5, .75], eH: [.4, .9, -.3]}, 's'],
    [1.1, {u: 1.20, f: -.10, p: -.28, np: .95, nr: -.25, j: 1.1, k: .2, q: 0, H: ['b', 1.05, 2.52, .10], VH: ['b', .52, 1.46, 1.34], Hd: [.25, -.4, .9], eH: [.4, .9, -.3]}, 'l'],
    [9, {u: 1.20, f: -.10, p: -.28, np: .95, nr: -.25, j: 1.1, k: .2, q: 0, H: ['b', 1.05, 2.52, .10], VH: ['b', .52, 1.46, 1.34], Hd: [.25, -.4, .9], eH: [.4, .9, -.3]}, 'l']],
  fold: [
    [0, {u: 1.20, f: -.10, p: -.28, np: .95, nr: 0, j: 1.1, k: .2, q: 0, H: ['b', 1.05, 2.52, .10], VH: ['b', .52, 1.46, 1.34], Hd: [.25, -.4, .9], eH: [.4, .9, -.3]}],
    [.13, {u: 1.02, f: .22, p: .45, np: .5, nr: 0, j: 1.1, k: .5, q: 0, H: ['b', .80, 1.85, 1.05], Hd: [-.3, -.4, .9], eH: [1, .5, .1]}, 'i'],
    [.24, {u: .56, f: .34, p: 1.32, np: .9, nr: 0, j: .9, k: 1, q: 1, H: ['g', .30, 1.36], Hd: [-.35, -.55, .7], eH: [1, .7, .1]}, 'l'],
    [.34, {u: .52, f: .34, p: 1.44, np: 1.3, nr: 0, j: .2, k: 1, q: 1, H: ['g', .22, 1.10], Hd: [-.6, -.5, .1], eH: [1, .8, .1]}, 'o'],
    [.60, {u: .52, f: .32, p: 1.42, np: 1.2, nr: 0, j: .2, k: 1, q: 1, shake: .5, H: ['g', .22, 1.10], Hd: [-.6, -.5, .1], eH: [1, .8, .1]}, 'l'],
    [.85, {}, 's']],
  /* the grab: low, both arms shot out at once, long as they are */
  snatch: [
    [0, {}],
    [.16, {u: .68, f: -.12, p: 1.02, np: -.1, nr: .4, j: .2, k: .8, q: 0, H: ['b', .46, .62, .02], Hd: [.1, -.1, 1], eH: [1, .4, -.6]}, 'o'],
    [.27, {u: .66, f: -.14, p: 1.04, np: -.15, nr: .5, j: .3, k: .8, q: 0, H: ['b', .48, .62, -.06], Hd: [.1, -.1, 1], eH: [1, .4, -.6]}, 'l'],
    [.36, {u: .80, f: .30, p: .86, np: -.05, nr: 0, j: 1, k: .6, q: 0, H: ['t', .17, .02, .10, 'che'], Hd: [-.5, 0, .9], eH: [1, .3, 0]}, 'i'],
    [.52, {u: .84, f: .10, p: .78, np: 0, nr: 0, j: .5, k: .6, q: 0, H: ['b', .10, .95, .62], Hd: [-.8, -.1, .3], eH: [1, .3, -.2]}, 'o'],
    [.85, {}, 's']],
  /* somebody in its arms: pulled in against it, the arms right round them, its mouth at their neck. hug: where their chest is */
  cling: [
    [0, {u: .86, f: .06, p: .84, np: .1, nr: 0, j: .6, k: .6, q: 0, H: ['v', .04, .02, .16], Hd: [-.9, 0, -.1], eH: [1, .2, .2], hug: [0, .86, .86]}],
    [.30, {u: .98, f: -.06, p: .92, w: .12, np: .42, ny: -.25, nr: .55, j: .75, k: .5, q: 0, A: ['v', -.16, .16, .15], Ad: [-.9, .1, -.3], B: ['v', -.18, -.10, .16], Bd: [-.9, -.2, -.3], eH: [1, .35, .3], hug: [0, 1.0, .66]}, 'o'],
    [.5, {u: 1.0, f: -.08, p: .94, w: .14, np: .5, ny: -.3, nr: .6, j: .35, k: .5, q: 0, A: ['v', -.16, .16, .15], Ad: [-.9, .1, -.3], B: ['v', -.18, -.10, .16], Bd: [-.9, -.2, -.3], eH: [1, .35, .3], hug: [0, 1.0, .66]}, 's']],
  /* walking off with them: by a leg, along the ground behind it */
  haul: [
    [0, {}],
    [.35, {u: .98, f: .10, p: .62, w: .55, h: .15, r: -.12, np: -.05, ny: .1, nr: .2, k: .4, q: 0, A: ['b', .34, .58, -.52], Ad: [-.1, -.7, -.7], eA: [.9, .3, -.6], B: ['b', .52, .52, .46], Bd: [0, -.8, .5], eB: [1, .3, -.2], hug: [.30, .40, -.62], leg: 1}, 's']],
  /* its teeth in them, shaken like a dog shakes a rat; then snapped down onto the ground */
  shake: [
    [0, {u: 1.0, f: -.08, p: .94, np: .5, ny: -.3, nr: .6, j: .35, k: .5, q: 0, A: ['v', -.16, .16, .15], B: ['v', -.18, -.10, .16], eH: [1, .35, .3], hug: [0, 1.0, .66]}],
    [.10, {u: .90, f: -.04, p: .98, w: .5, r: .15, np: .75, ny: .2, nr: .2, j: .1, k: .8, q: 0, A: ['v', -.14, .14, .13], B: ['v', -.16, -.08, .14], eH: [1, .5, .2], hug: [.38, .98, .60]}, 's'],
    [.20, {u: .88, f: -.04, p: .98, w: -.55, r: -.15, np: .75, ny: -.2, nr: -.2, j: .1, k: .8, q: 0, A: ['v', -.14, .14, .13], B: ['v', -.16, -.08, .14], eH: [1, .5, .2], hug: [-.40, .98, .60]}, 's'],
    [.30, {u: .90, f: -.04, p: .96, w: .55, r: .15, np: .75, ny: .2, nr: .2, j: .1, k: .8, q: 0, A: ['v', -.14, .14, .13], B: ['v', -.16, -.08, .14], eH: [1, .5, .2], hug: [.42, 1.0, .58]}, 's'],
    [.40, {u: 1.02, f: -.10, p: .60, w: -.4, r: -.1, np: .2, ny: 0, nr: 0, j: .1, k: .6, q: 0, A: ['v', -.14, .14, .13], B: ['v', -.16, -.08, .14], eH: [1, .5, .2], hug: [-.20, 1.30, .56]}, 'o'],
    [.50, {u: .60, f: .16, p: 1.30, w: .1, np: .3, nr: 0, j: .3, k: 1, q: 0, H: ['v', .12, .04, .06], Hd: [-.3, -.9, .2], eH: [1, .8, 0], hug: [0, .34, .98]}, 'i'],
    [.72, {u: .56, f: .12, p: 1.30, np: -.1, nr: .4, j: .8, k: 1, q: 1, H: ['g', .36, .96], Hd: [0, -.4, 1], eH: [1, 1, 0]}, 'o'],
    [1.1, {}, 's']],
  /* rid of them: drawn round behind it low by an arm, a jerk of the whole body, gone */
  sling: [
    [0, {u: 1.0, f: -.08, p: .94, np: .5, ny: -.3, nr: .6, j: .35, k: .5, q: 0, A: ['v', -.16, .16, .15], B: ['v', -.18, -.10, .16], eH: [1, .35, .3], hug: [0, 1.0, .66]}],
    [.24, {u: .78, f: -.05, p: .92, w: 1.0, h: .4, r: -.2, np: -.05, ny: 0, nr: .2, j: .4, k: .8, q: 0, A: ['v', 0, .06, .10], B: ['v', .02, .02, .12], eA: [1, .4, -.4], eB: [.5, .5, .8], hug: [.66, .70, .10]}, 's'],
    [.29, {u: .76, f: -.08, p: .94, w: 1.1, h: .45, r: -.2, np: -.05, ny: 0, nr: .2, j: .5, k: .8, q: 0, A: ['v', 0, .06, .10], B: ['v', .02, .02, .12], eA: [1, .4, -.4], eB: [.5, .5, .8], hug: [.68, .68, -.02]}, 'l'],
    [.42, {u: .94, f: .22, p: .60, w: -.55, h: -.2, r: .1, np: 0, ny: .2, nr: 0, j: 1, k: .5, q: 0, H: ['v', .10, .02, .02], Hd: [-.2, .2, 1], eH: [1, .2, 0], hug: [-.02, 1.12, 1.10]}, 'i'],
    [.54, {u: .86, f: .24, p: .86, w: -1.0, h: -.35, r: 0, np: -.1, ny: .1, nr: -.3, j: .7, k: .6, q: 0, A: ['b', -.80, .96, .80], Ad: [-.8, -.2, .5], eA: [.6, .4, .6], B: ['b', .72, .60, -.30], Bd: [.4, -.7, -.5], eB: [1, .4, -.4]}, 'o'],
    [1.0, {}, 's']],
  /* the end of somebody: down on the ground under it, its teeth at the throat, the head shaken, then still */
  throat: [
    [0, {u: .98, f: -.06, p: .92, np: .4, nr: .5, j: .5, k: .5, q: 0, H: ['v', .10, .04, .12], eH: [1, .35, .3]}],
    [.45, {u: .66, f: .06, p: 1.18, np: .8, nr: 0, j: .6, k: 1, q: 1, H: ['t', .22, .08, 0, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 's'],
    [1.3, {u: .76, f: -.04, p: .94, np: .5, nr: .55, j: 1.0, k: 1, q: 1, H: ['t', .22, .08, 0, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 's'],
    [1.75, {u: .74, f: -.06, p: .92, np: .45, nr: -.4, j: 1.2, k: 1, q: 1, H: ['t', .22, .08, 0, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 'l'],
    [1.9, {u: .46, f: .16, p: 1.42, np: 1.35, nr: 0, j: .2, k: 1, q: 1, H: ['t', .22, .08, 0, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 'i'],
    [2.7, {u: .48, f: .14, p: 1.38, np: 1.3, nr: 0, j: .1, k: 1, q: 1, shake: 1.2, H: ['t', .22, .08, 0, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 's'],
    [2.86, {u: .80, f: -.10, p: .82, np: .5, nr: .3, j: .3, k: 1, q: 1, H: ['t', .22, .08, 0, 'che'], Hd: [-.1, -.8, .5], eH: [1, 1, 0]}, 's'],
    [3.4, {u: .80, f: -.10, p: .80, np: .1, nr: -.4, j: .2, k: 1, q: 1, H: ['g', .40, .62], Hd: [0, -.4, 1], eH: [1, 1, 0]}, 'l'],
    [3.7, {}, 's']],
  /* the same standing, them in its arms, its mouth over their head */
  headb: [
    [0, {u: 1.0, f: -.08, p: .94, np: .5, ny: -.3, nr: .6, j: .35, k: .5, q: 0, A: ['v', -.16, .16, .15], B: ['v', -.18, -.10, .16], eH: [1, .35, .3], hug: [0, 1.0, .66]}],
    [1.2, {u: 1.04, f: -.12, p: .78, np: .3, ny: .2, nr: -.4, j: .7, k: .5, q: 0, A: ['v', -.16, .12, .15], B: ['v', -.18, -.10, .16], eH: [1, .35, .3], hug: [0, 1.02, .70]}, 's'],
    [2.0, {u: 1.10, f: -.10, p: .66, np: .5, ny: 0, nr: 0, j: 1.25, k: .4, q: 0, A: ['v', -.16, .12, .15], B: ['v', -.18, -.10, .16], eH: [1, .45, .3], hug: [0, 1.0, .72]}, 's'],
    [2.35, {u: 1.0, f: -.02, p: .92, np: .55, ny: 0, nr: 0, j: .15, k: .4, q: 0, shake: .4, A: ['v', -.16, .12, .15], B: ['v', -.18, -.10, .16], eH: [1, .45, .3], hug: [0, 1.0, .72]}, 'i'],
    [2.75, {u: 1.02, f: -.10, p: .74, np: .3, ny: 0, nr: 0, j: .1, k: .4, q: 0, shake: 1, A: ['v', -.16, .12, .15], B: ['v', -.18, -.10, .16], eH: [1, .45, .3], hug: [0, 1.0, .70]}, 'l'],
    [3.1, {u: .98, f: -.06, p: .70, np: .1, nr: .5, j: .2, k: .4, q: 0, H: ['v', .2, 0, .02], eH: [1, .3, 0], hug: [0, .96, .72]}, 's'],
    [3.7, {}, 's']],
  /* a thing in its fist is a sting: overarm and down into them, and out again */
  stab: [
    [0, {}],
    [.17, {u: .92, f: -.12, p: .36, w: .7, h: .2, r: .2, np: .3, nr: .4, j: .3, k: .5, q: 0, A: ['b', .56, 2.20, -.10], eA: [1, .7, -.2], B: ['b', .42, .86, .64], Bd: [-.1, -.2, 1], eB: [1, .2, 0]}, 'o'],
    [.30, {u: .80, f: .28, p: .84, w: -.35, h: -.1, r: -.1, np: .05, nr: 0, j: .9, k: .7, q: 0, A: ['t', .10, .14, -.04, 'che'], Ad: [-.1, -.5, .9], eA: [1, .8, 0], B: ['b', .60, .62, .06], Bd: [.3, -.8, -.2], eB: [1, .3, -.4]}, 'i'],
    [.40, {u: .78, f: .20, p: .90, w: -.3, h: -.1, r: -.1, np: 0, nr: -.4, j: .6, k: .7, q: 0, A: ['b', .16, .98, .92], Ad: [-.1, -.4, .9], eA: [1, .8, 0], B: ['b', .60, .60, .02], Bd: [.3, -.8, -.2], eB: [1, .3, -.4]}, 'l'],
    [.50, {u: .82, f: .04, p: .80, w: .4, h: .1, np: .1, nr: -.4, j: .4, k: .7, q: 0, A: ['b', .58, 1.10, .16], Ad: [0, -.2, 1], eA: [1, .5, -.5], B: ['b', .52, .58, .34], Bd: [.1, -.8, .3], eB: [1, .3, -.3]}, 'x'],
    [.8, {}, 's']],
  /* and is flung low, from the side, the arm like a whip */
  fling: [
    [0, {}],
    [.18, {u: .78, f: -.10, p: .84, w: 1.0, h: .3, r: -.15, np: -.05, ny: 0, nr: .3, j: .2, k: .7, q: 0, A: ['b', 1.0, .78, -.50], Ad: [.5, -.2, -.7], eA: [.5, .5, .7], B: ['b', .30, .64, .72], Bd: [-.2, -.5, .8], eB: [1, .4, 0]}, 'o'],
    [.31, {u: .84, f: .20, p: .70, w: -.4, h: -.1, r: .1, np: 0, nr: 0, j: .8, k: .6, q: 0, A: ['b', .30, 1.30, 1.22], Ad: [-.4, .2, .9], eA: [1, .3, .1], B: ['b', .60, .56, .0], Bd: [.3, -.8, -.3], eB: [1, .3, -.4]}, 'i'],
    [.40, {u: .82, f: .22, p: .82, w: -1.05, h: -.3, r: 0, np: -.1, ny: .1, nr: -.3, j: .5, k: .6, q: 0, A: ['b', -.86, 1.24, .56], Ad: [-.9, .1, .1], eA: [.5, .3, .7], B: ['b', .72, .56, -.32], Bd: [.4, -.7, -.5], eB: [1, .4, -.4]}, 'o'],
    [.85, {}, 's']],
  /* struck: it jerks away and down onto its hands, scuttles to the side, and is up again looking for who it was */
  skit: [
    [0, {}],
    [.045, {u: .84, p: .60, w: -.5, r: .34, np: -.55, ny: .7, nr: .6, j: 1, k: .6, H: ['b', .62, 1.10, .50], Hd: [.3, .5, .8], eH: [1, .6, -.3]}, 'x'],
    [.13, {u: .54, p: 1.24, w: .15, r: -.22, np: -.45, ny: -.3, nr: -.6, j: .7, k: 1, q: 1, H: ['g', .52, .66], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 'x'],
    [.30, {u: .56, p: 1.22, w: -.1, r: .12, np: -.5, ny: .3, nr: .4, j: .3, k: 1, q: 1, H: ['g', .50, .66], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 'l'],
    [.55, {}, 's']],
  /* down from a leap: flat to the ground on hands and feet, knees and elbows up, still for a breath */
  pounce: [
    [0, {u: .72, p: 1.15, np: -.3, j: .5, k: .8, q: 1, H: ['g', .42, .86], Hd: [0, -.35, 1], eH: [1, 1, 0]}],
    [.10, {u: .65, p: 1.34, np: -.6, j: .7, k: .8, q: 1, H: ['g', .42, .86], Hd: [0, -.35, 1], eH: [1, 1.2, 0]}, 'o'],
    [.28, {u: .66, p: 1.32, np: -.65, nr: .35, j: .2, k: .8, q: 1, H: ['g', .42, .86], Hd: [0, -.35, 1], eH: [1, 1.2, 0]}, 's'],
    [.50, {}, 's']]
};
/* the same for every moment that says H, Hd or eH */
const moveBoth = k => { for (const f of FMOV[k]) { const c = f[1]; for (const [h, a, b] of [['H', 'A', 'B'], ['VH', 'VA', 'VB'], ['Hd', 'Ad', 'Bd'], ['eH', 'eA', 'eB']]) if (c[h]) { c[a] = c[a] || c[h]; c[b] = c[b] || c[h] } } };
for (const k in FMOV) moveBoth(k);

/* ---------- what it is doing now: the movement, how far into it, and who for ---------- */
function fightNow(R, e, dt) {
  const a = e.anim, ti = mtypeOf(e) || (R.pale ? 1 : 0), en = wayMove(e); if (en) return en;/* 46f */ if (!ti || e.carryBig || e.wsw || e.state == 'tree' || !/^(ok|hold|kill)$/.test(e.state)) { R.fT = null; return null }
  const row = k => { const r = MFIGHT[k]; return r && r[ti] || {} }, arm = a && a.arm != null ? a.arm : 1;
  if (e.state == 'kill') { const m = row('kill').mv; return m ? {k: m[e.kv] || m[0], t: a ? a.t || 0 : 0, arm: 1, v: e.vic} : null }
  if (e.state == 'hold' || a && (a.n == 'slam' || a.n == 'mthrow')) {
    if (a && a.n != 'lift') { const m = row(a.n).mv; return m ? {k: m, t: a.t || 0, arm: 1, v: e.vic} : null }
    /* carried off: by a leg, once it is really walking */
    const v = hypot(e.vel[0], e.vel[2]), H = row('hold'); if (!H.mv) return null;
    R.hlT = (e.st || 0) < .1 ? 0 : clamp((R.hlT || 0) + (v > .7 ? dt : -dt), 0, .5); R.hl = R.hl ? R.hlT > .05 : R.hlT > .3; if ((e.st || 0) < .1) R.hl = false;
    if (R.hl) { R.hlS = (R.hlS || 0) + dt; return {k: H.go, t: R.hlS, arm: 1, v: e.vic} }
    R.hlS = 0; return {k: H.mv, t: a ? a.t || 0 : 9, arm: 1, v: e.vic};
  }
  R.hl = false; R.hlT = 0;
  if (a) {
    const M = row(a.n), t = a.cx != null ? a.cx * cxK(a) : a.t || 0;
    if (a.n == 'claw') return M.mv && a.v ? {k: M.mv[a.v - 1], t, arm, v: a.tg} : null;
    if (a.n == 'smash') return M.mv ? a.rel == null || a.t < a.rel ? {k: 'rear', t, arm, v: null} : {k: 'fold', t: a.t - a.rel, arm, v: null} : null;
    if (a.n == 'barge') return M.mv ? {k: a.vid != null ? M.mv : M.mv + '0', t, arm, v: a.vid} : null;
    return M.mv ? {k: M.mv, t, arm: a.n == 'bash' || a.n == 'throw' ? 1 : a.leg != null ? a.leg : arm, v: a.vid ?? a.tg} : null;
  }
  /* struck, or just down from a leap: the body's own answer to it, on every page by itself */
  if (R.mix > 0) { R.fT = null; return null }   // (still getting up)
  const S = R.fT || (R.fT = {s: e.stag || 0, k: null, t: 0, air: 0}), up = !e.ground;
  S.t += dt; S.air = up ? S.air + dt : S.air;
  if ((e.stag || 0) > S.s + .04 && !up && row('hurt').mv) { S.k = 'hurt'; S.t = 0; S.arm = e.vel[0] * cos(e.yaw) - e.vel[2] * sin(e.yaw) > 0 ? 1 : 0 }
  S.s = e.stag || 0;
  if (!up && S.air > .22 && row('land').mv) { S.k = 'land'; S.t = 0; S.arm = 1 } if (!up) S.air = 0;
  if (up) { S.k = null; return null }
  if (S.k) { const mv = row(S.k).mv, K = FMOV[mv]; if (S.t < K[K.length - 1][0]) return {k: mv, t: S.t, arm: S.arm, v: null}; S.k = null }
  return null;
}
/* the moment of the movement: R.F = {c0, c1: the two moments it is between, u: how far from one to the other} */
Rig.prototype.fight = function (e, dt) {
  let N = this.mon && !this.rag ? fightNow(this, e, dt) : null; const O = this.F;
  if (N && !FMOV[N.k]) N = null;   // (a movement nobody knows, heard over the network in the moment a monster changes hands: the ordinary body, not a stopped picture)
  if (!N) { if (!O) return null; if (!O.end) { O.end = 1; O.tb = 0; O.fr = O.at } O.tb += dt; O.u = 0; O.c0 = O.c1 = {}; if (O.tb >= .16 || !/^(ok|hold|kill)$/.test(e.state)) { this.F = null; return null } O.sh = 0; return O }
  const K = FMOV[N.k]; let i = 0; while (i < K.length - 1 && N.t >= K[i + 1][0]) i++;
  const j = min(i + 1, K.length - 1), a = K[i], b = K[j], u = j == i ? 1 : clamp((N.t - a[0]) / (b[0] - a[0])), F = O || {};
  /* another movement than a moment ago (or this one from the start): out of the pose it was in, quickly */
  if (!O || O.end || O.k != N.k || N.t < O.t - .06) { F.fr = O ? O.at : this.ha && this.ha[0] && this.ha[1] ? {n: {}, a: this.ha.map(q => [...q])} : null; F.tb = 0; F.at = null; F.g = [null, null]; F.end = 0 } else F.tb += dt;
  F.k = N.k; F.t = N.t; F.sa = N.arm ? -1 : 1; F.c0 = N.t < K[0][0] ? {} : a[1]; F.c1 = N.t < K[0][0] ? {} : b[1]; F.u = FEASE[b[2] || 's'](u);
  F.V = N.v != null ? G.ents && G.ents.find(x => x.id === N.v) : null; F.sh = lerp(F.c0.shake || 0, F.c1.shake || 0, F.u);
  F.q = (F.u < .5 ? F.c0 : F.c1).q;
  return this.F = F;
};
/* is it on all fours now? A blow of its own says so itself */
const fightLow = (R, e, v) => R.F && !R.F.end && R.F.q != null ? R.F.q > .5 : !!paleLow(R, e, v);
/* one number of the pose: between the two moments; where a moment does not say, the body's own (b) */
const fNum = (F, k, b) => lerp(F.c0[k] ?? b, F.c1[k] ?? b, F.u);
/* (a blow that follows another starts where that one ended, often on its other side) */
const FQUICK = /^(face|rake)$/, fMixT = F => F.end ? .16 : F.k == 'rear' ? .22 : F.k == 'pounce' || FQUICK.test(F.k) ? .14 : .11;
const fMix = F => F.fr ? smooth(0, fMixT(F), F.tb) : 1;
/* the body: [turned, bent, leaning, hips turned, hips] */
Rig.prototype.fightBody = function (e, cy, cp, pr, hipY, pel, fw, lf) {
  const F = this.F, yaw = e.yaw, x = e.pos[0], z = e.pos[2], y = this.hy, rel = [pel[0] - x, pel[1] - y, pel[2] - z], sa = F.sa, c = this.clk;
  const B = {w: wrapA(cy - yaw), h: wrapA(hipY - yaw), p: cp, r: pr, s: rel[0] * lf[0] + rel[2] * lf[2], u: rel[1], f: rel[0] * fw[0] + rel[2] * fw[2]};
  const v = F.end ? {...B} : {w: sa * fNum(F, 'w', sa * B.w), h: sa * fNum(F, 'h', sa * B.h), p: fNum(F, 'p', B.p), r: sa * fNum(F, 'r', sa * B.r), s: sa * fNum(F, 's', sa * B.s), u: fNum(F, 'u', B.u), f: fNum(F, 'f', B.f)};
  /* the head shaken goes through the shoulders; and it is never quite still */
  if (F.sh) { v.w += F.sh * .16 * sin(c * 31); v.r += F.sh * .10 * sin(c * 31 + 1) }
  if (F.fr && !F.fr.b) F.fr.b = {...B};   // (out of the body's own pose)
  const m = fMix(F), o = F.fr && F.fr.b; if (o) for (const k in v) v[k] = lerp(o[k], v[k], m);
  (F.now = {b: v, a: [], l: []}).n = {}; F.at0 = F.at; F.at = F.now;
  return [yaw + v.w, v.p, v.r, yaw + v.h, [x + lf[0] * v.s + fw[0] * v.f, y + v.u, z + lf[2] * v.s + fw[2] * v.f]];
};
/* the head: [nod, turn, tilt], and the jaw in F.jaw */
Rig.prototype.fightHead = function (hp, hy, hr, jaw) {
  const F = this.F, sa = F.sa, c = this.clk, v = F.end ? [hp, hy, hr, jaw] : [fNum(F, 'np', hp), sa * fNum(F, 'ny', sa * hy) - F.now.b.w * .7, sa * fNum(F, 'nr', sa * hr), fNum(F, 'j', jaw)];
  if (F.sh) { v[1] += F.sh * .42 * sin(c * 31 + .6); v[2] += F.sh * .30 * sin(c * 31 + 1.4) }
  if (F.fr && !F.fr.n.h) F.fr.n.h = [hp, hy, hr, jaw];
  const o = F.fr && F.fr.n.h, m = fMix(F); if (o) for (let i = 0; i < 4; i++) v[i] = lerp(o[i], v[i], m);
  F.now.n.h = v; F.jaw = v[3]; return v;
};
/* a point on who it goes for, in the rig's scale; null when they are not within its reach */
Rig.prototype.fightAt = function (part) { const W = this.F.V && this.F.V.rig && this.F.V.rig.w, p = W && (W[part] || W.che); return p ? mul(p, 1 / (this.k || 1)) : null };
/* a hand on its way from p to q goes round the shoulder, never in past it, whichever way they lie (11e armRound for the climb) */
function fightArc(sh, p, q, k, out) {
  const a = sub(p, sh), b = sub(q, sh), la = len(a), lb = len(b); if (la < .05 || lb < .05) return mix3(p, q, k);
  const u = mul(a, 1 / la), v = mul(b, 1 / lb), c = clamp(dot(u, v), -1, 1), w = acos(c), L = lerp(la, lb, k); if (w < .02) return mix3(p, q, k);
  const s = smooth(1.8, 2.7, w); if (s <= 0) return fightTurn(sh, u, v, k, L);
  /* the nearer they are to opposite each other, the more by way of its own side */
  let m = madd(out, u, -dot(out, u)); if (len(m) < .15) m = madd([0, -1, 0], u, u[1]); m = norm(m);
  const r = k < .5 ? fightTurn(sh, u, m, k * 2, L) : fightTurn(sh, m, v, k * 2 - 1, L); if (s >= 1) return r;
  const d = sub(mix3(fightTurn(sh, u, v, k, L), r, s), sh); return len(d) > .05 ? madd(sh, norm(d), L) : r;
}
function fightTurn(sh, u, v, k, L) { const w = acos(clamp(dot(u, v), -1, 1)); if (w < .02 || w > 3.1) return madd(sh, norm(mix3(u, v, k)), L); return madd(sh, add(mul(u, sin((1 - k) * w)), mul(v, sin(k * w))), L / sin(w)) }
/* where one hand is told to be (rig space), or null: wherever it would be anyway */
Rig.prototype.fightHand = function (i, K, c, d, e, sh, fw, lf, gy) {
  const F = this.F, q = e.fpv && c['V' + K] || c[K]; if (!q) return null;
  const sg = i ? -1 : 1, si = K == 'A' ? 1 : -1, x = e.pos[0], y = e.pos[1], z = e.pos[2], reach = this.l[0] + this.l[1], hl = .24, sd = F.sa * si;
  const at = (s, u, f) => [x + lf[0] * sg * s + fw[0] * f, y + u, z + lf[2] * sg * s + fw[2] * f];
  let p;
  if (q[0] == 'g') {/* on the ground, and it stays there while the body moves over it */
    const h = at(q[1], 0, q[2]), L = F.g[i]; h[1] = gy(h[0], h[2]) + .13;
    if (!L || L.q !== q && (L.q[1] !== q[1] || L.q[2] !== q[2])) { p = h; F.g[i] = {q, p, T: this.clk} }
    else {/* the body has gone on without it: a quick step of the hand after it, never a jump */
      const d = dist2(L.p, h), dt = L.T === this.clk ? 0 : this.rdt; L.T = this.clk; if (d > .40) L.go = 1; else if (d < .03) L.go = 0;
      if (L.go) { const v = min(1, 9 * dt / max(d, .01)), x1 = lerp(L.p[0], h[0], v), z1 = lerp(L.p[2], h[2], v); L.p = [x1, gy(x1, z1) + .13 + .10 * clamp(d * 4), z1] } p = L.p;
    }
  } else if (q[0] == 'v') {/* on whoever it holds, past the middle of them: their back is away from it */
    const h = F.hug || at(0, 1, .7); p = [h[0] + lf[0] * sg * q[1] + fw[0] * q[3], h[1] + q[2], h[2] + lf[2] * sg * q[1] + fw[2] * q[3]];
  } else if (q[0] == 't') {
    const T = this.fightAt(q[4]), s = q[1] * (K == 'B' && c.B !== c.A ? -1 : 1);
    const far = at(q[1] * .8, (q[4] == 'hea' ? 1.15 : .88) + q[2], 1.12), w = T ? smooth(reach * 1.7, reach * 1.25, dist(T, sh)) : 0;   // (out of reach: the air in front of it, and no jump between the two)
    if (w > 0) { p = [T[0] + lf[0] * sg * s + fw[0] * q[3], T[1] + q[2], T[2] + lf[2] * sg * s + fw[2] * q[3]]; p = madd(p, norm(sub(p, sh)), -hl); if (w < 1) p = mix3(far, p, w) } else p = far;
  } else p = at(q[1], q[2], q[3]);
  p[1] = max(p[1], gy(p[0], p[2]) + .11); return p;
};
/* an arm: [where the wrist goes, the elbow's side, which way the fingers point (or null)] */
Rig.prototype.fightArm = function (e, i, sh, t, pole, fw, lf, gy) {
  const F = this.F, K = (i ? -1 : 1) == F.sa ? 'A' : 'B', sg = i ? -1 : 1, m = fMix(F), dirs = v => norm([lf[0] * sg * v[0] + fw[0] * v[2], v[1], lf[2] * sg * v[0] + fw[2] * v[2]]);
  let p = t, el = pole, d = null, w = 0;
  if (!F.end) {
    const a = this.fightHand(i, K, F.c0, 0, e, sh, fw, lf, gy) || t, b = this.fightHand(i, K, F.c1, 0, e, sh, fw, lf, gy) || t, u = F.u;
    /* from hold to hold round the shoulder, so that nothing goes through itself */
    p = u <= 0 ? a : u >= 1 ? b : fightArc(sh, a, b, u, add(mul(lf, sg), mul(fw, .5)));
    const e0 = F.c0['e' + K], e1 = F.c1['e' + K], P0 = e0 ? dirs(e0) : norm(pole), P1 = e1 ? dirs(e1) : norm(pole); el = mix3(P0, P1, u); if (len(el) < .1) el = P1;
    const d0 = F.c0[K + 'd'], d1 = F.c1[K + 'd'], D0 = d0 ? dirs(d0) : null, D1 = d1 ? dirs(d1) : null; w = lerp(D0 ? 1 : 0, D1 ? 1 : 0, u);
    if (D0 || D1) { d = D0 && D1 ? mix3(D0, D1, u) : D0 || D1; d = len(d) > .05 ? norm(d) : D1 }
  }
  /* (there a hand with a long way to go takes a little longer; it is still there before the blow starts) */
  const o = F.fr && F.fr.a[i]; if (o) { const q = add(sh, [lf[0] * o[0] + fw[0] * o[2], o[1], lf[2] * o[0] + fw[2] * o[2]]), far = F.fr.d || (F.fr.d = []); if (far[i] == null) far[i] = smooth(.7, 1.7, dist(q, p)); const m = smooth(0, fMixT(F) + (!F.end && FQUICK.test(F.k) ? .06 * far[i] : 0), F.tb); p = m < 1 ? fightArc(sh, q, p, m, add(mul(lf, sg), mul(fw, .5))) : p }
  /* (and never into the ground, however low the shoulders) */const g = gy(p[0], p[2]) + .11; if (p[1] < g) p = [p[0], g, p[2]];
  const r = sub(p, sh); F.now.a[i] = [r[0] * lf[0] + r[2] * lf[2], r[1], r[0] * fw[0] + r[2] * fw[2]];
  return [p, el, d, w];
};
/* a foot: [ankle, ball] or null when it stands as it stands */
Rig.prototype.fightLeg = function (e, i, an, ba, fw, lf, gy) {
  const F = this.F, K = (i ? -1 : 1) == F.sa ? 'FA' : 'FB', a = F.end ? null : F.c0[K], b = F.end ? null : F.c1[K], P = this.P.pel, was = F.fr && F.fr.l && F.fr.l[i], m = was ? smooth(0, .16, F.tb) : 1; if (!a && !b && m >= 1) return null;
  const sg = i ? -1 : 1, at = q => q ? [e.pos[0] + lf[0] * sg * q[0] + fw[0] * q[2], e.pos[1] + q[1] + .16, e.pos[2] + lf[2] * sg * q[0] + fw[2] * q[2]] : an, p = mix3(at(a), at(b), F.u);
  p[1] = max(p[1], gy(p[0], p[2]) + .16); const w = lerp(a ? 1 : 0, b ? 1 : 0, F.u); if (!a && !b) { p[0] = an[0]; p[1] = an[1]; p[2] = an[2] }
  /* (a foot it had off the ground comes down over a moment) */
  if (m < 1) for (let j = 0; j < 3; j++) p[j] = lerp(P[j] + was[j], p[j], m); F.now.l[i] = sub(p, P); const toe = add(p, add(mul(fw, .16), [0, -.14, 0])); return [p, mix3(add(ba, sub(p, an)), toe, w), w];
};
/* where whoever is in its arms is held, seen from its own body; F.leg: by an ankle, not round the chest */
Rig.prototype.fightHug = function (e, fw, lf) {
  const F = this.F, a = F.c0.hug, b = F.c1.hug || a; F.hug = null; F.leg = (F.u > .15 ? F.c1 : F.c0).leg || 0; if (!a && !b) return this.P.hug = null;
  const q = mix3(a || b, b, F.u), s = F.sa; F.hug = [e.pos[0] + lf[0] * s * q[0] + fw[0] * q[2], e.pos[1] + q[1], e.pos[2] + lf[2] * s * q[0] + fw[2] * q[2]]; return this.P.hug = F.hug;
};

/* ---------- the host's side of it, where the Pale One does something else than the Beast ----------
   The spring: it goes for the one it aims at with all four limbs, and only that one; whoever it gets goes down under it and it
   goes with them; a moment later its teeth are in them. What it takes is what the Beast's shoulder takes, in two parts. */
function fightSpring(m, v) {
  const K = mfOf(m, 'barge'), H = monTarget(m);
  m.anim = {n: 'barge', t: 0, len: K.miss, v0: v, hits: [], side: 1, tg: H ? H.id : null}; m.cd = .3; m.yaw = atan2(m.vel[0], m.vel[2]);
  emit('snd', {n: 'growl', p: m.pos, id: m.id}); emit('snd', {n: 'mswing', p: m.pos, id: m.id, v: .8});
}
const fightUnder = a => { const H = a.vid != null ? G.ents.find(x => x.id == a.vid) : null; return H && H.state != 'held' && H.state != 'pinned' ? H : null };
/* how it moves meanwhile: at them, a little faster than it ran; then along with them, over their chest */
function fightSpringMove(m, a, dt) {
  const H = fightUnder(a);
  if (H) {
    if (a.t > 1 || !m.ground) return [0, 0, 0];
    const c = bodyMid(H), f = dirOf(m.yaw), v = [c[0] - f[0] * .98 - m.pos[0], 0, c[2] - f[2] * .98 - m.pos[2]], d = hypot(v[0], v[2]); if (d < .06) return [0, 0, 0];
    const sp = min(8, d / .09); m.vel[0] = v[0] / d * sp; m.vel[2] = v[2] / d * sp; m.wv = [m.vel[0], m.vel[2]]; return [v[0] / d, v[2] / d, sp];
  }
  return a.vid == null && a.t < .5 ? [sin(m.yaw), cos(m.yaw), max(MC.bargeV, a.v0 * (1.04 - .35 * a.t))] : null;
}
function fightRide(m, a) {
  const K = mfOf(m, 'barge'), f = dirOf(m.yaw), lf = [f[2], 0, -f[0]], sp = hypot(m.vel[0], m.vel[2]);
  if (a.vid == null) {
    if (a.t < .06 || a.t > .46) return;
    let b = null, bs = 9;
    for (const H of hunters()) {
      if (!alive(H) || H.kst || H.state == 'held' || H.state == 'pinned') continue;
      const v = sub(H.pos, m.pos), fw = v[0] * f[0] + v[2] * f[2], sd = v[0] * lf[0] + v[2] * lf[2], s = abs(sd) + fw * .3 - (H.id === a.tg ? 1 : 0);
      if (fw < -.2 || fw > 1.8 || abs(sd) > K.wide || abs(v[1]) > 1.8 || s > bs || !monCanTouch(m, H)) continue;
      b = H; bs = s;
    }
    if (!b) return;
    const P = b.rig && b.rig.w, D = rnd(MC.bargeD[0], MC.bargeD[1]) * clamp(sp / 8, .7, 1.15);
    a.hits.push(b.id); a.hit = 1; a.vid = b.id; a.D = D * K.bite; a.t = max(a.t, .30); a.len = K.len; m.cd = 0;
    monHitH(m, b, D * (1 - K.bite), norm(add(f, mul(lf, .15 * (random() - .5)))), lowBody(b) ? .5 : .96, 'ram', P && P.che ? [...P.che] : add(b.pos, [0, 1.1, 0]));
    /* down, under its weight, not flung ahead of it */
    if (b.state == 'down') { b.vel = [f[0] * 3.4, -1.5, f[2] * 3.4]; b.fallK = [f[0] * 2.6, -.6, f[2] * 2.6] }
    return;
  }
  if (!a.bt && a.t >= K.biteAt) { a.bt = 1; const H = fightUnder(a); if (H && dist2(bodyMid(H), m.pos) < 1.9 && monCanTouch(m, H)) fightBite(m, H, a.D) }
}
/* its teeth in somebody under it */
function fightBite(m, H, D) {
  const P = H.rig && H.rig.w, f = dirOf(m.yaw), at = P && P.nec ? mix3(P.nec, P.che, .4) : add(H.pos, [0, .3, 0]);
  emit('snd', {n: 'growl', p: m.pos, id: m.id, v: .7}); m.ate = G.t; m.hs = .03;
  if (!alive(H)) { if (canStrike(m, H)) bodyStruck(m, H, D, [f[0] * .3, .4, f[2] * .3], at); return }
  monHitH(m, H, D, [f[0] * .4, .3, f[2] * .4], .3, 'neck', at);
}
/* somebody on the ground: a hand, the other hand, and the teeth. In all what the Beast's foot takes; it has to be over them */
function fightMaul(m, a) {
  const K = mfOf(m, 'stomp'), q = K.hits[a.hn || 0]; if (!q || a.t < q[0]) return;
  a.hn = (a.hn || 0) + 1;
  const H = G.ents.find(x => x.id == a.vid), miss = () => { emit('snd', {n: 'pstep', p: m.pos, v: .8}) };
  if (!H || !canStrike(m, H) || H.state == 'held' || H.state == 'pinned' || !monCanTouch(m, H)) return miss();
  const P = H.rig && H.rig.w, f = dirOf(m.yaw), c = bodyMid(H), v = sub(c, m.pos);
  if (hypot(v[0], v[2]) > 1.9 || H.state == 'ok' && !H.prone && a.hn < 2 && !lowBody(H) && dist2(H.pos, m.pos) > 1.4) return miss();
  /* what lies under it: where the Beast's foot would have come down (46c stompHit) */
  let part = 'torso', bd = 9; const sp = a.bod ? a.pt : madd(m.pos, f, K.off);
  if (P && P.hea) for (const [n, A, B] of PARTS) { if (typeof n == 'number' && !H.limb[n]) continue; for (let i = 0; i <= 3; i++) { const p = mix3(P[A], P[B], i / 3), d = hypot(p[0] - sp[0], p[2] - sp[2]); if (d < bd) { bd = d; part = n } } }
  a.hit = 1; const at = P && P.che ? add(typeof part == 'number' && !q[2] ? mix3(P[PARTS.find(x => x[0] === part)[1]], P[PARTS.find(x => x[0] === part)[2]], .5) : mix3(P.che, P.nec, q[2] ? .7 : .2), [0, .06, 0]) : add(H.pos, [0, .3, 0]);
  const D = MC.stompD * rnd(.9, 1.1) * q[1] * (typeof part == 'number' ? .5 : 1) * (m.ai && !m.human && alive(H) ? .6 : 1)/* (as hard as the Beast's foot when somebody plays it; an AI one stays with whoever is down far more than the Beast does, and took a third more life a night) */;
  if (!alive(H)) { m.ate = G.t; m.hs = .03; bodyStruck(m, H, D, [f[0] * .4, .2, f[2] * .4], at); return }
  if (q[2]) fightBite(m, H, D); else monHitH(m, H, D, norm([f[0] * .5 + f[2] * (a.hn % 2 ? .5 : -.5), -.3, f[2] * .5 - f[0] * (a.hn % 2 ? .5 : -.5)]), .3, 'claw', at);
  if (alive(H)) { if (H.state == 'crawl' || H.state == 'ok') { setState(H, 'down'); H.deadDir = 1; H.fallK = [0, -1, 0] } H.stun = max(H.stun || 0, q[2] ? 1.4 : .9); H.dz = min(1.5, (H.dz || 0) + .2) }
}
/* struck: off to the side, a step and a half, on its hands (the rig's skit) */
function fightHurt(m, d) {
  const K = mfOf(m, 'hurt'); if (!K.side || m.state != 'ok' || !m.ground || m.anim && !m.anim.hit && m.anim.cx == null || d < 4 || (m.skT || 0) > G.t) return;
  m.skT = G.t + .7; const lf = dirOf(m.yaw + PI / 2), s = random() < .5 ? 1 : -1, v = min(K.side, 1.8 + d / 18); m.vel[0] += lf[0] * s * v; m.vel[2] += lf[2] * s * v;
}
/* by a leg: they lie on the ground behind it, and come along (host) */
function fightDrag(m, v) {
  const F = m.rig && m.rig.F, P = v.rig && v.rig.w; if (!F || !F.leg || F.end || m.state != 'hold' || !P || !P.pel) return false;
  const y = surf(P.pel[0], P.pel[2], m.pos[1] + .8); v.pos = [P.pel[0], y, P.pel[2]]; v.vel = [m.vel[0], 0, m.vel[2]]; v.ground = true;
  if (dist2(v.pos, m.pos) > 2.6) { const d = norm([v.pos[0] - m.pos[0], 0, v.pos[2] - m.pos[2]]); v.pos[0] = m.pos[0] + d[0] * 2.6; v.pos[2] = m.pos[2] + d[2] * 2.6 }
  return true;
}
/* where the body in its arms is held, on every page (85-fx grips): by the chest, or by an ankle */
function fightGrip(m, v) {
  const F = m.rig.F, W = m.rig.w; if (endGrip(m, v, F, W)) return true;/* 46f */ if (!F || F.end || !W.hug) return false;
  if (F.leg) { v.an = {anR: [...W.hug]}; return true }
  v.an = {che: [...W.hug], ...hangsUp(m, v, W.hug)}; if (m.state == 'kill' && F.t > 1.95 && !m.fatal) v.an.top = mix3(add(W.hug, [0, .45, 0]), add(W.hea, m3v(W.Rh, [0, -.10, .50])), smooth(1.95, 2.3, F.t));
  return true;
}

/* ---------- an AI of its kind (50-ai, while it strikes) ----------
   The Pale One never stands and trades: round to a side, low, two or three slashes as quick as they come, off a few steps, dead
   still, its head going from ear to ear; and again from another side. Whoever is down it stays with. True: this frame is its own */
function fightAI(m, A, I, h, sees, gunner) {
  const K = mfOf(m, 'ai'), P = A.kf || (A.kf = {v: 0, till: 0, st: 0, n: 2}), a = m.anim; if (!K.off) return false;
  if (a && a.n == 'claw' && a.v) {
    if (P.v == 0) P.n = K.cuts[r01() < .6 ? 1 : 0]; P.v = max(P.v, a.v); P.id = h.id;
    if (a.v < P.n && a.v >= P.v && (a.age || 0) > .12 && lowBody(h) == false) I.atk = 1;
    return false;
  }
  if (P.v && !a) {
    const k = hardOf(m), on = sees && h.id === P.id && h.state == 'ok' && !h.prone && dist2(h.pos, m.pos) < 6; P.v = 0;
    if (on) { P.till = G.t + K.off[k] * (.8 + .5 * r01()); P.st = P.till + (gunner ? 0 : K.still[k] * (.6 + .9 * r01())); if (r01() < .6) A.dir *= -1; const b = atan2(m.pos[0] - h.pos[0], m.pos[2] - h.pos[2]) + A.dir * (.6 + .6 * r01()); P.a = b }
  }
  if (!(P.st > G.t)) return false;
  /* (they went down, or ran for it, or it was hit: no waiting) */
  if (!sees || h.state != 'ok' || dist2(h.pos, m.pos) > 9.5 || G.t - m.hitT < .5) { P.st = 0; return false }
  if (P.till > G.t) { I.mx = sin(P.a); I.mz = cos(P.a); I.run = 1 } else { I.mx = I.mz = 0; I.run = 0; I.crouch = 1 }
  return true;
}
const fightSide = (m, A, d, w) => { const s = mfOf(m, 'ai').side; return s && d > 3.4 ? A.dir * s * smooth(3.4, 9, d) * smooth(26, 14, d) + w * .4 : w };

/* its own eyes go where its head goes, a part of the way and never at once: [forward, up], m; over somebody on the ground they are
   above them, not past them. With Less motion they hardly move */
const FEYE = {maul: [-.2, .4], spring: [-.2, .35], fold: [.3, .3], rear: [-.1, .3], rise: [-.1, -.3], pounce: [0, -.45], skit: [0, -.3], cling: [-.15, 0], snatch: [-.1, -.25]};
function fightEye(e, dt) {
  const R = e.rig, F = R.F, q = F && !F.end && (F.k != 'spring' || F.t > .34) && FEYE[F.k] || [0, 0], k = .35 + .65 * clamp(S.shake ?? 1), o = R.eyF || (R.eyF = [0, 0]);
  for (let i = 0; i < 2; i++) o[i] = damp(o[i], q[i] * k, 7, dt); return o;
}
