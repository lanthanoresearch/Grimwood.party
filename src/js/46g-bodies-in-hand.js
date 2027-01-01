/* ===== A body in its hands (owner messages 226, 303, 360) =====
   "make sure the monster can continue interacting with a corpse ... there's no technical difference between a live thing and a
   dead thing ... you can still throw them around ... their body will barely move, like hitting a corpse."
   What it can do with somebody alive it can do with somebody dead: grab, hold, carry, let go, throw, slam, drive into a trunk; a
   thrown body knocks over whom it hits. Somebody who dies in its hands stays there: they go limp, a last breath, a line for whoever
   plays it, and it goes on with them for as long as it likes. Drop, or a leap, and it is rid of them.
   The person stays 'dead' all the while (h.by says whose hands they are in), so nothing that counts, shows or spectates the dead
   changes. Every page lets its own rag body hang from the hands it draws (50d mullGrips, h.anH); let go, it comes to rest as any
   body does and the host tells how it lies (88p lay). Host: bodySeize, bodyLet, bodyFling, bodyFly; every page: bodyHeld, bodyLoose. */
/* one whole body, lying where hands can reach it */
const bodyWhole = h => !!h && !h.torn && !h.out && !h.left && !h.kept && h.wL == null && !(h.under > .6) && !farDown(h.pos);
/* and still worth it: once it has visibly cooled, about two minutes after they died, it is only shoved and struck (owner message 477). Who is
   held by then stays held until let go */
const bodyFresh = h => bodyWhole(h) && bodyWarm(h) > .52;
/* does this monster have a body in its hands (on this page, now): who */
function bodyHeld(m) {
  if (!m.mon || m.vic == null || m.state != 'hold' && m.state != 'kill') return null; const a = m.anim, v = G.ents.find(x => x.id === m.vic); if (!v || v.mon || v.state != 'dead') return null;
  if (m.state == 'kill') { const E = endOf(m); return E ? a.t < E.out ? v : null : null }
  return a && (a.n == 'mthrow' && a.t >= .42 || a.n == 'slam' && a.t >= .5) ? null : v;
}
/* it takes hold of a body (46c grabStep) */
function bodySeize(m, h) {
  for (const o of G.ents) if (o !== m && o.mon && o.vic === h.id) return;
  h.by = m.id; m.vic = h.id; m.vd = h.id; m.kv = null; m.fatal = false; m.ht = 0; setState(m, 'hold'); m.anim = {n: 'lift', t: 0, len: .5}; m.ate = G.t; m.vel[0] *= .3; m.vel[2] *= .3;
  emit('snd', {n: 'growl', p: m.pos, id: m.id, v: .6}); emit('snd', {n: 'rustle', p: bodyMid(h), v: .8});
}
/* life has gone out of somebody in its hands: whoever plays it can tell (every page: 'limp') */
function bodyLimp(m, v) { if (m.vd === v.id) return; m.vd = v.id; emit('limp', {id: m.id, h: v.id, p: [...bodyMid(v)]}) }
function bodyLet(m, v) { if (m.state == 'hold') setState(m, 'ok'); m.vic = null; m.ht = 0; m.cd = .3; if (v) { v.by = null; v.muF = G.t + 5 } }
/* let go, thrown, or slammed down (46c monRelease, for a body) */
function bodyRelease(m, v, how) {
  const f = dirOf(m.yaw); bodyLet(m, v);
  if (how == 'throw') bodyFling(m, v);
  else if (how == 'slam') {
    const g = add(m.pos, [f[0] * 1.7, 0, f[2] * 1.7]); g[1] = surf(g[0], g[2], m.pos[1] + .5); const fx = mfOf(m, 'slam').fx ?? 1, P = v.rig && v.rig.w;
    emit('fling', {id: v.id, v: [f[0] * 1.5, -7, f[2] * 1.5]}); emit('smash', {p: g, r: 1.6 * fx, n: .7 * fx, id: m.id}); m.hs = .09; m.ate = G.t; bodyStruck(m, v, MC.slamD * .7, [0, -1, 0], P && P.che ? [...P.che] : g, 1, .6);
    for (const o of hunters()) if (alive(o) && o.state == 'ok' && dist(o.pos, g) < 1.6 && monCanTouch(m, o)) monHitH(m, o, 12, norm([o.pos[0] - g[0], 0, o.pos[2] - g[2]]), 1, 'slam', add(o.pos, [0, 1, 0]));
  } else { m.anim = null; emit('snd', {n: 'rustle', p: bodyMid(v), v: .6}) }
}
/* the throw: to the dot, as with the living (the same speed: a body weighs what a person does) */
function bodyFling(m, v) {
  const P = v.rig && v.rig.w, o = P && P.che ? [...P.che] : add(m.pos, [0, 2, 0]), s = MC.throwV * (1 - .08 * bodyOf(v.ap).b), d = m.at ? throwDir(o, m.at, s, 3, 0).d : aimDir(m), up = clamp(d[1], MC.throwLow, .55), h0 = norm([d[0], 0, d[2]]), c = [m.pos[0], o[1], m.pos[2]], hit = rayTree(c, madd(c, h0, 16)), D = max(4, hit && !hit.hill ? hit.t * 16 : 16);
  const h = m.at ? norm([m.at[0] - o[0], 0, m.at[2] - o[2]]) : norm([m.pos[0] + h0[0] * D - o[0], 0, m.pos[2] + h0[2] * D - o[2]]);
  v.flyV = [h[0] * s * cos(up), 3 + s * sin(up), h[2] * s * cos(up)]; v.flyT = 1.5; v.flyBy = m.id; v.flyP = null; v.flyH = h; v.flyA = G.t; v.muF = G.t + 7;
  emit('fling', {id: v.id, v: v.flyV}); emit('snd', {n: 'whoosh', p: o, v: 1});
}
/* on its way: whoever it hits goes down with it; something hard stops it (46c thrownStep) */
function bodyFly(m, h, dt) {
  const W = h.rig && h.rig.w, c = W && W.che ? [...W.che] : null, o = h.flyP; h.flyP = c; if (!c || !o || dt <= 0 || h.rig.rag && h.rig.rag.lost) return;
  const v = sub(c, o), sp = len(v) / dt; if (sp > 40) return;
  for (const p of hunters()) {
    if (p === h || !alive(p) || p.state != 'ok' || (p.bowl || 0) > G.t || sp < 3.5) continue; const x = W.pel || c;
    if (min(hypot(p.pos[0] - c[0], p.pos[2] - c[2]), hypot(p.pos[0] - x[0], p.pos[2] - x[2])) < .75 && c[1] - p.pos[1] > -.3 && c[1] - p.pos[1] < 2.2 && !wallCut(c, add(p.pos, [0, 1, 0]))) { p.bowl = G.t + 2; monHitH(m, p, 14, norm([v[0], 0, v[2]]), 1.1, 'bowled', add(p.pos, [0, 1, 0])); emit('snd', {n: 'thud', p: p.pos, v: 1}) }
  }
  if (sp < 5 || G.t - (h.flyA || 0) < .06) return; const q = madd(c, v, .5), w = collide([...q], .3); if (!collide.n || collide.thin) return;
  h.flyT = 0; h.flyP = null; emit('snd', {n: 'thud', p: c, v: 1}); emit('snd', {n: 'knock', p: c, v: .8}); bodyStruck(m, h, clamp((sp - 4) * 3, 4, 34), norm(v), madd(c, v, .3), .6, .4);
}

/* ---------- every page ---------- */
/* the body is out of the hands and has a speed of its own (the event 'fling', for a body) */
function bodyLoose(v, V) {
  const R = v.rig && v.rig.rag; if (!R || v.kept || R.lost) return; v.an = null; v.anH = 0; v.frozen = 0; v.stir = G.t + 6; R.anS = R.anT = R.anP = null; R.sleep = R.calm = R.still = R.lain = 0; R.hit = 0; R.at = 0; R.lg = null; R.dT = min(R.dT || 0, .3); R.fly = 1; v.looT = T0;
  const k = v.rig.k || 1; for (const n in R.p) for (let i = 0; i < 3; i++) R.o[n][i] = R.p[n][i] - V[i] / k / 90;
}
/* thrown or driven down, it goes where the host's goes (not the host's page): every page lets it fly from its own hands, and a branch
   brushed on one of them put it metres off; it then slid all that way as it came to rest */
function bodyKeepUp(e, R, dt) {
  if (G.host || e.state != 'dead' || e.anH || R.sleep || R.lost || T0 - (e.looT ?? -9) > 4) return;
  const k = e.rig.k || 1, d = [e.pos[0] - (R.p.pel[0] + R.p.che[0]) * k / 2, e.pos[2] - (R.p.pel[2] + R.p.che[2]) * k / 2], l = hypot(d[0], d[1]); if (l < .05 || l > 8) return;
  const f = min(l * (1 - exp(-5 * dt)), 5 * dt) / l / k; for (const q in R.p) for (const P of [R.p, R.o, R.pp]) if (P && P[q]) { P[q][0] += d[0] * f; P[q][2] += d[1] * f }
}
/* (from 50d mullGrips) those in hands: they hang there. N: whoever hangs */
function bodyGrips(N) {
  for (const m of G.ents) {
    const v = bodyHeld(m); if (!v) continue; const R = v.rig && v.rig.rag, W = m.rig && m.rig.w; if (!R || !W || !W.haR || v.kept || R.lost || T0 - (v.looT ?? -9) < .4) continue;
    if (!v.an || !Object.values(v.an).every(q => q && q.every(isFinite))) v.an = {che: mix3(W.haL, W.haR, .5)}; const q = Object.values(v.an)[0]; if (!v.anH && R.p.che && dist(mul(R.p.che, v.rig.k || 1), q) > 5) { v.an = null; continue }
    if (v.an.che && !v.an.pel) mullHangs(v, R);
    v.anC = null; v.anH = 1; v.frozen = 0; v.stir = G.t + 5; R.sleep = 0; R.calm = 0; R.still = 0; R.hit = min(R.hit || 0, .2); R.dT = min(R.dT || 0, .7); N.add(v);
  }
}
/* life is out of somebody in its hands. One quiet thing: the last breath; for whoever has them there a beat that stops, and a word */
function limpFx(e) {
  const me = G.me, m = G.ents.find(x => x.id === e.id); if (m) m.vd = e.h;/* (whoever hosts next knows it has been told) */ sfx('limp', e.p, .8, {id: e.h}); if (!me || me.id !== e.id) return;
  rumble(.35, 60); setTimeout(() => rumble(.15, 260), 190); /* (no words: it is felt, not told; owner message 480) */
}

/* ---------- an AI with a body ---------- */
/* over the dead with somebody else near by: now and then it throws the one at the other. Whom, or null (50d) */
function bodyThrowAt(m, A, V, o) {
  const h = V.h; if (h.state != 'dead' || !bodyFresh(h) || structAt(m.pos[0], m.pos[2]) || (A.bodN || 0) > G.t || o.state != 'ok' || m.anim || m.cd > 0 || dist2(mullAt(V), m.pos) > 2.3) return false;
  const d = dist(o.pos, m.pos); if (d < 4.5 || d > 13 || !los(add(m.pos, [0, 1.8, 0]), add(o.pos, [0, 1.2, 0]))) return false; A.bodN = G.t + 45; if (r01() > [.35, .4, .4, .3][hardOf(m)]) return false;
  A.bod = {h: h.id, o: o.id, t: G.t}; return true;
}
/* (it has stopped being over them, 50d mullDrop: one grab, and up) true: this step is decided */
function bodyFetch(m, A, I) {
  const B = A.bod; if (!B) return false; const h = G.ents.find(x => x.id === B.h); if (!h || !bodyWhole(h) || h.state != 'dead' || G.t - B.t > 2.2 || m.state != 'ok') { A.bod = null; return false }
  const c = bodyMid(h), [a] = lookAt(m, c, .2); A.wy = a; A.wp = -.9; if (dist2(c, m.pos) > 1.7) { I.mx = sin(a) * .8; I.mz = cos(a) * .8 } if (!m.anim && m.cd <= 0 && abs(wrapA(a - m.yaw)) < .5 && dist2(c, m.pos) < 2.3) { m.anim = {n: 'grab', t: .2, len: .85, tg: h.id, rt: .2, low: 1, hd: a, bod: 1}; m.cd = .2 } return true;
}
/* in its hands: at the one it means, or down with it */
function bodyAI(m, A, I, v, dt) {
  const B = A.bod, o = B && G.ents.find(x => x.id === B.o); A.hp = null; A.bodT = (m.ht || 0) < .1 ? 0 : (A.bodT || 0) + dt;
  if (!B || !o || !alive(o) || o.state != 'ok' || dist(o.pos, m.pos) > 16 || A.bodT > 2.2) { I.g = 1; A.bod = null; return }
  const q = madd(o.pos, o.vel, .35), [a] = lookAt(m, q, 1.1); A.wy = a; A.wp = wayLob(m, v, q); if (A.bodT > .45 && abs(wrapA(a - m.look)) < .1 && abs(wrapA(a - m.yaw)) < .8) { I.thr = 1; A.bod = null }
  else if (abs(wrapA(a - m.yaw)) > .5) { I.mx = sin(a) * .3; I.mz = cos(a) * .3 }
}
