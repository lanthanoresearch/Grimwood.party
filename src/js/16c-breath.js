/* ===== Breathing people can see: the chest fills and falls, faster and deeper after a run or in fear. (The
   little cloud at the mouth is winter's alone: 34e winterBreath, in time with this) =====
   this.bre: how full the chest is now, in metres of rise (13-charshader uBr moves body, clothes and kit alike). */
Rig.prototype.breathe = function (e, dt) {
  const st = e.state, c = this.clk || 0;
  if (st == 'dead') { this.bre = damp(this.bre || 0, 0, 1.2, dt); this.brV = 0; return 0 }
  const worn = clamp(max(e.tired ? 1 : 0, 1 - (e.en ?? 100) / 70, smooth(2.5, 5.5, this.sp || 0) * .6, (this.ex ? this.ex[0] : 0) * .7, st == 'down' || st == 'crawl' ? .4 : 0));
  this.brk = damp(this.brk ?? worn, worn, worn > (this.brk || 0) ? .8 : .25, dt);   // it takes a while to get your breath back
  const k = this.brk, w = (this.brW ?? (e.seed || 0)) + dt * lerp(1.7, 8.5, k); this.brW = w;
  /* in quicker than out, and a short rest between two breaths */
  const u = frac(w / 6.2832), s = u < .4 ? smooth(0, .4, u) : smooth(.88, .4, u);
  this.brV = u > .42 && u < .8 ? 1 : 0;   // breathing out
  this.bre = s * lerp(.0045, .013, k);
  return (s * 2 - 1) * lerp(.006, .014, k);
};
/* The body was made with its arms held out from the sides, which lifts the shoulders. As an arm comes down its collarbone
   takes the shoulder down and in with it, and up again when the arm is raised: without that, people at rest stood with
   their shoulders squared up like a padded suit. i: 1 the right one; sh: where the still body has it; Rc: the chest's turn */
Rig.prototype.shoulder = function (i, Rc, sh, dt) {
  const s = i ? 'R' : 'L', a = this.P['sh' + s], b = this.P['el' + s], K = this.shk || (this.shk = [1, 1]); let k = 1;
  if (a && b) { const d = norm(sub(b, a)); k = smooth(.62, .97, -(d[0] * Rc[3] + d[1] * Rc[4] + d[2] * Rc[5])) }
  k = K[i] = damp(K[i], k, 14, dt);
  return add(sh, m3v(Rc, [(i ? 1 : -1) * .036 * k, -.041 * k, 0]));
};
