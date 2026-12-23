/* ===== The light on whoever is looked at, at the end of the night =====
   Someone may lie in the deepest shade of the woods or in full sun on a river bank, and must be readable in both. Two
   things do that, as a photographer would: a soft light over them (endFill: the open sky through a gap in the crowns), and
   an exposure set from them and not from the whole picture. The light on them is measured in the picture itself: a small
   blurred copy of it is there every frame (the bloom's), and a few of its pixels are read back a frame or two later,
   without waiting for the graphics card. What was measured is kept with the person (q.lum), so the exposure is right
   from the moment the camera gets there: it is measured first in the frames drawn behind the map (92e endWarm). */
const MET = {k: 1, f: 0, buf: null, sync: null, q: null, n: 0};
const MET_GREY = .085;   // the brightness (before exposure) a person and the ground round them should come out at
function meterRead(R, VP, p) {
  const q = CAMV.see && CAMV.see.meter; if (!q || !R.bl[3]) return;
  if (MET.sync) {
    const s = gl.clientWaitSync(MET.sync, 0, 0); if (s == gl.TIMEOUT_EXPIRED) return;
    gl.deleteSync(MET.sync); MET.sync = null; const n = MET.n, a = new Float32Array(n * 4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, MET.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    /* the mean of the logarithms: a patch of sun does not count for more than it is */
    let L = 0; for (let i = 0; i < n; i++) L += Math.log(1e-4 + max(0, a[i * 4] * .3 + a[i * 4 + 1] * .5 + a[i * 4 + 2] * .2)); L = exp(L / n);
    if (isFinite(L) && MET.q) MET.q.lum = MET.q.lum && !MET.f ? lerp(MET.q.lum, L, .3) : L;
  }
  const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; if (w < .2) return;
  const x = (VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w * .5 + .5, y = (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w * .5 + .5; if (!(x > 0 && x < 1 && y > 0 && y < 1)) return;
  const b = R.bl[3], s = max(2, round(b.h * .26)), X = clamp(round(x * b.w - s / 2), 0, max(0, b.w - s)), Y = clamp(round(y * b.h - s / 2), 0, max(0, b.h - s)), W = min(s, b.w), H = min(s, b.h);
  if (!MET.buf) MET.buf = gl.createBuffer();
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b.f); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, MET.buf);
  if (MET.size != W * H) { MET.size = W * H; gl.bufferData(gl.PIXEL_PACK_BUFFER, W * H * 16, gl.STREAM_READ) }
  gl.readPixels(X, Y, W, H, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  MET.n = W * H; MET.q = q; MET.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
}
/* a frame with the camera on (or on its way to, near 0..1) q */
function endMeter(q, dt, near) {
  if (CAMV.see) CAMV.see.meter = EN.mode == 'look' ? q : 0;
  const want = lerp(1, q.lum ? clamp(pow(MET_GREY / q.lum, .8), .75, 2.6) : 1.25, near);
  MET.k = MET.f && EN.mode == 'fly' ? want : damp(MET.k, want, 3.5, dt); MET.f = 0;
}
/* the light over them: from above and a little from the camera's side, wide and soft, no brighter than an open glade */
function endFill(LC) {
  /* a torch still burning in the morning adds little to the daylight: at its strength in the night it turned a boulder or
     a birch beside it white */
  for (const l of LC) l.c = mul(l.c, .4);
  const s = CAMV.see; if (!s || EN.cover && !EN.peek) return;
  const a = s.p, d = CAMV.pos, x = d[0] - a[0], z = d[2] - a[2], l = hypot(x, z) || 1, k = a[3] > 1.5 && s.lie ? 1.5 : 1, on = smooth(22, 7, dist(d, a));
  if (on > 0) LC.push({p: [a[0] + x / l * 1.1 * k, a[1] + 2.7 * k, a[2] + z / l * 1.1 * k], c: [5.2 * on * k * k, 5 * on * k * k, 4.5 * on * k * k], r: 11, f: 1});
}
