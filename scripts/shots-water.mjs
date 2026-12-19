// Water close-ups: boots the game headlessly, starts a solo night, poses the camera over the rivers, ponds and creeks
// and saves screenshots, then measures the water pass.
// Usage: node scripts/shots-water.mjs [outDir] [only=name,name]   env: W, H (viewport), Q=low|med|high, SEED, DET, SETTLE,
//   VIEWR (view distance), VIEWS=views.mjs (another view list), RESUME=1
// Frames are driven by hand (window.__T stops the frame loop); T0 advances 1/60 s per frame so the ripples move.
// Every view first lets the water settle (env SETTLE, default 240 steps = 4 s of the environment and the ripple/foam
// simulation, without drawing the scene) and then draws its frames, so the shots show the water as a player sees it
// after standing there for a while, not the first frames after a camera jump (foam takes seconds to build or clear).
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-water'); mkdirSync(out, {recursive: true});
const only = process.argv[3] ? process.argv[3].replace(/^only=/, '').split(',') : null;
const errs = [];
/* (the JS heap is capped so the collector runs before the page grows to gigabytes: on a shared machine the browser is
   otherwise killed for memory; JSHEAP=mb to change it) */
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', ...(process.env.IPG ? ['--in-process-gpu'] : []), `--js-flags=--max-old-space-size=${+(process.env.JSHEAP || 1200)}`]});
const p = await b.newPage({viewport: {width: +(process.env.W || 640), height: +(process.env.H || 360)}});
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => (m.type() == 'error' || process.env.LOG) && errs.push('console: ' + m.text()));
/* DET=n: a fixed random source, so the match (and its world) is the same on every run */
await p.addInitScript(d => { window.__T = 1; if (d) { let x = +d; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) { x = (x * 1103515245 + 12345) >>> 0; a[i] = x >>> 24 } return a } } }, process.env.DET || '');
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
/* no sound (AUDIO=1 to keep it): headless, the audio graph grows the page by gigabytes and gets it killed for memory */
if (!process.env.AUDIO) await E(`audioInit=()=>{};0`);
if (process.env.Q) await E(`Q=QUAL['${process.env.Q}']`);
/* VIEWR=m: a shorter view distance for the close-ups (fewer terrain chunks to build after each jump: lighter and faster) */
if (process.env.VIEWR) await E(`Q.R=${+process.env.VIEWR};0`);
if (process.env.SEED) await E(`SEED=${+process.env.SEED}`);
await E(`SET.role='h';hostGame(1)`);
await E(`$('bGo').click()`);
for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;logic(.05)`);
console.log('phase', await E('G.phase'), 'rivers', await E('RIVERS.length'), 'ponds', await E('PONDS.length'));
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
/* camera helpers in the game scope:
   __rv(type,j)  -> [river, sample] in the middle of the j-th reach of that type (any river)
   __vw(ri,i,lat,back,h,look,lookLat) -> {c,a}: camera lat metres left of the centreline (negative: right), back metres
     upstream, h above the water (or the bank when that is higher); looking at the centreline 'look' metres downstream */
await E(`window.__cam=[0,60,0];window.__dir=[1,0,0];camFor=(e,dt)=>[window.__cam,window.__dir];$('hud').hidden=true;
window.__rv=(t,j=0)=>{const L=[];RIVERS.forEach((R,ri)=>R.reaches.forEach(r=>{if(t.split('|').includes(r.t))L.push([ri,Math.round((r.s0+r.s1)/2/RSTEP)])}));return L.length?L[j%L.length]:[0,RIVERS[0].n>>1]};
window.__vw=(ri,i,lat,back,h,look=0,ll=0)=>{const R=RIVERS[ri];i=clamp(i,0,R.n-1)|0;const k=clamp(i-Math.round(back/RSTEP),0,R.n-1),nx=-R.TZ[k],nz=R.TX[k];
 const cx=R.X[k]+nx*lat,cz=R.Z[k]+nz*lat,cy=Math.max(terrainH(cx,cz),R.L[k])+h;const j=clamp(i+Math.round(look/RSTEP),0,R.n-1);
 return {c:[cx,cy,cz],a:[R.X[j]-R.TZ[j]*ll,R.L[j],R.Z[j]+R.TX[j]*ll]}};
window.__pond=()=>PONDS.slice().sort((a,b)=>b.R-a.R)[Math.min(2,PONDS.length-1)];
window.__bend=()=>{let best=null,bv=0;RIVERS.forEach((R,ri)=>{for(let i=20;i<R.n-20;i++){const v=Math.abs(R.K[i])*(R.ED[i]?2:1)*(R.TY[i]==0||R.reaches?1:1);if(v>bv){bv=v;best=[ri,i]}}});return best};
window.__set=(v)=>{window.__cam=v.c;window.__dir=norm(sub(v.a,v.c))};
window.__fr=(n,f)=>{for(let i=0;i<n;i++){T0+=1/60;if(f)f(i);G.ents.forEach(e=>e.ai=null);draw(1/60)}};
/* the views jump across the world: drop the terrain chunks of the last one (the game does this after 900 frames) or memory runs out */
window.__evict=()=>{for(const[k,c]of chunks){if(c.gl){gl.deleteVertexArray(c.gl.va);gl.deleteBuffer(c.gl.vb)}chunks.delete(k)}tiles.clear()};
window.__nofire=()=>{PLIGHTS=PLIGHTS.filter(p=>p.id!=9999)};
/* a hunter's torch (the light 85-fx gives a held torch) at a point; one at a time */
window.__torch=(x,y,z)=>{FX.lights=FX.lights.filter(l=>!l.tq);FX.lights.push({p:[x,y,z],c:[17,7.2,2.3],r:29,t:1e9,tq:1})};window.__notorch=()=>{FX.lights=FX.lights.filter(l=>!l.tq)};
/* the water settling where the camera is: the environment, the ripple and foam simulation and the spray, without drawing */
window.__settle=(n,f)=>{for(let i=0;i<n;i++){T0+=1/60;if(f)f(i);if(wenvUpdate(window.__cam))wsimStep(window.__cam,T0);sprayStep(1/60)}};
/* a hunter running across a river at the camera's feet: the real body simulation drives the legs, wake and splashes
   (the input's move is in world axes: straight across the river, toward the far bank) */
window.__runner=(ri,i)=>{const R=RIVERS[ri],nx=-R.TZ[i],nz=R.TX[i],e=G.me,x=R.X[i]+nx*(R.WL[i]+2),z=R.Z[i]+nz*(R.WL[i]+2);
 G.ents.forEach(o=>{if(o!==e){o.pos=[o.pos[0]+300,0,o.pos[2]+300];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.ai=null}});
 e.pos=[x,surf(x,z,99),z];e.vel=[0,0,0];e.state='ok';e.ground=true;const y=Math.atan2(-nx,-nz);e.yaw=e.look=y;IN.yaw=y;IN.pitch=-.2;
 readInput=()=>({...IDLE,mx:-nx,mz:-nz,run:1,stance:0,yaw:IN.yaw,pitch:IN.pitch});if(typeof closeHow=='function'&&!$('how').hidden)closeHow(0);paused=false};
window.__follow=(back,up,side)=>{const e=G.me,c=Math.sin(e.yaw),s_=Math.cos(e.yaw);window.__cam=[e.pos[0]-c*back+s_*side,e.pos[1]+up,e.pos[2]-s_*back-c*side];window.__dir=norm(sub([e.pos[0],e.pos[1]+.6,e.pos[2]],window.__cam))};
/* a pond seen from its bank: the camera stands on the ground, never inside the bank */
window.__pondView=(P,a,r,h)=>{const x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r;return {c:[x,Math.max(P.L+h,terrainH(x,z)+1.65),z],a:[P.x,P.L,P.z]}};`);
console.log('rapids', await E(`JSON.stringify(__rv('rapid|chute'))`), 'bend', await E(`JSON.stringify(__bend())`));

const night = .5, dusk = .03, SETTLE = +(process.env.SETTLE || 240);
const views0 = [
  /* the pond, a stone dropped in at the near edge, then someone wading across: five frames */
  {n: 'pond-seq0', t: night, set: `const P=__pond(),a=.7;__set(__pondView(P,a,P.R*1.15+2.5,1.8));window.__P=P;__settle(${SETTLE});
     waterSplash(P.x+Math.cos(a)*(P.R*.55),P.L,P.z+Math.sin(a)*(P.R*.55),.8,0,0);window.__wk=0`, frames: 6, settle: 0},
  ...[1, 2, 3, 4].map(k => ({n: 'pond-seq' + k, frames: 14, settle: 0, each: `const P=window.__P,u=(window.__wk++)/56-.5;waterDisturb(P.x+u*P.R*.9,P.z-P.R*.2+u*2,.9,.45)`})),
  /* the same pond from above (checks the near grid and the far mesh agree everywhere) */
  {n: 'pond-top', t: dusk, set: `const P=__pond();__set({c:[P.x+P.R*.3,P.L+26,P.z+P.R*.9],a:[P.x,P.L,P.z]})`, frames: 3},
  {n: 'pond-low', t: dusk, set: `const P=__pond(),a=.7;__set(__pondView(P,a,P.R*1.15+2.5,1.8))`, frames: 3},
  {n: 'pond-night', t: night, set: `const P=__pond(),a=2.4;__set(__pondView(P,a,P.R*1.15+2,1.7))`, frames: 3},
  ...(process.env.DBG ? [1, 2].map(k => ({n: 'pond-low-dbg' + k, pre: `WW.dbg=${k}`, set: `const P=__pond(),a=.7;__set({c:[P.x+Math.cos(a)*(P.R+6),P.L+1.8,P.z+Math.sin(a)*(P.R+6)],a:[P.x,P.L,P.z]})`, frames: 3})).concat([{n: 'pond-dbg-off', pre: 'WW.dbg=0'}]) : []),
  {n: 'rapid-close', t: night, set: `const [r,i]=__rv('rapid|chute',0);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+1.5,4,1.6,8,0))`, frames: 4},
  {n: 'rapid-medium', t: night, set: `const [r,i]=__rv('rapid|chute',0);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+9,22,7,10,0))`, frames: 4},
  /* a hunter running straight across a ford, followed from behind, after the water has been running for seconds */
  {n: 'ford-wade', t: night, set: `const [r,i]=__rv('ford',0);__runner(r,i);__follow(3.6,2.1,.6)`, settle: 0, frames: 36, each: `logic(1/60);__follow(3.6,2.1,.6)`},
  ...(process.env.DBGW ? [1, 2, 3, 4, 5, 6].map(k => ({n: 'ford-dbg' + k, frames: 5, settle: 0, each: `logic(1/60);__follow(3.6,2.1,.6)`})) : []),
  {n: 'ford-wade2', frames: 30, settle: 0, each: `logic(1/60);__follow(3.6,2.1,.6)`},
  {n: 'ford-wade-side', frames: 2, settle: 0, each: `logic(1/60);const e=G.me;__set({c:[e.pos[0]+Math.cos(IN.yaw)*4.5,e.pos[1]+1.3,e.pos[2]-Math.sin(IN.yaw)*4.5],a:[e.pos[0],e.pos[1]+.4,e.pos[2]]})`},
  {n: 'ford-shallow', t: night, set: `const [r,i]=__rv('ford',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+2,6,1.7,6,0))`, frames: 4},
  /* (DBGF=1: the same ford without foam, then the foam/sim foam/turbulence channels as red/green/blue) */
  ...(process.env.DBGF ? [3, 4].map(k => ({n: 'ford-shallow-dbg' + k, pre: `WW.dbg=${k}`, settle: 0, frames: 2})).concat([{n: 'ford-dbg-off', pre: 'WW.dbg=0', frames: 0, settle: 0}]) : []),
  {n: 'pool-deep', t: night, set: `const [r,i]=__rv('pool',1);const R=RIVERS[r];__set(__vw(r,i,R.WR[i]*-1-2,8,1.8,10,0))`, frames: 4},
  {n: 'bend-eddy', t: night, set: `const [r,i]=__bend();const R=RIVERS[r],s=R.K[i]>0?-1:1;__set(__vw(r,i,s*((s>0?R.WL[i]:R.WR[i])+6),14,5,4,0))`, frames: 4},
  {n: 'torch', t: night, set: `const [r,i]=__rv('pool|run',2);const R=RIVERS[r],x=R.X[i]+(-R.TZ[i])*(R.WL[i]+1.2),z=R.Z[i]+R.TX[i]*(R.WL[i]+1.2);
     PLIGHTS.push({fire:1,x,z,y:terrainH(x,z),id:9999});__set(__vw(r,i,-R.WR[i]-3,-10,1.7,2,R.WL[i]))`, frames: 4},
  {n: 'footbridge', t: night, pre: `__nofire()`, set: `const c=RCROSS.find(c=>c.t=='bridge')||RCROSS[0];const R=c.R,i=Math.round(c.s/RSTEP);const ri=RIVERS.indexOf(R);
     __set(__vw(ri,i,-R.WR[i]-4,14,1.8,0,0))`, frames: 4},
  {n: 'fp-knee', t: night, set: `const [r,i]=__rv('ford',0);const R=RIVERS[r],v=__vw(r,i,0,3,0,5,0);waterSample(v.c[0],v.c[2],WQs,1);v.c[1]=R.L[i]-Math.max(WQs.d||.5,.3)+1.62;v.a[1]-=1.2;__set(v);
     window.__fp=[v.c[0],v.c[2]]`, frames: 8, each: `const f=window.__fp;waterDisturb(f[0]+.3,f[1]+.4,.5,.3)`},
  {n: 'underwater', t: night, set: `const [r,i]=__rv('pool',0);const R=RIVERS[r],v=__vw(r,i,0,4,0,6,0);v.c[1]=R.L[i]-.7;v.a[1]=R.L[i]-1.1;__set(v)`, frames: 4},
  {n: 'creek', t: night, set: `const C=CREEKS[0],P=C.pts,k=P.length>>1,a=P[k],q=P[k+2]||P[k-2];__set({c:[a[0]+3,Math.max(C.lvs[k]+1.7,terrainH(a[0]+3,a[1]+3)+1.6),a[1]+3],a:[q[0],C.lvs[k+2]??C.lvs[k],q[1]]})`, frames: 4},
  /* where a river pours over the rim: from beside the lip, and from out over the chasm */
  {n: 'falls-side', t: night, set: `const F=FALLS.parts[0],l=F.lip,d=F.dir,x=l[0]-d[0]*10-d[1]*(F.W*.5+7),z=l[2]-d[1]*10+d[0]*(F.W*.5+7);__set({c:[x,terrainH(x,z)+1.7,z],a:[l[0]+d[0]*14,l[1]-9,l[2]+d[1]*14]})`, frames: 4},
  {n: 'falls-front', t: night, set: `const F=FALLS.parts[0],l=F.lip,d=F.dir;__set({c:[l[0]+d[0]*38-d[1]*12,l[1]-12,l[2]+d[1]*38+d[0]*12],a:[l[0]+d[0]*4,l[1]-20,l[2]+d[1]*4]})`, frames: 4},
  {n: 'falls-dusk', t: dusk, set: `const F=FALLS.parts[FALLS.parts.length-1],l=F.lip,d=F.dir,x=l[0]-d[0]*12+d[1]*(F.W*.5+8),z=l[2]-d[1]*12-d[0]*(F.W*.5+8);__set({c:[x,terrainH(x,z)+1.7,z],a:[l[0]+d[0]*14,l[1]-26,l[2]+d[1]*14]})`, frames: 4},
  {n: 'overview', t: night, set: `const [r,i]=__rv('rapid|chute',1);__set(__vw(r,i,30,60,40,30,0))`, frames: 3},
  {n: 'dusk-rapid', t: dusk, set: `const [r,i]=__rv('rapid|chute',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+4,14,3,12,0))`, frames: 5},
  {n: 'dusk-pool', t: dusk, set: `const [r,i]=__rv('pool',2);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+2,-6,1.7,14,0))`, frames: 5},
];
/* VIEWS=file.mjs: a view list of its own (export default (night, dusk, SETTLE) => [...views]) instead of the one above;
   RESUME=1: a group of views (the name up to the first '-') already saved in outDir is skipped (after a browser crash) */
const {existsSync} = await import('node:fs');
let views = process.env.VIEWS ? (await import(resolve(process.env.VIEWS))).default(night, dusk, SETTLE) : views0;
if (process.env.RESUME) { const grp = n => n.split('-')[0]; views = views.filter(v => !views.filter(w => grp(w.n) == grp(v.n)).every(w => existsSync(`${out}/${w.n}.png`))) }
for (const v of views) {
  if (only && !only.some(o => v.n.startsWith(o))) continue;
  const t0 = Date.now();
  if (v.pre) await E(v.pre);
  if (v.t != null) await E(`G.t=G.len*${v.t};G.warm=1`);
  if (v.set) await E('__evict();' + v.set);
  if (v.settle ?? SETTLE) await E(`__settle(${v.settle ?? SETTLE})`);
  /* the canvas is read in the same task as the last frame (page screenshots stall under SwiftShader load) */
  const url = await E(`(__fr(${v.frames || 3}${v.each ? ',i=>{' + v.each + '}' : ''}),gl.canvas.toDataURL('image/png'))`);
  writeFileSync(`${out}/${v.n}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log('shot', v.n, Date.now() - t0, 'ms', await E(`JSON.stringify({tri:ST.tri,dc:ST.dc,near:WW.near.length/2,under:waterCamUnder().toFixed(2),cam:window.__cam.map(v=>+v.toFixed(1)),
    me:G.me.pos.map(v=>+v.toFixed(1)),st:G.me.state,wi:(w=>w?[+w.d.toFixed(2),+w.spd.toFixed(2)]:0)(waterInfo(G.me.pos[0],G.me.pos[2])),
    ...(${!!process.env.DBGW} ? {wsw: G.me.wsw, spray: SPRAY.length, ev: WATER_EV.length, wdq: WDQ.length, parts: FX && FX.parts ? FX.parts.length : -1, heap: performance.memory ? performance.memory.usedJSHeapSize / 1e6 | 0 : -1, chunks: chunks.size} : {})})`));
}
/* perf probe: the water pass alone, GPU synchronised (SwiftShader: relative numbers only) */
if (!only || only.includes('perf')) {
  const r = await E(`(()=>{const [r,i]=__rv('rapid|chute',0);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+2,6,1.7,8,0));const wp=waterPass;let acc=0,n=0;
    waterPass=(...a)=>{gl.finish();const t=performance.now();wp(...a);gl.finish();acc+=performance.now()-t;n++};
    const t=performance.now();__fr(6);const fr=(performance.now()-t)/6;waterPass=wp;return JSON.stringify({waterMs:(acc/n).toFixed(1),frameMs:fr.toFixed(1),quality:Object.keys(QUAL).find(k=>QUAL[k]===Q)})})()`);
  console.log('perf', r);
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
console.log('shots ok');
