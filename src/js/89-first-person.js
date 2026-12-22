/* ===== First person: eyes in a head, on a neck =====
   The owner: "you can only look where your head can be", never "stare out the back of your head like you have
   eyeballs", and on your back or face "you can't really look around".
   - Standing, walking, running: the body turns to follow the look (40-sim), so the view is free in yaw; up and down it
     goes as far as a neck and eyes go. When the body is busy and cannot turn (using something, sitting, breaking a
     branch) the head turns at most a little past the shoulder.
   - Crawling or lying prone: the body drags itself round after the look, slowly; the head turns about 65 degrees
     either way and lifts only so far.
   - Knocked down, ragdolling, getting up, pinned or held: the view is the head's own, wherever the body put it, with a
     little free look of the eyes (about 25 degrees across, 20 up and down).
   The limited look is written back into IN.yaw/IN.pitch, so the mouse pushes against the limit instead of winding up
   past it, and what you aim at is what you see. Mouse, pad and touch all arrive through look() (86-hud-touch), which
   also keeps the raw turn in IN.dly/IN.dlp for the head-locked case. */
const FPV = {lk: 0, a: 0, b: 0, D: null, F: null, U: null};
/* the view is the head's own */
function fpLocked(e) {
  if (e.rig && e.rig.rag) return true;
  return e.state == 'down' || e.state == 'held' || e.state == 'pinned';
}
/* [yaw either side of the body, lowest pitch, highest pitch]; yaw null = the body turns with the look */
function fpLimits(e) {
  if (e.mon) {
    const busy = e.state != 'ok' || !!e.anim;
    return [busy ? 1.6 : null, -1.42, 1.15];
  }
  if (e.state == 'crawl' || e.prone) return [1.15, -1.05, .5];
  const busy = e.act || e.use || e.seat || e.brb || e.dis > 0;
  return [busy ? (e.seat ? 1.45 : 1.7) : null, -1.42, 1.2];
}
/* the view direction for this frame, from the look the input asks for */
function fpView(e, dt) {
  const P = e.rig.w, dy = IN.dly || 0, dp = IN.dlp || 0;
  IN.dly = IN.dlp = 0;
  if (fpLocked(e) && P && P.Rh) {
    const R = P.Rh, f0 = norm(m3v(R, [0, 0, 1])), u0 = norm(m3v(R, [0, 1, 0]));
    /* the head's direction, steadied: shaken in a fist the head whips through 60 degrees a frame, and a picture that
       does that is unwatchable; the eyes ride it like a real head's vestibular reflex, a few frames behind */
    const kf = 1 - exp(-(e.state == 'held' || e.state == 'pinned' ? 7 : 16) * dt), fresh = !FPV.lk || !FPV.F;
    FPV.F = fresh ? f0 : norm(mix3(FPV.F, dot(FPV.F, f0) < -.9 ? add(f0, mul(u0, .3)) : f0, kf));
    FPV.U = fresh ? u0 : norm(mix3(FPV.U, u0, kf));
    const f = FPV.F;
    let x = cross(FPV.U, f); x = len(x) > .01 ? norm(x) : [1, 0, 0];
    const u = cross(f, x);
    if (!FPV.lk) {
      /* going down: the eyes keep what they were on, as far as they can */
      const D = [sin(IN.yaw) * cos(IN.pitch), sin(IN.pitch), cos(IN.yaw) * cos(IN.pitch)];
      FPV.a = atan2(dot(D, x), max(.05, dot(D, f))); FPV.b = asin(clamp(dot(D, u), -1, 1));
      FPV.D = null;
    }
    FPV.lk = 1;
    /* the eyes' own reach; resting, they drift back to the middle */
    FPV.a = clamp(FPV.a + dy, -.45, .45); FPV.b = clamp(FPV.b + dp, -.36, .36);
    if (!dy && !dp) { FPV.a = damp(FPV.a, 0, .6, dt); FPV.b = damp(FPV.b, 0, .6, dt) }
    const ca = cos(FPV.a), cb = cos(FPV.b);
    const V = norm(add(add(mul(f, ca * cb), mul(x, sin(FPV.a) * cb)), mul(u, sin(FPV.b))));
    FPV.D = V;
    IN.yaw = atan2(FPV.D[0], FPV.D[2]); IN.pitch = clamp(asin(clamp(FPV.D[1], -1, 1)), -1.25, 1.25);
    return FPV.D;
  }
  FPV.lk = 0; FPV.D = FPV.F = null;
  const [ly, lo, hi] = fpLimits(e);
  if (ly != null) { const r = wrapA(IN.yaw - e.yaw); if (abs(r) > ly) IN.yaw = wrapA(e.yaw + Math.sign(r) * ly) }
  /* the pitch limits ease in, so going prone with your eyes on the sky tilts the view down instead of snapping */
  const mv = 3 * dt;
  FPV.lo = FPV.lo == null ? lo : clamp(lo, FPV.lo - mv, FPV.lo + mv); FPV.hi = FPV.hi == null ? hi : clamp(hi, FPV.hi - mv, FPV.hi + mv);
  IN.pitch = clamp(IN.pitch, FPV.lo, FPV.hi);
  return [sin(IN.yaw) * cos(IN.pitch), sin(IN.pitch), cos(IN.yaw) * cos(IN.pitch)];
}
/* Where the eyes are for that view. They are always carried by the real neck (whatever the pose does with it: the lean
   of a sprint, a crouch, a stumble), so the view can never sink into your own chest or come out of the back of your
   neck; only its fast shaking is taken out, as eyes steady themselves. On the neck, the head turns with the view: look
   down and the eyes come forward over the chest, which is what shows you your own front, legs and feet.
   Lying, held or thrown about (fpLocked) the eyes are exactly where the head is.
   r: up and forward from the pivot to the eyes, looking level; dn, lo: how much further forward, and lower, looking down;
   max: how far the smoothed place may lag behind the real one; lock: from the head joint, with the head's own turn */
const FPEYE = {h: {j: 'nec', up: .148, fw: .125, dn: -.005, lo: .05, lock: [0, .125, .11], max: .06},
  m: {j: 'hea', up: .16, fw: .30, dn: .04, lo: .08, lock: [0, .16, .36], max: .22}};
function fpEye(e, D, dt) {
  const P = e.rig.w, m = e.mon, F = m ? FPEYE.m : FPEYE.h, k = m ? MK : (e.ap && e.ap.h) || 1;
  const lock = fpLocked(e), low = lock || e.state == 'crawl' || e.prone || (e.rig.sit || 0) > .1 || e.rig.mix > 0;
  /* the pivot against the body's own (already smooth) place: slow part whole, fast part mostly taken out */
  const J = P[lock ? 'hea' : F.j], bs = [CAMV.bp[0], CAMV.y, CAMV.bp[1]], v = sub(J, bs), fresh = !CAMV.ho || dist(v, CAMV.ho) > (m ? 2 : 1);
  let s = fresh ? v : CAMV.ho.map((q, i) => damp(q, v[i], m ? 7 : 9, dt));
  const lag = sub(v, s), L = len(lag), mx = F.max * k; if (L > mx) s = madd(v, lag, -mx / L);
  CAMV.ho = s; CAMV.fk = damp(CAMV.fk ?? 0, low ? 1 : m ? .3 : .2 * S.shake, 6, dt);
  let o = add(bs, madd(s, sub(v, s), CAMV.fk));
  if (lock) o = add(o, m3v(P.Rh, mul(F.lock, k)));
  else {
    const y = atan2(D[0], D[2]), q = -asin(clamp(D[1], -1, 1)) * .8, sn = sin(q), dn = max(0, sn);
    const f = max(m ? .3 : .05, F.fw * cos(q) + F.up * sn + F.dn * dn), u = F.up - F.lo * dn;
    o = add(o, [sin(y) * f * k, u * k, cos(y) * f * k]);
  }
  /* never under the ground, never inside your own body: a chin on the chest, an arm flung over the face */
  const gr = terrainH(o[0], o[2]) + .12; o[1] = max(o[1], gr);
  /* (the shove comes at once, as the arm does, and eases off again) */
  const cl = sub(eyeClear(o, P, m, k, e.cut), o), ep = CAMV.ep || [0, 0, 0], q = damp(1, 0, 7, dt);
  CAMV.ep = [0, 1, 2].map(i => abs(cl[i]) > abs(ep[i] * q) || cl[i] * ep[i] < 0 ? cl[i] : ep[i] * q);
  o = add(o, CAMV.ep); o[1] = max(o[1], gr);
  return o;
}
/* the body as capsules [from, to, radius at each end] in rest size: the eye is pushed out of them, to where the near
   plane is clear of the skin. An arm swung past
   the face or reaching up a trunk shoves the view a little instead of passing through it. */
const EYECAP = {
  h: [['pel', 'spi', .165, .165], ['spi', 'che', .165, .175], ['che', 'nec', .175, .1]], hl: [['nec', 'sh', .125, .115], ['ha', 'tip', .055, .045], ['sh', 'el', .072, .075], ['el', 'wr', .075, .045], ['wr', 'ha', .045, .06], ['hi', 'kn', .1, .07], ['kn', 'an', .07, .055], ['an', 'ba', .055, .055]],
  m: [['pel', 'spi', .24, .24], ['spi', 'che', .26, .36], ['che', 'hea', .36, .15]], ml: [['ha', 'tip', .13, .1], ['sh', 'el', .2, .15], ['el', 'wr', .17, .11], ['wr', 'ha', .12, .15], ['hi', 'kn', .19, .12], ['kn', 'an', .12, .08], ['an', 'ba', .08, .1]]};
function eyeClear(o, P, m, k, cut) {
  const gap = m ? .16 : .085, fat = m ? 1 : 1 + .22 * max(0, G.me.ap.b || 0), C = [...EYECAP[m ? 'm' : 'h']];
  for (const s of [0, 1]) for (const [a, b, r, q] of EYECAP[m ? 'ml' : 'hl']) if (!(cut && cut[(/^(hi|kn|an)$/.test(a) ? 2 : 0) + s])) C.push([P[a + 'LR'[s]] ? a + 'LR'[s] : a, b + 'LR'[s], r, q]);
  for (let n = 0; n < 6; n++) {
    let bd = 1e-3, bn = null;
    for (const [a, b, r, q] of C) {
      const A = P[a]; let B = P[b];
      if (b.startsWith('tip')) { const w = P['wr' + b[3]]; B = A && w && madd(A, sub(A, w), 1.1) }   /* the fingers */
      if (!A || !B) continue;
      const u = sub(B, A), t = clamp(dot(sub(o, A), u) / (dot(u, u) || 1)), c = madd(A, u, t), v = sub(o, c), d = len(v), R = lerp(r, q, t) * k * fat + gap;
      if (R - d > bd) { bd = R - d; bn = d > .02 ? mul(v, 1 / d) : norm(add(m3v(P.Rh, [0, .4, 1]), v)) }
    }
    if (!bn) break; o = madd(o, bn, bd);
  }
  return o;
}
