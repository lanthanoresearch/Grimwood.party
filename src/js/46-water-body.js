/* ===== Bodies in water: wading, currents, swimming, breath and drowning, things that float or sink =====
   Host-authoritative rules (no DOM, no GL) plus the client-side look of it (ripples, splashes, bubbles,
   the underwater view), which every client works out for itself from what it can see.

   The water itself comes from 33-water (waterInfo, waterDisturb, waterSplash, WATER_EV). Until that is in,
   wQ() falls back to waterAt() with no current, and tests can put a fake river in WB.fake.

   Entity fields (all people and the creature):
     wL      water surface y at the body, or null on dry land
     wd      how deep the body stands in it (m): surface minus feet, or the depth of the water when swimming
     wr      wd relative to the hip height (0 dry, ~.5 knee, 1 waist, ~1.3 chest)
     wp      how hard the current leans on you against your footing (0 nothing, 1 you are going, >1 swept)
     wsw     1 while swimming
     wcx,wcz the current at the body (m/s); wdx,wdz the share of it the body drifts with (fed to moveBody)
     under   0..1 how far the mouth is under water (audio reads G.me.under)
     brth    breath left in seconds (about 60 for people); drown 1 once it has run out under water
     wcar    1 while a body on the ground is being carried by the current
     wclb    climbing out at a bank, log or bridge: {t, a, b, e, yaw}
     wbob    how far a tired swimmer's head is slipping under (m) */

const WB = {fake: null, o: {L: 0, b: 0, d: 0, vx: 0, vz: 0, spd: 0, turb: 0, kind: 'creek'}, ev: [], uv: 0};

/* the water at (x,z): null on dry land, else {L surface, b bed, d depth, vx vz current, spd, turb, kind}.
   May return a shared object: copy what you keep. */
function wQ(x, z) {
  if (WB.fake) return WB.fake(x, z);
  if (typeof waterInfo == 'function') return waterInfo(x, z);
  const L = waterAt(x, z);
  if (L == null) return null;
  const o = WB.o, b = terrainH(x, z);
  o.L = L; o.b = b; o.d = max(0, L - b); o.vx = o.vz = o.spd = o.turb = 0; o.kind = 'creek';
  return o;
}
/* audio events for the sound side (33-water owns WATER_EV; until it exists they collect in WB.ev) */
function wEv(o) { const A = typeof WATER_EV != 'undefined' ? WATER_EV : WB.ev; A.push(o); if (A.length > 64) A.shift() }
const wDisturb = (x, z, s, r) => { if (typeof waterDisturb == 'function') waterDisturb(x, z, s, r) };
function wSplash(x, y, z, s, vx = 0, vz = 0) {
  if (typeof waterSplash == 'function') { waterSplash(x, y, z, s, vx, vz); return }
  /* stand-in until the water renderer brings its own spray: droplets thrown up and a little mist */
  wEv({t: 'splash', x, y, z, s});
  const n = 4 + floor(16 * min(1, s));
  for (let i = 0; i < n; i++) {
    const a = random() * TAU, u = random(), sp = (.6 + 2.2 * u) * (.4 + s);
    part({p: [x + cos(a) * .12, y + .02, z + sin(a) * .12], v: [cos(a) * sp * .45 + vx * .3, (1.2 + 3.2 * random()) * (.35 + s * .8), sin(a) * sp * .45 + vz * .3],
      g: 9.8, life: .45 + .5 * random(), s: .008 + .014 * random(), t: 4, c: [.10, .115, .125, .75]});
  }
  if (s > .25) for (let i = 0; i < 2 + s * 3; i++) part({p: [x + (random() - .5) * .4, y + .15, z + (random() - .5) * .4], v: [vx * .2, .35 + random() * .4, vz * .2], life: .9 + random() * .6, s: .25 + .3 * s, gr: .5, t: 3, c: [.05, .055, .06, .18 * s]});
}

/* ---------- the body as the water sees it ---------- */
/* hip and mouth height, the width the flow catches (legs, then the trunk), mass and volume, how deep the
   feet hang when swimming, breath, and where swimming starts and stops (relative to the hip) */
const WBODY_M = {hip: MJ.pel[1] * MK, mouth: 2.45, lw: .5, tw: .8, m: 280, V: .28, draft: 2.1, air: 150, swimIn: 1.4, swimOut: 1.26};
function wBody(e) {
  if (e.mon) return WBODY_M;
  const k = (e.ap && e.ap.h) || 1, b = e.ap ? e.ap.b || 0 : 0, key = k * 100 + b;
  if (e._wbk === key) return e._wb;
  const m = 72 * k * k * k * (1 + .2 * b);
  e._wbk = key;
  return e._wb = {hip: .93 * k, mouth: 1.58 * k, lw: .28 * k, tw: .4 * k * (1 + .15 * b), m, V: m / 985, draft: 1.25 * k, air: 60, swimIn: 1.32, swimOut: 1.2};
}
/* how hard a current of spd m/s at depth d leans on a standing body, against what its feet can hold:
   drag on the legs and trunk in the flow, footing reduced as the water lifts the body's weight off them */
function wPress(B, d, spd, foot = 1) {
  if (spd < .05 || d <= .02) return 0;
  const A = B.lw * min(d, B.hip) + B.tw * max(0, d - B.hip), F = 500 * A * spd * spd;
  const rr = d / B.hip, sub = .35 * clamp(rr) + .55 * clamp((rr - 1) / .6) + .1 * clamp((rr - 1.6) / .3);
  const N = max(B.m * 9.81 * .08, B.m * 9.81 - 9810 * B.V * sub);
  return F / (.55 * N * foot);
}
/* how much water slows the legs: barely at the ankle, much slower at the knee, very slow at the waist */
function wadeMul(e, run) {
  const r = e.wr || 0;
  if (r < .02) return 1;
  let f = 1 - .35 * smooth(.08, .55, r) - .3 * smooth(.5, 1, r) - .15 * smooth(.95, 1.3, r);
  if (run) f *= 1 - .2 * smooth(.15, .65, r);
  if (e.mon) f = 1 - (1 - f) * .55;
  return max(.12, f);
}
/* items: what slows a swimmer, and what floats */
const W_HEAVY = {rock: .78, bar: .8, revolver: .92, flash: .95, tq: .98, axe: .7, stick: .9, torch: .88};
const W_FLOAT = {torch: 1, stick: 1, tq: 1};

/* the mouth's height: from the posed body when there is one, else a guess from the stance */
function wMouth(e, B) {
  const W = e.rig && e.rig.w;
  if (W && W.hea && W.Rh && !e.rig.first) { const k = e.mon ? MK : (e.ap && e.ap.h) || 1, R = W.Rh; return W.hea[1] + (R[4] * (e.mon ? -.06 : -.03) + R[7] * (e.mon ? .2 : .09)) * k }
  const s = e.state;
  return e.pos[1] + (s == 'down' || s == 'dead' ? .15 : s == 'crawl' ? .35 : e.prone ? .22 : B.mouth * (e.crouch ? .72 : 1));
}

/* ---------- every sim step, for everyone alive ---------- */
function waterStep(e, dt) {
  const B = wBody(e), q = wQ(e.pos[0], e.pos[2]);
  if (!q) { waterDry(e, dt, B); return }
  const L = e.wL = q.L;
  e.wcx = q.vx; e.wcz = q.vz; e.wspd = q.spd; e.wturb = q.turb;
  /* standing (or lying) in it: how deep. Swimming: how deep the water is under you */
  const bed = e.wsw || !e.ground ? surf(e.pos[0], e.pos[2], e.pos[1] + .3) : e.pos[1];
  e.wd = max(0, L - (e.wsw ? bed : e.pos[1]));
  e.wr = e.wd / B.hip;
  const up = e.state == 'ok' || e.state == 'crawl';
  /* in and out of swimming */
  if (!e.wsw && up && e.ground && e.wr > B.swimIn && !e.wclb) { e.wsw = 1; e.ground = false; e.vel[1] = 0; e.wbob = 0; e.seat = null }
  else if (e.wsw && (L - bed) / B.hip < B.swimOut && !e.wclb) { e.wsw = 0; e.ground = true; e.pos[1] = bed; e.vel[1] = 0; e.wbob = 0; e.wd = L - bed; e.wr = e.wd / B.hip }
  if (e.wsw && !up) e.wsw = 0;
  /* the current against your footing */
  let p = 0;
  if (!e.wsw && e.ground && q.spd > .05) {
    p = wPress(B, e.wd, q.spd, footingOf(e));
    const v = hypot(e.vel[0], e.vel[2]);
    p *= (1 + .25 * clamp(v / 3)) * (1 + .3 * q.turb) * (e.crouch ? .85 : 1);
  }
  e.wp = p;
  e.wA = 1 - .35 * smooth(.3, 1.1, e.wr);
  e.wdx = e.wdz = 0;
  if (e.state == 'ok' && !e.wsw && p > .05) {
    const ca = atan2(q.vx, q.vz);
    if (!e.mon) {
      /* the river leans on you: you stagger the way it goes, surges catch you, and past what your feet can hold it takes you */
      const c = .45 * smooth(.2, 1.2, p);
      e.wdx = q.vx * c; e.wdz = q.vz * c;
      const wb = .95 * smooth(.3, 1.3, p);
      if ((e.bal || 0) < wb) { e.bal = damp(e.bal || 0, wb, 3, dt); e.balA = dampA(e.balA ?? ca, ca, 4, dt) }
      if (p > .35 && random() < dt * (.4 + 1.6 * q.turb) * min(1, p)) { e.bal = (e.bal || 0) + .12 + .3 * random() * min(1.5, p); e.balA = ca + (random() - .5) * .8 }
      if (p > 1.15 && random() < dt * (p - 1) * 2.5) {
        fall(e, 'stagger'); const k = 1.2 + .3 * min(p, 6);
        e.fallK = [sin(ca) * k, .1, cos(ca) * k]; e.vel[0] += q.vx * .4; e.vel[2] += q.vz * .4;
        emit('snd', {n: 'grunt', p: e.pos, id: e.id});
      }
    } else {
      /* the creature leans into it; only the strongest rapids shift or upend it */
      const c = .4 * smooth(.4, 2, p);
      e.wdx = q.vx * c; e.wdz = q.vz * c;
      e.stag = max(e.stag || 0, .5 * smooth(.6, 1.8, p));
      if (p > 2.4 && random() < dt * (p - 2.2) * .5) monTrip(e, [sin(ca), 0, cos(ca)], 1.1);
    }
  }
  /* face in the water? */
  const mouth = e.wsw ? L + .07 - (e.wbob || 0) - (e.wpl || 0) : wMouth(e, B);
  let un = smooth(-.02, .06, L - mouth);
  if (e.wHelp && G.t - e.wHelp.t < .4) un = 0;              // someone is holding your head up
  e.under = un;
  breathStep(e, dt, B);
  if (e.state == 'dead') return;
  /* a torch goes out when the hand holding it goes under */
  if (e.lt && e.lt.k == 'torch' && e.lt.lit && torchWet(e, L)) { e.lt.lit = 0; emit('snd', {n: 'snuff', p: e.pos}) }
  if (e.mon && e.tool && e.tool.k == 'torch' && e.tool.lit && (e.under > .5 || e.wsw && e.wr > 1.6)) e.tool.lit = 0;
}
function torchWet(e, L) {
  const W = e.rig && e.rig.w, h = e.hold && (e.hold[0] && e.hold[0].r == 'light' ? 0 : e.hold[1] && e.hold[1].r == 'light' ? 1 : -1);
  if (W && W.haL && h >= 0) return W['ha' + (h ? 'R' : 'L')][1] < L - .03;
  return e.under > .6 || e.state == 'down' && e.wd > .25;
}
function waterDry(e, dt, B) {
  if (e.wsw) { e.wsw = 0; if (e.state != 'dead') e.ground = false }
  e.wL = null; e.wd = e.wr = e.wp = 0; e.wdx = e.wdz = e.wcx = e.wcz = e.wspd = 0; e.wA = 1; e.under = 0; e.wbob = 0; e.wcar = 0;
  breathStep(e, dt, B);
}

/* held breath, panic breathing when you come up, and drowning once it runs out */
function breathStep(e, dt, B) {
  const MX = B.air;
  if (e.brth == null) e.brth = MX;
  if (e.under > .5) {
    e.uT = (e.uT || 0) + dt;
    const ex = 1 + (e.wsw ? .3 : 0) + (e.wfast ? .6 : 0) + (e.state == 'down' ? .4 : 0) + (e.wcar ? .5 : 0);
    e.brth = max(0, e.brth - dt * ex);
    if (e.brth <= 0) {
      if (!e.drown) emit('snd', {n: 'gasp', p: e.pos, id: e.id, v: .5});
      e.drown = 1; e.dT = (e.dT || 0) + dt;
      const d = (e.mon ? 22 : 4.5) + e.dT * (e.mon ? 4 : 1.1);
      e.life -= d * dt; e.hurtT = G.t; e.lastHow = 'drowned';
      if (!e.mon) e.dz = max(e.dz || 0, min(1.1, .25 + e.dT * .08));
      if (e.life <= 0) { if (e.mon) hurtMon(e, 1e4, null, 'drowned'); else killH(e, 'drowned') }
    }
  } else {
    if ((e.uT || 0) > 2.5 && e.state != 'dead') { emit('snd', {n: 'gasp', p: e.pos, id: e.id, v: clamp(e.uT / 25, .45, 1)}); e.pant = min(10, 1.5 + e.uT * .16 + (e.drown ? 3 : 0)) }
    e.uT = 0; e.drown = 0; e.dT = 0;
    /* the first breaths come fast and hungry */
    e.brth = min(MX, e.brth + dt * (3 + 6 * (1 - e.brth / MX)));
  }
  if (e.pant > 0 && e.state != 'dead') {
    e.pant -= dt; e.pnT = (e.pnT || 0) - dt;
    if (e.pnT <= 0 && e.under < .3) { e.pnT = .9 + random() * .5; emit('snd', {n: 'pant', p: e.pos, id: e.id, v: clamp(e.pant / 6, .4, 1)}) }
  }
}

/* ---------- swimming ---------- */
function swimStep(e, I, dt, wx, wz) {
  const M = e.mon, B = wBody(e), wl = hypot(wx, wz), want = wl > .1;
  e.crouch = false; e.prone = false; e.aim = false; e.seat = null; e.jp = 0;
  if (e.wclb) { climbStep(e, dt); return }
  const fast = want && I.run && !e.tired;
  e.wfast = fast ? 1 : 0;
  /* what you carry weighs you down; a lost arm or leg makes every stroke weaker */
  let load = 1, lim = 1;
  if (!M) {
    if (e.tool) load *= TWO[e.tool.k] ? .62 : W_HEAVY[e.tool.k] || .9;
    if (e.lt) load *= W_HEAVY[e.lt.k] || .92;
    if (e.helm) load *= .95;
    lim = (.35 + .65 * arms(e) / 2) * (.55 + .45 * legs(e) / 2);
    /* slow, effortful strokes: treading water costs a little, swimming more, a fast crawl a lot */
    const drain = (want ? (fast ? 8 : 2.6) : 1.1) * (2 - load) * (e.drown ? 2 : 1);
    e.en -= drain * dt;
    if (e.en <= 0) { e.en = 0; if (!e.tired) { e.tired = true; emit('snd', {n: 'pant', p: e.pos, id: e.id}) } }
    if (e.en > 28) e.tired = false;
  } else if (e.tool) load *= e.carryBig ? .5 : .85;
  let sp = M ? (fast ? 3.3 : 2.1) : e.tired ? .45 : fast ? 1.75 : 1.05;
  sp *= lim * load * (M ? 1 : 1 - .4 * clamp(1 - e.life / 60));
  /* the water carries a swimmer with it */
  e.wdx = (e.wcx || 0) * .92; e.wdz = (e.wcz || 0) * .92;
  /* held up by a teammate: towed along behind them */
  const hp = e.wHelp && G.t - e.wHelp.t < .4 && G.ents.find(x => x.id == e.wHelp.by);
  if (hp) { const v = sub(hp.pos, e.pos), d = hypot(v[0], v[2]); const k = d > 1.1 ? min(1.4, (d - 1.1) * 2) : 0; e.wdx = v[0] / (d || 1) * k + hp.vel[0] * .8; e.wdz = v[2] / (d || 1) * k + hp.vel[2] * .8; sp *= .5 }
  if (want) e.yaw = dampA(e.yaw, atan2(wx, wz), M ? 3 : 2.4, dt);
  else if (abs(wrapA(e.look - e.yaw)) > 1.3) e.yaw = dampA(e.yaw, e.look, 1.2, dt);
  /* out onto a bank, a log or a bridge */
  if (want && climbStart(e, wx, wz, B)) return;
  moveBody(e, wx, wz, sp, 1, dt);
  /* a tired swimmer's head slips under now and then; rapids push anyone under; drowning, you thrash */
  e.wbp = (e.wbp || 0) + dt * (e.drown ? 1.9 : .7);
  let bob = 0;
  if (!M && (e.tired || e.drown) && !hp) bob = .22 * smooth(.25, .85, sin(e.wbp * 2.1) * .5 + .5) * (e.drown ? 1.3 : 1);
  if (random() < dt * (e.wturb || 0) * (e.wspd || 0) * (M ? .05 : .2)) e.wdk = .5 + random() * (M ? .4 : 1.4);
  if (e.wdk > 0) { e.wdk -= dt; bob = max(bob, M ? .5 : .3) }
  e.wbob = damp(e.wbob || 0, bob, 6, dt);
  /* white water can roll a swimmer over and under */
  if (!M && !hp && (e.wspd || 0) > 2.4 && (e.wturb || 0) > .45 && random() < dt * .12 * e.wturb * (e.tired ? 2 : 1)) { fall(e, 'stagger'); e.fallK = [(e.wcx || 0) * .5, -.3, (e.wcz || 0) * .5] }
  /* hands full in deep water: a two-handed tool slips away when you go under */
  if (!M && e.under > .5 && e.tool && TWO[e.tool.k] && random() < dt * .25) dropItem(e, 'tool', [e.vel[0], -.5, e.vel[2]]);
  if (!M) { useStep(e, I, dt); miscKeys(e, I) }
  else if (I.g && e.tool) dropItem(e, 'tool');
}
/* the vertical part of moveBody for a swimmer: float with the head at the surface */
function swimFloat(e, dt) {
  const B = wBody(e), L = e.wL;
  if (L == null) { e.wsw = 0; e.ground = false; return }
  e.wpl = max(0, (e.wpl || 0) - dt * (1.1 + (e.wpl || 0)));     // a plunge comes back up
  const ty = L - B.draft - (e.wbob || 0) * .8 - (e.wpl || 0);
  const y0 = e.pos[1];
  e.pos[1] = damp(e.pos[1], ty, 5, dt);
  e.vel[1] = (e.pos[1] - y0) / max(dt, 1e-4);
  e.ground = false;
}
/* falling into deep water: the body goes in and under, the water catches it */
function wCatch(e) {
  if (e.wsw || e.state == 'dead') return false;
  const q = wQ(e.pos[0], e.pos[2]);
  if (!q) return false;
  const B = wBody(e), bed = surf(e.pos[0], e.pos[2], e.pos[1]);
  if ((q.L - bed) / B.hip < B.swimIn || e.pos[1] > q.L - B.draft) return false;
  const v = max(0, -e.vel[1]);
  if (e.state == 'ok' || e.state == 'crawl') { e.wsw = 1; e.wpl = min(v * .13, max(0, q.L - bed - B.draft - .15)) }
  else { e.pos[1] = max(bed, q.L - .35); e.ground = true; e.vel[1] = 0; return true }
  e.pos[1] = q.L - B.draft; e.vel[1] = 0; e.vel[0] *= .4; e.vel[2] *= .4; e.ground = false; e.landed = 0; e.wL = q.L;
  return true;
}
/* landing in shallow water hurts less the deeper it is */
function wCush(e) { const q = wQ(e.pos[0], e.pos[2]); return q ? 1 - .8 * smooth(.25, 1.2, q.L - e.pos[1]) : 1 }

/* climbing out: hands on the edge, pull up, a knee over, stand */
function climbStart(e, wx, wz, B) {
  const L = e.wL, d = norm([wx, 0, wz]), reach = e.mon ? 1.8 : 1.15;
  for (const r of e.mon ? [1.1, 1.6] : [.5, .8]) {
    const px = e.pos[0] + d[0] * r, pz = e.pos[2] + d[2] * r, top = surf(px, pz, L + reach + .1);
    if (top <= e.pos[1] + .35 || top - L > reach || top - L < -.2) continue;
    const bx = px + d[0] * (e.mon ? .9 : .4), bz = pz + d[2] * (e.mon ? .9 : .4), t2 = surf(bx, bz, top + .3);
    if (abs(t2 - top) > .35) continue;
    const qb = wQ(bx, bz);
    if (qb && qb.L - t2 > .35) continue;
    const c = collide([bx, t2, bz], e.mon ? .8 : .3);
    if (hypot(c[0] - bx, c[2] - bz) > .2) continue;
    e.wclb = {t: 0, a: [...e.pos], b: [bx, t2, bz], e: [px, top, pz], yaw: atan2(d[0], d[2])};
    e.yaw = e.wclb.yaw; e.vel = [0, 0, 0]; e.wv = [0, 0];
    emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .6});
    if (!e.mon) e.en -= 6;
    return true;
  }
  return false;
}
function climbStep(e, dt) {
  const C = e.wclb, len = e.mon ? .8 : 1.05 * (e.tired ? 1.5 : 1) * (!e.mon && arms(e) < 2 ? 1.6 : 1);
  C.t = min(1, C.t + dt / len);
  const u = smooth(0, .62, C.t), w = smooth(.38, 1, C.t);
  e.pos[0] = lerp(C.a[0], C.b[0], w); e.pos[2] = lerp(C.a[2], C.b[2], w);
  e.pos[1] = lerp(C.a[1], C.b[1], u);
  e.vel = [0, 0, 0]; e.ground = false; e.yaw = dampA(e.yaw, C.yaw, 8, dt);
  if (C.t >= 1) {
    e.wclb = null; e.wsw = 0; e.ground = true; e.pos = [...C.b]; e.getup = e.mon ? 0 : .3; e.wbob = 0;
    emit('snd', {n: 'step', p: e.pos, v: .6, s: 'water', id: e.id});
  }
}

/* ---------- on the ground in water: carried by the current, coming up to swim ---------- */
/* returns true while the water has the body (the normal getting-up waits) */
function waterDown(e, I, dt) {
  const q = wQ(e.pos[0], e.pos[2]);
  if (!q) { e.wcar = 0; e.wtum = 0; return false }
  const B = wBody(e), bed = surf(e.pos[0], e.pos[2], e.pos[1] + .5), depth = q.L - bed;
  if (depth < .2) { e.wcar = 0; e.wtum = 0; return false }
  const hp = e.wHelp && G.t - e.wHelp.t < .4 && G.ents.find(x => x.id == e.wHelp.by);
  /* a body lying in the flow catches it along its whole length */
  const thick = e.mon ? .6 : .3, A = (e.mon ? 2.6 : 1.7) * min(depth, thick), F = 500 * A * q.spd * q.spd;
  const lift = clamp(depth / thick), N = B.m * 9.81 * (1 - .9 * lift), grip = .6 * max(N, B.m * .5);
  const deep = depth / B.hip > (e.mon ? 1.2 : 1.05), carried = !hp && (F > grip || deep && q.spd > .25);
  e.wcar = carried ? 1 : 0;
  if (!carried && !deep) { e.wtum = 0; return false }
  e.wtum = (e.wtum || 0) + dt;
  const R = e.rig && e.rig.rag;
  if (hp) { const v = sub(hp.pos, e.pos), d = hypot(v[0], v[2]); if (d > 1) { e.pos[0] += v[0] / d * min(d - 1, 1.2 * dt); e.pos[2] += v[2] / d * min(d - 1, 1.2 * dt) } }
  else if (R && G.host) { const p = e.rig.lieInfo().pel; e.pos[0] = damp(e.pos[0], p[0], 6, dt); e.pos[2] = damp(e.pos[2], p[2], 6, dt) }
  else if (carried) { const k = clamp((q.spd - .3) / 1.5) * .8; e.pos[0] += q.vx * k * dt; e.pos[2] += q.vz * k * dt }
  e.pos[1] = deep ? max(bed, q.L - .35) : bed;
  e.lie = null; e.gp = 0; e.gf = 0;
  /* alive in deep water: after a moment under you find the surface and swim (later in white water, dazed or hurt) */
  if (deep && e.state == 'down') {
    const wait = e.mon ? 1 : 1.3 + 2.2 * q.turb * smooth(1.5, 3.5, q.spd) + 1.6 * min(1, e.dz || 0) + (e.stun || 0);
    if (e.wtum > wait && (q.spd < 2.4 || random() < dt * .6)) {
      setState(e, e.mon || canStand(e) ? 'ok' : 'crawl'); downReset(e);
      e.wsw = 1; e.ground = false; e.wtum = 0; e.wcar = 0; e.wbob = .15; e.vel = [q.vx * .8, 0, q.vz * .8];
      e.pos[1] = q.L - B.draft - .3; e.fallK = null;
      return true;
    }
  }
  return true;
}
/* the dead: they sink, settle on the bed, and only fast water moves them on */
function waterDead(e, dt) {
  const q = wQ(e.pos[0], e.pos[2]);
  if (!q) { e.wcur = 0; return }
  e.wL = q.L; e.under = 1;
  const fast = q.spd > .9 && q.d > .3, R = e.rig && e.rig.rag;
  e.wcur = fast ? 1 : 0;
  if (R && G.host && !e.frozen) { const p = e.rig.lieInfo().pel; e.pos[0] = damp(e.pos[0], p[0], 4, dt); e.pos[2] = damp(e.pos[2], p[2], 4, dt) }
  else if (fast) { const k = .22 * smooth(.9, 3, q.spd); e.pos[0] += q.vx * k * dt; e.pos[2] += q.vz * k * dt }
}
/* a body in the water that is still moving: do not freeze its ragdoll yet */
function wDrift(e) {
  const q = wQ(e.pos[0], e.pos[2]);
  if (!q) return false;
  if (q.spd > .9 && q.d > .3) return true;
  const W = e.rig && e.rig.w;
  return !!(W && W.pel && W.pel[1] > q.b + .35 && W.pel[1] < q.L + .5);
}

/* ---------- ragdolls in water (41 calls these): buoyancy, drag toward the flow, tumbling ---------- */
/* once a frame: the water under each particle, or null if the body is nowhere near water */
Rig.prototype.ragWaterPrep = function (e) {
  const r = this.rag, k = this.k || 1, p = r.p;
  let any = 0;
  for (const q of ['pel', 'hea', 'anL', 'anR', 'haL', 'haR']) if (wQ(p[q][0] * k, p[q][2] * k)) { any = 1; break }
  if (!any) return null;
  const W = this.wt || (this.wt = {L: {}, vx: {}, vz: {}, f: {}, sp: 0, tb: 0, dead: 0});
  const dead = W.dead = e.state == 'dead' ? 1 : 0;
  W.sp = 0; W.tb = 0;
  for (const q of RAGK) {
    const o = wQ(p[q][0] * k, p[q][2] * k);
    if (!o) { W.L[q] = null; W.f[q] = 1; continue }
    W.L[q] = o.L / k; W.vx[q] = o.vx / k; W.vz[q] = o.vz / k; W.sp = max(W.sp, o.spd); W.tb = max(W.tb, o.turb);
    /* under water, bodies slide over the bed in fast water instead of gripping it */
    const s = clamp((W.L[q] - p[q][1] + r.rad[q]) / (2 * r.rad[q]));
    W.f[q] = 1 - .8 * s * smooth(.3, 1.6, o.spd);
  }
  return W;
};
/* lungs float, limbs hang, the dead sink slowly; water drags every part toward its own speed */
const RAG_BUOY = {che: 1.14, spi: 1.04, pel: .98, hea: .96, nec: .96, top: .96};
Rig.prototype.ragWaterSub = function (W, h) {
  const r = this.rag, p = r.p, o = r.o, k = this.k || 1, g = 9.8 / k * h * h;
  for (const q of RAGK) {
    const L = W.L[q]; if (L == null) continue;
    const a = p[q], b = o[q], rad = r.rad[q], s = clamp((L - a[1] + rad) / (2 * rad));
    if (s <= 0) continue;
    const bu = W.dead ? .86 : (RAG_BUOY[q] ?? .9);
    a[1] += g * s * bu;
    /* drag: the particle's velocity relaxes toward the water's */
    const tx = W.vx[q] * h, tz = W.vz[q] * h, vx = a[0] - b[0], vy = a[1] - b[1], vz = a[2] - b[2];
    const rel = hypot(vx - tx, vy, vz - tz) / h * k, c = min(.22, (.018 + .022 * rel) * s);
    b[0] += (vx - tx) * c; b[1] += vy * c * 1.4; b[2] += (vz - tz) * c;
    /* white water throws a body about */
    if (W.tb > .05 && random() < .08) { const j = W.tb * W.sp * .0009 / k; a[0] += (random() - .5) * j; a[1] += (random() - .3) * j; a[2] += (random() - .5) * j }
  }
};

/* ---------- things in the water ---------- */
function waterItem(it, dt) {
  const q = wQ(it.p[0], it.p[2]);
  if (!q) { if (it.wf) { it.wf = 0; it.p[1] = surf(it.p[0], it.p[2], it.p[1] + .3) + .03; itemDirty(it) } return }
  const L = q.L, fl = W_FLOAT[it.k];
  /* a torch put into the water goes out */
  if (it.k == 'torch' && it.lit) { const hd = madd(it.p, itAxis(it), .3); if (hd[1] < L + .02 || it.wf) { it.lit = 0; emit('snd', {n: 'snuff', p: it.p}); itemDirty(it) } }
  if (it.fly && it.q) {
    /* falling or sinking: the water slows both ends; wood is pushed back up */
    const Q = it.q, cd = 1 - exp(-(fl ? 9 : 5) * dt);
    let wet = 0;
    for (const [P, O] of [[Q.a, Q.pa], [Q.b, Q.pb]]) {
      if (P[1] > L) continue;
      wet++;
      const v = sub(P, O);
      for (let i = 0; i < 3; i++) O[i] += v[i] * cd;
      if (fl) P[1] += 16.8 * min(1, (L - P[1]) * 5) * dt / 120;
    }
    if (fl && wet && it.p[1] < L + .05 && hypot(...(it.v || [0, 0, 0])) < 2.2 && (!it.wt0 || G.t - it.wt0 > .25)) {
      /* settled on the surface: from here it floats */
      it.fly = 0; it.q = null; it.thr = 0; it.v = null; it.wf = 1; it.p[1] = L;
      const a = atan2(it.d ? it.d[2] : 0, it.d ? it.d[0] : 1); it.d = [cos(a), 0, sin(a)]; it.lean = 0; itemDirty(it);
    }
    if (wet && !it.wt0) it.wt0 = G.t;
    return;
  }
  if (!fl) return;
  if (!it.wf && it.p[1] < L - .02 && q.d > .1) { it.wf = 1; it.lean = 0 }
  if (!it.wf) return;
  /* afloat: it rides the surface, goes where the water goes, swings round across the flow and bumps along banks */
  if (q.d < .07) { it.wf = 0; it.p[1] = surf(it.p[0], it.p[2], L + .3) + .03; itemDirty(it); return }
  const nx = it.p[0] + q.vx * dt * .85, nz = it.p[2] + q.vz * dt * .85, q2 = wQ(nx, nz);
  if (q2 && q2.d > .05) { it.p[0] = nx; it.p[2] = nz }
  it.p[1] = L + .012 * sin(G.t * 1.9 + it.id) - .01;
  if (q.spd > .1) {
    const a0 = atan2(it.d ? it.d[2] : 0, it.d ? it.d[0] : 1), fa = atan2(q.vz, q.vx) + PI / 2 * (it.id % 2 ? 1 : -1) * .7;
    const a = dampA(a0, fa, .25 * q.spd, dt); it.d = [cos(a), 0, sin(a)];
  }
  it._wt = (it._wt || 0) + dt;
  if (it._wt > .3) { it._wt = 0; itemDirty(it) }
}

/* ---------- network: what others need to see ---------- */
const packWater = e => e.wsw || e.under > .05 || e.drown || e.wclb ? [e.wsw ? 1 : 0, round((e.under || 0) * 10), e.drown ? 1 : 0, round((e.wbob || 0) * 100), e.wclb ? round(e.wclb.t * 100) : -1, e.wclb ? v2(e.wclb.e) : 0] : 0;
function unpackWater(e, a) {
  if (!a) { e.wsw = 0; e.under = 0; e.drown = 0; e.wbob = 0; e.wclb = null; return }
  e.wsw = a[0]; e.under = a[1] / 10; e.drown = a[2]; e.wbob = a[3] / 100;
  if (a[4] >= 0) { e.wclb = e.wclb || {t: 0}; e.wclb.t = a[4] / 100; e.wclb.e = a[5] } else e.wclb = null;
}
