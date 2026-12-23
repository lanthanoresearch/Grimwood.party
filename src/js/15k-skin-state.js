/* ===== What has happened to a person's skin and clothes: wet from the water, blood that dries =====
   For the eye only, worked out on each screen from what is already known there (how deep they stand, how much blood is on
   them); nothing is sent or stored. skinState(e): [how high up the body it is wet (metres, rest pose), how wet (0..1),
   how dry the blood is (0 fresh, 1 dried brown)]. The shader's side of it is in 13-charshader (uWet). */
const WET_DRY = 100, BLOOD_DRY = 80;       // seconds until clothes and skin look dry again; until blood is brown
function skinState(e) {
  const s = e._sks || (e._sks = {t: G.t, y: 0, w: 0, g: 0, d: 0, v: [0, 0, 0]}), dt = clamp(G.t - s.t, 0, 1); s.t = G.t;
  /* the water: up to where it reaches them; all of them once they swim or go under */
  const d = e.wd || 0, up = e.wsw || e.under > .4 || d > 1.35 ? 2.1 : d / ((e.rig && e.rig.k) || 1);
  if (up > .08) { s.y = max(up, s.w > .15 ? s.y : 0); s.w = min(1, s.w + dt * 3) } else s.w = max(0, s.w - dt / WET_DRY);
  /* blood: new blood is fresh, washing in deep water takes the shine off old blood no further */
  const g = e.gore || 0; if (g > s.g + .004) s.d *= max(0, 1 - (g - s.g) * 6); else s.d = min(1, s.d + dt / BLOOD_DRY); s.g = g;
  s.v[0] = s.y; s.v[1] = s.w; s.v[2] = s.d; return s.v;
}
