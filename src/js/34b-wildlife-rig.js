/* ===== Wild animals: bodies and gaits =====
   One four-legged skeleton (30 bones) for the deer, the fox, the rabbit and the raccoon; only the rest joints differ.
   Everything the legs do is worked out here every frame, nothing is played back:
   - footfalls follow the real gaits (a walk's hind, fore, hind, fore on one side after the other; a trot's diagonal
     pairs; a gallop with a high bound every few strides), driven by how far the animal has gone;
   - a foot on the ground is fixed to its spot in the world until it lifts, so nothing slides, on slopes too;
   - the legs are solved from the joints of the real animal: the hind leg's stifle and hock open and close together
     (as their tendons make them), the foreleg is straight while it carries and folds at the knee when it swings;
   - in the gallop the body flies: height comes from the time it is in the air, the back arches and stretches.
   The minds are in 34-wildlife.js, the drawing in 34c-wildlife-draw.js, the meshes in assets/models/wild.bin
   (scripts/wildlife/bake.mjs, made from the joints below). */

/* bones, in the order the meshes use */
const WBN = {pel: 0, loin: 1, chest: 2, nk1: 3, nk2: 4, head: 5, jaw: 6, earL: 7, earR: 8, tl1: 9, tl2: 10, tl3: 11,
  fL: 12, fR: 17, hL: 22, hR: 26, N: 30};   // a foreleg is scapula, humerus, radius, cannon, pastern; a hind leg femur, tibia, metatarsus, pastern

/* Rest joints in metres for a grown female, facing +z, the left side (x > 0); measured off photographs and skeletons.
   s: the spine from the hips over the loins to the root of the neck; nk: neck root, middle, poll; no: nose tip;
   f: top of the shoulder blade, point of the shoulder, elbow, knee, fetlock, toe; h: hip, stifle, hock, fetlock, toe. */
const WILD_SP = {
  deer: {
    s: [[0, .845, -.42], [0, .86, -.15], [0, .845, .08], [0, .80, .33]], nk: [[0, .80, .33], [0, 1.03, .485], [0, 1.255, .60]],
    no: [0, 1.105, .872], jaw: [0, 1.185, .655], eye: [.0505, 1.227, .706], ear: [[.05, 1.285, .60], [.150, 1.405, .555]],
    tl: [[0, .895, -.535], [0, .80, -.585], [0, .72, -.60], [0, .635, -.60]],
    f: [[.062, .905, .205], [.088, .665, .335], [.084, .565, .195], [.078, .325, .222], [.078, .108, .212], [.078, 0, .262]],
    h: [[.075, .795, -.365], [.098, .60, -.225], [.078, .388, -.478], [.078, .108, -.437], [.078, 0, -.387]],
    /* gaits: stride length (m) = a + b * speed; the share of the stride a foot is down; how high it lifts */
    walk: [.58, .52, .64, .085], trot: [.95, .33, .42, .16], run: [2.7, .27, .19, .16], v1: 1.75, v2: 5.2,
    leap: [1.44, .095], T: 1.42, leapOff: [.745, .69, 0, .035], leapEvery: 2, leapFirst: 3, foldF: 1.15, duck: .05,
    /* neck and head carriage, radians above level: walking, alert, running, feeding */
    neck: {go: [.70, .92, -.42], alert: [1.12, 1.24, -.22], run: [.80, .86, -.20], feed: [-.72, -1.02, -1.25]},
  },
  fox: {
    s: [[0, .345, -.225], [0, .355, -.07], [0, .345, .06], [0, .345, .185]], nk: [[0, .345, .185], [0, .395, .235], [0, .44, .275]],
    no: [0, .395, .425], jaw: [0, .405, .31], eye: [.0245, .447, .328], ear: [[.036, .47, .285], [.056, .555, .275]],
    tl: [[0, .365, -.265], [0, .315, -.38], [0, .255, -.49], [0, .20, -.605]],
    f: [[.034, .378, .115], [.046, .27, .178], [.044, .222, .105], [.04, .105, .118], [.04, .032, .115], [.04, 0, .155]],
    h: [[.036, .322, -.19], [.052, .222, -.105], [.042, .125, -.232], [.042, .032, -.205], [.042, 0, -.165]],
    walk: [.32, .42, .62, .035], trot: [.42, .235, .44, .05], run: [.85, .17, .22, .058], tuck: .55, hipX: .80, T: .42, v1: 1.1, v2: 4.2,
    grip: .42, rf: .15, air: [[-.205, -.185, -.35], [-.03, -.165, .15], [.085, -.19, .55]],
    leap: [.62, .16], leapEvery: 0, foldF: 1.0, duck: .025,
    bind: {f: [28, -42, 24, -20, 12], h: [36, -66, 14, 20], sp: [.20, .22]},
    neck: {go: [.35, .45, -.30], alert: [.95, 1.0, -.22], run: [.18, .22, -.15], feed: [-.75, -.95, -1.0]},
  },
  rabbit: {
    s: [[0, .125, -.085], [0, .145, -.03], [0, .125, .025], [0, .12, .075]], nk: [[0, .12, .075], [0, .14, .095], [0, .162, .108]],
    no: [0, .142, .172], jaw: [0, .143, .125], eye: [.0205, .168, .137], ear: [[.012, .185, .108], [.022, .262, .078]],
    tl: [[0, .115, -.125], [0, .125, -.14], [0, .135, -.152], [0, .145, -.16]],
    f: [[.018, .135, .05], [.026, .09, .078], [.025, .072, .05], [.022, .035, .062], [.022, .012, .06], [.022, 0, .08]],
    h: [[.022, .115, -.07], [.042, .075, -.012], [.034, .03, -.098], [.034, .012, -.03], [.034, 0, .002]],
    walk: [.18, .20, .5, .02], trot: [.2, .2, .42, .02], run: [.42, .17, .26, .022], tuck: .35, hipX: .95, T: .36, v1: 0, v2: .02,
    grip: .27, rf: .065, air: [[-.195, -.052, -.15], [-.005, -.070, -.05], [.100, -.066, -.05]],
    leap: [.44, .2], leapEvery: 2, foldF: .8, duck: .012,
    bind: {f: [26, -46, 30, -28, 6], h: [38, -76, 4, 8], sp: [.22, .30]},
    neck: {go: [.55, .70, -.25], alert: [1.05, 1.15, -.05], run: [.35, .5, -.15], feed: [-.3, -.35, -.75]},
  },
  coon: {
    s: [[0, .235, -.18], [0, .265, -.06], [0, .235, .06], [0, .205, .15]], nk: [[0, .205, .15], [0, .215, .185], [0, .225, .215]],
    no: [0, .165, .335], jaw: [0, .185, .245], eye: [.027, .218, .278], ear: [[.043, .262, .228], [.058, .298, .222]],
    tl: [[0, .225, -.225], [0, .165, -.305], [0, .115, -.385], [0, .09, -.47]],
    f: [[.04, .25, .10], [.055, .17, .148], [.054, .135, .09], [.05, .062, .105], [.05, .02, .104], [.05, 0, .145]],
    h: [[.046, .215, -.15], [.066, .135, -.085], [.055, .05, -.175], [.055, .02, -.115], [.055, 0, -.07]],
    walk: [.26, .36, .66, .03], trot: [.34, .24, .5, .035], run: [.55, .17, .26, .034], tuck: .5, hipX: .65, T: .42, v1: 1.0, v2: 2.4,
    grip: .34, rf: .11, air: [[-.165, -.125, -.35], [-.005, -.125, .0], [.085, -.140, .10]],
    leap: [.5, .2], leapEvery: 0, foldF: .7, duck: .015,
    bind: {f: [28, -42, 26, -24, 8], h: [34, -50, 24, 18], sp: [.18, .22]},
    neck: {go: [.05, .12, -.42], alert: [.55, .65, -.25], run: [.1, .15, -.3], feed: [-.45, -.55, -.95]},
  },
};
/* The small ones' extra numbers: grip: how much ground a foot can cover while it is down; rf: how far ahead of its standing
   place a hind foot may come down; air: the hind fetlock's way through the air in a gallop, seen from the hip
   (forward, up, the paw's angle against the foot): stretched out behind, drawn up under the belly, reaching */
/* where each foot comes down in the stride: left fore, right fore, left hind, right hind */
const WOFF = {walk: [.21, .71, 0, .5], trot: [.53, 1.03, 0, .5], run: [.575, .5, 0, .07], leap: [.735, .67, 0, .045]};
const wilTo = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
/* a direction from a heading and an angle above level, and the "up" that belongs to it */
const wilDir = (y, e) => [sin(y) * cos(e), sin(e), cos(y) * cos(e)], wilUp = (y, e) => [-sin(y) * sin(e), cos(e), -cos(y) * sin(e)];
/* a turn by a about the side axis: toward +z for something hanging down */
const wilTilt = (v, a) => { const c = cos(a), s = sin(a); return [v[0], v[1] * c + v[2] * s, -v[1] * s + v[2] * c] };

/* what never changes about a kind of animal: bone lengths, rest frames (done once) */
const WILDK = {};
function wildKind(name) {
  if (WILDK[name]) return WILDK[name];
  const S = WILD_SP[name], m = q => [-q[0], q[1], q[2]], P = [], D = [], H = [];
  /* bone b: its joint, its direction and its forward hint in the rest pose */
  const bone = (b, a, c, h) => { P[b] = a; D[b] = norm(sub(c, a)); H[b] = h };
  for (let i = 0; i < 3; i++) bone(i, S.s[i], S.s[i + 1], [0, 1, 0]);
  bone(WBN.nk1, S.nk[0], S.nk[1], [0, 1, -1]); bone(WBN.nk2, S.nk[1], S.nk[2], [0, 1, -1]); bone(WBN.head, S.nk[2], S.no, [0, 1, 0]);
  bone(WBN.jaw, S.jaw, add(S.jaw, sub(S.no, S.nk[2])), [0, 1, 0]);
  bone(WBN.earL, S.ear[0], S.ear[1], [.35, 0, 1]); bone(WBN.earR, m(S.ear[0]), m(S.ear[1]), [-.35, 0, 1]);
  for (let i = 0; i < 3; i++) bone(WBN.tl1 + i, S.tl[i], S.tl[i + 1], [0, 0, 1]);
  for (const s of [0, 1]) {
    const q = s ? m : v => v, f = S.f.map(q), h = S.h.map(q);
    for (let i = 0; i < 5; i++) bone((s ? WBN.fR : WBN.fL) + i, f[i], f[i + 1], [0, 0, 1]);
    for (let i = 0; i < 4; i++) bone((s ? WBN.hR : WBN.hL) + i, h[i], h[i + 1], [0, 0, 1]);
  }
  /* The small animals fold and stretch their legs so far that skin made round the standing pose would tear. Theirs is made
     round a pose half way between (bind: each bone's angle from straight down, forward positive, the leg held a little out
     from the body). The rig still stands, walks and runs from the joints above; only the skin knows about this pose.
     bindT: how a bone gets from the standing pose to this one (scripts/wildlife/bake.mjs shapes the legs with it) */
  const bindT = {};
  if (S.bind) for (const s of [0, 1]) for (const [b0, J, A, sp] of [[s ? WBN.fR : WBN.fL, S.f, S.bind.f, S.bind.sp[0]], [s ? WBN.hR : WBN.hL, S.h, S.bind.h, S.bind.sp[1]]]) {
    let at = s ? m(J[0]) : J[0]; const sg = s ? -1 : 1, X = [1, 0, 0];
    A.forEach((deg, i) => {
      const b = b0 + i, r = D[b], a = deg * PI / 180, l = dist(J[i], J[i + 1]), h = hypot(r[1], r[2]), c = cos(sp * sg), q = sin(sp * sg), d0 = [r[0], -h * cos(a), h * sin(a)];
      const d = [d0[0] * c - d0[1] * q, d0[0] * q + d0[1] * c, d0[2]];
      bindT[b] = {p: P[b], R: m3m(basis(d, cross(d, X)), m3t(basis(r, cross(r, X)))), q: at};
      P[b] = at; D[b] = d; H[b] = cross(d, X); at = add(at, mul(d, l));
    });
  }
  const Ri = D.map((d, i) => m3t(basis(d, H[i])));
  /* the hind leg: femur and metatarsus keep the angle between them, so together they act as one bone of length X */
  const yz = (a, b) => [0, b[1] - a[1], b[2] - a[2]], F = yz(S.h[0], S.h[1]), M = yz(S.h[2], S.h[3]), X = add(F, M);
  const ang = v => atan2(v[2], -v[1]);   // from straight down, forward positive
  const L = (a, b) => dist(a, b);
  const root = mix3(S.s[1], S.s[2], .55);
  return WILDK[name] = {name, S, P, D, H, Ri, bindT, root, hX: len(X), hF: ang(F) - ang(X), hM: ang(M) - ang(X),
    lF: L(S.h[0], S.h[1]), lT: L(S.h[1], S.h[2]), lM: L(S.h[2], S.h[3]), lH: L(S.f[1], S.f[2]), lR: L(S.f[2], S.f[3]), lC: L(S.f[3], S.f[4]),
    fg: (() => { const d = sub(S.f[4], S.f[1]), h = sub(S.f[2], S.f[1]); return acos(clamp(dot(norm(d), norm(h)), -1, 1)) })(),
    nkL: [L(S.nk[0], S.nk[1]), L(S.nk[1], S.nk[2]), L(S.nk[2], S.no)], tlL: [0, 1, 2].map(i => L(S.tl[i], S.tl[i + 1])),
    k: S.nk[0][1] / .8};   // k: size against the deer
}

/* one animal's body. o: sc size, big {bone: [x, along, z]} for the shape of a buck's neck or a fawn's head */
class WildRig {
  constructor(kind, o = {}) {
    this.K = wildKind(kind); this.sc = o.sc || 1; this.big = o.big || {}; this.leg = o.leg || 1;
    this.B = new Float32Array(WBN.N * 12);      // what the shader gets: a 3x4 matrix a bone
    this.ph = .3; this.off = [...WOFF.walk]; this.feet = null; this.t = 0; this.g = 0; this.run = 0; this.trot = 0;
    this.n = 0; this.T = 1; this.leap = 0; this.seed = o.seed || 0;
    this.feed = 0; this.alert = 0; this.tail = 0; this.lk = [0, 0]; this.nk = [...this.K.S.neck.go]; this.nv = [0, 0, 0];
    this.ear = [[0, 0], [0, 0]]; this.br = 0; this.pit = 0; this.y = null; this.w = {};
  }
  /* I: x, z, yaw, v (speed along its path), yr (turning rate), feed / alert 0..1, look [x, y, z] or null, flag 0..1 (white
     tail up), chew 0..1, gy(x, z) the ground */
  update(I, dt) {
    const K = this.K, S = K.S, sc = this.sc, gy = I.gy, yaw = I.yaw, sy = sin(yaw), cy = cos(yaw), v = I.v, vs = v / sqrt(sc);
    this.t += dt;
    /* ground under the fore and hind feet; the body rides on it smoothly */
    const zF = S.f[5][2] * sc, zH = S.h[4][2] * sc, gF = gy(I.x + sy * zF, I.z + cy * zF), gH = gy(I.x + sy * zH, I.z + cy * zH);
    if (!this.feet || hypot(I.x - this.px, I.z - this.pz) > 3) this.plant(I, gF, gH);
    this.px = I.x; this.pz = I.z;
    this.gF = damp(this.gF, gF, 16, dt); this.gH = damp(this.gH, gH, 16, dt);
    /* which gait: 0 walk, 1 trot, 2 gallop, by speed, eased */
    const moving = v > .05, wantR = vs > S.v2 || I.flee && v > .05 ? 1 : 0, wantT = vs > S.v1 ? 1 : 0;
    this.run = damp(this.run, wantR, this.allDown ? 40 : 7, dt); this.trot = damp(this.trot, wantT, 5, dt);
    const R = this.run, Tt = this.trot, mixG = i => lerp(lerp(S.walk[i], S.trot[i], Tt), S.run[i], R);
    const legs = [[S.f, 1], [S.f, -1], [S.h, 1], [S.h, -1]];
    /* the stride: a new one starts when the left hind comes down; every few strides of a gallop is a high bound */
    let stride = (mixG(0) + mixG(1) * vs) * sc, duty = mixG(2);
    const LP = this.leap * R; stride = lerp(stride, max(stride * 1.25, S.leap[0] * sqrt(sc) * v), LP); duty = lerp(duty, S.leap[1], LP); if (S.grip) duty = lerp(duty, min(duty, S.grip * sc / stride), R);
    if (moving) {
      this.T = stride / max(v, .25); if (R > .5) this.T = min(this.T, S.T);   // off from a standstill it does not wait for its full speed to jump
      this.ph += dt / this.T;
      if (this.ph >= 1) { this.ph -= 1; this.n++; this.leap = R > .5 && S.leapEvery && (this.n < (S.leapFirst || 0) || (this.n + this.seed) % S.leapEvery == 0) ? 1 : 0 }
      const O = this.off;
      for (let k = 0; k < 4; k++) {
        const to = lerp(lerp(WOFF.walk[k], WOFF.trot[k], Tt), LP > .5 ? (S.leapOff || WOFF.leap)[k] : WOFF.run[k], R > .5 ? 1 : 0);
        O[k] = this.allDown ? to : O[k] + clamp(to - O[k], -dt * 2.2 / this.T, dt * 2.2 / this.T);
      }
    }
    if (moving && !this.was && wantR) { this.ph = .075; this.run = 1; this.n = 0; this.leap = S.leapEvery ? 1 : 0; this.off = [...(this.leap ? S.leapOff || WOFF.leap : WOFF.run)] }   // from standing: both hind legs drive it off
    else if (moving && !this.was) this.ph = frac(this.off[1] + duty + .01);                                  // the right fore goes first
    this.was = moving;
    /* --- feet --- */
    let down = 0, air = 0;
    const Ts = duty * this.T, half = v * Ts / 2;
    for (let k = 0; k < 4; k++) {
      const f = this.feet[k], [J, sd] = legs[k], fore = k < 2, tip = J[J.length - 1];
      const reach = fore || !S.rf || R < .5 ? min(half, .78 * K.k * sc) : min(half * .55, S.rf * sc);
      const hx = tip[0] * sd * sc * lerp(1, .62, max(R, moving ? .35 : 0)), hz = tip[2] * sc + (fore ? 1 : -1) * (I.feed || 0) * .03 * sc * K.k * (sd > 0 ? 1 : -.4) * (fore ? 2 : 0);
      if (moving) {
        const p = frac(this.ph - this.off[k]);
        if (p < duty) { if (f.sw) this.land(f, I, sy, cy, hx, hz + reach, gy); f.p = p / duty }
        else {
          const u = (p - duty) / (1 - duty);
          if (!f.sw) { f.sw = 1; f.u0 = min(u, .9); f.l = this.loc(f, I, sy, cy); f.own = 0 }
          f.u = clamp((u - f.u0) / (1 - f.u0)); f.t = [hx, hz + reach];
        }
      } else {
        if (f.sw) { f.own = 1; f.t = [hx, hz]; f.u += dt / .34; if (f.u >= 1) this.land(f, I, sy, cy, hx, hz, gy) }
        else { const l = this.loc(f, I, sy, cy), e = hypot(l[0] - hx, l[2] - hz); f.p = .5; if (e > .10 * sc * K.k && !this.feet.some(q => q.sw)) { f.sw = 1; f.own = 1; f.u = 0; f.l = l; f.t = [hx, hz] } }
      }
      f.sw ? air++ : down++;
    }
    this.allDown = down == 4;
    /* --- the body --- */
    const h = 9.81 * this.T * this.T / 8, fl = this.flight(duty, h), q = this.ph, wk = 1 - max(R, 0);
    const bob = moving ? wk * sc * lerp(.013 * cos(q * TAU * 2 + 1.1), .030 * cos(q * TAU * 2 - .9), Tt) * smooth(0, .8, vs) : 0;
    const lowF = this.feed * .085 * sc * K.k;   // to feed the chest sinks between the forelegs
    this.duck = damp(this.duck || 0, S.duck * sc * (R + .35 * Tt), 6, dt);
    this.yb = moving ? fl.y * R + bob : damp(this.yb || 0, 0, 9, dt);
    this.br += dt * (1.6 + 5 * R); const breath = .0035 * sc * sin(this.br * 2.2);
    const G0 = (this.gF * -zH + this.gH * zF) / (zF - zH);
    const y = G0 + K.root[1] * sc + (this.leg - 1) * .66 * K.k * sc - this.duck + this.yb - lowF * .5;
    const slope = -atan2(this.gF - this.gH, zF - zH);
    const gp = R * (this.leap ? .30 : .17), want = (moving ? -gp * cos(TAU * (q - (this.leap ? .33 : .30))) : 0) + slope + lowF / (.42 * sc * K.k) * .5;
    this.pit = damp(this.pit, want + (I.kick || 0) * .42, moving || I.kick ? 26 : 8, dt);   // (down on the forehand as it kicks)
    const flex = moving ? R * .20 * cos(TAU * (q - .93)) : 0;                             // back arched (gathered) and stretched
    this.roll = damp(this.roll || 0, moving ? (1 - R) * .035 * sin(q * TAU + .6) - clamp((I.yr || 0) * v * .035, -.22, .22) : 0, 9, dt);
    this.bend = damp(this.bend || 0, clamp((I.yr || 0) * .22, -.4, .4), 6, dt);
    const sway = moving ? (1 - R) * .035 * sin(q * TAU) : 0;
    this.sx = [cy, 0, -sy];
    const root = [I.x, y, I.z], Rp = rotYXZ(yaw - this.bend * .5 + sway, this.pit - flex, this.roll), Rc = rotYXZ(yaw + this.bend * .5 - sway, this.pit + flex, this.roll * .6), Rl = rotYXZ(yaw, this.pit, this.roll);
    root[0] += sy * K.root[2] * sc; root[2] += cy * K.root[2] * sc;
    const at = (o, Rm, p, b) => add(o, m3v(Rm, mul(sub(p, b), sc)));
    const W = this.w, loinP = at(root, Rl, K.P[1], K.root), chestP = at(root, Rl, K.P[2], K.root), pelP = at(loinP, Rp, K.P[0], K.P[1]);
    this.setR(0, pelP, Rp); this.setR(1, loinP, Rl); this.setR(2, chestP, Rc);
    const inC = p => at(chestP, Rc, p, K.P[2]), inP = p => at(pelP, Rp, p, K.P[0]);
    /* --- legs --- */
    const fd = [sy, 0, cy];
    for (let k = 0; k < 4; k++) {
      const f = this.feet[k], fore = k < 2, sd = legs[k][1], J = legs[k][0], m = p => [p[0] * sd, p[1], p[2]];
      let tip, beta, w = 0;
      const kc = !fore && I.kick > .02 ? I.kick : 0;
      if (f.sw) {
        const u = f.u, a = f.l, b = f.t, far = f.own ? 0 : min(v * this.T * (1 - duty) * .55, .30 * sc * K.k * (1 + R));
        /* over the ground: leaves going back, comes down going back (the leg reaches past its spot and draws in) */
        const U = u * u, V = U * u, h0 = 2 * V - 3 * U + 1, h1 = V - 2 * U + u, h2 = 3 * U - 2 * V, h3 = V - U;
        let lx = lerp(a[0], b[0], smooth(0, 1, u)), lz = h0 * a[2] - h1 * far + h2 * b[1] - h3 * far;
        const lift = f.own ? .05 * sc * K.k : lerp(mixG(3), S.run[3] * (fore ? 1.5 : .62), R) * sc, tuck = S.tuck ?? 1;
        let ly = lift * pow(sin(PI * pow(u, fore ? .8 : .72)), 1.2);
        if (R > .02 && !f.own) {
          /* in the air: forelegs tucked under the chest, then reaching; hind legs trail, then swing through */
          const bz = legs[k][0][0][2] * sc;
          if (fore) { const tk = smooth(0, .35, u) * smooth(.92, .5, u); ly += R * tk * .13 * sc * K.k * tuck; lz = lerp(lz, bz + .02 * sc * K.k, R * tk * .55 * tuck) }
          else { const tr = smooth(.0, .25, u) * smooth(.75, .35, u); lz -= R * tr * .13 * sc * K.k; ly += R * tr * .07 * sc * K.k; ly += R * smooth(.35, .7, u) * smooth(1, .75, u) * .05 * sc * K.k }
        }
        const wx = I.x + cy * lx + sy * lz, wz = I.z - sy * lx + cy * lz, g = gy(wx, wz);
        tip = [wx, max(g, lerp(f.y, g, smooth(0, 1, u))) + ly + max(0, this.yb) * R * smooth(0, .3, u) * smooth(1, .72, u), wz];
        beta = (fore ? 1.25 : 1.0) * smooth(-.25, .22, u) * smooth(.92, .5, u) * (f.own ? .5 : 1);
        w = smooth(0, .22, u) * smooth(1, .72, u);
      } else {
        tip = [f.x, f.y, f.z];
        beta = moving ? .55 * smooth(.62, 1, f.p) : 0;
      }
      if (kc) {/* a kick: both hind feet thrown back and up */ const z = (J[0][2] - .62 * K.k) * sc, x = J[J.length - 1][0] * sd * sc, y = .78 * K.k * sc * (sd > 0 ? 1 : .9), Q = [I.x + cy * x + sy * z, 0, I.z - sy * x + cy * z]; Q[1] = gy(Q[0], Q[2]) + y; tip = mix3(tip, Q, kc); beta = lerp(beta, -.3, kc) }
      const solve = fore ? (j, b0) => this.fore(k, j, b0, w, tip, fd, inC, Rc, m) : (j, b0) => S.hipX ? this.paws(k, j, b0, tip, fd, inP, Rp, m, f.sw && !f.own ? f.u : -1) : this.hind(k, j, b0, tip, fd, inP, Rp, m);
      solve(J, beta);
    }
    /* --- neck, head, ears, tail --- */
    this.head(I, dt, inC, yaw, v);
    this.tailPose(I, dt, inP, yaw, v);
  }
  /* height over the ground in a gallop: free flight between the feet, sinking and driving off while they carry */
  flight(duty, h) {
    const O = this.off, a1 = O[3] + duty, b1 = min(O[0], O[1]), a2 = max(O[0], O[1]) + duty, b2 = 1, q = this.ph, d1 = max(.02, b1 - a1), d2 = max(.02, b2 - a2);
    const h1 = h * d1 * d1, h2 = h * d2 * d2, m1 = 4 * h1 / d1, m2 = 4 * h2 / d2;
    const arc = (u, H) => 4 * H * u * (1 - u), her = (u, L, s0, s1) => { const U = u * u, V = U * u; return (V - 2 * U + u) * L * s0 + (V - U) * L * s1 };
    let y;
    if (q < a1) y = her(q / a1, a1, -m2, m1); else if (q < b1) y = arc((q - a1) / d1, h1);
    else if (q < a2) y = her((q - b1) / (a2 - b1), a2 - b1, -m1, m2); else y = arc((q - a2) / d2, h2);
    return {y: max(y, -.09 * this.sc * this.K.k)};
  }
  /* all four feet on the ground, at home */
  plant(I, gF, gH) {
    const S = this.K.S, sc = this.sc, sy = sin(I.yaw), cy = cos(I.yaw); this.gF = gF; this.gH = gH;
    this.feet = [[S.f, 1], [S.f, -1], [S.h, 1], [S.h, -1]].map(([J, sd]) => { const t = J[J.length - 1], f = {sw: 0, u: 0, p: .5, y: 0}; this.land(f, I, sy, cy, t[0] * sd * sc, t[2] * sc, I.gy); return f });
    this.allDown = true;
  }
  loc(f, I, sy, cy) { const x = f.x - I.x, z = f.z - I.z; return [x * cy - z * sy, 0, x * sy + z * cy] }
  land(f, I, sy, cy, lx, lz, gy) { f.sw = 0; f.x = I.x + cy * lx + sy * lz; f.z = I.z - sy * lx + cy * lz; f.y = gy(f.x, f.z); f.hit = this.t }
  /* a leg bone from p along d */
  bone(b, p, d, hint) { const R = m3m(basis(d, hint || this.perp(d)), this.K.Ri[b]); this.setR(b, p, R) }
  setR(b, p, R) {
    const o = b * 12, B = this.B, q = this.K.P[b], g = this.big[b]; let M = R, sc = this.sc;
    if (g) { const Q = this.K.Ri[b]; M = m3m(R, m3m(m3t(Q), m3m([g[0], 0, 0, 0, g[1], 0, 0, 0, g[2]], Q))) }
    /* rows of the 3x4 matrix */
    for (let r = 0; r < 3; r++) { const a = M[r] * sc, b_ = M[3 + r] * sc, c = M[6 + r] * sc; B[o + r * 4] = a; B[o + r * 4 + 1] = b_; B[o + r * 4 + 2] = c; B[o + r * 4 + 3] = p[r] - a * q[0] - b_ * q[1] - c * q[2] }
  }
  /* the fetlock over the toe: b tips it forward over the toe as the leg leaves the ground and folds it in the swing */
  pastern(tip, J, i, b, fd) {
    const v = sub(J[i + 1], J[i]), t = wilTilt([0, v[1], v[2]], -b);   // fetlock to toe, turned back
    return [tip[0] - fd[0] * t[2] * this.sc, tip[1] - t[1] * this.sc, tip[2] - fd[2] * t[2] * this.sc];
  }
  fore(k, J, beta, w, tip, fd, inC, Rc, m) {
    const K = this.K, sc = this.sc, b0 = k ? WBN.fR : WBN.fL, top = inC(m(J[0])), LL = (K.lR + K.lC) * sc * this.leg, a = K.lH * sc;
    /* the shoulder blade swings with the leg */
    const rel = sub(tip, top), fz = rel[0] * fd[0] + rel[2] * fd[2], r0 = sub(J[5], J[0]), an = clamp((atan2(fz, -rel[1]) - atan2(r0[2], -r0[1])) * .42, -.38, .42);
    const sh = add(top, m3v(Rc, mul(wilTilt(sub(m(J[1]), m(J[0])), an), sc)));
    let fe, D, d;
    for (let i = 0; i < 9; i++) { fe = this.pastern(tip, J, 4, beta, fd); D = sub(fe, sh); d = len(D); if (d < (LL + a) * .985 || beta > 1.35) break; beta += .17 }   // too far behind: up on its toe
    if (d > (LL + a) * .998) { fe = wilTo(sh, D, (LL + a) * .998 / d); D = sub(fe, sh); d = len(D) }
    { const q = this.apart(sh, fe, D, d, (LL + a) * .40, fd); if (q !== fe) { tip = add(tip, sub(q, fe)); fe = q; D = sub(fe, sh); d = len(D) } }
    const u = mul(D, 1 / d), n = this.perp(u);
    /* straight from elbow to fetlock while it carries; in the swing the upper arm comes forward and the knee folds */
    const cs = acos(clamp((a * a + d * d - LL * LL) / (2 * a * d), -1, 1)), g = lerp(cs, min(cs, K.fg * lerp(1, .55, w)), w);
    const hd = this.within(add(mul(u, cos(g)), mul(n, -sin(g))), mul([Rc[3], Rc[4], Rc[5]], -1), -1.85, .55), el = wilTo(sh, hd, a), lr = K.lR * sc * this.leg, lc = K.lC * sc * this.leg;
    let E = sub(fe, el), e = len(E); { const e1 = clamp(e, .52 * (lr + lc), lr + lc); if (abs(e1 - e) > 1e-5) { const q = e1 > e ? this.apart(el, fe, E, e, e1, fd) : wilTo(el, E, e1 / max(e, 1e-4)); tip = add(tip, sub(q, fe)); fe = q; E = sub(fe, el); e = e1 } }
    let kn;
    if (e >= (lr + lc) * .9995) kn = wilTo(el, E, lr / (lr + lc)); else { const uu = mul(E, 1 / e), nn = this.perp(uu), c = acos(clamp((lr * lr + e * e - lc * lc) / (2 * lr * e), -1, 1)); kn = wilTo(el, add(mul(uu, cos(c)), mul(nn, sin(c))), lr) }
    this.bone(b0, top, norm(sub(sh, top))); this.bone(b0 + 1, sh, hd); this.bone(b0 + 2, el, norm(sub(kn, el))); this.bone(b0 + 3, kn, norm(sub(fe, kn)));
    this.bone(b0 + 4, fe, this.within(norm(sub(tip, fe)), norm(sub(fe, kn)), -1.25, 1.3));
  }
  hind(k, J, beta, tip, fd, inP, Rp, m) {
    const K = this.K, sc = this.sc, b0 = k == 3 ? WBN.hR : WBN.hL, hip = inP(m(J[0])), X = K.hX * sc * this.leg, b = K.lT * sc * this.leg;
    let fe, D, d;
    for (let i = 0; i < 9; i++) { fe = this.pastern(tip, J, 3, beta, fd); D = sub(fe, hip); d = len(D); if (d < (X + b) * .985 || beta > 1.35) break; beta += .17 }
    d = len(D); if (d > (X + b) * .998) { fe = wilTo(hip, D, (X + b) * .998 / d); D = sub(fe, hip); d = len(D) }
    { const q = this.apart(hip, fe, D, d, (X + b) * (K.S.hipX ? .43 : .36), fd); if (q !== fe) { tip = add(tip, sub(q, fe)); fe = q; D = sub(fe, hip); d = len(D) } }
    const u = mul(D, 1 / d), n = this.perp(u), g = acos(clamp((X * X + d * d - b * b) / (2 * X * d), -1, 1));
    const dn = mul([Rp[3], Rp[4], Rp[5]], -1), fw = this.perp(dn), lf = K.lF * sc * this.leg, lm = K.lM * sc * this.leg, dir = a => add(mul(u, cos(a)), mul(n, sin(a)));
    /* the thigh as those tendons would have it, but only as far as a hip turns; then the hock closes the rest of the way */
    const F0 = dir(g + K.hF), fa = clamp(atan2(dot(F0, fw), dot(F0, dn)), -(K.S.hipX || .30), 1.45), si = F0[0] * Rp[0] + F0[1] * Rp[1] + F0[2] * Rp[2], F = norm(add(add(mul(dn, cos(fa)), mul(fw, sin(fa))), mul([Rp[0], Rp[1], Rp[2]], si)));
    const st = wilTo(hip, F, lf); let E = sub(fe, st), e = len(E), e1 = clamp(e, abs(b - lm) + .5 * b, (b + lm) * .999);
    if (abs(e1 - e) > 1e-5) { fe = e1 > e ? this.apart(st, fe, E, e, e1, fd) : wilTo(st, E, e1 / e); tip = add(tip, sub(fe, add(st, E))); E = sub(fe, st); e = e1 }
    const U = mul(E, 1 / e), Nn = this.perp(U), c = acos(clamp((b * b + e * e - lm * lm) / (2 * b * e), -1, 1)); let hk = wilTo(st, add(mul(U, cos(c)), mul(Nn, -sin(c))), b);
    /* the heel comes down on the ground, not through it: the long foot of a rabbit lies flat */
    const fl = min(tip[1], fe[1]) + .012 * sc * K.k * (K.S.hipX ? 4 : 1), up = st[1] - fl;
    if (hk[1] < fl && up < b) { const l = sqrt(b * b - up * up) * ((hk[0] - st[0]) * fd[0] + (hk[2] - st[2]) * fd[2] > 0 ? 1 : -1), q = [st[0] + fd[0] * l, fl, st[2] + fd[2] * l], v = sub(fe, q), f2 = wilTo(q, v, lm / max(len(v), 1e-4)); tip = add(tip, sub(f2, fe)); fe = f2; hk = q }
    this.bone(b0, hip, F); this.bone(b0 + 1, st, norm(sub(hk, st))); this.bone(b0 + 2, hk, norm(sub(fe, hk)));
    this.bone(b0 + 3, fe, this.within(norm(sub(tip, fe)), norm(sub(fe, hk)), -1.15, 1.1));
  }
  /* the hind leg of a small animal. Its thigh swings far, so its angle is chosen first, by where the foot is: forward with the
     foot, back with it. Then stifle and hock close the rest, the hock always behind. u: how far through its swing, or -1 */
  paws(k, J, beta, tip, fd, inP, Rp, m, u) {
    const K = this.K, S = K.S, z = this.sc * this.leg, b0 = k == 3 ? WBN.hR : WBN.hL, hip = inP(m(J[0])), lf = K.lF * z, b = K.lT * z, lm = K.lM * z, lp = dist(J[3], J[4]) * z;
    const dn = mul([Rp[3], Rp[4], Rp[5]], -1), fw = this.perp(dn), X = [Rp[0], Rp[1], Rp[2]], R = this.run, ang = v => atan2(dot(v, fw), dot(v, dn));
    const from = (p, a, l, s = 0) => add(p, add(mul(dn, cos(a) * l), add(mul(fw, sin(a) * l), mul(X, s))));
    let fe = this.pastern(tip, J, 3, beta, fd), pw = norm(sub(tip, fe)), w = 0, pa = 0;
    if (u >= 0 && R > .02) {
      /* through the air: from where it left the ground, past the three places, to where it comes down */
      const A = S.air, U = [.24, .60, .84], i = u < U[0] ? 0 : u > U[2] ? 2 : u < U[1] ? 0 : 1, q = i > 1 || u < U[0] ? 0 : smooth(0, 1, (u - U[i]) / (U[i + 1] - U[i])), a = A[i], c = A[min(i + 1, 2)], g = j => lerp(a[j], c[j], q);
      w = R * smooth(0, U[0], u) * smooth(1, U[2], u); pa = g(2);
      const t = add(hip, add(mul(fw, g(0) * this.sc), add(mul(dn, -g(1) * this.sc), mul(X, dot(sub(fe, hip), X))))); fe = mix3(fe, t, w);
    }
    let D = sub(fe, hip), d = len(D); const all = lf + b + lm, L1 = (b + lm) * .985, L0 = abs(b - lm) + .32 * b;
    if (d > all * .985) { fe = wilTo(hip, D, all * .985 / d); D = sub(fe, hip); d = all * .985 }
    /* the thigh: as it stands, plus a share of how far the foot has gone; but always so that the rest of the leg can reach */
    const r3 = sub(J[3], J[0]), n0 = (r3[2]) / (K.lF + K.lT + K.lM), n = dot(D, fw) / all, F0 = atan2(J[1][2] - J[0][2], J[0][1] - J[1][1]);
    const ph = ang(D), lim = L => acos(clamp((lf * lf + d * d - L * L) / (2 * lf * max(d, 1e-4)), -1, 1));
    let fa = F0 + (n - n0) * (n > n0 ? 1.0 : 1.75) + .25 * w * smooth(.75, .45, d / all); fa = clamp(ph + clamp(fa - ph, lim(L0), lim(L1)), -.75, 1.5);
    const out = dot(D, X) * lf / max(d, lf), st = from(hip, fa, sqrt(max(lf * lf - out * out, lf * lf * .5)), out);
    let E = sub(fe, st), e = len(E); { const e1 = clamp(e, L0, L1 / .985 * .999); if (abs(e1 - e) > 1e-5) { fe = wilTo(st, E, e1 / max(e, 1e-4)); E = sub(fe, st); e = e1 } }
    const V = mul(E, 1 / e), N = this.perp(V), c = acos(clamp((b * b + e * e - lm * lm) / (2 * b * e), -1, 1)); let hk = wilTo(st, add(mul(V, cos(c)), mul(N, -sin(c))), b);
    /* the shin never swings past straight down: in the air the foot follows it, on the ground the heel may lift */
    if (u >= 0) { const s = sub(hk, st), a = ang(s), a1 = min(a, .12); if (a1 < a) { const o = dot(s, X); hk = from(st, a1, sqrt(max(b * b - o * o, 0)), o); fe = wilTo(hk, sub(fe, hk), lm / max(dist(fe, hk), 1e-4)) } }
    /* the heel comes down on the ground, not through it: the long foot of a rabbit lies flat */
    const fl = min(tip[1], fe[1]) + .010 * this.sc * K.k * 4, up = st[1] - fl;
    if (u < 0 && hk[1] < fl && up < b) { const l = -sqrt(b * b - up * up), q = [st[0] + fd[0] * l, fl, st[2] + fd[2] * l], v = sub(fe, q); fe = wilTo(q, v, lm / max(len(v), 1e-4)); hk = q }
    /* the paw: down on its spot, or hanging on behind the foot */
    const M = norm(sub(fe, hk)); if (u < 0) pw = norm(sub(tip, fe)); if (w) { const n1 = this.perp(M); pw = norm(mix3(pw, add(mul(M, cos(pa)), mul(n1, sin(pa))), w)) }
    this.bone(b0, hip, norm(sub(st, hip))); this.bone(b0 + 1, st, norm(sub(hk, st))); this.bone(b0 + 2, hk, M); this.bone(b0 + 3, fe, this.within(pw, M, -1.15, 1.1));
  }
  /* the front of a leg bone that points along u: forward while it hangs down, up when it reaches forward, down when it trails
     behind. Turned from u about the animal's side axis, so it never flips over, however far the leg swings */
  perp(u) { const X = this.sx, n = cross(u, X), l = len(n); return l > 1e-4 ? mul(n, 1 / l) : [0, 1, 0] }
  /* a foot (D, at a distance d) no nearer than r to the joint above it, which is as far as the leg can fold. It gives way
     along the ground, the way it already lies, never down into it */
  apart(top, fe, D, d, r, fd) {
    if (d >= r) return fe;
    const f = D[0] * fd[0] + D[2] * fd[2], q = r * r - (d * d - f * f); if (q <= 0) return wilTo(top, D, r / max(d, 1e-4));
    const m = (f > 0 ? 1 : -1) * sqrt(q) - f; return [fe[0] + fd[0] * m, fe[1], fe[2] + fd[2] * m];
  }
  /* v turned back to within lo..hi of the bone c it hangs on (radians, forward positive): no joint opens further than it can */
  within(v, c, lo, hi) {
    const n = this.perp(c), a = atan2(dot(v, n), dot(v, c)), b = clamp(a, lo, hi); if (a == b) return v;
    const X = this.sx, si = dot(v, X); return norm(add(add(mul(c, cos(b)), mul(n, sin(b))), mul(X, si)));
  }
  head(I, dt, inC, yaw, v) {
    const K = this.K, S = K.S, N = S.neck, sc = this.sc, R = this.run, W = this.w;
    const al = this.alert = damp(this.alert, I.alert || 0, 7, dt), fe = this.feed = damp(this.feed, I.feed || 0, I.feed > this.feed ? 2.6 : 3.6, dt);
    const base = inC(S.nk[0]), Ln = K.nkL.map((l, i) => l * sc * (this.big[WBN.nk1 + i] ? this.big[WBN.nk1 + i][1] : 1)), sl = this.pit;
    /* where it looks: heading and height from the head, within what a neck can do */
    let ly = 0, lp = null;
    if (I.look) { const d = sub(I.look, this.hp || base); ly = clamp(wrapA(atan2(d[0], d[2]) - yaw), -2.3, 2.3); lp = clamp(atan2(d[1], hypot(d[0], d[2])), -.7, .6) }
    else if (I.gz) ly = I.gz;
    ly *= 1 - .8 * R;
    this.lk[0] = damp(this.lk[0], ly, al > .5 ? 8 : 4.5, dt); this.lk[1] = damp(this.lk[1], lp ?? 0, 6, dt);
    /* the neck's own carriage, eased like something with weight */
    const nod = v > .05 && R < .5 ? sin(this.ph * TAU * 2 + 2.2) * .045 * smooth(.2, 1, v) : 0;
    const T = [0, 1, 2].map(i => lerp(lerp(lerp(N.go[i], N.run[i], R), N.alert[i], al), N.feed[i], fe));
    for (let i = 0; i < 3; i++) { const k = 90, c = 17; /* (solved ahead, so a long frame cannot set it swinging) */ this.nv[i] = (this.nv[i] + (T[i] - this.nk[i]) * k * dt) / (1 + c * dt + k * dt * dt); this.nk[i] += this.nv[i] * dt }
    let e1 = this.nk[0] - sl * .5 + nod, e2 = this.nk[1] - sl * .35 + nod * .6, eh = this.nk[2] - nod * 1.2 + this.lk[1] * al + R * .10 * sin(this.ph * TAU + .5);
    const Y = this.lk[0] * (1 - fe * .85), y1 = yaw + this.bend * .8 + Y * .28 + fe * (I.gz || 0) * .3, y2 = yaw + this.bend + Y * .62 + fe * (I.gz || 0) * .5, yh = yaw + this.bend + Y + fe * (I.gz || 0) * .5;
    const head = () => { const p1 = wilTo(base, wilDir(y1, e1), Ln[0]), p2 = wilTo(p1, wilDir(y2, e2), Ln[1]); return [p1, p2, wilTo(p2, wilDir(yh, eh), Ln[2])] };
    let P = head();
    /* feeding: the mouth just touches the ground; and the muzzle never goes into it */
    const g = I.gy(P[2][0], P[2][2]) + .012 * sc + .016 * sc * (1 - fe);
    for (let i = 0; i < 4; i++) { const e = P[2][1] - g; if (fe > .5 ? abs(e) < .004 : e > 0) break; const k = -e * (fe > .5 ? smooth(.5, .98, fe) : 1) / ((Ln[0] * cos(e1) + Ln[1] * cos(e2)) + .02 * sc); e1 += clamp(k, -.25, .25); e2 += clamp(k, -.25, .25); e1 = max(e1, -1.25); e2 = max(e2, -1.35); P = head() }
    this.bone(WBN.nk1, base, wilDir(y1, e1), wilUp(y1, e1)); this.bone(WBN.nk2, P[0], wilDir(y2, e2), wilUp(y2, e2));
    const tilt = I.tilt || 0, hd = wilDir(yh, eh), up = wilUp(yh, eh), sdv = cross(up, hd), hu = add(mul(up, cos(tilt)), mul(sdv, sin(tilt)));
    this.bone(WBN.head, P[1], hd, hu);
    const Rh = m3m(basis(hd, hu), K.Ri[WBN.head]); this.Rh = Rh; this.hp = P[1]; this.nose = P[2];
    const hb = this.big[WBN.head] || [1, 1, 1], inH = p => add(P[1], m3v(Rh, mul(sub(p, S.nk[2]), sc * hb[1])));
    W.eyes = [inH(S.eye), inH([-S.eye[0], S.eye[1], S.eye[2]])]; W.fw = m3v(Rh, [0, 0, 1]);
    const ch = (I.chew || 0) * (.5 + .5 * sin(this.t * 9.5)) * .16; this.setR(WBN.jaw, inH(S.jaw), m3m(Rh, rotYXZ((I.chew || 0) * .10 * sin(this.t * 4.75), ch, 0)));
    /* ears: forward when it listens, loose at the sides, laid back at a run; each turns by itself now and then */
    for (let s = 0; s < 2; s++) {
      const e = this.ear[s], q = this.t * .37 + s * 1.7 + this.seed * .61, c = floor(q), f = q - c, r = h3(c, s, this.seed + 3), tw = r > .45 ? smooth(0, .12, f) * smooth(.75, .5, f) * (h3(c, s, 9) < .5 ? 1 : -1) : 0;
      const flick = h3(floor(this.t * 1.3), s, this.seed + 7) > .86 ? sin(this.t * 40) * smooth(0, .1, frac(this.t * 1.3)) * smooth(.35, .2, frac(this.t * 1.3)) * .35 : 0;
      const back = max(R * .9, 0), t0 = lerp(lerp(.25 + tw * .8, -.32 + tw * .35, al), 1.0, back), t1 = lerp(lerp(.22, -.12, al), .30, back) + fe * .15;
      e[0] = damp(e[0], t0, 11, dt); e[1] = damp(e[1], t1, 9, dt);
      const sg = s ? -1 : 1, b = WBN.earL + s;
      /* turned about its own length (which way the cup faces), then swept back and out */
      const E = K.D[b], c0 = cos(e[0] * sg), s0 = sin(e[0] * sg), rot = this.axis(E, c0, s0);
      this.setR(b, inH(sg > 0 ? S.ear[0] : [-S.ear[0][0], S.ear[0][1], S.ear[0][2]]), m3m(Rh, m3m(rotYXZ(0, -e[0] * .42 + flick * .5, -sg * e[1] + flick), rot)));
    }
  }
  axis(u, c, s) { const t = 1 - c, [x, y, z] = u; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c] }
  tailPose(I, dt, inP, yaw, v) {
    const K = this.K, S = K.S, sc = this.sc, fox = K.name == 'fox', R = this.run;
    this.tail = damp(this.tail, I.flag || 0, 9, dt);
    const f = this.tail, wide = 1 + 3.1 * f, wag = K.name == 'deer' ? sin(this.t * 13) * .28 * f + (h3(floor(this.t * .5), 4, this.seed) > .72 ? sin(this.t * 22) * .30 * smooth(.45, .2, frac(this.t * .5)) : 0) * (1 - f) : sin(this.ph * TAU + .8) * .10 * smooth(.1, 1, v) + sin(this.t * .7 + this.seed) * .05;
    if (K.name == 'deer') this.big[WBN.tl1] = this.big[WBN.tl2] = [wide, 1 + .30 * f, 1], this.big[WBN.tl3] = [wide * (1 + .15 * f), 1 + .5 * f, 1];   // the hair of a raised tail stands out
    let p = inP(S.tl[0]);
    for (let i = 0; i < 3; i++) {
      const r = sub(S.tl[i + 1], S.tl[i]), a0 = atan2(r[1], -r[2]);          // rest: angle above level, pointing back
      const up = K.name == 'deer' ? [1.05, 1.35, 1.45][i] : a0;
      let e = lerp(a0, up, f); if (fox) e = lerp(e, [-.08, -.05, .06][i], max(R, smooth(1.4, 2.6, v) * .75));
      e += this.pit * .8 + (fox || K.name == 'coon' ? .06 * sin(this.ph * TAU * 2 + i * .9) * smooth(.3, 1.5, v) : 0);
      const y = yaw - this.bend * (1 + i * .5) + wag * (1 + i * .5) + PI, d = wilDir(y, e);
      /* its flat side keeps facing the way it did at rest */
      const D0 = K.D[WBN.tl1 + i], n0 = norm([0, -D0[2], D0[1]]), n1 = wilUp(y, e);
      this.setR(WBN.tl1 + i, p, m3m(basis(d, n1), m3t(basis(D0, n0))));
      p = wilTo(p, d, K.tlL[i] * sc * (this.big[WBN.tl1 + i] ? this.big[WBN.tl1 + i][1] : 1));
    }
  }
}
