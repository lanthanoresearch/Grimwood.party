/* ===== Over the dead: it cannot tell either (owner message 360) =====
   "Because the game doesn't really tell you when someone's dead, the monster shouldn't just immediately leave someone when they
   are dead. It might leave them early, it might just spend way too much time on them."
   An AI monster used to know the very moment somebody died, and turned away. Now it goes by what it could know: whether the one
   on the ground moves or makes a sound. Whoever it brought down and who lies still is all the same to it, dead or alive (nothing
   that chooses what it does here asks alive()): it makes up its mind how much it cares, does one thing after another over them
   and goes when it has had enough, at once or far too late. So it goes on at a body, and it walks off from somebody living who
   kept still. Whoever crawls, gets up or cries out has it back.
   Its ears stay open: people near by, a light, a shot, a scream can call it off, or only make it look up. Hit, it turns round.
   It may come back later for another look at where it left them; if nobody lies there any more, it goes looking.
   A monster played by a person does as it likes: none of this touches it.
   The host decides. Everybody sees it through what a monster sends anyway (where it is, where it looks, its anim: 'hang' lifts a
   body, 'drag' pulls it along, 'paw' pushes at it); every page lets its own body hang from the hands it draws (mullGrips).
   A.mu: what it is at now {h, p: where, t0, end, act, a1: till when}; A.mum: where it means to look again.
   Numbers by difficulty: Easy, Normal, Hard, Brutal. */
const MULL = {
  go: [.24, .26, .32, .42],      /* gone again within a second or two */
  mid: [15, 12, 8.5, 5.5],       /* or it stays about this long (s): half of the times shorter, half longer... */
  wide: .7,                      /* ...by this much (how wide it is spread: e to the power of it is the usual factor) */
  hold: [.2, .16, .1, .05],      /* and now and then it cannot let go: four times as long */
  most: [95, 80, 50, 28],        /* but never longer than this for one body, coming back included (s) */
  fool: [.62, .5, .34, .18],      /* a blow, and the one on the ground lies still: it stops to look, dead or not, instead of striking on */
  see: [1.2, 2, 3.2, 6],         /* how soon it notices that they do move or cry out (times a second) */
  call: [.13, .19, .32, .7],     /* how readily people near by call it off (times a second, for somebody running about in plain sight) */
  back: [.55, .5, .5, .5],       /* does it come back for another look; and when (s, up to as much again) */
  when: [40, 32, 24, 16],
  play: .3,                      /* an AI person on the ground with the monster right there keeps still, sometimes (times how careful they are) */
  tear: .45,                     /* its blows take a limb off a body only half as soon as a person's do, and never the head */
};
/* what each kind of monster is like there (m.mtype): stay how long, call how easily called off, and how much it cares for each thing it can do */
const MULL_KIND = [
  {stay: 1, call: 1, hit: 1, lift: 1, drag: 1, paw: 1, stand: 1, sniff: 1, circle: 1, look: 1, off: 1, roar: 1},            // the Beast
  {stay: .8, call: 1.25, hit: .6, lift: .5, drag: 1.2, paw: 1.4, stand: 1.7, sniff: .7, circle: 1.5, look: 1.6, off: 1.6, roar: .4},   // the Pale One: it listens
  {stay: 1.5, call: .7, hit: 1.1, lift: 1.7, drag: .8, paw: .8, stand: 1.6, sniff: .8, circle: .4, look: .8, off: .6, roar: .5},       // the Skinwalker: slow, in no hurry
  {stay: .7, call: 1.2, hit: 1.1, lift: .4, drag: 1.8, paw: 1.3, stand: .7, sniff: 1, circle: 1, look: 1.4, off: 1.4, roar: .8},       // the Shrike: quick, and it takes things away
];
const mullKind = m => MULL_KIND[m.mtype | 0] || MULL_KIND[0];
/* how much it wants to do each thing next. first: right after the blow */
const MULL_ACTS = {hit: 1.5, lift: .6, drag: .65, paw: .6, stand: 1.5, sniff: .9, circle: 1, look: .9, off: .6, roar: .25};
const MULL_FIRST = {hit: 2.6, lift: .3, drag: .1, paw: .5, stand: 1.6, sniff: .3, circle: .3, look: .5, off: .1, roar: .5};
/* where they lie; and is there anything left lying there */
const mullAt = V => V.gone ? V.p : V.h.state == 'held' ? V.h.pos : bodyMid(V.h);
/* (it sees where they roll or slide to; found somewhere else than it left them, they are gone) */
const mullGone = V => { const p = mullAt(V), g = !G.ents.includes(V.h) || V.h.out || V.h.left || dist2(p, V.p) > 3 || rimOver(p) > 0; if (!g) V.p = [...p]; return g };
/* somebody living, on the ground and as still as the dead */
const mullStillNow = (h, t) => lowBody(h) && hypot(h.vel[0], h.vel[2]) < .3 && !((h.gp || 0) > .06) && !h.use && !(h.loudT > (t ?? G.t - .8));
/* everybody it struck down just now: does it stop over them. true: it does, from this step on */
function mullBegin(m, A) {
  if (m.state != 'ok' || !m.ground || m.wsw) return false;
  const D = A.mud || (A.mud = new WeakSet()), k = hardOf(m); let b = null;
  for (const h of hunters()) {
    if (h.lastMon !== m.id || h.out || h.left) continue;
    const d = dist(h.pos, m.pos);
    if (h.state == 'dead') {
      if (D.has(h)) continue; D.add(h);
      /* the one it is over anyway: it does not notice */
      if (A.mu && A.mu.h === h) continue;
      /* its own blow, or it was at them when the blood ran out; anybody else who dies (one it left, say) it knows nothing of, and nothing about it changes */
      if (!((h.deadT || 0) < 3) || d > 24 || !(isMonHow(h.how) || A.tg === h.id && A.mode == 'strike') || rimOver(h.pos) || h.under > .6) continue;
      if (b) mullNote(m, A, b, 0); b = h;
    } else if (A.tg === h.id && A.mode == 'strike' && d < 5 && h.hurtT > (h.muB || 0) && G.t - h.hurtT > .25 && G.t - h.hurtT < 1.5 && !(m.anim && m.anim.t > .3) && !isLeft(h) && lowBody(h)) {
      /* one blow, one look (what the blow itself brought out of them does not count) */
      const st = mullStillNow(h, h.hurtT + .2); if (!st && G.t - h.hurtT < 1.2) continue;   // (still rolling)
      h.muB = G.t; if (st && r01() < MULL.fool[k] && !b) { b = h; m.anim = null }
    }
  }
  if (!b) return false;
  if (A.mu) { if (r01() < .5) { mullNote(m, A, b, 0); return false } mullNote(m, A, A.mu.h, G.t - A.mu.t0) }
  mullStart(m, A, b, 0, 0); return true;
}
function mullStart(m, A, h, vis, sum, p) {
  const k = hardOf(m), T = mullKind(m), n = r01() + r01() + r01() + r01() - 2, hot = G.t - m.hitT < 4;
  let s = MULL.mid[k] * T.stay * exp(n * 1.73 * MULL.wide) * lerp(1, .75, nightQ()) * (isHunted() ? .5 : 1);
  if (vis) s *= .55; else if (r01() < MULL.hold[k]) s *= 4;
  if (!vis && r01() < MULL.go[k] + (hot ? .3 : 0)) s = .3 + r01() * 1.6;
  const V = A.mu = {h, p: [...(p || bodyMid(h))], t0: G.t, end: G.t + min(s, max(1, MULL.most[k] - sum)), sum, vis, n: 0, hits: 0, act: '', old: ['', ''], deep: .12 + 1.3 * r01() ** 1.4};   // (deep: how much gets through to it, this time)
  /* as good as sure that it is done with them, or (oftener) not; then it goes on striking */
  V.calm = r01() < .35; if (!V.calm) V.hits = 3 + floor(r01() * r01() * 9);
  /* how hard the last blow was: after one like that there is little left to do */
  V.hard = /head|half|neck|stomp|smash/.test(h.how || h.lastHow || '') ? .35 : 1;
  A.mode = 'over'; A.mt = 0; A.pt = null; A.lj = null; A.smT = 0; A.blood = 0; m.ate = 0; A.mul = 0; A.muc = G.t + .4 + r01() * .5;
}
/* it means to look again, some time */
function mullNote(m, A, h, sum) {
  const k = hardOf(m), M = A.mum || (A.mum = []); if (sum > MULL.most[k] * .8 || r01() > MULL.back[k]) return;
  const o = M.find(q => q.h === h), n = o ? o.n + 1 : 0; if (o) M.splice(M.indexOf(o), 1); if (n > 1) return;
  M.push({h, p: [...bodyMid(h)], t: G.t + MULL.when[k] * (1 + r01() * 1.5), sum, n}); if (M.length > 4) M.shift();
}
/* it stops being busy with them. Whoever still lives was taken for dead (50c-left: it lets them be for a while) */
function mullDrop(m, A) {
  const V = A.mu; if (!V) return; A.mu = null; if (m.anim && (m.anim.n == 'hang' || m.anim.n == 'drag' || m.anim.n == 'paw')) m.anim = null;
  if (V.gone) return;
  mullNote(m, A, V.h, V.sum + G.t - V.t0);
  if (alive(V.h) && V.h.state != 'ok') V.h.lft = {go: 1, t: G.t + LEFT.away[hardOf(m)] * (1 + r01()), bel: 1};
}
/* they live after all */
function mullAlive(m, A, h, set) {
  A.mu = null; h.lft = {go: 0, t: G.t + 25}; A.tg = h.id; A.sel = G.t + 5; A.rest = 0; h.muB = G.t; if (m.anim && m.anim.n != 'smash') m.anim = null;
  if (r01() < .5) emit('snd', {n: 'growl', p: m.pos, id: m.id}); set('strike', {pl: G.t});
}
/* enough of it: the next one if they are right there and it knows of them, else off into the dark, away from them; at a run or not */
function mullLeave(m, A, H, set, sc, press) {
  const V = A.mu, h = V.h, miss = V.gone && G.ents.includes(h) && alive(h), was = G.t - V.t0, p = V.p, vis = V.vis; mullDrop(m, A); A.sel = 0;
  /* whoever lay here is not here any more */
  if (miss) { const K = A.know.get(h.id); if (K) { K.lp = [p[0] + (r01() - .5) * 5, p[1], p[2] + (r01() - .5) * 5]; K.lt = G.t; K.t = G.t; K.q = 0 } A.tg = h.id; A.sel = G.t + 12; A.rest = 0; emit('snd', {n: 'growl', p: m.pos, id: m.id}); set('prowl'); return }
  const kn = o => { const K = A.know.get(o.id); return K && K.q > 0 && G.t - K.t < 6 }, nx = H.filter(o => !isLeft(o)).map(o => [dist(o.pos, m.pos), o]).sort((a, b) => a[0] - b[0])[0], k = hardOf(m);
  if (nx && kn(nx[1]) && (k > 2 ? nx[0] < 60 : nx[0] < 13 && G.t - m.hitT > 7 && !(nx[1].tool && nx[1].state == 'ok'))) { A.tg = nx[1].id; A.sel = G.t + 6; A.rest = 0; set('strike', {pl: G.t}); return }
  if (vis) { A.rest = max(A.rest, 1 + r01() * 4); set('prowl'); return }
  if (k > 2) { A.rest = 0; set('prowl'); return }
  const rest = max(5, (26 + r01() * 26) * sc * (1 - .6 * press) - was * .8);
  if (r01() < .45) { A.rest = rest; A.lull = G.t + rest * .55; set('prowl') }
  else { A.rest = rest; set('flee', {pt: null, fa: worldAvoid(m.pos[0], m.pos[2]) ? atan2(-m.pos[0], -m.pos[2]) : nx ? atan2(m.pos[0] - nx[1].pos[0], m.pos[2] - nx[1].pos[2]) + (r01() - .5) * 1.2 : r01() * TAU}) }
}
/* somebody else near by: noticed, are they worth leaving this for. The one it goes for, or null; the one it looks up at goes into V.at */
function mullCall(m, A, H, V) {
  if (A.muc > G.t) return null; A.muc = G.t + .25; const k = hardOf(m), T = mullKind(m); let best = null, bs = 0;
  for (const o of H) {
    if (o === V.h || isLeft(o)) continue; const K = A.know.get(o.id), d = dist(o.pos, m.pos), loud = o.loudT > G.t - .6;
    /* one more lying there without a move: nothing to choose between them and the dead */
    if (o.state != 'ok' && !loud && mullStillNow(o)) continue;
    if (!(K && K.q > 0 && G.t - K.t < .5) && !(loud && d < 90)) continue;
    const v = hypot(o.vel[0], o.vel[2]), see = K && K.q == 2, aims = gunHot(o) && o.aim && d < 34 && looksAt(o, m.pos, .97);
    let s = (see ? .25 : .06) + .7 * smooth(26, 5, d) + (v > 3.5 ? .3 : 0) + (lightOf(o) && d < 45 ? .2 : 0) + (aims ? .5 : 0); if (o.state != 'ok') s *= .6;
    /* each scream, shout or shot: heard once, and it goes or it does not */
    const L = V.ld || (V.ld = {}); if (loud) { const nw = !(L[o.id] > G.t - 1.2); L[o.id] = G.t; if (nw && r01() < .75 * smooth(100, 12, d) * MULL.call[k] ** .4 * T.call * V.deep) { if (s + 1 > bs) { bs = s + 1; best = o } continue } }
    /* right behind it, or in its way: it does not think about it */
    if (d < 4.5) s = 40; else if (d < 8) s *= 3;
    if (r01() < s * MULL.call[k] * T.call * (d < 4.5 ? 1 : V.deep) * .25) { if (s > bs) { bs = s; best = o } }
    else if (!(A.mul > G.t) && r01() < s * .5) { A.mul = G.t + 4 + r01() * 6; V.at = [...(loud ? o.pos : K.p)] }
  }
  return best;
}
/* what it does next: never the same twice running, seldom one of the last two */
function mullPick(m, V) {
  const T = mullKind(m), W = V.n || V.vis ? MULL_ACTS : MULL_FIRST, L = [], rim = worldAvoid(V.p[0], V.p[2]), lip = rim ? rimJ(V.p[0], V.p[2]) : -99; let s = 0;
  for (const n in W) {
    let w = W[n] * T[n] * (n == V.old[0] ? 0 : n == V.old[1] ? .3 : 1);
    if (n == 'hit') w *= V.hits > 0 ? V.hard * (V.vis ? .5 : 1) : 0;
    if (n == 'lift' && V.calm) w *= .4;
    if (V.gone && !/stand|sniff|look|circle/.test(n)) w = 0;
    /* (by the edge of the world: nothing that takes it round them or off with them, and right at the edge no stamping either) */
    if (rim && (n == 'circle' || n == 'drag' || n == 'off' || n == 'hit' && lip > -4 || lip > -2 && !/stand|look|roar/.test(n))) w = 0;
    if ((n == 'off' || n == 'drag') && V.end - G.t < 5) w = 0;
    /* (torn in two, or in the water: not one body to be lifted) */
    if ((n == 'lift' || n == 'drag') && (V.h.torn || V.h.wL != null || structAt(V.p[0], V.p[2]))) w = 0;
    if (w > 0) { s += w; L.push([n, s]) }
  }
  const r = r01() * s, q = L.find(o => r < o[1]); return q ? q[0] : 'stand';
}
function mullAct(m, V, n) {
  const c = mullAt(V); V.old = [n, V.old[0]]; V.act = n; V.n++; V.a0 = G.t; V.did = 0; V.gap = 0; V.sn = 0; V.sty = r01(); V.ang = r01() * TAU; V.dir = r01() < .5 ? 1 : -1;
  const S = (a, b) => G.t + a + r01() * (b - a);
  V.a1 = n == 'stand' ? S(1.6, 5.5) : n == 'sniff' ? S(1.4, 3) : n == 'circle' ? S(2.5, 6.5) : n == 'look' ? S(1, 3) : n == 'roar' ? S(1.5, 2.2) : S(9, 12);
  if (n == 'hit') V.left = V.sty > .8 ? 1 : 1 + floor(r01() * r01() * 5);
  if (n == 'circle') V.R = 2.5 + r01() * 1.6;
  /* (a dry spot, and none by the edge of the world) */
  if (n == 'off') for (let i = 0; i < 8; i++) { const a = atan2(m.pos[0] - c[0], m.pos[2] - c[2]) + (r01() - .5) * (2 + i * .6), R = 8 + r01() * 7, x = c[0] + sin(a) * R, z = c[2] + cos(a) * R; V.q = [x, c[1], z]; V.wt = 1 + r01() * 4; if (!worldAvoid(x, z) && waterAt(x, z) == null) break; if (i == 7) V.q = [...m.pos] }
}
/* a step of what it is doing. true: done with it */
function mullDo(m, A, I, V, H, face, dt) {
  const h = V.h, c = mullAt(V), x = c[0] - m.pos[0], z = c[2] - m.pos[2], d = hypot(x, z), a = atan2(x, z), n = V.act, t = G.t - V.a0, on = d < 3 && abs(wrapA(a - I.yaw)) < .4;
  const near = r => { if (d <= r || m.anim || V.lip > G.t - .5) return true; go(m, I, c, d > 9 && !V.n ? 1 : 0, r - .15); return false }, body = () => face(c, .1);
  const back = r => { if (d < r) { I.mx = -sin(a) * .8; I.mz = -cos(a) * .8; I.run = 0 } };
  if (n != 'off' && n != 'look') body();
  if (n == 'hit') {
    if (m.anim) { if (m.anim.n == 'smash' && m.anim.rel == null) I.ah = V.gap > G.t ? 1 : 0; return false }
    if (V.left < 1 || G.t > V.a1) return true;
    /* mostly a foot; both fists; or its hands get hold of something and wrench at it */
    const fists = V.sty > .62 && V.sty < .8, pull = V.sty > .8;
    if (!near(fists ? 2.35 : 1.95)) return false;
    if (fists) back(1.75);
    if (V.gap > G.t || !on || m.cd > 0 || h.state == 'dead' && !bodyThere(h)) return false;
    V.left--; V.hits--; V.gap = G.t + (fists ? .35 + r01() * .7 : .95 + r01() * r01() * 2.4);
    if (fists) { m.anim = {n: 'smash', t: 0, len: 9, ch: 0, rel: null}; I.ah = 1; if (!V.did) { V.did = 1; emit('snd', {n: 'growl', p: m.pos, id: m.id}) } } else if (pull) I.grab = 1; else I.atk = 1;
    return false;
  }
  if (n == 'paw' || n == 'lift' || n == 'drag') {
    if (V.did) return !m.anim || !/paw|hang|drag/.test(m.anim.n) || (n == 'drag' && mullHaul(m, A, I, V, H), false);
    if (!near(n == 'paw' ? 1.75 : 1.55) || !on || m.anim || m.cd > 0) return false;
    if (h.state == 'dead' && !bodyThere(h)) return false; V.did = 1;
    if (h.state != 'dead' && n != 'paw') { I.grab = 1; return false }
    const s = r01();
    if (n == 'paw') m.anim = {n: 'paw', t: 0, len: 1.2, vid: h.id, arm: s < .5 ? 0 : 1, k: V.sty < .4 ? 1 : 2};
    else if (n == 'lift') { m.anim = {n: 'hang', t: 0, len: (s < .75 ? 3 : 3.7) + r01() * 2.6, vid: h.id, k: s < .4 ? 1 : s < .75 ? 0 : 2}; emit('snd', {n: 'growl', p: m.pos, id: m.id, v: .8}) }
    else {
      const P = h.rig.w, f = dirOf(m.yaw), q = add(m.pos, [f[0] * .9 - f[2] * .5, .3, f[2] * .9 + f[0] * .5]); let b = null, bd = 9;
      for (const [i, j] of [[2, 'anL'], [3, 'anR'], [0, 'wrL'], [1, 'wrR']]) if (h.limb[i]) { const e = dist2(P[j], q) + (i < 2 ? .35 : 0); if (e < bd) { bd = e; b = j } }
      if (!b) return true;
      /* away from the others, into the dark */
      const o = H.filter(o => o !== h && dist(o.pos, m.pos) < 70).sort((a, b) => dist(a.pos, m.pos) - dist(b.pos, m.pos))[0]; V.ang = (o ? atan2(m.pos[0] - o.pos[0], m.pos[2] - o.pos[2]) : V.ang) + (r01() - .5) * 1.6;
      m.anim = {n: 'drag', t: 0, len: 3 + r01() * 4, vid: h.id, pt: b};
    }
    return false;
  }
  if (n == 'stand') {
    if (!near(2.1)) return false; I.crouch = V.sty < .35 ? 1 : 0;
    /* stands there breathing; lifts its head to listen; looks down again */
    const u = (G.t - V.a0) / (V.a1 - V.a0); if (V.sty > .3 && u > .35 && u < .75) { A.wy = a + V.dir * (1 + V.sty); A.wp = .05 }
    if (V.sn < t) { V.sn = t + 2.4 + r01() * 1.6; emit('snd', {n: 'mbreath', p: m.pos, id: m.id, v: .8}) }
    return G.t > V.a1;
  }
  if (n == 'sniff') {
    if (!near(1.45)) return false; I.crouch = 1; A.wp = -1;
    if (V.sn < t) { V.sn = t + 1.5 + r01(); emit('snd', {n: 'sniff', p: m.pos, id: m.id}) }
    return G.t > V.a1;
  }
  if (n == 'circle') {
    if (d > V.R + 2.5) { near(V.R + .5); return false }
    const e = clamp((d - V.R) * .7, -.6, .6); I.mx = sin(a) * e + cos(a) * V.dir * .8; I.mz = cos(a) * e - sin(a) * V.dir * .8; I.run = 0;
    /* a trunk or a wall in the way: the other way round */
    if ((m.blocked || 0) > .3 && !(V.gap > G.t)) { V.dir *= -1; V.gap = G.t + 1 }
    return G.t > V.a1;
  }
  if (n == 'look') {
    if (V.see) { const [y, p] = lookAt(m, V.see, 1); A.wy = y; A.wp = clamp(p, -.4, .4); if (V.sty > .55 && t < 1.4 && d < 5) go(m, I, V.see, 0, 6) } else { A.wy = V.ang; A.wp = .05 }
    I.crouch = V.sty < .3 ? 1 : 0; if (!V.did && t > .4) { V.did = 1; if (V.sty > .75) emit('snd', {n: V.sty > .88 ? 'growl' : 'clicks', p: m.pos, id: m.id, v: .8}) }
    return G.t > V.a1;
  }
  if (n == 'roar') { if (!V.did && t > .15) { V.did = 1; I.roar = 1 } A.wp = .25; return G.t > V.a1 }
  /* off into the dark a little way, a look back, and there again */
  if (!V.did) { if (go(m, I, V.q, 0, 1.2) || A.nogo > G.t - .1 || t > 9) { V.did = 1; V.wt += G.t } else { A.wy = atan2(I.mx, I.mz); A.wp = 0 } return false }
  if (G.t < V.wt) { face(c, .8); I.crouch = 1; return false }
  return near(2.4) || t > 22;
}
/* pulling a body along behind it */
function mullHaul(m, A, I, V) {
  const t = m.anim.t; if (t < 1.1) return;
  A.wy = V.ang; A.wp = -.15; const p = [m.pos[0] + sin(V.ang) * 8, m.pos[1], m.pos[2] + cos(V.ang) * 8];
  go(m, I, p, 0, .5); if (A.nogo > G.t - .1 || worldAvoid(p[0], p[2])) { V.ang += 1.2; A.nogo = -9 }
  /* no faster than they come along: it waits for the weight to follow its hand */
  const H = m.rig && m.rig.w && m.rig.w.haR, q = V.h.rig.w && V.h.rig.w[m.anim.pt], w = H && q ? clamp(1.7 - dist(H, q) * 3.2) : 1; I.mx *= w; I.mz *= w; if (w < .6) A.wy = I.yaw;
}
/* never a step out over the edge of the world, and back from it where the ground begins to give (V: it is busy with somebody, by small steps
   that look for no way: nor into deep water then). Going for somebody it goes where they are, as ever */
function mullEdge(m, I, V) {
  if (m.state != 'ok' || !V && m.ai.mode == 'strike') return; const [x, , z] = m.pos, r = hypot(x, z), l = hypot(I.mx || 0, I.mz || 0);
  if (rimDist(x, z) > -18) {
    const j = rimJ(x, z), a = 1.7 + hypot(m.vel[0], m.vel[2]) * .4, k = l > .05 ? rimJ(x + I.mx / l * a, z + I.mz / l * a) : -99;
    /* (done here: straight away from it; so close to the edge the way it looks for leads it back and forth) */
    if (!V) { if (j > -5) { I.mx = -x / r; I.mz = -z / r; m.ai.wy = atan2(I.mx, I.mz) } return }
    if (j > -1.4 || k > -1.2 && k > j) { const s = j > -1.4 ? .7 : 0; I.mx = -x / r * s; I.mz = -z / r * s; I.run = 0; V.lip = G.t; if (V.dir) V.dir *= -1; return }
  }
  if (!V || l < .05) return; const px = x + I.mx / l * 1.7, pz = z + I.mz / l * 1.7, w = waterAt(px, pz); if (w != null && w - terrainH(px, pz) > 1.1 && !(m.under > .3)) { I.mx = I.mz = 0; if (V.act == 'circle' && !(V.gap > G.t)) { V.dir *= -1; V.gap = G.t + 1 } }
}
/* from monAI, every step it is on its feet. true: this step is decided. H: everybody living; sc, press: as there */
function mullStep(m, A, I, H, face, set, dt, sc, press) {
  mullBegin(m, A); const V = A.mu, k = hardOf(m); if (!V && A.mode == 'over') set('prowl');
  if (!V) return mullAgain(m, A, H, set, dt);
  A.why = 'over'; A.free = false; const h = V.h;
  /* something else decided for it: pain, a decoy, the great gun, somebody it had struck a moment ago */
  if (A.mode != 'over' || m.state != 'ok' || m.wsw) { mullDrop(m, A); if (A.mode == 'over') set('prowl'); return false }
  if (G.t - m.hitT < .25 && m.lastBy != null) { const o = H.find(o => o.id === m.lastBy); if (o) { mullDrop(m, A); A.tg = o.id; A.sel = G.t + 6; A.rest = 0; const K = A.know.get(o.id); if (K) { K.p = [...o.pos]; K.t = G.t; K.q = max(K.q, 1); K.lp = [...o.pos]; K.lt = G.t } if (dist(o.pos, m.pos) < (k > 1 ? 55 : 24)) set('strike', {pl: G.t}); else set('prowl', {rest: 0}); return false } }
  if (!V.gone && mullGone(V)) { V.gone = 1; V.end = min(V.end, G.t + 2.5 + r01() * 4); if (m.anim && /hang|drag|paw/.test(m.anim.n)) m.anim = null; V.act = '' }
  if (!V.gone && alive(h)) {
    if (h.state == 'held') return true;
    const up = h.state == 'ok' && !h.prone, loud = h.loudT > V.t0 + .15 && h.loudT > G.t - .9;
    /* (on their feet again, but still and quiet: the Pale One does not know, 53e) */
    if (!paleBlind(m, h) && (up || loud || !mullStillNow(h, max(G.t - .8, V.t0 + .15))) && r01() < dt * MULL.see[k] * (up ? 3 : loud ? 2 : 1) * (abs(wrapA(atan2(h.pos[0] - m.pos[0], h.pos[2] - m.pos[2]) - I.yaw)) < 1 ? 1 : .35)) { mullAlive(m, A, h, set); return false }
  } else if (V.gone && G.ents.includes(h) && alive(h)) { const K = A.know.get(h.id); if (K && K.q == 2 && G.t - K.t < .3 && r01() < dt * MULL.see[k]) { mullAlive(m, A, h, set); return false } }
  const o = mullCall(m, A, H, V);
  if (o) { const T = bodyThrowAt(m, A, V, o);/* 46g */ mullDrop(m, A); if (T) A.bod = {h: h.id, o: o.id, t: G.t}; A.tg = o.id; A.sel = G.t + 7; A.rest = 0; if (r01() < .35) emit('snd', {n: 'growl', p: m.pos, id: m.id}); set('strike', {pl: G.t}); return false }
  if (A.nogo > G.t - .1 && !/off|drag/.test(V.act) && dist2(mullAt(V), m.pos) > 3) V.end = 0;
  const busy = m.anim && /hang|drag|paw|smash|stomp|grab/.test(m.anim.n);
  if (G.t > V.end && !busy) { mullLeave(m, A, H, set, sc, press); return false }
  /* a sound: up with its head, whatever it is at (what it has in its hands it holds on to) */
  if (V.at && !busy) { V.see = V.at; V.at = null; mullAct(m, V, 'look') }
  if (!V.act || mullDo(m, A, I, V, H, face, dt)) { if (V.act == 'look') V.see = null; mullAct(m, V, V.n || V.end - G.t > 2.2 ? mullPick(m, V) : r01() < .5 ? 'stand' : 'look') }
  /* over it, never on it */
  if (!V.gone && !m.anim && V.act != 'hit') { const c = mullAt(V), x = m.pos[0] - c[0], z = m.pos[2] - c[2], d = hypot(x, z); if (d < 1.05 && d > .01) { I.mx += x / d * .7; I.mz += z / d * .7 } }
  mullEdge(m, I, V);
  return true;
}
/* not at anybody: does it go back to one it left; and one it took for dead who stirs has it back */
function mullAgain(m, A, H, set, dt) {
  const k = hardOf(m);
  for (const h of H) {
    const L = h.lft; if (!L || !L.bel || !L.go || h.state == 'ok' && !h.prone || A.mode == 'strike' && dist(m.pos, h.pos) > 9) continue;
    const K = A.know.get(h.id), loud = h.loudT > G.t - .6, d = dist(h.pos, m.pos);
    if ((loud && d < 40 || K && K.q > 0 && G.t - K.t < .3 && d < 24 && !mullStillNow(h)) && r01() < dt * MULL.see[k] * .22) { mullAlive(m, A, h, set); return false }
  }
  const M = A.mum; if (!M || !M.length || A.mode != 'prowl' || G.t - m.hitT < 12 || (A.muk || 0) > G.t) return false; A.muk = G.t + 1.5;
  const i = M.findIndex(q => q.t < G.t); if (i < 0) return false; const q = M[i];
  if (G.t - q.t > 90) { M.splice(i, 1); return false }
  if (dist2(q.p, m.pos) > 75 || H.some(o => { const K = A.know.get(o.id); return K && K.q > 0 && G.t - K.t < 5 && dist(o.pos, m.pos) < (A.rest > 0 ? 45 : 110) })) return false;/* (rested, it does not turn its back on somebody living for a body it has looked at already) */
  mullStart(m, A, q.h, 1, q.sum, q.p); M.splice(i, 1); M.push({...q, t: 1e9}); return true;
}
/* nobody left alive to go after (for good, or until somebody comes back): it is at the last of them as it was at the others, then off */
function mullAlone(m, A, I, dt) {
  const face = (p, y) => { const [a, b] = lookAt(m, p, y); A.wy = a; A.wp = clamp(b, -1, 1) }, set = (s, o) => { if (A.mode != s) { A.mode = s; A.mt = 0; A.pt = null } Object.assign(A, o || {}) };
  /* (a river took it off its feet: another way then) */
  A.mt += dt; A.why = ''; if (m.state != 'ok') { A.pt = null; return } if (!m.ground && !m.wsw) return;
  if (mullStep(m, A, I, [], face, set, dt, 1, nightQ())) return;
  if (!A.pt || A.nogo > G.t - .1 || dist2(A.pt, m.pos) < 5) for (let i = 0; i < 8; i++) {
    const a = r01() * TAU, R = 30 + r01() * 30, on = q => [m.pos[0] + sin(a) * q, m.pos[2] + cos(a) * q]; A.pt = [on(R)[0], m.pos[1], on(R)[1]];
    if (![3, 6, 10, 15].some(q => { const [x, z] = on(q), w = waterAt(x, z); return w != null && w - terrainH(x, z) > .7 })) break;
  }
  go(m, I, A.pt, 0, 4); A.wy = atan2(I.mx, I.mz); A.wp = 0;
}
/* an AI person on the ground with the monster close by: some of them lie quite still for a while instead of crawling on. true: this one does */
function mullHush(e, A, td) {
  if (td > 11) return false;
  if (!(A.husN > G.t)) { A.husN = G.t + 20; A.hus = td < 9 && r01() < MULL.play * (A.care + .4) ? G.t + 5 + r01() * 12 : 0 }
  return A.hus > G.t && !(G.t - (e.hurtT ?? -99) < .8);
}

/* ---------- a body in its hands (every page) ----------
   It hangs from the hands as this page draws them; let go, it falls and comes to rest as any body does (the host tells how: 88p lay). */
const MULL_AN = {hang: 1, drag: 1};
function mullGrips() {
  const N = new Set();
  for (const m of G.ents) {
    const a = m.mon && m.anim, W = a && (MULL_AN[a.n] || a.n == 'paw') && m.state == 'ok' ? m.rig.w : null; if (!W || !W.haR) continue;
    const v = G.ents.find(x => x.id === a.vid), R = v && v.rig && v.rig.rag;
    /* (a push is the same push, dead or not) */
    if (a.n == 'paw') { if (G.host && v && !a.hit && a.t > .46 && (v.state == 'dead' ? bodyThere(v) : lowBody(v)) && dist2(bodyMid(v), m.pos) < 3) { a.hit = 1; mullPaw(m, v) } continue }
    if (!v || !R || v.state != 'dead' || v.kept || R.lost || dist2(bodyMid(v), m.pos) > 4.5) continue;
    /* (let go before the hands go back to where they belong: they would fling it) */
    const drop = a.n == 'hang' && a.t > a.len - (a.k == 2 ? .82 : .5);
    /* driven into the ground: all of them goes down with its hands */
    if (drop && a.k == 2 && v.anH && a.t < a.len - .36) {
      const c = mix3(W.haL, W.haR, .5), dt = T0 - (v.anT ?? T0), u = v.anC, k = v.rig.k || 1; if (v.an) { v.an = null; mullLoose(v); R.anS = R.anT = R.anP = null; R.fly = 1 } v.anT = T0; v.anC = c; N.add(v);
      if (u && dt > .001) {
        /* (straight down with them, whichever way it faces: hardly to a side) */
        const s = [0, 1, 2].map(i => (c[i] - u[i]) / dt + (c[i] - v.rig.w.che[i]) * 7), f = min(1, 3 / max(hypot(s[0], s[2]), .01)); s[0] *= f; s[2] *= f; s[1] = clamp(s[1], -8, .5);
        for (const q in R.p) for (let i = 0; i < 3; i++) R.o[q][i] = R.p[q][i] - s[i] / k / 90;
      }
      if (G.host && !a.dn && a.t > a.len - .5) { a.dn = 1; emit('snd', {n: 'thud', p: v.pos, v: 1}); emit('stomp', {id: -1, p: madd(m.pos, dirOf(m.yaw), 1.3), f: .8}) }
      continue;
    }
    if (a.t < .45 || drop || a.t > a.len - .36) continue;
    v.an = a.n == 'hang' ? {che: mix3(W.haL, W.haR, .5)} : {[a.pt]: madd(W.haR, dirOf(m.yaw), .04)};
    if (a.n == 'drag' && !(v.rig.w[a.pt])) continue;
    if (a.n == 'hang' && a.t > 1) mullHangs(v, R);
    v.anC = null; v.anH = 1; v.frozen = 0; v.stir = G.t + 5; R.sleep = 0; R.calm = 0; R.still = 0; R.hit = min(R.hit, .2); R.dT = min(R.dT || 0, .7); N.add(v);
  }
  bodyGrips(N);/* 46g */
  for (const h of G.ents) {
    if (h.mon) continue; if (h.anH && !N.has(h)) { h.anH = 0; h.an = null; mullLoose(h) }
    /* where they are is where the body is */
    if (G.host && h.state == 'dead' && (h.anH || h.muF > G.t)) { if (h.anH) h.muF = G.t + 3; const p = h.rig.w.pel; if (p && !rimOver(p)) { h.pos[0] = p[0]; h.pos[2] = p[2]; if (h.anH) h.pos[1] = surf(p[0], p[2], h.pos[1] + .6) } }
  }
}
/* dead weight: it swings a little and the legs hang; however it is shaken they never go over the top */
const MULL_LEGS = {pel: .3, knL: .55, knR: .55, anL: .85, anR: .85};
function mullHangs(v, R) {
  const dt = clamp(T0 - (v.anT ?? T0), 0, .1), c = R.p.che, d = [0, 1, 2].map(i => c[i] - R.o.che[i]), f = 1 - exp(-2.6 * dt); v.anT = T0;
  for (const q in R.p) if (q != 'che') { const p = R.p[q], o = R.o[q]; for (let i = 0; i < 3; i++) o[i] += (p[i] - o[i] - d[i]) * f; const u = MULL_LEGS[q] && p[1] - c[1] + MULL_LEGS[q]; if (u > 0) o[1] += min(1, u) * 26 * dt / 90 }
}
function mullLoose(h) { const R = h.rig && h.rig.rag; if (!R || h.state != 'dead') return; h.frozen = 0; h.stir = G.t + 5; R.sleep = 0; R.calm = 0; R.still = 0; R.hit = min(R.hit || 0, .25); R.dT = min(R.dT || 0, .8) }
{ const f = grips; grips = () => { f(); mullGrips() } }
/* a push with the back of its hand: they roll a little, and no more */
function mullPaw(m, h) {
  const c = bodyMid(h), f = dirOf(m.yaw), s = m.anim.arm ? -1 : 1, d = norm([f[0] + f[2] * s * .8, .5, f[2] - f[0] * s * .8]);
  emit('bhit', {h: h.id, id: m.id, p: c, d, n: .12 + .12 * random(), q: 1}); emit('snd', {n: 'rustle', p: c, v: .7});
}

/* ---------- how it looks (the monster's rig, 11-rig; at: how far the movement is) ---------- */
const mullEnv = (a, at) => smooth(0, .4, at) * smooth(a.len || 1, (a.len || 1) - .3, at);
/* the whole body: [how far it bends down, down with the hips, turned to a side] */
function mullBody(a, at) {
  const L = a.len || 1;
  if (a.n == 'paw') { const w = smooth(0, .4, at) * smooth(L, L - .45, at); return [.34 * w, -.16 * w, (a.arm ? -1 : 1) * -.18 * w] }
  if (a.n == 'drag') { const w = mullEnv(a, at), s = smooth(.8, .45, at); return [(.2 + .45 * s) * w, -(.1 + .2 * s) * w, .22 * w * (1 - s)] }
  /* down for them, up with them, and down again (hard, or not) */
  const dn = smooth(0, .42, at) * smooth(1.5, .55, at), en = smooth(L - .85, L - .34, at) * smooth(L, L - .22, at) * (a.k == 2 ? 1 : .25), up = smooth(.6, 1.6, at) * (1 - smooth(L - .85, L - .42, at)), sh = a.k == 1 ? sin(at * 17) * smooth(1.6, 1.9, at) * smooth(L - .8, L - 1.1, at) * (.55 + .45 * sin(at * 2.6)) : 0;
  return [.7 * dn + (a.k == 2 ? .75 : .5) * en - (a.k == 2 ? .25 : .06) * up + .05 * sh, -.34 * dn - .28 * en, .2 * sh];
}
/* a hand: where it goes and which way the fingers point; null when this one is free */
Rig.prototype.mullHand = function (a, at, i, sh, t, CR, fw, lf, gy) {
  const sg = i ? -1 : 1, L = a.len || 1, k = this.k || 1, V = mullWho(a.vid), W = V && V.rig && V.rig.w;
  if (at < .4 || !this.muP) this.muP = W && W.pel ? mul(a.n == 'drag' && W[a.pt] ? W[a.pt] : a.n == 'paw' ? mix3(W.pel, W.che, .5) : W.che, 1 / k) : null;
  const P = this.muP && dist(this.muP, sh) < 3 ? this.muP : null;
  if (a.n == 'paw') {
    if (i != (a.arm ? 1 : 0)) return null; const g = P ? [P[0], P[1] + .12, P[2]] : CR([sg * .1, -.95, 1]), u = smooth(0, .4, at), q = smooth(.4, .62, at) * smooth(.95, .7, at);
    return [mix3(t, add(add(g, mul(fw, -.12 + .26 * q)), mul(lf, -sg * .16 * q)), u * smooth(L, L - .4, at)), [-sg * .3, -.6, .8]];
  }
  if (a.n == 'drag') {
    if (!i) return null; const w = mullEnv(a, at), g = add(add(sh, mul(lf, sg * .3)), mul(fw, -.42)); g[1] = gy(g[0], g[2]) + .4;
    return [mix3(t, mix3(P || g, g, smooth(.45, 1.5, at)), w), [-sg * .2, -.9, -.4]];
  }
  const lo = P ? add(P, mul(lf, sg * .17)) : CR([sg * .2, -.95, 1.05]), S = a.k == 1 ? sin(at * 17) * smooth(1.6, 1.9, at) * smooth(L - .8, L - 1.1, at) * (.55 + .45 * sin(at * 2.6)) : .02 * sin(at * 2.3);
  const hi = CR([sg * .19 + S * .07, (a.k == 2 ? this.skin ? .22 : .42 /* (the Skinwalker's arms are so long that it need not) */ : .04) + abs(S) * .04, .98 + S * .07]), en = CR([sg * (a.k == 2 ? .2 : .42), a.k == 2 ? -.68 : -.25, 1.1]);
  /* it comes up no faster than a body does; let go, the hands open, or go down with it */
  const g = mix3(mix3(lo, hi, smooth(.5, a.k == 2 ? this.skin ? 2.7 : 2.4 : 1.8, at)), en, a.k == 2 ? smooth(L - .85, L - .4, at) : smooth(L - .56, L - .3, at));
  g[1] = max(g[1], gy(g[0], g[2]) + .14);   // (never into the ground)
  return [mix3(t, g, mullEnv(a, at)), [-sg * .5, -.2, .8]];
};
const mullWho = id => G.ents && id != null ? G.ents.find(x => x.id === id) : null;
