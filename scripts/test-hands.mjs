// Right or left handed (docs/work/worn-gear.md section 3): a left-handed person is the exact mirror image of a right-handed
// one in every motion and with every tool, and everything that has a side changes hands. node scripts/test-hands.mjs
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5}), {ev} = g, bad = [];
const need = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad.push(t) };
ev(`window.mk=(lh,h)=>{const e=G.me,o=Object.create(Object.getPrototypeOf(e));for(const k in e)o[k]=e[k];Object.assign(o,{id:900,ai:null,ap:{...e.ap,lh,h,sx:0,ol:0},rig:new Rig(false),pos:lh?[-40.3,0,12]:[40.3,0,12],vel:[0,0,0],yaw:lh?-.7:.7,look:lh?-.7:.7,pitch:0,tool:null,lt:null,back:null,pk:null,nvg:null,helm:null,limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],hold:[null,null],anim:null,act:null,use:null,state:'ok',life:100,seed:3,_wg:null,prone:false,crouch:false,aim:false,fpv:0,headless:0,torn:0,rnd:0});return o};
 window.flat=()=>0;window.pair=(h,set,n,each)=>{__seed(9);const A=mk(0,h);__seed(9);const B=mk(1,h);let worst=0,wk='';for(const e of[A,B]){set(e,e.ap.lh?-1:1);refreshHold(e)}
  for(let i=0;i<n;i++){T0+=1/60;for(const e of[A,B]){__seed(77+i);if(each)each(e,i,e.ap.lh?-1:1);if(e.anim)e.anim.t+=1/60;if(e.act)e.act.t+=1/60;if(e.use)e.use.t+=1/60;e.pos=add(e.pos,mul(e.vel,1/60));e.rig.update(e,1/60,flat)}
   const P=A.rig.w,Q=B.rig.w;for(const k of RAGK.filter(k=>k!='top')){const m=k.endsWith('L')?k.slice(0,-1)+'R':k.endsWith('R')?k.slice(0,-1)+'L':k,d=dist(P[k],[-Q[m][0],Q[m][1],Q[m][2]]);if(!(d<=worst)){worst=d;wk=k+' '+i}}
   /* the bones too: a point of the right fist */for(const [b,c] of[[10,7],[4,4],[33,18],[16,13]])for(const p of[[.3,1.2,.1]]){const f=(R,b,q)=>{const B=R.B,o=b*16;return[0,1,2].map(i=>B[o+i]*q[0]+B[o+4+i]*q[1]+B[o+8+i]*q[2]+B[o+12+i])},x=f(A.rig,b,p),y=f(B.rig,c,[-p[0],p[1],p[2]]),d=dist(x,[-y[0],y[1],y[2]]);if(!(d<=worst)){worst=d;wk='bone '+b+' '+i}}}
  return JSON.stringify([worst,wk,A.hold.map(h=>h&&h.r),B.hold.map(h=>h&&h.r)])};0`);
const V = 'const v=(e,s,k)=>{e.vel=[sin(e.yaw)*k,0,cos(e.yaw)*k]};';
const run = (name, h, set, n = 60, each = '') => { let r; try { r = JSON.parse(ev(`${V}pair(${h},(e,s)=>{${set}},${n},(e,i,s)=>{${each}})`)) } catch (x) { return need(false, name + ': ' + String(x.stack).slice(0, 300)) } need(r[0] < .004, `${name}: ${(r[0] * 1000).toFixed(2)} mm apart${r[0] < .004 ? '' : ' at ' + r[1]}  right ${r[2]}  left ${r[3]}`); return r };
let r = run('walking with a torch and a crowbar', 1, `v(e,s,1.4);e.lt={id:1,k:'torch',lit:1,fuel:99};e.tool={id:2,k:'bar'}`); need(r && r[2][1] == 'tool' && r[3][0] == 'tool' && r[3][1] == 'light', 'the tool in the left hand, the light in the right');
run('running, tall', 1.06, `v(e,s,5)`); run('crouched', .95, `e.crouch=true;v(e,s,1)`);
for (const k of ['bar', 'fork', 'axe', 'rock', 'stick', 'revolver', 'shotgun']) { run('swinging the ' + k, 1.03, `e.tool={id:2,k:'${k}'};e.anim={n:'stab',t:0,len:.6,sl:1,w:mainHand(e)}`, 36); run('throwing the ' + k, 1, `e.tool={id:2,k:'${k}'};e.anim={n:'throw',t:0,len:.7,w:mainHand(e)}`, 40) }
for (const k of ['revolver', 'shotgun']) run('aiming and firing the ' + k, 1, `e.tool={id:2,k:'${k}',ammo:1};e.aim=true`, 60, `if(i==30)e.anim={n:'shot',t:0,len:.5}`);
run('crawling', 1, `e.prone=true;v(e,s,.7)`, 90); run('picking up', 1, `e.act={k:'take',t:0,len:.62,y:.1,w:mainHand(e),p:[e.pos[0]+s*.4,.1,e.pos[2]+.5]};e.useP=e.act.p`, 36);
run('tying off a leg', 1, `e.use={k:'self',t:0,len:3,limb:s>0?2:3}`, 90); run('walking with two kits and a gun on the back', 1, `e.pk={med:2,tq:1,rv:0,sg:0};e.back={id:7,k:'shotgun',ammo:2};v(e,s,1.6)`, 90, `gearStepView(e)`);
run('own view, stowing the gun', 1, `e.fpv=1;e.tool={id:7,k:'shotgun',ammo:2}`, 50, `if(i==5){e.back=e.tool;e.tool=null;refreshHold(e)}gearStepView(e)`);
run('stowing the gun', 1, `e.tool={id:7,k:'shotgun',ammo:2}`, 50, `if(i==5){e.back=e.tool;e.tool=null;refreshHold(e)}gearStepView(e)`);
run('falling and dying', 1.05, `v(e,s,3)`, 240, `if(i==4){e.state='dead';e.life=0;e.deadT=0;e.fallK=[s*2,.4,1]}`);
run('knocked down and up again', .94, `v(e,s,1)`, 200, `if(i==4){e.state='down';e.fallK=[s*1.5,.2,.6]}if(i==90){const L=e.rig.lieInfo();e.lie=L.a;e.gy=L.yaw;e.go=[L.pel[0],L.pel[2]]}if(i>90)e.gp=min(1,(i-90)/80);if(i==172){e.state='ok';e.yaw=e.look=e.gy;e.vel=[0,0,0]}`);
/* in your own view: the eye turned round with the body, and what is stored does not pull a hand away */
ev(`canvas={clientWidth:1280,clientHeight:720};0`);
for (const k of ['revolver', 'fork']) { run('own view, ' + k + ' and a gun on the back', 1.04, `e.fpv=1;e.tool={id:4,k:'${k}'};if('${k}'=='revolver')e.lt={id:3,k:'torch',lit:1,fuel:99};e.back={id:9,k:'shotgun',ammo:2}`, 70, `CAMV.eo=[s*.05,1.6,.1];if(i==20)e.back={id:19,k:'shotgun',ammo:2};gearStepView(e)`) }
/* a lost best arm: the other does it, clumsier */
need(ev(`(()=>{const e=mk(1,1);e.tool={id:2,k:'bar'};e.brk=[1,0,0,0];refreshHold(e);return e.hold[1]&&e.hold[1].r=='tool'&&wrongHand(e)&&mainHand(e)==1})()`), 'the left arm broken: the tool goes to the right hand');
/* the look: right by default, about one in ten of the others left, and it is part of what is saved and sent */
need(ev(`AP0.lh===0&&cleanAp({lh:1}).lh===1&&cleanAp({lh:7}).lh===1&&cleanAp({}).lh===0`), 'part of the look, right by default');
const n = ev(`(()=>{let n=0;for(let i=0;i<3000;i++)n+=randAp().lh;return n})()`); need(n > 200 && n < 420, 'left-handed among the others: ' + (n / 30).toFixed(1) + ' in 100');
need(ev(`(()=>{const e=mk(1,1);e.fpv=0;G.me=G.ents.find(x=>!x.mon);const D=dirOf(0);e.pk={med:1};e.tool={id:3,k:'revolver'};for(let i=0;i<20;i++){T0+=.02;e.rig.update(e,.02,flat);wornGear(e,[])}const P=[];wornGear(e,P);const h=P.find(p=>p.m=='gholster'),W=e.rig.w;return h&&dot(sub(h.p,W.pel),W.lf)>.05})()`), 'the holster is at the left hip');
if (g.errs.length) { console.log(g.errs.slice(0, 4)); bad.push('errors') }
if (bad.length) { console.error('FAILED: ' + bad.length); process.exit(1) } console.log('hands ok'); process.exit(0);
