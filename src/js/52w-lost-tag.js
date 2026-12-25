/* ===== The steel tag of somebody torn apart (owner message 248) =====
   Who has lost the head, was torn in two or whose trunk was beaten to a pulp wears no tag any more: the chain broke
   and it lies a little way off, on the ground or in the grass, and glints when a light falls on it (14t draws it). It is
   looked at like one on a body and says who it was.
   The host picks the place once, when the body is down: e.tagAt [x, y, z], part of the person's state (packEnt), so
   everybody finds it in the same spot, whoever joins late too, and it is gone with the night. Never in a wall or a thing, under
   a floor, in water or in a fire, on a steep side, or past the edge; with no such place near, the tag stays on the body. */
const LTAG = {torso: 120, near: .8, far: 2.4, tries: 40};
const tagTorn = h => !!(h.headless || h.torn || h.maul && h.maul.torso > LTAG.torso);
/* where the tag of somebody is: on them, or where it fell */
const tagPos = h => h.tagAt || tagBodyPos(h);
/* may it lie here? from: where it came from. Returns the place, on the ground, or null */
function tagSpot(from, x, z) {
  if (nowhere(x, z) || rimDist(x, z) > -2) return null;
  const y = surf(x, z, from[1] + .3), wl = waterAt(x, z); if (abs(y - from[1]) > 1.1 || wl != null && wl > y - .02) return null;
  /* a thing, a trunk or a wall there: whatever would push it aside */
  const l0 = collide.low; collide.low = .15; const q = collide([x, y + .03, z], .14); collide.low = l0; if (hypot(q[0] - x, q[2] - z) > .004) return null;
  /* flat enough to lie on, and not under what a body, or the leg of one, covers */
  const g = [[.12, 0], [-.12, 0], [0, .12], [0, -.12]].map(([a, b]) => surf(x + a, z + b, from[1] + .3)); if (max(...g) - y > .09 || y - min(...g) > .09) return null;
  for (const h of G.ents) if (h.state != 'ok' && h.rig && h.rig.rag && h.rig.w.pel && !h.mon) { const s = bodyShape(h); if (hypot(x - s.c[0], z - s.c[2]) < s.R + .2) for (const [a, b, r] of s.C) if (min(hypot(a[0] - x, a[2] - z), hypot(b[0] - x, b[2] - z), hypot((a[0] + b[0]) / 2 - x, (a[2] + b[2]) / 2 - z)) < r + .12) return null }
  if (firesBy([x, y, z], FIRE_R + .5).length || wallCut([from[0], from[1] + .35, from[2]], [x, y + .3, z])) return null;
  return v2([x, y, z]);
}
/* host, every step of somebody dead (40-sim) */
function tagDrop(h) {
  if (h.tagAt || h.tagNo || (h.deadT || 0) < .7 || !tagTorn(h)) return;
  const W = h.rig && h.rig.w; if (!W || !W.che || rimOver(h.pos)) return; const r = h.rig.rag; if (r && !(r.hit > .2) && h.deadT < 4) return;
  h.tagNo = 1; const c = W.nec || W.che, R = rng((h.id * 7919 + round(G.t * 1e3)) >>> 0);   // (numbers of its own)
  for (let i = 0; i < LTAG.tries; i++) { const a = R() * TAU, d = i < 30 ? LTAG.near + R() * (LTAG.far - LTAG.near) : .35 + R() * 3, p = tagSpot(c, c[0] + sin(a) * d, c[2] + cos(a) * d); if (p) { h.tagAt = p; h.tagA = r2(R() * TAU); emit('snd', {n: 'cloth', p, v: .4}); return } }
}
