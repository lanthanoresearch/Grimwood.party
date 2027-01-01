// What the Pale One sees with its sight on (docs/work/monsters.md, 87c-echo), read straight from the canvas, in every
// situation that matters: still, a runner near and far, somebody still right in front (nothing there), creeping, its own click, a fire
// and a house, many noises at once, a noise behind it, a shot, a click at will from the dark (hard-a to e); and the same places with the sight off.
// Usage: node scripts/build.mjs && node scripts/shots-white.mjs [out=.shots-white] [q=low|med|high] [w=900 h=506]
//        [shots=a,b] [sea=1: winter] [dark=0..3] [wx={"r":.8,"s":1}] [moon=0..1] [fp=1] [touch=1: a phone's page] [hud=1: with what lies over it]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const pick = arg('shots', '').split(',').filter(Boolean);
const g = await boot({out: arg('out', '.shots-white'), role: 'm', w: +arg('w', 900), h: +arg('h', 506), day: false, quality: arg('q', 'med'), seed: 11, touch: +arg('touch', 0), pre: `SET.mon=1;SET.mk='${arg('mk', 'p')}';SET.wake=0;SET.opt={...seaPick(SET.opt,${arg('sea', 0)}),map:1};${arg('pre', '')}`});
const t0 = Date.now(), save = (name, d) => { writeFileSync(`${g.out}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', name, ((Date.now() - t0) / 1000 | 0) + 's') };
const want = n => !pick.length || pick.includes(n.replace(/^hard-.$/, 'hard'));
const snap = async (name, n = 2) => { if (want(name) && +arg('hud', 0)) { await g.E(`(()=>{$('hud').hidden=false;for(let i=0;i<${n};i++)tick(1/30);hud(1/30)})()`); await g.p.screenshot({path: `${g.out}/${name}.png`}); console.log('shot', name) } else if (want(name)) save(name, await g.E(`(()=>{for(let i=0;i<${n};i++)tick(1/30);return canvas.toDataURL('image/png')})()`)) };
if (await g.E(`G.ents.some(isPale)`)) await g.p.waitForFunction(() => window.__E('MS.pale==2'), null, {timeout: 200000, polling: 500});
await g.E(`(()=>{WX.settle=1;${arg('dark', '') ? `DARK.force=${arg('dark', '')};` : ''}${arg('wx', '') ? `WXN.force=${arg('wx', '')};` : ''}${arg('moon', '') ? `WX.force=${arg('moon', '')};` : ''}
 const m=window.__m=G.me;for(const o of G.ents)o.ai=null;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=(i%30-15)*9,z=(floor(i/30)-15)*9;let c=0;treesNear(x,z,t=>{const d=hypot(t.x-x,t.z-z);if(d<7)c+=3;else if(d<20)c-=.3});for(let k=3;k<32;k+=3)treesNear(x,z+k,t=>{if(hypot(t.x-x,t.z-z-k)<1.6)c+=1.5});const s=c+abs(terrainH(x,z+15)-terrainH(x,z))*2+(structAt(x,z)?50:0)+(terrainH(x,z)<1?20:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 window.__put=(e,x,z,yaw)=>{setState(e,'ok');e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.yaw=e.look=yaw;e.anim=null;return e};
 window.__at=(i,x,z,yaw=PI)=>__put(hunters()[i],__O[0]+x,__O[1]+z,yaw);
 window.__away=()=>hunters().forEach((h,i)=>{__put(h,__O[0]-200-i*9,__O[1]-200,0);h.lt=null;h.crouch=false});
 /* everybody by their own legs: I(id) */
 window.__go=(n,W={},cam=0)=>{for(let i=0;i<n;i++){T0+=1/30;G.rin={};for(const o of G.ents){if(o===G.me)continue;const q=hunters().indexOf(o);o.own='x'+o.id;G.rin[o.id]={...IDLE,yaw:o.look||0,...(W[q]||{})}}logic(1/30);if(i%3==0)CAMV.see=null}};
 __put(m,best[0],best[1],0);IN.yaw=0;IN.pitch=-.10;S.fp=${arg('fp', '0')};__away();m.pow=1;return 0})()`);
const go = (n, W = '{}') => g.E(`__go(${n},${W});0`), away = () => g.E(`__away();ECHO.r.length=0;0`);
const click = () => g.E(`emit('snd',{n:'pclick',p:[...G.me.pos],v:.9,id:G.me.id});0`), loud = () => g.E(`emit('snd',{n:'pclick',p:[...G.me.pos],v:2,id:G.me.id});0`), hush = () => g.E(`__m.clk=99;0`);
const RUN = `{mz:-1,fw:1,run:1,yaw:PI}`, X = `{mx:1,mz:0,fw:1,run:1,yaw:PI/2}`, CREEP = `{mz:-1,fw:1,crouch:1,yaw:PI}`;
await hush(); await go(40); await g.tick(45);   // (drawn frames: until it is all white nothing is inked)
await g.E(`__at(0,1.5,4);0`); await go(40); await hush(); await snap('still');                                     // 1: dark wood, standing still
await go(4); await click(); await go(12); await snap('still4-click'); await go(16); await snap('still4-wake');     // somebody still at 4 m, its own click over them: nothing there
await loud(); await go(14); await snap('still4-loud', 1); await go(40); await snap('still4-after', 1);                                    // and a click at will: there they are, and gone again
await away(); await g.E(`__at(0,-12,12);0`); await go(24, `{0:${X}}`); await snap('run10', 1);
await away(); await g.E(`__at(0,-14,31);0`); await go(30, `{0:${X}}`); await snap('run30', 1);
await away(); await g.E(`__at(0,-6,8.5);0`); await go(40, `{0:${CREEP}}`); await snap('creep', 1);
await away(); await click(); await go(8); await snap('click-a', 1); await go(12); await snap('click-b', 1); await go(26); await snap('click-c', 1);
await away(); await g.E(`__at(0,-7,9);__at(1,-10,16);__at(2,-13,26);__at(3,12,30);emit('shot',{p:add(hunters()[2].pos,[0,1.4,0]),d:[0,0,-1],sg:1,id:hunters()[2].id});0`);
await go(9, `{0:${X},1:${X},3:${RUN}}`); await g.E(`emit('snd',{n:'scream',p:[...hunters()[1].pos],v:1,id:hunters()[1].id});0`); await go(9, `{0:${X},1:${X},3:${RUN}}`); await snap('many', 1);
await away(); await g.E(`__at(3,-3,-14);emit('snd',{n:'scream',p:[...hunters()[3].pos],v:1,id:hunters()[3].id});0`); await go(8); await snap('behind', 1);
/* a lit fire and a house */
if (want('fire') || want('house')) {
  await away(); await g.E(`(()=>{const c=REGL.find(r=>r.t=='camp'&&campLit(r))||PLIGHTS.find(p=>p.fire);if(!c)return 'no fire';const p=c.t?fireP(c):[c.x,c.y,c.z];__put(__m,p[0]+3,p[2]-11,0);window.__c=p;IN.yaw=atan2(p[0]-__m.pos[0],p[2]-__m.pos[2]);__put(hunters()[0],p[0]+1.8,p[2]+.6,PI);__put(hunters()[1],p[0]-2,p[2]+1,PI);return JSON.stringify(p)})()`).then(console.log);
  await go(60, `{1:{mx:1,fw:1,yaw:PI/2}}`); await snap('fire', 1);
  await g.E(`(()=>{let b=null,bd=1e9;for(const p of PROPS)if(PT[p.k]&&PT[p.k].r>5&&p.k!='lamp'){const d=hypot(p.x,p.z);if(d<bd){bd=d;b=p}}const r=REGL.find(r=>['cabin','farm','house'].includes(r.t));const q=r||b;const h=[q.x,terrainH(q.x,q.z),q.z];__put(__m,h[0]+2,h[2]-15,0);IN.yaw=atan2(h[0]-__m.pos[0],h[2]-__m.pos[2]);__put(hunters()[1],h[0]-4,h[2]-9,0);return q.t||q.k})()`).then(console.log);
  await go(10, `{1:${X}}`); await click(); await go(18, `{1:${X}}`); await snap('house', 1);
}
/* a click at will on its button with the sight off: the white comes for one wave; somebody walks at 14 m, somebody stands still at 6 m */
if (want('hard')) { await away(); await g.E(`__put(__m,__O[0],__O[1],0);IN.yaw=0;__m.pow=0;__at(0,-9,14);__at(1,2,6);0`); await go(40); await g.tick(24); await g.E(`G.rin={};IN.e.roar=1;0`); for (const n of 'abcde') { await g.E(`for(let i=0;i<${{a: 4, b: 10, c: 14, d: 16, e: 30}[n]};i++){__go(1,{0:{mx:1,fw:1,yaw:PI/2}});draw(1/30)}0`); await snap('hard-' + n, 1); console.log(await g.E(`JSON.stringify({white:+ECHO.k.toFixed(2),rests:callWait(G.me),dim:!!(TB.roar&&TB.roar.classList.contains('off'))})`)) } }
if (want('off')) { await away(); await g.E(`__put(__m,__O[0],__O[1],0);IN.yaw=0;__m.pow=0;__at(0,1.5,8);0`); await go(30); await g.tick(24); await snap('off', 2) }
console.log('jobs that failed', await g.E(`typeof OOPS=='object'?JSON.stringify(OOPS).slice(0,900):''`), 'white', await g.E('ECHO.k'));
await g.close();
