/* ===== The aim dot =====
   The one piece of play UI the owner asked for: a small crisp dot where your current action will land.
   Gun: where the shot hits (shotgun: a faint ring for how wide it still counts at that distance).
   Thrown things: where the throw comes down, from the same physics the item flies with (bodyStep).
   Melee, claws and clubs: the end of your reach, or the person a blow would lock on to (the creature's aim assist).
   It turns ember orange when the action would hit someone. Hunters and the creature alike; first and third person;
   mouse, pad and touch. Drawn as a DOM element over the canvas, positioned each frame from the camera. */
const AIMD = {el: null, ring: null, x: -1, y: -1, s: 0};
function aimDotEl() {
  if (AIMD.el) return AIMD.el;
  const d = document.createElement('div'), r = document.createElement('div');
  d.id = 'aimdot'; r.id = 'aimring';
  d.style.cssText = 'position:fixed;left:0;top:0;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#ece5d6;box-shadow:0 0 0 1.25px rgba(13,9,7,.78),0 0 3px rgba(13,9,7,.5);pointer-events:none;z-index:5;opacity:0;transition:opacity .15s,background-color .12s;will-change:transform';
  r.style.cssText = 'position:fixed;left:0;top:0;border-radius:50%;border:1px solid rgba(236,229,214,.32);box-shadow:0 0 0 1px rgba(13,9,7,.25);pointer-events:none;z-index:5;opacity:0;transition:opacity .15s;will-change:transform';
  document.body.append(r, d); AIMD.el = d; AIMD.ring = r; return d;
}
/* Throwing is aim and release: hold Aim (right mouse, the aim trigger, the touch Throw button) and the dot follows the
   arc to where it will come down; let go to throw. A gun in a hunter's hands still aims down the sights instead. */
function throwAimDown(gun) {
  const m = G.me, t = m && thrown(m), al = m && alive(m);
  IN.thg = gun && t && t.ammo > 0 ? performance.now() : 0;
  IN.thw = !!(al && (t && (m.mon || !(t.ammo > 0) || IN.thg) || m.mon && m.state == 'hold'));
  /* the creature with empty hands: Aim is its grab (46c-monster-combat) */
  if (al && m.mon && !m.tool && m.state != 'hold' && m.state != 'kill') { IN.e.grab = 1; IN.d.grab = 1 }
}
/* a loaded gun goes only on a deliberate hold of the touch Throw button: a stray tap next to Run and Jump must never
   throw away the best thing you have (critic round 1) */
function throwAimUp() {
  IN.d.grab = 0; if (!IN.thw) return;
  const g = IN.thg; IN.thw = 0; IN.thg = 0;
  if (g && performance.now() - g < 380) { say('Hold Throw, then let go, to throw a loaded gun away.', 2.2); return }
  IN.e.thr = 1;
}
/* what a throw would throw: what is in your hands, else (a person) the torch or flashlight (owner message 83: the
   secondary button throws every held thing) */
const thrown = e => e.tool || (!e.mon && e.lt) || null;
const throwAiming = e => !!(IN.thw && (IN.rmb || IN.thl) && (thrown(e) || e.mon && e.state == 'hold'));
/* the aim the next input will carry (same as readInput) */
function aimNowDir(e) {
  if (!CAMV.D) return aimDir(e);
  /* a hunter: from the eyes to what the middle of the screen covers (88-weapons huntAimAt), first or third person */
  const D = CAMV.Da || CAMV.D, O = CAMV.pos, eye = aimEye(e);
  if (!e.mon) return norm(sub(huntAimAt(e, O, D), eye));
  const tg = monAimAt(e, O, D), v = sub(tg, eye);
  const y = atan2(v[0], v[2]), p = clamp(atan2(v[1], hypot(v[0], v[2])), -1.3, 1.3);
  return [sin(y) * cos(p), sin(p), cos(y) * cos(p)];
}
/* distance along a ray to the first solid thing, or null. Trunks are exact (rayTrunks, every piece of the real trunk);
   the ground and props are stepped and refined to a few cm. Shots use it too (40-sim fire), so the dot and the bullet
   stop at the same trunk */
const groundAt = p => p[1] < terrainH(p[0], p[2]) || propHit(p, 0);
function solidRay(o, d, maxT) {
  /* a bad ray (NaN from a degenerate aim) must never spin the step loop forever */
  if (!isFinite(o[0] + o[1] + o[2] + d[0] + d[1] + d[2] + maxT)) return null;
  const tr = rayTrunks(o, d, maxT); if (tr != null) maxT = tr;
  /* steps: fine near props (a cell with none has none within 1.2 m of it), longer high above open ground */
  const hl = max(.05, hypot(d[0], d[2]));
  let prev = 0;
  for (let t = .4; ; ) {
    const p = madd(o, d, t), above = p[1] - terrainH(p[0], p[2]);
    if (above < 0 || propHit(p, 0)) { let a = prev, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (groundAt(madd(o, d, m))) b = m; else a = m } return b }
    if (t >= maxT) break;
    prev = t;
    t = min(maxT, t + (propsAt(p[0], p[2]).length ? .22 : min(1.1 / hl, max(.3, above * .6))));
  }
  return tr;
}
/* first solid thing along a ray: terrain, rocks/props, trunks, people. {p, t, who} */
function aimRay(o, d, maxT, skip, wide = .35) {
  let who = null, bt = maxT;
  for (const e of G.ents) {
    if (e === skip || !alive(e) || e.state == 'held') continue;
    const top = e.mon ? (e.state == 'down' ? .8 : 3.1) : e.state == 'crawl' || e.state == 'down' || e.prone ? .45 : 1.75;
    const [q, t] = raySeg(o, d, add(e.pos, [0, .15, 0]), add(e.pos, [0, top, 0]));
    if (q < (e.mon ? .75 : wide) && t > .3 && t < bt) { bt = t; who = e }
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
    for (const e of G.ents) {
      if (e.id == by || !alive(e) || (hitsMon ? !e.mon : e.mon)) continue;
      const Ht = e.mon ? 3.2 : e.state == 'crawl' || e.state == 'down' ? .6 : 1.8, rd = (e.mon ? .9 : .42) + (rad > .25 ? .45 : 0);
      if (q[1] > e.pos[1] - .1 && q[1] < e.pos[1] + Ht + .1 && hypot(q[0] - e.pos[0], q[2] - e.pos[2]) < rd) return {p: q, who: e};
    }
  }
  return {p: ce(), who: null};
}
/* what your current action would hit: {p, ring (metres), who} */
function aimPoint(e) {
  const d = aimNowDir(e), t = e.tool || (throwAiming(e) ? thrown(e) : null), k = t ? t.k : null;
  if (e.mon) {
    const eye = add(e.pos, [0, 2.9, 0]);
    if (t && throwAiming(e)) {/* aiming a throw */const big = k == 'boulder', o = add(e.pos, [0, 3.1, 0]);
      /* launched as the throw launches it (40-sim): the axis across its path and a spin, a fork point first */
      return aimArc(madd(o, d, 1), add(mul(d, big ? 20 : 29), [0, big ? 3.5 : 2, 0]), big ? (t.s || .7) * .62 : (ROD[k] || [0, .1])[1], e.id, false, (ROD[k] || [.1])[0], pointFirst(k) ? d : [sin(e.look + 1.4), .2, cos(e.look + 1.4)], pointFirst(k) ? 0 : 8) }
    /* someone in its hands: Aim shows where they will come down if it throws them (46c monRelease) */
    if (e.state == 'hold') {
      const up = clamp(d[1], -.1, .55), h = norm([d[0], 0, d[2]]), s = MC.throwV;
      if (throwAiming(e)) return aimArc(add(holdPoint(e), mul(h, .4)), [h[0] * s * cos(up), 3 + s * sin(up), h[2] * s * cos(up)], .3, e.id, false);
      return {p: madd(eye, d, 6), who: null, none: 1};
    }
    /* claws or a club: the person it would lock on to, else the end of its reach. The lock holds on (a looser
       range and cone) until someone else is clearly better, so the dot never flickers between two people */
    let H = monTarget(e, t ? MA.range + .4 : MA.range, MA.cone, atan2(d[0], d[2]));
    const P = AIMD.lk != null ? G.ents.find(x => x.id == AIMD.lk) : null;
    if (P && P !== H && alive(P) && P.state != 'held' && P.state != 'pinned') {
      const v = sub(P.pos, e.pos), r = hypot(v[0], v[2]), c = r < 1.2 ? 1 : (v[0] * d[0] + v[2] * d[2]) / (r * max(.05, hypot(d[0], d[2])));
      if (r < (t ? MA.range + .4 : MA.range) + .9 && c > MA.cone - .14 && abs(v[1]) < 2.8) H = P;
    }
    AIMD.lk = H ? H.id : null;
    /* the dot sits on the body, not on a joint that bobs with every breath */
    if (H) return {p: add(H.pos, [0, lowBody(H) ? .3 : 1.22 * ((H.ap && H.ap.h) || 1), 0]), who: H};
    const r = aimRay(eye, d, t ? 3.4 : 3.8, e); return r;
  }
  const crawl = e.state == 'crawl';
  if (t && t.ammo > 0 && !(IN.thg && throwAiming(e))) {/* a gun (unless it is being thrown away): where the shot lands; the shotgun counts anything within .95 m of it */
    const sg = k == 'shotgun', o = aimEye(e), r = aimRay(o, d, (GUN[k] || GUN.revolver).range, e, sg ? .35 : .3);
    /* the ring: how wide the pattern is at that distance (88-weapons GUN cone), and the wobble of a bad grip */
    const bad = TWO[k] && (arms(e) < 2 || !!e.lt); r.ring = (sg ? GUN.shotgun.cone * r.t : 0) + (bad ? .06 * r.t : 0) + (shaky(e) ? .035 * r.t : 0); return r;
  }
  if (t && (useKind(e) == 'throw' || throwAiming(e))) {
    const o = add(e.pos, [0, crawl ? .5 : 1.6, 0]), sp = (arms(e) < 2 ? 10 : 15) * (1 + (strOf(e) - 1) * .73);
    /* a hunter's throw leaves the hand along the grip (40-sim launch, dropItem) */
    const W = e.rig && e.rig.w, gr = W && W.haR && W[e.hold && e.hold[1] && e.hold[1].r == 'tool' ? 'grR' : 'grL'];
    return aimArc(madd(o, d, .5), add(mul(d, sp), [0, 2.2, 0]), (ROD[k] || [0, .05])[1], e.id, true, (ROD[k] || [.1])[0], pointFirst(k) ? d : norm(gr || [sin(e.yaw), .1, cos(e.yaw)]), spinOf(k));
  }
  /* swinging something, or bare hands: the end of your reach */
  /* the blow's own test (88-weapons strikeAt): the dot is on what it would hit, or at the end of the reach */
  return strikeAt(e, aimEye(e), d, k || (e.lt ? e.lt.k : 'none'));
}
/* Your own creature in third person stands between the camera and what it goes for: a hunter right in front of it
   would be hidden behind its back, with the dot drawn on its fur. So where its body hides the person a blow is locked
   on to, anyone else in reach of sight (heat sight too), or the dot itself, it turns see-through there: a dithered,
   soft-edged hole that opens and closes in a moment (12-human drawMonster passes SEE to 13-charshader uSee).
   SEE.h: {id, p (world point), r (metres round it), k (0..1 open)}; at most 3 at a time. */
const SEE = {e: null, h: [], U: new Float32Array(12), Z: new Float32Array(12)};
function seeThrough(dt, me, a) {
  const on = me && me.mon && !S.fp && CAMV.pos && G.phase == 'play' && alive(me) && me.state != 'kill' && me.rig && me.rig.w && me.rig.w.che;
  SEE.e = on ? me : null; if (!on) { SEE.h.length = 0; return }
  const W = me.rig.w, cam = CAMV.pos, cand = [];
  if (a && a.p && !a.who) cand.push({id: 'dot', p: a.p, r: .4});
  for (const h of hunters()) if (alive(h) && h.state != 'held' && h.state != 'pinned' && dist(h.pos, me.pos) < 45)
    cand.push({id: h.id, p: add(h.pos, [0, h.state == 'crawl' || h.state == 'down' || h.prone ? .35 : .95, 0]), r: h === (a && a.who) ? 1.15 : 1});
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
  /* on a trunk the creature strikes nothing (it can only climb or leap off), so no dot there */
  const on = me && G.phase == 'play' && !G.winner && alive(me) && !paused && me.state != 'held' && me.state != 'pinned' && me.state != 'kill' && me.state != 'tree' && CAMV.hx && $('how').hidden;
  if (!on) { AIMD.a = null; seeThrough(dt, me, null); if (AIMD.s) { AIMD.s = 0; el.style.opacity = 0; AIMD.ring.style.opacity = 0 } return }
  /* phones (low quality) work out the target every other frame; the smoothing below hides it */
  const lo = typeof QUAL == 'object' && Q === QUAL.low, a = lo && (AIMD.n = (AIMD.n || 0) + 1) & 1 && AIMD.a ? AIMD.a : (AIMD.a = aimPoint(me));
  seeThrough(dt, me, a);
  const v = sub(a.p, CAMV.pos), z = dot(v, CAMV.D);
  if (z < .2 || a.none) { el.style.opacity = 0; AIMD.ring.style.opacity = 0; AIMD.s = 0; return }
  const W = canvas.clientWidth, H = canvas.clientHeight;
  const x = (dot(v, CAMV.rt) / (z * CAMV.hx) * .5 + .5) * W, y = (.5 - dot(v, CAMV.up) / (z * CAMV.hy) * .5) * H;
  /* a little smoothing so it glides instead of jittering; it snaps across big jumps */
  const jump = hypot(x - AIMD.x, y - AIMD.y), k = !AIMD.s ? 1 : me.mon ? 1 - exp(-(jump < 60 ? 24 : 16) * dt) : jump < 60 ? 1 - exp(-28 * dt) : 1;
  AIMD.x = lerp(AIMD.x, x, k); AIMD.y = lerp(AIMD.y, y, k); AIMD.s = 1;
  el.style.transform = `translate(${AIMD.x.toFixed(1)}px,${AIMD.y.toFixed(1)}px)`; el.style.opacity = .92;
  /* a target at the edge of reach must not make the dot flicker: once hot, it stays hot a moment */
  if (a.who && a.who.mon != me.mon) AIMD.hot = T0 + .18;
  const hot = AIMD.hot > T0; if (hot !== AIMD.h0) { AIMD.h0 = hot; el.style.backgroundColor = hot ? '#e8692b' : '#ece5d6' }
  const rp = a.ring ? a.ring / (z * CAMV.hy) * .5 * H : 0;
  if (rp > 5) { const R = AIMD.ring; R.style.width = R.style.height = (rp * 2).toFixed(1) + 'px'; R.style.marginLeft = R.style.marginTop = (-rp).toFixed(1) + 'px'; R.style.transform = el.style.transform; R.style.opacity = 1 }
  else AIMD.ring.style.opacity = 0;
}
