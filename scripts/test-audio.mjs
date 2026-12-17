// Audio verification. Nobody can listen in CI, so this measures instead.
//  1. Runs the sound lab in Node: every bank's peak, RMS, spectral centroid, duration, NaNs; writes a few raw sounds.
//  2. Boots the game headlessly and renders whole scenes through the real engine (buses, HRTF, reverb, limiter)
//     on an OfflineAudioContext, ticking audioTick between suspends exactly as the frame loop would.
//     Every scene is written to a WAV and measured: peak, RMS, loudness range, centroid, stereo correlation, clipping.
// Usage: node scripts/test-audio.mjs [outDir] [sceneFilter]      (default outDir .audio-audio)
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {runLab, stats, fft} from './audio-lab-node.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.audio-audio'); mkdirSync(join(out, 'lab'), {recursive: true});
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const fails = [];
const db = x => (20 * Math.log10(Math.max(1e-9, x))).toFixed(1);

function wav(path, chans, sr) {
  const n = chans[0].length, c = chans.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(chans[k][i] * 32767))), 44 + (i * c + k) * 2);
  writeFileSync(path, b);
}

/* ---- 1. the lab ---- */
if (!only || only.test('lab')) {
  console.log('== lab');
  const keep = /^(step_leaves|step_gravel|step_splash|mstep_r|snap_big|shot_rev|howl|snarl|roar|br_in_h_m|br_out_f_f|heart_lub|L_creek|L_crickets|L_torch|ir_cliff|ir_barn|sting_big|coyotes|owl|bird)$/;
  let secs = 0, bytes = 0;
  const {out: lab} = runLab(null, (n, i, x, ms) => {
    const s = stats(x, x.sr); secs += s.dur * s.ch; bytes += s.dur * s.ch * x.sr * 4;
    if (s.nan) fails.push(`lab ${n}[${i}]: ${s.nan} NaN samples`);
    if (s.peak > 1.0001) fails.push(`lab ${n}[${i}]: peak ${s.peak.toFixed(3)} > 1`);
    if (s.peak < 1e-4) fails.push(`lab ${n}[${i}]: silent`);
    if (Math.abs(s.dc) > .02) fails.push(`lab ${n}[${i}]: DC offset ${s.dc.toFixed(3)}`);
    if (i == 0 && keep.test(n)) wav(join(out, 'lab', n + '.wav'), x.ch || [x], x.sr);
  });
  console.log(`lab: ${Object.keys(lab).length} banks, ${secs.toFixed(0)} s of audio, ${(bytes / 1e6).toFixed(1)} MB`);
  if (bytes > 50e6) fails.push(`lab output too big for phones: ${(bytes / 1e6).toFixed(1)} MB`);
}

/* ---- 2. scenes through the engine ---- */
const SCENES = [
  // name, seconds, setup (runs once, may return a state object S), step (runs every 25 ms with t)
  {n: 'menu', dur: 16, menu: 1,
    setup: `return {S:window.__menuS}`, step: ``},
  {n: 'forest-run', dur: 18,
    setup: `const me=G.me,p=__find(r=>/dead|old|mixed|pine/.test(r.t),140);__load(p);me.pos=[p[0],terrainH(p[0],p[2]),p[2]];return {dir:norm([1,0,.3]),me}`,
    step: `const me=st.me,sp=t<8?4.6:t<12?1.6:0;me.vel=[st.dir[0]*sp,0,st.dir[2]*sp];me.pos=madd(me.pos,me.vel,dt);me.pos[1]=surf(me.pos[0],me.pos[2],me.pos[1]+1);if(t<8)me.en=max(5,100-t*12);
      if(sp>0&&(st.sn=(st.sn||0)+dt*sp/1.45)>=1){st.sn=0;sfx('step',me.pos,sp>3?1:.5,{s:surf.kind,id:me.id,mine:1})}
      S.ear=add(me.pos,[0,1.62,0]);S.fwd=st.dir`},
  {n: 'monster-approach', dur: 20,
    setup: `const me=G.me,p=__find(r=>/dead|old|mixed/.test(r.t),200);__load(p);me.pos=[p[0],terrainH(p[0],p[2]),p[2]];const m=monsters()[0]||G.ents.find(e=>e.mon);
      const a=[p[0]+85,0,p[2]+10];__load(a);m.pos=[a[0],terrainH(a[0],a[2]),a[2]];m.ai=null;S.mons=[m];S.ear=add(me.pos,[0,1.62,0]);S.fwd=norm(sub(m.pos,me.pos));S.fwd[1]=0;S.fwd=norm(S.fwd);return {m,me}`,
    step: `const m=st.m,to=sub(st.me.pos,m.pos),d=hypot(to[0],to[2]),sp=d<7?0:t<8?2:t<14?4.5:9;const dir=norm([to[0],0,to[2]]);m.vel=mul(dir,sp);m.pos=madd(m.pos,m.vel,dt);m.pos[1]=terrainH(m.pos[0],m.pos[2]);
      if(sp>0&&(st.sn=(st.sn||0)+dt*sp/(sp>5?3.2:2.2))>=1){st.sn=0;sfx('mstep',m.pos,sp>5?1:.1,{s:'earth',id:m.id})}
      if(t>=17&&!st.r){st.r=1;sfx('roar',m.pos,1,{id:m.id})}`},
  {n: 'gunshot-cliff', dur: 10,
    setup: `const C=CLIFFS[0];const a=C.a+C.hs*.3,r=C.R+C.up*40,p=[C.x+cos(a)*r,0,C.z+sin(a)*r];__load(p);const me=G.me;me.pos=[p[0],terrainH(p[0],p[2]),p[2]];S.ear=add(me.pos,[0,1.62,0]);S.fwd=norm([C.x+cos(a)*C.R-p[0],0,C.z+sin(a)*C.R-p[2]]);return {me}`,
    step: `if(t>=1&&!st.a){st.a=1;sfx('shot',st.me.pos,1,{sg:1,mine:1})}if(t>=5&&!st.b){st.b=1;sfx('shot',madd(st.me.pos,[-S.fwd[2],0,S.fwd[0]],90),1,{})}`},
  {n: 'dazed', dur: 10,
    setup: `const me=G.me,p=__find(r=>/pine|fir/.test(r.t),120);__load(p);me.pos=[p[0],terrainH(p[0],p[2]),p[2]];me.vel=[0,0,0];S.ear=add(me.pos,[0,1.62,0]);S.fwd=[1,0,0];return {me}`,
    step: `const me=st.me;if(t>=2&&!st.h){st.h=1;sfx('hurt',me.pos,1,{id:me.id});sfx('thud',me.pos,1);me.life=35}me.daze=t<2?0:max(0,.95-(t-2)*.11);me.dz=me.daze`},
  {n: 'surfaces', dur: 12,
    setup: `const me=G.me;me.vel=[0,0,0];S.mons=null;return {me,k:['leaves','needles','dirt','gravel','grass','mud','splash','wade','wood','rock','metal'],i:0}`,
    step: `if(t>=.3+st.i*1.05&&st.i<st.k.length){const s=st.k[st.i++];for(let j=0;j<2;j++)auPlay(auPick('step_'+s),{bus:'sfx',vol:.75*(AU_STEPV[s]||1),delay:j*.45,send:.3})}`},
  {n: 'campfire', dur: 10,
    setup: `let f=REGL.find(r=>r.t=='camp'&&campLit(r));const me=G.me;const p=f?fireP(f):[PLIGHTS[0].x,PLIGHTS[0].y,PLIGHTS[0].z];__load(p);me.pos=[p[0]+3,terrainH(p[0]+3,p[2]),p[2]];me.lt=me.lt||{id:9999};me.lt.lit=1;me.lt.k='torch';S.ear=add(me.pos,[0,1.62,0]);S.fwd=[-1,0,0];return {me}`,
    step: ``},
  {n: 'creek', dur: 10,
    setup: `const C=auWaters()[0],i=floor(C.pts.length/2),q=C.pts[i],q2=C.pts[i+1],me=G.me;__load([q[0],0,q[1]]);const n=norm([q2[1]-q[1],0,q[0]-q2[0]]);let r=1;while(r<30&&waterAt(q[0]+n[0]*r,q[1]+n[2]*r)!=null)r+=.5;const p=[q[0]+n[0]*(r+2.5),0,q[1]+n[2]*(r+2.5)];__load(p);me.pos=[p[0],terrainH(p[0],p[2]),p[2]];me.lt&&(me.lt.lit=0);S.ear=add(me.pos,[0,1.62,0]);S.fwd=mul(n,-1);return {me}`,
    step: ``},
  {n: 'dawn', dur: 12,
    setup: `G.t=G.len*.975;const me=G.me,p=__find(r=>/birch|mixed|old/.test(r.t),160);__load(p);me.pos=[p[0],terrainH(p[0],p[2]),p[2]];me.lt&&(me.lt.lit=0);S.ear=add(me.pos,[0,1.62,0]);S.fwd=[0,0,1];return {me}`,
    step: ``},
  {n: 'late-night-chase', dur: 16,
    setup: `G.t=G.len*.8;const me=G.me,p=__find(r=>/dead|pine/.test(r.t),260);__load(p);me.pos=[p[0],terrainH(p[0],p[2]),p[2]];me.lt&&(me.lt.lit=0);const m=monsters()[0];const a=[p[0]-30,0,p[2]];__load(a);m.pos=[a[0],terrainH(a[0],a[2]),a[2]];m.ai=null;S.mons=[m];S.fwd=[1,0,0];return {me,m,dir:[1,0,0]}`,
    step: `const me=st.me,m=st.m;me.vel=mul(st.dir,4.8);me.pos=madd(me.pos,me.vel,dt);me.pos[1]=terrainH(me.pos[0],me.pos[2]);me.en=max(0,100-t*9);me.life=60;
      const to=sub(me.pos,m.pos),d=hypot(to[0],to[2]);m.vel=mul(norm([to[0],0,to[2]]),d>8?6.5:0);m.pos=madd(m.pos,m.vel,dt);m.pos[1]=terrainH(m.pos[0],m.pos[2]);
      if((st.sn=(st.sn||0)+dt*4.8/1.45)>=1){st.sn=0;sfx('step',me.pos,1,{s:surf.kind,id:me.id,mine:1})}if((st.mn=(st.mn||0)+dt*m.vel[0]/3.2)>=1){st.mn=0;sfx('mstep',m.pos,1,{id:m.id})}
      S.ear=add(me.pos,[0,1.62,0]);if(t>=4&&!st.s){st.s=1;sfx('snap',m.pos,1)}`},
];

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 480, height: 270}});
const errs = [];
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror', e.message) });
p.on('console', m => { if (m.type() == 'error') { errs.push('console: ' + m.text()); console.error(m.text()) } });
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await p.waitForFunction(() => window.__E('AU.done'), null, {timeout: 180000});
await E('audioInit()');
/* helpers in the game scope: find a region of a kind at some distance, build the chunks around a point */
await E(`window.__find=(f,R)=>{let b=null,bd=1e9;for(const r of REGL){const d=abs(hypot(r.x,r.z)-R);if(f(r)&&!r.S&&d<bd&&rimDist(r.x,r.z)<-150){bd=d;b=r}}return b?[b.x,0,b.z]:[R,0,0]};
  window.__load=p=>{for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)chunk(floor(p[0]/CH)+i,floor(p[2]/CH)+j)};
  /* capture what the menu passes to audioTick */
  {const at=audioTick;audioTick=(dt,S)=>{window.__menuS=JSON.parse(JSON.stringify({...S,mons:null}));};draw(.02);audioTick=at}`);
/* the scene runner, inside the page */
await E(`window.__scene=async(dur,setup,step)=>{
  const sr=48000,off=new OfflineAudioContext(2,sr*dur,sr);AU.offline=1;auBuild(off);
  Object.assign(AUB,{next:0,hnext:0,ex:0,fear:0,hurt:0,dz:0,ring:0,under:0,wasUnder:0,deadT:0});Object.assign(AUM,{ten:0,seen:0,seenT:-1e9,first:0,mb:0,match:G.setup,wph:999});Object.assign(AUA,{owlT:0,gustT:3});AUE.t=-1;AU.probeT=0;
  const S={ear:G.me?add(G.me.pos,[0,1.62,0]):[0,60,0],fwd:[1,0,0],time:0,torch:0,dread:0,live:1,mons:G.phase=='play'?monsters():null};
  const st=eval('(S,dt)=>{'+setup+'}')(S,1/40)||{};if(st.S)Object.assign(S,st.S);
  const stepF=eval('(S,st,t,dt)=>{'+step+'}'),dt=1/40;
  for(let k=1;k*dt<dur-.01;k++)off.suspend(k*dt).then(()=>{const t=k*dt;S.time+=dt;if(G.phase=='play')G.t+=dt;stepF(S,st,t,dt);audioTick(dt,S);off.resume()});
  const buf=await off.startRendering();AU.offline=0;
  const enc=ch=>{const a=buf.getChannelData(ch),b=new Int16Array(a.length);let nan=0;for(let i=0;i<a.length;i++){const v=a[i];if(!isFinite(v)){nan++;continue}b[i]=Math.max(-32768,Math.min(32767,Math.round(v*32767)))}
    let s='';const u=new Uint8Array(b.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return [btoa(s),nan]};
  const [l,n0]=enc(0),[r,n1]=enc(1);let pk=0;for(let c=0;c<2;c++){const a=buf.getChannelData(c);for(let i=0;i<a.length;i++)pk=max(pk,abs(a[i]))}
  const em=[...AU.em.values()].map(e=>e.key+' d'+(e.v.pos?dist(e.v.pos,S.ear).toFixed(0):'-')+' w'+e.want.toFixed(2)+' occ'+(e.v.occ||1).toFixed(2)+' lp'+((e.v.olp||0)/1000).toFixed(1)+'k').join(', ');
  return {l,r,nan:n0+n1,pk,sr,em}}`);

function analyse(L, R, sr) {
  const n = L.length; let pk = 0, s = 0, clip = 0, lr = 0, ll = 0, rr = 0;
  for (let i = 0; i < n; i++) { const a = L[i], b = R[i]; pk = Math.max(pk, Math.abs(a), Math.abs(b)); s += a * a + b * b; if (Math.abs(a) > .995 || Math.abs(b) > .995) clip++; lr += a * b; ll += a * a; rr += b * b }
  /* loudness in 400 ms windows */
  const W = Math.floor(sr * .4), win = [];
  for (let o = 0; o + W <= n; o += W) { let e = 0; for (let i = o; i < o + W; i++) e += L[i] * L[i] + R[i] * R[i]; win.push(Math.sqrt(e / (2 * W))) }
  const ws = [...win].sort((a, b) => a - b), q = f => ws[Math.min(ws.length - 1, Math.floor(f * ws.length))];
  const st = stats(L, sr);
  return {peak: pk, rms: Math.sqrt(s / (2 * n)), clip, corr: lr / Math.sqrt(ll * rr || 1), lo: q(.1), hi: q(.95), max: ws[ws.length - 1], centroid: st.centroid, low: st.low, bands: st.bands, win};
}
const dec = s => { const u = Buffer.from(s, 'base64'), a = new Int16Array(u.buffer, u.byteOffset, u.length / 2), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 32767; return f };

/* menu first (the world is the menu's), then a solo night for the rest */
let inGame = false;
for (const sc of SCENES) {
  if (only && !only.test(sc.n)) continue;
  if (!sc.menu && !inGame) {
    await E(`SET.role='h';hostGame(1)`); await E(`$('bGo').click()`);
    for (let i = 0; i < 30 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;logic(.05)`);
    await E(`G.ents.forEach(e=>e.ai=null)`); inGame = true;
  }
  if (process.env.BUS) for (const bus of ['volAmb', 'volSfx', 'volVoice', 'volMusic']) {
    /* the same scene with one bus alone: how much each part contributes */
    await E(`for(const k of ['volAmb','volSfx','volVoice','volMusic'])S[k]=k=='${bus}'?undefined:0;Math.random=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7)`);
    const r = await p.evaluate(([d, a, s]) => window.__E('__scene')(d, a, s), [sc.dur, sc.setup, sc.step]);
    const A = analyse(dec(r.l), dec(r.r), r.sr);
    console.log(`  ${bus.padEnd(9)} rms ${db(A.rms)} dB  peak ${db(A.peak)}  p10..p95 ${db(A.lo)}..${db(A.hi)}  centroid ${A.centroid.toFixed(0)}  bands ${A.bands.map(x => (x * 100).toFixed(0)).join('/')}%`);
    await E(`for(const k of ['volAmb','volSfx','volVoice','volMusic'])delete S[k]`);
    if (inGame) await E(`hostGame(1);$('bGo').click();for(let i=0;i<30&&G.phase!='play';i++){G.ct=CUTL;logic(.05)}G.ents.forEach(e=>e.ai=null)`);
  }
  const t0 = Date.now(); if (process.env.V) console.log('render', sc.n);
  const r = await p.evaluate(([d, a, s]) => window.__E('__scene')(d, a, s), [sc.dur, sc.setup, sc.step]);
  const L = dec(r.l), R = dec(r.r), A = analyse(L, R, r.sr);
  wav(join(out, sc.n + '.wav'), [L, R], r.sr);
  const env = A.win.map(w => ' .:-=+*#%@'[Math.min(9, Math.max(0, Math.round((20 * Math.log10(w + 1e-9) + 60) / 6)))]).join('');
  console.log(`${sc.n.padEnd(18)} peak ${db(A.peak)} dB  rms ${db(A.rms)} dB  loud p10..p95 ${db(A.lo)}..${db(A.hi)} (max ${db(A.max)})  centroid ${A.centroid.toFixed(0)} Hz  bands <200/1k/4k/+ ${A.bands.map(x => (x * 100).toFixed(0)).join('/')}%  L/R corr ${A.corr.toFixed(2)}  clip ${A.clip}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (process.env.EM) console.log('  emitters: ' + r.em);
  if (process.env.V) console.log('  js heap ' + (await p.evaluate(() => performance.memory ? (performance.memory.usedJSHeapSize / 1e6).toFixed(0) : '?')) + ' MB, voices ' + await E('AU.vs.length'));
  console.log(`${''.padEnd(18)} |${env}|`);
  if (r.nan) fails.push(`${sc.n}: ${r.nan} NaN samples`);
  if (A.peak > .999) fails.push(`${sc.n}: peak ${A.peak.toFixed(3)} at full scale`);
  if (A.clip > r.sr * .002) fails.push(`${sc.n}: ${A.clip} samples at the clip point`);
  if (A.rms < 10 ** (-48 / 20)) fails.push(`${sc.n}: nearly silent (rms ${db(A.rms)} dB)`);
  if (A.lo < 10 ** (-70 / 20) && sc.n != 'surfaces') fails.push(`${sc.n}: drops to silence (p10 ${db(A.lo)} dB)`);
}
await b.close();
if (errs.length) fails.push(...new Set(errs));
if (fails.length) { console.error('FAILS:\n' + fails.join('\n')); process.exit(1) }
console.log('audio ok');
