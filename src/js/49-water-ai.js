/* ===== AI and water =====
   People keep out of deep and fast water unless they are running for their lives: they cross at fords,
   bridges and logs, swim a slow deep stretch only when there is no other way, get out when they tire, and
   wade in to pull out a teammate who is going under. The creature walks through almost anything, swims
   the deep pools, avoids only the worst rapids, and when it flees it may take to the river to break off.
   50-ai calls: wPre (steer), wAvoid (steer probes), wRoute (go), wSwimAI and wHelpAI (humAI), monFleeWater. */

/* how bad a spot of water is to walk into for this body: 0 dry land, a bridge, a log or a ford;
   about .6 deep enough to swim; 1 a current that would take you off your feet */
function wBad(e, x, z) {
  const q = wQ(x, z);
  if (!q) return 0;
  const L = q.L, spd = q.spd, top = surf(x, z, L + .6);
  if (top > L - .08) return 0;
  const B = wBody(e), d = L - top, p = wPress(B, d, spd, e.mon ? 1.1 : 1);
  /* (the current with a margin: walking and rough water push harder than standing still, up to 1.6x, and past 1.15 it
     takes people off their feet; AI teams kept falling and helping each other up in the same rapid) */
  return e.mon ? smooth(1.4, 2.6, p) : max(.62 * smooth(1.05, B.swimIn, d / B.hip), smooth(.4, 1, p * 1.45));
}
/* how bad a water the AI will accept right now */
function wLimit(e, A) {
  if (e.mon) return A.mode == 'flee' ? .9 : .5;
  if (A.wok > G.t || G.t - (A.fl ?? -99) < 1.5 || A.wsok > G.t) return .7;   // crossing, rescuing, fleeing, or no other way: swim
  return .3;
}
/* once per steering decision: how bad is it where we stand (never trap someone who is already in it) */
function wPre(e) { if (e.ai) e.ai.wbh = e.wL != null ? wBad(e, e.pos[0], e.pos[2]) : 0 }
function wAvoid(e, x, z) {
  const A = e.ai;
  if (!A) return false;
  const b = wBad(e, x, z);
  return b > wLimit(e, A) && b > (A.wbh || 0) + .05;
}

/* the way to T crosses water we should not walk into: go round by a ford, a bridge or a log */
function wRoute(e, A, T) {
  if (!A || e.mon || e.wsw || A.wok > G.t) return T;
  const dx = T[0] - e.pos[0], dz = T[2] - e.pos[2], D = hypot(dx, dz);
  if (D < 2) return T;
  const ux = dx / D, uz = dz / D, lim = wLimit(e, A);
  const X = A.wx;
  if (X && (G.t > X.t || dist2(X.T, T) > 30)) A.wx = null;
  else if (X && X.none) return T;
  else if (X) {
    /* to the near bank, through, and out the other side */
    /* (or a few metres short of it and getting nowhere closer: the bank is in the way, so in from here) */
    if (!X.in && (dist2(X.a, e.pos) < 2.5 || A.nogo > G.t - .5 && dist2(X.a, e.pos) < 7)) X.in = 1;
    if (X.in) { A.wok = G.t + .6; if (dist2(X.b, e.pos) < 2.5) { A.wx = null; return T } return X.b }
    return X.a;
  }
  if (G.t < (A.wck || 0)) return T;
  A.wck = G.t + .5;
  let hit = -1;
  for (let i = 1, n = min(D, 40) / 2; i <= n; i++) if (wBad(e, e.pos[0] + ux * i * 2, e.pos[2] + uz * i * 2) > lim) { hit = i * 2; break }
  if (hit < 0) return T;
  const C = wCrossing(e, ux, uz, hit, lim);
  if (!C) { A.wx = {none: 1, t: G.t + 12, T: [...T]}; A.wsok = G.t + 25; return T }   // nowhere close: the slow deep stretch will be swum
  C.T = [...T]; C.t = G.t + 40; A.wx = C;
  return C.a;
}
/* look along the bank, nearest first, for a line across with nothing worse than lim on it */
function wCrossing(e, ux, uz, hit, lim) {
  const nx = -uz, nz = ux, px = e.pos[0] + ux * hit, pz = e.pos[2] + uz * hit;
  for (let s = 0; s <= 150; s += 5) for (const sg of s ? [1, -1] : [1]) {
    const bx = px + nx * s * sg, bz = pz + nz * s * sg;
    let wet = 0, dry = 0, ok = 1, en = null, ex = null;
    for (let j = -12; j <= 50; j += 1.5) {
      const x = bx + ux * j, z = bz + uz * j, q = wQ(x, z);
      if (q) { if (wBad(e, x, z) > lim) { ok = 0; break } if (!wet) en = [x - ux * 3, z - uz * 3]; wet = 1; dry = 0 }
      else if (wet && ++dry >= 3) { ex = [x, z]; break }
    }
    if (ok && wet && ex) return {a: [en[0], e.pos[1], en[1]], b: [ex[0] + ux * 2, e.pos[1], ex[1] + uz * 2]};
  }
  return null;
}
/* the nearest place to stand, out of the deep and out of the current */
function shallowNear(p, e, R = 26) {
  const B = wBody(e);
  for (let r = 2; r <= R; r += 2) {
    let best = null, bc = 1e9;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU, x = p[0] + cos(a) * r, z = p[2] + sin(a) * r, q = wQ(x, z);
      if (q && ((q.L - surf(x, z, q.L + .6)) / B.hip > .6 || wBad(e, x, z) > .15)) continue;
      /* with the current rather than against it */
      const c = q ? -(cos(a) * q.vx + sin(a) * q.vz) : 0;
      if (c < bc) { bc = c; best = [x, p[1], z] }
    }
    if (best) return best;
  }
  return [...p];
}

/* swimming AI: tired, or swimming for no reason any more: make for the nearest place to stand */
function wSwimAI(e, A, I) {
  if (!e.wsw) return false;
  const crossing = A.wx && A.wx.in || A.wok > G.t, flee = G.t - (A.fl ?? -99) < 1.5;
  if ((crossing || flee) && !e.tired && e.en > 22 && !e.drown) return false;
  if (!A.wsh || G.t > A.wsh.t || dist2(A.wsh.p, e.pos) < 1.2) A.wsh = {p: shallowNear(e.pos, e), t: G.t + 4};
  const p = A.wsh.p, dx = p[0] - e.pos[0], dz = p[2] - e.pos[2], d = hypot(dx, dz) || 1;
  I.mx = dx / d; I.mz = dz / d; I.run = 0;
  A.wy = atan2(dx, dz); A.wp = .1;
  if (e.under > .5 && random() < .3) I.jump = 1;
  return true;
}

/* a teammate going under, or lying in the water: the nearest able friend goes in, holds their head up
   and pulls them to where they can stand */
function wHelpAI(e, A, I, H, face) {
  if (!arms(e) || legs(e) < 2 || A.loyal < .22) return false;
  let s = null, sd = 45;
  for (const o of H) {
    if (o === e || !alive(o) || o.kst) continue;
    const st = o.wsw && (o.tired || o.drown || o.under > .4) || o.state == 'down' && o.wd > .25 && (o.under > .3 || o.wcar);
    if (!st || A.wgu && A.wgu[o.id] > G.t) continue;
    const d = dist(o.pos, e.pos);
    if (d < sd) { sd = d; s = o }
  }
  if (!s) { A.wsv = null; return false }
  const me = H.filter(o => o !== s && o.ai && arms(o) && legs(o) == 2 && o.state == 'ok').sort((a, b) => dist(a.pos, s.pos) - dist(b.pos, s.pos))[0];
  if (me !== e) { A.wsv = null; return false }
  A.wok = G.t + 1.5; A.why = 'help';
  /* a rescue that gets nowhere (a bank too steep, a body that will not come): give up on it for a while rather
     than stand at the edge for ever */
  if (!A.wsv || A.wsv.id !== s.id) A.wsv = {id: s.id, t0: G.t, t: 0};
  if (G.t - A.wsv.t0 > 30) { (A.wgu = A.wgu || {})[s.id] = G.t + 40; A.wsv = null; return false }
  face(s.pos, .1);
  if (sd > 1.5) { go(e, I, s.pos, sd > 4 && e.en > 10, 1.1); return true }
  /* got them */
  s.wHelp = {by: e.id, t: G.t};
  if (s.state == 'down') s.helpBy = e.id;
  if (!A.wsv.p || G.t > A.wsv.t) { A.wsv.p = shallowNear(s.pos, s); A.wsv.t = G.t + 6 }
  /* at the edge and they are still in the water: they are towed to within a metre of me, so back up the bank,
     away from them, and pull them out after me */
  if (go(e, I, A.wsv.p, 0, .7)) {
    const v = norm([e.pos[0] - s.pos[0], 0, e.pos[2] - s.pos[2]]);
    /* (ground a person can walk up, step by step: not a bank they would only push against) */
    for (const da of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8]) {
      const a = atan2(v[0], v[2]) + da;
      let ok = true, y = e.pos[1];
      for (const r of [1.25, 2.5]) { const x = e.pos[0] + sin(a) * r, z = e.pos[2] + cos(a) * r, q = surf(x, z, y + 1); if (q - y > .6 || worldAvoid(x, z) || wBad(e, x, z) > .15) ok = false; y = q }
      if (ok) { A.wsv.p = [e.pos[0] + sin(a) * 2.5, y, e.pos[2] + cos(a) * 2.5]; A.wsv.t = G.t + 3; break }
    }
  }
  if (random() < .01) emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .5});
  return true;
}

/* the creature running from a fight: deep water nearby breaks the trail; once in, it goes with the flow */
function monFleeWater(m, A) {
  if (m.wL != null && m.wd > .8) {
    const s = hypot(m.wcx || 0, m.wcz || 0);
    const a = s > .3 ? atan2(m.wcx, m.wcz) : A.fa;
    return [m.pos[0] + sin(a) * 30, m.pos[1], m.pos[2] + cos(a) * 30];
  }
  let b = null, bd = 1e9;
  for (let k = 0; k < 18; k++) {
    const a = A.fa + (k / 17 - .5) * 2.2, r = 14 + (k * 7) % 46, x = m.pos[0] + sin(a) * r, z = m.pos[2] + cos(a) * r, q = wQ(x, z);
    if (!q || q.d < 1 || wBad(m, x, z) > .5) continue;
    const c = r - q.d * 6;
    if (c < bd) { bd = c; b = [x, m.pos[1], z] }
  }
  return b;
}
