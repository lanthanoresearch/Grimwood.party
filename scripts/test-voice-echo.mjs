// Echo: do the others' voices, coming out of your speakers, get back into your microphone and to them? And is the
// echo-cancel loop (which costs 65-85 ms, src/js/96e-voice.js) used only where and while it is needed?
// Needs a room: a PulseAudio null sink whose monitor is the microphone, so everything the browser plays is heard by
// its microphone, as loudspeakers in a room would (only louder). To make one (nothing else on the machine changes):
//   pulseaudio -n --exit-idle-time=-1 -L "module-native-protocol-unix auth-anonymous=1" \
//     -L "module-null-sink sink_name=spk rate=48000" -L "module-remap-source master=spk.monitor source_name=mic"
//   pactl set-default-sink spk; pactl set-default-source mic
// and run this with PULSE_SERVER pointing at it. Without PULSE_SERVER it says so and passes.
// Wren (a generator, speech-like syllables) talks to Hollis through server/server.js in the lobby. Hollis has the room.
//   wide   Chrome as it is on a computer: no loop, and her open mic never opens by itself
//   net    the same, with Chrome's wide echo cancelling turned off behind the game's back: the echo is noticed and
//          the loop comes on (the echo watch in 96d, on the audio thread), then her open mic stays shut again
//   phone  a browser that does not say (a phone): the loop is there; with push to talk the voices go straight out
//          until the key is held, through the loop while it is, and straight out again after
// Usage: node scripts/build.mjs && PULSE_SERVER=unix:/path RT=1 node scripts/test-voice-echo.mjs [wide,net,phone]
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {audioRT} from './audio-rt.mjs';
import {mkdtempSync, readFileSync, writeFileSync, existsSync, unlinkSync} from 'node:fs';
if (!process.env.PULSE_SERVER) { console.log('skipped: no PULSE_SERVER (see the top of this file)'); process.exit(0) }
const {chromium} = createRequire(import.meta.url)('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), T0 = Date.now();
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const port = 20000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-echo-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);

function helpers(o) {
  window.__T = 1;
  try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', JSON.stringify({v: 'a'})) } catch (e) {}
  if (o.phone) Object.defineProperty(navigator, 'userAgentData', {value: undefined});
  if (o.gen) navigator.mediaDevices.getUserMedia = async () => {
    /* syllables of a buzzy voice, uneven like speech, with a pause now and then */
    const x = window.__AU.ctx, w = x.createOscillator(), f = x.createBiquadFilter(), g = x.createGain(), d = x.createMediaStreamDestination(), m = window.__say = x.createGain();
    w.type = 'sawtooth'; w.frequency.value = 170; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .6; g.gain.value = 0; m.gain.value = 0;
    w.connect(f); f.connect(g); g.connect(m); m.connect(d); w.start();
    let t = x.currentTime + .1; for (let k = 0; k < 2500; k++) { const on = .1 + Math.random() * .16; g.gain.setTargetAtTime(k % 9 == 8 ? 0 : .3 + Math.random() * .5, t, .01); g.gain.setTargetAtTime(0, t + on, .015); t += on + .05 + Math.random() * .12 + (k % 9 == 8 ? .5 : 0) }
    return d.stream;
  };
}
async function run(kind) {
  const b = await chromium.launch({ignoreDefaultArgs: ['--mute-audio'], args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream',
    ...(kind == 'wide' ? [] : ['--disable-features=ChromeWideEchoCancellation'])]});
  try {
    const player = async (name, o) => {
      const ctx = await b.newContext({viewport: {width: 900, height: 560}}); await ctx.grantPermissions(['microphone']);
      const p = await ctx.newPage(); p.on('pageerror', e => ok(false, name + ' page error: ' + e.message));
      await p.addInitScript(helpers, o); await p.goto(`http://127.0.0.1:${port}/`, {timeout: 300000, waitUntil: 'domcontentloaded'});
      await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
      const E = s => p.evaluate(s => window.__E(s), s);
      if (await p.isVisible('#wY')) await E(`$('wY').click()`);
      /* (only voices matter here: the game's own sounds would reach the microphone too) */
      await E(`ME.name=${JSON.stringify(name)};S.tut=1;S.volSfx=S.volAmb=S.volMusic=0;audioInit();auVols();AU.ctx.resume();window.__AU=AU;0`);
      const until = async (x, what, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(x)) return true; await sleep(200) } log(name, await E(`JSON.stringify({live:VC.live,why:voiceWhy(),mic:!!VC.mic,ask:!!VC.micAsk,no:!!VC.micNo,err:VC.err,gw:VC.mic&&VC.mic.gw,ctx:AU.ctx.state,hidden:document.hidden,ticks:VC.ticks,mode:vcs('mode'),peers:[...VC.peers.values()].map(P=>P.pc.connectionState),pl:LB.players.length})`)); ok(false, `${kind}: ${name}: ${what}`); return false };
      return {p, E, until};
    };
    const A = await player('Wren', {gen: 1}), B = await player('Hollis', {phone: kind == 'phone'});
    for (const P of [A, B]) await P.until(`Net.kind=='online'&&ACCT.ready`, 'online and signed in', 120000);
    /* (Wren's own page plays nothing: she would be in the same room, and Hollis's microphone would hear itself) */
    await A.E(`vcSet('mode','open');vcSet('vol',0);SET.open=false;SET.fill=false;SET.max=6;SET.mon=1;SET.who='ai';hostGame(0)`);
    await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a game code'); const code = await A.E('LB.code');
    await B.E(`vcSet('mode',${kind == 'phone' ? "'ptt'" : "'open'"});openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
    await A.until('LB.players.length>=2', 'both in the lobby');
    const id = JSON.stringify(await A.E('Net.id'));
    /* with push to talk the microphone is on only while the key is held: a first press, let go below */
    if (kind == 'phone') { await B.until('VC.live', 'voice on'); await B.E(`document.body.dispatchEvent(new KeyboardEvent('keydown',{code:bindsOf("kb","talk")[0],bubbles:true}));0`) }
    await A.until('!!VC.mic&&!!window.__say', 'the generator'); await B.until(`!!VC.mic&&(VC.peers.get(${id})||{pc:{}}).pc.connectionState=='connected'`, 'connected with the room microphone');
    audioRT(); await sleep(1500);
    await A.E('window.__say.gain.value=1;0');
    await B.until(`VC.peers.get(${id}).talk`, 'Wren is heard');
    /* REPL=dir: keep the pages and run dir/cmd.mjs bodies as they appear (for looking into a problem without reloading) */
    if (process.env.REPL) { log('repl ready'); for (;;) { await sleep(300); const f = join(process.env.REPL, 'cmd.mjs'); if (!existsSync(f)) continue; const src = readFileSync(f, 'utf8'); unlinkSync(f); if (/^\s*exit/.test(src)) break; let r; try { r = await (new Function('A', 'B', 'sleep', 'id', 'audioRT', 'return (async()=>{' + src + '})()'))(A, B, sleep, id, audioRT) } catch (e) { r = 'ERR ' + e.message } writeFileSync(join(process.env.REPL, 'out.txt'), typeof r == 'string' ? r : JSON.stringify(r, null, 1)) } }
    /* over some seconds: how loud the voices play, how loud the microphone hears them, how often the open mic opened */
    /* (measured here and now: the levels the gate posts wait in line on a page that is too busy) */
    const listen = ms => B.E(`(async()=>{let o=0,m=0,t=0,n=0;const b=new Float32Array(2048);if(!window.__oa){__oa=AU.ctx.createAnalyser();__oa.fftSize=2048;VC.out.connect(__oa)}const mc=new Float32Array(2048);if(VC.mic&&window.__mo!==VC.mic.hpD){window.__mo=VC.mic.hpD;window.__ma=AU.ctx.createAnalyser();__ma.fftSize=2048;__mo.connect(__ma)}for(let i=0;i<${ms / 50};i++){await new Promise(r=>setTimeout(r,50));__oa.getFloatTimeDomainData(b);let s=0;for(const v of b)s+=v*v;o+=s/2048;__ma.getFloatTimeDomainData(mc);s=0;for(const v of mc)s+=v*v;m+=s/2048;t+=VC.talk?1:0;n++}return {out:Math.sqrt(o/n),mic:Math.sqrt(m/n),open:t/n,loop:!!VC.loop,on:!!(VC.loop&&VC.loop.on),echo:!!VC.echo,ecAll:!!VC.ecAll,hp:!!VC.hp}})()`);
    const show = r => `played ${r.out.toFixed(3)}, microphone ${r.mic.toFixed(4)}, its gate open ${(r.open * 100).toFixed(0)}% (loop ${r.on ? 'on' : r.loop ? 'ready' : 'none'})`;
    if (kind == 'wide') {
      await sleep(4000); for (let i = 0; i < +(process.env.LONG || 0); i++) log(show(await listen(3000)));
      const r = await listen(12000); log(show(r));
      ok(r.ecAll && !r.loop && !r.echo, 'on a computer the voices go straight to the speakers (no loop)');
      ok(r.out > .02 && r.open < .05, 'and her open mic does not hear them (' + show(r) + ')');
      await B.E(`vcSet('ec',0);vOut();0`); ok(await B.E('!VC.loop'), 'the setting can still turn it off');
    } else if (kind == 'net') {
      const r = await listen(4000); log('before', show(r));
      const t = Date.now(); if (await B.until('!!VC.echo', 'the echo is noticed', 60000)) {
        log('noticed after', ((Date.now() - t) / 1000 + 4).toFixed(1), 's'); await B.until('VC.loop&&VC.loop.on', 'the loop comes on'); await sleep(3000);
        /* (a busy machine can tear the sound while the canceller learns the new path: give it up to 25 s) */
        let q; for (let i = 0; i < 6; i++) { q = await listen(4000); log('with the loop', show(q)); if (q.open < .05) break }
        ok(q.on && q.open < .05 && q.open < r.open, 'an echo nobody expected is noticed and the loop takes it out (' + show(r) + ' -> ' + show(q) + ')') }
    } else {
      await B.until(`VC.loop&&VC.loop.a.connectionState=='connected'`, 'the loop is ready');
      /* (the meter listens where the microphone enters the voice chain, which stays when it is closed) */
      await listen(200); await B.E(`document.body.dispatchEvent(new KeyboardEvent('keyup',{code:bindsOf("kb","talk")[0],bubbles:true}));0`); await B.until('!VC.mic&&!VC.loop.on', 'key up: the microphone is off, the voices go straight out', 15000);
      let r = await listen(1500); ok(r.loop && !r.on && !r.ecAll, 'push to talk, key up: the loop is ready, the voices go straight out (' + show(r) + ')');
      const key = d => B.E(`document.body.dispatchEvent(new KeyboardEvent('${d}',{code:bindsOf("kb","talk")[0],bubbles:true}));0`);
      await key('keydown'); ok(await B.E('VC.loop.on'), 'the key goes down: through the loop at once');
      /* (a busy machine can tear the sound, and the canceller loses it for seconds: up to four presses, each a new microphone) */
      for (let i = 0; i < 4; i++) { if (i) { await key('keyup'); await B.until('!VC.mic', 'let go'); await key('keydown') } await sleep(1000); r = await listen(3000); if (r.on && r.mic < .006) break; log('press', i + 1, show(r)) }
      ok(r.on && r.mic < .006, 'while it is held the microphone does not hear them (' + show(r) + ')');
      await key('keyup'); await B.until('!VC.loop.on', 'straight out again after the key', 15000); r = await listen(1000); ok(!r.on && !r.open, 'after it, straight out again (' + show(r) + ')');
      /* a tap while the microphone is still opening must not leave it on */
      await B.until('!VC.mic', 'the microphone is off'); await key('keydown'); await key('keyup'); await sleep(2500);
      ok(!(await B.E('VC.ptt||VC.talk||!!VC.mic||!!VC.micAsk')), 'a quick tap on the first press does not leave the microphone sending');
    }
  } finally { await b.close() }
}
for (const k of (process.argv[2] || 'wide,net,phone').split(',')) { log('---', k); try { await run(k) } catch (e) { ok(false, k + ': ' + e.message) } }
srv.kill(); console.log(fails ? fails + ' FAILED' : 'voice echo ok'); process.exit(fails ? 1 : 0);
