/* ===== The Shrike's own mind, and what people make of it (53g-shrike-fly, docs/work/shrike.md) =====
   THE SHRIKE lives over the woods. It circles where it last heard somebody, sits down on a tree top to listen, and falls on whoever
   stands under the open sky, or snatches them up. Trees and houses it keeps away from: whoever is under one it waits for, outside, for
   a while; then it looks for somebody else, or, when nobody there can hurt it, comes in on foot. Struck, it goes up and away.
   PEOPLE hear its wings from far off. They get under a tree or a roof and stay there until it is gone or they have had enough of
   waiting; who has a gun shoots at it; whoever it falls on jumps aside, if they are quick. */
const SKA = {
  high: [9.5, 10.5, 13.5, 18],   // from how far over them it likes to fall [Easy .. Brutal]: the higher, the worse
  rest: [14, 13, 15, 6],      // seconds between two attacks
  first: [60, 45, 32, 0],   // seconds of the night before the first: it is there long before the others are, and they hear its wings first
  blind: [90, 55, 35, 20],  // seconds without a trace of anybody until it comes down and looks for them on foot
  wait: [[20, 38], [13, 27], [9, 20], [5, 12]],   // seconds it waits outside for somebody under cover, before it comes in on foot or gives up
  sit: [6, 15],             // and sits on one tree
  foot: 24                  // seconds on foot before it goes up again
};
/* over whom is what (53g coverOver), looked at twice a second */
function coverNow(h) { const c = h.cvC; if (c && c.t > G.t - .5 && c.t <= G.t && dist2(c.p, h.pos) < .8) return c.v; const v = coverOver(h.pos); h.cvC = {t: G.t, p: [...h.pos], v}; return v }
/* from over the trees leaves hide who is under them, and a roof hides everybody */
{ const f = monSees; monSees = (m, h) => { const v = f(m, h); if (!(v > 0) || !isShrike(m) || m.pos[1] - h.pos[1] < 5) return v; const c = coverNow(h); return c == 2 ? 0 : c ? v * .25 : v } }
/* it goes there through the air: h metres over the ground, over what stands in its way */
function skyTo(m, A, I, T, run, h) {
  const dx = T[0] - m.pos[0], dz = T[2] - m.pos[2], d = hypot(dx, dz), v = hypot(m.vel[0], m.vel[2]), a = d > .1 ? 1 / d : 0, f = min(20, d), g = max(terrainH(m.pos[0], m.pos[2]), terrainH(m.pos[0] + dx * a * f, m.pos[2] + dz * a * f)), y = m.pos[1] - g;
  if (d > 1) { I.mx = dx * a; I.mz = dz * a; if (d < 4) { I.mx *= d / 4; I.mz *= d / 4 } I.run = run; A.wy = atan2(dx, dz) }
  if (d > 3 && v < 1.2) { A.skB = (A.skB || 0) + G.dtA; if (A.skB > .35) { A.skU = G.t + 1.3; A.skB = 0 } } else A.skB = 0;
  I.jumpHeld = y < h - 1 || A.skU > G.t ? 1 : 0; I.crouch = !I.jumpHeld && y > h + 1.5 ? 1 : 0; return d;
}
/* how far it is free that way, metres: no crown, no trunk, near the ground nothing built either. A little wider than it is itself */
function skyFree(o, d, L) {
  const C = crownPush([...o], 1.1), hit = p => { if (crownPush([...p], 1.1)) return 1; let h = 0; treesNear(p[0], p[2], t => { if (hypot(t.x - p[0], t.z - p[2]) < t.r + 1.05 && p[1] < t.y + t.H + .6) h = 1 }); return h };
  if (C && dot(C, d) < .1) return 0; for (let s = C ? 2.6 : 1.1; s < L + 1.1; s += 1.1) if (hit(madd(o, d, min(s, L)))) return max(0, s - 1.1);
  const g = p => p[1] - terrainH(p[0], p[2]), e = madd(o, d, L); if (min(g(o), g(e)) > 10) return L; const up = d[1] < -.05 ? 0 : .35;/* (the ground itself is no wall: it is lifted over that) */ return L * sweep(add(o, [0, up, 0]), add(e, [0, max(up, .8 + terrainH(e[0], e[2]) - e[1]), 0]), .8);
}
/* before it gets there it looks where it is going, and goes round, or over, or slower: whoever flies into a tree or a wall at full speed loses
   its wings. It looks as far ahead as it flies in a second and a bit, a few times a second */
function skyWay(m, A, I) {
  if (I.soft) { I.soft = 0; return }/* (down onto a tree top) */
  const F = MTYPES[3].fly, w = wingOf(m), S = A.sk; if (!w.air || w.dive || m.anim && !m.anim.hit && m.anim.tg != null) return; let l = hypot(I.mx || 0, I.mz || 0), v = I.jumpHeld ? 1 : I.crouch ? -1 : 0; if (l < .05 && v < 1) return;
  const W = S.way || (S.way = {t: 0, s: 1}), a0 = l < .05 ? m.yaw : atan2(I.mx, I.mz);
  if (!(W.t > G.t && W.t < G.t + .2) || abs(wrapA(a0 - W.a0)) > .5 || W.v0 != v) {
    const o = add(m.pos, [0, flyMid, 0]), run = I.run && w.k >= 1, sp = l < .05 ? 0 : run ? flyFast(m, I) : F.walk * min(1, l); let b = null;
    const look = (a, u, c, r) => { const q = a == null ? [0, u * F.up, 0] : [sin(a0 + a) * (r || sp || F.walk), u > 0 ? F.up : u * F.down, cos(a0 + a) * (r || sp || F.walk)], n = len(q), L = a == null ? 6 : n * (run ? 1.25 : 1), f = skyFree(o, mul(q, 1 / n), L), s = c + 2.2 * (1 - f / L); if (!b || s < b.s) b = {s, a, u, f, k: f / L}; return f >= L - .01 };
    if (!look(l < .05 ? null : 0, v, 0)) for (const [a, c] of [[0, .3], [.45, .45], [-.45, .47], [.9, .85], [-.9, .87], [1.5, 1.2], [-1.5, 1.22], [2.4, 1.7], [-2.4, 1.72]]) { if (b && b.s <= c) break; for (const u of v ? [v, 0, 1] : [0, 1]) if ((a || u != v || l < .05) && look(a * W.s, u, c + (u != v ? .1 : 0))) break }
    if (b.a < 0 == W.s > 0 && b.a) W.s = -W.s; Object.assign(W, {t: G.t + .12, a0, v0: v, a: b.a, u: b.u, k: b.k, f: b.f});
  }
  /* (nothing free that way at all: it stays where it is, and goes up as soon as it can) */
  if (W.a != null && (W.a || W.f < 2.2 || l < .05)) { const q = W.f < 2.2 ? .25 : max(l, .6); I.mx = sin(a0 + W.a) * q; I.mz = cos(a0 + W.a) * q }
  I.jumpHeld = W.u > 0 ? 1 : 0; I.crouch = W.u < 0 ? 1 : 0; if (I.run && (W.k < .8 || w.k < 1)) I.run = 0;
}
/* may it fall on h from here: nothing in the way, as wide as its wings are, neither where they are nor where they will be when it gets there */
function skyFall(m, h) {
  const o = add(m.pos, [0, flyMid, 0]), c = add(h.pos, [0, 1.5, 0]), t = dist(o, c) / MTYPES[3].fly.dive + .25, v = [h.vel[0] * t, 0, h.vel[2] * t]; if (!flyClear(o, c, 1.5)) return false;
  if (hypot(v[0], v[2]) < .8) return true; const q = add(c, v); q[1] += terrainH(q[0], q[2]) - terrainH(h.pos[0], h.pos[2]); return !coverOver(add(q, [0, -1.5, 0])) && flyClear(o, q, 1.5);
}
/* from which side over h the way down is open: an angle, or null (they stand where trees are all round) */
function skySide(h, hy, a0) { for (let i = 0; i < 8; i++) { const a = a0 + (i % 2 ? 1 : -1) * ceil(i / 2) * PI / 4, o = [h.pos[0] + sin(a) * 4, h.pos[1] + hy + flyMid, h.pos[2] + cos(a) * 4]; if (!crownPush([...o], 1.2) && flyClear(o, add(h.pos, [0, 1.5, 0]), 1.6)) return a } return null }
/* a good tree top near p */
function skyTree(m, A, p, R = 40) { let b = null, bs = 1e9; for (let i = 0; i < 24; i++) { const a = r01() * TAU, r = 6 + r01() * R; treesNear(p[0] + sin(a) * r, p[2] + cos(a) * r, t => { if (!crowned(t) || t.H < 14 || rimDist(t.x, t.z) > -12 || A.bad && A.bad.get('t' + t.x + ',' + t.z) > G.t) return; const d = hypot(t.x - p[0], t.z - p[2]), s = abs(d - 16) + hypot(t.x - m.pos[0], t.z - m.pos[2]) * .3 - t.H * .5; if (s < bs) { bs = s; b = t } }) } return b }
/* the nearest place it can take off from */
function skyRoom(m) { for (let i = 0; i < 16; i++) { const a = i * 2.4 + m.id, r = 3 + i * .9, p = [m.pos[0] + sin(a) * r, 0, m.pos[2] + cos(a) * r]; p[1] = terrainH(p[0], p[2]); if (!coverOver(p) && deepAt(p) == false) return p } return null }
const armedN = (H, p, R) => H.filter(o => o.state == 'ok' && dist(o.pos, p) < R && o.tool && (o.tool.ammo > 0 || WPN[o.tool.k] && WPN[o.tool.k].d > 20)).length;
/* true: this frame is its own; else it does as any of them on foot (50-ai) */
function shrikeAI(m, A, I, dt) {
  I.on = null; G.dtA = dt; const w = wingOf(m), H = hunters().filter(h => alive(h) && !h.kst), k = hardOf(m); if (!monSightOn(m) || !H.length || m.state == 'down' || m.state == 'kill' || w.hit || w.stun) return false;
  const S = A.sk || (A.sk = {k: 'go', t: 0, idx: A.idx || 0, hv: 22 + 5 * r01() + 4 * ((A.idx || 0) % 2), sit: .25 + .6 * r01(), sn: .2 + .5 * r01(), n: SKA.first[k] * (.8 + .4 * r01())}), set = (n, o) => { S.k = n; S.t = 0; S.T = null; Object.assign(S, o) };
  const sc = temper('sc', m), up = w.air || w.perch && w.perch != 2; S.t += dt; S.n = max(0, S.n - dt);
  /* somebody in its claws: up, away from the others, and let go */
  if (m.state == 'hold') {
    A.hq = 0; const v = G.ents.find(x => x.id == m.vic); if (v && v.state == 'dead') { if (w.air) I.atk = 1; return !!w.air }/* (a body: 46g bodyAI, on foot) */ if (!w.air) { if (S.car == null) S.car = r01() < .6 && !flyNo(m) ? 1 : 0; if (!S.car) return false; if (m.ht > .4) I.q = 1; return true }
    const h = m.pos[1] - flyFloor(m.pos); I.jumpHeld = 1; const o = H.filter(x => x.id != m.vic).sort((a, b) => dist(a.pos, m.pos) - dist(b.pos, m.pos))[0], a = o ? atan2(m.pos[0] - o.pos[0], m.pos[2] - o.pos[2]) : m.yaw; I.mx = sin(a); I.mz = cos(a); A.wy = a; A.wp = 0;
    if (S.dropH == null) S.dropH = [4.5, 5.5, 6.6, 7.4][k]; if (h > S.dropH || m.airH > 4.5) { I.atk = 1; S.dropH = null; S.n = SKA.rest[k] * (.7 + .6 * r01()); set('go') } return true;
  }
  S.car = null; if (!up && (S.foot || 0) > G.t) return false;
  /* --- on the ground, and it wants to be up there --- */
  const press = nightQ(); if (!up) {
    if (m.state == 'tree') { I.crouch = 1; return true }
    /* somebody lies there right by it and nobody else can hurt it: it stays and finishes them */
    const v = H.find(h => dist(h.pos, m.pos) < 5 && (h.state != 'ok' || h.life < 55)); if (v && armedN(H.filter(h => h != v), m.pos, 24) < 1 && !S.fin) { S.fin = 1; S.foot = G.t + 6 + 5 * r01(); A.tg = v.id; A.sel = G.t + 6; A.rest = 0; A.mode = 'strike'; A.mt = 0; A.pl = G.t; return false }
    if (m.anim || m.cd > .2) return true; if (!flyNo(m)) { I.q = 1; S.fin = 0; set('go'); return true }
    if (!S.T || dist2(S.T, m.pos) < 1.2 || S.t > 7) { S.T = skyRoom(m); S.t = 0; if (!S.T) { S.foot = G.t + 5; return false } } go(m, I, S.T, 1, .8); A.wy = atan2(I.mx, I.mz); A.wp = 0; return true;
  }
  S.fin = 0; A.rest -= dt; A.mt = 0; monKnow(m, A, H, press);
  if ((H.length < 3 && G.t < (45 + 30 * (3 - H.length)) * temper('early', m))) A.rest = max(A.rest, 4);
  /* struck: up, and off for a while */
  if (A.ll != null && m.life < A.ll - 12) set('off', {fa: atan2(m.pos[0] - (m.lastBy != null && G.ents.find(x => x.id == m.lastBy) || H[0]).pos[0], m.pos[2] - (m.lastBy != null && G.ents.find(x => x.id == m.lastBy) || H[0]).pos[2]), T1: (5 + 6 * r01()) * lerp(1.3, .5, k / 3)}); A.ll = m.life;
  /* whom: under the open sky, alone and unarmed first */
  if (!(S.sel > G.t)) {
    S.gn = armedN(H, m.pos, 48);/* (over people with guns it stays higher, and farther out) */ S.sel = G.t + 1.1; let b = null, bs = -99; for (const h of H) {
      if (h.state == 'held' || h.state == 'pinned') continue; const K = A.know.get(h.id); if (!K) continue; const c = coverNow(h), seen = K.q == 2 && G.t - K.t < 2, n = H.filter(o => o != h && dist(o.pos, h.pos) < 9).length;
      const s = 2 - dist2(K.p, m.pos) / 60 + (seen ? 1 : 0) - (seen ? [0, .9, 1.8][c] : .4) - n * .25 - armedN(H, h.pos, 14) * .6 - (monsters().some(o => o != m && alive(o) && o.ai && (o.ai.sk ? o.ai.sk.id : o.ai.tg) === h.id) ? 1.3 : 0) + (S.id == h.id ? .5 : 0) - (A.bad && A.bad.get('h' + h.id) > G.t ? 3 : 0) + leftVal(m, h, []) * .5; if (s > bs) { bs = s; b = h }
    } S.id = b ? b.id : null; A.tg = S.id;
  }
  const h = H.find(x => x.id == S.id) || H[0], K = A.know.get(h.id) || {p: h.pos, t: -99, q: 0, v: [0, 0, 0]}, seen = K.q == 2 && G.t - K.t < 1.2, cov = coverNow(h), D = dist2(h.pos, m.pos), Y = m.pos[1] - h.pos[1], on = max(0, h.pos[1] - terrainH(h.pos[0], h.pos[2]));/* (they stand on something: from higher up) */ A.wp = -.35; A.why = S.k;
  if (S.k == 'off') { if (w.perch) { I.q = 1; return true } skyTo(m, A, I, [m.pos[0] + sin(S.fa) * 30, 0, m.pos[2] + cos(S.fa) * 30], 1, S.hv + 6); if (rimDist(m.pos[0], m.pos[2]) > -30) S.fa += dt * 2; if (S.t > S.T1) set('go'); return true }
  const can = seen && !cov && A.rest <= 0 && S.n <= 0 && h.state != 'held' && !(isLeft(h) && k < 3);
  /* --- at them --- */
  if (can && D < 42 && S.k != 'at' && !(armedN(H, h.pos, 16) > 1 + (k > 1 ? 1 : 0) && G.t < (S.dare = S.dare || G.t + 45 + 40 * r01()))) { set('at', {dare: null, snag: h.state == 'ok' && r01() < S.sn * (H.filter(o => o != h && dist(o.pos, h.pos) < 14).length ? .5 : 1) ? 1 : 0, ang: r01() * TAU, aT: 0, no: 0}) }
  if (S.k == 'at') {
    if (!can && (!seen && S.t > 2 || cov && seen) || S.t > 11) { if (cov) set('wait', {T1: lerp(...SKA.wait[k], r01())}); else set('go'); return true }
    const c = add(h.pos, [0, .9, 0]); A.wy = atan2(c[0] - m.pos[0], c[2] - m.pos[2]); A.wp = clamp(-atan2(Y, max(.5, D)), -1.4, .3);
    if (w.perch) { if (Y > 6 && Y < SKA.high[k] * 1.6 && D < Y * 1.2 && skyFall(m, h)) { I.atk = 1; I.on = h.id; S.n = SKA.rest[k] * (.7 + .8 * r01()) } else if (w.t > .5) I.q = 1; return true }
    if (S.snag) {
      const wy = A.wy, wp = A.wp; skyTo(m, A, I, h.pos, 1, on + (D > 12 ? 7 : 2.4)); A.wy = wy; A.wp = wp; if (D < 5.5 && Y < 5 && abs(wrapA(wy - m.yaw)) < .6 && m.cd <= 0 && !m.anim && flyClear(add(m.pos, [0, flyMid, 0]), add(h.pos, [0, 1.6, 0]), 1.5)) { I.grab = 1; I.on = h.id; S.n = SKA.rest[k] * (.6 + .6 * r01()); S.tr = (S.tr || 0) + 1; if (S.tr > 2) { S.tr = 0; set('off', {fa: r01() * TAU, T1: 3}) } } return true;
    }
    /* up over them, on the side where the sky over them is open, and down. None is: not here */
    if (!(S.aT > G.t)) { S.aT = G.t + 1.2; const a = skySide(h, SKA.high[k] + on, S.ang); if (a == null) { if (++S.no > 2) { aiBad(A, 'h' + h.id, 9 + 6 * r01()); S.sel = 0; set('go'); return true } } else { S.no = 0; S.ang = a } }
    const hy = SKA.high[k] * (1 + .25 * sin(S.idx + S.ang)), T = [h.pos[0] + sin(S.ang) * 5, 0, h.pos[2] + cos(S.ang) * 5], wy = A.wy, wp = A.wp; skyTo(m, A, I, T, D > 9 ? 1 : 0, on + hy); A.wy = wy; A.wp = wp;
    if (Y > hy * .85 && Y < hy * 1.3 && D < Y * .8 && S.t > .8 && skyFall(m, h)) { I.atk = 1; I.on = h.id; S.n = SKA.rest[k] * (.7 + .8 * r01()); S.ang += 1.5 + r01() * 2; set('go') } return true;
  }
  /* --- they are under a roof or a tree: near, but not over them --- */
  if (seen && cov && D < 40 && S.k == 'go') set('wait', {T1: lerp(...SKA.wait[k], r01())});
  if (S.k == 'wait') {
    if (S.t > S.T1) { const a = armedN(H, h.pos, 16); if (D < 45 && a < 1 + (k > 1 ? 1 : 0) && r01() < [.35, .5, .65, .85][k] && A.rest <= 0) { S.foot = G.t + SKA.foot * (.7 + .6 * r01()); A.sel = G.t + 5; A.mode = 'prowl'; A.pt = null; set('land'); return true } aiBad(A, 'h' + h.id, 18 + 14 * r01()); S.sel = 0; set('go'); return true }
  }
  if (S.k == 'land') {/* (over a tree it would only sit down on it again: to an open spot first) */
    if (w.perch) { I.q = 1; S.T = null; return true }
    if (S.hs) { if (S.t < 14 && dist2(S.hs, m.pos) > 17) { skyTo(m, A, I, S.hs, dist2(S.hs, m.pos) > 30 ? 1 : 0, 16); return true } S.hs = null; S.t = 0 }
    S.T = S.T || skyRoom(m); const l = S.T ? dist2(S.T, m.pos) : 0; if (l > 1 && S.t < 9) { const k = min(1, l / 4) / l; I.mx = (S.T[0] - m.pos[0]) * k; I.mz = (S.T[2] - m.pos[2]) * k; I.crouch = 0; return true }
    { I.crouch = 1; if (S.t > 6) { const a = S.idx + S.t; I.mx = sin(a); I.mz = cos(a) } if (S.t > 14) set('go') } return true
  }
  /* --- round where they may be; now and then on a tree top, quite still, listening --- */
  const age = G.t - (K.lt ?? -99);
  /* nobody to be seen from up here for a good while: somebody sits still under a roof or a bush. It comes down and looks on foot, the nearest house first */
  if (S.k == 'go' && age > SKA.blind[k] && A.rest <= 0 && !(S.lf > G.t)) {
    if (!S.lf) S.lf = G.t + SKA.blind[k] * (.4 + .6 * r01()); else { S.lf = G.t + SKA.blind[k] + 30 * r01(); const f = fuzz(h), L = wayHouses(m, [f[0], 0, f[1]], 45).sort((a, b) => dist2(a, m.pos) - dist2(b, m.pos)).slice(0, 2); S.foot = G.t + 62; A.sel = 0; A.mode = 'prowl'; A.pt = null; A.srch = L.length ? {id: h.id, L, i: 0, t0: G.t, until: G.t + 70} : null; set('land', {hs: L[0]}); return true }
  }
  const C = S.k == 'wait' ? h.pos : age < 40 ? K.lp : (() => { const f = fuzz(h); return [f[0], h.pos[1], f[1]] })();
  if (w.perch) { S.tree = null; if (w.t > (S.sT ??= lerp(...SKA.sit, r01())) || dist2(C, m.pos) > 60) { S.sT = null; I.q = 1; S.nS = G.t + 10 + 16 * r01() } A.wy = (A.wy ?? m.yaw) + sin(G.t * .7 + S.idx) * dt * .8; if (age < 6) A.wy = atan2(C[0] - m.pos[0], C[2] - m.pos[2]); return true }
  if (S.tree) {
    const t = S.tree, d = skyTo(m, A, I, [t.x, 0, t.z], hypot(t.x - m.pos[0], t.z - m.pos[2]) > 10 ? 1 : 0, max(t.H + 2.5, 14)), over = m.pos[1] - t.y - t.H; if (d < 1.8) { I.crouch = m.vel[1] > -3.5 ? 1 : 0; I.jumpHeld = 0; I.soft = 1 }/* (softly: it is a tree) */ S.tT -= dt; if (S.tT < 0) { aiBad(A, 't' + t.x + ',' + t.z, 90); S.tree = null; S.nS = G.t + 5 } return true;
  }
  if (!(S.nS > G.t) && dist2(C, m.pos) < 45 && !can) { S.nS = G.t + 9; if (r01() < S.sit) { S.tree = skyTree(m, A, C); S.tT = 9; if (S.tree) return true } }
  if (!S.T || S.t > S.T2 || dist2(S.T, m.pos) < 4) { const b = atan2(m.pos[0] - C[0], m.pos[2] - C[2]) + A.dir * (.7 + .7 * r01()), R = (S.k == 'wait' ? 17 : A.rest > 0 || S.gn > 1 ? 36 : age < 15 ? 11 : 20) + 9 * r01(); S.T = [C[0] + sin(b) * R, 0, C[2] + cos(b) * R]; const e = rimDist(S.T[0], S.T[2]); if (e > -14) { const q = 1 - (e + 14) / hypot(S.T[0], S.T[2]); S.T[0] *= q; S.T[2] *= q } S.T2 = S.t + 4 + 4 * r01(); if (r01() < .15) A.dir *= -1 }
  skyTo(m, A, I, S.T, dist2(C, m.pos) > 30 || r01() < .3 ? 1 : 0, S.hv + (S.gn > 1 ? 12 : 0) + 3 * sin(G.t * .13 + S.idx * 2)); return true;
}
{ const f = monAI; monAI = (m, A, I, dt) => isShrike(m) && alive(m) && shrikeAI(m, A, I, dt) ? skyWay(m, A, I) : f(m, A, I, dt) }

/* ---------- people under it ---------- */
/* how far off its wings are heard: loudest climbing, almost nothing gliding or falling; sitting it makes no sound */
const wingHear = m => { const w = wingOf(m); return !w.air ? 0 : w.dive ? 12 : 22 + 30 * w.hard };
function skyHeard(e, A) {
  if (A.shT > G.t) return; A.shT = G.t + .22 + .1 * r01(); const hr = statOf(e, 'hearing');
  for (const m of monsters()) {
    if (!isShrike(m) || !alive(m)) continue; const d = dist(m.pos, e.pos); if (d > wingHear(m) * hr * wxEar(m.pos)) continue;
    A.sky = {t: G.t, id: m.id}; if (A.threat && G.t - A.threat.t < .6) continue; const er = d * .2 / hr; A.threat = {p: [m.pos[0] + (r01() - .5) * er, m.pos[1], m.pos[2] + (r01() - .5) * er], v: [0, 0, 0], t: G.t, id: m.id, see: 0};
  }
}
/* where to be safe from above: right by a trunk, or in at a door */
function skyShelter(e, A) {
  let b = null, bs = 1e9; for (let i = 0; i < 9; i++) { const a = i * .8, r = i * 2.4; treesNear(e.pos[0] + sin(a) * r, e.pos[2] + cos(a) * r, t => { if (!crowned(t)) return; const d = hypot(t.x - e.pos[0], t.z - e.pos[2]); if (d < bs && d < 26 && abs(t.y - e.pos[1]) < 5) { bs = d; b = t } }) }
  const r = structNear(e.pos[0], e.pos[2], 34); if (r && HOUSE[r.t] && hypot(r.x - e.pos[0], r.z - e.pos[2]) < bs * 1.3 + 4) return [r.x, r.h, r.z];
  if (!b) return null; const v = norm([e.pos[0] - b.x + .01, 0, e.pos[2] - b.z]), q = b.r + .55; return [b.x + v[0] * q, b.y, b.z + v[2] * q];
}
/* it is after them, and they know that it flies: no ladder up is a way out (51b) */
const skyKnown = A => { const m = A.threat && monsters().find(x => x.id == A.threat.id); return !!m && isShrike(m) && monSightOn(m) };
/* Hunt: they close in on it with whatever they have; but not on one that is up out of reach, with nothing loaded: they go on looking for something better */
const skyOut = (e, A) => { if (!modeOf().howl || !A.threat || e.state != 'ok' || e.tool && e.tool.ammo > 0) return false; const m = monsters().find(x => x.id == A.threat.id); if (!m || !isShrike(m)) return false; const w = wingOf(m); return !!(w.air || w.perch) && !w.dive && m.pos[1] - e.pos[1] > 3.5 };
function skyMind(e, A, I, dt) {
  if (e.state != 'ok' || !A.sky) return; const m = monsters().find(x => x.id == A.sky.id && alive(x)); if (!m) return; const w = wingOf(m), k = compOf(), th = A.threat, seen = th && th.id == m.id && th.see && G.t - th.t < .6; const top = !w.air && (w.perch == 1 || w.perch == 3); if (!w.air && !top || G.t - A.sky.t > 5 + 5 * A.care && !(top && seen)) { A.shel = null; return }
  /* up on something (51b): down again, by the way they came; its roof, if it has one, is as good as a tree. No jumping aside up there, and
     no running for a tree: that would be over the edge. Not up there yet: not now */
  const up = highOn(e), cov = coverNow(e), O = A.lo; if (O && O.up) { if (!up) { A.lo = null; aiBad(A, 'hi' + O.P.id, 60) } else if (e.lad || !cov) { O.up = 0; O.td = G.t } } if (e.lad) return;
  const d = dist2(m.pos, e.pos), clear = () => { for (const q of ['atk', 'thr', 'use', 'jump', 'run', 'crouch', 'h', 'aim']) I[q] = 0; I.stance = undefined; I.mx = I.mz = 0 };
  /* it falls on them: aside, those who are quick enough, at the last moment */
  if (!up && w.dive && d < 9 && m.pos[1] - e.pos[1] > 0) { if (A.dvN != m.dvY) { A.dvN = m.dvY; A.dvG = r01() < [.35, .55, .75][k] * (e.tired ? .5 : 1) ? (r01() < .5 ? 1 : -1) : 0; A.dvW = .6 + .45 * r01() } if (A.dvG && dist(m.pos, e.pos) < 30 * A.dvW + 3) { clear(); const a = atan2(m.pos[0] - e.pos[0], m.pos[2] - e.pos[2]) + A.dvG * PI / 2; I.mx = sin(a); I.mz = cos(a); I.run = 1; A.why = 'jump'; return } }
  const gun = e.tool && e.tool.ammo > 0;
  if (gun && seen && dist(m.pos, e.pos) < (e.tool.k == 'shotgun' ? 13 : 26) && !e.use) {
    clear(); if (!(A.jtT > G.t)) {/* a thing in the night sky is hard to hit, the more so far off and fast */ A.jtT = G.t + .45; const j = (.25 + .035 * dist(m.pos, e.pos) + .07 * len(m.vel)) * [1.5, 1, .65][k]; A.jt = [0, 0, 0].map(() => (r01() + r01() - 1) * 2 * j) }
    const q = add(madd(m.pos, m.vel, .1), A.jt), [a, b] = lookAt(e, q, 1.3); A.wy = a; A.wp = clamp(b, -.7, 1.35); A.snap = 1; A.why = 'fight'; I.aim = 1; const err = abs(wrapA(A.wy - I.yaw)) + abs(A.wp - I.pitch); A.at = err < .09 ? (A.at || 0) + dt : 0; if (A.at > (.22 + A.fear * .25) * [1.7, 1, .6][k]) { I.atk = 1; A.at = 0 } if (cov) return;
  }
  if (top) return;/* (it only sits there: they do as with any other) */
  if (up) { if (!I.aim) A.why = cov ? 'cover' : 'lookout'; return }
  if (e.use || A.dare > G.t) return;
  if (cov) {/* here they are safe from it: not out into the open while it is about, for as long as their patience lasts */
    A.shW = (A.shW || 0) + dt; if (A.shW > 10 + 16 * A.care) { A.shW = 0; A.dare = G.t + 12 + 10 * r01(); return }
    const l = hypot(I.mx, I.mz); if (l > .2 && !coverOver([e.pos[0] + I.mx / l * 2, e.pos[1], e.pos[2] + I.mz / l * 2])) { I.mx = I.mz = 0; I.run = 0; if (!I.aim && !I.use) I.crouch = 1; A.why = 'cover' } return;
  }
  if (!A.shel || !(A.shelT > G.t) || dist2(A.shel, e.pos) < .8) { A.shel = skyShelter(e, A); A.shelT = G.t + 6; if (!A.shel) A.shelT = G.t + 2 }
  const dn = dist(m.pos, e.pos); if (A.shel && (dn < 60 || !A.goal)) { const aim = I.aim; if (!aim) clear(); go(e, I, A.shel, dn < 40 && e.en > 6 ? 1 : 0, .7); A.why = aim ? 'fight' : 'cover'; if (!aim) { A.wy = atan2(I.mx, I.mz); A.wp = 0 } }
}
{ const f = humAI; humAI = (e, A, I, dt) => { if (alive(e) && MTYPES.length > 3 && G.ents.some(isShrike)) { skyHeard(e, A); const th = A.threat; if (skyOut(e, A)) A.threat = null; f(e, A, I, dt); if (!A.threat) A.threat = th; if (alive(e) && !A.mad) skyMind(e, A, I, dt) } else f(e, A, I, dt) } }
