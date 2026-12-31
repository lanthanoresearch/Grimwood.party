// What the Pale One's echoes show and how they fade (87c-echo, 87b-echo-ink; owner message 378), as strips of pictures over time:
// walk (its own steps, then running, then standing), one (one click at will), five (five quick ones), man (somebody walks 15 m off, then stops),
// dark (three clicks with its sight off), crowd (twelve people about).
// Usage: node scripts/build.mjs && node scripts/shots-echoes.mjs [out=.shots-echoes] [only=walk,man] [sea=1: winter] [q=low|med] [w=640 h=360] [calm=1]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, only = arg('only', '').split(',').filter(Boolean), want = n => !only.length || only.includes(n), sea = arg('sea', 0);
const g = await boot({out: arg('out', '.shots-echoes'), role: 'm', w: +arg('w', 640), h: +arg('h', 360), day: false, quality: arg('q', 'low'), seed: 11, pre: `SET.mon=1;SET.max=13;SET.mk='p';SET.wake=0;SET.opt={...seaPick(SET.opt,${sea}),map:1}`});
await g.p.waitForFunction(() => window.__E('MS.pale==2'), null, {timeout: 200000, polling: 500});
await g.E(`(()=>{WX.settle=1;S.calm=${+arg('calm', 0)};const m=window.__m=G.me;for(const o of G.ents)o.ai=null;
 let best=null,bs=1e9;for(let i=0;i<900;i++){const x=(i%30-15)*9,z=(floor(i/30)-15)*9;let c=0;treesNear(x,z,t=>{const d=hypot(t.x-x,t.z-z);if(d<5)c+=3;else if(d<20)c-=.3});const s=c+abs(terrainH(x,z+15)-terrainH(x,z))*2+(structAt(x,z)?50:0)+(terrainH(x,z)<1?20:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 window.__put=(e,x,z,yaw)=>{setState(e,'ok');e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.yaw=e.look=yaw;e.anim=null};
 window.__away=()=>{hunters().forEach((h,i)=>{__put(h,__O[0]-250-i*9,__O[1]-200,0);h.lt=null;h.crouch=false});ECHO.r.length=0;einkClear_();__put(m,__O[0],__O[1],0);IN.yaw=0;IN.pitch=-.12;m.clk=99;m.clkR=0;m.clkT=-9;IN.d={}};
 window.einkClear_=()=>inkClear();
 window.__do=(n,W={},f)=>{for(let i=0;i<n;i++){T0+=1/30;G.rin={};m.clk=99;if(f)f(i);for(const o of G.ents){if(o===m)continue;const q=hunters().indexOf(o);o.own='x'+o.id;G.rin[o.id]={...IDLE,yaw:o.look||0,...(typeof W=='function'?W(q):W[q]||{})}}logic(1/30);if(i%3==2)draw(1/10)}return canvas.toDataURL('image/jpeg',.9)};
 S.fp=0;m.pow=1;__away();return 0})()`);
const save = (n, d) => { writeFileSync(`${g.out}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', n) };
const step = async (name, n, W = '{}', f = 'null') => save(name, await g.E(`__do(${n},${W},${f})`));
await g.E(`__do(45);0`);
if (want('walk')) {
  await g.E(`__away();0`); await step('walk-0', 6); await g.E(`IN.d={fwd:1};0`); await step('walk-1', 24); await step('walk-2', 30); await g.E(`IN.d={fwd:1,run:1};0`); await step('walk-3', 36);
  await g.E(`IN.d={};0`); await step('walk-4', 24); await step('walk-5', 36); await step('walk-6', 60);
}
const press = `i=>{if(i%9==0&&i<__n*9)IN.e.roar=1}`;
for (const [k, n] of [['one', 1], ['five', 5]]) if (want(k)) {
  await g.E(`__away();__do(6);window.__n=${n};0`); await step(k + '-0', 9 * n, '{}', press); await step(k + '-1', 15); await step(k + '-2', 30); await step(k + '-3', 45); await step(k + '-4', 60); await step(k + '-5', 75);
  console.log('clicks in a row', await g.E('__m.clkN'));
}
if (want('man')) {
  await g.E(`__away();__put(hunters()[0],__O[0]-6,__O[1]+14,PI/2);0`); const X = `{0:{mx:1,mz:0,fw:1,yaw:PI/2}}`;
  await step('man-0', 3, X); await step('man-1', 30, X); await step('man-2', 45, X); await step('man-3', 24); await step('man-4', 30); await step('man-5', 45); await step('man-6', 60);
}
if (want('dark')) { await g.E(`__away();__m.pow=0;window.__n=3;__put(hunters()[1],__O[0]+2,__O[1]+6,PI);__do(45);0`); await step('dark-0', 6, '{}', press); for (let i = 1; i < 9; i++) await step('dark-' + i, i < 3 ? 15 : 21, '{}', i < 3 ? press.replace('i%9==0', 'i==3') : 'null'); await g.E(`__m.pow=1;__do(40);0`) }
if (want('crowd')) {
  await g.E(`__away();hunters().forEach((h,i)=>__put(h,__O[0]+sin(i*.52)*(8+i*2),__O[1]+12+cos(i*.52)*(8+i*2),i));0`); const W = `q=>({mx:sin(q+1),mz:cos(q+1),fw:1,run:q%3==0?1:0,yaw:q+1})`;
  await step('crowd-0', 30, W); await step('crowd-1', 30, W); console.log('people', await g.E(`hunters().length`), 'waves', await g.E(`ECHO.r.length`));
}
console.log('jobs that failed', await g.E(`typeof OOPS=='object'?JSON.stringify(OOPS).slice(0,900):''`));
await g.close();
