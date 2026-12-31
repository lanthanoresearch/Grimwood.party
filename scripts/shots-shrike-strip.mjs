// The Shrike in the real night, played with the game's own keys and seen from beside it: strips of pictures of taking off, flying, turning,
// the fall on somebody, the miss, the snatch and the drop, landing, sitting on a tree, being struck down and dying (docs/work/shrike.md).
// Usage: node scripts/shots-shrike-strip.mjs [out=dir] [only=off,fly,fall,miss,snatch,land,perch,own,hit,die,foot] [day=1] [q=low] [w=420 h=360] [seed=5]   (after node scripts/build.mjs)
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, W = +arg('w', 420), H = +arg('h', 360);
const want = arg('only', 'off,fly,fall,miss,snatch,land,perch,own,hit,die,foot').split(',');
const g = await boot({out: arg('out', '.shots-shrike-strip'), role: 'm', w: W, h: H, day: !!+arg('day', 1), quality: arg('q', 'low'), seed: +arg('seed', 5), pre: `SET.mk='f';SET.max=3;SET.mon=1;SET.wake=0;SET.opt={...SET.opt,dark:0,wx:1};S.fp=0`}), E = g.E;
await E(`shrikeBuild();0`); await g.p.waitForFunction(() => window.__E('MS.shr==2||!shrP'), null, {timeout: 200000, polling: 300});
await E(`(()=>{const m=globalThis.__m=G.me;for(const e of G.ents)if(e!==m)e.ai=null;coach.on=0;$('tip').hidden=true;document.body.classList.add('noui');
 /* an open place */
 let b=null,bs=-1;for(let i=0;i<4000;i++){const a=i*2.4,r=8+i*.05,x=sin(a)*r,z=cos(a)*r,p=[x,terrainH(x,z),z];if(rimDist(x,z)>-60||deepAt(p)||coverOver(p)||structNear(x,z,16))continue;let d=16;treesNear(x,z,t=>{d=min(d,hypot(t.x-x,t.z-z))});if(d>bs){bs=d;b=p}if(d>=14)break}globalThis.__q=b;
 globalThis.__v=hunters()[0];hunters().forEach((h,i)=>{if(i){h.pos=[b[0]+200,0,b[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2])}});
 /* it at height y, somebody d in front of it */
 globalThis.__put=(y,d,s={})=>{const m=__m,v=__v;for(const h of [m,v]){h.anim=null;h.stun=0;h.stag=0;h.cd=0;h.vel=[0,0,0];h.bl=0}m.life=m.maxLife;m.state='ok';v.life=v.maxLife=100;v.kst=null;v.fell=0;setState(v,'ok');m.vic=null;m.pain=0;IN.yaw=0;IN.pitch=-.1;IN.d={};IN.e={};
  m.pos=[__q[0],terrainH(__q[0],__q[2])+y,__q[2]];m.yaw=m.look=0;m.ground=!y;m.fT=m.pos[1];m.fallY=m.pos[1];shrikeSet(m,{air:y?1:0,dive:0,stun:0,hit:0,perch:0,ld:0});wingOf(m).k=y?1:0;v.pos=[__q[0]+(s.x||0),0,__q[2]+d];v.pos[1]=terrainH(v.pos[0],v.pos[2]);v.yaw=v.look=s.back?0:PI;G.t+=2};
 globalThis.__cam=(x,y,z,ty,f,c)=>{globalThis.__cf=()=>{const o=c=='v'?__v.pos:c=='q'?__q:c=='mid'?mix3(__v.pos,__m.pos,.5):__m.pos,t=add(o,[0,ty,0]);let p=add(o,[x,y,z]);p[1]=max(p[1],terrainH(p[0],p[2])+.4);CAMV.force=[p,norm(sub(t,p)),f,6];__m.blood=0;__m.pain=0}};
 globalThis.__c=[];globalThis.__cap=(n,l)=>{for(let i=0;i<n-1;i++){__aim();T0+=1/30;logic(1/30)}__cf();__aim();tick(1/30);const C=gl.canvas,o=document.createElement('canvas');o.width=${W};o.height=${H};const x=o.getContext('2d');x.drawImage(C,0,0,o.width,o.height);x.font='bold 13px sans-serif';const w=wingOf(__m),s=(l||'')+' '+(__m.pos[1]-terrainH(__m.pos[0],__m.pos[2])).toFixed(1)+' m '+__m.state+(w.dive?' dive':'')+(w.stun?' stun':'')+(w.hit?' hit':'')+(w.perch?' perch'+w.perch:'')+(__m.anim?' '+__m.anim.n+' '+__m.anim.t.toFixed(2):'')+' | '+__v.state+' '+round(__v.life);x.fillStyle='#000a';x.fillRect(0,0,x.measureText(s).width+10,20);x.fillStyle='#fff';x.fillText(s,5,14);__c.push(o)};
 globalThis.__sheet=k=>{const o=document.createElement('canvas'),n=__c.length;o.width=k*${W};o.height=ceil(n/k)*${H};const x=o.getContext('2d');__c.forEach((c,i)=>x.drawImage(c,i%k*${W},floor(i/k)*${H}));__c=[];return o.toDataURL('image/jpeg',.9)};0})()`);
/* s: [ticks, what is held, what is pressed once] before each picture */
const strip = async (name, put, cam, steps, cols = 4) => { if (!want.includes(name)) return; await E(`${put};${cam};__cf();0`); for (const [n, d, e, js] of steps) await E(`Object.assign(IN.d,${d || '{}'});Object.assign(IN.e,${e || '{}'});${js || ''};__cap(${n});0`); writeFileSync(`${g.out}/${name}.jpg`, Buffer.from((await E(`__sheet(${cols})`)).split(',')[1], 'base64')); console.log('shot', name) };
const rep = (n, ...s) => Array.from({length: n}, () => s);
await strip('off', `__put(0,40)`, `__cam(7,2,4,2,.42)`, [[6], [2, '', '{q:1}'], ...rep(8, 3), ...rep(2, 6, '{jump:1}')]);
await strip('fly', `__put(4,60)`, `__cam(7.5,1.5,4,1,.42)`, [[12, '{jump:0}'], ...rep(5, 6, '{fwd:1,run:1}'), [6, '', '', `IN.yaw=1.6`], ...rep(2, 6), [4, '{fwd:0,run:0}'], ...rep(2, 5)]);
await strip('fall', `__put(14,6)`, `__cam(6,1.8,5,1.3,.55,'v')`, [[2, '', '', `IN.pitch=-1.05`], [8, '', '{atk:1}'], [8], [4], ...rep(6, 2), ...rep(2, 8), ...rep(2, 14)]);
await strip('miss', `__put(12,14)`, `__cam(6,2,5,1,.5)`, [[2, '', '', `IN.pitch=-1.2`], [12, '', '{atk:1}'], ...rep(6, 5), ...rep(4, 10)]);
await strip('snatch', `__put(3,5)`, `__cam(7,1.6,4,1,.5)`, [[8, '', '', `IN.pitch=-.4`], [4, '', '{grab:1}'], ...rep(6, 3), ...rep(3, 14, '{jump:1}'), [4, '{jump:0}', '{grab:1}'], ...rep(3, 5), [12]]);
await strip('land', `__put(4,40)`, `__cam(6.5,1.8,5,1.5,.42)`, [[10], [6, '', '{q:1}'], ...rep(8, 4), ...rep(2, 7)]);
await strip('perch', `(()=>{let b=null;treesNear(__q[0],__q[2],t=>{if(!b&&crowned(t)&&t.H>8)b=t});for(let r=10;!b&&r<80;r+=6)for(let a=0;a<6.2&&!b;a+=.5)treesNear(__q[0]+sin(a)*r,__q[2]+cos(a)*r,t=>{if(!b&&crowned(t)&&t.H>8)b=t});__put(5,60);__m.pos=[b.x,b.y+b.H+1.5,b.z]})()`, `__cam(5.5,1.6,4,.8,.42)`, [[6], [10, '', '{q:1}'], ...rep(4, 10), [8, '{jump:1}'], [6]]);
await strip('foot', `__put(0,3.2)`, `__cam(6,1.8,4,1,.42)`, [[6], [6, '', '{atk:1}'], ...rep(4, 3), [6, '', '{atk:1}'], ...rep(5, 4)]);
await strip('own', `__put(12,12);S.fp=1`, `globalThis.__cf=()=>{CAMV.force=null}`, [[12], ...[-.4, -.8, -1.2].map(p => [8, '', '', `IN.pitch=${p}`]), [10, '{fwd:1,run:1}', '', `IN.pitch=-.1`], [5], [8, '', '', `IN.pitch=-.7`], [8, '{fwd:0,run:0}', '', `__put(14,6);IN.pitch=-1.1`], [8, '', '{atk:1}'], [8], [5], [4], [10], [16], [8, '', '', `S.fp=0`]]);
await strip('hit', `__put(7,40)`, `__cam(6.5,1.5,5,1,.46)`, [[10], [2, '', '', `hurtMon(__m,60,__v,'rifle')`], ...rep(6, 3), ...rep(3, 12), [16]]);
await strip('die', `__put(8,40)`, `__cam(6.5,1.5,5,1,.46)`, [[10], [2, '', '', `hurtMon(__m,9999,__v,'rifle')`], ...rep(6, 4), ...rep(4, 14)]);
await g.close();
