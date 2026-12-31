/* ===== Up onto a car (owner message 305: "you should be able to climb up on top of cars ... Same thing for the monster") =====
   Jump before a car, a pickup, a tractor, a wagon or a car on its roof: hands on the edge, one foot up, then the other (e.ov with k 3, beside the
   fence's 0, 1 and 2 in 88l-over). From the hood on to the roof the same way. Up there one walks, crouches, lies, shoots and falls off as on
   any ground: the tops were always solid (20-world surf). The spot is only offered where a person has room to stand.
   The creature: a short leap at a car lands on it (the roof gives way: 88i). From the ground its claws and hands reach whoever stands up there. */
const CARUP = {car: 1, carFlip: 1, pickup: 1, tractor: 1, wagon: 1}, CARUP_H = [.42, 1.66];
/* is this spot over one of them: [car, side, along] or null */
function carOver(x, z) {
  const s = structAt(x, z); if (s && s.t == 'wreck') { const [u, w] = toLoc(s, x, z); if (abs(u) < 1.02 && abs(w) < 2.4) return [s, u, w] }
  for (const P of propsAt(x, z)) if (CARUP[P.k] && !(PROPS.broke && PROPS.broke.has(P.id))) { const [u, w] = pL(P, x, z); if (abs(u) < 1.15 && abs(w) < 2.9) return [P, u, w] }
  return null;
}
const carStep = (x, z, y) => surf(x, z, y);
/* the way up straight ahead (dx, dz): {r: the edge the hands take, b: where one comes to stand, n} or null. big: for the creature */
function carUp(e, dx, dz, far = 1.35, big = 0) {
  const y0 = e.pos[1], hi = big ? 2.6 : CARUP_H[1], wide = big ? .3 : .17; let near = 0;
  for (let s = .2; s <= far + .01; s += .1) if (carOver(e.pos[0] + dx * s, e.pos[2] + dz * s)) { near = 1; break } if (!near) return null;
  for (let s = .45; s <= far + .01; s += .1) {
    const x = e.pos[0] + dx * s, z = e.pos[2] + dz * s, C = carOver(x, z); if (!C) continue; const Y = carStep(x, z, y0 + hi + .2), h = Y - y0; if (h < CARUP_H[0] || h > hi) continue;
    /* room for both feet, and nothing in the way of the body up there */
    if ([[wide, 0], [-wide, 0], [0, wide], [0, -wide]].some(([a, b]) => abs(carStep(x + dx * a - dz * b, z + dz * a + dx * b, Y + .3) - Y) > .16)) continue;
    const q = [x, Y + .02, z]; collide(q, big ? .5 : .28); if (hypot(q[0] - x, q[2] - z) > .1) continue; if (wallCut([e.pos[0], y0 + 1.3, e.pos[2]], [x, Y + 1.2, z])) continue;
    /* back from there to the edge of it */
    let g = s; while (g > .1 && abs(carStep(e.pos[0] + dx * (g - .04), e.pos[2] + dz * (g - .04), Y + .3) - Y) < .14) g -= .04; if (g < .16 && !big) return null;
    return {up: 1, d: g, sd: 1, u0: 0, P: {id: -1}, c: C[0], r: [e.pos[0] + dx * g, Y, e.pos[2] + dz * g], b: [x, Y, z], n: [dx, 0, dz]};
  }
  return big ? null : carOut(e, dx, dz);
}
/* out of the bed of a pickup or down off a tractor's seat: over a side too thin to stand on, and down behind it */
function carOut(e, dx, dz) {
  const y0 = e.pos[1], at = s => [e.pos[0] + dx * s, e.pos[2] + dz * s]; let Y = -1e9, g = 0;
  for (let s = .15; s <= 1.75; s += .1) {
    const [x, z] = at(s), y = carStep(x, z, y0 + CARUP_H[1] + .2), q = [x, y + .02, z]; if (y > Y + .02) { Y = y; g = s }
    collide(q, .26); if (Y - y0 < .3 || Y - y0 > CARUP_H[1] || y > Y - .3 || carOver(x, z) || abs(terrainH(x, z) - y) > .1 || y0 - y > 2 || hypot(q[0] - x, q[2] - z) > .06) continue;
    if (waterAt(x, z) != null || wallCut([e.pos[0], y0 + 1.3, e.pos[2]], [x, y + 1.3, z])) return null; const [rx, rz] = at(g);
    return {up: 1, out: 1, d: g, sd: 1, u0: 0, P: {id: -1}, c: (carOver(rx, rz) || carOver(e.pos[0], e.pos[2]) || [])[0], r: [rx, Y, rz], b: [x, y, z], n: [dx, 0, dz]};
  }
  return null;
}
/* somebody who could climb just now (as 88l overFor asks it) */
const carUpOk = e => !(e.mon || e.ov || e.state != 'ok' || !e.ground || e.prone || e.seat || e.wsw || e.inT || e.und || (e.wd || 0) > .7 || legs(e) < 2 || !arms(e));
{ const f = overNow; overNow = (e, wx, wz) => {
    const N = f(e, wx, wz); if (N || !carUpOk(e)) return N; const wl = hypot(wx, wz), d = wl > .1 ? [wx / wl, wz / wl] : [sin(e.look), cos(e.look)], o = carUp(e, d[0], d[1], 1.35 + .04 * hypot(e.vel[0], e.vel[2])); return o && [o, 0] } }
{ const f = overStart; overStart = (e, o, k) => {
    if (!o.up) return f(e, o, k); cancelAct(e); const h = max(.4, o.r[1] - e.pos[1]), T = (.75 + .55 * h) * (arms(e) < 2 ? 1.5 : 1) * (TWOH(e) ? 1.2 : 1) * (e.tired ? 1.25 : 1) * (e.amr ? 1.25 : 1) / clamp(strOf(e), .75, 1.4);
    e.en = max(0, e.en - 4 - 3 * h); emit('snd', {n: 'cloth', p: e.pos, id: e.id}); e.crouch = false; e.jp = 0;
    e.ov = {k: 3, t: 0, T, q: 0, i: -1, sd: 1, u: 0, P: o.P, c: o.c, g: carG(o.c), r: o.r, n: o.n, a: [...e.pos], b: o.b, v: 0} } }
{ const f = overStep; overStep = (e, dt) => {
    const o = e.ov; if (!o || o.k != 3) return f(e, dt); if (e.state != 'ok') { e.ov = null; return false }
    o.t += dt; const q = o.q = min(1, o.t / o.T), {a, b, r, n} = o;
    /* struck on the way up, or the car comes apart under the hands: back down on this side */
    if (q < .9 && (e.fl > .9 || o.c && carG(o.c) != o.g)) {
      const s = q < .55 ? -.5 : null, x = s == null ? b[0] : r[0] + n[0] * s, z = s == null ? b[2] : r[2] + n[2] * s; e.pos = [x, surf(x, z, s == null ? b[1] + .3 : a[1] + .4), z]; e.ov = null; e.vel = [-n[0] * 1.2, 0, -n[2] * 1.2]; e.life -= 2; e.hurtT = G.t; if (e.life <= 0) { killH(e, 'fell', 1); return true }
      fall(e, 'trip'); e.fallK = [-n[0] * .8, .1, -n[2] * .8]; emit('snd', {n: 'land', p: e.pos, v: .8}); return true }
    const at = s => [r[0] + n[0] * s, r[2] + n[2] * s], A = at(-.30), M = at(.02), L = q < .22 ? [[a[0], a[2]], A, smooth(0, .22, q)] : q < .66 ? [A, M, smooth(.3, .66, q)] : [M, [b[0], b[2]], smooth(.62, 1, q)];
    e.pos = [lerp(L[0][0], L[1][0], L[2]), q < .7 ? lerp(a[1], r[1], smooth(.24, .7, q)) : lerp(r[1], b[1], smooth(.72, .98, q)), lerp(L[0][1], L[1][1], L[2])]; e.vel = [0, 0, 0]; e.wv = [0, 0]; e.ground = true; e.yaw = dampA(e.yaw, atan2(n[0], n[2]), 9, dt);
    if (q > .42 && !o.s) { o.s = 1; emit('snd', {n: 'thud', p: r, v: .35}) }
    if (q >= 1) { e.pos = [b[0], surf(b[0], b[2], b[1] + .3), b[2]]; e.ov = null; e.land = max(e.land || 0, .2); emit('snd', {n: 'thud', p: e.pos, id: e.id, v: .5}) }
    return true } }
/* over the wire: the edge, the way and the height it goes to are sent with it (-1 where a fence has its number: a page from before knows none) */
const packCarUp = e => [3, r2(e.ov.q), -1, ...v2(e.ov.r), r2(atan2(e.ov.n[0], e.ov.n[2])), 0];
{ const f = unpackOver; unpackOver = (e, w) => { if (!w || w[0] != 3 || w[2] !== -1) return f(e, w); if (w.length < 7 || !w.every(Number.isFinite)) return; e.ov = {k: 3, q: w[1], i: -1, sd: 1, u: 0, P: {id: -1}, r: [w[3], w[4], w[5]], n: [sin(w[6]), 0, cos(w[6])]} } }
/* the prompt, where there is nothing else to do */
{ const f = interact; interact = e => { const r = f(e); if (r || !e || e.mon || e.of || e.ai || !jOk(e, 'over') || !carUpOk(e)) return r; const o = carUp(e, sin(e.look), cos(e.look), 1.05); return o ? {a: 'over', o, t: 0, s: o.out ? 'Climb over' : 'Climb up'} : r } }
/* the creature: a short leap with a car right before it comes down on the car, not against its side */
{ const f = monLunge; monLunge = (m, dt) => {
    if (m.leapT === 2 && !m.ground && m.noLatch === .25 && !m.hopT) {
      const v = hypot(m.vel[0], m.vel[2]); if (v > .5 && v < 12.5) { const d = [m.vel[0] / v, m.vel[2] / v], o = carUp({pos: m.pos}, d[0], d[1], 3.4, 1);
        if (o) { const T = .58, dy = o.b[1] - m.pos[1] + .06; m.vel = [(o.b[0] - m.pos[0]) / T, (dy + 10 * T * T) / T, (o.b[2] - m.pos[2]) / T]; m.wv = [m.vel[0], m.vel[2]] } } }
    m.hopT = m.leapT === 2 ? 1 : 0; return f(m, dt) } }
