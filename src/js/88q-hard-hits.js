/* ===== Hard hits (owner message 279): what the host says of a blow, and what is seen, heard and felt of it =====
   How it looks is 11d-blows. How much it hurts and how far it reaches is as it was (40-sim melee, WPN). Here: what the blow
   is meant for while it is drawn back (e.anim.q), what it met (e.anim.hw), and the event 'struck' at that very moment:
   {id: who, by, a: the way it drives them, h: 0 the legs, 1 the trunk, 2 the head, n: how hard, p: where, d: the way the blood
   goes, k: with what}. Something solid in the way instead of somebody: 'clank' {id: who struck, p, m: what of, n}. */

/* what goes in draws blood; what is heavy does when it lands on a head, hard */
const drawsBlood = (k, n, h) => !!EDGED[k] || !!BONEBR[k] && h == 2 && n > .5;
/* where on somebody a blow of this thing lands: under the dot when that is on them, else where one strikes with it */
function blowSpot(e, H, k) {
  const P = H.rig && H.rig.w, y0 = H.pos[1], lie = !H.mon && (H.state != 'ok' || H.prone); if (!P || !P.hea) return {p: add(H.pos, [0, H.mon ? 1.8 : 1.2, 0]), h: 1, r: H.mon ? .4 : .13};
  const s = blowOf(k).s, up = add(P.hea, [0, H.mon ? 0 : .07, 0]), L = [[up, 2, H.mon ? .28 : .10], [mix3(P.nec, P.che, .5), 1, H.mon ? .42 : .15], [mix3(P.che, P.pel, .45), 1, H.mon ? .42 : .14], [mix3(P.knL, P.hiL, .4), 0, .12]];
  let b = null; if (e.at) { let bd = .42 * (H.mon ? 1.6 : 1); const o = add(e.pos, [0, eyeY(e), 0]), d = norm(sub(e.at, o)); for (const q of L) { const [g] = raySeg(o, d, q[0], q[0]); if (g < bd) { bd = g; b = q } } }
  /* (standing before the creature its head is out of reach of most) */
  if (!b) b = lie ? L[1] : s == 'stab' || s == 'pole' ? L[2] : s == 'butt' ? L[1] : up[1] - e.pos[1] < 2.05 * sizeOf(e) ? L[0] : L[1];
  return {p: b[0], h: b[1], r: b[2], y0};
}
/* what is solid in front of a blow with nobody in reach: how far, and what it is made of */
function blowSolid(e, k, R) {
  const o = add(e.pos, [0, e.state == 'crawl' || e.prone ? .4 : 1.35 * sizeOf(e) * (e.crouch ? .72 : 1), 0]), y = aimYaw(e), p = clamp(e.pitch || 0, -1.1, .5), d = e.at && dist(e.at, o) > .6 ? norm(sub(e.at, o)) : [sin(y) * cos(p), sin(p), cos(y) * cos(p)];
  const T = min(R, (.72 + blowOf(k).l * .95) * reachOf(e)), w = typeof wallHit == 'function' ? wallHit(o, madd(o, d, T)) : null; let t = solidRay(o, d, T), m = 'w';
  if (t != null) { const q = madd(o, d, t + .04); if (carsNear(q, 4) && inCar(q)) m = 'm'; else if (q[1] < terrainH(q[0], q[2]) + .05) m = 'e'; else if (rayTrunks(o, d, t + .1) == null) { let P = null, bd = 9; for (const x of propsAt(q[0], q[2])) { const g = hypot(x.x - q[0], x.z - q[2]) - PT[x.k].r; if (g < bd) { bd = g; P = x } } m = P ? BREAKS[P.k] ? BREAKS[P.k][1] : /rock|stone|well|grave|boulder/.test(P.k) ? 's' : /car|silo|tank|lamp|barrel/.test(P.k) ? 'm' : 'w' : 's' } }
  if (w && typeof w.t == 'number' && w.t * T < (t ?? 9)) { t = w.t * T; m = 'w' } else if (w && t == null) { let a = 0, b = T; for (let i = 0; i < 6; i++) { const c = (a + b) / 2; wallHit(o, madd(o, d, c)) ? b = c : a = c } t = b; m = 'w' }
  return t == null ? null : {p: madd(o, d, t), t, m};
}
/* host, each step of a blow until it lands: what it is meant for, and the air it cuts just before */
function blowAim(e) {
  const a = e.anim; if (!a || a.n != 'stab' || a.hit) return; const k = e.tool ? e.tool.k : e.lt ? e.lt.k : 'none', W = WPN[k] || WPN.none, T = hitAt(a), B = blowOf(k);
  if (!a.wh && a.t > T - .13) { a.wh = 1; emit('snd', {n: 'whoosh', p: e.pos, v: a.jab ? .25 : .35 + .5 * B.w}) }
  const f = dirOf(aimYaw(e)), H = meleePick(e, a.jab ? {...W, r: W.r * .7} : W) || bodyPick(e, W); let p = null, r = 0;
  if (H) { const s = blowSpot(e, H, k); p = s.p; r = s.r } else { const s = blowSolid(e, k, W.r * reachOf(e)); if (s) p = s.p }
  if (p) a.q = [r2(max(.1, (p[0] - e.pos[0]) * f[0] + (p[2] - e.pos[2]) * f[2] - r)), r2(p[1] - e.pos[1])]; else delete a.q;
}
/* host, the moment it lands on somebody (40-sim melee, before it hurts: a body that falls falls the way it was struck) */
function blowLands(e, H, k, dmg) {
  const a = e.anim, B = blowOf(k), s = blowSpot(e, H, k), y = aimYaw(e), i = a ? a.w ?? 1 : 1, th = B.s == 'stab' || B.s == 'pole' || B.s == 'butt';
  const n = r2(clamp((H.mon ? .20 + dmg / 60 : .42 + dmg / 70), .15, 1.15) * (a && a.jab ? .5 : 1)), side = (i ? 1 : -1) * (th ? .12 : a && a.v ? 1.0 : B.s == 'fist' ? .2 : .6), wy = y + side;
  if (a) a.hw = 1; emit('struck', {id: H.id, by: e.id, a: r2(wy), h: s.h, n, p: v2(madd(s.p, dirOf(y), -s.r)), d: v2([sin(wy) * .8 - sin(y) * .5, .25, cos(wy) * .8 - cos(y) * .5]), k}); return {n, h: s.h, a: wy};
}
/* host: nobody was there. A tree, a wall, a car, a rock, the ground stops it all the same */
function blowClank(e) {
  const a = e.anim; if (!a || a.hw || a.jab) return; a.hw = 0; const k = e.tool ? e.tool.k : e.lt ? e.lt.k : 'none', W = WPN[k] || WPN.none, s = blowSolid(e, k, W.r * reachOf(e)); if (!s) return;
  const bite = EDGED[k] && (s.m == 'w' || s.m == 'e' || s.m == 'h'); a.hw = bite ? 3 : 2; emit('clank', {id: e.id, p: v2(s.p), m: s.m, n: r2(.35 + .65 * blowOf(k).w), k});
}
{ const f = melee; melee = e => { const a = e.anim; f(e); if (a && a === e.anim) fenced('blow on something solid', blowClank, e) } }

/* every page: seen, heard and felt at that moment */
const BLK = {t: -9, x: 0, y: 0, n: 0};
function blowKick(n, x, y) { BLK.t = T0; BLK.n = n; BLK.x = x; BLK.y = y }
function blowFx(ev) {
  const m = G.me, H = G.ents.find(x => x.id == ev.id), B = blowOf(ev.k);
  if (ev.type == 'clank') {
    const M = ev.m, metal = /^(bar|axe|machete|knife|shotgun|revolver|fork|lmg|flash)$/.test(ev.k), bare = ev.k == 'none' || ev.k == 'tq';
    sfx(bare ? 'thud' : M == 'm' ? 'clang' : M == 'e' ? 'thud' : M == 's' ? metal ? 'clang' : 'knock' : M == 'h' ? 'rustle' : 'knock', ev.p, (bare ? .4 : .55) + .5 * ev.n);
    if (M == 'e') dustFx(ev.p, .3, .15 * ev.n); else if (!bare) for (let i = 0; i < 3 + 5 * ev.n; i++) part({p: [...ev.p], v: [(random() - .5) * 2, .4 + random() * 1.4, (random() - .5) * 2], g: 9.8, life: .6, s: .006 + .008 * random(), t: 4, c: M == 'm' && metal ? [.9, .55, .2, .9] : [.05, .036, .022, .95]});
    if (m && m.id == ev.id) { blowKick(.35 + .5 * ev.n, 0, .6); rumble(min(1, .4 + .5 * ev.n), 90) }
    return;
  }
  if (!H) return; H.hx = {a: ev.a, h: ev.h, n: ev.n * (H.mon ? .6 : 1), t: 0};
  if (!H.mon && drawsBlood(ev.k, ev.n, ev.h)) bloodFx(ev.p, .25 + .55 * ev.n, ev.d);
  /* a hard, dry crack on top of the thud when something hard lands hard */
  if (!EDGED[ev.k] && B.w > .3 && ev.n > .3) sfx('knock', ev.p, .22 + .25 * ev.n);
  if (m && m.id == ev.by) { const s = wrapA(ev.a - m.yaw); blowKick(.3 + .6 * ev.n, clamp(s, -1, 1), .5); rumble(min(1, .35 + .5 * ev.n), 80 + 80 * ev.n) }
  if (m && m.id == ev.id && !m.mon) { const s = wrapA(ev.a - m.yaw); blowKick(.8 + 1.1 * ev.n, sin(s) * 1.3, -.9 * cos(s)); FX.shake = max(FX.shake, .18 + .3 * ev.n); rumble(min(1, .5 + .5 * ev.n), 200) }
}
{ const f = fxHook; fxHook = e => { if (e.type == 'struck' || e.type == 'clank') fenced('a blow', blowFx, e); else f(e) } }
/* the view: a short knock the way the blow goes, stopped with it, then let go. As much as Camera shake says; none with Less
   motion, none of it lasts (own eyes; from behind much less). -> the way you look, and the tilt */
function blowView(D) {
  const t = T0 - BLK.t; if (!(t >= 0 && t < .34) || !S.shake || S.calm) return [D, 0];
  const k = BLK.n * S.shake * (S.fp ? 1 : .35) * easeOut((t + .012) / .035) * (1 - smooth(.045, .32, t)) * (1 + .18 * sin(t * 90) * exp(-t * 14)), R = norm(cross(D, [0, 1, 0]));
  /* (R points right, the way of a blow counts to the left) */
  return [norm(add(madd(D, R, -BLK.x * .026 * k), [0, -BLK.y * .030 * k, 0])), -BLK.x * .020 * k];
}
