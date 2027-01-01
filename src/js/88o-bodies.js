/* ===== A body can be struck like anybody else =====
   Nothing tells whoever strikes that somebody is dead (owner message 226): the creature's claws, feet and hands, and
   people's blades, clubs, shots, land on a body as they do on the living. It is pushed about, it bleeds, and what is
   struck often enough comes off. Nobody gains anything by it. AI people leave the dead alone; an AI monster cannot tell (50d-over-the-dead).
   Host: bodyStruck. Every page: the event 'bhit' (blood, and the push on that page's own rag body). */
const BODY = {limb: 55, head: 130, r: .62};
/* a body that lies somewhere it can be reached: from the very moment they die, or the dot would let go of them for half a second and
   say so (owner message 429) */
const bodyThere = h => !h.mon && h.state == 'dead' && !h.out && !h.left && !(h.under > .6) && !farDown(h.pos);
/* may this one strike that one: the living always, a body only by somebody's own hand, or by an AI
   monster that has not had enough of it (50d) */
const canStrike = (by, h) => alive(h) || (!by.ai || by.human || by.ai.mu && by.ai.mu.h === h) && bodyThere(h);
/* the middle of where a body really lies (the rag body's, not where the person last stood) */
function bodyMid(h) { const P = h.rig && h.rig.w; return P && P.pel ? mix3(P.pel, P.che || P.pel, .5) : add(h.pos, [0, .2, 0]) }
/* the part of a body nearest a point: 'head', 'torso' or a limb that is still on, and how far off it is */
function bodyPart(h, q) {
  const P = h.rig && h.rig.w; let part = 'torso', bd = 9; if (!P || !P.hea) return [part, dist(h.pos, q)];
  for (const [n, a, b] of PARTS) {
    if (typeof n == 'number' ? !h.limb[n] : n == 'head' && h.headless) continue;
    for (let i = 0; i <= 3; i++) { const d = dist(mix3(P[a], P[b], i / 3), q); if (d < bd) { bd = d; part = n } }
  }
  return [part, bd];
}
/* where a foot comes down on a body: any part still on it, those near its feet and under the dot sooner */
function bodyAim(m, h) {
  const P = h.rig.w, q = madd(m.pos, dirOf(aimYaw(m)), 1); let b = null, bs = 9;
  for (const [n, A, B] of PARTS) { if (typeof n == 'number' && !h.limb[n] || n == 'head' && h.headless) continue; const p = mix3(P[A], P[B], n == 'head' ? 1 : .6), s = dist2(p, q) + random() * .8; if (s < bs) { bs = s; b = {p, n} } }
  return b || {p: bodyMid(h)};
}
/* a blow lands on a body: at a point, some way, as hard as it would have hurt */
function bodyStruck(by, h, dmg, dir, at, cut = 1, b = cut < 1 ? .3 : 1) {
  const [part] = bodyPart(h, at), M = h.maul || (h.maul = {});
  emit('bhit', {h: h.id, id: by.id, p: at, d: dir, n: min(1.6, dmg / 30), b}); emit('snd', {n: dmg > 34 && cut ? 'crunch' : 'thud', p: at, v: 1});
  const own = by.mon && by.ai && !by.human;
  M[part] = (M[part] || 0) + dmg * cut * (own ? MULL.tear : 1);
  if (part == 'torso' || own && part == 'head') return;
  if (part == 'head') { if (M.head > BODY.head && !h.headless) { h.headless = 1; emit('gib', {id: h.id, part: 'head', p: [...at], d: add(mul(dir, 2), [0, 1.5, 0])}); emit('snd', {n: 'rip', p: at}) } return }
  if (M[part] > BODY.limb && h.limb[part]) { h.limb = h.limb.map((v, i) => i == part ? 0 : v); h.cut[part] = 1; emit('gib', {id: h.id, part, p: [...at], d: add(mul(dir, 2.2), [0, 1.8, 0])}); emit('snd', {n: 'rip', p: at}); emit('blood', {p: at, r: .5}) }
}
/* the creature's hands on a body: what is nearest is wrenched, hard; twice and it comes off */
function bodyWrench(m, h) {
  const P = h.rig && h.rig.w, f = dirOf(m.yaw), q = add(m.pos, [f[0] * 1.2, .2, f[2] * 1.2]); let at = bodyMid(h), bd = 9;
  if (P && P.hea) for (const [n, a, b] of PARTS) { if (n == 'torso' || typeof n == 'number' && !h.limb[n] || n == 'head' && h.headless) continue; const p = mix3(P[a], P[b], .7), d = dist2(p, q); if (d < bd) { bd = d; at = p } }
  m.ate = G.t; bodyStruck(m, h, 34, norm([-f[0] * .5, .9, -f[2] * .5]), [...at], 1); emit('snd', {n: 'growl', p: m.pos, id: m.id, v: .7});
}
/* every page: the blow goes into the body lying there. It wakes, is shoved where it was struck, and comes to rest again */
function bodyPush(ev) {
  if (!ev.q) bloodFx(ev.p, (.35 + .4 * ev.n) * (ev.b ?? 1), ev.d);   // (q: only pushed at, 50d)
  const h = G.ents.find(x => x.id == ev.h), R = h && h.rig && h.rig.rag, m = G.me;
  if (m && m.id == ev.id) { FX.shake = max(FX.shake, .18 * ev.n); rumble(min(1, .3 + .3 * ev.n), 120) }
  if (!R || !R.p || !R.o || R.lost || h.kept) return;
  const k = h.rig.k || 1, q = mul(ev.p, 1 / k), v = (1.1 + 1.7 * ev.n) / 90 / k;
  /* (it still lies there while it gives under the blow: a monster walking over it struck it with its foot, the body stopped being
     something to stand on for two steps, and the monster dropped through it and was up again: 88p bodyLies) */
  if (R.sleep || R.hit > .3) R.under = G.t + .5;
  h.frozen = 0; h.stir = G.t + 5; R.sleep = 0; R.calm = 0; R.still = 0; R.hit = min(R.hit || 0, .25); R.dT = min(R.dT || 0, .8);
  /* (on its way through the air, thrown or driven down: the blow comes on top of the speed it has) */
  if (R.fly) { for (const n in R.p) { const w = exp(-dist(R.p[n], q) * k / BODY.r); for (let i = 0; i < 3; i++) R.o[n][i] -= ev.d[i] * v * w } return }
  for (const n in R.p) { const w = exp(-dist(R.p[n], q) * k / BODY.r); R.o[n][0] = R.p[n][0] - ev.d[0] * v * w; R.o[n][1] = R.p[n][1] - max(.25, ev.d[1]) * v * w; R.o[n][2] = R.p[n][2] - ev.d[2] * v * w }
}
{ const f = fxHook; fxHook = e => e.type == 'bhit' ? bodyPush(e) : f(e) }
/* a person's blow with nobody living in reach of it: the body at their feet, the one nearest the dot */
function bodyPick(e, W) {
  if (e.ai && !e.human) return null;
  const f = dirOf(aimYaw(e)), R = W.r * reachOf(e); let b = null, bs = 1e9;
  for (const h of hunters()) {
    if (h === e || !bodyThere(h)) continue; const c = bodyMid(h), v = sub(c, e.pos), r = hypot(v[0], v[2]); if (r > R || abs(v[1]) > 1.6) continue;
    const cs = r > .5 ? (v[0] * f[0] + v[2] * f[2]) / r : 1; if (cs < .7 || wallCut(add(e.pos, [0, 1.2, 0]), add(c, [0, .1, 0])) || sideCut(add(e.pos, [0, 1.2, 0]), add(c, [0, .1, 0]))) continue; const s = (1 - cs) * 4 + r; if (s < bs) { bs = s; b = h }
  }
  return b;
}
{ const f = melee; melee = e => {
  const t = e.tool, k = t ? t.k : e.lt ? e.lt.k : 'none', W0 = WPN[k], W = e.anim.jab ? {...W0, d: W0.d * .3, r: W0.r * .7} : W0;
  if (!meleePick(e, W)) { const h = bodyPick(e, W); if (h) { const d = dirOf(aimYaw(e)), c = bodyMid(h), P = h.rig && h.rig.w; let at = c;
    /* where along the body it comes down: the part nearest whoever strikes */
    if (P && P.hea) { let bd = 9; const a = madd(e.pos, d, min(W.r, dist2(c, e.pos) + .1)); for (const [n, A, B] of PARTS) { if (typeof n == 'number' && !h.limb[n]) continue; const p = mix3(P[A], P[B], .6), q = dist2(p, a); if (q < bd) { bd = q; at = p } } }
    bodyStruck(e, h, W.d * strOf(e), norm([d[0], -.4, d[2]]), [...at], EDGED[k] ? 1 : .35); return } }
  return f(e) } }
/* a shot that meets a body on its way */
{ const f = shotPerson; shotPerson = (h, part, d, by, close) => { if (!alive(h)) { const P = h.rig.w, c = part == 'head' ? P.hea : bodyMid(h); bodyStruck(by, h, d * .6, norm(sub(c, by.pos)), [...c], 1); return } return f(h, part, d, by, close) } }
