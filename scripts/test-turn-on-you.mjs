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
/* other players (without ai): PAL_ is one; blow(from, to, harm) */
const pals = () => { const S = world(); S.ev("globalThis.PAL_=CREW_[3];PAL_.ai=null;globalThis.blow=(a,b,d)=>{if(!alive(a)||!alive(b))return;friendly(a,b);blowTo(b,d,a,'m_bar')};globalThis.madOf=h=>CREW_.filter(e=>alive(e)&&e.ai&&e.ai.mad&&e.ai.mad.id==h.id).length;0"); return S };
{ const S = pals(); for (let i = 0; i < 2; i++) { S.ev('blow(G.me,PAL_,31);0'); S.step(40) } for (let i = 0; i < 3; i++) { S.ev('blow(PAL_,G.me,31);0'); S.step(40) }
  ok(!S.ev('madOf(PAL_)'), 'another player who hits back is not the one to blame') }
{ const S = pals(); S.ev('for(const e of [G.me,PAL_])e.life=e.max=9000;0'); for (let i = 0; i < 4; i++) { S.ev('blow(G.me,PAL_,24);0'); S.step(35) } for (let i = 0; i < 9; i++) { S.ev('blow(PAL_,G.me,40);0'); S.step(35) }
  ok(S.ev('madOf(PAL_)') == 0 && S.ev('madOf(G.me)') > 0, 'they stay after the one who began it, not after the one who fought back') }
{ const S = pals(); S.ev('G.me.life=G.me.max=900;0'); for (let i = 0; i < 5; i++) { S.ev('blow(G.me,CREW_[0],19);0'); S.step(30) } const was = S.ev('madOf(G.me)');
  for (let i = 0; i < 5; i++) { S.ev('blow(PAL_,G.me,31);0'); S.step(30) } ok(was > 0 && !S.ev('madOf(PAL_)'), 'a player who helps them is not turned on (' + was + ')') }
{ const S = pals(); S.ev('G.me.life=G.me.max=900;0'); S.ev('blow(G.me,PAL_,12);0'); S.step(40); let on = 0; for (let i = 0; i < 6; i++) { S.ev('blow(PAL_,G.me,40);0'); S.step(40); on = Math.max(on, S.ev('madOf(PAL_)')) } ok(on > 0, 'one knock is no leave to beat somebody to death') }
{ const S = world(); for (let i = 0; i < 3; i++) { S.ev('CREW_[0].life=min(CREW_[0].life,100);hit(0,47.5);0'); S.step(29) } ok(S.ev("CREW_[0].state=='dead'") && mad(S) > 0, 'somebody healthy stabbed to death in two seconds: they saw it (' + mad(S) + ')') }
{ const S = world(); for (let i = 0; i < 5; i++) { S.ev('CREW_[0].state=="dead"||hit(0,24);0'); S.step(35) } const was = mad(S);
  S.ev('for(const m of monsters()){m.pos=add(G.me.pos,[0,0,22]);m.pos[1]=terrainH(m.pos[0],m.pos[2])}0'); let busy = 0; for (let i = 0; i < 40; i++) { S.ev('for(const e of CREW_)if(e.ai)e.ai.threat={p:[...monsters()[0].pos],v:[0,0,0],t:G.t,see:1};0'); S.step(1); busy = S.ev("CREW_.filter(e=>alive(e)&&e.ai.mad&&e.ai.why=='mad'&&dist(e.pos,monsters()[0].pos)<27).length") }
  ok(was > 0 && !busy, 'the monster in sight comes first (' + busy + ' of ' + was + ' did not care)') }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
