// Owner fixes: goggles start switched off when picked up, and the pickup prompt says when you already wear
// the same head gear (a helmet, or goggles of that kind). Usage: node scripts/test-pickup-hints.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 5}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
const r = J(`(()=>{
  const h=G.me; h.helm=null; h.nvg=null; h.tool=null; h.lt=null; h.back=null; h.wt=null; h.hip=[]; h.fh=null; G.items=[];
  let id=880000; const mk=k=>{const it={id:++id,k,p:[h.pos[0]+.6,h.pos[1],h.pos[2]],yaw:0};G.items.push(it);return it};
  const o={};
  const h1=mk('helm'), P1=takePlan(h,h1); o.first=P1&&takeSay(h,h1,P1); takeItem(h,h1);
  const h2=mk('helm'), P2=takePlan(h,h2); o.helmet=P2&&takeSay(h,h2,P2);
  h.helm=null;
  const nv=mk('nvg'), Pn=takePlan(h,nv); o.nvgSay=Pn&&takeSay(h,nv,Pn); takeItem(h,nv); o.nvgUp=h.nvg&&h.nvg.up; o.nvgOn=gogOn(h);
  const th=mk('thg'), Pt=takePlan(h,th); o.thgSay=Pt&&takeSay(h,th,Pt); takeItem(h,th); o.thgUp=h.nvg&&h.nvg.up; o.thgOn=gogOn(h);
  h.nvg=null; h.tool={id:++id,k:'bat'}; h.back={id:++id,k:'shotgun',ammo:1};
  const ax=mk('axe'), Pa=takePlan(h,ax); o.axeSay=Pa&&takeSay(h,ax,Pa);
  return o;
})()`);
ok(r.first === 'Pick up helmet', 'a helmet with nothing on the head says Pick up helmet (' + r.first + ')');
ok(/already have a helmet/i.test(r.helmet || ''), 'a helmet when one is worn says you already have it (' + r.helmet + ')');
ok(r.nvgSay === 'Pick up night vision goggles' && r.nvgUp === 1 && !r.nvgOn, 'picked-up night vision goggles start switched off (up on the forehead)');
ok(r.thgSay === 'Pick up heat vision goggles, drop night vision goggles' && r.thgUp === 1 && !r.thgOn, 'picking up heat vision goggles says what it drops, and they start switched off (' + r.thgSay + ')');
ok(r.axeSay === 'Pick up axe, drop bat', 'picking up a tool with full hands says what it drops (' + r.axeSay + ')');
await g.close(); if (g.errs.length) fails++;
console.log(fails ? fails + ' failed' : 'pickup hints ok'); process.exit(fails ? 1 : 0);
