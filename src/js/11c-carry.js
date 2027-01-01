/* ===== Carrying a thing: relaxed, with weight =====
   What is in the hand hangs there until it is used. A long gun is held low across the body, muzzle to the ground on the
   other side; a revolver hangs at the end of the arm; a bar, a stick, an axe hang from the fist. Aiming brings a gun up
   to the eye over a moment and letting go lowers it again. The thing has weight: it swings with the steps, stays
   behind in a turn, dips on a landing, swings on when you stop and settles. Used by Rig.pose2 for people (11-rig).

   rig.cy = {k: aimed 0..1, x: swing to the side, z: swing fore and aft, y: dip} (x, z, y: [value, speed]) */
const CARRY_UP = .20, CARRY_DN = .42;
Rig.prototype.carryStep = function (e, dt, yaw, first) {
  const C = this.cy || (this.cy = {k: e.aim ? 1 : 0, x: [0, 0], z: [0, 0], y: [0, 0]});
  const v = e.vel || [0, 0, 0], fv = v[0] * sin(yaw) + v[2] * cos(yaw), W = {rock: .5, revolver: .55, stick: .8, bar: 1, axe: 1.15, fork: 1.15, spear: 1.15, machete: .9, knife: .55, bat: 1, shotgun: 1.1, rifle: 1.1, flaregun: .6, flare: .5}[C.kd = inHand(e) && inHand(e).k] || .8;
  if (first || !(dt > 0) || C.yaw == null) { C.yaw = yaw; C.fv = fv; C.vy = v[1]; C.x = [0, 0]; C.z = [0, 0]; C.y = [0, 0]; C.k = e.aim ? 1 : 0; return C }
  C.k = clamp(C.k + (e.aim ? dt / (e.anim && e.anim.n == 'shot' ? .09 : CARRY_UP) : -dt / CARRY_DN));
  /* how the body was moved since the last frame, as pushes on a weight that hangs on a loose arm */
  const h = min(dt, .05), ty = clamp(wrapA(yaw - C.yaw) / h, -9, 9), az = clamp((fv - C.fv) / h, -22, 22), ay = clamp((v[1] - C.vy) / h, -60, 60);
  C.yaw = yaw; C.fv = fv; C.vy = v[1];
  const sp = (q, push, w, z) => { const n = ceil(h * w / .3), t = h / n; for (let i = 0; i < n; i++) { q[1] += (push - w * w * q[0] - 2 * z * w * q[1]) * t; q[0] = clamp(q[0] + q[1] * t, -.7, .7) } };
  sp(C.x, -ty * 5.5 * W, 8.5 / sqrt(W), .34); sp(C.z, -az * 1.5 * W, 8 / sqrt(W), .30); sp(C.y, -ay * .55 * W, 12 / sqrt(W), .42);
  return C;
};
/* ---------- a shotgun on its sights (owner message 389) ----------
   With both hands on it the body stands side on, the shoulder of the hand in front turned forward (radians): squarely, that arm was
   too short for the fore-end and both hands sat at the trigger. */
const longBlade = e => e.aim && inHand(e) && LONGG[inHand(e).k] && e.state == 'ok' && !e.prone && !e.use && !e.act && (e.hold || []).some(q => q && q.r == 'off') ? .62 : 0;
/* where the wrist at the trigger is: the butt in the shoulder; in your own view, on your feet, the barrels come up right under the dot */
function longAim(e, P, D, lf, sg, fpv) {
  if (fpv && CAMV.eo && e.state == 'ok' && !e.prone) {
    const k = e.rig.k || 1, q = mineRig(e) && rifleIn(e) ? SCP.k : 0/* (its post comes up under the dot: 40g) */, up = norm(cross(cross(D, [0, 1, 0]), D));
    return add(madd(e.pos, CAMV.eo, 1 / k), add(mul(D, .25), add(mul(lf, sg * lerp(.015, .003, q)), mul(up, lerp(-.095, -.080, q)))));
  }
  return add(P.che, add(mul(D, .25 - .11 * clamp(abs(e.rig.mgK || 0) / .62)), add(mul(lf, sg * .135), [0, .195 * sizeOf(e), 0])));
}
/* where the hand of a carried thing is and which way the thing points: {t, grip, pole}, relaxed (nothing aimed).
   sw: this arm's swing, st: the stride's phase, two: the other hand is on it as well */
Rig.prototype.carryRest = function (e, C, k, two, sg, CR, Rc, fw, lf, V) {
  const {sw, st, run, walk, bob, c} = V, fat = e.fat || 0, long = LONGG[k], big = long || POKE[k] || k == 'axe', w = 1 - .55 * C.k;
  const X = C.x[0] * w, Z = C.z[0] * w, Y = C.y[0] * w, br = sin(c * 1.35), idle = (1 - walk) * w;   // (standing: breath, and the weight shifted now and then)
  const sh_ = idle * (.5 * sin(c * .41) + .5 * sin(c * .27 + 1.3)), s2 = sin(st * 2), s1 = sin(st);
  let t, g, p;
  /* directions here: x to the side the hand is on, y up, z ahead */
  if (two) {
    /* low across the body, a hand's breadth out from it: the butt outside the elbow, the muzzle down on the other side, the elbow
       under the stock: the arm that holds it is beside it, never through it (msg 245) */
    const r = run;
    t = long ? [.14 + .02 * max(0, fat), lerp(-.06, .045, r), .30 + .08 * max(0, fat)] : [.165 + .05 * fat, lerp(-.10, -.05, r), lerp(.24, .26, r) + .08 * fat];
    g = long ? [lerp(-.87, -.90, r), lerp(-.42, -.33, r), 0] : [lerp(-.76, -.84, r), lerp(-.42, .06, r), lerp(.28, .30, r)];
    /* at a walk it rocks a little with the hips, at a run it is thrown from side to side with the shoulders */
    const a = walk * lerp(.045, .085, r);
    t = [t[0] - sg * s1 * a * .45, t[1] + s2 * a * .32 + br * .004 * idle + sh_ * .012 + Y * .16, t[2] + s2 * a * .15 - Z * .10];
    g = [g[0] - sg * s1 * a * 1.5 + X * sg * .55 + sh_ * .05, g[1] + s1 * a * 1.3 + s2 * a * .8 + Y * .5 + br * .012 * idle, g[2] + sg * s1 * a * 1.1 + Z * .5];
    p = long ? [.3, -.89, .1] : [.95, -.62, -.12];
  } else if (big) {
    /* one hand: the arm hangs straight and the thing lies in it level, its front a little low (never up through the forearm) */
    t = [.315 + .05 * fat, -.495 + .05 * run, .05 + .05 * run + sw * .10]; g = [.05, -.24 + .10 * run, .97];
    t = [t[0] + X * sg * .06, t[1] + Y * .10 + br * .004 * idle, t[2] - Z * .12];
    g = [g[0] + X * sg * .7 + sh_ * .10 - sg * s1 * walk * .07, g[1] + sw * .16 + s2 * walk * .05 + Y * .7 + sh_ * .05, g[2]];
    p = [.75, -.2, -.8];
  } else if (k == 'flare') {
    /* burning (54c): out to the side and ahead, the hot end away from sleeve and face */
    t = [.33 + .04 * fat, -.17 + .06 * run + sw * .02, .30 + sw * (.03 + .05 * run)]; t = [t[0] + X * sg * .07, t[1] + Y * .08 + br * .004 * idle, t[2] - Z * .10];
    if (e.fpv) t = add(t, [-.09, .25, .24]);   // from their own eyes: held up where they see it burn
    g = [.42 + X * sg * .5, .82 + Y * .3, .42 + sw * .10 - Z * .5]; p = [.8, -.65, -.25];
  } else if (k == 'revolver' || k == 'flaregun' || k == 'knife') {
    /* at the end of a loose arm, the barrel at the ground */
    t = [.25 + .05 * fat, -.52 + .13 * run, .03 + .12 * run + sw * (.15 + .13 * run)]; g = [.03, -.96 + .28 * run, .22 + .42 * run];
    t = [t[0] + X * sg * .08, t[1] + Y * .10 + br * .004 * idle, t[2] - Z * .14];
    g = [g[0] + X * sg * .8 + sh_ * .10, g[1] + Y * .4, g[2] + sw * (.42 - .1 * run) - Z * 1.0 + sh_ * .12 + s2 * walk * .05];
    p = [.55, -.35, -.9];
  } else if (k == 'rock') {
    t = [.27, -.40 + .14 * run, .10 + .10 * run + sw * (.16 + .1 * run)]; t = [t[0] + X * sg * .06, t[1] + Y * .1, t[2] - Z * .12]; g = [0, .5, .8]; p = [.6, -.5, -.8];
  } else {
    /* a bar, a stick: it hangs from the fist, its end ahead and low, and swings there */
    t = [.27 + .05 * fat, -.47 + .13 * run, .06 + .10 * run + sw * (.17 + .11 * run)]; g = [.08, -.50 + .62 * run, .86];
    t = [t[0] + X * sg * .08, t[1] + Y * .10 + br * .004 * idle, t[2] - Z * .13];
    g = [g[0] + X * sg * .9 + sh_ * .12, g[1] + sw * .24 + s2 * walk * .08 + Y * .8 + sh_ * .08, g[2]];
    p = [.6, -.4, -.85];
  }
  const D = v => m3v(Rc, [sg * v[0], v[1], v[2]]);
  /* walking bent low the knees come up to where it was carried: it is held higher, clear of them */
  { const c = this.crC = damp(this.crC || 0, e.crouch && e.ground !== false ? .45 + .55 * smooth(.15, .6, hypot(e.vel[0], e.vel[2])) : 0, 7, this.rdt || 0); if (long || big) { t[1] += (two ? .18 : .19) * c; t[2] += (two ? .045 : -.04) * c; if (two && long) g[1] += .20 * c;   /* (level, over the knee that comes up) */ if (!two) { t[0] += .09 * c; g[1] += .24 * c; g[0] += .10 * c } } }
  let T = CR([sg * t[0], t[1], t[2]]), G = norm(D(g)); const P = D(p);
  if (long || POKE[k] || k == 'axe') [T, G] = this.legClear(T, G, two ? 'two' : 'one', k, e);
  T[1] += bob * .5;   // (the same in your own view, owner message 191: what hangs at your side is not held up for you to see)
  return {t: T, grip: G, pole: P};
};

/* what is long and held low meets the thighs that come up in a run or a crouch (owner messages 171, 190, 245): where it would
   go through a leg or the belly, that part of it is moved out in front, the far end turned away or the hand itself giving way */
const HOLDR = {shotgun: .046, rifle: .046, axe: .03};   // how thick the thing is
Rig.prototype.legClear = function (t, g, how, k, e) {
  const P = this.P, L = SWLEN[k]; if (!L || !P.knR || !P.knL) return [t, g];
  /* t is the wrist: the thing lies in the fist, a hand's length further (where that was a frame ago) */
  const s0 = ((e.hold || [])[1] || {}).r == 'tool' ? 'R' : 'L', d0 = P['ha' + s0] && P['wr' + s0] ? sub(P['ha' + s0], P['wr' + s0]) : [0, -.09, 0], o = len(d0) < .16 ? d0 : [0, -.09, 0];
  const h = HOLDR[k] || .02, f = max(0, e.fat || 0), rh = .112 + .03 * f + h, rk = .092 + .012 * f + h, C = [];
  for (const s of ['L', 'R']) { C.push([P['hi' + s], P['kn' + s], rh, rk]); if (P['an' + s]) C.push([P['kn' + s], P['an' + s], rk, .056 + h]) }
  C.push([P.pel, P.che, .15 + .05 * f + h, .13 + .02 * f + h]);
  /* and the arm that holds it: the butt goes past the elbow, not into it */
  if (how == 'two' && P['el' + s0]) { const S0 = P['sh' + s0], E0 = P['el' + s0]; C.push([S0, E0, .058 + .012 * f + h, .05 + .01 * f + h, 1], [E0, mix3(E0, P['wr' + s0], .45), .05 + .01 * f + h, .04 + h, 1]) }
  const w = P.fw || [0, 0, 0], q = rodClear(add(t, o), g, L, C, [w[0] * .75, .66, w[2] * .75]);
  /* bent down over something the thighs come up against it from below: it is moved off them over a moment, not flicked from one side of a knee to the other (11d) */
  const wk = this.DO ? smooth(0, .15, this.DO.w) : 0, A = sub(q[0], add(t, o)), B = sub(q[1], g), Z = this.lcZ, r = 1 - exp(-lerp(90, 13, wk) * (this.rdt || .02)); this.lcZ = Z && wk > .01 ? [mix3(Z[0], A, r), mix3(Z[1], B, r)] : [A, B];
  if (wk > .01) return [add(t, this.lcZ[0]), norm(add(g, this.lcZ[1]))]; return [sub(q[0], o), q[1]];
};
/* a rod (held at t, pointing along g, L[0] behind the hand and L[1] ahead of it) moved clear of round limbs [a, b, ra, rb] */
function rodClear(t, g, L, C, out) {
  for (let n = 0; n < 9; n++) { let hit = 0; for (const [a, b, ra, rb, arm] of C) { if (arm && n > 4) continue;   /* (the arm gives way itself, next frame; a knee does not) */
    /* the nearest points of the two lines */
    const u = sub(b, a), w = sub(t, a), uu = max(dot(u, u), 1e-6), ug = dot(u, g), uw = dot(u, w), gw = dot(g, w), den = uu - ug * ug;
    let s = den > 1e-5 ? clamp((ug * uw - uu * gw) / den, -L[0], L[1]) : 0, q = clamp((uw + s * ug) / uu); s = clamp(dot(sub(madd(a, u, q), t), g), -L[0], L[1]); q = clamp(dot(sub(madd(t, g, s), a), u) / uu);
    const c = madd(a, u, q), v = sub(madd(t, g, s), c), d = len(v), r = lerp(ra, rb, q); if (d >= r || d < .001) continue;
    const m = mul(v, (r - d) / d), h = clamp(abs(s) / .45) * .8, z = madd(t, g, s); t = madd(t, m, 1 - h);
    const E = add(z, m), x = mul(sub(E, t), s < 0 ? -1 : 1); if (abs(s) > .06 && len(x) > .02) g = norm(x); else t = madd(t, m, h); hit = 1;
  } if (!hit) break; if (n > 2 && out) t = madd(t, out, .022) }   /* (out of one limb and into the next, squeezed between them: up and away from the body, where there is room) */
  return [t, g];
}
/* how far each thing reaches behind and ahead of the hand that holds it */
const SWLEN = {shotgun: [.34, .78], rifle: [.34, .78], axe: [.12, .62], bar: [.12, .62], stick: [.15, .75], fork: [.5, 1], revolver: [.03, .2], flaregun: [.03, .2]};
/* a swing goes round your own head and chest: where the thing would come too near, that part of it is moved out (the
   far end turns away, or the hand itself gives way when it is the part at the hand). k: how much (0 to 1).
   -> [where the hand is, which way the thing points] */
function swingClear(t, g, head, chest, kind, k) {
  const L = SWLEN[kind]; if (!L || k <= 0) return [t, g];
  for (let n = 0; n < 2; n++) for (const [c, r] of [[chest, .19], [head, .25]]) {
    const s = clamp(dot(sub(c, t), g), -L[0], L[1]), q = madd(t, g, s), v = sub(q, c), d = len(v); if (d >= r || d < .001) continue;
    const m = mul(v, (r - d) / d * k), h = clamp(abs(s) / .3);
    t = madd(t, m, 1 - h);
    if (h > 0) { const e = add(madd(t, g, s), mul(m, h)), w = mul(sub(e, t), s < 0 ? -1 : 1); if (len(w) > .02) g = norm(w) }
  }
  return [t, g];
}
