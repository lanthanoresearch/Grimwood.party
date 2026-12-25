/* ===== Turning when low (owner message 236: "they have to actually crawl to move around ... you're not going to just be swiveling") =====
   Lying down the body comes round only as fast as arms and knees can drag it, and it goes where it points: forward along the
   body, slowly back, hardly sideways. Hurt, slower still. Crouched, the feet step round, quicker than that and slower than
   standing. The view waits for the body: the head turns only so far (lookHold). e.tv: how fast it is turning (rad/s), for the
   look of it (11b-crawl). Used by the host and by a guest's own prediction, so the two agree. */
const LOWT = {
  duck: [3.1, 14],     /* rad/s, and how quickly it gets going */
  prone: [1.05, 3.2], hurt: [.8, 2.5],
  view: [1.25, 1.75]   /* how far the eyes get from the body: lying, crouched */
};
/* turn toward want: getting going and slowing down, never past it */
function easeTurn(e, want, [mx, ac], dt) {
  const d = wrapA(want - e.yaw), k = d < 0 ? -1 : 1, to = k * min(mx, sqrt(2 * ac * abs(d)) * .9), v = clamp(e.tv || 0, -mx, mx);
  e.tv = v + clamp(to - v, -ac * dt * 1.6, ac * dt * 1.6); let s = e.tv * dt; if (s * d > 0 && abs(s) > abs(d)) { s = d; e.tv = 0 } if (abs(d) < .01 && abs(e.tv) < .1) { e.tv = 0; s = d }
  e.yaw = wrapA(e.yaw + s);
}
/* one step of someone on the ground: turns the body, and gives back which way it can really go */
function lowMove(e, I, wx, wz, dt) {
  const wl = hypot(wx, wz), look = I.yaw ?? e.look, hurt = e.state == 'crawl', busy = e.anim || e.aim, a2 = e.limb ? arms(e) + legs(e) : 4;
  if (e.gdn > .1 || e.getup > .3) { e.tv = 0; return [wx, wz] }
  /* backward: the way one looks stays, and one shoves oneself back */
  const go = wl > .1 ? atan2(wx, wz) : null, back = go != null && abs(wrapA(go - look)) > 1.9 && (I.fp || abs(wrapA(go - e.yaw)) > 1.9 && abs(wrapA(look - e.yaw)) < .7);
  /* up against something: round it (42d lieRound) */
  const rd = go == null || back ? go : lieRound(e, go);
  let to = e.yaw; if (busy) to = aimYaw(e); else if (rd !== go) to = rd; else if (I.fp) to = look; else if (back) to = look; else if (go != null) to = go; else if (abs(wrapA(look - e.yaw)) > 1.15 || e.turn) { to = look; e.turn = abs(wrapA(look - e.yaw)) > .2 } if (go != null) e.turn = false;
  const [m, ac] = hurt ? LOWT.hurt : LOWT.prone, k = a2 >= 4 ? 1 : a2 == 3 ? .75 : .5; easeTurn(e, to, [m * k * (e.gtf ? .3 : 1), ac], dt);
  if (go == null) return [0, 0];
  if (rd !== go) { wx = sin(rd) * wl; wz = cos(rd) * wl }
  const f = [sin(e.yaw), cos(e.yaw)], l = min(1, wl), c = (wx * f[0] + wz * f[1]) / wl, s = (wx * f[1] - wz * f[0]) / wl;
  /* along the body: ahead, less while it still has to come round; back at half; sideways a slow shuffle */
  const al = c > 0 ? l * (.25 + .75 * c * c) : back ? l * .5 * c : l * .18, sd = I.fp || busy ? l * .4 * s : 0;
  return [f[0] * al + f[1] * sd, f[1] * al - f[0] * sd];
}
/* the player's own view (readInput): in first person the eyes go no further round than the neck lets them; the body has to follow */
function lookHold(e, y) {
  if (!e || e.mon || e.state != 'ok' && e.state != 'crawl') return y; const L = e.prone || e.state == 'crawl' ? LOWT.view[0] : e.crouch ? LOWT.view[1] : 0; if (!L) return y;
  const d = wrapA(y - e.yaw); return abs(d) > L ? y - (d - clamp(d, -L, L)) : y;
}
