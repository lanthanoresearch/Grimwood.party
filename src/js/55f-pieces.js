/* ===== Objectives: the pieces of a recorder (docs/work/modes.md, owner messages 227 to 230, 289 and 383) =====
   The story in a sentence: a research station out here went silent; its recorder is in pieces, one under each blue smoke, and
   whoever gets them all together can hear what it recorded. "It ends whenever everybody has all the pieces."
   - As many objectives as the host chose (setup.goals, 1 to 8), all of them there from the first second. Anybody does any of
     them, in any order, several at a time. No two of a night give the same piece.
   - The work gives whoever did it the piece. They are small: nobody walks slower for them. Whoever dies or leaves the game lets
     theirs fall: they lie there and nothing marks the place; anybody picks them up. None is ever lost (pcRest).
   - Found is half of it (owner message 412): they have to be brought to one of five places with red flares, whichever. A helicopter
     goes round those five and nowhere else (54h, 'dp'), and lowers a canister where it sees somebody who has pieces; one or several go in at once.
     Won the moment all of them are in the canister. (S.air is the stage the helicopter knows; setup.pcs 2. With pcs 1, a host from before,
     it was won as soon as the living had them all, and blue smoke rose from the fallen ones.)
   - Each has a smoke can. It goes on smoking when the work is done, until somebody puts it out by hand at the can (PC_SM seconds).
     Only then can it be put out: else one person could hide all that is left from the others.
   The night is one stage of the kind 'jobs' (55-modes): S.T has the objectives (0 to n-1) and after them, in the same order, the
   pieces that have fallen (k 'piece', where they lie). In G.md, the host's, sent as 'mode' events and in the full state:
     d[i] 1 done (of a piece: 1 while it does NOT lie about)    cr[i] who has the piece (or had it last)
     cs[i] where it lies, null while somebody has it            sm[i] 1 the smoke is out           by[i] who did the work
     dl[i] 1 the helicopter has it. After the pieces S.T has the five places with flares (k 'reach', dp 1), never done
   Everybody makes the same list from the night's seed. setup.pcs says that the host plays by these rules; without it (a host
   with the page from before) modePlan still makes the chain of stages it had. */
const PC_SM = 2, PC_TAKE = .7, PC_IN = [1.5, .65];   // (PC_IN: the canister opened and shut, and each piece. 11d DOK.mode counts them from it)
/* one kind of work for every piece. k, w, t, loud: as any task (55-modes); at: the kinds of place it can be at ('' is out in the woods) */
const PC_KIND = {
  find:   {k: 'search', t: 3, at: /^$|barn|cabin|house|wreck|camp/, pc: 'tape'},
  take:   {k: 'search', t: 1.2, at: /./, pc: 'mic', w: 'take the microphone'},
  box:    {k: 'fix', t: 8, at: /^$|camp/, pc: 'card', w: 'dig up the box'},
  gen:    {k: 'fix', t: 8, loud: 1, at: /^$|barn|cabin|house/, pc: 'power', w: 'fix the generator'},
  valve:  {k: 'fix', t: 7, at: /barn|cabin|house/, pc: 'board', w: 'close the gas valve'},
  line:   {k: 'fix', t: 8, at: /^$|lamp|cabin|barn/, pc: 'prog', w: 'mend the telephone line'},
  beacon: {k: 'fix', t: 7, loud: 1, at: /^$|lamp/, pc: 'aerial', w: 'start the beacon'},
  radio:  {k: 'fix', t: 7, at: /cabin|house|barn/, pc: 'recv', w: 'take the radio apart'},
  car:    {k: 'fix', t: 7, at: /wreck/, pc: 'batt', w: 'take the battery out of the car'},
  /* (a burning torch does it in a moment; without one there are matches with the wood, so it can always be done) */
  fire:   {k: 'fire', t: 8, at: /camp/, pc: 'code', w: 'light the campfire'},
};
const PC_NM = {tape: 'the tape', mic: 'the microphone', card: 'the memory card', power: 'the power pack', board: 'the circuit board', prog: 'the program', aerial: 'the aerial', recv: 'the receiver', batt: 'the battery', code: 'the code book'};
const pcS = () => { const S = G.mp && G.mp.S[0]; return S && S.k == 'jobs' ? S : null };
const pcN = () => { const S = pcS(); return S ? S.n : 0 };
const pcAir = () => { const S = pcS(); return S && S.air || null };   // (the pieces have to be brought to the flares)
const pcIn = () => { const D = G.md; let n = 0; for (let i = 0; i < pcN(); i++) if (D.dl && D.dl[i]) n++; return n };
/* which pieces e has on them */
const pcLoad = e => { const D = G.md, L = [], S = pcS(); if (S && D.cr) for (let i = 0; i < S.n; i++) if (D.d[i] && !D.cs[i] && !(D.dl && D.dl[i]) && D.cr[i] === e.id) L.push(i); return L };
const pcDone = () => { const S = pcS(); if (pcAir()) return pcIn(); let n = 0; if (S) for (let i = 0; i < S.n; i++) if (G.md.d[i]) n++; return n };
/* how many the living have on them */
const pcHeld = i => { const D = G.md; if (!D.d[i] || D.cs[i] || D.dl && D.dl[i]) return null; const h = G.ents.find(h => h.id === D.cr[i]); return h && !h.mon && alive(h) && !h.kst ? h : null };
const pcHave = () => { let n = 0; for (let i = 0; i < pcN(); i++) if (pcHeld(i)) n++; return n };
const pcArr = D => { for (const k of ['cr', 'cs', 'sm', 'by', 'dl']) if (!Array.isArray(D[k])) D[k] = []; return D };

/* ---------- where they are (every page alike, from the night's seed) ---------- */
/* an open spot in the woods, away from the others */
function pcOpen(rnd, J) {
  const R = clamp(WR * .4, 240, 420); let last = null;
  for (let t = 0; t < 260; t++) {
    const a = rnd() * TAU, r = lerp(90, R, sqrt(rnd())), x = cos(a) * r, z = sin(a) * r, gap = 130 * (1 - t / 260);
    if (J.some(j => hypot(j.p[0] - x, j.p[2] - z) < gap) || !spotOK(x, z)) continue;
    last = [x, terrainH(x, z) + .1, z]; if (t > 150 || dryLine(0, 0, x, z)) return last;
  }
  if (last) return last; const p = openFar(rnd, 90); p[1] += .1; return p;
}
/* flat, dry, empty ground close to something that stands there (spotOK keeps ten metres off every camp and lamp post) */
function pcGround(x, z, cl, r) {
  if (nowhere(x, z)) return false;
  if (r && r.t == 'camp') { const [u, w] = toLoc(r, x, z); if (abs(u) < 1.7 && abs(w) < 1.8) return false }
  const h = terrainH(x, z); if (rimDist(x, z) > -40 || waterAt(x, z) != null || abs(terrainH(x + 1, z) - h) > .6 || abs(terrainH(x, z + 1) - h) > .6 || surf(x, z, h + 3) > h + .15 || propHit([x, h + .5, z], cl * .6)) return false;
  let t = 0; treesNear(x, z, q => { if (hypot(q.x - x, q.z - z) < (q.r || .4) + cl) t = 1 }); return !t;
}
/* where the smoke can stands: beside a building, never inside it; outdoors a few steps from the work, so that the two are
   never in each other's way under your hand */
function pcCan(p, r) {
  const big = r && /barn|cabin|house/.test(r.t), c = big ? [r.x, r.z] : [p[0], p[2]], a0 = big ? atan2(-r.z, -r.x) : atan2(-p[2], -p[0]);
  for (const cl of [1.2, .5]) for (const R of big ? [r.R + 2.5, r.R + 4, r.R + 1.5] : [4.4, 5.4, 3.6]) for (let k = 0; k < 12; k++) {
    const a = a0 + (k % 2 ? -1 : 1) * ceil(k / 2) * TAU / 12, x = c[0] + cos(a) * R, z = c[1] + sin(a) * R;
    if (pcGround(x, z, cl, r)) return [x, terrainH(x, z), z];
  }
  const R = big ? r.R + 2.5 : 4.4, x = c[0] + cos(a0) * R, z = c[1] + sin(a0) * R; return [x, terrainH(x, z), z];
}
/* the night's objectives: as many kinds as there are objectives, at places as far from each other as they go, those reached on
   dry land first. A kind whose place is not in these woods is another one out in the open instead, with the same piece */
function pcPlan(s, rnd, P) {
  const n = s.pcs > 1 ? setGoals(s) : clamp(Math.round(+s.goals) || 4, 2, 10), J = [], dry = new Map(), isDry = q => { if (!dry.has(q)) dry.set(q, dryLine(0, 0, q.x, q.z)); return dry.get(q) };
  const K = Object.keys(PC_KIND).map(k => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]).slice(0, n);
  for (const k0 of K) {
    let k = k0, r = null, bs = -1e9; const open = PC_KIND[k].at.test('') || k == 'take';
    if (!open || rnd() < .6) for (const q of P) {
      if (!PC_KIND[k].at.test(q.t) || J.some(j => j.r === q)) continue;
      const d = J.reduce((m, j) => min(m, hypot(j.p[0] - q.x, j.p[2] - q.z)), 1e9), v = min(d, 260) + min(hypot(q.x, q.z), 120) - 2 * max(0, hypot(q.x, q.z) - 380) + rnd() * 80 - (d < 45 ? 1e3 : 0);
      if (v + 120 > bs) { const w = v + (isDry(q) ? 120 : 0); if (w > bs) { bs = w; r = q } }
    }
    if (r && bs < -400) r = null;
    if (!r && !open) k = 'box';
    const p = r ? k == 'fire' ? fireP(r) : taskAt(r) : pcOpen(rnd, J); if (k == 'fire') r.cold = 1;
    J.push({j: k, pc: PC_KIND[k0].pc, r, p, sg: pcCan(p, r)});
  }
  const T = J.map(j => { const {at, pc, ...o} = PC_KIND[j.j]; return {...o, j: j.j, pc: j.pc, w: j.j == 'take' ? 'take ' + PC_NM[j.pc] : o.w, p: j.p, sg: j.sg, ri: j.r ? [j.r.i, j.r.j] : null, nm: j.r ? PLACE_NM[j.r.t] || 'there' : 'the crate', jb: 1} });
  const S = {k: 'jobs', n, T: T.concat(T.map((x, i) => ({k: 'piece', i, pc: x.pc, p: [...x.p], sg: [...x.p], nm: PC_NM[x.pc]}))), need: 1e9, say: 'Do the work there and its piece is yours. Then put the smoke out by hand, or leave it.'};
  if (s.pcs > 1 && heliNight(s)) { const A = pcDrops(rnd, J); S.T.push(...A); S.air = {k: 'reach', dp: 1, T: A}; S.say = 'Do the work there and its piece is yours. Bring it to any of the red flares: the helicopter lets a canister down for it.' }
  return S;
}
/* the five places with flares: all round the map, open to the sky, away from the work and from each other */
const PC_DROPS = 5;
function pcDrops(rnd, J) {
  const a0 = rnd() * TAU, L = [];
  for (let k = 0; k < PC_DROPS; k++) {
    let b = null, bs = -1e9, n = 0;
    for (let t = 0; t < 220 && n < 7; t++) {
      const a = a0 + (k + (rnd() - .5) * .7) * TAU / PC_DROPS, r = lerp(150, clamp(WR * .5, 300, 520), sqrt(rnd())), x = cos(a) * r, z = sin(a) * r, gap = 1 - t / 220;
      if (J.some(j => hypot(j.p[0] - x, j.p[2] - z) < 80 * gap) || L.some(q => hypot(q.p[0] - x, q.p[2] - z) < 190 * gap) || !spotOK(x, z)) continue;
      n++; const q = {p: [x, terrainH(x, z), z]}, h = heliSite(q), s = (dryLine(0, 0, x, z) ? 60 : 0) - max(0, h.y - h.f[1] - 24) * 2 + rnd() * 20; if (s > bs) { bs = s; b = q }
    }
    const p = b ? b.p : openFar(rnd, 150), x = {k: 'reach', dp: 1, p, sg: p, nm: 'the red flares'}; if (b) x.hs = b.hs; L.push(x);
  }
  return L;
}
/* where the fallen ones lie, into S.T (after every change, on every page) */
function pcSync() {
  const S = pcS(), D = G.md; if (!S || !D) return; pcArr(D);
  for (let i = 0; i < S.n; i++) { const c = D.d[i] && D.cs[i], x = S.T[S.n + i]; D.d[i] = D.d[i] ? 1 : 0; D.d[S.n + i] = c ? 0 : 1; if (c && (x.p[0] !== c[0] || x.p[1] !== c[1] || x.p[2] !== c[2])) { x.p = [c[0], c[1], c[2]]; x.sg = x.p } }
  for (let i = 2 * S.n; i < S.T.length; i++) D.d[i] = 0;
}

/* ---------- doing them (host; the prompts on every page) ---------- */
function pcAct(e, S) {
  const D = G.md, near = (p, R) => { const d = dist2(p, e.pos); return d < R && abs(p[1] - e.pos[1]) < 2.2 ? d : 99 }; let b = null, bd = 9;
  if (S.air) { const B = pcBox(), L = B && dist2(B.p, e.pos) < PCAN.arm && !pcWhy(e, B) ? pcLoad(e) : []; if (L.length) return {a: 'mode', i: 2 * S.n + B.i, bx: 1, p: B.p, t: PC_IN[0] + PC_IN[1] * min(L.length, 4), s: 'Hold to put in ' + (L.length == 1 ? PC_NM[S.T[L[0]].pc] : 'your ' + L.length + ' pieces')} }
  for (let i = 0; i < S.T.length; i++) {
    if (D.d[i] || S.T[i].dp) continue; const x = S.T[i], d = near(x.p, x.k == 'piece' ? 1.9 : 2.3); if (d > bd) continue; bd = d;
    b = {a: 'mode', i, st: D.st, p: x.p, t: x.k == 'piece' ? PC_TAKE : x.k == 'fire' && e.lt && e.lt.k == 'torch' && e.lt.lit ? 2.4 : x.t, s: x.k == 'piece' ? 'Hold to pick up ' + PC_NM[x.pc] : 'Hold to ' + (x.w || 'search ' + x.nm)};
  }
  if (b) return b;
  for (let i = 0; i < S.n; i++) {
    if (!D.d[i] || D.sm[i]) continue; const p = S.T[i].sg, d = near(p, 1.9); if (d > 9) continue;
    const f = dirOf(e.look); if (d > .7 && ((p[0] - e.pos[0]) * f[0] + (p[2] - e.pos[2]) * f[2]) / d < .3) continue;
    const t = [p[0], p[1] + .2, p[2]];
    /* (never in the way of something on the ground that you look at more) */
    if (!e.ai && G.items.some(q => !q.fly && q.k != 'boulder' && dist2(q.p, e.pos) < 2 && abs(q.p[1] - e.pos[1]) < 2 && lookOff(e, q.p) < lookOff(e, t))) return null;
    return {a: 'mode', i, sm: 1, t: PC_SM, s: 'Hold to put out the smoke', p: t};
  }
  return null;
}
function pcDo(e, x) {
  const S = pcS(), D = G.md, T = S && S.T[x.i]; if (!T || G.winner) return;
  if (x.sm) { if (T.k == 'piece' || !D.d[x.i] || D.sm[x.i]) return; D.sm[x.i] = 1; emit('snd', {n: 'snuff', p: T.sg}); modeSend({e: 'smo', i: x.i, by: e.id}); return }
  if (D.d[x.i]) return;
  if (T.dp) {   /* into the canister: all they have */
    const B = pcBox(), L = pcLoad(e); if (!B || !L.length || dist2(B.p, e.pos) > 3.4) return;
    for (const i of L) D.dl[i] = 1; const h = D.hl; h.bx = (h.bx || 0) + L.length; h.last = G.t; e.gd = (e.gd || 0) + 1; pcSync(); helpDid(e); emit('snd', {n: 'pick', p: B.p}); modeSend({e: 'pcv', L, by: e.id}); return }
  if (T.k == 'piece') { const i = T.i; D.cr[i] = e.id; D.cs[i] = null; pcSync(); emit('snd', {n: 'pick', p: e.pos}); modeSend({e: 'pct', i, by: e.id}); return }
  if (T.k == 'fire') { const r = T.ri && reg(T.ri[0], T.ri[1]); if (campCold(r)) { campSet(r); r.litBy = e.id; emit('camp', {i: r.i, j: r.j}); emit('snd', {n: 'ignite', p: T.p}) } }
  if (T.loud) { emit('snd', {n: 'shout', p: e.pos, id: e.id}); e.fr = min(e.fr || 40, 5); e.fz = [e.pos[0], e.pos[2]] }   // it hears it: the circle on its map closes in
  pcGot(x.i, e);
}
/* The canister at the end of the cord (owner message 418): round, closed; its bottom pulls out downwards, pieces go in on it, and it is pushed shut again.
   len, r: its size; hang: how far over the ground its bottom usually is; tray: how far that comes out; low: with less room under it, it does not open;
   high: what somebody of middle height reaches, standing; fast: m/s it may move meanwhile; arm: how near one has to be */
const PCAN = {len: .78, r: .16, hang: 1.0, tray: .27, low: .40, high: 1.75, fast: .9, arm: 1.2};
/* at time t: {foot where the cord ends, n up along it, bot its bottom} */
/* it rocks to and fro on its hook (owner message 419): a little all the time, more while it is let down or drawn up, hard after a blow and then less and less; and turns
   slowly on the cord. [how far it leans along x and z, its turn]: from the clock alone, as the swing (54h heliSway) */
function pcRock(t, h, q) {
  const a = 1 + 2.2 * (1 - clamp(q)); let x = (.055 * sin(t * 1.9) + .022 * sin(t * 2.9 + 1)) * a, z = (.048 * sin(t * 1.67 + 2) + .02 * sin(t * 3.1)) * a, w = .55 * sin(t * .21) + .2 * sin(t * .5 + 1);
  for (const [t0, vx, vz] of h.kk || []) { const k = t - t0; if (!(k > 0 && k < ROPE.end)) continue; const s = min(.13, .40 / (hypot(vx, vz) || 1)) * exp(-k / 2.4) * smooth(ROPE.end, ROPE.end - 2.5, k); x += vx * s * sin(3.4 * k); z += vz * s * sin(3.4 * k); w += .5 * s * (vx - vz) * sin(2.1 * k) }
  return [x, z, w];
}
function pcTin(t = G.t, h = G.md && G.md.hl, Q = heliRope(t, h)) { if (!Q) return null; const r = pcRock(t, h, Q.q), u = norm(sub(Q.top, Q.foot)), n = norm([u[0] - r[0], max(.5, u[1]), u[2] - r[1]]); return {foot: Q.foot, n, w: r[2], bot: madd(Q.foot, n, -PCAN.len)} }
/* where it hangs when it is down: {p its bottom, i which of the five places, b its height over the ground, v how fast it moves}, or null */
function pcBox() {
  const h = G.md && G.md.hl; if (!h || h.k != 'hover' || !h.rs || h.r || h.i < 0 || !pcAir()) return null; const p = heliPlace(h.i); if (!p || G.t <= h.rs + heliRopeT(h, p) - .1) return null;
  const C = pcTin(), B = pcTin(G.t - .08), D = C.bot; return {p: D, i: h.i, b: D[1] - terrainH(D[0], D[2]), v: dist(D, B.bot) / .08};
}
/* why e cannot open it just now, or '' */
const pcWhy = (e, B) => B.v > PCAN.fast ? 'The canister is swinging too fast to open.' : B.b < PCAN.low ? 'The canister is too close to the ground to open.' : B.p[1] - e.pos[1] > PCAN.high * sizeOf(e) ? 'The canister hangs too high. Wait for it to come down.' : '';
/* the work at i is done: whoever did it has the piece (nobody there any more: it lies there) */
function pcGot(i, e) {
  const D = G.md, S = pcS(); if (D.d[i]) return;
  D.d[i] = 1; D.by[i] = e ? e.id : 0; D.cr[i] = e ? e.id : 0; D.cs[i] = e ? null : v2(pcRest(...S.T[i].sg, S.T[i].sg)); pcSync();
  if (e) { e.gd = (e.gd || 0) + 1; emit('snd', {n: 'pick', p: e.pos}) } helpDid(e); modeSend({e: 'pcg', i, by: e ? e.id : 0});
}
/* let go of at (x,z): there, or, where nobody could get at it any more, the nearest place where they can */
function pcRest(x, y, z, home) {
  const bad = (x, z) => nowhere(x, z) || rimDist(x, z) > -3 || (w => w != null && w - terrainH(x, z) > .8)(waterAt(x, z));
  if (!bad(x, z)) { const h = surf(x, z, y + .5); return [x, h - y > -2.5 && h - terrainH(x, z) < 2.2 ? h : max(h, terrainH(x, z)), z] }
  if (nowhere(x, z)) return [...home];
  for (let R = 2; R < 60; R += 2) for (let k = 0; k < 14; k++) { const a = k * TAU / 14 + R, X = x + cos(a) * R, Z = z + sin(a) * R; if (!bad(X, Z) && pcGround(X, Z, .5) && rimDist(X, Z) < -6) return [X, terrainH(X, Z), Z] }
  return [...home];
}
/* the host, every step */
function pcStep(S) {
  const D = pcArr(G.md), F = {};
  for (let i = 0; i < S.n; i++) {
    if (!D.d[i]) { const x = S.T[i]; if (x.k == 'fire' && x.ri) { const r = reg(x.ri[0], x.ri[1]); if (r && r.lit === G.setup) { const h = ent(r.litBy); pcGot(i, h && !h.mon && alive(h) ? h : null) } } continue }
    if (D.cs[i] || D.dl[i]) continue;
    const h = G.ents.find(h => h.id === D.cr[i]);
    /* (who has no hand left to put it in, or whose player has been gone for a while, lets go of it: the night can still be won) */
    if (h) h.awT = h.away ? h.awT ?? G.t : undefined; const no = h && pcAir() && (!arms(h) || h.awT != null && G.t - h.awT > 15);
    if (h && !h.mon && alive(h) && !h.left && !no) { if (h.pos.every(Number.isFinite)) (D.at ||= {})[h.id] = h.pos; continue }   // (not over the net: where they are everybody sees)
    (F[D.cr[i] || 0] ||= []).push(i);
  }
  for (const id in F) {
    const L = F[id], h = G.ents.find(h => h.id == id), p = h && !h.mon && h.pos.every(Number.isFinite) ? h.pos : D.at && D.at[id] || null;
    L.forEach((i, k) => { const home = S.T[i].sg, a = i * 2.4, q = p || home, R = L.length > 1 || p ? .55 + .12 * k : .3; D.cs[i] = v2(pcRest(q[0] + sin(a) * R, q[1], q[2] + cos(a) * R, home)); (D.ct ||= {})[i] = G.t });
    pcSync(); if (p) emit('snd', {n: 'drop', p}); modeSend({e: 'pcd', L, by: +id || 0});
  }
}
/* nobody real is in the woods any more and the AI people have found nothing for four minutes: one of them gets a rough idea (sixty metres out)
   of the nearest place left, so that a night never goes on for ever (once a second, 55h knowStep) */
function pcHelpEnd(H) {
  const S = pcS(), D = G.md; if (!S || HELP.in || G.t - HELP.la < 240 || D.nud > G.t) return;
  const L = H.filter(h => h.ai && h.state == 'ok'), T = S.T.filter((x, i) => !D.d[i] && !x.dp); if (!L.length || T.some(x => L.some(h => knowsTask(h, x)))) return;
  let b = null, bd = 1e9; for (const x of T) for (const h of L) { const d = dist2(h.pos, x.p); if (d < bd) { bd = d; b = [h, x] } }
  if (b) { knowGuess(knowOf(b[0]), b[1], 60, 0); D.nud = G.t + 100 }
}
/* won: all of them are in the canister (a host from before: the living have them) */
const pcAll = () => { const n = pcN(); return n > 0 && (pcAir() ? pcIn() : pcHave()) == n };

/* ---------- in words ---------- */
const pcCount = () => (pcAir() ? pcIn() : pcHave()) + ' of ' + pcN();
const pcGoal = mon => pcAir() ? mon ? 'They are after the pieces of a recorder, one under each blue smoke, and bring them to the red flares. Stop them.' : pcN() == 1 ? 'The last piece of the lost station\'s recorder is under the blue smoke. Get it and bring it to any red flares.' : 'The lost station\'s recorder is in ' + pcN() + ' pieces, one under each blue smoke. Bring them all to red flares, any of them.' : mon ? 'They are after the pieces of a recorder, one under each blue smoke. Stop them.' : 'The lost station\'s recorder is in ' + pcN() + ' pieces, one under each blue smoke. Get them all.';
const pcHow = () => pcAir() ? 'Look for blue smoke. There is something to do there, and then a piece of the recorder is yours. Bring it to any of the five red flares and wait for the helicopter: it lets down a canister. Pull its bottom out, put them in, and it closes. Bring one at a time or many at once. When all ' + (pcN() > 1 ? pcN() + ' ' : '') + 'are in, you have won. Whoever dies drops theirs, and no smoke shows where.' : 'Look for blue smoke. At each one there is something to do, and then a piece of the recorder is yours. In any order, and it helps to split up. When the living have all ' + pcN() + ', you have won. Whoever falls drops theirs: pick them up. A smoke burns on until somebody puts it out by hand.';
function pcFx(ev) {
  const S = pcS(); if (!S) return;
  const me = G.me, by = ev.by && G.ents.find(h => h.id == ev.by), mine = !!by && by === me, who = mine ? 'You' : by ? cleanName(by.name) || 'Someone' : 'Someone', has = mine ? ' have ' : ' has ', nm = i => S.T[i] ? PC_NM[S.T[i].pc] : 'a piece', D = G.md;
  if (ev.e == 'smo') { (D.smT ||= {})[ev.i] = G.t; if (mine) say('The smoke is out.', 2.5); return }
  if (!me) return; const air = pcAir(), n = pcCount() + (air ? ' delivered.' : '.');
  if (ev.e == 'pcv') { const L = ev.L || []; modeTone('done'); if (me.mon) { say('The helicopter has ' + n.replace(' delivered', ''), 3.5); return } const w = L.length == 1 ? nm(L[0]) : L.length + ' pieces'; say((mine ? 'You put ' : who + ' put ') + w + ' in the canister. ' + n, 5); return }
  if (ev.e == 'pcd') { const L = ev.L || []; if (!L.length || me.mon) return;   /* (let go of or fallen: the same words, and a monster hears nothing of it; owner message 480) */ const w = L.length == 1 ? nm(L[0]) : L.length == 2 ? nm(L[0]) + ' and ' + nm(L[1]) : L.length + ' pieces'; say(w[0].toUpperCase() + w.slice(1) + (L.length > 1 ? ' lie' : ' lies') + (!mine ? ' on the ground somewhere' : alive(by) ? ' on the ground by you' : ' where you fell') + (air ? '. No smoke marks it. ' : ', under blue smoke. ') + n, 6); return }
  if (ev.e == 'pcg') modeTone('done'); else modeTone('find', ev.i);
  if (me.mon) { say(air ? 'They have found a piece.' : 'They have ' + n, 3); return }
  if (air && by) { const k = mine ? pcLoad(me).length : 0, tip = mine && ev.e == 'pcg' ? k > 1 ? ' You carry ' + k + '. Any red flares will do.' : ' Bring it to any red flares.' : ''; say(who + has + nm(ev.i) + '.' + tip, tip ? 5.5 : 4); return }
  if (air && ev.e == 'pcg') { say(nm(ev.i)[0].toUpperCase() + nm(ev.i).slice(1) + ' lies by its blue smoke.', 5); return }
  if (ev.e == 'pcg' && !by) { say(nm(ev.i)[0].toUpperCase() + nm(ev.i).slice(1) + ' lies under a blue smoke. ' + n, 5); return }
  /* (the first time it says that the smoke is theirs to put out) */
  const tip = ev.e == 'pcg' && mine && !D.smo && pcHave() < S.n ? ' Put the smoke out, or leave it.' : ''; if (tip) D.smo = 1;
  say(who + has + nm(ev.i) + '. ' + n + tip, tip ? 5.5 : 4);
}
/* the pause screen: every piece and how it stands; never where */
function pcRows() {
  const S = pcS(), D = G.md, cap_ = t => t[0].toUpperCase() + t.slice(1);
  return S.T.slice(0, S.n).map((x, i) => { const h = pcHeld(i), in_ = D.dl && D.dl[i]; return {n: cap_(PC_NM[x.pc].replace(/^the /, '')), d: in_ || h && !S.air ? 1 : 0, t: in_ ? 'Delivered' : h ? h === G.me ? 'You have it' : (cleanName(h.name) || 'Somebody') + ' has it' : D.d[i] ? 'Fell to the ground' : cap_(x.k == 'search' && x.j == 'find' ? 'search a place' : x.w)} });
}
function pcList() {
  const at = $('pinfo'), S = pcS(); let L = $('ppcs'); if (!at) return;
  if (!S || !G.me || G.me.mon) { if (L) L.hidden = true; return }
  if (!L) { L = el('ul'); L.id = 'ppcs'; at.after(L) }
  const R = pcRows(), k = JSON.stringify(R); L.hidden = false; if (L.k === k) return; L.k = k; L.textContent = '';
  for (const q of R) { const b = el('li', q.d ? 'dn' : ''); b.append(el('b', null, q.n), el('small', null, q.t)); L.append(b) }
}
/* the results */
const pcAllN = n => n == 1 ? 'The piece' : n == 2 ? 'Both pieces' : 'All ' + n + ' pieces';
function pcEnd(R, line) {
  const n = R.md.gn, g = R.md.gd, air = R.md.pc > 1, m = R.P.length, s = R.P.filter(p => p.ok).length;
  if (!line) return R.w == 'set' ? 'The recorder is whole' : R.w == 'lost' && s ? 'Pieces were still missing' : null;
  if (R.w == 'set') return pcAllN(n) + ' in ' + clk(R.t) + '. The station can be heard again' + (m > 1 && s < m ? ', by the ' + s + ' of ' + m + ' who lived.' : '.');
  if (R.w == 'monster') return (air ? 'They delivered ' : 'They found ') + g + ' of ' + n + ' pieces before ' + (R.M.length > 1 ? 'the monsters' : 'it') + ' got them all.';
  if (R.w == 'lost') return (s ? 'Time was up with ' : 'Nobody was left, with ') + g + ' of ' + n + ' pieces ' + (air ? 'delivered.' : 'found.');
  return null;
}

/* ---------- AI people (how they find them: 55h; whose work it is: 55i) ---------- */
/* may AI person e do i now? (helpMay asks, when somebody real is or was among the hunted) */
function pcMay(e, S, x, i) {
  if (x.dp) return false;
  /* what somebody dropped: a player close by takes it themselves if they want it */
  if (x.k == 'piece') return !HELP.in || G.t - ((G.md.ct || {})[x.i] || 0) > 20;
  if (!HELP.in) return G.t - (HELP.la > HELP.gone ? HELP.la : HELP.gone) > (HELP.la > HELP.gone ? 25 : HELP_T.gone[hardOf()]);   // (nobody real left: slowly on, one after the other)
  if (helpFree() || HELP.me > 0 && HELP.ai < helpUpTo(HELP.me) || (HELP.mT > 0 || HELP.far > 150) && HELP.aT < helpUpTo(HELP.mT) || HELP.ownI === i || (HELP.near.get(i) || 0) >= HELP_T.near) return true;
  if (e.fw && dist2(e.pos, x.p) < 35) { const p = ent(e.fw); return !!p && !(p.use && p.use.k == 'mode') && dist2(p.pos, x.p) < 35 && ((HELP.near.get(i) || 0) > 2 || dist2(p.pos, x.p) > 7 && G.t - HELP.la > 25) }
  if (G.t - HELP.t0 > HELP_T.left[hardOf()] && HELP.own < helpShare()) { HELP.own++; HELP.ownI = i; return true }
  return false;
}
/* what an AI person has on them they bring to the nearest flares they know of, and wait there for the canister (modeAI). false: nothing to bring, or they know of none yet */
function pcBringAI(e, S, A, I, face, scan) {
  if (!S.air || !pcLoad(e).length) return false; const K = knowOf(e); let b = null, bd = 1e9;
  for (const x of S.air.T) { const q = K.T.get(kpK(x.p)), d = q ? dist2(q.p, e.pos) - (A.bri === x ? 60 : 0) : 1e9; if (d < bd) { bd = d; b = [x, q] } } if (!b) return false;
  const [x, q] = b, p = q.sure ? x.p : q.p, B = pcBox(), d = dist2(p, e.pos); A.bri = x; A.why = 'bring'; if (!q.sure) { knowMiss(K, x, e, .05); if (d < 5) { scan(); return true } }
  if (B && S.air.T[B.i] === x && d < 60) { if (dist2(B.p, e.pos) > PCAN.arm - .15) go(e, I, B.p, e.en > 20, .7); else { face(B.p, .3); const u = interact(e); if (u && u.bx) I.use = e.usedE && !e.use ? 0 : 1 } return true }
  if (d > 6) go(e, I, p, d > 30 && e.en > 30, 3); else scan(); return true;
}
/* the smoke: whoever just did the work puts it out before they go on, unless something is after them; and one that somebody left
   burning a while ago is put out in passing, when no player is about who might be on the way there for it */
const pcQuiet = e => !(e.ai.threat && G.t - e.ai.threat.t < 30);
function pcSmokeAI(e, S, A, I, face) {
  if (e.use && !A.smg || !pcQuiet(e)) { A.smg = null; return false }
  const D = G.md; let g = A.smg;
  if (g && (g.md !== D || D.sm[g.i] || G.t > g.u)) { if (g.md === D && !D.sm[g.i]) A.smN = G.t + 60; g = A.smg = null }
  if (!g && !(A.smN > G.t)) {
    A.smN = G.t + .7;
    for (let i = 0; i < S.n && !g; i++) {
      if (!D.d[i] || D.sm[i]) continue; const d = dist2(S.T[i].sg, e.pos), own = D.by[i] === e.id;
      if (d > (own ? 30 : 13) || abs(S.T[i].sg[1] - e.pos[1]) > 5) continue;
      if (!own && ((A.smO ||= {})[i] ||= G.t) > G.t - 20) continue;
      if (hunters().some(h => h !== e && (h.ai ? h.ai.smg && h.ai.smg.i === i : alive(h) && dist2(h.pos, S.T[i].sg) < 9))) continue;
      g = A.smg = {i, md: D, u: G.t + 14 + d};
    }
  }
  if (!g) return false;
  const p = S.T[g.i].sg; A.why = 'smoke'; if (dist2(p, e.pos) > 1.35) go(e, I, p, 0, 1); else { face(p, .2); const q = interact(e); if (q && q.sm && q.i === g.i) I.use = e.usedE && !e.use ? 0 : 1 }
  return true;
}

/* ---------- what stands there ---------- */
/* the smoke can: a squat tin on a foot with a ring to pull; with the lid shut when it is out */
function pcMeshes() {
  if (MS.pcOn) return;
  for (const [k, on] of [['pcOn', 1], ['pcOff', 0]]) {
    const m = new Mesh();
    m.tube([[0, -.03, 0], [0, .015, 0], [0, .03, 0]], [.15, .15, .10], 14, 26, {ur: 1, cap: 26});
    m.tube([[0, .03, 0], [0, .27, 0], [0, .285, 0]], [.085, .085, .074], 16, L.PAINT, {ur: 1, cap: on ? 20 : 26});
    for (const y of [.085, .225]) m.tube([[0, y - .006, 0], [0, y + .006, 0]], [.0885, .0885], 16, 26, {ur: 1});
    if (on) { m.tube([[0, .28, 0], [0, .30, 0]], [.045, .04], 12, 27, {ur: 1, cap: 27}); m.tube([[.09, .27, .0], [.17, .30, .0], [.23, .25, 0]], [.05, .052, .05], 12, 26, {ur: 1, cap: 26}) }
    else { m.tube([[0, .283, 0], [0, .315, 0], [0, .32, 0]], [.091, .091, .07], 16, 26, {ur: 1, cap: 26}); m.tube([[-.03, .32, 0], [-.025, .35, 0], [.025, .35, 0], [.03, .32, 0]], [.006, .006, .006, .006], 5, 26, {ur: 1}) }
    MS[k] = m.build();
  }
  /* a piece: a flat hard case with metal edges, a handle and a white label */
  const m = new Mesh(), Y = .075; box(m, [0, Y, 0], [.125, .068, .085], I3, L.PAINT, {us: 1.1});
  for (const s of [-1, 1]) { box(m, [s * .124, Y, 0], [.005, .072, .089], I3, 26); box(m, [s * .07, Y + .01, .087], [.014, .016, .006], I3, 26) }
  box(m, [0, Y + .012, 0], [.127, .003, .087], I3, 26); box(m, [0, Y + .0695, -.01], [.07, .0012, .045], I3, L.BIRCH, {us: 2});
  m.tube([[-.045, Y, .088], [-.042, Y - .002, .118], [.042, Y - .002, .118], [.045, Y, .088]], [.006, .007, .007, .006], 6, 20, {ur: 1}); MS.pcCase = m.build();
  /* the canister: a round steel tube, orange bands, a shackle on top for the cord; and its bottom with a handle under it, rods and a shelf for the pieces */
  const b = new Mesh(), R = PCAN.r, N = 20, z0 = PCAN.len;
  b.tube([[0, .012, 0], [0, .05, 0], [0, .56, 0], [0, .62, 0], [0, .66, 0]], [R, R, R, R * .86, R * .42], N, 26, {ur: 2, cap: 20});
  for (const [y, t] of [[.05, .03], [.30, .045], [.52, .03]]) b.tube([[0, y - t, 0], [0, y, 0], [0, y + t, 0]], [R + .004, R + .006, R + .004], N, L.PAINT, {ur: 2});
  for (const k of [0, 1, 2]) { const a = k * TAU / 3 + .5; box(b, [sin(a) * (R + .006), .30, cos(a) * (R + .006)], [.012, .24, .012], [cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)], 26) }
  b.tube([[-.04, .655, 0], [-.045, .71, 0], [-.02, .76, 0], [.02, .76, 0], [.045, .71, 0], [.04, .655, 0]], [.009, .009, .009, .009, .009, .009], 7, 26, {ur: 1}); b.tube([[0, .745, 0], [0, .79, 0], [0, .83, 0]], [.012, .022, .012], 8, 20, {ur: 1, cap: 20}); MS.pcCan = b.build();
  const d = new Mesh(), H_ = PCAN.tray; d.tube([[0, -.022, 0], [0, -.012, 0], [0, .010, 0], [0, .014, 0]], [R * .95, R + .004, R + .004, R * .9], N, 26, {ur: 2, cap: 26}); d.tube([[0, H_ / 2 - .004, 0], [0, H_ / 2 + .004, 0]], [R * .86, R * .86], N, 20, {ur: 2, cap: 20});
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4; d.tube([[sin(a) * R * .8, .01, cos(a) * R * .8], [sin(a) * R * .8, H_, cos(a) * R * .8]], [.006, .006], 6, 26, {ur: 1}) }
  d.tube([[-.055, -.018, 0], [-.05, -.055, 0], [.05, -.055, 0], [.055, -.018, 0]], [.008, .009, .009, .008], 7, L.PAINT, {ur: 1}); MS.pcTray = d.build();
}
const PC_DT = 1 / 60, PC_GONE = 24;   // (how long the last of the smoke goes on rising after it is put out)
/* the canister on its cord, its bottom as far out as whoever works at it has it, and what lies on that (drawn wherever the cord's end is: 54i) */
const PC_SC = .42;   // (a piece out of its case, as it goes in: a palm wide)
const pcSlot = k => [k % 2 ? .052 : -.052, .016 + (k % 4 > 1 ? PCAN.tray / 2 : 0), .01];
let pcOut = 0, pcOutT = 0;
function pcBoxShow(props, cam) {
  const V = HV.S, Q = V && V.rope, h = G.md && G.md.hl; if (!props || !Q || HV.film || !h || !h.dp || dist(Q.foot, cam) > 120) return; pcMeshes();
  const C = pcTin(G.t, h, Q), n = C.n, a = acos(clamp(n[1], -1, 1)), l = hypot(n[0], n[2]) || 1, sn = sin(a / 2), q = qMul([n[2] / l * sn, 0, -n[0] / l * sn, cos(a / 2)], qY((h.yb || 0) + C.w)); let out = 0, L = null;
  for (const e of G.ents) { const D = e.use && e.use.k == 'mode' && e.rig && e.rig.DO; if (D && D.on && D.task && D.task.k == 'can' && (D.op || 0) >= out) { out = D.op || 0; L = D.inB } }
  const dt = clamp(T0 - pcOutT, 0, .1); pcOutT = T0; pcOut = out > pcOut ? out : damp(pcOut, out, 14, dt); if (pcOut < .003) pcOut = 0;
  const base = madd(C.bot, n, -PCAN.tray * pcOut), at = k => add(base, qTurn(q, pcSlot(k))); props.push({m: 'pcCan', p: C.bot, q, ts: 1}, {m: 'pcTray', p: base, q, ts: 1}); if (!pcOut) return;
  let k = 0; for (; k < min(h.bx || 0, 4); k++) props.push({m: 'pcCase', p: at(k), q: qMul(q, qY(k * .4)), s: [PC_SC, PC_SC, PC_SC], ts: 1});
  for (const b of L || []) { const v = smooth(0, .14, T0 - b.t), s = at(k % 4); props.push({m: 'pcCase', p: b.p ? mix3(b.p, s, v) : s, q: qMul(q, qY(k * .4)), s: [PC_SC, PC_SC, PC_SC], ts: 1}); k++ }
}
function pcLights(S, cam, LC, parts, props, look) {
  if (S.air) pcBoxShow(props, cam);
  const D = pcArr(G.md), lh = look ? hypot(look[0], look[2]) : 0;
  /* a column that is behind the camera or well to its side is not made at all: there can be ten (look: where the camera looks) */
  const seen = (p, d) => !(lh > .55 && d > 60) || ((p[0] - cam[0]) * look[0] + (p[2] - cam[2]) * look[2]) / lh > d * .25 - 55;
  for (let i = 0; i < S.T.length; i++) {
    const x = S.T[i], pc = x.k == 'piece', open = !D.d[i], ds = dist(x.sg, cam);
    if (x.dp) { if (seen(x.sg, ds)) flareSpot(x, i - 2 * S.n, ds, cam, LC, parts, PC_DT, 700 + i * 5); continue }
    if (pc) {
      if (!open) continue;
      if (props && ds < 80) { pcMeshes(); props.push({m: 'pcCase', p: x.p, q: qY(i * 1.3), ts: 1}) }
      if (!S.air && seen(x.sg, ds)) taskSigns(x.sg, ds, cam, parts, LC, i, 0); continue;
    }
    if (open) {   /* the lantern at the work */
      const Ln = lanternAt(x), d = dist(x.p, cam), f = .82 + .18 * sin(T0 * 3.1 + i * 2) * sin(T0 * 11 + i), p = Ln.L, g = smooth(4, 30, d);
      if (d < 260) { if (props && d < 90) { lanternMeshes(); props.push({m: Ln.in ? 'mlanF' : 'mlanS', p: Ln.p, q: Ln.q, ts: 1}) }
        if (d < 120) LC.push({p: add(p, [0, .05, 0]), c: [12 * f, 7.5 * f, 3.4 * f], r: 15, i: i * 7});
        parts.push({p, s: .05 + d * .0055, t: 0, c: [2.2 * f * (.25 + .75 * g), 1.3 * f * (.25 + .75 * g), .55 * f * (.25 + .75 * g), 1]}) }
    }
    const out = D.sm[i]; if (props && ds < 80) { pcMeshes(); props.push({m: out ? 'pcOff' : 'pcOn', p: x.sg, q: qY(i * 1.7), ts: 1}) }
    if (!seen(x.sg, ds)) continue; if (!out) { taskSigns(x.sg, ds, cam, parts, LC, i, 0); continue }
    /* put out: nothing new comes up, and the last of the column rises and is gone */
    const t = G.t - ((D.smT || 0)[i] ?? -99); if (t > PC_GONE || t < 0) continue;
    const q = []; taskSigns(x.sg, ds, cam, q, [], i, 0); for (const s of q) if (s.t == 3) { const y = s.p[1] - x.sg[1] - .4 - t * 4.2; if (y > 0) { s.c[3] *= smooth(0, 6, y); parts.push(s) } }
  }
}
