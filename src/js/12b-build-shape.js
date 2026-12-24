/* ===== Thin and heavy people (docs/work/body-build.md) =====
   The body model's own heavy and thin shapes (morphs 1 and 2 of human.bin) hardly go beyond the waist: a few millimetres
   at the arms and chest, nothing at all on the neck and face, so the two ends of the Build slider had nearly the same
   outline. This adds what weight really does, once, when the model is loaded: a belly that comes forward and over the
   belt, hips and seat, a deeper chest and rounder shoulders, thick thighs, calves, arms and neck, full cheeks and a soft
   chin; and for the thin a flat front, a narrow chest and shoulders, slender limbs and neck, hollow cheeks. Hands, feet
   and everything from the eyes up stay as they are. The clothes follow by themselves: they share the body's shapes (14b).
   Limbs grow round their own bone and the trunk round its middle, so folds and seams keep their form.
   All lengths are metres at the very end of the slider (12-human draws the shape at SHAPE_END there). */
const SHAPE_END = 1.7;
/* heavy: [belly forward, sides at the waist, seat and hips, chest, shoulders out, upper arm, forearm, thigh, calf, neck, cheeks]
   (metres for the first five, a share of the girth for the rest) */
const BUILD_SHAPE = {
  heavy: {belly: .088, waist: .056, seat: .030, chest: .026, sh: .008, arm: .13, fore: .06, thigh: .14, calf: .15, neck: .22, face: .12},
  thin: {belly: -.012, waist: -.004, seat: -.012, chest: -.018, sh: -.026, arm: -.17, fore: -.13, thigh: -.10, calf: -.13, neck: -.13, face: -.07},
};
/* A woman's shape beyond what the body model's own morph 0 keeps (scripts/human/modest.mjs levels it to a plain board):
   a modest chest as one soft form, a narrower waist, fuller hips and slighter shoulders and arms, so she reads as a woman
   in a shirt from far off and under a coat too. Shirts and coats fall from the chest: the way back in below it is long.
   metres: chest forward (and its height, how far it reaches up, down and to a side), waist, small of the back, hips;
   shares of the girth: upper arm, forearm */
const FEM_SHAPE = {bust: .034, y: 1.268, up: .095, down: .086, x0: .030, x1: .150, waist: .017, wy: 1.105, ws: .085, back: .006, hip: .010, hy: .915, hs: .085, sh: .014, arm: -.10, fore: -.08};
/* the chest's own form: how far out at height y and side x (0..1), and its slope up and to a side */
const femBust = (x, y) => { const F = FEM_SHAPE, v = (y - F.y) / (y > F.y ? F.up : F.down); return exp(-v * v) * smooth(F.x1, F.x0, abs(x)) };
/* where the belly is, and how high it reaches (the vertex shader tips the light on it the same way) */
const BELLY = {y: 1.045, s: .125};
function buildShape(vtx, mor, nv) {
  const dv = new DataView(mor.buffer, mor.byteOffset, mor.byteLength), pv = new DataView(vtx.buffer, vtx.byteOffset, vtx.byteLength);
  const bell = (y, c, s) => exp(-(((y - c) / s) ** 2));
  for (let i = 0; i < nv; i++) {
    const p = [0, 1, 2].map(a => pv.getFloat32(i * HUMV + a * 4, true)), W = new Float32Array(18);
    for (let k = 0; k < 4; k++) { const b = vtx[i * HUMV + 24 + k]; W[b < 18 ? b : b < 33 ? 7 : 10] += vtx[i * HUMV + 20 + k] / 255 }
    const y = p[1], trunk = W[0] + W[1] + W[2] + .5 * W[3], sg = p[0] < 0 ? -1 : 1, z0 = p[2] - .018, side = p[0] / (hypot(p[0], z0) || 1), fb = z0 / (hypot(p[0], z0) || 1);
    {/* the woman's */
      const F = FEM_SHAPE, d = [0, 0, 0], tr = W[0] + W[1] + W[2] + (W[11] + W[14]) * smooth(.78, .9, y), front = smooth(-.02, .05, p[2]);
      d[2] += F.bust * femBust(p[0], y) * front * min(1, W[1] + W[2] + W[5] + W[8]);
      const wb = bell(y, F.wy, F.ws); d[0] -= tr * side * F.waist * wb; if (fb < 0) d[2] += tr * -fb * F.back * wb;
      d[0] += tr * side * F.hip * bell(y, F.hy, F.hs);
      /* the round of the shoulder comes in, and the arm with it; slimmer arms */
      d[0] -= sg * F.sh * smooth(.10, .2, abs(p[0])) * smooth(1.27, 1.38, y) * min(1, W[2] + W[5] + W[8]);
      for (const [sh, el, wr, A, F_] of [['shL', 'elL', 'wrL', 5, 6], ['shR', 'elR', 'wrR', 8, 9]]) for (const [a, b, w, sA, sB] of [[HJ[sh], HJ[el], W[A], F.arm * .6, F.arm], [HJ[el], HJ[wr], W[F_], F.fore, 0]]) {
        if (w < .004) continue; const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / dot(ab, ab)), r = sub(p, madd(a, ab, t)), k = w * lerp(sA, sB, t); for (let q = 0; q < 3; q++) d[q] += r[q] * k }
      for (let q = 0; q < 3; q++) { const o = i * 30 + q * 2; dv.setInt16(o, clamp(round(dv.getInt16(o, true) + d[q] * 1e4), -32767, 32767), true) }
    }
    [BUILD_SHAPE.heavy, BUILD_SHAPE.thin].forEach((B, m) => {
      const d = [0, 0, 0];
      /* out from the bone from a to b: as a share of how far the skin is from it, sA at one end and sB at the other */
      const girth = (a, b, w, sA, sB, inner) => {
        if (w < .004) return; const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / dot(ab, ab)), c = madd(a, ab, t), r = sub(p, c), s = w * lerp(sA, sB, t);
        for (let q = 0; q < 3; q++) d[q] += r[q] * s * (q == 0 && inner && r[0] * sg < 0 ? .25 : 1);   // the insides of the thighs have nowhere to go
      };
      for (const [s, sh, el, wr, hi, kn, an, A, F_, T, C] of [['L', 'shL', 'elL', 'wrL', 'hiL', 'knL', 'anL', 5, 6, 11, 12], ['R', 'shR', 'elR', 'wrR', 'hiR', 'knR', 'anR', 8, 9, 14, 15]]) {
        girth(HJ[sh], HJ[el], W[A], B.arm, lerp(B.arm, B.fore, .9)); girth(HJ[el], HJ[wr], W[F_], B.fore, 0);
        girth(HJ[hi], HJ[kn], W[T], B.thigh, lerp(B.thigh, B.calf, .5), 1); girth(HJ[kn], HJ[an], W[C] * smooth(.20, .34, y), B.calf, B.calf * .6);
      }
      /* the trunk: round its middle, by height */
      const leg = W[11] + W[14], front = smooth(-.1, .75, fb), wa = trunk + leg * smooth(.80, .95, y);
      d[2] += wa * B.belly * bell(y, BELLY.y, BELLY.s) * front * smooth(.215, .05, abs(p[0]));
      d[0] += wa * side * B.waist * bell(y, 1.03, .12);
      d[2] += wa * min(0, fb) * B.waist * .5 * bell(y, 1.06, .12);
      const st = bell(y, .905, .10); d[0] += wa * side * B.seat * .75 * st; d[2] += wa * (fb < 0 ? fb * B.seat : fb * B.seat * .35) * st;
      /* between slender thighs the trousers keep their seat: the cloth goes across, a little lower and further back */
      if (m) { const br = wa * bell(y, .875, .045) * smooth(.085, .02, abs(p[0])); d[1] -= .016 * br; d[2] -= .014 * br * smooth(.05, -.05, p[2]) }
      const ch = bell(y, 1.30, .13) * (W[2] + W[1]); d[0] += side * B.chest * .8 * ch; d[2] += fb * B.chest * ch;
      /* the round of the shoulder, on the arm and the chest alike */
      const so = smooth(.12, .23, abs(p[0])) * smooth(1.27, 1.40, y); d[0] += sg * B.sh * so * (W[2] + W[5] + W[8]); d[1] += B.sh * .25 * so * W[2] * smooth(1.40, 1.48, y);
      /* the neck, from the slope of the shoulders to under the jaw */
      const nk = smooth(1.43, 1.50, y) * smooth(1.60, 1.545, y) * smooth(.12, .075, abs(p[0])), nz = p[2] - .005;
      d[0] += p[0] * B.neck * nk; d[2] += nz * B.neck * (nz > 0 ? .8 : 1) * nk;
      /* cheeks and jaw widest beside the mouth, nothing from the eyes up; the soft chin hangs under the jaw */
      const hd = W[4] + W[17], ck = bell(y, 1.598, .036) * smooth(1.660, 1.640, y);
      d[0] += hd * p[0] * B.face * ck; if (m == 0) { const un = hd * bell(y, 1.548, .017) * smooth(.02, .06, p[2]) * smooth(.055, .015, abs(p[0])); d[1] -= .011 * un; d[2] += .003 * un }
      for (let q = 0; q < 3; q++) { const o = i * 30 + 6 + m * 6 + q * 2; dv.setInt16(o, clamp(round(dv.getInt16(o, true) + d[q] / SHAPE_END * 1e4), -32767, 32767), true) }
    });
  }
}
/* the shape drawn for a person (uMorph.y): their build (39-stats shapeB), and how height carries it. People are not copies of
   one another enlarged: the tall are lean for their height and the short sturdy (their heads differ less still, 39c headScale) */
const HEIGHT_LEAN = .4;
const shapeOf = ap => clamp(shapeB(ap) - HEIGHT_LEAN * bodyOf(ap).t, -SHAPE_END, SHAPE_END);
/* worn over the face or tied under the chin: the face under it stays the size it was made for (14-kit fits it to the head) */
const faceWorn = A => [1, 2, 3, 4, 8, 9].includes(A.f | 0) || [3, 5].includes(A.hat | 0) || ghHood(A);
/* uMorph for a look: a woman's shape, heavy (above 0) or thin, is something worn on the face, muscles. The clothes tests
   take it from here too (scripts/lib-cloth.mjs morphW), so they see the body that is drawn */
const morphOf = A => [A.sx ? 1 : 0, shapeOf(A), faceWorn(A) ? 1 : 0, clamp(((A.str ?? 2) - 2) / 3, -.6, 1) * .7];
/* how the light on the belly turns with it, for uMorph.y = 1 (13-charshader) */
const BELLY_TIP = BUILD_SHAPE.heavy.belly / SHAPE_END * 2 / BELLY.s;

const FEM_N = 64;                      // steps of a whole turn in the bytes that say how cloth over it turns (14b obFem)
/* the light on a woman's chest and waist: how it tips a normal of the shared (far) body, in the shader's own words. x: 1 for a
   woman. (A near person has normals of their own, 16b; clothes bring theirs, 14b obFem.) */
const femTipGLSL = () => { const F = FEM_SHAPE, f = v => v.toFixed(4); return `float yv=cP.y-${f(F.y)},ys=yv>0.?${f(F.up)}:${f(F.down)};yv/=ys;float ax=abs(cP.x),xt=clamp((${f(F.x1)}-ax)/${f(F.x1 - F.x0)},0.,1.),b_=${f(F.bust)}*exp(-yv*yv)*max(n.z,0.),wv=(cP.y-${f(F.wy)})/${f(F.ws)};
  n+=uMorph.x*vec3(sign(cP.x)*b_*6.*xt*(1.-xt)/${f(F.x1 - F.x0)},b_*2.*yv/ys*xt*xt*(3.-2.*xt)-${f(F.waist * 2 / F.ws)}*wv*exp(-wv*wv)*abs(n.x)*step(ax,.24),0.);n=normalize(n);` };
