/* ===== The old car (owner message 195): a sedan from the seventies, left to rust =====
   Not a block: a pressed body with a crease along its side, wheel arches cut into it, a hollow cabin with seats, a dash
   and a wheel, a roof on thin posts and no glass but shards. The driver's door hangs open.
   The same shape stops things (carIn): what flies through a window opening flies through it, what meets metal does not.
   Its own frame: +z is the front, +x the driver's side, y from the ground. */
const CARB = {sill: .27, belt: .925, floor: .3, z0: -2.22, z1: 2.22, cab0: -1.22, cab1: .8, roof: 1.385, rz0: -.96, rz1: .27, rw: .6, wz: 1.38, wr: .405, wy: .335, door: [-.24, .72]};
/* half the width at z, and how much of it is left at height y (sill tucked in, widest at the crease, rolled shoulder) */
const carW = z => { const a = abs(z), t = smooth(.7, 2.25, a); return .92 - .055 * t * t - (a > 2.0 ? .13 * (1 - sqrt(max(0, 1 - ((a - 2) / .225) ** 2))) : 0) };
const carTop = z => z > CARB.cab1 ? lerp(.945, .80, smooth(.6, 2.35, z) * .85) : z < CARB.cab0 ? lerp(.93, .865, smooth(-1.2, -2.3, z)) : CARB.belt;
const carX = (y, z) => { const T = carTop(z), h = clamp((y - CARB.sill) / (T - CARB.sill)); return carW(z) * (.935 + .065 * smooth(0, .3, h)) - .05 * smooth(.68, 1, h) + (h > .6 && h < .72 ? .006 * sin((h - .6) / .12 * PI) : 0) };
const carArch = z => { let y = CARB.sill + .09 * smooth(1.9, 2.2, abs(z)); for (const s of [-1, 1]) { const d = abs(z - s * CARB.wz); if (d < CARB.wr) y = max(y, CARB.wy + sqrt(CARB.wr * CARB.wr - d * d)) } return y };
/* one end of each roof post and the other (x for the driver's side; the far side is its mirror), half thickness along and across */
const CARP = [[[.755, .92, .80], [.575, 1.365, .28], .026, .022], [[.835, .91, -.25], [.615, 1.375, -.29], .030, .016], [[.785, .915, -1.17], [.575, 1.36, -.90], .085, .020]];
/* is this spot (car's frame) metal, within rad of it? The windows are open; big things (a person, a camera) find the cabin closed */
function carIn(u, y, w, rad = 0, g = 0) {   /* g: what the creature did to it (88i): 1 the open door is off, 2 the far door is off, 4 the roof is caved in */
  const a = abs(u); if (a > .94 + rad || w < CARB.z0 - .06 - rad || w > CARB.z1 + .06 + rad || y > 1.43 + rad || y < -.4) return false;
  const cab = w > CARB.cab0 - rad && w < CARB.cab1 + rad;
  if (rad > .22) return y < (w > -1.15 - rad && w < .5 + rad && a < .66 + rad ? (g & 4 ? 1.03 : 1.42) : carTop(w)) + rad;
  if (g & 4) { if (y > .86 - rad && y < 1.03 + rad && a < .74 + rad && w > CARB.cab0 - rad && w < CARB.cab1 - .1 + rad) return true; if (y > 1.03 + rad) return false }
  else if (y > 1.33 - rad && a < CARB.rw + .03 + rad && w > CARB.rz0 - .03 - rad && w < CARB.rz1 + .03 + rad) return true;
  if (y < carTop(clamp(w, -2.2, 2.2)) + .02 + rad) {
    if (!cab || w > CARB.cab1 - .04 - rad || w < CARB.cab0 + .03 + rad) return a < carW(w) + rad;
    if (y < CARB.floor + .02 + rad) return a < .9 + rad;
    if (a > .80 - rad) return !((u > 0 || g & 2) && w > CARB.door[0] + rad && w < CARB.door[1] - rad);          /* the doors; the open one is not there */
    if (a < .56 + rad && y < .72 + rad && (abs(w - .05) < .25 + rad || abs(w + .75) < .25 + rad)) return true; /* seats */
    if (y > .68 - rad && w > .62 - rad) return true;                                                  /* dash */
  }
  if (a < .56 + rad && y < 1.05 + rad && y > .6 && (abs(w + .28) < .08 + rad && a > .05 - rad || abs(w + 1.0) < .07 + rad)) return true; /* their backs */
  if (!(g & 4) && y > .88 && y < 1.38) for (const [p, q, l, t] of CARP) { const k = clamp((y - p[1]) / (q[1] - p[1])); if (abs(a - lerp(p[0], q[0], k)) < t + rad && abs(w - lerp(p[2], q[2], k)) < l + rad) return true }
  return false;
}
/* how high you stand on it at u, w (null: beside it); inside: for a thing that came in through a window */
function carStand(u, w, inside, g = 0) {
  const a = abs(u); if (a > carW(clamp(w, -2.2, 2.2)) || w < CARB.z0 || w > CARB.z1) return null;
  if (w > CARB.cab1 || w < CARB.cab0) return carTop(w) + .02;
  if (g & 4) return a < .74 ? 1.0 : .93;
  if (inside) return a < .56 && (abs(w - .05) < .25 || abs(w + .75) < .25) ? .72 : CARB.floor + .02;
  return a < .66 && w > -1.12 && w < .45 ? 1.41 : .93;
}
/* a small thing in flight meets a car: put it back outside the metal, and say which way it bounces (null: nothing in the way) */
function carBounce(L, L0, r, g) {
  if (!carIn(L[0], L[1], L[2], r, g)) return null;
  for (const [n, k] of [[[1, 0, 0], 0], [[0, 0, 1], 2], [[0, 1, 0], 1]]) { const q = [...L]; q[k] = L0[k]; if (!carIn(q[0], q[1], q[2], r, g)) return {p: q, n: mul(n, Math.sign(L0[k] - L[k]) || 1)} }
  return carIn(L0[0], L0[1], L0[2], r, g) ? null : {p: [...L0], n: norm(sub(L0, L))};
}

/* the cars within R of a spot, wrecks and those by the road: [to its own frame, back out of it] */
let carThing = 0;   /* 1 while a thrown or dropped thing moves: to it the windows are open and there is a floor inside */
function carsNear(p, R = 3.4) {
  let L = null; const add_ = (to, fro, o) => (L || (L = [])).push([to, fro, carG(o), o]);
  const s = structAt(p[0], p[2]); if (s && s.t == 'wreck' && hypot(p[0] - s.x, p[2] - s.z) < R) add_(q => { const [u, w] = toLoc(s, q[0], q[2]); return [u, q[1] - s.h, w] }, q => { const [x, z] = toW(s, q[0], q[2]); return [x, q[1] + s.h, z] }, s);
  for (const P of propsAt(p[0], p[2])) if (P.k == 'car') add_(q => { const [u, w] = pL(P, q[0], q[2]); return [u, q[1] - P.y, w] }, q => { const [x, z] = pW(P, q[0], q[2]); return [x, q[1] + P.y, z] }, P);
  return L;
}
/* one end of a flying thing at p (o: where it was, which holds its speed) against the cars: it bounces off metal. True if it hit */
function carMeet(p, o, r) {
  const C = carsNear(p); if (!C) return false; let hit = false;
  for (const [to, fro, g] of C) {
    const A = to(p), B = to(o), M = mix3(B, A, .5), q = carBounce(M, B, r, g) || carBounce(A, B, r, g); if (!q) continue;
    const v = sub(A, B), vn = dot(v, q.n), w = sub(v, mul(q.n, vn)), P = fro(q.p), O = fro(sub(q.p, madd(mul(w, .7), q.n, abs(vn) * .28)));
    for (let i = 0; i < 3; i++) { p[i] = P[i]; o[i] = O[i] } hit = abs(vn) || 1e-6;
  }
  return hit;
}
const inCar = p => { const C = carsNear(p); return !!C && C.some(([to, , g]) => carIn(...to(p), 0, g)) };

/* ---------- drawing ---------- */
/* triangles into a mesh, rounded where they meet softly and creased where they do not. V: points, T: triangles */
function creased(m, V, T, layer, o = {}) {
  const cs = o.cos ?? .72, key = p => (p[0] * 5000 | 0) + ',' + (p[1] * 5000 | 0) + ',' + (p[2] * 5000 | 0), at = new Map(), F = [];
  for (const t of T) { const n = cross(sub(V[t[1]], V[t[0]]), sub(V[t[2]], V[t[0]])), l = len(n); if (l < 1e-9) continue; if (o.out) { const c = mul(add(add(V[t[0]], V[t[1]]), V[t[2]]), 1 / 3), z = clamp(c[2], -1.6, 1.6); if ((n[0] * c[0] + n[1] * (c[1] - (o.cy ?? .5)) + n[2] * (c[2] - z)) * o.out < 0) for (let i = 0; i < 3; i++) n[i] = -n[i] } const f = {t, n, u: mul(n, 1 / l)}; F.push(f); for (const i of t) { const k = key(V[i]); at.get(k)?.push(f) || at.set(k, [f]) } }
  const made = new Map();
  for (const f of F) { const id = f.t.map(i => {
      let n = [0, 0, 0]; const k = key(V[i]); for (const g of at.get(k)) if (dot(g.u, f.u) > cs) n = add(n, g.n); if (o.out && abs(V[i][0]) < 1e-4) n[0] = 0; n = norm(n);
      const K = k + '|' + n.map(q => (q * 24 | 0)).join(); let v = made.get(K);
      if (v == null) { const p = V[i], a = abs(n[0]), b = abs(n[1]), c = abs(n[2]), s = o.us || .45, uv = b > a && b > c ? [p[0], p[2]] : a > c ? [p[2], p[1]] : [p[0], p[1]]; v = m.vt(p, n, uv[0] * s, uv[1] * s, o.ao ? o.ao(p, n) : 1, 0, layer, o.tr || 0); made.set(K, v) }
      return v }); m.i.push(...id) }
}
/* a sheet of points R x C as triangles */
function sheet(G, V = [], T = [], flip) { for (let r = 0; r < G.length; r++) { const b = V.length; V.push(...G[r]); if (r) { const a = b - G[r - 1].length, n = min(G[r].length, G[r - 1].length); for (let c = 0; c < n - 1; c++) flip ? T.push([a + c, a + c + 1, b + c], [a + c + 1, b + c + 1, b + c]) : T.push([a + c, b + c, a + c + 1], [a + c + 1, b + c, b + c + 1]) } } return [V, T] }
/* a flat bar from a to b, half thickness l along z and t across, rounded edges */
function post(m, a, b, l, t, layer, o) { const S = 8, V = [], T = [], G = [a, b].map(c => { const r = []; for (let i = 0; i <= S; i++) { const q = (i % S) / S * TAU + PI / 8; r.push([c[0] + clamp(cos(q) * 1.2, -1, 1) * t, c[1], c[2] + clamp(sin(q) * 1.2, -1, 1) * l]) } return r }); sheet(G, V, T); creased(m, V, T, layer, {cos: .5, ...o}) }

function carMesh(lo) {
  const m = new Mesh(), C = CARB, R = L.RUST, P = {tr: 1, out: 1, ao: p => clamp(.42 + p[1] * .7)}, r = rng(77), zs = [];
  /* stations along the car: even ones, and exactly at every edge there is */
  { const add_ = (a, b, n) => { for (let i = 0; i <= n; i++) zs.push(lerp(a, b, i / n)) }, q = lo ? .55 : 1, N = n => max(2, round(n * q));
    for (const s of [-1, 1]) for (let i = 0; i <= N(12); i++) zs.push(s * C.wz - cos(i / N(12) * PI) * C.wr);
    add_(1.8, 2.0, N(3)); for (let i = 0; i <= N(6); i++) { zs.push(2 + sin(i / N(6) * PI / 2) * .22, -2 - sin(i / N(6) * PI / 2) * .22) }
    add_(-.97, .97, N(12)); zs.push(C.cab0, C.cab1, C.door[0], C.door[1], -1.79, 1.79); zs.sort((a, b) => a - b); for (let i = zs.length - 1; i > 0; i--) if (zs[i] - zs[i - 1] < .012) zs.splice([C.cab0, C.cab1, ...C.door].includes(zs[i]) ? i - 1 : i, 1) }
  const NS = lo ? 7 : 12, side = (z, y0 = carArch(z), y1 = carTop(z)) => { const a = []; for (let i = 0; i <= NS; i++) { const y = lerp(y0, y1 - .02, i / NS); a.push([carX(y, z), y, z]) } return a };
  const cap = (z, s) => { const T = carTop(z), W = carW(z) - .05, a = [], N = lo ? 4 : 7; for (let i = 0; i <= N; i++) { const x = (W - .02) * (1 - i / N), k = x / W; a.push([s * x, T + .035 * (1 - k * k) * (z > C.cab1 ? 1 : .6) + (z > C.cab1 ? .016 * smooth(.42, .3, abs(x)) : 0), z]) } return a };
  const mir = (a, s) => a.map(p => [p[0] * s, p[1], p[2]]), tags = m.tags = [], tag = (k, a) => tags.push([k, a, m.i.length]);
  /* the far side twice: with its door and without (carParts picks) */
  for (const [s, op, tg] of [[-1, 0, 'a'], [1, 1, ''], [-1, 1, 'b']]) {
    const i0 = m.i.length, inD = z => op && z >= C.door[0] - 1e-6 && z <= C.door[1] + 1e-6;
    /* the outer skin: in one piece from front to back but for the open door */
    let run = []; const flush = () => { if (run.length > 1) { const [V, T] = sheet(run); creased(m, V, T, R, P) } run = [] };
    for (const z of zs) { run.push(mir(side(z), s)); if (op && abs(z - C.door[0]) < 1e-6) flush(); if (op && z > C.door[0] + 1e-6 && z < C.door[1] - 1e-6) run = []; if (op && abs(z - C.door[1]) < 1e-6) run = [mir(side(z), s)] } flush();
    /* bonnet and boot */
    for (const [a, b] of [[C.cab1, 9], [-9, C.cab0]]) { const Z = zs.filter(z => z >= a - 1e-6 && z <= b + 1e-6), G = Z.map(z => [mir([side(z)[NS]], s)[0], ...cap(z, s)]), [V, T] = sheet(G); creased(m, V, T, R, P) }
    /* the inside of the cabin: ledge, door panel, floor */
    { const Z = zs.filter(z => z >= C.cab0 - 1e-6 && z <= C.cab1 + 1e-6); let g = [];
      const fl = () => { if (g.length > 1) { const [V, T] = sheet(g); creased(m, V, T, 24, {ao: () => .8, cos: .4, out: -1}) } g = [] };
      for (const z of Z) { const t = [s * (carX(.9, z) - .005), C.belt - .02, z], row = [t, [s * .80, C.belt + .005, z], [s * .80, .6, z], [s * .79, C.floor, z]]; if (inD(z)) { g.push(row); fl.call(); g = [] ; if (abs(z - C.door[1]) < 1e-6) g = [row] } else g.push(row) } fl();
      const [V, T] = sheet(Z.map(z => [[s * .90, C.floor - (inD(z) ? .0 : 0), z], [0, C.floor, z]])); creased(m, V, T, 24, {ao: () => .6}) }
    /* the walls of the cabin to the engine and to the boot */
    for (const z of [C.cab0, C.cab1]) { const [V, T] = sheet([[[s * .86, C.belt + .01, z], [0, C.belt + .03, z]], [[s * .86, C.floor, z], [0, C.floor, z]]]); creased(m, V, T, 24, {ao: () => .6}) }
    /* nose and tail */
    for (const e of [-1, 1]) { const z = e * 2.22, Q = [...side(z), ...cap(z, 1)], [V, T] = sheet([mir(Q, s), Q.map(p => [0, clamp(p[1], .36, 9), z])]); creased(m, V, T, R, P) }
    /* the lip of each arch and the well behind it, and the edge of the sill */
    for (const w of [-1, 1]) { const G = [], N = lo ? 8 : 16; for (let i = 0; i <= N; i++) { const a = i / N * PI, z = w * C.wz - cos(a) * C.wr, y = max(C.sill, C.wy + sin(a) * C.wr), x = carX(y, z); G.push([[s * (x + .008), y + .012, z], [s * (x + .006), y - .006, z], [s * (x - .05), y - .002, z]]) }
      { const [V, T] = sheet(G); creased(m, V, T, R, P) } { const [V, T] = sheet(G.map(g => [g[2], [s * .52, g[2][1], g[2][2]]])); creased(m, V, T, 24, {ao: () => .5}) }
      { const V = [[s * .52, C.wy, w * C.wz]], T = []; G.forEach((g, i) => { V.push([s * .52, g[2][1], g[2][2]]); if (i) T.push([0, i, i + 1]) }); creased(m, V, T, 24, {ao: () => .4}) } }
    { const [V, T] = sheet(zs.filter(z => carArch(z) < .4).map(z => [mir([side(z)[0]], s)[0], [s * .55, C.sill + .02, z], [0, C.sill + .02, z]])); for (let i = T.length - 1; i >= 0; i--) if (T[i].some(a => T[i].some(b => abs(V[a][2] - V[b][2]) > .3))) T.splice(i, 1); creased(m, V, T, 24, {ao: () => .5}) }
    /* posts, roof rail */
    for (const [a, b, l, t] of CARP) post(m, mir([a], s)[0], mir([b], s)[0], l, t, R, P);
    m.tube([[s * .575, 1.362, .30], [s * .612, 1.372, .05], [s * .618, 1.375, -.35], [s * .60, 1.372, -.7], [s * .575, 1.355, -.97]], [.016, .016, .016, .016, .016], 6, R, {ur: .3});
    /* what is left of the glass: shards in the corners of the frames */
    const shard = (a, b, c) => { const n = norm(cross(sub(b, a), sub(c, a))), k = m.n; for (const p of [a, b, c]) m.vt(p, n, p[0], p[1], 1, 0, 22); m.i.push(k, k + 1, k + 2) };
    if (!lo) for (const [A, B, Z0, Z1] of [[[.79, .925], [.70, 1.15], -1.05, -.32], [[.82, .925], [.74, 1.12], -.2, .66]]) if (!op || Z0 < -1) for (let i = 0; i < 9; i++) { const z = lerp(Z0, Z1, i / 9), d = (Z1 - Z0) / 9, k = r() < .3 ? .03 : .06 + r() * r() * .9; shard([s * A[0], A[1], z], [s * A[0], A[1], z + d], [s * lerp(A[0], B[0], k), lerp(A[1], B[1], k), z + d * r()]) }
    if (!lo) for (let i = 0; i < 8; i++) { const x = i / 8 * .74, d = .74 / 8, k = r() < .35 ? .02 : .04 + r() * r() * .6; shard([s * x, .955, .775], [s * (x + d), .95, .775], [s * (x + d * r()) * .92, lerp(.955, 1.33, k), lerp(.775, .32, k)]) }
    /* seams of doors, bonnet and boot: thin dark lines pressed into the skin */
    const line = (pts, w = .0045) => { const G = pts.map((p, i) => { const d = norm(sub(pts[min(pts.length - 1, i + 1)], pts[max(0, i - 1)])), n = abs(p[1] - carTop(p[2])) < .05 && p[3] ? [0, 1, 0] : [s, 0, 0], c = norm(cross(d, n)), q = madd(p, n, .0025); return [madd(q, c, w), madd(q, c, -w)] }), [V, T] = sheet(G); creased(m, V, T, 24, {}) };
    const down = z => { const a = []; for (let i = 0; i <= 10; i++) { const y = lerp(.32, C.belt - .01, i / 10); a.push([s * carX(y, z), y, z]) } return a };
    if (!lo) { for (const z of [C.door[1], C.door[0], -1.0]) if (!op || z < C.door[0]) line(down(z)); line(zs.filter(z => z <= C.door[1] + .001 && z > -.97 && !(inD(z) && z > C.door[0])).map(z => [s * carX(.315, z), .315, z]));
      for (const [a, b] of [[C.cab1 + .02, 2.12], [-2.14, C.cab0 - .06]]) line(zs.filter(z => z >= a && z <= b).map(z => [s * .70, carTop(z) + .035 * (1 - (.70 / (carW(z) - .05)) ** 2) * (z > 0 ? 1 : .6), z, 1])) }
    /* handles, a strip of chrome along the crease, the mirror on the driver's side */
    for (const z of !op ? [-.12, -.9] : [-.9]) box(m, [s * (carX(.78, z) + .012), .78, z], [.009, .011, .06], I3, 20);
    { const Z = zs.filter(z => abs(z) < 2.05 && !(inD(z) && z > C.door[0] + .001 && z < C.door[1] - .001) && carArch(z) < .6); let g = []; const go = () => { if (g.length > 1) { const [V, T] = sheet(g); creased(m, V, T, 20, {out: 1}) } g = [] }; let pz = null; for (const z of Z) { if (pz != null && (z - pz > .3)) go(); pz = z; const x = s * (carX(.62, z) + .006); g.push([[x, .632, z], [x, .608, z]]) } go() }
    /* lamps: round ones in front in a bezel (one is broken), an orange light under each, red ones behind */
    m.tube([[s * .66, .665, 2.12], [s * .66, .665, 2.245]], [.105, .098], 18, 20, {ur: 1}); { const S = lo ? 10 : 18, k = m.n, br = s < 0; m.vt([s * .66, .665, br ? 2.17 : 2.262], [0, 0, 1], .5, .5, 1, 0, br ? 24 : 25); for (let i = 0; i <= S; i++) { const a = i / S * TAU; m.vt([s * .66 + cos(a) * .092, .665 + sin(a) * .092, br ? 2.18 : 2.238], norm([cos(a) * .4, sin(a) * .4, 1]), cos(a), sin(a), 1, 0, br ? 24 : 25); if (i) m.i.push(k, k + i, k + i + 1) } }
    box(m, [s * .70, .535, 2.225], [.09, .024, .012], I3, 30); box(m, [s * .66, .66, -2.222], [.13, .055, .014], I3, 30); box(m, [s * .66, .66, -2.226], [.14, .065, .01], I3, 20);
    if (tg) tag(tg, i0);
  }
  /* the roof, crowned, with its lining */
  for (const [dy, lay, o] of [[0, R, P], [-.03, 24, {ao: () => .7, out: -1}]]) { const G = [], N = lo ? 5 : 9, K = lo ? 6 : 12; for (let i = 0; i <= N; i++) { const t = i / N, z = lerp(C.rz0 - .03, C.rz1 + .04, t), W = C.rw + .02 * sin(t * PI); G.push(Array.from({length: K + 1}, (_, k) => { const x = (k / K * 2 - 1), e = max(abs(x) ** 6, abs(t * 2 - 1) ** 8); return [x * W, C.roof + dy + .03 * (1 - x * x) * sin(clamp(t, .08, .92) * PI) - .028 * e, z] })) } const [V, T] = sheet(G); creased(m, V, T, lay, {...o, cos: .5}) }
  for (const [z, y] of [[.30, 1.362], [-.97, 1.355]]) m.tube([[-.575, y, z], [0, y + .022, z + (z > 0 ? .02 : -.02)], [.575, y, z]], [.016, .016, .016], 6, R, {ur: .3});
  /* grille, number plates, bumpers (the front one has come down on one side) */
  box(m, [0, .665, 2.214], [.52, .085, .012], I3, 24); for (let i = 0; i < 6; i++) box(m, [0, .60 + i * .026, 2.232], [.52, .004, .008], I3, 20); for (const x of [-.52, 0, .52]) box(m, [x, .665, 2.234], [.006, .088, .01], I3, 20);
  box(m, [.05, .43, 2.325], [.15, .05, .004], rotYXZ(0, 0, .12), 23); box(m, [0, .63, -2.232], [.15, .05, .004], I3, 23);
  for (const e of [-1, 1]) { const G = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * 2 - 1, x = t * .93, q = abs(t) > .86 ? (abs(t) - .86) / .14 : 0, z = e * (2.31 - .19 * q * q), y = .455 - (e > 0 ? .055 * (t + 1) * .5 : 0); G.push([[x, y + .055, z - e * .05], [x, y + .05, z], [x, y + .012, z + e * .018], [x, y - .012, z + e * .018], [x, y - .05, z], [x, y - .055, z - e * .05]]) } const [V, T] = sheet(G); creased(m, V, T, 20, {cos: .8, out: 1}) }
  /* inside: two seats in front, a bench behind, the dash with its wheel */
  const cloth = (S, lay = 30) => loft(m, S.map(q => q), lay, {n: lo ? 10 : 16, us: 1});
  const seat = (x, hw, z, bk) => { const a = m.n; cloth([[z - .22, .61, hw * .9, .05, 4], [z - .18, .62, hw, .09, 4], [z + .12, .63, hw, .09, 4], [z + .23, .625, hw * .94, .06, 4]]);
    for (let i = a; i < m.n; i++) m.v[i * 12] += x; const b = m.n; cloth([[0, 0, hw * .92, .05, 4], [.04, 0, hw, .065, 4], [.36, .0, hw * .96, .06, 4], [.42, 0, hw * .8, .035, 3]]);
    /* the back: the same cushion stood up and leaned */ for (let i = b; i < m.n; i++) { const v = m.v, o = i * 12, Y = v[o + 1], Z = v[o + 2], ny = v[o + 4], nz = v[o + 5], l = .17; v[o] += x; v[o + 1] = .64 + Z * cos(l) + Y * sin(l); v[o + 2] = bk - Z * sin(l) + Y; v[o + 4] = nz; v[o + 5] = ny } };
  seat(-.33, .23, .05, -.22); seat(.33, .23, .05, -.22); seat(0, .60, -.76, -1.0);
  loft(m, [[.60, .84, .74, .035, 4], [.64, .84, .76, .075, 4], [.79, .86, .78, .075, 4]], 24, {n: 16});
  { const c = [.34, .87, .47], q = [], N = lo ? 12 : 22; for (let i = 0; i <= N; i++) { const a = i / N * TAU; q.push([c[0] + cos(a) * .185, c[1] + sin(a) * .185 * .9, c[2] + sin(a) * .185 * .43]) } m.tube(q, q.map(() => .0115), 6, 24, {ur: 1}); m.tube([c, [.34, .78, .66]], [.022, .026], 7, 24, {ur: 1}); for (const s of [-1, 1]) m.tube([c, [c[0] + s * .18, c[1], c[2]]], [.012, .009], 5, 24, {ur: 1}) }
  /* the driver's door, hanging open on its hinges, a little down at the end */
  /* M_: into which mesh, A: how far open, sx -1: the far side's, shut */
  const door = (m, A, sx) => { const h = [carX(.6, C.door[1]), C.door[1]], ca = cos(A), sa = sin(A), put = p => { const x = p[0] - h[0], z = p[2] - h[1]; return [sx * (h[0] + .02 + x * ca - z * sa), p[1] - .02 * (-z), h[1] + x * sa + z * ca] }, fl = sx < 0;
    const Z = zs.filter(z => z >= C.door[0] - 1e-6 && z <= C.door[1] + 1e-6), G = Z.map(z => side(z, .31, C.belt)), IN = Z.map(z => [[carX(.9, z) - .012, .905, z], [carX(.9, z) - .07, .90, z], [.835, .6, z], [.835, .315, z], [carX(.31, z) - .004, .31, z]]);
    { const [V, T] = sheet(G.map(q => q.map(put)), [], [], fl); creased(m, V, T, R, {...P, out: 0}) } { const [V, T] = sheet(IN.map(q => q.map(put)), [], [], fl); creased(m, V, T, 24, {ao: () => .8}) }
    for (const k of [0, Z.length - 1]) { const [V, T] = sheet([G[k].map(put), G[k].map(p => put([.835, p[1], p[2]]))]); creased(m, V, T, R, P) }
    const a = [.835, .91, C.door[0] + .02], b = [.63, 1.35, C.door[0] - .0], c = [.60, 1.345, .30], d = [.77, .915, .70]; m.tube([a, b, c, d].map(put), [.013, .013, .013, .013], 6, R, {ur: .3});
    box(m, put([carX(.78, -.12) + .012, .78, -.12]), [.009, .011, .06], rotYXZ(-A, 0, 0), 20); const M = put([.90, .99, .56]); m.tube([put([.84, .93, .58]), M], [.008, .008], 5, 20); box(m, M, [.012, .045, .075], rotYXZ(-A + 1.4, 0, 0), 20) };
  { const i0 = m.i.length; door(m, 1.12, 1); tag('d', i0) } m.door = door;
  /* wheels: worn tyres (the right front one is flat) on steel rims with a cap */
  for (const s of [-1, 1]) for (const z of [C.wz, -C.wz]) { const flat = s > 0 && z > 0 ? .055 : 0, y = .33 - flat, S = lo ? 14 : 26, ring = (rr, x, lay) => { const b = m.n; for (let i = 0; i <= S; i++) { const a = i / S * TAU; let Y = y + sin(a) * rr; if (rr > .28 && Y < .02) Y = .02; m.vt([s * x, Y, z + cos(a) * rr], norm([x > .8 ? s * .5 : -s * .5, sin(a), cos(a)]), i / S * 4, x * 4, 1, 0, lay) } return b },
      Q = [[.0, .848, 20], [.05, .846, 20], [.075, .825, 20], [.11, .822, 20], [.15, .80, 20], [.185, .81, 20], [.20, .846, 20], [.212, .848, 20], [.215, .84, 24], [.25, .868, 24], [.30, .868, 24], [.325, .845, 24], [.332, .82, 24], [.332, .70, 24], [.30, .66, 24]], K = Q.map(q => ring(...q));
    for (let k = 0; k < K.length - 1; k++) for (let i = 0; i < S; i++) { const a = K[k] + i, b = K[k + 1] + i; m.i.push(a, b, a + 1, a + 1, b, b + 1) } }
  return m;
}
/* the car as it is after what was done to it (bits g, see carIn): its parts picked from one mesh made once, the roof pressed down */
let CAR_M = null;
function carMeshOf(g) {
  const lo = Q === QUAL.low; if (!CAR_M || CAR_M.lo != lo) CAR_M = {lo, m: carMesh(lo)};
  const M = CAR_M.m, off = {a: g & 2, b: !(g & 2), d: g & 1}, o = new Mesh(), at = new Map(), cut = M.tags.filter(t => off[t[0]]), F = (g & 4) && new Set();
  for (let i = 0; i < M.i.length; i += 3) {
    if (cut.some(t => i >= t[1] && i < t[2])) continue; if (g & 4 && M.v[M.i[i] * 12 + 10] == 22) continue;   /* (all the glass is out) */
    for (let k = 0; k < 3; k++) { const j = M.i[i + k]; let n = at.get(j); if (n == null) { const v = M.v.slice(j * 12, j * 12 + 12); if (F && carCrush(v)) F.add(o.n); n = o.vt([v[0], v[1], v[2]], [v[3], v[4], v[5]], v[6], v[7], v[8], v[9], v[10], v[11]); at.set(j, n) } o.i.push(n) } }
  if (F) relight(o, F);
  return o;
}
/* a point of a roof that was caved in. y0: from where up it bends, h: how high it was, top: how high it is now, w: half its width, z0, z1: its ends, zc: where the blow fell, li: under what the lining is */
const CRUSH_CAR = {y0: .93, h: .44, top: .985, w: .86, z0: CARB.cab0 - .03, z1: CARB.cab1 + .02, zc: -.3, li: 1.35, lk: .9};
function carCrush(v, C = CRUSH_CAR) {
  const [x, y, z] = v, a = abs(x); if (y < C.y0 + .005 || a > C.w || z < C.z0 || z > C.z1) return false;
  const t = min(1, (y - C.y0) / C.h), top = C.top + .035 * sin(x * 7 + 1) * cos(z * 6) - .045 * exp(-((x * x + (z - C.zc) ** 2) * 5)) + .02 * sin(z * 17 + x * 11) + max(0, y - C.li) * C.lk;   /* (the roof stays above its lining) */
  v[1] = C.y0 + (top - C.y0) * t; const k = 1 + .16 * t; v[0] = x * k + Math.sign(x) * sin(t * PI) * .05 + .012 * sin(z * 13); v[2] = z + .05 * t * sin(x * 5) + sin(t * PI) * .06 * Math.sign(z - C.zc); return true;
}
/* what was bent gets its light from how it lies now (F: the points that moved) */
function relight(o, F) {
  const N = new Map(); for (let i = 0; i < o.i.length; i += 3) { const T = [o.i[i], o.i[i + 1], o.i[i + 2]]; if (!T.some(t => F.has(t))) continue; const p = T.map(t => o.v.slice(t * 12, t * 12 + 3)), n = cross(sub(p[1], p[0]), sub(p[2], p[0])); for (const t of T) if (F.has(t)) N.set(t, add(N.get(t) || [0, 0, 0], n)) }
  for (const [t, n] of N) { const l = len(n); if (l > 1e-9) for (let k = 0; k < 3; k++) o.v[t * 12 + 3 + k] = n[k] / l }
}
