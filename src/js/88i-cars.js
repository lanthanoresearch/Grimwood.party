/* ===== What the creature does to the cars (owner message 197: "car doors and roof") =====
   A swipe takes a door off its hinges and it flies; both fists, a boulder or its own weight cave the roof in, and the last of the
   glass bursts out. One number per car says what is gone (carIn in 02c reads it): 1 the open door, 2 the far door, 4 the roof.
   The host decides and says so ('car'); a full state carries the list. */
const CAR_TOUGH = {1: .9, 2: 1.8, 4: 2.6}, CAR_BOX = BOXES.filter(b => !(b[0] == 'wreck' && b[1] > 1)), CAR_DRAW = new Map();
const CAR_COLS = {}; const carCol = P => { const g = carG(P); return CAR_COLS[g] || (CAR_COLS[g] = PT.car.col.filter(c => !(g & 1 && c[0] > 1)).map(c => g & 4 && c[4] == 1.4 ? c.map((x, i) => i == 4 ? 1.02 : x) : c)) };
const carsOf = () => PROPS.cars || (PROPS.cars = new Map());   /* the lists are made anew every night (as with 88g) */
function carG(o) { const c = PROPS.cars && PROPS.cars.get(o); return c ? c.g : 0 }
/* the picture of a car with this much gone, made once */
function carDrawn(g) { let M = CAR_DRAW.get(g); if (!M) CAR_DRAW.set(g, M = carMeshOf(g).build()); return M }
const propMesh = k => MS['p_' + k] || (/^car\d$/.test(k) ? carDrawn(+k[3]) : null);
/* where it stands, whichever of the two kinds it is */
const carSpot = o => o.k ? {x: o.x, y: o.y, z: o.z, q: o.q, c: o.c, s: o.s, id: 70000 + o.id} : {x: o.x, y: o.h, z: o.z, q: qY(o.yaw), c: cos(o.yaw), s: sin(o.yaw), id: 90000 + (o.i + 40) * 97 + o.j};
const carPack = () => [...carsOf()].filter(([, c]) => c.g).map(([o, c]) => [o.k ? o.id : [o.i, o.j], c.g]);
const carFind = k => Array.isArray(k) ? REGL.find(r => r.i == k[0] && r.j == k[1]) : PROPS[k];
function carUnpack(L) { for (const [k, g] of L || []) for (const b of [1, 2, 4]) if (g & b) carDo(carFind(k), b, 1, 0, 3, 1) }
/* a part of it goes */
function carDo(o, b, dx, dz, v, old) {
  if (!o) return false; smashList(); const M = carsOf(); let c = M.get(o); if (!c) M.set(o, c = {g: 0, dm: {}}); if (c.g & b) return false;
  c.g |= b; if (o.k) o.mk = 'car' + c.g; const S = carSpot(o); bakeDirty(S.x, S.z);
  if (b == 4) { if (!old) carGlass(S) } else { HEAPS.push({P: {...S, k: 'cardoor'}, W: {}, mk: () => carDoorPiece(b), car: b, o: [S.x - dx * .5, 0, S.z - dz * .5], dx, dz, v, old, t: 0, b: null, m: null}) }
  return true;
}
/* a door on its own, about its middle */
function carDoorPiece(b) {
  const m = new Mesh(), M = CAR_M ? CAR_M.m : carMesh(Q === QUAL.low); M.door(m, b == 1 ? 1.12 : 0, b == 1 ? 1 : -1); const [p] = [partBox([...Array(m.i.length / 3)].map((_, i) => [0, 1, 2].map(k => { const j = m.i[i * 3 + k] * 12; return m.v.slice(j, j + 12) })))], c = [0, 1, 2].map(a => (p.lo[a] + p.hi[a]) / 2);
  for (let i = 0; i < m.n; i++) for (let a = 0; a < 3; a++) m.v[i * 12 + a] -= c[a]; const k = {m, c, h: [0, 1, 2].map(a => max(.03, (p.hi[a] - p.lo[a]) / 2))}; k.g = m.build(); return [k];
}
/* the host: a blow on a car at a spot in its own frame; down: from above */
function carHurt(o, L, pow, dx, dz, v, down) {
  if (!G.host) return false; const M = carsOf(); let c = M.get(o); if (!c) M.set(o, c = {g: 0, dm: {}}); const [u, y, w] = L, S = carSpot(o);
  const near = down ? [4] : u > .55 && w > -.6 && w < 1.5 ? [1, 4] : u < -.55 && w > -.7 && w < 1.2 ? [2, 4] : abs(w + .3) < 1.2 ? [4] : [], b = near.find(b => !(c.g & b)); const at = [S.x, S.y + .9, S.z];
  emit('snd', {n: 'clang', p: at, v: 1}); if (!b || b == 4 && abs(w + .3) > 1.5) return false;
  c.dm[b] = (c.dm[b] || 0) + pow * (b == 4 && !down ? .45 : 1); if (c.dm[b] < CAR_TOUGH[b]) { emit('snd', {n: 'thud', p: at, v: .8}); return false }
  const l = hypot(dx, dz) || 1; dx /= l; dz /= l; if (b != 4) { const s = b == 1 ? 1 : -1, [ox, oz] = [S.x, S.z], q = o.k ? pW(o, s, 0) : toW(o, s, 0), n = [q[0] - ox, q[1] - oz]; /* torn outward, along the blow */ dx = dx * .7 + n[0] * .7; dz = dz * .7 + n[1] * .7; const k = hypot(dx, dz) || 1; dx /= k; dz /= k }
  if (!carDo(o, b, dx, dz, v)) return false; emit('car', {k: o.k ? o.id : [o.i, o.j], b, d: [r2(dx), r2(dz)], v: r2(v)}); emit('snd', {n: 'crunch', p: at, v: 1}); if (b == 4) emit('snd', {n: 'crunch', p: [S.x, S.y + 1.3, S.z], v: 1});
  /* who stood on the roof goes down with it */
  if (b == 4) for (const e of G.ents) if (!e.mon && e.state == 'ok' && abs(e.pos[1] - S.y - 1.41) < .3 && hypot(e.pos[0] - S.x, e.pos[2] - S.z) < 1.4) { const q = carsNear(e.pos).find(c => c[3] === o)[0](e.pos); if (abs(q[0]) < .7 && q[2] > -1.2 && q[2] < .5) fall(e, 'trip') }
  return true;
}
/* everything within r of a point is struck (88g smashAt); both fists come from above */
function carBlow(m, C, r, pow, dx, dz, v) {
  let n = 0; for (const [to, , , o] of carsNear(C, 5) || []) { const L = to([C[0], C[1] + .5, C[2]]), q = [clamp(L[0], -.92, .92), L[1], clamp(L[2], -2.2, 2.2)], up = pow >= 3; if (hypot(L[0] - q[0], L[2] - q[2]) > r) continue;
    /* struck from the side the creature stands on */
    const A = to(m.pos); if (abs(q[0]) < .9 && abs(A[0]) > .9 && !up) q[0] = Math.sign(A[0]) * .92; if (carHurt(o, up ? [q[0], 1.4, abs(q[2] + .3) < 1 + r * .5 ? -.3 : q[2]] : q, pow, dx, dz, v + 1, up)) n++ }
  return n;
}
/* once a step: its weight on a roof, and boulders */
function carHost() {
  for (const m of G.ents) if (m.mon && alive(m) && m.ground && !m.climb && !m.tree) for (const [to, , g, o] of carsNear(m.pos) || []) { if (g & 4) continue; const [u, y, w] = to(m.pos); if (abs(u) < .75 && w > -1.2 && w < .5 && y > 1.2 && y < 1.7) carHurt(o, [u, 1.4, w], 9, m.vel[0], m.vel[2], 3, 1) }
  for (const it of G.items) if (it.fly && it.v && it.k == 'boulder') { const s = hypot(...it.v); if (s < 5) continue; for (const [to, , g, o] of carsNear(it.p) || []) { if (it.lastC === o) continue; const L = to(it.p); if (!carIn(L[0], L[1], L[2], .5, g)) continue; it.lastC = o; carHurt(o, L, 4, it.v[0], it.v[2], min(7, s * .4), it.v[1] < -4 && L[1] > 1.1 || L[1] > 1.35 || abs(L[0]) < .55) } }
}
{ const f = fxHook; fxHook = e => { if (e.type == 'car' && !G.host) carDo(carFind(e.k), e.b, e.d[0], e.d[1], e.v); return f(e) } }

/* ---------- to be seen ---------- */
const carFar = S => { const c = G.me ? G.me.pos : [0, 0, 0]; return hypot(S.x - c[0], S.z - c[2]) > 90 };
function carGlass(S) {
  if (carFar(S)) return; for (let i = 0; i < 26; i++) { const a = random() * TAU, r = .4 + random() * .5; part({p: [S.x + sin(a) * r, S.y + .95 + random() * .3, S.z + cos(a) * r], v: [sin(a) * (1 + random() * 1.5), random() * 1.2, cos(a) * (1 + random() * 1.5)], g: .15, life: 1 + random() * 1.4, s: .16 + random() * .3, gr: .9, t: 3, c: DUST}) }
  if (MS.sp_s0) for (let i = 0; i < 22; i++) { const a = random() * TAU, s = .02 + random() * .05; bit('sp_s' + (i & 1), [S.x + sin(a) * .7, S.y + 1.05, S.z + cos(a) * .8], qY(random() * TAU), [s, .12, .02 + random() * .05], [sin(a) * (1 + random() * 3.5), .8 + random() * 2.4, cos(a) * (1 + random() * 3.5)], [random() * 20 - 10, random() * 12 - 6, random() * 20 - 10], 22) }
}
function carPuff(H) {
  const S = H.P; if (carFar(S)) return; const p = H.b[0].p; for (let i = 0; i < 12; i++) part({p: [p[0] + (random() - .5), p[1] + (random() - .5) * .8, p[2] + (random() - .5)], v: [H.dx * random() * 2, random() * .8, H.dz * random() * 2], g: .2, life: .8 + random(), s: .12 + random() * .25, gr: .9, t: 3, c: DUST});
  if (MS.sp_s0) for (let i = 0; i < 10; i++) { const s = .02 + random() * .05; bit('sp_s' + (i & 1), [...p], qY(random() * TAU), [s, .15, .03 + random() * .05], [H.dx * (1 + random() * 4) + random() - .5, 1 + random() * 2.4, H.dz * (1 + random() * 4) + random() - .5], [random() * 20 - 10, random() * 12 - 6, random() * 20 - 10], 20) }
}
