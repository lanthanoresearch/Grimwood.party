// Where people start (owner message 474): grouped as ever, spread, super spread. Four woods each: how far apart, never in water, a house or on a
// slope, never by a monster, the same places every time; the film of the sunset leaves them there; latecomers start apart too. Node, no browser.
// Usage: node scripts/test-spread.mjs
import {nodeNight} from './lib-node-sim.mjs';
let bad = 0; const ok = (v, w, i) => { console.log((v ? 'ok   ' : 'FAIL ') + w + (v ? '' : ' ' + JSON.stringify(i))); if (!v) bad++ }, q = L => [...L].sort((a, b) => a - b), N = 9;
const W = [1, 2, 3, 4].map(s => nodeNight({role: 'h', seed: 'SPR' + s, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${s * 37})};SET.fill=true;SET.max=${N + 2};SET.mon=2;SET.mode='classic'`}));
for (const k of [0, 1, 2]) {
  const near = [], out = [], mon = []; let wet = 0, same = 1, cam = 1, late = [];
  for (const S of W) {
    const J = x => JSON.parse(S.E(`JSON.stringify(${x})`));
    S.E(`G.setup.opt.spr=${k};G.sprS=null;hunters().forEach((h,i)=>{h.pos=[-4.2,terrainH(-4.2,i*1.75),i*1.75]});G.phase='cut';G.ct=10.9;CAMV.mj=0;0`); const a = J(`hunters().map(h=>h.pos)`); S.E(`G.ct=11.2;try{cutCam(.03)}catch(e){globalThis.__err=''+e}0`); const mid = J(`hunters().map(h=>h.pos)`); S.E(`G.ct=CUTL+.1;logic(1/60);0`);
    const H = J(`hunters().map(h=>[h.pos[0],h.pos[2],terrainH(h.pos[0],h.pos[2]),h.pos[1],waterAt(h.pos[0],h.pos[2])!=null?1:0,structAt(h.pos[0],h.pos[2])?1:0])`), M = J(`monsters().map(m=>m.pos)`);
    if (k) { const L = J(`sprPlaces(G.setup,${H.length})`), L2 = J(`sprPlaces(G.setup,${H.length})`); same &= JSON.stringify(L) == JSON.stringify(L2) && L.every((p, i) => p && Math.hypot(p[0] - H[i][0], p[1] - H[i][1]) < 3); cam &= mid.some((p, i) => Math.hypot(p[0] - a[i][0], p[2] - a[i][2]) > 5) ? 1 : 0; const t = J(`lateSpot().p`); late.push(Math.hypot(t[0], t[2])) }
    H.forEach((h, i) => { near.push(Math.min(...H.filter((_, j) => j != i).map(o => Math.hypot(o[0] - h[0], o[1] - h[1])))); out.push(Math.hypot(h[0], h[1])); mon.push(Math.min(...M.map(m => Math.hypot(m[0] - h[0], m[2] - h[1])))); wet += h[4] + h[5] + (Math.abs(h[2] - h[3]) > .6 ? 1 : 0) });
  }
  const n = q(near), name = ['grouped', 'spread', 'super spread'][k]; console.log(`     ${name}: the next person ${n[0].toFixed(0)} to ${n[n.length - 1].toFixed(0)} m away (half ${n[n.length >> 1].toFixed(0)}), from the middle up to ${Math.max(...out).toFixed(0)} m, nearest monster ${Math.min(...mon).toFixed(0)} m`);
  ok(k == 0 ? n[n.length - 1] < 4.5 : k == 1 ? n[0] > 22 && n[n.length - 1] < 115 : n[0] > 90, `${name}: as far apart as it says`, n.map(x => +x.toFixed(0))); ok(!wet, `${name}: on dry, open ground`, wet); ok(Math.min(...mon) > 70, `${name}: no monster near by`, Math.min(...mon));
  if (k) { ok(same, `${name}: the same places every time, and that is where they are when the night begins`); ok(cam, `${name}: they get there while the film is dark`); ok(late.every(x => x > 20), `${name}: somebody who comes late starts apart too`, late) }
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
