// Darkness and clouds: boots a solo night headlessly and shoots typical places (an open meadow looking
// across the map, dense forest, the ridge overlook, a campfire and a lamp) under a clear moon, a cloud
// edge passing and full overcast, with and without a torch, first and third person, the monster's
// night vision, a time-lapse of a cloud bank crossing the moon, the sunset and the dawn.
// Prints luminance per shot (0-255 sRGB luma: mean, percentiles, and the mean of the sky, horizon and
// ground thirds of the frame) so darkness is measured, not guessed.
// Usage: node scripts/shots-dark.mjs [outDir] [filter]   env: Q=low|med|high (default med), W, H, SEED
//   filter: only shots whose name contains it (comma-separated list allowed)
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-dark'); mkdirSync(out, {recursive: true});
const filt = (process.argv[3] || '').split(',').filter(Boolean);
const want = n => !filt.length || filt.some(f => n.includes(f));
const errs = [], stats = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', '--in-process-gpu']});
const p = await b.newPage({viewport: {width: +(process.env.W || 960), height: +(process.env.H || 540)}});
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
/* the same world every run (SEED): a seeded Math.random before the game loads */
await p.addInitScript(seed => { window.__T = 1; let s = seed | 0; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256 | 0; return a } }, +(process.env.SEED || 7));
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`Q=QUAL['${process.env.Q || 'med'}'];WX.settle=1;0`);/* eyes settled to the dark, as after half a minute */
if (await p.isVisible('#wY')) await E(`$('wY').click()`);

/* helpers inside the page: places, luminance */
await E(`(()=>{
 const near=(f)=>REGL.filter(f).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z));
 const g=(x,z,h=1.7)=>[x,terrainH(x,z)+h,z];
 /* a spot with no trunk within r metres (so a person and a camera fit) */
 const treeNear=(x,z)=>{let m=1e9;const cx=floor(x/CH),cz=floor(z/CH);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const t of chunk(cx+i,cz+j).trees)m=min(m,hypot(t.x-x,t.z-z));return m};
 const free=(x,z,r=3.5)=>{for(let k=0;k<400;k++){const a=k*2.4,d=k*.35,X=x+cos(a)*d,Z=z+sin(a)*d;if(treeNear(X,Z)>r&&waterAt(X,Z)==null)return[X,Z]}return[x,z]};
 window.__pl=n=>{
  if(n=='meadow'){const r=near(r=>r.t=='field')[0];const a=atan2(-r.x,-r.z);return{c:g(r.x-sin(a)*30,r.z-cos(a)*30),a:g(r.x+sin(a)*300,r.z+cos(a)*300,3)}}
  if(n=='forest'){const r=near(r=>['thicket','fir','pine'].includes(r.t)&&hypot(r.x,r.z)>200)[0];const[x,z]=free(r.x+7,r.z+3,3.2);return{c:g(x,z),a:g(x+53,z+37,1.2)}}
  if(n=='ridge'){let best=null,bh=1e9;for(let k=0;k<16;k++){const a=k/16*TAU,h=terrainH(sin(a)*260,cos(a)*260);if(h<bh){bh=h;best=a}}return{c:g(sin(best)*62,cos(best)*62),a:g(sin(best)*400,cos(best)*400,-12)}}
  if(n=='camp'){const r=near(r=>r.t=='camp')[0];r.lit=1;const f=fireP(r);return{c:g(f[0]+9,f[2]+4),a:[f[0],f[1]+.3,f[2]]}}
  if(n=='lamp'){const r=near(r=>r.t=='lamp')[0];const f=fireP(r);return{c:g(f[0]+12,f[2]-5),a:[f[0],f[1]-2,f[2]]}}
  if(n=='moon'){/* in the open, looking up toward the moon over the treeline */const r=near(r=>r.t=='field')[0];const c=g(r.x,r.z),m=env.moonD;return{c,a:[c[0]+m[0]*100,c[1]+m[1]*75,c[2]+m[2]*100]}}
  if(n=='far'){/* standing in the open, a campfire far off across the land */const r=near(r=>r.t=='camp')[0];r.lit=1;const f=fireP(r);const a=atan2(f[0],f[2]);return{c:g(f[0]-sin(a)*90,f[2]-cos(a)*90),a:[f[0],f[1]+1,f[2]]}}
  throw Error('no place '+n)};
 window.__lum=()=>{const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
  const L=new Float32Array(w*h),B=[0,0,0],N=[0,0,0];let s=0;for(let i=0;i<w*h;i++){const l=.2126*a[i*4]+.7152*a[i*4+1]+.0722*a[i*4+2];L[i]=l;s+=l;const y=(i/w|0)/h,k=y>.62?0:y>.4?1:2;B[k]+=l;N[k]++}
  const S=[...L].sort((x,y)=>x-y),q=f=>+S[min(S.length-1,floor(f*S.length))].toFixed(1);
  return{mean:+(s/L.length).toFixed(1),p10:q(.1),p50:q(.5),p90:q(.9),p99:q(.99),sky:+(B[0]/N[0]).toFixed(1),mid:+(B[1]/N[1]).toFixed(1),low:+(B[2]/N[2]).toFixed(1)}};
 window.__wx=()=>typeof WX=='object'?{mv:+(WX.mv??1).toFixed(2),mvA:+(WX.mvA??1).toFixed(2),vis:+(WX.vis??0).toFixed(0)}:{};
 return 0})()`);

async function shoot(n) {
  await p.screenshot({path: `${out}/${n}.png`, timeout: 400000});
  const s = {n, ...await E('__lum()'), ...await E('__wx()')};
  stats.push(s); console.log('shot', JSON.stringify(s));
}
async function startNight(role) {
  await E(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1)`); await p.waitForTimeout(300);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 60; i++) { await p.waitForTimeout(400); if (await p.isVisible('#hwS')) await E(`$('hwS').click()`); if (['cut', 'play'].includes(await E('G.phase'))) break; }
  await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');$('hud').hidden=true;0`);
}
const WEATHER = {clear: 1, mid: 'mid', over: 0};
/* pose and draw one view. mode: eye (a fixed camera, no light of your own), tp / fp (your own camera and
   your lit torch, third / first person), dark (tp with the torch out), mon (the monster, vision on) */
async function view(n, place, mode, weather, t = .45) {
  if (!want(n)) return;
  const t0 = Date.now();
  await E(`(()=>{const P=__pl('${place}'),me=G.me,c=P.c,a=P.a,D=norm(sub(a,c));G.t=G.len*${t};G.warm=1;
   if(typeof WX=='object')WX.force=${JSON.stringify(WEATHER[weather])};
   for(const e of G.ents){e.ai=null;if(e!==me&&dist(e.pos,c)<70){e.pos=[c[0]+400,0,c[2]+400];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.np=null}}
   const fx=c[0]-D[0]*${mode == 'mon' ? 3.5 : 2.6},fz=c[2]-D[2]*${mode == 'mon' ? 3.5 : 2.6};me.pos=[fx,terrainH(fx,fz),fz];me.vel=[0,0,0];
   IN.yaw=atan2(D[0],D[2]);IN.pitch=asin(D[1]);me.yaw=me.look=IN.yaw;CAMV.bp=null;CAMV.y=null;CAMV.h=null;CAMV.ho=null;CAMV.dst=3;
   if(me.mon){me.pow=1;me.eye=1}else{me.lt=me.lt||{id:G.nid++,k:'torch',fuel:TORCH_T};me.lt.lit=${mode == 'tp' || mode == 'fp' ? 1 : 0};me.lt.fuel=TORCH_T;me.tool=null;refreshHold(me)}
   S.fp=${mode == 'fp' ? 1 : 0};CAMV.force=${mode == 'eye' || mode == 'mon' ? `[${mode == 'mon' ? 'add(c,[0,1.4,0])' : 'c'},D,${mode == 'mon' ? .8 : .62}]` : 'null'};return 0})()`);
  for (let i = 0; i < 8; i++) await E(`G.ents.forEach(e=>{if(e!==G.me)e.ai=null});G.t=G.len*${t};tick(1/30);0`);
  await shoot(n);
  console.log('  ', n, Date.now() - t0, 'ms', await E(`JSON.stringify({st:G.me.state,p:G.me.pos.map(v=>+v.toFixed(1)),c:CAMV.pos.map(v=>+v.toFixed(1)),lt:G.me.lt&&G.me.lt.lit,ph:G.phase})`));
}

/* ---------------- the hunted ---------------- */
await startNight('h');
if (want('dusk')) { await E(`G.ct=10.5;tick(1/30);tick(1/30);0`); await shoot('dusk-sunset'); }
/* the opening: torches already burning in the first frame, and no flash when control starts (owner, message 64) */
if (want('open')) {
  for (const t of [.3, 4, 8, 11, 12.6, 13.3]) { await E(`G.ct=${t};tick(1/30);tick(1/30);0`); await shoot(`open-${String(t).replace('.', '_')}`) }
  await E(`G.ct=CUTL-.04;tick(1/30);0`); await shoot('open-play0');
  await E(`tick(1/30);tick(1/30);tick(1/30);0`); await shoot('open-play1');
  console.log('lit torches', await E(`hunters().filter(e=>e.lt&&e.lt.lit).length+' of '+hunters().filter(e=>e.lt).length`));
}
await E(`G.ct=CUTL;0`); for (let i = 0; i < 6 && await E('G.phase') != 'play'; i++) await E(`tick(.05);0`);
console.log('phase', await E('G.phase'));
for (const w of ['clear', 'mid', 'over']) {
  await view(`meadow-eye-${w}`, 'meadow', 'eye', w);
  await view(`forest-eye-${w}`, 'forest', 'eye', w);
  await view(`ridge-eye-${w}`, 'ridge', 'eye', w);
  await view(`forest-tp-${w}`, 'forest', 'tp', w);
  await view(`meadow-dark-${w}`, 'meadow', 'dark', w);
  await view(`sky-eye-${w}`, 'moon', 'eye', w);
}
/* the game setup's "How dark the night is" (31-weather darkLevel): Moonlit, Dark (the default), Very dark, Pitch black */
for (const lv of [0, 1, 2, 3]) if (want('level')) {
  await E(`DARK.force=${lv};0`);
  for (const [pl, w] of [['meadow', 'over'], ['forest', 'over'], ['meadow', 'clear']]) await view(`level${lv}-${pl}-eye-${w}`, pl, 'eye', w);
  await view(`level${lv}-forest-tp-over`, 'forest', 'tp', 'over');
  await E(`DARK.force=null;0`);
}
await view('forest-fp-over', 'forest', 'fp', 'over');
await view('forest-fp-clear', 'forest', 'fp', 'clear');
await view('camp-eye-over', 'camp', 'eye', 'over');
await view('camp-eye-clear', 'camp', 'eye', 'clear');
await view('lamp-eye-over', 'lamp', 'eye', 'over');
await view('far-eye-over', 'far', 'eye', 'over');
await view('far-eye-clear', 'far', 'eye', 'clear');
/* a cloud bank crossing the moon, on the match's own schedule: find when it next clears or closes here */
if (want('lapse') && await E(`typeof WX=='object'`)) {
  const P = await E(`(()=>{const P=__pl('meadow');WX.force=null;const c=P.c;let t0=G.len*.2,prev=wxMoonAt(c,t0);for(let t=t0;t<G.len*.9;t+=1){const v=wxMoonAt(c,t);if((prev<.5)!=(v<.5)){return{t,up:v>prev}}prev=v}return{t:-1}})()`);
  console.log('lapse edge at', JSON.stringify(P));
  if (P.t > 0) for (let i = 0; i < 10; i++) {
    const tt = P.t - 18 + i * 4;
    await view(`lapse-${String(i).padStart(2, '0')}`, 'meadow', 'eye', 'sched', `(${tt})/G.len`);
  }
}
if (want('dawn')) await view('dawn-eye', 'meadow', 'eye', 'clear', .99);
await E('toMenu()'); await p.waitForTimeout(1500);
/* ---------------- the monster ---------------- */
if (filt.length == 0 || want('mon')) {
  await startNight('m'); await E(`G.ct=CUTL;0`); for (let i = 0; i < 6 && await E('G.phase') != 'play'; i++) await E(`tick(.05);0`);
  for (const w of ['clear', 'over']) {
    await view(`mon-forest-${w}`, 'forest', 'mon', w);
    await view(`mon-meadow-${w}`, 'meadow', 'mon', w);
  }
}
writeFileSync(`${out}/stats.json`, JSON.stringify(stats, null, 1));
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
console.log('shots ok');
