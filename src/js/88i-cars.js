/* ===== What the creature does to cars, pickups and tractors (owner message 197: "car doors and roof") =====
   A swipe takes a door off its hinges and it flies; both fists, a boulder or its own weight cave the roof in, and the last of the
   glass bursts out. One number per car says what is gone (carIn in 02c reads it): 1 the open door, 2 the far door, 4 the roof.
   The pickup and the tractor (models: 22e) come apart where their model does: VEH says which box holds which part.
   The host decides and says so ('car'); a full state carries the list. */
const CAR_TOUGH = {1: .9, 2: 1.8, 4: 2.6}, CAR_BOX = BOXES.filter(b => !(b[0] == 'wreck' && b[1] > 1)), CAR_DRAW = new Map();
/* t: how much it takes, from, to: the box its parts lie in; col: what it stops things with, by its place in PT.col (a number: that is how high it is now, 0: gone) */
const VEH = {
  pickup: {parts: {1: {t: 1.2, from: [-.7, .45, -2.7], to: [.7, 1.2, -2.225], col: {11: 0}}, 2: {t: 1.6, from: [-1, .38, 1.7], to: [1, .62, 2.3], col: {12: 0}}, 8: {t: 1.8, from: [-1, .45, .5], to: [-.38, 1.2, 2.1], col: {3: .73}}, 16: {t: 1.8, from: [.38, .45, .5], to: [1, 1.2, 2.1], col: {2: .73}}, 4: {t: 3, col: {0: 1.33}}},
    roof: {y: 1.70, w: 0, hw: .64, hu: .8}, crush: {y0: 1.24, h: .46, top: 1.31, w: .82, z0: -.68, z1: .68, zc: 0, li: 1.665, lk: .5}},
  tractor: {parts: {1: {t: .9, from: [.05, .82, .5], to: [.27, 2.2, .72], col: {}}, 2: {t: 2, from: [-.85, .84, -1.68], to: [-.42, 1.62, 0], col: {}}, 8: {t: 2, from: [.38, .84, -1.68], to: [.8, 1.68, 0], col: {}}}}
};
const CARROOF = {y: 1.41, w: -.35, hw: .85, hu: .75};
const CAR_COLS = {}; function carCol(P) {
  const T = PT[P.k]; if (!P.mk || P.k == 'silo' || !VEH[P.k] && P.k != 'car') return T.col; const g = carG(P), k = P.k + g; if (CAR_COLS[k]) return CAR_COLS[k]; const at = (c, y) => c.map((x, i) => i == 4 ? y : x);
  if (P.k == 'car') return CAR_COLS[k] = T.col.filter(c => !(g & 1 && c[0] > 1)).map(c => g & 4 && c[4] == 1.4 ? at(c, 1.02) : c);
  const L = [...T.col]; for (const b in VEH[P.k].parts) if (g & b) { const C = VEH[P.k].parts[b].col; for (const i in C) L[i] = C[i] ? at(L[i], C[i]) : null } return CAR_COLS[k] = L.filter(Boolean);
}
/* a model taken apart, once: which of its parts goes with which bit (vehNew: a better model has arrived) */
const VEH_P = new Map();
function vehNew(k) { if (!VEH[k]) return; VEH_P.delete(k); for (const q of [...CAR_DRAW.keys()]) if (String(q).startsWith(k)) { meshFree(CAR_DRAW.get(q)); CAR_DRAW.delete(q) } }
function vehParts(k) {
  let D = VEH_P.get(k); if (D) return D; const M = GEARC.get(k) || PT[k].mesh(), by = {}, V = VEH[k].parts, P = meshParts(M, 1), gone = new Uint8Array(P.length); for (const b in V) by[b] = [];
  P.forEach((p, i) => { for (const b in V) if (V[b].from && [0, 1, 2].every(a => p.lo[a] >= V[b].from[a] - .012 && p.hi[a] <= V[b].to[a] + .012)) { by[b].push(p); gone[i] = +b; return } if (V[4] && p.T.length <= 12 && p.lo[1] > 1.23) gone[i] = 4 });   /* (panes of glass) */
  VEH_P.set(k, D = {M, P, gone, by}); return D;
}
function vehMeshOf(k, g) {
  if (k == 'silo') return siloMesh(g);
  const D = vehParts(k), C = VEH[k].crush, o = new Mesh(), at = new Map(), F = g & 4 && C ? new Set() : null;
  D.P.forEach((p, i) => { if (g & D.gone[i]) return; for (const j of p.ix) { let n = at.get(j); if (n == null) { const v = D.M.v.slice(j * 12, j * 12 + 12); if (F && carCrush(v, C)) F.add(o.n); n = o.vt([v[0], v[1], v[2]], [v[3], v[4], v[5]], v[6], v[7], v[8], v[9], v[10], v[11]); at.set(j, n) } o.i.push(n) } });
  if (F) relight(o, F); return o;
}
const carsOf = () => PROPS.cars || (PROPS.cars = new Map());   /* the lists are made anew every night (as with 88g) */
function carG(o) { const c = PROPS.cars && PROPS.cars.get(o); return c ? c.g : 0 }
/* the picture of a car with this much gone, made once */
function carDrawn(g, k = '') { let M = CAR_DRAW.get(k + g); if (!M) CAR_DRAW.set(k + g, M = (k ? vehMeshOf(k, g) : carMeshOf(g)).build()); return M }
const propMesh = k => { if (PT[k.replace('~', '')]?.crag) return cragDraw(k); const i = k.indexOf('#'); if (i < 0) return MS['p_' + k]; const t = k.slice(0, i); if (t[0] == 'f') return MS['p_' + k] || (MS['p_' + k] = fenceMesh(t == 'fenceB', +k.slice(i + 1) / 10).build());   /* a fence on a slope */ return carDrawn(+k.slice(i + 1), t == 'car' ? '' : t) };
/* where it stands, whichever of the two kinds it is */
const carSpot = o => o.k ? {x: o.x, y: o.y, z: o.z, q: o.q, c: o.c, s: o.s, id: 70000 + o.id} : {x: o.x, y: o.h, z: o.z, q: qY(o.yaw), c: cos(o.yaw), s: sin(o.yaw), id: 90000 + (o.i + 40) * 97 + o.j};
const carPack = () => [...carsOf()].filter(([, c]) => c.g).map(([o, c]) => [o.k ? o.id : [o.i, o.j], c.g]);
const carFind = k => Array.isArray(k) ? REGL.find(r => r.i == k[0] && r.j == k[1]) : PROPS[k];
function carUnpack(L) { for (const [k, g] of L || []) for (const b of [1, 2, 4, 8, 16]) if (g & b) carDo(carFind(k), b, 1, 0, 3, 1) }
/* a part of it goes */
function carDo(o, b, dx, dz, v, old) {
  if (!o) return false; smashList(); const M = carsOf(); let c = M.get(o); if (!c) M.set(o, c = {g: 0, dm: {}}); if (c.g & b) return false;
  c.g |= b; if (o.k) o.mk = o.k + '#' + c.g; const S = carSpot(o); bakeDirty(S.x, S.z);
  if (b == 4 && o.k != 'silo') { if (!old) carGlass(S, o) } else { HEAPS.push({P: {...S, k: 'cardoor'}, W: {}, mk: () => o.k == 'silo' ? siloPieces(b) : VEH[o.k] ? vehPiece(o.k, b) : carDoorPiece(b), car: b, o: [S.x - dx * .5, 0, S.z - dz * .5], dx, dz, v, old, t: 0, b: null, m: null}) }
  return true;
}
/* a part of a model on its own; seen from behind as well, sheet metal has two sides */
function vehPiece(k, b) {
  const T = vehParts(k).by[b].flatMap(p => p.T); if (!T.length) return null; const p = partBox(T), c = [0, 1, 2].map(a => (p.lo[a] + p.hi[a]) / 2), m = new Mesh(); for (const t of T) m.i.push(...t.map(v => m.vt(sub(v, c), [v[3], v[4], v[5]], v[6], v[7], v[8], v[9], v[10], v[11])));
  const q = {m, c, h: [0, 1, 2].map(a => max(.03, (p.hi[a] - p.lo[a]) / 2))}; q.g = m.build(); return [q];
}
/* a stretch of a silo's stairs in its treads and irons */
function siloPieces(b) { if (b == 4) return siloRoofPieces(); const L = snapParts(meshParts(siloStretch(SILOB.indexOf(b))), rng(b * 7), 3, {top: 14, cap: 29}); for (const p of L) p.g = p.m.build(); return L }
/* a blow at the stairs from the ground: the stretch before it comes down, both fists take the next as well */
function siloBlow(m, P, C, r, pow, dx, dz, v) {
  const [u, w] = pL(P, C[0], C[2]), q = hypot(u, w); if (!G.host || q > SILO.R + r || q < SILO.r - 1 || m.pos[1] - P.y > 1.6) return 0; let a = siloA(u, w); if (a > PI * 1.5) a -= TAU;
  const M = carsOf(); let c = M.get(P); if (!c) M.set(P, c = {g: 0, dm: {}}); const L = [0, 1, 2, 3].filter(i => !(c.g & SILOB[i])).map(i => [abs(a - (i + .5) * SILOD) * 3, i]).filter(x => x[0] < 1.3 + r * .4).sort((a, b) => a[0] - b[0]).slice(0, pow >= 3 ? 2 : 1); let n = 0; const at = [C[0], P.y + 1, C[2]];
  for (const [, i] of L) { const b = SILOB[i]; c.dm[b] = (c.dm[b] || 0) + pow; emit('snd', {n: 'crackb', p: at, v: .9}); if (c.dm[b] < 2.8) continue; const l = hypot(dx, dz) || 1, s = [sin((i + .5) * SILOD), cos((i + .5) * SILOD)], o = pW(P, ...s), ex = dx / l * .5 + (o[0] - P.x) * .6, ez = dz / l * .5 + (o[1] - P.z) * .6, k = hypot(ex, ez) || 1; if (!carDo(P, b, ex / k, ez / k, v * .6)) continue; n++; emit('car', {k: P.id, b, d: [r2(ex / k), r2(ez / k)], v: r2(v * .6)}); emit('snd', {n: 'crunch', p: at, v: 1}); emit('snd', {n: 'clang', p: at, v: .8}) }
  return n;
}
/* a door on its own, about its middle */
function carDoorPiece(b) {
  const m = new Mesh(), M = CAR_M ? CAR_M.m : carMesh(Q === QUAL.low); M.door(m, b == 1 ? 1.12 : 0, b == 1 ? 1 : -1); const [p] = [partBox([...Array(m.i.length / 3)].map((_, i) => [0, 1, 2].map(k => { const j = m.i[i * 3 + k] * 12; return m.v.slice(j, j + 12) })))], c = [0, 1, 2].map(a => (p.lo[a] + p.hi[a]) / 2);
  for (let i = 0; i < m.n; i++) for (let a = 0; a < 3; a++) m.v[i * 12 + a] -= c[a]; const k = {m, c, h: [0, 1, 2].map(a => max(.03, (p.hi[a] - p.lo[a]) / 2))}; k.g = m.build(); return [k];
}
/* the host: a blow on a car at a spot in its own frame; down: from above */
function carHurt(o, L, pow, dx, dz, v, down) {
  if (!G.host) return false; const M = carsOf(); let c = M.get(o); if (!c) M.set(o, c = {g: 0, dm: {}}); const [u, y, w] = L, S = carSpot(o), V = VEH[o.k], tough = b => V ? V.parts[b].t : CAR_TOUGH[b];
  const far_ = b => { const p = V.parts[b]; return hypot(...[0, 2].map(a => max(0, p.from[a] - L[a], L[a] - p.to[a]))) }, R = V && V.roof;
  const near = V ? [...(R && down && abs(w - R.w) < R.hw + .5 ? [4] : []), ...Object.keys(V.parts).map(Number).filter(b => b != 4 && far_(b) < .75).sort((a, b) => far_(a) - far_(b)), ...(R && abs(w) < .9 ? [4] : [])] : down ? [4] : u > .55 && w > -.6 && w < 1.5 ? [1, 4] : u < -.55 && w > -.7 && w < 1.2 ? [2, 4] : abs(w + .3) < 1.2 ? [4] : [], b = near.find(b => !(c.g & b)); const at = [S.x, S.y + .9, S.z];
  emit('snd', {n: 'clang', p: at, v: 1}); if (!b || b == 4 && !V && abs(w + .3) > 1.5) return false;
  c.dm[b] = (c.dm[b] || 0) + pow * (b == 4 && !down ? .45 : 1); if (c.dm[b] < tough(b)) { emit('snd', {n: 'thud', p: at, v: .8}); return false }
  const l = hypot(dx, dz) || 1; dx /= l; dz /= l; if (b != 4) { const p = V && V.parts[b], s = p ? (p.from[0] + p.to[0]) / 2 : b == 1 ? 1 : -1, sz = p ? (p.from[2] + p.to[2]) / 2 : 0, sl = hypot(s, sz) || 1, [ox, oz] = [S.x, S.z], q = o.k ? pW(o, s / sl, sz / sl) : toW(o, s, 0), n = [q[0] - ox, q[1] - oz]; /* torn outward, along the blow */ dx = dx * .7 + n[0] * .7; dz = dz * .7 + n[1] * .7; const k = hypot(dx, dz) || 1; dx /= k; dz /= k }
  if (!carDo(o, b, dx, dz, v)) return false; emit('car', {k: o.k ? o.id : [o.i, o.j], b, d: [r2(dx), r2(dz)], v: r2(v)}); emit('snd', {n: 'crunch', p: at, v: 1}); if (b == 4) emit('snd', {n: 'crunch', p: [S.x, S.y + 1.3, S.z], v: 1});
  /* who stood on the roof goes down with it */
  if (b == 4) for (const e of G.ents) if (!e.mon && e.state == 'ok' && abs(e.pos[1] - S.y - (R || CARROOF).y) < .3 && hypot(e.pos[0] - S.x, e.pos[2] - S.z) < 1.4) { const Q = R || CARROOF, q = vehNear(e.pos).find(c => c[3] === o); if (!q) continue; const l = q[0](e.pos); if (abs(l[0]) < Q.hu && abs(l[2] - Q.w) < Q.hw) fall(e, 'trip') }
  return true;
}
/* cars and the other two near a spot, like carsNear */
function vehNear(p, R) { const L = [...(carsNear(p, R) || [])]; for (const P of propsAt(p[0], p[2])) if (VEH[P.k]) L.push([q => { const [u, w] = pL(P, q[0], q[2]); return [u, q[1] - P.y, w] }, null, carG(P), P]); return L }
/* everything within r of a point is struck (88g smashAt); both fists come from above */
function carBlow(m, C, r, pow, dx, dz, v) {
  let n = 0; const seen = new Set(); for (const P of new Set([...propsAt(C[0], C[2]), ...propsAt(m.pos[0], m.pos[2])])) if (P.k == 'silo') n += siloBlow(m, P, C, r, pow, dx, dz, v); for (const [to, , , o] of [...vehNear(C, 5), ...vehNear(m.pos, 5)]) { if (seen.has(o)) continue; seen.add(o); const L = to([C[0], C[1] + .5, C[2]]), q = [clamp(L[0], -.92, .92), L[1], clamp(L[2], -2.2, 2.2)], up = pow >= 3; if (hypot(L[0] - q[0], L[2] - q[2]) > r) continue;
    /* struck from the side the creature stands on */
    const A = to(m.pos); if (abs(q[0]) < .9 && abs(A[0]) > .9 && !up) q[0] = Math.sign(A[0]) * .92; if (carHurt(o, up ? [q[0], 1.4, abs(q[2] + .3) < 1 + r * .5 ? -.3 : q[2]] : q, pow, dx, dz, v + 1, up)) n++ }
  return n;
}
/* once a step: its weight on a roof, and boulders */
function carHost() {
  for (const m of G.ents) if (m.mon && monShown(m) && alive(m) && m.ground && m.state != 'tree') for (const [to, , g, o] of vehNear(m.pos)) { const Q = VEH[o.k] ? VEH[o.k].roof : CARROOF; if (g & 4 || !Q) continue; const [u, y, w] = to(m.pos); if (abs(u) < Q.hu && abs(w - Q.w) < Q.hw && y > Q.y - .2 && y < Q.y + .3) carHurt(o, [u, 1.4, w], 9, m.vel[0], m.vel[2], 3, 1) }
  for (const it of G.items) if (it.fly && it.v && it.k == 'boulder') { const s = hypot(...it.v); if (s < 5) continue; for (const [to, , g, o] of vehNear(it.p)) { if (it.lastC === o) continue; const L = to(it.p); if (VEH[o.k] ? !carCol(o).some(c => abs(L[0] - c[0]) < c[2] + .5 && abs(L[2] - c[1]) < c[3] + .5 && L[1] < c[4] + .5) : !carIn(L[0], L[1], L[2], .5, g)) continue; it.lastC = o; carHurt(o, L, 4, it.v[0], it.v[2], min(7, s * .4), it.v[1] < -4 && L[1] > 1.1 || L[1] > (VEH[o.k] ? 1.6 : 1.35) || !VEH[o.k] && abs(L[0]) < .55) } }
}
{ const f = fxHook; fxHook = e => { if (e.type == 'car' && !G.host) carDo(carFind(e.k), e.b, e.d[0], e.d[1], e.v); return f(e) } }

/* ---------- to be seen ---------- */
const carFar = S => { const c = G.me ? G.me.pos : [0, 0, 0]; return hypot(S.x - c[0], S.z - c[2]) > 90 };
function carGlass(S, o) {
  if (carFar(S)) return; if (VEH[o.k]) S = {...S, y: S.y + .35}; for (let i = 0; i < 26; i++) { const a = random() * TAU, r = .4 + random() * .5; part({p: [S.x + sin(a) * r, S.y + .95 + random() * .3, S.z + cos(a) * r], v: [sin(a) * (1 + random() * 1.5), random() * 1.2, cos(a) * (1 + random() * 1.5)], g: .15, life: 1 + random() * 1.4, s: .16 + random() * .3, gr: .9, t: 3, c: DUST}) }
  if (MS.sp_s0) for (let i = 0; i < 22; i++) { const a = random() * TAU, s = .02 + random() * .05; bit('sp_s' + (i & 1), [S.x + sin(a) * .7, S.y + 1.05, S.z + cos(a) * .8], qY(random() * TAU), [s, .12, .02 + random() * .05], [sin(a) * (1 + random() * 3.5), .8 + random() * 2.4, cos(a) * (1 + random() * 3.5)], [random() * 20 - 10, random() * 12 - 6, random() * 20 - 10], 22) }
}
function carPuff(H) {
  const S = H.P; if (carFar(S)) return; const p = H.b[0].p; for (let i = 0; i < 12; i++) part({p: [p[0] + (random() - .5), p[1] + (random() - .5) * .8, p[2] + (random() - .5)], v: [H.dx * random() * 2, random() * .8, H.dz * random() * 2], g: .2, life: .8 + random(), s: .12 + random() * .25, gr: .9, t: 3, c: DUST});
  if (MS.sp_s0) for (let i = 0; i < 10; i++) { const s = .02 + random() * .05; bit('sp_s' + (i & 1), [...p], qY(random() * TAU), [s, .15, .03 + random() * .05], [H.dx * (1 + random() * 4) + random() - .5, 1 + random() * 2.4, H.dz * (1 + random() * 4) + random() - .5], [random() * 20 - 10, random() * 12 - 6, random() * 20 - 10], 20) }
}
/* the lower stairs of a silo gone, the creature leaps for what is left of them, and its hands catch the edge: they haul it
   up onto the tread and in against the wall (its own leap, a player's or the AI's; also in the step a player's page takes
   ahead of the host, so both do the same) */
function siloCatch(m, dt) {
  if (m.ground || !(m.leapT > 0)) return;
  for (const P of SILOS) {
    const g = siloCut(P); if (!g || hypot(P.x - m.pos[0], P.z - m.pos[2]) > 7) continue;
    const [u, w] = pL(P, m.pos[0], m.pos[2]), f = siloFoot(g), a0 = siloA(u, w); if (a0 < f - .5 || a0 > f + 1.1 || hypot(u, w) > SILO.R + 1.9) return;
    const a = max(a0, f + .28), dy = siloStair(a, g) - (m.pos[1] - P.y); if (dy > 1.7 || dy < -2.6) return;
    const [x, z] = pW(P, sin(a) * 3.1, cos(a) * 3.1), dx = x - m.pos[0], dz = z - m.pos[2], l = hypot(dx, dz) || 1, v = min(6, l * 5) * (dy > .55 ? .25 : 1);
    m.vel[0] = damp(m.vel[0], dx / l * v, 14, dt); m.vel[2] = damp(m.vel[2], dz / l * v, 14, dt); if (dy > -.2) m.vel[1] = max(m.vel[1], 3.4);
    return;
  }
}
{ const f = monPounce; monPounce = (m, dt) => { const r = f(m, dt); siloCatch(m, dt); return r } }
