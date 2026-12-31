/* ===== The Shrike: its wings (39b-monsters kind 3, docs/work/shrike.md) =====
   wingOf(m) is what it is doing, the same on every page: these rules write it, its body, its voice and its view read it.
     air    1 while its wings carry it (taking off, hovering, going anywhere, falling on somebody); 0 on foot, and in a plain leap
     k      0 its wings folded, 1 wide open: goes to air in the time MTYPES fly.off or fly.land says
     dive   1 while it falls on somebody (air is 1 too); from: how high over the ground it began, metres; at: whom, their number, or null
     stun   1 while it lies there helpless after a miss (the host has how much longer: left)
     hit    1 from being struck out of the air until it is on the ground
     perch  0, or what it sits on: 1 a tree top, 2 a roof, 3 a post
     t      seconds since any of these changed
     b, n, hard   its beat: b 0 to 1 through one beat (the wings start down at 0, are lowest at .5), n how many so far, hard how hard it
            works, 0 (gliding, folded) to 1. A beat's sound and the push on its body belong to n going up
   How fast it goes and climbs is m.vel, where it looks m.look and m.pitch, whom it carries m.vic while m.state is 'hold', as for
   every kind. */
const wing0 = () => ({air: 0, k: 0, dive: 0, from: 0, at: null, stun: 0, left: 0, hit: 0, perch: 0, t: 9, b: 0, n: 0, hard: 0});
const wingOf = m => m.wing || (m.wing = wing0());
/* change any of them: shrikeSet(m, {air: 1}) */
function shrikeSet(m, o) { const w = wingOf(m); for (const k in o) if (w[k] !== o[k]) { w[k] = o[k]; if (k != 'left') w.t = 0 } return w }
/* its clocks: the same on the host and on every page between its words */
function wingStep(m, dt) {
  const w = wingOf(m), F = MTYPES[3].fly, up = m.vel[1], go = hypot(m.vel[0], m.vel[2]); w.t += dt;
  w.k = w.air ? min(1, w.k + dt / F.off) : max(0, w.k - dt / F.land);
  const want = !w.air || w.dive ? 0 : w.k < 1 ? 1 : clamp(.6 + .4 * clamp(up / F.up, -1, 1) - .3 * smooth(F.walk, F.run, go));
  w.hard = damp(w.hard, want, 6, dt);
  /* a beat that has begun is finished; gliding, it holds them out */
  if (w.hard > .12 || w.b > 0) { const b = w.b + dt * (1.5 + 1.5 * w.hard); if (b >= 1) { w.b = w.hard > .12 ? b - 1 : 0; w.n += w.hard > .12 ? 1 : 0 } else { if (!w.b) w.n++; w.b = b } }
}

/* ---------- its step (host) ----------
   Until it can fly it goes on foot as any of them does; the button does nothing, and it has no other sight */
{ const f = monsterStep; monsterStep = (m, I, dt) => { if (!isShrike(m)) return f(m, I, dt); f(m, {...I, q: 0}, dt); m.pow = 0; wingStep(m, dt) } }

/* ---------- over the network ----------
   wg: one small number (1 air, 2 dive, 4 stunned, 8 struck, 16 and 32 what it sits on), or while it falls on somebody [that, from, at];
   nothing at all while it is on foot. Sent only when it changes; the clocks run on every page by themselves */
const wingBits = w => (w.air ? 1 : 0) | (w.dive ? 2 : 0) | (w.stun ? 4 : 0) | (w.hit ? 8 : 0) | (w.perch & 3) << 4;
{ const f = packEnt; packEnt = e => { const o = f(e); if (isShrike(e)) { const w = wingOf(e), b = wingBits(w); if (b) o.wg = w.dive ? [b, round(w.from), w.at ?? -1] : b } return o } }
{ const f = unpack; unpack = (o, full) => { f(o, full); const e = G.ents.find(x => x.id == o.i); if (!isShrike(e)) return;
  const g = o.wg, A = Array.isArray(g), b = (A ? g[0] : g) | 0;
  const w = shrikeSet(e, {air: b & 1, dive: b >> 1 & 1, stun: b >> 2 & 1, hit: b >> 3 & 1, perch: b >> 4 & 3, from: A ? +g[1] || 0 : 0, at: A && g[2] >= 0 ? g[2] : null}); if (full) { w.k = w.air; w.t = 9 } } }
/* on every page but the host's, between two words from it */
{ const f = nsFrame; nsFrame = (dt, I) => { f(dt, I); if (!G.host) for (const e of G.ents) if (isShrike(e)) wingStep(e, dt) } }
