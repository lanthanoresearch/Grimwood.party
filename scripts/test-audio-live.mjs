// The sound engine at work in the running game, in a browser: the recordings arrive and replace the lab's sounds, nothing plays
// before a touch, the sliders and the music switch really silence their part, leaving the app stops the sound and coming back
// starts it, nothing piles up, a phone stays within its budget, and what audioTick costs a frame.
// Usage: node scripts/test-audio-live.mjs
import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath} from 'node:url';
const {chromium} = createRequire(import.meta.url)('playwright'), root = join(dirname(fileURLToPath(import.meta.url)), '..');
let bad = 0; const need = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what) };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files']});
for (const q of ['low', 'high']) {
  const p = await b.newPage({viewport: {width: 320, height: 180}}), errs = [];
  p.setDefaultTimeout(600000); p.on('pageerror', e => errs.push(e.message)); p.on('crash', () => { console.log('Target crashed'); process.exit(1) });
  await p.addInitScript(q => { window.__T = 1; try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch (e) {} }, q);
  await p.goto('file://' + root + '/index.html'); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s), till = s => p.waitForFunction(s => window.__E(s), s, {polling: 400});
  const low = await E('auLow()'); need(low == (q == 'low'), `${q}: the engine knows how strong the device is`);
  need(await E('!AU.ctx'), `${q}: no audio before the first touch`);
  await E('audioInit();0'); await till(`AU.ctx.state=='running'?1:0`);
  /* the menu's night, on the lab's sounds first */
  await E(`G.ents=G.ents||[];window.__st={ear:[0,terrainH(0,0)+2,0],fwd:[0,0,-1],time:0,torch:0,dread:0,live:1,mons:null};window.__go=(s,o)=>{Object.assign(__st,o);const t=[];for(let i=0;i<s*40;i++){__st.time+=.025;const a=performance.now();audioTick(.025,__st);t.push(performance.now()-a)}t.sort((a,b)=>a-b);return[t[t.length>>1],t[t.length*.95|0],t[t.length-1]]};0`);
  await till('AU.done?1:0'); await E('__go(2);0');
  await till(`Object.keys(AU_REC).every(g=>AU.recOn&&AU.recOn[g])?1:0`); need(true, `${q}: all recordings are there`);
  need(await E(`Object.keys(AU_REC).every(g=>Object.keys(AU_REC[g][3]).every(k=>AU.rec[k].length&&AU.rec[k].every(c=>c.off>=0&&c.off+c.dur<=c.b.duration+.05)))`), `${q}: every clip lies inside its recording`);
  const mb = await E(`(()=>{const S=new Set();for(const T of [AU.b,AU.rec])for(const k in T)for(const c of T[k]){const b=c.b||c;b.getChannelData&&S.add(b)}for(const k in AU.slots)AU.slots[k].cv&&S.add(AU.slots[k].cv.buffer);let n=0;for(const b of S)n+=b.length*b.numberOfChannels*4;return n/1e6})()`);
  need(mb < (low ? 80 : 115), `${q}: ${mb.toFixed(0)} MB of sound in memory`);
  await E(`__go(3);0`); await p.waitForTimeout(600); await E(`__go(3);0`);
  need(await E(`[...AU.em.values()].some(e=>e.rec&&e.v.o.bus=='amb')`), `${q}: the wind is the recorded one`);
  /* listening to a part: each slider at 0 silences its own and only its own */
  const loud = async bus => { await E(`{const a=window.__an=AU.ctx.createAnalyser();a.fftSize=8192;AU.bus['${bus}'].duck.connect(a)}0`); let v = 0; for (let i = 0; i < 12; i++) { await p.waitForTimeout(80); v = Math.max(v, await E(`(()=>{const x=new Float32Array(8192);__an.getFloatTimeDomainData(x);let v=0;for(const y of x)v=Math.max(v,Math.abs(y));return v})()`)) } return v };
  for (const [bus, key, snd] of [['sfx', 'volSfx', 'snap'], ['voice', 'volVoice', 'scream'], ['amb', 'volAmb', 'owl'], ['music', 'volMusic', 'sting']]) {
    /* (by the clock of the sound itself, which falls behind on a busy machine) */
    const play = v => E(`S.${key}=${v};auSettings();window.__t0=AU.ctx.currentTime;0`).then(() => till('AU.ctx.currentTime>__t0+.6?1:0')).then(() => E(`sfx('${snd}',null,1,{id:3});0`)).then(() => loud(bus));
    const on = await play(1), off = await play(0); await E(`S.${key}=AU_VOL0.${key};auSettings();0`);
    need(on > .01 && off < on * .02, `${q}: ${key} (${on.toFixed(3)} -> ${off.toFixed(4)})`);
  }
  await E(`S.music=false;AUM.bed=AUM.deep=AUM.air=AUM.note=0;const n0=AU.vs.filter(v=>v.o.bus=='music'&&!v.o.loop).length;__go(1);window.__n=AU.vs.filter(v=>v.o.bus=='music'&&!v.o.loop).length-n0;S.music=true;0`);
  need(await E('__n') <= 0, `${q}: with the music off nothing of it is played`);
  /* the same person always has the same voice, another one another */
  need(await E(`['scream_m','hurt_m','scream_f','hurt_f'].every(k=>{const v=w=>new Set(Array.from({length:12},()=>auPick(k,w).w)),s=new Set();for(let i=0;i<6;i++){if(v(i).size!=1)return false;s.add([...v(i)][0])}return s.size>1})`), `${q}: one person, one voice`);
  /* a very loud minute: no more voices than allowed, and all is given back */
  const n = await E(`(()=>{let most=0;for(let k=0;k<40;k++){for(const s of ['roar','scream','snap','shot','step','mstep','growl','owl','thud','hurt'])sfx(s,[3+k%9,2,k%5],1,{id:k,s:'leaves'});audioTick(.025,__st);most=Math.max(most,AU.vs.filter(v=>!v.dying).length)}return most})()`);
  need(n <= (low ? 24 : 56) + 8, `${q}: at most ${n} voices at once`);
  const hr = await E(`AU.vs.filter(v=>v.hr).length`); need(hr <= (low ? 4 : 16), `${q}: ${hr} full 3D voices`);
  await p.waitForTimeout(9000); await E('__go(.5);0'); const left = await E(`AU.vs.filter(v=>!v.o.loop&&v.o.bus!='music').length`); need(left < 12, `${q}: ${left} still sounding afterwards`);
  /* what it costs */
  const t = await E('__go(12,{dread:.6})'); console.log(`     ${q}: audioTick median ${t[0].toFixed(2)} ms, 95% ${t[1].toFixed(2)}, longest ${t[2].toFixed(2)}`); need(t[0] < 1.5, `${q}: a frame's worth of sound is cheap`);
  /* away and back (97-life) */
  await E(`Object.defineProperty(document,'hidden',{get:()=>window.__hid,configurable:true});Object.defineProperty(document,'visibilityState',{get:()=>window.__hid?'hidden':'visible',configurable:true});window.__hid=true;document.dispatchEvent(new Event('visibilitychange'));0`);
  await p.waitForTimeout(1500); need(await E(`AU.ctx.state!='running'||AU.m.gain.value<.001`), `${q}: away: silent`);
  await E(`window.__hid=false;document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'));0`);
  await p.waitForTimeout(1500); need(await E(`AU.ctx.state=='running'&&AU.m.gain.value>.1*S.vol`), `${q}: back: it sounds again`);
  need(!errs.length, `${q}: no page errors ${errs.slice(0, 3).join(' | ')}`); await p.close();
}
await b.close(); console.log(bad ? bad + ' failed' : 'audio live ok'); process.exit(bad ? 1 : 0);
