// The creature in deep water (docs/work/monster-combat.md): swimming, it cannot stomp, barge or smash, but its arms
// are free, so Attack still swipes at whoever is in reach (a lake is no safe place to stand against it). Logic only.
// Finds deep water, puts the creature in it swimming, a hunter 2.6 m in front of it (in the water too), presses Attack
// and checks: the claw starts, the hunter is hit, and the swing ends with it still swimming. Then the same with nobody
// in reach: a swing at the water, nothing breaks.
// Usage: node scripts/test-monster-swim.mjs [seed=3]
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await bootNode({role: 'm', seed: +arg('seed', 3)});
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++ };
await g.E(`window.__NOPOST=1;for(const h of hunters())h.ai=null;0`);
/* deep enough to swim in, over a wide patch */
const need = await g.E(`+(WBODY_M.hip*WBODY_M.swimIn+.15).toFixed(2)`);
const spot = await g.E(`(()=>{const m=G.me;let best=null,bd=0;const D=(x,z)=>{const w=waterInfo(x,z);return w?w.d:0};for(let i=0;i<40000;i++){const x=m.pos[0]+(i%200-100)*4,z=m.pos[2]+(Math.floor(i/200)-100)*4;
  const d=Math.min(D(x,z),D(x+1.5,z),D(x,z+1.5));if(d>bd){bd=d;best=[x,z]}}return best?[...best,+bd.toFixed(2)]:null})()`);
console.log('deepest water found:', JSON.stringify(spot), 'the creature swims from', need, 'm');
if (!spot || spot[2] < need) { console.log('no water deep enough for it to swim on this world (try another seed=)'); process.exit(0) }
const trial = (withH) => g.E(`(()=>{const m=G.me,h=hunters()[0],S=${JSON.stringify(spot)};setState(m,'ok');m.anim=null;m.cd=0;m.stag=0;m.tool=null;m.vel=[0,0,0];
  const L=waterInfo(S[0],S[1]).L;m.pos=[S[0],L-2,S[1]];m.yaw=m.look=0;IN.yaw=0;IN.pitch=0;
  for(let i=0;i<45;i++){T0+=1/30;logic(1/30)}
  const sw0=m.wsw;
  if(${withH}){setState(h,'ok');h.life=maxLife(h);h.pos=[m.pos[0]+Math.sin(m.yaw)*2.6,L-1.2,m.pos[2]+Math.cos(m.yaw)*2.6];h.vel=[0,0,0];for(let i=0;i<3;i++){T0+=1/30;logic(1/30)}}
  else h.pos=[m.pos[0]+300,0,m.pos[2]+300];
  /* the player looks at them (the camera behind it, as in play) */
  const look=()=>{IN.yaw=atan2(h.pos[0]-m.pos[0],h.pos[2]-m.pos[2]);IN.pitch=-.1;__aim()};
  if(${withH})for(let i=0;i<8;i++){look();T0+=1/30;logic(1/30)}
  const l0=h.life;if(${withH})look();IN.e.atk=1;let claw=0,maxT=0;for(let i=0;i<40;i++){if(${withH})look();T0+=1/30;logic(1/30);if(m.anim&&m.anim.n=='claw'){claw=1;maxT=Math.max(maxT,m.anim.t)}}
  return {sw0,sw1:m.wsw,claw,maxT:+maxT.toFixed(2),hurt:+(l0-h.life).toFixed(1),hw:h.wsw,state:m.state,nan:m.pos.some(v=>!isFinite(v))}})()`);
const a = await trial(1);
console.log('with a hunter in reach:', JSON.stringify(a));
ok(a.sw0 == 1, 'the creature is swimming');
ok(a.claw && a.maxT > .5, 'Attack swipes while swimming');
ok(a.hurt >= 10, 'the swipe hits the hunter in the water with it');
ok(a.sw1 == 1 && a.state == 'ok' && !a.nan, 'it is still swimming after the swing');
const b = await trial(0);
console.log('with nobody near:', JSON.stringify(b));
ok(b.claw && !b.nan && b.state == 'ok', 'a swing at nothing plays and ends cleanly');
await g.close();
console.log(fails ? 'SWIM FAIL' : 'swim ok'); process.exit(fails ? 1 : 0);
