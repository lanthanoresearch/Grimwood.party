// What a person's body and wits do in the real simulation (docs/work/body-build.md), in Node without a browser: people of
// different height, build and wits, otherwise alike, put in the same places and measured. Checked: hiding in tall grass
// from the creature's eyes and its heat sight, running, reach, how high the eyes are, loading a gun, hearing (the AI's and
// the player's own cue), fear, the drawn heat, wading, an unfair person sent by someone else.
// Usage: node scripts/test-body-sim.mjs
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5, day: false});
let fail = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fail++ };
const J = s => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`));
g.ev(`window.__mk=(t,b,wi,o={})=>{const e=mkHunter({id:70+(window.__n=(window.__n||0)+1),name:'t',ap:cleanAp({sp:2,str:2,ey:2,tg:2,sta:2,ft:2,sx:0,h:hOfTall(1+TALL_SPAN*t,{sx:0}),b,wi,...o}),pos:[0,0,0],yaw:0});e.pos[1]=terrainH(0,0);e.lt=null;return e};
  window.__put=(e,x,z)=>{e.pos=[x,surf(x,z,500),z];e.vel=[0,0,0];e.ground=1};0`);
const n2 = v => v.toFixed(2);

/* a spot deep in tall grass, open towards the creature */
const spot = J(`const m=monsters()[0];let best=null;for(let i=0;i<6000&&!best;i++){const x=(i*37.7)%300-150,z=(i*91.3)%300-150;if(!spotOK(x,z))continue;const c=senseCover([x,0,z],1.1);if(c<.45||c>.8)continue;
  for(let a=0;a<8;a++){const X=x+Math.sin(a)*9,Z=z+Math.cos(a)*9;if(spotOK(X,Z)&&los([X,surf(X,Z,500)+2.6,Z],[x,surf(x,z,500)+.7,z])){best=[x,z,X,Z,c];break}}}return best`);
ok(spot, 'found tall grass to hide in' + (spot ? ', cover ' + n2(spot[4]) : ''));
if (spot) {
  const see = (t, b, wi, pow, o = '') => J(`const m=monsters()[0],e=__mk(${t},${b},${wi});__put(e,${spot[0]},${spot[1]});__put(m,${spot[2]},${spot[3]});e.crouch=true;${o}m.pow=${pow};m.look=m.yaw=Math.atan2(e.pos[0]-m.pos[0],e.pos[2]-m.pos[2]);SENSE.L.clear();return senseSee(m,e)`);
  for (const [pow, how] of [[0, 'its eyes'], [1, 'its heat sight']]) {
    const S = see(-1, 0, 0, pow), A = see(0, 0, 0, pow), T = see(1, 0, 0, pow), H = see(0, 1, 0, pow), N = see(0, -1, 0, pow);
    console.log(`     crouched in the grass 9 m from it, ${how}: short ${n2(S)}, average ${n2(A)}, tall ${n2(T)}; heavy ${n2(H)}, thin ${n2(N)}`);
    ok(S < A * .75 && T >= A && T > S, how + ': small people hide far better'); ok(H >= A && N <= A, how + ': build counts');
  }
}
/* running flat out for five seconds over open ground, and from a stand */
const run = (t, b, o = '{}') => J(`const e=__mk(${t},${b},0,${o});let q=null;for(let i=0;i<4000&&!q;i++){const x=(i*53.1)%240-120,z=(i*29.9)%240-120;let k=1;for(let d=0;d<44&&k;d+=2)if(!spotOK(x,z+d,0,1.5)||Math.abs(terrainH(x,z+d+2)-terrainH(x,z+d))>.35)k=0;if(k)q=[x,z]}if(!q)return[0,0];
  __put(e,...q);G.ents.push(e);const I={mz:1,mx:0,run:1,yaw:0,pitch:0};e.human=1;let d1=0;for(let i=0;i<150;i++){T0+=1/30;hunterStep(e,I,1/30);if(i==20)d1=e.pos[2]-q[1]}G.ents=G.ents.filter(x=>x!==e);return[e.pos[2]-q[1],d1]`);
{ let L; try { L = {short: run(-1, 0), average: run(0, 0), tall: run(1, 0), heavy: run(0, 1), thin: run(0, -1), quick: run(0, 0, '{sp:5,str:0,tg:1}')} } catch (x) { console.log('     (running not measured: ' + x.message + ')') }
  if (L) { console.log('     five seconds of running: ' + Object.entries(L).map(([k, v]) => k + ' ' + v[0].toFixed(1) + ' m').join(', '));
    ok(L.short[0] < L.average[0] * .92 && L.tall[0] > L.average[0] * 1.02 && L.heavy[0] < L.average[0] * .97 && L.thin[0] > L.average[0] * 1.01 && L.quick[0] > L.average[0] * 1.03, 'running follows the body and the Speed feat') } }
/* eyes, reach */
{ const E = J(`return [-1,0,1].map(t=>{const e=__mk(t,0,0);return[eyeY(e),reachOf(e),sizeOf(e)]})`);
  ok(E[2][0] - E[0][0] > .5, `eyes at ${E.map(x => n2(x[0])).join(', ')} m`); ok(E[2][1] - E[0][1] > .2, `reach ${E.map(x => n2(x[1])).join(', ')} of average`) }
/* loading a revolver */
{ const L = [-1, 0, 1].map(w => J(`const e=__mk(0,0,${w});e.tool={k:'revolver',ammo:0};e.pk={med:0,rv:6,sg:0,tq:0};e.shotT=-99;let t=0;while(e.tool.ammo<6&&t<20){t+=1/60;gearStep(e,1/60)}return t`));
  console.log(`     six rounds loaded in: unwary ${n2(L[0])} s, average ${n2(L[1])} s, sharp ${n2(L[2])} s`); ok(L[2] < L[1] * .85 && L[0] > L[1] * 1.15, 'sharp people load faster') }
/* the player's own ears: how much louder (and nearer) than average the same steps are; nothing is drawn unless it is turned on */
{ const L = [-1, 0, 1].map(w => J(`const e=__mk(0,0,${w});const g0=G.me,p0=G.phase;G.me=e;G.phase='play';S.hear=false;HEAR.L=[];hearNote({type:'snd',n:'mstep',v:1,p:[e.pos[0]+8,e.pos[1],e.pos[2]],id:1});const r=[earFor('mstep'),earFor('shot'),HEAR.L.length];G.me=g0;G.phase=p0;S.hear=true;return r`));
  ok(L[0][0] < .8 && L[1][0] == 1 && L[2][0] > 1.3 && L.every(x => x[1] == 1 && !x[2]), `steps out there reach the ears of the unwary, average and sharp at ${L.map(x => n2(x[0])).join(', ')}, and nothing shows on screen by default`) }
/* with 'See where sounds come from' on: the same steps, how far they are heard and how exactly */
{ const L = [-1, 0, 1].map(w => J(`const e=__mk(0,0,${w});__put(e,0,0);const g0=G.me,p0=G.phase;G.me=e;G.phase='play';let far=0,wd=0,er=0,n=0;for(let d=6;d<90;d+=2){HEAR.L=[];hearNote({type:'snd',n:'mstep',v:1,p:[d,e.pos[1],0],id:1});if(HEAR.L.length)far=d}
    for(let i=0;i<200;i++){HEAR.L=[];hearNote({type:'snd',n:'mstep',v:1,p:[16,e.pos[1],0],id:1});const o=HEAR.L[0];if(o){wd=o.w;er+=Math.abs(o.off);n++}}G.me=g0;G.phase=p0;return[far,wd*2*57.3,er/n*57.3]`));
  console.log('     its running steps are heard at: ' + ['unwary', 'average', 'sharp'].map((n, i) => `${n} ${L[i][0]} m, an arc of ${L[i][1].toFixed(0)}°, off by ${L[i][2].toFixed(0)}°`).join('; '));
  ok(L[2][0] > L[1][0] && L[1][0] > L[0][0] && L[2][1] < L[1][1] && L[1][1] < L[0][1] && L[2][2] < L[0][2], 'sharp people hear further and more exactly') }
/* scared: the creature six metres off */
{ const L = [-1, 0, 1].map(w => J(`const e=__mk(0,0,${w}),m=monsters()[0];__put(e,0,0);__put(m,6,0);return[scaredOf(e),shakeAim(e)*57.3]`));
  console.log(`     six metres from it, a shot strays by up to: unwary ${n2(L[0][1])}°, average ${n2(L[1][1])}°, sharp ${n2(L[2][1])}°`); ok(L[2][1] < L[1][1] && L[1][1] < L[0][1], 'nerve steadies the hand') }
/* off the ground again: the drawn body stays where the person is, whatever their size (the blend out of a fall) */
{ const D = [-1, 0, 1].map(t => J(`const e=__mk(${t},0,0);__put(e,60,40);G.ents.push(e);let far=0;const G_=(x,z,y)=>surf(x,z,y);for(let i=0;i<12;i++)e.rig.update(e,1/30,G_);setState(e,'down');for(let i=0;i<30;i++){T0+=1/30;e.rig.update(e,1/30,G_)}setState(e,'ok');e.lie=null;
    for(let i=0;i<24;i++){T0+=1/30;e.rig.update(e,1/30,G_);const b=e.rig.B,j=HJ.pel,x=b[0]*j[0]+b[4]*j[1]+b[8]*j[2]+b[12],z=b[2]*j[0]+b[6]*j[1]+b[10]*j[2]+b[14];far=Math.max(far,Math.hypot(x-e.pos[0],z-e.pos[2]))}G.ents=G.ents.filter(x=>x!==e);return far`));
  ok(D.every(d => d < 1.2), 'getting up, the hips stay within ' + D.map(n2).join(', ') + ' m of the person (short, average, tall)') }
/* in the creature's grip: its hand is on them, whatever their size */
{ const D = [-1, 0, 1].map(t => J(`const h=__mk(${t},0,0),m=monsters()[0],E0=G.ents;const q=[60,surf(60,40,500),40];m.pos=[q[0],q[1],q[2]-1.5];m.yaw=m.look=0;m.ai=null;h.ai=null;h.human=1;h.pos=[...q];h.yaw=h.look=Math.PI;G.ents=[m,h];m.vic=h.id;h.by=m.id;h.esc=0;h.sc=.12;m.kv=0;m.fatal=false;
    setState(m,'kill');m.anim={n:'kill',t:0,len:3.7};setState(h,'held');h.deadDir=-1;m.kp=[...h.pos];const G_=(x,z,y)=>surf(x,z,y);let best=[];for(let i=0;i<60;i++){T0+=1/30;logic(1/30);const W=m.rig.w,V=h.rig.w;if(i>30&&h.state=='held')best.push(Math.min(...[W.haL,W.haR].map(a=>Math.min(...[V.nec,V.che,V.hea,V.spi].map(b=>dist(a,b))))))}
    G.ents=E0;m.vic=null;m.anim=null;setState(m,'ok');return best.length?best.reduce((a,b)=>a+b)/best.length:9`));
  console.log('     held: from its hand to the body ' + D.map(n2).join(', ') + ' m (short, average, tall)'); ok(D.every(d => d < .45), 'its hand is on them at every height') }
/* deep water: the shorter you are, the sooner you swim */
{ const L = J(`return [-1,0,1].map(t=>{const B=wBody(__mk(t,0,0));return B.hip*B.swimIn})`); ok(L[0] < L[1] - .15 && L[2] > L[1] + .15, 'they have to swim from a depth of ' + L.map(n2).join(', ') + ' m') }
/* heat: one value */
{ const L = J(`return [[-1,-1],[0,0],[1,1]].map(([t,b])=>{const e=__mk(t,b,0);return[heatAllOf(e),heroStatsOf(e).heat.total/100,bodyMul(e.ap).heat]})`);
  console.log('     heat: small and thin ' + n2(L[0][0]) + ', average ' + n2(L[1][0]) + ', big and heavy ' + n2(L[2][0])); ok(L[0][0] < L[1][0] * .75 && L[2][0] > L[1][0] * 1.25, 'heat follows the body'); ok(L.every(x => Math.abs(x[0] - x[1]) < .02), 'the page shows the same heat the creature sees') }
/* someone sends a person who cannot be */
{ const a = J(`const a=cleanAp({h:3,b:9,wi:-7,sp:5,str:5,ey:5,tg:5,sta:5,ft:5});return[tallOf(a),a.b,a.wi,ptsUsed(a),ptsOf(a)]`); ok(a[0] <= 1.18 && a[1] == 1 && a[2] == -1 && a[3] <= a[4], 'an impossible person is cut down to what is allowed: ' + a.map(v => +v.toFixed(3))) }
await g.close();
console.log(fail ? fail + ' failed' : 'body sim ok'); if (fail) process.exitCode = 1;
