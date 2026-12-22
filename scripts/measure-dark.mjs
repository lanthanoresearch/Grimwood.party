// How far can you make out a person at night? (docs/work/darkness.md, owner message 71: "you can't really see outside
// your little bubble"). Boots a solo night headlessly, stands a person (no light of their own) at growing distances in
// front of an observer, and measures how much that person changes the picture: the frame with them minus the same
// frame without them, over the third of their screen box that changed most (about the pixels the body covers). A
// person counts as "made out" while their silhouette differs from what is behind them by at least 4 levels of 255 on
// average (barely visible on a normal monitor in a dark room) and is at least 6 pixels tall. Per light condition (clear moon, half cloud, overcast) and observer light
// (none, holding a burning torch), in the open and in the forest. Prints a table and the mean frame luminance.
// Usage: node scripts/measure-dark.mjs [outDir] [w=640] [h=360]   env: Q=low|med|high (default med), SEED
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-dark/measure'); mkdirSync(out, {recursive: true});
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const W = +arg('w', 640), H = +arg('h', 360);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', '--in-process-gpu']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(seed => { window.__T = 1; let s = seed | 0; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256 | 0; return a } }, +(process.env.SEED || 7));
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`Q=QUAL['${process.env.Q || 'med'}'];WX.settle=1;0`);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`SET.role='h';SET.soloWho='ai';hostGame(1)`); await p.waitForTimeout(300);
await E(`$('bGo').click()`);
for (let i = 0; i < 60; i++) { await p.waitForTimeout(400); if (await p.isVisible('#hwS')) await E(`$('hwS').click()`); if (['cut', 'play'].includes(await E('G.phase'))) break }
await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');$('hud').hidden=true;window.__NOPOST=1;0`);
await E(`G.ct=CUTL;0`); for (let i = 0; i < 6 && await E('G.phase') != 'play'; i++) await E(`tick(.05);0`);

/* in the page: the places, posing, and the measurement */
await E(`(()=>{
 const treeNear=(x,z)=>{let m=1e9;const cx=floor(x/CH),cz=floor(z/CH);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const t of chunk(cx+i,cz+j).trees)m=min(m,hypot(t.x-x,t.z-z));return m};
 /* the observer and a direction with a clear, fairly flat line along the ground (no trunk within a metre of it):
    'open' in a thin wood (dead trees, rocks or scrub) with no tall grass to hide in, 'forest' between
    the trunks of a thick wood */
 window.__place=(n)=>{
  const len=n=='open'?66:44,cands=[];
  const rs=REGL.filter(r=>n=='open'?['rocks','dead','scrub'].includes(r.t):['fir','pine','old','mixed','thicket'].includes(r.t)).filter(r=>hypot(r.x,r.z)<700).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z)).slice(0,10);
  for(const r of rs)for(let k=0;k<40;k++){const a0=k*2.4,x0=r.x+cos(a0)*k*.8,z0=r.z+sin(a0)*k*.8;
   for(let q=0;q<24;q++){const t=q/24*TAU,dir=[sin(t),0,cos(t)];const x=x0,z=z0;
    if(treeNear(x,z)<2||waterAt(x,z)!=null||structAt(x,z))continue;const h0=terrainH(x,z),h1=terrainH(x+dir[0]*len,z+dir[2]*len);let ok=true,bump=0;
    for(let d=1;d<=len&&ok;d+=1){const X=x+dir[0]*d,Z=z+dir[2]*d;if(treeNear(X,Z)<1.2||waterAt(X,Z)!=null||structAt(X,Z))ok=false;bump=max(bump,abs(terrainH(X,Z)-lerp(h0,h1,d/len)))}
    if(ok&&abs(h1-h0)<len*.12)cands.push({o:[x,z],dir,bump:bump+abs(h1-h0)*.1})}
   if(cands.length>6)break}
  cands.sort((a,b)=>a.bump-b.bump);return cands.slice(0,14)};
 window.__pose=(pl,w,torch)=>{const me=G.me,T=hunters().find(h=>h!==me);WX.force=w;G.t=G.len*.45;
  for(const e of G.ents){e.ai=null;if(e!==me&&e!==T){e.pos=[pl.o[0]+500,0,pl.o[1]+500];e.pos[1]=terrainH(e.pos[0],e.pos[2])}}
  me.pos=[pl.o[0],terrainH(pl.o[0],pl.o[1]),pl.o[1]];me.vel=[0,0,0];IN.yaw=atan2(pl.dir[0],pl.dir[2]);IN.pitch=-.02;me.yaw=me.look=IN.yaw;S.fp=1;
  /* the eye: just in front of the observer's face, looking at chest height 20 m out (the observer's own torch, if lit, is held beside it) */
  const c=add(me.pos,[pl.dir[0]*.35,1.65,pl.dir[2]*.35]),X=pl.o[0]+pl.dir[0]*20,Z=pl.o[1]+pl.dir[2]*20;CAMV.force=[c,norm(sub([X,terrainH(X,Z)+1.1,Z],c)),.62];
  me.lt=me.lt||{id:G.nid++,k:'torch',fuel:TORCH_T};me.lt.lit=torch?1:0;me.lt.fuel=TORCH_T;me.tool=null;refreshHold(me);
  T.lt=null;T.tool=null;T.nvg=null;refreshHold(T);window.__tg=T;return 0};
 /* the target at distance d (or far away), a few frames to settle, then one frame drawn at a fixed time */
 window.__frame=(pl,d)=>{const T=__tg,P=d?[pl.o[0]+pl.dir[0]*d,0,pl.o[1]+pl.dir[2]*d]:[pl.o[0]-pl.dir[0]*300,0,pl.o[1]-pl.dir[2]*300];
  T.pos=[P[0],terrainH(P[0],P[2]),P[2]];T.vel=[0,0,0];T.yaw=T.look=atan2(-pl.dir[0],-pl.dir[2]);T.state='ok';
  for(let i=0;i<3;i++){G.ents.forEach(e=>e.ai=null);T0+=1/30;logic(1/30)}T0=1000;draw(0);/* the world steps without drawing; one frame is drawn */
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
  const L=new Float32Array(w*h);let s=0;for(let i=0;i<w*h;i++){L[i]=.2126*a[i*4]+.7152*a[i*4+1]+.0722*a[i*4+2];s+=L[i]}return{L,mean:s/(w*h),w,h}};
 /* the screen box a standing person at distance d covers */
 window.__box=(pl,d,w,h)=>{const c=CAMV.pos,D=CAMV.D,pr=q=>{const v=sub(q,c),z=dot(v,D);return[(.5+dot(v,CAMV.rt)/z/CAMV.hx*.5)*w,(.5+dot(v,CAMV.up)/z/CAMV.hy*.5)*h]};
  const X=pl.o[0]+pl.dir[0]*d,Z=pl.o[1]+pl.dir[2]*d,y=terrainH(X,Z),f=pr([X,y,Z]),t=pr([X,y+1.75,Z]),hh=max(1,t[1]-f[1]);return{x0:floor(f[0]-hh*.2),x1:ceil(f[0]+hh*.2),y0:floor(f[1]),y1:ceil(t[1]),hh}};
 /* the contrast of the person: the mean difference over the third of their box that changed most (about the pixels the
    body itself covers; the rest of the box is the background round them, or grass in front of them) */
 window.__measure=(pl,d)=>{const A=__frame(pl,d),bx=__box(pl,d,A.w,A.h),B=__frame(pl,0);const df=[];
  for(let y=max(0,bx.y0);y<=min(A.h-1,bx.y1);y++)for(let x=max(0,bx.x0);x<=min(A.w-1,bx.x1);x++){const i=y*A.w+x;df.push(abs(A.L[i]-B.L[i]))}
  df.sort((a,b)=>b-a);const k=max(1,floor(df.length/3));let s=0;for(let i=0;i<k;i++)s+=df[i];
  return{d,c:+(s/k).toFixed(2),px:+bx.hh.toFixed(0),mean:+A.mean.toFixed(1)}};
 return 0})()`);

/* looks=1: what you look like instead (owner, message 84: skin tone and clothes change how visible you are at night).
   The same person in the open, no light of their own, pale skin and pale clothes down to dark skin and dark clothes,
   under a clear moon and overcast: the contrast they make at 8, 15 and 25 m and how far they are made out. Prints a
   table; the darkness level can be set too (dark=0..3, the game setup's "How dark the night is"). */
if (arg('dark', '') !== '') await E(`DARK.force=${+arg('dark', 1)};0`);
if (arg('looks', '')) {
  const LOOKS = [['pale skin, pale clothes', {sk: 0, c1: 8, pc: 6}], ['pale skin, dark clothes', {sk: 0, c1: 11, pc: 7}],
    ['dark skin, pale clothes', {sk: 7, c1: 8, pc: 6}], ['dark skin, dark clothes', {sk: 7, c1: 11, pc: 7}]];
  let pl = null;
  for (const c of JSON.parse(await E(`JSON.stringify(__place('open'))`))) {
    const cs = JSON.stringify(c); await E(`window.DAY=1;__pose(${cs},1,0)`);
    const day = []; for (const d of [8, 20, 30]) day.push((await E(`__measure(${cs},${d})`)).c);
    await E(`window.DAY=0;0`); if (day.every(v => v >= 10)) { pl = cs; break }
  }
  const rows = [];
  for (const [wn, w] of [['clear moon', 1], ['overcast', 0]]) for (const [ln, ap] of LOOKS) {
    await E(`__pose(${pl},${w},0);__tg.ap=cleanAp({...__tg.ap,f:0,hat:0,...${JSON.stringify(ap)}});0`);
    const pts = []; let far = 0, miss = 0;
    for (const d of [5, 8, 11, 15, 20, 25, 33, 42, 52]) {
      const m = await E(`__measure(${pl},${d})`); pts.push(m);
      if (m.c >= 4 && m.px >= 6) { far = d; miss = 0 } else if (++miss >= 2) break;
      if (d == 8 || d == 15) { await E(`__frame(${pl},${d});0`); await p.screenshot({path: `${out}/look-${wn.replace(' ', '-')}-${ln.replace(/[ ,]+/g, '-')}-${d}m.png`}) }
    }
    const at = d => (pts.find(q => q.d == d) || {c: 0}).c;
    rows.push({light: wn, look: ln, seenTo: far, c8: at(8), c15: at(15), c25: at(25)});
    console.log(`${wn.padEnd(11)} ${ln.padEnd(24)} made out to ~${String(far).padStart(2)} m   contrast 8 m ${at(8)}  15 m ${at(15)}  25 m ${at(25)}`);
  }
  writeFileSync(`${out}/looks.json`, JSON.stringify(rows, null, 1));
  await b.close();
  if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1) }
  console.log('measure ok'); process.exit(0);
}
/* quick=1: fewer distances and no half cloud (a loaded machine); places=open,forest picks the places */
const QUICK = !!arg('quick', ''), DIST = QUICK ? [4, 8, 12, 18, 26, 36, 50, 65] : [3, 5, 8, 11, 15, 20, 26, 33, 42, 52, 65, 80];
const rows = [];
for (const place of arg('places', 'open,forest').split(',')) {
  /* bushes, saplings and grass are not in the trunk test: the first line along which a person shows plainly in daylight
     at every distance is the one measured */
  let pl = null;
  for (const c of JSON.parse(await E(`JSON.stringify(__place('${place}'))`))) {
    const cs = JSON.stringify(c);
    await E(`window.DAY=1;__pose(${cs},1,0)`);
    const day = [];
    for (const d of [6, 12, 20, 30, 42, ...(place == 'open' ? [56] : [])]) day.push((await E(`__measure(${cs},${d})`)).c);
    await E(`window.DAY=0;0`);
    console.log('  ', place, 'line', c.o.map(v => v.toFixed(0)).join(','), 'daylight contrast', day.join(' '));
    if (day.every(v => v >= 10)) { pl = cs; break }
  }
  if (!pl) { console.log('no clear line found in the', place); continue }
  for (const [wn, w] of [['clear moon', 1], ...(QUICK ? [] : [['half cloud', .5]]), ['overcast', 0]]) for (const torch of [0, 1]) {
    const t0 = Date.now();
    await E(`__pose(${pl},${w},${torch})`);
    let far = 0, miss = 0; const pts = [];
    for (const d of DIST) {
      const m = await E(`(()=>{const r=__measure(${pl},${d});return r})()`);
      pts.push(m);
      const seen = m.c >= 4 && m.px >= 6;
      if (seen) { far = d; miss = 0 } else if (++miss >= 2) break;
      if ([8, 15, 26, 42].includes(d)) { await E(`__frame(${pl},${d});0`); await p.screenshot({path: `${out}/${place}-${wn.replace(' ', '-')}-${torch ? 'torch' : 'dark'}-${d}m.png`}) }
    }
    const row = {place, light: wn, own: torch ? 'torch' : 'none', seenTo: far, mean: pts[0].mean, pts: pts.map(q => `${q.d}m:${q.c}(${q.px}px)`).join(' ')};
    rows.push(row);
    console.log(`${place.padEnd(7)} ${wn.padEnd(11)} ${(torch ? 'torch' : 'no light').padEnd(9)} made out to ~${String(far).padStart(2)} m   frame mean ${pts[0].mean}   contrast ${row.pts}   (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
}
writeFileSync(`${out}/measure.json`, JSON.stringify(rows, null, 1));
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1) }
console.log('measure ok');
