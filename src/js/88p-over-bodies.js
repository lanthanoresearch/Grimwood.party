/* ===== A body is a thing in the way (owner message 248) =====
   Whoever lies dead (or knocked down) is stepped on and over, never walked through:
   - the feet stand on the body where it is, part by part (the rig asks surf() for the ground under each foot: 11-rig);
   - the hips rise a little and come down again over a stride, and it is slower going (moveBody, 40-sim). That rise is a soft
     hump round the body, so nothing is ever a wall: nobody is stopped, thrown up or pushed aside by one, in a doorway either;
   - at a run a foot now and then catches on it (RISK, 42b), a stumble mostly;
   - one body comes to lie on another (41-ragdoll).
   The shape is the one that blows and shots go by (88o: PARTS between the joints of the body as it lies), with thicknesses.
   It is worked out once for a body at rest, and only for people within a few steps of one: surf.bod holds those bodies while
   somebody's feet are placed and is null for all else that asks where the ground is (things, water, the AI, the camera).
   The host tells everybody how each body came to rest ('lay'), so that all step over the same one. */
const BODF = {
  part: {head: .095, torso: .125, 0: .045, 1: .045, 2: .07, 3: .07},   // how thick each part is
  reach: .34, up: .8, most: .3,                                        // the hump under the hips: how far out, how much of it, how high at most
  slow: .4, trip: 11,                                                 // slower on top of it; the chance of a trip, against that of a slope (RISK)
};
/* the bodies there are to step on, and the shape of one: [[A, B, radius], ...], its middle and how far it reaches */
let bodT = null, bodL = [];
const bodyLies = h => { if (h.mon || h.out || h.left || h.kst && h.state != 'dead') return 0; const r = h.rig && h.rig.rag; if (!r || r.lost || r.fly) return 0; return h.state == 'dead' ? (r.sleep || r.hit > .3 || r.under > G.t) && !(h.wL != null && h.wL - h.pos[1] > .5) : h.state == 'down' && h.lie != null && !(h.gp > .03) && r.hit > .3 };
function bodyShape(h) {
  const r = h.rig.rag, P = h.rig.w, s = h._bs; if (s && s.r === r && (s.t === G.t || s.z && r.sleep)) return s;
  const k = h.rig.k || 1, f = k * (1 + .35 * clamp(h.fat || 0, -.6, 1)), C = [];
  for (const [n, a, b] of PARTS) { if (typeof n == 'number' && !h.limb[n] || n == 'head' && h.headless || h.torn && n == 'torso' && a == 'pel') continue; if (P[a] && P[b]) C.push([P[a], P[b], BODF.part[n] * (n == 'head' ? k : f)]) }
  if (P.shL && P.shR) C.push([P.shL, P.shR, .085 * f]); if (P.hiL && P.hiR) C.push([P.hiL, P.hiR, .1 * f]);
  const c = [(P.pel[0] + P.che[0]) / 2, 0, (P.pel[2] + P.che[2]) / 2]; let R = 0, y0 = 1e9, y1 = -1e9;
  for (const [a, b, q] of C) for (const p of [a, b]) { R = max(R, hypot(p[0] - c[0], p[2] - c[2]) + q); y0 = min(y0, p[1] - q); y1 = max(y1, p[1] + q) }
  return h._bs = {id: h.id, r, t: G.t, z: r.sleep, C, c, R, y0, y1};
}
/* the bodies within a step of e, or null (most of the night: one look down a short list) */
function bodiesBy(e, m = 1.2) {
  if (bodT !== G.t) { bodT = G.t; bodL = G.ents ? G.ents.filter(bodyLies) : [] }
  let L = null;
  for (const h of bodL) {
    if (h === e || !h.rig.rag || !h.rig.w || !h.rig.w.pel || e.mon && h.state != 'dead') continue; const s = bodyShape(h);
    if (hypot(s.c[0] - e.pos[0], s.c[2] - e.pos[2]) > s.R + m || s.y0 > e.pos[1] + 1 || s.y1 < e.pos[1] - 1.2) continue; (L = L || []).push(s);
  }
  return L;
}
/* how high the ground is with the bodies in surf.bod on it (h: without them). y: from how high it is asked.
   surf.bodM: 0 a foot or a hand, the body as it is; 1 the hips, the soft hump; else (a slack body coming down) only what its
   parts are over the middle of already: what lies half inside is never thrown out */
function bodyTop(x, z, y, h) {
  const M = surf.bodM; let o = h;
  for (const s of surf.bod) {
    if (hypot(x - s.c[0], z - s.c[2]) > s.R + .4) continue;
    for (const [a, b, r] of s.C) {
      const X = b[0] - a[0], Z = b[2] - a[2], t = clamp(((x - a[0]) * X + (z - a[2]) * Z) / (X * X + Z * Z || 1)), d = hypot(x - a[0] - X * t, z - a[2] - Z * t), q = a[1] + (b[1] - a[1]) * t;
      if (M === 1) { if (d > r + BODF.reach || q > y + .75 || q + r < h + .02) continue; o = max(o, h + min(BODF.most, q + r - h) * BODF.up * smooth(r + BODF.reach, r * .4, d)) }
      /* (a sole is broad: beside the top of it a foot stands on that already, its toes do not go into the side) */
      else { const D = M ? d : max(0, d - .05); if (D < r && q < (M ? y - M : y + .3)) o = max(o, q + sqrt(r * r - D * D)) }
    }
  }
  return o;
}
/* the feet: moveBody for the place of the whole person, Rig.update for each foot, and for a slack body on another */
const bodWith = (L, m, f) => { const b = surf.bod, q = surf.bodM; surf.bod = L; surf.bodM = m; try { return f() } finally { surf.bod = b; surf.bodM = q } };
{ const f = moveBody;
  moveBody = (e, wx, wz, spd, acc, dt) => {
    const L = e.wsw || e.state == 'tree' ? null : bodiesBy(e); if (!L) { e.onB = 0; return f(e, wx, wz, spd, acc, dt) }
    return bodWith(L, 1, () => { const h = terrainH(e.pos[0], e.pos[2]); e.onB = e.ground ? clamp((bodyTop(e.pos[0], e.pos[2], e.pos[1], h) - h) / .16) : 0; return f(e, wx, wz, spd * (1 - BODF.slow * e.onB * (e.mon ? .4 : 1)), acc, dt) });
  } }
{ const f = Rig.prototype.update;
  Rig.prototype.update = function (e, dt, S) {
    layStep(e, this, dt);
    if (S !== surf) return f.call(this, e, dt, S);
    const slack = e.state == 'dead' || e.state == 'down', L = e.state == 'held' || e.state == 'pinned' || e.state == 'tree' || slack && this.rag && this.rag.sleep ? null : bodiesBy(e, slack ? .6 : 1.2);
    if (!L) f.call(this, e, dt, S);
    /* (a stomp: the sole goes down into the one it is meant for, 46c stompFoot) */
    else { const a = e.anim, Z = slack ? L.filter(s => s.z) : a && a.n == 'stomp' ? L.filter(s => s.id !== a.vid) : L; bodWith(Z.length ? Z : null, slack ? .35 * (this.k || 1) : 0, () => f.call(this, e, dt, S)) }
    layTell(e, this);
  } }
/* host: a foot caught on somebody lying there. Only at a run, and seldom */
{ const f = slopeFoot;
  slopeFoot = (e, dt) => {
    f(e, dt); if (!(e.onB > .4) || e.sfT > 0 || e.state != 'ok' || !e.ground || e.mon) return;
    const v = hypot(e.vel[0], e.vel[2]), ft = footingOf(e); if (random() > RISK.k * BODF.trip * smooth(3, 5, v) * slipK(e) * v * dt) return;
    e.sfT = RISK.wait; e.tripT = max(e.tripT || 0, 2); emit('snd', {n: 'grunt', p: e.pos, id: e.id});
    if (random() < .3 / ft) fall(e, 'trip');
    else { e.stum = 1; e.bal = min(.9, (e.bal || 0) + .5); e.balA = atan2(e.vel[0], e.vel[2]) }
  } }

/* ---------- where it came to rest is the same for everybody ----------
   Every page lets a body fall by itself. The host says once how it lies in the end; the others' settles into just that, no
   faster than a body slides. Struck or pushed again, it starts anew; on its way there nothing holds it up (r.lg), and once there (r.at) a
   foot close by does not wake it: it used to stay lying where it was when a monster stood over it. */
function layTell(e, g) {
  if (!G.host || e.state != 'dead' || !g.rag || solo()) return; const r = g.rag;
  /* (one that leans on a monster's foot may not sleep for a long while: how it leans is told once it keeps still. No oftener than once a second) */
  if (!r.sleep && !(r.calm > .4)) r.told = 0; else if (r.told !== (r.sleep ? 2 : 1) && !r.lost && !e.anH && !(r.tellT > T0 - 1) && G.phase == 'play') {
    /* (told as it leant on something, it may have moved a little more before it slept: then once again) */
    const b = bodyJoints(e, v2(e.pos)), was = r.told && r.tb; r.told = r.sleep ? 2 : 1; if (!b || was && b.every((v, i) => abs(v - was[i]) < 15)) return;
    r.tellT = T0; r.tb = b; emit('lay', {h: e.id, p: v2(e.pos), b});
  }
}

/* ---------- lying still, and for how long ----------
   A body that sleeps (41 ragStep) is not posed again (e.frozen) until something stirs it. Only once it sleeps, and never on its way to
   where the host's lies: fixed by the clock alone it stopped with a leg in the air, and on the others' pages half way from one pose to
   the other, stretched and half sitting. */
function bodySet(e) {
  const r = e.rig.rag; if (r ? r.sleep && !r.lg && !r.lost && !wDrift(e) : (e.deadT || 0) > 14 && !(e.stir > G.t)) e.frozen = 1;
}
/* every frame, for the dead: true while it lies fixed. What it lies on is looked at now and then: the bench smashed, the log broken, the
   other body dragged away, and it falls */
function bodyStill(e, dt) {
  if (!e.frozen || e.kept) return !!e.frozen;
  const r = e.rig.rag; if (!r) return true; if (!r.sleep || r.lg) { e.frozen = 0; return false }
  layTell(e, e.rig); if ((r.spT = (r.spT || 0) - dt) > 0) return true; r.spT = .2 + .1 * random();
  if (!G.host || bodyHeldUp(e, r)) return true;   /* (the host sees it and tells the others: each for itself, one fell and the other not) */
  emit('stir', {h: e.id}); bodyStir(e); return false;
}
/* is what held up each part of it as it came to rest still there? */
function bodyHeldUp(e, r) {
  const k = e.rig.k || 1, L = bodiesBy(e, .6), H = bodWith(L && L.filter(s => s.z), .35 * k, () => RAGK.map(q => surf(r.p[q][0] * k, r.p[q][2] * k, (r.p[q][1] + .35) * k)));
  if (!r.sup) { r.sup = H.map((h, i) => (r.p[RAGK[i]][1] - r.rad[RAGK[i]]) * k - h < .07 ? h : null); return true }
  return H.every((h, i) => r.sup[i] == null || h > r.sup[i] - .06);
}
/* it is loose again: limp, and it falls like anything else until it lies somewhere */
function bodyStir(e) {
  const r = e.rig && e.rig.rag; if (!r || e.kept || r.lost) return;
  e.frozen = 0; e.stir = G.t + 5; r.sleep = r.calm = r.still = r.lain = r.hit = r.at = 0; r.lg = r.sup = null; r.limp = 1; r.dT = min(r.dT || 0, .7);
  for (const q of RAGK) r.o[q] = [...r.p[q]];
}
function layGo(ev) {
  const e = !G.host && G.ents.find(x => x.id == ev.h), r = e && e.rig && e.rig.rag; if (!r || e.kept || e.state != 'dead' || !Array.isArray(ev.b) || ev.b.length != RAGK.length * 3 || !ev.b.every(fin) || !fin3(ev.p)) return;
  const k = e.rig.k || 1, to = {}; let m = 0, i = 0;
  for (const q of RAGK) { to[q] = [0, 1, 2].map(j => ev.p[j] / k + ev.b[i++] / 1e3); m = max(m, dist(r.p[q], to[q]) * k) }
  r.at = r.sleep = 1; r.sup = null; e.frozen = 0; if (m >= .02) r.lg = {to, t: 0, len: m > 6 ? 0 : clamp(m / 1.1, .35, 3)};
}
function layStep(e, g, dt) {
  const r = g.rag, L = r && r.lg; if (r && !r.sleep) r.at = 0; if (!L) { if (r) bodyKeepUp(e, r, dt);/* 46g */ return } if (!r.sleep || e.state != 'dead') { r.lg = null; return }
  /* from where each part is, at most as fast as a body slides; its bones keep their length on the way (straight from one pose to the
     other a turned body shrank to a bundle and grew again) and only the last bit goes just as the host has it */
  L.t += dt; const k = g.k || 1, end = !L.len || L.t > L.len + 1.5, left = max(L.len - L.t, .08), cap = 2.2 / k * dt * min(1, .25 + 3 * L.t), was = {}; let m = 0;
  for (const q of RAGK) { const a = was[q] = r.p[q], d = sub(L.to[q], a), l = len(d); m = max(m, l); r.p[q] = end || l < .004 ? [...L.to[q]] : madd(a, d, min(1, 2 * dt / left/* (slower towards the end) */, cap / l)) }
  if (!end && L.t < L.len * .8) for (let n = 0; n < 4; n++) ragBones(r, e);
  for (const q of RAGK) { const d = sub(r.p[q], was[q]), l = len(d), c = cap * 1.4; if (!end && l > c) r.p[q] = madd(was[q], d, c / l); r.o[q] = [...r.p[q]]; r.pp[q] = [...r.p[q]] }
  r.still = 0; if (end || m < .004) { r.lg = null; r.still = 1 }
}
/* what lies on a body that is moved wakes with it */
const bodyWake = ev => { const h = G.ents.find(x => x.id == ev.h), s = h && h.rig && h.rig.rag && h.rig.w.pel && bodyShape(h); if (s) for (const e of G.ents) if (e !== h && e.state == 'dead' && e.rig && e.rig.rag && e.rig.w.pel && !e.rig.rag.lost && hypot(e.rig.w.pel[0] - s.c[0], e.rig.w.pel[2] - s.c[2]) < s.R + .5) bodyStir(e) };
{ const f = fxHook; fxHook = e => { if (e.type == 'lay') return layGo(e); if (e.type == 'stir') { const h = !G.host && G.ents.find(x => x.id == e.h); if (h && h.state == 'dead') bodyStir(h); return } f(e); if (e.type == 'bhit') bodyWake(e) } }
