/* ===== What is torn off you, and what the dead still have (docs/work/worn-gear.md section 2) =====
   Host-authoritative rules (no DOM, no GL). Everything that hangs on the outside of a person (15u-worn-gear shows it) can
   be ripped off by the creature: by where a blow lands and how hard it is. A light one only loosens a strap; the next one
   then takes it more easily. What is in a pocket stays. What comes off flies the way of the blow as a normal thing of
   the night (40-sim items), the same for everyone, and its torn strap stays on the body (e.gt, a few bits, synced).
   e.gt: 1 the sling, 4 and 8 the belt loops (best hand's side, the other side). e.gl: how loose each thing is (host only). */
const RIP = {
  two: 2,                      // never more than this many things in one blow
  /* how likely each place is hit by each kind of blow */
  w: {
    claw: {back: .62, belt: .34, head: .3}, backhand: {back: .7, belt: .4, head: .34}, smash: {back: .4, belt: .12, head: .85},
    ram: {back: .5, belt: .5, head: .3}, bowled: {back: .35, belt: .35, head: .2}, slam: {back: .7, belt: .5, head: .55}, crush: {back: .3, belt: .3, head: .12},
    grab: {back: .34, belt: .5, head: .08}, bite: {back: .1, belt: 0, head: 1}, thrown: {back: .55, belt: .45, head: .5},
    fell: {back: .3, belt: .16, head: .35}, water: {back: .3, belt: .22, head: .2},
  },
};
/* everything on someone that is not in a pocket: {k: its key (as 15u gearSpec), at: back|belt|head, a: angle on the belt} */
function wornList(e) {
  const L = [], p = e.pk || {}; if (e.mon) return L;
  if (e.back) L.push({k: 'back', at: 'back'});
  for (const k of ['helm', 'nvg']) if (e[k] && !e.headless) L.push({k, at: 'head'});
  for (let i = 0; i < min(2, p.med | 0); i++) L.push({k: 'med' + i, at: 'belt', a: GEAR.med[i].a});
  for (let i = 0; i < min(2, p.tq | 0); i++) L.push({k: 'tq' + i, at: 'belt', a: GEAR.tq[i].a});
  if (pouchOf(e)) L.push({k: 'am', at: 'belt', a: GEAR.ammo.a});
  return L;
}
/* what is in the ammunition pouch: more than the pockets take */
function pouchOf(e) { const p = e.pk || {}, rv = max(0, (p.rv | 0) - POCKET.rv), sg = max(0, (p.sg | 0) - POCKET.sg); return rv || sg ? {rv, sg} : null }
/* where a thing hangs, and which way is out from the body there (world) */
function wornWhere(e, g) {
  const W = e.rig && e.rig.w, f = dirOf(e.yaw), P = W && W.pel ? W : null, c = g.at == 'head' ? P && P.hea : g.at == 'back' ? P && P.che : P && P.pel, h = (e.ap && e.ap.h) || 1;
  const fw = P && P.fw ? P.fw : f, lf = [fw[2], 0, -fw[0]], b = c ? [...c] : add(e.pos, [0, (g.at == 'head' ? 1.6 : g.at == 'back' ? 1.25 : .95) * h, 0]);
  let out = g.at == 'head' ? [0, 1, 0] : mul(fw, -1);
  if (g.at == 'belt') { const a = -g.a * mainSide(e) * PI / 180; out = add(mul(fw, cos(a)), mul(lf, sin(a))) }
  return {c: b, out, p: madd(b, out, g.at == 'head' ? .14 : g.at == 'back' ? .20 : .22)};
}
/* a blow of kind how, as hard as f (about .4 a rake, 1 a full swipe, 1.4 the hardest), along dir. What it tears off */
function gearRip(e, how, f, dir) {
  if (e.mon || !(f > 0)) return []; const w = RIP.w[how], L = wornList(e); if (!w || !L.length) return []; const d = dir && len(dir) > .01 ? norm(dir) : [0, 0, 0], face = dirOf(e.yaw), gl = e.gl || (e.gl = {}), C = [];
  for (const g of L) {
    let q = w[g.at]; if (!q) continue; const o = wornWhere(e, g);
    /* from behind it goes for the back, from the side for what hangs on that side */
    if (g.at == 'back') q *= lerp(.4, 1.6, (dot(d, face) + 1) / 2); else if (g.at == 'belt' && how != 'grab') q *= .45 + 1.1 * max(0, -dot(d, o.out));
    const p = q * .62 * clamp((f - .34) / .66, 0, 1.6) + (gl[g.k] || 0) * .55 * min(1, f);
    C.push({g, o, q, p, r: random()});
  }
  C.sort((a, b) => b.p - b.r - (a.p - a.r)); const out = [];
  for (const c of C) {
    if (c.r < c.p * (out.length ? .6 : 1) && out.length < RIP.two) { const it = ripOff(e, c.g, c.o, d, f); if (it) { out.push(c.g.k); continue } }
    /* it held, but only just: it hangs looser now */
    if (c.q > .12) gl[c.g.k] = min(1, (gl[c.g.k] || 0) + .22 + .3 * c.p);
  }
  if (out.length) { e.fl = 1; e.dz = min(1.5, max(e.dz || 0, .12)) }
  return out;
}
/* one thing leaves the body */
function ripOff(e, g, o, dir, f) {
  const k = g.k, p = pkOf(e); let its = [];
  if (k == 'back') { if (!e.back) return null; its = [e.back]; e.back = null; e.gt |= 1 }
  else if (k == 'helm' || k == 'nvg') { if (!e[k]) return null; its = [e[k]]; e[k] = null }
  else if (k == 'am') {
    /* the pouch bursts: what was in it lies about in a few handfuls */
    const q = pouchOf(e); if (!q) return null; for (const [n, kk, pk] of [[q.rv, 'rounds', 'rv'], [q.sg, 'shells', 'sg']]) { if (!n) continue; p[pk] -= n; const m = n > 3 ? 2 : 1; for (let i = 0; i < m; i++) its.push({id: G.nid++, k: kk, n: i ? floor(n / m) : ceil(n / m)}) } e.gt |= 8;
  } else { const kk = k.startsWith('med') ? 'med' : 'tq'; if (!(p[kk] > 0)) return null; p[kk]--; its = [{id: G.nid++, k: kk}]; e.gt |= g.a > 0 ? 4 : 8 }
  if (e.gl) delete e.gl[k];
  /* from its place, never from the far side of a wall */
  const at = wallCut(o.c, madd(o.p, o.out, .1)) ? o.c : o.p;
  its.forEach((it, i) => {
    const s = its.length > 1 ? .55 : 1, j = () => (random() - .5) * 1.7; it.p = add([...at], [0, i * .04, 0]); it.d = k == 'back' ? norm(add([0, 1, 0], mul(o.out, .3))) : norm([j(), .4, j()]); it.lean = 0;
    it.v = add(add(mul(dir, (2.4 + 4.2 * min(1.4, f)) * s), mul(o.out, 1.1)), [j(), 1.5 + 1.9 * min(1.4, f) + random(), j()]); if (dir[1] < -.5) { it.v[0] += o.out[0] * 1.6; it.v[2] += o.out[2] * 1.6; it.v[1] = 1.6 + random() * 1.4 }
    it.w = (random() < .5 ? -1 : 1) * (5 + 9 * min(1.4, f)); it.thr = 0; it.rip = 1; launchItem(it, e.id);
  });
  refreshHold(e); emit('rip', {p: [...at], k: k == 'am' ? 'am' : its[0].k, d: v2(dir), id: e.id, n: r2(f)});
  return its;
}
/* what was torn off never ends up where nobody can get at it: deep water leaves it at its edge, and it stays inside the woods */
function ripRest(it) {
  if (!it.rip || it.fly) return; it.rip = 0; const wet = (x, z) => { const q = wQ(x, z); return q ? q.d : 0 }; let ok = wet(it.p[0], it.p[2]) < .75, r0 = hypot(it.p[0], it.p[2]);
  if (r0 > WR - 7) { const k = (WR - 7) / r0; it.p[0] *= k; it.p[2] *= k; ok = false; it.p[1] = surf(it.p[0], it.p[2], it.p[1] + 1) + .04 }
  if (wet(it.p[0], it.p[2]) >= .75) search: for (let r = 1; r < 40; r += r < 8 ? .7 : 1.6) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + r, x = it.p[0] + sin(a) * r, z = it.p[2] + cos(a) * r, d = wet(x, z); if (d < .3) { const s = surf(x, z, terrainH(x, z) + .5); if (abs(terrainH(x + .5, z) - terrainH(x - .5, z)) > .9) continue; it.p = [x, s + .04, z]; it.wf = 0; ok = false; break search } }
  if (!ok) { it.q = null; it.v = null; it.lean = 0; itemDirty(it) }
}
/* a thing with a torn strap picked up again: the strap is tied back on (40-sim takeItem) */
function ripTie(e, k) {
  if (!e.gt) return; const b = k == 'shotgun' ? 1 : k == 'med' || k == 'tq' || AMMO_FOR[k] ? (e.gt & 4 ? 4 : 8) : 0;
  if (e.gt & b) { e.gt &= ~b; emit('snd', {n: 'knot', p: e.pos, id: e.id}) }
}

/* ---------- the dead keep what they had ----------
   It lies on them (15u draws it) and can be taken: one thing at a time, the most useful first. */
function lootOf(h, e) {
  if (h.mon || h.state != 'dead') return null; const p = h.pk || {}, m = pkOf(e);
  if (h.back) return {k: h.back.k, w: 'back'};
  if (h.nvg && !h.headless) return {k: 'nvg', w: 'nvg'}; if (h.helm && !h.headless) return {k: 'helm', w: 'helm'};
  if (p.med > 0 && m.med < PK_MAX.med) return {k: 'med', w: 'med'}; if (p.tq > 0 && (m.tq | 0) < PK_MAX.tq) return {k: 'tq', w: 'tq'};
  for (const [k, w] of [['shells', 'sg'], ['rounds', 'rv']]) if (p[w] > 0 && m[w] < PK_MAX[w]) return {k, w, n: min(p[w], PK_MAX[w] - m[w])};
  return null;
}
function lootFor(e, near) {
  let b = null, bd = 1.9; for (const h of hunters()) { if (h === e || h.state != 'dead') continue; const P = h.rig && h.rig.w, c = P && P.pel ? mix3(P.pel, P.che || P.pel, .5) : h.pos, d = dist2(c, e.pos); if (d < bd && abs(c[1] - e.pos[1]) < 1.6 && near(c, 1.9) && lootOf(h, e)) { b = h; bd = d } }
  if (!b) return null; const l = lootOf(b, e);
  return {a: 'loot', h: b, l, t: .7, s: 'Hold to take the ' + (l.n ? l.n + ' ' + GUNS[AMMO_FOR[l.k]][l.n == 1 ? 'one' : 'many'] : NAMES[l.k]) + ' from the body' + (TWO[l.k] && e.lt ? ' and drop your light' : '')};
}
function lootTake(e, h) {
  const l = lootOf(h, e); if (!l) return; let it;
  if (l.w == 'back' || l.w == 'nvg' || l.w == 'helm') { it = h[l.w]; h[l.w] = null } else { const n = l.n || 1; h.pk[l.w] -= n; it = {id: G.nid++, k: l.k, ...(l.n ? {n} : {})} }
  if (l.k == 'tq') { pkOf(e).tq = (pkOf(e).tq | 0) + 1; emit('snd', {n: 'pick', p: e.pos}) } else takeItem(e, it);
  emit('snd', {n: 'cloth', p: h.pos});
}
