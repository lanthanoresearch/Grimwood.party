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
  for (const k of ['curl', 'brace', 'rest', 'slump']) P[k + 'Rel'] = ragRel(P[k]);
  return P;
}
/* frames of a pose: pelvis (origin pel) and chest (origin che); x left, y up the body, z chest normal */
function ragFrames(p) {
  const fr = (o, upTo, l, r) => { const y = norm(sub(upTo, o)); let x = sub(l, r); x = norm(sub(x, mul(y, dot(x, y)))); return {o, x, y, z: cross(x, y)} };
  return {P: fr(p.pel, p.cut || p.spi, p.hiL, p.hiR), C: fr(p.che, p.nec, p.shL, p.shR)};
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
  const r = this.rag = {K: RAGK, p: {}, o: {}, pp: {}, w: {}, rad: {}, c: [], t: 0, still: 0, acc: 0, hit: 0, air: 1, gs: 0};
  /* (Rig.update hands the rig a view of the entity already in its own scale: pos, vel, an, hd2 are in rig units) */
  const v = e.vel || [0, 0, 0], kick = e.fallK || [0, 0, 0], k = this.k || 1;
  P.top = add(P.hea, m3v(P.Rh, [0, M ? .26 : .2, 0]));
  for (const q of RAGK) {
    const b = ragBase(q), h = clamp((P[q][1] - P.pel[1]) * 1.1 + 1, .3, 1.9);
    r.p[q] = [...P[q]]; r.pp[q] = [...P[q]];
    /* the blow lands high: the top of the body goes faster than the feet */
    r.o[q] = madd(r.p[q], [v[0] + kick[0] * h / k + (random() - .5) * .25, v[1] + kick[1] / k, v[2] + kick[2] * h / k + (random() - .5) * .25], -1 / 90);
    r.w[q] = 1 / RAG_MASS[b]; r.rad[q] = RAG_RAD[b] * (M ? 1.5 : 1);
  }
  const rest = (a, b) => a == 'top' || b == 'top' ? (b == 'hea' || a == 'hea' ? (M ? .26 : .2) : dist(J[a == 'top' ? b : a], add(J.hea, [0, M ? .26 : .2, 0]))) : dist(J[a], J[b]);
  /* c: [a, b, rest, stiffness, min fraction, max fraction] */
  const c = (a, b, s = 1, lo = 1, hi = 1) => r.c.push([a, b, rest(a, b), s, lo, hi]);
  for (const q of ['pel spi', 'spi che', 'che nec', 'nec hea', 'hea top', 'che shL', 'che shR', 'nec shL', 'nec shR', 'shL shR', 'pel hiL', 'pel hiR', 'hiL hiR', 'spi hiL', 'spi hiR',
    'shL elL', 'elL wrL', 'wrL haL', 'shR elR', 'elR wrR', 'wrR haR', 'hiL knL', 'knL anL', 'anL baL', 'hiR knR', 'knR anR', 'anR baR', 'knL baL', 'knR baR', 'nec top']) c(...q.split(' '));
  /* the trunk bends but does not fold, twist round or concertina */
  c('spi', 'shL', .6); c('spi', 'shR', .6); c('pel', 'che', .5, .9, 1.04); c('pel', 'nec', .5, .82, 1.03); c('shL', 'hiR', .35, .88, 1.08); c('shR', 'hiL', .35, .88, 1.08);
  c('shL', 'hiL', .35, .8, 1.06); c('shR', 'hiR', .35, .8, 1.06); c('che', 'top', .6, .8, 1.02); c('shL', 'top', .4, .78, 1.1); c('shR', 'top', .4, .78, 1.1); c('spi', 'hea', .3, .8, 1.02);
  /* limbs can fold, not invert or hyper-extend past straight */
  c('hiL', 'anL', 1, .42, 1); c('hiR', 'anR', 1, .42, 1); c('shL', 'wrL', 1, .3, 1); c('shR', 'wrR', 1, .3, 1); c('knL', 'knR', .5, .4, 9); c('anL', 'anR', .4, .3, 9); c('elL', 'che', .3, .55, 9); c('elR', 'che', .3, .55, 9);
  this.ragPoses = ragPosesOf(J, M);
  if (e.torn) this.ragTear();
};
/* torn in two at the waist: two bodies from here on. Nothing goes across the tear any more, and the hips get a waist of
   their own ('cut', where the spine was): without one they had no front, no back and no up, so no joint of the legs knew
   which way it may bend, and the lower half ended in a ball (owner message 215) */
const RAG_JOINTS = [['kn', 'hi'], ['an', 'kn'], ['ba', 'an'], ['el', 'sh'], ['wr', 'el'], ['ha', 'wr']];
const RAG_STAND = [['kn', 'hi', ['kn']], ['an', 'kn', ['an', 'ba']], ['wr', 'el', ['wr', 'ha']], ['el', 'sh', ['el']]];
const RAG_LIMB = /^(kn|an|ba|el|wr|ha)/, RAG_LOW = /^(pel|hi|kn|an|ba|cut)/;
Rig.prototype.ragTear = function () {
  const r = this.rag, J = this.J; if (r.p.cut) return;
  r.K = [...RAGK, 'cut']; r.w.cut = r.w.spi; r.rad.cut = r.rad.spi;
  for (const s of [r.p, r.pp]) s.cut = [...s.spi];
  /* (it goes on with the hips, not with the chest) */
  r.o.cut = [0, 1, 2].map(i => r.p.cut[i] - r.p.pel[i] + r.o.pel[i]);
  r.c = r.c.filter(([a, b]) => RAG_LOW.test(a) == RAG_LOW.test(b));
  for (const q of ['pel', 'hiL', 'hiR']) r.c.push([q, 'cut', dist(J[q], J.spi), 1, 1, 1]);
  r.open = null;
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
  const r = this.rag, M = this.mon, k = this.k || 1, h = 1 / 90, PS = this.ragPoses;
  if (e.torn) this.ragTear();
  const RAGK = r.K;   // (the joints this body has: one more once it is torn)
  r.acc = min(r.acc + dt, .06); r.t += dt;
  const grab = e.state == 'held' || e.state == 'pinned', AN = grab ? e.an : null, live = e.state == 'down' || grab, dead = e.state == 'dead';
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
    REL = grab && e.state == 'held' ? PS.restRel : air ? PS.braceRel : PS.curlRel;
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
    /* left the game (94c-leave): nobody struck them, they sink down and end laid out, not folded up in a heap: the
       limbs ease straight on the way down and go slack a moment later than after a killing blow */
    const gone = e.how == 'left' && !r.lyD;
    if (gone && !r.lay) { if (!M) r.bend = [.8, .8, .6, .6]; const D = (a, b) => dist(this.J[a], this.J[b]); r.lay = [['che', 'knL'], ['che', 'knR'], ['hiL', 'anL'], ['hiR', 'anR'], ['hea', 'pel']].map(([a, b]) => [a, b, D(a, b)]) }
    /* killed, and out of the creature's hands: they fall any which way, but once down the weight of the limbs opens the body
       again (a dead body has nothing to hold it folded shut, face on the shins). How far differs from one to the next */
    if (!gone && !M && !AN && !e.torn && !r.open) {
      const D = (a, b) => dist(this.J[a], this.J[b]), v = ragDice(e);
      r.open = [['hea', 'pel', D('hea', 'pel') * .98]];
      r.bend = [.25 + .95 * v(3), .25 + .95 * v(4), .2 + .75 * v(1), .2 + .75 * v(2)];   // how far knees and hips stay bent
    }
    /* torn in two: each half opens out by itself, and the two lie apart (ragPart) */
    if (!M && !AN && e.torn && !r.open) { const D = (a, b) => dist(this.J[a], this.J[b]); const v = ragDice(e); r.bend = [.15 + .8 * v(3), .15 + .8 * v(4), .1 + .7 * v(1), .1 + .7 * v(2)];
      r.open = [['hea', 'spi', .98], ['knL', 'knR', 1.1 + .35 * v(5)], ['anL', 'anR', 1.25 + .8 * v(6)]].map(([a, b, f]) => [a, b, D(a, b) * f]) }
    /* the legs give way under them: they are not drawn up (a dying person sat down on a chair that was not there, the feet in
       the air). The knees break forward, one before the other, and the trunk goes over one way or the other; where, unless a
       blow says it, differs from one to the next */
    if (!r.brk && !gone && !M && !AN) {
      r.brk = 1; const v = ragDice(e);
      /* (and nobody dead does the splits) */
      for (const c of r.c) if (c[0] == 'knL' && c[1] == 'knR') { c[3] = .8; c[4] = .55; c[5] = 1.9 } else if (c[0] == 'anL' && c[1] == 'anR') c[5] = 2.6;
      if (!r.lyD && !e.torn && p.pel[1] - max(p.anL[1], p.anR[1]) > .35) {
        const F = ragFrames(p), s = hypot(p.che[0] - o.che[0], p.che[2] - o.che[2]) / h, u = smooth(1.8, .6, s), a = (v(7) < .5 ? .5 : v(7) < .75 ? 1.55 : 2.6) * (v(8) < .5 ? 1 : -1) * (.6 + .8 * v(9)), f = [F.P.z[0], 0, F.P.z[2]], l = [F.P.x[0], 0, F.P.x[2]], d = norm(add(mul(f, cos(a)), mul(l, sin(a)))), y0 = min(p.anL[1], p.anR[1]);
        for (const q of RAGK) { const n = 1.25 * u * clamp((p[q][1] - y0 - .5) / .9, 0, 1.1) * h; o[q][0] -= d[0] * n; o[q][2] -= d[2] * n }
        for (const S of ['L', 'R']) { const n = (S == (v(8) < .5 ? 'L' : 'R') ? 1.5 : .8) * h; for (let i = 0; i < 3; i++) o['kn' + S][i] -= F.P.z[i] * n }
      }
    }
    const sk = r.lyD ? 1 : gone ? smooth(.18, .5, r.dT) : smooth(.22, .6, r.dT), A = PS.slumpRel, B = PS.restRel;
    REL = {}; for (const q in A) REL[q] = mix3(A[q], B[q], sk);
    tone = (/^bled/.test(e.how) ? .024 : .03) * exp(-r.dT * 1.4) + .004 * smooth(2.6, 1.2, r.dT);
    /* once it is down on the ground what is left of the muscle lets go: a dead body pulled toward a pose
       while it lies there levers its hips and knees about (the 'breathing' corpse) */
    if (gone) tone = .034 * smooth(2.2, .9, r.dT) * (1 - smooth(.9, 1.5, r.hit)); else tone *= 1 - smooth(.25, .9, r.hit);
    /* dying in someone's hands (or while down): the slump takes over from the slack body it was, it does
       not snap the limbs into place */
    if (r.tl != null && !r.lyD) tone = lerp(r.tl, tone, smooth(0, .4, r.dT));
  }
  /* held: kicking and pushing at the arms that hold them */
  if (AN && !e.kst) {
    const th = .45 + .75 * (e.thr || 0), C = ragFrames(p).C;
    for (const [S, q] of [['L', 1], ['R', -1]]) {
      /* the legs are moved, not flung: the kick is mostly a change of place (the old position goes along
         with it), so it never piles up into speed that makes the feet buzz */
      const a = sin(clk * (9 + 3 * th) + q * 1.7), b = cos(clk * (7.5 + 3 * th) + q), f = .010 * th * min(2, dt * 60) * smooth(0, .5, r.t);
      for (let i = 0; i < 3; i++) { const da = f * (C.z[i] * a * .9 + C.x[i] * q * b * .3), dk = f * (C.z[i] * (.15 + .6 * a));/* kicks go both ways: a held person kicks at the air, they do not fold up into a ball */ p['an' + S][i] += da; o['an' + S][i] += da * .8; p['kn' + S][i] += dk; o['kn' + S][i] += dk * .8 }
      if (okL(e, q > 0 ? 0 : 1)) { const g = e.sk > .3 && e.hd2 ? e.hd2 : AN.che; for (let i = 0; i < 3; i++) p['wr' + S][i] += clamp(g[i] + (i == 1 ? .12 * b : C.x[i] * q * .16) - p['wr' + S][i], -.3, .3) * (e.sk > .3 ? .14 : .035) }
    }
  }
  /* the hands that take hold of a body arrive over time: each hold starts where that part of the body is
     and travels to the hand at a limited speed, so a grab or a pin drags the body through the air and down
     instead of teleporting it there */
  let ANS = null;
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
      if (S0[q] && T0_[q] && dist(T0_[q], t) > .2 / k) S0[q] = add(S0[q], sub(T0_[q], t));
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
  let gone = 0;
  for (const q of RAGK) {
    const a = p[q];
    if (rim) {
      const v = mul(a, k), dn = rimClear(v, r.rad[q] * k);
      if (dn) { const b = o[q], x = v[0] / k - a[0], z = v[2] / k - a[2]; a[0] += x; a[2] += z; if (x || z) { b[0] = a[0] - (a[0] - b[0] - x) * .8 - x * .25; b[2] = a[2] - (a[2] - b[2] - z) * .8 - z * .25; b[1] += (a[1] - b[1]) * .04 } gnd[q] = -1e9; gone = max(gone, dn); continue }
    }
    if (LO.length) surf.und = -.35 * k;
    let g = G(a[0], a[2], a[1] + .35);
    surf.und = null;
    if (LO.length) for (const l of LO) { const [A, B] = l, x = B[0] - A[0], z = B[2] - A[2], t = clamp(((a[0] - A[0]) * x + (a[2] - A[2]) * z) / (x * x + z * z)); if (a[1] < lerp(A[1], B[1], t)) (lo[q] || (lo[q] = [])).push(l) }
    /* what is higher than a part of the body is not under it: a hand below the eaves was snatched up onto the roof in one
       frame, a foot beside a log or a stone onto its top (and the rest of the body after it, into the air). It is under
       that roof or deck, or stops against that side */
    if (r.lay || dead || grab) {
      const L = r.gx || (r.gx = {}), b = o[q], up = a[1] - r.rad[q] + .12 / k, was = r.gW && r.gW[q];
      if (g > up && !(was != null && !r.lay && abs(was - g) < .15 / k)/* (it came down on it, and too fast: that is not under it) */) {
        if (!r.lay) { const T = G(a[0], a[2], a[1] - r.rad[q] - .8 / k); if (T < g) g = T }
        if (g > up && L[q] && (r.lay || g > terrainH(a[0] * k, a[2] * k) / k + .1)) { a[0] = b[0] = L[q][0]; a[2] = b[2] = L[q][1]; g = min(g, G(a[0], a[2], r.lay ? a[1] + .35 : up)) }
      } else L[q] = [a[0], a[2]];
    }
    gnd[q] = g; (r.gW || (r.gW = {}))[q] = g;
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
     Only a foot that can reach the body counts: a creature standing beside it does not keep it from coming to rest */
  const PU = typeof ragPushers == 'function' ? ragPushers(e).map(([A, B, R]) => [mul(A, 1 / k), mul(B, 1 / k), R / k])
    .filter(([A, B, R]) => RAGK.some(q => { const a = p[q], n = r.rad[q] + R + .3 / k; return min(dist(a, A), dist(a, B), dist(a, mix3(A, B, .5))) < n })) : [];
  /* how far the trunk of a dead body is off the ground. Against a rock, over a creature's foot or on the bed of a lake, a body
     that is still propped up (sitting, kneeling, held off by its own limbs) is not brought to rest: it topples, slides and drapes under its own
     weight. On open ground the same, from a little higher up: only a body that lies is brought to rest, never one that
     stands, kneels or sits (it used to be stilled by the clock: a torso torn off at the waist froze upright on its cut end,
     half way through falling over, owner message 215). ragTopple sees to it that it goes over at once */
  const high = max(p.hea[1] - gnd.hea - r.rad.hea, p.spi[1] - gnd.spi - r.rad.spi, p.che[1] - gnd.che - r.rad.che, p.pel[1] - gnd.pel - r.rad.pel, p.cut ? p.cut[1] - gnd.cut - r.rad.cut : 0) * k;
  /* against a trunk or a wall, or over a log, it may stay leaning, once it has had the time to slide down it */
  const on = slack && !WT ? ['pel', 'che', 'nec', 'hea'].map(q => gnd[q] - terrainH(p[q][0] * k, p[q][2] * k) / k)/* (what it lies on, over the bare ground) */ : null, over = on && max(...on) - min(...on) > .22 / k;
  const held_ = slack && (r.lean > r.t - .3 || over) ? smooth(over ? 1.7 : 2.4, over ? 2.6 : 3.4, r.dT) : 0;
  /* nor is one folded over their own legs lying */
  let fold = 0;
  if (slack && !M && !p.cut) { const t = norm(sub(p.nec, p.pel)); for (const S of ['L', 'R']) if (!e.limb || e.limb[S == 'L' ? 2 : 3]) fold = max(fold, smooth(.35, .75, dot(t, norm(sub(p['kn' + S], p['hi' + S]))))) }
  const prop = slack ? max(fold, r.steep || WT || PU.length ? smooth(.07, .2, high) : smooth(.13, .28, high)) * (1 - held_) * smooth(4.9, 3.5, r.dT) : 0;
  const tip = prop > 0 && !WT && r.hit > .1 ? this.ragTopple(e, gnd, prop) : null;
  /* and part by part: an arm or a leg that is still up in the air is not stilled with the rest of the body, it goes on
     falling until it lies too (hands and knees used to stay where they were as the clock ran out). up: 0 lies, 1 is up */
  r.limb = e.limb; const CR = r.crk || {};   // (legs still lying crooked: ragSlacken is at work on them)
  const LS = r.up = slack && !WT ? r.up || {} : null, us = slack ? smooth(4.6, 3.4, r.dT) * (1 - .8 * held_) : 0; let busy = prop;
  if (LS) for (const q of RAGK) { const H = (p[q][1] - gnd[q] - r.rad[q]) * k; const l_ = LS[q] = RAG_LIMB.test(q) ? r.on && r.on[q] > r.t - .1 ? 0 : us * max(smooth(.07, .2, H), /^(kn|an|ba)/.test(q) ? CR[q.slice(-1)] || 0 : 0) : prop; if (!/^ha/.test(q)) busy = max(busy, l_) }
  /* air drag, and a body that has hit the ground loses its motion fast: once a dead body is down it comes
     to rest within a second or so instead of rocking on its springs */
  const settle = dead ? smooth(.05, .7, r.hit) : 0;
  /* and after a second or two on the ground the last of the motion drains away (the way a body's weight
     settles into the ground), so it is lying still by ~1.5 s instead of creeping for another second */
  const rest = dead && r.hit > .2 ? smooth(.6, 1.2, r.dT) * smooth(.3, .9, r.hit) * (1 - prop) : 0;
  /* a body flung through the air (thrown, slammed: 85 'fling') keeps its speed until it lands: air barely slows a person */
  const damp_ = (r.fly || e.tb) && !grab ? .998 : GT ? lerp(.995, .955, gw) : live ? (AN || WT || (e.gp || 0) > 0 ? .99 : lerp(.99, .9, smooth(.7, 1.6, r.hit)))/* (winded, they lie still: a limb that was held off by another one kept swinging till they got up) */ : lerp(lerp(.995, .93, settle) * (1 - .4 * rest), .99, prop);
  /* a body in water never sleeps (the flow keeps moving it), nor one with a creature's foot on it */
  /* (a foot that stands still on or beside the body is only one more thing it lies against) */
  const pu = PU.flatMap(q => [...q[0], ...q[1]]), foot = PU.length > 0 && !(r.pu && r.pu.length == pu.length && pu.every((v, i) => abs(v - r.pu[i]) < .15 * dt)); r.pu = pu;
  if (WT || foot) r.sleep = 0;
  /* lost to sight, far below: let go of it */
  if (gone > 170 && dead) { r.sleep = 1; r.lost = 1 }
  /* resting: nothing left to simulate, the body stays exactly as it lies */
  if (r.sleep) { r.still += dt; this.ragWrite(e); return }
  /* someone who left the game: what is still up in the air falls like anything else (the damping that stills a body on the ground
     would let it sink as if through treacle, a standing monster above all), until it is down */
  const loose = r.lay ? smooth(M ? 3 : 2.6, M ? 2.2 : 1.8, r.dT) : 0;
  /* and a little later the very last of the motion is let out of it, also when it ended up hung over a log or against a tree,
     where the solver would keep a limb trembling: from then on it is as still as the ground */
  r.lain = high < .2 && prop < .5 && us * max(CR.L || 0, CR.R || 0) < .3 ? (r.lain || 0) + dt : 0;   // how long the trunk has been lying: then the limbs come to rest too
  const ebb = (r.lay || r.open && !AN) && !WT && !foot ? max(smooth(M ? 3.2 : 2.5, M ? 4 : 3.3, r.dT), r.lay || M || r.steep ? 0 : smooth(1.2, 1.8, r.dT) * smooth(.15, .5, r.lain)) * smooth(.8, 1.5, r.hit) * (1 - prop * smooth(8, 6, r.dT)) : 0, P0 = ebb ? RAGK.map(q => [...p[q]]) : null;
  while (r.acc >= h) {
    r.acc -= h;
    /* integrate (keeping where each joint was, so the drawn body moves evenly between substeps) */
    for (const q of RAGK) r.pp[q] = [...p[q]];
    for (const q of RAGK) { const a = p[q], b = o[q], dq = loose && a[1] > gnd[q] + r.rad[q] + .06 ? lerp(damp_, max(damp_, .982), loose) : LS ? lerp(damp_, .988, LS[q]) : damp_; for (let i = 0; i < 3; i++) { const v = (a[i] - b[i]) * dq; b[i] = a[i]; a[i] += v } a[1] -= 9.8 / k * h * h }
    if (WT) this.ragWaterSub(WT, h);
    /* slack joints are not oiled ones: what an arm or a leg does on its own is soaked up, so it trails and flops, it does not whip round */
    if (slack) for (const S of ['L', 'R']) for (const [a, b] of RAG_JOINTS) { const A = a + S, B = b + S, wa = w[A], wb = w[B], n = .045 / (wa + wb); for (let i = 0; i < 3; i++) { const d = ((p[A][i] - o[A][i]) - (p[B][i] - o[B][i])) * n; o[A][i] += d * wa; o[B][i] -= d * wb } }
    if (tip) for (const [q, x, z] of tip) { p[q][0] += x * h * h; p[q][2] += z * h * h }
    /* a knee, a shin, a forearm left standing on end falls over, the way it already leans (a knee outward) */
    if (LS && r.hit > .3 && r.dT > .4) for (const S of ['L', 'R']) for (const [c, b, n] of RAG_STAND) {
      const u = LS[c + S]; if (!(u > 0)) continue;
      const A = p[c + S], B = p[b + S], l = max(1e-3, dist(A, B)), out = c == 'kn' ? .25 : .06, H = p[(c == 'kn' ? 'hi' : 'sh') + S], O = p[(c == 'kn' ? 'hi' : 'sh') + (S == 'L' ? 'R' : 'L')];
      let x = (A[0] - B[0]) / l + (H[0] - O[0]) * out, z = (A[2] - B[2]) / l + (H[2] - O[2]) * out; const t = hypot(x, z) || 1, a = 4 / k * u * (1 - .8 * min(1, t)) * h * h / t;
      for (const q of n) { p[q + S][0] += x * a; p[q + S][2] += z * a }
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
      if (!e.torn) for (const q of RAG_PF) if (q != 'spi' && (!dead || r.lay || M || q == 'che')) pull(q, F.P, 'pel');
      for (const q of RAG_CF) if (!AN || !/^(wr|ha|el)/.test(q)) pull(q, F.C, 'che');
    }
    /* getting up: the whole body chases the pose; the trunk leads, hands and feet plant */
    if (GT && gw > 0) for (const q of RAGK) {
      const t = GT[q], a = p[q], b = o[q], s = gw * (/^(pel|che|spi)/.test(q) ? .09 : /^(ha|ba|an|kn)/.test(q) ? .07 : .05);
      for (let i = 0; i < 3; i++) { const d = (t[i] - a[i]) * s; a[i] += d; b[i] += d * .8 }
    }
    /* someone who left the game, once down: what holds them folded lets go and the body lies out along the ground (the
       knees and hips open to a loose bend, never past it), so nobody ends on their knees with their face in the dirt */
    const LY = r.lay || (AN || WT || foot ? null : r.open);
    /* limp in the air already: they come down stretched out, not as a bundle */
    if (r.bend && !r.lay && !AN && !WT && !foot && r.hit < .02) this.ragSlacken(p, o, w, .5 * smooth(.05, .4, r.dT));
    if ((WT || foot) && r.bend && !AN && r.dT < 4.5) this.ragSlacken(p, o, w, smooth(.6, 1.5, r.dT) * smooth(4.5, 3.5, r.dT));
    if (LY) {
      const u = r.lay ? smooth(.35, 1.4, r.dT) * smooth(.05, .4, r.hit) : smooth(.25, .9, r.dT) * smooth(.02, .2, r.hit), v = r.lay || M ? smooth(M ? 3 : r.steep ? 2.9 : 2.5, M || r.steep ? 2.3 : 1.8, r.dT) : smooth(1.3, .7, r.lain) * smooth(4, 3.2, r.dT);   // (v: then nothing moves it any more)
      if (u * v > 0 && r.bend) this.ragSlacken(p, o, w, u * v * (1 - .85 * prop + .85 * fold * prop));   /* (never so that they push themselves up on their feet) */
      if (u * v > 0) for (const [a, b, L] of LY) {
        const A = p[a], B = p[b], d = sub(B, A), l = len(d) || 1e-4, g = L * .92 * u - l; if (g <= 0) continue;
        const s = min(g * .12, r.steep || r.lay ? M ? .021 : .013 : (.008 + .006 * fold) * (1 - prop + fold * prop)) * v / l / (w[a] + w[b]);
        for (let i = 0; i < 3; i++) { const q = d[i] * s; A[i] -= q * w[a]; o[a][i] -= q * w[a] * .9; B[i] += q * w[b]; o[b][i] += q * w[b] * .9 }
      }
    }
    if (dead && e.torn && !AN && !M && r.dT < 2.6) this.ragPart(p, o, smooth(.05, .3, r.dT) * smooth(2.6, 1.9, r.dT));
    /* constraints, joint limits */
    for (let it = 0, nIt = Q === QUAL.low ? 5 : 7; it < nIt; it++) {
      for (const [a, b, L, s, lo, hi] of r.c) {
        const P1 = p[a], P2 = p[b], x = P2[0] - P1[0], y = P2[1] - P1[1], z = P2[2] - P1[2], d = sqrt(x * x + y * y + z * z) || 1e-4;
        const tg = d < L * lo ? L * lo : d > L * hi ? L * hi : d; if (tg == d) continue;
        const wa = w[a], wb = w[b], f = (d - tg) / d / (wa + wb) * s;
        P1[0] += x * f * wa; P1[1] += y * f * wa; P1[2] += z * f * wa; P2[0] -= x * f * wb; P2[1] -= y * f * wb; P2[2] -= z * f * wb;
      }
      if (it == 3) this.ragLimits(p, slack ? o : null);
      if (dead && !AN && it > 2) this.ragArms(p, w);
      if (dead && !M && !AN && (it == 2 || it == nIt - 1)) this.ragFlesh(e, p, o, w);
      if (it > 1 && !M && !AN && !e.torn) this.ragApart(p, w, slack ? o : null);   // (in a creature's hands the legs hang, and a push at them would swing the whole body round the hold)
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
        const vy = a[1] - b[1]; let fr = (GT ? .5 : dead ? .4 + .4 * settle * (1 - prop) - (slack && RAG_LIMB.test(q) ? .25 * prop : 0) : .4) * (WT ? WT.f[q] * (1 - .8 * prop) : 1), sl = slope && slope[q]; if (sl) fr = min(fr, .12); if (a[1] < g) a[1] = g; b[1] = a[1] - (vy < -.02 && !dead ? -vy * .1 : 0); b[0] += (a[0] - b[0]) * fr; b[2] += (a[2] - b[2]) * fr; hits++;
        if (sl) { const u = 9.8 / k * h * h * (sl[2] - RAG_GRIP) / (1 + sl[2] * sl[2]); b[0] -= sl[0] * u; b[2] -= sl[1] * u } }
      if (q == 'pel' || q == 'che' || q == 'hea') mv = max(mv, abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]));
    }
    /* someone alive who lies on the ground may turn and curl up, but no knee or elbow is thrown about by its own joints: where
       the hinge of a knee, the belly in front of a thigh and the pose they curl into disagree, a leg used to whip round at
       10 to 18 m/s (test-settle 'down') */
    if (live && !AN && !WT && r.hit > .35) {
      const u = p.pel, v = o.pel, mx = max(2.2, 1.4 * hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) / h * k + 1.2) * h / k;
      for (const q of RAGK) { const a = p[q], b = o[q], l = hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (l > mx) for (let i = 0; i < 3; i++) b[i] = a[i] - (a[i] - b[i]) * mx / l }
    }
    if (hits > 2) { r.hit += h; r.fly = 0 }
    r.still = mv < .002 && busy < .3 ? r.still + h : 0;
  }
  if (ebb) RAGK.forEach((q, j) => { const eb = LS ? ebb * (1 - LS[q]) : ebb; for (let i = 0; i < 3; i++) { const d = (P0[j][i] - p[q][i]) * eb; p[q][i] += d; o[q][i] += d; r.pp[q][i] = lerp(r.pp[q][i], P0[j][i], eb) } });
  /* a dead body goes to sleep once every part of it has come to rest */
  if (dead && r.dT > .8) {
    let vm = 0; for (const q of RAGK) { const a = p[q], b = o[q]; vm = max(vm, abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])) }
    r.calm = vm < .0012 ? (r.calm || 0) + dt : 0;
    if (r.calm > .25 && busy < .3 || r.dT > 9 && !gone || ebb == 1 && busy < .1) { r.sleep = 1; for (const q of RAGK) { o[q] = [...p[q]]; r.pp[q] = [...p[q]] } }
  }
  /* trunks, walls and props: pushed out sideways, once a frame */
  if (r.still < .4 || GT) for (const q of RAGK) { const a = p[q], x0 = a[0], z0 = a[2]; clearOf(a, r.rad[q], k); if (a[0] != x0 || a[2] != z0) { if (AN) { const l = hypot(a[0] - x0, a[2] - z0) * k, f = min(1, .05 / l);/* (held against a wall: eased off it, or hands and wall throw the body to and fro) */ a[0] = x0 + (a[0] - x0) * f; a[2] = z0 + (a[2] - z0) * f } if (/^(che|nec|sh|hea|spi)/.test(q)) r.lean = r.t; o[q][0] = a[0] - (a[0] - x0) * .1; o[q][2] = a[2] - (a[2] - z0) * .1 } }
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

/* nothing dead balances. A body, or half of one, that is down but not lying goes over the edge of what it stands on that
   is nearest to being under its weight, the way it was going anyway: a small steady pull on its upper parts, until it
   lies. [joint, x, z] accelerations (41-ragdoll's own scale) */
Rig.prototype.ragTopple = function (e, gnd, prop) {
  const r = this.rag, p = r.p, o = r.o, k = this.k || 1, out = [], a0 = prop * smooth(.35, .8, r.dT) * (1.6 + 3 * smooth(.8, 2, r.dT)) / k;
  if (!(a0 > 0)) return null;
  const LOW = r.K.filter(q => RAG_LOW.test(q)), UP = r.K.filter(q => !RAG_LOW.test(q));
  for (const S of r.p.cut ? [UP, LOW] : [r.K]) {
    let m = 0, x = 0, y = 0, z = 0, vx = 0, vz = 0, g = 1e9; const on = [];
    for (const q of S) { const a = p[q], w = 1 / r.w[q], l = a[1] - gnd[q] - r.rad[q]; m += w; x += a[0] * w; y += a[1] * w; z += a[2] * w; vx += (a[0] - o[q][0]) * w; vz += (a[2] - o[q][2]) * w; g = min(g, a[1]); if (l < .03) on.push(a) }
    if (!on.length) continue; x /= m; y /= m; z /= m; const v = hypot(vx, vz) / m * 90;
    /* lying already (the other half stands)? */
    const hi = max(...S.filter(q => /^(pel|cut|spi|che|hea|nec)$/.test(q)).map(q => p[q][1] - gnd[q] - r.rad[q])) * k; if (hi < .13 && p.cut) continue;
    let b = null, bm = 1e9;
    for (let i = 0; i < 12; i++) {
      const t = i * TAU / 12 + ragDice(e)(9), s = sin(t), c = cos(t); let far = -1e9;
      for (const a of on) far = max(far, (a[0] - x) * s + (a[2] - z) * c);
      far -= v > .05 ? (vx * s + vz * c) / m * 90 * .25 : 0;
      if (far < bm) { bm = far; b = [s, c] }
    }
    if ((vx * b[0] + vz * b[1]) / m * 90 * k > .8) continue;   // (it is going already)
    for (const q of S) { const u = clamp((p[q][1] - g) / max(.15, 2 * (y - g))); if (u > .1) out.push([q, b[0] * a0 * u, b[1] * a0 * u]) }
  }
  return out;
};

/* knees hinge one way; hips do not swing far behind the body */
/* (o: the old places, for a dead body: a limit that is met stops a joint, it does not throw it back. With the speed left
   in, someone who fell over from their knees kicked both legs up over their head) */
Rig.prototype.ragLimits = function (p, o) {
  const mv = (q, v, m) => { const a = p[q], b = o && o[q]; if (b) m = clamp(m, -.02, .02);/* (eased back, not in one go: legs folded up when a body tore flew off) */ for (let i = 0; i < 3; i++) { a[i] += v[i] * m; if (b) b[i] += v[i] * m * .92 } };
  const F = ragFrames(p).P;
  for (const S of ['L', 'R']) {
    const H = p['hi' + S], K = p['kn' + S], A = p['an' + S], HA = sub(A, H), L = len(HA) || 1e-4, u = mul(HA, 1 / L);
    const proj = madd(H, u, dot(sub(K, H), u)), off = sub(K, proj), cx = cross(u, F.x), cl = len(cx), fwd = mul(cx, 1 / max(cl, 1e-4));
    const f = dot(off, fwd);
    /* with the leg folded out sideways (the ankle off beside the hip) 'forward' for the knee is barely defined and
       swings about with every small movement: there the hinge hardly pushes. And a knee found far on the wrong
       side is brought round over many substeps, never thrown across in one (a dead leg kicking up into a tent) */
    if (f < .015) { const m = min(.015 - f, .012) * smooth(.2, .5, cl); mv('kn' + S, fwd, m * .7); mv('an' + S, fwd, -m * .15); mv('hi' + S, fwd, -m * .15) }
    /* the thigh does not go far behind the hips */
    const th = sub(K, H), back = dot(th, F.z), tl = len(th) || 1e-4;
    if (back < -.42 * tl) { const m = -.42 * tl - back; mv('kn' + S, F.z, m * .6) }
    /* nor out to the side past a wide stride, nor far across the other leg (that far round the knee has no front any more) */
    const sd = dot(th, F.x) * (S == 'L' ? 1 : -1), sg = S == 'L' ? 1 : -1;
    if (o && dot(th, F.y) > .15 * tl) { /* (folded right up: that is the way back down, round the outside) */ } else if (sd > .7 * tl) mv('kn' + S, F.x, (.7 * tl - sd) * sg * .5); else if (sd < -.42 * tl) mv('kn' + S, F.x, (-.42 * tl - sd) * sg * .5);
    /* nor up past the chest (a leg never swings up over the head) */
    const upk = dot(th, F.y);
    const uM = o ? .12 : .5;   /* (the dead do not hug their knees) */
    if (upk > uM * tl) { const m = upk - uM * tl; mv('kn' + S, F.y, -m * .6); mv('an' + S, F.y, -m * .3) }
  }
};

/* the legs of a person fold up against the trunk, never into it: a body that sat down and tipped over its own knees came
   to lie with a thigh through its belly and out of the back of the clothes. In the frame of the hips and in the frame of
   the chest (a dead back bends and twists far) the middle of each thigh, the knee, the shin and the foot stay in front of
   the trunk, over its whole width and beside it (nobody lifts a leg out sideways past the hip, and round to the back) */
const RAG_LEGS = [['hi', 'kn', .55, .15], ['kn', 'kn', 0, .17], ['kn', 'an', .5, .155], ['an', 'an', 0, .15]];
Rig.prototype.ragApart = function (p, w, o) {
  const F = ragFrames(p);
  for (const [f, A, B, y0, y1] of [[F.P, 'pel', 'spi', .03, .2], [F.C, 'che', 'nec', -.18, .2]]) for (const S of ['L', 'R']) for (const [a, b, u, R] of RAG_LEGS) {
    const P1 = p[a + S], P2 = p[b + S], d = sub(mix3(P1, P2, u), f.o), y = dot(d, f.y), gap = R - dot(d, f.z); if (gap <= 0) continue;
    const k = smooth(y0, y0 + .06, y) * smooth(y1 + .12, y1, y) * smooth(.5, .35, abs(dot(d, f.x))); if (k <= 0) continue;
    const wl = (w[a + S] + w[b + S]) / 2, wt = (w[A] + w[B]) / 2, m = min(gap, .05) * k * .5 / (wl + wt);
    for (const s of o ? [p, o] : [p]) for (let i = 0; i < 3; i++) { const g = f.z[i] * m * (s == o ? .9 : 1); s[a + S][i] += g * wl * (a == b ? 1 : 2 * (1 - u)); if (a != b) s[b + S][i] += g * wl * 2 * u; s[A][i] -= g * wt; s[B][i] -= g * wt }
  }
};

/* there is flesh on the bones: trunk, head, thighs and shins have their thickness, and what is folded together stops where
   they touch (people sank into themselves as they went down, like folded paper: owner message 226). Each part is a
   capsule [joint, joint, thickness, from how far along, which leg]; two that overlap are stopped and eased apart, not thrown */
const RAG_TRUNK = [['spi', 'che', .13], ['che', 'nec', .13], ['hea', 'top', .1]];
const RAG_LEG = ['L', 'R'].flatMap((S, i) => [['hi' + S, 'kn' + S, .075, .35, i], ['kn' + S, 'an' + S, .052, 0, i], ['an' + S, 'ba' + S, .04, 0, i]]);
const RAG_FLESH = [...RAG_TRUNK.flatMap(a => RAG_LEG.map(b => [a, b])), ...RAG_LEG.slice(0, 3).flatMap(a => RAG_LEG.slice(3).map(b => [a, b]))];
/* how deep two capsules are in each other, where along each, and which way apart (from the first to the second) */
function ragInto(p, [A, B, R, u0 = 0], [C, D, Q, v0 = 0]) {
  const a = p[A], c = p[C], d1 = sub(p[B], a), d2 = sub(p[D], c), r = sub(a, c), aa = dot(d1, d1) || 1e-6, ee = dot(d2, d2) || 1e-6, f = dot(d2, r), cc = dot(d1, r), b = dot(d1, d2), n = aa * ee - b * b;
  let s = n > 1e-7 ? clamp((b * f - cc * ee) / n, u0, 1) : .5, t = clamp((b * s + f) / ee, v0, 1); s = clamp((b * t - cc) / aa, u0, 1);
  const d = sub(madd(c, d2, t), madd(a, d1, s)), l = len(d); return {g: R + Q - l, s, t, d: l > 1e-4 ? mul(d, 1 / l) : [0, 1, 0]};
}
Rig.prototype.ragFlesh = function (e, p, o, w) {
  for (const [T, L] of RAG_FLESH) {
    if (e.limb && (L[4] != null && !e.limb[2 + L[4]] || T[4] != null && !e.limb[2 + T[4]]) || e.headless && T[0] == 'hea') continue;
    const a = p[T[0]], b = p[L[0]]; if (abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) > 1.7) continue;
    const {g, s, t, d} = ragInto(p, T, L); if (g <= 0) continue;
    const q = [[T[0], 1 - s, -1], [T[1], s, -1], [L[0], 1 - t, 1], [L[1], t, 1]]; let W = 0; for (const [j, u] of q) W += u * u * w[j];
    /* what comes together stops where it meets (the fall drove legs and belly through each other faster than they were eased
       apart): the speed towards each other goes out of both, by weight */
    let vn = 0; for (const [j, u, sg] of q) for (let i = 0; i < 3; i++) vn += (p[j][i] - o[j][i]) * d[i] * u * sg;
    if (vn < 0) { const x = -vn / max(W, 1e-4); for (const [j, u, sg] of q) for (let i = 0; i < 3; i++) o[j][i] -= d[i] * x * u * w[j] * sg }
    const m = min(g, .025) * .7 / max(W, 1e-4);
    for (const [j, u, sg] of q) for (let i = 0; i < 3; i++) { const x = d[i] * m * u * w[j] * sg; p[j][i] += x; o[j][i] += x * .9 }
  }
};

/* the arms of the dead lie on the body or beside it, never in it: forearms and hands are kept out of the trunk. What rests
   on it there is at rest (r.on) */
Rig.prototype.ragArms = function (p, w) {
  const r = this.rag, B = this.mon ? 1.5 : 1, A = p.spi, C = p.nec, ab = sub(C, A), ll = max(1e-6, dot(ab, ab)), on = r.on || (r.on = {});
  for (const q of ['elL', 'wrL', 'haL', 'elR', 'wrR', 'haR']) {
    const a = p[q], t = dot(sub(a, A), ab) / ll; if (t < -.3 || t > 1.05) continue;
    const u = clamp(t), c = madd(A, ab, u), d = sub(a, c), L = len(d), R = (.125 + (r.rad[q])) * B; if (L >= R || L < 1e-5) continue;
    if (d[1] > .5 * L) on[q] = r.t;
    const wq = w[q], wt = (w.spi * (1 - u) + w.nec * u), f = min(R - L, .03) / L / (wq + wt);
    for (let i = 0; i < 3; i++) { a[i] += d[i] * f * wq; A[i] -= d[i] * f * wt * (1 - u); C[i] -= d[i] * f * wt * u }
  }
};

/* a slack leg has no hold on its bend: whatever way it came down, knee and hip ease open to what r.bend leaves them (the
   weight of the leg does that), so nobody ends curled up. The shin turns about the knee, the thigh about the hip */
Rig.prototype.ragSlacken = function (p, o, w, f) {
  const r = this.rag, tr = norm(p.cut ? sub(p.pel, p.cut) : sub(p.pel, p.nec)), X = ragFrames(p).P.x;
  r.crk = {L: 0, R: 0}; let up = 0;
  ['L', 'R'].forEach((S, i) => {
    if (r.limb && !r.limb[2 + i]) return;
    for (const [H, d, c, to] of [['kn', norm(sub(p['kn' + S], p['hi' + S])), 'an', r.bend[i]], ['hi', tr, 'kn', r.bend[2 + i]]]) {
      const A = p[H + S], C = p[c + S], q = sub(C, A), l = len(q) || 1e-4, y = mul(q, 1 / l), an = acos(clamp(dot(y, d), -1, 1)), bad = c == 'an' && dot(cross(d, y), X) < -.1, g = an - (bad ? .1 : to);/* (a knee that came to bend the wrong way goes straight) */ if (g <= .02) continue;
      if (c == 'kn') up = max(up, an);
      r.crk[S] = max(r.crk[S], smooth(bad ? .3 : .5, bad ? .5 : .9, g));
      const n = cross(y, d), nl = len(n); if (nl < .05) continue;
      /* the two sides of the joint turn against each other, the lighter one more: nothing outside turns them, so the whole
         does not turn (pushed from one side only, a pair of legs went round and round on the ground like a clock) */
      const ax = mul(n, 1 / nl), far = c == 'an' ? ['an' + S, 'ba' + S] : ['kn' + S, 'an' + S, 'ba' + S], near = c == 'an' ? ['kn' + S, 'hi' + S] : p.cut ? ['pel', 'cut', 'hiL', 'hiR'] : ['pel', 'spi', 'che', 'nec', 'hiL', 'hiR'];
      const side = (Q, o) => { let I = 1e-3, m = 0; const c = [0, 0, 0]; for (const q of Q) { const M = 1 / w[q], d = sub(p[q], o); m += M; I += M * max(0, dot(d, d) - dot(d, ax) ** 2); for (let k = 0; k < 3; k++) c[k] += M * d[k] } return {I, m, c: mul(c, 1 / m)} };
      const Fr = side(far, A), Nr = side(near, A), T = min(g * .1, bad ? .045 : lerp(.03, .085, smooth(.7, 1.5, g))) * smooth(0, .3, g) * f, tf = T * Nr.I / (Fr.I + Nr.I), tn = -T + tf;
      const v = mul(add(mul(cross(ax, Fr.c), tf * Fr.m), mul(cross(ax, Nr.c), tn * Nr.m)), -1 / (Fr.m + Nr.m));
      for (const [Q, th] of [[far, tf], [near, tn]]) for (const q of Q) { const u = cross(ax, sub(p[q], A)); if (q == H + S) continue; for (let k = 0; k < 3; k++) { const x = u[k] * th + v[k]; p[q][k] += x; o[q][k] += x * .9 } }
      for (let k = 0; k < 3; k++) { A[k] += v[k]; o[H + S][k] += v[k] * .9 }
    }
  });
  /* legs folded right up beside where the trunk was come down round the outside, and pass each other wide */
  for (const c of r.c) if (c[0] == 'knL' && c[1] == 'knR') c[5] = up > 1.5 ? 9 : 1.9; else if (c[0] == 'anL' && c[1] == 'anR') c[5] = up > 1.5 ? 9 : 2.6;
};

/* somebody torn in two: nothing holds the halves together, but nothing kept them out of each other either, and they came
   down as one heap in which no legs could be made out. The hips and legs slide out from under the chest, away from it over
   the ground, the way they already lie to it, until there is open ground between the two cuts */
const RAG_PARTS = {cut: .52, pel: .6, hiL: .62, hiR: .62, knL: 1, knR: 1, anL: 1.3, anR: 1.3, baL: 1.4, baR: 1.4};
Rig.prototype.ragPart = function (p, o, f) {
  const c = p.che, ax = sub(p.spi, p.nec), m = mix3(p.pel, mix3(p.knL, p.knR, .5), .4);
  /* which way: where the legs are now, else on from the waist */
  let dx = (m[0] - c[0]) * .8 + ax[0] * .7, dz = (m[2] - c[2]) * .8 + ax[2] * .7; const l = hypot(dx, dz); if (l < .02) { dx = 1; dz = 0 } else { dx /= l; dz /= l }
  for (const q in RAG_PARTS) {
    const a = p[q], b = o[q], g = RAG_PARTS[q] - ((a[0] - c[0]) * dx + (a[2] - c[2]) * dz); if (g <= 0) continue;
    const s = min(g * .09, .014) * f; a[0] += dx * s; a[2] += dz * s; b[0] += dx * s * .9; b[2] += dz * s * .9;
  }
};

/* numbers from 0 to 1 that belong to one person: the same on every page */
const ragDice = e => i => { const x = sin((e.id || 1) * 12.99 + i * 78.23) * 43758.5; return x - floor(x) };

/* bone matrices from the particles */
Rig.prototype.ragWrite = function (e) {
  /* the simulation runs in fixed substeps (90 a second), so a 60 fps frame holds one or two of them: drawn
     raw, a moving body would go short step, long step, short step (a buzz). Drawn a fraction of a substep
     behind, between the last two, it moves evenly */
  const r = this.rag, P = this.P, J = this.J, u = r.sleep ? 1 : clamp(r.acc * 90), p = {};
  for (const q in r.p) { const a = r.pp[q] || r.p[q], b = r.p[q]; p[q] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] }
  for (const k in p) P[k] = [...p[k]];
  const F = (x, y) => { const Y = norm(y), Z = norm(cross(x, Y)), X = cross(Y, Z); return [...X, ...Y, ...Z] };
  const Rc = F(sub(p.shL, p.shR), sub(p.nec, p.che)), Rp = F(sub(p.hiL, p.hiR), sub(p.cut || p.spi, p.pel)), Rs = F(add(sub(p.shL, p.shR), sub(p.hiL, p.hiR)), sub(p.che, p.spi));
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
  this.set(17, m3m(Rh, rotYXZ(0, jaw, 0)), JP, add(p.hea, m3v(Rh, sub(JP, J.hea))));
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
