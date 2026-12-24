// The shirt never shows through what is worn over it (owner message 168: "a character wearing the hi-vis vest and the shirt was
// showing through"). The four tops are painted on one body (13-charshader surf 1), so one body stands for all of them; it is drawn
// under every outer layer, near and far levels alike, on every kind of body, in the poses that pull most, as the vertex shader
// draws it (lib-body-raster: shapes, tuck, bones, hanging, the depth offset). A pixel fails when a part of the body that lies
// under the cloth (more than a finger's width inside its edge) is what is seen there, with the outside of the cloth over that very
// place just behind it. Nothing is excused by how the garment holds the body back: test-outfit-fit leaves the shallow parts out
// (a vest's straps, the edges of its arm holes), and there it was.
// Usage: node scripts/test-wear-layers.mjs [table] [all] [ol=7] [sc=0|1] [body=man,..] [pose=stand,..] [fine=1|0] [real=dir: poses taken from the game, as test-outfit-fit poses=dir keeps them] [pics=dir]
import {mkdirSync, readFileSync, existsSync} from 'node:fs';
import {wearLab, BODIES, POSES} from './lib-wear.mjs';
import {camera, frame, draw, png} from './lib-body-raster.mjs';
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1), has = k => process.argv.includes(k), pics = arg('pics');
if (pics) mkdirSync(pics, {recursive: true});
const lab = await wearLab({quality: 'low'}), {g, HU} = lab, OL = await g.E('APN.ol'), W = 300, PX = 150, nv = HU.n, EDGE = .012, FAR = .06;
const bf = new Float32Array(HU.u8.buffer, HU.u8.byteOffset, nv * 11), DIRS = [];
for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + .15, p = [-.1, .3, -.1, -.45][k % 4]; DIRS.push([Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)]) } DIRS.push([.05, -.99, .1]);
/* how deep inside the cloth's edge each covered point of the body is (as 14d-cover measures it) */
await g.E(`window.__deep=(ap,fine)=>{let q=outfitGen(ap,fine),r;while(!(r=q.next()).done);const U=r.value.cov.under;q=covDepth(OUTF.F,U,.2);while(!(r=q.next()).done);return r.value};window.__lay=(ap,fine)=>({L:__look(ap,fine),D:__deep(ap,fine)});0`);
/* The light mesh of a garment, drawn beyond a few metres, covers what the near one covers. That is what he saw: from some way off a
   vest without its straps and with a hem like torn teeth, notches in a jacket, the shirt in all of them. Standing, from eight
   sides: how much shirt shows on the far figure where the near one has cloth, two centimetres in from its edges */
let shy = 0;
for (let ol = 1; ol < OL.length; ol++) {
  if (arg('ol') && !arg('ol').split(',').includes('' + ol)) continue; const sees = [], ap = await lab.ap(BODIES[ol % 2][1], {ol, hat: 1}), M = await lab.pose('stand', ap); let worst = 0;
  for (const far of [false, true]) { const S = await lab.posed(await lab.pieces(ap, {far}), M, ap), V = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .3, C = camera([Math.sin(a), 0, Math.cos(a)], [0, 1.0, 0], W, W, PX), F = frame(W, W); S.forEach((p, i) => { if (p.n != 'body' && p.n != 'coat') return; const b = p.cov ? new Float32Array(p.P.length / 3).map((_, i) => p.cov[i * 4 + 1] / 255 * .2) : null; draw(F, C, p.P, p.ix, p.n == 'body' ? 0 : 1, {bias: b}) }); for (let q = 0; q < W * W; q++) if (F.id[q] == 0 && bf[S.find(p => p.n == 'body').ix[F.tri[q]] * 11 + 1] < .95) F.id[q] = 2;/* (trousers) */ V.push(F.id) } sees.push(V) }
  for (let k = 0; k < 8; k++) { let c = 0; const [a, b] = [sees[0][k], sees[1][k]]; for (let q = W * 3; q < W * W - W * 3; q++) if (b[q] == 0 && [0, 3, -3, 3 * W, -3 * W].every(d => a[q + d] == 1)) c++; worst = Math.max(worst, c / PX / PX * 1e4) }
  if (worst > 12) shy++; if (worst > 12 || has('table')) console.log(`  ${worst > 12 ? 'FAIL' : 'ok  '} ${OL[ol]}: ${worst.toFixed(1)} cm2 of shirt on the far figure where the near one has cloth`);
}
const looks = []; for (let ol = 1; ol < OL.length; ol++) for (const sc of [0, 1]) if ((!arg('ol') || arg('ol').split(',').includes('' + ol)) && (!arg('sc') || +arg('sc') == sc)) looks.push({ol, sc});
const poses = arg('pose') ? arg('pose').split(',') : Object.keys(POSES), found = [], t0 = Date.now(); let n = 0, fails = 0;
for (let li = 0; li < looks.length; li++) for (const fine of arg('fine') ? [+arg('fine')] : [1, 0]) {
  const A = looks[li], all = has('all') || arg('body'), bodies = BODIES.filter((b, i) => all ? !arg('body') || arg('body').split(',').includes(b[0]) : (i + li + fine) % 5 == 0);
  const X = await g.E(`__lay(cleanAp(${JSON.stringify(await lab.ap(BODIES[0][1], {...A, hat: 1}))}),${fine})`), {L, D} = X;
  const [i0, ni] = L.lods[L.l0], bix = L.c.ix.subarray(i0, i0 + ni), O = {n: 'coat', u8: L.o.u8, mor: L.o.mor, ix: L.o.idx}, of = new Float32Array(O.u8.buffer, O.u8.byteOffset, O.u8.length >> 2), cv = new Uint8Array(O.u8.length / 44), bias = new Float32Array(nv);
  for (const v of L.o.cv) cv[v] = 1; for (let i = 0; i < nv; i++) bias[i] = L.c.V[i * 4 + 1] / 255 * .2;
  /* the same for each point of the cloth: the body point nearest it at rest */
  const gr = new Map(), kk = (x, y, z) => (Math.floor(x / .03) + 99) * 1e6 + Math.floor(y / .03) * 1e3 + Math.floor(z / .03) + 99, Dc = new Float32Array(cv.length);
  for (let i = 0; i < nv; i++) { const k = kk(bf[i * 11], bf[i * 11 + 1], bf[i * 11 + 2]); let a = gr.get(k); if (!a) gr.set(k, a = []); a.push(i) }
  for (let v = 0; v < Dc.length; v++) { let b = 9, w = -1; const p = [of[v * 11], of[v * 11 + 1], of[v * 11 + 2]]; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const i of gr.get(kk(p[0] + x * .03, p[1] + y * .03, p[2] + z * .03)) || []) { const d = Math.hypot(bf[i * 11] - p[0], bf[i * 11 + 1] - p[1], bf[i * 11 + 2] - p[2]); if (d < b) { b = d; w = i } } Dc[v] = w < 0 ? 0 : D[w] }
  const tent = [1, 6].includes(A.ol);   // (their hems swing free: what lies near one comes out under it)
  for (const [bn, B] of bodies) {
    const ap = await lab.ap(B, {...A, hat: 1});
    const file = arg('real') && `${arg('real')}/${bn}.json`, real = file && existsSync(file) ? JSON.parse(readFileSync(file)).filter(p => !p.torn && (!arg('pose') || arg('pose').split(',').includes(p.n))).map(p => [p.n, Float32Array.from(p.B)]) : null;
    for (const [po, B1] of real || poses.map(p => [p])) {
      const M = B1 || await lab.pose(po, ap), [b, o] = await lab.posed([{n: 'body', u8: HU.u8, mor: HU.mor, ix: bix, cov: L.c.V, lods: 1}, O], M, ap, /run|held|down/.test(po) ? .013 : .0045), at = [0, 1, 2].map(k => M[2 * 16 + 4 + k] * 1.15 + M[2 * 16 + 12 + k]); n++;
      let bad = 0, deep = 0, where = null, inY = [0, 0];
      DIRS.forEach((d, di) => {
        const l = Math.hypot(...d), C = camera(d.map(v => v / l), at, W, W, PX), F = frame(W, W); draw(F, C, b.P, bix, 0, {bias}); draw(F, C, o.P, O.ix, 1);
        const near = new Float32Array(W * W).fill(9), vt = new Int32Array(W * W);
        draw(F, C, o.P, O.ix, 1, {each: (q, z, front, t) => { if (!front || F.id[q] || !cv[O.ix[t]] && !cv[O.ix[t + 1]] && !cv[O.ix[t + 2]]) return; if (z < near[q]) { near[q] = z; vt[q] = O.ix[t] } }});
        const hit = [];
        for (let q = 0; q < W * W; q++) {
          if (F.id[q] || !F.fr[q] || near[q] > 8) continue; const t = F.tri[q], v = [bix[t], bix[t + 1], bix[t + 2]]; const inside = Math.min(D[v[0]], D[v[1]], D[v[2]]) >= (tent ? .05 : EDGE) && !(D[v[0]] > 8 && !L.kind[v[0]]);
          /* a part that is not under it (the round of a shoulder beside a strap), come up through the cloth well inside its edge */
          if (!inside) { if (Math.abs(bf[v[0] * 11]) > .21 || bf[v[0] * 11 + 1] > 1.5) continue;/* (an arm hangs in front of a vest, a chin over a scarf: that is where they belong) */ const c = vt[q]; if (Dc[c] < EDGE) continue; let s = 0; for (let k = 0; k < 3; k++) s += b.N[v[0] * 3 + k] * o.N[c * 3 + k]; if (s < .4) continue }
          const z = F.z[q] - bias[v[0]] * F.u[q] - bias[v[1]] * F.v[q] - bias[v[2]] * (1 - F.u[q] - F.v[q]), e = near[q] - z; if (e < 0 || e > (inside ? FAR : .03)) continue;
          if (Math.hypot(...[0, 1, 2].map(k => of[vt[q] * 11 + k] - bf[v[0] * 11 + k])) > .09) continue;
          hit.push(q); bad++; if (e > deep) { deep = e; where = [0, 1, 2].map(k => bf[v[0] * 11 + k].toFixed(2)) }
        }
        if (pics && hit.length > 3) { const rgb = new Uint8Array(W * W * 3).fill(20); for (let q = 0; q < W * W; q++) if (F.id[q] >= 0) { const p = F.id[q] ? o : b, N = p.N, i = p.ix[F.tri[q]] * 3, s = .3 + .7 * Math.abs(N[i] * C.D[0] + N[i + 1] * C.D[1] + N[i + 2] * C.D[2]), c = F.id[q] ? [190, 220, 60] : [96, 120, 190]; for (let k = 0; k < 3; k++) rgb[q * 3 + k] = c[k] * s } for (const q of hit) { rgb[q * 3] = 255; rgb[q * 3 + 1] = 0; rgb[q * 3 + 2] = 200 } png(`${pics}/${OL[A.ol].split(' ')[0]}${A.sc ? '-scarf' : ''}-${fine}-${bn}-${po}-${di}.png`, W, W, rgb) }
      });
      const cm = bad / PX / PX * 1e4 / DIRS.length; const no = cm > (tent ? fine ? 2.5 : 12 : fine ? .5 : 6); if (no) fails++;/* (a far figure's pixels are a centimetre and more each) */ if (bad) found.push({no, cm, deep: deep * 1000, k: `${OL[A.ol]}${A.sc ? ' + scarf' : ''} (${fine ? 'near' : 'far'}), ${bn}, ${po}, at ${where}`});
    }
  }
}
found.sort((a, b) => b.cm - a.cm); for (const f of found.slice(0, has('table') ? 40 : 12)) console.log(`  ${f.no ? 'FAIL' : '    '} ${f.cm.toFixed(2).padStart(6)} cm2 a view, ${f.deep.toFixed(0).padStart(3)} mm  ${f.k}`);
console.log(`${n} looks in poses, ${((Date.now() - t0) / 1000).toFixed(0)} s: ${fails ? 'FAIL ' + fails + ' with the shirt through what is over it' : 'no shirt through anything worn over it'}`);
if (shy) console.log(`FAIL ${shy} garments cover less from far off than from near`);
await lab.close(); process.exit(fails || shy ? 1 : 0);
