/* ===== The aim dot =====
   The one piece of play UI the owner asked for: a small crisp dot where your current action will land. It sits in the
   middle of the screen, always, in third and first person, for a person and the creature (owner: "change the dot to
   where it's always pretty much the center of the screen"). It is honest because the action goes to it, not the other
   way round: the input carries the point in the world under it (aimUnder, I.at), and every blow, shot and throw is
   turned and thrown there (40b-aim-turn), whichever way the body was walking. A throw is worked out so that it comes
   down there (throwDir).
   - Ember orange: the action would hit someone (the same choice the blow itself makes: meleePick, monTarget).
   - Fainter: what it covers is out of reach, too far to throw to, or something nearer is in the way.
   - It leans a little (never more than AIMD.lean of the screen) toward whoever a blow would lock on to beside it, or
     toward what stops the shot or the throw.
   - Shotgun: a faint ring for how wide it still counts at that distance.
   Mouse, pad and touch. Drawn as a DOM element over the canvas. */
const AIMD = {el: null, ring: null, x: 0, y: 0, s: 0, lean: .055};
function aimDotEl() {
  if (AIMD.el) return AIMD.el;
  const d = document.createElement('div'), r = document.createElement('div');
  d.id = 'aimdot'; r.id = 'aimring';
  d.style.cssText = 'position:fixed;left:0;top:0;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#ece5d6;box-shadow:0 0 0 1.25px rgba(13,9,7,.78),0 0 3px rgba(13,9,7,.5);pointer-events:none;z-index:5;opacity:0;transition:opacity .15s,background-color .12s;will-change:transform';
  r.style.cssText = 'position:fixed;left:0;top:0;border-radius:50%;border:1px solid rgba(236,229,214,.32);box-shadow:0 0 0 1px rgba(13,9,7,.25);pointer-events:none;z-index:5;opacity:0;transition:opacity .15s;will-change:transform';
  document.body.append(r, d); AIMD.el = d; AIMD.ring = r; return d;
}
/* Throwing is aim and release: hold Aim (right mouse, the aim trigger, the touch Throw button) and the dot shows
   where it will come down; let go to throw. A loaded gun in a hunter's hands aims down the sights instead, on every kind of control;
   an empty one is thrown like a stick, but never by a mere tap (owner message 252): that is only the dry click of an empty gun. */
function throwAimDown() {
  IN.thT = performance.now(); IN.thE = 0;
  const m = G.me; IN.thw = !!(m && alive(m) && (m.fh ? m.fh.k == 'flare' : m.tool && (m.mon || !(m.tool.ammo > 0)) || m.mon && m.state == 'hold'));
  /* the creature with empty hands: Aim is its grab (46c-monster-combat) */
  if (m && m.mon && alive(m) && !m.tool && m.state != 'hold' && m.state != 'kill') { IN.e.grab = 1; IN.d.grab = 1 }
}
function throwAimUp() {
  IN.d.grab = 0; if (!IN.thw) return; IN.thw = 0;
  const m = G.me; if (m && !m.mon && !m.fh && m.tool && GUNS[m.tool.k] && performance.now() - (IN.thT || 0) < 260) { sfx('click', null, .6); return }
  IN.e.thr = 1;
}
const throwAiming = e => !!(IN.thw && IN.rmb && (inHand(e) || e.mon && e.state == 'hold'));
/* what the middle of the screen covers: the first solid thing or person past the body (in third person the camera is
   behind it: whatever stands between the two is not aimed at). {p, t (from the camera), who}. Worked out once per
   camera and moment: the input, the creature's aim and the dot all ask. */
const UNDER = {k: '', r: null};
function aimUnder(e, O = CAMV.pos, D = CAMV.D) {
  const k = O.map(v => v.toFixed(3)).join() + D.map(v => v.toFixed(4)).join() + e.id + '|' + G.t;
  if (UNDER.k == k) return UNDER.r;
  e = skinNow(e); const eye = add(e.pos, [0, e.mon ? 2.9 : e.state == 'crawl' ? .4 : eyeY(e, 1.45), 0]);
  const t0 = S.fp ? 0 : max(0, dot(sub(eye, O), D) + (e.mon ? .9 : .5)), r = aimRay(madd(O, D, t0), D, gunFar(e), e, e.mon ? .5 : .35, isPale(e) ? echoSees : null);
  UNDER.k = k; return UNDER.r = {p: r.p, t: r.t + t0, who: r.who, open: r.t > gunFar(e) - 1};
}
/* distance along a ray to the first solid thing, or null. Trunks are exact (rayTrunks, every piece of the real trunk);
   the ground and props are stepped and refined to a few cm. Shots use it too (40-sim fire), so the dot and the bullet
   stop at the same trunk */
const groundAt = p => p[1] < terrainH(p[0], p[2]) || propHit(p, 0) || inCar(p);
function solidRay(o, d, maxT) {
  const tr = rayTrunks(o, d, maxT); if (tr != null) maxT = tr;
  /* steps: fine near props (a cell with none has none within 1.2 m of it), longer high above open ground */
  const hl = max(.05, hypot(d[0], d[2]));
  let prev = 0;
  for (let t = .4; ; ) {
    const p = madd(o, d, t), above = p[1] - terrainH(p[0], p[2]);
    const car = above < 2.6 && carsNear(p, 4);
    if (above < 0 || propHit(p, 0) || car && inCar(p)) { let a = prev, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (groundAt(madd(o, d, m))) b = m; else a = m } return b }
    if (!(t < maxT)) break;   // (this way round a length that is no number ends it too)
    prev = t;
    t = min(maxT, t + (car ? .09 : propsAt(p[0], p[2]).length ? .22 : min((t < 90 ? 1.1 : 1.1 + (t - 90) * .006) / hl, max(.3, above * .6))));
  }
  return tr;
}
/* first solid thing along a ray: terrain, rocks/props, trunks, people. {p, t, who}. sees(e): false for somebody this page's player is
   not to learn of (87c echoSees): the dot would give them away */
function aimRay(o, d, maxT, skip, wide = .35, sees = null) {
  let who = null, bt = maxT;
  for (const e0 of G.ents) {
    const e = skinNow(e0); if (e0 === skip || e === skip || !alive(e) || e.state == 'held' || sees && !sees(e0)) continue;
    const top = e.mon ? (e.state == 'down' || monLies(e) ? .8 : 3.1) : e.state == 'crawl' || e.state == 'down' || e.prone ? .45 : 1.75 * sizeOf(e);
    const [q, t] = raySeg(o, d, add(e.pos, [0, .15, 0]), add(e.pos, [0, top, 0]));
    if (q < (e.mon ? .75 : wide) && t > .3 && t < bt) { bt = t; who = e0 } else if (e.mon) { const [h, k] = monRay(e, o, d, 0); if (h && k > .3 && k < bt) { bt = k; who = e0 } }
  }
  const t = solidRay(o, d, bt);
  if (t != null) return {p: madd(o, d, t), t, who: null};
  return {p: madd(o, d, bt), t: bt, who};
}
/* where a thrown thing comes down: the flight bodyStep (40-sim) gives it, step for step: a rod of two weighted ends
   (half length H along axis ax, spinning at w), drag .9985 and gravity 10.5 per 1/120 s, the same ground, trunks,
   walls and people. A trunk it glances off turns it the way bodyStep does (the speed into the bark comes back at .4
   and the speed along it at .7) and the arc flies on; a trunk or wall that stops it (it keeps less than .6 of its
   speed across the ground) is where the dot goes. Nothing here makes a sound or touches the item. */
function aimArc(p0, v0, rad, by, hitsMon, H = 0, ax = [1, 0, 0], w = 0) {
  const h = 1 / 120, sd = norm(cross(ax, [.3, .2, .9]));
  const a = madd(p0, ax, H), b = madd(p0, ax, -H), pa = madd(madd(a, v0, -h), sd, -w * H * h), pb = madd(madd(b, v0, -h), sd, w * H * h);
  const E = [[a, pa], [b, pb]], ce = () => mix3(E[0][0], E[1][0], .5);
  let hv0 = hypot(v0[0], v0[2]);
  for (let i = 0; i < 720; i++) {
    for (const [p, o] of E) { for (let k = 0; k < 3; k++) { const v = (p[k] - o[k]) * .9985; o[k] = p[k]; p[k] += v } p[1] -= 10.5 * h * h }
    for (let k = 0; k < 3; k++) { const [A] = E[0], [B] = E[1], x = sub(B, A), d = len(x) || 1e-4, f = (d - 2 * H) / d * .5; for (let j = 0; j < 3; j++) { A[j] += x[j] * f; B[j] -= x[j] * f } }
    let wall = 0;
    for (const [p, o] of E) {
      if (p[1] < surf(p[0], p[2], p[1] + .25) + rad) { const q = ce(); q[1] = max(q[1], surf(q[0], q[2], q[1] + .25) + rad * .5); return {p: q, who: null} }
      /* trunks as they really are: the bounce bodyStep gives each end */
      treesNear(p[0], p[2], t => { const k = trunkSlice(t, p, rad); if (!k) return; const X = p[0] - k.c[0], Z = p[2] - k.c[2], D = hypot(X, Z), R = k.r + rad; if (D < R && D > .01) { const v = sub(p, o), nx = X / D, nz = Z / D, vn = v[0] * nx + v[2] * nz; p[0] = k.c[0] + nx * R; p[2] = k.c[2] + nz * R; o[0] = p[0] - (v[0] - 1.4 * vn * nx) * .7; o[2] = p[2] - (v[2] - 1.4 * vn * nz) * .7; wall = 1 } });
      /* walls, fences and buildings */
      if (structAt(p[0], p[2])) { const c = [...p]; collide(c, rad); if (c[0] != p[0] || c[2] != p[2]) return {p: ce(), who: null} }
    }
    const q = ce(), vq = mul(sub(q, mix3(E[0][1], E[1][1], .5)), 1 / h), hv = hypot(vq[0], vq[2]);
    if (wall && hv < hv0 * .6) return {p: q, who: null, trunk: 1};
    hv0 = hv;
    for (const e0 of G.ents) {
      if (e0.id == by || !alive(e0) || (hitsMon ? !e0.mon : e0.mon)) continue; const e = skinNow(e0);
      const Ht = e.mon ? 3.2 : e.state == 'crawl' || e.state == 'down' ? .6 : 1.8 * sizeOf(e), rd = (e.mon ? .9 : .42) + (rad > .25 ? .45 : 0);
      if (q[1] > e.pos[1] - .1 && q[1] < e.pos[1] + Ht + .1 && hypot(q[0] - e.pos[0], q[2] - e.pos[2]) < rd) return {p: q, who: e0};
    }
  }
  return {p: ce(), who: null};
}
/* how thick a thrown thing is, as bodyStep has it */
const flyRad = t => t.k == 'boulder' ? (t.s || .7) * .62 : t.k == 'rock' && t.s ? t.s * .6 : (ROD[t.k] || [0, .05])[1];
/* what your current action would hit: {p (where it really lands), who, far (not what the dot covers: out of reach, or
   something in the way), lean (the dot leans toward p), ring (metres)} */
function aimPoint(e) {
  e = skinNow(e);
  const U = aimUnder(e), t = inHand(e), k = t ? t.k : null, crawl = e.state == 'crawl'; e.at = U.p;
  /* a throw: worked out to come down on the dot, then flown the way the item will fly */
  const thrown = (o, d, v, rad, mon, H, ax, w, ok) => { const r = aimArc(o, v, rad, e.id, mon, H, ax, w); if (r.who && !echoSees(r.who)) { r.p = U.p; r.who = null } r.far = !ok || dist(r.p, U.p) > max(1.3, .1 * dist(o, U.p)) && !(r.who && r.who === U.who); r.lean = r.far && ok; return r };
  if (e.mon) {
    if (t && throwAiming(e)) {
      const {o, sp, up, st} = throwHow(e), {d, ok} = throwAim(e), y = aimYaw(e);
      /* launched as the throw launches it (40-sim): the axis across its path and a spin, a fork point first */
      return thrown(madd(o, d, st), d, add(mul(d, sp), [0, up, 0]), flyRad(t), false, (ROD[k] || [.1])[0], POKE[k] ? d : throwAxis(k, y), POKE[k] ? 0 : throwSpin(k));
    }
    /* someone in its hands: Aim throws them (46c monRelease) */
    if (e.state == 'hold') {
      if (!throwAiming(e)) return {p: U.p, who: null, far: 1};
      const o = holdPoint(e), q = throwDir(add(o, [0, -.25, 0]), U.p, MC.throwV, 3, 0), up = clamp(q.d[1], MC.throwLow, .55), h = norm([U.p[0] - o[0], 0, U.p[2] - o[2]]), s = MC.throwV;
      return thrown(o, h, [h[0] * s * cos(up), 3 + s * sin(up), h[2] * s * cos(up)], .3, false, 0, [1, 0, 0], 0, q.ok);
    }
    /* claws or a club: the person it would lock on to, else what is in the middle of the screen */
    e.aimO = CAMV.pos; e.aimD = CAMV.D;
    if (e.state == 'tree') return {p: U.p, who: null};   // it leaps off to there
    const H = !t && e.ground && stompTarget(e) || monTarget(e, t ? MA.range + .4 : MA.range);
    if (H && echoSees(H)/* (never on somebody it does not see: 87c) */) return {p: alive(H) ? add(H.pos, [0, lowBody(H) ? .3 : 1.22 * sizeOf(H), 0]) : add(bodyMid(H), [0, .15, 0]), who: H, lean: H !== U.who};
    return {p: U.p, who: null, far: dist2(U.p, e.pos) > MC.reach + .8};
  }
  if (k == 'flaregun') return {p: U.p, who: U.who, far: U.open};   // up into the sky, or straight at something (54c)
  if (t && t.ammo > 0) {/* a gun: where the shot lands; the shotgun counts anything within .95 m of it */
    const sg = k == 'shotgun', o = add(e.pos, [0, crawl ? .4 : eyeY(e, 1.45), 0]), r = aimRay(o, aimFrom(e, o), GUN_R[k], e, sg ? .95 : .4);
    const bad = TWO[k] && (arms(e) < 2 || !!e.lt); r.ring = k == 'lmg' ? (MG.spread + MG.hot * (e.mgH || 0)) * r.t : sg ? .95 + (bad ? .13 * r.t : 0) : bad ? .13 * r.t : 0;
    if (!e.aim) r.ring = 0;   // (the circle of where it may go only while aiming: owner msg 308)
    /* (something beside you is in the way of the gun but not of your eyes) */
    r.far = !r.who && dist(r.p, U.p) > 1; r.lean = r.far && r.t < dist(o, U.p) - 1; return r;
  }
  if (t && (useKind(e) == 'throw' || throwAiming(e))) {
    const {o, sp, up, st} = throwHow(e), {d, ok} = throwAim(e);
    /* a hunter's throw leaves the hand along the grip (40-sim launch, dropItem) */
    const W = e.rig && e.rig.w, gr = W && W.haR && W[e.hold && e.hold[1] && e.hold[1].r == 'tool' ? 'grR' : 'grL'];
    return thrown(madd(o, d, st), d, add(mul(d, sp), [0, up, 0]), flyRad(t), true, (ROD[k] || [.1])[0], POKE[k] ? d : norm(gr || [sin(e.yaw), .1, cos(e.yaw)]), POKE[k] ? 0 : k == 'rock' ? 2 : 11, ok);
  }
  /* swinging something, or bare hands */
  const W = WPN[k || (e.lt ? e.lt.k : 'none')] || WPN.none, H = meleePick(e, W);
  if (H) return {p: add(H.pos, [0, H.mon && monShown(H) ? 1.8 : lowBody(H) ? .3 : 1.22 * sizeOf(H), 0]), who: H, lean: H !== U.who};
  return {p: U.p, who: null, far: dist(U.p, add(e.pos, [0, 1.2, 0])) > W.r * reachOf(e) + .4};
}
/* Your own creature in third person stands between the camera and what it goes for: a hunter right in front of it
   would be hidden behind its back, with the dot drawn on its fur. So where its body hides the person a blow is locked
   on to, anyone else in reach of sight (heat sight too), or the dot itself, it turns see-through there: a dithered,
   soft-edged hole that opens and closes in a moment (12-human drawMonster passes SEE to 13-charshader uSee).
   SEE.h: {id, p (world point), r (metres round it), k (0..1 open)}; at most 3 at a time. */
const SEE = {e: null, h: [], U: new Float32Array(12), Z: new Float32Array(12)};
function seeThrough(dt, me, a) {
  const on = me && me.mon && monShown(me) && !S.fp && CAMV.pos && G.phase == 'play' && alive(me) && me.state != 'kill' && me.rig && me.rig.w && me.rig.w.che;
  SEE.e = on ? me : null; if (!on) { SEE.h.length = 0; return }
  const W = me.rig.w, cam = CAMV.pos, cand = [];
  if (a && a.p && !a.who && !a.far) cand.push({id: 'dot', p: a.p, r: .4});
  for (const h of hunters()) if ((alive(h) || bodyThere(h)) && h.state != 'held' && h.state != 'pinned' && dist(h.pos, me.pos) < 45 && echoSees(h))
    cand.push({id: h.id, p: alive(h) ? add(h.pos, [0, h.state == 'crawl' || h.state == 'down' || h.prone ? .35 : .95, 0]) : add(bodyMid(h), [0, .15, 0]), r: h === (a && a.who) ? 1.15 : 1});
  const live = new Set();
  for (const c of cand) {
    const v = sub(c.p, cam), L = len(v); if (L < 1.5) continue;
    const d = mul(v, 1 / L);
    /* the ray to it passes through the creature's bulk (pelvis to chest to head, about a metre thick) on the way */
    let q = 9, t = 0; for (const [A, B] of [[W.pel, W.che], [W.che, W.hea]]) { const r = raySeg(cam, d, A, B); if (r[0] < q) { q = r[0]; t = r[1] } }
    if (!(t > .5 && t < L - .4 && q < 1.05 + c.r * t / L)) continue;
    live.add(c.id); let o = SEE.h.find(x => x.id == c.id); if (!o) SEE.h.push(o = {id: c.id, k: 0}); o.p = c.p; o.r = c.r;
  }
  for (const o of SEE.h) o.k = damp(o.k, live.has(o.id) ? 1 : 0, live.has(o.id) ? 14 : 7, dt);
  SEE.h = SEE.h.filter(o => o.k > .02 || live.has(o.id));
  /* the locked target first, then the nearest */
  SEE.h.sort((x, y) => (y.r - x.r) || (dist(x.p, cam) - dist(y.p, cam)));
}
/* the uniform for one creature being drawn: [dir to the hole centre, 1 - cos of its angular radius] x3, or zeros */
function seeU(e) {
  if (e !== SEE.e || !SEE.h.length || G.phase != 'play') return SEE.Z;
  const U = SEE.U; U.fill(0);
  SEE.h.slice(0, 3).forEach((o, i) => { const v = sub(o.p, CAMV.pos), L = len(v), ang = Math.atan(o.r * o.k / max(L, .5)); U.set([v[0] / L, v[1] / L, v[2] / L, 1 - cos(ang)], i * 4) });
  return U;
}
function aimDot(dt) {
  const el = aimDotEl(), me = G.me;
  const on = me && G.phase == 'play' && !G.winner && alive(me) && !paused && me.state != 'held' && me.state != 'pinned' && me.state != 'kill' && CAMV.hx && $('how').hidden && !mapUp(me);
  if (!on) { AIMD.a = null; seeThrough(dt, me, null); if (AIMD.s) { AIMD.s = 0; el.style.opacity = 0; AIMD.ring.style.opacity = 0 } return }
  /* phones (low quality) work out the target every other frame; the smoothing below hides it */
  const lo = typeof QUAL == 'object' && Q === QUAL.low, a = lo && (AIMD.n = (AIMD.n || 0) + 1) & 1 && AIMD.a ? AIMD.a : (AIMD.a = aimPoint(me));
  seeThrough(dt, me, a);
  /* the middle of the screen; leaning a little toward p when what it hits is not quite what the dot covers */
  const W = canvas.clientWidth, H = canvas.clientHeight, v = sub(a.p, CAMV.pos), z = dot(v, CAMV.D);
  let ox = 0, oy = 0;
  if (a.lean && z > .2) {
    ox = dot(v, CAMV.rt) / (z * CAMV.hx) * .5 * W; oy = -dot(v, CAMV.up) / (z * CAMV.hy) * .5 * H;
    const l = hypot(ox, oy), m = AIMD.lean * min(W, H); if (l > m) { ox *= m / l; oy *= m / l }
  }
  const q = AIMD.s ? 1 - exp(-9 * dt) : 1; AIMD.x = lerp(AIMD.x, ox, q); AIMD.y = lerp(AIMD.y, oy, q); AIMD.s = 1;
  el.style.transform = `translate(${(W / 2 + AIMD.x).toFixed(1)}px,${(H / 2 + AIMD.y).toFixed(1)}px)`; el.style.opacity = a.far && !a.who ? .5 : .92;
  const hot = !!a.who && a.who.mon != me.mon && (me.mon || monShown(a.who))/* somebody, for all one can tell (53e) */; el.style.backgroundColor = hot ? '#e8692b' : '#ece5d6';
  const rp = a.ring && z > .2 ? a.ring / (z * CAMV.hy) * .5 * H : 0;
  if (rp > 5) { const R = AIMD.ring; R.style.width = R.style.height = (rp * 2).toFixed(1) + 'px'; R.style.marginLeft = R.style.marginTop = (-rp).toFixed(1) + 'px'; R.style.transform = el.style.transform; R.style.opacity = 1 }
  else AIMD.ring.style.opacity = 0;
}
