/* ===== AI and water =====
   People keep out of deep and fast water unless they are running for their lives: they cross at fords,
   bridges and logs, swim a slow deep stretch only when there is no other way, get out when they tire, and
   wade in to pull out a teammate who is going under. The creature walks through almost anything, swims
   the deep pools, avoids only the worst rapids, and when it flees it may take to the river to break off.
   50-ai calls: wPre (steer), wAvoid (steer probes), wRoute (go), aiUnstick (go, getting nowhere), wTrap, wSwimAI and
   wHelpAI (humAI), monFleeWater. */

/* how bad a spot of water is to walk into for this body: 0 dry land, a bridge, a log or a ford;
   about .6 deep enough to swim; 1 a current that would take you off your feet */
function wBad(e, x, z) {
  const q = wQ(x, z);
  if (!q) return 0;
  const L = q.L, spd = q.spd, top = surf(x, z, L + .6);
  if (top > L - .08) return 0;
  const B = wBody(e), d = L - top, p = wPress(B, d, spd, e.mon ? 1.1 : natRope(x, z) && !(e.limb && !arms(e)) ? 6.4 : 1);   // (with a rope to hold: 88c)
  /* (the current with a margin: walking and rough water push harder than standing still, up to 1.6x, and past 1.15 it
     takes people off their feet; AI teams kept falling and helping each other up in the same rapid) */
  if (e.mon) return smooth(1.4, 2.6, p);
  /* out of your depth the push on legs no longer matters (afloat, the slightest current "takes you off your feet": every
     deep pool read as a rapid, and an AI that had to cross one waded up and down the bank for good); what counts is
     the current against a swimmer's stroke of about a metre a second */
  const rr = d / B.hip, stand = smooth(.4, 1, p * 1.45), swim = .62 + .38 * smooth(.6, 1.4, spd);
  return max(.62 * smooth(1.05, B.swimIn, rr), lerp(stand, swim, smooth(1.15, B.swimIn + .1, rr)));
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
  if (!A || e.mon) return T;
  if (A.gx || !A.wx || A.wx.none) { const g = gullyWay(e, A, T); if (A.gx) return g }   /* a dry gully on the way: 21b */
  let X = A.wx;
  /* on the way across: along the line to the far end, swimming or not, whatever else set A.wok, and wherever T has
     moved to meanwhile (it used to head for T for .6 s of every .6 s after the first step in, straight across the
     current beside the bridge, and drift down a rapid) */
  if (X && X.in && G.t < X.t) {
    if (dist2(X.b, e.pos) < (X.nar ? 1.5 : 2.5)) { A.wx = null; return T }
    if (X.nar) return wNarrow(e, A, X, T);
    A.wok = G.t + .6; /* along the rope from its post on, no steering round the rough water it is there for */
    if (X.rope) { const dx = X.b[0] - X.a[0], dz = X.b[2] - X.a[2]; if (e.rp || abs((e.pos[0] - X.a[0]) * dz - (e.pos[2] - X.a[2]) * dx) / hypot(dx, dz) < 1) A.wst = G.t }
    return wLineAhead(e.pos, X.a, X.b);
  }
  if (e.wsw || A.wok > G.t) return T;
  const dx = T[0] - e.pos[0], dz = T[2] - e.pos[2], D = hypot(dx, dz);
  if (D < 2) return T;
  const ux = dx / D, uz = dz / D, lim = wLimit(e, A);
  if (X && (G.t > X.t || dist2(X.T, T) > 30)) A.wx = X = null;
  else if (X && X.none) return T;
  else if (X && X.bank) {
    /* along this bank until the way to T is clear of the river */
    if (G.t > (X.ck || 0)) {
      X.ck = G.t + .5; X.p = wLineHit(e, T, lim) < 0 ? null : rvBankWay(e, X);
      /* whoever they follow has gone over meanwhile: a way across, planned afresh */
      if (X.p) { const q = rvNearest(T[0], T[2], X.R); if (q.d > 2 && rvSide(X.R, q.i, T[0], T[2]) != X.s) { A.wx = null; A.wck = 0; return T } }
      /* as far along the bank as it goes and a bend of the river is still between: straight on from here, round the water
         as the steering does it (they stood at the end of the bank until the plan ran out, half a minute) */
      if (X.p && dist2(X.p, e.pos) < 2.2) { X.at ??= G.t; if (G.t - X.at > 1) { A.wx = {none: 1, t: G.t + 12, T: [...T]}; return T } } else X.at = undefined;
    }
    if (!X.p) { A.wx = null; return T }
    return X.p;
  }
  else if (X) {
    /* (up on it already) */
    if (X.nar && wUpOn(e, X)) { X.in = 1; X.t = max(X.t, G.t + 25); return wNarrow(e, A, X, T) }
    /* to the near bank, through, and out the other side */
    /* (or a few metres short of it and getting nowhere closer: the bank is in the way, so in from here) */
    /* (a rope is taken at its end, never from a few metres beside it: that is the rapid without a rope) */
    if (dist2(X.a, e.pos) < (X.nar || X.rope ? .8 : 2.5) || !X.rope && A.nogo > G.t - .5 && dist2(X.a, e.pos) < 7) {
      /* a swim: get your breath back on the bank first (in with too little, they turned back halfway, again and again) */
      if (X.sw && e.en < min(80, .8 * enMax(e)) && !e.wsw && G.t - (X.rest ??= G.t) < 25) { X.t = max(X.t, G.t + 30); return e.pos }
      X.in = 1; X.t = G.t + 25 + dist2(X.a, X.b) * 1.5; A.wok = G.t + .6; return X.nar ? wNarrow(e, A, X, T) : wLineAhead(e.pos, X.a, X.b);
    }
    /* a crossing far along a river: along my bank while the straight way to it would go into the river */
    if (X.rv && dist2(X.a, e.pos) > 12) {
      if (G.t > (X.ck || 0)) { X.ck = G.t + .5; X.p = wLineHit(e, X.a, lim) < 0 ? null : rvBankWay(e, X) }
      if (X.p) return X.p;
    }
    return X.a;
  }
  if (G.t < (A.wck || 0)) return T;
  A.wck = G.t + .5;
  /* up on a log or a footbridge without a plan (climbed out of the water onto it, or another place to go halfway over): on
     along it, to the end nearest T */
  const O = wOver(e, T);
  if (O) { A.wx = {...O, in: 1, T: [...T], t: G.t + 25 + dist2(O.a, O.b) * 1.5}; return wNarrow(e, A, A.wx, T) }
  const hit = wLineHit(e, T, lim);
  if (hit < 0) return T;
  /* a river: the best place along it to get across (a ford, a footbridge, stepping stones, a log, a shallow run),
     however far, or the way along its bank when T is on this side of it, never a line walked from wherever the water
     was met (along a river that runs the way you are going that found nothing, or a way back into the middle of it:
     AI teams waded up and down a rapid for minutes). Other water (a pond, a creek): along the bank, as before */
  const C = wRiverCross(e, T, e.pos[0] + ux * hit, e.pos[2] + uz * hit) || wCrossing(e, ux, uz, hit, lim);
  if (!C) { A.wx = {none: 1, t: G.t + 12, T: [...T]}; A.wsok = G.t + 25; return T }   // nowhere close: the slow deep stretch will be swum
  /* (time enough to walk there: a crossing 300 m along the bank is still the plan when they arrive) */
  C.T = [...T]; C.t = G.t + 40 + (C.a ? dist2(C.a, e.pos) + dist2(C.a, C.b) : 0) / 1.2; A.wx = C;
  if (C.bank) return (C.p = rvBankWay(e, C));
  return C.a;
}
/* along something narrow, a log or a footbridge: onto it at its end (NAR_E on from X.a), then straight along it with no
   steering round things (A.wst, 50-ai go: a step to the side is a step off it). Whoever is beside it instead, in its near
   half, goes back to that end and steps on again; twice, and this way over is left alone for a while */
const NAR_E = 1.5;
function wNarrow(e, A, X, T) {
  const [al, sd, L] = wOnLine(e.pos, X.a, X.b), on = wUpOn(e, X);
  if (al > NAR_E + .5 && al < L * .5 && !on && !e.wsw && !e.wclb) {
    X.in = 0; X.off = (X.off || 0) + 1; X.t = max(X.t, G.t + 30); A.wok = 0;
    if (X.off > 2) { wGiveUp(A, X); return T }
    return X.a;
  }
  /* (a log takes one at a time each way: whoever is coming over it the other way first, for as long as that may take) */
  if (!on && al < NAR_E + .3 && X.nar < .6 && (X.w0 == null || G.t - X.w0 < 14) && G.ents.some(o => o !== e && !o.mon && alive(o) &&
    wUpOn(o, X) && (o.ai && o.ai.wx && o.ai.wx.in ? dist2(o.ai.wx.b, X.a) < 2 : o.vel[0] * (X.b[0] - X.a[0]) + o.vel[2] * (X.b[2] - X.a[2]) < -1))) {
    X.w0 ??= G.t; X.t = max(X.t, G.t + 30); return e.pos;
  }
  A.wok = G.t + .6;
  if (on) A.wst = G.t;
  /* (before the end: onto the line first, so that it is the end that is met and not the side) */
  return wAlong(X.a, X.b, al < NAR_E ? max(al, 0) + (sd > .2 ? .5 : 1.2) : al + 1.6);
}
/* feet on it */
function wUpOn(e, X) {
  const [al, sd, L] = wOnLine(e.pos, X.a, X.b);
  return al > NAR_E - .1 && al < L - NAR_E + .1 && sd < X.nar + .15 && max(e.pos[1], e.liftY ?? -1e9) > (X.S ? spY(X.S, pL(X.S, e.pos[0], e.pos[2])[1]) + spDip(X.S, 0) : lerp(X.y[0], X.y[1], al / L)) - .35;
}
/* the logs and footbridges of a river: {key, i, nar: half the width, S: the bridge, a, b: NAR_E before the one end and past the other,
   y: the height of the top at both} */
function rvNarrows(Rv) {
  if (Rv._nar) return Rv._nar;
  const N = Rv._nar = [], add_ = (key, i, nar, a, b, ya, yb) => {
    const L = dist2(a, b) || 1, ex = (b[0] - a[0]) / L * NAR_E, ez = (b[2] - a[2]) / L * NAR_E;
    N.push({key, i, nar, a: [a[0] - ex, ya, a[2] - ez], b: [b[0] + ex, yb, b[2] + ez], y: [ya, yb]});
  };
  for (const l of RLOGS) if (l.R === Rv) add_('l' + l.i, l.i, l.r, l.a, l.b, l.a[1] + l.r, l.b[1] + l.r);
  /* (a bridge that is only posts, has gone down on one side or fallen in is no way over; one with its middle washed out
     is a jump for someone with the creature behind him: 22b-spans) */
  for (const S of SPANS) if (S.R === Rv && (spOpen(S) || S.brk == 'washed' && !S.f && S.hole < 2.4)) {
    const [a, b] = spEnds(S); add_('b' + S.id, S.ri, S.hw, a, b, a[1], b[1]); const n = N[N.length - 1]; n.S = S; n.jump = spOpen(S) ? 0 : 1;
  }
  return N;
}
const narFlip = n => ({...n, a: n.b, b: n.a, y: [n.y[1], n.y[0]]});
/* the log or footbridge e stands on, the way round that ends nearest T, or null */
function wOver(e, T) {
  if (e.pos[1] - terrainH(e.pos[0], e.pos[2]) < .2) return null;
  for (const Rv of RIVERS) for (const n of rvNarrows(Rv)) if (wUpOn(e, n)) return {...(dist2(n.b, T) < dist2(n.a, T) ? n : narFlip(n)), rv: 1, R: Rv, ci: n.i};
  return null;
}
/* a way over that did not work out: anywhere else is better for the next minutes (wRiverCross) */
function wGiveUp(A, X) { if (X.key) (A.wno || (A.wno = {}))[X.key] = G.t + 150; A.wx = null; A.wck = 0 }
/* the first bad water (worse than lim) on the straight way to P, within 40 m, or a log or a deck over water on it (walked
   along its own line, never run over at whatever angle: they ran off the side of a log halfway): how far, or -1 */
function wLineHit(e, P, lim) {
  const dx = P[0] - e.pos[0], dz = P[2] - e.pos[2], D = hypot(dx, dz) || 1, ux = dx / D, uz = dz / D;
  for (let i = 1, n = min(D, 40) / 2; i <= n; i++) { surf.kind = 0; if (wBad(e, e.pos[0] + ux * i * 2, e.pos[2] + uz * i * 2) > lim || wDeck()) return i * 2 }
  return -1;
}
const wDeck = () => surf.kind == 'wood' || surf.kind == 'plank' || surf.kind == 'stone';
/* where p is along the line a -> b, how far to the side of it, and how long the line is */
function wOnLine(p, a, b) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, x = p[0] - a[0], z = p[2] - a[2];
  return [x * ux + z * uz, abs(x * uz - z * ux), L];
}
/* the point s metres along the line a -> b, and one 3 m on from the nearest point of it to p (back onto it after drifting) */
function wAlong(a, b, s) {
  const t = s / (dist2(a, b) || 1);
  return t >= 1 ? b : [lerp(a[0], b[0], t), b[1], lerp(a[2], b[2], t)];
}
function wLineAhead(p, a, b) { return wAlong(a, b, max(0, wOnLine(p, a, b)[0]) + 3) }
/* ---------- rivers: where to cross ----------
   The water met on the way to T belongs to a river when a river's line runs within ~40 m of it. Every place along that
   river (a sample every 2 RSTEP, plus its footbridges, fords, stepping stones and logs exactly) is tried as a line
   straight across it, bank to bank: one that nothing on is worse than a crossing allows (WX_LIM, the limit while
   crossing) is a way over; the one that makes the shortest walk me -> its near end -> its far end -> T wins. */
const WX_LIM = .7;
/* the river sample nearest x,z: {R, i, d} (coarse, then the samples beside it) */
function rvNearest(x, z, Rv0) {
  let b = null, bd = 1e18;
  for (const Rv of Rv0 ? [Rv0] : RIVERS) for (let i = 0; i < Rv.n; i += 3) { const d = (Rv.X[i] - x) ** 2 + (Rv.Z[i] - z) ** 2; if (d < bd) { bd = d; b = {R: Rv, i} } }
  if (!b) return null;
  const Rv = b.R;
  for (let i = max(0, b.i - 3); i <= min(Rv.n - 1, b.i + 3); i++) { const d = (Rv.X[i] - x) ** 2 + (Rv.Z[i] - z) ** 2; if (d <= bd) { bd = d; b.i = i } }
  b.d = sqrt(bd); return b;
}
/* which bank of the river x,z is on, by the sample nearest it (+1 or -1: the side the sample's normal points to) */
const rvSide = (Rv, i, x, z) => (-Rv.TZ[i] * (x - Rv.X[i]) + Rv.TX[i] * (z - Rv.Z[i])) >= 0 ? 1 : -1;
/* how bad the worst of a straight line across is for this body (cached per river, place and build: rivers do not move) */
function rvLineBad(e, Rv, key, ax, az, bx, bz) {
  const B = wBody(e), k = key + '|' + round(B.hip * 20), C = Rv._wx || (Rv._wx = new Map());
  const c = C.get(k); if (c && G.t < c.t) return c;
  let w = 0, sw = 0; const L = hypot(bx - ax, bz - az), n = max(2, ceil(L / .7));
  for (let j = 0; j <= n && w <= WX_LIM; j++) {
    surf.kind = 0;
    const b = wBad(e, ax + (bx - ax) * j / n, az + (bz - az) * j / n); w = max(w, b); if (b >= .6) sw += L / n;
    /* (a line that runs over a log or a deck: those are walked along their own line) */
    if (key[0] == 'i' && wDeck()) w = 1;
  }
  if (C.size > 4000) C.clear();
  const r = {w, sw, t: G.t + 60}; C.set(k, r); return r;
}
/* the next place to make for along my bank of the river, towards sample X.ci: ~16 m on, well back from the water
   (the first of 9, 15, 23 or 33 m off its edge with nothing wet near the straight way there: at the edge itself a
   steep bank slid them into a pool they could not climb out of) */
function rvBankWay(e, X) {
  const Rv = X.R, me = rvNearest(e.pos[0], e.pos[2], Rv), d = X.ci - me.i;
  const j = clamp(me.i + Math.sign(d) * min(abs(d), 4), 0, Rv.n - 1), nx = -Rv.TZ[j], nz = Rv.TX[j], w = max(Rv.WL[j], Rv.WR[j]);
  let p = null;
  for (const o of [9, 15, 23, 33]) {
    p = [Rv.X[j] + nx * X.s * (w + o), e.pos[1], Rv.Z[j] + nz * X.s * (w + o)];
    if (wClear(e.pos, p)) break;
  }
  return p;
}
/* no water within 2.5 m of the straight way from a to b, after its first 3 m (a way along a bank, not down it) */
function wClear(a, b) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  for (let s = min(3, L); s <= L; s += 1.5) for (const o of [0, 2.5, -2.5]) if (wQ(a[0] + ux * s - uz * o, a[2] + uz * s + ux * o)) return false;
  return true;
}
function wRiverCross(e, T, hx, hz) {
  if (!RIVERS.length) return null;
  const h = rvNearest(hx, hz); if (!h || h.d > 40) return null;
  const Rv = h.R, me = rvNearest(e.pos[0], e.pos[2], Rv), tg = rvNearest(T[0], T[2], Rv);
  const sMe = rvSide(Rv, me.i, e.pos[0], e.pos[2]);
  /* the goal on this same bank (the river bends round between): along the bank, not across it twice */
  if (tg.d > 2 && rvSide(Rv, tg.i, T[0], T[2]) == sMe && me.d > 2) return {bank: 1, R: Rv, s: sMe, ci: tg.i};
  const cand = [];
  /* a line across at sample i (or through x,z there), from my bank to the far one */
  const across = (i, key, x = Rv.X[i], z = Rv.Z[i]) => {
    const nx = -Rv.TZ[i], nz = Rv.TX[i], w = max(Rv.WL[i], Rv.WR[i]) + 3, s = sMe;
    cand.push({key, i, a: [x + nx * s * w, e.pos[1], z + nz * s * w], b: [x - nx * s * w, e.pos[1], z - nz * s * w]});
  };
  /* (where a rope is, the water is only good along it: no plain wading line through there) */
  const roped = i => NATS.some(N => N.k == 'rope' && N.R === Rv && abs(N.i - i) <= 3);
  for (let i = 2; i < Rv.n - 2; i += 2) if (!roped(i)) across(i, 'i' + i);
  for (const c of RCROSS) if (c.R === Rv && c.t != 'bridge' && !roped(round(c.s / RSTEP))) across(min(Rv.n - 2, max(0, floor(c.s / RSTEP))), 'c' + round(c.s), c.x, c.z);
  /* a rope over a rapid: along it, within arm's reach on its downstream side */
  for (const N of NATS) if (N.k == 'rope' && N.R === Rv && arms(e) && legs(e) == 2) { const i = N.i, o = .4; across(i, 'r' + N.id); const c = cand[cand.length - 1], s = dist2(N.a, c.a) < dist2(N.b, c.a), A = s ? N.a : N.b, B = s ? N.b : N.a, ux = (B[0] - A[0]) / N.ln, uz = (B[2] - A[2]) / N.ln, ox = Rv.TX[i] * o, oz = Rv.TZ[i] * o; c.a = [A[0] - ux * 1.6 + ox, e.pos[1], A[2] - uz * 1.6 + oz]; c.b = [B[0] + ux * 1.6 + ox, e.pos[1], B[2] + uz * 1.6 + oz]; c.rope = 1 }
  for (const n of rvNarrows(Rv)) cand.push(rvSide(Rv, n.i, n.a[0], n.a[2]) == sMe ? {...n} : narFlip(n));
  /* the shortest walk, counting wading deeper than anyone would choose to as 250 m more and every metre of a swim as
     40 more (a swim costs a lot of breath, more with a gun in your hands: a long one is not made at all) */
  const P = e.pos, cost = c => dist2(P, c.a) + dist2(c.a, c.b) + dist2(c.b, T);
  const no = e.ai && e.ai.wno;
  /* and what might go wrong on the way over: with time to choose, a sound bridge is worth a walk; with the creature close
     behind, the nearest way is the best (a log is where people slip: 88-crossings) */
  const thr = e.ai && e.ai.threat && G.t - e.ai.threat.t < 6 && dist2(e.ai.threat.p || e.pos, e.pos) < 40 ? 1 : 0;
  for (const c of cand) c.c = cost(c) + wRisk(e, c, thr) + (no && no[c.key] > G.t ? 400 : 0);
  cand.sort((p, q) => p.c - q.c);
  let best = null, bc = 1e18;
  for (const c of cand) {
    if (c.c >= bc) break;
    const L = c.S || c.rope ? {w: 0, sw: 0}/* (a hole in a deck is stepped or jumped over: 88; a hand on a rope holds: 88c) */ : rvLineBad(e, Rv, c.key, c.a[0], c.a[2], c.b[0], c.b[2]); if (L.w > WX_LIM || L.sw > 25) continue;
    const tc = c.c + (L.w > .3 ? 250 : 0) + L.sw * 40; if (tc < bc) { bc = tc; best = c; best.sw = L.sw }
  }
  return best && {a: best.a, b: best.b, rv: 1, R: Rv, s: sMe, ci: best.i, sw: best.sw, nar: best.nar, y: best.y, key: best.key, S: best.S, rope: best.rope};
}
/* metres of detour worth making to keep off this way over */
function wRisk(e, c, chased) {
  if (c.rope) return chased ? 4 : 25;
  if (c.nar == null) return 0;
  if (c.S) return c.jump ? (chased && e.en > 35 && legs(e) == 2 ? 8 : 900) : c.S.gv > 0 ? 900 : chased ? 0 : c.S.brk == 'gaps' ? 14 + 40 * injuryOf(e) : c.S.brk ? 5 : c.S.rot > .6 ? 10 : 0;
  return (chased ? 6 : 40) * (1 + injuryOf(e) + wetNow() + (c.nar < .3 ? .4 : 0));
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
      /* (not the lip of a bank too steep to stand on: climbed out onto it, you slide straight back in) */
      if (hypot(...slopeAt(x, z)) > .8) continue;
      /* with the current rather than against it */
      const c = q ? -(cos(a) * q.vx + sin(a) * q.vz) : 0;
      if (c < bc) { bc = c; best = [x, p[1], z] }
    }
    if (best) return best;
  }
  return [...p];
}

/* stuck in the water (50-ai go: getting nowhere) at a bank too steep to climb: the nearest place (up to 60 m off), toward T if there
   is a choice, that can be walked out to, wading along the bed and up a grade legs can take all the way, never
   through worse water than here. go() makes for it before trying for T again. (The plain detour looked for a way
   up the bank in front, which slides them back into the same pool.) */
function wExit(e, T) {
  const P = e.pos, lim = max(.62, ((e.ai && e.ai.wbh) || 0) + .05), B = wBody(e);
  let best = null, bs = 1e9;
  for (let r = 3; r <= 60; r += r < 30 ? 3 : 5) {
    const n = r < 30 ? 24 : 36;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, sa = sin(a), ca = cos(a), x = P[0] + sa * r, z = P[2] + ca * r;
      if (wQ(x, z) || worldAvoid(x, z) || hypot(...slopeAt(x, z)) > .8) continue;
      let y = surf(P[0], P[2], P[1] + 1), ok = true;
      for (let s = .7; s <= r + .01 && ok; s += .7) {
        const xx = P[0] + sa * s, zz = P[2] + ca * s, yy = surf(xx, zz, y + 1.5);
        if ((yy - y) / .7 > .8 || wBad(e, xx, zz) > lim) ok = false;
        /* (standing, not swimming, there: ground the feet hold on, not a grade they slide back down: 42b-ground) */
        else { const q = wQ(xx, zz); if (!(q && (q.L - yy) / B.hip > B.swimIn) && hypot(...slopeAt(xx, zz)) > .88) ok = false }
        y = yy;
      }
      if (!ok) continue;
      const sc = r + (T ? .25 * hypot(T[0] - x, T[2] - z) : 0);
      if (sc < bs) { bs = sc; best = [x, y, z] }
    }
    if (best && r >= 6) break;
  }
  return best;
}
/* in the water and getting nowhere for 8 s (standing at a bank too steep to climb, slipping back in, swimming to the
   same shallows, standing again: go()'s own watch never sees it, a swim stroke resets it): make for a place that can
   be walked out of, swimming or wading (A.wsh for wSwimAI, A.dto for go) */
function wTrap(e, A) {
  if (e.mon || e.wL == null || e.state != 'ok') { A.wtr = null; return }
  const W = A.wtr;
  if (!W || dist2(W.p, e.pos) > 4) { A.wtr = {p: [...e.pos], t: G.t}; return }
  if (G.t - W.t < 8) return;
  W.t = G.t; W.p = [...e.pos];
  const T = A.gT || e.pos, p = wExit(e, T);
  if (p) { A.dto = {p, T: [...T], t: G.t + 20}; A.wsh = {p, t: G.t + 20} }
}
/* 50-ai go(), when the way is getting nowhere: out of the water first if that is where we are stuck, else a detour */
function aiUnstick(e, T) {
  if (e.wL != null && !e.mon) { const p = wExit(e, T); if (p) return {p, T: [...T], t: G.t + 14} }
  /* stuck again soon after the last time: a few steps to the side were not enough (the foot of a ridge), so look for
     a whole way round; meanwhile, try the ways close by as before */
  if (!e.mon && e.ai.nogo1 > G.t - 40 && !e.ai.way && !(e.ai.wayT > G.t)) e.ai.way = {T: [...T], s: aiWay(e, T)};
  return aiDetour(e, T);
}
/* a way on foot from e towards T over ground that can be walked: a search over a 3 m grid, gentle ground first. Not all
   the way if T is far or cannot be reached: then to the best place found nearer to it. The points to walk by, or null.
   The whole search can take tens of milliseconds, so it is done a little a step (aiWayStep), never in one go. */
let WAYT = -1;
function aiWayStep(e, Tg) {
  const A = e.ai, W = A.way;
  if (!W || WAYT === G.t) return;   /* one person's search a step, whoever else is looking */
  WAYT = G.t;
  if (dist2(W.T, Tg) > 6 || e.state != 'ok') { A.way = null; return }
  const r = W.s.next(); if (!r.done) return;
  A.way = null; A.wayT = G.t + 5;
  const q = r.value; if (!q) return;
  /* they have moved about since it began: join it at the point nearest to them */
  let k = 0; for (let i = 1; i < q.length; i++) if (dist2(q[i], e.pos) < dist2(q[k], e.pos)) k = i;
  if (dist2(q[k], e.pos) > 14) return;
  q.splice(0, k); A.dto = {p: q.shift(), q, T: [...W.T], t: G.t + 20};
}
function* aiWay(e, T) {
  const C = 3, ox = e.pos[0], oz = e.pos[2], key = (i, j) => (i + 512) * 1024 + j + 512, H = (i, j) => hypot(ox + i * C - T[0], oz + j * C - T[2]);
  const seen = new Map(), open = [], h0 = H(0, 0);
  const push = n => { let i = open.push(n) - 1; while (i) { const u = (i - 1) >> 1; if (open[u].f <= n.f) break; open[i] = open[u]; i = u } open[i] = n };
  const pop = () => { const r = open[0], n = open.pop(); if (open.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1].f < open[c].f) c++; if (open[c].f >= n.f) break; open[i] = open[c]; i = c } open[i] = n } return r };
  const s0 = {i: 0, j: 0, y: terrainH(ox, oz), g: 0, f: h0, up: null}; seen.set(key(0, 0), s0); push(s0);
  let best = null, bh = h0 - 6, end = null;
  for (let n = 0; open.length && n < 2600; n++) {
    if (n % 8 == 7) yield;
    const c = pop(); if (c.done) { n--; continue } c.done = 1;
    const h = H(c.i, c.j); if (h < C) { end = c; break }
    if (h < bh) { bh = h; best = c }
    for (let k = 0; k < 8; k++) {
      const di = [1, 1, 0, -1, -1, -1, 0, 1][k], dj = [0, 1, 1, 1, 0, -1, -1, -1][k], i = c.i + di, j = c.j + dj;
      if (abs(i) > 100 || abs(j) > 100) continue;
      const q = seen.get(key(i, j)); if (q && q.done) continue;
      const x = ox + i * C, z = oz + j * C, xm = x - di * C / 2, zm = z - dj * C / 2, L = C * (k & 1 ? Math.SQRT2 : 1);
      const y = terrainH(x, z), ym = terrainH(xm, zm), up = max(ym - c.y, y - ym) / (L / 2), dn = max(c.y - ym, ym - y) / (L / 2);
      if (up > .8 || dn > 1.3) continue;
      const g = c.g + L * (1 + 5 * max(0, up - .35) + 12 * max(0, up - .6) + 2 * max(0, dn - .7));
      if (q && q.g <= g) continue;
      if (worldAvoid(x, z) || wAvoid(e, x, z) || worldAvoid(xm, zm) || wAvoid(e, xm, zm)) continue;
      const m = {i, j, y, g, f: g + H(i, j), up: c}; seen.set(key(i, j), m); push(m);
    }
  }
  let c = end || best; if (!c) return null;
  const out = []; for (; c.up; c = c.up) out.unshift([ox + c.i * C, c.y, oz + c.j * C]);
  /* every other point is plenty: steer() goes round the trees between them */
  return out.length ? out.filter((p, k) => k % 2 || k == out.length - 1) : null;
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
