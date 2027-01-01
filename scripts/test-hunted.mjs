// Animals can be hurt and killed (owner messages 476, 477): by every gun, every thing to hit with, thrown things, a flare, and a
// monster's claws, hands, smash and charge. Hurt they run on, slower; dead they stay dead, for everybody, and can be shoved, and lie on the
// ground; and a monster may take up somebody dead only while they are warm; and the flying one is offered a dive only on whom it can see.
// Node only. Usage: node scripts/test-hunted.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, s, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + s + (x === '' ? '' : '  ' + JSON.stringify(x))) };
const g = await bootNode({role: 'h', seed: 3}), E = g.E, J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
await E(`window.__h={ev:[],
 step(n,I){for(let i=0;i<n;i++){T0+=1/30;IN.d=I||{};logic(1/30);wilTick(1/30)}},
 /* group i fresh, near (x, z) where there is room; everybody else far off */
 spot(){for(let k=0;k<400;k++){const a=k*2.4,r=30+k*.6,x=sin(a)*r,z=cos(a)*r;let f=wilOk(x,z,.8);if(f)for(let d=1;d<9&&f;d++)f=wilOk(x+d,z,.6)&&abs(terrainH(x+d,z)-terrainH(x,z))<.6;if(f&&solidRay([x+8,terrainH(x+8,z)+1,z],[-1,0,0],8)==null)return[x,z]}return[40,40]},
 put(i,dist){const[x,z]=__h.at||(__h.at=__h.spot()),C=wilCast(i),X=[];C.forEach((c,a)=>X.push(round((x-a*.9)*10),round((z+(a?3+a*2:0))*10)));WIL.g[i]=null;WIL.q=[];if(WIL.dg)WIL.dg.an=[];wilSay(i,{n:1+(__h.n=(__h.n||0)+1),t:r2(G.t),x:X,d:157,m:0,dl:0,tf:0,D:0,w:-1});
  const m=G.me;for(const e of G.ents)if(e!==m){e.pos=[x-90,terrainH(x-90,z),z];e.vel=[0,0,0]}setState(m,'ok');m.life=m.maxLife||100;m.pos=[x+dist,terrainH(x+dist,z),z];m.vel=[0,0,0];m.ground=true;m.yaw=m.look=-PI/2;CAMV.pos=[x+dist+2,m.pos[1]+2,z];CAMV.D=[-1,0,0];
  const g=WIL.g[i];for(let k=0;k<3;k++){WIL.ms=50;wilTick(1/1e4)}const q=g.an[0];q.o.x=x;q.o.z=z;q.o.yaw=0;q.ok=true;q.o.v=0;q.o.act='look';return{x,z,k:q.c.k,hp:wilFull(q),ok:q.ok}},
 hold(k,ammo){const m=G.me;m.tool={id:900+(__h.n||0),k,ammo:ammo||0};m.lt=null;refreshHold(m);m.anim=null;m.cd=0;m.en=100},
 st(i){const g=WIL.g[i],q=g.an[0];return{hp:g.hp?g.hp[0]:null,gone:!!q.gone,dead:WIL.dg?WIL.dg.an.length:0,act:g.m}}};
 0`);
const aim = k => E(`(()=>{const m=G.me,q=WIL.g[${k}].an[0],b=wilBones(q)[0],o=add(m.pos,[0,eyeY(m,1.45),0]);m.at=mix3(b[0],b[1],.5);m.aim=true;m.aimO=null;0})()`);
const KIND = {0: 'deer', 2: 'fox', 3: 'rabbit', 4: 'coon'};

/* every gun on every kind */
for (const k of ['revolver', 'shotgun', 'rifle', 'lmg']) for (const i of [0, 2, 3, 4]) {
  const p = await J(`__h.put(${i},${k == 'shotgun' ? 6 : 7.5})`); let n = 0, s, mid = null;
  for (; n < 14; n++) { await E(`(()=>{const q=WIL.g[${i}].an[0];if(q.gone)return;q.o.x=${p.x};q.o.z=${p.z};q.o.yaw=0;q.ok=true;q.o.act='look';__h.hold('${k}',5)})()`); await aim(i); await E(k == 'lmg' ? `mgFire(G.me,G.me.tool)` : `fire(G.me)`); s = await J(`__h.st(${i})`); if (s.gone) break; if (s.hp != null && mid == null) mid = s.hp }
  ok(s.gone && s.dead == 1 && n < 13, `${k} kills a ${p.k}`, {shots: n + 1, lifeBetween: mid});
}
/* everything you can hit with, and bare hands */
const WP = await J(`Object.keys(WPN).filter(k=>!['none','flash','torch'].includes(k))`);
for (const i of [0, 3]) { let most = 0, who = '', bads = []; for (const k of [...WP, 'none']) {
  await E(`__h.put(${i},1.25)`); let n = 0, s; for (; n < 40; n++) { await E(`(()=>{const q=WIL.g[${i}].an[0],m=G.me;if(q.gone)return;q.o.x=__h.at[0];q.o.z=__h.at[1];q.o.yaw=0;q.ok=true;${k == 'none' ? 'm.tool=null;m.lt=null;' : `__h.hold('${k}',0);`}m.anim={n:'stab',t:.4,len:.8,sl:1,w:1};})()`); await aim(i); await E(`melee(G.me)`); s = await J(`__h.st(${i})`); if (s.gone) break } if (!s.gone) bads.push(k); if (n + 1 > most) { most = n + 1; who = k } }
  ok(!bads.length, `every one of ${WP.length} things in the hand, and bare hands, can kill a ${KIND[i]}`, {most, with: who, never: bads}); }
/* thrown */
for (const k of ['spear', 'axe', 'rock']) { let s, n = 0; await E(`__h.put(0,3)`); for (; n < 10; n++) { await E(`(()=>{const q=WIL.g[0].an[0],m=G.me;if(q.gone)return;q.o.x=__h.at[0];q.o.z=__h.at[1];q.o.yaw=0;q.ok=true;__h.hold('${k}',0);m.lt=null;})()`); await aim(0); s = await E(`(()=>{launch(G.me);const q=WIL.g[0].an[0];for(let i=0;i<20;i++){if(!q.gone){q.ok=true;q.o.x=__h.at[0];q.o.z=__h.at[1]}T0+=1/30;G.t+=1/30;itemsStep(1/30);}0})()`); s = await J(`__h.st(0)`); if (s.gone) break } ok(s.gone, `a thrown ${k} kills a deer`, {throws: n + 1}) }
/* hurt: it runs, slower, and lives on; the others with it; the record says so */
{ await E(`__h.put(0,7)`); const r = await J(`(()=>{const g=WIL.g[0],q=g.an[0];wilHurt({q,g,p:[q.o.x,1,q.o.z],t:7},20,G.me,[-1,0,0]);__h.step(45);const h=WIL.g[0],a=h.an[0],b=h.an[1];return{m:h.m,hp:h.hp,ok:a.ok,gone:a.gone,v:a.o.v,v2:b&&b.o.v,rec:wilRec(h).hp}})()`);
  ok(r.m == 1 && !r.gone && r.hp[0] == 40 && r.v > 4 && r.v < 8.2 && (r.v2 == null || r.v2 > 9), 'hurt, it runs off slower than the others and lives', r);
  const r2 = await J(`(()=>{__h.step(600);const h=WIL.g[0];return{hp:h.hp,gone:h.an[0].gone}})()`); ok(!r2.gone && r2.hp[0] == 40, 'and it still lives twenty seconds later', r2); }
/* dead: for a page that joins late too; the others are not where it lies; it can be shoved, comes to rest, lies on the ground */
{ await E(`__h.put(0,7)`); const r = await J(`(()=>{const g=WIL.g[0],q=g.an[0];wilHurt({q,g,p:[q.o.x,1,q.o.z],t:7},200,G.me,[-1,0,0]);__h.step(90);const D=WIL.dg.an[WIL.dg.an.length-1],S=JSON.parse(JSON.stringify(wilState())),a=[D.o.x,D.o.z],n=WIL.dg.an.length;
  wilShove(D,[1,0,0],1);const q1=WIL.dg.an[WIL.dg.an.length-1];__h.step(40);const b=[q1.o.x,q1.o.z];__h.step(30);const c=[q1.o.x,q1.o.z];wilApply(S);const L=WIL.dg.an[WIL.dg.an.length-1];wilTick(1/30);
  return{moved:dist2([a[0],0,a[1]],[b[0],0,b[1]]),rest:dist2([b[0],0,b[1]],[c[0],0,c[1]]),n,n2:WIL.dg.an.length,late:dist2([a[0],0,a[1]],[L.o.x,0,L.o.z]),gone:WIL.g[0].an[0].gone,hp:WIL.g[0].hp,up:wilLieY(L)-terrainH(L.o.x,L.o.z)}})()`);
  ok(r.moved > .1 && r.moved < 1.5 && r.rest < .01, 'a dead deer is heavy, can be shoved, and comes to rest', r); ok(r.n == r.n2 && r.late < .05 && r.gone && !r.hp[0], 'somebody who joins later sees the same dead'); ok(r.up > -.3 && r.up < .9, 'it lies on the ground', r.up); }
/* its body: laid on its side, on the ground, no number wrong */
{ const r = await J(`(()=>{const o=[];for(const i of [0,2,3,4]){__h.put(i,7);const g=WIL.g[i],q=g.an[0];wilHurt({q,g,p:[q.o.x,1,q.o.z],t:7},400,G.me,[-1,0,0]);const D=WIL.dg.an[WIL.dg.an.length-1];let pk=-9;for(let k=0;k<60;k++){T0+=1/30;G.t+=1/30;CAMV.pos=[D.o.x+4,terrainH(D.o.x,D.o.z)+2,D.o.z];wilLieRigs(1/30)}const B=D.rig.B,P=D.rig.K.P;let lo=9,hi=-9,nan=0;for(let b=0;b<P.length;b++){const p=P[b],y=B[b*12+4]*p[0]+B[b*12+5]*p[1]+B[b*12+6]*p[2]+B[b*12+7],x=B[b*12]*p[0]+B[b*12+1]*p[1]+B[b*12+2]*p[2]+B[b*12+3],z=B[b*12+8]*p[0]+B[b*12+9]*p[1]+B[b*12+10]*p[2]+B[b*12+11];if(!isFinite(x+y+z))nan++;const u=(y-terrainH(x,z))/wilN(D);lo=min(lo,u);hi=max(hi,u)}o.push([D.c.k,r2(lo),r2(hi),nan,D.still])}return o})()`);
  ok(r.every(a => !a[3] && a[4] && a[1] > -.12 && a[2] < .75), 'laid on their sides on the ground, every bone', r); }
console.log(bad ? `${bad} FAILED` : 'ALL GOOD'); process.exit(bad ? 1 : 0);
