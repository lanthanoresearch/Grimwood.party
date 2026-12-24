/* ===== The orbit camera =====
   One camera for looking at somebody from outside: spectating after you die, and the bodies at the end of the night
   (92e). It always looks at them; you turn it round them, up and down a little, nearer and further, and it has weight:
   it eases into a move and coasts a little after you let go. It never enters the ground, a trunk, a rock, a wall or the
   person, so indoors it stays in the room; leaves right in front of it melt away (nearR, 30-render).
   OC: aim (the point looked at), y and p (where it looks: yaw, pitch), d (how far), each following its wish (.yT .pT .dT);
   c is how far it may stand back right now. A flight (orbFly) moves the same few numbers from one view to another in one
   unbroken move, from high over the woods down to a body, or up over the trees and down again. */
const OC = {aim: [0, 0, 0], y: 0, p: -.3, d: 4, yT: 0, pT: -.3, dT: 4, c: 4, vy: 0, vp: 0, on: 0, fly: null, who: null, d0: 1.4, d1: 9, hold: 0};
const orbDir = (y, p) => [sin(y) * cos(p), sin(p), cos(y) * cos(p)];
const ORB_UP = .12, ORB_DN = -1.32;   // how far up and down it may look

/* what to look at on somebody, how near and how far the camera may go, and where it likes to be */
function orbSubject(e) {
  /* they went over the edge of the world: there is nobody to look at. The place they went from, from a few steps back,
     looking out and down after them into the mist */
  const L = orbLip(e); if (L) return {e, a: L.a, lip: 1, near: 1.4, far: 9, d: 3.8, p: -.34, face: L.y - PI, up: .02};
  const W = e.rig && e.rig.w, k = e.mon ? 1.9 : 1, lying = e.state == 'dead' || e.kept || e.state == 'down' || e.state == 'pinned';
  let a = [e.pos[0], e.pos[1] + (e.mon ? 1.7 : e.state == 'crawl' || e.prone ? .3 : e.crouch ? .75 : 1.12), e.pos[2]];
  if (W && W.pel && W.che) {
    if (lying || e.state == 'held' || e.state == 'tree') { a = mix3(W.pel, W.che, e.torn ? .4 : .55); if (lying) a[1] = max(a[1], terrainH(a[0], a[2]) + .22) }
    else a[1] = lerp(W.pel[1], W.che[1], .75);
  }
  /* under the water: from well above, so the surface shows them and not the sky */
  const w = lying && waterAt(a[0], a[2]); if (w != null && w !== false && w - a[1] > .15) return {e, a, lying, wet: 1, near: 1.6 * k, far: 7 * k, d: max(2.6 * k, w - a[1] + 1.5), p: -.98, up: -.62};
  return {e, a, lying, near: 1.25 * k, far: 8.5 * k, d: (lying ? e.torn ? 3 : 2.5 : 3.1) * k, p: lying ? -.5 : -.14};
}
/* what fades so that they can be seen (30-render uSee, seePlant): plants in a lane from the lens to them, posts and tables in
   a narrower one; ferns where they lie are pressed flat. While flying in (fly) the lane is wider, and if they are in a
   house its roof and walls open for the camera instead of filling the screen */
const ORB_BODY = ['hea', 'che', 'pel', 'knL', 'anL', 'knR', 'anR', 'haL', 'haR'];
/* where somebody dead went over the edge of the world (21c rimOver): the lip there, and the way out from it. null: they did not */
function orbLip(e) {
  if (e.state != 'dead' || !rimOver(e.pos)) return null;
  const q = rimBy(e.pos[0], e.pos[2]), r = hypot(e.pos[0], e.pos[2]) - q.j - .25, c = cos(q.a), s = sin(q.a);
  return {a: [c * r, q.y + .55, s * r], y: atan2(c, s)};
}
function orbSee(S, fly) {
  const a = S.a, W = S.e && S.e.rig && S.e.rig.w, k = S.e && S.e.mon ? 1.8 : 1, inn = fly && typeof enIn == 'function' && enIn(a[0], a[2]), d = OC.c;
  const lie = S.lying && W && W.pel ? ORB_BODY.map(q => W[q]).filter(Boolean) : null;
  if (lie && S.e.mon) lie.push(mix3(W.pel, W.knL, .5), mix3(W.pel, W.knR, .5), mix3(W.che, W.haL, .5), mix3(W.che, W.haR, .5));
  CAMV.see = {p: [a[0], a[1], a[2], (fly ? lerp(.95, 4.2, smooth(4, 34, d)) : .95) * k], k: [fly ? inn ? 2.6 : .7 : (S.e && S.e.torn ? .9 : .4) * k, fly ? inn ? 2.4 : .9 : 0, terrainH(a[0], a[2]) + .3], lie, meter: 0};
}
/* is there room for the camera from a, looking along D, up to d away? How far it can stand */
function orbRoom(a, D, d) {
  let k = sweep(a, madd(a, D, -d), .2) * d;
  /* the point itself is against something (a body slumped at a trunk, a wall): measure from a little nearer the camera */
  if (k < min(d, .9)) for (const s of [.35, .6]) { const q = madd(a, D, -s), g = terrainH(q[0], q[2]) + .25; if (q[1] < g) q[1] = g; const j = sweep(q, madd(a, D, -d), .16); if (j > 0) k = max(k, s + j * (d - s)) }
  return k;
}
/* a view of them with nothing in the way: the clearest side, theirs rather than the back of their head, close to yaw y0 */
function orbBest(S, y0, d, p, drop) {
  let best = y0, bs = -1e9; const n = 16, Y = [], R = [];
  for (let i = 0; i < n; i++) { Y[i] = y0 + i * TAU / n; R[i] = min(orbRoom(S.a, orbDir(Y[i], p), d), d) }
  for (let i = 0; i < n; i++) {
    const y = Y[i], D = orbDir(y, p), r = R[i];
    let sc = r / d * 4 - abs(wrapA(y - y0)) * .22 + (R[(i + 1) % n] + R[(i + n - 1) % n]) / d * .5;
    if (sc < bs - 1.6) continue;
    /* their head and hips in sight, not only the middle of them: nothing (a post, a trunk) right before either */
    const W = S.lying && S.e && S.e.rig && S.e.rig.w; if (W && W.pel) for (const b of [W.hea, W.pel]) if (b) { const q = [b[0], b[1] + .22, b[2]]; sc -= (1 - sweep(q, madd(S.a, D, -r), .07)) * 2.2 }
    /* and room to come down through, for a camera arriving from above */
    if (drop) sc += sweep(madd(S.a, D, -r * .9), madd(S.a, orbDir(y, -.95), -12), .25) * 1.1;
    /* nobody else standing in the way */
    for (const o of G.ents) if (o !== S.e && !o.out) { const x = o.pos[0] - S.a[0], z = o.pos[2] - S.a[2], l = hypot(D[0], D[2]) || 1, t = -(x * D[0] + z * D[2]) / l; if (t > .5 && t < d + 1 && abs(x * D[2] - z * D[0]) / l < (o.mon ? 1.6 : .75)) sc -= o.state == 'dead' ? .4 : 2 }
    if (S.face != null) sc += 2.4 * cos(wrapA(y - S.face - PI));   // (their face rather than a little more room)
    if (sc > bs) { bs = sc; best = y }
  }
  return best;
}
/* put it somewhere at once */
function orbSet(a, y, p, d) { Object.assign(OC, {aim: [...a], y, p, d, yT: y, pT: p, dT: d, c: d, vy: 0, vp: 0, fly: null, on: 1}) }
/* turning it (radians), and zooming (a factor) */
function orbTurn(dy, dp, dt) {
  OC.yT += dy; OC.pT = clamp(OC.pT + dp, ORB_DN, OC.up ?? ORB_UP);
  if (dt) { OC.vy = lerp(OC.vy, dy / dt, .35); OC.vp = lerp(OC.vp, dp / dt, .35) }
  OC.turned = 1;
}
function orbZoom(f) { OC.dT = clamp(OC.dT * f, OC.d0, OC.d1); OC.turned = 1 }
/* one frame, looking at S: [camera, direction] */
function orbStep(dt, S) {
  if (OC.fly) return orbFlight(dt);
  OC.e = S.e;
  OC.up = S.up ?? ORB_UP; OC.pT = min(OC.pT, OC.up);
  OC.d0 = S.near; OC.d1 = S.far; OC.dT = clamp(OC.dT, OC.d0, OC.d1);
  /* let go in the middle of a turn: it runs out softly */
  if (!OC.hold) { OC.yT += OC.vy * dt; OC.pT = clamp(OC.pT + OC.vp * dt, ORB_DN, OC.up); const q = exp(-4.5 * dt); OC.vy *= q; OC.vp *= q } else { const q = exp(-9 * dt); OC.vy *= q; OC.vp *= q }
  const f = 1 - exp(-13 * dt); OC.y += (OC.yT - OC.y) * f; OC.p += (OC.pT - OC.p) * f; OC.d *= pow(OC.dT / OC.d, 1 - exp(-9 * dt));
  OC.aim = mix3(OC.aim, S.a, 1 - exp(-10 * dt));
  const v = orbPlace(dt, S.near); if (S.e) orbSee(S); return v;
}
/* never inside somebody else (the creature walking up to the person you watch, someone standing behind them): the lens
   stands in front of them, or behind them when there is no room in front */
function orbFolk(a, D, c, near) {
  for (const o of G.ents) {
    if (o === OC.e || o.out || o.state == 'dead' || !o.pos) continue;
    const R = o.mon ? 1.55 : .55, x = o.pos[0] - a[0], z = o.pos[2] - a[2], l2 = D[0] * D[0] + D[2] * D[2]; if (x * x + z * z > (c + 3) * (c + 3)) continue;
    const y = a[1] - D[1] * c - o.pos[1]; if (y < -.3 || y > (o.mon ? 3.6 : 2.1) || l2 < 1e-4) continue;
    /* where the line back from the person to the lens goes into them and comes out again */
    const b = -(x * D[0] + z * D[2]) / l2, q = b * b - (x * x + z * z - R * R) / l2; if (q <= 0) continue;
    const t0 = b - sqrt(q), t1 = b + sqrt(q); if (c > t0 && c < t1) c = t0 > near * .7 ? t0 : t1;
  }
  return c;
}
/* where it can really stand: pulled in by what is behind it, and over the top of it when there is no room at all */
function orbPlace(dt, near) {
  let p = OC.p, D = orbDir(OC.y, p), r = orbRoom(OC.aim, D, OC.d);
  const least = min(OC.d, near * .85);
  for (let i = 0; i < 9 && r < least; i++) { p = max(ORB_DN, p - .14); D = orbDir(OC.y, p); r = max(r, orbRoom(OC.aim, D, OC.d)); if (p <= ORB_DN) break }
  OC.pp = OC.pp == null || !dt ? p - OC.p : damp(OC.pp, p - OC.p, p - OC.p < OC.pp ? 14 : 4, dt);
  D = orbDir(OC.y, max(ORB_DN, OC.p + OC.pp)); r = max(.55, orbRoom(OC.aim, D, OC.d) - .04);
  /* in at once (it must not go through things), out again without hurry; a look to both sides starts it early */
  for (const s of [-.22, .22]) r = min(r, max(r * .72, orbRoom(OC.aim, orbDir(OC.y + s, max(ORB_DN, OC.p + OC.pp)), OC.d)) + .5);
  OC.c = r < OC.c ? max(damp(OC.c, r, 16, dt || 1), min(OC.c, r)) : damp(OC.c, r, 3.2, dt || 1);
  OC.c = orbFolk(OC.aim, D, OC.c, near);
  const hard = orbRoom(OC.aim, D, OC.c); if (hard < OC.c) OC.c = max(.5, hard);
  const cam = madd(OC.aim, D, -OC.c), w = waterAt(cam[0], cam[2]), g = max(terrainH(cam[0], cam[2]) + .22, w != null ? w + .12 : -1e9);
  if (cam[1] < g) cam[1] = g;
  CAMV.hide = null; CAMV.nearR = clamp(OC.c * .72, 1.15, 2.6);
  return [cam, norm(sub(OC.aim, cam))];
}

/* ---------- a flight ----------
   to: {a, y, p, d}; top: how high it rises on the way (0: it only goes from one to the other).
   Distances change by the same factor each moment, so 400 m and 3 m are one even move and not a crash. High up it looks
   straight down with the top of the screen to the north, as the map does. */
function orbFly(to, T, top, done) {
  OC.fly = {a: [...OC.aim], y: OC.y, p: OC.p, d: OC.c, to, T, t: 0, top: top || 0, done};
  OC.vy = OC.vp = 0; OC.hold = 0;
}
const FLY_ALT = [16, 58];   // from here up it turns to look straight down
function orbFlight(dt) {
  const F = OC.fly, B = F.to; F.t = min(F.T, F.t + dt);
  const x = F.t / F.T, u = x * x * x * (x * (6 * x - 15) + 10), hump = F.top > max(F.d, B.d) ? 1 : 0;
  let ld;
  /* (over the top: up on one side, down on the other, slow at both ends) */
  if (hump) { const q = sin(PI * u) ** .8; ld = lerp(lerp(Math.log(F.d), Math.log(B.d), u), Math.log(F.top), q) } else ld = lerp(Math.log(F.d), Math.log(B.d), u);
  const d = exp(ld), h = smooth(Math.log(FLY_ALT[0]), Math.log(FLY_ALT[1]), ld);
  /* sideways it goes while it is high */
  const m = hump ? smooth(.12, .88, u) : F.d > B.d ? 1 - pow(1 - u, 2.4) * min(1, d / F.d * 1.6 + (1 - u) * .4) : u * u;
  OC.aim = mix3(F.a, B.a, clamp(m));
  const low = lerp(F.p, B.p, hump ? smooth(.35, .65, u) : u);
  OC.p = lerp(low, -1.553, h); OC.y = F.y + wrapA(B.y - F.y) * (hump ? smooth(.1, .9, u) : F.d > B.d ? smooth(.2, 1, u) : smooth(0, .8, u));
  OC.d = OC.c = d; OC.high = h;
  const D = orbDir(OC.y, OC.p), cam = madd(OC.aim, D, -d), g = terrainH(cam[0], cam[2]) + .3; if (cam[1] < g) cam[1] = g;
  CAMV.hide = null; CAMV.nearR = lerp(2.4, 7, smooth(3, 14, d));   // down through the branches: they part before the lens
  if (F.t >= F.T) { OC.fly = null; OC.yT = OC.y; OC.pT = OC.p = B.p; OC.dT = B.d; OC.pp = 0; const f = F.done; f && f() }
  return [cam, norm(sub(OC.aim, cam))];
}

/* ---------- watching the others: dead, or out of the woods ----------
   The same camera, on whoever is watched. The mouse, a drag, the right stick turn it (they move IN.yaw and IN.pitch as in
   play: 86 look); wheel, pinch, triggers and + and - zoom; the view key looks through their eyes and back (message 163).
   Each of the two keeps its zoom, and both stay as you set them when you go to the next one. Two arrows at the edges of the screen (touch), Left and Right or your
   own keys for them, or the bumpers go to the one before and the next one: always through the same people in the same
   order, past whoever is gone. A tap anywhere else does nothing. */
const WTCH = {z: 1, ez: 1, eyes: 0, on: 0, gone: null, t: 0, sig: '', out: 0, ot: 0, rise: 0, p: 0};
const watching = () => !!(G.phase == 'play' && G.me && !alive(G.me) && !G.winner && (G.me.out || (G.me.deadT || 0) > 1.2));
/* everyone there is to watch, in the one order the arrows follow: the people as they came, then the creatures */
function specAll() {
  const me = G.me, sm = G.setup && (G.setup.solo || G.setup.opt.specM !== false) || me && me.mon;
  const V = G.ents.filter(x => x !== me && (!x.mon || sm));
  return [...V.filter(x => !x.mon), ...V.filter(x => x.mon)];
}
/* those still there; nobody left: your own body, if there is one */
function specList() { const L = specAll().filter(alive); return L.length ? L : G.me && !G.me.out ? [G.me] : [] }
/* who is watched now. Your own body first; got out: the place you left from (and nothing else if that ends the night:
   never a jump to the creature far away), then whoever is nearest to it. Someone who dies or gets out
   is watched a moment longer, then the next one */
function specOf() {
  const me = G.me; let e = CAMV.who == null ? null : G.ents.find(x => x.id == CAMV.who);
  if (me && me.out) {
    if (WTCH.out !== me.out) { WTCH.out = me.out; WTCH.ot = T0; CAMV.who = me.id; OC.on = 0; OC.who = null; e = me }
    if (e === me && (G.winner || MADE.on || T0 - WTCH.ot < 2.6)) return me;
  }
  if (G.winner && e) return e;
  if (!e || e === me && me.out) {
    e = me && !me.out ? me : specList().sort((a, b) => !!a.mon - !!b.mon || dist2(a.pos, me.pos) - dist2(b.pos, me.pos))[0] || me;
    CAMV.who = e && e.id; WTCH.gone = null;
  }
  if (!e || e === me || alive(e)) { WTCH.gone = null; return e }
  if (WTCH.gone != e.id) { WTCH.gone = e.id; WTCH.t = T0 }
  else if (T0 - WTCH.t > 3.6) { specGo(1); return G.ents.find(x => x.id == CAMV.who) || e }
  return e;
}
/* n = 1 the next one, -1 the one before */
function specGo(n) {
  const A = specAll(), L = specList(), m = A.length; if (!L.length) return;
  let i = A.findIndex(x => x.id == CAMV.who); if (i < 0) i = n > 0 ? -1 : m;
  let e = L[0]; for (let k = 0; k < m; k++) { i = (i + n + m) % m; if (alive(A[i])) { e = A[i]; break } }
  CAMV.who = e.id; CAMV.bp = null; CAMV.y = null; CAMV.h = null; WTCH.gone = null;
}
/* nearer and further (f: a factor); through their eyes it is a longer lens */
function specZoom(f) { if (WTCH.on) WTCH.ez = clamp(WTCH.ez * f, .4, 1.25); else { orbZoom(f); WTCH.z = clamp(OC.dT / (OC.sd || OC.dT), .3, 3.2) } }
function specView() { WTCH.eyes = WTCH.eyes ? 0 : 1; WTCH.sig = ''; OC.blink = .18 }
const specFov = () => WTCH.on ? WTCH.ez * (S.fp ? 1 : 1.1) : 1;
/* through the eyes of the one you watch: the camera of first person, looking where they look (85 camFor) */
const specCanEye = e => !!(e && e !== G.me && !e.out && alive(e) && e.state != 'kill' && !e.kst && e.rig && e.rig.w && e.rig.w.hea);
function specEye(e, dt) {
  const y0 = IN.yaw, p0 = IN.pitch, f0 = S.fp, y = e.look ?? e.yaw, p = clamp(e.pitch || 0, -1.2, 1.1);
  if (WTCH.on != e.id) { WTCH.on = e.id; WTCH.y = y; WTCH.p = p; OC.blink = max(OC.blink || 0, .2); CAMV.bp = CAMV.y = null }
  WTCH.y += wrapA(y - WTCH.y) * (1 - exp(-11 * dt)); WTCH.p = damp(WTCH.p, p, 9, dt);
  let v; IN.yaw = WTCH.y; IN.pitch = WTCH.p; S.fp = true; CAMV.eye = e;
  try { v = camFor(e, dt) } finally { IN.yaw = y0; IN.pitch = p0; S.fp = f0; CAMV.eye = null }
  OC.on = 1; OC.who = e.id; OC.aim = [...e.pos]; OC.aim[1] += e.mon ? 1.7 : 1.12; OC.fly = null; OC.blink = max(0, (OC.blink || 0) - dt);
  return v;
}
function specCam(e, dt) {
  if (WTCH.eyes && specCanEye(e)) return specEye(e, dt);
  /* back outside: behind them, looking the way they look, as far off as it was */
  if (WTCH.on) { for (const q of G.ents) q.fpv = 0; if (OC.on && OC.who == e.id) { IN.yaw = WTCH.y; IN.pitch = -.2; const s = orbSubject(e); orbSet(s.a, IN.yaw, IN.pitch, s.d * WTCH.z) } WTCH.on = 0; CAMV.bp = CAMV.y = null }
  /* falling off the edge of the world, or gone over it: that view is its own (21c). Whoever is next is a blink away */
  if (!e.out && rimOver(e.pos, e.ground || e.state == 'dead' ? 1.5 : .3)) { const v = camFor(e, dt); Object.assign(OC, {on: 1, who: e.id, aim: [...e.pos], fly: null, y: IN.yaw, p: clamp(IN.pitch, ORB_DN, ORB_UP), hold: 0}); return v }
  /* gone from the woods: the place they left from */
  const S = e.out ? {e: null, a: OC.on ? OC.aim : [e.pos[0], terrainH(e.pos[0], e.pos[2]) + 1.1, e.pos[2]], near: 1.25, far: 8.5, d: 3.6, p: -.2} : orbSubject(e);
  if (e.out && OC.who == null) S.a = [e.pos[0], terrainH(e.pos[0], e.pos[2]) + 1.1, e.pos[2]];
  if (!OC.on || OC.who == null) {   // from where the camera was as you fell
    const near = dist(CAMV.pos, S.a) < 14, back = OC.on ? OC.d : near ? clamp(dist(CAMV.pos, S.a), S.near, S.d * 1.2) : S.d;
    if (!near) specFace(e);
    orbSet(S.a, IN.yaw, clamp(IN.pitch, ORB_DN, ORB_UP), back); OC.dT = S.d * WTCH.z; OC.who = e.id; OC.blink = near ? 0 : .35; WTCH.rise = T0 + 1.8; WTCH.p = IN.pitch;
  }
  else if (OC.who != e.id) {   // someone else: a glide when they are near, else a blink
    const far = dist(OC.aim, S.a) > 26 || S_calm(); OC.who = e.id; OC.dT = S.d * WTCH.z;
    if (far) { specFace(e); OC.y = IN.yaw; OC.p = IN.pitch; OC.aim = [...S.a]; OC.blink = .35; OC.c = OC.d = clamp(S.d * WTCH.z, S.near, S.far) }
  }
  /* the first moments: up from the ground, to where it can be seen how they lie (unless you are already looking about) */
  if (T0 < WTCH.rise) { if (abs(IN.pitch - WTCH.p) > .02) WTCH.rise = 0; else if (IN.pitch > S.p) WTCH.p = IN.pitch = damp(IN.pitch, S.p, 2.4, dt) }
  OC.yT = OC.y + wrapA(IN.yaw - OC.y); IN.pitch = OC.pT = clamp(IN.pitch, ORB_DN, ORB_UP); OC.vy = OC.vp = 0; OC.hold = 1;
  OC.blink = max(0, (OC.blink || 0) - dt); CAMV.ai = 0; OC.sd = S.d;
  return orbStep(dt, S);
}
/* a first look at somebody: over their shoulder, the way they are looking */
function specFace(e) { if (e.look != null) IN.yaw = wrapA(e.look); IN.pitch = -.2 }
const S_calm = () => !!(typeof S != 'undefined' && S.calm);
/* a fade over the jump to someone far away */
const specFade = () => 1 - smooth(0, .35, OC.blink || 0) * .9;

/* the arrows at the edges (touch), and the name between them: who it is and which of how many, with the keys or buttons
   that go to the next one for whatever is being played with */
{ const mk = (id, n, label) => { const b = el('button', 'edgeb'); b.id = id; b.type = 'button'; b.hidden = true; b.setAttribute('aria-label', label); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (n < 0 ? 'M15 4 7 12l8 8' : 'M9 4l8 8-8 8') + '"/></svg>'; b.onclick = () => { if (watching()) specGo(n) }; document.body.append(b) };
  mk('spP', -1, 'The one before'); mk('spN', 1, 'The next one');
  const v = el('button', 'edgev'); v.id = 'spV'; v.type = 'button'; v.hidden = true; v.innerHTML = svg('view'); v.onclick = () => { if (watching()) specView() }; document.body.append(v);
  const l = el('div', 'spl'); l.id = 'spL'; l.hidden = true; l.setAttribute('aria-live', 'polite');
  l.innerHTML = '<small></small><div><kbd></kbd><b></b><kbd></kbd></div><span></span><em><kbd></kbd><i></i></em>'; document.body.append(l) }
function specHud() {
  const on = watching() && !paused && !DLG.on && $('hud') && !$('hud').hidden && $('phP').hidden && !(CAMV.who == G.me.id && (G.me.out || G.me.deadT < 9 && rimOver(G.me.pos))), tc = DEV == 'touch';   // (nothing over the view down the cliff while it lasts: 21c)
  for (const id of ['spP', 'spN']) if ($(id).hidden == (on && tc)) $(id).hidden = !(on && tc);
  const v = $('spV'), eye = on && specCanEye(specOf()); if (v.hidden == (eye && tc)) v.hidden = !(eye && tc);
  const l = $('spL'); if (l.hidden == on) l.hidden = !on; if (!on) return;
  const w = specOf(), L = specList(), i = L.indexOf(w), own = w === G.me;
  const nm = !w ? '' : own ? 'You' : w.mon ? w.ai || !w.own ? monsters().length < 2 ? 'The monster' : cleanTitle(w.name) : cleanName(w.name) : cleanName(w.name);
  const sub = !w ? '' : own ? L.length && L[0] !== w ? 'See the others' : '' : w.out ? 'Got out' : !alive(w) ? 'Dead' : (i + 1) + ' of ' + L.length;
  const pad = DEV == 'pad', arrow = L.length > 1 || L.length && L[0] !== w, k = tc || !arrow ? ['', ''] : pad ? [padName(4), padName(5)] : [keyName(S.keys.left), keyName(S.keys.right)];
  const vk = eye && !tc ? pad ? padName(padMap().view) : keyName(S.keys.view) : '', vt = WTCH.eyes ? 'From outside' : 'Through their eyes', sig = [nm, sub, ...k, vk, vt].join('|'); if (sig == WTCH.sig) return; WTCH.sig = sig;
  l.querySelector('small').textContent = own ? '' : 'Watching'; l.querySelector('b').textContent = nm; l.querySelector('span').textContent = sub;
  l.querySelector('em').hidden = !vk; l.querySelector('em kbd').textContent = vk; l.querySelector('i').textContent = vt; v.setAttribute('aria-label', vt); v.setAttribute('aria-pressed', !!WTCH.eyes);
  l.querySelectorAll(':scope>div kbd').forEach((q, j) => { q.textContent = k[j]; q.hidden = !k[j] });
}
addEventListener('keydown', e => {
  if (!watching() || paused || uiBlocked() || typing(e.target) || e.repeat || e.ctrlKey || e.metaKey) return;
  const n = e.code == 'ArrowRight' || e.code == S.keys.right ? 1 : e.code == 'ArrowLeft' || e.code == S.keys.left ? -1 : 0;
  if (n) { e.preventDefault(); specGo(n) }
});
/* + and - (held too), and the view key: before the playing keys get them */
addEventListener('keydown', e => {
  if (!watching() || paused || uiBlocked() || typing(e.target) || e.ctrlKey || e.metaKey) return;
  const z = e.key == '+' || e.key == '=' ? -1 : e.key == '-' || e.key == '_' ? 1 : 0;
  if (z) specZoom(exp(z * .14)); else if (e.code == S.keys.view) { if (!e.repeat) specView() } else return;
  e.preventDefault(); e.stopPropagation();
}, true);
/* (the mouse: a click is the next one, 85 useDown; the other button the one before) */
$('c').addEventListener('mousedown', e => { if (e.button == 2 && watching() && !paused && !TOUCH && (document.pointerLockElement == canvas || navigator.webdriver)) specGo(-1) });
addEventListener('wheel', e => { if (watching() && !paused && !uiBlocked()) specZoom(exp(clamp(e.deltaY, -120, 120) * .0016)) }, {passive: true});
/* two fingers: pinch (one finger turns the view, 86) */
const orbPinch = {m: new Map(), d: 0,
  down(e) { if (e.target == $('touch')) { this.m.set(e.pointerId, [e.clientX, e.clientY]); this.d = 0 } },
  move(e) { const p = this.m.get(e.pointerId); if (!p) return; p[0] = e.clientX; p[1] = e.clientY; if (this.m.size != 2) return; const [a, b] = [...this.m.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (this.d > 0 && d > 0) specZoom(clamp(this.d / d, .8, 1.25)); this.d = d },
  up(e) { this.m.delete(e.pointerId); this.d = 0 }};
for (const [n, f] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up']]) $('touch').addEventListener(n, e => { if (f != 'down' || watching()) orbPinch[f](e) }, true);
/* the controller, while watching (86 padPoll) */
function specPad(B, was, g, dt) {
  if (!watching()) return false;
  const P = i => B[i] && !was[i], T = i => g.buttons[i] ? max(g.buttons[i].value || 0, g.buttons[i].pressed ? 1 : 0) : 0;
  if (P(5) || P(15)) specGo(1); else if (P(4) || P(14)) specGo(-1);
  const z = T(7) - T(6); if (abs(z) > .08) specZoom(exp(-z * 1.6 * dt));
  if (P(padMap().view)) specView();
  return true;
}
