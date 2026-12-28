/* ===== On a bridge, on a log: what happens there =====
   The bridges themselves are in 22b-spans. Here, on the page that runs the night (the host):
     deck     rotten boards crack and then go, a leg goes through, a rail breaks under someone thrown against it
     weight   an old bridge under the creature, or one it beats on, groans, cracks and a second later comes down
     balance  a log (or a bare beam) is walked like a log: e.wb, a wobble that grows with speed, turning, wet bark,
              wounds and a tired body, seen in the arms and the lean before it is too much; slow or crouched it settles;
              astride (lying down on a log) nothing can throw you
   and on every page: how the deck gives, sways and sounds, and the pieces that fall and float away.
   Changes to a bridge are events {type:'span'} (docs/PROTOCOL.md); what has changed so far goes to whoever joins
   (spansPack, 70-net fullState). The functions it changes are wrapped at the end of the file. */

const LOGB = { K: 6, C: 1.9, stand: .1, walk: .46, run: 1.3, crouch: .16, vw: .82, vr: .74, ast: .55, hop: .2, hopV: .18 };   /* the wobble: spring, damping, how hard it is stirred; speeds */
/* how wet the wood is tonight, 0 to 1: the weather's own number (31b), the one that also darkens the bark and fills the puddles */
const wetNow = () => WXN.now.wet || 0;

/* ---------- the log someone is on ----------
   {ax, az: along it, off: how far right of its middle line, r, top, h: how far down it is beside it, L, t} or null */
function logUnder(e) {
  const x = e.pos[0], z = e.pos[2]; let b = null;
  if (e.kind != 'wood' && e.kind != 'bark') return null;
  solids(x, z, 4, c => { for (const l of c.clogs || c.logs) {
    const dx = l.b[0] - l.a[0], dz = l.b[2] - l.a[2], t = ((x - l.a[0]) * dx + (z - l.a[2]) * dz) / (l.l * l.l); if (t < 0 || t > 1) continue;
    const off = ((x - l.a[0]) * dz - (z - l.a[2]) * dx) / l.l, R = l.r * (1 - .25 * t); if (abs(off) > R) continue;
    const top = lerp(l.a[1], l.b[1], t) + sqrt(max(0, R * R - off * off)); if (abs(top - e.pos[1]) > .35 || b && b.top > top) continue;
    b = { ax: dx / l.l, az: dz / l.l, off, r: R, top, t, L: l.l, l };
  } });
  if (!b) { spanSurf(x, z, e.pos[1] + .3, -1e9); const S = spanSurf.S; if (S && spanSurf.kind == 'wood') { const [u] = pL(S, x, z); b = { ax: S.s, az: S.c, off: u - (u < 0 ? -SP_BEAM : SP_BEAM), r: .12, top: e.pos[1], t: .5, L: 2 * S.hl, S } } }
  if (!b) return null;
  /* how far down beside it: what a slip costs */
  const s = b.r + .35, g = q => { const X = x + b.az * q, Z = z - b.ax * q, w = waterAt(X, Z), h = terrainH(X, Z); return max(h, w ?? -1e9) }; b.h = e.pos[1] - max(g(s), g(-s));
  return b;
}
/* how much harder this body, on this log, tonight, is to keep up there */
function logHard(e, b) {
  const wet = wetNow() * .45 + (b.l && b.l.river ? .1 : 0) + (b.l && b.l.wet || 0) * .4;
  return (1 + wet) * (b.r < .3 ? 1.12 : b.r > .45 ? .88 : 1) * (1 + .7 * injuryOf(e)) * (e.tired ? 1.25 : 1 + .12 * smooth(40, 10, e.en)) * (e.tool && TWO[e.tool.k] ? 1.15 : 1) * (1 + .5 * min(1, e.dz || 0)) / (footingOf(e) ** .7);
}
/* once a step for whoever is up on one (host) */
function logStep(e, I, dt) {
  /* in the air over it: nothing to push against, so whatever way you were going over you keep going, and coming down on a
     round trunk is a blow to your balance: harder the faster you go, the longer you were up and the further off its middle
     you land (hopping along was the safe way over: the wobble died away in every jump) */
  if (e.onl && !e.ground && e.state == 'ok' && !e.wsw && (e.hopT = (e.hopT || 0) + dt) < 1.2) { e.hopV = max(e.hopV || 0, hypot(e.vel[0], e.vel[2])); e.wb = clamp((e.wb || 0) + (e.wbv || 0) * .5 * dt, -.97, .97); return }
  const hop = e.ground && e.hopT > .1 ? e.hopT : 0, hopV = e.hopV || 0; e.hopT = e.hopV = 0;
  const b = e.ground && e.state == 'ok' && !e.wsw && !e.seat ? logUnder(e) : null;
  if (!b || b.h < .3) { e.onl = 0; e.strd = 0; if (e.wb) { e.wb = damp(e.wb, 0, 6, dt); if (abs(e.wb) < .03) e.wb = 0 } e.wbv = 0; return }
  e.onl = 1; e.wa = atan2(b.az, -b.ax);   /* + is to the right-hand side: the way off increases */
  if (e.strd) { e.wb = damp(e.wb || 0, 0, 5, dt); e.wbv = 0; return }
  const v = abs(e.vel[0] * b.ax + e.vel[2] * b.az), vs = e.vel[0] * b.az - e.vel[2] * b.ax, il = hypot(I.mx || 0, I.mz || 0);
  /* pressing across it, or swinging round, is asking for it */
  const across = il > .2 ? abs((I.mx || 0) * b.az - (I.mz || 0) * b.ax) / il : 0, sp = v + abs(vs) * 1.5, H = logHard(e, b);
  const n = (sp < .25 ? LOGB.stand : e.crouch ? LOGB.crouch : lerp(LOGB.walk, LOGB.run, smooth(1.9, 3.4, sp))) * H * (1 + .5 * across), K = LOGB.K * (e.crouch ? 1.6 : sp < .25 ? 1.3 : 1), C = LOGB.C * (e.crouch ? 1.8 : sp < .25 ? 1.7 : 1);
  let w = e.wb || 0, q = e.wbv || 0;
  if (hop) { q += ((w < 0 ? -1 : 1) * (random() < .8 ? 1 : -1) * (LOGB.hop + LOGB.hopV * hopV) * smooth(.1, .5, hop) + b.off / b.r * 1.4) * H * (.7 + .6 * random()); e.stum = max(e.stum || 0, .35); emit('snd', { n: 'creakb', p: e.pos, v: .5 }) }
  const g = sqrt(-2 * Math.log(1 - random())) * Math.cos(TAU * random());
  q += (-K * w - C * q) * dt + n * 2 * g * sqrt(dt) + (e.crouch ? 0 : 1) * vs * .9 * dt;
  /* a knock up here is worse than one on the ground */
  if ((e.fl || 0) > .6 && !(e.wbk > G.t)) { e.wbk = G.t + .7; q += (random() < .5 ? -1 : 1) * 2.2 }
  w += q * dt; e.wbv = q;
  if (abs(w) > .55 && !(e.wbs > G.t)) { e.wbs = G.t + 1.6; emit('snd', { n: 'rustle', p: e.pos, id: e.id, v: .8 }); if (random() < .6) emit('snd', { n: 'gasp', p: e.pos, id: e.id, v: .6 }) }
  e.wb = clamp(w, -1.05, 1.05);
  if (abs(w) >= 1) logFall(e, b, w > 0 ? 1 : -1, sp);
}
/* over the side */
function logFall(e, b, s, sp) {
  const nx = b.az * s, nz = -b.ax * s; e.wb = e.wbv = 0; e.onl = 0;
  emit('snd', { n: 'grunt', p: e.pos, id: e.id });
  if (b.h < .75 && random() < .6) { /* a low one: off it with a stumble */ e.vel[0] += nx * 1.8; e.vel[2] += nz * 1.8; e.bal = .6 + random() * .3; e.balA = atan2(nx, nz); return }
  e.ground = false; e.fallY = e.pos[1]; e.tbY = e.pos[1]; e.tb = 1;
  if (random() < .2 && e.tool) dropItem(e, 'tool', [nx * 1.4 + e.vel[0] * .5, 1.8, nz * 1.4 + e.vel[2] * .5]);
  fall(e, 'stagger'); e.lastHow = 'fell';
  /* the feet go out from under, the head and shoulders go over (41-ragdoll: the kick grows up the body), and what was left
     of the walk carries on along the log */
  e.fallK = [nx * 1.75, .25, nz * 1.75]; e.vel = [e.vel[0] * .55 - nx * .1, .5, e.vel[2] * .55 - nz * .1]; e.wv = [0, 0];
  emit('snd', { n: 'gasp', p: e.pos, id: e.id });
}
/* the way the legs go on a log: along it, back to its middle; press right across and you step off (both the host and a
   player's own prediction walk through here, from slopeMove) */
function logSteer(e, wx, wz, spd) {
  if (!e.ground || e.state != 'ok' && e.state != 'crawl') return [wx, wz, spd];
  const b = logUnder(e); if (!b || b.h < .3) return [wx, wz, spd];
  const l = hypot(wx, wz); if (l < .05) return [wx, wz, spd];
  const al = (wx * b.ax + wz * b.az) / l, k = smooth(.42, .64, abs(al)); if (!k) return [wx, wz, spd];
  const sg = al < 0 ? -1 : 1, lat = clamp(-b.off * 2.6, -.45, .45) + (e.wb || 0) * .2; let x = b.ax * sg + b.az * lat, z = b.az * sg - b.ax * lat; const h = hypot(x, z); x = x / h * l; z = z / h * l;
  return [lerp(wx, x, k), lerp(wz, z, k), spd];
}

/* the dust and mould shaken out of old wood: lit by nothing of its own (85 dustFx has the same; it used to be added light,
   which eyes open to a dark night saw as glowing smoke) */
const DUST = [.022, .02, .017, .32];

/* ---------- on a deck (host) ---------- */
/* something about a bridge changes: here, and on every page. k: 'b' a board's state | 'r' a rail | 'c' the middle comes down */
function spanDo(S, k, o = {}) { const v = { i: S.id, k, ...o }; spanEv(v); emit('span', v) }
function spanStep(e, I, dt) {
  e.lgt = max(0, (e.lgt || 0) - dt);
  spanSurf(e.pos[0], e.pos[2], e.pos[1] + .3, -1e9); const S = spanSurf.S; e.sp_ = S; if (!S) { e.spi = -1; return }
  const [u, w] = pL(S, e.pos[0], e.pos[2]), vx = e.vel[0] * S.c - e.vel[2] * S.s, i = spSlot(S, w), v = hypot(e.vel[0], e.vel[2]), M = e.mon;
  /* against a rail: it stops a walk; a body that flies into it, or the creature's shoulder, goes through */
  if (S.rh && S.k != 'stone' && abs(u) > S.hw - (M ? .75 : .34) && spRail(S, u, w) && vx * u > 0 && (M || abs(vx) > 3.4 || e.state == 'down' && abs(vx) > 1.6)) {
    const s = u < 0 ? 0 : 1, j = floor((w + S.hl - .5) / S.rs); spanDo(S, 'r', { s, j, v: r2(vx) }); if (!M && e.state == 'ok') { e.bal = max(e.bal || 0, .8 + random() * .4); e.balA = atan2(S.c * vx, -S.s * vx) }
  }
  if (!e.ground || !(S.k == 'plank' || S.k == 'rope') || i === e.spi) return;
  const from = e.spi ?? i; e.spi = i; if (e.state != 'ok' && !M) return;
  /* every board from the last one to this one had the weight on it (a stride spans two or three: the foot is on one of them) */
  if (from >= 0 && random() > (M ? .9 : .5)) return;
  const b = S.b[i], load = M ? 3 : 1, fast = smooth(1.2, 4.5, v), soft = e.crouch || e.prone;
  if (b == 1) { if (!M && random() < (soft ? 0 : .07 + .4 * fast) / footingOf(e)) legThrough(e, S, u, w); return }
  if (b == 2 && random() < (soft ? .02 : .1 + .4 * fast) * load) { spanDo(S, 'b', { n: i, v: 3 }); if (random() < .5 * fast) emit('snd', { n: 'gasp', p: e.pos, id: e.id, v: .5 }) }
  else if (b == 3 && random() < (soft ? .06 : .3 + .4 * fast) * load) { spanDo(S, 'b', { n: i, v: 1 }); if (!M && spSolid(S, i) && random() < .75) legThrough(e, S, u, w) }
  else if (M && v > 6 && random() < .02 + .1 * S.rot) spanDo(S, 'b', { n: i, v: b ? 1 : 3 });
}
/* a leg goes through between the boards: down to the thigh, stuck a moment, then pulled out */
function legThrough(e, S, u, w) {
  if (e.lgt > 0 || e.state != 'ok') return; const v = hypot(e.vel[0], e.vel[2]);
  e.lgt = 1.25 + random() * .5; e.lgi = random() < .5 ? 0 : 1; e.dis = max(e.dis || 0, e.lgt); e.vel = [0, 0, 0]; e.wv = [0, 0]; cancelAct(e); e.land = max(e.land || 0, .5); e.fl = .8;
  e.life -= 2 + v * .8; e.lastHow = 'fell'; e.hurtT = G.t; emit('snd', { n: 'crackb', p: e.pos }); emit('snd', { n: v > 3 ? 'hurt' : 'grunt', p: e.pos, id: e.id });
}
/* how near its end a bridge is, 0 to about 1.5 */
const spOld = S => S.rot + (1 - S.hp / S.hp0) * .8 + (S.brk ? .12 : 0);
/* what a bridge carries, and when it has had enough (host, a few times a second) */
function spansStep(dt) {
  for (const S of SPANS) {
    if (S.f || S.k == 'stone' || S.brk == 'posts') continue;
    if (S.gv > 0) { S.gv -= dt; if (S.gv <= 0) spanFalls(S); continue }
    let mon = 0, ppl = 0, run = 0, at = 0;
    for (const e of G.ents) if (e.sp_ === S && e.ground && !e.out) { const w = pL(S, e.pos[0], e.pos[2])[1], q = 1 - (w / S.hl) ** 2, v = hypot(e.vel[0], e.vel[2]); if (e.mon) { mon += q * (1 + .12 * v); at = w } else { ppl += q; run += q * smooth(3, 5, v); if (!mon) at = w } }
    if (!mon && ppl < 2.4) continue;
    const old = spOld(S), sh = S.k == 'road' ? .25 : S.k == 'log' ? .5 : 1;
    if (random() < dt * sh * (mon ? max(0, old - .3) * 1.1 * mon : max(0, old - .62) * .25 * (ppl - 2 + run))) spanGive(S, at);
    else if (mon && random() < dt * (.3 + old)) emit('snd', { n: 'groanw', p: spMid(S, at), v: .8 });
  }
}
const spMid = (S, w) => { const q = spW(S, 0, w); return [q[0], spY(S, w), q[1]] };
/* it is going: a long groan and a crack, a second to get off it, and it goes */
function spanGive(S, w) { if (S.gv > 0 || S.f) return; S.gv = 1.15; S.ga = w; emit('snd', { n: 'groanw', p: spMid(S, w), v: 1.4 }); emit('snd', { n: 'crackb', p: spMid(S, w), v: 1 }); emit('span', { i: S.id, k: 'g' }) }
function spanFalls(S) { S.gv = 0; const m = clamp(spSlot(S, S.ga || 0), 3 + round(1.2 / S.p), S.n - 4 - round(1.2 / S.p)); spanDo(S, 'c', { n: m, z: floor(random() * 1e4) }) }
/* a blow on it (the creature's fists and feet) */
function spanHurt(S, w, d) {
  if (S.f || S.k == 'stone') return; S.hp -= d; const i = spSlot(S, clamp(w, -S.hl, S.hl));
  if (S.b[i] != 1 && S.k != 'log' && S.k != 'road') spanDo(S, 'b', { n: i, v: S.b[i] == 3 || random() < .5 ? 1 : 3 });
  emit('snd', { n: 'crackb', p: spMid(S, w), v: .9 }); if (S.hp <= 0) spanGive(S, w);
}
function monOnSpan(m, dt) {
  const a = m.anim, S_ = a && !a.sph && (a.hit || a.n == 'smash' && a.rel != null && a.t > a.rel + .2 || a.n == 'stomp' && a.t > .42) && /claw|smash|stomp|slam|bash/.test(a.n) ? a : null, land = m.ground && m.spv < -5 && !m.spg;
  if (S_ || land) {
    if (S_) a.sph = 1; const f = [sin(m.yaw), cos(m.yaw)], r = land ? 0 : 1.6, x = m.pos[0] + f[0] * r, z = m.pos[2] + f[1] * r;
    for (const S of spansAt(x, z)) { const [u, w] = pL(S, x, z); if (abs(u) > S.hw + 1 || abs(w) > S.hl) continue; const y = spY(S, w) - m.pos[1]; if (y < -1 || y > 2.8) continue;
      if (S.rh && S.k != 'stone' && abs(u) > S.hw * .4 && !land) { const s = u < 0 ? 0 : 1, j = floor((w + S.hl - .5) / S.rs); if (j >= 0 && j < S.nr && S.ra[s][j]) spanDo(S, 'r', { s, j, v: s ? 3 : -3 }) }
      spanHurt(S, w, land ? -m.spv * 3.2 : a.n == 'smash' || a.n == 'slam' ? 34 : a.n == 'stomp' ? 24 : 16); break }
  }
  m.spv = m.vel[1]; m.spg = m.ground;
}

/* ---------- the natural ways (22c) ---------- */
/* a step for whoever is near one (host) */
function natStepE(e, I, dt) {
  /* a hand on the rope across the water (it takes one) */
  let rN;
  e.rp = !e.mon && e.wL != null && !e.wsw && e.state == 'ok' && arms(e) && (rN = natRope(e.pos[0], e.pos[2])) ? rN.id + 1 : 0;
  if (!e.ground || e.state != 'ok') { e.nsl = null; return }
  const v = hypot(e.vel[0], e.vel[2]), low = e.crouch || e.prone, wet = 1 + wetNow();
  let on = null; solids(e.pos[0], e.pos[2], 4, c => { if (e.kind == 'rock') { for (const r of c.rocks) if (r.stone && hypot(e.pos[0] - r.x, e.pos[2] - r.z) < max(r.k[0], r.k[2])) on = r } else if (e.kind == 'wood') for (const l of c.clogs || []) if (l.jam && spSeg(l, e.pos[0], e.pos[2]) < l.r) on = l });
  if (on && on !== e.nsl && !e.mon) {
    /* stepping stones are wet: a stride from one to the next is easy, at a run you may slide off */
    if (on.stone) { if (random() < (low ? 0 : v > 3 ? .15 : .02) * wet * (.1 + 1.6 * slipK(e))) { const a = e.yaw + (random() < .5 ? 1 : -1) * (.9 + random() * .6); e.bal = (e.bal || 0) + .7 + random() * .5; e.balA = a; e.vel[0] += sin(a) * 1.5; e.vel[2] += cos(a) * 1.5; emit('snd', { n: 'gasp', p: e.pos, id: e.id, v: .6 }) } }
    /* a jam gives when weight comes onto the next trunk */
    else { emit('snag', { i: on.jam.id, j: on.jam.ls.indexOf(on), v: r2(min(1, .3 + v * .15)) }); if (!low && random() < (v > 3 ? .5 : .16)) e.wbv = (e.wbv || 0) + (random() < .5 ? -1 : 1) * (v > 3 ? 1.9 : 1.1) }
  }
  e.nsl = on;
}
/* the dead trees that lean over the water: who pushes, and when one goes (host) */
function natStep(dt) {
  for (const N of NATS) if (N.k == 'snag' && !N.st) {
    /* (whoever is set against it: 88c), or a blow of the creature's */
    let f = pushForce(N);
    for (const e of G.ents) if (e.mon && !e.out && e.anim && e.anim.hit && abs(e.pos[0] - N.x) < 3.4 && abs(e.pos[2] - N.z) < 3.4) { const dx = N.x - e.pos[0], dz = N.z - e.pos[2], l = hypot(dx, dz) || 1; if (l < 3.3 && (sin(e.yaw) * dx + cos(e.yaw) * dz) / l > .5) f += 9 }
    if (f && !(N.cr > G.t)) { N.cr = G.t + .8; emit('snag', { i: N.id, p: f > PUSH_NEED ? 2 : 1 }) }
    N.pu = f > PUSH_NEED ? N.pu + dt * (f > 5 ? 4 : f > 2.5 ? 1.1 : .8) : max(0, N.pu - dt * .5);
    if (N.pu > 1) { emit('snag', { i: N.id }); natGo(N) }
  }
  natTick();
}
function natGo(N) { if (N.st) return; N.st = 1; N.t0 = G.t; N.T = 1.5 + N.l.l * .06; NATF.push(N) }
/* one that has reached the other side is a log from now on (every page) */
function natTick() { if (NATF.length) NATF = NATF.filter(N => { if (N.st == 1 && G.t - N.t0 >= N.T) natLand(N); return N.st == 1 }) }
function natLand(N, quiet) {
  if (N.st == 2) return; N.st = 2; const l = N.l; (l.R ? RLOGS : NLOGS).push(l); natSolid(l, 1); if (l.R) { l.R._nar = null; if (l.R._wx) l.R._wx.clear() }
  for (const p of [l.a, [l.x, 0, l.z], l.b]) bakeDirty(p[0], p[2]);
  if (quiet) return;
  if (G.host) for (const e of G.ents) if (!e.out && e.state != 'dead' && spSeg(l, e.pos[0], e.pos[2]) < l.r + .3) { const t = clamp(hypot(e.pos[0] - l.a[0], e.pos[2] - l.a[2]) / l.l), y = lerp(l.a[1], l.b[1], t); if (t < .08 || e.pos[1] > y + .1 || e.pos[1] < y - 2.2) continue; if (e.mon) e.stag = max(e.stag || 0, .9); else { if (e.state == 'ok') fall(e, 'stagger'); e.life -= 24; e.lastHow = 'fell'; e.hurtT = G.t } emit('snd', { n: 'hurt', p: e.pos, id: e.id }) }
  if (typeof sfx == 'function') { const p = [l.x, l.a[1], l.z]; sfx('fall', p, 1.8); sfx('crackb', l.b, 1.3); const m = G.me; if (m) FX.shake = max(FX.shake, .7 * exp(-dist(p, m.pos) / 10));
    for (let i = 1; i < 8; i++) { const t = i / 8, x = lerp(l.a[0], l.b[0], t), z = lerp(l.a[2], l.b[2], t), w = waterAt(x, z); if (w != null && lerp(l.a[1], l.b[1], t) - w < .5) waterSplash(x, w, z, .35, 0, 0); part({ p: [x, max(w ?? -1e9, terrainH(x, z)) + .2, z], v: [(random() - .5) * 2, random() * 1.2, (random() - .5) * 2], g: .3, life: 1.6, s: .3, gr: .7, t: 3, c: DUST }) } }
}
function natEv(e) {
  const N = NATS[e.i]; if (!N) return;
  if (N.k == 'jam') { const l = N.ls[e.j]; if (l) { l.shv = (l.shv || 0) - e.v * .7; if (!NATF.includes(N)) NATF.push(N); sfx(random() < .5 ? 'step_wood' : 'groanw', l.a[1] ? [l.x, l.a[1], l.z] : [N.x, 0, N.z], .3 + e.v * .5) } return }
  if (e.p) { N.tv = (N.tv || 0) + .16 * e.p; N.tw = 1; if (!NATF.includes(N)) NATF.push(N); sfx(e.p > 1 ? 'groanw' : 'creakb', [N.x, N.y + 1.5, N.z], .5 * e.p); return }
  sfx('crackb', [N.x, N.y + .5, N.z], 1.5); sfx('groanw', [N.x, N.y + 2, N.z], 1.2); if (!G.host) natGo(N);
}
/* the sway of a snag being pushed, the give of a trunk in a jam (every page) */
function natFx(dt) {
  if (!NATF.length) return; if (!G.host) natTick();
  NATF = NATF.filter(N => {
    if (N.k == 'jam') { let a = 0; for (const l of N.ls) if (l.shv || l.sh) { l.shv += (-60 * (l.sh || 0) - 5 * (l.shv || 0)) * dt; l.sh = clamp((l.sh || 0) + l.shv * dt, -.12, .08); if (abs(l.sh) < .001 && abs(l.shv) < .01) l.sh = l.shv = 0; else a = 1 } return a }
    if (N.st == 1) return true; N.tv = (N.tv || 0) + (-22 * (N.tilt || 0) - 2.2 * (N.tv || 0)) * dt; N.tilt = (N.tilt || 0) + N.tv * dt; if (abs(N.tilt) < .001 && abs(N.tv) < .004) { N.tilt = N.tv = 0; return false } return true;
  });
}

/* ---------- the change itself (every page) ---------- */
function spanEv(v) {
  const S = SPANS[v.i]; if (!S) return;
  if (v.k == 'b') { if (S.b[v.n] === v.v || S.f && S.b[v.n] == 1) return; const was = S.b[v.n]; S.b[v.n] = v.v; if (v.v == 1 && was != 1) spanBits(S, 'b', v) }
  else if (v.k == 'r') { if (!S.ra[v.s][v.j]) return; S.ra[v.s][v.j] = 0; spanBits(S, 'r', v) }
  else if (v.k == 'c') { if (S.f) return; spanBits(S, 'c', v); spanDown(S, v.n) }
  else return;
  spanNew(S);
}
/* how it is once the middle is gone: a hole in it, the ends hanging toward it */
function spanDown(S, m) {
  const h = S.k == 'rope' ? S.n : round((S.k == 'road' ? 1.7 : 1.25) / S.p), a = max(3, m - h), b = min(S.n - 4, m + h); S.f = m + 1; S.gv = 0;
  for (let i = a; i <= b; i++) { S.b[i] = 1; S.bm[i] = 0 }
  for (let i = 1; i < S.n - 1; i++) if (i < a || i > b) { const d = (i < a ? a - i : i - b) * S.p, l = i < a ? a * S.p : (S.n - 1 - b) * S.p; S.y[i] -= .42 * smooth(min(2.6, l), 0, d) }
  for (let s = 0; s < 2; s++) for (let j = 0; j < S.nr; j++) { const w0 = .5 + j * S.rs, w1 = w0 + S.rs; if (w1 > (a - 1) * S.p && w0 < (b + 2) * S.p) S.ra[s][j] = 0 }
}
/* the piece list, the shadows and the ways of the AI are worked out again */
function spanNew(S) {
  spGaps(S); S.pc = null; if (S.gm && typeof gl != 'undefined' && gl) { gl.deleteVertexArray(S.gm.va); S.gm = null }
  if (S.R) { S.R._nar = null; if (S.R._wx) S.R._wx.clear() }
  for (const w of [-S.hl, 0, S.hl]) { const q = spW(S, 0, w); bakeDirty(q[0], q[1]) }
  /* what lay or stood on it: things and the dead fall with it */
  for (const it of G.items || []) if (!it.fly && it.p && abs(it.p[0] - S.x) < S.hl + 1 && abs(it.p[2] - S.z) < S.hl + 1 && G.host) { const [u, w] = pL(S, it.p[0], it.p[2]); if (abs(u) < S.hw && abs(w) < S.hl && abs(it.p[1] - spY(S, w)) < .8 && surf(it.p[0], it.p[2], it.p[1] + .3) < it.p[1] - .25) { it.fly = 1; it.q = null; it.stuck = 0; it.v = [0, -.4, 0]; it.w = 1; itemDirty(it) } }
  for (const e of G.ents || []) if (e.state == 'dead' && !e.kept && hypot(e.pos[0] - S.x, e.pos[2] - S.z) < S.hl + 1) { e.frozen = 0; const r = e.rig && e.rig.rag; if (r) { r.sleep = 0; r.still = 0; r.calm = 0 } }
  /* and an AI on its way here looks again */
  if (G.host) for (const e of G.ents || []) if (e.ai && e.ai.wx && e.ai.wx.S === S && !(spOpen(S) && !S.f)) { e.ai.wx = null; e.ai.wck = 0 }
}
/* for someone joining, coming back, or the host reopening the page: every bridge that is not as the night began */
function spansPack() {
  const o = []; for (const S of SPANS) { const b = S.b.some((v, i) => v != S.b0[i]), r = S.ra.some((q, s) => q.some((v, j) => v != S.r0[s][j])); if (b || r || S.hp < S.hp0) o.push([S.id, S.f, S.b.join(''), S.ra.map(q => q.join('')), round(S.hp)]) }
  return [o, NATS.filter(N => N.k == 'snag' && N.st).map(N => N.id)];
}
function spansUnpack(X) {
  const L = X && X[0]; for (const i of X && X[1] || []) if (NATS[i]) natLand(NATS[i], 1);
  for (const S of SPANS) { if (S.f) S.y.set(S.y00); S.b.set(S.b0); S.f = 0; S.hp = S.hp0; S.ra.forEach((q, s) => q.set(S.r0[s])) }
  for (const [i, f, b, r, hp] of L || []) { const S = SPANS[i]; if (!S) continue; if (f) spanDown(S, f - 1); for (let k = 0; k < S.n; k++) S.b[k] = +b[k] || 0; r.forEach((q, s) => { for (let j = 0; j < S.nr; j++) S.ra[s][j] = +q[j] || 0 }); S.hp = hp; spanNew(S) }
}

/* ---------- pieces that fall and float away (each page its own, from the same start) ---------- */
function bit(m, p, q, s, v, w, life = 40) { if (SPDEB.length > 90) SPDEB.shift(); SPDEB.push({ m, p: [...p], q, s, v: [...v], w, t: 0, life, sd: random() }) }
function spanBits(S, k, v) {
  if (typeof MS == 'undefined' || !MS.sp_p) return; const cam = CAMV && CAMV.pos; if (cam && hypot(S.x - cam[0], S.z - cam[2]) > 160) return;
  const R = rng((S.id * 131 + (v.n || v.j || 0) * 17 + (v.z || 0)) >>> 0), rr = a => (R() - .5) * a;
  if (k == 'b') { const w = -S.hl + (v.n + .5) * S.p; for (const s of [-1, 1]) { const q = spW(S, s * S.hw * .45, w); bit('sp_s' + (R() * 2 | 0), [q[0], S.y[v.n] - .06, q[1]], spDirQ(S, [0, .2 * s, s > 0 ? -1 : 1]), [S.hw * 1.5, 1, .9], [rr(.8), .3 - R() * .5, rr(.8)], [rr(5), rr(3), rr(7)]) } return }
  if (k == 'r') { const w = -S.hl + .5 + (v.j + .5) * S.rs, sg = v.s ? 1 : -1, y = spY(S, w), out = 1.4 + abs(v.v || 0) * .3; for (const h of [S.rh, S.rh * .5]) { const q = spW(S, sg * S.hw, w); bit(S.k == 'rope' ? 'sp_ro' : 'sp_h', [q[0], y + h, q[1]], spDirQ(S, [0, rr(.1), 1]), [1, 1, S.rs * .95], [S.c * sg * out, .8 + R(), -S.s * sg * out], [rr(3), rr(3), sg * -2 - R() * 2]) } return }
  /* the middle comes down: its own boards, rails and beams, each from where it was */
  const h = S.k == 'rope' ? S.n : round((S.k == 'road' ? 1.7 : 1.25) / S.p), a = max(3, v.n - h), b = min(S.n - 4, v.n + h), w0 = -S.hl + a * S.p, w1 = -S.hl + (b + 1) * S.p;
  let n = 0; for (const p of S.pc || spanPieces(S)) { if (p.wr || p.bm || p.w < w0 || p.w > w1 || n > 46) continue; if (p.i == null && !p.r) continue; n++; bit(p.m, [p.x, p.y, p.z], p.q, [p.sx, p.sy, p.sz], [rr(1.2), -.2 - R() * 1.2, rr(1.2)], [rr(4), rr(2), rr(5)], 55) }
  if (S.k != 'rope') for (const u of S.k == 'road' ? [-1.7, -.6, .6, 1.7] : [-SP_BEAM, SP_BEAM]) for (const s of [-1, 1]) { const q = spW(S, u, (w0 + w1) / 2 + s * (w1 - w0) / 4), r = S.k == 'plank' ? .11 : .17; bit('log', [q[0], S.y[v.n] - .25, q[1]], spDirQ(S, [rr(.1), s * -.25, 1]), [r, r, (w1 - w0) / 2], [rr(.5), -.5, rr(.5)], [s * .9, rr(.6), rr(1)], 70) }
  const c = spMid(S, (w0 + w1) / 2); for (let i = 0; i < 16; i++) part({ p: [c[0] + rr(2.4), c[1] + rr(.4), c[2] + rr(2.4)], v: [rr(1.4), R() * .8, rr(1.4)], g: .2, life: 1.4 + R(), s: .25 + R() * .3, gr: .7, t: 3, c: DUST });
}
/* turn a quaternion by a small spin */
function qSpin(q, w, dt) { const [x, y, z, s] = q, a = w[0] * dt / 2, b = w[1] * dt / 2, c = w[2] * dt / 2, o = [x + a * s + b * z - c * y, y + b * s + c * x - a * z, z + c * s + a * y - b * x, s - a * x - b * y - c * z], l = hypot(...o) || 1; return o.map(v => v / l) }
function bitsStep(dt) {
  SPDEB = SPDEB.filter(d => {
    d.t += dt; if (d.t > d.life) return false; if (d.rest) return true;
    d.v[1] -= 9.8 * dt; const g = terrainH(d.p[0], d.p[2]) + (d.m == 'log' ? d.s[0] * .8 : .03);
    if (!d.wq || (d.wt = (d.wt || 0) - dt) < 0) { d.wq = waterAt(d.p[0], d.p[2]) != null ? { ...waterInfo(d.p[0], d.p[2]) } : 0; d.wt = .15 }
    const q = d.wq; if (q && q.L != null && d.p[1] < q.L + .02) {
      if (!d.sp) { d.sp = 1; if (d.v[1] < -1.5) waterSplash(d.p[0], q.L, d.p[2], min(1, (d.m == 'log' ? .5 : .16) + .05 * -d.v[1]), d.v[0], d.v[2]); }
      const dep = q.L - .02 - d.p[1]; d.v[1] += (11 + dep * 30) * dt * (dep > 0 ? 1 : .6); const k = exp(-2.6 * dt), k2 = 1 - exp(-1.6 * dt); d.v[1] *= exp(-5 * dt); d.v[0] = d.v[0] + ((q.vx || 0) - d.v[0]) * k2; d.v[2] = d.v[2] + ((q.vz || 0) - d.v[2]) * k2; d.w = d.w.map((x, i) => i == 1 ? x * exp(-.4 * dt) : x * k);
      /* it settles flat on the water */
      const up = d.q, ux = 2 * (up[0] * up[1] - up[2] * up[3]), uz = 2 * (up[1] * up[2] + up[0] * up[3]); d.w[0] -= uz * 6 * dt; d.w[2] += ux * 6 * dt;
    }
    for (let i = 0; i < 3; i++) d.p[i] += d.v[i] * dt; d.q = qSpin(d.q, d.w, dt);
    if (d.m[0] == 'b' && d.m[2] == 't') branchLies(d, g, dt);
    if (d.p[1] < g) { d.p[1] = g; if (d.v[1] < -2 && !(d.kn > 2)) { d.kn = (d.kn || 0) + 1; sfx('thud', d.p, min(.5, -d.v[1] / 12)) } d.v[1] *= -.18; const f = exp(-7 * dt); d.v[0] *= f; d.v[2] *= f; d.w = d.w.map(x => x * exp(-5 * dt)); if (hypot(...d.v) < .12 && hypot(...d.w) < .25 && !(q && q.L > g + .1)) d.rest = 1 }
    return true;
  });
}

/* ---------- how it moves and sounds (every page) ---------- */
const SP_GIVE = { plank: [.012, .06], log: [.006, .035], road: [.0015, .02], rope: [.045, .15] };
function spansFx(dt) {
  if (!(dt > 0) || !G.ents) return; if (SPDEB.length) bitsStep(dt); natFx(dt);
  for (const S of SPANS) {
    let near = 0; S.ld.length = 0; let tg = 0; const kd = SP_GIVE[S.k];
    if (kd && !(S.brk == 'posts')) for (const e of G.ents) {
      if (e.out || abs(e.pos[0] - S.x) > S.hl + 2 || abs(e.pos[2] - S.z) > S.hl + 2) continue; const [u, w] = pL(S, e.pos[0], e.pos[2]); if (abs(u) > S.hw || abs(w) > S.hl - .05) { continue }
      const dy = e.pos[1] - spY(S, w); if (dy < -1 || dy > .35) { if (dy > 0 && dy < 2) e.spa = 1; continue } near = 1;
      const M = e.mon ? 1 : 0, t = sin(PI * (w + S.hl) / (2 * S.hl)), m = kd[M] * (.6 + S.hl / 12); tg -= m * t; if (S.k == 'rope') S.ld.push([w, (M ? .2 : .07) * t]);
      if (e.spa) { e.spa = 0; S.vy -= (M ? .9 : .3) * kd[M] * 12 * t; }
      /* a footfall: the boards take it, and complain */
      const f = floor((e.rig && e.rig.ph || 0) * 2), v = hypot(e.vel[0], e.vel[2]); if (v > .3 && f !== e.spf) { e.spf = f; S.vy -= kd[M] * t * v * .9; S.sv = (S.sv || 0) + (f % 2 ? 1 : -1) * (M ? .3 : .055) * v * t * (S.k == 'rope' ? 1 : .05);
        const P = S.pr || (S.pr = new Float32Array(S.n)), i = spSlot(S, w); P[i] = 1; if (i) P[i - 1] = max(P[i - 1], .4);
        if (random() < (M ? .5 : .1 + .22 * S.rot) * (e.crouch ? .5 : 1)) sfx(M ? 'groanw' : 'creakb', e.pos, (M ? .7 : .22 + .3 * S.rot) * (e.crouch ? .5 : 1)) }
    }
    if (S.gv > 0) { S.sg = 1; } if (S.sg) { S.sgT = (S.sgT || 0) + dt; tg -= .16 * min(1, S.sgT / 1.1); S.sv = (S.sv || 0) + sin(T0 * 31) * .4 * dt; if (S.f || S.sgT > 2.5) S.sg = S.sgT = 0 }
    if (!near && !S.act && !S.sg) continue;
    const K = S.k == 'rope' ? 46 : 260, C = S.k == 'rope' ? 3.2 : 9; S.vy += ((tg - S.dy) * K - S.vy * C) * dt; S.dy = clamp(S.dy + S.vy * dt, -.45, .12);
    S.sv = (S.sv || 0) + (-(S.sw || 0) * 11 - (S.sv || 0) * 1.1) * dt; S.sw = clamp((S.sw || 0) + S.sv * dt, -.22, .22);
    if (S.pr) for (let i = 0; i < S.n; i++) S.pr[i] *= exp(-9 * dt);
    S.act = near || S.sg || abs(S.dy) > .0008 || abs(S.vy) > .004 || abs(S.sw) > .002 || abs(S.sv) > .01 ? 1 : 0; if (!S.act) { S.dy = S.vy = S.sw = S.sv = 0; S.pr = null }
  }
}
/* the wobble, or losing your balance on the ground, whichever is worse: [how much, which way] (the rig, 11-rig) */
function wobOf(e) { const w = abs(e.wb || 0) * .92 + (e.onl && !e.strd ? .1 : 0), b = e.bal || 0; return w > b ? [w, (e.wa || 0) + ((e.wb || 0) < 0 ? PI : 0)] : [b, e.balA] }
/* over the wire (only while there is something to say) */
const packCross = e => e.wb || e.onl || e.lgt > 0 || e.tb || e.psh || e.rp || e.cold > .3 || e.ov ? [r2(e.wb || 0), r2(e.wa || 0), e.lgt > 0 ? r2(e.lgt) : 0, e.lgi || 0, e.onl ? 1 : 0, e.strd ? 1 : 0, e.tb ? 1 : 0, e.psh || 0, e.rp || 0, e.psd || 0, e.cold > .3 ? r2(e.cold) : 0, packOver(e)] : 0;
function unpackCross(e, q) { unpackOver(e, q && q[11]); e.cold = q && q[10] || (e === G.me ? min(e.cold || 0, .3) : 0)/* (below .3 a page works out its own: 55e) */; if (q) [e.wb, e.wa, e.lgt, e.lgi, e.onl, e.strd, e.tb, e.psh, e.rp, e.psd] = q; else e.wb = e.lgt = e.onl = e.strd = e.tb = e.psh = e.rp = 0 }

/* ---------- an AI on something narrow or broken ---------- */
function aiCross(e, I) {
  const X = e.ai.wx, S = e.sp_; if (e.state != 'ok') return;
  const thr = e.ai.threat && G.t - e.ai.threat.t < 4 ? dist2(e.ai.threat.p || e.pos, e.pos) : 99, il = hypot(I.mx || 0, I.mz || 0);
  /* one at a time: someone just ahead on it, going the same way, is let go on */
  if ((e.onl || S && S.hw < .7) && il > .1) for (const o of G.ents) if (o !== e && !o.mon && !o.out && o.state == 'ok' && (o.onl || o.sp_ === S && S)) { const dx = o.pos[0] - e.pos[0], dz = o.pos[2] - e.pos[2], d = hypot(dx, dz); if (d < 1.5 && (dx * I.mx + dz * I.mz) / d / il > .7 && o.vel[0] * I.mx + o.vel[2] * I.mz > -.1 * il) { I.mx *= .15; I.mz *= .15; I.run = 0;
    /* (waiting is not being stuck: without this 50-ai go() took the wait for a wall and looked for a way round, off the side of the log) */
    const A = e.ai; if (G.t - (A.cwc ?? -9) > 1) A.cw0 = G.t; A.cwc = G.t; if (G.t - A.cw0 < 10) A.wdg = null } }
  if (e.onl) { /* slow down when it wobbles, get low when it is bad; run only with the creature right behind */
    const w = abs(e.wb || 0); e.lowt = w > .5 ? G.t + 1.2 : e.lowt || 0; if (e.lowt > G.t) { I.run = 0; I.stance = 1; I.crouch = 1 } else if (thr < 11 && w < .3 && il) I.run = 1; else { I.run = 0; const k = w > .3 ? .6 : 1; I.mx *= k; I.mz *= k }
  }
  if (S && il > .1 && S.hole >= .5 && !e.onl) { const w = pL(S, e.pos[0], e.pos[2])[1], a = (I.mx * S.s + I.mz * S.c) / il; if (abs(a) < .7) return; const sg = a < 0 ? -1 : 1, v = max(1.2, hypot(e.vel[0], e.vel[2]));
    for (let d = .1; d < 5; d += S.p * .5) { const q = w + sg * d; if (abs(q) > S.hl) break; const g = S.gw[spSlot(S, q)]; if (g < .5) continue; if (g > 1.1) { I.run = 1; I.stance = I.crouch = 0 } if (d < v * .17 + .12 && e.ground) I.jump = 1; break } }
}

/* ---------- into the rest of the game ---------- */
{ const f = slopeMove; slopeMove = (e, wx, wz, spd, dt) => { spBody = e.mon ? 2.3 : (e.prone || e.state == 'crawl' || e.state == 'down' ? .5 : e.crouch ? 1.1 : 1.72) * sizeOf(e); [wx, wz, spd] = f(e, wx, wz, spd, dt); return e.kind == 'wood' && !e.mon ? logSteer(e, wx, wz, spd) : [wx, wz, spd] } }
{ const f = wadeMul; wadeMul = (e, run) => f(e, run) * (e.onl && !e.mon ? e.strd ? LOGB.ast / (e.prone ? .8 : 2) : run ? LOGB.vr : LOGB.vw : 1) * (e.mon || e.kind != 'wood' || !e.ground || !natDamAt(e.pos[0], e.pos[2]) ? 1 : .62/* over a beaver dam */) }
{ const f = hunterStep; hunterStep = (e, I, dt) => {
  e.pmx = I.mx; e.pmz = I.mz;
  /* lying down on a log is sitting astride it */
  if (e.onl && (I.stance ?? 0) == 2 && e.state == 'ok') { I = { ...I, stance: 0, crouch: 0, run: 0, jump: 0 }; e.strd = 1 } else e.strd = 0;
  if (e.ai && (e.onl || e.sp_)) { I = { ...I }; aiCross(e, I) }
  f(e, I, dt); logStep(e, I, dt); spanStep(e, I, dt); natStepE(e, I, dt);
} }
/* an AI creature knows what holds it: it goes round a small old bridge through the water, unless somebody is on it */
function monMinds(m, I) {
  const il = hypot(I.mx || 0, I.mz || 0); if (il < .1 || m.sp_ || m.onl || !m.ground) return I; const hx = I.mx / il, hz = I.mz / il;
  for (const d of [1, 3, 5]) { const x = m.pos[0] + hx * d, z = m.pos[2] + hz * d;
    for (const S of [...spansAt(x, z), ...logsAt(x, z)]) {
      if (!(S.k == 'plank' || S.k == 'rope') || !S.f && spOld(S) < .55) continue; const [u, w] = pL(S, x, z), [mu, mw] = pL(S, m.pos[0], m.pos[2]), al = hx * S.s + hz * S.c, W = S.hw + 1.5;
      if (abs(w) > S.hl + 1 || abs(u) > W || abs(al) < .5 || abs(mu) > W && (mu > 0) == (hx * S.c - hz * S.s > -.2) || G.ents.some(e => !e.mon && !e.out && (S.log ? e.onl && spSeg(S.log, e.pos[0], e.pos[2]) < 1 : e.sp_ === S))) continue;
      const s = m.mnS === S ? m.mnd : (m.mnS = S, m.mnd = mu < 0 ? -1 : 1), k = abs(mu) > W ? 0 : abs(mw) < S.hl + 1.6 ? 1 : .75, a = sgn_(al) * (1 - k), n = hypot(k, a) || 1;
      return { ...I, mx: (S.c * s * k + S.s * a) / n * il, mz: (-S.s * s * k + S.c * a) / n * il };
    } }
  return I;
}
const sgn_ = v => v < 0 ? -1 : 1;
{ const f = monsterStep; monsterStep = (m, I, dt) => { if (m.ai) I = monMinds(m, I); m.pmx = I.mx; m.pmz = I.mz; f(m, I, dt); spanStep(m, I, dt); monOnSpan(m, dt) } }
{ const f = simStep; simStep = (dt, I) => { f(dt, I); fenced('bridges', spansStep, dt); fenced('natural ways', natStep, dt) } }
{ const f = noiseOf; noiseOf = e => f(e) * (e.sp_ && e.ground ? 1.25 + .3 * e.sp_.rot : 1) }
{ const f = packEnt; packEnt = e => { const o = f(e); o.xr = packCross(e); return o } }
{ const f = unpack; unpack = (o, full) => { f(o, full); const e = G.ents.find(x => x.id == o.i); if (e) unpackCross(e, o.xr) } }
{ const f = logic; logic = dt => { fenced('bridges fx', spansFx, dt); return f(dt) } }
{ const f = fxHook; fxHook = e => { if (e.type == 'snag') return natEv(e); if (e.type == 'span') { const S = SPANS[e.i]; if (!S) return; if (!G.host) spanEv(e); if (e.k == 'g') { S.sg = 1; S.sgT = 0 } else spanSound(S, e); return } return f(e) } }
function spanSound(S, e) {
  const p = spMid(S, e.n != null ? -S.hl + (e.n + .5) * S.p : e.j != null ? -S.hl + .5 + (e.j + .5) * S.rs : 0);
  if (e.k == 'b') sfx('crackb', p, e.v == 1 ? .9 : .5); else if (e.k == 'r') { sfx('crackb', p, .7); sfx('thud', p, .4) }
  else if (e.k == 'c') { sfx('crackb', p, 1.6); sfx('spfall', p, 1.5); const m = G.me; if (m) FX.shake = max(FX.shake, .5 * exp(-dist(p, m.pos) / 12)) }
}
