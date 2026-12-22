/* ===== Buildings and the AI: in and out by the openings, never through a wall (world-buildings.md) =====
   via() (50-ai) asks bldVia for the next point on the way. People use doors (opening them as they come), gaps and
   holes; the creature uses what it fits through, and where nothing does it picks the opening that is quickest to
   tear open and breaks in (go() then swings at it: bldAct). */

/* the building whose inside holds p (not its roof), or null */
function bldWhere(p) {
  for (const B of bldsAt(p[0], p[2])) { const [u, w] = bL(B, p[0], p[2]); if (bldIn(B, u, w, -.08) && p[1] > B.y - 1.2 && p[1] < B.y + B.h - .2) return B }
  return null;
}
/* local position relative to an opening: [along the wall from its centre, out along the wall's normal] */
function bldRel(B, o, p) { const W = B.P.walls[o.wi], [u, w] = bL(B, p[0], p[2]), du = u - o.p[0], dw = w - o.p[1]; return [du * W.d[0] + dw * W.d[1], du * W.n[0] + dw * W.n[1]] }
/* the cost of using an opening, or Infinity: walking, opening a door, tearing it open */
function bldCost(e, B, o, from, to, rad) {
  const pass = bldPass(B, o, rad);
  let k = pass === true ? 0 : pass == 'shut' ? 1.5 : e.mon && BLD_TORN[o.t] && !B.st.br[o.id] ? 5 + B.st.hp[o.id] * 3 + (o.t == 'win' ? 2 : 0) : Infinity;
  if (!isFinite(k)) return k;
  /* something in the way inside: people go another way, the creature has it to smash too */
  const f = bldBlocker(B, o, rad);
  if (f) { if (!e.mon || !f.hp) return Infinity; k += 3 + f.hp * 3 }
  const [A, Z] = bldDoorPts(B, o);
  return k + dist2(from, A) + dist2(Z, to);
}
/* the best opening between two places (out: from inside B to outside) */
function bldBest(e, B, from, to, out, inner) {
  const rad = e.mon ? BLD_MON.rad : .3; let best = null, bs = Infinity;
  for (const o of B.P.ops) {
    const W = B.P.walls[o.wi]; if (inner ? W.ext : !W.ext) continue;
    if (inner) { const s0 = bldRel(B, o, from)[1], s1 = bldRel(B, o, to)[1]; if (s0 * s1 >= 0) continue }
    const c = bldCost(e, B, o, out ? to : from, out ? from : to, rad);
    if (c < bs) { bs = c; best = o }
  }
  return best;
}
function bldVia(e, T) {
  if (!BLD.list.length || !e.ai) return null;
  const A = e.ai, rad = e.mon ? BLD_MON.rad : .3; A.bact = null; A.nost = 0;
  const Be = bldWhere(e.pos), Bt = bldWhere(T);
  if (Be && Be === Bt) {
    /* the same building: through an inner doorway if a partition is between */
    const o = Be.P.walls.some(W => !W.ext) ? bldBest(e, Be, e.pos, T, 0, 1) : null;
    return o ? bldThrough(e, Be, o, T, rad, 1) : T;
  }
  if (Be) { const o = bldBest(e, Be, e.pos, T, 1); return o ? bldThrough(e, Be, o, T, rad, 0) : T }
  if (Bt) { const o = bldBest(e, Bt, e.pos, T, 0); return o ? bldThrough(e, Bt, o, T, rad, 0) : T }
  return bldRoundAll(e.pos, T, rad) || null;
}
/* lined up on the opening, then through; else to the point in front of it (round the walls if they are in the way) */
function bldThrough(e, B, o, T, rad, inner) {
  const A = e.ai, [c, n] = bldRel(B, o, e.pos), out = !inner && bldWhere(e.pos) === B, side = inner ? Math.sign(bldRel(B, o, e.pos)[1]) || 1 : out ? -1 : 1;
  const d0 = e.mon ? 2.2 : 1.4, [Po, Pi] = bldDoorPts(B, o, d0, d0);
  const near = side > 0 ? Po : Pi, far = side > 0 ? Pi : Po;
  const pass = bldPass(B, o, rad), hw = B.st.br[o.id] ? o.tw : o.hw, al = abs(c) < max(.45, hw - rad), dn = abs(n);
  /* a point on the opening's centre line, k metres out on this side (or the far side for k < 0) */
  const line = k => { const W = B.P.walls[o.wi], [x, z] = bW(B, o.p[0] + W.n[0] * k * side, o.p[1] + W.n[1] * k * side); return [x, B.y, z] };
  if (al && dn < d0 + .7) {
    const blk = e.mon && pass === true && bldBlocker(B, o, rad);
    if (blk) { A.bact = {k: 'break', B, o, f: blk}; return dn > 1.6 ? line(1.3) : [e.pos[0], e.pos[1], e.pos[2]] }
    /* funnel onto the centre line, then straight through */
    /* (straight at it: steering round the jambs would only wobble) */
    if (pass === true) { A.nost = 1; return abs(c) < max(.15, hw - rad - .15) || dn < .45 ? far : line(max(.25, dn * .45)) }
    if (pass == 'shut') { A.bact = {k: 'open', B, o}; return dn > .9 ? far : near }
    if (e.mon && BLD_TORN[o.t]) { A.bact = {k: 'break', B, o}; const q = bldDoorPts(B, o, 1.3, 1.3)[side > 0 ? 0 : 1]; return dn > 1.6 ? q : [e.pos[0], e.pos[1], e.pos[2]] }
  }
  /* to the point in front of it: from outside round the walls; from inside straight */
  if (side > 0 && !inner) return bldRound(B, e.pos, near, rad) || near;
  return near;
}
/* furniture in the way just inside an opening (a bench across the hole, a bed against the back wall) */
function bldBlocker(B, o, rad = .3) {
  const W = B.P.walls[o.wi];
  for (const f of B.fur) {
    if (f.br) continue;
    for (let t = .2; t < (rad > .5 ? 1.7 : 1.1); t += .3) for (const sd of W.ext ? [1] : [1, -1]) {
      const [x, z] = bW(B, o.p[0] - W.n[0] * t * sd, o.p[1] - W.n[1] * t * sd), [a, b] = fL(f, x, z);
      for (const bx of furBoxes(f)) if (bx[5] > (rad > .5 ? .9 : .45) && abs(a - bx[0]) < bx[2] + rad * .7 && abs(b - bx[1]) < bx[3] + rad * .7) return f;
    }
  }
  return null;
}
/* outside B, going to T: via the corner that makes the shortest way round (segBox in 50-ai) */
function bldRound(B, p, T, rad) {
  const P = B.P, W = P.w + rad + .35, L = P.l + rad + .35, a0 = bL(B, p[0], p[2]), b = bL(B, T[0], T[2]);
  let a = a0;
  if (!segBox(a, b, W, L)) return null;
  if (abs(a[0]) < W && abs(a[1]) < L) { if (W - abs(a[0]) < L - abs(a[1])) a = [Math.sign(a[0] || 1) * (W + .02), a[1]]; else a = [a[0], Math.sign(a[1] || 1) * (L + .02)] }
  const C = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => [x * (W + .9), z * (L + .9)]), free = (u, v) => !segBox(u, v, W, L), D = (u, v) => hypot(u[0] - v[0], u[1] - v[1]);
  let best = null, bs = 1e9;
  for (let i = 0; i < 4; i++) {
    const c = C[i]; if (D(a, c) < .7 || !free(a, c)) continue;
    if (free(c, b) && D(a, c) + D(c, b) < bs) { bs = D(a, c) + D(c, b); best = c }
    for (const k of [(i + 1) % 4, (i + 3) % 4]) { const c2 = C[k], q = D(a, c) + D(c, c2) + D(c2, b); if (free(c, c2) && free(c2, b) && q < bs) { bs = q; best = c } }
  }
  if (!best) return null;
  const w = bW(B, best[0], best[1]); return [w[0], T[1], w[1]];
}
function bldRoundAll(p, T, rad) {
  const seen = new Set(), L_ = dist2(p, T), n = max(1, ceil(L_ / 10));
  for (let i = 0; i <= n; i++) {
    const x = lerp(p[0], T[0], i / n), z = lerp(p[2], T[2], i / n);
    for (const B of bldsAt(x, z)) { if (seen.has(B)) continue; seen.add(B); const r = bldRound(B, p, T, rad); if (r) return r }
  }
  return null;
}
/* go() (50-ai): doing what the way needs: a door opened, an opening torn into */
function bldAct(e, I) {
  const X = e.ai && e.ai.bact; if (!X) return;
  const {B, o} = X, c = bldOpP(B, o, 1), d = dist2(c, e.pos);
  if (X.k == 'open' && d < 1.9 && !e.mon) {
    const A = e.ai; if (!A.dop || A.dop.o !== o) A.dop = {o, t: G.t};
    if (G.t - A.dop.t > .35 && B.st.dr[o.id] < .5) { bldDoor(B, o.id, 1); emit('bd', {k: 'dr', b: B.id, i: o.id, v: 1}); A.dop = null }
    I.mx = I.mz = 0; e.ai.wy = atan2(c[0] - e.pos[0], c[2] - e.pos[2]);
  }
  if (X.k == 'break' && e.mon && d < 3) {
    const a = atan2(c[0] - e.pos[0], c[2] - e.pos[2]); e.ai.wy = a; I.yaw = a;
    if (d < 2.3) { I.mx = I.mz = 0; if (e.cd <= 0 && !e.anim && abs(wrapA(e.yaw - a)) < .5) I.atk = 1 }
  }
}
/* the teams' plans (51-team) want a building's size by its kind */
const bldHouse = k => { if (!BKIND[k]) return null; const P = bldPlan(k, 0); return {w: P.w, l: P.l} };

/* ---------- the creature looking into hiding places (53-sense monSearch) ----------
   Round the search centre it adds a few hiding places: under the beds, in the wardrobes, the hollow log. At each it
   stops in front, looks in, sniffs; whether it finds someone there is luck weighted by how good the place is, how
   hungry it has got, blood, a light left on, fidgeting. Found, it knows exactly where they are (bldSee) and tears the
   place open to get at them; not found, it goes on (and does not look in the same place again soon). */
function bldSearchSpots(m, c, r, A) {
  const out = [], seen = A.hsSeen || (A.hsSeen = new Map());
  for (const h of bldHideSpots(c[0], c[2], min(r + 6, 30))) {
    if (G.t - (seen.get(h.s) || -999) < 60) continue;
    const f = madd(h.p, dirOf(h.yaw), (h.out ?? 0) + (h.under ? 1.9 : 1.6) - (h.out ? .6 : 0)), q = [f[0], surf(f[0], f[2], h.p[1] + 1.5), f[2]];
    q.hs = h; out.push([hypot(h.p[0] - c[0], h.p[2] - c[2]) + r01() * 6 - (G.ents.some(x => x.hide && x.hide.s == h.s) ? 2 : 0), q]);
  }
  out.sort((a, b) => a[0] - b[0]);
  return out.slice(0, 5).map(q => q[1]);
}
function bldSearchCheck(m, h, press) {
  (m.ai.hsSeen || (m.ai.hsSeen = new Map())).set(h.s, G.t);
  const who = G.ents.find(x => x.hide && x.hide.s == h.s && alive(x)); if (!who) return false;
  /* (a good place keeps you a while: a look into it finds you about one time in five or six, more as the night
     wears on; blood, a light left on or fidgeting give you away) */
  const p = clamp(.03 + .42 * (1 - who.hide.cov) + .18 * press + (bleeding(who) ? .25 : 0) + (who.lt && who.lt.lit ? .45 : 0) + (who.hmv ? .2 : 0) + [-.06, 0, .04, .08][hardOf()], .04, .9);
  m.ai.hsLast = {s: h.s, p, found: 0};
  const st = G.hsStat || (G.hsStat = {n: 0, f: 0}); st.n++;
  if (random() > p) return false;
  st.f++;
  who.hide.found = G.t; m.ai.hsLast.found = 1;
  emit('snd', {n: 'sniff', p: m.pos, id: m.id});
  return true;
}
/* the creature smells or hears someone tucked away and keeping still (50-ai monAI senses): it gets a whiff, a rough
   place a few metres wide, not where they are, and only now and then; it has to search the hiding places round there.
   Hiding in plain view of it does not work: seen going in, it knows. Returns true when it dealt with the clue. */
function bldSniff(m, h, K, d) {
  const H = h.hide; if (!H || H.found || h.hmv) return false;
  if (K.q == 2 && K.lt >= H.t - .6 && G.t - K.lt < 3) { H.found = G.t; return false }
  if (K.lt != null && G.t - K.lt < 7 && K.q < 2) return true;
  /* someone keeping still in a good place gives off a whiff only now and then */
  if (r01() < .3 + .5 * H.cov) return true;
  const er = 1.5 + 3 * H.cov, a = r01() * TAU, q = sqrt(r01()) * er;
  K.lp = [h.pos[0] + sin(a) * q, h.pos[1], h.pos[2] + cos(a) * q]; K.p = [...K.lp]; K.v = [0, 0, 0]; K.lt = G.t; K.t = G.t - 3; K.q = 0;
  return true;
}
/* a person keeping out of sight (50-ai humAI): a hiding place near by, away from where the creature was */
function bldAIHide(e, A, tp) {
  A.hsb = null;
  if (r01() < .25) return;
  let best = null, bs = 1e9;
  for (const h of bldHideSpots(e.pos[0], e.pos[2], 16)) {
    if (!spotFree(h, e)) continue;
    const d = dist2(h.p, e.pos), away = tp ? dist2(h.p, tp) : 30, s = d - min(away, 30) * .3 - h.cov * 6 + r01() * 3;
    if (s < bs) { bs = s; best = h }
  }
  if (!best) return;
  A.hsb = best; A.hs = madd(best.p, dirOf(best.yaw), best.out ?? (best.under ? .9 : .7)); A.hide = 20 + r01() * 25;
}
