// The Skinwalker (docs/work/skinwalker-body.md), true form, person and the change between them, on an empty floor with the light
// of the game's own times: day, dusk, moon, torch (a flame a few metres off), studio. Each sheet is one picture of several cells.
// Usage: node scripts/build.mjs && node scripts/shots-skin.mjs [out=.shots-skin] [q=low|med|high] [only=sides,face,walk,...] [cw=640 ch=480]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const Q0 = arg('q', 'high'), CW = +arg('cw', 640), CH = +arg('ch', 480);
export const start = () => boot({out: arg('out', '.shots-skin'), role: 'h', w: 320, h: 200, day: false, quality: Q0, seed: 11, pre: `SET.mon=1;SET.wake=0`});
export async function run(g, only) {
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
await g.E(`skinBuild();0`); await g.p.waitForFunction(() => window.__E('MS.skin==2||!skinP'), null, {timeout: 400000, polling: 300}); say('built', await g.E(`JSON.stringify([SKN.body,SKN.bodyF,SKN.head,SKN.headF,SKN.claws,SKN.mouth,SKN.hair].map(m=>m&&m.n/3))`));
if (!only.length || only.includes('size')) { await g.E(`paleBuild();0`); await g.p.waitForFunction(() => window.__E('MS.pale==2'), null, {timeout: 400000, polling: 300}) }
await g.E(`(()=>{
 const LT={
  studio:{sun:[.4,.7,.6],sc:[0,0,0],am:[.15,.16,.185],ad:[.085,.085,.09],bg:'#3b3e44',L:[[[-3.2,4.4,4.4],20,[30,28,25]],[[3.6,3.4,3.4],20,[9,10,12]],[[2.6,4.4,-3.6],18,[13,15,19]]],ex:.95},
  day:{sun:[.45,.75,.5],sc:[1.9,1.75,1.5],am:[.42,.47,.55],ad:[.16,.15,.12],bg:'#7d8791',L:[],ex:1.3},
  moon:{sun:[-.5,.75,.25],sc:[.115,.135,.17],am:[.020,.024,.034],ad:[.006,.007,.009],bg:'#0a0d12',L:[],ex:3.2},
  back:{sun:[-.35,.45,-.8],sc:[.16,.19,.24],am:[.014,.017,.024],ad:[.004,.005,.006],bg:'#10151c',L:[],ex:3.2},
  torch:{sun:[0,1,0],sc:[0,0,0],am:[.007,.008,.012],ad:[.003,.003,.004],bg:'#040506',L:[[[1.1,1.9,3.0],15,[15,7.2,2.6]]],ex:1.7}};
 window.__LT=LT;window.__i=null;
 /* ents drawn from cam to at, half: tan of half the height of view */
 window.__pic=(ents,lt,cam,at,half,W,H)=>{const l=LT[lt],asp=W/H,VP=M4.mul(M4.persp(half*asp,half,.05,80),M4.look(cam,at,[0,1,0]));const LU=portLight(cam,VP,1,0);
  const LP=new Float32Array(32),LC=new Float32Array(24),LD=new Float32Array(32).fill(-2);(l.rel?[[cam,l.rel,l.c]]:l.L).forEach(([p,r,c],i)=>{LP.set([p[0]+ents[0].pos[0],p[1],p[2]+ents[0].pos[2],r],i*4);LC.set(c,i*3)});
  Object.assign(LU,{uSunD:norm(l.sun),uSunC:l.sc,uSunS:1,uAmU:l.am,uAmD:l.ad,uNL:l.L.length,uLP:LP,uLC:LC,uLD:LD});
  const F=portTarget(W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,F.ms||F.read);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  const hd=CAMV.hide;CAMV.hide=null;KITQ.now=1;try{drawChars(PR.ch,VP,null,LU,cam,ents)}finally{CAMV.hide=hd;KITQ.now=0}
  const c=portOut(F,W,H,{ex:l.ex}),o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d');const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,l.bg);gr.addColorStop(1,'#0008');x.fillStyle=l.bg;x.fillRect(0,0,W,H);
  /* the floor's line and what lies in shade under it */const Pj=p=>{const w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return[((VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12])/w+1)/2*W,(1-(VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13])/w)/2*H,w]};
  for(const e of ents){const a=Pj(e.pos);if(a[2]<.1)continue;const r=(e.mon&&!(e.fm>.6)?1.5:.5)*H/half/2/a[2];x.save();x.translate(a[0],a[1]);x.scale(1,.28);const s=x.createRadialGradient(0,0,0,0,0,r);s.addColorStop(0,'rgba(0,0,0,.55)');s.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=s;x.fillRect(-r,-r,2*r,2*r);x.restore()}
  x.drawImage(c,0,0);return o};
 window.__sheet=(cells,cols,W,H)=>{const o=document.createElement('canvas'),n=cells.length;o.width=cols*W;o.height=ceil(n/cols)*H;const x=o.getContext('2d');cells.forEach(([c,t],i)=>{const X=i%cols*W,Y=floor(i/cols)*H;x.drawImage(c,X,Y);if(t){x.font='bold 15px sans-serif';x.fillStyle='#0009';x.fillRect(X,Y,x.measureText(t).width+12,22);x.fillStyle='#fff';x.fillText(t,X+6,Y+16)}});return o.toDataURL('image/jpeg',.93)};
 /* a skinwalker, its person, others */
 window.__dis=Object.assign({},AP0,{sx:0,sk:1,hair:2,hc:1,top:1,c1:3,c2:2,h:1,b:0,beard:0,hat:0,f:0,gl:0,oc:0,ol:0,o:0});
 window.__sk=o=>{const m=mkMonster({id:77,mtype:2,seed:o&&o.seed||3,...o});m.pos=[0,0,0];m.vel=[0,0,0];m.dis=o&&o.dis||__dis;return m};
 window.__mv=(m,n,o={},dt=1/30)=>{Object.assign(m,o);for(let i=0;i<n;i++){m.pos=[m.pos[0]+m.vel[0]*dt,m.pos[1],m.pos[2]+m.vel[2]*dt];m.pos=add([m.pos[0],0,m.pos[2]],[0,o.y||0,0]);if(m.anim){m.anim.t+=dt;if(m.anim.t>m.anim.len)m.anim=null}m.rig.update(m,dt,()=>0)}m.pos=[...m.pos];return m};
 return 0})()`);
const save = (name, d) => { writeFileSync(`${g.out}/${name}.jpg`, Buffer.from(d.split(',')[1], 'base64')); say('shot', name) };
const want = n => !only.length || only.includes(n);
/* cells: [setup js giving [ents, light, cam, at, half], label] */
const sheet = async (name, cols, cells, w = CW, h = CH) => { if (!want(name)) return; await g.E(`window.__c=[];0`); for (const [js, t] of cells) await g.E(`(()=>{const R=${js};__c.push([__pic(...R,${w},${h}),${JSON.stringify(t || '')}]);return 0})()`); save(name, await g.E(`__sheet(__c,${cols},${w},${h})`)) };
const ang = (a, d, y, ty = 1.15, half = .42) => `[${(Math.sin(a) * d).toFixed(3)},${y},${(Math.cos(a) * d).toFixed(3)}],[0,${ty},0],${half}`;
const idle = `window.__i||(window.__i=__mv(__sk(),60))`;
await sheet('sides', 3, [[0, 'front'], [.7, 'front left'], [1.57, 'left'], [-1.57, 'right'], [2.4, 'back left'], [3.14, 'back']].map(([a, t]) => [`[[${idle}],'studio',${ang(a, 6.2, 1.9)}]`, t]));
await sheet('hero', 1, [[`[[${idle}],'studio',${ang(.62, 5.2, 1.35, 1.2, .36)}]`, '']], 1500, 1050);
await sheet('light', 2, ['day', 'moon', 'back', 'torch'].map(l => [`[[${idle}],'${l}',${ang(.55, 5.4, 1.5, 1.15, .38)}]`, l]), 760, 560);
await sheet('face', 2, [[.0, 'front', 'studio'], [.75, 'side', 'studio'], [1.57, 'left', 'studio'], [.4, 'torch', 'torch']].map(([a, t, l]) => [`(()=>{const m=${idle},h=m.rig.w.hea,c=add(h,[${Math.sin(a) * 1.9},.25,${Math.cos(a) * 1.9}]);return[[m],'${l}',c,add(h,[0,-.12,${Math.cos(a) * .2}]),.26]})()`, t]), 760, 620);
await sheet('side-open', 1, [[`(()=>{const m=${idle},h=m.rig.w.che,c=add(h,[2.6,.1,1.0]);return[[m],'studio',c,add(h,[0,-.15,.1]),.30]})()`, 'the open side']], 1200, 900);
await sheet('hand', 1, [[`(()=>{const m=${idle},h=m.rig.w.haL,c=add(h,[1.1,.75,1.3]);return[[m],'studio',c,add(h,[0,.05,.1]),.30]})()`, 'hand']], 1000, 800);
/* moving */
const run = (v, n0, k, light = 'studio') => Array.from({length: k}, (_, i) => [`(()=>{if(${i}==0){window.__w=__mv(__sk(),${n0},{vel:[0,0,${v}]})}else __mv(__w,${v > 4 ? 3 : 6},{vel:[0,0,${v}]});const p=__w.pos;return[[__w],'${light}',add(p,[6.4,1.5,1.4]),add(p,[0,1.1,0]),.36]})()`, `${v} m/s`]);
await sheet('walk', 4, run(1.4, 60, 8), 520, 400);
await sheet('run', 4, run(7.8, 60, 8), 520, 400);
/* standing up, blows, grabs: [name, anim, times] */
const act = (n, len, ts, x = '') => ts.map(t => [`(()=>{const m=__mv(__sk(),50);m.anim={n:'${n}',t:0,len:${len},hits:[],arm:0,dir:1,v:0,side:1${x}};for(let i=0;i<${Math.round(t * 60)};i++){m.anim=m.anim||{n:'${n}',t:${t},len:9};__mv(m,1,{},1/60)}return[[m],'studio',${ang(.8, 7.4, 1.8, 1.7, .42)}]})()`, `${n} ${t}`]);
await sheet('blows', 4, [...act('claw', .9, [.15, .3, .4, .55]), ...act('smash', 1.1, [.2, .45, .6, .8], ',rel:.35'), ...act('grab', .85, [.2, .35, .5, .7]), ...act('bash', .8, [.15, .3, .4, .6])], 460, 460);
await sheet('states', 4, [
  [`(()=>{const m=__mv(__sk(),50);m.crouch=true;__mv(m,40);return[[m],'studio',${ang(.8, 7, 1.8, 1.1, .4)}]})()`, 'creeping'],
  [`(()=>{const m=__mv(__sk(),50);m.roarT=2;__mv(m,40);return[[m],'studio',${ang(.8, 8, 1.8, 1.8, .42)}]})()`, 'standing up'],
  [`(()=>{const m=__mv(__sk(),50);m.ground=false;m.vel=[0,4,6];m.pos[1]=1;for(let i=0;i<16;i++){m.pos=add(m.pos,mul(m.vel,1/30));m.vel[1]-=.3;m.rig.update(m,1/30,()=>0)}const p=m.pos;return[[m],'studio',add(p,[6.6,1.4,2.4]),add(p,[0,1,0]),.42]})()`, 'leaping'],
  [`(()=>{const m=__mv(__sk(),50);m.life=0;m.state='dead';m.deadDir=1;__mv(m,110);return[[m],'studio',${ang(.8, 7, 2.6, .5, .36)}]})()`, 'dead'],
  [`(()=>{const m=__mv(__sk(),50);m.yaw=0;for(let i=0;i<14;i++){m.yaw+=.09;__mv(m,1)}return[[m],'studio',${ang(.4, 7, 1.8, 1.1, .4)}]})()`, 'turning'],
  [`(()=>{const m=__mv(__sk(),50);m.state='down';m.deadDir=-1;__mv(m,70);return[[m],'studio',${ang(.8, 7, 2.6, .5, .36)}]})()`, 'down'],
  [`(()=>{const m=__mv(__sk(),50);m.state='down';m.deadDir=-1;__mv(m,70);m.state='ok';__mv(m,14);return[[m],'studio',${ang(.8, 7, 2.2, .8, .4)}]})()`, 'getting up'],
  [`(()=>{const m=__mv(__sk(),50);m.stag=1;m.hitT=G.t;__mv(m,8);return[[m],'studio',${ang(.8, 7, 1.8, 1.1, .4)}]})()`, 'hit']], 520, 440);
await sheet('size', 1, [`day`, 'back'].map(l => [`(()=>{const b=__mv(mkMonster({id:5}),50,{pos:[-3.1,0,0]}),p=__mv(mkMonster({id:6,mtype:1}),50,{pos:[3.0,0,0]}),s=__mv(__sk(),50),h=mkHunter0({id:9,ap:AP0,name:''});h.pos=[4.6,0,0];h.vel=[0,0,0];for(let i=0;i<30;i++)h.rig.update(h,1/30,()=>0);b.yaw=p.yaw=s.yaw=.6;for(const e of[b,p,s])__mv(e,30);return[[b,p,s,h],'${l}',[.6,1.7,11.5],[.6,1.3,0],.27]})()`, l]), 1500, 620);
/* as a person: next to a real one, from further and further */
const pers = (d, l = 'day', o = '') => `(()=>{const m=__sk({fm:1,form:1${o}});m.wrD=${d};__mv(m,60);const h=mkHunter0({id:9,ap:{...__dis,sk:2,hair:4},name:''});h.pos=[.95,0,0];h.vel=[0,0,0];h.yaw=h.look=0;for(let i=0;i<60;i++)h.rig.update(h,1/30,()=>0);h.show=1;m.show=1;return[[m,h],'${l}',[.45,1.6,${d}],[.45,.98,0],${(1.25 / d).toFixed(4)}]})()`;
await sheet('person', 6, [40, 25, 15, 8, 4, 2.4].map(d => [pers(d), d + ' m (real one on the right)']), 420, 760);
await sheet('person-torch', 3, [8, 4, 2.4].map(d => [pers(d, 'torch'), d + ' m']), 620, 900);
await sheet('person-face', 3, [['studio', .0], ['studio', .7], ['torch', .3], ['moon', .3], ['torch', 1.2], ['studio', 1.57]].map(([l, a]) => [`(()=>{const m=__sk({fm:1,form:1});m.wrD=3;__mv(m,60);m.show=1;const h=add(m.rig.w.hea,[0,.08,.05]),a=${a};return[[m],'${l}',add(h,[sin(a)*1.5,.05,cos(a)*1.5]),add(h,[0,-.03,0]),.15]})()`, l]), 620, 620);
/* the person by itself, from all sides */
const body = (a, l, o = '') => `(()=>{const m=window.__p||(window.__p=__mv(__sk({fm:1,form:1}),60));m.wrD=5;m.show=1;return[[m],'${l}',${ang(a, 4.6, 1.35, .90, .235)}]})()`;
await sheet('man', 5, [[0, 'front'], [.75, 'half left'], [1.57, 'side'], [2.5, 'half back'], [3.14, 'back']].map(([a, t]) => [body(a, 'studio'), t]), 400, 860);
await sheet('man-light', 4, [[.3, 'torch'], [2.8, 'torch'], [.3, 'moon'], [.5, 'back']].map(([a, l]) => [body(a, l), l]), 440, 860);
/* it walks: a stride, seen from the side */
await sheet('man-walk', 6, Array.from({length: 6}, (_, i) => [`(()=>{if(${i}==0)window.__w=__mv(__sk({fm:1,form:1,wrD:5}),70,{vel:[0,0,1.4]});else __mv(__w,5,{vel:[0,0,1.4]});__w.show=1;const p=__w.pos;return[[__w],'studio',add(p,[4.6,1.3,1.4]),add(p,[0,.92,0]),.24]})()`, '']), 380, 640);
/* the change as a strip: twelve moments there, twelve back, played through as the game does it */
const FS = [0, .1, .2, .3, .4, .5, .6, .7, .8, .88, .94, 1];
const chg = (fs, l, a, d, half) => fs.map((f, i) => [`(()=>{const F=${f};if(${i}==0)window.__h=__mv(__sk({fm:${fs[0]},form:${1 - fs[0]}}),50);const m=__h,a=m.fm,n=6;m.wrD=${d};for(let k=1;k<=n;k++){m.fm=lerp(a,F,k/n);__mv(m,1,{},1/24)}return[[m],'${l}',${ang(a, d + .8, 1.7, 1.25, half)}]})()`, 'fm ' + f]);
await sheet('change', 6, chg(FS, 'studio', .75, 7.2, .24), 480, 480);
await sheet('change-back', 6, chg([...FS].reverse(), 'studio', .75, 7.2, .24), 480, 480);
await sheet('change-side', 6, chg(FS, 'studio', 1.57, 7.2, .25), 480, 480);
await sheet('change-torch', 6, chg(FS, 'torch', .5, 7.2, .24), 480, 480);
await sheet('change-torch-back', 6, chg([...FS].reverse(), 'torch', .5, 7.2, .24), 480, 480);
await sheet('change-moon', 6, chg(FS, 'moon', .6, 15, .115), 300, 300);
await sheet('change-moon-back', 6, chg([...FS].reverse(), 'moon', .6, 15, .115), 300, 300);
/* the end of it, close by: where the one mesh gives way to the other */
await sheet('change-end', 5, chg([.80, .86, .90, .93, .95, .97, .99, 1], 'studio', .3, 3.4, .30), 560, 640);
/* in the real wood at night: by moonlight, by a torch, up a tree, with somebody in its hands, through the heat goggles, as a person far and near, and how long a frame takes */
if (!only.length || only.some(n => n.startsWith('wood') || n == 'time')) {
  const shot = async (name, n = 2) => { if (!only.some(n => name.startsWith(n)) && only.length) return; const d = await g.E(`(()=>{for(let i=0;i<${n - 1};i++)tick(1/30);tick(1/30);return canvas.toDataURL('image/jpeg',.92)})()`); save(name, d) };
  await g.p.setViewportSize({width: 1200, height: 675});
  await g.E(`(()=>{const m=window.__m=G.ents.find(e=>e.mon);for(const o of G.ents)o.ai=null;m.mtype=2;m.fm=0;m.form=0;m.dis={...__dis};m.rig=rigFor(m);m.life=m.lifeMax=850;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=(i%30-15)*9,z=(floor(i/30)-15)*9;let c=0;treesNear(x,z,t=>{const d=hypot(t.x-x,t.z-z);if(d<4)c+=3;else if(d<20)c-=.3});const s=c+abs(terrainH(x,z+15)-terrainH(x,z))*2+(structAt(x,z)?50:0)+(terrainH(x,z)<1?20:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
   window.__put=(e,x,z,yaw)=>{setState(e,'ok');e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0];e.yaw=e.look=yaw;e.anim=null;return e};__put(m,best[0],best[1],0);S.fp=0;hunters().forEach((h,i)=>{__put(h,best[0]+[4,-30,-34,30][i%4],best[1]+[9,-30,-24,-22][i%4],PI);h.lt=null});
   window.__cam=(r,u,a,fov=.5,at=1.3,of)=>{const m=of||__m,F=[sin(m.yaw),0,cos(m.yaw)],R=[cos(m.yaw),0,-sin(m.yaw)],o=add(add(madd(m.pos,R,r),mul(F,a)),[0,u,0]),t=add(m.pos,[0,at,0]);o[1]=max(o[1],terrainH(o[0],o[2])+.4);CAMV.force=[o,norm(sub(t,o)),fov];return 0};
   window.__go=(n,I)=>{const m=__m;for(let i=0;i<n;i++){T0+=1/30;G.rin=G.rin||{};m.own='x';G.rin[m.id]={...IDLE,...I(m)};logic(1/30)}};window.DAY=0;G.winner=null;G.phase='play';return 0})()`);
  if (want('time')) {/* how long a drawn frame takes with each of them filling the view (software drawing: only the comparison means anything) */
    if (!await g.E(`MS.pale==2`)) { await g.E(`paleBuild();0`); await g.p.waitForFunction(() => window.__E('MS.pale==2'), null, {timeout: 400000, polling: 300}) }
    const o = {}; await g.p.setViewportSize({width: 640, height: 360}); await g.E(`__cam(1.5,1.5,4.2);window.__time=()=>{const px=new Uint8Array(4),t=[];for(let i=0;i<7;i++){const a=performance.now();tick(1/30);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-a)}t.sort((a,b)=>a-b);return +t[2].toFixed(0)};0`);
    for (const r of [1, 2]) for (const [n, mt, fm] of [['nobody', -1, 0], ['Beast', 0, 0], ['Pale One', 1, 0], ['Skinwalker', 2, 0], ['half way', 2, .55], ['as a person', 2, 1]]) { await g.E(`(()=>{const m=__m;m.mtype=${Math.max(0, mt)};m.fm=${fm};m.form=${fm ? 1 : 0};m.rig=rigFor(m);__put(m,__O[0]${mt < 0 ? '+60' : ''},__O[1],0);return 0})()`); await g.logic(2); await g.E(`tick(1/30);0`); (o[n] = o[n] || []).push(await g.E(`__time()`)) }
    console.log('ms a frame', JSON.stringify(o)); await g.E(`(()=>{const m=__m;m.mtype=2;m.fm=m.form=0;m.rig=rigFor(m);__put(m,__O[0],__O[1],0);return 0})()`);
    if (only.length == 1) return; await g.p.setViewportSize({width: 1200, height: 675});
  }
  await g.logic(20); await g.E(`__cam(1.8,1.5,4.6)`); await shot('wood-moon', 3);
  await g.E(`(()=>{const h=G.me;__put(h,__O[0]+1.5,__O[1]+5.2,PI+.25);h.lt={k:'torch',lit:1,fuel:300};IN.yaw=PI+.25;return 0})()`); await g.logic(8); await g.E(`__cam(2.6,1.7,5.4,.5,1.2)`); await shot('wood-torch', 3);
  await g.E(`(()=>{const h=G.me;h.lt={k:'flash',lit:1,fuel:300};return 0})()`); await g.logic(6); await shot('wood-flash', 3);
  await g.E(`(()=>{const h=G.me,o=hunters().find(x=>x!==h);h.lt=null;h.nvg={k:'thg'};__put(h,__O[0],__O[1]+8,PI);if(o)__put(o,__O[0]-2.2,__O[1],0);IN.yaw=PI;IN.pitch=0;S.fp=1;CAMV.force=null;return 0})()`); await g.logic(6); await shot('wood-heat', 3);
  await g.E(`__m.fm=.5;__m.form=1;0`); await shot('wood-heat-half', 1); await g.E(`__m.fm=1;0`); await g.logic(6); await shot('wood-heat-person', 3);
  await g.E(`G.me.nvg=null;window.DAY=0;(()=>{const h=G.me;h.lt={k:'torch',lit:1,fuel:300};__put(h,__O[0],__O[1]+3,PI);return 0})()`); await g.logic(6); await shot('wood-person-near', 3);
  await g.E(`(()=>{const h=G.me;hunters().forEach((o,i)=>{if(o!==h)__put(o,__O[0]+60+i*3,__O[1]+60,0)});h.lt={k:'flash',lit:1,fuel:300};let b=null,bs=1e9;for(let i=0;i<48;i++){const a=i*TAU/48,x=__O[0]+sin(a)*15,z=__O[1]+cos(a)*15;let c=abs(terrainH(x,z)-terrainH(...__O));for(let k=1;k<15;k++)treesNear(lerp(__O[0],x,k/15),lerp(__O[1],z,k/15),t=>{if(hypot(t.x-lerp(__O[0],x,k/15),t.z-lerp(__O[1],z,k/15))<1.4)c+=2});if(c<bs){bs=c;b=[x,z,a+PI]}}__put(__m,__O[0],__O[1],0);__m.fm=__m.form=1;__put(h,...b);IN.yaw=b[2];__m.yaw=__m.look=b[2]+PI;return 0})()`); await g.logic(6); await g.E(`__cam(0,1.6,14.4,.3,1)`); await shot('wood-person-far', 3);
  /* (the same with a torch 6 m from it, beside the view) */
  await g.E(`(()=>{const m=__m,h=G.me,F=[sin(m.yaw),cos(m.yaw)];__put(h,m.pos[0]+F[0]*5+F[1]*3.4,m.pos[2]+F[1]*5-F[0]*3.4,m.yaw+PI);h.lt={k:'torch',lit:1,fuel:300};return 0})()`); await g.logic(6); await g.E(`__cam(0,1.6,14.4,.3,1)`); await shot('wood-person-far-torch', 3); await g.E(`CAMV.force=null;0`);
  await g.E(`__m.fm=0;__m.form=0;S.fp=0;G.me.lt=null;window.DAY=1;(()=>{const m=__m;m.vic=null;__put(G.me,__O[0]+6,__O[1]+9,PI);let t=null,b=1e9;treesNear(__O[0],__O[1],x=>{const d=hypot(x.x-__O[0],x.z-__O[1]);if(d<b&&d>1){b=d;t=x}},40);if(t)__put(m,t.x+1.3*sin(.5),t.z+1.3*cos(.5),.5+PI);return b})()`);
  await g.E(`__go(14,m=>({use:1,yaw:.5+PI}));__go(40,m=>({fw:1,mz:-1,yaw:.5+PI,pitch:.6,use:0}));0`); console.log('up the tree', await g.E(`__m.state+' '+(__m.pos[1]-terrainH(__m.pos[0],__m.pos[2])).toFixed(1)`)); await g.E(`__cam(3.6,.6,-2.8,.55,1.2)`); await shot('wood-tree', 1);
  await g.E(`(()=>{const m=__m,h=G.me;__put(m,__O[0],__O[1],0);__put(h,__O[0],__O[1]+1.4,PI);setState(m,'hold');setState(h,'held');m.vic=h.id;h.by=m.id;return 0})()`); await g.logic(24); await g.E(`__cam(3.2,1.6,3.4,.5,1.5)`); console.log('hold', await g.E(`__m.state+' '+G.me.state`)); await shot('wood-hold', 1);
  /* the three kills, a moment into each */
  for (const kv of [0, 1, 2]) { if (!want('wood-kill') && !want('wood')) break; await g.E(`(()=>{G.rin={};G.inp={};const m=__m,h=window.__h=hunters().find(x=>x!==G.me);__put(G.me,__O[0]+14,__O[1]+14,PI);__put(m,__O[0],__O[1],0);__put(h,__O[0],__O[1]+1.4,PI);h.life=maxLife(h);setState(h,'ok');setState(m,'ok');m.vic=null;return 0})()`); await g.logic(12); await g.E(`(()=>{const m=__m,H=__h,kv=${kv};m.vic=H.id;H.by=m.id;H.esc=0;H.sc=.12;m.kv=kv;m.fatal=false;setState(m,'kill');m.anim={n:'kill',t:0,len:kv==2?4.2:3.7};setState(H,kv==2?'pinned':'held');H.deadDir=-1;H.anim=null;m.kp=[...H.pos];return 0})()`); await g.E(`(()=>{for(let k=0;k<${kv == 2 ? 58 : 54};k++){__go(1,m=>({}));for(const e of [__m,__h])e.rig.update(e,1/30,terrainH)}return 0})()`); console.log('kill', kv, await g.E(`__m.state+' '+__m.anim?.t.toFixed(1)+' '+__h.state`)); await g.E(`__cam(3.2,1.6,3.6,.6,1.4)`); await shot('wood-kill' + kv, 1); await g.E(`(()=>{const m=__m,h=window.__h=hunters().find(x=>x!==G.me);__put(G.me,__O[0]+14,__O[1]+14,PI);if(m.state=='kill')releaseVictim(m,h);h.life=maxLife(h);setState(h,'ok');return 0})()`) }
  /* swimming, in the deepest water near */
  if (want('wood-swim') || want('wood')) { console.log('swim', await g.E(`(()=>{const m=__m;let b=null,bd=0;for(let i=0;i<40000;i++){const x=(i%200-100)*4,z=(Math.floor(i/200)-100)*4,w=waterInfo(x,z);if(w&&w.d>bd){bd=w.d;b=[x,z,w.L]}}if(!b)return'dry';__put(G.me,b[0]+9,b[1],0);G.me.pos[1]=b[2];m.pos=[b[0],b[2]-2,b[1]];m.vel=[0,0,0];setState(m,'ok');m.vic=null;return bd.toFixed(1)})()`)); await g.E(`(()=>{const m=__m;for(let k=0;k<60;k++){m.vel[2]=1.2;T0+=1/30;logic(1/30);m.rig.update(m,1/30,terrainH)}const w=waterInfo(m.pos[0],m.pos[2]),y=(w?w.L:m.pos[1]+2)-m.pos[1];__cam(3.4,y+.9,3.8,.6,y+.1);return 0})()`); await shot('wood-swim', 1) }
  await g.E(`(()=>{const m=__m;m.vic=null;__put(G.me,__O[0]+6,__O[1]+9,PI);__put(m,__O[0],__O[1],0);m.life=0;setState(m,'dead');m.deadDir=1;return 0})()`); await g.logic(100); await g.E(`__cam(2.6,2.6,3.2,.55,.4)`); await shot('wood-dead', 2);
}
console.log('oops', await g.E(`typeof OOPS=='object'?JSON.stringify(OOPS).slice(0,1500):''`), g.errs.slice(0, 5));
}
if (process.argv[1].endsWith('shots-skin.mjs')) { const g = await start(); await run(g, arg('only', '').split(',').filter(Boolean)); await g.close() }
