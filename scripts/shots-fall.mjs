// Film strips of somebody falling dead, without a browser: the game's own simulation and the real body, drawn plainly
// (no clothes, no night) from outside, a row per death, a picture every so often from the moment of death. For judging
// whether it falls and lies like a real, heavy, limp body (test-bodies-lie.mjs has the numbers).
// Usage: node scripts/shots-fall.mjs out.png [only=half,claw] [on=flat,log] [t=0,.2,.4,.7,1,1.5,2.5,5] [seed=5] [from=blow: from the deed, not from death] [turn=0: degrees round them] [cell=220x170] [up=.35: how far from above]
import {nodeSim} from './lib-node-sim.mjs';
import {bootNode} from './lib-node-game.mjs';
import {HOW, COMMON, PLACES, PAIRS} from './lib-lie.mjs';
import {skin, camera, frame, draw, png} from './lib-body-raster.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'half').split(','), on = arg('on', 'flat').split(','), TS = arg('t', '0,.2,.4,.7,1,1.5,2.5,5').split(',').map(Number), SEED = +arg('seed', 5), [cw, ch] = arg('cell', '220x170').split('x').map(Number), px = +arg('px', 72);
const b = await bootNode({bare: true}), HU = b.ev(`({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,idx:HUM.cpu.idx,lods:HUM.lods,S:HUMSPLIT})`), pos = new Float32Array(HU.u8.buffer, HU.u8.byteOffset, HU.n * 11);
/* the two halves of a torn body, as the shader parts them (13-charshader uTorn): arms go with the chest */
const arm = i => { let s = 0; for (let k = 0; k < 4; k++) { const j = HU.u8[i * 44 + 24 + k]; if (j >= 5 && j <= 10 || j >= 18) s += HU.u8[i * 44 + 20 + k] } return s > 127 };
const up = Uint8Array.from({length: HU.n}, (_, i) => arm(i) || pos[i * 11 + 1] > HU.S ? 1 : 0), ix = HU.idx.subarray(HU.lods[1][0], HU.lods[1][0] + HU.lods[1][1]);
const half = [0, 1].map(u => { const u8 = Uint8Array.from(HU.u8), I = []; for (let i = 0; i < HU.n; i++) for (let k = 0; k < 4; k++) { const o = i * 44 + 24 + k, j = u8[o], low = j == 0 || j >= 11 && j <= 16; if (u && low) u8[o] = 1; if (!u && !low) u8[o] = 0 } for (let t = 0; t < ix.length; t += 3) if (up[ix[t]] == u && up[ix[t + 1]] == u && up[ix[t + 2]] == u) I.push(ix[t], ix[t + 1], ix[t + 2]); return {u8, idx: I} });
const jobs = only.flatMap(k => on.map(q => [k, q])), S = nodeSim({seed: 'LIE' + SEED, land: 1, ai: 0, monsters: PAIRS, hunters: PAIRS + 1, rand: SEED}); S.ev(COMMON); S.ev(PLACES);
const W = TS.length * cw, rgb = new Uint8Array(W * jobs.length * ch * 3).fill(30), DT = 1 / 60, a0 = +arg('turn', 0) / 57.3;
for (const [r, [k, q]] of jobs.entries()) {
  S.ev(`__used=[];__run={};__fresh();0`); const s = S.json(`__spots('${q}',1)`)[0]; if (!s) { console.log('no', q); continue }
  S.ev(`__place(0,${JSON.stringify(s)});0`);
  const go = n => S.ev(`for(let i=0;i<${n};i++){const k=__run;for(const id in k){const e=G.ents.find(x=>x.id==id);if(e.state=='ok'){e.vel=[...k[id]];e.pos[0]+=k[id][0]*${DT};e.pos[2]+=k[id][2]*${DT};e.pos[1]=surf(e.pos[0],e.pos[2],e.pos[1]+.6)}}G.winner=null;__frame(${DT},{});G.ev.length=0}0`);
  go(24); if (HOW[k].pre) S.ev(`__do(0,${JSON.stringify(HOW[k].pre)});0`); go(30 + (HOW[k].wait || 0) * 60); S.ev(`__do(0,${JSON.stringify(HOW[k].js)});0`);
  for (let i = 0; i < 400 && arg('from', 'dead') == 'dead' && S.ev('__pair(0)[0].state') != 'dead'; i++) go(1);
  let G, C0; const gi = [], GR = 34, gs = .14, look = () => { const y0 = C0 && C0[3]; C0 = S.json(`(()=>{const e=__pair(0)[0],w=e.rig.w;return[w.pel[0],surf(w.pel[0],w.pel[2],w.pel[1])+${+arg('lift', .42)},w.pel[2],__pair(0)[1].yaw]})()`); const y = (y0 ?? C0[3]) + Math.PI / 2 + a0, l = Math.hypot(1, +arg('up', .35));
    if (y0 != null) C0[3] = y0; D = [-Math.sin(y) / l, -arg('up', .35) / l, -Math.cos(y) / l];
    G = S.json(`(()=>{const o=[];for(let j=0;j<=${GR};j++)for(let i=0;i<=${GR};i++){const x=${C0[0]}+(i-${GR / 2})*${gs},z=${C0[2]}+(j-${GR / 2})*${gs};o.push(x,surf(x,z,${C0[1]}+.3),z)}return o})()`) };
  let D; look();
  for (let j = 0; j < GR; j++) for (let i = 0; i < GR; i++) { const a = j * (GR + 1) + i; gi.push(a, a + 1, a + GR + 1, a + 1, a + GR + 2, a + GR + 1) }
  let t = 0;
  for (const [c, T] of TS.entries()) {
    const n = Math.round((T - t) / DT); t = T; if (n > 0) go(n); look();   // (the picture goes along with them; the squares on the ground are 14 cm, and stay with it)
    const e = S.json(`(()=>{const e=__pair(0)[0];return{B:[...e.rig.B].map(v=>+v.toFixed(5)),torn:e.torn?1:0,cut:e.cut,hl:e.headless?1:0,st:e.state}})()`), CAM = camera(D, C0.slice(0, 3), cw, ch, px), F = frame(cw, ch);
    const parts = e.torn ? half : [{u8: HU.u8, idx: ix}], M = parts.map(p => skin({u8: p.u8, mor: HU.mor, n: HU.n}, e.B, {w: [0, 0, 0, 0, 0]}));
    const gone = i => { const j = HU.u8[i * 44 + 24]; return e.cut && (e.cut[0] && (j >= 6 && j <= 7 || j >= 18 && j < 33) || e.cut[1] && (j >= 9 && j <= 10 || j >= 33) || e.cut[2] && j >= 12 && j <= 13 || e.cut[3] && j >= 15 && j <= 16) || e.hl && (j == 4 || j == 17) };
    const I = parts.map(p => { const o = []; for (let i = 0; i < p.idx.length; i += 3) if (!gone(p.idx[i])) o.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); return o });
    draw(F, CAM, Float32Array.from(G), gi, 9); M.forEach((m, i) => draw(F, CAM, m.P, I[i], i));
    const Lt = [0, 1, 2].map(k => -.5 * CAM.R[k] + .6 * CAM.U[k] - .6 * CAM.D[k]);
    for (let i = 0; i < cw * ch; i++) {
      const id = F.id[i], o = ((r * ch + (i / cw | 0)) * W + c * cw + i % cw) * 3; if (id < 0) continue; let col, sh;
      if (id == 9) { const t = F.tri[i], a = gi[t] * 3, b = gi[t + 1] * 3, d = gi[t + 2] * 3, u = [0, 1, 2].map(k => G[b + k] - G[a + k]), v = [0, 1, 2].map(k => G[d + k] - G[a + k]), n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n) || 1; sh = .35 + .6 * Math.max(0, (n[0] * Lt[0] + n[1] * Lt[1] + n[2] * Lt[2]) / l); col = (t / 6 & 1) ^ (t / 6 / GR & 1) ? [74, 88, 70] : [84, 98, 78] }
      else { const m = M[id], t = F.tri[i], v = [I[id][t], I[id][t + 1], I[id][t + 2]], w = [F.u[i], F.v[i], 1 - F.u[i] - F.v[i]], n = [0, 1, 2].map(k => m.N[v[0] * 3 + k] * w[0] + m.N[v[1] * 3 + k] * w[1] + m.N[v[2] * 3 + k] * w[2]), l = Math.hypot(...n) || 1; sh = .2 + .8 * Math.max(0, (n[0] * Lt[0] + n[1] * Lt[1] + n[2] * Lt[2]) / l); const Y = pos[v[0] * 11 + 1], a = arm(v[0]); col = F.fr[i] ? (Y > 1.5 ? [230, 180, 150] : a ? [120, 150, 215] : Y > HU.S ? [100, 130, 200] : Math.sign(pos[v[0] * 11]) > 0 ? [150, 100, 70] : [120, 82, 60]) : [120, 40, 40] }
      for (let j = 0; j < 3; j++) rgb[o + j] = Math.min(255, col[j] * sh);
    }
    for (let y = 0; y < ch; y++) rgb[((r * ch + y) * W + c * cw) * 3] = 255;
  }
  console.log('row', r, k, q, s.map(v => +v.toFixed(1)).join());
}
png(process.argv[2], W, jobs.length * ch, rgb); console.log(process.argv[2]); process.exit(0);
