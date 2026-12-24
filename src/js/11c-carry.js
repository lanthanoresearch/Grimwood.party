/* ===== Carrying a thing: relaxed, with weight =====
   What is in the hand hangs there until it is used. A long gun is held low across the body, muzzle to the ground on the
   other side; a revolver hangs at the end of the arm; a bar, a stick, an axe hang from the fist. Aiming brings a gun up
   to the eye over a moment and letting go lowers it again. The thing has weight: it swings with the steps, stays
   behind in a turn, dips on a landing, swings on when you stop and settles. Used by Rig.pose2 for people (11-rig).

   rig.cy = {k: aimed 0..1, x: swing to the side, z: swing fore and aft, y: dip} (x, z, y: [value, speed]) */
const CARRY_UP = .20, CARRY_DN = .42;
Rig.prototype.carryStep = function (e, dt, yaw, first) {
  const C = this.cy || (this.cy = {k: e.aim ? 1 : 0, x: [0, 0], z: [0, 0], y: [0, 0]});
  const v = e.vel || [0, 0, 0], fv = v[0] * sin(yaw) + v[2] * cos(yaw), W = {rock: .5, revolver: .55, stick: .8, bar: 1, axe: 1.15, fork: 1.15, shotgun: 1.1, flaregun: .6, flare: .5}[C.kd = inHand(e) && inHand(e).k] || .8;
  if (first || !(dt > 0) || C.yaw == null) { C.yaw = yaw; C.fv = fv; C.vy = v[1]; C.x = [0, 0]; C.z = [0, 0]; C.y = [0, 0]; C.k = e.aim ? 1 : 0; return C }
  C.k = clamp(C.k + (e.aim ? dt / (e.anim && e.anim.n == 'shot' ? .09 : CARRY_UP) : -dt / CARRY_DN));
  /* how the body was moved since the last frame, as pushes on a weight that hangs on a loose arm */
  const h = min(dt, .05), ty = clamp(wrapA(yaw - C.yaw) / h, -9, 9), az = clamp((fv - C.fv) / h, -22, 22), ay = clamp((v[1] - C.vy) / h, -60, 60);
  C.yaw = yaw; C.fv = fv; C.vy = v[1];
  const sp = (q, push, w, z) => { const n = ceil(h * w / .3), t = h / n; for (let i = 0; i < n; i++) { q[1] += (push - w * w * q[0] - 2 * z * w * q[1]) * t; q[0] = clamp(q[0] + q[1] * t, -.7, .7) } };
  sp(C.x, -ty * 5.5 * W, 8.5 / sqrt(W), .34); sp(C.z, -az * 1.5 * W, 8 / sqrt(W), .30); sp(C.y, -ay * .55 * W, 12 / sqrt(W), .42);
  return C;
};
/* where the hand of a carried thing is and which way the thing points: {t, grip, pole}, relaxed (nothing aimed).
   sw: this arm's swing, st: the stride's phase, two: the other hand is on it as well */
Rig.prototype.carryRest = function (e, C, k, two, sg, CR, Rc, fw, lf, V) {
  const {sw, st, run, walk, bob, c} = V, fat = e.fat || 0, long = k == 'shotgun', big = long || k == 'fork' || k == 'axe', w = 1 - .55 * C.k;
  const X = C.x[0] * w, Z = C.z[0] * w, Y = C.y[0] * w, br = sin(c * 1.35), idle = (1 - walk) * w;   // (standing: breath, and the weight shifted now and then)
  const sh_ = idle * (.5 * sin(c * .41) + .5 * sin(c * .27 + 1.3)), s2 = sin(st * 2), s1 = sin(st);
  let t, g, p;
  /* directions here: x to the side the hand is on, y up, z ahead */
  if (two) {
    /* low across the body: the muzzle down on the other side, the butt up in front of the shoulder, the elbow under and outside it */
    const r = run;
    t = [.165 + .05 * fat, lerp(long ? -.075 : -.10, -.05, r), lerp(long ? .25 : .24, .26, r) + .08 * fat];
    g = long ? [lerp(-.78, -.84, r), lerp(-.46, -.24, r), lerp(.24, .28, r)] : [lerp(-.76, -.84, r), lerp(-.42, .06, r), lerp(.28, .30, r)];
    /* at a walk it rocks a little with the hips, at a run it is thrown from side to side with the shoulders */
    const a = walk * lerp(.045, .085, r);
    t = [t[0] - sg * s1 * a * .45, t[1] + s2 * a * .32 + br * .004 * idle + sh_ * .012 + Y * .16, t[2] + s2 * a * .15 - Z * .10];
    g = [g[0] - sg * s1 * a * 1.5 + X * sg * .55 + sh_ * .05, g[1] + s1 * a * 1.3 + s2 * a * .8 + Y * .5 + br * .012 * idle, g[2] + sg * s1 * a * 1.1 + Z * .5];
    p = [.95, -.62, -.12];
  } else if (big) {
    /* one hand: the arm hangs straight and the thing lies in it level, its front a little low (never up through the forearm) */
    t = [.27 + .05 * fat, -.52 + .06 * run, .05 + .05 * run + sw * .10]; g = [.05, -.24 + .10 * run, .97];
    t = [t[0] + X * sg * .06, t[1] + Y * .10 + br * .004 * idle, t[2] - Z * .12];
    g = [g[0] + X * sg * .7 + sh_ * .10 - sg * s1 * walk * .07, g[1] + sw * .16 + s2 * walk * .05 + Y * .7 + sh_ * .05, g[2]];
    p = [.75, -.2, -.8];
  } else if (k == 'flare') {
    /* burning (54c): out to the side and ahead, the hot end away from sleeve and face */
    t = [.33 + .04 * fat, -.17 + .06 * run + sw * .02, .30 + sw * (.03 + .05 * run)]; t = [t[0] + X * sg * .07, t[1] + Y * .08 + br * .004 * idle, t[2] - Z * .10];
    if (e.fpv) t = add(t, [-.09, .25, .24]);   // from their own eyes: held up where they see it burn
    g = [.42 + X * sg * .5, .82 + Y * .3, .42 + sw * .10 - Z * .5]; p = [.8, -.65, -.25];
  } else if (k == 'revolver' || k == 'flaregun') {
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
  let T = CR([sg * t[0], t[1], t[2]]), G = norm(D(g)); const P = D(p);
  T[1] += bob * .5;   // (the same in your own view, owner message 191: what hangs at your side is not held up for you to see)
  return {t: T, grip: G, pole: P};
};

/* how far each thing reaches behind and ahead of the hand that holds it */
const SWLEN = {shotgun: [.34, .78], axe: [.12, .62], bar: [.12, .62], stick: [.15, .75], fork: [.5, 1], revolver: [.03, .2], flaregun: [.03, .2]};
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
