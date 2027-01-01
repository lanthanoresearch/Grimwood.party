/* ===== How they act in the endings (owner messages 403, 408; the scenes: 92a-endings) =====
   What a monster does over its last victim, or before it goes, is a movement of moments as in a fight (46e FMOV has the key to them),
   each kind's own; which one it is in stands in m.fin = {k, t, v: on whom}. Where somebody walks, or the Shrike flies, is worked out whole
   before the scene begins (finTrail, finFly) and only read by the time: so a scene is tried beforehand, and is the same on every page
   at any speed. What the films change on anybody (shape, wings, what they hold, pose) is put back as it ends (finKeep, finBack). */
Object.assign(FMOV, {
  /* The Beast: down in them on its knuckles, tears, chews with its head up, goes back; then it has heard itself think, rears and roars */
  finFeed: [
    [0, {u: .78, f: .10, p: 1.26, np: .95, nr: 0, j: .5, k: .8, q: 1, A: ['t', .16, .10, 0, 'che'], Ad: [-.2, -.8, .5], eA: [1, .6, 0], B: ['g', .50, .78], eB: [1, .5, -.2]}],
    [.9, {u: .72, f: .16, p: 1.36, w: .08, np: 1.20, nr: .15, j: .7, k: .8, q: 1, A: ['t', .16, .10, 0, 'che'], Ad: [-.2, -.8, .5], eA: [1, .6, 0], B: ['g', .50, .78], eB: [1, .5, -.2]}, 's'],
    [1.5, {u: .73, f: .14, p: 1.34, w: -.06, np: 1.15, nr: -.2, j: .15, k: .8, q: 1, shake: .35, A: ['t', .16, .10, 0, 'che'], Ad: [-.2, -.8, .5], eA: [1, .6, 0], B: ['g', .50, .78], eB: [1, .5, -.2]}, 's'],
    [1.8, {u: .88, f: -.04, p: .92, w: .22, np: .30, ny: .15, nr: .3, j: .12, k: .7, q: 1, A: ['t', .16, .12, -.04, 'che'], Ad: [-.2, -.8, .5], eA: [1, .7, 0], B: ['g', .50, .78], eB: [1, .5, -.2]}, 'i'],
    [2.2, {u: .87, f: -.03, p: .94, w: .15, np: .10, ny: .45, nr: .1, j: .38, k: .7, q: 1, A: ['g', .52, .74], eA: [1, .5, -.2], B: ['g', .50, .78], eB: [1, .5, -.2]}, 's'],
    [2.55, {u: .87, f: -.03, p: .95, w: .1, np: .12, ny: .5, nr: .05, j: .12, k: .7, q: 1, A: ['g', .52, .74], eA: [1, .5, -.2], B: ['g', .50, .78], eB: [1, .5, -.2]}, 's'],
    [2.9, {u: .88, f: -.03, p: .94, w: 0, np: .08, ny: .2, nr: -.05, j: .36, k: .7, q: 1, A: ['g', .52, .74], eA: [1, .5, -.2], B: ['g', .50, .78], eB: [1, .5, -.2]}, 's'],
    [3.3, {u: .87, f: -.02, p: .97, w: -.1, np: .15, ny: -.3, nr: -.1, j: .1, k: .7, q: 1, A: ['g', .52, .74], eA: [1, .5, -.2], B: ['g', .50, .78], eB: [1, .5, -.2]}, 's'],
    [4.2, {u: .73, f: .15, p: 1.35, w: -.08, np: 1.15, ny: 0, nr: .2, j: .6, k: .8, q: 1, A: ['g', .52, .74], eA: [1, .5, -.2], B: ['t', .16, .10, 0, 'che'], Bd: [-.2, -.8, .5], eB: [1, .6, 0]}, 's'],
    [4.7, {u: .74, f: .14, p: 1.33, w: .06, np: 1.1, nr: -.15, j: .15, k: .8, q: 1, shake: .4, A: ['g', .52, .74], eA: [1, .5, -.2], B: ['t', .16, .10, 0, 'che'], Bd: [-.2, -.8, .5], eB: [1, .6, 0]}, 's'],
    [5.05, {u: .90, f: -.05, p: .88, w: 0, np: -.02, ny: 0, nr: 0, j: .2, k: .7, q: 1, A: ['g', .52, .74], eA: [1, .5, -.2], B: ['g', .50, .78], eB: [1, .5, -.2]}, 'i'],
    [5.5, {u: .90, f: -.05, p: .87, w: 0, np: -.05, ny: 0, nr: .06, j: .15, k: .7, q: 1, A: ['g', .52, .74], eA: [1, .5, -.2], B: ['g', .50, .78], eB: [1, .5, -.2]}, 's'],
    [6.1, {u: 1.05, f: -.08, p: .10, w: 0, np: -.15, j: .45, k: .5, q: 0, H: ['b', .78, .95, .28], Hd: [0, -.9, .3], eH: [1, .1, -.5]}, 's'],
    [6.5, {u: 1.06, f: -.04, p: -.06, w: .12, np: -.45, nr: .1, j: 1.1, k: .4, q: 0, shake: .12, H: ['b', .98, 1.12, .22], Hd: [.3, -.6, .5], eH: [1, .2, -.5]}, 'i'],
    [7.3, {u: 1.05, f: -.03, p: -.02, w: -.14, np: -.38, nr: -.12, j: 1.05, k: .4, q: 0, shake: .12, H: ['b', .96, 1.06, .26], Hd: [.3, -.6, .5], eH: [1, .2, -.5]}, 'l'],
    [7.8, {u: 1.0, f: 0, p: .28, w: 0, np: .1, j: .3, k: .5, q: 0, H: ['b', .70, .80, .42], Hd: [0, -.9, .3], eH: [1, .1, -.5]}, 's'],
    [8.6, {}, 's']],
  /* and before it goes: up on its hind legs, it takes the air in, one way and the other */
  finSniff: [
    [.3, {}],
    [1.1, {u: 1.06, f: -.04, p: .14, np: -.22, ny: .4, j: .25, k: .4, q: 0, H: ['b', .74, .72, .22], Hd: [0, -1, .2], eH: [1, .1, -.5]}, 's'],
    [1.7, {u: 1.06, f: -.04, p: .12, np: -.30, ny: -.35, j: .15, k: .4, q: 0, H: ['b', .74, .72, .22], Hd: [0, -1, .2], eH: [1, .1, -.5]}, 's'],
    [2.1, {u: 1.05, f: -.02, p: .18, np: -.05, ny: -.3, j: .2, k: .4, q: 0, H: ['b', .74, .72, .24], Hd: [0, -1, .2], eH: [1, .1, -.5]}, 'l'],
    [2.9, {}, 's']],
  /* The Pale One: over them like a spider, its face on theirs; then the head snaps to what it hears, the other way, and to us. It stands up,
     far too tall, tilts its head, and is listening elsewhere */
  finHark: [
    [0, {u: .60, f: .06, p: 1.22, np: .95, nr: 0, j: .2, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1, 0]}],
    [1.0, {u: .54, f: .10, p: 1.32, np: 1.05, nr: .55, j: .35, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1.1, 0]}, 's'],
    [2.0, {u: .55, f: .09, p: 1.31, np: 1.0, nr: -.5, j: .1, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1.1, 0]}, 's'],
    [2.25, {u: .55, f: .09, p: 1.30, np: 1.0, nr: -.5, j: .1, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1.1, 0]}, 'l'],
    [2.35, {u: .60, f: .03, p: 1.20, np: -.05, ny: .85, nr: .5, j: .05, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 'x'],
    [3.15, {u: .60, f: .03, p: 1.20, np: -.08, ny: .88, nr: .55, j: .05, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 'l'],
    [3.26, {u: .59, f: .03, p: 1.21, np: -.02, ny: -.75, nr: -.55, j: .05, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 'x'],
    [3.85, {u: .59, f: .03, p: 1.21, np: -.02, ny: -.78, nr: -.5, j: .05, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 'l'],
    [3.96, {u: .60, f: .04, p: 1.20, np: 0, ny: 0, nr: .3, j: .1, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 'x'],
    [4.5, {u: .60, f: .04, p: 1.20, np: 0, ny: 0, nr: .36, j: .7, k: 1, q: 1, H: ['g', .40, .96], Hd: [0, -.35, 1], eH: [1, 1, 0]}, 's'],
    [5.9, {u: 1.10, f: -.05, p: .34, np: .25, ny: 0, nr: .1, j: .15, k: .4, q: 0, H: ['b', .36, .56, .34], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 's'],
    [6.9, {u: 1.12, f: -.05, p: .28, np: .15, ny: 0, nr: .75, j: .25, k: .4, q: 0, H: ['b', .36, .54, .30], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 's'],
    [7.2, {u: 1.12, f: -.05, p: .28, np: .15, ny: 0, nr: .77, j: .05, k: .4, q: 0, H: ['b', .36, .54, .30], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 'l'],
    [7.3, {u: 1.08, f: -.02, p: .36, np: -.1, ny: .8, nr: -.35, j: .05, k: .5, q: 0, H: ['b', .38, .54, .34], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 'x'],
    [7.7, {u: 1.08, f: -.02, p: .36, np: -.1, ny: .82, nr: -.3, j: .05, k: .5, q: 0, H: ['b', .38, .54, .34], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 'l'],
    [8.3, {}, 's']],
  finHear: [
    [.4, {}],
    [1.0, {u: 1.10, p: .36, np: .1, ny: 0, nr: 0, j: .1, k: .4, q: 0, H: ['b', .36, .54, .30], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 's'],
    [1.1, {u: 1.10, p: .36, np: -.08, ny: .8, nr: .5, j: .05, k: .4, q: 0, H: ['b', .36, .54, .30], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 'x'],
    [1.8, {u: 1.10, p: .36, np: -.08, ny: .82, nr: .55, j: .4, k: .4, q: 0, H: ['b', .36, .54, .30], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 'l'],
    [1.9, {u: 1.08, p: .42, np: 0, ny: -.3, nr: -.5, j: .05, k: .5, q: 0, H: ['b', .38, .52, .34], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 'x'],
    [2.4, {u: 1.08, p: .42, np: 0, ny: -.3, nr: -.5, j: .05, k: .5, q: 0, H: ['b', .38, .52, .34], Hd: [0, -1, .15], eH: [.9, .1, -.7]}, 'l'],
    [2.9, {}, 's']],
  /* The Skinwalker: as heavy as it is, over them, smelling; what follows it does as a person (finStand_) */
  finLoom: [
    [0, {u: .84, f: .02, p: 1.12, np: .75, nr: .2, j: .3, k: .7, q: 1, H: ['g', .54, .86], eH: [1, .5, -.3]}],
    [1.4, {u: .76, f: .12, p: 1.28, np: 1.0, nr: -.35, j: .15, k: .8, q: 1, H: ['g', .54, .86], eH: [1, .6, -.3]}, 's'],
    [2.2, {u: .78, f: .10, p: 1.25, np: .9, nr: -.45, j: .4, k: .8, q: 1, H: ['g', .54, .86], eH: [1, .6, -.3]}, 's'],
    [3.2, {}, 's']],
  /* The Shrike: its wings round them like a hawk's, the beak goes in, pulls, and again; the head comes up, one way, the other. Then it opens
     everything and screams, and gathers itself */
  finMantle: [
    [0, {u: .74, f: .02, p: .98, nk: 1.25, np: .85, nr: 0, j: .2, k: .8, q: 1, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .58}],
    [.9, {u: .72, f: .06, p: 1.05, nk: 1.45, np: 1.05, nr: .2, j: .35, k: .8, q: 1, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .62}, 's'],
    [1.05, {u: .70, f: .12, p: 1.16, nk: 1.9, np: 1.25, nr: .1, j: .5, k: .8, q: 1, bk: 1, bp: 'che', bl: .30, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .62}, 'i'],
    [1.4, {u: .71, f: .10, p: 1.14, nk: 1.85, np: 1.2, nr: -.2, j: .05, k: .8, q: 1, shake: .25, bk: 1, bp: 'che', bl: .28, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .60}, 's'],
    [1.7, {u: .78, f: -.02, p: .92, nk: .95, np: .55, ny: .2, nr: .3, j: .05, k: .7, q: 1, bk: 0, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .58}, 'i'],
    [2.3, {u: .78, f: -.02, p: .92, nk: .80, np: .05, ny: .1, nr: 0, j: .45, k: .7, q: 1, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .56}, 's'],
    [2.6, {u: .75, f: .04, p: 1.02, nk: 1.5, np: 1.05, nr: -.2, j: .4, k: .8, q: 1, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .60}, 's'],
    [2.75, {u: .70, f: .12, p: 1.16, nk: 1.9, np: 1.25, nr: 0, j: .5, k: .8, q: 1, bk: 1, bp: 'che', bl: .30, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .62}, 'i'],
    [3.1, {u: .72, f: .08, p: 1.12, nk: 1.8, np: 1.2, nr: .3, j: .05, k: .8, q: 1, shake: .25, bk: 1, bp: 'che', bl: .28, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .6}, 's'],
    [3.45, {u: .84, f: -.06, p: .78, nk: .45, np: .0, ny: .5, nr: .3, j: .1, k: .6, q: 1, bk: 0, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .5}, 'i'],
    [4.1, {u: .84, f: -.06, p: .78, nk: .42, np: -.02, ny: .52, nr: .35, j: .1, k: .6, q: 1, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .48}, 'l'],
    [4.2, {u: .84, f: -.06, p: .78, nk: .42, np: 0, ny: -.45, nr: -.35, j: .1, k: .6, q: 1, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .48}, 'x'],
    [4.8, {u: .84, f: -.06, p: .78, nk: .42, np: 0, ny: -.45, nr: -.3, j: .1, k: .6, q: 1, H: ['g', .62, .58], eH: [1, .5, -.5], wo: .48}, 'l'],
    [5.25, {u: .90, f: -.10, p: .36, nk: -.2, np: .1, ny: 0, nr: 0, j: .3, k: .5, q: 0, H: ['b', .84, 1.15, .05], Hd: [.7, 0, .2], eH: [.7, .5, -.5], wo: .75}, 's'],
    [5.5, {u: .90, f: .10, p: .78, nk: 1.0, np: -.15, j: 1.2, k: .6, q: 0, H: ['b', .98, 1.62, -.10], Hd: [.7, .6, -.2], eH: [.5, .1, -.8], wo: 1}, 'i'],
    [6.2, {u: .90, f: .10, p: .76, w: .08, nk: .95, np: -.18, nr: .2, j: 1.1, k: .6, q: 0, shake: .08, H: ['b', .98, 1.68, -.12], Hd: [.7, .6, -.2], eH: [.5, .1, -.8], wo: 1}, 's'],
    [6.7, {u: .80, f: 0, p: .80, nk: .7, np: 0, ny: 0, nr: 0, j: .2, k: .7, q: 0, H: ['b', .92, 1.35, -.15], Hd: [.7, .3, -.3], eH: [.5, .3, -.7], wo: .8}, 's'],
    [7.6, {}, 's']],
  finPreen: [
    [.3, {}],
    [.8, {u: .84, p: .62, nk: .3, np: .1, ny: .5, nr: .3, j: .1, k: .6, q: 0, H: ['b', .66, .78, .18], eH: [.8, .4, -.5], wo: .30}, 's'],
    [1.5, {u: .84, p: .62, nk: .3, np: .1, ny: .52, nr: .35, j: .1, k: .6, q: 0, H: ['b', .66, .78, .18], eH: [.8, .4, -.5], wo: .28}, 'l'],
    [1.6, {u: .84, p: .62, nk: .35, np: -.05, ny: -.3, nr: -.3, j: .1, k: .6, q: 0, H: ['b', .66, .78, .18], eH: [.8, .4, -.5], wo: .28}, 'x'],
    [2.1, {u: .84, p: .60, nk: .35, np: -.05, ny: -.3, nr: -.3, j: .1, k: .6, q: 0, H: ['b', .70, .90, .10], eH: [.8, .4, -.5], wo: .35}, 'l'],
    [2.7, {u: .88, p: .48, nk: .2, np: -.1, ny: 0, nr: 0, j: .4, k: .5, q: 0, H: ['b', .98, 1.45, -.05], Hd: [.7, .4, -.2], eH: [.5, .2, -.8], wo: .95}, 's'],
    [3.3, {}, 's']],
});
for (const k of ['finFeed', 'finSniff', 'finHark', 'finHear', 'finLoom', 'finMantle', 'finPreen']) moveBoth(k);
{ const f = wayMove; wayMove = e => { const q = e && e.mon && e.fin; return q && G.phase == 'rise' ? q.t != null && q.t < FMOV[q.k][FMOV[q.k].length - 1][0] ? {k: q.k, t: q.t, arm: 1, v: q.v} : null : f(e) } }
/* a torch is let sink in the films: how high it is held, 0 to 2 (48-torch) */
{ const f = lightLv; lightLv = (R, e, k, dt, look, busy) => G.phase == 'rise' && e.finTh != null ? R.thS = damp(R.thS ?? 1, e.finTh, 1.8, dt) : f(R, e, k, dt, look, busy) }
/* what each kind does over somebody: how far its feet are from them (m), the movement, when it turns to go and how, and [when, sound, how loud] */
const FIN_KIND = [
  {off: 1.50, over: 'finFeed', go: 8.0, idle: 'finSniff', v: 1.75, r: 1.5, snd: [[1.45, 'growl', .5], [4.65, 'growl', .6], [6.15, 'roar', 1]]},
  {off: 1.40, over: 'finHark', go: 7.7, idle: 'finHear', v: 3.6, r: 2.6, low: 1, snd: [[1.1, 'sniff', .8], [4.0, 'pclick', .9], [4.35, 'pclick', .7], [7.0, 'clicks', .7]]},
  {off: 1.60, over: 'finLoom', go: 8.1, idle: null, v: 1.1, r: 1.2, snd: [[.8, 'sniff', .8], [1.7, 'skturn', .8], [9.6, 'skhum', 1]]},
  {off: 1.45, over: 'finMantle', go: 7.1, idle: 'finPreen', v: 1.5, r: 1.8, snd: [[1.05, 'tear', .3], [2.75, 'tear', .3], [5.35, 'roar', .9]]}];
const finKind = m => FIN_KIND[mtypeOf(m)] || FIN_KIND[0];
/* (heard on this page only, each makes its own) */
function finSay(m, L, t, S) { for (let i = S.n | 0; i < L.length && t >= L[i][0]; i++) { S.n = i + 1; if (t < L[i][0] + .4) fenced('ending sound', fxHook, {type: 'snd', n: L[i][1], p: [...m.pos], id: m.id, v: L[i][2]}) } }

/* ---------- what is put back ---------- */
const FIN_OWN = ['form', 'fm', 'dis', 'lt', 'tool', 'wt', 'psx', 'kit0', 'hold', 'jaw', 'crouch', 'prone', 'sit'];
function finKeep(e) { const L = RISE.was || (RISE.was = new Map()); if (L.has(e)) return; const o = {}; for (const k of FIN_OWN) o[k] = e[k]; o.wing = e.wing ? {...e.wing} : undefined; o.state = e.state; L.set(e, o) }
function finSwap(e, o) { for (const k in o) { if (k == 'state') continue; const v = e[k]; e[k] = o[k]; o[k] = v } }
/* all as it was. put: where they stood too (no scene came of it) */
function finBack(put) {
  const L = RISE.was; RISE.was = null; if (!L) return;
  for (const [e, o] of L) { finSwap(e, o); e.fin = null; e.finTh = null; e.anim = null; e.roarT = 0; if (e.mon) { e.ground = true; e.pitch = 0 } if (put && alive(e) && e.end) { e.pos = [...e.end.p]; e.yaw = e.look = e.end.y; e.state = o.state; e.vel = [0, 0, 0]; finNew(e) } }
}
/* the record of the night (92c) is made while the film runs: of the night, not of the film */
{ const f = keptPack; keptPack = () => { const L = RISE.was; if (L) for (const [e, o] of L) finSwap(e, o); try { return f() } finally { if (L) for (const [e, o] of L) finSwap(e, o) } } }

/* it is somewhere else now: its body starts afresh there (and forgets how high its feet stood where it came from) */
function finNew(e) { const R = e.rig; for (let i = 0; i < 2; i++) { R.first = 1; R.rz = 0; try { R.update(e, 1 / 60, surf) } catch (x) { } } R.rz = 0 }

/* not in this picture: out of sight, and the flame they carry with them */
function finAway(e) { e.pos = [e.pos[0], e.pos[1] - 500, e.pos[2]]; e.lp = null }

/* ---------- ways ---------- */
/* on foot from p, facing yaw, along the free way W (finWay): it turns as it goes and comes onto the line. Every 1/30 s: [x, y, z, yaw, speed] */
function finTrail(p, yaw, W, o, T) {
  const L = []; let x = p[0], y = p[1], z = p[2], yr = 0, v = 0; const h = 1 / 30;
  for (let t = 0; t <= T + .05; t += h) {
    L.push([x, y, z, yaw, v]); const s = (x - p[0]) * W.f[0] + (z - p[2]) * W.f[2], a = madd(p, W.f, max(s, 0) + 2.6), er = wrapA(atan2(a[0] - x, a[2] - z) - yaw);
    yr = damp(yr, clamp(2.6 * er, -o.r, o.r), 5, h); yaw += yr * h;
    const want = o.v * (o.run ? lerp(.4, 1, smooth(.5, 1.4, t)) : 1) * smooth(0, .8, t) * lerp(.12, 1, smooth(1.5, .35, abs(er))) * smooth(W.l + .2, W.l - 1.6, s); v = damp(v, want, 4, h);
    x += sin(yaw) * v * h; z += cos(yaw) * v * h; y = surf(x, z, y + .6);
  }
  return L;
}
const finOn = (L, t) => { const q = clamp(t * 30, 0, L.length - 1.001), i = floor(q), a = L[i], b = L[i + 1] || a, u = q - i; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), a[3] + wrapA(b[3] - a[3]) * u, lerp(a[4], b[4], u), (b[1] - a[1]) * 30] };
/* ...and it is there at t of that way */
function finStep(e, L, t) { const q = finOn(L, t), v = t < 0 ? 0 : q[4]; e.pos = [q[0], q[1], q[2]]; e.yaw = q[3]; e.vel = [sin(q[3]) * v, 0, cos(q[3]) * v]; return q }
/* the Shrike up and away from p: a heave off the ground, then the beats lift it, round to yaw y1, over whatever stands there. null: something is in the way */
function finFly(p, y0, y1, T) {
  const L = []; let [x, y, z] = p, yaw = y0, yr = 0, v = 0, vy = 0; const h = 1 / 30, g0 = y;
  for (let t = 0, n = 0; t <= T + .05; t += h, n++) {
    L.push([x, y, z, yaw, v]); const er = wrapA(y1 - yaw); yr = damp(yr, clamp(2 * er, -1.5, 1.5) * smooth(.25, .9, t), 4, h); yaw += yr * h;
    v = damp(v, 7.5 * smooth(.3, 2.6, t) * lerp(.35, 1, smooth(1.5, .3, abs(er))), 2.5, h); vy = damp(vy, t < .25 ? 4.2 : 2.7 + 1.0 * sin(t * 5.6), 7, h);
    x += sin(yaw) * v * h; z += cos(yaw) * v * h; y += vy * h;
    if (n % 3 == 0 && t > .3) { const c = [x, y + 1.3, z], o = L[max(0, n - 3)]; if (crownPush([...c], .9) || sweep([o[0], o[1] + 1.3, o[2]], c, .7) < 1 || rimDist(x, z) > 60) { if (t > T * .8) { for (let k = n; k < T * 30 + 3; k++) L.push(L[n]); return L } return null } if (y < terrainH(x, z) + .3) return null }
  }
  return L[L.length - 1][1] - g0 > 2 ? L : null;
}
/* it flies that way from t = 0 on; before that it is on its feet */
function finAir(m, L, t, dt) {
  const w = wingOf(m); if (t < 0) { m.vel = [0, 0, 0]; return } const q = finOn(L, t); m.pos = [q[0], q[1], q[2]]; m.yaw = m.look = q[3]; m.vel = [sin(q[3]) * q[4], q[5], cos(q[3]) * q[4]]; m.ground = false; m.pitch = .15; m.flT = 1;
  if (!w.air) { shrikeSet(m, {air: 1, perch: 0, ld: 0, dive: 0}); fenced('ending sound', fxHook, {type: 'snd', n: 'rustle', p: [...m.pos], v: .8}) } wingStep(m, dt);
}

/* ---------- what stands before a lens ---------- */
/* is a crown or a young tree between a and b (sweep knows only the wood) */
function finLeafy(a, b) {
  let hit = 0; const d = [b[0] - a[0], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1] || 1, see = t => {
    if (hit || t.sp == null || TREES[t.sp] && TREES[t.sp].dead) return; const u = clamp(((t.x - a[0]) * d[0] + (t.z - a[2]) * d[1]) / l2), x = a[0] + d[0] * u - t.x, z = a[2] + d[1] * u - t.z, y = lerp(a[1], b[1], u) - t.y, lo = t.H * (TREES[t.sp] && TREES[t.sp].lo || .3) * .7, R = max(.3, t.H * .13) * clamp((t.H - y) / max(.1, t.H - lo) + .25);
    if (t.H > 6 ? y > lo && y < t.H && hypot(x, z) < R : y < t.H && hypot(x, z) < max(.5, t.H * .28)) hit = 1 };
  for (let i = 0; i <= 2; i++) { const q = mix3(a, b, i / 2); solids(q[0], q[2], 9, c => { for (const t of c.trees) see(t) }) }
  return hit;
}
/* a trunk close beside the lens, filling half of the picture: worth this much less */
const finTight = (p, a) => { const q = mix3(p, a, .65); q[1] = p[1] + .5; return 2.2 * (1 - sweep(add(p, [0, .5, 0]), q, 1)) };
/* a burning torch somebody let fall: not right before the lens, nor on the way to what it looks at */
const finGlare = (p, a) => G.items.some(i => (i.k == 'torch' || i.k == 'flare') && i.lit && (() => { const u = clamp(((i.p[0] - p[0]) * (a[0] - p[0]) + (i.p[2] - p[2]) * (a[2] - p[2])) / max(.01, dist2(a, p) ** 2)), q = mix3(p, a, u); return hypot(i.p[0] - q[0], i.p[2] - q[2]) < lerp(2, .5, u) })());

/* another of the dead right before the lens, on the way to who it is about */
const finNear = (p, a, lie, v) => lie.some(([q, r]) => { if (r < .7) return false; const d = dist2(q, p), u = ((q[0] - p[0]) * (a[0] - p[0]) + (q[2] - p[2]) * (a[2] - p[2])) / max(.01, d * dist2(a, p)); return d < 1.3 || d < 2.6 && u > .8 });

/* ---------- people ----------
   One of them in a film: where they come from, where they stand and what they face, and what they do there.
   {e, a: from, b: to, go: when, v: how fast, face: yaw there, L: the way, role} */
const finLegs = e => e.state == 'ok' && (e.limb || []).every((v, i) => i < 2 || v);
function finMan(e, b, face, o) {
  finKeep(e); const M = {e, b: [...b], face, go: 9e9, role: 'stand', ...o}; M.a = M.a && finLegs(e) ? M.a : null; if (e.state == 'down') e.state = 'ok'; if (!finLegs(e)) M.role = 'rest';
  if (M.a) { const d = dist2(M.a, M.b); M.T = d / M.v + .5; M.y0 = atan2(M.b[0] - M.a[0], M.b[2] - M.a[2]) } e.pos = [...(M.a || M.b)]; e.yaw = e.look = M.a ? M.y0 : face; e.pitch = 0; e.vel = [0, 0, 0]; e.anim = null; e.finTh = .9; e.psx = {id: 0, r: frac((e.id || 0) * .618)}; e.crouch = false; finNew(e); return M;
}
/* one step of it: there, then turned to what they face, looking at look */
function finManStep(M, t, dt, face = M.face) {
  const e = M.e, q = M.a ? clamp((t - M.go) / M.T) : 1, on = M.a && q > 0 && q < 1; if (M.a) { const s = smooth(0, 1, q), v = on ? 6 * q * (1 - q) / M.T * dist2(M.a, M.b) : 0, p = mix3(M.a, M.b, s); e.pos = [p[0], surf(p[0], p[2], e.pos[1] + .6), p[2]]; e.vel = [sin(M.y0) * v, 0, cos(M.y0) * v] }
  e.yaw = dampA(e.yaw, M.a && q < .8 ? M.y0 : face, 2.4, dt); return q >= 1;
}
/* turns from there and walks off a little, and stops: {t: when, w: which way, l: how far, v} */
function finOff(M, t, dt, O) {
  const e = M.e, u = t - O.t; if (u < 0 || !finLegs(e)) return false; e.yaw = dampA(e.yaw, O.w, 2.2, dt); const k = smooth(.5, 1.3, u) * smooth(O.l + .15, O.l - .5, O.s || 0) * max(0, cos(wrapA(e.yaw - O.w))), v = k > .12 ? O.v * k : 0;
  O.s = (O.s || 0) + v * dt; e.vel = [sin(e.yaw) * v, 0, cos(e.yaw) * v]; e.pos = add(e.pos, mul(e.vel, dt)); e.pos[1] = surf(e.pos[0], e.pos[2], e.pos[1] + .6); return true;
}
/* the way out of a ring of people, past none of them */
const finApart = (M, L) => [.3, -.3, .7, -.7, 0, 1.1, -1.1].map(j => { const w = M.y + j, d = [.5, 1, 1.5].map(l => min(9, ...L.filter(o => o !== M).map(o => hypot(M.b[0] + sin(w) * l - o.b[0], M.b[2] + cos(w) * l - o.b[2]))) - (sweep(add(M.b, [0, .9, 0]), add(M.b, [sin(w) * 1.9, .9, cos(w) * 1.9]), .3) < 1 ? 5 : 0)); return [min(...d, 1.4), w] }).reduce((a, b) => b[0] > a[0] + .05 ? b : a)[1];
const finLook = (e, y, p, dt, k = 2.2) => { e.look = dampA(e.look ?? e.yaw, e.yaw + clamp(wrapA(y - e.yaw), -1.15, 1.15), k, dt); e.pitch = damp(e.pitch || 0, p, k, dt) };
const finHurt = e => e.life < 45 || (e.wound || []).some(w => w > .3) || (e.brk || []).some(Boolean);
/* a hand for them: the arm round each other's shoulders (11e 'mates'), side by side across yaw y, c between them */
function finPair(A, B, c, y) {
  const lf = [cos(y), 0, -sin(y)]; for (const [M, o, s] of [[A, B, 1], [B, A, -1]]) { const e = M.e; e.psx = {id: poseOfK.mates, r: frac((e.id || 0) * .618), sd: s > 0 ? 1 : 0, m: o.e}; poseHold(e, poseOfK.mates); M.pair = 1; M.b = madd(c, lf, s * .27); M.b[1] = surf(M.b[0], M.b[2], c[1] + .6); M.a = null; e.pos = [...M.b]; e.yaw = e.look = y } finNew(A.e); finNew(B.e)
}
