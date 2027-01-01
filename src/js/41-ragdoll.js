/* ===== Active ragdoll =====
   Every fall, every death and every struggle to get back up runs through this. The body is a set of
   particles (one per joint) held together by bone-length constraints, with joint limits so knees and
   spines only bend the ways they can. On top of that sit muscles: while there is life in the body,
   each limb is pulled toward a pose held in its parent's frame (arms in, knees up, chin tucked when
   lying; hands out when falling), so the body is springy, never limp spaghetti. Getting up is the
   same body chasing a sequence of poses (roll, push up, a knee under, a hand on a tree, stand)
   laid out in a frame on the ground that the simulation decides and shares over the network.

   Works in the rig's unscaled space (the monster is sculpted small and drawn at MK). */

const RAGK = ['pel', 'spi', 'che', 'nec', 'hea', 'top', 'shL', 'elL', 'wrL', 'haL', 'shR', 'elR', 'wrR', 'haR', 'hiL', 'knL', 'anL', 'baL', 'hiR', 'knR', 'anR', 'baR'];
const RAG_MASS = {pel: 3, spi: 2.4, che: 3, nec: .9, hea: 1.6, top: .5, sh: 1.3, el: .8, wr: .45, ha: .3, hi: 2, kn: 1.3, an: .6, ba: .3};
const RAG_RAD = {pel: .11, spi: .11, che: .12, nec: .06, hea: .085, top: .075, sh: .07, el: .045, wr: .04, ha: .035, hi: .08, kn: .055, an: .045, ba: .035};
const ragBase = k => k.replace(/[LR]$/, '');
/* where each joint hangs from: pelvis frame (legs, spine) or chest frame (arms, head) */
const RAG_PF = ['spi', 'che', 'hiL', 'hiR', 'knL', 'knR', 'anL', 'anR', 'baL', 'baR'], RAG_CF = ['nec', 'hea', 'top', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'haL', 'haR'];

/* ---------- poses ----------
   A pose is joint positions in a local frame: x = the body's left, y = up, z = forward (for lying
   poses, z is where the head points). Specs give the pelvis, which way the spine and the chest face,
   a head nod, and where hands and ankles go; elbows and knees come from IK with a pole. */
function ragPose(J, mon, s) {
  const P = {}, sc = s.sc || 1, U = norm(s.up), X = norm(cross(U, s.fw)), F = cross(X, U);
  const B = v => [X[0] * v[0] + U[0] * v[1] + F[0] * v[2], X[1] * v[0] + U[1] * v[1] + F[1] * v[2], X[2] * v[0] + U[2] * v[1] + F[2] * v[2]];
  P.pel = mul(s.pel, sc);
  for (const k of ['spi', 'che', 'nec', 'shL', 'shR', 'hiL', 'hiR']) P[k] = add(P.pel, B(sub(J[k], J.pel)));
  const hp = s.head || 0, Uh = add(mul(U, cos(hp)), mul(F, sin(hp))), Fh = cross(X, Uh);
  const Bh = v => [X[0] * v[0] + Uh[0] * v[1] + Fh[0] * v[2], X[1] * v[0] + Uh[1] * v[1] + Fh[1] * v[2], X[2] * v[0] + Uh[2] * v[1] + Fh[2] * v[2]];
  P.hea = add(P.nec, Bh(sub(J.hea, J.nec)));
  P.top = add(P.hea, mul(Uh, mon ? .26 : .2));
  const fr = {X, U, F, sc}, la = dist(J.shL, J.elL), lb = dist(J.elL, J.wrL), lh = dist(J.wrL, J.haL), lt = dist(J.hiL, J.knL), ls = dist(J.knL, J.anL), lf = dist(J.anL, J.baL);
  for (const [S, sg] of [['L', 1], ['R', -1]]) {
    const a = s.arm(sg, P, fr), [el, wr] = ik(P['sh' + S], a.t, la, lb, norm(a.pole));
    P['el' + S] = el; P['wr' + S] = wr; P['ha' + S] = madd(wr, norm(a.dir || sub(wr, el)), lh);
    const g = s.leg(sg, P, fr), [kn, an] = ik(P['hi' + S], g.t, lt, ls, norm(g.pole));
    P['kn' + S] = kn; P['an' + S] = an; P['ba' + S] = madd(an, norm(g.dir || F), lf);
  }
  return P;
}
const ragMirror = P => { const o = {}; for (const k in P) { const m = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k; o[m] = [-P[k][0], P[k][1], P[k][2]] } return o };
const vOn = (P, k, v, y) => { const q = add(P[k], v); if (y != null) q[1] = y; return q };
const fX = (f, s) => mul(f.X, s);

/* the poses, for people (mon=0) and the creature (mon=1) */
function ragPoses(J, mon) {
  const sc = mon ? 1.15 : J.pel[1] / .975, P = {}, pz = (s) => ragPose(J, mon, {sc, ...s});
  /* face down, head forward, hands under the shoulders ready to push */
  P.prone = pz({pel: [0, mon ? .17 : .12, 0], up: [0, .1, 1], fw: [0, -1, .02], head: -.45,
    arm: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'shL' : 'shR', add(fX(f, sg * .13 * sc), [0, 0, -.08 * sc]), .04), pole: add(fX(f, sg * .7), [0, .8, -.4])}),
    leg: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'hiL' : 'hiR', add(fX(f, sg * .05), [0, 0, -.84 * sc]), .07), pole: [0, -1, 0], dir: [0, -.7, -.7]})});
  /* on the right side, chest toward +x, top knee drawn up (the recovery position) */
  P.sideR = pz({pel: [0, mon ? .24 : .17, 0], up: [0, .04, 1], fw: [1, 0, 0], head: .15,
    arm: (sg, Q, f) => sg < 0 ? {t: [.34 * sc, .04, .42 * sc], pole: [0, -.4, -.6]} : {t: [.30 * sc, .05, .16 * sc], pole: [0, .7, -.4]},
    leg: (sg, Q, f) => sg < 0 ? {t: [.06 * sc, .07, -.82 * sc], pole: [1, 0, 0]} : {t: [.2 * sc, .1, -.5 * sc], pole: [1, .3, .2]}});
  P.sideL = ragMirror(P.sideR);
  /* on the back, arms at the sides, knees a little up */
  P.supine = pz({pel: [0, mon ? .17 : .12, 0], up: [0, .08, 1], fw: [0, 1, .05], head: .25,
    arm: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'shL' : 'shR', add(fX(f, sg * .15 * sc), [0, 0, -.42 * sc]), .05), pole: add(fX(f, sg * .8), [0, 0, -.3])}),
    leg: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'hiL' : 'hiR', add(fX(f, sg * .05), [0, 0, -.8 * sc]), .07), pole: [0, 1, 0], dir: [0, .8, -.3]})});
  if (mon) {
    /* the creature gets up like an ape: chest off the ground on its long arms, then into its stance */
    P.push = pz({pel: [0, .62, -.12], up: [0, .45, 1], fw: [0, -1, .45], head: -.6,
      arm: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'shL' : 'shR', [sg * .05 * sc, 0, .14 * sc], .1), pole: [0, 0, -1]}),
      leg: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'hiL' : 'hiR', [sg * .06, 0, -.62 * sc], .09), pole: [0, -1, .2], dir: [0, -.3, -1]})});
    P.kneel = P.push;
    P.crouch = pz({pel: [0, .86, -.05], up: [0, .62, 1], fw: [0, -1, .62], head: -.65,
      arm: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'shL' : 'shR', [sg * .1 * sc, 0, .3 * sc], .12), pole: [sg * .3, 0, -1]}),
      leg: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'hiL' : 'hiR', [sg * .1, 0, .05 * sc], .1), pole: [0, 0, 1]})});
    P.stand = pz({pel: [0, .93, 0], up: [0, .62, 1], fw: [0, -1, .62], head: -.7,
      arm: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'shL' : 'shR', [sg * .08 * sc, 0, .34 * sc], .14), pole: [sg * .4, 0, -1]}),
      leg: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'hiL' : 'hiR', [sg * .08, 0, .04 * sc], .09), pole: [0, 0, 1]})});
  } else {
    /* hands and knees */
    P.push = pz({pel: [0, .5, -.06], up: [0, .16, 1], fw: [0, -1, .16], head: -.55,
      arm: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'shL' : 'shR', [sg * .02, 0, .03 * sc], .04), pole: [0, 0, -1]}),
      leg: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'hiL' : 'hiR', [sg * .02, 0, -.44 * sc], .07), pole: [0, -1, .25], dir: [0, -.2, -1]})});
    /* a knee under: left foot planted, right knee on the ground, a hand on the thigh and one on the ground */
    P.kneel = pz({pel: [0, .55, -.06], up: [0, 1, .38], fw: [0, -.38, 1], head: -.25,
      arm: (sg, Q, f) => sg > 0 ? {t: [.13 * sc, .52 * sc, .3 * sc], pole: [.5, 0, -1]} : {t: [-.27 * sc, .04, .28 * sc], pole: [-.5, .2, -1]},
      leg: (sg, Q, f) => sg > 0 ? {t: [.13 * sc, .1, .38 * sc], pole: [0, 0, 1]} : {t: [-.13 * sc, .08, -.44 * sc], pole: [0, -1, .15], dir: [0, -.2, -1]}});
    /* squatting, pushing up off the knees */
    P.crouch = pz({pel: [0, .68, -.12], up: [0, 1, .62], fw: [0, -.62, 1], head: -.45,
      arm: (sg, Q, f) => ({t: [sg * .14 * sc, .57 * sc, .22 * sc], pole: [sg * .6, -.2, -1]}),
      leg: (sg, Q, f) => ({t: [sg * .14 * sc, .1, .03 * sc], pole: [sg * .15, 0, 1]})});
    P.stand = pz({pel: [0, J.pel[1] / sc - .025, 0], up: [0, 1, .03], fw: [0, 0, 1], head: 0,
      arm: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'shL' : 'shR', [sg * .07, -.5 * sc, .04]), pole: [sg * .2, 0, -1]}),
      leg: (sg, Q, f) => ({t: vOn(Q, sg > 0 ? 'hiL' : 'hiR', [sg * .02, 0, .02], J.anL[1]), pole: [0, 0, 1]})});
  }
  /* muscle poses, used only relative to the body's own frames, so they work whatever way up it lies */
  const up = {pel: [0, .9, 0]};
  P.curl = pz({...up, up: [0, 1, .38], fw: [0, -.38, 1], head: .55,
    arm: (sg, Q, f) => ({t: add(Q.hea, add(fX(f, sg * .1), add(mul(f.F, .17 * sc), [0, -.06 * sc, 0]))), pole: add(fX(f, sg * .3), [0, -1, -.4])}),
    leg: (sg, Q, f) => ({t: add(Q['hi' + (sg > 0 ? 'L' : 'R')], [sg * .04, -.36 * sc, .3 * sc]), pole: [0, .4, 1]})});
  P.brace = pz({...up, up: [0, 1, .1], fw: [0, -.1, 1], head: -.35,
    arm: (sg, Q, f) => ({t: add(Q['sh' + (sg > 0 ? 'L' : 'R')], [sg * .08 * sc, -.22 * sc, .44 * sc]), pole: [sg * .5, -.4, -.7]}),
    leg: (sg, Q, f) => ({t: add(Q['hi' + (sg > 0 ? 'L' : 'R')], [sg * .04, -.76 * sc, .14 * sc]), pole: [0, 0, 1]})});
  P.rest = pz({...up, up: [0, 1, .12], fw: [0, -.12, 1], head: .2,
    arm: (sg, Q, f) => ({t: add(Q['sh' + (sg > 0 ? 'L' : 'R')], [sg * .14 * sc, -.4 * sc, .16 * sc]), pole: [sg * .5, -.3, -.8]}),
    leg: (sg, Q, f) => ({t: add(Q['hi' + (sg > 0 ? 'L' : 'R')], [sg * .07, -.8 * sc, .08 * sc]), pole: [0, 0, 1]})});
  /* the moment life goes out: knees buckle forward, the hips drop, the trunk folds over them, arms hang loose */
  P.slump = pz({...up, up: [0, 1, .34], fw: [0, -.34, 1], head: .45,
    arm: (sg, Q, f) => ({t: add(Q['sh' + (sg > 0 ? 'L' : 'R')], [sg * .1 * sc, -.46 * sc, .2 * sc]), pole: [sg * .5, -.2, -.8]}),
    leg: (sg, Q, f) => ({t: add(Q['hi' + (sg > 0 ? 'L' : 'R')], [sg * .07, -.56 * sc, .1 * sc]), pole: [0, 0, 1]})});
  for (const k of ['curl', 'brace', 'rest', 'slump', 'prone']) P[k + 'Rel'] = ragRel(P[k]);
  return P;
}
/* frames of a pose: pelvis (origin pel) and chest (origin che); x left, y up the body, z chest normal */
function ragFrames(p) {
  const fr = (o, upTo, l, r) => { const y = norm(sub(upTo, o)); let x = sub(l, r); x = norm(sub(x, mul(y, dot(x, y)))); return {o, x, y, z: cross(x, y)} };
  return {P: fr(p.pel, p.spi, p.hiL, p.hiR), C: fr(p.che, p.nec, p.shL, p.shR)};
}
const ragLocal = (f, q) => { const d = sub(q, f.o); return [dot(d, f.x), dot(d, f.y), dot(d, f.z)] };
const ragWorld = (f, l) => [f.o[0] + f.x[0] * l[0] + f.y[0] * l[1] + f.z[0] * l[2], f.o[1] + f.x[1] * l[0] + f.y[1] * l[1] + f.z[1] * l[2], f.o[2] + f.x[2] * l[0] + f.y[2] * l[1] + f.z[2] * l[2]];
/* a pose as offsets in its own pelvis and chest frames */
function ragRel(p) {
  const F = ragFrames(p), o = {};
  for (const k of RAG_PF) o[k] = ragLocal(F.P, p[k]);
  for (const k of RAG_CF) o[k] = ragLocal(F.C, p[k]);
  return o;
}
const RAG_POSES = new Map();
const ragPosesOf = (J, mon) => { let q = RAG_POSES.get(J); if (!q) { q = ragPoses(J, mon); RAG_POSES.set(J, q) } return q };

/* the way up from where you lie. a: which way the chest faces (0 down, PI up, +-PI/2 on a side).
   Returns [[pose name, weight], ...]: the weights are how much of the climb each step takes */
function getupPath(a, mon) {
  a = wrapA(a);
  const tail = mon ? [['push', 1], ['crouch', .8], ['stand', .5]] : [['push', 1], ['kneel', 1], ['crouch', .8], ['stand', .7]];
  if (abs(a) < .55) return [['prone', .35], ...tail];
  const side = a > 0 ? 'sideR' : 'sideL';
  if (abs(a) < 2.3) return [[side, .4], ['prone', .6], ...tail];
  return [['supine', .3], [side, .7], ['prone', .6], ...tail];
}
/* where in the path a progress value lands: {i, u} (step i, fraction u toward step i+1) */
function getupAt(path, gp) {
  const tot = path.reduce((s, q) => s + q[1], 0) - path[path.length - 1][1];
  let x = clamp(gp) * tot;
  for (let i = 0; i < path.length - 1; i++) { if (x <= path[i][1] || i == path.length - 2) return {i, u: clamp(x / path[i][1])}; x -= path[i][1] }
  return {i: path.length - 2, u: 1};
}
/* the progress value at which step i begins */
function getupMark(path, i) {
  const tot = path.reduce((s, q) => s + q[1], 0) - path[path.length - 1][1];
  let x = 0; for (let k = 0; k < i; k++) x += path[k][1];
  return x / tot;
}

/* ---------- the body ---------- */
Rig.prototype.ragStart = function (e) {
  const P = this.P, J = this.J, M = this.mon; if (!P.pel) return;
  /* the pose was last worked out somewhere else (they were moved: a respawn, a correction from the host, a test) and
     not posed since: carry it to where the body is, or the ragdoll would start there and drag the body back (a warp)
     (e here is the rig-space view from Rig.update: its pos is already divided by the height scale, like P) */
  {const x = e.pos[0], z = e.pos[2], dx = x - P.pel[0], dz = z - P.pel[2];
   if (dx * dx + dz * dz > 2.25) { let lo = 1e9; for (const q in P) if (Array.isArray(P[q]) && P[q].length == 3 && /^(an|ba|to)/.test(q)) lo = Math.min(lo, P[q][1]);
    const dy = lo < 1e8 ? e.pos[1] + .05 - lo : 0;
    for (const q in P) { const v = P[q]; if (Array.isArray(v) && v.length == 3 && !/^(fw|lf|gr|up|fx)/.test(q)) { v[0] += dx; v[1] += dy; v[2] += dz } } }}
  const r = this.rag = {p: {}, o: {}, pp: {}, w: {}, rad: {}, c: [], t: 0, still: 0, acc: 0, hit: 0, air: 1, gs: 0};
  /* (Rig.update hands the rig a view of the entity already in its own scale: pos, vel, an, hd2 are in rig units) */
  const lim = (v, m) => { const l = len(v); return l > m ? mul(v, m / l) : l >= 0 ? v : [0, 0, 0] }, k = this.k || 1, v = lim(e.vel || [0, 0, 0], TERMINAL / k), kick = lim(e.fallK || [0, 0, 0], 14);
  P.top = add(P.hea, m3v(P.Rh, [0, M ? .26 : .2, 0]));
  for (const q of RAGK) {
    const b = ragBase(q), h = clamp((P[q][1] - P.pel[1]) * 1.1 + 1, .3, 1.9);
    r.p[q] = [...P[q]]; r.pp[q] = [...P[q]];
    /* the blow lands high: the top of the body goes faster than the feet */
    r.o[q] = madd(r.p[q], [v[0] + kick[0] * h / k + (random() - .5) * .25, v[1] + kick[1] / k, v[2] + kick[2] * h / k + (random() - .5) * .25], -1 / 90);
    r.w[q] = 1 / RAG_MASS[b]; r.rad[q] = RAG_RAD[b] * (M ? 1.5 : 1);
  }
  /* a foot was caught (42b tripK): which way they go down on their face */
  if (!M && abs(kick[1] - TRIP.down) < .005) { const l = hypot(kick[0], kick[2]); if (l > .3) r.face = [kick[0] / l, kick[2] / l] }
  /* a creature goes over its own feet and comes down flat on its front (owner message 434): only one that is flung the other way lands on its back */
  if (M && e.state == 'down') { const l = hypot(kick[0], kick[2]), f = l > .3 ? [kick[0] / l, kick[2] / l] : [sin(e.yaw || 0), cos(e.yaw || 0)]; if (f[0] * sin(e.yaw || 0) + f[1] * cos(e.yaw || 0) > -.3) r.face = f }
  const rest = (a, b) => a == 'top' || b == 'top' ? (b == 'hea' || a == 'hea' ? (M ? .26 : .2) : dist(J[a == 'top' ? b : a], add(J.hea, [0, M ? .26 : .2, 0]))) : dist(J[a], J[b]);
  /* c: [a, b, rest, stiffness, min fraction, max fraction] */
  const c = (a, b, s = 1, lo = 1, hi = 1) => r.c.push([a, b, rest(a, b), s, lo, hi]);
  for (const q of ['pel spi', 'spi che', 'che nec', 'nec hea', 'hea top', 'che shL', 'che shR', 'nec shL', 'nec shR', 'shL shR', 'pel hiL', 'pel hiR', 'hiL hiR', 'spi hiL', 'spi hiR',
    'shL elL', 'elL wrL', 'wrL haL', 'shR elR', 'elR wrR', 'wrR haR', 'hiL knL', 'knL anL', 'anL baL', 'hiR knR', 'knR anR', 'anR baR', 'knL baL', 'knR baR', 'nec top']) c(...q.split(' '));
  /* the trunk bends but does not fold, twist round or concertina */
  c('spi', 'shL', .6); c('spi', 'shR', .6); c('pel', 'che', .5, .9, 1.04); c('pel', 'nec', .5, .82, 1.03); c('shL', 'hiR', .35, .88, 1.08); c('shR', 'hiL', .35, .88, 1.08);
  c('shL', 'hiL', .35, .8, 1.06); c('shR', 'hiR', .35, .8, 1.06); c('che', 'top', .6, .8, 1.02); c('shL', 'top', .4, .78, 1.1); c('shR', 'top', .4, .78, 1.1); c('spi', 'hea', .3, .8, 1.02);
  /* a person's neck bends some seventy degrees and no more: the head of a dead body came to lie folded flat on its chest or its back */
  if (!M) { const a = rest('che', 'nec'), b = rest('nec', 'hea'), t = b + rest('hea', 'top'), f = v => sqrt(a * a + v * v + 2 * .34 * a * v); c('che', 'hea', .5, min(1, f(b) / rest('che', 'hea')), 9); c('che', 'top', .5, min(1, f(t) / rest('che', 'top')), 9) }
  /* limbs can fold, not invert or hyper-extend past straight */
  c('hiL', 'anL', 1, .42, 1); c('hiR', 'anR', 1, .42, 1); c('shL', 'wrL', 1, .3, 1); c('shR', 'wrR', 1, .3, 1); c('knL', 'knR', .5, .4, 9); c('anL', 'anR', .4, .3, 9); c('elL', 'che', .3, .55, 9); c('elR', 'che', .3, .55, 9);
  this.ragPoses = ragPosesOf(J, M);
};

/* which way the body lies: a (chest facing: 0 down, PI up, + right side down) and yaw of the head-ward axis */
Rig.prototype.lieInfo = function () {
  const r = this.rag; if (!r) return null;
  const p = r.p, ax = sub(mix3(p.nec, p.hea, .5), mix3(p.pel, mix3(p.hiL, p.hiR, .5), .5));
  const Z = norm([ax[0], 0, ax[2]]), X = [Z[2], 0, -Z[0]];
  const Fc = ragFrames(p).C.z, a = atan2(dot(Fc, X), -Fc[1]);
  const k = this.k || 1;
  return {a, yaw: atan2(Z[0], Z[2]), pel: mul(p.pel, k), still: r.still};
};

/* the campfires near a point: [x, y, z] of the middle of each ring of stones (the campsites' and the small ones in the woods) */
const FIRE_R = .66;
function firesBy(p, R) {
  const L = [], add_ = (x, y, z) => { if (hypot(x - p[0], z - p[2]) < R && abs(y - p[1]) < 3) L.push([x, y, z]) };
  const r = structNear(p[0], p[2], R + 4); if (r && r.t == 'camp') { const [x, z] = toW(r, 2.9, .2); add_(x, r.h, z) }
  for (const q of PLIGHTS) if (q.fire) add_(q.x, q.y, q.z);
  return L;
}

/* the steepest side (rise over run) a slack body stays lying on: down anything steeper it slides */
const RAG_GRIP = .6;

/* hands, wrists and feet hold their pose a little more loosely */
const RAG_SOFT = {haL: 1, haR: 1, wrL: 1, wrR: 1, baL: 1, baR: 1};

/* logs with room under them (over a river, a gully): a part of the body lower than the log's middle is under it or against
   its side, never on it. (Taken for the ground, its top snatched up whoever the water carried under a log, and the bones
   then flung the whole body into the air.) [end, end, thickness], in the body's own scale; ragStep holds the rest out of them */
function logsOver(p, k) {
  const L = [], x = p[0] * k, z = p[2] * k, S = new Set();
  solids(x, z, 4, c => { for (const l of c.clogs || c.logs) {
    if (S.has(l)) continue; S.add(l);
    const dx = l.b[0] - l.a[0], dz = l.b[2] - l.a[2], t = clamp(((x - l.a[0]) * dx + (z - l.a[2]) * dz) / (l.l * l.l)), X = l.a[0] + dx * t, Z = l.a[2] + dz * t, Y = lerp(l.a[1], l.b[1], t);
    if (hypot(X - x, Z - z) < 2.2 * k + l.r && Y > p[1] * k - 2.2 * k && logGap(l, X, Z, Y - l.r * (1 - .25 * t))) L.push([mul(l.a, 1 / k), mul(l.b, 1 / k), l.r / k]);
  } });
  return L;
}

Rig.prototype.ragStep = function (e, dt, G) {
  /* a body laid out by the record of the night (92c) stays exactly as it was kept: no current, foot or stray blow moves it again */
  if (e.kept) { this.ragWrite(e); return }
  const r = this.rag, M = this.mon, k = this.k || 1, h = 1 / 90, PS = this.ragPoses;
  r.acc = min(r.acc + dt, .06); r.t += dt;
  const grab = e.state == 'held' || e.state == 'pinned', AN = grab || e.anH && e.state == 'dead' /* a body in a monster's hands: 50d */ ? e.an : null, live = e.state == 'down' || grab, dead = e.state == 'dead';
  const p = r.p, o = r.o, w = r.w;
  /* time since death (a held body may have been in the ragdoll for a while before it died) */
  if (dead) r.dT = (r.dT || 0) + dt;
  /* ---- what the muscles want this frame ---- */
  const hurt = M ? clamp(1 - e.life / (e.maxLife || 900)) : clamp(1 - e.life / 100), dz = clamp(e.daze ?? e.dz ?? 0), clk = this.clk = (this.clk || 0) + dt;
  /* getting up: the pose to chase, laid out on the ground where the simulation says */
  let GT = null, gw = 0;
  if (e.state == 'down' && e.lie != null && e.go) {
    this.gpS = this.gpS == null ? (e.gp || 0) : damp(this.gpS, e.gp || 0, e.gf > 0 ? 3 : 5, dt);
    const path = getupPath(e.lie, M), at = getupAt(path, this.gpS), A = PS[path[at.i][0]], Bp = PS[path[at.i + 1][0]], u = smooth(0, 1, at.u);
    const c = cos(e.gy), s = sin(e.gy), ox = e.go[0] / k, oz = e.go[1] / k;
    /* the frame: z along e.gy, x the body's left */
    const toW = l => [ox + l[0] * c + l[2] * s, l[1], oz - l[0] * s + l[2] * c];
    GT = {};
    /* the struggle shows in the arms that take the weight (a fine tremor) and a slow sway of the trunk,
       never as the hips bobbing up and down */
    const shake = (M ? .3 : 1) * (.003 + .012 * dz + .008 * hurt) * smooth(0, .25, this.gpS), sway = shake * 1.4;
    for (const q of RAGK) {
      const l = mix3(A[q], Bp[q], u), t = toW(l), gy = G(t[0], t[2], e.pos[1] + 1);
      t[1] = gy + l[1];
      if (shake > .001) {
        if (/^(ha|wr|el)/.test(q)) { const ph = clk * 23 + (q.endsWith('L') ? 0 : 2.1); t[0] += sin(ph) * shake * .6; t[1] += sin(ph * 1.37 + 1) * shake; t[2] += cos(ph * .83) * shake * .6 }
        else if (/^(che|nec|hea|top|sh)/.test(q)) { const ph = clk * 2.3; t[0] += sin(ph) * sway * c; t[2] -= sin(ph) * sway * s }
      }
      GT[q] = t;
    }
    /* a hand on a nearby trunk to steady yourself on the way up */
    if (e.gtr && at.i >= path.length - 4) {
      const T = [e.gtr[0] / k, 0, e.gtr[1] / k], rr = e.gtr[2] / k, side = (T[0] - ox) * c - (T[2] - oz) * s > 0 ? 'L' : 'R';
      const sh = GT['sh' + side], d = norm([sh[0] - T[0], 0, sh[2] - T[2]]);
      const hp = [T[0] + d[0] * (rr + .05), G(T[0], T[2], e.pos[1] + 1) + (M ? 1.1 : .95) * (.6 + .4 * this.gpS), T[2] + d[2] * (rr + .05)];
      const q = smooth(.2, .45, this.gpS);
      GT['ha' + side] = mix3(GT['ha' + side], hp, q); GT['wr' + side] = mix3(GT['wr' + side], madd(hp, d, .07), q);
      GT['el' + side] = mix3(GT['el' + side], mix3(sh, hp, .5), q * .6);
    }
    /* muscles give way on a failed try: the body sags back under its own weight */
    const fail = e.gf > 0 ? .12 : 1;
    gw = smooth(0, .05, this.gpS) * fail * (M ? 1.15 : 1);
  } else this.gpS = null;
  /* the pose held in the body's own frames */
  let REL = null, tone = 0;
  if (live && !GT) {
    /* falling: hands go out to meet the ground. Down: curl up, protect the head; more dazed, more slack */
    const air = r.hit < .25 && r.t < 1.2;
    /* held up off the ground the body is not curling up on the floor: it hangs, legs down, and kicks */
    REL = grab && e.state == 'held' ? PS.restRel : r.face ? r.t < .55 ? PS.braceRel : PS.proneRel /* flat on the face, not balled up */ : air ? PS.braceRel : M ? PS.restRel /* (a creature balled up like a person stood on its head, its long legs in the air) */ : PS.curlRel;
    tone = air ? .05 : (r.t < 1.2 ? .045 : .028) * (1 - .55 * dz) * (1 - .3 * hurt);
    if (grab) tone *= .35;
    /* falling off something: arms wheel, legs kick, a hand catches at it (42c-tumble) */
    else { REL = this.ragFlail(e, REL, dt); tone = lerp(tone, .13, r.fk || 0); this.ragClutch(e, dt) }
    r.tl = tone;
  } else if (GT) {
    REL = PS.curlRel; tone = .03 * (1 - gw);
  } else if (dead) {
    /* the moment of death: the knees buckle and the trunk folds (a slump, not a plank toppling); then the
       tension drains out of the body over a second or two and it lies as it fell */
    /* a body already lying on the ground when it dies (pinned, down, crawling) has nothing left to slump:
       pulling it toward the standing slump would lever the hips up off the ground */
    if (r.lyD == null) r.lyD = r.hit > .15 && p.pel[1] - G(p.pel[0], p.pel[2], p.pel[1] + .35) < .3 ? 1 : 0;
    /* left the game (94c-leave), or the cold took them (55e): nobody struck them, they sink down and end laid out, not folded up in a heap: the
       limbs ease straight on the way down and go slack a moment later than after a killing blow */
    const gone = /^(left|cold)$/.test(e.how) && !r.lyD;
    if (gone && !r.lay) { const D = (a, b) => dist(this.J[a], this.J[b]); r.lay = [['che', 'knL'], ['che', 'knR'], ['hiL', 'anL'], ['hiR', 'anR'], ['hea', 'pel']].map(([a, b]) => [a, b, D(a, b)]) }
    /* killed, and out of the creature's hands: they fall any which way, but once down the weight of the limbs opens the body
       again (a dead body has nothing to hold it folded shut, face on the shins). How far differs from one to the next */
    if (!gone && !M && !AN && !e.torn && !r.open) {
      const D = (a, b) => dist(this.J[a], this.J[b]), v = i => { const x = sin((e.id || 1) * 12.99 + i * 78.23) * 43758.5; return x - floor(x) };
      r.open = [['che', 'knL', .9 + .08 * v(1)], ['che', 'knR', .9 + .08 * v(2)], ['hiL', 'anL', .78 + .2 * v(3)], ['hiR', 'anR', .78 + .2 * v(4)], ['hea', 'pel', .96]].map(([a, b, f]) => [a, b, D(a, b) * f / .92]);
    }
    /* torn in two: each half opens out by itself, and the two lie apart (ragPart) */
    if (!M && !AN && e.torn && !r.open) { const D = (a, b) => dist(this.J[a], this.J[b]); r.open = [['hiL', 'anL', .97], ['hiR', 'anR', .9], ['hea', 'spi', .9]].map(([a, b, f]) => [a, b, D(a, b) * f / .92]) }
    const sk = r.lyD ? 1 : gone ? smooth(.18, .5, r.dT) : smooth(.22, .6, r.dT), A = PS.slumpRel, B = PS.restRel;
    REL = {}; for (const q in A) REL[q] = mix3(A[q], B[q], sk);
    tone = (/^bled/.test(e.how) ? .024 : .03) * exp(-r.dT * 1.4) + .004 * smooth(2.6, 1.2, r.dT);
    /* once it is down on the ground what is left of the muscle lets go: a dead body pulled toward a pose
       while it lies there levers its hips and knees about (the 'breathing' corpse) */
    if (gone) tone = .034 * smooth(2.2, .9, r.dT) * (1 - smooth(.9, 1.5, r.hit)); else tone *= 1 - smooth(.25, .9, r.hit);
    if (r.limp) tone = 0;   // (it had lain already: nothing in it pulls any more)
    /* dying in someone's hands (or while down): the slump takes over from the slack body it was, it does
       not snap the limbs into place */
    if (r.tl != null && !r.lyD && !r.limp) tone = lerp(r.tl, tone, smooth(0, .4, r.dT));
  }
  /* tripped: the feet stay, the body goes over them like a plank, chest first, the hands out in front to meet the ground */
  if (r.face && live && !AN && r.t < .6) {
    const [fx, fz] = r.face, u = r.t < .55;
    if (u) {
      const C = ragFrames(p).C;
      for (const [q, a] of [['spi', 3], ['che', 7], ['nec', 8], ['hea', 8], ['top', 8], ['shL', 7], ['shR', 7], ['wrL', 11], ['wrR', 11], ['haL', 11], ['haR', 11]]) { const d = a * dt * h / k; o[q][0] -= fx * d; o[q][2] -= fz * d }
      /* and square to it: a shoulder that hangs back comes round, so they land on the chest and not on a side */
      { const X = C.x, f = clamp(X[0] * fx + X[2] * fz, -1, 1) * 26 * dt * h / k, y = clamp(X[1], -1, 1) * 26 * dt * h / k; for (const [q, s] of [['shL', 1], ['shR', -1], ['hiL', .6], ['hiR', -.6]]) { o[q][0] += fx * f * s; o[q][2] += fz * f * s; o[q][1] += y * s } }
      for (const q of ['anL', 'anR', 'baL', 'baR']) for (const i of [0, 2]) o[q][i] = lerp(o[q][i], p[q][i], 1 - exp(-9 * dt));
    }
  }
  /* held: kicking and pushing at the arms that hold them */
  if (AN && !e.kst && !dead) {
    const th = .45 + .75 * (e.thr || 0), C = ragFrames(p).C;
    for (const [S, q] of [['L', 1], ['R', -1]]) {
      /* the legs are moved, not flung: the kick is mostly a change of place (the old position goes along
         with it), so it never piles up into speed that makes the feet buzz */
      const a = sin(clk * (9 + 3 * th) + q * 1.7), b = cos(clk * (7.5 + 3 * th) + q), f = .010 * th * min(2, dt * 60) * smooth(0, .5, r.t);
      for (let i = 0; i < 3; i++) { const da = f * (C.z[i] * a * .9 + C.x[i] * q * b * .3), dk = f * (C.z[i] * (.15 + .6 * a));/* kicks go both ways: a held person kicks at the air, they do not fold up into a ball */ p['an' + S][i] += da; o['an' + S][i] += da * .8; p['kn' + S][i] += dk; o['kn' + S][i] += dk * .8 }
      if (okL(e, q > 0 ? 0 : 1)) { const g = e.sk > .3 && e.hd2 ? e.hd2 : AN.che || madd(p.hea, sub(p.hea, p.pel), .6)/* (dragged by a leg: they claw at the ground, 46e) */; for (let i = 0; i < 3; i++) p['wr' + S][i] += clamp(g[i] + (i == 1 ? .12 * b : C.x[i] * q * .16) - p['wr' + S][i], -.3, .3) * (e.sk > .3 ? .14 : .035) }
    }
  }
  /* the hands that take hold of a body arrive over time: each hold starts where that part of the body is
     and travels to the hand at a limited speed, so a grab or a pin drags the body through the air and down
     instead of teleporting it there */
  let ANS = null;
  /* (off the ground: whoever had lain there falls anew when they are let go. They counted as lying still, and stopped in the air where
     the hands had opened) */
  if (AN && e.state == 'held') r.hit = r.calm = 0;
  if (AN) {
    /* the gap between the body and the hand closes at a limited speed; the hand's own motion is followed at once */
    const S0 = r.anS || (r.anS = {}), vmax = (e.state == 'pinned' ? 3.2 : 2.6) / k * dt;
    /* lifted and now held in a creature's hands (46c heldFirm): the chest is where its hands are, whatever the body does */
    const firm = typeof heldFirm == 'function' && heldFirm(e, r.t);
    ANS = {};
    for (const q in AN) {
      if (!AN[q] || !p[q]) continue;
      const t = AN[q], T0_ = r.anT || (r.anT = {});
      /* the hold moving to another hand (or another spot) in one frame is a jump of the target, not of the body:
         it goes into the gap that closes over time */
      const sw = e.an ? swung(e) * dt : 0/* (swung down hard: 46f; what is faster than that stays behind) */, gone_ = S0[q] && T0_[q] ? dist(T0_[q], t) : 0;
      if (gone_ > (sw || .2) / k) S0[q] = madd(S0[q], sub(T0_[q], t), sw ? 1 - sw / k / gone_ : 1);
      T0_[q] = t;
      const o0 = S0[q] || (S0[q] = sub(p[q], t));
      const d = mul(o0, 1 - exp(-(firm ? 9 : 6) * dt)), l = len(d);
      S0[q] = l > vmax && !firm ? madd(o0, d, -vmax / l) : sub(o0, d);
      ANS[q] = add(t, S0[q]);
      /* and however fast the hands move (a snatch, a shake), the body they hold is carried at no more than a
         body can be swung: the rest goes into the gap, which closes over the next frames */
      const AP = r.anP || (r.anP = {});
      if (AP[q] && !firm) { const dv = sub(ANS[q], AP[q]), dl = len(dv), cap = 2.4 / k * dt; if (dl > cap) { const c = mul(dv, 1 - cap / dl); ANS[q] = sub(ANS[q], c); S0[q] = sub(S0[q], c) } }
      /* and a hold never leads the part it holds by more than a hand's breadth: when the body cannot follow
         (the bones resist, it is torn loose) the hold waits for it rather than snatching it across in a frame */
      const gp = sub(ANS[q], p[q]), gl = len(gp), mx = .25 / k;
      if (gl > mx && !firm) { const c = mul(gp, (gl - mx) / gl); S0[q] = sub(S0[q], c); ANS[q] = sub(ANS[q], c) }
    }
    for (const q in ANS) r.anP[q] = ANS[q];
    /* two hands on one body (the chest and the hips) never pull it out longer than it is: the body strains a
       little, it is not stretched like rubber (which then snapped back half a metre when it tore). Once it is torn
       the halves part as the holds close their gaps over time */
    if (ANS.che && ANS.pel && !e.torn) {
      const L = dist(this.J.pel, this.J.che) * 1.12, d = sub(ANS.pel, ANS.che), l = len(d);
      if (l > L) { const c = mul(d, (l - L) / 2 / l); ANS.pel = sub(ANS.pel, c); S0.pel = sub(S0.pel, c); ANS.che = add(ANS.che, c); S0.che = add(S0.che, c) }
    }
  } else if (r.anS) {
    /* let go: the body keeps only some of the speed the hands gave it (a shaken victim is dropped, not thrown) */
    for (const q of RAGK) for (let i = 0; i < 3; i++) o[q][i] = p[q][i] - (p[q][i] - o[q][i]) * .35;
    r.anS = r.anT = r.anP = null;
  }
  /* ground under each particle, found once a frame (a plane is plenty for the substeps). Past the edge of the world there
     is none: a body that goes over falls, scrapes down the face at most, and is gone (21c rimClear) */
  const slack = dead && !AN, slope = slack ? {} : null;
  const LO = logsOver(p.pel, k), lo = {};
  const gnd = {}, rim = rimDist(p.pel[0] * k, p.pel[2] * k) > -12;
  let gone = 0; const hole = !this.mon && holeNear(p.pel[0] * k, p.pel[2] * k, 1.5), holeIn = hole && hypot(p.pel[0] * k - hole.x, p.pel[2] * k - hole.z) < hole.r - .08 && p.pel[1] * k < hole.y + 1.3;
  for (const q of RAGK) {
    const a = p[q];
    if (rim) { const v = mul(a, k); if (domeKeep(v, r.rad[q] * k, e)) { const b = o[q], x = v[0] / k - a[0], z = v[2] / k - a[2]; a[0] += x; a[2] += z; b[0] += x * .5; b[2] += z * .5 } }   // (the dome: 21e)
    if (rim) {
      const v = mul(a, k), dn = rimClear(v, r.rad[q] * k);
      if (dn) { const b = o[q], x = v[0] / k - a[0], z = v[2] / k - a[2]; a[0] += x; a[2] += z; if (x || z) { b[0] = a[0] - (a[0] - b[0] - x) * .8 - x * .25; b[2] = a[2] - (a[2] - b[2] - z) * .8 - z * .25; b[1] += (a[1] - b[1]) * .04 } gnd[q] = -1e9; gone = max(gone, dn); continue }
    }
    if (holeIn) {   // (the hips are over it: the rest of them goes down after, it does not stay lying across)
      const v = mul(a, k), x = v[0] - hole.x, z = v[2] - hole.z, d = hypot(x, z), m = max(.06, holeR(hole, v[1]) - r.rad[q] * k); if (d > m) { const s = min(d - m, v[1] > hole.y ? .035 : 9) / d / k; a[0] -= x * s; a[2] -= z * s } gnd[q] = hole.b / k; continue;
    }
    if (hole) { const v = mul(a, k); if (holeKeep(v, r.rad[q] * k)) { a[0] = v[0] / k; a[2] = v[2] / k } }   // (down a well: 22h)
    if (LO.length) surf.und = -.35 * k;
    let g = G(a[0], a[2], a[1] + .35);
    surf.und = null;
    if (LO.length) for (const l of LO) { const [A, B] = l, x = B[0] - A[0], z = B[2] - A[2], t = clamp(((a[0] - A[0]) * x + (a[2] - A[2]) * z) / (x * x + z * z)); if (a[1] < lerp(A[1], B[1], t)) (lo[q] || (lo[q] = [])).push(l) }
    /* the top of a thing beside it is no ground. (Asked for a foot, whatever is less than a step up counts: the eaves of a cabin, a table,
       the roof of a car snatched up a head that was beside them in one frame, and the bones flung the whole body metres into the air.)
       A stone or a log has only one top: what slides against its side stops there */
    if (!GT && g > a[1] + .25 / k) {
      const l0 = collide.low; collide.low = r.rad[q] * k; for (const d of [.35, 0, -.2, -.4]) if (g > a[1] + .25 / k) g = min(g, G(a[0], a[2], a[1] + d / k)); collide.low = l0;
    }
    if (!GT) {
      const L = r.gx || (r.gx = {}), b = o[q], m = a[1] - r.rad[q] + .12 / k, t = g > m ? terrainH(a[0] * k, a[2] * k) / k + .05 : 0, l = L[q];
      if (g > m && g > t && l && (l[2] += dt) < (r.lay ? 99 : .5)) { a[0] = b[0] = l[0]; a[2] = b[2] = l[1]; g = min(g, G(a[0], a[2], a[1])) } else if (!(g > m && g > t)) L[q] = [a[0], a[2], 0];
      /* and what is in it for good comes up out of it bit by bit */
      if (g > m && g > t) g = max(t, min(g, a[1] - r.rad[q] + .07 / k));
    }
    gnd[q] = g;
    /* which way is down here, and how steep: a slack body slides off the side of a rock (it does not stick where it touched) */
    if (slack && a[1] - g < r.rad[q] + .1) {
      const E = .07 / k, x = (g - G(a[0] + E, a[2], a[1] + .35)) / E, z = (g - G(a[0], a[2] + E, a[1] + .35)) / E, s = hypot(x, z);
      if (s > RAG_GRIP) slope[q] = [x / s, z / s, min(s, 1.6)];
    }
  }
  if (slack && r.hit > 0) for (const q in slope) { r.steep = 1; break }   // it lies against something steep: it needs longer to come open
  /* water: buoyancy, drag toward the flow, sliding over the bed (46-water-body) */
  const WT = this.ragWaterPrep(e);
  /* a creature's foot on the body: the body is pushed out from under it (46c ragPushers), so a sole never sinks through.
     Only a foot that can reach the body counts: a creature standing beside it does not keep it from coming to rest (and where
     the host says it rests, r.at, only one that is really on it: 88p layGo) */
  const PU = typeof ragPushers == 'function' ? ragPushers(e).map(([A, B, R]) => [mul(A, 1 / k), mul(B, 1 / k), R / k])
    .filter(([A, B, R]) => RAGK.some(q => { const a = p[q], n = r.rad[q] + R + (r.at ? 0 : .3) / k; return min(dist(a, A), dist(a, B), dist(a, mix3(A, B, .5))) < n })) : [];
  /* how far the trunk of a dead body is off the ground. Against a rock, over a creature's foot or on the bed of a lake, a body
     that is still propped up (sitting, kneeling, held off by its own limbs) is not brought to rest: it topples, slides and drapes under its own
     weight. On open ground it settles as it is: kept loose there, one in two was still toppling two seconds later */
  const high = max(p.hea[1] - gnd.hea - r.rad.hea, p.che[1] - gnd.che - r.rad.che, p.pel[1] - gnd.pel - r.rad.pel) * k;
  /* the Skinwalker's arms are so long and heavy that it came to rest on its hands and knees, as if it were about to get up: they slide out from under it */
  const flop = !dead || AN || WT ? 0 : M ? isSkin(e) ? smooth(.25, .8, r.dT) * smooth(6, 4.5, r.dT) * smooth(.12, .3, high) * smooth(0, .3, r.hit) : 0
    /* (and a person who came down on both hands stayed up on their straight arms, head raised, as if doing press-ups) */
    : e.torn || PU.length ? 0 : smooth(.4, .9, r.dT) * smooth(4.2, 3.4, r.dT) * smooth(.22, .36, high) * smooth(.1, .4, r.hit);
  const prop = max(flop, slack && (r.steep || WT || PU.length) ? smooth(.07, .2, high) : 0);
  /* air drag, and a body that has hit the ground loses its motion fast: once a dead body is down it comes
     to rest within a second or so instead of rocking on its springs */
  const settle = dead ? smooth(.05, .7, r.hit) : 0;
  /* and after a second or two on the ground the last of the motion drains away (the way a body's weight
     settles into the ground), so it is lying still by ~1.5 s instead of creeping for another second */
  const rest = dead && r.hit > .2 ? smooth(.6, 1.2, r.dT) * smooth(.3, .9, r.hit) : 0;
  /* a body flung through the air (thrown, slammed: 85 'fling') keeps its speed until it lands: air barely slows a person */
  const damp_ = (r.fly || e.tb) && !grab ? .998 : GT ? lerp(.995, .955, gw) : live ? (AN || WT || (e.gp || 0) > 0 ? .99 : lerp(.99, .9, smooth(.7, 1.6, r.hit)))/* (winded, they lie still: a limb that was held off by another one kept swinging till they got up) */ : lerp(lerp(.995, .93, settle) * (1 - .4 * rest), .99, prop);
  /* a body in water never sleeps (the flow keeps moving it), nor one with a creature's foot on it */
  if (!e.frozen && !r.lg && (AN/* (taken hold of where they lay still: they stayed on the ground under its hands) */ || WT && !r.at/* (where the host says it lies: 88p) */ || PU.length || (live && e.gp > 0))) r.sleep = 0;
  /* lost to sight, far below: let go of it */
  if (gone > 170 && dead) { r.sleep = 1; r.lost = 1 }
  /* resting: nothing left to simulate, the body stays exactly as it lies */
  if (r.sleep) { r.still += dt; this.ragWrite(e); return }
  /* someone who left the game: what is still up in the air falls like anything else (the damping that stills a body on the ground
     would let it sink as if through treacle, a standing monster above all), until it is down */
  const loose = r.lay ? smooth(M ? 3 : 2.6, M ? 2.2 : 1.8, r.dT) : 0;
  /* and a little later the very last of the motion is let out of it, also when it ended up hung over a log or against a tree,
     where the solver would keep a limb trembling: from then on it is as still as the ground */
  r.lain = high < .2 ? (r.lain || 0) + dt : 0;   // how long the trunk has been lying: then the limbs come to rest too
  /* a body high above the ground must not be frozen in the air by the settling damp: let it come down first */
  /* folded shut yet, chest on the thighs: it gets the time a body against something steep has to come open */
  const shut = r.open && !e.torn && !M && r.open.slice(0, 2).some(([a, b, L]) => dist(p[a], p[b]) < L * .8), long = r.steep || shut;
  const ebb = ((r.lay || r.open && !AN) && !WT && !PU.length ? max(smooth(M ? 3.2 : 2.5, M ? 4 : 3.3, r.dT), r.lay || M || long ? 0 : smooth(1.2, 1.8, r.dT) * smooth(.15, .5, r.lain)) * smooth(.8, 1.5, r.hit) : 0) * (dead ? (1 - smooth(.7, 1.0, high)) * (M ? 1 : 1 - min(1, flop * 2)) : 1), P0 = ebb ? RAGK.map(q => [...p[q]]) : null;
  while (r.acc >= h) {
    r.acc -= h;
    /* integrate (keeping where each joint was, so the drawn body moves evenly between substeps) */
    for (const q of RAGK) r.pp[q] = [...p[q]];
    for (const q of RAGK) { const a = p[q], b = o[q], dq = loose && a[1] > gnd[q] + r.rad[q] + .06 ? lerp(damp_, max(damp_, .982), loose) : damp_; for (let i = 0; i < 3; i++) { const v = (a[i] - b[i]) * dq; b[i] = a[i]; a[i] += v } a[1] -= 9.8 / k * h * h }
    if (WT) this.ragWaterSub(WT, h);
    /* a dead body propped upright (on the bed of water, steep ground or a creature's foot) must topple onto its side
       or back, never stay sitting on its hips with the chest still up in the air; the push stops once the trunk is down */
    if (prop > 0 && dead && !M && !AN) {
      const tx = p.che[0] - p.pel[0], ty = p.che[1] - p.pel[1], tz = p.che[2] - p.pel[2];
      if (ty > .16 && hypot(tx, tz) < .26) {
        let sx = p.hiL[0] - p.hiR[0], sz = p.hiL[2] - p.hiR[2], sl = hypot(sx, sz);
        if (sl < .04) { sx = 1; sz = 0; sl = 1 }
        const d = prop * .00028 * ((e.id || 0) & 1 ? 1 : -1) / sl / k;
        for (const q of ['che', 'spi', 'nec', 'hea', 'top', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'haL', 'haR']) { p[q][0] += sx * d; p[q][2] += sz * d }
      }
    }
    if (flop) for (const [sh, L] of [['shL', ['elL', 'wrL', 'haL']], ['shR', ['elR', 'wrR', 'haR']], ['hiL', ['knL']], ['hiR', ['knR']]]) {
      const c = p[sh[0] == 's' ? 'che' : 'pel'], x = p[sh][0] - c[0], z = p[sh][2] - c[2], l = hypot(x, z) || 1, d = flop * .0011 / k;
      for (const q of L) { p[q][0] += x / l * d; p[q][2] += z / l * d }
    }
    /* held off the ground, the legs swing from the hips and the swing dies away: they hang, they do not whip
       round over the head when the body is lifted or stopped */
    if (AN) { const vp = sub(p.pel, o.pel); for (const q of ['hiL', 'hiR', 'knL', 'knR', 'anL', 'anR', 'baL', 'baR']) { const a = p[q], b = o[q]; for (let i = 0; i < 3; i++) { const rv = (a[i] - b[i]) - vp[i]; b[i] += rv * .06 } } }
    /* muscles: each joint toward where the pose holds it in its parent's frame, the parent pushed back */
    if (REL && tone > 0) {
      const F = ragFrames(p);
      /* a damped drive: most of the correction is positional (moves the old position too), only a little becomes speed */
      /* and a damper on the joint: motion relative to the parent is soaked up, so a limb settles on its
         target instead of swinging round it (under-damped muscles are what made bodies jiggle) */
      const kd = min(.3, tone * 5);
      const pull = (q, fr, org) => { const t = ragWorld(fr, REL[q]), a = p[q], b = o[q], A = p[org], Bo = o[org], wq = w[q], wo = w[org], s = tone * (RAG_SOFT[q] ? 1.6 : 2), fq = wq / (wq + wo), fo = wo / (wq + wo);
        for (let i = 0; i < 3; i++) { const d = (t[i] - a[i]) * s, dq = d * fq, dr = d * fo; a[i] += dq; b[i] += dq * .75; A[i] -= dr; Bo[i] -= dr * .75;
          const vr = ((a[i] - b[i]) - (A[i] - Bo[i])) * kd; b[i] += vr * fq; Bo[i] -= vr * fo } };
      /* a body torn in two has no muscle left below the tear (and its pelvis frame would point at a spine that
         is now in the other hand, swinging the legs round toward it) */
      if (!e.torn) for (const q of RAG_PF) if (q != 'spi') pull(q, F.P, 'pel');
      for (const q of RAG_CF) if (!AN || !/^(wr|ha|el)/.test(q)) pull(q, F.C, 'che');
    }
    /* getting up: the whole body chases the pose; the trunk leads, hands and feet plant */
    if (GT && gw > 0) for (const q of RAGK) {
      const t = GT[q], a = p[q], b = o[q], s = gw * (/^(pel|che|spi)/.test(q) ? .09 : /^(ha|ba|an|kn)/.test(q) ? .07 : .05);
      for (let i = 0; i < 3; i++) { const d = (t[i] - a[i]) * s; a[i] += d; b[i] += d * .8 }
    }
    /* someone who left the game, once down: what holds them folded lets go and the body lies out along the ground (the
       knees and hips open to a loose bend, never past it), so nobody ends on their knees with their face in the dirt */
    const LY = r.lay || (AN || WT || PU.length ? null : r.open);
    if (LY) {
      /* someone who left or froze opens out on the way down, without waiting for a ground hit (a body sinking off a seat
         or log may never register one before it lies still); a body that fell to a blow still opens once it is down */
      const sunk = !!r.lay, u = sunk ? smooth(.15, 1.0, r.dT) : smooth(.35, 1.4, r.dT) * smooth(.05, .4, r.hit), v = smooth(M ? 3 : long ? 2.9 : 2.5, M || long ? 2.3 : 1.8, r.dT);   // (v: then nothing moves it any more)
      const v2 = sunk ? smooth(3.35, 2.55, r.dT) : v, uu = sunk ? max(u, .3 * smooth(.3, 1.2, r.dT)) : u;
      if (u * v2 > 0) for (const [a, b, L] of LY) {
        const A = p[a], B = p[b], d = sub(B, A), l = len(d) || 1e-4, g = L * .92 * uu - l; if (g <= 0) continue;
        const s = min(g * (sunk ? .15 : .16), r.steep || r.lay ? M ? .021 : .019 : .008 + .03 * smooth(.9, .6, l / L)/* (the more the tighter it is folded) */) * v2 / l / (w[a] + w[b]);
        for (let i = 0; i < 3; i++) { const q = d[i] * s; A[i] -= q * w[a]; o[a][i] -= q * w[a] * .9; B[i] += q * w[b]; o[b][i] += q * w[b] * .9 }
      }
    }
    if (dead && e.torn && !AN && !M && r.dT < 2.6) this.ragPart(p, o, smooth(.05, .3, r.dT) * smooth(2.6, 1.9, r.dT));
    /* constraints, joint limits */
    for (let it = 0, nIt = Q === QUAL.low ? 5 : 7; it < nIt; it++) {
      ragBones(r, e);
      if (it == 3) this.ragLimits(p, !!e.torn);
      if (it > 1 && !M && !AN && !e.torn) this.ragApart(p, w);   // (in a creature's hands the legs hang, and a push at them would swing the whole body round the hold)
      /* a plain positional pull (the speed is what the body really did over the step): moving the old
         position along with it, a hold the bones or the ground resist would pump speed in every pass */
      if (ANS) { const gk = smooth(0, .45, r.t); for (const q in ANS) { const a = p[q], t = ANS[q]; for (let i = 0; i < 3; i++) a[i] += (t[i] - a[i]) * (.10 + .55 * gk) } }
    }
    for (const [A, B, R] of PU) {
      const ab = sub(B, A), ll = max(1e-6, dot(ab, ab));
      for (const q of RAGK) {
        const a = p[q], u = clamp(dot(sub(a, A), ab) / ll), c = madd(A, ab, u), d = sub(a, c), L = len(d), mn = R + r.rad[q];
        if (L < mn && L > 1e-5) { const f = (mn - L) / L, b = o[q]; for (let i = 0; i < 3; i++) { a[i] += d[i] * f; b[i] += d[i] * f * .7 } }
      }
    }
    /* the underside and the sides of a log overhead: out of it the short way, and what speed went into it is gone */
    for (const q in lo) for (const [A, B, R] of lo[q]) {
      const a = p[q], b = o[q], ab = sub(B, A), t = clamp(dot(sub(a, A), ab) / max(1e-6, dot(ab, ab))), d = sub(a, madd(A, ab, t)), L = len(d), mn = R * (1 - .25 * t) + r.rad[q];
      if (L < mn && L > 1e-5) { const f = min(mn - L, .02) / L; for (let i = 0; i < 3; i++) { a[i] += d[i] * f; b[i] += d[i] * f * .95 } }
    }
    /* ground: no sinking, a little bounce, friction */
    let mv = 0, hits = 0;
    for (const q of RAGK) {
      const a = p[q], b = o[q], g = gnd[q] + r.rad[q];
      if (a[1] < g + .004) {/* resting on the ground: friction, and contacts soak up the jitter of the solver. A living
        body lands with a little give; a dead one does not bounce at all */
        const vy = a[1] - b[1]; let fr = (GT ? .5 : dead ? shut && r.dT > .5 && r.dT < 2.5 ? .2/* (folded shut, it slides open along the ground) */ : .4 + .4 * settle * (1 - prop) : .4) * (WT ? WT.f[q] * (1 - .8 * prop) : 1), sl = slope && slope[q]; if (sl) fr = min(fr, .12); if (a[1] < g) a[1] = g; b[1] = a[1] - (vy < -.02 && !dead ? -vy * .1 : 0); b[0] += (a[0] - b[0]) * fr; b[2] += (a[2] - b[2]) * fr; hits++;
        if (sl) { const u = 9.8 / k * h * h * (sl[2] - RAG_GRIP) / (1 + sl[2] * sl[2]); b[0] -= sl[0] * u; b[2] -= sl[1] * u } }
      if (q == 'pel' || q == 'che' || q == 'hea') mv = max(mv, abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]));
    }
    /* someone alive who lies on the ground may turn and curl up, but no knee or elbow is thrown about by its own joints: where
       the hinge of a knee, the belly in front of a thigh and the pose they curl into disagree, a leg used to whip round at
       10 to 18 m/s (test-settle 'down') */
    if ((live || dead) && !AN && !WT && (live ? r.hit > .35 : r.dT > .2)) {
      const u = p.pel, v = o.pel, mx = max(2.2, 1.4 * hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) / h * k + 1.2) * h / k;
      for (const q of RAGK) { const a = p[q], b = o[q], l = hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (l > mx) for (let i = 0; i < 3; i++) b[i] = a[i] - (a[i] - b[i]) * mx / l }
    }
    /* nor does a dead body rise again once it is down. Where a knee was bent the wrong way or a thigh stood in the belly the joints pushed it
       right, sixty times a second, and that became speed: somebody who had sunk down where they stood sprang up again to the height of
       their hips, one in five of those who bled to death. What the ground pushes up is another matter */
    if (dead && !r.lay && !AN && !WT && !PU.length && r.hit > .03) for (const q of RAGK) {
      const a = p[q], b = o[q], up = a[1] - r.pp[q][1], mx = (/^(pel|spi|che|hi)/.test(q) ? .3 : .9) * h / k; if (up <= mx || a[1] < gnd[q] + r.rad[q] + .004) continue;
      a[1] -= (up - mx) * .8; b[1] = max(b[1], a[1] - mx);
    }
    /* someone lying knocked down and not yet pushing up stays still where they lie: no slow turning or limb drift */
    if (live && !AN && !WT && !(e.gp > 0) && r.t > 1.15 && r.hit > .2) {
      const mx = .07 * h / k;
      for (const q of RAGK) { const a = p[q], b = o[q], l = hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (l > mx) for (let i = 0; i < 3; i++) b[i] = a[i] - (a[i] - b[i]) * mx / l }
    }
    if (hits > 2) { r.hit += h; r.fly = 0 }
    /* off the roof or the log it had come down on: it falls again, slack, and counts as lying only where it lands (the stillness of
       a body that lies held it in the air there) */
    r.up = hits || WT || AN ? 0 : (r.up || 0) + h; if (dead && r.up > .25 && r.hit > 0) { r.hit = r.lain = r.calm = 0; r.limp = 1; r.dT = min(r.dT, 1) }
    r.still = mv < .002 ? r.still + h : 0;
  }
  if (ebb) RAGK.forEach((q, j) => { for (let i = 0; i < 3; i++) { const d = (P0[j][i] - p[q][i]) * ebb; p[q][i] += d; o[q][i] += d; r.pp[q][i] = lerp(r.pp[q][i], P0[j][i], ebb) } });
  /* a dead body goes to sleep once every part of it has come to rest */
  if (live && !AN && !WT && !(e.gp > 0) && r.t > 1.15 && r.hit > 0 && !r.sleep) {
    let vm = 0; for (const q of RAGK) { const a = p[q], b = o[q]; vm = max(vm, abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])) }
    r.calm = vm < .0025 ? (r.calm || 0) + dt : 0;
    if (r.calm > .15) { r.sleep = 1; for (const q of RAGK) { o[q] = [...p[q]]; r.pp[q] = [...p[q]] } }
  }
  if (dead && r.dT > .8) {
    let vm = 0; for (const q of RAGK) { const a = p[q], b = o[q]; vm = max(vm, abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])) }
    r.calm = vm < .0012 ? (r.calm || 0) + dt : 0;
    /* never fall asleep in the air (or hung high on something): a dead body that is still up off the ground must come down */
    let hi = 0; for (const q of ['pel', 'che', 'hea']) { const a = p[q]; hi = max(hi, a[1] - G(a[0], a[2], a[1] + .35)) }
    /* (in water a body floats at the surface, high over the bed: it still settles there) */
    if ((r.calm > .25 || r.dT > 9 && !gone || ebb == 1) && (hi < .95 && !r.up || !!WT) && !(prop > .08 && r.dT < 15 && ebb < 1/* (held where it is by then: nothing topples any more, and only a body that sleeps is told to the others) */)) { r.sleep = 1; for (const q of RAGK) { o[q] = [...p[q]]; r.pp[q] = [...p[q]] } }
  }
  /* trunks, walls and props: pushed out sideways, once a frame */
  let out = 0;
  if ((r.still < .4 || GT) && ebb < 1) for (const q of RAGK) { const a = p[q], x0 = a[0], z0 = a[2]; clearOf(a, r.rad[q], k); let dx = a[0] - x0, dz = a[2] - z0; if (dx || dz) { out = 1; /* a dead body slides out of a seat, log or rock at its own pace, never teleported across the ground in a frame */ if (dead) { const d = hypot(dx, dz), cap = .06 / k; if (d > cap) { dx *= cap / d; dz *= cap / d; a[0] = x0 + dx; a[2] = z0 + dz } } o[q][0] = a[0] - dx * .1; o[q][2] = a[2] - dz * .1 } }
  /* (and the rest of it comes along: an arm on the far side of a post was drawn out like rubber) */
  if (out && dead && !AN) for (let n = 0; n < 3; n++) ragBones(r, e);
  /* a dead body does not lie in a campfire: it slides off the ring of stones to the side it is nearer (at a body's own pace,
     never thrown out in a frame) */
  if (dead) {
    if (!r.fires || (r.fT = (r.fT || 0) - dt) < 0) { r.fires = firesBy(mul(p.pel, k), M ? 6 : 3.5).map(f => mul(f, 1 / k)); r.fT = .3 }
    for (const f of r.fires) for (const q of RAGK) {
      const a = p[q], x = a[0] - f[0], z = a[2] - f[2], d = hypot(x, z) || 1e-4, R = FIRE_R / k + r.rad[q];
      if (d >= R || a[1] > f[1] + .9 / k) continue;
      const g = min(R - d, 1.6 / k * dt) / d; a[0] += x * g; a[2] += z * g; o[q][0] += x * g * .9; o[q][2] += z * g * .9; r.calm = 0; r.still = 0;
    }
  }
  this.ragWrite(e);
};

/* every bone and joint once: as long as it is, bent no further than it goes */
function ragBones(r, e) {
  const p = r.p, w = r.w;
  for (const [a, b, L, s, lo, hi] of r.c) {
    if (e.torn && (!!/^(pel|hi|kn|an|ba)/.test(a) != !!/^(pel|hi|kn|an|ba)/.test(b))) continue;
    const P1 = p[a], P2 = p[b], x = P2[0] - P1[0], y = P2[1] - P1[1], z = P2[2] - P1[2], d = sqrt(x * x + y * y + z * z) || 1e-4;
    const tg = d < L * lo ? L * lo : d > L * hi ? L * hi : d; if (tg == d) continue;
    const wa = w[a], wb = w[b], f = (d - tg) / d / (wa + wb) * s;
    P1[0] += x * f * wa; P1[1] += y * f * wa; P1[2] += z * f * wa; P2[0] -= x * f * wb; P2[1] -= y * f * wb; P2[2] -= z * f * wb;
  }
}

/* knees hinge one way; hips do not swing far behind the body */
Rig.prototype.ragLimits = function (p, torn) {
  const F = ragFrames(p).P;
  for (const S of ['L', 'R']) {
    const H = p['hi' + S], K = p['kn' + S], A = p['an' + S], HA = sub(A, H), L = len(HA) || 1e-4, u = mul(HA, 1 / L);
    const proj = madd(H, u, dot(sub(K, H), u)), off = sub(K, proj), cx = cross(u, F.x), cl = len(cx), fwd = mul(cx, 1 / max(cl, 1e-4));
    const f = dot(off, fwd);
    /* with the leg folded out sideways (the ankle off beside the hip) 'forward' for the knee is barely defined and
       swings about with every small movement: there the hinge hardly pushes. And a knee found far on the wrong
       side is brought round over many substeps, never thrown across in one (a dead leg kicking up into a tent) */
    if (f < .015) { const m = min(.015 - f, .012) * smooth(.2, .5, cl); for (let i = 0; i < 3; i++) { K[i] += fwd[i] * m * .7; A[i] -= fwd[i] * m * .15; H[i] -= fwd[i] * m * .15 } }
    /* the thigh does not go far behind the hips */
    const th = sub(K, H), back = dot(th, F.z), tl = len(th) || 1e-4;
    if (!torn && back < -.42 * tl) { const m = -.42 * tl - back; for (let i = 0; i < 3; i++) K[i] += F.z[i] * m * .6 }
    /* nor up past the chest (a leg never swings up over the head) */
    const upk = dot(th, F.y);
    if (!torn && upk > .5 * tl) { const m = upk - .5 * tl; for (let i = 0; i < 3; i++) { K[i] -= F.y[i] * m * .6; A[i] -= F.y[i] * m * .3 } }
  }
};

/* the legs of a person fold up against the trunk, never into it: a body that sat down and tipped over its own knees came
   to lie with a thigh through its belly and out of the back of the clothes. In the frame of the hips and in the frame of
   the chest (a dead back bends and twists far) the middle of each thigh, the knee, the shin and the foot stay in front of
   the trunk, over its whole width and beside it (nobody lifts a leg out sideways past the hip, and round to the back) */
const RAG_LEGS = [['hi', 'kn', .55, .15], ['kn', 'kn', 0, .17], ['kn', 'an', .5, .155], ['an', 'an', 0, .15]];
Rig.prototype.ragApart = function (p, w) {
  const F = ragFrames(p);
  for (const [f, A, B, y0, y1] of [[F.P, 'pel', 'spi', .03, .2], [F.C, 'che', 'nec', -.18, .2]]) for (const S of ['L', 'R']) for (const [a, b, u, R] of RAG_LEGS) {
    const P1 = p[a + S], P2 = p[b + S], d = sub(mix3(P1, P2, u), f.o), y = dot(d, f.y), gap = R - dot(d, f.z); if (gap <= 0) continue;
    const k = smooth(y0, y0 + .06, y) * smooth(y1 + .12, y1, y) * smooth(.5, .35, abs(dot(d, f.x))); if (k <= 0) continue;
    const wl = (w[a + S] + w[b + S]) / 2, wt = (w[A] + w[B]) / 2, m = min(gap, .05) * k * .5 / (wl + wt);
    for (let i = 0; i < 3; i++) { const g = f.z[i] * m; P1[i] += g * wl * (a == b ? 1 : 2 * (1 - u)); if (a != b) P2[i] += g * wl * 2 * u; p[A][i] -= g * wt; p[B][i] -= g * wt }
  }
};

/* somebody torn in two: nothing holds the halves together, but nothing kept them out of each other either, and they came
   down as one heap in which no legs could be made out. The hips and legs slide out from under the chest, away from it over
   the ground, the way they already lie to it, until there is open ground between the two cuts */
const RAG_PARTS = {pel: .6, hiL: .62, hiR: .62, knL: 1, knR: 1, anL: 1.3, anR: 1.3, baL: 1.4, baR: 1.4};
Rig.prototype.ragPart = function (p, o, f) {
  const c = p.che, ax = sub(p.spi, p.nec), m = mix3(p.pel, mix3(p.knL, p.knR, .5), .4);
  /* which way: where the legs are now, else on from the waist */
  let dx = (m[0] - c[0]) * .8 + ax[0] * .7, dz = (m[2] - c[2]) * .8 + ax[2] * .7; const l = hypot(dx, dz); if (l < .02) { dx = 1; dz = 0 } else { dx /= l; dz /= l }
  for (const q in RAG_PARTS) {
    const a = p[q], b = o[q], g = RAG_PARTS[q] - ((a[0] - c[0]) * dx + (a[2] - c[2]) * dz); if (g <= 0) continue;
    const s = min(g * .09, .014) * f; a[0] += dx * s; a[2] += dz * s; b[0] += dx * s * .9; b[2] += dz * s * .9;
  }
};

/* bone matrices from the particles */
Rig.prototype.ragWrite = function (e) {
  /* the simulation runs in fixed substeps (90 a second), so a 60 fps frame holds one or two of them: drawn
     raw, a moving body would go short step, long step, short step (a buzz). Drawn a fraction of a substep
     behind, between the last two, it moves evenly */
  const r = this.rag, P = this.P, J = this.J, u = r.sleep ? 1 : clamp(r.acc * 90), p = {};
  for (const q in r.p) { const a = r.pp[q] || r.p[q], b = r.p[q]; p[q] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] }
  /* drawn only (the physics is left alone): a dead body's hands rest near its body, not standing straight up above the shoulders */
  if (e.state == 'dead' && !e.torn && !this.mon) for (const S of ['L', 'R']) {
    const Sh = p['sh' + S], Hd = p['ha' + S], Wr = p['wr' + S], El = p['el' + S], ex = Hd[1] - Sh[1] - .26;
    if (ex > 0) { Hd[1] -= ex * .7; Wr[1] -= ex * .45; El[1] -= ex * .18 }
  }
  for (const k in p) P[k] = [...p[k]];
  const F = (x, y) => { const Y = norm(y); let Z = cross(x, Y); if (len(Z) < 1e-5) Z = cross(Y, [.3, .1, .9]); if (len(Z) < 1e-5) Z = cross(Y, [1, 0, 0]); Z = norm(Z); const X = norm(cross(Y, Z)); return [...X, ...Y, ...Z] };
  const Rc = F(sub(p.shL, p.shR), sub(p.nec, p.che)), Rp = F(sub(p.hiL, p.hiR), e.torn ? sub(mix3(p.hiL, p.hiR, .5), mix3(p.knL, p.knR, .5)) : sub(p.spi, p.pel)), Rs = F(add(sub(p.shL, p.shR), sub(p.hiL, p.hiR)), sub(p.che, p.spi));
  const Rh = F([Rc[0], Rc[1], Rc[2]], sub(p.top, p.hea)), Rn = F([Rc[0], Rc[1], Rc[2]], sub(p.hea, p.nec));
  P.Rc = Rc; P.Rh = Rh; P.fw = [Rc[6], Rc[7], Rc[8]]; P.lf = [Rc[0], Rc[1], Rc[2]];
  /* a trunk, a neck, a head turn as fast as a body can, never half round in one frame (a limp neck folding over) */
  { const T = this.rgR || (this.rgR = []), mx = 22 * (this.rdt || 0), B = this.B;
    [Rp, e.torn ? Rc : Rs, Rn, Rh].forEach((R, n) => {
      const b = n < 2 ? n : n + 1; let O = T[n];
      /* the first frame of a fall: from how the body stood */
      if (!r.tn) { O = []; for (let c = 0; c < 3; c++) { const v = [B[b * 16 + c * 4], B[b * 16 + c * 4 + 1], B[b * 16 + c * 4 + 2]], l = len(v) || 1; O.push(v[0] / l, v[1] / l, v[2] / l) } }
      if (mx > 0 && O) { const D = m3m(R, m3t(O)), q = m3q(D), sg = q[3] < 0 ? -1 : 1, an = 2 * acos(min(1, abs(q[3]))); if (an > mx) { const M3 = m3m(turnM(norm([q[0] * sg, q[1] * sg, q[2] * sg]), mx), O); for (let j = 0; j < 9; j++) R[j] = M3[j] } }
      T[n] = [...R] });
    r.tn = 1 }
  this.set(0, Rp, J.pel, p.pel); this.set(1, e.torn ? Rc : Rs, J.spi, p.spi); this.set(2, Rc, J.che, p.che); this.set(3, Rn, J.nec, p.nec); this.set(4, Rh, J.hea, p.hea);
  const JP = J.jaw || [0, J.hea[1] - .025, J.hea[2]], jaw = this.mon ? .28 : .42 * this.mouth(e, this.clk || 0);
  this.set(17, m3m(Rh, rotYXZ(0, this.mon && !this.pale && !this.skin && !this.wings ? jaw - BJAW : jaw, 0)), JP, add(p.hea, m3v(Rh, sub(JP, J.hea))));
  const up = [Rp[6], Rp[7], Rp[8]], cf = [Rc[6], Rc[7], Rc[8]];
  for (const [q, S] of [[0, 'L'], [3, 'R']]) {
    this.limb(5 + q, p['sh' + S], p['el' + S], cf); this.limb(6 + q, p['el' + S], p['wr' + S], cf); this.limb(7 + q, p['wr' + S], p['ha' + S], cf);
    { const o = (7 + q) * 16, b = this.B; P['gr' + S] = [b[o + 8], b[o + 9], b[o + 10]] }
    this.limb(11 + q, p['hi' + S], p['kn' + S], up); this.limb(12 + q, p['kn' + S], p['an' + S], up); this.limb(13 + q, p['an' + S], p['ba' + S], norm(sub(p['kn' + S], p['an' + S])));
  }
  P.mv = 0;
};
/* a turn by t about the axis a, as a 3x3 (columns) */
function turnM(a, t) { const m = m4rot([0, 0, 0], a, t); return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]] }
