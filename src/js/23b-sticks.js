/* ===== Sticks: no two alike =====
   A stick is a piece of a branch: STICKS of them, of three woods (dead pine, oak, birch), each with its own bends, thickness,
   stumps of twigs and a splintered end where it broke. `vr` on a stick says which one it is, so what lies on the ground, what
   you break off a tree and what you hold is the same piece. On a stone `vr` is its size in centimetres.
   Along z like every other shaft: the hand at 0, the thick, broken end far out. */
const STICKS = 12, STICKW = 3;
const stickOf = it => it.vr != null ? ((it.vr | 0) % STICKS + STICKS) % STICKS : ((it.id | 0) * 7 + 5) % STICKS;
/* the wood a branch of a tree is made of (BR_KIND, 23-branches), and which stick it makes */
const stickFrom = b => { const o = b.of || {}, w = o.kind == null ? 1 : [0, 1, 2][o.kind], h = o.sd ?? frac(b.pos[0] * 3.7 + b.pos[2] * 1.9); return w * (STICKS / STICKW) + floor(h * .999 * (STICKS / STICKW)) };

function stickPiece(v, lo) {
  const r = rng(4021 + v * 97), m = new Mesh(), w = floor(v / (STICKS / STICKW)), bark = [L.DEAD, L.OAK, L.BIRCH][w];
  const L1 = .74 + r() * .36, R1 = [.026, .031, .027][w] + r() * .007, n = 9, P = [], R = [];
  let x = 0, y = 0, dx = (r() - .5) * .05, dy = (r() - .5) * .05; const kink = .35 + r() * .4;
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = -.2 + t * (L1 + .2);
    /* straight through the hand, wandering beyond it, with one real kink where a side branch once was */
    if (z > .12) { dx += (r() - .5) * .030; dy += (r() - .5) * .030; if (abs(t - kink) < .5 / n) { dx += (r() < .5 ? -1 : 1) * (.02 + r() * .022); dy += (r() - .5) * .03 } x += dx * .16; y += dy * .16 }
    P.push([x, y, z]); const h = smooth(.10, .5, z); R.push((z < -.12 ? .0150 : .0188) * (1 - h) + R1 * h * (.93 + r() * .14));
  }
  m.tube(P, R, lo ? 4 : 9, bark, {ur: 1, vs: 1.6, cap: L.RINGS});
  const at = z => { const f = clamp((z + .2) / (L1 + .2) * n, 0, n - .001), i = floor(f); return [mix3(P[i], P[i + 1], f - i), lerp(R[i], R[i + 1], f - i)] };
  /* the torn end: a crown of splinters of pale wood */
  if (!lo) { const e = P[n], q = R[n], d = norm(sub(P[n], P[n - 1])), N = 6 + floor(r() * 3), o = r() * TAU, hi = r() * TAU;
    for (let i = 0; i < N; i++) { const a = o + i / N * TAU, u = [cos(a), sin(a), 0], l = .018 + .06 * pow(.5 + .5 * cos(a - hi), 2) * (.6 + r() * .6), b = add(e, mul(u, q * .66)); m.tube([madd(b, d, -.012), madd(add(b, mul(u, -.001)), d, l * .55), madd(add(b, mul(u, -q * .25)), d, l)], [q * .40, q * .27, .0012], 4, L.RINGS, {ur: 1}) } }
  /* stumps and twigs: pine keeps many thin ones, oak a fork, birch a few */
  const K = w == 0 ? 4 + floor(r() * 4) : w == 1 ? 2 + floor(r() * 2) : 1 + floor(r() * 3); let a = r() * TAU;
  for (let i = 0; i < K; i++) {
    const z = .2 + (i + r() * .7) / K * (L1 - .28), [c, q] = at(z); a += 1.9 + r() * 1.1;
    const u = [cos(a), sin(a), 0], long = w == 1 && i == 0 || r() < .28, l = long ? .10 + r() * .13 : .02 + r() * .035, f = .35 + r() * .5, d = norm([u[0], u[1], f]), k = q * (long ? .46 : .4);
    const p0 = madd(c, u, q * .5), p1 = madd(p0, d, q * .5 + l * .5), p2 = madd(add(p1, [(r() - .5) * .02, (r() - .5) * .02, 0]), d, l * .5);
    m.tube([p0, p1, p2], [k * 1.15, k * .8, long ? k * .35 : k * .62], lo ? 3 : 5, bark, {ur: 1, cap: long ? undefined : L.RINGS});
    if (long && r() < .7) { const s = norm([d[0] + (r() - .5) * 1.2, d[1] + (r() - .5) * 1.2, d[2] + .3]); m.tube([p1, madd(p1, s, l * .5)], [k * .5, k * .12], 4, bark, {ur: 1}) }
  }
  return m;
}
function buildSticks() { MS.sticks = []; for (let v = 0; v < STICKS; v++) { MS['stick' + v] = MS.sticks[v] = stickPiece(v).build(); MS.ug[40 + v] = [MS.sticks[v], stickPiece(v, 1).build()] } MS.stick = MS.stick4 }

/* ---- what lies loose on the ground: every small stone and every stick you see can be picked up ----
   They are the undergrowth's own (tile, 20-world): the same on every machine, and gone for everybody once taken (GONE). */
const STONE_HAND = .155;   // the biggest stone a person takes in one hand; bigger ones are for the creature
const looseR = o => ({x: o[1], y: o[2], z: o[3], k: [o[4], o[4] * .7, o[4]], loose: o[0], vr: o[0] == 3 ? stickLie(o) : clamp(round(o[4] * 62), 5, 9)});
const stickLie = o => floor(frac(o[6] * 31.7) * STICKS);
function looseNear(p, r, f) {
  const a = floor((p[0] - r) / TL), b = floor((p[0] + r) / TL), c = floor((p[2] - r) / TL), d = floor((p[2] + r) / TL);
  for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const o of tile(i, j).o) if ((o[0] == 4 || o[0] == 3) && hypot(o[1] - p[0], o[3] - p[2]) < r) f(o);
}
/* the nearest one this person would take now: k 4 a stone, 3 a stick, null either */
function looseFor(e, r, k) {
  let b = null, bd = r; looseNear(e.pos, r, o => { if (k != null && o[0] != k || o[0] == 4 && o[4] > STONE_HAND || abs(o[2] - e.pos[1]) > 1.1) return; const d = hypot(o[1] - e.pos[0], o[3] - e.pos[2]); if (d < bd) { bd = d; b = o } });
  return b && looseR(b);
}
function looseDrop(k, x, z) { const t = tiles.get(floor(x / TL) * 8192 + floor(z / TL)); if (t) t.o = t.o.filter(o => !((o[0] == 4 || o[0] == 3) && rkey({x: o[1], z: o[3]}) == k)) }
/* how far off from where they look a thing is (radians): of two things within reach, E is for the one looked at */
const lookOff = (e, p) => acos(clamp(dot(aimDir(e), norm(sub(p, add(e.pos, [0, e.mon ? 2.9 : eyeY(e), 0])))), -1, 1));
