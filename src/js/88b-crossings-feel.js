/* ===== What a log feels like: in your eyes, your hands and the body everyone else sees =====
   The balance itself is in 88-crossings (e.wb how far over you are, e.wa which way that is). Here:
     wobView   your own view goes over with you: the horizon tilts, the aim swings, the pad or the phone trembles
     crossArm  the arms (11-rig calls it for every hand): out like a rope walker's on a log, both hands on a dead tree
               being pushed over, a hand on the rope of a ford
     crossLean what those do to the trunk of the body */

const WOBV = { r: 0, s: 0, f: 0, t: 0, bz: 0 };   /* smoothed: side, forward; clock; when it last buzzed */
/* a short tremble in the hands: the pad's motors, or the phone's */
function buzz(s, ms) { if (DEV == 'pad') rumble(s, ms); else if (DEV == 'touch' && S.shake && navigator.vibrate) try { navigator.vibrate(round(ms * (.25 + .5 * s))) } catch (e) {} }
/* the camera of someone losing their balance: [how much to roll, the new look direction]; cam is moved in place */
function wobView(e, cam, D, dt) {
  const on = e.onl && !e.strd && e.state == 'ok', w = on ? e.wb || 0 : 0, a = e.wa || 0, y = IN.yaw, W = WOBV; W.t += dt;
  /* over to the right of the view, and forward in it */
  const s = -(sin(a) * cos(y) - cos(a) * sin(y)) * w, f = (sin(a) * sin(y) + cos(a) * cos(y)) * w;
  W.s = damp(W.s, s, 13, dt); W.f = damp(W.f, f, 13, dt); const m = hypot(W.s, W.f); if (m < .004) return [0, D];
  if (on && abs(w) > .34 && T0 > W.bz) { W.bz = T0 + .17; buzz(clamp((abs(w) - .25) * .9), 90) }
  /* your eyes go with your head; from behind, the world tips much less. Calmer with the shake setting turned down */
  const k = (S.fp ? 1 : .36) * (.35 + .65 * S.shake), q = m * m, rt = [-cos(y), 0, sin(y)];
  const sx = W.s * .13 + q * .045 * sin(W.t * 6.1), up = -.05 * q + q * .04 * sin(W.t * 7.7 + 1) - W.f * .1;
  for (let i = 0; i < 3; i++) cam[i] += rt[i] * W.s * (S.fp ? .17 : .06) * k; cam[1] -= q * .07 * k;
  return [W.s * .36 * k + q * .05 * k * sin(W.t * 5.3), norm([D[0] + rt[0] * sx * k, D[1] + up * k, D[2] + rt[2] * sx * k])];
}

/* the dead tree someone is pushing: [a point on its trunk at height h, the way it is pushed] in the rig's scale */
function pushAt(rg, e, h) {
  const N = NATS[e.psh - 1]; if (!N || N.k != 'snag') return null; const k = rg.k || 1, L = natPose(N), d = sub(L.b, L.a), l = len(d), t = clamp(h * k / max(.2, d[1]), 0, .5);
  return { c: mul(madd(L.a, d, t), 1 / k), r: N.r * (1 - .25 * t) / k, f: [sin(N.yaw), 0, cos(N.yaw)] };
}
/* lean of the trunk while pushing: how far forward, how much the hips sink */
function crossLean(rg, e, dt) {
  rg.psK = damp(rg.psK || 0, e.psh && e.state == 'ok' ? 1 : 0, 7, dt); const N = e.psh && NATS[e.psh - 1], v = N ? N.pshv || 0 : 0;
  /* the heave: a shove every second or so, the legs driving */
  const h = .5 + .5 * sin(rg.clk * 4.2); return { k: rg.psK, h: h * rg.psK, v };
}
/* one hand: the target t and elbow pole it already has, changed if this is one of ours: [t, pole, grip, hand direction] */
function crossArm(rg, e, i, sg, sh, t, pole, grip, role, CR, fw, lf, c, dt) {
  /* on a log: both arms out level to the sides, a little forward, never still; leaning over one side, the arm of the other
     goes high and wheels, the low one reaches down */
  const bl = rg.blK = i ? rg.blK || 0 : damp(rg.blK || 0, e.onl && !e.strd && e.state == 'ok' ? 1 : 0, 5, dt);
  if (bl > .02) {
    const b = rg.bls || 0, w = smooth(.18, .8, hypot(b, rg.blf || 0)), up = clamp(-b * sg * 1.6, -1, 1), q = c * (5 + 5 * w) + i * PI;
    const T = CR([sg * (.62 - .12 * abs(up) * w), .24 + .035 * sin(c * 1.9 + i * 2) + .42 * up + w * .2 * sin(q), .12 + w * (.12 + .24 * cos(q))]);
    const m = bl * (role == 'off' ? 0 : role == 'light' ? .62 : role == 'tool' ? .72 : 1); t = mix3(t, T, m); pole = mix3(pole, add(mul(lf, sg * .3), [0, -1, 0]).map((v, j) => v - fw[j] * .3), m);
  }
  /* hands flat on the trunk, one above the other a little, arms nearly straight at the end of each shove */
  if (rg.psK > .02) {
    const P = pushAt(rg, e, (rg.mon ? 1.35 : 1.2) + (i ? .12 : 0)) || rg.psP; if (P) { rg.psP = P; const a = sg * (rg.mon ? .5 : .62), n = [-P.f[0] * cos(a) + lf[0] * sin(a), 0, -P.f[2] * cos(a) + lf[2] * sin(a)];
      if (role != 'off') { t = mix3(t, add(P.c, mul(n, P.r + (rg.mon ? .06 : .035))), rg.psK); pole = mix3(pole, [lf[0] * sg * .7, -.8, lf[2] * sg * .7], rg.psK); if (!role) grip = null } }
  }
  /* both hands on the top rail of a fence, but for one that holds something (88l-over) */
  if (!rg.mon && rg.ovS && rg.ovK > .02 && !role) { const [h, m] = overHand(rg, sg, lf); if (m > .02) { t = mix3(t, h, m); pole = mix3(pole, [lf[0] * sg * .8, -.3, lf[2] * sg * .8], m); grip = null } }
  /* on the rungs of a ladder (88q) */
  if (!rg.mon && rg.ldS) { if (!role) [t, pole, grip] = ladArm(rg, e, i, sg, t, pole, grip, lf, fw); else if (rg.ldH) rg.ldH[i] = rg.ldG[i] = 0 }
  /* the free hand on the rope */
  const rp = rg.rpK || 0; if (!i) rg.rpK = damp(rp, e.rp ? 1 : 0, 6, dt);
  if (rp > .02 && !rg.mon) {
    const N = NATS[e.rp - 1] || rg.rpN, k = rg.k || 1; if (N) { rg.rpN = N; const s = ropeSide(N, e, lf), want = s > 0 ? 0 : 1, use = okL(e, want) && (e.hold || [])[want] == null ? want : okL(e, 1 - want) && (e.hold || [])[1 - want] == null ? 1 - want : want;
      if (i == use) { rg.rpI = i; const h = ropeGrab(N, sh[0] * k, sh[2] * k, i == want ? .12 : 0, fw); t = mix3(t, mul(h.p, 1 / k), rp); grip = h.d; pole = mix3(pole, [lf[0] * sg * .7, -.8, lf[2] * sg * .7], rp) } }
  }
  return [t, pole, grip];
}
