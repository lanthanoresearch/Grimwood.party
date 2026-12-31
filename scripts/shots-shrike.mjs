// The Shrike (docs/work/shrike-body.md) on an empty floor: each side, close by, in the game's own lights, and strips of every
// movement, on foot and in the air. The state of its wings is played here as 53g-shrike-fly would have it.
// Usage: node scripts/build.mjs && node scripts/shots-shrike.mjs [out=.shots-shrike] [q=low|med|high] [only=sides,face,fly,...] [cw=640 ch=480]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const Q0 = arg('q', 'high'), CW = +arg('cw', 640), CH = +arg('ch', 480);
export const start = () => boot({out: arg('out', '.shots-shrike'), role: 'h', w: 320, h: 200, day: false, quality: Q0, seed: 11, pre: `SET.mon=1;SET.wake=0`});
export async function run(g, only) {
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
await g.E(`shrikeBuild();0`); await g.p.waitForFunction(() => window.__E('MS.shr==2||!shrP'), null, {timeout: 400000, polling: 300}); say('built', await g.E(`JSON.stringify([SHN.body,SHN.bodyF,SHN.head,SHN.headF,SHN.claws,SHN.mouth,SHN.teeth,SHN.hair].map(m=>m&&m.n/3))`));
if (only.includes('size')) { await g.E(`paleBuild();skinBuild();0`); await g.p.waitForFunction(() => window.__E('MS.pale==2&&MS.skin==2'), null, {timeout: 400000, polling: 300}) }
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
  for(const e of ents){const a=Pj([e.pos[0],0,e.pos[2]]);if(a[2]<.1)continue;const r=1.3*H/half/2/a[2];x.save();x.translate(a[0],a[1]);x.scale(1,.28);const s=x.createRadialGradient(0,0,0,0,0,r);s.addColorStop(0,'rgba(0,0,0,.55)');s.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=s;x.fillRect(-r,-r,2*r,2*r);x.restore()}
  x.drawImage(c,0,0);return o};
 window.__sheet=(cells,cols,W,H)=>{const o=document.createElement('canvas'),n=cells.length;o.width=cols*W;o.height=ceil(n/cols)*H;const x=o.getContext('2d');cells.forEach(([c,t],i)=>{const X=i%cols*W,Y=floor(i/cols)*H;x.drawImage(c,X,Y);if(t){x.font='bold 15px sans-serif';x.fillStyle='#0009';x.fillRect(X,Y,x.measureText(t).width+12,22);x.fillStyle='#fff';x.fillText(t,X+6,Y+16)}});return o.toDataURL('image/jpeg',.93)};
 /* it, on foot or in the air; __go runs it n steps: o may be a function of the time since the start that says what changes */
 window.__sh=o=>{const m=mkMonster({id:77,mtype:3,seed:3,...o});m.pos=[0,0,0];m.vel=[0,0,0];return m};
 window.__go=(m,n,o={},dt=1/60)=>{const W=m.wing||(m.wing={air:0,k:0,dive:0,from:0,at:0,stun:0,hit:0,perch:0,t:9,b:0,n:0,hard:0});m.__t=m.__t||0;
  for(let i=0;i<n;i++){m.__t+=dt;const q=typeof o=='function'?o(m.__t,m):o;for(const k in q){if(k=='wing'){for(const j in q.wing){if((j=='air'||j=='dive'||j=='stun'||j=='hit')&&W[j]!=q.wing[j])W.t=0;W[j]=q.wing[j]}}else m[k]=q[k]}
   W.t+=dt;W.k=clamp(W.k+dt*(W.air?1/.7:-1/.5));if(W.air&&!W.dive&&!W.hit){const v=hypot(m.vel[0],m.vel[2]),h=W.hold!=null?W.hold:clamp(.55+.12*m.vel[1]+(v<3?.25:0));W.hard=damp(W.hard,h,4,dt);W.b+=dt*(1.7+W.hard*1.3);if(W.b>=1){W.b-=1;W.n++}}else W.hard=damp(W.hard,0,8,dt);
   m.pos=madd(m.pos,m.vel,dt);if(m.pos[1]<0)m.pos[1]=0;m.ground=m.pos[1]<=.001;if(m.anim){m.anim.t+=dt;if(m.anim.t>m.anim.len)m.anim=null}m.rig.update(m,dt,()=>0)}
  return m};
 return 0})()`);
const save = (name, d) => { writeFileSync(`${g.out}/${name}.jpg`, Buffer.from(d.split(',')[1], 'base64')); say('shot', name) };
const want = n => !only.length || only.includes(n);
/* cells: [js giving [ents, light, cam, at, half], label] */
const sheet = async (name, cols, cells, w = CW, h = CH) => { if (!want(name)) return; await g.E(`window.__c=[];0`); for (const [js, t] of cells) await g.E(`(()=>{const R=${js};__c.push([__pic(...R,${w},${h}),${JSON.stringify(t || '')}]);return 0})()`); save(name, await g.E(`__sheet(__c,${cols},${w},${h})`)) };
const ang = (a, d, y, ty = .95, half = .42) => `[${(Math.sin(a) * d).toFixed(3)},${y},${(Math.cos(a) * d).toFixed(3)}],[0,${ty},0],${half}`;
const idle = `window.__i||(window.__i=__go(__sh(),90))`, up = `vel:[0,0,0],wing:{air:1}`, hov = `window.__h||(window.__h=__go(Object.assign(__sh(),{pos:[0,3,0]}),117,{${up}}))`;
await sheet('sides', 3, [[0, 'front'], [.7, 'front left'], [1.57, 'left'], [-1.57, 'right'], [2.4, 'back left'], [3.14, 'back']].map(([a, t]) => [`[[${idle}],'studio',${ang(a, 6.2, 1.7)}]`, t]));
await sheet('hero', 1, [[`[[${idle}],'studio',${ang(.62, 5.2, 1.35, 1.0, .34)}]`, '']], 1500, 1050);
await sheet('light', 2, ['day', 'moon', 'back', 'torch'].map(l => [`[[${idle}],'${l}',${ang(.55, 5.4, 1.5, 1.0, .36)}]`, l]), 760, 560);
await sheet('face', 2, [[.0, 'front', 'studio'], [.75, 'side', 'studio'], [1.57, 'left', 'studio'], [.4, 'torch', 'torch']].map(([a, t, l]) => [`(()=>{const m=${idle},h=m.rig.w.hea,c=add(h,[${Math.sin(a) * 1.9},.15,${Math.cos(a) * 1.9}]);return[[m],'${l}',c,add(h,[0,0,.12]),.22]})()`, t]), 760, 620);
await sheet('hand', 2, [[`(()=>{const m=${idle},h=m.rig.w.haL,c=add(h,[1.1,.6,1.3]);return[[m],'studio',c,add(h,[0,.1,0]),.24]})()`, 'hand'], [`(()=>{const m=${idle},h=m.rig.w.baL,c=add(h,[1.3,.5,1.0]);return[[m],'studio',c,add(h,[0,.12,0]),.24]})()`, 'foot']], 900, 760);
/* on foot */
const run = (v, n0, st, k) => Array.from({length: k}, (_, i) => [`(()=>{if(${i}==0){window.__w=__go(__sh(),${n0},{vel:[0,0,${v}]})}else __go(__w,${st},{vel:[0,0,${v}]});const p=__w.pos;return[[__w],'studio',add(p,[6.4,1.5,1.4]),add(p,[0,1.0,0]),.34]})()`, `${v} m/s`]);
await sheet('walk', 4, run(1.5, 120, 10, 8), 520, 400);
await sheet('run', 4, run(7.1, 120, 5, 8), 520, 400);
/* in the air */
await sheet('hover', 3, [[0, 'front', 0], [.9, 'left', 0], [1.57, 'side', 0], [3.14, 'back', 0], [.4, 'below', -3.4], [.6, 'above', 6]].map(([a, t, y]) => [`(()=>{const m=${hov},p=add(m.pos,[0,1.2,0]),c=add(p,[${Math.sin(a) * 8},${y},${Math.cos(a) * 8}]);return[[m],'studio',c,p,.42]})()`, t]));
await sheet('wings', 2, [['moon', 'moon', .4, -2.5], ['back', 'moon behind', .35, -1.5], ['torch', 'torch', .5, -1.2], ['day', 'day', .6, 1.5]].map(([l, t, a, y]) => [`(()=>{const m=${hov},p=add(m.pos,[0,1.1,0]),c=add(p,[${Math.sin(a) * 7.5},${y},${Math.cos(a) * 7.5}]);const L=__LT.torch.L;__LT.torch.L=[[[.6,m.pos[1]+.6,-1.9],15,[15,7.2,2.6]],[[2.2,m.pos[1]+2.4,4.2],12,[6,3,1.1]]];const R=[[m],'${l}',c,p,.42];setTimeout(()=>__LT.torch.L=L,0);return R})()`, t]), 900, 640);
const strip = (init, n, st, f, cam, half = .42, lt = 'studio') => Array.from({length: n}, (_, i) => [`(()=>{if(${i}==0){window.__a=${init}}else __go(__a,${st},${f});const p=__a.pos;return[[__a],'${lt}',${cam},${half}]})()`, `${(i * st / 60).toFixed(2)} s`]);
const by = (x, y, z, ty) => `add(p,[${x},${y},${z}]),add(p,[0,${ty},0])`, flat = (x, y, z, ty) => `[p[0]+${x},${y},p[2]+${z}],[p[0],${ty},p[2]]`;
await sheet('beat', 4, strip(`__go(Object.assign(__sh(),{pos:[0,3,0]}),117,{${up}})`, 8, 4, `{${up}}`, by(4.5, 1.4, 7, 1.2)), 460, 400);
await sheet('takeoff', 5, strip(`__go(__sh(),60)`, 10, 6, `(t,m)=>({vel:[0,t>1.35?min(4.5,(t-1.35)*9):0,0],wing:{air:t>1.05?1:0}})`, flat(7.5, 1.8, 4.5, 2.0), .5), 400, 420);
await sheet('forward', 4, strip(`__go(Object.assign(__sh(),{pos:[0,4,0]}),90,{vel:[0,0,10],wing:{air:1}})`, 8, 5, `{vel:[0,0,10],wing:{air:1}}`, by(7, 1.6, 2.5, 1.0)), 460, 360);
await sheet('glide', 4, [[1.57, 'side', 1], [.5, 'front', -1], [3.6, 'behind', 1.5], [.9, 'below', -5], [1.57, 'dipping', 1, -3.5, 0], [.3, 'climbing', 0, 3, 0], [.2, 'turn left', 0, 0, 1.6], [3.0, 'turn right', 1.5, 0, -1.6]].map(([a, t, y, vy = 0, yr = 0]) => [`(()=>{const m=__go(Object.assign(__sh(),{pos:[0,9,0]}),110,(t,m)=>{const y=m.yaw+${yr}/60;return{yaw:y,look:y,vel:[sin(y)*9.5,${vy},cos(y)*9.5],wing:{air:1,hold:${vy > 0 ? .8 : 0}}}}),p=add(m.pos,[0,1.1,0]),a=m.yaw+${a};return[[m],'studio',add(p,[sin(a)*8,${y},cos(a)*8]),p,.42]})()`, t]), 460, 360);
await sheet('landing', 5, strip(`__go(Object.assign(__sh(),{pos:[0,2.9,-1]}),70,(t,m)=>({vel:[0,t>.75?-2.4:0,t>.75?1.5:3],wing:{air:1}}))`, 10, 7, `(t,m)=>({vel:[0,m.pos[1]>.02?-2.6:0,m.pos[1]>.02?1.2:0],wing:{air:m.pos[1]>.02?1:0}})`, flat(6.5, 1.8, 4.5, 1.5), .42), 400, 420);
await sheet('dive', 5, strip(`__go(Object.assign(__sh(),{pos:[0,9,0]}),80,{${up}})`, 10, 4, `(t,m)=>{const g=m.pos[1]<=0,d=t>1.38&&!g&&!m.__h;if(g&&t>1.5)m.__h=1;return{vel:[0,d?-min(17,(t-1.38)*42+3):0,d?3:0],wing:{air:m.__h?0:1,dive:d?1:0,stun:m.__h?1:0}}}`, by(6.8, 1.2, 4.5, 1.0), .42), 400, 400);
await sheet('stun', 4, strip(`(()=>{const m=__sh();__go(m,20);m.wing.stun=1;m.wing.t=0;return __go(m,8)})()`, 8, 12, `(t,m)=>({wing:{stun:m.wing.t<1.4?1:0}})`, by(5, 2.4, 4.5, .5), .38), 460, 340);
await sheet('hit', 4, strip(`__go(Object.assign(__sh(),{pos:[0,9,0]}),80,{${up}})`, 8, 5, `(t,m)=>({vel:[0,max(-9,-(t-1.33)*12),1],wing:{air:1,hit:1}})`, by(6.5, 1, 4.5, 1.0), .42), 460, 400);
await sheet('perch', 3, [[.6, 'front left'], [1.57, 'left'], [2.6, 'behind']].map(([a, t]) => [`(()=>{const m=window.__pc||(window.__pc=__go(__sh(),90,{wing:{perch:3}}));return[[m],'studio',${ang(a, 5.4, 1.6, .85, .32)}]})()`, t]));
/* through its own eyes, where the game puts them (85 camFor) */
const own = (js, q, l) => [`(()=>{const m=${js};m.fpv=1;const W=m.rig.w,hp=add(W.hea,m3v(W.Rh,[0,.2*MK,.62*MK])),fe=fightEye(m,1/60),st=add(m.pos,[0,lerp(2.75,2.2,m.rig.quad)+fe[1],(window.__ff??(.30-(.42+.45*smooth(2,8,m.rig.sp||0))*(m.rig.wa||0)))+fe[0]]),o=window.shrEye?shrEye(m,st,hp):madd(st,sub(hp,st),.35);window.__eyes=(window.__eyes||'')+'${l}: '+o.map((v,i)=>(v-m.pos[i]).toFixed(2))+' head '+W.hea.map((v,i)=>(v-m.pos[i]).toFixed(2))+' | ';m.noHead=1;setTimeout(()=>{m.noHead=0;m.fpv=0},0);return[[m],'day',o,add(o,[0,Math.sin(${q}),Math.cos(${q})]),.72]})()`, l];
const fp = (o, n, a, air) => `(()=>{const m=__go(Object.assign(__sh(),{pos:[0,${air?3:0},0],fpv:1}),${air?117:60},${air?`{${up}}`:'{}'});${a||''};return __go(m,${n},${o})})()`;
const blow = (n, len, t, x, air) => own(fp(air?`{${up}}`:'{}', Math.round(t*60), `m.anim={n:'${n}',t:0,len:${len},hits:[],arm:0,dir:1,side:1,v:1${x||''}}`, air), -.15, `${n} ${t}${air?' flying':''}`);
await sheet('own', 4, [own(fp('{}', 9), 0, 'on foot'), own(fp('{}', 9), -.8, 'looking down'), own(fp(`{vel:[0,0,7]}`, 40), -.1, 'running'), own(fp(`{vel:[0,0,7]}`, 52), -.1, 'running 2'),
  ...[0, 8, 16, 24].map(n => own(fp(`{${up}}`, n, '', 1), 0, 'hovering ' + n)), own(fp(`{${up}}`, 9, '', 1), -.8, 'hovering, down'), ...[0, 10, 20].map(n => own(fp(`{vel:[0,0,10],wing:{air:1}}`, 60 + n, '', 1), 0, 'flying ' + n)),
  blow('claw', .9, .3), blow('claw', .9, .4), blow('claw', .9, .3, ',v:2'), blow('claw', .9, .42, ',v:3'), blow('smash', 1.1, .45, ',rel:.35'), blow('grab', .85, .35), blow('stomp', 1, .42, ',leg:0,pt:[0,0,1]'), blow('claw', .9, .3, '', 1)], 460, 300);
if (want('own')) say(await g.E('window.__eyes'));
/* what it does to people */
const act = (n, len, ts, x = '', air = 0) => ts.map(t => [`(()=>{const m=${air ? `__go(Object.assign(__sh(),{pos:[0,2.4,0]}),100,{${up}})` : '__go(__sh(),50)'};m.anim={n:'${n}',t:0,len:${len},hits:[],arm:0,dir:1,side:1,v:1${x}};__go(m,${Math.round(t * 60)},${air ? `{${up}}` : '{}'});const p=m.pos;return[[m],'studio',add(p,[4.6,1.6,4.6]),add(p,[0,1.2,.2]),.38]})()`, `${n} ${t}`]);
await sheet('blows', 4, [...[1, 2, 3].flatMap(v => act('claw', .9, [.16, .3, .4, .55], ',v:' + v)), ...act('smash', 1.1, [.2, .45, .6, .8], ',rel:.35'), ...act('grab', .85, [.2, .35, .5, .7]), ...act('bash', .8, [.15, .3, .4, .6])], 460, 420);
await sheet('blows2', 4, [...act('barge', .9, [.15, .3, .5, .7]), ...act('stomp', 1.0, [.2, .4, .55, .8], ',leg:0,pt:[0,0,1]'), ...act('slam', 1.1, [.2, .45, .6, .8]), ...act('mthrow', .9, [.2, .4, .5, .7]), ...act('claw', .9, [.12, .25, .4, .6], '', 1)], 460, 420);
await sheet('states', 4, [
  [`(()=>{const m=__go(__sh(),50);m.crouch=true;__go(m,40);return[[m],'studio',${ang(.8, 6, 1.8, .8, .36)}]})()`, 'creeping'],
  [`(()=>{const m=__go(__sh(),50);m.roarT=1.6;__go(m,36,(t,m)=>({roarT:m.roarT-1/60}));return[[m],'studio',${ang(.6, 7, 1.8, 1.4, .46)}]})()`, 'roaring'],
  [`(()=>{const m=__go(__sh(),50);m.state='kill';m.kv=0;m.anim={n:'kill',t:0,len:3.7};__go(m,80);return[[m],'studio',${ang(.8, 6, 1.8, 1.0, .36)}]})()`, 'killing'],
  [`(()=>{const m=__go(__sh(),50);m.stag=1;__go(m,14);return[[m],'studio',${ang(.8, 6, 1.8, 1.0, .36)}]})()`, 'reeling'],
  [`(()=>{const m=__go(__sh(),50);m.state='dead';m.life=0;m.deadDir=1;__go(m,220);return[[m],'studio',${ang(.8, 6, 2.6, .4, .36)}]})()`, 'dead'],
  [`(()=>{const m=__go(Object.assign(__sh(),{pos:[0,5,0]}),100,{${up}});m.state='dead';m.life=0;m.wing.air=0;__go(m,24,(t,m)=>({vel:[0,m.vel[1]-.16,0]}));const p=m.rig.w.pel;return[[m],'studio',add(p,[4,1,5]),p,.40]})()`, 'shot down'],
  [`(()=>{const m=__go(Object.assign(__sh(),{pos:[0,3,0]}),100,{${up}});m.state='dead';m.life=0;m.wing.air=0;__go(m,260,(t,m)=>({vel:[0,m.pos[1]>0?m.vel[1]-.16:0,0]}));const p=m.rig.w.pel;return[[m],'studio',add(p,[3.6,3,4]),p,.40]})()`, 'lying'],
  [`(()=>{const m=__go(Object.assign(__sh(),{pos:[0,3,0]}),100,{${up}});m.state='hold';__go(m,60,{${up}});const p=m.pos;return[[m],'studio',add(p,[5,.6,5]),add(p,[0,1,0]),.42]})()`, 'carrying']], 460, 420);
await sheet('size', 1, [[`(()=>{const a=${idle},b=mkMonster({id:78,mtype:0}),c=mkMonster({id:79,mtype:1}),d=mkMonster({id:80,mtype:2}),h=mkHunter0({id:9991,ap:{...AP0},show:1});[b,c,d].forEach((m,i)=>{m.pos=[[-1.9,0,0],[2.1,0,0],[4.2,0,0]][i];m.vel=[0,0,0];for(let k=0;k<60;k++)m.rig.update(m,1/30,()=>0)});h.pos=[-3.3,0,0];for(let k=0;k<40;k++)h.rig.update(h,1/30,()=>0);return[[a,b,c,d,h],'studio',[.6,1.7,8.6],[.6,1.25,0],.30]})()`, '']], 1700, 760);
await sheet('low', 2, [[`[[${idle}],'day',${ang(.62, 14.5, 1.6, 1.0, .13)}]`, 'far'], [`[[${idle}],'day',${ang(.62, 5.2, 1.35, 1.0, .34)}]`, 'near']], 900, 700);
/* its picture on cards, on a profile and in a list */
if (want('port')) save('port', await g.E(`(()=>{const L=[['full',420,560],['bust',420,420],['bust',160,160]].map(([f,w,h])=>portDraw({mon:1,mt:3,sk:0},{w,h,frame:f,dpr:1})),o=document.createElement('canvas');o.width=1000;o.height=560;const x=o.getContext('2d');x.fillStyle='#1d2126';x.fillRect(0,0,1000,560);let X=0;for(const c of L){if(c)x.drawImage(c,X,0);X+=c?c.width:0}return o.toDataURL('image/jpeg',.93)})()`));
say('done');
}
if (import.meta.url === `file://${process.argv[1]}`) { const g = await start(); await run(g, arg('only', '').split(',').filter(Boolean)); console.log('oops', await g.E(`typeof OOPS=='object'?JSON.stringify(OOPS).slice(0,1500):''`), g.errs.slice(0, 5)); await g.close(); process.exit(0) }
