// Quick pictures of what people wear, without a browser: a contact sheet drawn by the software renderer, each piece in its own
// plain colour, so an edge that is not clean or a piece that comes through another is seen at once.
// Usage: node scripts/wear-pics.mjs out.png "hat:4,f:9@man@stand@35;..." [cols=4] [w=300] [h=300] [y=1.62] [px=900] [q=low] [far=1: as drawn beyond a few metres]
//   each: look @ body (lib-cloth BODIES) @ pose (lib-wear POSES) @ which side (degrees: 0 front, 90 their left) [@ from above, degrees] [@ height looked at] [@ pixels a metre]
import {wearLab, BODIES} from './lib-wear.mjs';
import {camera, frame, draw, png} from './lib-body-raster.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? +a.slice(k.length + 1) || a.slice(k.length + 1) : d };
const lab = await wearLab({quality: arg('q', 'low')}), L = process.argv[3].split(';').filter(Boolean), W = arg('w', 300), H = arg('h', 300), cols = arg('cols', 4), rows = Math.ceil(L.length / cols), out = new Uint8Array(cols * W * rows * H * 3).fill(24);
const COL = {body: [214, 170, 140], coat: [96, 140, 82], strips: [120, 110, 60], scarf: [190, 58, 50], hat: [84, 96, 150], hood: [170, 110, 60], cloth: [196, 180, 140], mask: [150, 150, 160], glasses: [40, 40, 44], hair: [110, 72, 44], beard: [70, 46, 30]};
for (let i = 0; i < L.length; i++) {
  const [look, bn = 'man', pose = 'stand', yaw = 35, up = 5, cy = arg('y', 1.62), px = arg('px', 900)] = L[i].split('@').map(s => s === '' ? undefined : s), B = BODIES.find(b => b[0] == bn)[1];
  const ap = await lab.ap(B, Object.fromEntries(look.split(',').filter(Boolean).map(x => x.split(':').map((v, i) => i ? +v : v)))), ps = await lab.pieces(ap, {far: !!arg('far', 0)}), M = await lab.pose(pose, ap), S = await lab.posed(ps, M, ap);
  const a = yaw * Math.PI / 180, e = up * Math.PI / 180, D = [-Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)], at = [0, 1, 2].map(k => M[4 * 16 + k] * 0 + M[4 * 16 + 4 + k] * +cy + M[4 * 16 + 8 + k] * .02 + M[4 * 16 + 12 + k]), C = camera(D, at, W, H, +px), F = frame(W, H);
  S.forEach((p, n) => { const cov = p.cov, bias = cov ? new Float32Array(p.P.length / 3).map((_, i) => cov[i * 4 + 1] / 255 * .2) : p.n == 'scarf' ? new Float32Array(p.P.length / 3).fill(-.03) : null; draw(F, C, p.P, p.ix, n, {bias}) });
  const X = i % cols * W, Y = Math.floor(i / cols) * H, Lt = [0, 1, 2].map(k => -.55 * C.R[k] + .5 * C.U[k] - .67 * D[k]);
  for (let q = 0; q < W * H; q++) {
    if (F.id[q] < 0) continue; const p = S[F.id[q]], t = F.tri[q], u = F.u[q], v = F.v[q], w = 1 - u - v, N = [0, 1, 2].map(k => p.N[p.ix[t] * 3 + k] * u + p.N[p.ix[t + 1] * 3 + k] * v + p.N[p.ix[t + 2] * 3 + k] * w);
    let d = N[0] * Lt[0] + N[1] * Lt[1] + N[2] * Lt[2]; if (N[0] * D[0] + N[1] * D[1] + N[2] * D[2] > .15) d *= -.4; d = .22 + .78 * Math.max(0, d);
    let c = COL[p.n]; if (p.n == 'body') { const y = p.u8 && new DataView(p.u8.buffer, p.u8.byteOffset).getInt8(p.ix[t] * 44 + 28); if (y > 0) c = [92, 118, 186]; else { const dv = new DataView(p.u8.buffer, p.u8.byteOffset), o = p.ix[t] * 44; if (dv.getInt8(o + 30) > 0) c = [80, 56, 40]; else if (dv.getInt8(o + 29) > 0) c = [104, 92, 74] } const m = p.u8[p.ix[t] * 44 + 16]; if (m == 1) c = [250, 250, 250] }
    const o = ((Y + Math.floor(q / W)) * cols * W + X + q % W) * 3; for (let k = 0; k < 3; k++) out[o + k] = c[k] * d;
  }
}
png(process.argv[2], cols * W, rows * H, out); await lab.close(); process.exit(0);
