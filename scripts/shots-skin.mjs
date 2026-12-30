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
  studio:{sun:[.4,.7,.6],sc:[0,0,0],am:[.15,.16,.185],ad:[.085,.085,.09],bg:'#3b3e44',L:[[[-3.2,4.4,4.4],20,[34,32,28]],[[3.6,3.4,3.4],20,[11,12,14]],[[2.6,4.4,-3.6],18,[13,15,19]]],ex:1.6},
  day:{sun:[.45,.75,.5],sc:[1.9,1.75,1.5],am:[.42,.47,.55],ad:[.16,.15,.12],bg:'#7d8791',L:[],ex:1.3},
  moon:{sun:[-.5,.75,.25],sc:[.115,.135,.17],am:[.020,.024,.034],ad:[.006,.007,.009],bg:'#0a0d12',L:[],ex:3.2},
  back:{sun:[-.35,.45,-.8],sc:[.16,.19,.24],am:[.014,.017,.024],ad:[.004,.005,.006],bg:'#10151c',L:[],ex:3.2},
  torch:{sun:[0,1,0],sc:[0,0,0],am:[.007,.008,.012],ad:[.003,.003,.004],bg:'#040506',L:[[[1.1,1.9,3.0],15,[15,7.2,2.6]]],ex:1.7}};
 window.__LT=LT;window.__i=null;
 /* ents drawn from cam to at, half: tan of half the height of view */
 window.__pic=(ents,lt,cam,at,half,W,H)=>{const l=LT[lt],asp=W/H,VP=M4.mul(M4.persp(half*asp,half,.05,80),M4.look(cam,at,[0,1,0]));const LU=portLight(cam,VP,1,0);
  const LP=new Float32Array(32),LC=new Float32Array(24),LD=new Float32Array(32).fill(-2);(l.rel?[[cam,l.rel,l.c]]:l.L).forEach(([p,r,c],i)=>{LP.set([...p,r],i*4);LC.set(c,i*3)});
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
const pers = (d, l = 'day', o = '') => `(()=>{const m=__sk({fm:1,form:1${o}});m.wrD=${d};__mv(m,60);const h=mkHunter0({id:9,ap:{...__dis,sk:2,hair:4},name:''});h.pos=[.95,0,0];h.vel=[0,0,0];for(let i=0;i<60;i++)h.rig.update(h,1/30,()=>0);h.show=1;m.show=1;return[[m,h],'${l}',[.45,1.6,${d}],[.45,.98,0],${(1.25 / d).toFixed(4)}]})()`;
await sheet('person', 6, [40, 25, 15, 8, 4, 2.4].map(d => [pers(d), d + ' m (real one on the right)']), 420, 760);
await sheet('person-torch', 3, [8, 4, 2.4].map(d => [pers(d, 'torch'), d + ' m']), 620, 900);
await sheet('person-face', 3, [[15, 'day', '15 m'], [8, 'day', '8 m'], [3, 'day', '3 m'], [3, 'torch', '3 m'], [3, 'moon', '3 m'], [3, 'torch', 'side']].map(([d, l, t]) => [`(()=>{const m=__sk({fm:1,form:1});m.wrD=${d};__mv(m,60);m.show=1;const h=m.rig.w.hea,a=${t == 'side' ? 1.1 : .25};return[[m],'${l}',add(h,[sin(a)*1.3,.05,cos(a)*1.3]),add(h,[0,-.02,0]),.24]})()`, t + ' ' + l]), 620, 620);
/* the change: ten steps there and ten back */
const chg = (fs, l) => fs.map((f, i) => [`(()=>{const F=${f};if(${i}==0)window.__h=__mv(__sk({fm:0,form:${fs[1] > fs[0] ? 1 : 0}}),50);const m=__h,a=m.fm,n=6;m.wrD=6;m.show=1;for(let k=1;k<=n;k++){m.fm=lerp(a,F,k/n);__mv(m,1,{},1/24)}return[[m],'${l}',${ang(.75, 6.4, 1.6, 1.1, .36)}]})()`, 'fm ' + f]);
const FS = [0, .1, .2, .3, .4, .5, .6, .7, .85, 1];
await sheet('change', 5, chg(FS, 'studio'), 480, 480);
await sheet('change-back', 5, [...FS].reverse().map((f, i) => [`(()=>{const F=${f};if(${i}==0)window.__h=__mv(__sk({fm:1,form:0}),50);const m=__h,a=m.fm,n=6;m.wrD=6;m.show=1;for(let k=1;k<=n;k++){m.fm=lerp(a,F,k/n);__mv(m,1,{},1/24)}return[[m],'studio',${ang(-2.3, 6.4, 1.9, 1.1, .36)}]})()`, 'fm ' + f]), 480, 480);
await sheet('change-fine', 6, Array.from({length: 18}, (_, i) => +(.36 + i * .025).toFixed(3)).map((f, i) => [`(()=>{const F=${f};if(${i}==0)window.__h=__mv(__sk({fm:0,form:1}),50);const m=__h,a=m.fm,n=${i ? 2 : 20};m.wrD=6;m.show=1;for(let k=1;k<=n;k++){m.fm=lerp(a,F,k/n);__mv(m,1,{},1/32)}return[[m],'studio',${ang(.75, 5, 1.5, .95, .34)}]})()`, 'fm ' + f]), 400, 420);
console.log('oops', await g.E(`typeof OOPS=='object'?JSON.stringify(OOPS).slice(0,1500):''`), g.errs.slice(0, 5));
}
if (process.argv[1].endsWith('shots-skin.mjs')) { const g = await start(); await run(g, arg('only', '').split(',').filter(Boolean)); await g.close() }
