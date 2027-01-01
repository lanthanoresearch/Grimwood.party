// The Shrike and the helicopter (54k-heli-air, owner message 404), in Node: its wind takes the wings out of hand, its blades kill, its
// hull is solid, its rope tangles for a moment, and nothing of it changes the helicopter; who hangs on the rope is knocked off by a
// body that hits harder than they hold, and not by a brush; any monster can tear down who is in reach; an AI keeps away.
// Usage: node scripts/test-heli-shrike.mjs [part=air,rope,reach,ai,hard,away]
import {nodeSim} from './lib-node-sim.mjs';
const PART = ((process.argv.find(a => a.startsWith('part=')) || '').slice(5) || 'air,rope,reach,ai,hard,away').split(','), P = k => PART.includes(k);
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x !== undefined ? '   ' + JSON.stringify(x) : '')); if (!c) bad++ };
const night = (kind, o = {}) => { const S = nodeSim({seed: 'HELP', land: 1, ai: 0, rand: 5, hunters: 2, monsters: 1, ...o}); S.ev(`G.setup.mode='reach';G.setup.flares=1;modeStart(G.setup);for(const h of hunters())h.ai=null;
  window.__f=heliSite(curStage().T[0]).f;window.__y=heliSite(curStage().T[0]).y;
  /* it hangs there with its rope down */window.__hov=()=>{if(!G.md.hl)heliStep(.01);Object.assign(G.md.hl,{k:'hover',i:0,i0:-1,t:G.t-20,T:900,rs:G.t-18,r:0,go:0,yb:.3,sn:0,up:[],ab:[]})};
  window.__m=monsters()[0];__m.ai=null;__m.mtype=${kind};__m.maxLife=round(monLife()*MTYPES[${kind}].life);__m.life=__m.maxLife;G.wakeT=0;
  window.__hang=(y)=>{__hov();const e=hunters()[1],h=G.md.hl;h.up=[];e.life=100;e.fl=0;e.out=0;e.dz=0;e.limb=[1,1,1,1];e.brk=[0,0,0,0];e.by=null;setState(e,'ok');const x=[e.id,G.t,__f[0]+1,__f[2]];h.up.push(x);let q=0;while(q<12&&heliRise(x,x[1]+q).p[1]-__f[1]<y)q+=.02;x[1]=G.t-q;heliPut(e,heliRise(x,G.t));return e};
  window.__freeze=e=>{const x=heliUp(e);if(x)x[1]+=1/60};
  window.__fly=(p,v)=>{const m=__m;setState(m,'ok');m.life=m.maxLife;m.anim=null;m.cd=0;m.pain=0;m.stag=0;m.slow=0;m.tanT=m.tanC=0;m.hkN=null;m.vic=null;m.pos=[...p];m.pos[1]-=flyMid;m.vel=[...v];m.ground=false;Object.assign(wingOf(m),wing0(),{air:1,k:1})};
  window.__step=(I={})=>{simStep(1/60,{[__m.id]:{...IDLE,yaw:__m.look||0,pitch:0,...I}})};
  window.__hub=()=>heliW(heliAt(G.t),heliDims().hub);0`); return S };
if (P('air')) {
  const S = night(3); S.ev('__hov();0');
  /* from above at full speed, straight down into the blades */
  let r = S.json(`(()=>{const P=()=>{const H=heliAt(G.t);return[H.p,H.R,H.v]},c=__hub();__fly(add(c,[2.5,14,0]),[0,0,0]);let i=0;while(i++<240&&alive(__m))__step({fd:[0,-1,0],run:1,pitch:-1.5});const a={dead:!alive(__m),t:i,out:hypot(__m.vel[0],__m.vel[2]),k:G.md.hl.k};const s=JSON.stringify(P()),q=JSON.stringify((()=>{const m=G.ents;G.ents=m.filter(e=>e!==__m);const r=P();G.ents=m;return r})());for(let j=0;j<600;j++)__step();a.down=__m.pos[1]-terrainH(__m.pos[0],__m.pos[2]);a.same=s==q&&a.k=='hover';return a})()`);
  ok(r.dead && r.out > 5, 'into the blades it is dead, and thrown', r); ok(r.same, 'the helicopter does not care'); ok(r.down < 2.5, 'it falls to the ground', r.down);
  /* level, at full speed, below it: thrown down and about, alive */
  const line = (dy, x0, o = '') => S.json(`(()=>{const c=__hub();__fly([c[0]-22,c[1]+${dy},c[2]${o}],[10,0,0]);const y0=__m.pos[1];let k=0,lo=0,w=0;for(let i=0;i<300&&alive(__m)&&__m.pos[0]<c[0]+22;i++){__step({fd:[1,0,0],run:1,yaw:PI/2});k=max(k,wingOf(__m).tan);lo=min(lo,__m.pos[1]-y0);w=max(w,abs(__m.vel[2]))}return{dead:!alive(__m),lo,w,k,air:wingOf(__m).air}})()`);
  r = line(-13, 0, '+3'); ok(!r.dead && r.lo < -3, 'flying through under it, its wind throws it down and about', r);
  r = S.json(`(()=>{const c=__hub();__fly([c[0]-22,c[1]-13,c[2]+3],[10,0,0]);G.md.hl.k='off';const y0=__m.pos[1];let lo=0;for(let i=0;i<300&&__m.pos[0]<c[0]+22;i++){__step({fd:[1,0,0],run:1,yaw:PI/2});lo=min(lo,__m.pos[1]-y0)}__hov();return lo})()`); ok(r > -1.2, 'with no helicopter there it flies straight on', r);
  /* into its side: fast a crash, slowly it is only pushed off; it is never inside */
  for (const [v, run, want] of [[11, 1, 1], [2, 0, 0]]) { r = S.json(`(()=>{const H=heliAt(G.t),n=norm([-H.R[0],0,-H.R[2]])/* (the side without the rope) */,a=add(heliW(H,[0,-.2,.6]),mul(n,${v > 5 ? 6 : 3.2}));const gu=heliGust;heliGust=()=>null;__fly(a,mul(n,-${v}));let inn=0,hit=0,near=99,v0=0;for(let i=0;i<120;i++){__step({fd:mul(n,-1),run:${run}});const q=heliBack(heliAt(G.t),add(__m.pos,[0,flyMid,0]));if(heliDims().box.some(b=>abs(q[0])<b[0]&&q[1]>b[1]&&q[1]<b[2]&&q[2]<b[3]&&q[2]>b[4]))inn++;hit=max(hit,wingOf(__m).hit);near=min(near,len(q));v0=max(v0,len(__m.vel))}heliGust=gu;return{inn,hit,near,v0,dead:!alive(__m)}})()`);
    ok(!r.inn && !r.dead && !!r.hit == !!want, want ? 'into its side at speed: a crash, and it falls' : 'slowly against its side: pushed off', r); }
  /* a dive through the wind is broken up */
  r = S.json(`(()=>{const c=__hub(),e=hunters()[1];e.pos=[__f[0]+1,__f[1],__f[2]];setState(e,'ok');e.life=100;__fly([c[0]+7.5,c[1]-4,c[2]],[0,0,0]);shrikeSet(__m,{dive:1,from:20,at:e.id});__m.dvF=0;__m.dvD=null;let t=0;for(let i=0;i<240;i++){__step();t=max(t,wingOf(__m).tan)}return{t,life:e.life,st:e.state,crash:__m.state,up:wingOf(__m).air}})()`);
  ok(r.t && r.life > 60, 'falling on somebody under it: the wind breaks the fall up', r);
}
if (P('rope')) {
  const S = night(3); S.ev('__hov();const gu=heliGust;0');
  let r = S.json(`(()=>{const gu=heliGust;heliGust=()=>null;const Q=heliRope(G.t),p=mix3(Q.top,Q.foot,.55);__fly([p[0]-5,p[1],p[2]],[10,0,0]);let t0=0,t1=0;for(let i=0;i<240;i++){__step({fd:[1,0,0],run:1,yaw:PI/2});if(wingOf(__m).tan){t0=t0||G.t;t1=G.t}}heliGust=gu;return{s:t1-t0,air:wingOf(__m).air,life:__m.life/__m.maxLife,st:__m.state,k:G.md.hl.k}})()`);
  ok(r.s > 1 && r.s < 1.7 && r.k == 'hover', 'a wing in the rope: out of hand for a moment, then it flies again', r);
  const hit = (v, y, arm = 1) => S.json(`(()=>{const gu=heliGust;heliGust=()=>null;const e=__hang(${y});e.limb[0]=${arm};const p=add(e.pos,[0,1,0]),n=[0,0,1],a=madd(p,n,-4);__fly(a,mul(n,${v}));let off=null,at=e.pos[1],seen=0,mx=0;const l0=e.life;for(let i=0;i<420;i++){__freeze(e);if(off==null)__m.vel=mul(n,${v});__step({fd:mul(n,${v}/10.7),run:1});if(off==null&&!heliUp(e)){off=len(e.vel);seen=G.t}if(off==null&&__m.pos[2]>p[2]+3)break;if(off!=null)mx=max(mx,(e.pos[2]-p[2]))}heliGust=gu;return{off,mx,st:e.state,y:e.pos[1]-terrainH(e.pos[0],e.pos[2]),lost:l0-e.life,how:e.lastHow}})()`);
  let a = hit(10, 9); ok(a.off > 3 && a.mx > 1.2 && a.y < 1 && a.lost > 20, 'its body at full speed into somebody on the rope: knocked off, thrown on the way it flew, and the fall hurts', a);
  a = hit(1.6, 9); ok(a.off == null, 'only brushed, they hold on', a); a = hit(1.9, 9, 0); ok(a.off != null, 'with one arm they do not', a);
  r = S.json(`(()=>{const e=__hang(20),x=heliUp(e);let q=0;while(heliRise(x,x[1]+q).in<=.05)q+=.02;x[1]=G.t-q;const p=heliRise(x,G.t).p;heliMeet(Object.assign(__m,{}),p,1/60);const gu=heliGust;__fly(add(p,[0,0,-.4]),[0,0,9]);const p0=[...__m.pos];__m.pos[2]+=.3;heliMeet(__m,p0,1/60);return !!heliUp(e)})()`); ok(r, 'who is going in at the door is out of its reach');
  r = S.json(`(()=>{const e=__hang(9);__fly(add(e.pos,[-9,6,0]),[0,0,0]);__m.look=PI/2;__m.pitch=-.5;__m.at=add(e.pos,[0,1,0]);__m.aimO=add(__m.pos,[0,1.3,0]);return diveAim(__m)===null})()`); ok(r, 'it does not fall on somebody who hangs in the air as if they stood');
}
if (P('reach')) for (const k of [0, 1, 2, 3]) {
  const S = night(k); S.ev('__hov();0'); const nm = ['Beast', 'Pale One', 'Skinwalker', 'Shrike'][k];
  const at = (y, I) => S.json(`(()=>{const e=__hang(${y}),m=__m;setState(m,'ok');m.life=m.maxLife;m.anim=null;m.cd=0;m.vic=null;Object.assign(wingOf(m),wing0());m.ground=true;m.pos=[e.pos[0],0,e.pos[2]-1.7];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.yaw=m.look=0;let r=0,st='';for(let i=0;i<70&&!r;i++){__freeze(e);__step({...${JSON.stringify(I)},atk:${I.atk ? '(i%30==2?1:0)' : 0},grab:${I.grab ? '(i%40==2?1:0)' : 0},yaw:0,pitch:.5});for(const q of G.ents)q.rig.update(q,1/60,surf);if(!heliUp(e)){r=1;st=e.state}}for(let i=0;i<40;i++)__step();return{r,st,by:e.by,now:e.state,life:round(e.life)}})()`);
  let a = at(1, {grab: 1}); ok(a.r && a.st == 'held', `${nm}: takes hold of somebody a metre up and has them`, a); a = at(1, {atk: 1}); ok(a.r, `${nm}: strikes them off the rope`, a); a = at(8, {grab: 1}); ok(!a.r, `${nm}: eight metres up they are out of reach from the ground`, a);
}
if (P('ai')) {
  const S = night(3, {hunters: 3}); S.ev(`__m.ai=mkMonAI(__m.id);for(const h of hunters()){h.pos=[__f[0]+2+h.id,__f[1],__f[2]+2];h.pos[1]=terrainH(h.pos[0],h.pos[2])}__fly(add(__f,[60,20,30]),[0,0,0]);0`);
  const r = S.json(`(()=>{let d=1e9,dn=0,air=0,tn=0;for(let i=0;i<60*150&&alive(__m);i++){if(i%600==0)for(const h of hunters()){h.life=100;h.out=0;if(h.state!='ok'&&h.state!='held')setState(h,'ok')}if(!G.md.hl||i%2400==0)__hov();__frame(1/60,{});const H=heliAt(G.t);if(H&&wingOf(__m).air){air++;d=min(d,dist(add(__m.pos,[0,1.3,0]),__hub()));}tn+=wingOf(__m).tan}return{d,air,tn,dead:!alive(__m),hl:G.md.hl.k}})()`);
  ok(!r.dead && r.d > S.json('heliDims().R') + 3 && r.air > 600, 'an AI keeps clear of it for two and a half minutes', r);
}
/* how often a player who steers all the time, and one who knows how far the wind throws them, hit somebody on the rope: very seldom, not never (message 405) */
if (P('hard')) {
  const S = night(3); S.ev('__hov();0'); const n = 20, go = (y, up) => S.json(`(()=>{let hit=0;for(let j=0;j<${n};j++){G.t+=.37;const e=__hang(${y}),a=j*2.4,c=add(e.pos,[0,1,0]);__fly(add(c,[sin(a)*26,4+${up}*.5,cos(a)*26]),[0,0,0]);for(let i=0;i<170;i++){__freeze(e);const p=add(__m.pos,[0,flyMid,0]),t=add(e.pos,[0,1+${up}*smooth(26,3,dist2(p,e.pos)),0]),d=norm(sub(t,p));__step({fd:d,run:1,fl:1,yaw:atan2(d[0],d[2]),pitch:asin(d[1])});if(!heliUp(e)){hit++;break}if(!alive(__m)||i>60&&dist(p,e.pos)>30)break}}return hit})()`);
  const plain = [8, 14, 20].map(y => go(y, 0)), best = [8, 14, 20].map(y => Math.max(...[2, 4, 6, 8].map(u => go(y, u))));
  ok(plain.reduce((a, b) => a + b) <= 3, 'straight at somebody on the rope through the wind: hardly ever', plain.map(v => v + ' of ' + n)); ok(Math.max(...best) >= 1 && Math.max(...best) <= n * .35, 'with the best aim: now and then, very hard', best.map(v => v + ' of ' + n));
}
/* full, it leaves, and is back over the flares with its rope after about a minute for those who are still there (message 405) */
if (P('away')) {
  const S = night(0, {hunters: 7}); const r = S.json(`(()=>{G.len=1e9;__m.pos[0]+=300;__hov();const h0=G.md.hl;hunters().forEach((e,j)=>{e.own='p'+e.id;const a=j*.9;e.pos=[__f[0]+sin(a)*4,0,__f[2]+cos(a)*4];e.pos[1]=terrainH(e.pos[0],e.pos[2])});hunters().slice(0,4).forEach(e=>{h0.ab.push(e.id);escape(e)});let go=0,back=0;const t0=G.t;for(let i=0;i<30*140&&!back;i++){simStep(1/30,{});for(const e of hunters()){e.life=100;if(e.state!='ok')setState(e,'ok')}const h=G.md.hl;if(!go&&h.k=='fly')go=G.t-t0;if(go&&h.k=='hover'&&h.rs)back=G.t-t0}return{go,back,n:hunters().filter(e=>!e.out).length,w:G.winner||null}})()`);
  ok(r.go > 0 && r.go < 8 && r.back - r.go > 45 && r.back - r.go < 85 && r.n == 3, 'full, it flies off, and is back for the others after about a minute', r);
}
console.log(bad ? bad + ' failed' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
