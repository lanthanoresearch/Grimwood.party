/* ===== Left for dead, and a monster that is hunted (owner message 264) =====
   "Right now it's like it 100% of the time finishes you off. Maybe the monster does leave them, like, they can crawl around."
   Each time an AI creature brings somebody down it makes up its mind once: go for somebody else it knows of who is still on
   their feet, or slip back into the dark; or stay and finish it. Whoever it left is out of its thoughts for a while. It may
   come back later for one nobody helped, not at once and not certainly. Shoot it or stab it from the ground and it turns
   round. A creature played by a person does as it likes: none of this touches it.
   The mark is on the person (h.lft, on the host only): {go: left alone, t: until when, up: on their feet since}. */
const LEFT = {
  go: [.72, .62, .46, .26],        /* how often it leaves them, by difficulty (Easy, Normal, Hard, Brutal) */
  spare: [.8, .68, .42, .15],      /* a blow that would have killed somebody on their feet only brings them down */
  bite: [.25, .38, .55, .75],      /* somebody in its hands: how often it finishes them there; else they are slammed or thrown */
  away: [75, 55, 40, 22],          /* how long it stays away from them (s; as much again at most) */
  back: [.3, .4, .5, .6],          /* then: does it come back for one who still lies there */
  next: [.45, .65, .85, 1],        /* it turns to the next one it knows of, rather than into the dark */
  far: [26, 38, 50, 75],           /* and how far off that one may be (m) */
};
const isLeft = h => !!h && !!h.lft && !!h.lft.go && G.t < h.lft.t;
/* a blow of an AI creature that is more than the rest of somebody's life: they go down with a little of it left. Not twice
   in a row, and not when it had already decided to finish them */
function leftSpare(m, H) {
  if (!m.ai || !H.life || H.state != 'ok' || H.spT > G.t || H.lft && !H.lft.go || random() > LEFT.spare[hardOf()]) return false;
  H.spT = G.t + 60; return true;
}
/* blood runs slower out of somebody lying down with little of it left, so there is time to crawl off, tie it up or be found */
const lowBleed = e => e.mon || e.state != 'down' && e.state != 'crawl' ? 1 : lerp(.22, 1, clamp((e.life - 12) / 60));
/* the wounded turned on it */
function leftAnger(m, src) {
  if (!src || !src.lft || !src.lft.go || !m.ai) return;
  src.lft = {go: 0, t: G.t + 25}; m.ai.tg = src.id; m.ai.sel = G.t + 6; m.ai.rest = 0;
}
/* from monAI, every step (H: everybody alive; set: its change of mind) */
function leftStep(m, A, H, set) {
  const k = hardOf();
  for (const h of H) {
    const L = h.lft, low = h.state != 'ok' && h.state != 'held' && h.state != 'pinned';
    if (L) {
      if (low || h.state != 'ok') { L.up = 0; if (G.t > L.t) { if (!L.go) h.lft = null; else if (r01() < LEFT.back[k]) h.lft = {go: 0, t: G.t + 40}; else L.t = G.t + LEFT.away[k] * (.6 + r01()) } }
      else { L.up = L.up || G.t; if (G.t - L.up > 6) h.lft = null }
      continue;
    }
    if (!low || h.lastMon != m.id || !(G.t - (h.hurtT ?? -99) < 2.5) || dist(h.pos, m.pos) > 18) continue;
    const go = r01() < LEFT.go[k]; h.lft = {go: go ? 1 : 0, t: G.t + (go ? LEFT.away[k] * (1 + r01()) : 25)};
    if (!go) { A.tg = h.id; A.sel = G.t + 5; continue }
    if (A.tg != h.id && A.mode == 'strike') continue;   // (it was already on its way to another)
    const nx = H.filter(o => { const K = A.know.get(o.id); return o !== h && o.state == 'ok' && !isLeft(o) && K && K.q > 0 && G.t - K.t < 7 && dist(o.pos, m.pos) < LEFT.far[k] }).sort((a, b) => dist(a.pos, m.pos) - dist(b.pos, m.pos))[0];
    A.blood = 0; m.ate = 0;
    if (nx && r01() < LEFT.next[k]) { A.tg = nx.id; A.sel = G.t + 7; A.rest = 0; set('strike', {pl: G.t}) }
    else if (k > 2) { A.sel = 0; A.rest = 0; set('prowl') }
    else { A.sel = 0; set('flee', {pt: null, rest: (12 + r01() * 14) * temper('sc'), fa: atan2(m.pos[0] - h.pos[0], m.pos[2] - h.pos[2]) + (r01() - .5)}) }
  }
}
/* the one it would go for now is one it left: nobody better is about. It keeps well away in the dark, slowly round them, and
   gets down out of a tree or lets go of what it was about to throw. true: this step is decided */
function leftLurk(m, A, I, H, h, d, tp, face, set) {
  if (!isLeft(h) || A.mode == 'flee' && m.state == 'ok') return false;
  A.lastV = H.length; A.why = 'left'; A.free = false; I.crouch = 1; if (m.state == 'tree') return true;
  if (A.mode != 'prowl') set('prowl', {rest: max(A.rest, 8)}); if (m.tool) I.g = 1;
  if (!A.pt || A.mt > A.pn || A.nogo > G.t - .1) { A.pn = A.mt + 4 + r01() * 5; const a = atan2(m.pos[0] - tp[0], m.pos[2] - tp[2]) + A.dir * (.4 + r01() * .5), R = 36 + r01() * 14; A.pt = [tp[0] + sin(a) * R, m.pos[1], tp[2] + cos(a) * R] }
  go(m, I, A.pt, d < 20 ? 1 : 0, 2); if (d < 60) face(tp, 1.4); return true;
}
/* it goes round somebody it leaves, not over them */
function leftRound(m, I) {
  if (!m.ground || m.state != 'ok' || hypot(I.mx || 0, I.mz || 0) < .1) return;
  for (const h of hunters()) {
    if (!alive(h) || !isLeft(h) || h.state == 'ok') continue;
    const x = m.pos[0] - h.pos[0], z = m.pos[2] - h.pos[2], d = hypot(x, z); if (d > 3 || d < .01) continue;
    const s = (3 - d) / 3 * 1.6, side = x * I.mz - z * I.mx > 0 ? 1 : -1;
    I.mx += x / d * s + side * I.mz * s * .5; I.mz += z / d * s - side * I.mx * s * .5;
    const l = hypot(I.mx, I.mz); if (l > 1) { I.mx /= l; I.mz /= l }
  }
}

/* ---------- Hunt the monster: they are after it, and it knows ----------
   It does not come straight at somebody who aims at it, or at several armed ones together. It gets behind something, goes
   round them through the dark and comes for the one who stands apart, looks away or has nothing left in the gun; driven off,
   it runs from all of the guns. It never hides for ever: after WARY.wait seconds near them it comes anyway. */
const WARY = {wait: [24, 15, 9, 4]};
const isHunted = () => !!modeOf().howl;
const gunHot = o => o.state == 'ok' && !!o.tool && o.tool.ammo > 0;
const looksAt = (o, p, c) => dot(dirOf(o.look), norm([p[0] - o.pos[0], 0, p[2] - o.pos[2]])) > c;
/* how much rather it takes this one (added to monAI's own liking for them): never one it left; hunted, not the one who has a gun on it */
function leftVal(m, o, al) {
  if (isLeft(o)) return -5; if (!isHunted()) return 0;
  const look = looksAt(o, m.pos, .75);
  return (gunHot(o) ? look ? -1 : -.2 : .6) + (al.length ? 0 : .8) + (look ? 0 : .5);
}
/* who has it in their sights, or could in a moment */
const huntAimers = (m, H) => H.filter(o => gunHot(o) && !paleBlind(m, o) /* (still and quiet: the Pale One does not know of them, 53e) */ && dist(o.pos, m.pos) < (o.tool.k == 'shotgun' ? 16 : 34) && looksAt(o, m.pos, o.aim ? .94 : .985) && los(add(o.pos, [0, 1.5, 0]), add(m.pos, [0, 2, 0])));
/* somewhere to go: round behind the one it wants, with something solid between it and those who are armed */
function huntSpot(m, h, G_) {
  const back = h.look + PI; let b = null, bs = 1e9;
  for (let i = 0; i < 12; i++) {
    const a = back + (r01() - .5) * 3.4, r = (G_.length > 1 ? 28 : 15) + r01() * 12, p = [h.pos[0] + sin(a) * r, 0, h.pos[2] + cos(a) * r]; if (rimDist(p[0], p[2]) > -8 || waterAt(p[0], p[2]) != null) continue;
    p[1] = terrainH(p[0], p[2]);
    let s = dist2(p, m.pos) * .5 + abs(wrapA(a - back)) * 5;
    for (const o of G_) if (los(add(o.pos, [0, 1.5, 0]), add(p, [0, 1.6, 0]))) s += 9;
    if (s < bs) { bs = s; b = p }
  }
  return b;
}
/* away from all the guns near it, the nearest one most; ang when there are none */
function huntAway(m, H, ang, r, but) {
  let x = 0, z = 0;
  for (const o of H) { if (o === but || !gunHot(o)) continue; const a = m.pos[0] - o.pos[0], b = m.pos[2] - o.pos[2], q = max(1, hypot(a, b)); if (q < r) { x += a / q * (r - q); z += b / q * (r - q) } }
  return hypot(x, z) > .5 ? atan2(x, z) : ang;
}
/* true: this step is decided */
function huntWary(m, A, I, H, h, d, face, set, dt) {
  if (isHunted() && A.mode == 'flee' && !A.pt) A.fa = huntAway(m, H, A.fa, 45);
  if (!isHunted() || m.state != 'ok' || A.mode == 'flee') { A.shy = 0; return false }
  if (A.mode == 'strike' && d < 6) { A.hwT = 0; A.shy = 0; return false }
  A.hwT = (A.hwT || 0) + (d < 65 ? dt : 0);
  if (A.hgo > G.t) return false;
  if (A.hwT > WARY.wait[hardOf()] * (A.hwR || (A.hwR = .7 + r01() * .6)) && d < 45 && !isLeft(h)) { A.hwT = 0; A.hwR = 0; A.shy = 0; A.rest = 0; A.hgo = G.t + 9; set('strike', {pl: G.t}); return false }
  const T = huntAimers(m, H), P0 = H.filter(o => gunHot(o) && dist(o.pos, h.pos) < 16), pack = P0.length, wide = T.length || pack > 1;
  if (!(A.shy > G.t)) {
    /* several with guns together: it does not even come near in the open */
    if (!(T.length && d > 6 || pack > 1 && d > 9 && d < 40)) return false;
    if (hardOf() > 2 && r01() < .6) { A.hgo = G.t + 4; return false }
    A.shy = G.t + 4 + r01() * 4; A.sp = null; set('prowl');
  }
  A.why = 'wary';
  if (!A.sp || A.spT < G.t || A.nogo > G.t - .1) { A.sp = huntSpot(m, h, H.filter(gunHot)); A.spT = G.t + 3 }
  if (!A.sp) { A.shy = 0; return false }
  /* round them, never through the middle of them: a step along the circle at a time, on the side it is on already */
  const a0 = atan2(m.pos[0] - h.pos[0], m.pos[2] - h.pos[2]), da = wrapA(atan2(A.sp[0] - h.pos[0], A.sp[2] - h.pos[2]) - a0), far = abs(da) > .7;
  let P = A.sp;
  if (far) { const s = abs(da) > 2.6 ? A.dir || 1 : sign(da), R = clamp(T.length ? d + 4 : d, wide ? 31 : 16, 40), a = a0 + s * .55; P = [h.pos[0] + sin(a) * R, 0, h.pos[2] + cos(a) * R]; P[1] = terrainH(P[0], P[2]) }
  /* and wide of the others with guns on the way */
  const b0 = atan2(P[0] - m.pos[0], P[2] - m.pos[2]), aw = huntAway(m, H, null, 21, h), off = aw != null && abs(wrapA(aw - b0)) > 1.3;
  if (off) { const s = sign(wrapA(b0 - aw)) || 1; P = [m.pos[0] + sin(aw + s * .9) * 12, 0, m.pos[2] + cos(aw + s * .9) * 12]; P[1] = terrainH(P[0], P[2]) }
  const there = go(m, I, P, T.length || d > 14 && (pack < 2 || d < 26) ? 1 : 0, far || off ? .1 : 1.5) && !far && !off;
  if (T.length) A.wy = atan2(I.mx, I.mz), A.wp = 0; else face(h.pos, 1.2);
  /* behind them, and nobody has it in their sights: now */
  if (!T.length && d < (pack > 1 ? 42 : 30) && !isLeft(h) && (there && pack < 2 || !looksAt(h, m.pos, .2)) && P0.every(o => !looksAt(o, m.pos, .35)) && G.t > A.shy - 6) { A.shy = 0; A.rest = 0; A.hgo = G.t + 5; set('strike', {pl: G.t}); return false }
  if (there) { A.sp = null; I.crouch = 1 }
  return true;
}
