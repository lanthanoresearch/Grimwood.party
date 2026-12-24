/* ===== Leaning wood is solid at every height of the body (owner message 156) =====
   collide() (20-world) keeps feet off the foot of a trunk. A tree that leans, bends or hangs, a dead one over the water (22c)
   or a log lying across a gully is somewhere else at chest and head height: these are the balls (chest, head) that stay out
   of the real wood there, wherever the rig has them just now, so a crouched body passes under where there is room.
   woodPush(e, p)     p, where the feet of e want to go, moved clear of the wood: {n: [x, z] out of the wood, head} or null
   woodOver(e, x, z)  would a body of its size, standing there, be in the wood? (standing up from a crouch, 40-sim)
   woodAhead(M,x,y,z) the same for a way somebody might walk (steer, 50-ai)
   woodBody(R, e, h)  the last word, in the rig itself (11-rig): the pose of this very frame leans out of the wood
   woodHold(R, ...)   what a hand holds out (a torch) is drawn in rather than put through the trunk (11-rig) */
const WOOD_OFF = .05;   // how far a trunk has to come outside the circle its foot already keeps clear before it is looked at
/* does this tree lean or bend at the height of a body, and how far? (once per tree; from .8 m up: the root flare is not a lean) */
function treeOff(t) {
  if (t.woff != null) return t.woff;
  const T = trunkOf(t), R = t.r * 1.05; let o = 0;
  for (let y = .8; y < 3.4; y += .26) { if (t.y + y > T.p[T.p.length - 1][1]) break; const k = trunkAt(T, trunkAtY(T, t.y + y)); o = max(o, hypot(k.c[0] - t.x, k.c[2] - t.z) + k.r - R) }
  return t.woff = o;
}
/* every piece of leaning wood a body at (x, z), y0 to y1, could touch: f(end, end, radius, radius). more: metres further off that
   still count */
function woodNear(x, z, y0, y1, f, more = 0) {
  treesNear(x, z, t => {
    const o = treeOff(t); if (o < WOOD_OFF || y0 > t.y + t.H) return;
    const dx = x - t.x, dz = z - t.z, R = t.r * 1.05 + o + .9 + more; if (dx * dx + dz * dz > R * R) return;
    const T = trunkOf(t);
    for (let i = 0; i < T.p.length - 1; i++) if (T.p[i + 1][1] > y0 && T.p[i][1] < y1) f(T.p[i], T.p[i + 1], T.r[i], T.r[i + 1]);
  });
  for (const N of NATS) if (N.k == 'snag' && N.st < 2 && hypot(N.x - x, N.z - z) < 3 + more) { const L = natPose(N); f(L.a, L.b, L.r, L.r * .75) }
  /* a log is stepped on or walked into by surf (20-world); up over the head it is wood like this */
  solids(x, z, 1 + more, c => { for (const l of c.clogs || c.logs) if (max(l.a[1], l.b[1]) > y0 + .9 && spSeg(l, x, z) < l.r + .9 + more) f(l.a, l.b, l.r, l.r * .75) });
}
/* the chest and the head as they are now, about the feet: [x, y, z, radius]. From the pose; a body without one stands straight */
const WOODB = {h: [[0, 1.3, 0, .17], [0, 1.62, 0, .13]], m: [[0, 1.75, 0, .36], [0, 2.25, 0, .27]]};
function woodBalls(e) {
  const D = WOODB[e.mon ? 'm' : 'h'], s = e.mon ? 1 : sizeOf(e), W = e.rig && e.rig.w;
  return D.map((b, i) => {
    const q = W && W[i ? 'hea' : 'che'], y = i ? .09 * (e.mon ? MK : s) : 0;
    /* (the creature runs with its head far out in front, low and swinging: the faster, the wider the berth) */
    if (q) { const far = e.mon ? min(.16, hypot(e.vel[0], e.vel[2]) * .022) : 0, x = q[0] - e.pos[0], z = q[2] - e.pos[2], h = q[1] + y - e.pos[1]; if (hypot(x, z) < (e.mon ? 1.6 : .75) && h > .2 && h < 3.4) return [x, h, z, b[3] * s + far] }
    return [0, b[1] * s, 0, b[3] * s];
  });
}
/* how deep the ball at q (radius rad) is in the piece a-b, and the level way out: [depth, nx, nz] or null */
function woodIn(q, rad, a, b, ra, rb) {
  const d = sub(b, a), f = clamp(dot(sub(q, a), d) / (dot(d, d) || 1e-6)), c = madd(a, d, f), v = sub(q, c), R = lerp(ra, rb, f) + rad, D = len(v);
  if (D >= R) return null;
  const h = hypot(v[0], v[2]); return [R - D, h > .02 ? v[0] / h : 0, h > .02 ? v[2] / h : 0, D > 1e-4 ? h / D : 0];
}
function woodDeep(balls, x, y, z) {
  let m = 0, y1 = 0; for (const b of balls) y1 = max(y1, b[1] + b[3]);
  woodNear(x, z, y + .5, y + y1, (a, b, ra, rb) => { for (const o of balls) { const w = woodIn([x + o[0], y + o[1], z + o[2]], o[3], a, b, ra, rb); if (w && w[0] > m) m = w[0] } });
  return m;
}
function woodPush(e, p, rad) {
  const B = woodBalls(e); let y1 = 0, hit = null; for (const b of B) y1 = max(y1, b[1] + b[3]);
  const L = []; woodNear(p[0], p[2], p[1] + .5, p[1] + y1 + .3, (...q) => L.push(q)); if (!L.length) return null;
  /* (going uphill the head comes up as well) */ const up = () => e.ground ? clamp(terrainH(p[0], p[2]) - p[1], 0, .4) : 0;
  const x0 = p[0], z0 = p[2];
  for (let k = 0; k < 4; k++) {
    let best = null, bi = 0; const y = p[1] + up();
    for (const w of L) for (let i = 0; i < B.length; i++) { const o = B[i], q = woodIn([p[0] + o[0], y + o[1], p[2] + o[2]], o[3], ...w); if (q && q[0] > .002 && (!best || q[0] > best[0])) { best = q; bi = i } }
    if (!best) break;
    let [dp, nx, nz, lv] = best;
    /* right under it: back the way it came */
    if (!nx && !nz) { const v = hypot(e.vel[0], e.vel[2]) || 1; nx = -e.vel[0] / v; nz = -e.vel[2] / v; if (!nx && !nz) nz = 1 }
    const s = min(.4, dp / max(.35, lv)); p[0] += nx * s; p[2] += nz * s;
    if (!hit) hit = {n: [nx, nz], head: bi == 1}; else if (bi == 1) hit.head = true;
  }
  if (hit) { const l = hypot(p[0] - x0, p[2] - z0); if (l > .001) hit.n = [(p[0] - x0) / l, (p[2] - z0) / l]; 
    /* pushed into something else, or still in it (a fork, a gap too narrow): no way through, unless it is a way out of where they are */
    const n = collide.n, th = collide.thin, x1 = p[0], z1 = p[2]; collide(p, rad); collide.n = n; collide.thin = th;
    const dp = woodDeep(B, p[0], p[1] + up(), p[2]); hit.stop = (dp > .02 || hypot(p[0] - x1, p[2] - z1) > .03) && dp >= woodDeep(B, ...e.pos) - .001 }
  return hit;
}
/* the pieces round a rig's head (p in the world), looked up again only when it has moved half a step, or a moment has passed (a
   dead tree gives way): nearly always there are none, and the two below cost nothing */
function woodRound(R, p, dt) {
  const C = R.wdL || (R.wdL = {x: 1e9, y: 0, z: 0, t: 0, L: []}); C.t += dt;
  if (abs(p[0] - C.x) + abs(p[2] - C.z) > .5 || abs(p[1] - C.y) > .5 || C.t > .3) { C.x = p[0]; C.y = p[1]; C.z = p[2]; C.t = 0; C.L.length = 0; woodNear(p[0], p[2], p[1] - 1.9, p[1] + 1.6, (...w) => C.L.push(w), .9) }
  return C.L;
}
/* woodPush goes by where the head was a frame ago. Then the rig works out the next pose, in which it nods, reaches forward or
   comes down out of a jump: so the finished pose is looked at once more, and the body leans away as far as the head would be in
   the wood (at once; back again over a moment). h: the head's joint in the rig's own scale. Returns the lean in that scale, or null */
function woodBody(R, e, h, dt, on) {
  const k = R.k || 1, M = e.mon, O = R.wdO || (R.wdO = [0, 0]), q = R.first ? 0 : exp(-7 * dt); O[0] *= q; O[1] *= q;
  const L = on ? woodRound(R, mul(h, k), dt) : [];
  if (L.length) {
    const rad = M ? .235 : .116 * k, x = h[0] * k, y = (h[1] + .09) * k, z = h[2] * k;
    for (let i = 0; i < 4; i++) {
      let b = null; for (const w of L) { const p = woodIn([x + O[0], y, z + O[1]], rad, ...w); if (p && p[0] > .001 && (!b || p[0] > b[0])) b = p }
      if (!b || !b[1] && !b[2]) break; const s = min(.3, b[0] / max(.4, b[3]) + .002); O[0] += b[1] * s; O[1] += b[2] * s;
    }
    const l = hypot(O[0], O[1]), m = M ? .45 : .28; if (l > m) { O[0] *= m / l; O[1] *= m / l }
  }
  return O[0] * O[0] + O[1] * O[1] > 1e-6 ? [O[0] / k, 0, O[1] / k] : null;
}
/* how far the line a-b (a rod of radius rad) goes into any of the pieces L, looked at in a few steps */
function woodCuts(a, b, rad, L) { let m = 0; for (let i = 0; i <= 5; i++) { const p = mix3(a, b, i / 5); for (const w of L) { const q = woodIn(p, rad, ...w); if (q && q[0] > m) m = q[0] } } return m }
/* A hand t holding something out along g (len to its end), from the shoulder sh; all in the rig's own scale. If the arm or the
   thing would go through leaning wood, it is held another way until there is room again: drawn in, back beside the shoulder,
   up across the chest, or low. The ways: where the hand goes from the shoulder and which way the thing points, each as
   [out to the hand's side, up, forward]. v: where the body is going (looked a moment ahead). Returns [t, g] */
const WOOD_WAYS = [[[.2, -.12, .12], [.25, .9, -.3]], [[.2, -.1, -.1], [.45, .8, -.6]], [[-.12, -.2, .2], [-.5, .8, .1]], [[-.1, -.3, .16], [-.35, .75, -.5]], [[.12, -.42, .12], [.3, -.1, -.95]], [[-.05, -.42, .2], [.1, -.35, .9]], [[-.1, -.42, .2], [-.95, .1, .1]]];
function woodHold(R, i, sh, t, g, len, sd, fw, v, dt, tele) {
  const k = R.k || 1, H = (R.wdH || (R.wdH = []))[i] || (R.wdH[i] = {o: [0, 0, 0], g: [0, 1, 0], w: 0, c: -1}), S = mul(sh, k), L = R.wdL ? R.wdL.L : [];
  if (!L.length && H.w < .004) return [t, g];
  const n = norm(g), W = a => add(add(mul(sd, a[0]), [0, a[1], 0]), mul(fw, a[2])), loc = a => [dot(a, sd), a[1], dot(a, fw)];
  /* how much of it is in the wood, held at T along N */
  const deep = (T, N, r) => { let m = 0; for (const f of [.03, .13]) { const o = mul(v, f * k), a = add(mul(T, k), o), b = madd(a, N, len * k); m = max(m, woodCuts(mix3(add(S, o), a, .3), a, .05 + r, L), woodCuts(a, b, .07 + r, L)) } return m };
  let c = -1;
  if (L.length) {
    const j = H.c, way = q => [add(sh, W(WOOD_WAYS[q][0])), norm(W(WOOD_WAYS[q][1]))];
    /* the way it is held now is kept while it does; back to the usual one only with a little room to spare */
    if (deep(t, n, j < 0 ? 0 : .05) > 0) { let b = 9; for (let q = -1; q < WOOD_WAYS.length; q++) { const u = q < 0 ? j : q; if (u < 0) continue; const d = deep(...way(u), 0); if (d < b - .005) { b = d; c = u } if (!d) break } }
  }
  H.c = c;
  const to = c < 0 ? [0, 0, 0] : loc(sub(add(sh, W(WOOD_WAYS[c][0])), t)), q = tele ? 1 : 1 - exp(-(c < 0 ? 5 : 17) * dt);
  H.o = mix3(H.o, to, q); H.w = lerp(H.w, c < 0 ? 0 : 1, q); if (c >= 0) H.g = H.w < .05 ? WOOD_WAYS[c][1] : mix3(H.g, WOOD_WAYS[c][1], q);
  return H.w > .004 ? [add(t, W(H.o)), norm(mix3(n, norm(W(H.g)), H.w))] : [t, g];
}
const woodStand = M => WOODB[M ? 'm' : 'h'];
function woodOver(e) { const s = sizeOf(e); return woodDeep(woodStand(e.mon).map(b => e.mon ? b : [0, b[1] * s, 0, b[3] * s]), ...e.pos) > .02 }
const woodAhead = (M, x, y, z) => woodDeep(woodStand(M).map(b => [0, b[1], 0, b[3] + (M ? .25 : .2)]), x, y, z) > 0;
/* a person meets it with the head: at a walk it stops them and the head goes back (11-rig: bms 2); at a run it puts them on
   their back, as a branch does, and hurts by how fast it was. e.wdk is kept for the host's step (40-sim), which decides falls */
function woodMeet(e, w) {
  const n = w.n, vn = -(e.vel[0] * n[0] + e.vel[2] * n[1]); if (vn <= 0) return;
  e.vel[0] += n[0] * vn; e.vel[2] += n[1] * vn;
  if (!w.head) { if (vn > .9 && !(e.bmp > 0)) { e.bmp = 1; e.bms = e.vel[0] * n[1] - e.vel[2] * n[0] > 0 ? 1 : -1; emit('snd', {n: 'bump', p: e.pos, v: clamp(vn / 5, .4, 1), id: e.id}) } if (vn < 3.4) return }
  else if (vn > .5 && !(e.bmp > .2)) { e.bmp = min(1, .55 + vn * .15); e.bms = 2; const k = vn < 3 ? .3 : 1; e.vel[0] *= k; e.vel[2] *= k; emit('snd', {n: 'bump', p: add(e.pos, [0, 1.6 * sizeOf(e), 0]), v: clamp(vn / 5, .35, 1), id: e.id}) }
  if (vn > 3) e.wdk = {n, vn, t: G.t};
}
/* the host's side of it: down they go */
function woodFall(e) {
  const w = e.wdk; e.wdk = null; if (!w || e.state != 'ok' || e.lmb > G.t || G.t - w.t > .1) return;
  e.lmb = G.t + 1; const v = w.vn; e.life -= 3 + 2.5 * (v - 3); e.lastHow = 'limb'; e.hurtT = G.t; e.dz = max(e.dz, .45 + .12 * (v - 3) + .6 * injuryOf(e));
  e.vel[0] *= .35; e.vel[2] *= .35; const k = [w.n[0] * (1.2 + v * .25), .2, w.n[1] * (1.2 + v * .25)];
  emit('snd', {n: 'knock', p: add(e.pos, [0, 1.6 * sizeOf(e), 0])}); emit('snd', {n: 'hurt', p: e.pos, id: e.id});
  fall(e, 'limb'); e.fallK = k;
}
