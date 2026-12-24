/* A silo's lower stairs come down under the creature's blows (owner messages 197, 201: it can break nearly everything, and wherever
   a person can go it can get to them). Real blows from the ground take them; nobody walks up over the gap, whoever stood on it
   comes down with it; what is above holds; and the creature leaps for the rest and is up with you. Usage: node scripts/test-silo-stairs.mjs */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, t, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (x !== '' ? ' (' + x + ')' : '')) };
const mk = (seed, ai = 0) => { const S = nodeSim({seed, land: 1, ai: 1, monsters: 1, hunters: 2, rand: 1});
  S.ev(`{const me=G.me;globalThis.__P=SILOS[0];globalThis.__m=G.ents.find(e=>e.mon);globalThis.__h=G.ents.find(e=>!e.mon&&e!==me);__h.ai=null;globalThis.__at=(a,r,y)=>{const[x,z]=pW(__P,sin(a)*r,cos(a)*r);return[x,y==null?terrainH(x,z):__P.y+y,z]};__h.pos=__at(3,30);me.pos=__at(5,30);G.warm=0;0}`); return S };
{ const S = mk(7), E = S.ev;
  E(`globalThis.__I={};{const f=monAI;monAI=(m,A,I)=>{A.wy=m.look;Object.assign(I,__I)}}__m.pos=__at(.35,5.1);__m.yaw=__m.look=atan2(__P.x-__m.pos[0],__P.z-__m.pos[2]);G.me.pos=__at(5,30);0`);
  let n = 0; for (; n < 12 && !E('carG(__P)'); n++) { E('__I.atk=1;0'); S.step(3); E('__I.atk=0;0'); S.step(45) }
  ok(E('carG(__P)') > 0, 'claws from the ground take the lower stairs', n + ' blows, gone ' + E('carG(__P)')); ok([1, 2].includes(E('carG(__P)')), 'the stretch before it, not one further up');
  E('__m.pos=__at(3,40);G.me.pos=__at(.84,3,siloStair(.84,0)+.02);G.me.vel=[0,0,0];0'); S.step(10); const y0 = E('G.me.pos[1]'); E('carDo(__P,8,1,0,2);0'); S.step(40);
  ok(E('G.me.pos[1]') < y0 - .8 || E("G.me.state!='ok'"), 'whoever stood on them comes down', (y0 - E('G.me.pos[1]')).toFixed(2) + ' m, ' + E('G.me.state'));
  for (const b of [1, 2]) E(`carDo(__P,${b},1,0,2)`);
  E(`__m.pos=__at(3,40);G.me.state='ok';G.me.life=100;G.me.dis=0;G.me.pos=__at(-.3,3);G.me.vel=[0,0,0];0`); let hi = 0;
  for (let i = 0; i < 300; i++) { const [mx, mz] = S.json(`(()=>{const[u,w]=pL(__P,G.me.pos[0],G.me.pos[2]),a=siloA(u,w)+.25,q=__at(a,3);return[q[0]-G.me.pos[0],q[2]-G.me.pos[2]]})()`), l = Math.hypot(mx, mz) || 1; S.step(1, {mx: mx / l, mz: mz / l, fw: 1}); hi = Math.max(hi, E('G.me.pos[1]-__P.y')) }
  ok(hi < 1.7, 'nobody walks up over the gap', hi.toFixed(2) + ' m'); 
  E('G.me.pos=__at(SILO.a1+.5,3,SILO.H+.02);G.me.vel=[0,0,0];0'); S.step(30); ok(Math.abs(E('G.me.pos[1]-__P.y') - E('SILO.H')) < .1, 'the landing above holds');
  const w = S.json('carPack()'); ok(JSON.stringify(w).length > 2, 'and it is told to whoever joins later', JSON.stringify(w)) }
{ const T = []; for (const seed of [7, 11]) for (const g of [1, 3, 15]) { const S = mk(seed), E = S.ev; E(`__h.pos=__at(SILO.a1+1,2.98,SILO.H);G.me.state='dead';G.me.out=1;__m.pos=__at(4,9);for(const b of SILOB)if(${g}&b)carDo(__P,b,1,0,2);globalThis.__hp=[...__h.pos];0`); let t = 0;
    for (; t < 40 * 30; t++) { E(`G.t=min(G.t,200);G.winner=null;G.phase='play';__m.ai.mode='strike';__m.ai.tg=__h.id;__m.ai.sup=G.t+30;__m.life=__m.maxLife;__h.life=100;if(__h.state=='ok')__h.pos=[...__hp];__m.ai.know.set(__h.id,{p:[...__hp],v:[0,0,0],t:G.t,q:2});0`); S.step(1); if (E('dist(__m.pos,__h.pos)<3')) break } T.push(t < 1200 ? Math.round(t / 30) : 99) }
  ok(T.filter(t => t < 30).length >= 5, 'the creature leaps for what is left and is up with you', T.join(' ') + ' s') }
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
