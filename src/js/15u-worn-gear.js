/* ===== What you carry shows on you (docs/work/worn-gear.md section 1) =====
   Every kind of thing has one place: over the back on its sling, on the belt (four spots round it), on the head, or in a
   pocket (GEAR below; what is in a pocket is not seen). The place is fitted to the wearer's own surface, coat and all
   (15s-worn-fit), and rides on the same bones as the cloth under it, so a thing turns, bends and lies with the body in
   every pose, also when they are dead. Sides are given from the best hand: a left-handed person has it all mirrored.
   Putting a thing away or taking it out is a motion of the hand to that place and back (gearMove; the rig reads
   gearReach): nothing pops. A thing that is in the way of what the hands do (the phone, treating a wound, swimming)
   goes to its place meanwhile and comes back (gearAside). All of this is drawn from what everyone knows already (e.pk,
   e.back, e.tool, e.use ...), so nothing more is sent for it. */

/* at: 'back', 'head', 'belt' (a: angle round the body from the front, + towards the best hand's side), 'pocket'.
   d: how far its middle stands out from what it lies on */
const GEAR = {
  back: {at: 'back'}, helm: {at: 'head', o: [0, .142, -.016]}, nvg: {at: 'head', o: [0, .114, .062]},
  med: [{at: 'belt', a: 146}, {at: 'belt', a: -84}], tq: [{at: 'belt', a: 38}, {at: 'belt', a: 62}], ammo: {at: 'belt', a: -40},
  /* what the hands put aside for a moment */
  shotgun: {at: 'back'}, fork: {at: 'back', flat: 1}, axe: {at: 'back'}, revolver: {at: 'belt', a: 92, k: 'gun'}, bar: {at: 'belt', a: 92, k: 'rod'}, stick: {at: 'belt', a: 92, k: 'rod'},
  decoy: {at: 'belt', a: 92, k: 'rod'}, flash: {at: 'belt', a: 92, k: 'rod'}, tqh: {at: 'belt', a: 62}, rock: {at: 'pocket'}, boulder: {at: 'pocket'},
};
/* how many loose rounds and shells go in the pockets; more than that are in a pouch on the belt (it hangs flatter half empty) */
const POCKET = {rv: 6, sg: 4};
/* long things on the back: from z0 to z1 along them, how thick half of it is, where the sling's two ends are */
const LONG = {shotgun: {z0: -.36, z1: .72, th: .026, s: [-.30, .50]}, fork: {z0: -.75, z1: 1.0, th: .022, s: [-.45, .55]}, axe: {z0: -.3, z1: .62, th: .030, s: [-.10, .50], dn: .17, flip: 1}};
const BELTY = [.985, 1.05, 1.12, 1.19, 1.255];

/* ---------- turning ---------- */
const qRot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)) };
function qSl(a, b, t) { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d = abs(d); let p = 1 - t, r = t; if (d < .9995) { const w = acos(d), n = sin(w); p = sin((1 - t) * w) / n; r = sin(t * w) / n } const o = [0, 1, 2, 3].map(i => a[i] * p + b[i] * r * s), l = hypot(...o) || 1; return o.map(x => x / l) }

/* ---------- fitting (once per look) ---------- */
/* what a taut strap does round these points (r at angle order, 2D about the middle): only the ones that stand out touch it */
function tautLoop(P, closed) {
  const n = P.length, on = P.map(() => true), at = i => P[(i + n) % n];
  for (let pass = 0, ch = 1; ch && pass < n; pass++) { ch = 0;
    for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) { if (!on[i]) continue; let a = i - 1, b = i + 1; while (!on[(a + n) % n]) a--; while (!on[(b + n) % n]) b++;
      const A = at(a), B = at(b), C = P[i]; if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > -1e-5) { on[i] = false; ch = 1 } } }
  /* the others lie on the straight line between their neighbours that touch */
  return P.map((C, i) => { if (on[i]) return C; let a = i - 1, b = i + 1; while (!on[(a + n) % n]) a--; while (!on[(b + n) % n]) b++; const A = at(a), B = at(b), L = len2(C) || 1, dx = B[0] - A[0], dy = B[1] - A[1], ux = C[0] / L, uy = C[1] / L, k = (A[0] * dy - A[1] * dx) / (ux * dy - uy * dx || 1e-6); return [ux * k, uy * k] });
}
const len2 = v => hypot(v[0], v[1]);
/* the belt: its height (above what hangs loose: over a poncho it sits up on the chest, as a chest rig does), and the loop */
const beltFit = A => wornFit(A, 'belt', S => {
  const N = 32, C = [0, 0, -.005]; let best = null;
  for (const y of BELTY) {
    const Q = []; let hang = 0;
    for (let i = 0; i < N; i++) { const a = i / N * TAU, d = [sin(a), 0, cos(a)], at = v => wornRay(S, [C[0] + d[0] * .55, v, C[2] + d[2] * .55], [-d[0], 0, -d[2]], .54), q = at(y); if (q) { /* (as far out as the cloth is at the belt's two edges, too) */ for (const v of [y - .017, y + .017]) { const o = at(v); if (o && hypot(o.p[0], o.p[2] - C[2]) > hypot(q.p[0], q.p[2] - C[2])) { q.p = [o.p[0], y, o.p[2]]; q.cloth |= o.cloth } } q.d = d; hang = max(hang, q.hang); Q.push(q) } }
    if (Q.length < N * .8) continue; if (!best || hang < best.hang - .05) best = {y, Q, hang}; if (hang < .06) break;
  }
  if (!best) return null;
  /* a poncho or a cloak falls from the shoulders over arms and hips: nothing can be belted round it. There the pouches hang
     on two shoulder straps, front and back, where the cloth lies on the body */
  if (best.hang > .1) {
    const H = [], Z = [1, -1].map(s => { const L = []; for (let i = 0; i <= 18; i++) { const f = -.32 + i / 18 * (PI + .64), d = [0, sin(f), cos(f)], c = [s * .176, 1.25, -.02], q = wornRay(S, madd(c, d, .42), mul(d, -1), .41); if (q) { q.d = d; q.v = [q.p[2] - c[2], q.p[1] - c[1]]; L.push(q) } } if (L.length < 8) return null;
      const R = tautLoop(L.map(q => q.v), false); L.forEach((q, i) => { q.p = [q.p[0], R[i][1] + 1.25, R[i][0] - .02]; q.n = q.d }); return L });
    const spot = (a, sd) => { const s = a * sd > 0 ? 1 : -1, f = abs(a) < 95, x = s * (abs(a) == 62 ? .104 : abs(a) == 38 ? .158 : f ? .145 : .118), q = wornRay(S, [x, f ? 1.215 : 1.245, f ? .5 : -.5], [0, 0, f ? -1 : 1], .6); return q && {...q, d: [0, 0, f ? 1 : -1], n: norm([q.n[0] * .6, 0, q.n[2]])} };
    if (Z[0] && Z[1]) return {tent: 1, Z, y: 1.22, sp: new Map([146, -84, 38, 62, -40, 92, 80].flatMap(a => [a, -a]).map(a => [a, spot(a == 84 || a == -84 ? a * 1.6 : a, 1)]))};
  }
  /* (angles run clockwise seen from above with x to the right: made anticlockwise for the hull) */
  const Q = best.Q, R = tautLoop(Q.map(q => [q.p[2] - C[2], q.p[0] - C[0]]), true);
  return {y: best.y, hang: best.hang, Q: Q.map((q, i) => { const p = [R[i][1] + C[0], best.y, R[i][0] + C[2]]; return {...q, p, a: atan2(q.d[0], q.d[2])} })};
});
/* a spot on the belt at angle a (degrees from the front, + towards x): {p, n, w, b} */
function beltSpot(F, a) {
  if (F.tent) { const q = F.sp.get(round(a)); if (q) return q; return F.Z[a > 0 ? 0 : 1][3] }
  const r = a * PI / 180, Q = F.Q, n = Q.length; let i = 0, bd = 9; for (let k = 0; k < n; k++) { const d = abs(wrapA(Q[k].a - r)); if (d < bd) { bd = d; i = k } }
  const q = Q[i], u = Q[(i + n - 1) % n], v = Q[(i + 1) % n], t = norm(sub(v.p, u.p)); let m = [t[2], 0, -t[0]]; if (dot(m, q.d) < 0) m = mul(m, -1);
  /* (a flat back lies against the two sides of the bend: as far out as they are) */
  return {...q, n: norm(m)};
}
/* the back: a line for a long thing from the best hand's shoulder down to the other hip, lying on what stands out most,
   and the strap round the front of the body */
const BACKC = [0, 1.20], BACKT = .60;
const backFit = (A, sd) => wornFit(A, 'back' + sd, S => {
  const g = [-sd * sin(BACKT), cos(BACKT)], H = [];
  for (let t = -.36; t < .401; t += .076) { const x = BACKC[0] + g[0] * t, y = BACKC[1] + g[1] * t, q = y > .72 && wornRay(S, [x, y, -.6], [0, 0, 1], .75); if (q && q.p[2] < .02) { q.t = t; H.push(q) } }
  if (H.length < 4) return null;
  let b = null; for (let k = -.3; k <= .301; k += .05) { let o = 9; for (const q of H) o = min(o, q.p[2] - k * q.t); let s = 0; for (const q of H) s += q.p[2] - k * q.t - o; if (!b || s < b.s) b = {k, o, s} }
  const on = t => { let q = H[0]; for (const h of H) if (abs(h.t - t) < abs(q.t - t)) q = h; return {...q, p: [BACKC[0] + g[0] * q.t, BACKC[1] + g[1] * q.t, b.o + b.k * q.t], n: [0, 0, -1]} };
  /* the strap: in the slanted plane through that line and the body's depth, from over the shoulder round the front to the hip */
  const e1 = [g[0], g[1], 0], c = [BACKC[0], BACKC[1], 0], Q = [], F_ = beltFit(A), low = [g[0] * 1.31, g[1] * .81, 0];
  /* (round a wide cloak it goes past the hip higher up, over the cloth: not down past its hem) */
  const ex = f => F_ && F_.tent ? mix3(e1, low, smooth(.1, -.7, cos(f))) : e1;
  for (let i = 0; i <= 44; i++) { const f = -.42 + i / 44 * (PI + .75), E = ex(f), d = add(mul(E, cos(f)), [0, 0, sin(f)]), q = wornRay(S, madd(c, d, .55), mul(d, -1), .54); if (q) { const v = sub(q.p, c); q.v = [dot(v, E), v[2]]; q.d = d; q.e = E; Q.push(q) } }
  /* seen through a gap in a coat or a cloak the body lies further in: the strap goes over the gap on the cloth, and moves with it */
  for (let i = 1; i < Q.length - 1; i++) if (!Q[i].cloth) { let a = i - 1, b = i + 1; while (a >= 0 && !Q[a].cloth) a--; while (b < Q.length && !Q[b].cloth) b++; if (a >= 0 && b < Q.length && b - a < 9 && max(Q[a].hang, Q[b].hang) > .1) Q[i].on = i - a < b - i ? a : b }
  for (const q of Q) if (q.on != null) { const c = Q[q.on]; Object.assign(q, {w: c.w, b: c.b, hang: c.hang, cloth: 1}) }
  if (Q.length < 20) return {A: on(.24), B: on(-.26), H, Q: null, g};
  const R = tautLoop(Q.map(q => q.v), false);
  for (let i = 0; i < Q.length; i++) { const a = R[max(0, i - 1)], z = R[min(R.length - 1, i + 1)], q = Q[i]; const e1 = q.e; q.p = add(c, [e1[0] * R[i][0], e1[1] * R[i][0], R[i][1]]); let m = [z[1] - a[1], a[0] - z[0]], l = len2(m) || 1; if (m[0] * R[i][0] + m[1] * R[i][1] < 0) l = -l; q.n = [e1[0] * m[0] / l, e1[1] * m[0] / l, m[1] / l] }
  /* (where it runs straight a few points do) */
  const K = Q.filter((q, i) => i < 2 || i > Q.length - 3 || i % 5 == 0 || dot(Q[i - 1].n, Q[i + 1].n) < .992);
  /* a cloak hangs over the arm: no strap goes round it there. It goes in through a bound slit in front of the arm and comes out behind */
  let slit = null; if (A.ol == 6) { let a = 0, b = K.length - 1; for (let i = K.length >> 1; i < K.length; i++) if (K[i].d[2] > .62) a = i; while (b > a + 1 && K[b - 1].d[2] < -.05) b--; if (a > 3 && b > a) slit = [a, b] }
  return {A: on(.24), B: on(-.26), H, Q: K, g, slit};
});

/* ---------- where each thing is now ---------- */
const gearOn = e => !e.mon && e.ap && e.rig && e.rig.W && e.rig.W.che && e.rig.B;
/* the lower half of someone torn apart is not where the straps' bones say: everything there rides on one bone */
const gearQ = (e, q, b) => e.torn ? {...q, w: [1, 0, 0, 0], b: [b, 0, 0, 0]} : q;
/* the ground there (as the rig sees it) */
const gearGnd = (e, x, z, y) => e.rig.gnd ? e.rig.gnd(x, z) : surf(x, z, y + .5);
/* never under the ground they lie on */
function gearFloor(e, p, r) { if (e.state == 'ok' && !e.prone && !(e.rig.sit > .3) || e.wsw) return p; const g = gearGnd(e, p[0], p[2], p[1]) + r; return p[1] < g ? [p[0], g, p[2]] : p }
/* {p, q} for the thing at its place: p its middle on the surface, q: x to the wearer's left, y up along the body, z out */
function beltAt(e, spec, lift = 0) {
  const F = beltFit(e.ap); if (!F) return null; const sd = mainSide(e), q = gearQ(e, beltSpot(F, -spec.a * sd), 0), B = e.rig.B, br = e.rig.bre || 0;
  const y0 = wornDir(B, q, [0, 1, 0]); let z = wornDir(B, q, q.n); z = norm(madd(z, y0, -dot(z, y0))); let p = wornAt(B, q, lift, br);
  p = gearFloor(e, p, .03); return {p, q: m3q([...cross(y0, z), ...y0, ...z]), y: y0, z, x: cross(y0, z)};
}
/* (11-rig) an arm that hangs beside what is on the belt or under the stock of a slung gun hangs clear of it: {x: further out,
   z: how far back it may still swing} for hand i, or null */
function gearClear(e, i) {
  const s = i ? 1 : -1; /* (a left-handed person comes here as their mirror image, right-handed: 11c-hands) */ if (e.mon || s == mainSide(e) || !e.ap) return null; const kit = e.pk && e.pk.med > 1 && !(e._wg && e._wg.tent), g = e.back;
  return kit || g ? {x: kit ? .11 + .045 * max(0, e.fat || 0) : .035, z: kit ? .02 : .06} : null;
}
/* a rod or a handgun through a loop at the hip: its head up and the shaft down the thigh; a handgun muzzle down */
function rodAt(e, it, spec) {
  const T = beltAt(e, spec, .026); if (!T) return null; const gun = spec.k == 'gun', sd = mainSide(e), fw = mul(T.x, sd);   // (forward, at the best hand's hip)
  const L = ROD[it.k] || [.2, .03, 0], g = norm(gun ? add(mul(T.y, -1), mul(fw, .12)) : add(T.y, add(mul(fw, .20), mul(T.z, -.03))));
  const p = gun ? add(madd(T.p, T.z, .006), mul(T.y, .0)) : madd(T.p, g, it.k == 'flash' || it.k == 'decoy' ? 0 : -.18 - L[2] * .3);
  return {p: gearFloor(e, p, .03), q: dirQ(g, gun ? mul(fw, -1) : fw), z: T.z};
}
/* a long thing across the back */
function backAt(e, k, spec) {
  const A = e.ap, sd = mainSide(e), F = backFit(A, sd); if (!F) return null; const L = LONG[k] || LONG.shotgun, B = e.rig.B, br = e.rig.bre || 0, W = gearSt(e);
  const a = gearQ(e, F.A, 2), b = gearQ(e, F.B, 2), Pa = wornAt(B, a, L.th, br), Pb = wornAt(B, b, L.th, br); let g = norm(sub(Pa, Pb)), n = norm(add(wornDir(B, a, [0, 0, -1]), wornDir(B, b, [0, 0, -1]))); n = norm(madd(n, g, -dot(n, g)));
  let c = mix3(Pa, Pb, .5), out = 0; for (const h of F.H) { const q = wornAt(B, gearQ(e, h, 2), L.th - .004, br), v = sub(q, c); out = max(out, dot(v, n)) } c = madd(c, n, out);
  /* carried at a run it swings a little on its strap and bumps on the back */
  const s = W.sw; if (s) { const sdv = cross(n, g); g = norm(madd(g, sdv, s[0])); c = madd(madd(c, n, s[1]), sdv, s[0] * .12) }
  /* they lie on their back: it has slid round to lie on the ground beside them */
  const f = W.lie || 0; if (f > .001) {
    const lx = norm(wornDir(B, {w: [1, 0, 0, 0], b: [2, 0, 0, 0]}, [-sd, 0, 0])), up = norm(wornDir(B, {w: [1, 0, 0, 0], b: [2, 0, 0, 0]}, [0, 1, 0])), c1 = madd(c, lx, .31); let g1 = norm([up[0] + lx[0] * .12, 0, up[2] + lx[2] * .12]);
    const h = z => { const q = madd(c1, g1, z); return gearGnd(e, q[0], q[2], q[1]) + L.th + .006 }, h0 = h(-.35), h1 = h(.35); c1[1] = (h0 + h1) / 2; g1 = norm([g1[0], (h1 - h0) / .7, g1[2]]);
    c = mix3(c, c1, f); g = norm(mix3(g, g1, f)); n = norm(mix3(n, [0, 1, 0], f)); n = norm(madd(n, g, -dot(n, g)));
  } else if (e.state != 'ok' || e.prone || e.rig.sit > .2) { const z = [-.4, .4].map(t => { const q = madd(c, g, t); return gearGnd(e, q[0], q[2], q[1]) + L.th - q[1] }), u = max(0, z[0], z[1]); if (u > 0) c = g[1] > .55 ? madd(c, g, u / g[1]) : add(c, [0, u, 0]) }   // (sitting: it is pushed up through the sling)
  const x = mul(n, L.flip ? sd : -sd), M = spec && spec.flat ? [...cross(n, g), ...n, ...g] : [...x, ...cross(g, x), ...g], mid = (L.z0 + L.z1) / 2;
  return {p: madd(c, g, -mid + .02 - (L.dn || 0)), q: m3q(M), n, g, c};
}
const headAt = (e, spec) => { const h = e.rig.k || 1, B = e.rig.B, p = wornAt(B, {p: add(HJ.hea, spec.o), w: [1, 0, 0, 0], b: [4, 0, 0, 0]}), d = v => wornDir(B, {w: [1, 0, 0, 0], b: [4, 0, 0, 0]}, v), y = d([0, 1, 0]), z = d([0, 0, 1]); return {p, q: m3q([...cross(y, z), ...y, ...z]), s: [h, h, h]} };
function placeOf(e, it, spec) {
  if (!spec || spec.at == 'pocket') { const T = beltAt(e, {a: 80}, -.02); return T && {...T, gone: 1} }
  return spec.at == 'head' ? headAt(e, spec) : spec.at == 'back' || spec.k == 'rod' && !e.back && (beltFit(e.ap) || {}).tent ? backAt(e, it.k, spec) : spec.k ? rodAt(e, it, spec) : beltAt(e, spec, spec.d || 0);
}

/* ---------- moving between the hand and its place ---------- */
const GMT = {back: .62, belt: .42, head: .5, pocket: .4};
/* what one person's things are doing: made on first sight, then followed frame by frame */
function gearSt(e) { return e._wg || (e._wg = {t: T0, mv: {}, first: 1, sw: null, lie: 0, as: 0}) }
/* u 0 at its place, 1 in the hand; to: where it is going */
function gearMove(W, k, to, from) { let m = W.mv[k]; if (!m) { if (from == null) return null; m = W.mv[k] = {u: from, to} } m.to = to; return m }
/* does the hand that holds the tool have to let go of it for now, and it goes to its place? */
function gearAside(e) {
  const t = e.tool; if (!t || e.mon || !alive(e)) return false; const h = e.hold || [], i = h[1] && h[1].r == 'tool' ? 1 : h[0] && h[0].r == 'tool' ? 0 : -1; if (i < 0) return false;
  if (e.rig.phK > .3 && typeof phHand == 'function' && i == phHand(e) || typeof phMine == 'function' && phMine(e, i)) return true;
  if (e.use && t.k != 'tq' && /^(self|treat)$/.test(e.use.k)) return true;
  if (e.wsw && !e.aim) return true;
  return false;
}
/* (11-rig) the hand holding the tool is free meanwhile */
const gearFree = (e, i) => { const W = e._wg; if (!W || !(W.as < .5) || W.asOn !== true) return false; const h = (e.hold || [])[i]; return !!h && h.r != 'light' };
/* (11-rig) a hand on its way to a thing's place: {p: there, k: how much}, in the rig's own scale */
function gearReach(e, i, lk) {
  const r = e._wg && e._wg.rch; if (!r || r.i != (e.mir ? 1 - i : i) || !(r.k > .01)) return null;
  /* in your own view a hand goes for your back past the lower corner of the picture, not through your eyes */
  if (r.bk && e.fpv && lk != null) return {...r, p: e.rig.ownView(e, lk).at((i ? 1 : -1) * .92, -1.55, .36), low: 1};
  return e.mir ? {...r, p: [-r.p[0], r.p[1], r.p[2]]} : r }
/* once a frame, before anything of it is drawn */
function gearStepView(e) {
  const W = gearSt(e); if (W.t === T0 && !W.first) return W; const dt = clamp(T0 - W.t, 0, .1), first = W.first || T0 - W.t > 1.5; W.t = T0; W.first = 0;
  const p = e.pk || {}, now = {back: e.back ? e.back.id : 0, med: min(2, p.med | 0), tq: min(2, p.tq | 0), am: (p.rv | 0) > POCKET.rv || (p.sg | 0) > POCKET.sg ? 1 : 0, nvg: e.nvg ? e.nvg.id : 0, helm: e.helm ? e.helm.id : 0, tool: e.tool ? e.tool.id : 0}, o = W.now, live = e.state == 'ok' && !first && o, M = W.mv;
  if (live) {
    if (now.back && now.back != o.back) M.back = {u: 1, to: 0, at: 'back'};
    if (now.tool && now.tool != o.tool && now.tool == o.back) { W.as = 0; W.fast = 1 }
    for (const k of ['med', 'tq']) if (now[k] > o[k]) M[k + (now[k] - 1)] = {u: 1, to: 0, at: 'belt'};
    if (now.am > o.am) M.am = {u: 1, to: 0, at: 'belt'};
    for (const k of ['nvg', 'helm']) if (now[k] && now[k] != o[k]) M[k] = {u: 1, to: 0, at: 'head'};
  } else if (first) { W.mv = {}; W.as = gearAside(e) ? 0 : 1 }
  W.now = now;
  /* the kit or the band you treat a wound with comes off the belt into your hands, and what is left goes back */
  const u = e.use && /^(self|treat)$/.test(e.use.k) ? e.use : null; if (u && live) { const k = !(e.tool && e.tool.k == 'tq') && (now.med && !(u.tq) ? 'med' + (now.med - 1) : now.tq ? 'tq' + (now.tq - 1) : null); if (k) { const m = M[k] || (M[k] = {u: 0, to: 1, at: 'belt'}); m.to = 1; m.use = 1 } }
  let r = null; const main = mainHand(e), sp = e.rig.sp || 0;
  for (const k in M) { const m = M[k]; if (m.use && !u) { m.use = 0; m.to = 0 } const v = dt / (GMT[m.at] || .4); m.u = m.to > m.u ? min(1, m.u + v) : max(0, m.u - v); if (m.u <= 0 && m.to <= 0) { delete M[k]; continue } if (!m.use || m.u < .7) r = {k: bell(m.u), key: k, i: main} }
  /* the tool, put aside and taken again */
  const as = gearAside(e), it = e.tool, sp_ = it && (GEAR[it.k] || GEAR.rock); W.asOn = as; if (it && !first) { const v = dt / (GMT[sp_.at] || .4), a0 = W.as; W.as = as ? max(0, W.as - v) : min(1, W.as + v); if (W.as != a0 && W.as > 0 && W.as < 1) { const h = e.hold || []; r = {k: bell(W.as), key: 'tool', i: h[0] && h[0].r == 'tool' ? 0 : 1} } } else if (!it) W.as = 1;
  W.rch = null; if (r && gearOn(e)) {
    const T = r.key == 'tool' ? placeOf(e, it, sp_) : gearPlace(e, r.key);
    if (T) { let q = T.p; if (T.n && T.g) { /* over the shoulder for what is on the back: the hand goes up behind the neck */ q = add(T.p, add(mul(T.g, (LONG.shotgun.z1 - .12)), mul(T.n, .02))) } W.rch = {i: r.i, k: r.k, p: mul(q, 1 / (e.rig.k || 1)), w: q, bk: T.n && T.g ? 1 : 0} }
  }
  /* swinging and bumping at a run, by the steps; heard on each step */
  const A = smooth(2, 5.6, sp) * (e.ground === false ? .4 : 1), ph = (e.rig.ph || 0) * TAU * 2, n = gearCount(e); if (n && e.state == 'ok') { const s0 = W.sw || (W.sw = [0, 0]); s0[0] = damp(s0[0], A * .055 * sin(ph * .5 + .6), 14, dt); s0[1] = damp(s0[1], A * .014 * abs(sin(ph * .5)), 18, dt); const b = floor((e.rig.ph || 0) * 2); if (W.b != null && b != W.b && A > .25 && G.phase == 'play') sfx('gear', e.pos, A * (.35 + .13 * min(5, n)), {id: e.id}); W.b = b } else W.sw = null;
  /* on their back */
  if (e.back || it && as) { let k = 0; if (e.state != 'ok' && gearOn(e)) { const b = wornDir(e.rig.B, {w: [1, 0, 0, 0], b: [2, 0, 0, 0]}, [0, 0, -1]); const c = e.rig.W.che; k = smooth(-.35, -.8, b[1]) * smooth(.62, .42, c[1] - gearGnd(e, c[0], c[2], c[1])) /* (held up in the air it stays on the back) */ } W.lie = first ? k : damp(W.lie, k, 7, dt) }
  return W;
}
const bell = u => smooth(0, .42, u) * smooth(1, .5, u);
/* the hand for the tool, the one for the light, and whether the best arm is lost or broken (the other is clumsier) */
const offHand = e => { const m = mainSide(e) > 0 ? 1 : 0; return okL(e, 1 - m) ? 1 - m : m }, wrongHand = e => !e.mon && !okL(e, mainSide(e) > 0 ? 1 : 0);
const mainHand = e => { const m = mainSide(e) > 0 ? 1 : 0; return okL(e, m) ? m : 1 - m };
const gearCount = e => { const p = e.pk || {}; return (e.back ? 2 : 0) + min(2, p.med | 0) + min(2, p.tq | 0) * .5 + ((p.rv | 0) + (p.sg | 0) * 2 > 4 ? 1 : 0) };
const gearSpec = k => k == 'back' ? GEAR.back : k == 'nvg' || k == 'helm' ? GEAR[k] : k == 'am' ? GEAR.ammo : k.startsWith('med') ? GEAR.med[+k[3]] : GEAR.tq[+k[2]];
const gearPlace = (e, k) => placeOf(e, k == 'back' ? e.back || {k: 'shotgun'} : {k}, gearSpec(k));
/* between its place T and the hand H ({p, q}) at u; a thing for the back goes over the shoulder, not through the chest */
function gearBetween(e, T, H, u) {
  /* your own view: it comes up from below the picture beside you, muzzle ahead, and goes the same way: never past your eyes */
  if (T && T.g && e.fpv) { const f = smooth(.44, .95, u); if (u < .44) return T; const D = CAMV.D, U = CAMV.up || [0, 1, 0], g = qRot(H.q, [0, 0, 1]), g1 = norm(add(mul(D, 1), mul(U, -.55))), q1 = dirQ(g1); void g; return {p: add(H.p, add(mul(U, -.42 * (1 - f)), mul(D, -.10 * (1 - f)))), q: qSl(q1, H.q, f), s: T.s} }
  const f = smooth(.30, .62, u); if (f <= 0) return T; if (f >= 1 || !T) return H; let p = mix3(T.p, H.p, f);
  if (T.g) { const s = mainHand(e) ? 'R' : 'L', sh = e.rig.W['sh' + s], lf = e.rig.W.lf; if (sh && lf) { const c = add(sh, add(mul(lf, (s == 'R' ? -1 : 1) * .22), [0, .16, 0])), k = 4 * f * (1 - f); p = mix3(p, sub(c, mul(qRot(qSl(T.q, H.q, f), [0, 0, 1]), .12)), k * .7) } }
  return {p, q: qSl(T.q, H.q, f), s: T.s};
}
/* the thing in hand i as it is drawn (85 heldProps): in the hand, at its place, or on its way; null: in a pocket */
function gearHeld(e, i, it, H) {
  const W = gearStepView(e); if (it !== e.tool || W.as >= 1) return H; const T = placeOf(e, it, GEAR[it.k] || GEAR.rock); if (!T) return H;
  if (T.gone) { const f = smooth(.35, .6, W.as); if (f <= 0) return null; const s = H.s || [1, 1, 1]; return {...H, p: mix3(T.p, H.p, f), s: s.map(x => x * (.4 + .6 * f))} }
  return {...H, ...gearBetween(e, T, H, W.as), s: H.s};
}
/* the first-aid case you work from stands on the ground at your knee, where both hands get at it */
function kitDown(e) {
  const f = [sin(e.yaw), 0, cos(e.yaw)], k = sizeOf(e), p = add(e.pos, mul(add(mul(f, .50), mul([-f[2], 0, f[0]], .34 * mainSide(e))), k)), z = norm(add(mul(f, -1), mul([-f[2], 0, f[0]], -.35 * mainSide(e))));
  p[1] = gearGnd(e, p[0], p[2], p[1]) + .097; return {p, q: m3q([...cross([0, 1, 0], z), 0, 1, 0, ...z])};
}
/* everything stored, for the prop list; every frame for everyone, the dead too */
const wornL = (m, T, s, ts = 1) => ({m, p: T.p, q: T.q, s: s || T.s, ts});
function wornGear(e, props) {
  if (!gearOn(e)) return; const W = gearStepView(e), P = e.rig.W, p = e.pk || {}, me = e === CAMV.hide; W.L = [];
  const put = (k, m, T, s, off) => {
    if (!T) return null; const mv = W.mv[k]; if (mv) { const h = mainHand(e) ? 'R' : 'L', ha = P['ha' + h], g = P['gr' + h] || [0, 1, 0]; if (ha) { const H_ = mv.use && k.startsWith('med') ? kitDown(e) : {p: ha, q: dirQ(norm(g))}; T = {...T, ...gearBetween(e, T, H_, mv.u)} } }
    const q = off ? {...T, p: add(T.p, qRot(T.q, off))} : T; props.push(wornL(m, q, s)); W.L.push(k); return T;
  };
  /* on the belt: the first-aid case in its cradle, white cross outward; the tourniquet in its elastic loop; the pouch */
  let belt = 0;
  for (let i = 0; i < min(2, p.med | 0); i++) { const T = beltAt(e, GEAR.med[i], .004); if (T) { put('med' + i, 'gmed', T); belt = 1 } }
  for (let i = 0; i < min(2, p.tq | 0); i++) { const T = beltAt(e, GEAR.tq[i], .004); if (T) { put('tq' + i, 'gtq', T); belt = 1 } }
  const rv = max(0, (p.rv | 0) - POCKET.rv), sg = max(0, (p.sg | 0) - POCKET.sg); if (rv || sg) { const T = beltAt(e, GEAR.ammo, .004), f = clamp(rv / 18 + sg / 8, .12, 1); if (T) { put('am', 'gpouch', T, [1, 1, .55 + .5 * f]); belt = 1 } }
  /* a revolver has its holster at the hip, full or empty */
  if (e.tool && e.tool.k == 'revolver') { const T = beltAt(e, GEAR.revolver, .004); if (T) { props.push(wornL('gholster', T, [mainSide(e), 1, 1])); belt = 1 } }
  W.belt = belt; { const F = belt && beltFit(e.ap); W.tent = F && F.tent ? 1 : 0 }
  if (e.back) { const T = backAt(e, e.back.k, GEAR.back); if (T) { const t = put('back', IM[e.back.k] || e.back.k, T); W.bk = {T: t, k: e.back.k} } else W.bk = null } else if (e.tool && W.as < .3 && LONG[e.tool.k]) { const T = backAt(e, e.tool.k, GEAR[e.tool.k]); W.bk = T ? {T, k: e.tool.k} : null } else W.bk = null;
  if (!e.headless && !me) for (const k of ['nvg', 'helm']) if (e[k]) put(k, k, headAt(e, GEAR[k]));
}

/* ---------- straps ---------- */
/* the belt, the sling, and the ends of what was torn off (15s wornLaces) */
function gearLaces(e, cam, d) {
  const W = e._wg; if (!W || !gearOn(e)) return; const B = e.rig.B, br = e.rig.bre || 0, A = e.ap, sd = mainSide(e), step = d > 9 ? 2 : 1;
  if (W.belt || e.gt & 14) { const F = beltFit(A); if (F && F.tent) for (const Z of F.Z) laceStrap(Z.map(q => wornAt(B, q, q.cloth ? .004 : .002, br)), Z.map(q => wornDir(B, q, q.n)), .017, .003, 2); else if (F) { const P = [], N = []; for (let i = 0; i <= F.Q.length; i += step) { const q = gearQ(e, F.Q[i % F.Q.length], 0); P.push(wornAt(B, q, A.ol == 7 ? .009 : q.cloth ? .004 : .002, br)); N.push(wornDir(B, q, q.d)) } laceStrap(P, N, .019, .0035, 2) } }
  const F = W.bk || e.gt & 1 ? backFit(A, sd) : null; if (F && F.Q && !e.torn) {
    const n = F.Q.length, pt = i => { const q = F.Q[i]; return [wornAt(B, q, (q.cloth ? .0075 : .004) + .03 * smooth(.05, .5, q.hang), br), wornDir(B, q, q.n)] };
    if (W.bk && W.bk.T && !(W.mv.back && W.mv.back.u > .35)) {
      const L = LONG[W.bk.k] || LONG.shotgun, T = W.bk.T, at = z => add(T.p, qRot(T.q, [0, z > 0 ? .034 : -.02, z])), P = [], N = [], lie = W.lie || 0;
      /* it leaves the gun straight for the shoulder and comes back to it from the hip: what lies beyond its two ends on the back is not used */
      const nr = (q, a, b) => { let k = a, bd = 9; for (let i = a; i < b; i++) { const d = dist(pt(i)[0], q); if (d < bd) { bd = d; k = i } } return k }, h = n >> 1 ; let i0 = min(h - 2, nr(at(L.s[1]), 0, h) + 1), i1 = max(h + 2, nr(at(L.s[0]), h, n));
      const S_ = F.slit; if (S_) { i0 = min(i0, S_[0] - 1); i1 = max(i1, S_[1] + 1) }
      P.push(at(L.s[1])); N.push(pt(i0)[1]); for (let i = i0; i < i1; i += S_ ? 1 : step) { const [q, m] = pt(i); if (S_ && i > S_[0] && i < S_[1]) continue; if (S_ && i == S_[1]) { slitEnd(P, N); laceStrap(P, N, .017, .003, 2); P.length = N.length = 0 } P.push(q); N.push(m); if (S_ && i == S_[1] && i1 - i > 1) slitEnd([pt(i + 1)[0], q], [m, m]) } P.push(at(L.s[0])); N.push(pt(i1 - 1)[1]);
      laceStrap(P, N, .017, .003, 2);
    } else if (e.gt & 1) { /* torn: what is left hangs from the shoulder, front and back */
      let c = 0; for (let i = 1; i < n; i++) if (F.Q[i].p[1] > F.Q[c].p[1]) c = i;
      for (const [dir, run, l, s] of [[1, .15, .21, 0], [-1, .07, .19, 2.1]]) { const P = [], N = []; let L = 0; for (let i = clamp(c - dir, 0, n - 1); i >= 0 && i < n && L < run + .06; i += dir) { const [q, m] = pt(i); if (P.length) L += dist(q, P[P.length - 1]); P.push(q); N.push(m) } tornEnd(e, P, N, l, s) }
    }
  }
  if (e.gt & 12) { const F2 = beltFit(A); if (F2) for (const [bit, a, l] of [[4, 100, .13], [8, -100, .15]]) if (e.gt & bit) { const q = gearQ(e, beltSpot(F2, -a * sd), 0), P = [wornAt(B, q, .004, br)], N = [wornDir(B, q, q.n)]; tornEnd(e, P, N, l, a) } }
}
/* the bound slit a strap goes into, across its last point */
function slitEnd(P, N) { const q = P[P.length - 1], n = N[N.length - 1], t = norm(sub(q, P[P.length - 2])), x = norm(cross(n, t)), c = madd(q, n, .0015); laceStrap([-1, 0, 1].map(k => madd(c, x, k * .029)), [n, n, n], .0085, .0036, 3) }
/* the loose end of a torn strap: hangs straight down from where it still holds, swinging, and lies on the ground */
function tornEnd(e, P, N, l, s) {
  let p = P[P.length - 1]; const n0 = N[N.length - 1], n = 6, v = e.vel || [0, 0, 0], sw = sin(T0 * 5.1 + s + (e.seed || 0)) * (.05 + .05 * min(5, e.rig.sp || 0));
  for (let i = 1; i <= n; i++) { const k = i / n, d = norm([-v[0] * .10 * k + n0[0] * (.30 - .22 * k) + sw * k * n0[2], -1, -v[2] * .10 * k + n0[2] * (.30 - .22 * k) - sw * k * n0[0]]); p = madd(p, d, l / n); const g = gearGnd(e, p[0], p[2], p[1]) + .006; if (p[1] < g) p = [p[0] + n0[0] * .02, g, p[2] + n0[2] * .02]; P.push(p); N.push(norm(madd(n0, d, -dot(n0, d)))) }
  laceStrap(P, N, .017, .003, 4, {end: 1});
}

/* ---------- meshes: x to the wearer's left, y up, z out; the middle of its back at the origin ---------- */
/* a box with soft edges, its top smaller or larger by t */
function softBox(m, c, h, r, mat, t = 1) { const [x, y, z] = h, R = (sx, sy) => [[-x + r, -y], [x - r, -y], [x, -y + r], [x, y - r], [x - r, y], [-x + r, y], [-x, y - r], [-x, -y + r]].map(([a, b]) => [a * sx, b * sy]);
  const L = [[R(.97, .97), 0], [R(1, 1), r * .8], [R(1, 1), 2 * z - r], [R(1 - r / x * .7, 1 - r / y * .7), 2 * z - r * .25], [R(1 - r / x * 1.5, 1 - r / y * 1.5), 2 * z]], b = m.n, k = 8;
  for (let j = 0; j < L.length; j++) for (let i = 0; i < k; i++) { const [q, d] = L[j], a = q[(i + k - 1) % k], e = q[(i + 1) % k], n = norm([e[1] - a[1], a[0] - e[0], [0, 0, .25, 1.6, 9][j] * .03]); m.vt([c[0] + q[i][0] * (q[i][1] > 0 ? t : 1), c[1] + q[i][1], c[2] + d], n, i / k * (x + y) * 4 * 3, d * 6 + j * .02, 1, 0, mat) }
  for (let j = 0; j + 1 < L.length; j++) for (let i = 0; i < k; i++) { const a = b + j * k + i, e = b + j * k + (i + 1) % k; m.i.push(a, e, a + k, e, e + k, a + k) }
  const q = L[L.length - 1], ci = m.vt([c[0], c[1], c[2] + q[1] + .0004], [0, 0, 1], 0, 0, 1, 0, mat); for (let i = 0; i < k; i++) m.i.push(b + (L.length - 1) * k + i, b + (L.length - 1) * k + (i + 1) % k, ci) }
function wornGearMeshes() {
  const M = () => new Mesh(), bx = (m, c, h, mat) => box(m, c, h, I3, mat);
  /* the first-aid case (the same one that lies in the woods, 39b-gear): red, a white cross, a handle on top, held to
     the belt by two straps */
  const a = M(); softBox(a, [0, -.045, 0], [.078, .054, .031], .012, 33); bx(a, [0, -.045, .0625], [.011, .032, .0008], 25); bx(a, [0, -.045, .0625], [.032, .011, .0008], 25); bx(a, [0, -.045, .031], [.0795, .055, .0016], 21);
  a.tube([[-.026, .008, .031], [-.021, .022, .031], [.021, .022, .031], [.026, .008, .031]], [.0048, .0048, .0048, .0048], 7, 21);
  for (const s of [-1, 1]) { bx(a, [s * .052, -.045, .0632], [.0085, .056, .0012], 24); bx(a, [s * .052, .0105, .031], [.0085, .0012, .033], 24); bx(a, [s * .052, .000, .0655], [.0105, .008, .0022], 21); bx(a, [s * .052, .012, -.001], [.0085, .024, .0035], 24) }
  /* the tourniquet: folded into a flat bundle, upright in an elastic loop, its rod in front */
  const t = M(); for (let i = 0; i < 4; i++) { const z = .009 + i * .0062, o = (i & 1) * .004; t.tube([[0, -.066 + o, z], [0, -.012, z + .0006], [0, .048 - o, z]], [.0165, .0172, .0165], 8, 24, {cap: 24, ur: 1, flare: (k, r) => .22 + .78 * abs(cos(r))}) }
  t.tube([[0, -.056, .0345], [0, .040, .0345]], [.0050, .0050], 8, 20, {cap: 20}); softBox(t, [0, -.010, 0], [.0215, .0135, .0205], .006, 21); bx(t, [0, .012, -.0005], [.0135, .020, .003], 21);
  /* the ammunition pouch: canvas, a flap with a strap and a stud */
  const c = M(); softBox(c, [0, -.036, 0], [.046, .040, .0225], .011, 31); softBox(c, [0, -.013, .0015], [.0475, .0195, .0235], .009, 31); bx(c, [0, -.030, .0475], [.0075, .022, .0014], 21); c.tube([[0, -.044, .048], [0, -.044, .0515]], [.0042, .0036], 10, 26, {cap: 26}); for (const s of [-1, 1]) bx(c, [s * .026, .010, -.0005], [.0085, .022, .003], 31);
  /* a holster: a leather sleeve that narrows to the muzzle, open at the top, a strap over the hammer */
  const h = M(); h.tube([[0, .028, .022], [0, -.02, .023], [.004, -.10, .020], [.008, -.175, .018], [.010, -.190, .017]], [.035, .034, .026, .0185, .013], 14, 32, {ur: 1, cap: 21, flare: (k, r) => .62 + .38 * abs(cos(r))}); bx(h, [0, .022, -.0005], [.020, .040, .003], 32);
  return {gmed: a.build(), gtq: t.build(), gpouch: c.build(), gholster: h.build()};
}

/* ---------- a strap torn off (39d gearRip): what you hear, see and feel ---------- */
function ripFx(ev) {
  const e = G.ents.find(x => x.id == ev.id), m = G.me, own = m && m.id == ev.id, k = ev.k, d = ev.d || [0, 0, 0];
  sfx('strap', ev.p, 1); if (k == 'am') sfx('spill', ev.p, 1); if (k == 'helm') sfx('clang', ev.p, .8); if (k == 'shotgun') sfx('knock', ev.p, .5);
  /* threads and dust off the webbing; loose rounds glint as they scatter */
  for (let i = 0; i < 9; i++) part({p: add(ev.p, [(random() - .5) * .16, (random() - .5) * .16, (random() - .5) * .16]), v: add(mul(d, 1.5 + random() * 2), [(random() - .5) * 2, random() * 1.6, (random() - .5) * 2]), g: 4, life: .5 + random() * .6, s: .008 + random() * .012, t: 3, c: [.05, .048, .036, .8]});
  if (k == 'am') for (let i = 0; i < 12; i++) part({p: [...ev.p], v: add(mul(d, 1 + random() * 3), [(random() - .5) * 3, 1 + random() * 2.4, (random() - .5) * 3]), g: 9, life: .7 + random() * .5, s: .007, t: 2, c: [1.5, 1.05, .45, 1]});
  if (own) { FX.shake = max(FX.shake, .5 + .2 * min(1.4, ev.n || 1)); rumble(.8, 160) } else if (m && dist(m.pos, ev.p) < 6) FX.shake = max(FX.shake, .16);
}
