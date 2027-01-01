/* ===== Steep rock (owner message 464: "it kind of lets you climb any surface when it comes to rock") =====
   A leg takes a rise of .62 m in a step, and it was asked anew at every few centimetres: any rock, however steep, was walked up like a stair.
   Now, for people: what rises more than half a metre within a stride is a wall (rockWall, asked by 40-sim moveBody), and who lands on a side
   too steep to stand on slides off it (rockSlide). Up it goes with the hands, by Jump, where there is a ledge within reach to stand on
   (rockUp: the climb onto a car, 88r, with rock under the hands). The creatures go as they always did. */
const ROCKW = {look: .34, step: .5, flat: 1.0, slide: 1.35, lo: .5, hi: 2.25};
const rockAt = (x, z, y) => { const h = surf(x, z, y); return surf.kind == 'rock' ? h : null };
/* from p, feet at y, on to (x, z) where the rock is at s: is that a wall? */
function rockWall(y, x0, z0, x, z, s) {
  if (s < y + .02) return false; const d = hypot(x - x0, z - z0); if (d < 1e-4) return false; const dx = (x - x0) / d, dz = (z - z0) / d;
  const h = rockAt(x + dx * ROCKW.look, z + dz * ROCKW.look, y + .5); return h != null && h - y > ROCKW.step + .1 * d && h - s > ROCKW.flat * ROCKW.look;
}
/* how the rock lies under somebody: [rise to +x, rise to +z] per metre, or null off the rock */
function rockGrade(x, z, y) { const d = .16, a = surf(x + d, z, y), b = surf(x - d, z, y), c = surf(x, z + d, y), e = surf(x, z - d, y); return [(a - b) / (2 * d), (c - e) / (2 * d)] }
/* going up a rock costs speed like going up a hill (42b slopeMove reads the ground alone) */
function rockPace(e, wx, wz) {
  if (e.mon || e.kind != 'rock' || !e.ground) return 1; const l = hypot(wx, wz); if (l < .1) return 1; const d = .3, a = surf(e.pos[0] + wx / l * d, e.pos[2] + wz / l * d, e.pos[1] + .3);
  return clamp(1 - max(0, (a - e.pos[1]) / d) * .6, .35, 1);
}
/* standing on a side too steep for it: off it */
function rockSlide(e, dt) {
  if (e.mon || e.kind != 'rock' || !e.ground || e.ov || e.seat) { e.rkS = 0; return } if (hypot(e.vel[0], e.vel[2]) < .05 && !(e.rkS > 0) && !(e.rkJ > G.t)) return;   /* (somebody who stands still up there stands) */
  const [a, b] = rockGrade(e.pos[0], e.pos[2], e.pos[1] + .3), g = hypot(a, b); if (g < ROCKW.slide) { e.rkS = 0; return }
  const v = e.rkS = min(3.4, (e.rkS || .6) + 7 * dt), q = [e.pos[0] - a / g * v * dt, e.pos[1], e.pos[2] - b / g * v * dt]; collide(q, .28); e.pos[0] = q[0]; e.pos[2] = q[2];
}
/* the ledge straight ahead (dx, dz) within reach of the hands, with room to stand: as carUp (88r) gives it, or null */
function rockUp(e, dx, dz, far = 1.5) {
  const y0 = e.pos[1], T = y0 + ROCKW.hi - .65, at = s => [e.pos[0] + dx * s, e.pos[2] + dz * s]; let near = 0; for (let s = .3; s < 1; s += .14) { const [x, z] = at(s), h = rockAt(x, z, T); if (h != null && h > y0 + .45) { near = 1; break } } if (!near) return null;
  for (let s = .4; s <= far + .01; s += .1) {
    const [x, z] = at(s), Y = rockAt(x, z, T); if (Y == null) continue; const h = Y - y0; if (h < ROCKW.lo || h > ROCKW.hi) continue;
    if (hypot(...rockGrade(x, z, Y + .2)) > .75) continue; const q = [x, Y + .02, z]; collide(q, .26); if (hypot(q[0] - x, q[2] - z) > .1) continue; if (wallCut([e.pos[0], y0 + 1.3, e.pos[2]], [x, Y + 1.2, z])) continue;
    /* back from there to the edge the hands take */
    let g = s, r = Y; while (g > .15) { const [X, Z] = at(g - .05), k = surf(X, Z, Y + .2); if (k < Y - .22) break; g -= .05; r = k }
    const E_ = at(g); return {up: 1, rock: 1, d: g, sd: 1, u0: 0, P: {id: -1}, c: null, r: [E_[0], r, E_[1]], b: [x, Y, z], n: [dx, 0, dz]};
  }
  return null;
}
{ const f = overNow; overNow = (e, wx, wz) => { const N = f(e, wx, wz); if (N || !carUpOk(e)) return N; const l = hypot(wx, wz), d = l > .1 ? [wx / l, wz / l] : [sin(e.look), cos(e.look)], o = rockUp(e, d[0], d[1]); return o && [o, 0] } }
