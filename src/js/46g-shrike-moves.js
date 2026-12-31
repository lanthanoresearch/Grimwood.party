/* ===== The Shrike's own movements in a fight (docs/work/shrike-body.md) =====
   Moments as in 46e FMOV, with four of its own: wo how far its wings are open (woA, woB: one of them), nk how far the neck is
   bent forward (without it the neck follows the body). When a blow lands, what it takes and how long it lasts is the table's
   (46f), which these only have to fit: a claw is on them from .26 to .5 s, a smash .24 s after it is let go, a grab at .36,
   somebody let go of at .5 (dashed down) and .42 (thrown). What it does to somebody it finishes is the rig's own (11-rig).
   In the air none of this is seen: there it strikes with its feet (11h airPose).
   How it finishes somebody it holds (46f ENDS, END_BY) is here too, with movements of its own: bk how much its beak goes for a part of
   them (bp; the neck when nothing is said), bl how far down the beak they are. */
const SHR_MOVE = {claw: ['wslash', 'wcross', 'wpeck'], barge: 'wram', stomp: 'wtalon', smash: ['wrear', 'wfold'], grab: 'wsnatch', hold: 'whug', slam: 'wdash', mthrow: 'whurl', hurt: 'wflinch', land: 'wland', bash: 'wpeck', call: 'wscreech'};
Object.assign(FMOV, {
  /* 1: up off one hand; the other, claws and the edge of a half open wing, round and through them like a scythe */
  wslash: [
    [0, {}],
    [.16, {u: .80, f: -.12, p: .62, w: .85, h: .3, r: -.12, np: .1, nr: .3, j: .35, k: .7, q: 0, A: ['b', .82, 1.30, -.46], VA: ['b', .84, 1.62, 1.10], Ad: [.7, .3, -.6], eA: [.6, .8, -.5], B: ['g', .42, .56], eB: [1, .5, -.2], woA: .75, woB: .1}, 'o'],
    [.25, {u: .79, f: -.15, p: .62, w: .98, h: .34, r: -.15, np: .1, nr: .45, j: .45, k: .7, q: 0, A: ['b', .84, 1.34, -.54], VA: ['b', .90, 1.68, 1.04], Ad: [.7, .4, -.6], eA: [.6, .8, -.5], B: ['g', .42, .56], eB: [1, .5, -.2], woA: .85, woB: .1}, 'l'],
    [.36, {u: .86, f: .22, p: .66, w: -.15, h: 0, r: 0, np: .05, nr: 0, j: .9, k: .6, q: 0, A: ['t', .10, .05, .02, 'che'], Ad: [-.6, -.1, .7], eA: [1, .5, .1], B: ['g', .42, .56], eB: [1, .5, -.2], woA: 1, woB: .15}, 'i'],
    [.47, {u: .78, f: .24, p: .90, w: -.95, h: -.3, r: .1, np: .1, nr: -.35, j: .6, k: .7, q: 0, A: ['b', -.66, .70, .52], VA: ['b', -.40, 1.05, 1.00], Ad: [-.9, -.2, .1], eA: [.5, .5, .6], B: ['g', .42, .56], eB: [1, .5, -.2], woA: .75, woB: .2}, 'o'],
    [.62, {u: .77, f: .22, p: .92, w: -.98, h: -.3, r: .1, np: .1, nr: -.45, j: .4, k: .7, q: 0, A: ['b', -.68, .66, .48], VA: ['b', -.45, 1.00, .95], Ad: [-.9, -.2, .1], eA: [.5, .5, .6], B: ['g', .42, .56], eB: [1, .5, -.2], woA: .5, woB: .15}, 'l'],
    [.9, {}, 's']],
  /* 2: the other from high above its head, down across them, the whole body falling after it */
  wcross: [
    [0, {}],
    [.18, {u: .92, f: -.08, p: .26, w: .6, h: .2, r: .25, np: .25, nr: -.3, j: .4, k: .4, q: 0, A: ['b', .66, 1.98, -.10], VA: ['b', .55, 1.60, .85], Ad: [.4, .8, -.2], eA: [.9, .3, -.4], B: ['b', .58, .78, .32], Bd: [.3, -.8, .3], eB: [1, .3, -.3], wo: .5, woA: .9}, 'o'],
    [.25, {u: .93, f: -.10, p: .22, w: .7, h: .24, r: .28, np: .25, nr: -.4, j: .5, k: .4, q: 0, A: ['b', .66, 2.02, -.18], VA: ['b', .60, 1.62, .80], Ad: [.4, .9, -.2], eA: [.9, .3, -.4], B: ['b', .60, .78, .28], Bd: [.3, -.8, .3], eB: [1, .3, -.3], wo: .55, woA: 1}, 'l'],
    [.36, {u: .84, f: .24, p: .72, w: -.25, h: 0, r: -.1, np: .15, nr: 0, j: .9, k: .6, q: 0, A: ['t', .08, .02, .02, 'hea'], Ad: [-.3, -.4, .8], eA: [1, .6, .1], B: ['b', .72, .95, -.1], Bd: [.5, -.4, -.4], eB: [1, .4, -.5], wo: .5, woA: .9}, 'i'],
    [.47, {u: .64, f: .24, p: 1.12, w: -.75, h: -.2, r: -.2, np: .05, nr: -.35, j: .55, k: .8, q: 0, A: ['b', -.42, .28, .68], VA: ['b', -.35, .85, 1.00], Ad: [-.5, -.8, .3], eA: [.7, .7, .4], B: ['b', .82, 1.05, -.35], Bd: [.6, .1, -.7], eB: [.6, .8, -.5], woA: .55, woB: .6}, 'o'],
    [.62, {u: .63, f: .22, p: 1.14, w: -.78, h: -.2, r: -.2, np: 0, nr: -.45, j: .35, k: .8, q: 0, A: ['b', -.44, .26, .64], VA: ['b', -.40, .80, .95], Ad: [-.5, -.8, .3], eA: [.7, .7, .4], B: ['b', .82, 1.00, -.35], Bd: [.6, .1, -.7], eB: [.6, .8, -.5], woA: .4, woB: .5}, 'l'],
    [.9, {}, 's']],
  /* 3: both wings flung out, the neck drawn back like a heron's; the beak goes in with all of it behind, shuts, and is wrenched out sideways */
  wpeck: [
    [0, {}],
    [.19, {u: .90, f: -.16, p: .26, w: 0, h: 0, r: 0, nk: -.30, np: .20, ny: 0, nr: .2, j: .5, k: .4, q: 0, H: ['b', .98, 1.30, -.12], VH: ['b', .74, 1.30, .60], Hd: [.8, .3, -.4], eH: [.5, .5, -.6], wo: 1}, 'o'],
    [.27, {u: .89, f: -.20, p: .24, w: 0, h: 0, r: 0, nk: -.42, np: .22, ny: 0, nr: .3, j: .9, k: .4, q: 0, H: ['b', .98, 1.40, -.20], VH: ['b', .78, 1.38, .55], Hd: [.8, .4, -.4], eH: [.5, .5, -.6], wo: 1}, 'l'],
    [.36, {u: .82, f: .34, p: .95, w: 0, h: 0, r: 0, nk: 1.48, np: .30, ny: 0, nr: 0, j: .95, k: .7, q: 0, H: ['b', .92, 1.10, -.50], VH: ['b', .74, 1.20, .55], Hd: [.6, .2, -.8], eH: [.5, .8, -.5], wo: .85}, 'x'],
    [.41, {u: .81, f: .32, p: .97, w: 0, h: 0, r: 0, nk: 1.50, np: .34, ny: 0, nr: 0, j: .05, k: .7, q: 0, H: ['b', .92, 1.08, -.50], VH: ['b', .74, 1.20, .55], Hd: [.6, .2, -.8], eH: [.5, .8, -.5], wo: .85}, 'x'],
    [.54, {u: .82, f: .16, p: .80, w: .35, h: .1, r: 0, nk: 1.0, np: .35, ny: .45, nr: .75, j: .05, k: .7, q: 0, H: ['b', .90, 1.12, -.30], VH: ['b', .74, 1.20, .55], Hd: [.7, .2, -.6], eH: [.5, .7, -.5], wo: .8}, 'o'],
    [.70, {u: .84, f: .06, p: .66, w: -.2, h: 0, r: 0, nk: .55, np: .1, ny: -.3, nr: -.45, j: .3, k: .6, q: 0, H: ['b', .84, 1.05, -.05], VH: ['b', .74, 1.10, .55], Hd: [.6, -.1, -.3], eH: [.6, .5, -.5], wo: .5}, 's'],
    [.95, {}, 's']],
  /* at a run: off the ground with half open wings, wrists and chest into them, and down on its knuckles */
  wram: [
    [0, {}],
    [.10, {u: .56, f: -.05, p: 1.20, np: -.1, j: .4, k: .9, H: ['b', .44, .34, .30], Hd: [0, -.8, .5], eH: [1, .6, -.3], wo: .15}, 'o'],
    [.24, {u: .98, f: .15, p: .80, np: .0, j: 1, k: .8, q: 0, H: ['b', .80, 1.52, .62], VH: ['b', .66, 1.42, .85], Hd: [.3, .3, .9], eH: [.8, .4, -.4], FA: [.16, .40, .25], FB: [.16, .30, -.05], wo: .9}, 's'],
    [.40, {u: .92, f: .20, p: .85, np: .1, j: .9, k: .8, q: 0, H: ['b', .42, 1.10, .98], Hd: [-.3, -.2, 1], eH: [1, .4, 0], FA: [.16, .42, .55], FB: [.16, .34, .35], wo: .7}, 's'],
    [.56, {u: .58, f: .05, p: 1.18, np: -.2, j: .5, k: .9, q: 1, H: ['g', .42, .68], eH: [1, .8, -.2], wo: .35}, 'i'],
    [.8, {q: 1}, 's']],
  /* somebody on the ground: up on one leg with its wings out, the talons down into them; bent over them, the beak goes in beside its own foot */
  wtalon: [
    [0, {}],
    [.17, {u: .92, f: -.06, p: .50, w: 0, r: .1, nk: .35, np: .85, nr: .2, j: .4, k: .4, q: 0, H: ['b', .88, 1.30, -.10], VH: ['b', .74, 1.20, .50], Hd: [.7, .2, -.4], eH: [.5, .6, -.6], FA: [.13, .56, .34], wo: .7}, 'o'],
    [.29, {u: .93, f: -.08, p: .46, w: 0, r: .12, nk: .3, np: .9, nr: .3, j: .6, k: .4, q: 0, H: ['b', .90, 1.42, -.16], VH: ['b', .76, 1.25, .50], Hd: [.7, .3, -.4], eH: [.5, .6, -.6], FA: [.13, .62, .38], wo: .85}, 'l'],
    [.40, {u: .78, f: .20, p: .72, w: 0, r: 0, nk: .7, np: 1.0, nr: 0, j: .9, k: .6, q: 0, H: ['b', .92, 1.35, -.30], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.06, .07, .62], wo: 1}, 'i'],
    [.56, {u: .68, f: .20, p: 1.18, w: 0, r: 0, nk: 1.75, np: 1.40, nr: .1, j: .1, k: .8, q: 0, H: ['b', .88, 1.05, -.25], VH: ['b', .74, 1.10, .50], Hd: [.7, .1, -.5], eH: [.5, .8, -.5], FA: [.06, .07, .62], wo: .7}, 'i'],
    [.72, {u: .74, f: .12, p: .98, w: 0, r: 0, nk: 1.2, np: .95, ny: .3, nr: .6, j: .05, k: .8, q: 0, H: ['b', .84, .95, -.15], VH: ['b', .74, 1.00, .50], Hd: [.6, -.1, -.4], eH: [.6, .7, -.5], FA: [.06, .07, .62], wo: .5}, 'o'],
    [1, {}, 's']],
  /* held: it stands up and opens, as wide as it is; let go, it comes down on them with both wrists */
  wrear: [
    [0, {}],
    [.12, {u: .66, f: -.10, p: 1.0, nk: .9, np: .1, j: .1, k: .7, q: 0, H: ['b', .42, .42, .28], Hd: [0, -.9, .3], eH: [1, .4, -.4], wo: .1}, 'o'],
    [.42, {u: .95, f: -.10, p: .06, nk: .05, np: .25, nr: .15, j: .8, k: .2, q: 0, H: ['b', .96, 1.98, -.05], VH: ['b', .74, 1.55, .70], Hd: [.7, .6, -.2], eH: [.6, -.3, -.7], wo: 1}, 's'],
    [1.1, {u: .96, f: -.12, p: .0, nk: -.1, np: .3, nr: -.2, j: 1.1, k: .2, q: 0, H: ['b', .96, 2.06, -.12], VH: ['b', .76, 1.60, .70], Hd: [.7, .7, -.2], eH: [.6, -.3, -.7], wo: 1}, 'l'],
    [9, {u: .96, f: -.12, p: .0, nk: -.1, np: .3, nr: -.2, j: 1.1, k: .2, q: 0, H: ['b', .96, 2.06, -.12], VH: ['b', .76, 1.60, .70], Hd: [.7, .7, -.2], eH: [.6, -.3, -.7], wo: 1}, 'l']],
  wfold: [
    [0, {u: .96, f: -.12, p: .0, nk: -.1, np: .3, nr: 0, j: 1.1, k: .2, q: 0, H: ['b', .96, 2.06, -.12], VH: ['b', .76, 1.60, .70], Hd: [.7, .7, -.2], eH: [.6, -.3, -.7], wo: 1}],
    [.12, {u: .90, f: .18, p: .50, nk: .5, np: .3, j: 1.1, k: .5, q: 0, H: ['b', .60, 1.72, .72], VH: ['b', .50, 1.50, .85], Hd: [.1, .2, 1], eH: [1, .2, -.2], wo: .85}, 'i'],
    [.24, {u: .56, f: .30, p: 1.24, nk: 1.3, np: .3, j: .6, k: 1, q: 1, H: ['g', .26, 1.02], Hd: [0, -1, .3], eH: [1, .6, -.1], wo: .55}, 'l'],
    [.36, {u: .53, f: .28, p: 1.28, nk: 1.5, np: .1, j: .9, k: 1, q: 1, H: ['g', .26, 1.02], Hd: [0, -1, .3], eH: [1, .7, -.1], wo: .5}, 'o'],
    [.55, {u: .54, f: .24, p: 1.24, nk: 1.3, np: -.05, nr: .3, j: .5, k: 1, q: 1, H: ['g', .28, .96], Hd: [0, -1, .3], eH: [1, .7, -.1], wo: .3}, 'l'],
    [.85, {}, 's']],
  /* the grab: the wings come round from both sides like a door shutting */
  wsnatch: [
    [0, {}],
    [.17, {u: .76, f: -.14, p: .72, nk: .05, np: .1, nr: .2, j: .4, k: .7, q: 0, H: ['b', .92, 1.10, -.12], VH: ['b', .74, 1.10, .60], Hd: [.5, .2, .5], eH: [.7, .5, -.6], wo: .8}, 'o'],
    [.27, {u: .75, f: -.16, p: .74, nk: .0, np: .1, nr: .3, j: .6, k: .7, q: 0, H: ['b', .94, 1.12, -.16], VH: ['b', .76, 1.12, .58], Hd: [.5, .2, .5], eH: [.7, .5, -.6], wo: .95}, 'l'],
    [.36, {u: .84, f: .26, p: .72, nk: .9, np: .2, nr: 0, j: 1, k: .6, q: 0, H: ['t', .16, .02, .06, 'che'], Hd: [-.5, 0, .9], eH: [1, .3, -.1], wo: .8}, 'i'],
    [.52, {u: .86, f: .08, p: .58, nk: .7, np: .4, nr: 0, j: .5, k: .6, q: 0, H: ['b', .14, 1.02, .52], Hd: [-.8, -.1, .3], eH: [1, .3, -.2], wo: .5}, 'o'],
    [.85, {}, 's']],
  /* somebody in its arms: shut in between its wings, the beak over their shoulder. hug: where their chest is */
  whug: [
    [0, {u: .86, f: .06, p: .60, nk: .7, np: .4, nr: 0, j: .6, k: .6, q: 0, H: ['v', .10, .04, .20], Hd: [-.9, 0, -.1], eH: [1, .1, 0], hug: [0, .90, .72], wo: .55}],
    [.32, {u: .90, f: -.06, p: .50, w: .08, nk: .95, np: .95, ny: .15, nr: .35, j: .6, k: .5, q: 0, A: ['v', .02, .12, .20], B: ['v', .02, -.02, .22], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .46}, 'o'],
    [.6, {u: .91, f: -.07, p: .50, w: .10, nk: 1.0, np: 1.0, ny: .2, nr: .4, j: .2, k: .5, q: 0, A: ['v', .02, .12, .20], B: ['v', .02, -.02, .22], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .44}, 's']],
  /* lifted over its head with the wings opening, and dashed down */
  wdash: [
    [0, {u: .91, f: -.07, p: .50, nk: 1.0, np: 1.0, nr: .4, j: .2, k: .5, q: 0, H: ['v', .02, .06, .20], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .44}],
    [.26, {u: .95, f: -.12, p: .06, nk: -.1, np: .2, nr: 0, j: .7, k: .3, q: 0, H: ['v', .12, .02, .10], Hd: [-.5, .5, .4], eH: [1, -.1, -.2], hug: [0, 1.50, .50], wo: .8}, 's'],
    [.36, {u: .96, f: -.14, p: .0, nk: -.2, np: .2, nr: 0, j: .9, k: .3, q: 0, H: ['v', .12, .02, .10], Hd: [-.5, .5, .4], eH: [1, -.1, -.2], hug: [0, 1.54, .44], wo: .9}, 'l'],
    [.50, {u: .60, f: .20, p: 1.20, nk: 1.2, np: .5, nr: 0, j: 1, k: 1, q: 0, H: ['v', .14, .10, .02], Hd: [-.2, -.9, .3], eH: [1, .7, -.1], hug: [0, .32, .90], wo: .6}, 'i'],
    [.66, {u: .56, f: .18, p: 1.22, nk: 1.2, np: .0, nr: .3, j: 1, k: 1, q: 1, H: ['g', .34, .82], Hd: [0, -1, .3], eH: [1, .8, 0], wo: .5}, 'o'],
    [1.1, {}, 's']],
  /* swung round low behind it and let go of with a sweep of both wings */
  whurl: [
    [0, {u: .91, f: -.07, p: .50, nk: 1.0, np: 1.0, nr: .4, j: .2, k: .5, q: 0, H: ['v', .02, .06, .20], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .44}],
    [.22, {u: .76, f: -.05, p: .72, w: .95, h: .4, r: -.15, nk: .6, np: .1, nr: .2, j: .4, k: .8, q: 0, A: ['v', 0, .06, .10], B: ['v', .02, .02, .12], eA: [1, .4, -.4], eB: [.5, .5, .8], hug: [.62, .74, .10], wo: .35}, 's'],
    [.29, {u: .75, f: -.08, p: .74, w: 1.05, h: .45, r: -.15, nk: .6, np: .1, nr: .2, j: .5, k: .8, q: 0, A: ['v', 0, .06, .10], B: ['v', .02, .02, .12], eA: [1, .4, -.4], eB: [.5, .5, .8], hug: [.64, .72, .0], wo: .35}, 'l'],
    [.42, {u: .92, f: .20, p: .46, w: -.5, h: -.2, r: .1, nk: .6, np: .1, ny: .2, nr: 0, j: 1, k: .5, q: 0, H: ['v', .10, .02, .02], Hd: [-.2, .2, 1], eH: [1, .2, 0], hug: [0, 1.18, .98], wo: .9}, 'i'],
    [.56, {u: .88, f: .16, p: .62, w: -.7, h: -.3, r: 0, nk: .9, np: .1, ny: .1, nr: -.3, j: .8, k: .5, q: 0, H: ['b', .84, 1.30, .25], Hd: [.7, .3, .4], eH: [.6, .4, -.5], wo: 1}, 'o'],
    [1.0, {}, 's']],
  /* ----- finishing them (46f). From the front: held off in both hands, the wings going up behind it, the neck drawn right back; still; and the beak
     goes in under the chin, is worked about, and wrenched out */
  wspear: [
    [0, {u: .91, f: -.07, p: .50, nk: 1.0, np: 1.0, nr: .4, j: .2, k: .5, q: 0, H: ['v', .02, .06, .20], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .44}],
    [.50, {u: .97, f: -.12, p: .26, nk: .10, np: .40, nr: .35, j: .25, k: .3, q: 0, H: ['v', .15, -.15, .02], Hd: [-.6, 0, .8], eH: [1, .3, -.2], hug: [0, 1.16, .86], wo: .80}, 's'],
    [1.0, {u: .97, f: -.16, p: .20, nk: -.45, np: .45, nr: .10, j: .75, k: .3, q: 0, H: ['v', .15, -.15, .02], Hd: [-.6, 0, .8], eH: [1, .3, -.2], hug: [0, 1.20, .92], wo: .8}, 's'],
    [1.12, {u: .97, f: -.17, p: .18, nk: -.52, np: .45, nr: 0, j: .5, k: .3, q: 0, H: ['v', .15, -.15, .02], Hd: [-.6, 0, .8], eH: [1, .3, -.2], hug: [0, 1.20, .92], wo: .8}, 'l'],
    [1.21, {u: .94, f: .0, p: .36, nk: 1.2, np: 1.1, nr: 0, j: .25, k: .5, q: 0, bk: 1, bl: .27, H: ['v', .15, -.15, .02], Hd: [-.6, 0, .8], eH: [1, .3, -.2], hug: [0, 1.20, .90], wo: .6}, 'x'],
    [1.80, {u: .93, f: .0, p: .40, nk: 1.2, np: 1.1, nr: .3, j: .1, k: .5, q: 0, shake: .5, bk: 1, bl: .25, H: ['v', .15, -.15, .02], Hd: [-.6, 0, .8], eH: [1, .3, -.2], hug: [0, 1.16, .86], wo: .5}, 'l'],
    [1.98, {u: .96, f: -.10, p: .22, nk: .05, np: .1, ny: .5, nr: .5, j: .1, k: .3, q: 0, H: ['v', .15, -.15, .02], Hd: [-.6, 0, .8], eH: [1, .3, -.2], hug: [0, 1.10, .88], wo: .7}, 'x'],
    [2.6, {u: .92, f: -.04, p: .40, nk: .8, np: .75, ny: 0, nr: -.35, j: .35, k: .5, q: 0, H: ['v', .15, -.15, .02], Hd: [-.6, 0, .8], eH: [1, .3, -.2], hug: [0, 1.02, .74], wo: .5}, 's'],
    [3.2, {}, 's']],
  /* the wings come round them and shut. One pull, a breath, another; its head laid over theirs, and quite still at the end */
  wshroud: [
    [0, {u: .91, f: -.07, p: .50, nk: 1.0, np: 1.0, nr: .4, j: .2, k: .5, q: 0, H: ['v', .02, .06, .20], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .44}],
    [.45, {u: .95, f: -.10, p: .22, nk: .5, np: .7, nr: .2, j: .4, k: .3, q: 0, H: ['v', .22, .10, .10], Hd: [-.3, .2, .9], eH: [1, .3, -.2], hug: [0, 1.08, .66], wo: 1}, 's'],
    [.85, {u: .90, f: -.02, p: .48, nk: .95, np: 1.25, ny: .1, nr: .3, j: .15, k: .5, q: 0, A: ['v', .10, -.02, .20], B: ['v', .10, -.16, .22], Hd: [-.45, -.35, .8], eH: [1, .35, .1], hug: [0, 1.06, .54], wo: 1}, 'i'],
    [1.3, {u: .88, f: -.02, p: .54, nk: 1.05, np: 1.4, ny: .1, nr: .5, j: .1, k: .6, q: 0, shake: .1, A: ['v', .03, -.02, .20], B: ['v', .03, -.16, .22], Hd: [-.45, -.35, .8], eH: [1, .35, .1], hug: [0, 1.04, .48], wo: .92}, 'i'],
    [1.75, {u: .92, f: -.04, p: .44, nk: .90, np: 1.15, ny: .1, nr: .2, j: .3, k: .5, q: 0, A: ['v', .10, -.02, .20], B: ['v', .10, -.16, .22], Hd: [-.45, -.35, .8], eH: [1, .35, .1], hug: [0, 1.06, .54], wo: 1}, 's'],
    [2.3, {u: .84, f: 0, p: .62, nk: 1.15, np: 1.5, ny: .1, nr: .6, j: .05, k: .7, q: 0, shake: .2, A: ['v', .0, -.02, .20], B: ['v', .0, -.16, .22], Hd: [-.45, -.35, .8], eH: [1, .35, .1], hug: [0, 1.00, .45], wo: .88}, 'i'],
    [2.9, {u: .84, f: 0, p: .62, nk: 1.2, np: 1.55, ny: .1, nr: .75, j: .05, k: .7, q: 0, A: ['v', .0, -.02, .20], B: ['v', .0, -.16, .22], Hd: [-.45, -.35, .8], eH: [1, .35, .1], hug: [0, 1.00, .45], wo: .88}, 'l'],
    [3.4, {u: .92, f: -.06, p: .40, nk: .8, np: .8, nr: 0, j: .2, k: .5, q: 0, H: ['v', .15, .0, .02], Hd: [-.6, 0, .8], eH: [1, .3, -.2], hug: [0, 1.0, .62], wo: .75}, 's'],
    [3.9, {}, 's']],
  /* from behind: the beak comes down over their shoulder, opens, and shuts on the back of the neck */
  wnape: [
    [0, {u: .91, f: -.07, p: .50, nk: 1.0, np: 1.0, nr: .4, j: .2, k: .5, q: 0, H: ['v', .02, .06, .20], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .44}],
    [.55, {u: .93, f: -.08, p: .42, nk: .85, np: 1.05, ny: .35, nr: .4, j: .1, k: .5, q: 0, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.12, .76], wo: .5}, 's'],
    [1.15, {u: .95, f: -.12, p: .30, nk: .15, np: .55, ny: 0, nr: .15, j: 1.1, k: .4, q: 0, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.18, .84], wo: .7}, 's'],
    [1.28, {u: .92, f: -.02, p: .50, nk: 1.0, np: 1.1, ny: 0, nr: .2, j: .3, k: .5, q: 0, bk: 1, bl: .22, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.18, .82], wo: .6}, 'x'],
    [1.85, {u: .92, f: -.02, p: .50, nk: 1.0, np: 1.1, ny: 0, nr: .4, j: .2, k: .5, q: 0, shake: .8, bk: 1, bl: .22, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.16, .82], wo: .6}, 'l'],
    [2.05, {u: .97, f: -.14, p: .20, nk: .0, np: .05, ny: -.4, nr: -.5, j: .1, k: .3, q: 0, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.08, .84], wo: .85}, 'x'],
    [2.7, {u: .92, f: -.06, p: .42, nk: .8, np: .8, ny: 0, nr: .3, j: .5, k: .5, q: 0, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.0, .72], wo: .5}, 's'],
    [3.2, {}, 's']],
  /* from behind: the whole head goes into its beak. It leans back against them, and leans again, with the wings beating it back; and has it */
  wpluck: [
    [0, {u: .91, f: -.07, p: .50, nk: 1.0, np: 1.0, nr: .4, j: .2, k: .5, q: 0, H: ['v', .02, .06, .20], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .44}],
    [.45, {u: .95, f: -.12, p: .28, nk: .1, np: .6, nr: -.2, j: 1.1, k: .4, q: 0, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.14, .80], wo: .7}, 's'],
    [.62, {u: .92, f: -.02, p: .46, nk: .9, np: 1.2, nr: 0, j: .55, k: .5, q: 0, bk: 1, bp: 'hea', bl: .22, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.14, .82], wo: .55}, 'x'],
    [1.15, {u: .94, f: -.12, p: .30, nk: .5, np: 1.0, nr: .15, j: .5, k: .5, q: 0, shake: .12, bk: 1, bp: 'hea', bl: .22, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.12, .86], wo: .8}, 's'],
    [1.40, {u: .90, f: -.04, p: .44, nk: .8, np: 1.1, nr: -.1, j: .5, k: .6, q: 0, bk: 1, bp: 'hea', bl: .22, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.14, .82], wo: .6}, 's'],
    [1.95, {u: .93, f: -.18, p: .22, nk: .4, np: .9, nr: .2, j: .5, k: .6, q: 0, shake: .35, bk: 1, bp: 'hea', bl: .22, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.08, .88], wo: 1}, 'l'],
    [2.10, {u: .99, f: -.20, p: .02, nk: -.35, np: -.50, ny: .5, nr: .4, j: .35, k: .3, q: 0, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.06, .82], wo: 1}, 'x'],
    [2.6, {u: .98, f: -.18, p: .06, nk: -.30, np: -.55, ny: .3, nr: .1, j: .7, k: .3, q: 0, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.04, .80], wo: .9}, 'l'],
    [3.1, {u: .92, f: -.06, p: .42, nk: .8, np: .7, nr: .2, j: .2, k: .5, q: 0, H: ['v', .04, -.12, .15], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.0, .70], wo: .5}, 's'],
    [3.6, {}, 's']],
  /* taken off the ground: down again under one foot, the wings out over them. It looks at them, and pecks: once, twice, and the third in the neck */
  wpin: [
    [0, {u: .88, f: 0, p: .70, nk: 1.0, np: 1.0, j: .3, k: .5, q: 0, H: ['v', .12, .02, .06], eH: [1, .3, .1], wo: .5}],
    [.34, {u: .95, f: -.08, p: .48, nk: .4, np: 1.0, nr: .2, j: .5, k: .4, q: 0, H: ['b', .92, 1.36, -.24], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.12, .55, .42], wo: .9}, 's'],
    [.50, {u: .84, f: .10, p: .66, nk: .7, np: 1.05, nr: 0, j: .9, k: .6, q: 0, H: ['b', .92, 1.36, -.24], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.05, .10, .66], wo: 1}, 'i'],
    [.95, {u: .84, f: .06, p: .74, nk: .8, np: 1.35, ny: .25, nr: .6, j: .1, k: .6, q: 0, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .66], wo: .7}, 's'],
    [1.06, {u: .84, f: .04, p: .78, nk: .3, np: 1.2, nr: .2, j: .6, k: .6, q: 0, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .66], wo: .8}, 'o'],
    [1.16, {u: .74, f: .16, p: 1.10, nk: 1.6, np: 1.5, nr: 0, j: .2, k: .8, q: 0, bk: 1, bp: 'che', bl: .33, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .66], wo: .7}, 'x'],
    [1.40, {u: .82, f: .06, p: .82, nk: .5, np: 1.2, nr: -.3, j: .5, k: .7, q: 0, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .66], wo: .8}, 'o'],
    [1.50, {u: .74, f: .16, p: 1.10, nk: 1.6, np: 1.5, nr: 0, j: .2, k: .8, q: 0, bk: 1, bp: 'shL', bl: .33, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .66], wo: .7}, 'x'],
    [1.78, {u: .88, f: .02, p: .64, nk: -.05, np: 1.0, nr: .2, j: .9, k: .6, q: 0, H: ['b', .92, 1.36, -.24], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.05, .09, .66], wo: 1}, 'o'],
    [1.92, {u: .88, f: .02, p: .62, nk: -.12, np: 1.0, nr: .2, j: .9, k: .6, q: 0, H: ['b', .92, 1.36, -.24], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.05, .09, .66], wo: 1}, 'l'],
    [2.02, {u: .73, f: .18, p: 1.14, nk: 1.6, np: 1.5, nr: 0, j: .25, k: .8, q: 0, bk: 1, bl: .30, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .66], wo: .8}, 'x'],
    [2.50, {u: .74, f: .16, p: 1.12, nk: 1.6, np: 1.5, nr: .3, j: .15, k: .8, q: 0, shake: .5, bk: 1, bl: .28, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .66], wo: .7}, 'l'],
    [2.70, {u: .88, f: .02, p: .60, nk: .2, np: .4, ny: .4, nr: .5, j: .1, k: .6, q: 0, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .66], wo: .9}, 'x'],
    [3.2, {u: .88, f: .0, p: .62, nk: .6, np: .7, ny: -.2, nr: -.2, j: .3, k: .5, q: 0, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], wo: .4}, 's'],
    [3.6, {}, 's']],
  /* the same, held down longer: the foot stands on their hips, the beak takes hold of them by the ribs, and it stands up */
  wrip: [
    [0, {u: .88, f: 0, p: .70, nk: 1.0, np: 1.0, j: .3, k: .5, q: 0, H: ['v', .12, .02, .06], eH: [1, .3, .1], wo: .5}],
    [.34, {u: .95, f: -.08, p: .48, nk: .4, np: 1.0, nr: .2, j: .5, k: .4, q: 0, H: ['b', .92, 1.36, -.24], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.12, .55, .30], wo: .9}, 's'],
    [.50, {u: .82, f: .08, p: .70, nk: .7, np: 1.05, nr: 0, j: .9, k: .6, q: 0, H: ['b', .92, 1.36, -.24], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.05, .10, .52], wo: 1}, 'i'],
    [.85, {u: .82, f: .04, p: .76, nk: .5, np: 1.3, ny: -.2, nr: -.5, j: .9, k: .6, q: 0, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .52], wo: .8}, 's'],
    [1.0, {u: .72, f: .16, p: 1.14, nk: 1.6, np: 1.5, nr: 0, j: .35, k: .8, q: 0, bk: 1, bp: 'che', bl: .26, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .52], wo: .7, part: 0}, 'x'],
    [1.4, {u: .74, f: .12, p: 1.06, nk: 1.5, np: 1.45, nr: .3, j: .3, k: .8, q: 0, shake: .5, bk: 1, bp: 'che', bl: .26, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .52], wo: .8, part: 0}, 'l'],
    [2.05, {u: .82, f: .02, p: .84, nk: 1.25, np: 1.2, nr: -.2, j: .3, k: .7, q: 0, shake: .3, bk: 0, bp: 'che', H: ['b', .92, 1.36, -.24], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.05, .09, .52], wo: 1, part: .45}, 'l'],
    [2.25, {u: .96, f: -.10, p: .36, nk: .5, np: .35, nr: .3, ny: .4, j: .3, k: .4, q: 0, H: ['b', .92, 1.36, -.24], VH: ['b', .76, 1.25, .50], Hd: [.7, .4, -.5], eH: [.5, .7, -.5], FA: [.05, .09, .52], wo: 1, part: 1}, 'x'],
    [2.8, {u: .96, f: -.10, p: .34, nk: .45, np: .3, nr: .1, ny: .3, j: .3, k: .4, q: 0, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], FA: [.05, .09, .52], wo: .8, part: 1}, 'l'],
    [3.1, {u: .92, f: -.04, p: .5, nk: .7, np: .5, j: .8, k: .5, q: 0, H: ['b', .84, 1.02, -.18], VH: ['b', .74, 1.05, .50], Hd: [.7, .0, -.5], eH: [.5, .8, -.5], wo: .5, part: 1}, 's'],
    [3.6, {}, 's']],
  /* into a trunk or a wall: back over the hips with the wings opening, and all of it after them, chest first */
  wdrive: [
    [0, {u: .91, f: -.07, p: .50, nk: 1.0, np: 1.0, nr: .4, j: .2, k: .5, q: 0, H: ['v', .02, .06, .20], Hd: [-.9, -.1, -.3], eH: [1, .05, .2], hug: [0, .98, .50], wo: .44}],
    [.28, {u: .93, f: -.24, p: .16, nk: .1, np: .3, nr: 0, j: .8, k: .6, q: 0, H: ['v', .02, .04, .16], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.10, .46], wo: .8}, 's'],
    [.34, {u: .93, f: -.26, p: .14, nk: .0, np: .3, nr: 0, j: .9, k: .6, q: 0, H: ['v', .02, .04, .16], Hd: [-.9, 0, -.4], eH: [1, .1, .1], hug: [0, 1.10, .44], wo: .9}, 'l'],
    [.50, {u: .90, f: .22, p: .66, nk: .5, np: .2, nr: 0, j: 1.1, k: .6, q: 0, H: ['v', .16, .04, -.02], Hd: [-.4, .1, 1], eH: [1, .3, -.1], hug: [0, 1.0, 1.02], wo: .7}, 'i'],
    [.74, {u: .90, f: .20, p: .64, nk: .3, np: .2, nr: .3, j: .7, k: .6, q: 0, shake: .1, H: ['b', .30, 1.05, .96], Hd: [-.2, .3, 1], eH: [1, .4, 0], wo: .6}, 'l'],
    [1.1, {}, 's']],
  /* it screeches: drawn back, then everything thrown open and forward, as big as it can be */
  wscreech: [
    [0, {}],
    [.20, {u: .84, f: -.10, p: .40, nk: -.25, np: .10, j: .2, k: .5, q: 0, H: ['b', .74, 1.05, .05], VH: ['b', .70, 1.40, 1.0], Hd: [.7, .0, .2], eH: [.7, .5, -.5], wo: .6}, 'o'],
    [.38, {u: .84, f: .16, p: .86, nk: 1.10, np: -.18, j: 1.2, k: .6, q: 0, H: ['b', .98, 1.62, -.10], VH: ['b', .78, 1.66, .95], Hd: [.7, .6, -.2], eH: [.5, .1, -.8], wo: 1}, 'i'],
    [.80, {u: .85, f: .15, p: .82, w: .10, nk: 1.02, np: -.20, nr: .22, j: 1.15, k: .6, q: 0, H: ['b', .98, 1.70, -.14], VH: ['b', .78, 1.72, .95], Hd: [.7, .6, -.2], eH: [.5, .1, -.8], wo: 1}, 's'],
    [1.20, {u: .83, f: .16, p: .86, w: -.10, nk: 1.12, np: -.15, nr: -.22, j: 1.0, k: .6, q: 0, H: ['b', .96, 1.56, -.10], VH: ['b', .76, 1.60, .95], Hd: [.7, .5, -.2], eH: [.5, .1, -.8], wo: .95}, 's'],
    [1.6, {}, 's']],
  /* struck: the wings jerk open, the head is flung back; down on its knuckles, turned from it */
  wflinch: [
    [0, {}],
    [.05, {u: .80, p: .50, w: -.4, r: .3, nk: -.1, np: -.3, ny: .5, nr: .5, j: 1, k: .6, H: ['b', .76, 1.05, .20], Hd: [.5, .4, .5], eH: [.8, .5, -.4], wo: .8}, 'x'],
    [.17, {u: .56, p: 1.12, w: .12, r: -.15, nk: .9, np: -.1, ny: -.2, nr: -.4, j: .8, k: .9, q: 1, H: ['g', .42, .52], eH: [1, .7, -.2], wo: .4}, 'o'],
    [.5, {}, 's']],
  /* down out of the air: the legs take it, then the knuckles, and the wings shut */
  wland: [
    [0, {u: .50, p: 1.05, nk: .5, np: .1, j: .3, k: .9, q: 1, H: ['g', .46, .62], eH: [1, .7, -.2], wo: .6}],
    [.12, {u: .44, p: 1.20, nk: .8, np: .1, j: .5, k: .9, q: 1, H: ['g', .46, .62], eH: [1, .8, -.2], wo: .5}, 'o'],
    [.5, {}, 's']]
});
for (const k in FMOV) if (k[0] == 'w') for (const f of FMOV[k]) { const c = f[1]; for (const [h, a, b] of [['H', 'A', 'B'], ['VH', 'VA', 'VB'], ['Hd', 'Ad', 'Bd'], ['eH', 'eA', 'eB']]) if (c[h]) { c[a] = c[a] || c[h]; c[b] = c[b] || c[h] }
  /* seen from its own eyes (85) a blow goes through the picture, not below it */
  for (const a of ['VA', 'VB']) if (c[a] && c[a][0] == 'b') c[a] = ['b', c[a][1] * .8, max(1.50, c[a][2] + .12), max(1.12, c[a][3] + .15)] }
Object.assign(FEYE, {wtalon: [-.1, .3], wfold: [.2, .2], wrear: [-.1, .2], wland: [0, -.3], whug: [-.1, .1], wpeck: [.1, 0]});

Object.assign(FEYE, {wpin: [-.1, .3], wrip: [-.1, .3], wspear: [0, .1], wshroud: [-.15, .2], wnape: [0, .15], wpluck: [0, .15]});

/* ---------- how it finishes them (46f): with its beak, under its foot, inside its wings ---------- */
Object.assign(ENDS, {
  spear:  {mv: 'wspear', up: 1, kv: 2, fat: 1.23, out: 2.6, len: 3.2, how: 'speared', neck1: 1, snd: [[.95, 'growl', .7], [1.2, 'stab', 1], [1.96, 'tear', .6]]},
  shroud: {mv: 'wshroud', up: 1, kv: 1, fat: 2.35, out: 3.4, len: 3.9, how: 'smothered', quiet: 1, snd: [[.8, 'rustle', .8], [1.28, 'snap', .7], [2.26, 'crunch', .6], [2.3, 'snap', .9]]},
  hack:   {mv: 'wnape', kv: 0, fat: 1.86, out: 2.7, len: 3.2, how: 'nape', neck1: 1, snd: [[.4, 'sniff', .7], [1.27, 'crunch', .6], [1.5, 'growl', .6]]},
  pluck:  {mv: 'wpluck', kv: 0, fat: 2.0, out: 3.1, len: 3.6, how: 'pulled', off: 'head', snd: [[.6, 'crunch', .4], [1.2, 'growl', .8], [1.7, 'crunch', .5]]},
  pin:    {mv: 'wpin', kv: 2, fat: 2.12, out: 2.75, len: 3.6, how: 'beaked', neck1: 1, lie: 1.0, snd: [[.48, 'thud', .8], [1.15, 'stab', .8], [1.49, 'stab', .9], [1.7, 'growl', .8], [2.02, 'stab', 1]]},
  rip:    {mv: 'wrip', kv: 1, fat: 2.12, out: 2.95, len: 3.6, how: 'ripped', off: 'half', beak: 1, lie: 1.0, snd: [[.48, 'thud', .8], [.98, 'crunch', .7], [1.3, 'growl', .9], [1.7, 'tear', .7]]},
});
END_BY[3] = {f: ['spear', 'shroud'], b: ['hack', 'pluck'], l: ['pin', 'rip']};   // [tapped, held down]
Object.assign(END_SAY, {spear: 'stab the neck', shroud: 'smother', hack: 'bite the neck', pluck: 'pull the head off', pin: 'peck', rip: 'tear in two'});
Object.assign(END_CAM, {wspear: [.9, .9, -.2], wshroud: [.7, .95, -.1], wnape: [-1.0, .86, -.1], wpluck: [.9, .9, -.1], wpin: [1.0, .9, .1], wrip: [-1.0, .92, .1], wdrive: [.35, 1, 0]});
Object.assign(MON_DIE, {speared: 'Speared by its beak', smothered: 'Smothered in its wings', beaked: 'Pinned down and pecked to death', ripped: 'Torn in two by its beak'});

/* what it is doing now, as 46e fightNow: {k: the movement, t, arm, v} or null */
function shrNow(R, e, dt) {
  const a = e.anim, W = e.wing || SHR_W0; if (e.carryBig || e.wsw || !/^(ok|hold|kill)$/.test(e.state) || W.air || W.stun || W.hit) { R.fT = null; return null }
  const end = wayMove(e); if (end) return end.k == 'dashed' ? {...end, k: 'wdrive'} : end; if (e.state == 'kill') return null;/* 46f */
  const arm = a && a.arm != null ? a.arm : 1;
  if (e.state == 'hold' || a && (a.n == 'slam' || a.n == 'mthrow')) { const k = a && SHR_MOVE[a.n] && a.n != 'lift' && a.n != 'grab' ? SHR_MOVE[a.n] : SHR_MOVE.hold; return {k: typeof k == 'string' ? k : SHR_MOVE.hold, t: a ? a.t || 0 : 9, arm: 1, v: e.vic} }
  if (a) {
    const M = SHR_MOVE[a.n], t = a.cx != null ? a.cx * cxK(a) : a.t || 0; if (!M) return null;
    if (a.n == 'bash' && e.tool) return null;/* (a club goes as any of them swings one) */ if (a.n == 'claw') return e.tool ? null : {k: M[clamp((a.v || 1) - 1, 0, 2)], t, arm, v: a.tg};
    if (a.n == 'smash') return a.rel == null || a.t < a.rel ? {k: M[0], t, arm, v: null} : {k: M[1], t: a.t - a.rel, arm, v: null};
    return {k: M, t, arm: a.leg != null ? a.leg : arm, v: a.vid ?? a.tg};
  }
  if (R.mix > 0) { R.fT = null; return null }
  if (e.roarT > 0 && e.ground && hypot(e.vel[0], e.vel[2]) < 3 && e.state == 'ok') return {k: SHR_MOVE.call, t: max(0, 1.6 - e.roarT), arm: 1, v: null};
  const S = R.fT || (R.fT = {s: e.stag || 0, k: null, t: 0, air: 0}), up = !e.ground; S.t += dt; S.air = up ? S.air + dt : S.air;
  if ((e.stag || 0) > S.s + .04 && !up) { S.k = SHR_MOVE.hurt; S.t = 0; S.arm = e.vel[0] * cos(e.yaw) - e.vel[2] * sin(e.yaw) > 0 ? 1 : 0 } S.s = e.stag || 0;
  if (!up && S.air > .22) { S.k = SHR_MOVE.land; S.t = 0; S.arm = 1 } if (!up) S.air = 0; else S.k = null;
  if (S.k) { const K = FMOV[S.k]; if (S.t < K[K.length - 1][0]) return {k: S.k, t: S.t, arm: S.arm, v: null}; S.k = null }
  return null;
}
/* the two moments it is between, as 46e Rig.fight. Carrying somebody through the air it has them in its feet: the hold is there, not
   between its hands (46e fightGrip, 46c holdPoint) */
ShrikeRig.prototype.fight = function (e, dt) {
  if (e.state == 'hold' && (e.wing || SHR_W0).air) { const m = {hug: [0, .3, .1]}, F = this.F && this.F.k == 'aloft' ? this.F : {k: 'aloft', t: 0}; F.t += dt; return this.F = Object.assign(F, {end: 0, sa: 1, c0: m, c1: m, u: 1, V: null, sh: 0, q: 0, tb: 9, fr: null, at: null, g: [null, null]}) }
  if (this.F && this.F.k == 'aloft') this.F = null;
  let N = this.rag ? null : shrNow(this, e, dt); const O = this.F; if (N && !FMOV[N.k]) N = null;   // (a movement of a newer page: 46e)
  if (!N) { if (!O) return null; if (!O.end) { O.end = 1; O.tb = 0; O.fr = O.at } O.tb += dt; O.u = 0; O.c0 = O.c1 = {}; if (O.tb >= .16 || !/^(ok|hold|kill)$/.test(e.state)) { this.F = null; return null } O.sh = 0; return O }
  const K = FMOV[N.k]; let i = 0; while (i < K.length - 1 && N.t >= K[i + 1][0]) i++;
  const j = min(i + 1, K.length - 1), a = K[i], b = K[j], u = j == i ? 1 : clamp((N.t - a[0]) / (b[0] - a[0])), F = O || {};
  if (!O || O.end || O.k != N.k || N.t < O.t - .06) { F.fr = O ? O.at : this.ha && this.ha[0] && this.ha[1] ? {n: {}, a: this.ha.map(q => [...q])} : null; F.tb = 0; F.at = null; F.g = [null, null]; F.end = 0 } else F.tb += dt;
  F.k = N.k; F.t = N.t; F.sa = N.arm ? -1 : 1; F.c0 = a[1]; F.c1 = b[1]; F.u = FEASE[b[2] || 's'](u); F.V = N.v != null ? G.ents && G.ents.find(x => x.id === N.v) : null; F.sh = lerp(F.c0.shake || 0, F.c1.shake || 0, F.u); F.q = (F.u < .5 ? F.c0 : F.c1).q;
  return this.F = F;
};
