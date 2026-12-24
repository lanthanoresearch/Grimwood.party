// In Hunt an AI person who has walked with you (51-team keeps a number in A.sw then) goes on hunting afterwards. They
// once shared that slot with the hunt's own search (55-modes huntAI): it threw on every step and they stood still for good.
// Usage: node scripts/test-hunt-follow.mjs
import {nodeNight} from './lib-node-sim.mjs';
const N = nodeNight({role: 'h', pre: "SET.max=4;SET.mon=1;SET.mode='hunt';SET.opt={...SET.opt,mode:'hunt'}", seed: 5}), E = N.E;
let bad = 0; const ok = (c, w) => { if (!c) bad++; console.log(c ? '  ok  ' : '  FAIL', w) };
const r = JSON.parse(E(`(()=>{const e=G.ents.find(x=>!x.mon&&x!==G.me),A={off:.3,an:[...e.pos],sw:.42};G.md=G.md||{};G.md.hk=null;let err='',p=null;
  try{huntAI(e,A,{},()=>{},()=>{});p=1}catch(x){err=String(x)}
  /* and the way back: the search must not leave its own thing where following looks for a number */
  return JSON.stringify({mode:modeId(),err,p,sw:typeof A.sw,why:A.why})})()`));
ok(r.mode == 'hunt', 'the night is a Hunt (' + r.mode + ')');
ok(!r.err && r.p, 'someone who followed you goes on hunting' + (r.err ? ': ' + r.err : ''));
ok(r.sw == 'number', 'what following keeps is left alone');
ok(r.why == 'sweep', 'they search (' + r.why + ')');
console.log(bad ? bad + ' faults' : 'hunt follow ok'); process.exit(bad ? 1 : 0);
