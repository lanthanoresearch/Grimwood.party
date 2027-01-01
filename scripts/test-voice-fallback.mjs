// Voice wherever the game works: real pages of the built game in one headless Chromium (nothing drawn: lib-nav), through
// server/server.js, with a generator for a microphone (a buzzy voice at 170 Hz).
//   server  every direct connection blocked from the start: two people hear each other through the server, both ways, in
//           words and in silence nothing is sent; the small coding (a browser without WebCodecs) and a page without
//           AudioWorklet too; muted is muted; unblocked, the voice moves to the direct connection
//   lost    the game's own connection drops while the button is held and comes back: heard again without another press;
//           a direct connection that says it is up and carries nothing; an offer, an answer and all the addresses lost;
//           both call at once; the host leaves; somebody comes in late
//   mic     no microphone (refused, none, taken, gone while talking, silent): one sentence at the button, and the others are
//           still heard; let go before it opened; a finger that slides off the button; an audio clock that was interrupted
//   hold    the mic button goes away while it is held (the game cut off, the button moved): letting go ends it all the same
//   bad     somebody whose page sends rubbish as a voice, or sound without end: nobody else loses anything, and nothing piles up
// Usage: node scripts/build.mjs && node scripts/test-voice-fallback.mjs [server|lost|mic|hold|bad]   (all without a name; about a minute each)
//        GAME=/another/folder: the same against another build of the game
import {createRequire} from 'node:module';
import {mkdtempSync, readdirSync, symlinkSync, writeFileSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {navInit} from './lib-nav.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const root = resolve(process.env.GAME || new URL('..', import.meta.url).pathname), T0 = Date.now(), PART = process.argv[2] || '';
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++; return c };
/* (nothing here looks at the pictures: they are not made) */
const game = mkdtempSync(join(tmpdir(), 'gw-vf-')); for (const f of readdirSync(root)) if (f != 'index.html' && f != '.git') symlinkSync(join(root, f), join(game, f));
writeFileSync(join(game, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('await buildAssets(tick)', 'await 0'));
const port = 20000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: game, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-vf-')), GW_STUN_URLS: ''}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 300 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start\n' + srvLog); process.exit(1) }
const b = await chromium.launch({args: ['--disable-gpu', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']}), errs = [];

function helpers(o) {
  window.__NOAUDIO = 0; window.__block = !!o.block; window.__ms = []; window.__um = null; window.__umDelay = 0;
  /* blocked: a connection to somebody else finds no way at all, as behind a strict network without a relay */
  const R = window.RTCPeerConnection, F = function (c) { const far = c && c.iceServers, p = new R(far && window.__block ? {iceServers: [], iceTransportPolicy: 'relay'} : c); return p }; F.prototype = R.prototype; window.RTCPeerConnection = F;
  if (o.plain) { delete window.AudioEncoder; delete window.AudioDecoder }
  if (o.noWorklet) { delete AudioContext.prototype.audioWorklet; Object.defineProperty(BaseAudioContext.prototype, 'audioWorklet', {get: () => undefined, configurable: true}) }
  navigator.mediaDevices.getUserMedia = async () => {
    if (window.__umDelay) await new Promise(r => setTimeout(r, window.__umDelay));
    if (window.__um) throw new DOMException(window.__um[1] || 'no', window.__um[0]);
    const x = window.__AU.ctx;
    if (!window.__g) {
      const s = x.createOscillator(), f = x.createBiquadFilter(), g = window.__g = x.createGain(), d = window.__d = x.createMediaStreamDestination();
      s.type = 'sawtooth'; s.frequency.value = 170; f.type = 'lowpass'; f.frequency.value = 2500; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(d); s.start();
    }
    const st = new MediaStream([window.__d.stream.getAudioTracks()[0].clone()]); window.__ms.push(st); return st;
  };
}
const DUMP = `JSON.stringify({why:voiceWhy(),live:VC.live,err:VC.err,ctx:AU.ctx&&AU.ctx.state,talk:VC.talk,vs:VC.vs,drops:VC.drops,vr:typeof VR=='undefined'?0:[VR.ok,VR.cap,VR.opus,VR.c,VR.to.length,VR.sent,VR.lost,VR.got,VR.bad,!!VR.tap],p:[...VC.peers.values()].map(P=>[P.id,P.pc.connectionState,P.pc.signalingState,P.way,P.hear,P.g])})`;
async function player(name, o = {}) {
  const cx = await b.newContext({viewport: {width: 900, height: 560}, hasTouch: !!o.touch, isMobile: !!o.touch, reducedMotion: 'reduce', serviceWorkers: 'block'}); await cx.grantPermissions(['microphone'], {origin: `http://127.0.0.1:${port}`});
  const p = await cx.newPage(); p.setDefaultTimeout(180000); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => { if (process.env.DBG) console.log(name, m.text().slice(0, 300)) });
  await p.addInitScript(navInit, {store: {name}, warned: true, ps: false}); await p.addInitScript(helpers, o);
  await p.goto(`http://127.0.0.1:${port}/`, {waitUntil: 'domcontentloaded'}); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`ME.name=${JSON.stringify(name)};audioInit();AU.ctx.resume();window.__AU=AU;MIC_TAIL=250;0`);
  const until = async (x, what, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(x)) return Date.now() - t + 1; await sleep(60) } ok(false, name + ': ' + what); log('  ', name, await E(DUMP)); return 0 };
  const key = d => E(`document.body.dispatchEvent(new KeyboardEvent('key${d}',{code:bindsOf("kb","talk")[0],bubbles:true}));0`), P = {name, p, cx, E, until, down: () => key('down'), up: () => key('up'), say: v => E(`if(window.__g)__g.gain.value=${v ? .3 : 0};0`)};
  await until(`Net.kind=='online'&&ACCT.ready`, 'online and signed in', 60000); P.id = await E('Net.id'); return P;
}
let code = '';
const host = async A => { await A.E(`SET.open=false;SET.fill=false;SET.max=6;SET.mon=1;SET.who='ai';hostGame(0)`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a game code'); code = await A.E('LB.code') };
const join1 = P => P.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
const both = async L => { for (const P of L) await P.until(`VC.live&&LB.players.length==${L.length}`, 'in the game with voice on', 30000) };
/* what reaches the speakers' end of one page from another person (the volume and the leveller behind it) */
const hears = (P, Q) => P.E(`(P=>!!P&&P.talk&&P.g>.5)(VC.peers.get('${Q.id}'))`), hear = (P, Q, what, ms = 30000) => P.until(`(P=>!!P&&P.talk&&P.g>.5)(VC.peers.get('${Q.id}'))`, what || 'hears ' + Q.name, ms), quiet = (P, Q, what) => P.until(`!(VC.peers.get('${Q.id}')||{}).talk`, what || 'silence again', 8000);
const way = (P, Q) => P.E(`(VC.peers.get('${Q.id}')||{}).way`), tip = P => P.E(`$('vTip')&&!$('vTip').hidden?$('vTip').textContent:''`);
/* how much of the sound is the voice that was put in: its pitch, from the piece an analyser holds. The best of a few such pieces:
   on a busy machine a page now and then comes too late with one, and that hole is not the coding's */
const pitch = async (P, Q) => { let r = [0, 0]; for (let i = 0; i < 4 && r[1] <= .9; i++) { const q = await pitch1(P, Q); if (q[1] > r[1]) r = q } return r };
const pitch1 = (P, Q) => P.E(`(async()=>{const q=VC.peers.get('${Q.id}'),a=VC.ctx.createAnalyser();a.fftSize=8192;q.lev.connect(a);await new Promise(r=>setTimeout(r,450));const x=new Float32Array(8192);a.getFloatTimeDomainData(x);q.lev.disconnect(a);let b=0,m=0,n=0;for(const v of x)n+=v*v;for(let l=Math.round(VC.ctx.sampleRate/400);l<VC.ctx.sampleRate/90;l++){let s=0,e=0;for(let i=0;i+l<8192;i++){s+=x[i]*x[i+l];e+=x[i+l]*x[i+l]}s/=Math.sqrt(n*e)||1;if(s>b+.02){b=s;m=l}}return [Math.round(VC.ctx.sampleRate/m),+b.toFixed(2)]})()`);
const PARTS = {
  async server() {
    const [A, B] = await Promise.all([player('Wren', {block: 1}), player('Hollis', {block: 1})]); await host(A); await join1(B); await both([A, B]); log('in the lobby, every direct connection blocked');
    await A.down(); await A.until('VC.talk', 'talking'); await A.say(1); const t = await hear(B, A, 'Wren is heard with no direct connection at all'); if (!t) return;
    ok(await way(A, B) == 's', 'heard through the server, ' + t + ' ms after the first press'); const q = await pitch(B, A); ok(Math.abs(q[0] - 170) < 4 && q[1] > .9, `and it is her voice (${q[0]} Hz, ${q[1]} like itself from one turn to the next)`);
    ok(await A.E('VR.c') == 1, 'as Opus'); await B.down(); await B.until('VC.talk', 'talking'); await B.say(1); ok(await hear(A, B), 'and the other way, both at once');
    const n0 = await A.E('[VR.sent,VC.ctx.currentTime,VR.lost]'); await sleep(2000); const n1 = await A.E('[VR.sent,VC.ctx.currentTime,VR.lost]'), r = (n1[0] - n0[0]) / (n1[1] - n0[1]); ok(r > 15 && r < 32, `${r.toFixed(1)} messages for each second of sound while she talks (25), ${n1[2] - n0[2]} left out on the way`);
    await B.up(); await B.say(0); await A.say(0); ok(await quiet(B, A), 'she stops: silence'); await sleep(1000); let s = await A.E('VR.sent'); await sleep(1500); ok(await A.E('VR.sent') == s, 'the button still held and nothing said: nothing is sent');
    await A.say(1); ok(await hear(B, A), 'and on she goes'); await A.up(); ok(await quiet(B, A), 'let go: silence'); await sleep(300); s = await A.E('VR.sent'); await sleep(1200); ok(await A.E('VR.sent') == s, 'and nothing is sent');
    /* a browser without WebCodecs, and one without AudioWorklet */
    const C = await player('Mara', {block: 1, plain: 1, noWorklet: 1}); await join1(C); await both([A, B, C]);
    await A.down(); await A.say(1); ok(await hear(C, A) && await hear(B, A), 'a browser with neither WebCodecs nor AudioWorklet hears her too'); ok(await A.E('VR.c') == 0, 'in the coding everybody can do'); const q2 = await pitch(C, A); ok(Math.abs(q2[0] - 170) < 4 && q2[1] > .9, `clearly (${q2})`);
    await A.up(); await C.down(); await C.until('VC.talk', 'talking'); await C.say(1); ok(await hear(A, C) && await hear(B, C), 'and is heard by both'); await C.up(); await C.say(0);
    await A.E(`pplSet('${C.id}','mv',1);vSendAll();0`); await A.down(); ok(await hear(B, A), 'one person muted: the other still hears her'); await sleep(600); ok(!await hears(C, A), 'the muted one gets nothing'); await A.E(`pplSet('${C.id}','mv',0);vSendAll();0`); await A.up();
    /* the network lets them through after all */
    for (const P of [A, B, C]) await P.E(`window.__block=false;for(const P of VC.peers.values())P.nextAt=0;0`); await A.down();
    ok(await A.until(`(P=>P.way=='d'&&P.pc.connectionState=='connected')(VC.peers.get('${B.id}'))`, 'the direct way takes over once it works', 45000) && await hear(B, A), 'the direct way takes over once it works, and she is still heard'); s = await A.E(`[VR.sent,VR.to.includes('${B.id}')]`); ok(!s[1], 'nothing more goes to him through the server'); await A.up();
  },
  async lost() {
    const [A, B] = await Promise.all([player('Wren'), player('Hollis')]); await host(A); await join1(B); await both([A, B]);
    const direct = (P, Q, ms = 40000) => P.until(`(P=>!!P&&P.way=='d'&&P.pc.connectionState=='connected')(VC.peers.get('${Q.id}'))`, 'a direct connection to ' + Q.name, ms);
    await A.down(); await A.until('VC.talk||window.__g', 'the microphone opens'); await A.say(1); const t = await hear(B, A, 'heard at once, while the connection is still being made'); if (!t) return; ok(true, 'heard ' + t + ' ms after joining and pressing'); ok(await direct(A, B) && await direct(B, A) && await hear(B, A), 'then straight from player to player');
    /* up, and carrying nothing */
    await A.E(`(async()=>{const s=VC.peers.get('${B.id}').send,o=s.getParameters();o.encodings[0].active=false;await s.setParameters(o)})()`); const t2 = await A.until(`VC.peers.get('${B.id}').way=='s'`, 'notices that it carries nothing', 9000); ok(t2 && await A.E(`VC.peers.get('${B.id}').pc.connectionState`) == 'connected' && await hear(B, A), `the connection says it is up and carries nothing: through the server after ${(t2 / 1000).toFixed(1)} s`);
    await A.E(`(async()=>{const s=VC.peers.get('${B.id}').send,o=s.getParameters();o.encodings[0].active=true;await s.setParameters(o)})()`); ok(await direct(A, B, 15000) && await hear(B, A), 'it carries again: straight again');
    /* the game's connection goes, with the button held */
    await A.E('Net.sock.close();0'); await A.until(`Net.kind!='online'`, 'the game is cut off', 5000); await sleep(700); ok(await A.until(`Net.kind=='online'&&VC.live&&VC.talk`, 'back, and talking without another press', 20000), 'the game comes back with the button still held: talking goes on'); ok(await hear(B, A, 'heard again', 15000), 'and is heard'); await A.up(); await A.say(0); await sleep(500); ok(!await A.E('VC.ptt||!!VC.down'), 'let go');
    /* again and again: the gate stood still while nobody was connected, and never said 'talking' after that (it was chance once, most of the time many times over) */
    { await A.down(); await A.say(1); await A.until('VC.talk', 'talks'); let n = 0; for (let i = 0; i < 4; i++) { await A.E('Net.sock.close();0'); await A.until(`Net.kind!='online'`, 'the game is cut off', 5000); await sleep(200 + i * 250); if (await A.until(`Net.kind=='online'&&VC.live&&VC.talk`, 'back, time ' + (i + 1), 6000)) n++; else { await A.up(); await A.down() } await sleep(700) } ok(n == 4, `cut off four times more with the button held: talking goes on ${n} times`); await A.up(); await A.say(0); await sleep(500) }
    await B.E('Net.sock.close();0'); await sleep(2500); await B.until(`Net.kind=='online'&&VC.live`, 'the other comes back', 20000); await A.down(); await A.say(1); ok(await hear(B, A, '', 15000), 'the listener was cut off: hears again');
    /* messages of the connection lost: the first offer, the first answer, every address */
    ok(await direct(A, B) && await direct(B, A), 'straight again after that');
    for (const [what, f] of [['the offer', `d=>d.sdp&&d.sdp.type=='offer'`], ['the answer', `d=>d.sdp&&d.sdp.type=='answer'`], ['every address', `d=>d.c`]]) {
      for (const P of [A, B]) await P.E(`window.__sg=window.__sg||vSig;window.__lost=0;window.__la=Date.now();vSig=(P,d)=>{const f=${f};if(f(d)&&(${what == 'every address'}?Date.now()-window.__la<12e3:window.__lost<1)){window.__lost++;return}__sg(P,d)};0`);
      const was = await A.E(`VC.peers.get('${B.id}').sid`); await A.E(`vRelink(VC.peers.get('${B.id}'),'test');0`); ok(await hear(B, A) && await A.until(`(P=>P.sid!='${was}'&&P.way=='d'&&P.pc.connectionState=='connected')(VC.peers.get('${B.id}'))`, what + ' lost', 60000) && await direct(B, A), what + ' lost on the way: heard all the while, and connected in the end (' + (await A.E('window.__lost') + await B.E('window.__lost')) + ' lost)');
    }
    for (const P of [A, B]) await P.E('vSig=window.__sg;0'); await Promise.all([A, B].map((P, i) => P.E(`vRelink(VC.peers.get('${[B, A][i].id}'),'test');0`))); ok(await direct(A, B) && await direct(B, A) && await hear(B, A), 'both call at once: one connection, and she is heard');
    /* late, and then the host goes */
    const C = await player('Mara'); await join1(C); await both([A, B, C]); ok(await hear(C, A), 'somebody who comes in while she talks hears her'); await A.up(); await A.say(0); await A.E('lobbyLeave();0'); await B.until('LB.host', 'hosts now', 20000); await C.down(); await C.say(1); ok(await hear(B, C, '', 15000), 'the host has left: the others go on hearing each other');
  },
  async mic() {
    const [A, B] = await Promise.all([player('Wren', {block: 1}), player('Hollis', {touch: 1})]); await host(A); await join1(B); await both([A, B]); await A.E(`window.__um=['NotAllowedError','Permission denied'];0`);
    await A.E(`$('vM').scrollIntoView();0`); await A.down(); await sleep(500); let t = await tip(A); ok(/blocked/.test(t) && /allow/.test(t) && t.length < 125, 'refused: "' + t + '"');
    const near = await A.E(`(()=>{const a=$('vTip').getBoundingClientRect(),b=$('vM').getBoundingClientRect();return [Math.round(Math.min(Math.abs(a.top-b.bottom),Math.abs(b.top-a.bottom))),a.left>=0&&a.right<=innerWidth&&a.top>=0&&a.bottom<=innerHeight]})()`); ok(near[0] <= 14 && near[1], 'at the button (' + near[0] + ' px from it), all of it on the screen'); if (process.env.SHOT) await A.p.screenshot({path: process.env.SHOT}); await A.up();
    await B.down(); await B.until('VC.talk', 'talking'); await B.say(1); ok(await hear(A, B), 'and she still hears the other'); ok(!await A.E('VC.ptt||VC.talk'), 'she is not left talking into nothing');
    for (const [n, m, re] of [['NotFoundError', 'x', /No microphone found/], ['NotReadableError', 'x', /Another app/], ['NotAllowedError', 'Permission dismissed', /pick Allow/], ['NotAllowedError', 'Permission denied by system', /settings/]]) { await A.E(`window.__um=${JSON.stringify([n, m])};0`); await A.down(); await sleep(350); t = await tip(A); ok(re.test(t), n + ', ' + m + ': "' + t + '"'); await A.up() }
    await A.E('window.__um=null;0'); await A.down(); await A.until('VC.talk', 'allowed: the next press works'); await A.say(1); ok(await hear(B, A), 'allowed again: the next press works, and is heard');
    await A.E(`for(const t of VC.mic.st.getTracks()){t.stop();t.onended()}0`); ok(await A.until('VC.mic&&VC.talk', 'another one is opened', 5000) && await hear(B, A), 'unplugged while talking: the next one is opened by itself'); await A.say(0); for (let i = 0; i < 40 && !/No sound/.test(t = await tip(A)); i++) await sleep(500); ok(/No sound/.test(t), 'a microphone that gives nothing: "' + t + '"'); await A.up();
    /* let go before it opened */
    await A.until('!VC.mic', 'closed'); await A.E('window.__umDelay=900;0'); await A.down(); await sleep(150); await A.up(); await sleep(1400); ok(!await A.E('!!VC.mic||VC.talk||VC.ptt'), 'let go before it opened: it does not stay on'); await A.E('window.__umDelay=0;0');
    /* a finger on the button that slides off it, and lets go there */
    await B.up(); await B.say(0); await sleep(400); const r = await B.E(`(r=>[r.left+r.width/2,r.top+r.height/2])($('vM').getBoundingClientRect())`), cdp = await B.cx.newCDPSession(B.p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type == 'touchEnd' ? [] : [{x, y}]});
    await touch('touchStart', ...r); await B.until('VC.talk', 'held with a finger', 5000); await B.say(1); for (let i = 1; i < 8; i++) { await touch('touchMove', r[0] - i * 25, r[1] + i * 25); await sleep(40) } await sleep(400); ok(await B.E('VC.talk') && await hear(A, B), 'the finger slides off the button: still talking'); await touch('touchEnd'); await sleep(400); ok(!await B.E('VC.talk||VC.ptt'), 'and lets go out there: off');
    /* the audio clock interrupted, as by a call */
    await B.down(); await B.say(1); await hear(A, B); await A.E('AU.ctx.suspend();0'); ok(await A.until(`AU.ctx.state=='running'`, 'the clock runs again', 6000) && await hear(A, B), 'the audio clock was stopped: it runs again by itself');
    await A.E(`Object.defineProperty(AU.ctx,'state',{get(){return window.__int?'interrupted':'running'},configurable:true});window.__int=1;window.__res=0;AU.ctx.resume=async()=>{window.__res++};0`); await sleep(1500); ok(await A.E('window.__res')>0, '"interrupted", as an iPhone says after a call: started again too'); await A.E(`delete AU.ctx.state;delete AU.ctx.resume;0`); await B.up();
    ok(await A.E(`(()=>{const u=navigator.userAgent,out=[];for(const [n,ua,re] of [['iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',/beside the address/],['Chrome on an iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1',/Open Settings/],['Instagram','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0',/Safari/],['Android','Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36',/Tap the icon/],['Mac Safari','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',/Safari menu/],['Firefox','Mozilla/5.0 (Windows NT 10.0; rv:130.0) Gecko/20100101 Firefox/130.0',/Click the lock/]]){Object.defineProperty(navigator,'userAgent',{get:()=>ua,configurable:true});const t=vMicWhy(new DOMException('','NotAllowedError'));if(!re.test(t)||!/blocked/.test(t)||t.length>125)out.push(n+': '+t)}delete navigator.userAgent;return out.join(' | ')})()`) === '', 'what to do is said for each kind of browser');
  },
  async hold() {
    const [A, B] = await Promise.all([player('Wren', {touch: 1}), player('Hollis')]); await host(A); await join1(B); await both([A, B]);
    const r = await A.E(`($('vM').scrollIntoView(),(r=>[r.left+r.width/2,r.top+r.height/2])($('vM').getBoundingClientRect()))`), cdp = await A.cx.newCDPSession(A.p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type == 'touchEnd' ? [] : [{x, y}]});
    await touch('touchStart', ...r); await A.until('VC.talk', 'held'); await A.E('Net.sock.close();0'); await A.until(`Net.kind!='online'&&!VC.live`, 'cut off'); ok(await A.E(`$('vM').hidden||!$('vM').offsetWidth`), 'cut off: the button is gone'); await touch('touchEnd'); await A.until(`Net.kind=='online'&&VC.live`, 'back'); await sleep(600);
    ok(!await A.E('VC.ptt||VC.talk||!!VC.down'), 'lifted while the game was away: not talking after it');  await A.E('vPttEnd();0'); await sleep(500);
    await touch('touchStart', ...r); await A.until('VC.talk', 'held'); await A.E(`{const D=$('chDock'),p=D.parentNode;document.body.append(D);p.append(D)}0`); await sleep(300); await touch('touchEnd'); await sleep(400);
    ok(!await A.E('VC.ptt||VC.talk||!!VC.down'), 'the button moved away under the finger: letting go ends it'); await A.E('vPttEnd();0'); await sleep(500);
    await B.E(`$('vM').focus();0`); await B.p.keyboard.down('Space'); await B.until('VC.talk', 'held with Space'); await B.E('Net.sock.close();0'); await B.until(`Net.kind!='online'&&!VC.live`, 'cut off'); await sleep(200); await B.p.keyboard.up('Space'); await B.until(`Net.kind=='online'&&VC.live`, 'back'); await sleep(600);
    ok(!await B.E('VC.ptt||VC.talk||!!VC.down'), 'Space let go while the game was away: not talking after it'); await B.E('vPttEnd();0');
  },
  async bad() {
    const [A, B, C] = await Promise.all([player('Wren', {block: 1}), player('Hollis', {block: 1}), player('Mara', {block: 1})]); await host(A); await join1(B); await join1(C); await both([A, B, C]);
    await A.down(); await A.until('VC.talk', 'talking'); await A.say(1); await hear(B, A); ok(await A.E('VR.c') == 1 && await hear(B, A), 'somebody talks, as Opus');
    await C.E(`{let i=0;const t=setInterval(()=>{if(++i>60)clearInterval(t);Net.send('vr',{to:['${B.id}'],q:i,c:1,b:1,d:['AAAA','////','B'.repeat(80)]})},40)}0`); await sleep(4000);
    ok(await B.E('VR.cap') == 2, 'rubbish from one does not take the good coding from everybody'); ok(await hear(B, A), 'and the others are still heard');
    await C.E(`{let i=0;const p=new Uint8Array(963);const t=setInterval(()=>{if(++i>150)clearInterval(t);Net.send('vr',{to:['${B.id}'],q:i,c:0,b:1,d:[vrTo64(p)]})},45)}0`); await sleep(7000);
    const q = await B.E(`(P=>P&&P.vj?P.vj.L.at-VC.ctx.currentTime:0)(VC.peers.get('${C.id}'))`); ok(q < .6, 'nobody can queue up sound at another: ' + q.toFixed(2) + ' s waiting');
  }};
for (const k of Object.keys(PARTS)) if (!PART || PART == k) { log('--- ' + k); try { await PARTS[k]() } catch (e) { ok(false, k + ': ' + e.message.slice(0, 600)) } for (const c of b.contexts()) await c.close().catch(() => {}) }
if (errs.length) { console.log(errs.slice(0, 10).join('\n')); ok(false, 'no page errors') }
console.log(fails ? fails + ' FAILED' : 'voice everywhere ok'); await b.close().catch(() => {}); srv.kill(); process.exit(fails ? 1 : 0);
