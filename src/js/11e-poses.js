/* ===== Poses: how people stand when somebody looks at them (the lobby's ring, docs/work/lobby-ring.md) =====
   A pose says where the hands are, what the body does and where the feet stand; the rig (11-rig pose2) does the rest: feet are
   put down and stay, hands travel to the new place in a moment and never through the body, breath, blinking and glances go on.
   e.psx = {id, m: the other one of a pair, sd: the hand on their side, r: a number of their own} chooses one.

   Places are given on the resting body in metres from the ground, x outwards on that hand's own side, z ahead, so one line does for
   both hands. The number of a pose goes over the net and is remembered: add new ones at the end, never move one.
     put: what has to be put away first: 'all', or 'tool' (a light stays in the hand); one: it takes one free hand
     fit: only for somebody who holds this; turn: 'fire' turned to it; seat: on a log
     plain: 1: no pose at all: as people stand everywhere else in the game, so on the main screen too
     b(C): the body: side, up, fwd (hips), lean, roll, twist, hip (their turn), hy, hp, hr (head), kn (on one knee), ft: [left, right] foot [out, ahead, turned out]
     a(C): one hand, or null: as it is without a pose. t place, p elbow, f fingers point, n palm faces, g held thing points, c how closed, fg a finger pose */
const FGP = {
  point: [[.35, .55, .60], [.03, .05, .04], [1.36, 1.60, .98], [1.38, 1.62, .98], [1.40, 1.55, .95]],
  thumb: [[-.42, -.12, -.20], [1.34, 1.66, .98], [1.38, 1.68, .99], [1.40, 1.64, .99], [1.42, 1.58, .96]],
  claw: [[-.25, .45, .60], [.10, .86, .80], [.05, .90, .84], [.05, .90, .84], [.10, .86, .80]],
  flat: [[-.05, .02, .02], [.02, .03, .02], [.02, .03, .02], [.03, .04, .02], [.05, .05, .03]],
  two: [[.62, .55, .70], [.03, .05, .04], [.03, .05, .04], [1.38, 1.62, .98], [1.40, 1.55, .95]],
};
/* the parts several poses are made of */
const PP = {
  hip: C => ({t: C.pl(.262 + C.S, 1.055, -.055), p: C.dc(1, .05, -.75), f: C.dp(-.22, -.42, .88), n: C.dp(-.92, -.30, -.10), c: .22}),
  belt: C => ({t: C.pl(.205 + C.S * .6, 1.075, .125 + C.F), p: C.dc(1, -.1, -.55), f: C.dp(-.30, -.94, .06), n: C.dp(-.35, .05, -.93), c: .42}),
  hang: C => ({t: C.ch(.275 + C.S, .885, .045), p: C.dc(.7, -.2, -.8), f: C.dc(-.05, -1, .14), n: C.dc(-.95, 0, -.25), c: .3}),
  chestUp: C => 1.255 + C.B * .3,
};
const POSES = [null,
  {k: 'easy', name: 'Easy', one: 1, b: C => ({side: C.G ? .035 : -.035, hr: C.G ? .05 : -.05, ft: C.G ? [[.05, .12, .30], [.0, -.01, .02]] : [[.0, -.01, .02], [.05, .12, .30]]}), a: C => C.i == C.G ? PP.hip(C) : C.held ? null : PP.hang(C)},
  {k: 'cross', name: 'Arms crossed', put: 'all', b: C => ({lean: -.035, side: .02, hp: -.03, hr: .03 * sin(C.t * .23), ft: [[.03, .06, .12], [.04, -.02, .16]]}), a: C => {
    const y = 1.215 + C.B * .25 + .004 * sin(C.c * 1.7), z = C.F + C.B, up = C.i == 0;
    return up ? {t: C.ch(-.005, y + .035, .232 + z), p: C.dc(.75, -.75, .05), f: C.dc(-1, .16, -.16), n: C.dc(-.12, -.05, -1), c: .26} : {t: C.ch(.015, y - .005, .163 + z), p: C.dc(.8, -.72, -.1), f: C.dc(-1, .10, -.02), n: C.dc(0, 0, -1), c: .2};
  }},
  {k: 'belt', name: 'Thumbs in belt', put: 'all', b: C => ({lean: -.05, fwd: .025, side: -.03, hp: .02, ft: [[.07, -.02, .16], [.07, .10, .20]]}), a: C => PP.belt(C)},
  {k: 'warm', name: 'Warm hands', put: 'all', turn: 'fire', b: C => ({lean: .15 + .02 * sin(C.t * .5), fwd: -.02, hp: .10, ft: [[.02, .05, 0], [.03, -.05, .05]]}), a: C => {
    /* held out to it, and rubbed together now and then */
    const u = frac(C.t / 9.5 + C.r), q = smooth(.62, .68, u) * smooth(.94, .88, u), s = sin(C.t * 11) * .035 * q * (C.i ? 1 : -1);
    return {t: C.ch(lerp(.155, .052, q), lerp(1.17, 1.20, q) + s * .4, lerp(.40, .36, q) + C.F + s), p: C.dc(.75, -.9, -.2), f: C.dc(lerp(-.05, -.35, q), lerp(.52, .55, q), .84), n: C.dc(lerp(-.05, -1, q), lerp(-.75, 0, q), lerp(.62, -.1, q)), c: .1, fg: 'flat'};
  }},
  {k: 'sit', name: 'Sit', put: 'tool', seat: 1, b: C => ({lean: C.held2 ? .26 : .40, hp: -.24 + .03 * sin(C.t * .4), ft: [[.05, .06, .1], [.05, .0, .1]]}), a: C => {
    if (C.held) return {t: C.ch(.37 + C.S, 1.31, .27), p: C.dc(.8, -.7, -.3), g: C.dc(.30, .95, .10)};
    const L = C.P.knL, R = C.P.knR; if (!L || !R) return PP.hang(C);
    if (C.held2) return {t: add(C.i ? R : L, [-C.fw[0] * .10, .115, -C.fw[2] * .10]), p: C.dc(1, -.2, -.6), f: C.dw(-.30, -.32, .90), n: C.dw(-.1, -1, -.3), c: .22};
    const m = mix3(L, R, .5), o = C.i ? 1 : -1; return {t: add(m, add([C.fw[0] * (.0 + .012 * o), .055 + .012 * o, C.fw[2] * (.0 + .012 * o)], mul(C.lf, C.sg * .085))), p: C.dc(1, -.35, -.3), f: C.dw(-.72, -.30, .63), n: C.dw(-.62, C.i ? .30 : -.3, -.65), c: .45};
  }},
  {k: 'kneel', name: 'Kneel', b: C => ({kn: 1, lean: .10, fwd: .02, hp: -.08, ft: [[.05, .33, .06], [.02, -.43, .0]]}), a: C => {
    if (C.held && C.kd != 'light') return POKE[C.kd] || C.kd == 'shotgun' ? {t: C.gr(.36, .20, C.kd == 'shotgun' ? .58 : .86), p: C.dc(.8, -.6, -.4), g: C.dw(.05, 1, .04), sl: onEnd(C, C.kd == 'shotgun' ? .58 : .86)} : {t: C.pl(.225 + C.S, 1.045, .21), p: C.dc(.9, -.3, -.7), g: C.dw(-.28, .20, .95)};
    if (C.held) return null;
    if (C.i) return {t: C.pl(.20 + C.S, 1.06, .16 + C.F), p: C.dc(1, -.1, -.7), f: C.dw(-.35, -.35, .86), n: C.dw(-.15, -.95, -.2), c: .2};
    const K = C.P.knL; return K ? {t: add(K, [-C.fw[0] * .06, .11, -C.fw[2] * .06]), p: C.dc(1, -.4, -.5), f: C.dw(-.25, -.55, .80), n: C.dw(-.1, -.85, -.5), c: .25} : null;
  }},
  {k: 'shoulder', name: 'On the shoulder', fit: k => !!SHOULDERED[k], b: C => ({lean: -.05, side: C.T ? -.03 : .03, hr: C.T ? .06 : -.06, twist: C.T ? -.10 : .10, ft: [[.05, C.T ? .10 : 0, .15], [.05, C.T ? 0 : .10, .15]]}), a: C => {
    if (C.i != C.T) return PP.hip(C);
    const y = SHOULDERED[C.kd]; return {t: C.ch(.225, 1.235 + y, .245 + C.F * .5), p: C.dc(.55, -1, -.05), g: C.dc(.10, .60, -.80)};
  }},
  {k: 'lean', name: 'Lean on it', fit: k => !!LEANED[k], b: C => ({side: C.T ? -.05 : .05, roll: C.T ? -.05 : .05, lean: .05, hr: C.T ? -.07 : .07, ft: C.T ? [[-.03, .12, .25], [.02, -.02, .1]] : [[.02, -.02, .1], [-.03, .12, .25]]}), a: C => {
    if (C.i != C.T) return PP.hip(C);
    const L = LEANED[C.kd]; return {t: C.gr(.40 + C.S, .17, L[0]), p: C.dc(1, -.25, -.55), g: C.dw(-.10, L[2], -.05), sl: onEnd(C, L[0])};
  }},
  {k: 'high', name: 'Hold it high', fit: k => k != 'none' && k != 'map' && k != 'decoy', b: C => C.kd2 == 'flash' ? {lean: .05, hp: .12, hr: .08 * sin(C.t * .6)} : {lean: -.05, hp: -.12, twist: C.H ? -.10 : .10, ft: [[.07, C.H ? .13 : -.03, .15], [.07, C.H ? -.03 : .13, .15]]}, a: C => {
    if (C.i != C.H) return C.kd2 == 'flash' ? PP.hang(C) : PP.hip(C);
    /* a flashlight goes under the chin, as for a ghost story */
    if (C.kd2 == 'flash') return {t: C.ch(.07, 1.315, .27 + C.F), p: C.dc(.75, -.9, -.1), g: C.dc(-.16, .92, -.34)};
    return {t: C.ch(.30, 1.80 + .012 * sin(C.t * 1.3), .13), p: C.dc(1, -.2, -.3), g: C.dw(.10, 1, .16)};
  }},
  {k: 'wave', name: 'Wave', one: 1, b: C => ({side: C.G ? .03 : -.03, hr: C.G ? .07 : -.07, hp: -.05, ft: C.G ? [[.05, .10, .25], [0, 0, .05]] : [[0, 0, .05], [.05, .10, .25]]}), a: C => {
    if (C.i != C.G) return C.held ? null : PP.hang(C);
    /* a good wave, a rest with the hand still up, and again */
    const u = C.t % 7.5, q = smooth(.1, .5, u) * smooth(3.2, 2.5, u), dn = smooth(3.3, 4.1, u) * smooth(7.4, 6.6, u), w = sin(C.t * 8.2) * q;
    return {t: C.ch(lerp(.375 + .055 * w, .33, dn), lerp(1.655, 1.32, dn), lerp(.17, .24, dn)), p: C.dc(.75, -1, -.15), f: C.dc(.10 + .42 * w, 1, lerp(.05, .25, dn)), n: C.dc(-.15, lerp(0, .1, dn), 1), c: lerp(.02, .12, dn), fg: 'flat'};
  }},
  {k: 'point', name: 'Point', one: 1, b: C => ({lean: .02, twist: C.G ? .22 : -.22, hy: C.G ? -.16 : .16, side: C.G ? -.02 : .02, ft: C.G ? [[.04, -.03, .25], [.04, .16, .02]] : [[.04, .16, .02], [.04, -.03, .25]]}), a: C => C.i == C.G ? {t: C.ch(.125, 1.395 + .008 * sin(C.t * 2.1), .47), p: C.dc(.6, -1, -.1), f: C.dw(-.05, .03, 1), n: C.dw(-1, -.12, 0), c: 1, fg: 'point'} : C.held ? null : PP.hip(C)},
  {k: 'thumb', name: 'Thumbs up', one: 1, b: C => ({lean: -.02, side: C.G ? .025 : -.025, hr: C.G ? .08 : -.08, hp: -.03, ft: C.G ? [[.05, .10, .25], [0, 0, .05]] : [[0, 0, .05], [.05, .10, .25]]}), a: C => { const b = .02 * sin(C.t * 5) * smooth(1.4, .3, C.t % 6); return C.i == C.G ? {t: C.ch(.245, 1.275 + b, .36 + C.F * .5), p: C.dc(.7, -1, -.25), f: C.dc(-.42, .16, .90), n: C.dc(-.90, -.05, -.43), c: 1, fg: 'thumb'} : C.held ? null : PP.belt(C) }},
  {k: 'back', name: 'Back to back', put: 'all', pair: 1, b: C => ({lean: -.085, fwd: -.03, hy: C.sd == null ? 0 : (C.sd ? 1 : -1) * -.72, hp: -.02, ft: [[.03, .15, .10], [.05, .02, .12]]}), a: C => POSES[2].a(C)},
  {k: 'mates', name: 'Arm round a friend', put: 'inner', pair: 1, b: C => ({side: (C.sd ? -1 : 1) * .03, roll: (C.sd ? -1 : 1) * .035, hr: (C.sd ? 1 : -1) * -.09, hp: -.04, ft: [[.04, 0, .12], [.04, .04, .14]]}), a: C => {
    if (C.i == C.sd) { const W = C.m && C.m.rig && C.m.rig.w, s = W && W['sh' + (C.sd ? 'R' : 'L')]; if (s) { const q = mul(s, 1 / C.k), mk = C.m.rig.k || 1, over = mk == C.k ? !!C.i : mk < C.k, y = over ? q[1] + .075 : q[1] - .19;
      /* one arm over the shoulders, the other round the back under it */
      if (!over) return {t: add([q[0], y, q[2]], add(mul(C.lf, C.sg * -.075), mul(C.fw, -.155 - C.B * .6))), p: C.dc(.8, -.6, -.7), f: C.dw(.92, .10, .22), n: C.dw(.10, .05, 1), c: .15};
      return {t: add([q[0], y, q[2]], add(mul(C.lf, C.sg * -.045), mul(C.fw, -.045))), p: C.dc(.7, -.10, -.9), f: C.dw(.72, -.55, .42), n: C.dw(-.35, -.80, .30), c: .22} } }
    return C.i == C.sd ? PP.hang(C) : C.held ? null : POSES[12].a({...C, G: C.i});
  }},
  {k: 'monster', name: 'Monster', put: 'all', b: C => { const s = sin(C.t * 1.35), l = smooth(.80, .86, frac(C.t / 6.5 + C.r)) * smooth(1, .93, frac(C.t / 6.5 + C.r)); return {lean: .22 + .12 * l, up: -.085, fwd: .02 + .05 * l, side: .035 * s, roll: .05 * s, twist: .16 * s, hp: -.24 - .10 * l, hr: .14 * s, ft: [[.11, .10, .28], [.11, -.05, .28]], say: .35 + .65 * l} }, a: C => {
    const l = smooth(.80, .86, frac(C.t / 6.5 + C.r)) * smooth(1, .93, frac(C.t / 6.5 + C.r)), s = sin(C.t * 1.35 + (C.i ? 0 : 1.4));
    return {t: C.ch(.335 - .05 * l, 1.52 + .05 * s + .09 * l, .27 + .14 * l), p: C.dc(1, -.45, -.25), f: C.dc(-.10, .72 - .5 * l, .62), n: C.dc(-.18, -.62, .76), c: .4, fg: 'claw'};
  }},
  {k: 'watch', name: 'Check the time', one: 1, b: C => { const u = smooth(.2, .8, C.t % 9) * smooth(6.2, 5.4, C.t % 9); return {side: C.G ? .035 : -.035, hp: .42 * u, hy: (C.G ? -1 : 1) * .10 * u, ft: C.G ? [[.05, .12, .30], [0, 0, .05]] : [[0, 0, .05], [.05, .12, .30]]} }, a: C => {
    const u = smooth(.2, .8, C.t % 9) * smooth(6.2, 5.4, C.t % 9); if (C.i != C.G) return C.held ? null : PP.hip(C);
    return {t: C.ch(lerp(.215, .055, u), lerp(1.06, 1.275, u), .285 + C.F), p: C.dc(1, -.55, -.1), f: C.dc(-1, lerp(-.2, .06, u), .12), n: C.dc(lerp(-.2, .0, u), -.80, -.60), c: .5};
  }},
  {k: 'stretch', name: 'Stretch', put: 'all', b: C => { const u = sin(C.t * .62), v = .5 + .5 * sin(C.t * .31); return {roll: .16 * u, side: -.05 * u, lean: -.07 - .05 * v, hp: -.16, hr: .10 * u, ft: [[.09, 0, .15], [.09, 0, .15]]} }, a: C => ({t: C.ch(.070, 1.885 + .02 * sin(C.t * .31), .035), p: C.dc(1, .15, .10), f: C.dc(-.55, .80, -.15), n: C.dc(-.70, -.50, .35), c: .55})},
  {k: 'hero', name: 'Hands on hips', put: 'all', b: C => ({lean: -.07, hp: -.05, ft: [[.10, 0, .16], [.10, 0, .16]]}), a: C => PP.hip(C)},
  {k: 'cheer', name: 'Cheer', b: C => { const j = max(0, sin(C.t * 6.2 + C.r * 3)) * C.go; return {up: -.035 + .03 * j, lean: -.06, hp: -.20, ft: [[.07, .03, .15], [.07, 0, .15]], say: .75 * C.go} }, a: C => {
    const j = max(0, sin(C.t * 6.2 + C.r * 3 + C.i * .5)) * C.go; if (C.held) return C.kd == 'light' || SHOULDERED[C.kd] ? {t: C.ch(.33, 1.70 + .10 * j, .16), p: C.dc(1, -.3, -.2), g: C.dw(.14, 1, .14)} : null;
    return {t: C.ch(.335, 1.665 + .16 * j, .12), p: C.dc(1, -.35, -.05), f: C.dc(-.02, 1, .02), n: C.dc(-.35, 0, .94), c: 1};
  }},
  {k: 'dance', name: 'Dance', b: C => { const w = C.t * 4.6, s = sin(w / 2), d = abs(sin(w / 2)); return {side: .062 * s, up: -.055 + .035 * d, roll: .055 * s, hip: .20 * s, twist: -.16 * s, hr: -.07 * s, hp: .05 * sin(w), ft: [[.05, .02, .18], [.05, 0, .18]]} }, a: C => {
    if (C.held) return null; const w = C.t * 4.6, s = sin(w / 2 + (C.i ? 0 : PI)), b = sin(w); return {t: C.ch(.225 + C.S * .6 + .03 * s, 1.17 + .07 * s + .015 * b, .235 + .07 * s + C.F * .6), p: C.dc(1, -.7, -.5), f: C.dc(-.30, .45 + .2 * s, .85), n: C.dc(-.85, -.4, -.2), c: .85};
  }},
  {k: 'flex', name: 'Show some muscle', put: 'all', b: C => { const v = sin(C.t * .9); return {lean: -.06, hy: .34 * (smooth(-.3, .3, v) * 2 - 1), hp: .05, twist: .10 * v, up: -.02, ft: [[.10, .03, .2], [.10, -.02, .2]]} }, a: C => { const q = .012 * sin(C.t * 3.6); return {t: C.ch(.375 - q, 1.625 + q, .055), p: C.dc(1, .05, -.12), f: C.dc(-.42, .90, -.05), n: C.dc(-.70, -.35, -.45), c: 1} }},
  {k: 'look', name: 'Look out', one: 1, b: C => ({lean: .06, fwd: .02, hy: .62 * sin(C.t * .55 + C.r * 6), hp: .02, twist: .20 * sin(C.t * .55 + C.r * 6 - .35), ft: C.G ? [[.05, .16, .15], [.04, -.05, .2]] : [[.04, -.05, .2], [.05, .16, .15]]}), a: C => C.i == C.G ? {t: C.hd(.150, .135, .155), p: C.dc(.9, -.55, .05), f: C.dh(-.80, .10, .42), n: C.dh(-.10, -.94, .10), c: .06, fg: 'flat'} : C.held ? null : PP.hip(C)},
  {k: 'salute', name: 'Salute', one: 1, b: C => ({lean: -.03, hp: -.02, ft: [[-.03, 0, .12], [-.03, 0, .12]]}), a: C => { const o = C.t % 6.5, q = smooth(.15, .55, o) * smooth(5.2, 4.6, o); return C.i == C.G ? {t: q > .5 ? C.hd(lerp(.30, .188, q), lerp(-.35, .095, q), lerp(.20, .105, q)) : C.hd(lerp(.30, .188, q), lerp(-.35, .095, q), lerp(.20, .105, q)), p: C.dc(1, -.4, -.1), f: C.dh(-.72, .62, .12), n: C.dh(-.25, -.62, .62), c: .1, fg: 'flat'} : C.held ? null : PP.hang(C) }},
  {k: 'normal', name: 'Normal', plain: 1},
];
/* what goes over a shoulder (how much higher than the least the hand is), and what one can lean on:
   [the hand's height over the ground, from there to its lower end, +1 its far end up or -1 down] */
const SHOULDERED = {shotgun: .02, axe: .001, bat: .001, bar: .001, stick: .001, fork: .001, spear: .001, machete: .001};
const LEANED = {shotgun: [.94, .25, 1], fork: [1.16, .75, 1], spear: [1.16, .85, 1], axe: [.79, .52, -1]};
/* how far the hand goes along it so that its lower end stands on the ground, the hand at height y */
const onEnd = (C, y) => { const L = LEANED[C.kd]; return L ? L[2] * (y * C.k - L[1] - .012) : 0 };
const poseN = v => { v = Math.floor(+v); return v > 0 && v < POSES.length ? v : 0 };   // (what comes from somebody else is checked: 0 is no choice)

/* what a pose works with, once a frame and once a hand */
Rig.prototype.poseCtx = function (e, X, i) {
  const P = this.P, Rc = P.Rc, Rh = P.Rh || Rc, Rp = P.Rp || Rc, sg = i ? -1 : 1, J = this.J, x = e.psx || {}, H = e.hold || [], h = H[i], o = H[1 - i];
  const C = {e, i, sg, P, k: this.k || 1, t: X.t, c: this.clk, r: x.r || 0, go: x.go ?? 1, m: x.m, sd: x.sd, B: X.bB, F: X.bF, S: X.bS, fw: P.fw, lf: P.lf,
    held: !!(h && h.r != 'off'), held2: !!(o && o.r != 'off'), kd: h ? h.r == 'light' ? 'light' : h.k : '', G: X.G, T: X.T, H: X.H, kd2: X.kd};
  C.ch = (a, b, c) => add(P.che, m3v(Rc, [sg * a, b - J.che[1], c - J.che[2]])); C.pl = (a, b, c) => add(P.pel, m3v(Rp, [sg * a, b - J.pel[1], c - J.pel[2]]));
  C.hd = (a, b, c) => add(P.hea, m3v(Rh, [sg * a, b, c]));
  C.dc = (a, b, c) => m3v(Rc, [sg * a, b, c]); C.dp = (a, b, c) => m3v(Rp, [sg * a, b, c]); C.dh = (a, b, c) => m3v(Rh, [sg * a, b, c]); C.dw = (a, b, c) => add(add(mul(P.lf, sg * a), mul(P.fw, c)), [0, b, 0]);
  /* over a place on the ground beside the feet */
  C.gr = (a, c, y) => { const p = [e.pos[0] + P.lf[0] * sg * a + P.fw[0] * c, 0, e.pos[2] + P.lf[2] * sg * a + P.fw[2] * c]; p[1] = this.gnd ? X.gy(p[0], p[2]) + y : e.pos[1] + y; return p };
  return C;
};
const PXB = ['side', 'up', 'fwd', 'lean', 'roll', 'twist', 'hip', 'hy', 'hp', 'hr', 'kn', 'say'];
/* once a frame, before the feet: which pose, how long, and what it does to the body */
Rig.prototype.poseStep = function (e, dt, v, gy) {
  let X = this.px, want = e.psx && e.psx.id | 0; if (want && POSES[want] && POSES[want].plain) want = 0;
  if (!want && !(X && (X.id || X.k > .001))) return this.px = null;
  if (!X) X = this.px = {id: 0, t: 0, k: 0, b: {}, A: [null, null], ft: null, fg: [null, null]};
  const id = want && POSES[want] && v < .3 && e.state == 'ok' && !e.act ? want : 0;
  if (id != X.id || X.key != (e.psx && e.psx.key)) { if (id != X.id) X.t = 0; X.id = id; X.key = e.psx && e.psx.key; X.sw = 1 }
  X.t += dt; X.k = damp(X.k, id ? 1 : 0, 6, dt); X.gy = gy;
  if (X.ap !== e.ap) { X.ap = e.ap; const b = typeof buildOf == 'function' && e.ap ? buildOf(e.ap) : 0, ol = e.ap ? e.ap.ol | 0 : 0; X.bB = max(0, b) * .045 + (e.ap && e.ap.sx > .5 ? .012 : 0) + (HIPOL[ol] || 0) + (ol == 1 || ol == 6 ? .03 : 0); X.bF = hipR(0, b, ol) - HIPR[0]; X.bS = hipR(PI / 2, b, ol) - HIPR[6] }
  const H = e.hold || [], busy = i => H[i] && H[i].r != 'off'; X.G = !busy(1) ? 1 : !busy(0) ? 0 : 1; X.T = H[1] && H[1].r == 'tool' ? 1 : 0; X.H = busy(1) ? 1 : 0; X.kd = H[X.H] ? H[X.H].k : '';
  const D = POSES[id], b = D && this.P.Rc ? D.b(this.poseCtx(e, X, X.G)) : {};
  for (const n of PXB) X.b[n] = this.first ? b[n] || 0 : damp(X.b[n] || 0, b[n] || 0, n == 'kn' ? 5 : 7, dt);
  X.ft = b.ft || null; return X;
};
/* a hand: the way from the pose before to this one, in the chest's own frame, a little out and ahead of the body in between */
Rig.prototype.poseArm = function (e, i, sh, t, pole, grip, X, dt) {
  const P = this.P, Rc = P.Rc, D = POSES[X.id], C = D ? this.poseCtx(e, X, i) : null, q = D ? D.a(C) : null, sg = i ? -1 : 1, inv = m3t(Rc), S = X.A[i] || (X.A[i] = {u: 1, R: null, w: 0, sl: 0});
  let w = {t: q ? q.t : t, p: q ? q.p : pole, g: q ? q.g || null : grip}, R = q && q.f ? handR(i, q.f, q.n) : null;
  const own = (t, p, g) => ({t: m3v(inv, sub(t, P.che)), p: m3v(inv, p), g: g ? m3v(inv, g) : null});
  if (X.sw) { S.u = this.first ? 1 : 0; S.o = S.last || own(t, pole, grip); if (i == 0) X.sw = 0 }   // (out of no pose: from where the arm is)
  S.u = min(1, S.u + dt / (i ? .62 : .70)); const u = smooth(0, 1, S.u);
  if (u < 1 && S.o) {
    const a = add(P.che, m3v(Rc, S.o.t)), far = clamp(dist(a, w.t) * 1.6), arc = sin(PI * u) * far;
    w = {t: add(mix3(a, w.t, u), m3v(Rc, [sg * .07 * arc, 0, .10 * arc])), p: mix3(m3v(Rc, S.o.p), w.p, u), g: w.g && S.o.g ? norm(mix3(m3v(Rc, S.o.g), w.g, u)) : w.g || (u < .4 && S.o.g ? m3v(Rc, S.o.g) : null)};
  }
  S.last = own(w.t, w.p, w.g);
  /* how the open hand is turned, eased in the chest's frame */
  S.w = this.first ? (R ? 1 : 0) : damp(S.w, R ? 1 : 0, 10, dt); if (R) { const Q = m3q(m3m(inv, R)); S.R = S.R && !this.first && S.w > .05 ? qnear(S.R, Q, 1 - exp(-11 * dt)) : Q }
  S.sl = this.first ? (q && q.sl || 0) : damp(S.sl, q && q.sl || 0, 7, dt); (this.slid || (this.slid = [0, 0]))[i] = S.sl;
  if (q && !q.g) this.fcSet(i, q.c ?? .3, .1);
  X.fg[i] = q && q.fg ? {a: FGP[q.fg], w: this.first ? 1 : damp(X.fg[i] ? X.fg[i].w : 0, 1, 9, dt)} : X.fg[i] && X.fg[i].w > .02 ? {a: X.fg[i].a, w: damp(X.fg[i].w, 0, 12, dt)} : null;
  return {t: w.t, pole: w.p, grip: w.g && !(R && S.u > .5) ? w.g : null, R: S.w > .02 && S.R ? {q: S.R, w: S.w} : null};
};
/* the turn of a hand whose fingers point along f and whose palm faces n */
function handR(i, f, n) {
  const B = (f, n) => { f = norm(f); n = norm(madd(n, f, -dot(n, f))); return [...f, ...n, ...cross(f, n)] };
  return m3m(B(f, n), m3t(B(handDir(i), palmN(i))));
}
/* a turn some way towards another, the short way */
function qnear(a, b, k) { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, j) => lerp(v, b[j] * s, k)), l = hypot(...q) || 1; return q.map(v => v / l) }
const qm3 = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] };
/* down on the right knee: the shin along the ground behind it, the toes under; the left foot stands in front */
Rig.prototype.poseKneel = function (i, px, pz, an, ba, pole, fw, lf, gy, k) {
  if (!i) return [an, ba, norm(add(pole, mul([0, 1, 0], .8 * k)))];
  const x = [px + fw[0] * .06 - lf[0] * .115, 0, pz + fw[2] * .06 - lf[2] * .115], a = [x[0] - fw[0] * .425, 0, x[2] - fw[2] * .425]; a[1] = gy(a[0], a[2]) + .125;
  const b = add(a, add(mul(fw, .055), [0, -.098, 0])), q = smooth(.1, .9, k), up = [0, .11 * sin(PI * smooth(0, 1, k)), 0];   // (the foot is lifted there and back, it does not slide)
  return [add(mix3(an, a, q), up), add(mix3(ba, b, q), up), norm(mix3(pole, add(mul(fw, 1), [0, -.9, 0]), q))];
};
/* what somebody brought (e.kit0) and what of it is in the hands in this pose: the rest hangs at the belt or on the back
   (39n), a torch is stuck in the ground beside them (e.psx.stuck), a stone lies there */
const poseFits = (k, id) => { const D = POSES[id]; return !!D && (!D.fit || !!D.fit(k)) };
function poseHold(e, id) {
  const K = e.kit0 || (e.kit0 = {lt: e.lt, tool: e.tool}), D = POSES[id], x = e.psx; let put = D && D.put || '';
  e.lt = K.lt; e.tool = K.tool; e.wt = null; if (x) x.stuck = null; refreshHold(e);
  if (put == 'inner') put = x && x.sd != null && (e.hold[x.sd] || {}).r ? 'all' : '';
  if (put && K.tool) { e.tool = null; e.wt = K.tool; if (x && K.tool.k == 'rock') x.stuck = 'rock' }
  if (put == 'all' && K.lt) { e.lt = null; if (K.lt.k == 'torch') { if (x) x.stuck = 'torch' } else e.wt = {k: 'flash'} }
  refreshHold(e);
  if (D && (D.one || D.fit) && (e.hold[0] || {}).r == 'off') e.hold[0] = null;   // the second hand lets go of a long thing
}
