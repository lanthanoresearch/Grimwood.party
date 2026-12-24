// Running over slopes (owner message 222): side on ankles turn and feet go, straight down it is faster and may end headlong, up it only
// costs speed; footing is the way out; a walk is always safe; stamina points are felt.
// node scripts/test-slopes.mjs
import {nodeSim} from './lib-node-sim.mjs';
const S = nodeSim({seed: 'ESC1', land: 1, ai: 0, rand: 7, monsters: 1});
S.ev(`(()=>{const o=[];const t=(n,f)=>{try{f();o.push(n+' ok')}catch(e){o.push(n+' '+e.message)}};
window.__g=0;t('terrainH',()=>{terrainH=(x,z)=>z*__g});t('collide',()=>{const c=(p)=>{collide.n=null;return[...p]};collide=c});t('solids',()=>{solids=()=>{}});t('surf',()=>{surf=(x,z,y)=>{surf.kind='earth';return terrainH(x,z)}});t('wQ',()=>{wQ=()=>null});t('treesNear',()=>{treesNear=()=>{}});t('branch',()=>{branchStep=()=>{}});
window.__trial=(g,dir,ap,secs,run,seedless)=>{const h=G.me;__g=g;h.ap={...h.ap,...ap};G.ents=G.ents.filter(e=>e===h||e.mon);const dt=1/30;let falls=0,st=0,dist_=0,life=0,maxb=0,t=0,slid=0,brk=0,fallT=[];
 const reset=()=>{Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],dz:0,bal:0,daze:0,ground:true,stum:0,land:0,tired:false,fl:0,bmp:0,offEdge:0,prone:false,crouch:false,gtf:null,getup:0,gdn:0,dis:0,willF:0,tb:0,lie:null,use:null,act:null,sfT:0,ank:0,slipT:0,slv:null,sfa:null});h.lt={id:778,k:'torch',fuel:TORCH_T,lit:1};refreshHold(h);h.rig.rag=null};
 reset();h.tripT=0;h.pos=[0,0,0];h.pos[1]=terrainH(0,0);h.vel=[0,0,0];h.wv=[0,0];const mx=sin(dir),mz=cos(dir);
 const n=round(secs/dt);let p=[...h.pos],drift=0;
 for(let i=0;i<n;i++){h.en=enMax(h);h.tired=false;const m=G.ents.find(e=>e.mon);m.pos=[h.pos[0]+400,0,h.pos[2]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ai=null;G.t=min(G.t,100);const s0=h.stum||0;T0+=dt;simStep(dt,{[h.id]:{...IDLE,yaw:dir,pitch:0,mx,mz,run}});
  dist_+=(h.pos[0]-p[0])*mx+(h.pos[2]-p[2])*mz;drift+=(h.pos[0]-p[0])*mz-(h.pos[2]-p[2])*mx;p=[...h.pos];if((h.stum||0)>s0+.5)st++;maxb=max(maxb,h.bal||0);
  if(h.state!='ok'){falls++;life+=maxLife(h)-h.life;reset();h.vel=[mx*4,0,mz*4]}}
 return{v:dist_/secs,st:st/secs,fall:falls/secs,falls,per10:falls/(dist_/10),drift:drift/secs,life,maxb,ft:footingOf(h),sp:heroStatsOf(h).speed.total}};return o.join(', ')})()`);
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
/* (the trial counts states other than ok; which mishap it was is read from the person) */
S.ev(`window.__run=(g,dir,ft,metres,run)=>{const h=G.me;let ank=0,head=0,slide=0,stum=0,v=0,n=0,m=0;const f0=fall;const F=slopeFoot;
 slopeFoot=(e,dt)=>{e.chl=0;e.chl=(1-ft/footingOf(e))/.28;const a=e.ank||0,s=e.stum||0,o=e.state,L=e.sld;F(e,dt);if(e!==h)return;if((e.ank||0)>a)ank++;else if(e.sld&&e.sld!==L)e.sld.a/hypot(1,1)&&(e.sld.t>1?slide++:head++);else if((e.stum||0)>s+.3)stum++};
 const dt=1/30,mx=sin(dir),mz=cos(dir);let guard=0;while(m<metres&&guard++<60){const r=__trial(g,dir,{},4,run);m+=max(0,r.v*4);n++;v=max(v,r.v);h.ank=0;h.sld=null;h.sfT=0}
 slopeFoot=F;return {ank,head,slide,stum,m,v,per:(ank+head+slide+stum)/(m/10)}};0`);
const show = (n, r) => console.log('     ' + n + ': ' + Math.round(r.m) + ' m, ankle ' + r.ank + ', headlong ' + r.head + ', slide ' + r.slide + ', stumble ' + r.stum + ', ' + (r.per * 100).toFixed(0) + '% per 10 m, best ' + r.v.toFixed(2) + ' m/s');
const go = (g, dir, ft, m, run = 1) => S.json(`__run(${g},${dir},${ft},${m},${run})`);
const D = Math.PI, U = 0, X = Math.PI / 2;
const fl = go(0, X, 1, 60), up = go(.45, U, 1, 60), dn2 = go(.25, D, 1.47, 40), dn = go(.45, D, 1, 160), ac = go(.45, X, 1, 160), acB = go(.45, X, 1.47, 160), wk = go(.45, X, .8, 60, 0);
for (const [n, r] of [['flat', fl], ['up', up], ['gently down, sure feet', dn2], ['down', dn], ['across', ac], ['across, the best footing', acB], ['walking across', wk]]) show(n, r);
ok(fl.per == 0 && up.per == 0, 'flat ground and uphill: never anything');
ok(up.v < fl.v * .9 && up.v > fl.v * .55, 'uphill only slower');
ok(dn2.v > fl.v * 1.04, 'downhill faster');
ok(dn.head >= 2 && dn.per > .15 && dn.per < .7, 'down a steep slope at a sprint: a good chance to go headlong');
ok(ac.ank >= 1 && ac.slide >= 1 && ac.per > .15 && ac.per < .7, 'along the side of one: ankles turn, feet go');
ok(acB.per < ac.per * .6, 'good footing helps a lot');
ok(wk.per == 0, 'at a walk nothing happens');
/* a turned ankle: no running, it heals by itself */
const A = S.json(`(()=>{const h=G.me;__run(0,0,1,10,1);h.ank=3;const o=[];for(let i=0;i<150;i++){h.en=100;simStep(1/30,{[h.id]:{...IDLE,yaw:0,pitch:0,mx:0,mz:1,run:1}});o.push([h.ank,hypot(h.vel[0],h.vel[2])])}return {hurt:o[60],well:o[149]}})()`);
ok(A.hurt[1] < 1.8 && A.hurt[1] > .8 && A.well[0] == 0 && A.well[1] > 4, 'a twisted ankle: a limp of ' + A.hurt[1].toFixed(1) + ' m/s, then running again');
/* the slide moves the body down the slope */
const L = S.json(`(()=>{const h=G.me,r=[];for(const g of [0,.45]){__run(g,0,1,5,1);h.pos=[0,terrainH(0,0),0];h.vel=[3,0,0];h.life=100;h.ground=true;setState(h,'ok');h.rig=new Rig(false);for(let i=0;i<10;i++)simStep(1/30,{[h.id]:{...IDLE,mx:1,mz:0,run:1}});const st=I=>{simStep(1/30,I);h.rig.update(h,1/30,surf)};for(let i=0;i<4;i++)st({[h.id]:{...IDLE,mx:1,mz:0,run:1}});const z=h.pos[2];fall(h,'trip');h.fallK=[1,-.05,g?-1.3:0];h.sld=g?{t:1.3,x:0,z:-1,a:12*g/hypot(1,g)}:null;for(let i=0;i<75;i++)st({});r.push(z-h.pos[2])}return r})()`);
ok(L[1] > L[0] + .6 && L[1] < 8, 'feet gone: the body slides ' + L[1].toFixed(1) + ' m down (on the flat ' + L[0].toFixed(1) + ')');
/* stamina */
const E = S.json(`[-2,-1,0,1,2,3].map(p=>{const h={...G.me,ap:{...G.me.ap,sta:p+2}};return enMax(h)})`);
console.log('     energy by stamina points: ' + E.map(v => v.toFixed(0)).join(' '));
ok(E[3] / E[2] > 1.25 && E[5] / E[2] > 1.8 && E[0] / E[2] > .8, 'every stamina point above average is felt');
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
