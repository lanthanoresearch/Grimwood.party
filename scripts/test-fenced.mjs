// The frame loop must never freeze on an exception (00-core oops/fenced). In the browser frame() asks for the next frame
// before it runs tick(), so an exception thrown every frame used to stop everything after it, every frame: no drawing,
// no input, a frozen screen. Here one piece of the frame at a time is made to throw on every frame (one person's step,
// the monster's step, one figure's pose, the camera, held things and lights, one draw pass, the people's draw, the
// heat sight, the sound, the HUD) and the test checks that the rest of the frame still runs: the night goes on, the
// others move, the scene is still drawn, the HUD and sound still run, and the error is logged once, with its stack.
// Runs in Node (lib-node-game: the whole game, WebGL a stub). Usage: node scripts/test-fenced.mjs
import {bootNode} from './lib-node-game.mjs';

/* built at low quality (the higher ones wait on timers that never fire in Node), drawn at high (lib-soak does the same) */
const g = await bootNode({role: 'm', seed: 3, quality: 'low', day: false});
const E = g.ev;
E(`Q=QUAL.high;0`);
E(`paused=false;G.howNext=0;{const m=G.me;m.ai=mkMonAI(0)}0`);
/* counts of what ran this frame: the draw's last steps, the render's last pass */
E(`window.__ran={hud:0,sound:0,fin:0};{const h=hud,a=audioTick;hud=dt=>{__ran.hud++;return h(dt)};audioTick=(dt,s)=>{__ran.sound++;return a(dt,s)}}0`);
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
const J = s => JSON.parse(E(`JSON.stringify(${s})`));

/* each case: code that makes one piece throw every frame, and the code that puts it back */
const CASES = [
  ['a person\'s step', `__o=hunterStep;hunterStep=(e,I,dt)=>{if(e.id==__vic)throw Error('BOOM-step');return __o(e,I,dt)}`, `hunterStep=__o`],
  ['the monster\'s step', `__o=monsterStep;monsterStep=(e,I,dt)=>{throw Error('BOOM-mon')}`, `monsterStep=__o`],
  ['one figure\'s pose', `__o=G.ents.find(e=>e.id==__vic).rig;__o.__u=__o.update;__o.update=()=>{throw Error('BOOM-pose')}`, `__o.update=__o.__u`],
  ['the camera', `__o=camFor;camFor=()=>{throw Error('BOOM-cam')}`, `camFor=__o`],
  ['held things and lights', `__o=heldProps;heldProps=(e,p)=>{if(e===G.me)throw Error('BOOM-held');return __o(e,p)}`, `heldProps=__o`],
  ['the water draw', `__o=waterPass;waterPass=()=>{throw Error('BOOM-water')}`, `waterPass=__o`],
  ['the people\'s draw', `__o=kitFor;kitFor=()=>{throw Error('BOOM-kit')}`, `kitFor=__o`],
  ['the heat sight', `__o=heatPass;heatPass=()=>{throw Error('BOOM-heat')}`, `heatPass=__o`],
  ['the sound', `AU.bus={};__o=auSettings;auSettings=()=>{throw Error('BOOM-sound')}`, `auSettings=__o;AU.bus=null`],
  ['the HUD', `__o=aimDot;aimDot=()=>{throw Error('BOOM-hud')}`, `aimDot=__o`],
];
E(`window.__o=null;window.__vic=hunters().find(h=>h.ai).id;0`);
/* audioTick returns at once without an AudioContext: give it one that does nothing (and, while it
   is broken, an empty mixer), so the sound runs */
E(`AU.ctx=new Proxy({},{get:(t,k)=>k=='currentTime'?T0:k=='state'?'running':(()=>{const f=function(){return f};return new Proxy(f,{get:()=>f})})()});0`);
const N = 20;
for (const [name, put, back] of CASES) {
  const tag = put.match(/BOOM-\w+/)[0];
  E(`window.__ran={hud:0,sound:0};${put};0`);
  const b = J(`{t:G.t,f:frameNo,mon:G.me.pos,o:G.ents.filter(e=>e.id!=__vic&&e!==G.me&&alive(e)).map(e=>[...e.pos])}`);
  let thrown = 0;
  for (let i = 0; i < N; i++) { try { E(`tick(1/30)`) } catch (x) { thrown++ } }
  const a = J(`{t:G.t,f:frameNo,mon:G.me.pos,o:G.ents.filter(e=>e.id!=__vic&&e!==G.me&&alive(e)).map(e=>[...e.pos]),ran:__ran,oops:typeof OOPS=='object'?[...OOPS.values()].filter(o=>o.msg=='${tag}').map(o=>({n:o.n,k:o.k,st:o.stack.split('\\n').length})):[]}`);
  E(`${back};0`);
  const logged = g.errs.filter(e => e.includes(tag));
  console.log(`-- ${name}: ${thrown} ticks threw, night ${b.t.toFixed(2)} -> ${a.t.toFixed(2)}, frames drawn ${a.f - b.f}, hud ${a.ran.hud}, sound ${a.ran.sound}, logged ${logged.length}x ${JSON.stringify(a.oops)}`);
  ok(thrown == 0, `${name}: no exception escapes the frame`);
  ok(a.t - b.t > N / 30 * .9, `${name}: the night goes on`);
  ok(a.f - b.f == N, `${name}: the scene is drawn every frame`);
  ok(a.ran.hud == N && (tag == 'BOOM-sound' || a.ran.sound == N), `${name}: the HUD and the sound run every frame`);
  const moved = a.o.filter((p, i) => b.o[i] && Math.hypot(p[0] - b.o[i][0], p[2] - b.o[i][2]) > .01).length + (Math.hypot(a.mon[0] - b.mon[0], a.mon[2] - b.mon[2]) > .01 ? 1 : 0);
  ok(moved > 0, `${name}: the others still move (${moved})`);
  ok(logged.length == 1 && /\n\s+at /.test(logged[0]), `${name}: logged once, with its stack`);
  ok(a.oops.length == 1 && a.oops[0].n >= N, `${name}: counted every frame it happened (${a.oops[0] && a.oops[0].n})`);
}
/* and with nothing broken, nothing is logged */
const before = g.errs.length;
for (let i = 0; i < 30; i++) E(`tick(1/30)`);
ok(g.errs.length == before, 'with nothing broken, nothing is logged');
g.errs.length = 0;
console.log(fails ? `FAIL: ${fails}` : 'all ok');
process.exitCode = fails ? 1 : 0;
