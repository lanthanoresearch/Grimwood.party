// A monster crushes whoever is under its feet with every step, whichever way it goes and when it turns on them, a body just as somebody living, and its blows
// land harder the faster it comes (owner message 429). Logic only, in Node. Usage: node scripts/test-step-crush.mjs [b,p,s,f]
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t) };
const K = (process.argv[2] || 'b,p,s').split(','), NM = {b: 'the Beast', p: 'the Pale One', s: 'the Skinwalker', f: 'the Shrike'};
for(const mk of K){const g=await bootNode({role:'m',w:480,h:320,seed:3,pre:`SET.mk='${mk}';SET.mon=1;SET.max=3;`});
await g.E(`globalThis.__NOPOST=1;for(const h of hunters())h.ai=null;(()=>{let best=null,bs=1e9;for(let i=0;i<1600;i++){const x=(i%40-20)*18,z=(floor(i/40)-20)*18;let c=0;for(let k=-8;k<=8;k+=4)for(let j=-8;j<=8;j+=4){treesNear(x+j,z+k,t=>{if(hypot(t.x-x-j,t.z-z-k)<3)c++});if(waterAt(x+j,z+k)!=null||structAt(x+j,z+k)||rimDist(x+j,z+k)>-20)c+=50;if(propHit([x+j,terrainH(x+j,z+k)+1,z+k],2))c+=5;c+=abs(terrainH(x+j,z+k)-terrainH(x,z))}if(c<bs){bs=c;best=[x,z]}}globalThis.__O=best})();
globalThis.__st=[];globalThis.__bh=0;{const f=emit;emit=(n,o)=>{if(n=='stomp')__st.push(o.id);if(n=='bhit')__bh++;return f(n,o)}};0`);
const way={spin:`IN.yaw+=.09;IN.d.fwd=i%90<45?1:0`,circle:`IN.yaw+=.07;IN.d.fwd=1`,tight:`IN.yaw+=.14;IN.d.fwd=1`,turnonly:`IN.yaw+=.09`,back:`IN.yaw=floor(i/25)%2*PI;IN.d.fwd=1`,run:`IN.yaw=floor(i/30)%2*PI;IN.d.fwd=1;IN.d.run=1`};
const R={};for(const dead of [false,true])for(const w in way){if(dead&&w!='spin'&&w!='back')continue;const r=R[w+(dead?' dead':'')]=JSON.parse(await g.E(`(()=>{const m=G.me,h=hunters()[0];G.phase='play';G.winner=null;for(const o of hunters()){o.ai=null;if(o!==h){o.pos=[__O[0]+70,0,__O[1]];o.pos[1]=terrainH(o.pos[0],o.pos[2])}}
setState(h,'ok');h.limb=[1,1,1,1];h.brk=[0,0,0,0];h.life=100;h.by=null;h.prone=false;h.pos=[__O[0],terrainH(...__O),__O[1]];h.vel=[0,0,0];h.ground=true;fall(h,'hit');for(const k in IN.d)IN.d[k]=0;
m.pos=[__O[0]+9,0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);setState(m,'ok');m.anim=null;m.vel=[0,0,0];
for(let i=0;i<60;i++){h.gwait=9;T0+=1/30;logic(1/30)} ${dead?`h.life=0;killH(h,'claw');for(let i=0;i<40;i++){T0+=1/30;logic(1/30)}`:''}
const c=mix3(h.rig.w.pel,h.rig.w.che,.5);m.pos=[c[0]+.2,0,c[2]-.3];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.ground=true;IN.yaw=m.yaw=m.look=0;__st.length=0;__bh=0;
let falls=0,on=0,near=[],L0=h.life,dmg=0;const was=[1,1];for(let i=0;i<210;i++){h.gwait=9;if(h.state=='crawl'||h.state=='ok'){setState(h,'down')}if(!${dead}){dmg+=max(0,100-h.life);h.life=100}const M=mix3(h.rig.w.pel,h.rig.w.che,.5);if(i%75==0&&i){m.pos[0]=M[0]+.2;m.pos[2]=M[2]-.3}${way[w]};
 const pre=__st.length;T0+=1/30;logic(1/30);const W=m.rig.w,R=m.rig;for(let k=0;k<2;k++){const F=R.ft[k],d=F.s<0&&!F.air?1:0;if(d&&!was[k]){falls++;const S=k?'R':'L',a=W['an'+S],b=W['ba'+S],P=h.rig.w;let bd=9;for(const [n,A,B] of PARTS)for(let q=0;q<=4;q++)for(let u=0;u<=3;u++){const p=mix3(P[A],P[B],q/4),x=mix3(a,b,u/3);bd=min(bd,hypot(p[0]-x[0],p[2]-x[2]))}if(bd<.4){on++;near.push(+bd.toFixed(2))}}was[k]=d}}
return JSON.stringify({falls,on,st:__st.filter(i=>i==h.id).length,hit:__bh,dmg:round(dmg),near:near.slice(0,14),anim:m.anim&&m.anim.n,hs:h.state})})()`));}
  const say = Object.entries(R).map(([w, r]) => `${w} ${r.st}${r.dmg ? ` (${r.dmg} life)` : ''}`).join(', ');
  ok(Object.entries(R).every(([w, r]) => r.st >= (/^turnonly|^circle/.test(w) ? 1 : 3)), `${NM[mk]}, ten seconds on somebody lying there, steps that count: ${say}`);
  ok(Object.entries(R).every(([w, r]) => !r.on || r.st >= r.on * .55), '  the steps on them count (two feet at once are one)'); ok(['spin', 'tight', 'back', 'run'].every(w => R[w].dmg > 60), '  any way of going over them kills in a few seconds');
  ok(['spin', 'back'].every(w => R[w + ' dead'].st > R[w].st * .4 && R[w + ' dead'].hit > R[w + ' dead'].st * .8), '  a body takes it the same: ' + ['spin', 'back'].map(w => R[w + ' dead'].hit).join(', ') + ' wounds');
  /* the same claw, standing still and at a run; and the dot holds on to whoever has just died */
  const V = JSON.parse(await g.E(`(()=>{const m=G.me,h=hunters()[0],o=[];for(const v of [0,9]){setState(h,'ok');h.limb=[1,1,1,1];h.life=1000;h.rig.rag=null;h.pos=[m.pos[0],m.pos[1],m.pos[2]+1.8];setState(m,'ok');m.ground=true;m.vel=[0,0,v];monHitH(m,h,30,[0,0,1],.5,'claw',add(h.pos,[0,1,0]));o.push(1000-h.life)}h.life=0;setState(h,'ok');killH(h,'claw');o.push(+bodyThere(h),+canStrike(m,h));return JSON.stringify(o)})()`));
  ok(V[1] > V[0] * 1.3 && V[1] < V[0] * 1.5, `  a claw at a run takes ${V[1].toFixed(0)}, standing still ${V[0].toFixed(0)}`); ok(V[2] && V[3], '  the dot holds on to them from the moment they die');
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
