/* ===== Your own hands in first person =====
   Eyes at head height do not see hands carried at the belt. In your own view they are carried where you do see them: at the
   lower corners of the picture, the fingers round what they hold, the forearms coming in from below. Places are given in
   the picture itself (x and y from -1 to 1, z metres from the eye), so they are right on a wide screen and on an upright
   phone alike. The hands go up and down with the eyes, down only part of the way: looking down, you look at your own arms. */
const OWNH = {                         // x out to the side, y, z; wide screen | upright phone
  tool: [[.45, -.56, .45], [.66, -.56, .45]], big: [[.42, -.62, .42], [.44, -.62, .42]], two: [[.14, -.76, .31], [.20, -.76, .31]], rock: [[.45, -.56, .45], [.72, -.58, .45]],
  torch: [[.64, -.60, .47], [.88, -.62, .47]], flash: [[.55, -.56, .46], [.95, -.60, .46]], none: [[.50, -.80, .42], [.76, -.80, .42]],
};
/* the frame of your own view in the rig's space: from a place in the picture to a point. Kept once a frame */
Rig.prototype.ownView = function (e, lk) {
  const k = this.k || 1, o = mirV(this, CAMV.eo || [0, 1.6, 0]), pt = e.pitch || 0, p = pt > 0 ? pt * .92 : pt * lerp(.8, .5, smooth(.1, .9, -pt));
  const eye = madd(e.pos, o, 1 / k) /* (while a rig is worked out its person stands in the rig's own scale) */, F = [sin(lk) * cos(p), sin(p), cos(lk) * cos(p)], R = [-cos(lk), 0, sin(lk)], U = cross(R, F);
  const a = canvas.clientWidth / max(1, canvas.clientHeight), tall = a < 1, hy = tall ? .87 : .74, hx = hy * a;
  return {tall, hx, F, R, U, at: (x, y, z) => madd(madd(madd(eye, R, x * hx * z / k), U, y * hy * z / k), F, z / k)};
};
/* where a hand is carried in your own view (sg: 1 the left one). sw: the arms' swing, run: 0..1, bob: the step's rise */
Rig.prototype.ownHand = function (e, sg, kind, lk, sw, run, bob) {
  const V = this.ownView(e, lk), q = OWNH[kind][V.tall ? 1 : 0], c = this.clk || 0, em = kind == 'none';
  /* they drift a little at rest; at a run they pump, empty ones the most */
  const s = sw * (em ? .55 : .22);
  return add(V.at(-sg * q[0] + .012 * sin(c * 1.3 + sg), q[1] + .02 * sin(c * 1.9 + sg * 2) + s * .9 + (em ? .16 * run : 0), q[2] + s * .16), [0, bob * .5, 0]);
};
/* how far the torch's shaft leans out in your own view: just enough for the flame to be past the edge of it */
Rig.prototype.ownLean = function (V, t, sg) {
  const o = sub(t, V.at(0, 0, 0)), z = dot(o, V.F) - .05, s = (1.3 * V.hx * z - abs(dot(o, V.R))) / TORCH_FP.len;
  return norm(add(add(mul(V.R, -sg * clamp(s, .22, .62)), mul(V.U, sqrt(1 - clamp(s, .22, .62) ** 2))), mul(V.F, -.1)));
};
/* the way an empty hand points: ahead and a little in, the back of the hand up and out */
Rig.prototype.ownPoint = function (e, sg, lk) {
  const V = this.ownView(e, lk);
  return {d: norm(add(add(mul(V.F, 1), mul(V.R, sg * .22)), mul(V.U, .04))), b: norm(add(mul(V.U, .55), mul(V.R, sg * .85))) /* (the thumb's side: in and a little up) */};
};
