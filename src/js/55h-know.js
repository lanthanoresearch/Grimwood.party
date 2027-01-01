/* ===== What each person knows of tonight's places (owner message 289) =====
   "Make sure that the AI don't really always know exactly where the missions are or the portals or anything like that, so that you
   can't just follow them and cheat your way through missions."
   Everybody in the night has a memory of their own (KN.by, by id, so it outlives a death they come back from):
     T  tasks and ways out they have an idea of: {p where they think it is, sure 1 once they have really seen the place}
     E  those they know to be empty        P  buildings, camps, lamps and cars they have seen: {v when they were there, lit}
     C  the ground they have walked        S  people they have seen: {p, t}
   At the start: the buildings and camps within 240 m of where they set out, nothing about tonight's jobs. More gets into it only
   - through their own eyes: before them, near enough, nothing between: the lamp or the flares through the trunks, or the smoke over
     the trees where the crowns let the sky through (55g-far-signs is what a player sees there; this is the same column). Smoke far
     off gives the direction and a guess at how far: the guess gets better the closer they come;
   - from a map on them, once they have stopped and read it: whatever does not move is on it (36e);
   - from somebody close enough to talk to, a player or not: only roughly where;
   - by ear: an engine that runs.
   Whoever knows nothing yet searches (seekSpot): along trails and the road, up to where one sees further, into ground not walked yet,
   up a stand or a tower (51b); crews spread out and ask each other (51-team). Sometimes they are wrong: they get there, there is
   nothing, and they look elsewhere. The AI goes by this and nothing else. Host only: when another page takes over as the host the
   AI looks round again. */
const KN = {r0: 240, night: null, R: null, S: [], by: new Map(), st: -1, stT: 0, tl: 0};
const kpK = p => round(p[0]) + ',' + round(p[2]), KCELL = 40, kcell = (x, z) => (floor(x / KCELL) + 64) * 128 + floor(z / KCELL) + 64;
const kpOpen = () => { const S = curStage(); return S && S.T && S.k != 'wait' ? S.T : [] };
function knowNight() {
  if (KN.night === G.setup && KN.R === REGL) return;
  Object.assign(KN, {night: G.setup, R: REGL, S: REGL.filter(r => r.S && rimDist(r.x, r.z) < -40), by: new Map(), st: G.md ? G.md.st : -1, stT: G.t, tl: 0});
}
function knowOf(h) {
  knowNight(); let K = KN.by.get(h.id);
  if (!K) {
    KN.by.set(h.id, K = {T: new Map(), E: new Set(), P: new Map(), C: new Set(), S: new Map(), nx: 0, sk: 0, tt: 0, sy: 0, hm: {}, mp: 0});
    /* the houses and camps round where they set out from they know of, as anybody does who came here: that they stand there, not what is to be done where */
    for (const r of KN.S) if (hypot(r.x - h.pos[0], r.z - h.pos[2]) < KN.r0) placeSeen(K, r);
  }
  return K;
}
const knowsTask = (h, x) => knowOf(h).T.has(kpK(x.p)), knowsPlace = (h, r) => knowOf(h).P.has(r);
/* is there something to be done that this one has no idea where it is, and nothing they are on their way to? */
const knowSeeks = h => { const K = knowOf(h), T = kpOpen(), un = T.some((x, i) => !G.md.d[i] && !x.dp && !K.T.has(kpK(x.p))) || !!pcAir() && pcLoad(h).length > 0 && !pcAir().T.some(x => K.T.has(kpK(x.p))); return un && !modeOnCrew(h) };
const mapCarried = h => mapHeld(h) ? h.tool : (h.hip || []).find(t => t && t.k == 'map') || null;
function placeSeen(K, r) { const q = K.P.get(r), lit = r.t == 'camp' && campLit(r); if (!q) K.P.set(r, {v: -1, lit}); else if (lit) q.lit = true }
/* an idea of where task x is, off by so many metres at most */
function knowGuess(K, x, off, sure) {
  const k = kpK(x.p), q = K.T.get(k); if (q && (q.sure || !sure && off >= q.off * .8)) return false;
  const a = r01() * TAU, r = sqrt(r01()) * off, X = x.p[0] + cos(a) * r, Z = x.p[2] + sin(a) * r;
  K.T.set(k, {p: off < 1 ? x.p : [X, surf(X, Z, 500), Z], sure: sure ? 1 : 0, off, w: 0}); return !q;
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
/* can somebody with their eyes at o make out task x, d metres off? 2: the place itself, 1: its smoke in the sky, 0: no. sky: look up as well */
function seeTask(x, o, d, sky) {
  const fl = x.k == 'reach', see = wxSee();
  if (x.k == 'piece' && pcAir()) return d < 24 * see && eyeLine(o, add(x.p, [0, .2, 0]), .6) ? 2 : 0;   /* (what somebody dropped: a small case on the ground, nothing over it) */
  if (d < (fl ? 260 : 150) * see) {
    const pc = x.k == 'piece', Ln = fl || pc ? null : lanternAt(x), p = fl || pc ? add(x.p, [0, .9, 0]) : Ln.in ? add(taskSg(x), [0, 1.6, 0]) : Ln.L;
    if (eyeLine(o, p, 1.2)) return 2;
  }
  if (!sky || x.k == 'fire' && !x.jb) return 0;   /* (only a lamp there, no smoke) */
  /* the smoke, wherever it shows; the thinner it is so far off, the sooner it is overlooked */
  const k = farClear(d, fl ? 1500 : 900, fl ? 170 : 150); if (r01() > k * .7) return 0;
  const y = (fl ? 125 : 80) * (.25 + .5 * r01()), b = fl ? x.p : taskSg(x), wd = WX.wd || [1, 0], L = (.1 + .55 * clamp(wxAt().w)) * y * .8;
  return eyeSky(o, [b[0] + wd[0] * L, b[1] + y, b[2] + wd[1] * L]) ? 1 : 0;
}
function knowEyes(h, K) {
  if (/held|pinned|down/.test(h.state) || G.phase != 'play') return;
  const f = dirOf(h.look ?? h.yaw), o = add(h.pos, [0, eyeY(h, h.crouch ? 1 : 1.6), 0]), T = kpOpen(), D = G.md.d || [], sky = G.t > K.sk;
  K.C.add(kcell(h.pos[0], h.pos[2])); K.C.add(kcell(h.pos[0] + f[0] * 22, h.pos[2] + f[2] * 22));
  if (sky) K.sk = G.t + 1.6 + r01();   /* (up at the sky now and then, not twice a second) */
  const front = (x, z, d) => d < 5 || ((x - o[0]) * f[0] + (z - o[2]) * f[2]) / d > .25, read = K.mp || !h.ai && mapUp(h); let nu = 0;
  T.forEach((x, i) => {
    const k = kpK(x.p), d = dist2(x.p, h.pos), q = K.T.get(k);
    if (D[i]) { if (d < 14) K.E.add(k); return }
    if (q && q.sure) return;
    if (read && !q && x.k != 'piece') nu |= knowGuess(K, x, 6, 0);
    if (d < 7 && abs(x.p[1] - h.pos[1]) < 4) { nu |= knowGuess(K, x, 0, 1); return }
    if (x.k == 'board' && d < 320 * wxEar(h.pos)) nu |= knowGuess(K, x, d * .1, 0);
    if (!front(x.p[0], x.p[2], d)) return;
    const s = seeTask(x, o, d, sky); if (s == 2) nu |= knowGuess(K, x, 0, 1); else if (s) nu |= knowGuess(K, x, min(60, d * .16), 0);
  });
  if (nu && h.ai && G.t > K.sy) { K.sy = G.t + 25; if (!K.mp) teamSay(h, 0, 'seen') }
  /* who is where: friends, as far as a person is seen or heard about */
  for (const p of hunters()) if (p !== h && !p.ai && alive(p) && !p.out) { const d = dist2(p.pos, h.pos); if (d < 14 || d < (p.lt && p.lt.lit ? 70 : 28) && front(p.pos[0], p.pos[2], d) && eyeLine(o, add(p.pos, [0, 1.3, 0]))) K.S.set(p.id, {p: [...p.pos], t: G.t}) }
  /* the places: two looks a time are enough, they come round again in half a second */
  const see = wxSee(), mo = seeReach(.06 + .42 * senseMoon(h.pos)), C = [];
  for (const r of KN.S) {
    const d = hypot(r.x - h.pos[0], r.z - h.pos[2]); if (d > 240 && !read) continue;
    const q = K.P.get(r); if (d < (r.R || 8) + 7 && (q || eyeLine(o, [r.x, r.h + 1.6, r.z], (r.R || 8) + 3))) { placeSeen(K, r); K.P.get(r).v = G.t; continue }
    if (q) continue;
    if (read) { placeSeen(K, r); continue }
    const L = r.t == 'lamp' || r.t == 'camp' && campLit(r), R = L ? 200 * see : min(95, (mo + (h.lt && h.lt.lit ? 14 : 0)) * (r.t == 'barn' || r.t == 'house' ? 1.7 : r.t == 'cabin' ? 1.35 : 1)) * see;
    if (d < R && front(r.x, r.z, d)) C.push([r, L]);
  }
  for (let n = 0; n < 2 && C.length; n++) {
    const [r, L] = C.splice(floor(r01() * C.length), 1)[0];
    if (eyeLine(o, L ? add(fireP(r), [0, .5, 0]) : [r.x, r.h + (r.t == 'camp' || r.t == 'wreck' ? 1.1 : 2.2), r.z], L ? 1 : (r.R || 8) + 2)) placeSeen(K, r);
  }
}
/* they got to where they thought it was, and it is not there: out of their head again, and on searching */
function knowMiss(K, x, e, dt) { const q = K.T.get(kpK(x.p)); if (!q || q.sure) return; if (dist2(q.p, e.pos) < 9) q.w += dt; if (q.w > 7) K.T.delete(kpK(x.p)) }

/* ---------- a map on them: they stop and read it, once (36d) ---------- */
function mapAI(e, A, I, face, dt) {
  const K = knowOf(e), M = mapCarried(e); if (!M || K.mp) return false;
  if (!mapHeld(e)) { if (e.tool || e.act || e.use) return false; /* (on the belt: into the empty hand) */ if (!(A.mpT > G.t)) { A.mpT = G.t + 20; e.hip = e.hip.filter(t => t !== M); e.tool = M; settle(e); emit('snd', {n: 'cloth', p: e.pos, id: e.id}) } return false }
  A.why = 'map'; A.wp = -.55;
  if (!M.open) { if (A.mpR > 0) { A.mpR = 0; return false } M.open = 1; e.mapRun = 0; A.mpR = 0; emit('snd', {n: 'paper', p: e.pos, id: e.id}); return true }
  A.mpR = (A.mpR || 0) + dt; if (A.mpR > 4.5) { K.mp = 1; A.mpR = 0; M.open = 0; emit('snd', {n: 'paper', p: e.pos, id: e.id}) }
  return true;
}

/* ---------- telling each other ---------- */
/* which way it is from here, in a word */
const WAYNM = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const wayTo = (o, p) => (round(atan2(p[0] - o[0], -(p[2] - o[2])) / (PI / 4)) + 8) % 8;
/* what a knows and o does not: {x, q} */
const knowNews = (Q, K) => { let b = null; kpOpen().forEach((x, i) => { const k = kpK(x.p), q = Q.T.get(k); if (!b && !G.md.d[i] && q && !(K.T.has(k) && (K.T.get(k).sure || !q.sure))) b = {x, q} }); return b };
/* o tells a: roughly where it is */
const knowTell = (K, n) => knowGuess(K, n.x, n.q.sure ? 14 : max(14, n.q.off), 0);
/* one thing at a time, as fast as one can say it: a job first, then what was empty, then places. Nobody talks while it is
   close or while they hide. A player tells them too, by being with them for a few seconds knowing it */
function knowTalk(H) {
  for (const a of H) {
    const A = a.ai; if (!A || a.state != 'ok' && a.state != 'crawl' || A.hide > 0 || A.threat && G.t - A.threat.t < 5) continue;
    const K = knowOf(a);
    for (const o of H) {
      if (o === a) continue;
      if (dist2(o.pos, a.pos) > 11 || abs(o.pos[1] - a.pos[1]) > 4 || o.state != 'ok' && o.state != 'crawl' || o.away) { if (!o.ai) K.hm[o.id] = 0; continue }
      if (!o.ai && (K.hm[o.id] = (K.hm[o.id] || 0) + 1) < 4 || o.ai && o.ai.hide > 0 || K.tt > G.t) continue;
      const Q = knowOf(o), n = knowNews(Q, K);
      if (n) { knowTell(K, n); K.tt = G.t + 1.6; if (o.ai && G.t > Q.sy) { Q.sy = G.t + 25; tellWay(o, 0, n.q.p) } continue }
      const e = [...Q.E].find(k => !K.E.has(k)); if (e) { K.E.add(e); K.tt = G.t + 1.2; continue }
      let m = 0; for (const [r, q] of Q.P) { const w = K.P.get(r); if (!w || q.lit && !w.lit) { K.P.set(r, {v: w ? w.v : -1, lit: q.lit}); if (++m > 1) break } }
      if (m) K.tt = G.t + 1.5;
    }
    /* and a player beside them hears of it once: what they know, no more */
    for (const p of H) if (!p.ai && p.own && !p.away && dist2(p.pos, a.pos) < 9 && (p.state == 'ok' || p.state == 'crawl')) askedOf(a, p);
  }
}
/* 'It is over that way': the words name the side the speaker thinks it is on, and the arm points there */
function tellWay(h, to, p, q) { emit('team', {id: h.id, to: to || 0, k: 'told', n: floor(r01() * 4), w: wayTo(h.pos, p), q: q ? 1 : undefined}) }
/* AI person a tells player p where the job is, as far as they know: once for each. ask: they were asked, and answer in any case */
function askedOf(a, p, ask) {
  const K = knowOf(a), T = kpOpen(), i = T.findIndex((x, i) => !G.md.d[i] && !x.dp && K.T.has(kpK(x.p))), q = i < 0 ? null : K.T.get(kpK(T[i].p)), S = K.tp || (K.tp = {});
  if (!q) { if (ask && T.length) emit('team', {id: a.id, to: p.id, k: 'none', n: floor(r01() * 4), q: 1}); return ask && T.length > 0 }
  const key = p.id + '|' + kpK(T[i].p); if (!ask && S[key]) return false; S[key] = 1; tellWay(a, p.id, q.p, ask); if (a.ai && !ask) a.ai.gz = {p: [q.p[0], q.p[1], q.p[2]], t: 1.8}; return true;
}
/* the host, every step (55-modes modeStep): each looks about twice a second, never two on purpose at once */
function knowStep() {
  knowNight();
  if (KN.st !== G.md.st) { KN.st = G.md.st; KN.stT = G.t }
  const H = hunters().filter(h => alive(h) && !h.kst && !h.out);
  for (const h of H) { const K = knowOf(h); if (G.t < K.nx && K.nx < G.t + 1) continue; K.nx = G.t + .42 + r01() * .2; knowEyes(h, K) }
  if (G.t > KN.tl) { KN.tl = G.t + 1; knowTalk(H); helpStep(H); pcHelpEnd(H) }
}

/* ---------- where to look next ---------- */
/* the kind of place the words name ("Get the generator at the barn going"), if they do: any such place they know is worth going to */
function knowHint(K) {
  const S = curStage();
  /* (Objectives, 55f: the list everybody has names the work. A car's battery is in an old car, a cold fire at a camp) */
  if (S && S.k == 'jobs') { const q = S.T.find((x, i) => !G.md.d[i] && /^(car|fire)$/.test(x.j) && !K.T.has(kpK(x.p))); return q ? q.j == 'car' ? 'wreck' : 'camp' : '' }
  const x = kpOpen().find((x, i) => !G.md.d[i]); if (!x) return '';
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
      const [x, z] = P[k] || o; if (hypot(x - o[0], z - o[2]) > 14 && good(x, z)) C.push([x, z, 1]);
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
