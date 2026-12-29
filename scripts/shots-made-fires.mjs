// Pictures of fires people make themselves (src/js/54d-made-fires.js): being made, burning, embers, black spot, from near and far,
// the kit on the belt and on a table. Usage: node scripts/shots-made-fires.mjs [out] [low|med|high] [only these, comma separated]
import {boot} from './lib-gp.mjs';
const [, , out = '.shots-fires', quality = 'med', only = ''] = process.argv, want = n => !only || only.split(',').includes(n);
const T = await boot({out, quality, w: 800, h: 500, day: false, seed: 11, pre: 'SET.max=1;SET.mon=1'}), {E, tick, camAt, shot} = T;
await E(`{const o=G.me;for(const e of G.ents)if(e!==o){e.ai=null;e.pos=[180,terrainH(180,-160),-160]}let B=null;for(let i=0;i<4000&&!B;i++){const a=i*2.4,r=40+i*.1,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null||structNear(x,z,16)||lootSlope(x,z)>.12)continue;let k=1;for(let j=0;j<27;j++){const q=[x+sin(j)*(j%4)*.6,0,z+cos(j)*(j%4)*.6];q[1]=terrainH(q[0],q[2]);const c=[...q];collide(c,.5);if(hypot(c[0]-q[0],c[2]-q[2])>.01||abs(surf(q[0],q[2],q[1]+.6)-q[1])>.03)k=0}if(k)B=[x,terrainH(x,z),z]}
 window.B0=B;o.pos=[...B];o.vel=[0,0,0];o.look=o.yaw=IN.yaw=0;IN.pitch=-.35;o.lt=null;o.wt={id:G.nid++,k:'stick',vr:3};o.tool={id:G.nid++,k:'fkit',o:1};o.pk.fkit=3;refreshHold(o)}0`);
const use = async n => { for (let i = 0; i < n; i++) await E(`IN.d.act=1;IN.an=1;__aim();T0+=1/30;logic(1/30);0`) };
const up = () => E(`IN.d.act=0;0`), me = `add(G.me.pos,[0,.7,0])`, fire = `add(mfAll()[0].p,[0,.4,0])`;
await E('WXN.force={r:0,w:.42,f:0,s:0,calm:0,shut:0,wet:0,hush:0,fl:0};0'); await T.logic(20); await E(`document.head.append(Object.assign(document.createElement('style'),{textContent:'body>*:not(canvas){visibility:hidden!important}'}));0`);
if (want('belt')) { await camAt('add(G.me.pos,[0,1,0])', 1.9, 1.5, .5); await E('window.DAY=1'); await tick(3); await shot('belt'); await E('window.DAY=0') }
await use(40); console.log(await E(`JSON.stringify([G.me.use,interact(G.me)&&interact(G.me).a,mfNo(G.me,mfSpot(G.me))])`));
if (want('make')) { for (const [n, y] of [['make-front', 0.2], ['make-side', 1.7]]) { await camAt(me, y, 2.7, .6, -.3); await E('window.DAY=1'); await tick(2); await shot(n); await E('window.DAY=0') } }
await use(35);
if (want('sparks')) { await camAt(me, 1.2, 2.6, .6, -.25); await E('IN.d.act=1'); await tick(8); await shot('make-sparks'); await E('CAMV.force=null'); await tick(6); await shot('make-own-camera') }
await use(26); if (want('sparks')) { await camAt(me, 1.2, 2.6, .6, -.25); await tick(4); await shot('make-flame') }
for (let i = 0; i < 90 && !+await E('mfAll().length'); i++) await use(2);
await up(); await T.logic(150);
if (want('burn')) { await camAt(fire, .9, 3.4, .6, -.2); await tick(12); await shot('burn'); await camAt(fire, .9, 1.7, .6, -.35); await tick(3); await shot('burn-close'); await E('CAMV.force=null;S.fp=true'); await tick(4); await shot('burn-first-person'); await E('S.fp=false') }
if (want('big')) { await E(`{const f=mfAll()[0];f.n=5;f.end=G.t+460;f.out=f.end+90}0`); await T.logic(60); await camAt(fire, .9, 3.4, .6, -.2); await tick(12); await shot('burn-big') }
if (want('far')) { for (const d of [25, 60]) { const y = +await E(`(()=>{const f=add(mfAll()[0].p,[0,1,0]);for(let i=0;i<90;i++){const y=i*.7,p=[f[0]+sin(y)*${d},0,f[2]+cos(y)*${d}];p[1]=max(terrainH(p[0],p[2])+1.7,f[1]+${d}*.12+.2);if(los(p,f))return y}return .9})()`); await camAt(`add(mfAll()[0].p,[0,1.2,0])`, y, d, .5, -.12); await tick(6); await shot('far-' + d) } await camAt(`add(mfAll()[0].p,[0,1.2,0])`, .3, 170, .5, -.2); await tick(6); await shot('far-170') }
if (want('embers')) { await E(`{const f=mfAll()[0];f.end=G.t-5;f.out=G.t+85}0`); await T.logic(60); await camAt(fire, .9, 2.4, .6, -.4); await tick(12); await shot('embers') }
if (want('dead')) { await E(`{const f=mfAll()[0];f.end=G.t-100;f.out=G.t-5}window.DAY=1;0`); await tick(4); await camAt(fire, .9, 2.2, .6, -.5); await tick(4); await shot('dead'); await E('window.DAY=0') }
if (want('kit')) { await E(`{const o=G.me,a=.6;G.items.push({id:G.nid++,k:'fkit',p:[B0[0]-1.2,B0[1]+.05,B0[2]],yaw:.7});window.K0=[B0[0]-1.2,B0[1]+.05,B0[2]]}window.DAY=1;0`); await camAt('K0', .9, .55, .5, -.8); await tick(4); await shot('kit') }
if (want('body')) {
  await E(`{const P=[];for(let i=0;i<6000&&!P.length;i++){const a=i*2.4,r=40+i*.1,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null||structNear(x,z,16)||lootSlope(x,z)>.12)continue;let k=1;for(let u=-1;u<2;u++)for(let w=-1;w<2;w++)for(const o of tile(floor(x/TL)+u,floor(z/TL)+w).o)if(UG_H[o[0]]&&hypot(o[1]-x,o[3]-z)<3.4&&o[4]>.35)k=0;const c=[x,terrainH(x,z),z],d=[...c];collide(d,2);if(hypot(c[0]-d[0],c[2]-d[2])>.01)k=0;if(k)P.push(c)}if(P[0])B0=P[0]}0`);
  await E(`{mfAll().length=0;const p=[B0[0],B0[1],B0[2]+1.6],f=mfLight(p,1);f.t0=G.t-60;G.me.tool=null;refreshHold(G.me);G.me.pos=[...p]}0`); for (let i = 0; i < 36; i++) await E('G.me.pos=[...mfAll()[0].p];G.me.vel=[0,0,0];T0+=1/30;logic(1/30);0');
  await camAt(me, .9, 3, .6, -.15); await tick(5); await shot('on-fire'); await E('CAMV.force=null;S.fp=true;G.me.brn=4'); await tick(5); await shot('on-fire-first-person'); await E('S.fp=false');
  await E('G.me.pos=[B0[0],B0[1],B0[2]-1.2];G.me.brn=3;0'); await camAt(me, .9, 2.6, .6, -.15); await tick(6); await shot('on-fire-stepped-out'); await E('G.me.pos=[...B0];IN.st=2;G.me.brn=5'); await T.logic(30); await camAt('add(G.me.pos,[0,.2,0])', .9, 2.6, .6, -.4); await E('G.me.brn=3'); await tick(3); await shot('on-fire-rolling');
  await E('IN.st=0;G.me.brn=0;G.me.chr=.55;window.DAY=1;0'); await T.logic(60); await camAt('add(G.me.pos,[0,1,0])', .5, 2.3, .6, -.1); await tick(3); await shot('scorched'); await E('G.me.chr=1;0'); await tick(1); await shot('scorched-all');
  await E(`window.DAY=0;{const m=monsters()[0],p=mfAll()[0].p;m.pos=[...p];m.brn=3;G.me.pos=[p[0]+9,terrainH(p[0]+9,p[2]),p[2]]}0`); await T.logic(6); await camAt('add(mfAll()[0].p,[0,1.4,0])', .9, 6, .6, -.1); await E('monsters()[0].pos=[...mfAll()[0].p];0'); await tick(3); await shot('monster-on-fire');
}
await T.close();
