// What many places cost (src/js/20c-dense.js): the time to make the woods, a piece of ground, a step of the game and a picture (CPU of the
// page), its memory, and the draw calls and triangles of a picture, at spots all over the woods. Compares builds: run it in the folder of each.
// Usage: node <repo>/scripts/measure-places.mjs [land=1] [level=4] [quality=low] [spots=14]
import {boot} from './lib-gp.mjs';
const [, , m = 1, lv = 4, quality = 'low', n = 14] = process.argv;
const g = await boot({out: '/tmp/none', w: 844, h: 390, day: false, quality, seed: 11, pre: `SET.max=8;SET.mon=1;SET.fill=true;SET.opt={...SET.opt,map:${m},...Object.fromEntries(['nb','nw','na','nm','ng','nl'].map(k=>[k,${lv}]))}`}), {E, p} = g;
const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
const ct = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name == 'ThreadTime').value * 1000, cost = async (s, k = 1) => { const a = await ct(); await E(s); return (await ct() - a) / k };
await E(`G.ents.filter(e=>e.mon).forEach(m=>{m.ai=null;m.pos=[900,terrainH(900,0),0]});window.__N=[0,0];for(const f of['drawElementsInstanced','drawArraysInstanced','drawElements','drawArrays']){const o=gl[f].bind(gl);gl[f]=(...a)=>{const ins=/Inst/.test(f)?a[a.length-1]:1,c=/Elem/.test(f)?a[1]:a[2];__N[0]++;__N[1]+=c/3*ins;return o(...a)}}0`);
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1], avg = a => a.reduce((x, y) => x + y, 0) / a.length, R = {calls: [], tris: [], draw: [], chunk: []};
const load = []; for (let i = 0; i < 3; i++) load.push(await cost(`loadWorld('MEAS1',G.setup.opt);0`)); await E(`G.items=ITEMS;chunks.clear();0`);
for (let i = 0; i < n; i++) {
  await E(`{const a=${i}*2.4,r=sqrt((${i}+.5)/${n})*900,x=cos(a)*r,z=sin(a)*r,e=G.me;e.pos=[x,terrainH(x,z),z];window.__q=[x,z];CAMV.force=[[x,terrainH(x,z)+1.7,z],[sin(a*3),0,cos(a*3)],1.05]}0`);
  R.chunk.push(await cost(`{const I=floor(__q[0]/CH),J=floor(__q[1]/CH);let k=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){chunk(I+i,J+j)}}0`, 9));
  await E('tick(1/30);tick(1/30);tick(1/30);0');
  for (let k = 0; k < 3; k++) { await E(`{const a=${i * 1.3 + k * 2.1};CAMV.force[1]=[sin(a),0,cos(a)]}0`); await E('__N=[0,0];0'); R.draw.push(await cost(`draw(1/30);draw(1/30);draw(1/30);0`, 3)); const [a, b] = JSON.parse(await E('JSON.stringify(__N)')); R.calls.push(a / 3); R.tris.push(b / 3) }
}
await cdp.send('HeapProfiler.collectGarbage'); const mb = (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name == 'JSHeapUsedSize').value / 1048576;   // (what the page keeps in memory, after the walk)
const step = await cost(`for(let i=0;i<120;i++){T0+=1/30;logic(1/30)}0`, 120);
console.log(JSON.stringify({dir: process.cwd().split('/').pop(), m, lv, quality, places: await E('REGL.filter(r=>r.S).length'), things: await E('ITEMS.length'), mb: Math.round(mb), load: Math.round(Math.min(...load)), chunkMs: +avg(R.chunk).toFixed(1), callsAvg: Math.round(avg(R.calls)), callsMax: Math.round(Math.max(...R.calls)), trisK: Math.round(avg(R.tris) / 1e3), trisMaxK: Math.round(Math.max(...R.tris) / 1e3), drawMs: +med(R.draw).toFixed(1), drawP90: +[...R.draw].sort((a, b) => a - b)[Math.floor(R.draw.length * .9)].toFixed(1), stepMs: +step.toFixed(2)}));
await g.close(); process.exit(process.exitCode || 0);
