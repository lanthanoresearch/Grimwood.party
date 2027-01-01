/* ===== Stir: how much noise a body makes, 0 (still and quiet) to 1 (running, screaming) =====
   Owner messages 342 and 440: the Pale One sees people only by the noise they make, or when it clicks. This is the one place that says what
   is heard: walking, crawling, climbing, swinging, working with the hands, kicking in its grip (a person who only looks round or aims is quiet); and any
   other noise the body makes (53b, 87c hand every sound to stirNoise): a cough, a reload, a cry, hard breathing after a run.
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
  if (e.mon && s.n && dt > 0) {/* (a monster that turns shifts its weight; a person who looks about or aims is not heard: 440) */
    w = max(w, .34 * smooth(.45, 3.2, abs(wrapA(e.yaw - s.y)) / dt), .2 * smooth(.9, 4.5, (abs(wrapA((e.look ?? e.yaw) - s.l)) + abs((e.pitch || 0) - s.p)) / dt));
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
  let s = STIR.m.get(e); if (!s) STIR.m.set(e, s = {v: 0, k: 0, w: 0, n: 0, t: T0, y: 0, l: 0, p: 0});
  const dt = T0 - s.t;
  if (s.n && dt >= 0 && dt < .09) { if (dt - (s.g || 0) > .001) { const q = dt - s.g; s.g = dt; stirEase(s, q) } return s.v }
  /* (angles come over the network in hundredths: a tenth of a second between two looks keeps that from counting as turning) */
  const g = s.g || 0, far = dt < 0 || dt > .6; s.w = stirNow(e, far ? {...s, n: 0} : s, dt) || 0; s.y = e.yaw || 0; s.l = e.look ?? s.y; s.p = e.pitch || 0; s.h = e.lad ? e.lad.h : null; s.t = T0; s.g = 0;
  if (!s.n || far) { s.n = 1; s.k = 0; s.v = s.w } else stirEase(s, dt - g);
  return s.v;
}
function stirEase(s, dt) {
  s.k *= exp(-1.9 * dt); const w = max(s.w, s.k);
  s.v = damp(s.v, w, w > s.v ? STIR.up : STIR.down, dt); if (s.v < STIR.min && w < STIR.min) s.v = 0;
}
/* a noise e made; r: how far such a noise carries, metres */
function stirNoise(e, r) { if (!e || !(r > 0)) return; stirOf(e); const s = STIR.m.get(e); s.k = max(s.k, clamp(r / 34, .16, 1)) }
/* ---------- what a click shows (owner message 440) ----------
   The wave of a click at will goes out from the Pale One, and comes back from everybody it meets in plain view, also from who stands still and
   holds their breath, and from who lies dead: an outline that is there at once and fades within about a second, a little later for each more
   click in a row. Behind a trunk, a wall or a hill nobody is met. The quiet clicks an AI one makes by itself show it only the woods.
   sp: metres a second; hold, row, out: seconds it stands, longer by row for each click in a row, and fades */
const PING = {sp: 30, hold: .45, row: .11, out: .7, m: new WeakMap()};
function pingAdd(m, p, n) { let L = PING.m.get(m); if (!L) PING.m.set(m, L = []); L.push({p: [...p], t: T0, R: clickR(n), h: PING.hold + PING.row * n, on: new Map()}); if (L.length > 7) L.shift() }
/* how clearly m has just been shown e by a click, 0 to 1. pos: where it is, when it is not a body of ours (an animal); wait: the picture's wave sets out a little later */
function pinged(m, e, pos, wait = 0) {
  const L = PING.m.get(m); if (!L) return 0; let b = 0; const q = pos || e.pos;
  for (let i = L.length - 1; i >= 0; i--) {
    const c = L[i], a0 = T0 - c.t; if (a0 > 4 || a0 < 0) { L.splice(i, 1); continue }
    const d = dist(c.p, q); if (d > c.R) continue; const a = a0 - (wait ? c.w || 0 : 0) - d / PING.sp; if (a <= 0) continue;
    const v = smooth(0, .05, a) * (1 - smooth(c.h, c.h + PING.out, a)) * smooth(c.R, c.R * .7, d); if (v <= b) continue;
    let o = c.on.get(e); if (o === undefined) c.on.set(e, o = pingMeets(c.p, q, pos ? .5 : e.state == 'dead' || e.prone || e.state == 'down' || e.state == 'crawl' ? .3 : e.crouch ? .7 : 1.1)); if (o) b = v;
  }
  return b;
}
function pingMeets(p, q, h) { const a = add(p, [0, 2, 0]), b = add(q, [0, h, 0]); return los(a, b) && !wallCut(a, b) && !covered(a, b) }   // (covered: cloth of a tent, boards of a bed)
/* does somebody who sees sound see e right now? near: touching is knowing */
const stirred = (m, e) => stirOf(e) > .06 || pinged(m, e) > .15 || e.id === m.vic || dist(m.pos, e.pos) < 1.25;
/* a monster that sees sound, with that sight on, and h still and silent: h is not there for it */
const paleBlind = (m, h) => isPale(m) && m.pow > 0 && !stirred(m, h);
/* how much further off than the Beast m locks on to h (46-monster-play): only while its sight is on, and never to somebody it cannot see */
function snapMul(m, h) { const T = mtOf(m); return T.on && (m.eye || 0) > .02 && (!h || stirred(m, h)) ? lerp(1, T.on.snap, clamp(m.eye)) : 1 }
