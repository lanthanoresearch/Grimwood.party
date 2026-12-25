/* Owner message 309: the creature run by the computer never leaps aside from a gun, neither when it is aimed at it nor when it goes off;
   a blade swung at it close by it may still leave. Node. */
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const g = await bootNode({role: 'h', seed: 5}), E = g.ev;
E(`{const e=G.me,m=monsters()[0];for(const o of G.ents)if(o!==e&&o!==m){o.ai=null;o.pos=[o.pos[0]+500,0,o.pos[2]]}m.ai=m.ai||mkMonAI(0);globalThis.__try=(how,q,n)=>{let D=0;for(let i=0;i<n;i++){const a=i*.7;m.pos=[e.pos[0]+sin(a)*q,0,e.pos[2]+cos(a)*q];m.pos[1]=surf(m.pos[0],m.pos[2],99);m.vel=[0,0,0];m.ground=true;m.state='ok';m.anim=null;m.slow=0;m.stag=0;m.life=m.maxLife;m.ai.dc=0;e.life=100;e.state='ok';e.look=e.yaw=a;e.pitch=0;
  e.tool={id:78,k:how=='blade'?'fork':'shotgun',ammo:2};e.aim=how!='blade';e.anim=how=='shot'?{n:'shot',t:.05,len:.5}:how=='blade'?{n:'stab',t:.05,len:.5}:null;aiThink(m,1/60);if(m.ai.I.dodge)D++}return D}}0`);
for (const [how, q] of [['aim', 6], ['aim', 18], ['aim', 30], ['shot', 10], ['shot', 25]]) { const n = E(`__try('${how}',${q},300)`); ok(n == 0, `${how == 'aim' ? 'aimed at' : 'shot at'} from ${q} m, 300 times: it leapt aside ${n} times`) }
const b = E(`__try('blade',3.5,300)`); ok(b > 60, `a pitchfork thrust at it from 3.5 m: it may still leave (${b} of 300)`);
await g.close(); if (g.errs.length) { bad++; console.log('FAIL ' + g.errs[0]) } console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
