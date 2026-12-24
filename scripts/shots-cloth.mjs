// Clothes on people, seen without a browser: a contact sheet of looks in the game's own poses, drawn by the small
// software renderer the fit test uses (lib-body-raster: the vertex shader's shapes, bones and hanging cloth; plain
// colours: shirt blue, garment green, scarf red, trousers brown). Quick enough to look at every garment from behind and
// from below after each change (docs/work/gear.md, owner message 104).
// Usage: node scripts/shots-cloth.mjs out.png looks=plain,vest,coat@heavywoman bodies=man,woman poses=stand,run11 views=back,low
//   posedir=dir: the pose cache of test-outfit-fit (poses=dir), filled when empty; focus=hips|neck|all
//   mid=x,y,z: a point of the resting body to look at (metres), instead of focus; px=pixels per metre, cell=WxH, far (the coarse clothes), grid (lines every 5 cm on the cloth: stretching shows)
import {bootNode} from './lib-node-game.mjs';
import {skin, camera, frame, draw, png, hangOf, groundUnder} from './lib-body-raster.mjs';
import {existsSync} from 'node:fs';
import {POSES_JS, LOOK_JS, BODIES, apOf, morphW, posesOf} from './lib-cloth.mjs';
const arg = (k, d = '') => (process.argv.find(a => a.startsWith(k + '=')) || k + '=' + d).slice(k.length + 1), has = k => process.argv.includes(k);
const OL = ['plain', 'poncho', 'ghillie', 'hunting', 'shell', 'coat', 'cloak', 'vest'], focus = arg('focus', 'all');
const [cw, ch] = arg('cell', focus == 'all' ? '260x380' : '260x240').split('x').map(Number), px = +arg('px', focus == 'all' ? 190 : focus == 'neck' ? 520 : 420);
const looks = arg('looks', 'plain').split(','), bodies = arg('bodies', 'man').split(','), poses = arg('poses', 'stand').split(','), views = arg('views', 'back').split(',');
/* people face +z; each view is the way the camera looks */
const V = {back: [0, -.05, 1], low: [.3, .45, .85], under: [.1, .9, .45], front: [.2, -.05, -1], side: [-1, -.05, .05], backq: [-.6, -.1, .8], frontq: [.7, -.1, -.8], top: [.2, -.9, .3], frontlow: [-.2, .5, -.85]};
/* the quick start (no night, no people) is enough once the poses are kept in posedir */
const kept = bodies.concat(looks.map(l => l.split('@')[1]).filter(Boolean)).every(b => arg('posedir') && existsSync(`${arg('posedir')}/${b}.json`));
const g = await bootNode(kept ? {bare: true} : {role: 'h', seed: 7}); await g.E('window.__FIT=1;0'); if (!kept) await g.E(POSES_JS); await g.E(LOOK_JS);
const HU = await g.E(`({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,idx:HUM.cpu.idx,lods:HUM.lods,T:COV_T,B:COV_B,F:HUMF,NECK:HUMNECK})`), bf = new Float32Array(HU.u8.buffer, HU.u8.byteOffset, HU.n * 11), bi = new Int8Array(HU.u8.buffer, HU.u8.byteOffset);
const HG = await g.E('({H:HANG,J:HJ,hand:[handEnd("L"),handEnd("R")],thumb:[thumbEnd("L"),thumbEnd("R")]})');
const surf = i => { const o = i * 44; return HU.u8[o + 16] ? 9 : bi[o + 30] > 0 ? 3 : bi[o + 28] > 0 ? 1 : bi[o + 29] > 0 ? 2 : bf[i * 11 + 1] < HU.NECK - .02 && bf[i * 11 + 1] > .5 && Math.abs(bf[i * 11]) < .38 ? 8 : 0 };
const COL = {0: [225, 175, 140], 1: [100, 132, 205], 2: [128, 110, 86], 3: [95, 62, 42], 8: [150, 150, 150], 9: [200, 200, 190]};
const rows = looks.flatMap(l => l.includes('@') ? [l.split('@')] : bodies.map(b => [l, b])), cols = poses.flatMap(p => views.map(v => [p, v]));
const SW = cols.length * cw, SH = rows.length * ch, rgb = new Uint8Array(SW * SH * 3).fill(28);
for (const [r, [ln, bn]] of rows.entries()) {
  const B = BODIES.find(b => b[0] == bn)[1], [base, ...ex] = ln.split('+'), ap = {hat: ex.includes('hat') ? 1 : 0, f: 0, ol: Math.max(0, OL.indexOf(base)), sc: ex.includes('scarf') || base == 'scarf' ? 1 : 0};
  const t0 = Date.now(), A_ = await apOf(g, B, ap), L = await g.E(`__look(cleanAp(${JSON.stringify(A_)}),${has('far') ? 0 : 1})`), P = await posesOf(g, bn, B, arg('posedir')), mw = await morphW(g, A_), n = HU.n, lod = has('far') ? 1 : 0;
  const tuck = new Float32Array(n), bias = new Float32Array(n); if (L.c) for (let i = 0; i < n; i++) { tuck[i] = L.c.V[i * 4] / 255 * HU.T; bias[i] = L.c.V[i * 4 + 1] / 255 * HU.B }
  const lods = L.c ? L.lods : HU.lods, bix = (L.c ? L.c.ix : HU.idx).subarray(lods[lod][0], lods[lod][0] + lods[lod][1]);
  const obias = L.o && Float32Array.from({length: L.o.u8.length / 44}, (_, i) => { const m = L.o.u8[i * 44 + 16]; return m == 22 || m == 23 ? -.032 * (1 - .9 * L.o.u8[i * 44 + 39] / 255) : 0 });
  for (const [c, [pn, vn]] of cols.entries()) {
    const ps = P.find(p => p.n == pn); if (!ps) { if (!r) console.log('no pose', pn, P.map(p => p.n).join(' ')); continue }
    const sk = (m, t, h) => skin({...m, n: m.u8.length / 44}, ps.B, mw, t, h), S = {b: sk(HU, tuck)}; S.o = L.o && sk(L.o, null, hangOf(HG, groundUnder(pn, S.b.P))); S.k = L.k && sk(L.k);
    /* the picture's middle: the whole person, the hips or the neck */
    const at = (b, q) => [0, 1, 2].map(k => ps.B[b * 16 + k] * q[0] + ps.B[b * 16 + 4 + k] * q[1] + ps.B[b * 16 + 8 + k] * q[2] + ps.B[b * 16 + 12 + k]);
    const mid = arg('mid') ? at(1, arg('mid').split(',').map(Number)) : focus == 'hips' ? at(0, [0, .9, 0]) : focus == 'neck' ? at(3, [0, 1.52, .02]) : [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let i = a; i < S.b.P.length; i += 3) { lo = Math.min(lo, S.b.P[i]); hi = Math.max(hi, S.b.P[i]) } return (lo + hi) / 2 });
    /* seen from behind them, whichever way they face (from their hips; lying down, from where they lie) */
    const yw = Math.atan2(ps.B[8], ps.B[10]), v0 = V[vn], d = [v0[0] * Math.cos(yw) + v0[2] * Math.sin(yw), v0[1], v0[2] * Math.cos(yw) - v0[0] * Math.sin(yw)], l = Math.hypot(...d), C = camera(d.map(x => x / l), mid, cw, ch, px), F = frame(cw, ch);
    draw(F, C, S.b.P, bix, 0, {bias}); if (S.o) draw(F, C, S.o.P, L.o.idx, 1, {bias: obias}); if (S.k) draw(F, C, S.k.P, L.k.idx, 2);
    const Lt = [0, 1, 2].map(k => .55 * C.R[k] + .55 * C.U[k] - .63 * C.D[k]);
    for (let q = 0; q < cw * ch; q++) {
      const id = F.id[q]; if (id < 0) continue; const M = [S.b, S.o, S.k][id], ix = [bix, L.o && L.o.idx, L.k && L.k.idx][id], t = F.tri[q], v = [ix[t], ix[t + 1], ix[t + 2]], w = [F.u[q], F.v[q], 1 - F.u[q] - F.v[q]];
      const nn = [0, 1, 2].map(k => M.N[v[0] * 3 + k] * w[0] + M.N[v[1] * 3 + k] * w[1] + M.N[v[2] * 3 + k] * w[2]), nl = Math.hypot(...nn) || 1, e = (nn[0] * Lt[0] + nn[1] * Lt[1] + nn[2] * Lt[2]) / nl * (F.fr[q] ? 1 : -1), rim = 1 - Math.abs((nn[0] * C.D[0] + nn[1] * C.D[1] + nn[2] * C.D[2]) / nl);
      let sh = .16 + .84 * Math.max(0, e) - .12 * rim, col;
      if (id == 0) { /* the shader's fields, across the triangle */
        const f = o => v.reduce((s, i, k) => s + bi[i * 44 + o] * w[k], 0), s = v.some(i => HU.u8[i * 44 + 16]) ? 9 : f(30) > 0 ? 3 : f(28) > 0 ? 1 : f(29) > 0 ? 2 : surf(v[0]) == 0 ? 0 : 8; col = COL[s];
      } else if (id == 1) { const m = L.o.u8[v[0] * 44 + 16]; col = m == 22 || m == 23 ? [215, 62, 50] : m == 20 ? [190, 205, 60] : [104, 156, 88] } else col = [165, 165, 170];
      if (has('grid')) { const s = id == 0 ? bf : id == 1 ? new Float32Array(L.o.u8.buffer, L.o.u8.byteOffset) : null; if (s) for (const k of [0, 1]) { const x = v.reduce((a, i, j) => a + s[i * 11 + k] * w[j], 0) * 20; if (Math.abs(x - Math.round(x)) < .06) sh *= .7 } }
      const o = ((r * ch + (q / cw | 0)) * SW + c * cw + q % cw) * 3; for (let k = 0; k < 3; k++) rgb[o + k] = Math.min(255, col[k] * Math.max(.05, sh));
    }
  }
  if (has('time')) console.log(ln, bn, Date.now() - t0, 'ms');
}
png(process.argv[2], SW, SH, rgb);
console.log(process.argv[2], SW + 'x' + SH, 'rows', rows.map(r => r.join('@')).join(' '), '| columns', cols.map(c => c.join(':')).join(' '));
