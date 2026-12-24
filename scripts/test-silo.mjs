// The silo (22e-farm): the computer's people and the creature get up its stairs, onto the landing, down again and in through the
// hole, from every side; nobody ends up inside the wall or under the treads; and the creature comes up after somebody on the landing.
// In Node (lib-node-sim). Usage: node scripts/test-silo.mjs [seeds=7,8]
import {nodeSim} from './lib-node-sim.mjs';
const O = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))), SEEDS = String(O.seeds || '7,11,12').split(',').map(Number);
let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
/* every wood has its farm things, on ground one can walk round */
for (const land of [0, 1, 2, 3]) for (const seed of [3, 9, 12, 21]) { const S = nodeSim({seed, land, ai: 0}), [a, b, c, d] = S.json("['silo','tractor','pickup','wagon'].map(k=>PROPS.filter(p=>p.k==k).length)"), drop = +S.ev("max(0,...SILOS.map(P=>max(...[...Array(16)].map((_,i)=>abs(terrainH(P.x+sin(i*.3927)*7,P.z+cos(i*.3927)*7)-terrainH(P.x,P.z))))))");
  if (!a || !b || drop > 1.8 || O.v) ok(a && b && drop <= 1.8, `land ${land} seed ${seed}: silos ${a} tractors ${b} pickups ${c} wagons ${d}, ground 7 m round a silo within ${drop.toFixed(1)} m`) }
for (const seed of SEEDS) for (const mon of [0, 1]) {
  const S = nodeSim({seed, land: 1, ai: 1, monsters: 1, hunters: 2, rand: 1}), E = S.ev;
  if (!E('SILOS.length')) { ok(false, `seed ${seed}: a silo`); continue }
  E(`{const me=G.me;me.pos=[0,-400,0];me.state='dead';me.out=1;G.items.length=0;globalThis.__P=SILOS[0];globalThis.__e=G.ents.find(e=>e.ai&&!!e.mon==${!!mon});for(const e of G.ents)if(e!==__e&&e!==me){e.ai=null;e.pos=[e.pos[0]+300,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}
    globalThis.__T=null;modeAI=(e,A,I)=>{if(e!==__e||!__T)return false;A.why='task';globalThis.__there=go(e,I,__T,false,1);return true}
    globalThis.__at=(a,r,y)=>{const[x,z]=pW(__P,sin(a)*r,cos(a)*r);return[x,y==null?surf(x,z,terrainH(x,z)+1):__P.y+y,z]};
    globalThis.__loc=()=>{const[u,w]=pL(__P,__e.pos[0],__e.pos[2]);return{a:siloA(u,w),r:hypot(u,w),y:__e.pos[1]-__P.y,st:__e.state}};0}`);
  if (mon) E(`{const f=monAI;monAI=(m,A,I,dt)=>{if(m!==__e||!__T)return f(m,A,I,dt);globalThis.__there=go(m,I,__T,false,1.2)};0}`);
  const who = mon ? 'the creature' : 'a hunter', secs = 60;
  const trip = (from, to, name) => {
    if (from) E(`__e.pos=[...${from}];__e.vel=[0,0,0];__e.wv=[0,0];__e.ai.dto=null;__e.ai.wdg=null;__e.ai.way=null;__e.state='ok';0`);
    E(`__T=${to};globalThis.__there=false;G.winner=null;G.phase='play';G.t=60;0`); let t = 0, wall = 0, w0 = '';
    for (; t < secs * 30; t++) { S.step(1); E('G.winner=null;G.phase="play";__e.life=100;0'); const L = S.json('__loc()'); if (Math.abs(L.r - 2.4) < .12 && L.y < 10.2 && !(L.a > 1.62 && L.a < 2.42 && L.y < 2.6)) { wall++; w0 = JSON.stringify(L) } if (E('dist(__e.pos,__T)') < (mon ? 1.9 : 1.5)) break }
    const L = S.json('__loc()'); const good = t < secs * 30 && !wall && L.st == 'ok'; if (!good || O.v) console.log((good ? '     ' : 'miss ') + `seed ${seed}: ${who} ${name}: ${(t / 30).toFixed(1)} s, at angle ${L.a.toFixed(2)} r ${L.r.toFixed(2)} y ${L.y.toFixed(2)} ${L.st}${wall ? ', in the wall for ' + wall + ' frames ' + w0 : ''}`); return good;
  };
  const top = '__at(SILO.a1+1,2.98,SILO.H)', inn = '__at((SILO.h0+SILO.h1)/2,.6,.5)'; let n = 0, g = 0; const run = (...a) => { n++; if (trip(...a)) g++ };
  for (const a of [0, 1, 2, 3, 5, 5.9]) { run(`__at(${a},9)`, top, `up from ${a}`); run(null, `__at(${a + 1.3},8)`, `down toward ${(a + 1.3).toFixed(1)}`) }
  for (const a of [.4, 2, 5.2]) { run(`__at(${a},8)`, inn, `in from ${a}`); run(null, `__at(${a - 1.1},8)`, `out toward ${a - 1.1}`) }
  run(inn, top, 'from inside to the landing');
  ok(g >= n - 1 /* (one stray: a long way round the barn next door) */, `seed ${seed}: ${who}: ${g} of ${n} trips up, down, in and out`);
}
/* on to a tractor's seat, and down again over the side one heads for */
{ const S = nodeSim({seed: 7, land: 1, ai: 0}); S.ev(`globalThis.__P=PROPS.find(p=>p.k=='tractor');0`);
  for (const [mx, mz, n] of [[1, 0, 'left'], [-1, 0, 'right'], [0, 1, 'forward'], [0, -1, 'back']]) {
    S.ev(`{const [x,z]=pW(__P,1.5,-.45),e=G.me;e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.seat=null;e.dis=0;e.yaw=e.look=__P.yaw-2.2}0`); S.step(3); S.step(12, {use: 1}); S.step(40);
    const sat = S.ev('!!G.me.seat'), d = S.json(`(()=>{const [a,b]=pW(__P,${mx},${mz});return [a-__P.x,b-__P.z]})()`); S.step(50, {mx: d[0], mz: d[1]});
    const o = S.json("(()=>{const [u,w]=pL(__P,G.me.pos[0],G.me.pos[2]);return [u,w,G.me.seat?1:0]})()"); ok(sat && !o[2] && Math.hypot(o[0], o[1]) > 1.6, `on the tractor and off again, ${n}: at ${o[0].toFixed(2)}, ${o[1].toFixed(2)}`) } }
/* the real creature, left to itself, and somebody sitting still: on the landing, and for comparison on the ground beside the silo */
let got = 0; const far = [];
for (const seed of SEEDS) for (const up of [0, 1]) {
  const S = nodeSim({seed, land: 1, ai: 1, monsters: 1, hunters: 1, rand: 2}), E = S.ev;
  E(`{const P=SILOS[0],at=(a,r)=>pW(P,sin(a)*r,cos(a)*r),me=G.me,[x,z]=${up}?at(SILO.a1+1,2.98):at(1,7);globalThis.__top=[x,${up}?P.y+SILO.H:terrainH(x,z),z];me.pos=[...__top];globalThis.__m=G.ents.find(e=>e.mon);const[u,w]=at(2,26);__m.pos=[u,terrainH(u,w),w];0}`);
  let t = 0, hi = 0, hit = -1; for (; t < 240 * 30; t++) { S.step(1); if (t % 10 == 0) { E('G.winner=null;G.phase="play";G.t=max(G.t,120);0'); hi = Math.max(hi, E('__m.pos[1]-SILOS[0].y')); if (E("G.me.state!='ok'||G.me.life<100")) { hit = t; break } } }
  console.log(`     seed ${seed}: somebody ${up ? 'on the landing' : 'on the ground'} ${hit < 0 ? 'is not reached in 240 s' : 'is reached after ' + (hit / 30).toFixed(0) + ' s'}; the creature got up to ${hi.toFixed(1)} m`); if (up && hit >= 0) got++;
}
ok(got >= SEEDS.length - 1, `the creature comes up after somebody on the landing (${got} of ${SEEDS.length} nights)`);
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
