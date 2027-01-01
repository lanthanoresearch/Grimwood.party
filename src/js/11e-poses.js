/* ===== Poses: how people stand when somebody looks at them (the lobby's ring, docs/work/lobby-ring.md) =====
   A pose says where the hands are, what the body does and where the feet stand; the rig (11-rig pose2) does the rest: feet are
   put down and stay, hands travel to the new place in a moment and never through the body, breath, blinking and glances go on.
   e.psx = {id, m: the other one of a pair, sd: the hand on their side, r: a number of their own} chooses one.

   Places are given on the resting body in metres from the ground, x outwards on that hand's own side, z ahead, so one line does for
   both hands. The number of a pose goes over the net and is remembered: add new ones at the end, never move one.
     put: what has to be put away first: 'all', or 'tool' (a light stays in the hand); one: it takes one free hand
     fit: only for somebody who holds this; turn: 'fire' turned to it; seat: on a log
     plain: 1: no pose at all: as people stand everywhere else in the game, so on the main screen too
     b(C): the body, on top of how anybody stands (poseStand: st how much of it, wl on which leg): side, up, fwd (hips), lean, roll, twist, hip (their turn), hy, hp, hr (head), kn (on one knee), ft: [left, right] foot [out, ahead, turned out]
     a(C): one hand, or null: as it is without a pose. t place, p elbow, f fingers point, n palm faces, g held thing points, c how closed, fg a finger pose */
const FGP = {
  point: [[.35, .55, .60], [.03, .05, .04], [1.36, 1.60, .98], [1.38, 1.62, .98], [1.40, 1.55, .95]],
  thumb: [[-.42, -.12, -.20], [1.34, 1.66, .98], [1.38, 1.68, .99], [1.40, 1.64, .99], [1.42, 1.58, .96]],
  claw: [[-.25, .45, .60], [.10, .86, .80], [.05, .90, .84], [.05, .90, .84], [.10, .86, .80]],
  fist: [[-.15, .95, 1.05], [1.30, 1.62, .95], [1.36, 1.66, .98], [1.38, 1.62, .98], [1.40, 1.55, .95]],
  flat: [[-.05, .02, .02], [.02, .03, .02], [.02, .03, .02], [.03, .04, .02], [.05, .05, .03]],
  two: [[.62, .55, .70], [.03, .05, .04], [.03, .05, .04], [1.38, 1.62, .98], [1.40, 1.55, .95]],
};
/* the parts several poses are made of */
const PP = {
  hip: C => ({t: C.pl(.262 + C.S, 1.055, -.055), p: C.dc(1, .05, -.50), f: C.dp(-.26, -.46, .85), n: C.dp(-.92, -.30, -.10), c: .40}),
  belt: C => ({t: C.pl(.195 + C.S * .6, 1.078, .128 + C.F), p: C.dc(1, -.15, -.40), f: C.dp(-.42, -.90, .06), n: C.dp(-.35, .05, -.93), c: .50}),
  hang: C => ({t: C.ch(.275 + C.S, .885, .045), p: C.dc(.7, -.2, -.8), f: C.dc(-.05, -1, .14), n: C.dc(-.95, 0, -.25), c: .34}),
  ft: [[.02, .0, .06], [.02, .0, .06]],
  thumb: C => { const b = .02 * sin(C.t * 5) * smooth(1.4, .3, C.t % 6); return {t: C.ch(.245, 1.275 + b, .36 + C.F * .5), p: C.dc(.7, -1, -.25), f: C.dc(-.42, .16, .90), n: C.dc(-.90, -.05, -.43), c: 1, fg: 'thumb'} },
  yawn: C => { const u = C.t % 13; return smooth(.1, 1.5, u) * smooth(6.6, 5.1, u) },
  /* arms crossed: one hand on the other arm over its elbow, the other tucked in under it */
  cross: C => {
    const y = 1.215 + C.B * .25 + .004 * sin(C.c * 1.7), z = C.F + C.B + (C.loose ? .045 : 0), up = C.i == (C.own > 0 ? 0 : 1);
    return up ? {t: C.ch(-.085, y + .030, .205 + z), p: C.dc(.62, -.80, .10), f: C.dc(-.95, .22, -.24), n: C.dc(-.22, -.05, -1), c: .36} : {t: C.ch(-.050, y - .018, .142 + z), p: C.dc(.66, -.78, -.02), f: C.dc(-.95, .18, -.12), n: C.dc(0, 0, -1), c: .30};
  },
};
const POSES = [null,
  {k: 'easy', name: 'Easy', one: 1, b: () => ({ft: PP.ft}), a: C => C.i == C.G ? PP.hip(C) : C.held ? null : PP.hang(C)},
  {k: 'cross', name: 'Arms crossed', put: 'all', b: () => ({lean: -.030, hp: -.02, ft: [[.03, .02, .10], [.03, .0, .10]]}), a: C => PP.cross(C)},
  {k: 'belt', name: 'Thumbs in belt', put: 'all', b: () => ({lean: -.045, fwd: .02, hp: .02, ft: [[.055, .0, .12], [.055, .0, .12]]}), a: C => PP.belt(C)},
  {k: 'warm', name: 'Warm hands', put: 'all', turn: 'fire', b: C => ({st: .8, lean: .16 + .02 * sin(C.t * .5), fwd: -.045, hp: .08, ft: PP.ft}), a: C => {
    /* held out to it, and rubbed together now and then */
    const u = frac(C.t / 9.5 + C.r), q = smooth(.62, .68, u) * smooth(.94, .88, u), s = sin(C.t * 11) * .035 * q * (C.i ? 1 : -1);
    const o = C.i == C.G ? .022 : -.018; return {t: C.ch(lerp(.150, .052, q), lerp(1.17 + o, 1.20, q) + s * .4 + .008 * sin(C.c * .8 + C.i * 2), lerp(.40, .36, q) + C.F + s), p: C.dc(.75, -.9, -.2), f: C.dc(lerp(-.05, -.35, q), lerp(.52, .55, q), .84), n: C.dc(lerp(-.05, -1, q), lerp(-.75, 0, q), lerp(.62, -.1, q)), c: .2};
  }},
  {k: 'sit', name: 'Sit', put: 'tool', seat: 1, b: C => ({st: 0, lean: C.held2 ? .26 : .40, hp: -.24 + .03 * sin(C.t * .4), roll: C.own * .03, twist: C.own * .06, ft: [[.05, .06, .1], [.05, .0, .1]]}), a: C => {
    if (C.held) return {t: C.ch(.37 + C.S, 1.31, .27), p: C.dc(.8, -.7, -.3), g: C.dc(.30, .95, .10)};
    const L = C.P.knL, R = C.P.knR; if (!L || !R) return PP.hang(C);
    if (C.held2) return {t: add(C.i ? R : L, [-C.fw[0] * .10, .115, -C.fw[2] * .10]), p: C.dc(1, -.2, -.6), f: C.dw(-.30, -.32, .90), n: C.dw(-.1, -1, -.3), c: .22};
    const m = mix3(L, R, .5), o = C.i ? 1 : -1; return {t: add(m, add([C.fw[0] * (.0 + .012 * o), .055 + .012 * o, C.fw[2] * (.0 + .012 * o)], mul(C.lf, C.sg * .085))), p: C.dc(1, -.35, -.3), f: C.dw(-.72, -.30, .63), n: C.dw(-.62, C.i ? .30 : -.3, -.65), c: .45};
  }},
  {k: 'kneel', name: 'Kneel', b: C => ({st: 0, kn: 1, lean: .10, twist: -.06, roll: .025, fwd: .02, hp: -.08, ft: [[.05, .33, .06], [.02, -.43, .0]]}), a: C => {
    if (C.held && C.kd != 'light') return POKE[C.kd] || LONGG[C.kd] ? {t: C.gr(.36, .20, LONGG[C.kd] ? .58 : .86), p: C.dc(.8, -.6, -.4), g: C.dw(.05, 1, .04), sl: onEnd(C, LONGG[C.kd] ? .58 : .86)} : {t: C.pl(.225 + C.S, 1.045, .21), p: C.dc(.9, -.3, -.7), g: C.dw(-.28, .20, .95)};
    if (C.held) return null;
    if (C.i) return {t: C.pl(.245 + C.S, .985, .085 + C.F * .5), p: C.dc(.9, -.15, -.6), f: C.dw(-.16, -.92, .36), n: C.dw(-.95, -.05, -.25), c: .33};
    const K = C.P.knL; return K ? {t: add(K, [-C.fw[0] * .06, .11, -C.fw[2] * .06]), p: C.dc(1, -.4, -.5), f: C.dw(-.25, -.55, .80), n: C.dw(-.1, -.85, -.5), c: .25} : null;
  }},
  {k: 'shoulder', name: 'On the shoulder', fit: k => !!SHOULDERED[k], b: C => ({lean: -.045, hr: C.T ? .04 : -.04, twist: C.T ? -.06 : .06, ft: [[.035, 0, .10], [.035, 0, .10]]}), a: C => {
    if (C.i != C.T) return PP.hip(C);
    const y = SHOULDERED[C.kd]; return {t: C.ch(.225, 1.235 + y, .245 + C.F * .5), p: C.dc(.55, -1, -.05), g: C.dc(.10, .60, -.80)};
  }},
  {k: 'lean', name: 'Lean on it', fit: k => !!LEANED[k], b: C => ({wl: C.T ? 1 : -1, side: C.T ? -.05 : .05, roll: C.T ? .03 : -.03, lean: .04, hr: C.T ? .03 : -.03, ft: [[.0, 0, .08], [.0, 0, .08]]}), a: C => {
    if (C.i != C.T) return PP.hip(C);
    const L = LEANED[C.kd]; return {t: C.gr(.40 + C.S, .17, L[0]), p: C.dc(1, -.25, -.55), g: C.dw(.10 * L[2], L[2], .15 * L[2]), sl: onEnd(C, L[0] * 1.016)};   // (its upper end clear of the arm)
  }},
  {k: 'high', name: 'Hold it high', fit: k => k != 'none' && k != 'map' && k != 'decoy', b: C => C.kd2 == 'flash' ? {lean: .05, hp: .12, hr: .08 * sin(C.t * .6), ft: PP.ft} : {lean: -.05, hp: -.12, twist: C.H ? -.05 : .05, wl: C.H ? -1 : 1, ft: [[.05, 0, .12], [.05, 0, .12]]}, a: C => {
    if (C.i != C.H) return C.kd2 == 'flash' ? PP.hang(C) : PP.hip(C);
    /* a flashlight goes under the chin, as for a ghost story */
    if (C.kd2 == 'flash') return {t: C.ch(.07, 1.315, .27 + C.F), p: C.dc(.75, -.9, -.1), g: C.dc(-.16, .92, -.34)};
    return {t: C.ch(.30, 1.80 + .012 * sin(C.t * 1.3), .13), p: C.dc(1, -.2, -.3), g: C.dw(.10, 1, .16)};
  }},
  {k: 'wave', name: 'Wave', one: 1, b: C => ({hr: C.G ? .05 : -.05, hp: -.04, wl: C.G ? 1 : -1, ft: PP.ft}), a: C => {
    if (C.i != C.G) return C.held ? null : PP.hang(C);
    /* a good wave, a rest with the hand still up, and again */
    const u = C.t % 7.5, q = smooth(.1, .5, u) * smooth(3.2, 2.5, u), dn = smooth(3.3, 4.1, u) * smooth(7.4, 6.6, u), w = sin(C.t * 8.2) * q;
    return {t: C.ch(lerp(.375 + .055 * w, .33, dn), lerp(1.655, 1.32, dn), lerp(.17, .24, dn)), p: C.dc(.75, -1, -.15), f: C.dc(.10 + .42 * w, 1, lerp(.05, .25, dn)), n: C.dc(-.15, lerp(0, .1, dn), 1), c: lerp(.02, .12, dn), fg: 'flat'};
  }},
  {k: 'point', name: 'Point', one: 1, b: C => ({lean: .02, twist: C.G ? .22 : -.22, hy: C.G ? -.16 : .16, wl: C.G ? 1 : -1, ft: C.G ? [[.03, -.03, .20], [.03, .08, -.08]] : [[.03, .08, -.08], [.03, -.03, .20]]}), a: C => C.i == C.G ? {t: C.ch(.125, 1.395 + .008 * sin(C.t * 2.1), .47), p: C.dc(.6, -1, -.1), f: C.dw(-.05, .03, 1), n: C.dw(-1, -.12, 0), c: 1, fg: 'point'} : C.held ? null : PP.hip(C)},
  {k: 'thumb', name: 'Thumbs up', one: 1, b: C => ({lean: -.02, hr: C.G ? .05 : -.05, hp: -.03, ft: PP.ft}), a: C => C.i == C.G ? PP.thumb(C) : C.held ? null : PP.belt(C)},
  {k: 'back', name: 'Back to back', put: 'all', pair: 1, b: C => ({st: .5, lean: -.085, fwd: -.03, hy: C.sd == null ? 0 : (C.sd ? 1 : -1) * -.72, hp: -.02, ft: [[.03, .15, .10], [.05, .02, .12]]}), a: C => PP.cross(C)},
  {k: 'mates', name: 'Arm round a friend', put: 'inner', pair: 1, b: C => ({wl: C.sd ? -1 : 1, st: .7, side: 0, hr: (C.sd ? 1 : -1) * -.09, hp: -.04, ft: [[.03, 0, .10], [.03, 0, .10]]}), a: C => {
    if (C.i == C.sd) { const W = C.m && C.m.rig && C.m.rig.w, s = W && W['sh' + (C.sd ? 'R' : 'L')]; if (s) { const q = mul(s, 1 / C.k), mk = C.m.rig.k || 1, over = mk == C.k ? !!C.i : mk < C.k, y = over ? q[1] + .088 : q[1] - .19;
      /* one arm over the shoulders, the other round the back under it */
      if (!over) return {t: add([q[0], y, q[2]], add(mul(C.lf, C.sg * -.075), mul(C.fw, -.155 - C.B * .6))), p: C.dc(.8, -.6, -.7), f: C.dw(.92, .10, .22), n: C.dw(.10, .05, 1), c: .15};
      return {t: add([q[0], y, q[2]], add(mul(C.lf, C.sg * -.045), mul(C.fw, -.045))), p: C.dc(.7, -.10, -.9), f: C.dw(.80, -.40, .45), n: C.dw(-.25, -.88, .25), c: .34} } }
    return C.i == C.sd ? PP.hang(C) : C.held ? null : C.own > 0 ? PP.thumb(C) : PP.hip(C);
  }},
  {k: 'monster', name: 'Monster', put: 'all', b: C => { const s = sin(C.t * 1.35), l = smooth(.80, .86, frac(C.t / 6.5 + C.r)) * smooth(1, .93, frac(C.t / 6.5 + C.r)); return {st: .3, lean: .22 + .12 * l, up: -.085, fwd: .02 + .05 * l, side: .035 * s, roll: .05 * s, twist: .16 * s, hp: -.24 - .10 * l, hr: .14 * s, ft: [[.11, .10, .28], [.11, -.05, .28]], say: .35 + .65 * l} }, a: C => {
    const l = smooth(.80, .86, frac(C.t / 6.5 + C.r)) * smooth(1, .93, frac(C.t / 6.5 + C.r)), s = sin(C.t * 1.35 + (C.i ? 0 : 1.4));
    return {t: C.ch(.335 - .05 * l, 1.52 + .05 * s + .09 * l, .27 + .14 * l), p: C.dc(1, -.45, -.25), f: C.dc(-.10, .72 - .5 * l, .62), n: C.dc(-.18, -.62, .76), c: .4, fg: 'claw'};
  }},
  {k: 'watch', name: 'Check the time', one: 1, b: C => { const u = smooth(.2, .8, C.t % 9) * smooth(6.2, 5.4, C.t % 9); return {hp: .42 * u, hy: (C.G ? -1 : 1) * .10 * u, ft: PP.ft} }, a: C => {
    const u = smooth(.2, .8, C.t % 9) * smooth(6.2, 5.4, C.t % 9); if (C.i != C.G) return C.held ? null : PP.hip(C);
    return {t: C.ch(lerp(.215, .055, u), lerp(1.06, 1.275, u), .285 + C.F), p: C.dc(1, -.55, -.1), f: C.dc(-1, lerp(-.2, .06, u), .12), n: C.dc(lerp(-.2, .0, u), -.80, -.60), c: .5};
  }},
  {k: 'stretch', name: 'Stretch', put: 'all', b: C => { const v = PP.yawn(C); return {st: 1 - .6 * v, lean: .02 - .13 * v, fwd: .035 * v, up: .012 * v, hp: -.22 * v, hr: C.own * .06 * v, roll: C.own * -.05 * v, say: .5 * v * smooth(.3, .8, v), ft: [[.05, 0, .12], [.05, 0, .12]]} }, a: C => {
    /* a good stretch with a yawn: one arm long, the other bent beside the head; then the hands sink to the back and rest there */
    const v = PP.yawn(C), o = C.i == (C.own > 0 ? 1 : 0), H = PP.hip(C), u = smooth(0, 1, v), t = o ? C.ch(.27, 1.83, .03) : C.ch(.255, 1.665, -.03), arc = sin(PI * u);
    return {t: add(mix3(H.t, t, u), C.dc(.10 * arc, 0, .16 * arc)), p: mix3(H.p, C.dc(1, -.2, .15), u), f: norm(mix3(H.f, C.dc(-.30, .92, -.18), u)), n: norm(mix3(H.n, C.dc(-.30, .1, .95), u)), c: lerp(.4, .92, u), fg: v > .3 ? 'fist' : null};
  }},
  {k: 'hero', name: 'Hands on hips', put: 'all', b: () => ({st: .45, lean: -.06, hp: -.05, ft: [[.085, 0, .16], [.085, 0, .16]]}), a: C => PP.hip(C)},
  {k: 'cheer', name: 'Cheer', b: C => { const j = max(0, sin(C.t * 6.2 + C.r * 3)) * C.go; return {st: .5, up: -.035 + .03 * j, lean: -.06, hp: -.20, ft: [[.07, .03, .15], [.07, 0, .15]], say: .75 * C.go} }, a: C => {
    const j = max(0, sin(C.t * 6.2 + C.r * 3 + C.i * .5)) * C.go; if (C.held) return C.kd == 'light' || SHOULDERED[C.kd] ? {t: C.ch(.33, 1.70 + .10 * j, .16), p: C.dc(1, -.3, -.2), g: C.dw(.14, 1, .14)} : null;
    const o = C.i == (C.own > 0 ? 0 : 1) ? 1 : 0; return {t: C.ch(.335 - .045 * o, lerp(1.62, 1.70, o) + lerp(.11, .15, o) * j, .12 + .03 * o), p: C.dc(1, -.35, -.05), f: C.dc(-.02, 1, .02), n: C.dc(-.35, 0, .94), c: 1, fg: 'fist'};
  }},
  {k: 'dance', name: 'Dance', b: C => { const w = C.t * 4.6 + C.r * 9, s = sin(w / 2), d = abs(sin(w / 2)); return {st: 0, side: .062 * s, up: -.055 + .035 * d, roll: .055 * s, hip: .20 * s, twist: -.16 * s, hr: -.07 * s, hp: .05 * sin(w), ft: [[.05, .02, .18], [.05, 0, .18]]} }, a: C => {
    if (C.held) return null; const w = C.t * 4.6 + C.r * 9, s = sin(w / 2 + (C.i ? 0 : PI)), b = sin(w); return {t: C.ch(.225 + C.S * .6 + .03 * s, 1.17 + .07 * s + .015 * b, .235 + .07 * s + C.F * .6), p: C.dc(1, -.7, -.5), f: C.dc(-.30, .45 + .2 * s, .85), n: C.dc(-.85, -.4, -.2), c: .85, fg: 'fist'};
  }},
  {k: 'flex', name: 'Show some muscle', put: 'all', b: C => { const v = sin(C.t * .9); return {st: .5, lean: -.06, hy: .34 * (smooth(-.3, .3, v) * 2 - 1), hp: .05, twist: .10 * v, up: -.02, ft: [[.085, .02, .18], [.085, -.02, .18]]} }, a: C => { const q = .012 * sin(C.t * 3.6); return {t: C.ch(.365 - q, (C.i == C.G ? 1.635 : 1.605) + q, .055), p: C.dc(1, .05, -.12), f: C.dc(-.42, .90, -.05), n: C.dc(-.70, -.35, -.45), c: 1, fg: 'fist'} }},
  {k: 'look', name: 'Look out', one: 1, b: C => ({lean: .06, fwd: .02, hy: .62 * sin(C.t * .55 + C.r * 6), hp: .02, twist: .20 * sin(C.t * .55 + C.r * 6 - .35), wl: C.G ? 1 : -1, ft: C.G ? [[.03, -.03, .12], [.03, .05, .0]] : [[.03, .05, .0], [.03, -.03, .12]]}), a: C => C.i == C.G ? {t: C.hd(.150, .152, .150), p: C.dc(.9, -.55, .05), f: C.dh(-.80, .10, .42), n: C.dh(-.10, -.94, .10), c: .06, fg: 'flat'} : C.held ? null : PP.hip(C)},
  {k: 'salute', name: 'Salute', one: 1, b: () => ({st: .12, up: .012, lean: -.03, hp: -.02, ft: [[-.03, 0, .12], [-.03, 0, .12]]}), a: C => { const o = C.t % 6.5, q = smooth(.15, .55, o) * smooth(5.2, 4.6, o); return C.i == C.G ? {t: q > .5 ? C.hd(lerp(.30, .188, q), lerp(-.35, .095, q), lerp(.20, .105, q)) : C.hd(lerp(.30, .188, q), lerp(-.35, .095, q), lerp(.20, .105, q)), p: C.dc(1, -.4, -.1), f: C.dh(-.72, .62, .12), n: C.dh(-.25, -.62, .62), c: .1, fg: 'flat'} : C.held ? null : PP.hang(C) }},
  {k: 'normal', name: 'Normal', plain: 1},
];
/* what goes over a shoulder (how much higher than the least the hand is), and what one can lean on:
   [the hand's height over the ground, from there to its lower end, +1 its far end up or -1 down] */
const SHOULDERED = {shotgun: .02, rifle: .02, axe: .001, bat: .001, bar: .001, stick: .001, fork: .001, spear: .001, machete: .001};
const LEANED = {shotgun: [.94, .25, 1], rifle: [1.02, .25, 1], fork: [1.16, .75, 1], spear: [1.16, .85, 1], axe: [.79, .52, -1]};
/* how far the hand goes along it so that its lower end stands on the ground, the hand at height y */
const onEnd = (C, y) => { const L = LEANED[C.kd]; return L ? L[2] * (y * C.k - L[1] - .012) : 0 };
const poseN = v => { v = Math.floor(+v); return v > 0 && v < POSES.length ? v : 0 };   // (what comes from somebody else is checked: 0 is no choice)

/* what a pose works with, once a frame and once a hand: one for each hand, kept */
class PoseCtx {
  /* a place on the resting body, on this hand's side: carried by the chest, the hips, the head */
  ch(a, b, c) { return add(this.P.che, m3v(this.Rc, [this.sg * a, b - this.J.che[1], c - this.J.che[2]])) }
  pl(a, b, c) { return add(this.P.pel, m3v(this.Rp, [this.sg * a, b - this.J.pel[1], c - this.J.pel[2]])) }
  hd(a, b, c) { return add(this.P.hea, m3v(this.Rh, [this.sg * a, b, c])) }
  /* a direction: of the chest, the hips, the head, the world */
  dc(a, b, c) { return m3v(this.Rc, [this.sg * a, b, c]) }
  dp(a, b, c) { return m3v(this.Rp, [this.sg * a, b, c]) }
  dh(a, b, c) { return m3v(this.Rh, [this.sg * a, b, c]) }
  dw(a, b, c) { const {lf, fw} = this, q = this.sg * a; return [lf[0] * q + fw[0] * c, b, lf[2] * q + fw[2] * c] }
  /* over a place on the ground beside the feet */
  gr(a, c, y) { const {lf, fw, rig} = this, e = this.e, q = this.sg * a, p = [e.pos[0] + lf[0] * q + fw[0] * c, 0, e.pos[2] + lf[2] * q + fw[2] * c]; p[1] = rig.gnd ? rig.px.gy(p[0], p[2]) + y : e.pos[1] + y; return p }
}
Rig.prototype.poseCtx = function (e, X, i) {
  const P = this.P, x = e.psx || {}, H = e.hold || [], h = H[i], o = H[1 - i], C = (X.C || (X.C = [new PoseCtx(), new PoseCtx()]))[i], r = x.r || 0;
  C.rig = this; C.J = this.J; C.P = P; C.Rc = P.Rc; C.Rh = P.Rh || P.Rc; C.Rp = P.Rp || P.Rc; C.e = e; C.i = i; C.sg = i ? -1 : 1; C.k = this.k || 1; C.t = X.t; C.c = this.clk; C.r = r; C.own = frac(r * 13.7) < .5 ? -1 : 1;
  C.go = x.go ?? 1; C.m = x.m; C.sd = x.sd; C.loose = X.lo; C.B = X.bB; C.F = X.bF; C.S = X.bS; C.fw = P.fw; C.lf = P.lf;
  C.held = !!(h && h.r != 'off'); C.held2 = !!(o && o.r != 'off'); C.kd = h ? h.r == 'light' ? 'light' : h.k : ''; C.G = X.G; C.T = X.T; C.H = X.H; C.kd2 = X.kd; return C;
};
const PXB = ['side', 'up', 'fwd', 'lean', 'roll', 'twist', 'hip', 'hy', 'hp', 'hr', 'kn', 'say'];
/* how a body really stands, under every pose: the weight on one leg, that hip up and out over its foot and the other sunk, the shoulders
   turned and tilted the other way, the free knee loose with its foot a little ahead and turned out. After a while the weight goes to the other
   leg and back, at a moment of their own. b.st: how much of it (1), b.wl: on which leg (1 left, -1 right; without it: their own) */
Rig.prototype.poseStand = function (X, b, C, dt) {
  const r = C.r, st = b.st ?? 1, own = b.wl || (C.own < 0 ? 1 : -1); if (X.wl == null || X.wid != X.id) { X.wid = X.id; X.wl = own; X.wt = 7 + 12 * frac(r * 7.3); X.wi = 0 }
  if (st && (X.wt -= dt) < 0) { X.wi ^= 1; X.wt = X.wi ? 3.5 + 4 * frac(r * 3.1 + X.t) : 9 + 10 * frac(r * 5.7 + X.t) }
  const to = own * (X.wi ? -.45 : 1), w = (X.w = this.first ? to : damp(X.w ?? 0, to, 2.2, dt)) * st, c = this.clk, add = (n, v) => { b[n] = (b[n] || 0) + v };
  add('side', w * .040); add('roll', w * .070); add('hip', w * .085); add('twist', -w * .075); add('up', .012 * abs(w));
  add('hy', w * .05 + .07 * sin(c * .23 + r * 17)); add('hp', .022 * sin(c * .37 + r * 9)); add('hr', -w * .035 + .03 * sin(c * .29 + r * 11));
  /* (the feet a little ahead of where a walker's are: upright, the hips are over the arch of the foot, not over its toes) */
  if (b.ft && !b.kn && !X.sit) { const f = own > 0 ? 1 : 0; b.ft = b.ft.map((p, i) => i == f ? [p[0] + .022 * st, p[1] + .080 + .070 * st, p[2] + .14 * st] : [p[0], p[1] + .080, p[2]]) }
};
/* once a frame, before the feet: which pose, how long, and what it does to the body */
Rig.prototype.poseStep = function (e, dt, v, gy) {
  let X = this.px, want = e.psx && e.psx.id | 0; if (want && POSES[want] && POSES[want].plain) want = 0;
  if (!want && !(X && (X.id || X.k > .001))) return this.px = null;
  if (!X) X = this.px = {id: 0, t: 0, k: 0, b: {}, A: [null, null], ft: null, fg: [null, null]};
  const id = want && POSES[want] && v < .3 && e.state == 'ok' && !e.act ? want : 0;
  if (id != X.id || X.key != (e.psx && e.psx.key)) { if (id != X.id) X.t = 0; X.id = id; X.key = e.psx && e.psx.key; X.sw = 1 }
  X.t += dt * (.92 + .16 * (e.psx && e.psx.r || 0)); X.k = damp(X.k, id ? 1 : 0, 6, dt); X.gy = gy;   // (everybody at a pace of their own)
  if (X.ap !== e.ap) { X.ap = e.ap; const b = typeof buildOf == 'function' && e.ap ? buildOf(e.ap) : 0, ol = e.ap ? e.ap.ol | 0 : 0; X.lo = ol == 1 || ol == 6; X.bB = max(0, b) * .045 + (e.ap && e.ap.sx > .5 ? .012 : 0) + (HIPOL[ol] || 0) + (ol == 1 || ol == 6 ? .03 : 0); X.bF = hipR(0, b, ol) - HIPR[0]; X.bS = hipR(PI / 2, b, ol) - HIPR[6] }
  const H = e.hold || [], busy = i => H[i] && H[i].r != 'off', m = handI(e), o = 1 - m; X.G = !busy(m) && (busy(o) || (e.psx && e.psx.r || 0) < .6) ? m : !busy(o) ? o : m; X.T = H[1] && H[1].r == 'tool' ? 1 : 0; X.H = busy(m) ? m : o; X.kd = H[X.H] ? H[X.H].k : '';
  const D = POSES[id], C = D && this.P.Rc ? this.poseCtx(e, X, X.G) : null, b = C ? D.b(C) : {}; X.sit = D && D.seat; if (C) this.poseStand(X, b, C, dt);
  /* the body follows softly: it sets off and arrives with ease, quicker once it is in the pose (what sways or dances is kept up with) */
  for (const n of PXB) { const t = b[n] || 0, V = X.v || (X.v = {}); if (this.first) { X.b[n] = t; V[n] = 0; continue }
    const w = n == 'kn' ? this.seatK > .05 ? 8 : 4.6 : lerp(5.5, 15, smooth(.7, 1.8, X.t)), q = exp(-w * dt), d = (X.b[n] || 0) - t, c = ((V[n] || 0) + w * d) * dt; X.b[n] = t + (d + c) * q; V[n] = ((V[n] || 0) - w * c) * q }
  X.ft = b.ft || null; return X;
};
/* a hand: the way from the pose before to this one, in the chest's own frame, a little out and ahead of the body in between */
Rig.prototype.poseArm = function (e, i, sh, t, pole, grip, X, dt) {
  const P = this.P, Rc = P.Rc, D = POSES[X.id], C = D ? this.poseCtx(e, X, i) : null, q = D ? D.a(C) : null, sg = i ? -1 : 1, inv = m3t(Rc), S = X.A[i] || (X.A[i] = {u: 1, R: null, w: 0, sl: 0});
  let w = {t: q ? q.t : t, p: q ? q.p : pole, g: q ? q.g || null : grip}, R = q && q.f ? handR(i, q.f, q.n) : null;
  const own = (t, p, g) => ({t: m3v(inv, sub(t, P.che)), p: m3v(inv, p), g: g ? m3v(inv, g) : null});
  if (X.sw) { S.u = this.first ? 1 : 0; S.o = S.last || own(P['wr' + (i ? 'R' : 'L')] || t, pole, grip); if (i == (this.armZ ?? 0)) X.sw = 0 }   // (out of no pose: from where the arm is)
  S.u = min(1, S.u + dt / ((i ? .56 : .64) + .36 * clamp((S.far || 0) / .8))); const u = smooth(0, 1, S.u);
  if (u < 1 && S.o) {
    const a = add(P.che, m3v(Rc, S.o.t)), far = clamp((S.far = dist(a, w.t)) * 1.6), arc = sin(PI * u) * far;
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
  if (D && (D.one || D.fit)) e.hold = e.hold.map(h => h && h.r == 'off' ? null : h);   // the second hand lets go of a long thing
}
