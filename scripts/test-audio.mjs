// How loud, how harsh, how clean: whole scenes of the game played through its own sound engine into a file and measured. Nobody
// can listen here, so this says in numbers what an ear would complain about: clipping, silence, too loud, too much hiss.
// It works on any build of the game (the engine is given an OfflineAudioContext for its AudioContext), so two builds can be compared.
// Usage: node scripts/test-audio.mjs [--with <folder of another build>] [--out <folder for WAVs>] [--lab] [scene names...]
//   --part <amb | sfx | voice | music>: that part of the mixer alone
//   --lab: with the synthesized sounds only, as when the recordings do not come
import {createRequire} from 'node:module'; import {mkdirSync, writeFileSync} from 'node:fs'; import {dirname, join, resolve} from 'node:path'; import {fileURLToPath} from 'node:url';
import {fft} from './audio-lab-node.mjs';
const {chromium} = createRequire(import.meta.url)('playwright'), root = join(dirname(fileURLToPath(import.meta.url)), '..'), SR = 48000;
const arg = [], opt = {}; for (let a = process.argv.slice(2), i = 0; i < a.length; i++) a[i] == '--with' ? opt.with = resolve(a[++i]) : a[i] == '--part' ? opt.part = a[++i] : a[i] == '--out' ? opt.out = resolve(a[++i]) : a[i] == '--lab' ? opt.lab = 1 : arg.push(a[i]);

/* the scenes. set: once, before; step: 40 times a second with t. me: you, m: the creature, at(d): d metres ahead of you */
const WALK = `me.vel=[0,0,-SP];if((st.n=(st.n||0)+dt*SP/(SP>3?1.45:.8))>=1){st.n=0;sfx('step',me.pos,SP>3?1:.5,{s:'leaves',id:me.id,mine:1})}`;
const RUNS = `st.d=max(DMIN,(st.d??D0)-dt*V);m.pos=at(st.d);m.vel=[0,0,st.d>DMIN?V:0];if(st.d>DMIN&&(st.k=(st.k||0)+dt*V/3.2)>=1){st.k=0;sfx('mstep',m.pos,1,{s:'leaves',id:m.id})}`;
const SCENES = {
  menu: {dur: 20, menu: 1},
  still: {dur: 14, wx: {w: .3}},
  windy: {dur: 14, wx: {w: .85}},
  rain: {dur: 12, wx: {w: .45, r: .9, wet: 1}},
  calm: {dur: 14, wx: {w: 0, calm: 1, hush: 1}},
  walk: {dur: 12, wx: {w: .3}, step: WALK.replaceAll('SP', '1.8')},
  run: {dur: 12, wx: {w: .3}, step: WALK.replaceAll('SP', '4.6') + `me.en=max(5,100-t*10)`},
  chase: {dur: 14, wx: {w: .3}, step: WALK.replaceAll('SP', '4.6') + `me.en=max(5,60-t*5);` + RUNS.replaceAll('DMIN', '6').replaceAll('D0', '45').replaceAll('V', '5') + `;if(t>9&&!st.r){st.r=1;sfx('roar',m.pos,1,{id:m.id})}`},
  attack: {dur: 10, wx: {w: .3}, step: `m.pos=at(3);[[1,'leap'],[1.4,'growl'],[1.6,'latch'],[1.9,'scream',1],[2.6,'rip'],[3.2,'crunch'],[4,'hurt',1],[4.6,'stab'],[5,'mdown'],[6,'scream',1],[7,'fall']].forEach(([a,n,v],i)=>{if(t>a&&(st.i||0)<=i){st.i=i+1;sfx(n,v?me.pos:m.pos,1,{id:v?me.id:m.id,mine:v?1:0})}})`},
  guns: {dur: 9, wx: {w: .3}, step: `if(t>1&&!st.a){st.a=1;sfx('shot',me.pos,1,{mine:1})}if(t>3.5&&!st.b){st.b=1;sfx('shot',me.pos,1,{sg:1,mine:1})}if(t>6&&!st.c){st.c=1;sfx('shot',at(110),1,{})}`},
  /* at the rapids, and somebody goes in: splash, wading, swimming, under and up again */
  water: {dur: 14, wx: {w: .3}, water: 1, step: `if(typeof AUE=='undefined'||AUE.w.open>=0)[[3,'splash',.6],[4,'wade',.5],[4.7,'wade',.6],[6,'splash',1.6],[7.5,'swim',.6],[8.6,'swim',.6],[10,'plunge',1],[11,'bubbles',.7],[12.2,'gasp',.8]].forEach(([a,k,s],i)=>{if(t>a&&(st.i||0)<=i){st.i=i+1;WATER_EV.push({t:k,x:me.pos[0]+2,y:me.pos[1],z:me.pos[2]-3,s})}})`},
  /* it stands still in the dark, twelve metres off, and does nothing: the uneasy music alone tells you */
  stalk: {dur: 24, wx: {w: .15}, step: `m.pos=at(12);m.vel=[0,0,0];if(t>8){m.pos=at(max(7,12-(t-8)*.6));m.vel=[0,0,.6]}`},
  /* a strike close by in a storm, one far off */
  storm: {dur: 16, wx: {w: .9, r: .9, wet: 1}, step: `if(!st.a){st.a=1;WXN.bolts=[{t:G.t+1,d:500,a:1,k:1},{t:G.t+3,d:2600,a:2,k:.6}]}`},
  everything: {dur: 9, wx: {w: .9, r: .8, wet: 1}, step: `m.pos=at(3);if((st.q=(st.q||0)+dt)>.12){st.q=0;const L=['roar','scream','shot','snap','growl','hurt','mstep','land','thunder'];sfx(L[(st.j=(st.j||0)+1)%L.length],at(2+st.j%5),1,{id:st.j,sg:1})}`},
};
/* in the page: everything a scene needs, on an engine of its own */
const RUNNER = `window.__scene=async(q)=>{
  /* the same dice for every build */
  let sd=7;const R0=Math.random;Math.random=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const off=new OfflineAudioContext(2,${SR}*q.dur,${SR}),go=off.resume.bind(off);Object.defineProperty(off,'state',{get:()=>'running'});off.resume=()=>Promise.resolve();
  const AC=window.AudioContext;window.AudioContext=function(){return off};AU.ctx=null;AU.L=AU.rv=null;AU.st=-1e9;AU.wp=20;AU.irBusy=0;if(typeof WAU!='undefined'){WAU.ready=0;WAU.voices=[];WAU.gen=null;WAU.t=-9;WATER_EV.length=0}if(!AU.bus)AU.vs=[];audioInit();window.AudioContext=AC;
  if(typeof AUB!='undefined'){Object.assign(AUB,{next:0,hnext:0,ex:0,fear:0,hurt:0,dz:0,ring:0,deadT:0});Object.assign(AUM,{ten:0,seen:1,st:-1e9,wph:20,mb:0,bed:1.5,deep:5,air:9,note:7,pair:0})}
  WXN.force=q.wx?{w:.3,r:0,f:0,calm:0,hush:0,wet:0,shut:0,fl:0,...q.wx}:null;WXN.nowT=null;WXN.bolts=[];
  const gt=G.t,me=G.me,m=G.phase=='play'?monsters()[0]:null,back=me&&[...me.pos];
  if(q.water){let b=null;for(let a=0;a<6.2&&!b;a+=.3)for(let r=60;r<900&&!b;r+=60)b=waterFlowSources(cos(a)*r,sin(a)*r,60).find(s=>s.kind=='rapids')||null;if(b)me.pos=[b.x+5,b.y+.6,b.z+3];else throw new Error('no rapids')}
  const ear=me?add(me.pos,[0,1.62,0]):[0,terrainH(0,0)+2,0],st={},dt=1/40;
  const at=d=>{const x=me.pos[0]+d*.3,z=me.pos[2]-d*.95;return[x,terrainH(x,z),z]};if(me){me.vel=[0,0,0];me.en=100;me.life=100;if(me.lt)me.lt.lit=0}if(m)m.pos=at(300);
  const step=eval('(st,t,dt,me,m,at)=>{'+(q.step||'')+'}');
  for(let k=1;k*dt<q.dur-.01;k++)off.suspend(k*dt).then(()=>{try{const t=k*dt;/* the night's own clock runs with it: the gusts go by it */G.t=100+t;T0=t;step(st,t,dt,me,m,at);
    let dread=0;if(m){const d=dist(m.pos,me.pos),v=hypot(m.vel[0],m.vel[2]);dread=smooth(34,5,d)*(v>4||d<9?1:.35);if(d>200)dread=0}
    audioTick(dt,{ear,fwd:norm([.3,0,-.95]),time:t,torch:0,dread,live:1,mons:m?[m]:null});if(q.water)waterAudioTick(ear)}catch(e){window.__err=e.stack}finally{go()}});
  const b=await off.startRendering();Math.random=R0;AU.ctx=null;G.t=gt;if(back)me.pos=back;if(window.__err)throw new Error(window.__err);
  const enc=i=>{const u=new Uint8Array(b.getChannelData(i).buffer);let s='';for(let k=0;k<u.length;k+=32766)s+=btoa(String.fromCharCode.apply(null,u.subarray(k,k+32766)));return s};return[enc(0),enc(1)]};0`;

async function build(dir) {
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files']});
  const p = await b.newPage({viewport: {width: 320, height: 180}}), errs = [];
  p.setDefaultTimeout(600000); p.on('pageerror', e => errs.push(e.message)); p.on('crash', () => { console.log('Target crashed'); process.exit(1) });
  /* the same night every time: the seed of the woods, the people and the spot come from these dice */
  await p.addInitScript(() => { let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647; window.__dice = n => { s = n }; Math.random = R; crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = R() * 4294967296; return a }; crypto.randomUUID = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (R() * 16 | 0).toString(16)) });
  await p.addInitScript(l => { window.__T = 1; if (l) window.__noRec = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} }, opt.lab);
  await p.goto('file://' + dir + '/index.html'); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s), till = s => p.waitForFunction(s => window.__E(s), s, {polling: 500});
  await E(`audioInit();if(typeof auRecWant!='undefined'&&!window.__noRec)for(const g in AU_REC)auRecWant(g);0`); await till('AU.done?1:0'); if (!opt.lab) await till(`typeof AU_REC=='undefined'||Object.keys(AU_REC).every(g=>AU.recOn&&AU.recOn[g])?1:0`);
  await E(`try{AU.ctx.close()}catch(e){};` + RUNNER);
  if (opt.part) await E(`for(const k in AU_BUS)if(k!='${opt.part}')AU_BUS[k][1]=0;0`);
  let night = 0;
  return {errs, close: () => b.close(), async scene(n) {
    const q = SCENES[n];
    if (!q.menu && !night) {
      await E(`__dice(11);SET.role='h';SET.soloWho='ai';hostGame(1);0`); await p.waitForTimeout(500); await E(`__dice(11);$('bGo').click();0`);
      for (let i = 0; i < 60 && await E('G.phase') != 'play'; i++) await E(`if(G.phase=='cut')G.ct=CUTL;logic(.05);0`);
      /* somewhere in the woods, away from water, walls and fires, and by itself */
      await E(`G.ents.forEach(e=>e.ai=null);{let b=null;for(const r of REGL)if(!b&&!r.S&&/dead|old|mixed|pine|fir/.test(r.t)&&hypot(r.x,r.z)>90&&rimDist(r.x,r.z)<-90&&waterAt(r.x,r.z)==null)b=r;const x=b?b.x:80,z=b?b.z:0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)chunk(floor(x/CH)+i,floor(z/CH)+j);G.me.pos=[x,terrainH(x,z),z]}0`); night = 1;
    }
    const [l, r] = await p.evaluate(q => window.__E('__scene')(q), q), dec = s => { const u = Buffer.from(s, 'base64'); return new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)) };
    return measure(dec(l), dec(r));
  }};
}

/* above this the end of the mixer bends the wave (64-audio-engine AU_LIM.knee) */
const KNEE = .85;
/* loudness as an ear weighs it (K-weighting, ITU BS.1770, at 48 kHz) */
function kweight(x) {
  const bi = (x, b0, b1, b2, a1, a2) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v } return y };
  return bi(bi(x, 1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, .73248077421585), 1, -2, 1, -1.99004745483398, .99007225036621);
}
function measure(L, R) {
  const n = L.length, a = kweight(L), b = kweight(R), W = SR * .4, win = []; let pk = 0, bad = 0, flat = 0, bent = 0;
  for (let i = 0; i < n; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (!(v < 1e3)) bad++; else { if (v > pk) pk = v; if (v > KNEE) bent++ } }
  /* tops cut off flat: three samples in a row at exactly the same loud level never happen in sound that was left whole */
  for (const x of [L, R]) for (let i = 2; i < n; i++) if (Math.abs(x[i]) > .25 && Math.abs(x[i] - x[i - 1]) < 2e-6 && Math.abs(x[i] - x[i - 2]) < 2e-6) flat++;
  for (let o = SR / 2; o + W <= n; o += W / 4) { let e = 0; for (let i = o; i < o + W; i++) e += a[i] * a[i] + b[i] * b[i]; win.push(-.691 + 10 * Math.log10(e / W + 1e-12)) }
  const s = [...win].sort((x, y) => x - y), mean = 10 * Math.log10(win.reduce((t, v) => t + 10 ** (v / 10), 0) / win.length);
  /* the spectrum, averaged over the scene: share above 8 kHz and above 4, how flat (1: white noise) from 200 Hz to 10 kHz */
  const N = 4096, P = new Float64Array(N / 2); for (let o = SR / 2; o + N <= n; o += N * 2) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (L[o + i] + R[o + i]) * .5 * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let k = 1; k < N / 2; k++) P[k] += re[k] ** 2 + im[k] ** 2 }
  const sum = (f0, f1) => { let t = 0; for (let k = Math.ceil(f0 * N / SR); k < Math.min(N / 2, f1 * N / SR); k++) t += P[k]; return t }, all = sum(20, 24000); let lg = 0, m = 0; for (let k = Math.ceil(200 * N / SR); k < 10000 * N / SR; k++) { lg += Math.log(P[k] + 1e-30); m++ }
  return {L, R, pk, bad, flat, bent: bent / n, lufs: mean, lo: s[Math.floor(s.length * .1)], hi: s[Math.floor(s.length * .95)], hf4: sum(4000, 24000) / all, hf8: sum(8000, 24000) / all, flatness: Math.exp(lg / m) / (sum(200, 10000) / m)};
}
function wav(path, {L, R}) {
  const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-1, Math.min(1, L[i])) * 32767 | 0, 44 + i * 4); b.writeInt16LE(Math.max(-1, Math.min(1, R[i])) * 32767 | 0, 46 + i * 4) } writeFileSync(path, b);
}

const names = Object.keys(SCENES).filter(n => !arg.length || arg.includes(n)), fails = [], res = {}, dirs = [['this', root], ...(opt.with ? [['other', opt.with]] : [])];
const f1 = x => x.toFixed(1), pc = x => (x * 100).toFixed(x < .01 ? 2 : 1) + '%';
for (const [w, dir] of dirs) {
  const g = await build(dir);
  for (const n of names) {
    const r = await g.scene(n); (res[n] = res[n] || {})[w] = r; if (opt.out) { mkdirSync(opt.out, {recursive: true}); wav(join(opt.out, n + '-' + w + '.wav'), r) }
    console.log(`${w.padEnd(5)} ${n.padEnd(10)} loudness ${f1(r.lufs).padStart(6)} LUFS (quiet ${f1(r.lo)}, loud ${f1(r.hi)})  peak ${r.pk.toFixed(2)}, cut off ${r.flat}, bent ${(r.bent * 100).toFixed(3)}%  above 4 kHz ${pc(r.hf4)}, 8 kHz ${pc(r.hf8)}  flatness ${r.flatness.toFixed(3)}`);
    if (w != 'this') continue;
    if (r.bad) fails.push(n + ': broken samples'); if (r.pk > .98) fails.push(n + ': peak ' + r.pk.toFixed(3)); if (r.flat) fails.push(`${n}: ${r.flat} samples cut off flat`); if (r.bent > (n == 'everything' ? .02 : .002)) fails.push(`${n}: ${(r.bent * 100).toFixed(2)}% of it is bent at the ceiling`); if (r.lufs < -62) fails.push(n + ': silent');
    /* about 2 dB above what it is: the same night, the same spot and the same dice each time, so it only moves when the sounds do */
    const top = {menu: -22, still: -24, windy: -17, rain: -18, calm: -36, stalk: -21, storm: -12.5, walk: -24, run: -21.5, chase: -12, attack: -8.5, guns: -15, water: -20}[n] ?? 0; if (!opt.part && r.lufs > top) fails.push(`${n}: too loud, ${f1(r.lufs)} LUFS`);
  }
  if (g.errs.length && w == 'this') fails.push(...g.errs); await g.close();
}
if (opt.with) for (const n of names) { const a = res[n].this, b = res[n].other; console.log(`${n.padEnd(10)} this - other: ${f1(a.lufs - b.lufs)} dB (loudest ${f1(a.hi - b.hi)})`) }
console.log(fails.length ? 'FAILED\n' + fails.join('\n') : 'audio scenes ok'); process.exit(fails.length ? 1 : 0);
