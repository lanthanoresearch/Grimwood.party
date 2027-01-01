/* ===== On the ground, falling and steep ground (owner messages 73 and 74) =====
   Host-side rules. 42-body.js has the balance, the knock-down and the struggle up; this file adds:
   - being on the ground as a state you can read and act on: you get your breath back, then you can try to get
     up (a try made too early fails); with a broken or lost leg (or no arm to push with) you cannot stand and
     crawl instead, and trying shows a failed attempt (groundInfo is what the HUD reads, 86b-ground-hud.js)
   - what you can hold down there: a torch is laid down beside you, still burning, and cannot be picked up
     again until you are on your feet
   - fall damage by impact speed, for people and (much less) for the creature
   - slopes: slower up a grade, a scramble on steep ground, sliding back down what is too steep to climb */

/* ---------- on the ground ---------- */

/* things you cannot hold lying down: they need a hand that is now on the ground */
const GROUND_NOHOLD = {torch: 1};

/* entering 'down' or 'crawl' (setState, 40-sim): the torch goes down beside you, still lit */
function groundEnter(e) {
  if (e.mon || !e.lt || !GROUND_NOHOLD[e.lt.k]) return;
  /* laid down rather than thrown: a little way out to the side, with almost no speed */
  const s = random() < .5 ? 1 : -1, side = [cos(e.yaw) * s, 0, -sin(e.yaw) * s];
  const it = dropItem(e, 'lt', [side[0] * .9 + e.vel[0] * .3, .6, side[2] * .9 + e.vel[2] * .3]);
  /* knocked off something: it flies out of the hand, turning over */
  if (it && e.tb) { it.v = [side[0] * (.7 + random()) + e.vel[0] * .8, 1.6 + random() * 1.2, side[2] * (.7 + random()) + e.vel[2] * .8]; it.w = 7 + 5 * random() }
}

/* a try to stand while you cannot: you push up on your arms, the leg will not take it, and you go back down */
function groundTryFail(e, why) {
  e.gtf = {t: 0, why};
  emit('snd', {n: random() < .5 ? 'grunt' : 'gasp', p: e.pos, id: e.id, v: .6});
}
/* each frame, people only (called at the top of downStep and the crawl step) */
function groundStep(e, I, dt) {
  if (e.gtf) { e.gtf.t += dt; if (e.gtf.t > 1.5) e.gtf = null }
  /* landing on the ground already down (thrown, knocked off something) hurts like any fall */
  if (e.landed) { fallHurt(e, e.landed, 1); e.landed = 0 }
  if (e.state == 'crawl') {
    /* the Get up button (jump) on a leg that cannot stand */
    if (I.jump && !e.gtf && !e.ai) groundTryFail(e, legs(e) < 2 ? 'leg' : 'arms');
    return;
  }
  /* down: a try before you have your breath back gets you up onto your elbows and no further, and you sink back */
  if (e.lie != null && I.jump && e.gwait > 0 && !(e.gf > 0) && !e.gtf && !e.ai) {
    e.gtf = {t: 0, why: 'early'}; e.gtry = (e.gtry || 0) + 1;
    emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .45});
  }
  if (e.gtf && e.gtf.why == 'early' && e.state == 'down') {
    if (e.gtf.t < .6) e.gp = min(.14, (e.gp || 0) + dt * .3);
    else if (!e.gtf.sank) {
      e.gtf.sank = 1; e.gf = .8; e.gpF = 0;
      /* trying does help a little */
      e.gwait = max(.2, e.gwait - .25);
    }
  }
}

/* what the HUD shows while you are on the ground (null when you are not):
   k: 'fall' (still falling / settling), 'wait' (getting your breath back, u 0..1), 'ready' (you can get up),
      'up' (getting up), 'fail' (a try just failed), 'leg' / 'arms' (you cannot stand: crawl) */
function groundInfo(e) {
  if (!e || e.mon || !alive(e)) return null;
  if (e.state == 'crawl') return {k: e.gtf ? 'nostand' : legs(e) < 2 ? 'leg' : 'arms', why: legs(e) < 2 ? 'leg' : 'arms'};
  if (e.state != 'down') return null;
  if (e.lie == null) return {k: 'fall'};
  if (e.gtf && e.gtf.why == 'early') return {k: 'early'};
  if (e.gf > 0) return {k: 'fail'};
  if (e.gwait > 0) return {k: 'wait', u: clamp(1 - e.gwait / max(.5, e.gw0 || 1))};
  if ((e.gp || 0) > .03) return {k: 'up', u: e.gp};
  return {k: 'ready'};
}

/* ---------- falls ---------- */
/* v: the speed you hit the ground at (m/s; gravity here is 17 m/s2 for people, so h = v*v/34).
   Small drops cost nothing; from about 2.6 m you go down; past 3.5 m a leg may break; about 9 m kills.
   body: you came down on your body, not your feet (already down, thrown): nothing takes the shock first */
const MFALL = {free: 9, down: 15};   // (m)
const monDrop = (e, v) => min(v * v / 40, max(0, (e.offY ?? 1e9) - e.pos[1]));
function fallHurt(e, v, body) {
  if (!(v > 0) || !alive(e)) return false;
  if (e.mon) {
    /* the creature's legs take far more. What counts is how far below the place it left it comes down (a leap of its own goes up before it comes down,
       and that is landed on purpose): nothing for the first MFALL.free metres, then it hurts, and from MFALL.down it goes down as well */
    const h = monDrop(e, v); if (h < MFALL.free) return false;
    hurtMon(e, pow(h - MFALL.free + .5, 1.3) * 12, null, 'fell');
    if (h > MFALL.down && e.state == 'ok') monTrip(e, norm([e.vel[0] + .01, 0, e.vel[2]]), min(1.6, .8 + (h - MFALL.down) * .1));
    return true;
  }
  const h = v * v / 34, h0 = body ? 2.2 : 2.6;
  if (h < h0) return false;
  const d = pow(h - (body ? 2 : 2.4), 1.35) * 9 * (body ? 1 : landK(e));
  e.life -= d; e.hurtT = G.t; e.lastHow = 'fell'; e.lastMon = null; fallBlood(e, d);
  e.dz = max(e.dz || 0, min(1.4, .3 + (h - h0) * .14));
  emit('snd', {n: 'land', p: e.pos, v: 1}); emit('snd', {n: h > 4.5 ? 'scream' : 'hurt', p: e.pos, id: e.id, v: .9});
  /* landing on your feet from high up: a leg gives way */
  if (!body && h > 3.5 && e.life > 0 && random() < clamp((h - 3.5) / 3)) {
    const i = 2 + (random() < .5 ? 0 : 1); if (okL(e, i)) breakLimb(e, i);
  }
  /* flat out from high up: the arm put out to stop it, or the leg under it (43b: bones, not blood) */
  if (body && h > 3.8 && e.life > 14 && random() < clamp((h - 3.8) / 4, 0, .8)) { const i = floor(random() * 4); if (okL(e, i)) breakLimb(e, i) }
  if (e.life <= 0) emit('snd', {n: 'crunch', p: e.pos});
  if (e.state == 'ok' && e.life > 0) {
    fall(e, 'trip');
    /* the body goes the way it was moving, and down into the ground */
    e.fallK = [e.vel[0] * .5, -.2, e.vel[2] * .5];
  }
  return true;
}

/* ---------- slopes ----------
   The ground's grade (rise per metre) is read from the terrain itself (steps, logs and rocks are the business of
   the step and ledge code in 42-body). Going up a grade costs speed in proportion; past a scramble you go on
   hands and feet; past what legs can climb you get nowhere and slide back. Downhill too steep, you slide and
   your balance goes. The creature is stronger: its limits are higher. */
const SLOPE = {
  h: {slow: .55, scram: .62, climb: .95, slide: 1.05},
  m: {slow: .35, scram: .9, climb: 1.35, slide: 1.5},
};
function slopeAt(x, z) {
  const d = .6, gx = (terrainH(x + d, z) - terrainH(x - d, z)) / (2 * d), gz = (terrainH(x, z + d) - terrainH(x, z - d)) / (2 * d);
  return [gx, gz];
}
/* Running over a slope (owner messages 222, 253, 254).
   Up it: only slower (slopeMove).
   Down it: no luck in it at all. Every stride is a little faster than the last (e.rush, 0..1.35), the steeper the sooner. From RUSH.warn
   on it shows: the arms go out, the view rocks, you hear it. Ease off or level ground takes it away again; whoever keeps running goes
   past 1, and head over heels.
   Side on to it: that is the risky one. An ankle turns or the feet go, by chance, by the metre run. Good boots and sure feet help with
   both, and nobody is at risk at a walk. It is a matter of footing (42-body slipK), and an ankle only twists when it is poor. */
const RUSH = {from: .12, gain: .62, fast: .4, warn: .5, ease: .8, walk: 1.8};
const RISK = {k: .012, wait: 12};
const slopeRisk = (side, v, sk) => RISK.k * smooth(3, 5, v) * sk * smooth(.2, .5, side);
/* what downhill running does to the pace: called for everybody's legs, also ahead of the host on your own page */
function slopeRush(e, down, running, dt) {
  const r = e.rush || 0, up = running && down > RUSH.from;
  e.rush = clamp(r + dt * (up ? RUSH.gain * (down - .08) * (.45 + .55 * min(1, slipK(e) * 1.6)) : running ? -RUSH.ease : -RUSH.walk), 0, slipK(e) < .06 ? .95 /* sure feet hold any pace */ : 1.35);
  return 1 + RUSH.fast * min(1, e.rush);
}
const rushWarn = e => smooth(RUSH.warn, 1, e.rush || 0);
/* The foot is caught and the rest goes on: down on your face where you are, not a leap (owner message 260). Most of the speed stays with
   the foot; what is left tips you over it, the head fastest (41-ragdoll ragStart gives the kick to the top of the body), and down, never
   up. Off the ground already (a roof gave way) nothing holds you back. -> the kick; the speed is taken off the person here */
const TRIP = {keep: .08, over: 1.1, down: -.6};
function tripK(e) {
  const v = hypot(e.vel[0], e.vel[2]), d = v > .8 ? [e.vel[0] / v, e.vel[2] / v] : [sin(e.yaw), cos(e.yaw)]; if (!e.ground) return [d[0] * 1.1, 0, d[1] * 1.1];
  e.vel = [e.vel[0] * TRIP.keep, min(0, e.vel[1]), e.vel[2] * TRIP.keep]; const k = TRIP.over * (.7 + .3 * smooth(1, 5, v)); return [d[0] * k, TRIP.down, d[1] * k];
}
function slopeFoot(e, dt) {
  if (e.ank > 0) {
    e.ank = max(0, e.ank - dt);
    /* a limp: every other step the knee gives */
    if (e.ground && hypot(e.vel[0], e.vel[2]) > .5 && e.rig && frac(e.rig.ph) < .5) e.land = max(e.land || 0, .27 * smooth(0, 4, e.ank));
  }
  e.sfT = max(0, (e.sfT || 0) - dt);
  const v = hypot(e.vel[0], e.vel[2]), on = e.state == 'ok' && e.ground && e.wL == null && v > 3 && !e.seat && e.pos[1] - terrainH(e.pos[0], e.pos[2]) < .3;
  if (!on) { e.sfg = null; return }
  /* down it, much too fast: head over heels */
  if ((e.rush || 0) > 1 && random() < dt * 14 * (e.rush - 1)) {
    const [gx, gz] = slopeAt(e.pos[0], e.pos[2]), g = hypot(gx, gz) || 1e-3, ux = e.vel[0] / v, uz = e.vel[2] / v; e.rush = 0; e.sfT = RISK.wait; e.sfg = null; e.tripT = max(e.tripT || 0, 2);
    e.life -= 5 + random() * 8; e.hurtT = G.t; e.lastHow = 'fell'; e.lastMon = null; emit('snd', {n: 'hurt', p: e.pos, id: e.id, v: .9}); emit('snd', {n: 'rustle', p: e.pos, id: e.id});
    e.dz = max(e.dz || 0, .5); fall(e, 'trip'); e.fallK = [ux * 1.6, TRIP.down, uz * 1.6]; e.sld = {t: .6, x: -gx / g, z: -gz / g, a: 4 * g / hypot(1, g)}; return;
  }
  const [gx, gz] = slopeAt(e.pos[0], e.pos[2]), ux = e.vel[0] / v, uz = e.vel[2] / v, q = e.sfg || (e.sfg = [0]);
  q[0] = damp(q[0], abs(gx * uz - gz * ux), 5, dt);
  if (e.sfT > 0) return; const ft = footingOf(e); const sk = slipK(e); if (random() > slopeRisk(q[0], v, sk) * v * dt) return;
  const g = hypot(gx, gz) || 1, dn = [-gx / g, -gz / g]; e.sfT = RISK.wait; e.tripT = max(e.tripT || 0, 2); e.sfg = null;
  const hurt = d => { e.life -= d; e.hurtT = G.t; e.lastHow = 'fell'; e.lastMon = null; emit('snd', {n: 'hurt', p: e.pos, id: e.id, v: .8}) }, stumble = () => { e.stum = 1; e.bal = min(.9, (e.bal || 0) + .55); e.balA = atan2(e.vel[0], e.vel[2]); emit('snd', {n: 'grunt', p: e.pos, id: e.id}) };
  emit('snd', {n: 'rustle', p: e.pos, id: e.id});
  const c = random();
  if (c < .5 && sk > .3) { const down = random() < .5 / ft; e.ank = max(e.ank || 0, 25 + random() * 20); hurt(8 + random() * 6); if (down) fall(e, 'trip'); else stumble() }
  else if (c < .6) { emit('snd', {n: 'grunt', p: e.pos, id: e.id}); hurt(1 + random() * 3); fall(e, 'trip'); e.fallK = [ux * .5 + dn[0] * 1.1, TRIP.down, uz * .5 + dn[1] * 1.1]; e.sld = {t: 1.3, x: dn[0], z: dn[1], a: 12 * g / hypot(1, g)} }
  else stumble();
}
/* the slide itself: the body is pushed down the slope, not the person (they go where the body goes); never faster than 4 m/s */
function slideStep(e, dt) {
  const L = e.sld, R = e.rig && e.rig.rag; if (!L) return; L.t -= dt; if (L.t <= 0 || e.state != 'down') { e.sld = null; return } if (!R) return;
  const k = e.rig.k || 1, u = R.p.pel, o = R.o.pel, v = ((u[0] - o[0]) * L.x + (u[2] - o[2]) * L.z) * 90 * k; R.still = 0; if (v > 4) return;
  const d = L.a * dt / 90 / k; for (const j of RAGK) { R.o[j][0] -= L.x * d; R.o[j][2] -= L.z * d }
}
/* moveBody (40-sim) calls this before the legs push: returns [wx, wz, spd] for the grade, and lets the body
   slide where it is too steep to stand */
function slopeMove(e, wx, wz, spd, dt) {
  if (!e.ground || e.wsw || e.state == 'tree' || e.seat || e.state == 'dead') { e.slope = 0; e.scram = damp(e.scram || 0, 0, 6, dt); return [wx, wz, spd] }
  /* up on a log or a deck, the ground far below has no say (a bank under it slid people off a log they walked along) */
  /* (nor has the drop behind somebody who has just climbed up over an edge: they stand where they came up, 45c) */
  const C = e.clS; if (C && hypot(e.pos[0] - C[0], e.pos[2] - C[2]) > 1.3) e.clS = null;
  if (e.clS || e.pos[1] - terrainH(e.pos[0], e.pos[2]) > .3) { e.slope = 0; e.scram = damp(e.scram || 0, 0, 6, dt); e.slid = 0; if (e.sv) e.sv = [0, 0]; return [wx, wz, spd] }
  const L = e.mon ? SLOPE.m : SLOPE.h, [gx, gz] = slopeAt(e.pos[0], e.pos[2]), g = hypot(gx, gz);
  let ux = gx, uz = gz;
  e.slope = g;
  const wl = hypot(wx, wz);
  let up = 0;
  if (wl > .05) {
    up = (gx * wx + gz * wz) / wl;
    /* and the grade a stride ahead, so a bank is met as a bank, not run halfway up at full speed */
    { const ax = e.pos[0] + wx / wl * .7, az = e.pos[2] + wz / wl * .7, [hx, hz] = slopeAt(ax, az), u2 = (hx * wx + hz * wz) / wl; if (u2 > up) { up = u2; ux = hx; uz = hz } }
    /* downhill at a run: faster and faster (slopeRush) */
    if (!e.mon) { const f = slopeRush(e, -up, spd > 3 && !e.crouch, dt); if (spd > 3) spd *= f }
    if (up > 0) {
      /* uphill: each step lifts you, so you go slower; past the scramble you are on hands and feet */
      const k = clamp(1 - up * L.slow / (e.mon ? 1 : footingOf(e)) - smooth(L.scram, L.climb, up) * .35, .12, 1);
      spd *= k;
      /* too steep to climb: the part of the push that goes up the slope gets nowhere */
      const no = smooth(L.climb - .08, L.climb + .1, up);
      if (no > 0) { const ul = hypot(ux, uz), nx = ux / ul, nz = uz / ul, a = (wx * nx + wz * nz) * no; wx -= nx * a; wz -= nz * a }
    }
  } else if (e.rush) slopeRush(e, 0, false, dt);
  /* on hands and feet (the rig leans the body into the slope and puts the hands down: 11-rig reads e.scram) */
  e.scram = damp(e.scram || 0, wl > .05 && up > 0 ? smooth(L.scram - .1, L.climb, up) : 0, 5, dt);
  /* too steep to stand on: the feet go, and the body slides down it. The slide is a speed of its own (e.sv) that
     builds down the grade and the legs cannot hold: their push is weakened and the slide is added to where they
     take the body, so it carries on until the ground levels out */
  const sl = smooth(L.slide - .1, L.slide + .25, g), sv = e.sv || (e.sv = [0, 0]);
  if (sl > 0 && g > 1e-3 && e.state != 'down') {
    const ux = -gx / g, uz = -gz / g, a = 9 * sl * (g / hypot(1, g));
    sv[0] += ux * a * dt; sv[1] += uz * a * dt;
    e.slid = (e.slid || 0) + dt * sl;
    /* people lose their footing on it (a slither, maybe a fall); the creature digs in */
    if (!e.mon && e.state == 'ok' && random() < dt * 2.5 * sl * (.3 + .9 * slipK(e))) {
      const s = .06 + .12 * sl, x = sin(e.balA ?? 0) * (e.bal || 0) + ux * s, z = cos(e.balA ?? 0) * (e.bal || 0) + uz * s;
      e.bal = hypot(x, z); e.balA = atan2(x, z);
    }
  } else e.slid = max(0, (e.slid || 0) - dt);
  /* friction: little while it is steep, and the slide runs out over a stride or two where it levels */
  const fk = exp(-(sl > 0 ? .5 + (1 - sl) * 2 : 3.5) * dt); sv[0] *= fk; sv[1] *= fk;
  if (hypot(sv[0], sv[1]) > .05) {
    const k = 1 - .65 * sl, tx = wx * spd * k + sv[0], tz = wz * spd * k + sv[1], tl = hypot(tx, tz);
    return tl > 1e-3 ? [tx / tl, tz / tl, tl] : [0, 0, 0];
  }
  return [wx, wz, spd];
}

/* lying on the ground you can only jab: a short weak poke with whatever you hold (no swings, no two-handed blows) */
function groundJab(e) {
  if (e.en < 6) { e.cd = .3; return }
  e.en -= 5; const t = e.tool;
  e.anim = {n: 'stab', t: 0, len: .55, sl: 1, w: t ? (okL(e, 1) ? 1 : 0) : 1, jab: 1};
  e.cd = .75;
  emit('snd', {n: 'whoosh', p: e.pos, v: .25});
}
