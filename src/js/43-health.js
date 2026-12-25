/* ===== Health that comes back, a little =====
   After about 8 s without new damage, health creeps back on its own, but only up to a floor of about
   40% of the most you can have: from near death to that floor takes two to three minutes. Bleeding
   stops it until the wound is bound; sitting by a fire speeds it up. Above the floor only rest brings it back:
   sitting down, or lying still, for a few minutes (faster by a fire). A first-aid kit treats wounds but never
   gives life back (39b-gear). There is no bar: it shows in the body
   (breathing, limp, blood) and on the screen (vignette, colour draining), see draw() in 85. */
const REGEN_FLOOR = .4, REGEN_WAIT = 8, REGEN_TIME = 150, REST_TIME = 240;
function healthStep(e, dt, bleed) {
  const mx = maxLife(e), floor = mx * REGEN_FLOOR;
  e.regen = 0;
  const rest = e.seat || e.prone && hypot(e.vel[0], e.vel[2]) < .3;
  if (bleed || e.life >= (rest ? mx : floor) || e.life <= 0 || G.t - (e.hurtT ?? -99) < REGEN_WAIT) return;
  if (e.state == 'held' || e.state == 'pinned') return;
  /* a lit fire close by, sitting or not, warms you back faster */
  let fire = 0;
  for (const r of FIRES()) { const p = fireP(r), d = hypot(p[0] - e.pos[0], p[2] - e.pos[2]); if (d < 6) fire = max(fire, smooth(6, 2.5, d)) }
  { const f = madeFires(e.pos, 6); if (f) fire = max(fire, smooth(6, 2.5, dist2(f.p, e.pos))) }   // 54d
  const rate = floor * .92 / REGEN_TIME * (1 + 1.6 * fire) * (e.seat ? 1.25 : 1) * (e.state == 'down' ? .5 : 1);
  if (e.life >= floor) { e.life = min(mx, e.life + mx * (1 - REGEN_FLOOR) / REST_TIME * (1 + fire) * dt); e.regen = 1 + fire; return }
  e.life = min(floor, e.life + rate * dt);
  e.regen = 1 + fire;
}
