// Voice when nobody (or not everybody) is talking: what it costs and when the microphone is on.
// Three real pages in one headless Chromium through server/server.js, each with a generator for a microphone (a buzzy
// voice, silent until the test says so); every microphone the game opens is counted and watched.
//   - the microphone is open only while you talk: not on joining, only from a press to letting go (hold) or to the
//     second tap (tap); it closes on mute, on a hidden page and on leaving, a tap or press does not outlive any of
//     them, and the button shows whether it is on
//   - the browser's question about the microphone does not end a tap (another window does); a refused one does
//   - voice switched off, or the game left, while the microphone is still opening (the browser's question, a slow
//     phone): it is let go of the moment it comes; switched on again meanwhile, one microphone and no more
//   - a silent connection is cheap (a few packets a second), before anyone has talked, between words, after the
//     microphone closed, and to someone you muted; talking it runs at the full rate and is heard at once, with the
//     connection never made again and the listener's jitter buffer small
//   - three adults: everyone connects to everyone and hears each of the others, also two at once
// Usage: node scripts/build.mjs && node scripts/test-voice-idle.mjs   (RT=1 as root on a busy machine, RT=all on a very busy one)
import {createRequire} from 'node:module';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {audioRT} from './audio-rt.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), T0 = Date.now();
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++; return c };
const port = 20000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-idle-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 300 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start\n' + srvLog); process.exit(1) }
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']});
const errs = [];

function helpers() {
  window.__T = 1; window.__ms = []; window.__umDelay = 0;
  try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', JSON.stringify({v: 'a'})) } catch (e) {}
  navigator.mediaDevices.getUserMedia = async () => {
    if (window.__umDelay) await new Promise(r => setTimeout(r, window.__umDelay));
    if (window.__umNo) throw new DOMException('no', 'NotAllowedError');
    const x = window.__AU.ctx;
    if (!window.__g) {
      const o = x.createOscillator(), f = x.createBiquadFilter(), g = window.__g = x.createGain(), d = window.__d = x.createMediaStreamDestination();
      o.type = 'sawtooth'; o.frequency.value = 170; f.type = 'lowpass'; f.frequency.value = 2500; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(d); o.start();
    }
    const st = new MediaStream([window.__d.stream.getAudioTracks()[0].clone()]); window.__ms.push(st); return st;
  };
  /* [microphones opened so far, still on] */
  window.__mics = () => [window.__ms.length, window.__ms.filter(s => s.getTracks().some(t => t.readyState == 'live')).length];
}
/* what a page knows about its voice when something does not come */
const DUMP = `JSON.stringify({id:Net.id,ticks:VC.ticks,live:VC.live,why:voiceWhy(),room:Net.room,pl:LB.players.map(p=>p.id),mic:!!VC.mic,ptt:VC.ptt,talk:VC.talk,ctx:AU.ctx.state,peers:[...VC.peers.values()].map(P=>[P.id,P.pc.connectionState,P.pc.signalingState,P.polite,!!P.src,+(P.g||0).toFixed(2),!!P.sending,Math.round(P.jbMs||0),Math.round((Date.now()-P.at)/1e3)]),vs:Object.fromEntries(Object.entries(VC.vs).map(([k,v])=>[k,[v.on,v.t,Math.round((Date.now()-v.at)/1e3)]])),drops:VC.drops||[]})`;
async function player(name) {
  const ctx = await b.newContext({viewport: {width: 900, height: 560}}); await ctx.grantPermissions(['microphone']);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
  await p.addInitScript(helpers); await p.goto(`http://127.0.0.1:${port}/`, {timeout: 300000, waitUntil: 'domcontentloaded'});
  await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`ME.name=${JSON.stringify(name)};S.tut=1;audioInit();AU.ctx.resume();window.__AU=AU;0`);
  const until = async (x, what, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(x)) return true; await sleep(100) } ok(false, name + ': ' + what); log('  ', name, await E(DUMP)); return false };
  const key = d => E(`document.body.dispatchEvent(new KeyboardEvent('key${d}',{code:bindsOf("kb","talk")[0],bubbles:true}));0`);
  return {name, p, E, until, down: () => key('down'), up: () => key('up'), say: v => E(`if(window.__g)__g.gain.value=${v ? .3 : 0};0`), mics: () => p.evaluate(() => window.__mics())};
}
/* what one person's voice connections send, over ms: packets and kb a second for each connection (with everything WebRTC
   adds, without IP and UDP headers), and the listeners' jitter buffers */
const STAT = `(async()=>{const o={t:performance.now(),p:{}};for(const P of VC.peers.values()){const q=o.p[P.sid]={pk:0,by:0,d:0,em:0};(await P.pc.getStats()).forEach(x=>{if(x.type=='outbound-rtp')q.pk=x.packetsSent;if(x.type=='transport')q.by=x.bytesSent;if(x.type=='inbound-rtp'){q.d=x.jitterBufferDelay;q.em=x.jitterBufferEmittedCount}})}return o})()`;
/* (a connection made again meanwhile starts counting at 0: those that were there all the time are counted) */
async function rate(P, ms) {
  const a = await P.E(STAT); await sleep(ms); const c = await P.E(STAT), k = Object.keys(c.p).filter(i => a.p[i]), s = (c.t - a.t) / 1000 * k.length, D = f => k.reduce((v, i) => v + c.p[i][f] - a.p[i][f], 0);
  if (k.length < Object.keys(c.p).length) log(P.name, 'a connection was made again meanwhile', JSON.stringify(await P.E('VC.drops||[]')));
  return {n: k.length, pps: D('pk') / s, kbps: D('by') * 8 / 1000 / s, jb: D('em') > 0 ? 1000 * D('d') / D('em') : 0};
}
const show = r => `${r.pps.toFixed(1)} packets/s, ${r.kbps.toFixed(1)} kb/s for each of ${r.n}`;
/* a swollen jitter buffer is 1 to 1.5 s (docs/work/chat-voice.md). On a machine with far more work than processors the
   sound itself comes late and it grows to 100-400 ms by right; scripts/test-voice-latency.mjs measures it closely */
const SWOLLEN = 600;
const cheap = r => r.pps < 15 && r.kbps < 8;
const up = n => `VC.live&&VC.peers.size==${n}&&[...VC.peers.values()].every(P=>P.pc.connectionState=='connected'&&P.src)`;

try {
  const [A, B, C] = await Promise.all(['Wren', 'Hollis', 'Mara'].map(player)), all = [A, B, C];
  for (const P of all) await P.until(`Net.kind=='online'&&ACCT.ready`, 'online and signed in', 180000);
  await A.E(`SET.open=false;SET.fill=false;SET.max=6;SET.mon=1;SET.who='ai';hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a game code'); const code = await A.E('LB.code');
  const join = P => P.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
  for (const P of [B, C]) await join(P);
  await A.until('LB.players.length>=3', 'all three in the lobby'); audioRT();
  for (const P of all) await P.until(up(2), 'connected to both others', 180000);
  audioRT();
  const id = {}; for (const P of all) id[P.name] = await P.E('Net.id');
  const hears = (P, Q) => P.E(`!!(VC.peers.get('${id[Q.name]}')||{}).talk`), hear = (P, Q, ms = 15000) => P.until(`(VC.peers.get('${id[Q.name]}')||{}).talk`, 'hears ' + Q.name, ms);
  ok(true, 'three adults: everyone is connected to everyone');

  /* the microphone kept ready between presses has a check of its own below; here every press is a whole one */
  for (const P of all) await P.E('MIC_TAIL=250;0');

  /* ---------- nobody has talked ---------- */
  await sleep(6000);
  ok((await Promise.all(all.map(P => P.mics()))).every(m => m[0] == 0), 'push to talk: joining a game opens no microphone');
  ok(!(await A.E(`$('vM').classList.contains('live')`)), 'and the button shows none');
  let r = await rate(A, 8000); ok(cheap(r), 'nobody has ever talked: ' + show(r));

  /* ---------- the first press ---------- */
  const negs = await A.E('VC.negs||0'), ids = await B.E(`[...VC.peers.values()].map(P=>P.sid).join()`);
  await A.down(); await A.until('!!VC.mic&&VC.talk', 'the first press opens the microphone'); await A.say(1);
  ok(await hear(B, A) && await hear(C, A), 'the first press is heard by both others');
  ok(await A.E(`$('vM').classList.contains('live')&&/Talking/.test($('vM').textContent)`), 'the button says so');
  r = await rate(A, 5000); ok(r.pps > 85, 'talking: ' + show(r));
  const l = await rate(B, 3000); ok(l.jb < SWOLLEN, `the listener's jitter buffer stays small after a first press (${l.jb.toFixed(0)} ms)`);
  await A.up(); await A.until('!VC.mic', 'letting go closes the microphone', 5000);
  r = await rate(A, 3000); ok(cheap(r), 'the key is up (still speaking): ' + show(r)); ok(!(await hears(B, A)), 'and nothing of it is heard');
  let m = await A.mics(); ok(m[0] == 1 && m[1] == 0, 'let go, it is off again (opened ' + m[0] + ', on ' + m[1] + ')');
  ok(!(await A.E(`$('vM').classList.contains('live')`)), 'and so is its light on the button');
  await A.down(); ok(await hear(B, A), 'the next press opens it again and is heard');
  await A.E('MIC_TAIL=6000;0'); { const n1 = (await A.mics())[0]; await A.up(); await sleep(1500);
    ok(await A.E(`!!VC.mic&&!VC.talk&&!$('vM').classList.contains('live')`) && !(await hears(B, A)), 'kept ready for the next press: not heard, and the button shows it off');
    await A.down(); await A.until('VC.talk', 'the press after it talks at once', 1500); ok(await hear(B, A) && (await A.mics())[0] == n1, 'heard, without starting the device again');
    await A.up(); await A.until('!VC.mic', 'and after a while without a word it closes', 12000); await A.E('MIC_TAIL=250;0'); await A.down(); await hear(B, A) }
  const l2 = await rate(B, 4000); ok(l2.jb < SWOLLEN, `with the jitter buffer still small (${l2.jb.toFixed(0)} ms)`);
  ok(await A.E('VC.negs||0') == negs && await B.E(`[...VC.peers.values()].map(P=>P.sid).join()`) == ids, 'no connection was made again or renegotiated for any of it');
  await A.up(); await A.until('!VC.mic', 'and it closes it', 5000);

  /* ---------- tap to start, tap to stop ---------- */
  const tap = async () => { await A.down(); await A.up() };
  await A.E(`vModeSet('tap');0`); await sleep(500); ok((await A.mics())[1] == 0, 'tap: no microphone before the first tap');
  await tap(); ok(await hear(B, A), 'one tap, and you are heard without holding anything'); await sleep(1500);
  ok(await A.E(`VC.talk&&!!VC.mic&&/Talking/.test($('vM').textContent)`), 'and go on being heard; the button says so');
  ok(await A.E(`![...$('vT').children].some(p=>/You|Mic/.test(p.textContent))`), 'nothing but the button says you talk');
  await tap(); await A.until('!VC.mic&&!VC.talk', 'the second tap closes the microphone', 5000); ok((await A.mics())[1] == 0, 'tapped off: no microphone');
  await tap(); await A.until('VC.talk', 'tapped on again'); await A.E(`dispatchEvent(new Event('blur'));0`); await A.until('!VC.mic&&!VC.ptt', 'another window: tapped off', 5000);
  await tap(); await A.until('VC.talk', 'tapped on again'); await A.E(`voiceStop();voiceStart();0`); await sleep(1500);
  ok((await A.mics())[1] == 0 && !(await A.E('VC.ptt||VC.talk||!!VC.micAsk')), 'voice off and on: a tap does not outlive it');
  /* the microphone comes after the second tap: not taken */
  await A.E(`window.__umDelay=1500;0`); await tap(); await sleep(200); ok(await A.E(`/Mic starting/.test($('vM').textContent)`), 'tapped, and the button says the microphone is starting');
  await tap(); await sleep(2500); ok((await A.mics())[1] == 0 && !(await A.E('!!VC.mic||VC.talk')), 'tapped off before it came: it is let go of');
  /* the browser's question takes the focus from the page: the first tap of all still counts once it is answered */
  await tap(); await sleep(200); await A.E(`dispatchEvent(new Event('blur'));0`); await A.until('!!VC.mic&&VC.talk', 'tapped, the browser asked, allowed: you are talking', 8000);
  await sleep(1500); ok(await A.E('VC.talk'), 'and go on'); await tap(); await A.until('!VC.mic', 'tapped off', 5000);
  /* the same, but it was another window, and you are still there */
  await A.E(`document.hasFocus=()=>false;0`); await tap(); await sleep(200); await A.E(`dispatchEvent(new Event('blur'));0`); await sleep(1500);
  await A.until('!VC.ptt&&!VC.mic&&!VC.micAsk', 'away in another window when the microphone came: it does not stay on', 6000); await A.E(`delete document.hasFocus;0`);
  /* refused: not left tapped on with no microphone, so the next tap tries again */
  await A.E(`window.__umDelay=0;window.__umNo=1;0`); await tap(); await sleep(700); ok(await A.E('!VC.ptt&&!VC.mic&&/blocked/.test(VC.err)'), 'the microphone is refused: tapped off, and it says why');
  await A.E(`window.__umNo=0;0`); await tap(); await A.until('VC.talk', 'and one more tap tries again', 8000);
  await A.E(`window.__umNo=1;VC.mic.st.getAudioTracks()[0].onended();0`); await A.until('!VC.mic&&!VC.ptt', 'taken away while talking, and no other: tapped off', 5000); await A.E(`window.__umNo=0;0`);
  await A.E(`vModeSet('ptt');0`);
  await A.E(`vMic();0`); await sleep(800); ok((await A.mics())[1] == 0, 'and nothing else in the game can open it');
  await A.down(); ok(await hear(B, A), 'back to holding the key');

  /* ---------- someone who should not hear me costs nothing ---------- */
  await A.E(`for(const P of VC.peers.values())pplSet(P.id,'mv',1);vSendAll();0`); await sleep(1200);
  r = await rate(A, 4000); ok(cheap(r), 'talking while the others are muted: ' + show(r)); ok(!(await hears(B, A)), 'and they do not get my voice');
  await A.E(`for(const P of VC.peers.values())pplSet(P.id,'mv',0);vSendAll();0`); ok(await hear(B, A), 'unmuted, heard again at once');
  await A.up(); await A.say(0);

  /* ---------- a stop in someone's sound (their page was too busy) ----------
     the browser then wants a jitter buffer of 1.5 s for the next minute; the listener sees it and makes the connection
     again while nobody talks, so the next word is live */
  /* (what the listener's browser aims for, read here on its own: without a swollen aim there is nothing to notice) */
  await B.E(`window.__aim=0;window.__al=null;window.__ai=setInterval(async()=>{const P=VC.peers.get('${id.Wren}');if(!P)return;(await P.pc.getStats()).forEach(x=>{if(x.type!='inbound-rtp')return;const L=window.__al,de=L&&L.s==P.sid?x.jitterBufferEmittedCount-L.e:0;if(de>0)window.__aim=Math.max(window.__aim,1000*(x.jitterBufferTargetDelay-L.t)/de);window.__al={s:P.sid,e:x.jitterBufferEmittedCount,t:x.jitterBufferTargetDelay}})},500);window.__sid=(VC.peers.get('${id.Wren}')||{}).sid;0`);
  await A.down(); await A.say(1); await sleep(3000);
  await A.E(`window.__vw=vWake;vWake=()=>{};AU.ctx.suspend();0`); await sleep(1500); await A.E(`vWake=window.__vw;AU.ctx.resume();0`);
  await sleep(1500); await A.up(); await A.say(0);
  const again = `(P=>P&&P.sid!=window.__sid)(VC.peers.get('${id.Wren}'))`;
  for (let i = 0; i < 50 && !await B.E(again); i++) await sleep(500);
  const aim = await B.E(`clearInterval(window.__ai);window.__aim`), redo = await B.E(again);
  log('the aim after the stop', Math.round(aim), 'ms; made again:', redo, JSON.stringify(await B.E('VC.drops||[]')));
  if (aim > 500) ok(redo, 'a listener notices the swollen jitter buffer in the silence and makes the connection again');
  else ok(!redo, 'the stop did not swell the jitter buffer this time, and nothing was made again for it');
  for (const P of all) await P.until(up(2), 'connected again', 60000);
  await A.down(); await A.say(1); ok(await hear(B, A), 'and the next word is heard'); const l3 = await rate(B, 4000);
  ok(l3.jb < SWOLLEN, `live, not a second late (jitter buffer ${l3.jb.toFixed(0)} ms)`); await A.up(); await A.say(0);

  /* ---------- three talk ---------- */
  for (const P of all) { await P.E(`vcSet('mode','open');0`); await P.until('!!VC.mic', 'open mic: the microphone opens by itself') }
  for (const P of all) {
    await P.say(1); const o = all.filter(q => q != P);
    ok(await hear(o[0], P) && await hear(o[1], P), P.name + ' is heard by ' + o[0].name + ' and ' + o[1].name); await P.say(0); await sleep(1200);
  }
  await A.say(1); await B.say(1); ok(await hear(C, A) && await hear(C, B) && await hear(A, B) && await hear(B, A), 'two at once: both are heard, also by each other'); await A.say(0); await B.say(0);
  await sleep(1500); r = await rate(A, 6000); ok(cheap(r), 'open mics in a quiet moment: ' + show(r));

  /* ---------- mute, a hidden page ---------- */
  await C.E(`VC.selfMute=true;0`); await C.until('!VC.mic', 'muted, the microphone goes off', 5000); ok((await C.mics())[1] == 0, 'muted: off');
  await B.E(`Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));0`); await sleep(300);
  ok((await B.mics())[1] == 0, 'a hidden page keeps no microphone');
  await B.E(`Object.defineProperty(document,'hidden',{get:()=>false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));0`);
  await B.until('!!VC.mic', 'and an open mic is back with the page');

  /* ---------- switched off or left while the microphone is still opening ---------- */
  await A.E(`vModeSet('ptt');window.__umDelay=2500;0`); await A.until('!VC.mic', 'from an open mic to holding the key: off', 5000);
  let n0 = (await A.mics())[0];
  await A.down(); await sleep(300); ok(await A.E(`$('vM').classList.contains('wait')`), 'while it is still opening the button says so');
  await A.up(); await A.E(`vcSet('voice',0);0`); await A.until('!VC.live', 'voice is off'); await sleep(4000);
  m = await A.mics(); ok(m[0] == n0 + 1 && m[1] == 0 && !(await A.E('!!VC.mic')), 'voice switched off while the microphone was opening: it does not stay on');
  /* off and on again, and pressed, all before the first one came: the late one goes, the new one stays */
  await A.E(`vcSet('voice',1);0`); await A.until('VC.live', 'voice is on'); await A.down(); await sleep(200); await A.up();
  await A.E(`voiceStop();voiceStart();0`); await A.down(); await A.say(1); await A.until('!!VC.mic&&VC.talk', 'the press after it works'); await sleep(3000);
  m = await A.mics(); ok(m[1] == 1 && await A.E('VC.talk'), 'off and on again meanwhile: one microphone, and it is the one that talks (' + m + ')'); await A.up();
  await C.E(`window.__umDelay=2500;VC.selfMute=false;0`); await C.until('!!VC.micAsk', 'the microphone is opening');
  await C.E(`leaveGame();0`); await C.until('!VC.live', 'left the game'); await sleep(4000);
  ok((await C.mics())[1] == 0 && !(await C.E('!!VC.mic')), 'left the game while the microphone was opening: it does not stay on');
  await B.E(`leaveGame();0`); await B.until('!VC.live', 'left the game'); await sleep(300); ok((await B.mics())[1] == 0, 'left the game: the microphone is off');
} catch (e) { ok(false, e.message) }
if (errs.length) { console.log(errs.slice(0, 10).join('\n')); ok(false, 'no page errors') }
console.log(fails ? fails + ' FAILED' : 'voice at rest ok'); await b.close().catch(() => {}); srv.kill(); process.exit(fails ? 1 : 0);
