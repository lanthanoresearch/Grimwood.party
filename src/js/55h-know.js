/* ===== What each person knows of the woods (owner message 289) =====
   "Make sure that the AI don't really always know exactly where the missions are or the portals or anything like that, so that you
   can't just follow them and cheat your way through missions."
   Every person in the night has a memory of their own (KN.by, by id, so it outlives a death they come back from): the
   tasks and ways out they know the place of (T), the ones they know to be empty (E), the buildings, camps, lamps and cars they have seen
   (P) and the ground they have walked (C). A place gets into it only
   - through their own eyes: in front of them, near enough, nothing in between: a lamp or a fire through the trunks, a
     building as far as the night lets one see it, smoke standing over the trees where the trees let the sky through
     (55g-far-signs is what a player sees there, and this is the same column);
   - from a map in their hands or on their back: whatever does not move is on it;
   - from somebody close enough to speak to, a player or not, who knows it;
   - by ear: an engine that runs.
   Whoever knows nothing yet searches (seekSpot): along the trails and the road, from one place to the next, up to where one sees
   further, into ground not walked yet, now and then the wrong way; crews spread out and ask each other (51-team).
   The AI goes by this and nothing else (55-modes modeAI, 51-team pickGoal, 50-ai's fires). Runs on the host; others get
   what the AI knows in a few letters with the state of the night (modeWire), so it lives on when the host changes and in a saved night. */
const KN = {night: null, R: null, S: [], by: new Map(), st: -1, stT: 0, tl: 0, nw: 0, snT: 0};
const kpK = p => round(p[0]) + ',' + round(p[2]), KCELL = 40, kcell = (x, z) => (floor(x / KCELL) + 64) * 128 + floor(z / KCELL) + 64;
const kpOpen = () => { const S = curStage(); return S && S.T && S.k != 'wait' ? S.T : [] };
function knowNight() {
  if (KN.night === G.setup && KN.R === REGL) return;
  Object.assign(KN, {night: G.setup, R: REGL, S: REGL.filter(r => r.S && rimDist(r.x, r.z) < -40), by: new Map(), st: G.md ? G.md.st : -1, stT: G.t, tl: 0, nw: 0, snT: 0});
  if (G.md && G.md.kn) knowIn(G.md.kn);
}
function knowOf(h) {
  knowNight(); let K = KN.by.get(h.id);
  if (!K) KN.by.set(h.id, K = {T: new Set(), E: new Set(), P: new Map(), C: new Set(), nx: 0, tt: 0, sy: 0, hm: {}});
  return K;
}
const knowsTask = (h, x) => knowOf(h).T.has(kpK(x.p)), knowsPlace = (h, r) => knowOf(h).P.has(r);
/* is there something to be done that this one does not know the place of? */
const knowSeeks = h => kpOpen().some((x, i) => !G.md.d[i] && !knowsTask(h, x));
/* a map of the area on them: in the hand, on the back, in a pocket */
const mapOn = h => !!(h.tool && h.tool.k == 'map' || h.back && h.back.k == 'map' || h.pk && h.pk.map > 0);
function placeSeen(K, r) {
  const q = K.P.get(r), lit = r.t == 'camp' && campLit(r);
  if (!q) K.P.set(r, {v: -1, lit}); else if (lit) q.lit = true;
}

/* ---------- eyes ---------- */
/* nothing between a and b (what stands within 'end' metres of b is b's own: its walls, its stake) */
function eyeLine(a, b, end = 1) { const q = rayTree(a, b); return !q || (1 - q.t) * dist(a, b) < end }
/* the sky between the trees: from a up to b, past trunks and through crowns (bare ones hide little) and over hills */
function eyeSky(a, b) {
  if (wxUnder(a)) return false;   /* (a roof) */
  const dx = b[0] - a[0], dz = b[2] - a[2], D = hypot(dx, dz) || 1, ux = dx / D, uz = dz / D, sl = (b[1] - a[1]) / D; let thick = 0, no = 0;
  for (let s = 3; s < D && !no; s += 6) {
    const x = a[0] + ux * s, z = a[2] + uz * s, y = a[1] + sl * s, h = y - terrainH(x, z);
    if (h < 0) return false;
    if (h > 40) { s += 24; continue }   /* (over every tree: only a hill could still be in the way) */
    treesNear(x, z, t => {
      const u = (t.x - a[0]) * ux + (t.z - a[2]) * uz; if (u < s - 3 || u >= s + 3) return;   /* (each tree once) */
      const off = abs((t.x - a[0]) * uz - (t.z - a[2]) * ux), k = (a[1] + sl * u - t.y) / t.H; if (k > 1) return;
      if (off < t.r) { no = 1; return }
      const Q = TREES[t.sp], lo = Q.lo || .35, w = (Q.w || 2.6) * t.s;
      if (k > lo && off < w * (1.15 - .85 * (k - lo) / (1 - lo))) thick += Q.dead ? .1 : .45;
    });
    if (thick > .9) return false;
  }
  return !no;
}
/* where the smoke over a job stands: over the place, not inside it, beside a building's door (55-modes modeLights draws it there) */
function taskSg(x) {
  if (!x.sg) { const Ln = lanternAt(x), r = Ln.in && x.ri && reg(x.ri[0], x.ri[1]), a = r ? atan2(-r.z, -r.x) : 0, R = r ? r.R + 2.5 : 0, sx = r ? r.x + cos(a) * R : Ln.p[0], sz = r ? r.z + sin(a) * R : Ln.p[2]; x.sg = [sx, terrainH(sx, sz), sz] }
  return x.sg;
}
/* can somebody with their eyes at o make out task x, d metres off? */
function seeTask(x, o, d) {
  const fl = x.k == 'reach', see = wxSee();
  if (fl ? d < 260 * see : d < 150 * see) {
    const Ln = fl ? null : lanternAt(x), p = fl ? add(x.p, [0, .9, 0]) : Ln.in ? add(taskSg(x), [0, 1.6, 0]) : Ln.L;
    if (eyeLine(o, p, 1.2)) return true;
  }
  if (x.k == 'fire') return false;   /* (only a lamp there, no smoke) */
  /* the smoke, wherever it shows; the thinner it is so far off, the sooner it is overlooked */
  const k = farClear(d, fl ? 1500 : 900, fl ? 170 : 150); if (r01() > k * .75) return false;
  const y = (fl ? 125 : 80) * (.25 + .5 * r01()), b = fl ? x.p : taskSg(x), wd = WX.wd || [1, 0], L = (.1 + .55 * clamp(wxAt().w)) * y * .8;
  return eyeSky(o, [b[0] + wd[0] * L, b[1] + y, b[2] + wd[1] * L]);
}
function knowEyes(h, K) {
  if (/held|pinned|down/.test(h.state) || G.phase != 'play') return;
  const f = dirOf(h.look ?? h.yaw), o = add(h.pos, [0, eyeY(h, h.crouch ? 1 : 1.6), 0]), T = kpOpen(), D = G.md.d || [], was = K.T.size;
  K.C.add(kcell(h.pos[0], h.pos[2])); K.C.add(kcell(h.pos[0] + f[0] * 22, h.pos[2] + f[2] * 22));
  const front = (x, z, d) => d < 5 || ((x - o[0]) * f[0] + (z - o[2]) * f[2]) / d > .25;
  const M = mapOn(h);
  T.forEach((x, i) => {
    const k = kpK(x.p), d = dist2(x.p, h.pos);
    if (D[i]) { if (d < 14) K.E.add(k); return }
    if (K.T.has(k)) return;
    if (M || d < 7 && abs(x.p[1] - h.pos[1]) < 4 || x.k == 'board' && d < 170 * wxEar(h.pos) || front(x.p[0], x.p[2], d) && seeTask(x, o, d)) K.T.add(k);
  });
  if (K.T.size > was && h.ai) { KN.nw = 1; if (!M && G.t > K.sy) { K.sy = G.t + 25; teamSay(h, 0, 'seen') } }
  /* the places: two looks a time are enough, they come round again in half a second */
  const see = wxSee(), mo = seeReach(.06 + .42 * senseMoon(h.pos)), C = [];
  for (const r of KN.S) {
    const d = hypot(r.x - h.pos[0], r.z - h.pos[2]); if (d > 240 && !M) continue;
    const q = K.P.get(r); if (d < (r.R || 8) + 7 && (q || eyeLine(o, [r.x, r.h + 1.6, r.z], (r.R || 8) + 3))) { placeSeen(K, r); K.P.get(r).v = G.t; continue }
    if (M) { placeSeen(K, r); continue }
    if (q) continue;
    const L = r.t == 'lamp' || r.t == 'camp' && campLit(r), R = L ? 200 * see : min(95, (mo + (h.lt && h.lt.lit ? 14 : 0)) * (r.t == 'barn' || r.t == 'house' ? 1.7 : r.t == 'cabin' ? 1.35 : 1)) * see;
    if (d < R && front(r.x, r.z, d)) C.push([r, L]);
  }
  for (let n = 0; n < 2 && C.length; n++) {
    const [r, L] = C.splice(floor(r01() * C.length), 1)[0];
    if (eyeLine(o, L ? add(fireP(r), [0, .5, 0]) : [r.x, r.h + (r.t == 'camp' || r.t == 'wreck' ? 1.1 : 2.2), r.z], L ? 1 : (r.R || 8) + 2)) placeSeen(K, r);
  }
}

/* ---------- telling each other ---------- */
/* one thing at a time, as fast as one can say it: a job first, then what was empty, then places. Nobody talks while it is
   close or while they hide. A player tells them too, by being with them for a few seconds knowing it */
function knowTalk(H) {
  const T = kpOpen();
  for (const a of H) {
    const A = a.ai; if (!A || a.state != 'ok' && a.state != 'crawl' || A.hide > 0 || A.threat && G.t - A.threat.t < 5) continue;
    const K = knowOf(a);
    for (const o of H) {
      if (o === a) continue;
      if (dist2(o.pos, a.pos) > 11 || abs(o.pos[1] - a.pos[1]) > 4 || o.state != 'ok' && o.state != 'crawl' || o.away) { if (!o.ai) K.hm[o.id] = 0; continue }
      if (!o.ai && (K.hm[o.id] = (K.hm[o.id] || 0) + 1) < 4 || o.ai && o.ai.hide > 0 || K.tt > G.t) continue;
      const Q = knowOf(o), x = T.find((x, i) => !G.md.d[i] && Q.T.has(kpK(x.p)) && !K.T.has(kpK(x.p)));
      if (x) { K.T.add(kpK(x.p)); K.tt = G.t + 1.6; KN.nw = 1; if (o.ai && G.t > Q.sy) { Q.sy = G.t + 25; teamSay(o, 0, 'told') } continue }
      const e = [...Q.E].find(k => !K.E.has(k)); if (e) { K.E.add(e); K.tt = G.t + 1.2; continue }
      let n = 0; for (const [r, q] of Q.P) { const w = K.P.get(r); if (!w || q.lit && !w.lit) { K.P.set(r, {v: w ? w.v : -1, lit: q.lit}); if (++n > 1) break } }
      if (n) K.tt = G.t + 1.5;
    }
  }
}
/* the host, every step (55-modes modeStep): each looks about twice a second, never two on purpose at once */
function knowStep() {
  knowNight();
  if (KN.st !== G.md.st) { KN.st = G.md.st; KN.stT = G.t }
  const talk = G.t > KN.tl, H = hunters().filter(h => alive(h) && !h.kst);
  for (const h of H) { const K = knowOf(h); if (G.t < K.nx && K.nx < G.t + 1) continue; K.nx = G.t + .42 + r01() * .2; knowEyes(h, K) }
  if (talk) { KN.tl = G.t + 1; knowTalk(H) }
  if (KN.nw && G.t > KN.snT) { KN.nw = 0; KN.snT = G.t + 5; modeSend({e: 'kn'}) }
}

/* ---------- where to look next ---------- */
/* the kind of place the words name ("Get the generator at the barn going"), if they do: any such place they know is worth going to */
function knowHint() {
  const S = curStage(), x = kpOpen().find((x, i) => !G.md.d[i]); if (!x) return '';
  if (S.k == 'fire') return 'camp';
  const r = x.ri && reg(x.ri[0], x.ri[1]); return r && S.say && S.say.includes(PLACE_NM[r.t]) ? r.t : '';
}
/* a spot 45-120 m on for somebody who knows nowhere better to go: {p, s: how good, way: along a trail or the road} */
function seekSpot(c, L, avoid) {
  const K = knowOf(L), o = L.pos, S = curStage(), C = [], others = CREW.L.filter(x => x !== c);
  const good = (x, z) => rimDist(x, z) < -75 && !worldAvoid(x, z) && waterAt(x, z) == null && !structAt(x, z) && !wBad(L, x, z);
  /* the trails and the road that pass here, both ways */
  for (const W of ROAD ? [...TRAILS, ROAD] : TRAILS) {
    const P = W.pts; if (P.length < 2) continue;
    const [d, i] = polyDist(P, o[0], o[2]); if (d > 17) continue;
    for (const g of [1, -1]) {
      let l = 0, k = g > 0 ? i + 1 : i; const len = 45 + r01() * 45;
      while (P[k + g] && l < len) { l += hypot(P[k + g][0] - P[k][0], P[k + g][1] - P[k][1]); k += g }
      /* (its end is in the middle of a place: from a few steps before it one sees that) */
      while (l > 12 && P[k - g] && structNear(P[k][0], P[k][1], 12)) { l -= hypot(P[k - g][0] - P[k][0], P[k - g][1] - P[k][1]); k -= g }
      const [x, z] = P[k]; if (hypot(x - o[0], z - o[2]) > 14 && good(x, z)) C.push([x, z, 1]);
    }
  }
  const a0 = c.hdg ?? r01() * TAU;
  for (let k = 0; k < 10; k++) { const a = a0 + (k ? (k % 2 ? 1 : -1) * ceil(k / 2) * .6 : 0) + (r01() - .5) * .5, R = 55 + r01() * 60, x = o[0] + sin(a) * R, z = o[2] + cos(a) * R; if (good(x, z)) C.push([x, z, 0]) }
  /* how far out the words send them ('Red flares are burning far out in the woods'), and no further than that */
  const F = S && S.k == 'reach' && Object.values(FLARES).reverse().find(q => S.say.includes(q[3])), r0 = F ? F[1] * .85 : 0, r1 = F ? F[2] * 1.1 : 420;
  const thr = c.m.map(ent).filter(h => h && h.ai && h.ai.threat && G.t - h.ai.threat.t < 45).map(h => h.ai.threat.p);
  let b = null, bs = -1e9;
  for (const [x, z, way] of C) {
    const dx = x - o[0], dz = z - o[2], rr = hypot(x, z), rn = hypot(o[0], o[2]); let s = r01() * .8 + (way ? .6 : 0);
    for (const t of [.4, .7, 1, 1.4]) if (!K.C.has(kcell(o[0] + dx * t, o[2] + dz * t))) s += .38;
    if (c.hdg != null) s += .45 * cos(atan2(dx, dz) - c.hdg);
    s += clamp((terrainH(x, z) - o[1]) / 14, -.3, .5) * .5;   /* from higher up one sees further */
    if (!dryLine(o[0], o[2], x, z)) s -= .9;
    if (rr < r0) s += clamp((rr - rn) / 70, -1, 1) * .9; else if (rr > r1) s -= clamp((rr - rn) / 70, -.6, 1) * 1.1;
    for (const q of others) if (q.g && hypot(q.g.p[0] - x, q.g.p[2] - z) < 70) s -= .8;
    if (avoid && hypot(avoid[0] - x, avoid[2] - z) < 90) s -= 1.2;
    for (const p of thr) if (hypot(p[0] - x, p[2] - z) < 60) s -= 1.5;
    if (s > bs) { bs = s; b = [x, z, way] }
  }
  return b && {p: [b[0], surf(b[0], b[1], 500), b[1]], s: bs, way: b[2]};
}
/* the nearest campfire they know of within R metres: burning (lit = 1) or dark (0), as they last saw it */
function knownFire(e, R, lit = 1) {
  let b = null, bd = R;
  for (const [r, q] of knowOf(e).P) if (r.t == 'camp' && !!q.lit == !!lit) { const d = hypot(r.x - e.pos[0], r.z - e.pos[2]); if (d < bd) { bd = d; b = r } }
  return b;
}

/* ---------- in a few letters, for the other pages and a saved night ---------- */
/* everything that can be known, in an order that is the same on every machine: the tasks of the plan (the public game: of now), the places */
const kpAll = () => !G.mp ? [] : modeId() == 'roam' ? kpOpen() : G.mp.S.flatMap(S => S.T || []);
const knBits = (L, f) => { let s = ''; for (let i = 0; i < L.length; i += 4) { let v = 0; for (let k = 0; k < 4; k++) if (i + k < L.length && f(L[i + k])) v |= 1 << k; s += v.toString(16) } return s.replace(/0+$/, '') };
const knEach = (L, s, f) => { if (typeof s == 'string') L.forEach((x, i) => { if (parseInt(s[i >> 2] || 0, 16) >> (i & 3) & 1) f(x) }) };
function knowOut() {
  if (KN.night !== G.setup) return G.md && G.md.kn || undefined;
  const o = {}, T = kpAll();
  for (const [id, K] of KN.by) { const h = ent(id); if (!h || !h.ai || !(K.T.size || K.P.size)) continue; o[id] = [knBits(T, x => K.T.has(kpK(x.p))), knBits(KN.S, r => K.P.has(r)), knBits(KN.S, r => K.P.has(r) && K.P.get(r).v >= 0), knBits(T, x => K.E.has(kpK(x.p)))] }
  return Object.keys(o).length ? o : undefined;
}
function knowIn(o) {
  const T = kpAll();
  for (const id in o) {
    const a = o[id]; if (!Array.isArray(a)) continue; const K = knowOf({id: +id});
    knEach(T, a[0], x => K.T.add(kpK(x.p))); knEach(T, a[3], x => K.E.add(kpK(x.p)));
    knEach(KN.S, a[1], r => placeSeen(K, r)); knEach(KN.S, a[2], r => { if (K.P.has(r)) K.P.get(r).v = 0 });
  }
}
