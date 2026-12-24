/* Your own people turn on you when it cannot have been an accident, and only then (owner message 218, 50b-grudge).
   node scripts/test-turn-on-you.mjs [-v] */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const world = (ff = true) => {
  const S = nodeSim({seed: 9, land: 1, ai: 1, monsters: 1, hunters: 5, rand: 3});
  S.ev(`G.setup.solo=false;G.setup.opt={...G.setup.opt,ff:${ff}};G.t=40;monAI=()=>{};{const me=G.me;me.ai=null;me.tool=null;me.lt=null;refreshHold(me);const T=hunters().filter(e=>e!==me);globalThis.CREW_=T;for(const m of monsters()){m.pos[0]+=260;m.pos[1]=terrainH(m.pos[0],m.pos[2])}
    T.forEach((e,i)=>{e.pos=add(me.pos,mul(dirOf(me.look+(i-1.5)*.5),i?6+i:1));e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai.brave=.8;e.ai.fear=0;e.ai.threat=null;e.tool=i==1?{id:900,k:'bar'}:i==2?{id:901,k:'stick'}:null;e.back=null;refreshHold(e)});
    globalThis.hit=(k,d)=>{const h=CREW_[k];friendly(me,h);blowTo(h,d,me,'m_bar')}}0`);
  return S;
};
const mad = S => S.ev('CREW_.filter(e=>alive(e)&&e.ai.mad).length');
{ const S = world(); S.ev('hit(0,30);0'); S.step(120); ok(!mad(S), 'one blow is an accident') }
{ const S = world(); S.step(2); S.ev("shotPerson(CREW_[0],'head',78,G.me,1);0"); S.step(120); ok(!mad(S) && S.ev("CREW_[0].state=='dead'"), 'one shot that kills somebody is an accident') }
{ const S = world(); S.ev('blowTo(CREW_[0],85,null,"claw");0'); S.ev('CREW_[0].life=8;hit(0,30);0'); S.step(120); ok(!mad(S), 'the last blow on somebody nearly dead is an accident') }
{ const S = world(); for (let i = 0; i < 3; i++) { S.ev('CREW_[0].state=="dead"||hit(0,30);0'); S.step(8) } ok(!mad(S), 'three blows in under a second: not yet') }
{ const S = world(); for (let i = 0; i < 4; i++) { S.ev('hit(0,14);0'); S.step(900) } ok(!mad(S), 'a knock now and then, half a minute apart, is forgotten') }
{ const S = world(false); for (let i = 0; i < 6; i++) { S.ev("G.me.tool={id:7,k:'bar'};G.me.anim={n:'stab',t:.3,len:.8,w:1};melee(G.me);0"); S.step(30) } ok(!mad(S), 'friendly fire off: nobody is hurt, nobody is angry') }
{ const S = world(); S.ev('for(const m of monsters()){m.pos=add(G.me.pos,[14,0,4]);m.pos[1]=terrainH(m.pos[0],m.pos[2])}0'); for (let i = 0; i < 4; i++) { S.ev('hit(1,24);0'); S.step(35) } ok(!mad(S), 'with the monster close they give you far more credit') }
{ const S = world(); for (let i = 0; i < 5; i++) { S.ev('CREW_[0].state=="dead"||hit(0,24);alive(CREW_[0])||hit(3,15);0'); S.step(35) }
  ok(mad(S) >= 2, 'you keep at it with no monster around: they turn on you (' + mad(S) + ')');
  let t = 0, near = 9, seen = 0, nan = 0; for (; t < 45 * 30 && S.ev('alive(G.me)'); t++) { S.step(1, {mz: t > 60 ? .5 : 0}); near = Math.min(near, S.ev('min(...CREW_.filter(e=>alive(e)&&e.ai.mad).map(e=>dist(e.pos,G.me.pos)),99)')); if (S.ev("CREW_.some(e=>e.anim&&e.anim.n=='stab')")) seen++; if (S.ev('G.ents.some(e=>!e.pos.every(x=>x-x===0))')) nan++ }
  if (process.argv.includes('-v')) console.log(t / 30, near, seen, S.ev('JSON.stringify([G.me.life,G.me.how,CREW_.map(e=>[e.state,e.life|0,!!e.ai.mad,e.ai.why,e.tool&&e.tool.k,+dist(e.pos,G.me.pos).toFixed(1)])])'));
  ok(seen > 0 && near < 2.2, 'they come and swing at you'); ok(!S.ev('alive(G.me)'), `and beat you to death (${(t / 30).toFixed(0)} s, ${S.ev('G.me.how')})`); ok(!nan, 'every place stays a place');
  S.step(60); ok(!mad(S), 'then it is over') }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
