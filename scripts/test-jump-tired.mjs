// Jumping takes energy and tired legs jump low (owner message 156): full height with energy to spare, clearly lower when nearly spent, none
// at all while panting, and it comes back with rest. Node only. Usage: node scripts/test-jump-tired.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const S = nodeSim({seed: 'GEAR', land: 1, ai: 0}), E = S.ev, J = S.json;
E(`window.__jump=(en,tired)=>{const h=G.me,p=[0,0,0];let best=0;h.state='ok';h.life=100;h.fat=0;h.vel=[0,0,0];h.wv=[0,0];h.ground=true;h.jp=0;h.dis=0;h.getup=0;h.seat=h.use=h.act=null;h.prone=h.crouch=false;h.nojT=0;h.en=en;h.tired=!!tired;const y0=h.pos[1],e0=h.en;let e1=null;
  for(let i=0;i<60;i++){if(tired)h.tired=true;__frame(1/30,{jump:i<1?1:0});best=max(best,h.pos[1]-y0);if(best>.05&&e1==null)e1=h.en;if(h.ground&&best>.05)break}return [best,e1==null?0:e0-e1]};0`);
const run = (en, t) => J(`__jump(${en},${t})`);
const full = run(100, 0), half = run(55, 0), low = run(20, 0), none = run(10, 0), pant = run(27, 1);
console.log('  heights (m):', {full: full[0].toFixed(2), half: half[0].toFixed(2), low: low[0].toFixed(2), none: none[0].toFixed(2), panting: pant[0].toFixed(2)});
ok(full[0] > .5, 'rested: a full jump'); ok(Math.abs(half[0] - full[0]) < .08, 'down to half your energy the jump is as high');
ok(low[0] > .2 && low[0] < full[0] * .7, 'nearly spent: clearly lower'); ok(none[0] < .05, 'too little left: no jump'); ok(pant[0] < .05, 'panting: no jump');
ok(full[1] > 14 && full[1] < 18, 'it takes energy (' + full[1].toFixed(1) + ')');
process.exit(fails ? 1 : 0);
