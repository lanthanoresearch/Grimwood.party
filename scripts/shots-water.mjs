// Water close-ups: boots the game headlessly, starts a solo night, poses the camera over the rivers, ponds and creeks
// and saves screenshots, then measures the water pass.
// Usage: node scripts/shots-water.mjs [outDir] [only=name,name]   env: W, H (viewport), Q=low|med|high, SEED
// Frames are driven by hand (window.__T stops the frame loop); T0 advances 1/60 s per frame so the ripples move.
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-water'); mkdirSync(out, {recursive: true});
const only = process.argv[3] ? process.argv[3].split(',') : null;
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: +(process.env.W || 640), height: +(process.env.H || 360)}});
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => (m.type() == 'error' || process.env.LOG) && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (process.env.Q) await E(`Q=QUAL['${process.env.Q}']`);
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
window.__nofire=()=>{PLIGHTS=PLIGHTS.filter(p=>p.id!=9999)};`);
console.log('rapids', await E(`JSON.stringify(__rv('rapid|chute'))`), 'bend', await E(`JSON.stringify(__bend())`));

const night = .5, dusk = .03;
const views = [
  /* the pond, a stone dropped in at the near edge, then someone wading across: five frames */
  {n: 'pond-seq0', t: night, set: `const P=__pond(),a=.7;__set({c:[P.x+Math.cos(a)*(P.R+6),P.L+1.8,P.z+Math.sin(a)*(P.R+6)],a:[P.x,P.L,P.z]});window.__P=P;
     waterSplash(P.x+Math.cos(a)*(P.R*.45),P.L,P.z+Math.sin(a)*(P.R*.45),.8,0,0);window.__wk=0`, frames: 6},
  ...[1, 2, 3, 4].map(k => ({n: 'pond-seq' + k, frames: 10, each: `const P=window.__P,u=(window.__wk++)/40-.5;waterDisturb(P.x+u*P.R*.9,P.z-P.R*.2+u*2,.9,.45)`})),
  /* the same pond from above (checks the near grid and the far mesh agree everywhere) */
  {n: 'pond-top', t: dusk, set: `const P=__pond();__set({c:[P.x+P.R*.3,P.L+26,P.z+P.R*.9],a:[P.x,P.L,P.z]})`, frames: 3},
  {n: 'pond-low', t: dusk, set: `const P=__pond(),a=.7;__set({c:[P.x+Math.cos(a)*(P.R+6),P.L+1.8,P.z+Math.sin(a)*(P.R+6)],a:[P.x,P.L,P.z]})`, frames: 3},
  ...(process.env.DBG ? [1, 2].map(k => ({n: 'pond-low-dbg' + k, pre: `WW.dbg=${k}`, set: `const P=__pond(),a=.7;__set({c:[P.x+Math.cos(a)*(P.R+6),P.L+1.8,P.z+Math.sin(a)*(P.R+6)],a:[P.x,P.L,P.z]})`, frames: 3})).concat([{n: 'pond-dbg-off', pre: 'WW.dbg=0'}]) : []),
  {n: 'rapid-close', t: night, set: `const [r,i]=__rv('rapid|chute',0);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+1.5,4,1.6,8,0))`, frames: 4},
  {n: 'rapid-medium', t: night, set: `const [r,i]=__rv('rapid|chute',0);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+9,22,7,10,0))`, frames: 4},
  {n: 'ford-shallow', t: night, set: `const [r,i]=__rv('ford',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+2,6,1.7,6,0))`, frames: 4},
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
  {n: 'falls-side', t: night, set: `const F=FALLS.parts[0],l=F.lip,d=F.dir,x=l[0]-d[0]*10-d[1]*(F.W*.5+7),z=l[2]-d[1]*10+d[0]*(F.W*.5+7);__set({c:[x,terrainH(x,z)+1.7,z],a:[l[0]+d[0]*12,l[1]-22,l[2]+d[1]*12]})`, frames: 4},
  {n: 'falls-front', t: night, set: `const F=FALLS.parts[0],l=F.lip,d=F.dir;__set({c:[l[0]+d[0]*38-d[1]*12,l[1]-12,l[2]+d[1]*38+d[0]*12],a:[l[0]+d[0]*4,l[1]-20,l[2]+d[1]*4]})`, frames: 4},
  {n: 'falls-dusk', t: dusk, set: `const F=FALLS.parts[FALLS.parts.length-1],l=F.lip,d=F.dir,x=l[0]-d[0]*12+d[1]*(F.W*.5+8),z=l[2]-d[1]*12-d[0]*(F.W*.5+8);__set({c:[x,terrainH(x,z)+1.7,z],a:[l[0]+d[0]*14,l[1]-26,l[2]+d[1]*14]})`, frames: 4},
  {n: 'overview', t: night, set: `const [r,i]=__rv('rapid|chute',1);__set(__vw(r,i,30,60,40,30,0))`, frames: 3},
  {n: 'dusk-rapid', t: dusk, set: `const [r,i]=__rv('rapid|chute',1);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+4,14,3,12,0))`, frames: 5},
  {n: 'dusk-pool', t: dusk, set: `const [r,i]=__rv('pool',2);const R=RIVERS[r];__set(__vw(r,i,R.WL[i]+2,-6,1.7,14,0))`, frames: 5},
];
for (const v of views) {
  if (only && !only.some(o => v.n.startsWith(o))) continue;
  const t0 = Date.now();
  if (v.pre) await E(v.pre);
  if (v.t != null) await E(`G.t=G.len*${v.t};G.warm=1`);
  if (v.set) await E('__evict();' + v.set);
  /* the canvas is read in the same task as the last frame (page screenshots stall under SwiftShader load) */
  const url = await E(`(__fr(${v.frames || 3}${v.each ? ',i=>{' + v.each + '}' : ''}),gl.canvas.toDataURL('image/png'))`);
  writeFileSync(`${out}/${v.n}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log('shot', v.n, Date.now() - t0, 'ms', await E(`JSON.stringify({tri:ST.tri,dc:ST.dc,near:WW.near.length/2,under:waterCamUnder().toFixed(2),cam:window.__cam.map(v=>+v.toFixed(1))})`));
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
