/* ===== What a hand holds, and how the fingers close on it =====
   GRIPS: for each thing, where the hand takes it: c the middle of the fist in the thing's own space (z along it, y up),
   a the direction of the part held there, r how thick it is (metres). `off` is the same for the other hand of a
   two-handed thing, z how far along from the first. ball: it is round, not a rod (r its radius); more: what else is in the
   way of the fingers besides the rod, seen along it ([sideways, away from the palm, radius]: the barrels over a shotgun's
   wood); under: the hand is under it, palm up, whatever way the arm comes; s: the size it is drawn at in the hand. A hand is placed so the held part lies against the palm (thick
   things sit further out), and each finger bends joint by joint until its pads meet the surface: no gap, nothing
   through. The bends are worked out once per thickness and kept. */
const GRIPS = {
  torch: {r: .0185}, flash: {r: .0235}, stick: {r: .019, c: [.006, 0, 0]}, bar: {r: .013}, fork: {r: .0165, c: [0, .004, 0]}, axe: {r: .0165, c: [0, .006, 0]},
  revolver: {r: .0148, c: [0, -.034, -.050], a: [0, .92, .39], fwd: 1, trig: 1},
  flaregun: {r: .0150, c: [0, -.034, -.049], a: [0, .92, .39], fwd: 1, trig: 1}, flare: {r: .0152, c: [0, 0, -.045]},
  shotgun: {r: .0165, c: [0, -.013, -.099], a: [0, .42, .908], fwd: 1, trig: 1},
  rifle: {r: .0165, c: [0, -.013, -.099], a: [0, .42, .908], fwd: 1, trig: 1},
  lmg: {r: .0178, c: [0, -.045, -.030], a: [0, .94, .33], fwd: 1, trig: 1},   // (its pistol grip and the wood under its barrel: 40c)
  rock: {r: .0585, ball: 1, s: [.066, .054, .062]}, decoy: {r: .0378, s: [.86, .86, .86]}, tq: {r: .0165}, phone: {r: .012}, map: {r: .012},
  /* the open map (36d): its edge lies in the crook of the hand, the fingers flat behind the page, the thumb on it. o: where, out from the palm and towards the fingers;
     pose: the bends as they are, thumb first */
  mapO: {r: .006, o: [.010, .006], pose: [[.30, .36, .20], [.84, .05, .03], [.86, .05, .03], [.88, .05, .03], [.84, .06, .04]]},
  mapL: {r: .006, o: [.010, .006], pose: [[.62, .45, .48], [.55, .03, .02], [.57, .03, .02], [.60, .03, .02], [.64, .04, .03]]},   // (by its lower edge, the fingers up behind it)
  fkit: {r: .026, s: [.85, .85, .85]},
};
const GRIPOFF = {fork: {r: .0165}, axe: {r: .0165}, shotgun: {r: .0218, z: .27, under: 1, more: [[0, .029, .0235]]}, rifle: {r: .0225, z: .27, under: 1, more: [[0, .029, .0200]]}, lmg: {r: .0245, z: .275, more: [[0, .058, .0425]]}};
/* the branch someone is breaking off is held like a shaft of its own thickness (44-branch) */
const brkGrip = (e, i) => e.brb && e.brb.ph > 0 && ((e.hold || [])[i] || 0).r != 'light' ? {r: clamp(e.brb.th || .02, .014, .034)} : null;
/* stones come in sizes (vr, in centimetres: 23b): the hand opens wider round a bigger one */
const STONEG = {}, stoneGrip = v => STONEG[v] || (STONEG[v] = {r: .0585 * v / 6.6, ball: 1, s: [.01 * v, .0082 * v, .0094 * v]});
const gripOf = H => H && (H.r == 'off' ? GRIPOFF[H.k] : H.k == 'rock' && H.vr ? stoneGrip(H.vr) : GRIPS[H.k]) || null;
/* how far the middle of a held rod of this thickness is out from where the hand joint is, along the palm's normal.
   (PALMD: from the hand joint back to the skin of the palm) */
const PALMD = .0118;
const gripOut = r => clamp(r - PALMD, -.006, .07);
/* and how far towards the fingers: a fist closes round the roots of the fingers, not the middle of the palm */
const GRIPFWD = .004;
/* from the wrist to the middle of what is held (rest pose) */
/* (a round thing lies in the hollow of the hand, further towards the fingers) */
const gripAt = (rh, i, G) => G.o ? madd(madd(rh, palmN(i), G.o[0]), handDir(i), G.o[1]) : madd(madd(rh, palmN(i), gripOut(G.r)), handDir(i), G.ball ? .012 : GRIPFWD);
const handDir = i => { const d = HUMHAND.dir; return i ? [-d[0], d[1], d[2]] : d };
/* the palm's normal in the rest pose (left; the right is its mirror) */
const palmN = i => { const p = HUMHAND.pn; return i ? [-p[0], p[1], p[2]] : p };
let HUMHAND = {pn: [-.747, -.664, .008], dir: [.477, -.528, .703], back: null, pad: null};

/* the fingers' bending axes, from the way each nail faces (15h-near-hands loads them): every joint folds towards its
   own pad. The base mesh's own guess had one axis for all, and the thumb folded in under the palm */
function gripAxes(H) {
  HUMHAND = {pn: H.pn, dir: H.dir, pad: H.f.map(f => f.pad), back: 1}; GRIPFIT.clear();
  H.f.forEach((f, n) => {
    const j = [...f.j, f.tip];
    for (let k = n ? 0 : 1; k < 3; k++) {
      const d = norm(sub(j[k + 1], j[k])), a = norm(cross(d, mul(f.back[k], -1)));
      HFING.L[n].a[k] = a; HFING.R[n].a[k] = [a[0], -a[1], -a[2]];
    }
    HFING.L[n].tip = f.tip; HFING.R[n].tip = [-f.tip[0], f.tip[1], f.tip[2]];
  });
}
/* a finger's joints after bending: [j0, j1, j2, tip] (rest space, left hand) */
function fingerAt(F, th) {
  let T = null; const J = [...F.j, F.tip], out = [F.j[0]];
  const ap = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  for (let k = 0; k < 3; k++) {
    const R = m4rot(F.j[k], F.a[k], th[k]);
    if (T) { const o = new Float32Array(16); m4mul(T, 0, R, o, 0); T = o } else T = Float32Array.from(R);
    out.push(ap(T, J[k + 1]));
  }
  return out;
}
const GRIPFIT = new Map();
/* the bends that close a hand on G, a rod or a ball of radius r (GRIPS): [thumb .. little finger] x [3 joints] */
function gripFit(G) {
  const r = G.r, key = [round(r * 2000), G.ball | 0, ...(G.more || []).flat()].join(); let v = GRIPFIT.get(key); if (v) return v;
  const F = HFING.L, ax = norm(HGRIP.L), A = gripAt(HJ.haL, 0, G), soft = .0012, up = palmN(0), sd = norm(cross(ax, up));
  /* how far p is from the thing's middle, counted so that r is its surface wherever that is */
  const off = p => { const q = sub(p, A); if (G.ball) return len(q); const w = madd(q, ax, -dot(q, ax)); let d = len(w); for (const [x, y, s] of G.more || []) d = min(d, len(madd(madd(w, sd, -x), up, -y)) - s + r); return d };
  const near = (a, b, t0) => min(off(mix3(a, b, t0)), off(mix3(a, b, (t0 + 1) / 2)), off(b));
  const LIM = [1.5, 1.85, 1.15]; v = [];
  for (let n = 1; n < 5; n++) {
    const th = [0, 0, 0];
    /* joint by joint: the bend that brings the bone's far end onto the surface, without pressing its middle through it */
    for (let k = 0; k < 3; k++) {
      const pad = [.0118, .0098, .0074][k] * (n == 4 ? .86 : 1) - soft; let bu = 0, bc = 1e9;
      for (let u = 0; u <= LIM[k]; u += .03) {
        th[k] = u; const J = fingerAt(F[n], th), pen = r + pad - near(J[k], J[k + 1], .5), c = 5 * max(0, pen) + abs(off(J[k + 1]) - r - pad) + .001 * u;
        if (c < bc) { bc = c; bu = u }
      }
      th[k] = bu;
    }
    v[n] = th;
  }
  /* the thumb comes round the other side and presses on the rod, or lies over the fingers when it is thin */
  const idx = fingerAt(F[1], v[1]), mid = fingerAt(F[2], v[2]);
  const seg = (p, a, b) => { const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / dot(ab, ab)); return dist(p, madd(a, ab, t)) };
  let best = 1e9;
  for (let a = -.4; a <= 1.2; a += .16) for (let b = 0; b <= 1; b += .16) for (let c = 0; c <= 1.2; c += .15) {
    const J = fingerAt(F[0], [a, b, c]); let e = 0;
    const p = mix3(J[2], J[3], .55), q = J[2], g = off(p) - r - .0085, g2 = off(q) - r - .011;
    e += 6 * abs(g) + (g < -.002 ? .4 : 0) + 2 * abs(g2) + (g2 < -.003 ? .4 : 0);
    for (const X of [idx, mid]) for (const s of [p, J[3], q]) for (let k = 0; k < 3; k++) { const d = seg(s, X[k], X[k + 1]) - .0172; if (d < 0) e += -d * 14 }
    /* it lies along the rod towards the index finger's side, not across the little finger */
    e += .006 * max(0, a) + .02 * abs(c - .6) + .012 * abs(b - .4) + 6 * abs(off(J[3]) - r - .007)
      + (G.ball ? 0 : .09) * max(0, dot(norm(sub(J[3], J[1])), ax) - .1);   // round it, not up along it
    if (e < best) { best = e; v[0] = [a, b, c] }
  }
  GRIPFIT.set(key, v); return v;
}
/* a hand at rest, a loose fist (running, fear) and a tight one, thumb first; the little finger always curls the most */
const HANDPOSE = {
  open: [[-.18, .02, .02], [.02, .06, .04], [.0, .06, .04], [.02, .06, .04], [.04, .08, .05]],
  rest: [[-.30, .16, .22], [.26, .42, .22], [.36, .50, .26], [.42, .56, .28], [.46, .58, .30]],
  fist: [[.85, .55, .80], [1.30, 1.62, .95], [1.36, 1.66, .98], [1.38, 1.62, .98], [1.40, 1.55, .95]],
};
/* the bends for how closed a hand is (0 open, .3 at rest, 1 a fist), or closed on G (GRIPS) */
function handPose(C, G, out, trig) {
  const P = HANDPOSE, A = G ? P.open : C < .3 ? P.open : P.rest, B = G ? G.pose || gripFit(G) : C < .3 ? P.rest : P.fist;
  const u = G ? smooth(0, .9, C) : C < .3 ? C / .3 : (C - .3) / .7;
  for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) out[f * 3 + k] = lerp(A[f][k], B[f][k], u);
  /* the first finger lies along the trigger guard */
  if (trig && G) { out[3] = lerp(out[3], .42, u); out[4] = lerp(out[4], .80, u); out[5] = lerp(out[5], .45, u) }
  return out;
}
/* a forearm turns with its hand (the two bones in it roll over each other): more than half of the hand's twist is
   carried by the forearm, or the sleeve and the wrist would be wrung thin where they meet */
Rig.prototype.foreTwist = function (i, el, wr, Rc) {
  const h = [Rc[6], Rc[7], Rc[8]], fd = norm(sub(wr, el)), b = this.B, o = (i ? 10 : 7) * 16, j = i ? 9 : 6;
  const R = m3m(basis(fd, h), this.rb[j]), H = [b[o], b[o + 1], b[o + 2], b[o + 4], b[o + 5], b[o + 6], b[o + 8], b[o + 9], b[o + 10]];
  const q = m3q(m3m(H, m3t(R)));
  let a = 2 * atan2(q[0] * fd[0] + q[1] * fd[1] + q[2] * fd[2], q[3]); a = wrapA(a);
  const T = this.fTw || (this.fTw = [null, null]);
  /* past half a turn it goes on the way it was going, never the other way round in one frame */
  if (T[i] != null) a = T[i] + wrapA(a - T[i]); if (abs(a) > 3.6) a = wrapA(a); T[i] = a;
  const w = a * .6, x = cross(fd, h), hd = dot(fd, h);
  this.limb(j, el, wr, add(add(mul(h, cos(w)), mul(x, sin(w))), mul(fd, hd * (1 - cos(w)))));
};
