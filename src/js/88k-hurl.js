/* ===== Furniture in the creature's hands (owner message 197) =====
   It takes hold of a chair, a table, a bench, a hay bale: the thing leaves its place whole, hangs from one fist or is held up over
   its head, and is a club or a missile like a boulder is. Whatever it hits, a person, a wall or the ground, it comes apart there, in
   its own pieces, turned the way it flew. In a hand and in the air it is an item (kind 'h_' + the thing); it never lies about as one.
   The taking travels as a breaking with nothing left behind (88g smashDo, v < 0), the bursting as 'hurl'. */
/* n: what it is called; big: both arms, over the head; d, b, mt: thrown at people, clubbed with, thrown at another creature;
   v: how it leaves the hand (forward, up); r over .25 counts as wide for a hit, as in the dot's reckoning (87 aimArc); h: half its height; r: how near it comes to things; hold: how it is turned in the hand
   (about its own length, then across), g: the spot in its own frame that lies in the hand */
const HURLS = {
  chair:    {n: 'chair', d: 34, b: 30, mt: 12, v: [25, 2.6], h: .48, r: .22, turn: [0, 0], g: [0, .9, -.24]},
  rocker:   {n: 'rocking chair', d: 38, b: 34, mt: 14, v: [23, 2.8], h: .5, r: .24, turn: [0, 0], g: [0, .92, -.27]},
  bucket:   {n: 'bucket', d: 14, b: 14, mt: 5, v: [28, 2.2], h: .16, r: .14, turn: [0, 0], g: [0, .34, 0]},
  crate:    {n: 'crate', big: 1, d: 40, b: 36, mt: 18, v: [22, 3], h: .17, r: .26, turn: [0, 0], g: [0, -.06, 0]},
  table:    {n: 'table', big: 1, d: 56, b: 52, mt: 28, v: [18, 3.6], h: .4, r: .34, turn: [PI, PI / 2], g: [0, .86, 0]},
  picnic:   {n: 'picnic table', big: 1, d: 60, b: 56, mt: 32, v: [17, 3.8], h: .4, r: .4, turn: [PI, 0], g: [0, .84, 0]},
  bench:    {n: 'bench', big: 1, d: 50, b: 48, mt: 24, v: [19, 3.4], h: .45, r: .28, turn: [PI, 0], g: [0, .53, 0]},
  shelf:    {n: 'shelf', big: 1, d: 48, b: 44, mt: 24, v: [18, 3.4], h: 1.03, r: .3, turn: [PI / 2, 0], g: [-.74, 1.03, 0]},
  cupboard: {n: 'cupboard', big: 1, d: 58, b: 54, mt: 32, v: [17, 3.8], h: .6, r: .4, turn: [0, 0], g: [0, -.06, 0]},
  hay:      {n: 'hay bale', big: 1, d: 24, b: 20, mt: 10, v: [17, 3.8], h: .62, r: .5, turn: [0, 0], g: [0, -.05, 0]},
};
const hurlOf = k => typeof k == 'string' && k.startsWith('h_') ? HURLS[k.slice(2)] : null;
for (const k in HURLS) { const H = HURLS[k], i = 'h_' + k; NAMES[i] = H.n; THROWD[i] = H.d; MON_THROW[i] = H.mt; ROD[i] = [min(.5, H.h), H.r, 0]; BASHD[i] = H.b; WFX_M[i] = H.big ? 2 : 1 }
/* what takes both its arms; how much it slows it; how it leaves the hand */
function bigCarry(k) { const H = hurlOf(k); return H ? !!H.big : k == 'boulder' }
function carrySlow(k) { return k == 'boulder' ? .5 : bigCarry(k) ? .62 : .82 }
function thrownV(k) { const H = hurlOf(k); return H ? H.v : k == 'boulder' ? [20, 3.5] : [29, 2] }
/* how it is turned in the hands of a creature that faces yaw, and the line up through it */
function hurlTurn(k, yaw) { const t = hurlOf(k).turn; return qMul(qY(yaw), qMul([0, 0, sin(t[0] / 2), cos(t[0] / 2)], qY(t[1]))) }
/* how a thrown thing lies along its way: the axis it is a rod about, and its spin */
function throwAxis(k, look) { return hurlOf(k) ? qTurn(hurlTurn(k, look), [0, 1, 0]) : [sin(look + 1.4), .2, cos(look + 1.4)] }
function throwSpin(k) { const H = hurlOf(k); return H ? H.big ? 3.4 : 6 : 8 }
/* the one turn that carries direction a onto b */
function qSwing(a, b) { const c = cross(a, b), w = 1 + dot(a, b); if (w < 1e-4) { const o = norm(cross(a, abs(a[0]) < .8 ? [1, 0, 0] : [0, 0, 1])); return [...o, 0] } const l = hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l] }
/* a thing in the air: how it is turned now, and where its own foot is */
function hurlPose(it) { const H = hurlOf(it.k), q0 = it.hq || hurlTurn(it.k, it.yaw || 0), q = qMul(qSwing(qTurn(q0, [0, 1, 0]), itAxis(it)), q0), o = qTurn(q, [0, H.h, 0]); return {q, p: sub(it.p, o)} }
/* in the hands: its spot g at the fist, or between the fists */
function hurlHeld(e, W) { const H = hurlOf(e.tool.k), q = H.big ? hurlTurn(e.tool.k, atan2(W.fw[0], W.fw[2])) : hurlTurn(e.tool.k, atan2(W.fw[0], W.fw[2]) + .5), at = H.big ? mix3(W.haL, W.haR, .5) : W.haR; return {q, p: sub(at, qTurn(q, H.g))} }

/* ---------- taking hold ---------- */
/* the nearest thing it can lift, on its side of any wall; a player's creature: only one it looks at */
function hurlNear(m) {
  let b = null, bs = 1e9; if (!PROPS.length) return null; const eye = add(m.pos, [0, 1.6, 0]);
  for (const P of propsAt(m.pos[0], m.pos[2])) {
    if (!HURLS[P.k] || !BREAKS[P.k] || smashList().has(P.id)) continue; const g = smashGap(P, m.pos[0], m.pos[1] + .5, m.pos[2], .8); if (g > 1.7) continue;
    const c = [P.x, P.y + HURLS[P.k].h, P.z], l = m.ai ? 0 : lookOff(m, c); if (l > .75 || wallCut(eye, [P.x, P.y + 1, P.z])) continue;
    const s = g * .3 + l * 5 - (m.ai ? HURLS[P.k].d * .02 : 0); if (s < bs) { bs = s; b = {P, l} }
  }
  return b;
}
{ const f = monInteract; monInteract = m => {
  const x = f(m); if (m.state != 'ok' || m.tool || !m.ground && !m.ai || !jOk(m, 'take')) return x; if (x && x.a == 'mrock' && m.ai && max(...x.r.k) > .45) return x;
  const h = hurlNear(m); if (!h) return x;
  /* something else within reach: the one it looks at more */
  if (x) { const p = x.it ? x.it.p : [x.r.x, x.r.y, x.r.z]; if (m.ai ? x.it && THROWD[x.it.k] > 30 : lookOff(m, p) < h.l) return x }
  return {a: 'mhurl', P: h.P, t: 0, s: 'Pick up ' + HURLS[h.P.k].n};
} }
/* the computer's creature looks for one: nearer than R, not right beside whoever it is after */
function hurlSeek(m, tp, R) {
  let b = null, bd = R; const seen = new Set(), n = ceil(R / 8);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const P of propsAt(m.pos[0] + i * 8, m.pos[2] + j * 8)) { if (seen.has(P)) continue; seen.add(P); if (!HURLS[P.k] || HURLS[P.k].d < 24 || abs(P.y - m.pos[1]) > 3) continue; const q = hypot(P.x - m.pos[0], P.z - m.pos[2]); if (q < bd && hypot(P.x - tp[0], P.z - tp[2]) > 5) { bd = q; b = P } }
  return b;
}
/* the host: out of its place and into the hands (40-sim, where it picks things up) */
function hurlTake(m, P) {
  if (!smashDo(P, 0, 0, -1)) return null; emit('brk', {i: P.id, d: [0, 0], v: -1}); smashSpill(P, sin(m.yaw), cos(m.yaw), m);
  emit('snd', {n: BREAKS[P.k][1] == 'h' ? 'rustle' : 'thud', p: [P.x, P.y + .4, P.z], v: .6});
  return {id: G.nid++, k: 'h_' + P.k};
}

/* ---------- coming apart ---------- */
/* a heap that was no part of the world's own things: [kind, where its foot was, how it was turned, which way, how hard] */
function hurlHeap(o, old) {
  smashList(); (PROPS.hurled || (PROPS.hurled = [])).push(o); const [k, p, q, d, v, i] = o;
  HEAPS.push({P: {k, id: 90000 + i, x: p[0], y: p[1], z: p[2], yaw: 0, s: 0, c: 1, q}, Q: q, dx: d[0], dz: d[1], v, old, t: 0, b: null, m: null});
}
const hurlPack = () => (smashList(), PROPS.hurled || []);
function hurlUnpack(L) { for (const o of L || []) hurlHeap(o, 1) }
function hurlBurst(it, vel) {
  if (!G.host) return; const k = it.k.slice(2), P = hurlPose(it), l = hypot(vel[0], vel[2]) || 1, m = BREAKS[k][1];
  const o = [k, v3r(P.p), v3r(P.q), [r2(vel[0] / l), r2(vel[2] / l)], r2(clamp(hypot(...vel) * .32, 1, 6)), it.id];
  G.items = G.items.filter(x => x !== it); it.fly = 0; it.gone = 1; G.dirty.set(it.id, null); hurlHeap(o); emit('hurl', {o});
  emit('snd', {n: m == 'h' ? 'rustle' : 'crackb', p: it.p, v: 1}); if (m != 'h' && HURLS[k].big) emit('snd', {n: 'crunch', p: it.p, v: .8});
}
{ const f = fxHook; fxHook = e => { if (e.type == 'hurl' && !G.host) { G.items = G.items.filter(x => x.id != e.o[5]); hurlHeap(e.o) } return f(e) } }
/* it flies like any other thing; the first thing it meets is the last */
{ const f = bodyStep; bodyStep = (it, dt, hit) => {
  if (!hurlOf(it.k)) return f(it, dt, hit); const thr = it.thr, v = [...(it.v || [0, 0, 0])], r = f(it, dt, hit); if (!G.host || it.gone) return r;
  if (!it.fly || thr && !it.thr || it.q && it.q.bn > 0 || it.p[1] - surf(it.p[0], it.p[2], it.p[1] + .3) < ROD[it.k][1] + .06) { hurlBurst(it, v); return false } return r;
} }
/* swung into something that does not give: it bursts in its hands */
{ const f = bashHit; bashHit = m => {
  const it = m.tool, H = it && hurlOf(it.k); if (!H) return f(m); const n = m.ate; m.hbN = 0; f(m); if (m.tool !== it || !(m.hbN || m.ate !== n || m.ate === G.t)) return;
  const d = dirOf(m.yaw); m.tool = null; it.p = add(madd(m.pos, d, 1.9), [0, 1.2, 0]); it.hq = v3r(hurlTurn(it.k, m.yaw)); it.d = qTurn(it.hq, [0, 1, 0]); hurlBurst(it, mul(d, 11));
} }
