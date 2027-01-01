/* ===== Stir: how much a body moves and makes itself heard, 0 (still and quiet) to 1 (running, screaming) =====
   Owner message 342: the Pale One sees sound; "if nothing's moving, he can't see it". This is the one place that says what counts
   as moving: walking, crawling, climbing, turning round, swinging, aiming, working with the hands, kicking in its grip; and any
   noise the body makes (53b, 87c hand every sound to stirNoise): a cough, a reload, a cry, hard breathing after a run.
   Its picture (87c-echo), its AI (paleSee), how far it snaps to somebody (snapMul) and its aiming dot (87) all ask here, on
   every page alike: everything it reads goes over the network anyway. It comes up at once and dies away in about a second
   and a half, so nobody pops in or out. */
const STIR = {m: new WeakMap(), min: .035, up: 14, down: 2.4};
/* what the body is doing this very moment */
function stirNow(e, s, dt) {
  if (e.state == 'dead' || e.kst) return (e.deadT || 0) < .7 && s.n ? .8 : 0;
  if (e.state == 'held' || e.state == 'pinned') return 1;
  const v = e.vel || [0, 0, 0], h = hypot(v[0], v[2]), low = !e.mon && (e.crouch || e.prone || e.state == 'crawl') || e.mon && e.crouch;
  let w = low ? .30 * smooth(.12, 1.1, h) : h < 3.2 ? .55 * smooth(.12, 1.7, h) : lerp(.78, 1, smooth(3.2, 5, h));
  w = max(w, .7 * smooth(.6, 4, abs(v[1])), .5 * smooth(.05, .8, e.climb || 0) * (e.mon ? 1 : 0));
  if (e.state == 'down') w = max(w, .12);
  if (s.n && dt > 0) {
    w = max(w, .34 * smooth(.45, 3.2, abs(wrapA(e.yaw - s.y)) / dt), .2 * smooth(.9, 4.5, (abs(wrapA((e.look ?? e.yaw) - s.l)) + abs((e.pitch || 0) - s.p)) / dt));
    if (!!e.aim != s.a) s.k = max(s.k, .3);
  }
  if (e.anim) w = max(w, e.anim.n == 'shot' ? 1 : .75);
  /* on a ladder the body has no speed of its own (45b): by the rungs */
  if (e.lad && s.n && dt > 0 && s.h != null) w = max(w, .5 * smooth(.1, 1.1, abs(e.lad.h - s.h) / dt));
  if (e.act) w = max(w, .3);
  if (e.use && e.use.k != 'none') w = max(w, .26);
  if (e.rl > 0) w = max(w, .3);
  if (!e.mon && e.jp > 0) w = max(w, .6);
  /* out of breath: it is heard until they have it back */
  if (!e.mon) w = max(w, .42 * smooth(48, 12, e.en ?? 100), e.tired ? .36 : 0);
  return w;
}
function stirOf(e) {
  let s = STIR.m.get(e); if (!s) STIR.m.set(e, s = {v: 0, k: 0, w: 0, n: 0, t: T0, y: 0, l: 0, p: 0, a: false});
  const dt = T0 - s.t;
  if (s.n && dt >= 0 && dt < .09) { if (dt - (s.g || 0) > .001) { const q = dt - s.g; s.g = dt; stirEase(s, q) } return s.v }
  /* (angles come over the network in hundredths: a tenth of a second between two looks keeps that from counting as turning) */
  const g = s.g || 0, far = dt < 0 || dt > .6; s.w = stirNow(e, far ? {...s, n: 0} : s, dt) || 0; s.y = e.yaw || 0; s.l = e.look ?? s.y; s.p = e.pitch || 0; s.a = !!e.aim; s.h = e.lad ? e.lad.h : null; s.t = T0; s.g = 0;
  if (!s.n || far) { s.n = 1; s.k = 0; s.v = s.w } else stirEase(s, dt - g);
  return s.v;
}
function stirEase(s, dt) {
  s.k *= exp(-1.9 * dt); const w = max(s.w, s.k);
  s.v = damp(s.v, w, w > s.v ? STIR.up : STIR.down, dt); if (s.v < STIR.min && w < STIR.min) s.v = 0;
}
/* a noise e made; r: how far such a noise carries, metres */
function stirNoise(e, r) { if (!e || !(r > 0)) return; stirOf(e); const s = STIR.m.get(e); s.k = max(s.k, clamp(r / 34, .16, 1)) }
/* does somebody who sees sound see e right now? near: touching is knowing */
const stirred = (m, e) => stirOf(e) > .06 || e.id === m.vic || dist(m.pos, e.pos) < 1.25;
/* a monster that sees sound, with that sight on, and h still and silent: h is not there for it */
const paleBlind = (m, h) => isPale(m) && m.pow > 0 && !stirred(m, h);
/* how much further off than the Beast m locks on to h (46-monster-play): only while its sight is on, and never to somebody it cannot see */
function snapMul(m, h) { const T = mtOf(m); return T.on && (m.eye || 0) > .02 && (!h || stirred(m, h)) ? lerp(1, T.on.snap, clamp(m.eye)) : 1 }
