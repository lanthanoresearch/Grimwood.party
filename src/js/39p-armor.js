/* ===== Body armour: a rare find (owner message 146; docs/work/legendary.md) =====
   One suit, seldom, in an old crate far from the start (39q). It is worn over the shirt; a coat comes off for it (39e apOn). It is
   heavy: slower, sooner out of breath, louder, and it pulls down in deep water. It takes blows and shots, and comes apart as it does.
   e.amr {id, k: 'armor', a: [chest, back, left arm, right arm, left leg, right leg]}, each 0 to 100: what it can still take.
   What it does in a fight: 88q-armor-blows. This part: what is seen. Everybody draws it from those six numbers, so nothing else is sent.
   Every piece hangs on one bone of the body (39n boneAt), made to the body's own girth in steps (ARM_STEP). Lengths are metres on
   the resting body, its left is +x. */
const ARM_FULL = [100, 100, 100, 100, 100, 100], ARM_STEP = .34;
const armOn = e => !!(e && e.amr && e.amr.a);
const armSum = a => a ? a.reduce((s, v) => s + max(0, v), 0) : 0;
/* the pieces: [name, bone, which of the six, it is there while more than this is left]. A blow too many and the next one falls off */
const ARM_BITS = [['breast', 2, 0, 0], ['belly', 1, 0, 50], ['back', 2, 1, 0], ['shL', 5, 2, 60], ['armL', 5, 2, 30], ['foreL', 6, 2, 0], ['shR', 8, 3, 60], ['armR', 8, 3, 30], ['foreR', 9, 3, 0], ['thL', 11, 4, 50], ['shinL', 12, 4, 0], ['thR', 14, 5, 50], ['shinR', 15, 5, 0]];
const armBits = a => ARM_BITS.filter(q => a[q[2]] > q[3]);
const ARM_AT = {0: 'pel', 1: 'spi', 2: 'che', 5: 'shL', 6: 'elL', 8: 'shL', 9: 'elL', 11: 'hiL', 12: 'knL', 14: 'hiL', 15: 'knL'};
const armPivot = b => { const p = HJ[ARM_AT[b]]; return b == 8 || b == 9 || b == 14 || b == 15 ? [-p[0], p[1], p[2]] : [...p] };

/* a curved plate: P(u, v), u and v 0 to 1, out(u, v) the way it faces; steel outside, a dark lining inside, a rolled edge all round */
function armShell(m, P, out, nu, nv, o = {}) {
  const t = o.t ?? .0042, lay = o.lay ?? 46, G = [], N = [], ds = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = P(u, v), a = sub(P(min(1, u + ds), v), P(max(0, u - ds), v)), b = sub(P(u, min(1, v + ds)), P(u, max(0, v - ds)));
    let n = norm(cross(a, b)); if (dot(n, out(u, v)) < 0) n = mul(n, -1); G.push(p); N.push(n);
  }
  const w = nu + 1, at = (i, j) => j * w + i, quad = (a, b, c, d, n) => { const A = i => m.v.slice(i * 12, i * 12 + 3), f = cross(sub(A(b), A(a)), sub(A(c), A(a))); dot(f, n) >= 0 ? m.i.push(a, b, c, a, c, d) : m.i.push(a, c, b, a, d, c) };
  const base = m.n; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = at(i, j); m.vt(madd(G[k], N[k], t), N[k], i / nu * (o.uu || 1.2), (.32 + .42 * (2 * j / nv - 1) ** 4), 1, 0, lay) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) quad(base + at(i, j), base + at(i + 1, j), base + at(i + 1, j + 1), base + at(i, j + 1), N[at(i, j)]);
  const in_ = m.n; for (let k = 0; k < G.length; k++) m.vt(G[k], mul(N[k], -1), .5, .5, .7, 0, 24);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) quad(in_ + at(i, j), in_ + at(i + 1, j), in_ + at(i + 1, j + 1), in_ + at(i, j + 1), mul(N[at(i, j)], -1));
  /* the edge: a thin steel roll right round */
  const L = []; for (let i = 0; i < nu; i++) L.push([i, 0]); for (let j = 0; j < nv; j++) L.push([nu, j]); for (let i = nu; i > 0; i--) L.push([i, nv]); for (let j = nv; j > 0; j--) L.push([0, j]);
  const E = L.map(([i, j]) => madd(G[at(i, j)], N[at(i, j)], t * .5)), r = o.roll ?? .0034, b0 = m.n, S = 6, n = E.length;
  for (let q = 0; q <= n; q++) { const k = q % n, d = norm(sub(E[(k + 1) % n], E[(k + n - 1) % n])), nn = N[at(...L[k])], x = norm(cross(d, nn)); for (let s = 0; s <= S; s++) { const a = s / S * TAU, z = add(mul(nn, cos(a)), mul(x, sin(a))); m.vt(madd(E[k], z, r), z, s / S, q * .2, 1, 0, 20) } }
  for (let q = 0; q < n; q++) for (let s = 0; s < S; s++) { const a = b0 + q * (S + 1) + s; quad(a, a + 1, a + S + 2, a + S + 1, m.v.slice(a * 12 + 3, a * 12 + 6)) }
}
/* the trunk as it is drawn with a shirt on: how far out at angle a (0 ahead), height y, build b (buildOf). Measured on the body model */
function armTrunk(a, y, b) {
  const h = max(0, b) / 1.7, t = max(0, -b) / 1.7, lo = smooth(1.20, 1.10, y), F = .160 + .006 * smooth(1.2, 1.28, y) - .040 * smooth(1.33, 1.43, y) + h * lerp(.040, .100, lo) - t * .026, W = .196 + h * lerp(.038, .062, lo) - t * .014, K = .091 - .012 * smooth(1.34, 1.43, y) + h * lerp(.036, .046, lo) - t * .010;
  const s = abs(sin(a)), c = cos(a), D = c > 0 ? F : K, p = c > 0 ? 2.5 : 2.6; return pow(pow(s / W, p) + pow(abs(c) / D, p), -1 / p);
}
/* a limb: along from joint A to B, the middle of the flesh c off the bone, the half girths r (across, ahead), both given at the top and the foot */
function armLimb(m, A, B, sd, o, nu = 14, nv = 8) {
  const a = [A[0] * sd, A[1], A[2]], d = norm(sub([B[0] * sd, B[1], B[2]], a)), l = dist(A, B), z = norm(sub([0, 0, 1], mul(d, d[2]))), x = mul(norm(cross(z, d)), Math.sign(cross(z, d)[0]) * sd || sd);   // x: away from the middle of the body, z: ahead
  const f = (u, v) => { const q = lerp(o.v[0], o.v[1], v), an = o.a + (u - .5) * o.w, k = [0, 1].map(i => lerp(o.r[0][i], o.r[1][i], v)), g = 1 + (o.flare || 0) * pow(abs(v * 2 - 1), 4); return [q, sin(an) * k[0] * g + lerp(o.c[0][0], o.c[1][0], v), cos(an) * k[1] * g + lerp(o.c[0][1], o.c[1][1], v), an] };
  const P = (u, v) => { const [q, p, w] = f(u, v), y = o.bow ? o.bow * sin(u * PI) : 0; return add(add(madd(a, d, q * l + y), mul(x, p)), mul(z, w)) };
  armShell(m, P, (u, v) => { const an = f(u, v)[3]; return add(mul(x, sin(an)), mul(z, cos(an))) }, nu, nv, o);
  return {a, d, l, x, z, P};
}
const armStrap = (m, L, w = .012) => { for (let i = 0; i < L.length - 1; i++) { const p = mix3(L[i], L[i + 1], .5), g = norm(sub(L[i + 1], L[i])), y = [0, 1, 0]; rbox(m, p, [w, .0022, dist(L[i], L[i + 1]) / 2 + .003], .001, 24, dirQM(g, abs(g[1]) > .9 ? [0, 0, 1] : y), 1) } };
/* one piece, about its own bone's joint */
function armPiece(k, b) {
  const m = new Mesh(), h = max(0, b) / 1.7, t = max(0, -b) / 1.7, sd = /R$/.test(k) ? -1 : 1, q = k.replace(/[LR]$/, ''), R = (a, y, x = 0) => { const r = armTrunk(a, y, b) + x; return [sin(a) * r, y, cos(a) * r] };
  const rnd_ = (u, v) => [sin((u - .5) * 2.9), 0, cos((u - .5) * 2.9)], J = HJ, g = 1 + .13 * h - .14 * t;
  if (q == 'breast') {
    /* to the waist, cut out for the arms and the neck, a ridge down the middle, two bands across */
    const Y = (u, v) => { const s = abs(u * 2 - 1); return lerp(1.135, 1.405 - .035 * smooth(.35, 0, s) - .075 * smooth(.62, 1, s), v) }, A = (u, v) => (u - .5) * 2 * lerp(1.36, .86, smooth(.45, 1, v));
    armShell(m, (u, v) => { const y = Y(u, v), a = A(u, v); return R(a, y, .012 + .010 * exp(-a * a * 9) * smooth(0, .5, v) - .004 * v) }, (u, v) => [sin(A(u, v)), 0, cos(A(u, v))], 30, 14, {uu: 2.4, t: .005});
    for (const y of [1.175, 1.215]) { const L = []; for (let i = 0; i <= 20; i++) L.push(R(lerp(-1.2, 1.2, i / 20), y, .0175 + .010 * exp(-(lerp(-1.2, 1.2, i / 20) ** 2) * 9) * smooth(1.135, 1.27, y))); m.tube(L, L.map(() => .0036), 6, 20, {cap: 20}) }
    for (const s of [-1, 1]) for (const [a, y] of [[.95, 1.15], [.62, 1.365], [1.18, 1.27]]) { const p = R(a * s, y, .018); lathe(m, p, [[0, .006], [.002, .0052], [.003, .003], [.0033, .0002]], 10, 20, rotYXZ(a * s, 0, 0)) }
    /* the straps over the shoulders to the back plate, and round the ribs */
    for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 8; i++) { const v = i / 8, a = v * PI; L.push([s * lerp(.103, .095, v), 1.385 + .092 * sin(a) + .012 * (1 - v), lerp(.128 + .02 * h - .015 * t, -.112 - .02 * h, v)]) } armStrap(m, L, .017) }
    for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 6; i++) L.push(R(s * lerp(1.22, 1.98, i / 6), 1.20, .012)); armStrap(m, L.map(p => p), .010) }
  } else if (q == 'belly') {
    /* three bands, one under the other, that give when they bend */
    for (let k = 0; k < 3; k++) { const y = 1.132 - k * .036, w = 1.18 - k * .06; armShell(m, (u, v) => { const a = (u - .5) * 2 * w; return R(a, y - .046 * v - .010 * exp(-a * a * 3), .015 - .003 * k + .003 * v) }, (u, v) => { const a = (u - .5) * 2 * w; return [sin(a), 0, cos(a)] }, 20, 3, {uu: 1.8, roll: .0026}) }
  } else if (q == 'back') {
    const A = (u, v) => PI + (u - .5) * 2 * lerp(1.22, .82, smooth(.5, 1, v));
    armShell(m, (u, v) => { const s = abs(u * 2 - 1); return R(A(u, v), lerp(1.11, 1.43 - .02 * smooth(.35, 0, s) - .07 * smooth(.6, 1, s), v), .012 + .012 * smooth(.55, 1, v)) }, (u, v) => [sin(A(u, v)), 0, cos(A(u, v))], 26, 12, {uu: 2.2, t: .005});
    for (const x of [-.05, .05]) { const L = []; for (let i = 0; i <= 8; i++) { const y = lerp(1.12, 1.36, i / 8); const r = armTrunk(PI - x * 3, y, b) + .020; L.push([x, y, -r]) } m.tube(L, L.map(() => .0036), 6, 20, {cap: 20}) }
  } else if (q == 'sh') {
    /* the shoulder: three overlapping caps down the outside of the upper arm */
    for (let k = 0; k < 3; k++) armLimb(m, J.shL, J.elL, sd, {v: [-.13 + k * .17, .13 + k * .17], a: PI / 2 - .12, w: 3.1 - k * .2, c: [[-.006, -.006], [-.004, -.004]], r: [[(.062 + k * .012) * g, (.070 + k * .010) * g], [(.094 - k * .001) * g, (.100 - k * .002) * g]], roll: .0028}, 14, 5);
  } else if (q == 'arm') armLimb(m, J.shL, J.elL, sd, {v: [.42, .87], a: PI / 2 - .2, w: 3.5, c: [[.004, 0], [.002, .004]], r: [[.084 * g, .086 * g], [.078 * g, .084 * g]]});
  else if (q == 'fore') {
    armLimb(m, J.elL, J.wrL, sd, {v: [.12, .86], a: PI / 2 + .25, w: 4.1, c: [[0, .008], [0, .002]], r: [[.079 * g, .083 * g], [.062 * lerp(1, g, .5), .064 * lerp(1, g, .5)]], flare: .08});
  } else if (q == 'th') {
    const T = armLimb(m, J.hiL, J.knL, sd, {v: [.24, .80], a: -.12, w: 2.0, c: [[.010, .014], [.008, .006]], r: [[.114 * g, .122 * g], [.094 * g, .108 * g]], bow: .012, flare: .04}, 18, 9);
    for (const v of [.3, .72]) { const L = []; for (let i = 0; i <= 9; i++) { const a = -.12 + .98 + i / 9 * (TAU - 1.96), r = lerp(.108, .092, v) * g; L.push(add(add(madd(T.a, T.d, lerp(.24, .80, v) * T.l), mul(T.x, sin(a) * r + .013)), mul(T.z, cos(a) * r * (cos(a) < 0 ? .72 : 1.02) + .010))) } armStrap(m, L, .011) }
  } else {
    /* the shin, and the knee over it */
    armLimb(m, J.knL, J.anL, sd, {v: [.12, .86], a: .1, w: 2.8, c: [[-.008, -.022], [-.006, -.006]], r: [[.092 * g, .098 * g], [.070 * g, .080 * g]], flare: .06}, 16, 10);
    armShell(m, (u, v) => { const a = (u - .5) * 2.3, e = lerp(-1.0, 1.0, v), r = cos(e * .8); return [sd * J.knL[0] + sin(a) * .070 * g * r - .004 * sd, J.knL[1] + .012 + .072 * sin(e), J.knL[2] - .012 + cos(a) * (.066 + .046 * r) * g] }, (u, v) => [sin((u - .5) * 2.3), 0, cos((u - .5) * 2.3)], 12, 8, {uu: .8});
  }
  /* about its joint */
  const c = armPivot(ARM_BITS.find(x => x[0] == k)[1]); for (let i = 0; i < m.n; i++) for (let a = 0; a < 3; a++) m.v[i * 12 + a] -= c[a];
  return m;
}
const armStepOf = ap => round(clamp(buildOf(ap), -1.7, 1.7) / ARM_STEP);
const armMesh = (k, s) => { const n = 'am_' + k + s; if (!MS[n]) MS[n] = armPiece(k, s * ARM_STEP).build(); return n };
/* on the body; what fell off since the last picture lies there for a while (ARM_L) */
const ARM_L = [], ARM_W = new WeakMap();
function armorProps(e, props) {
  const W = ARM_W.get(e); if (!armOn(e) || !e.rig || !e.rig.B) { if (W) ARM_W.delete(e); return }
  const s = armStepOf(apOn(e) || AP0), k = e.rig.k || 1, now = new Map();
  for (const [n, b, i, lim] of ARM_BITS) {
    const T = {m: armMesh(n, s), ...boneAt(e, b, armPivot(b), [0, 0, 1], [0, 1, 0]), s: [k, k, k], ts: 1};
    if (e.amr.a[i] > lim) { now.set(n, 1); if (e === CAMV.hide && (n == 'breast' || n == 'back' || /^sh[LR]$/.test(n))) continue;   /* (through your own eyes: not what is right under them) */ props.push(T) }
    else if (W && W.id === e.amr.id && W.now.has(n)) { while (ARM_L.length > 24) ARM_L.shift(); const a = random() * TAU, c = add(T.p, m3v(qM_(T.q), armMid(n))); ARM_L.push({m: T.m, s: T.s, c, o: armMid(n), v: [(e.vel || [0, 0, 0])[0] * .5 + sin(a) * 1.7, 1.4 + random(), (e.vel || [0, 0, 0])[2] * .5 + cos(a) * 1.7], q: T.q, w: [4 * (random() - .5), 6 * (random() - .5)], a: 0, b: 0, t: 0}) }
  }
  ARM_W.set(e, {id: e.amr.id, now});
}
/* the name patch is on the outside of what they wear: here on the breast plate, which carries it as one (14t tagDraw) */
const ARM_TAGS = new Map();
function armTagSeat(e) {
  if (!armOn(e) || !(e.amr.a[0] > 0)) return null; const s = armStepOf(apOn(e) || AP0); let S = ARM_TAGS.get(s); if (S) return S;
  const pts = []; for (let j = 0; j <= TAG.ny; j++) for (let i = 0; i <= TAG.nx; i++) { const x = -.088 + (i / TAG.nx - .5) * TAG.w, y = 1.312 + (j / TAG.ny - .5) * TAG.h; let a = -.5; for (let q = 0; q < 6; q++) a = asin(clamp(x / (armTrunk(a, y, s * ARM_STEP) + .02), -.95, .95)); const r = armTrunk(a, y, s * ARM_STEP) + .012 + .010 * exp(-a * a * 9) + .0085; pts.push({p: [sin(a) * r, y, cos(a) * r], n: norm([sin(a), .05, cos(a)]), w: [[2, 1]]}) }
  ARM_TAGS.set(s, S = {pts}); return S;
}
/* the middle of a piece, from its joint */
const armMid = k => ({breast: [0, -.01, .15], belly: [0, .0, .17], back: [0, -.01, -.11], sh: [.06, -.06, 0], arm: [.12, -.16, 0], fore: [.06, -.12, .02], th: [.03, -.2, .1], shin: [0, -.18, .05]}[k.replace(/[LR]$/, '')] || [0, 0, 0]).map((v, i) => i == 0 && /R$/.test(k) ? -v : v);
const qM_ = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] };
/* pieces in the air and on the ground (called with the belt gun's empty cases) */
function armorLoose(props, cam, dt) {
  for (let i = ARM_L.length - 1; i >= 0; i--) {
    const b = ARM_L[i]; b.t += dt; if (b.t > 120 || b.ph != null && b.ph != G.setup) { ARM_L.splice(i, 1); continue } b.ph ??= G.setup;
    if (!b.rest) {
      b.v[1] -= 9.8 * dt; b.c = madd(b.c, b.v, dt); b.a += b.w[0] * dt; b.b += b.w[1] * dt; const g = (typeof surf == 'function' ? surf(b.c[0], b.c[2], b.c[1] + .4) : terrainH(b.c[0], b.c[2])) + .045;
      if (b.c[1] < g) { b.c[1] = g; if (!b.hit) { b.hit = 1; sfx('clang', b.c, .5) } if (b.v[1] < -1.3) { b.v = [b.v[0] * .5, -b.v[1] * .25, b.v[2] * .5]; b.w = b.w.map(v => v * .5) } else b.rest = 1 }
    }
    if (dist(b.c, cam) < 45) { const R = m3m(rotYXZ(b.b, b.a, 0), qM_(b.q)); props.push({m: b.m, p: sub(b.c, m3v(R, mul(b.o, b.s[0]))), q: m3q(R), s: b.s, ts: 0}) }
  }
}
/* lying in the woods, taken off: the two halves of the trunk on their backs, arms and legs beside them */
function armorItemMesh() {
  const m = new Mesh(), put = (k, R, at) => { const q = armPiece(k, 0), c = armMid(k), b = m.n; for (let i = 0; i < q.n; i++) { const o = i * 12, p = add(m3v(R, sub(q.v.slice(o, o + 3), c)), at), n = m3v(R, q.v.slice(o + 3, o + 6)); m.vt(p, n, q.v[o + 6], q.v[o + 7], q.v[o + 8], 0, q.v[o + 10]) } for (const i of q.i) m.i.push(b + i) };
  const up = rotYXZ(0, PI / 2, 0), dn = rotYXZ(0, -PI / 2, 0);
  /* (it fits an old crate: 40c) */
  put('back', dn, [0, .045, -.16]); put('breast', up, [0, .10, -.14]); put('belly', up, [0, .06, .10]);
  put('shinL', up, [.105, .05, .40]); put('shinR', up, [-.105, .05, .40]); put('thL', up, [.115, .13, .33]); put('thR', up, [-.115, .13, .33]);
  put('foreL', up, [.215, .05, .18]); put('foreR', up, [-.215, .05, .18]); put('shL', up, [.17, .05, -.44]); put('shR', up, [-.17, .05, -.44]);
  return m;
}
