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
    return [busy ? 1.6 : null, -1.2, 1.15];
  }
  if (e.state == 'crawl' || e.prone) return [1.15, -1.05, .5];
  const busy = e.act || e.use || e.seat || e.brb || e.dis > 0;
  return [busy ? (e.seat ? 1.45 : 1.7) : null, -1.25, 1.2];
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
