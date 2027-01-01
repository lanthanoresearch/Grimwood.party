/* ===== Under a car (owner message 383: "you should be able to ... crawl under cars") =====
   Lie down (88l is over, 88r is up onto) and crawl in between the wheels, from the side or the ends, and out again anywhere. The sedans and
   the wrecks were solid down to the ground: tables, benches, the pickup and the wagon had a height one fits under (42d), they had none. Now
   they have (CARUN), with four wheels that stop you. What is on the back never mattered and does not.
   The creature's hands reach in and drag them out; its feet and fists are stopped by the car. AI people creep under one to hide. */
const underCar = e => !!e && !e.mon && !!e.und && isLow(e) && (!!carOver(e.pos[0], e.pos[2]) || crackAt(e.pos[0], e.pos[2]));   /* (or in a crack in the rock: 22i) */
const deepIn = e => underCar(e) && crackAt(e.pos[0], e.pos[2]) ? 1.7 : 0;   // (that goes further in: it lies down and puts the whole arm in)
/* the eyes under there: below the floor of the car, not up in its seats (85 camFor) */
function carEye(e, o, dt) {
  const u = CAMV.uc = damp(CAMV.uc || 0, underCar(e) || carOver(o[0], o[2]) && isLow(e) && o[1] < e.pos[1] + .75 && underAt(o[0], e.pos[1], o[2], .1) ? 1 : 0, 9, dt);
  if (u > .01) o[1] = lerp(o[1], max(min(o[1], e.pos[1] + .19), terrainH(o[0], o[2]) + .11), u);
}
/* reaching in: an arm's length further, down on its knuckles. Attack at somebody under there is the grab */
{ const f = monReach; monReach = (m, H, full) => f(m, H, underCar(H) ? full + .8 + deepIn(H) : full) }
{ const f = monCanTouch; monCanTouch = (m, H, from) => f(m, H, !from && alive(H) && deepIn(H) ? add(m.pos, [0, .65, 0]) : from) }   // (its shoulder is down at the mouth of it)
{ const f = stompTarget; stompTarget = m => { const h = f(m); return h && underCar(h) ? null : h } }
{ const f = monAttack; monAttack = (m, I) => {
    if (!m.tool && m.ground && !m.wsw) { const d = dirOf(aimYaw(m)); let b = null, bs = 9;
      for (const h of hunters()) { if (!alive(h) || h.grabT > G.t || !underCar(h) || abs(h.pos[1] - m.pos[1]) > 1.5) continue; const v = sub(h.pos, m.pos), r = hypot(v[0], v[2]); if (r < min(bs, 3.15 + deepIn(h)) && (v[0] * d[0] + v[2] * d[2]) / max(r, .1) > .5 && monCanTouch(m, h)) { bs = r; b = h } }
      if (b) { monGrab(m); return } }
    return f(m, I) } }
{ const f = monSeize; monSeize = (m, H) => { H.und = 0; f(m, H) } }   // out from under it, in its hands
/* both fists on the car above them, a claw along its side: a knock, no more */
{ const f = monHitH; monHitH = (m, H, dmg, dir, kn, how, at) => f(m, H, underCar(H) ? dmg * .25 : dmg, dir, underCar(H) ? min(kn, .3) : kn, how, at) }
/* ---------- AI people ---------- */
/* a car near enough to creep under, not between them and what they flee: {p: the middle, car, a: where they lie down} */
function carHide(e, tp) {
  if (legs(e) < 2 || r01() < .35) return null; let b = null, bd = 13; const S = [], add_ = (c, x, z, y, W) => { const d = hypot(x - e.pos[0], z - e.pos[2]); if (d < bd && hypot(x - tp[0], z - tp[2]) > 11 && abs(y - e.pos[1]) < 2.5) { bd = d; b = {x, z, W} } };
  for (const r of REGL) if (r.t == 'wreck' && r.S) add_(r, r.x, r.z, r.h, (u, w) => toW(r, u, w)); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const P of propsAt(e.pos[0] + i * 8, e.pos[2] + j * 8)) if ((P.k == 'car' || P.k == 'pickup') && !S.includes(P)) { S.push(P); add_(P, P.x, P.z, P.y, (u, w) => pW(P, u, w)) }
  if (!b || hunters().some(o => o !== e && alive(o) && hypot(o.pos[0] - b.x, o.pos[2] - b.z) < 1.6)) return null;
  /* in at the side they are on (going round costs the seconds it is about), the other where something stands there */
  const L = [1, -1].map(s => { const [x, z] = b.W(s * 1.95, -.05), q = [x, surf(x, z, e.pos[1] + 1), z], c = [...q]; collide(c, .4); return [hypot(x - e.pos[0], z - e.pos[2]), q, hypot(c[0] - x, c[2] - z) < .1 && waterAt(x, z) == null] }).filter(q => q[2]).sort((a, c) => a[0] - c[0])[0]; if (!L) return null;
  const y = L[1][1], [mx, mz] = b.W(0, -.05), p = [mx, y, mz]; p.car = 1; p.a = L[1]; p.t = G.t; return p;
}
function carHideGo(e, I, A) {
  const h = A.hs, d = hypot(h[0] - e.pos[0], h[2] - e.pos[2]); I.crouch = 0;
  if (d < .35) { I.stance = 2; return } if (G.t - h.t > 16) { A.hs = null; return }
  if (!h.in && dist2(h.a, e.pos) > .8) { I.stance = 0; go(e, I, h.a, dist2(h.a, e.pos) > 2.6 ? 1 : 0, .35); return }
  h.in = 1; I.stance = 2; const a = atan2(h[0] - e.pos[0], h[2] - e.pos[2]); I.mx = sin(a); I.mz = cos(a); A.wy = a; A.wp = 0;
}
