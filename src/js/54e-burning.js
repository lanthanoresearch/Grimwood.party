/* ===== Burning (owner message 272) =====
   "Make sure that you can burn if you step into a fire."
   Every flame on the ground counts: campfires, the small fires in the woods, those people made (54d), and a burning torch or flare
   that lies there (a small one). What is out, or only glows, does nothing.
   - e.brx: how long somebody has been in the flames (s; it fades again outside). The longer, the worse: running past singes a
     little, staying in kills within some seconds.
   - e.brn: how much longer their clothes burn (s). They catch after a moment in the fire, and go on when one is out of it. Down on
     the ground and rolling, in water or in heavy rain it is over sooner.
   - e.chr: how scorched skin and clothes are, 0..1. That stays for the night. Nothing of this bleeds.
   The host counts; brn and chr go to everybody with the person (70-net), and each page draws flames, smoke and soot from them.
   The creature burns too, and hates it: like the AI people it goes round a fire and not through. */
const BRN = {catch: .3, first: 2.2, max: 5, d0: 7, d1: 20, t1: 2, cloth: 4.5, roll: 3.5, mon: 7, body: 40};
/* the flames that burn now, on the host and every page: {p: on the ground, r, k: how strong} */
const BRF = {t: null, su: null, L: []};
function flamesNow() {
  if (BRF.t === G.t && BRF.su === G.setup) return BRF.L; BRF.t = G.t; BRF.su = G.setup; const L = BRF.L = [];
  for (const r of FIRES()) { const p = fireP(r); L.push({p: [p[0], p[1] - .35, p[2]], r: .5, k: 1, big: 1}) }
  for (const q of PLIGHTS) if (q.fire) L.push({p: [q.x, q.y, q.z], r: .44, k: 1, big: 1});
  for (const f of mfAll()) { const s = mfSize(f); if (s > .2) L.push({p: f.p, r: .30 + .16 * s, k: .6 + .4 * s, big: 1, f}) }
  for (const i of G.items) if (i.lit && !i.fly && (i.k == 'torch' || i.k == 'flare') && !(i.wL != null)) L.push({p: madd(i.p, itAxis(i), i.k == 'torch' ? .4 : .11), r: .17, k: .3});
  return L;
}
/* what of them can be in it: on their feet the feet, lying or thrown the body along its length */
function burnPts(e) {
  const W = e.rig && e.rig.w; if (e.mon ? e.state != 'dead' && e.state != 'down' : e.state == 'ok' && !e.prone || !W || !W.pel) return [e.pos];
  return [W.pel, W.che, W.hea, W.knL, W.knR].filter(Boolean);
}
/* how deep in the flames, 0..1 */
function inFlames(e) {
  let k = 0; if (e.mon && e.state == 'tree') return 0;
  for (const f of flamesNow()) {
    if (abs(f.p[0] - e.pos[0]) > 3 || abs(f.p[2] - e.pos[2]) > 3) continue; const R = f.r + (e.mon ? f.big ? .3 : .05 : .10);
    for (const p of burnPts(e)) { const y = p[1] - f.p[1], d = hypot(p[0] - f.p[0], p[2] - f.p[2]); if (y > -.7 && y < (f.big ? .95 : .3) && d < R) k = max(k, f.k * lerp(.35, 1, smooth(R, f.r * .45, d))) }
  }
  return k;
}
/* the host, every step (40-sim simStep) */
function burnStep(dt) {
  for (const e of G.ents) {
    if (e.out || e.off) continue; const k = inFlames(e); if (!k && !e.brx && !e.brn) continue;
    if (e.state == 'dead') { burnBody(e, k, dt); continue }
    if (e.kst) { e.brn = max(0, (e.brn || 0) - dt); e.brx = 0; continue }
    if (e.mon) { burnMon(e, k, dt); continue }
    const x0 = e.brx || 0, b0 = e.brn || 0; let hurt = 0;
    if (k) {
      e.brx = min(BRN.t1, x0 + dt * k); hurt = lerp(BRN.d0, BRN.d1, e.brx / BRN.t1) * k;
      if (x0 == 0 && k > .32) { hurt += 1.5 / dt; e.fl = 1; cancelAct(e); emit('snd', {n: 'hiss', p: e.pos, v: .5}); emit('snd', {n: 'hurt', p: e.pos, id: e.id, v: .8}) }   // the first lick of it
      if (e.brx > BRN.catch && !((e.wd || 0) > .3)) { e.brn = min(BRN.max, max(b0, BRN.first) + dt * 2); if (!b0) { emit('snd', {n: 'ignite', p: e.pos, v: .7}); e.scrN = 0; scream(e); e.fl = 1; e.stum = max(e.stum || 0, .5); cancelAct(e) } }
    } else e.brx = max(0, x0 - dt * .5);
    if (!k && b0) {
      const low = e.prone || e.state == 'crawl' || e.state == 'down' ? BRN.roll : 1, r = wxUnder(add(e.pos, [0, 1, 0])) ? 0 : wxAt().r;
      e.brn = (e.wd || 0) > .3 || e.wsw ? 0 : max(0, b0 - dt * low * (1 + 2.5 * smooth(.35, 1, r))); hurt += BRN.cloth;
      if (!e.brn) emit('snd', {n: 'snuff', p: e.pos, v: .7});
    }
    if (!hurt) continue;
    e.chr = min(1, (e.chr || 0) + hurt * dt / 60); e.hurtT = G.t; e.life -= hurt * dt;
    if (!(e.brT > G.t)) { e.brT = G.t + .8 + random() * .5; e.fl = max(e.fl || 0, .6); if (e.brn && !scream(e, .9)) emit('snd', {n: 'hurt', p: e.pos, id: e.id, v: .8}) }
    if (e.life <= 0 && e.state != 'held' && e.state != 'pinned') { e.chr = 1; e.by = null; killH(e, 'burn') }
  }
}
/* the creature: it flinches, turns away and roars, and its fur smoulders on for a moment */
function burnMon(m, k, dt) {
  if (k) {
    m.brx = (m.brx || 0) + dt; m.brn = min(3, max(m.brn || 0, 1.4) + dt); m.life -= BRN.mon * k * dt; m.chr = min(.45, (m.chr || 0) + dt * .06); m.hitT = G.t; m.slow = max(m.slow || 0, .5);
    if (!(m.brT > G.t)) { m.brT = G.t + 1.3; m.stag = max(m.stag || 0, .5); m.pain = (m.pain || 0) + 8; emit('snd', {n: 'growl', p: m.pos, id: m.id}); emit('snd', {n: 'hiss', p: m.pos, v: .6}); if (m.ai) { const f = flamesNow().reduce((a, f) => !a || dist2(f.p, m.pos) < dist2(a.p, m.pos) ? f : a, null); m.ai.dz = G.t + .6; m.ai.dy = atan2(m.pos[0] - f.p[0] + 1e-3, m.pos[2] - f.p[2]) } }
  } else { m.brx = 0; if (m.brn) { m.brn = (m.wd || 0) > .5 || m.wsw ? 0 : max(0, m.brn - dt); m.life -= BRN.mon * .35 * dt } }
  if (m.life > 0) return; const v = m.vic != null && G.ents.find(x => x.id == m.vic); if (v && m.state == 'kill') releaseVictim(m, v); else if (v && m.state == 'hold') monRelease(m, v, 'free');
  m.life = 0; setState(m, 'dead'); m.deadDir = 1; m.anim = null; m.ground = true; emit('mdead', {p: m.pos, id: m.id});
}
/* somebody dead, thrown or fallen into it: it burns as long as it lies there, for a while, and is black afterwards */
function burnBody(e, k, dt) {
  if (k && (e.brD = (e.brD || 0) + dt) < BRN.body) { e.brn = min(6, max(e.brn || 0, 2) + dt * 2); e.chr = min(1, (e.chr || 0) + dt * .14 * k) } else if (e.brn) e.brn = max(0, e.brn - dt * ((e.wd || 0) > .3 || e.wL != null ? 9 : 1)); e.brx = 0;
}

/* ---------- the AI ---------- */
/* round a fire, not through it, whatever they are after: where the way would pass too near, it bends to run past beside it */
function burnRound(e, I) {
  const l = hypot(I.mx, I.mz); if (l < .05) return; const v = hypot(e.vel[0], e.vel[2]); let b = null, bd = 1e9;
  for (const f of flamesNow()) {
    if (abs(f.p[1] - e.pos[1]) > 1.6) continue; const C = f.big ? e.mon ? 1.35 : .95 : .5/* (a torch that lies there) */, dx = f.p[0] - e.pos[0], dz = f.p[2] - e.pos[2], d = hypot(dx, dz); if (d > C + .5 + v * .55 || d > bd || d < .01) continue;
    /* what they want is this side of it, or it is the fire itself */
    const T = e.ai && e.ai.gT; if (d > C && (e.mon && e.ai && e.ai.mfs || T && (dist2(T, e.pos) < d - .2 || !e.mon && dist2(T, f.p) < .7))) continue;
    const a = (dx * I.mx + dz * I.mz) / l, s = (dx * I.mz - dz * I.mx) / l; if (d > C && a <= 0 || abs(s) > C + .02 || d <= C && a < -d * .5) continue; b = {dx, dz, d, s, C}; bd = d;
  }
  if (!b || !e.ai) return; if (!(e.ai.brU > G.t)) e.ai.brS = b.s >= 0 ? 1 : -1; e.ai.brU = G.t + .6;
  const C = b.C, t = atan2(b.dx, b.dz) + (b.d > C ? asin(clamp(C / b.d)) * 1.08 : PI / 2 + (1 - b.d / C) * 1.1) * -e.ai.brS; I.mx = sin(t) * l; I.mz = cos(t) * l;
  if (b.d < C + .6 && !e.mon) I.jump = 0;
}
/* on fire: out of it, and down to roll, unless the creature is right there */
function burnAI(e, A, I) {
  if (!(e.brn > 0) && !(e.brx > .05) || e.state != 'ok' && e.state != 'crawl') return; const fs = flamesNow().filter(f => f.big && dist2(f.p, e.pos) < f.r + .7);
  I.use = I.atk = I.thr = I.h = I.aim = 0; A.why = 'burning'; A.mfg = null;
  if (fs.length) { const f = fs[0], a = dist2(f.p, e.pos) < .05 ? e.yaw : atan2(e.pos[0] - f.p[0], e.pos[2] - f.p[2]); I.mx = sin(a); I.mz = cos(a); I.run = 1; I.stance = 0; A.wy = a; return }
  if (e.brn > .5 && !monsters().some(m => alive(m) && dist2(m.pos, e.pos) < 9)) { I.stance = 2; I.run = 0; I.mx = sin(G.t * 3 + e.id) * .5; I.mz = cos(G.t * 3 + e.id) * .5 } else I.run = 1;
}

/* ---------- how it looks ---------- */
/* flames and smoke on whoever burns, and the light of it (85 draw, from mfDraw); flame: its drawing of a flame */
function burnDraw(cam, LC, parts, dt, flame) {
  for (const e of G.ents) {
    const W = e.rig && e.rig.w; if (e.out || !W || !W.pel) continue; const on = e.brn > 0; if (on) e.brS_ = T0 + 7; else if (!(e.brS_ > T0 && e.brS_ < T0 + 8)) continue;
    const d = dist(e.pos, cam); if (d > 160) continue; const own = e === CAMV.hide, Z = e.mon ? 1.9 : 1, k = e.brk_ = damp(e.brk_ || 0, on ? smooth(0, 1.2, e.brn) : 0, 6, dt);
    const P = [[W.pel, .30], [W.knL, .23], [W.knR, .22], [W.che && mix3(W.pel, W.che, .7), .30], [W.elL, .18], [W.elR, .19], [W.shL, .18], [W.shR, .16]].filter(q => q[0]);
    if (k > .03) {
      P.forEach(([p, s], i) => { if (own && i > 2 && i != 4 && i != 5 || d > 40 && i > 3) return; const j = .7 + .3 * sin(T0 * (3 + i * .7) + e.id * 2 + i * 1.9), n = norm([cam[0] - p[0], 0, cam[2] - p[2]]); const q = madd(p, n, e.mon ? .52 : own ? 0 : i < 4 ? .14 : .07), z = s * Z * k * j * (own ? .5 : 1); q[1] -= z * .25; flame(q, z, e.id * 13 + i + 700);
        /* two more tongues beside it, so that cloth burns along its length and not like a candle */
        if (d < 25 && !own) { const l = [n[2], 0, -n[0]]; for (const g of [-1, 1]) flame(add(madd(q, l, g * z * .33), [0, g * z * .22, 0]), z * (.62 + .16 * sin(T0 * 4 + g * 2 + i)), e.id * 13 + i * 2 + 760 + g) } });
      /* through your own eyes: they lick up at the lower edge of the view */
      if (own) for (const s of [-1, 1, .25]) { const r = CAMV.rt, u = CAMV.up, f = cross(u, r); flame(add(madd(cam, f, .62), add(mul(r, s * (.36 + .05 * sin(T0 * 2.3 + s))), mul(u, -.60 + .05 * sin(T0 * 5 + s * 4)))), .27 * k, 731 + s * 10) }
      const F = flick(e.id + 700) * k * Z; LC.push({p: add(W.pel, [0, .5, 0]), c: [9 * F, 3.5 * F, F], r: 18, i: e.id * 13 + 699});
    }
    if (d < 60 && random() < dt * (on ? 16 : 7 * smooth(0, 7, e.brS_ - T0))) { const p = P[floor(random() * P.length)][0]; if (!(own && p[1] > W.pel[1] + .2)) part({p: add(p, [random() * .16 - .08, .12, random() * .16 - .08]), v: [WX.wd[0] * .4, .8 + random() * .5, WX.wd[1] * .4], life: 2.2, s: .09 * Z, gr: .4, t: 3, c: [.03, .028, .027, on ? .42 : .24]}) }
  }
}
/* how loud whoever burns near you crackles */
function burnHear(cam) { let k = 0; for (const e of G.ents) if (e.brn > 0 && !e.out) k = max(k, 1.3 * (1 - dist(e.pos, cam) / 18)); return k }
