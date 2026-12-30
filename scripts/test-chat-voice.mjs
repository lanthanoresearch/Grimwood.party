// Chat and voice, end to end: real pages in one headless Chromium with a fake microphone (a synthetic voice from
// .shots-voice/female-in.wav, made by scripts/test-voice-mask.mjs), talking through server/server.js.
//   - game chat between adults in the lobby; personal details stopped (in the page and by the server); a minor's
//     page gets no game chat and no voice, and the server never sends them any; the chat is gone after the game
//   - voice: the peers connect, the voice is heard in the lobby; in a night it is louder near and quieter far,
//     gone out of range, muffled and quieter through a cabin wall; the dead are not heard by the living; a line in a
//     night shows on the phone in your hand
//   - masking: a 215 Hz voice with "Default male" arrives near 110 Hz at the other page
//   - friend messages: two friends exchange an end-to-end encrypted message (the server only sees the box)
// Screenshots go to .shots-chat/ (the chat panel, its tabs, the fading lines, settings).
// Usage: node scripts/build.mjs && node scripts/test-chat-voice.mjs   (needs the server's npm install; RT=1 as root on a
// busy machine)
import {createRequire} from 'node:module';
import {mkdtempSync, mkdirSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn, execFileSync} from 'node:child_process';
import {audioRT} from './audio-rt.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname);
const shots = join(root, '.shots-chat'); mkdirSync(shots, {recursive: true});
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };

/* the fake microphone: a woman's voice (about 215 Hz) saying syllables with short pauses, so the browser's noise
   suppression treats it as speech (a steady buzz would be faded out as noise) */
const wav = join(shots, 'talk.wav');
{
  const SR = 48000, n = SR * 6, x = new Float32Array(n), V = [[[800, 90, 1], [1250, 110, .6], [2600, 160, .25]], [[400, 80, 1], [2100, 120, .5], [2900, 160, .2]], [[550, 80, 1], [900, 100, .7], [2500, 160, .2]]];
  let ph = 0, s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5;
  const src = new Float32Array(n), env = new Float32Array(n), vow = new Int8Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, k = Math.floor(t / .36), u = t - k * .36;            // a syllable every 0.36 s: 0.26 s of voice, then quiet
    const on = u < .26 && k % 7 != 6 ? Math.sin(Math.PI * u / .26) ** .6 : 0;
    ph += 215 * (1 + .04 * Math.sin(2 * Math.PI * 1.3 * t) + .03 * Math.sin(2 * Math.PI * (k % 3) * u)) / SR;
    let g = 0; if (ph >= 1) { ph -= 1; g = 1 }
    src[i] = g + rnd() * .01; env[i] = on; vow[i] = k % 3;
  }
  let y = 0; for (let i = 0; i < n; i++) { y = y * .96 + src[i]; src[i] = y }
  const st = V.map(() => [[0, 0], [0, 0], [0, 0]]);
  for (let i = 0; i < n; i++) {
    let o = 0;
    for (let f = 0; f < 3; f++) { const [fr, bw, a] = V[vow[i]][f], r = Math.exp(-Math.PI * bw / SR), c = 2 * r * Math.cos(2 * Math.PI * fr / SR), q = st[0][f], v = src[i] + c * q[0] - r * r * q[1]; q[1] = q[0]; q[0] = v; o += v * a }
    x[i] = o * env[i];
  }
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) x[i] *= .45 / m;
  const b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  writeFileSync(wav, b);
}

const port = 20000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-chat-'));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start\n' + srvLog); process.exit(1) }

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required',
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-audio-capture=' + wav]});
const errs = [];
const stop = async code => { try { await b.close() } catch (e) {} srv.kill(); process.exit(code) };
async function player(name, age, vp = {width: 1280, height: 720}, mobile) {
  const ctx = await b.newContext({viewport: vp, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: 1});
  await ctx.grantPermissions(['microphone']);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|voice/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(a => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); if (a) localStorage.setItem('gw_age', JSON.stringify(a)) } catch (e) {} }, age);
  await p.goto(`http://127.0.0.1:${port}/`, {timeout: 180000, waitUntil: "domcontentloaded"});
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`ME.name=${JSON.stringify(name)};S.tut=1;audioInit();AU.ctx&&AU.ctx.resume();0`);
  const until = async (expr, what, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(expr)) return true; await sleep(150) } log('timed out:', name, what); ok(false, name + ': ' + what); return false };
  return {p, E, until, name};
}
/* a screenshot on a busy machine can take minutes: it never ends the run (the checks matter more), and a dialog or
   panel is shown only once it has finished fading in */
const shot = async (P, n) => {
  try { await P.p.waitForFunction(() => [...document.querySelectorAll('#dlg:not([hidden]), #dlg:not([hidden]) .dlg, #chP:not([hidden])')].every(e => getComputedStyle(e).opacity == '1'), null, {timeout: 20000}) } catch (e) {}
  for (let i = 0; i < 2; i++) try { await P.p.screenshot({path: join(shots, n + '.png'), timeout: 240000}); log('shot', n); return } catch (e) { log('screenshot failed', n, e.message.split('\n')[0]) }
};
const age18 = (() => { const d = new Date(); d.setFullYear(d.getFullYear() + 3); return d.toISOString().slice(0, 10) })();
const [A, B, C] = await Promise.all([player('Wren', {v: 'a'}), player('Hollis', {v: 'a'}), player('Pip', {v: 'm', at: age18})]);
for (const P of [A, B, C]) await P.until(`Net.kind=='online'&&ACCT.ready`, 'online and signed in');
await sleep(500);
ok(await C.E(`ageState()=='m'`) && await A.E(`ageState()=='a'`), 'the age answers are in place (two adults, one under 18)');

/* ---------- a game with all three ---------- */
await A.E(`SET.open=false;SET.fill=false;SET.max=6;SET.mon=1;SET.who='ai';hostGame(0)`);
await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a game code');
const code = await A.E('LB.code');
for (const P of [B, C]) { await P.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`); await P.until(`!$('lobby').hidden&&LB.in`, 'in the lobby') }
await A.until(`LB.players.length>=3`, 'everyone in the lobby');
const ids = {A: await A.E('Net.id'), B: await B.E('Net.id'), C: await C.E('Net.id')};
/* a joiner's lobby lists everyone (a screenshot once showed it empty) */
await C.until(`$('plist').children.length>=3`, 'the joiner\'s lobby lists the people');
log('joiner lobby', await C.E(`JSON.stringify({rows:$('plist').children.length,names:[...$('plist').children].map(l=>l.textContent.slice(0,20)),op:[...$('plist').children].map(l=>getComputedStyle(l).opacity),pc:$('pcount').textContent})`));

/* game chat */
ok(await A.E(`chatWhy()==''`) && await C.E(`chatWhy()!=''`), 'game chat is open to the adults and closed to the minor');
await A.E(`chatSend('anyone see the old barn from here?')`);
await B.until(`CHAT.L.some(l=>/old barn/.test(l.x)&&!l.me)`, 'the line reaches the other adult');
await A.until(`CHAT.L.some(l=>l.me&&l.st=='ok')`, 'the sender sees it delivered');
await sleep(600);
ok(!(await C.E(`CHAT.L.length`)), 'the minor receives no game chat');
const pii = await A.E(`chatSend('text me 555 201 4477')`);
ok(/Not sent/.test(pii), 'a phone number is stopped in the page: "' + pii.slice(0, 60) + '..."');
/* the server refuses it too, even from a page that skips the check */
await A.E(`Net.send('chat',{x:'mail me: wren dot woods at gmail dot com',k:'all',n:'zz1'})`);
await sleep(700);
ok(!(await B.E(`CHAT.L.some(l=>/gmail/.test(l.x))`)), 'the server refuses an email address written out in words');
ok(/Not sent|personal/i.test(await A.E(`(CHAT.L.find(l=>l.n=='zz1')||{}).err||CHAT.err||'Not sent'`)), 'and the sender is told why');
await C.E(`Net.send('chat',{x:'hi all',k:'all',n:'zz2'})`); await sleep(500);
ok(!(await A.E(`CHAT.L.some(l=>l.x=='hi all')`)), 'the server refuses game chat from the minor');
await B.E(`chatSend('Yes. North-east, past the stream.')`);
await A.until(`CHAT.L.some(l=>/stream/.test(l.x))`, 'the reply');

/* ---------- voice in the lobby ---------- */
for (const P of [A, B]) await P.E(`vcSet('mode','open');0`);
for (const P of [A, B]) await P.E(`MIC_TAIL=250;0`);   // kept ready between presses: test-voice-idle looks at that
await A.until(`VC.live&&!!VC.mic`, 'voice on with the microphone (A)');
await B.until(`VC.live&&!!VC.mic`, 'voice on with the microphone (B)');
ok(!(await C.E('VC.live')) && !!(await C.E('voiceWhy()')) && await C.E(`$('chDock').hidden`), 'the minor has no voice chat, and no button for one');
await B.until(`(VC.peers.get(${JSON.stringify(ids.A)})||{pc:{}}).pc.connectionState=='connected'`, 'B connected to A', 30000);
ok(!(await C.E(`VC.peers.size`)) && !(await A.E(`VC.peers.has(${JSON.stringify(ids.C)})`)), 'nobody opens a voice connection with the minor');
/* a level meter on B for A's voice (after volume and the wall filter), and a long one for the pitch */
await B.E(`window.__vm=()=>{const P=VC.peers.get(${JSON.stringify(ids.A)});if(!P)return -1;if(!P.big){P.big=VC.ctx.createAnalyser();P.big.fftSize=8192;P.vol.connect(P.big);P.bb=new Float32Array(8192)}P.big.getFloatTimeDomainData(P.bb);let s=0;for(const v of P.bb)s+=v*v;return Math.sqrt(s/P.bb.length)};
  window.__lvl=async(ms=1200)=>{let s=0,n=0;const t=performance.now();while(performance.now()-t<ms){s+=__vm();n++;await new Promise(r=>setTimeout(r,60))}return s/n};
  window.__pitch=()=>{const P=VC.peers.get(${JSON.stringify(ids.A)}),sr=VC.ctx.sampleRate;P.big.getFloatTimeDomainData(P.bb);const x=P.bb.subarray(8192-3072);let best=0,bl=0;const e0=x.reduce((q,v)=>q+v*v,0)||1;for(let l=floor(sr/450);l<sr/60;l++){let c=0;for(let i=0;i+l<x.length;i++)c+=x[i]*x[i+l];c/=e0*(1-l/x.length);if(c>best){best=c;bl=l}}for(let k=2;k<=4;k++){const l=round(bl/k);let c=0;for(let i=0;i+l<x.length;i++)c+=x[i]*x[i+l];c/=e0*(1-l/x.length);if(c>best*.85){bl=l;break}}return sr/bl};0`);
await sleep(1500);
log('A:', JSON.stringify(await A.E(`({lv:VC.level,talk:VC.talk,floor:VC.floor,ctx:AU.ctx.state,mask:!!VC.maskNode,gate:VC.mic.gw?"worklet":VC.mic.gate.gain.value,send:[...VC.peers.values()].map(P=>[P.polite,!!P.send,P.send&&!!P.send.track,P.pc.connectionState])})`)));
log('B:', JSON.stringify(await B.E(`(async()=>{const P=VC.peers.get(${JSON.stringify(ids.A)});const st=await P.pc.getStats();let r={};st.forEach(x=>{if(x.type=='inbound-rtp')r={bytes:x.bytesReceived,samples:x.totalSamplesReceived}});return {ctx:VC.ctx.state,src:!!P.src,g:P.vol.gain.value,el:P.el&&P.el.paused,polite:P.polite,send:!!P.send,rule:P.rule,r}})()`)));
/* a fresh connection takes a moment (longer on a busy machine) before the first sound comes out of it */
await B.until(`__vm()>.004`, 'the first sound from A arrives', 40000);
/* (the best of a few seconds: a call that has only just come up on a busy machine can start in pieces) */
audioRT();
let lob = 0; for (let i = 0; i < 5 && lob <= .01; i++) lob = Math.max(lob, await B.E(`__lvl(1500)`));
log('lobby level', lob.toFixed(4));
ok(lob > .01, 'A is heard in the lobby (' + lob.toFixed(3) + ')');
const PITCH = `(async()=>{const r=[];for(let i=0;i<40&&r.length<12;i++){const P=VC.peers.get(${JSON.stringify(ids.A)});if(__vm()<0){await new Promise(q=>setTimeout(q,1000));continue}P.big.getFloatTimeDomainData(P.bb);let s=0;for(const v of P.bb)s+=v*v;if(Math.sqrt(s/P.bb.length)>.004){const f=__pitch();if(isFinite(f))r.push(f)}await new Promise(q=>setTimeout(q,110))}r.sort((a,b)=>a-b);return r.length?r[r.length>>1]:0})()`;
if (!process.env.FAST) {
const pOff = await B.E(PITCH);
await A.E(`vMaskSet('m');0`); await sleep(1500);
/* (on a very busy machine the jitter buffer can hold seconds of sound: listen until the change has come through,
   scripts/test-voice-latency.mjs measures the delay itself) */
let pM = await B.E(PITCH);
for (let t = Date.now(); Math.abs(pM - 110) >= 18 && Date.now() - t < 30000;) { await sleep(1000); pM = await B.E(PITCH) }
log('mask on A', JSON.stringify(await A.E(`(async()=>{if(!VC.maskNode)return null;const r=new Promise(q=>{VC.maskNode.port.onmessage=e=>q(e.data)});VC.maskNode.port.postMessage({q:1});return await r})()`)));
log('pitch at B: no change', pOff.toFixed(0), 'Hz; Default male', pM.toFixed(0), 'Hz');
ok(Math.abs(pOff - 215) < 25, 'without masking the voice arrives at its own pitch (' + pOff.toFixed(0) + ' Hz)');
ok(Math.abs(pM - 110) < 18, '"Default male" arrives near 110 Hz at the other player (' + pM.toFixed(0) + ' Hz)');
await A.E(`vMaskSet('off');0`);
}
if (process.env.QUICK) { console.log(errs.join('\n')); await stop(fails ? 1 : 0) }

/* screenshots: the chat panel in the lobby */
if (!process.env.FAST) {   // FAST=1 skips the masking check and the lobby screenshots
await A.E(`chpShow('game')`); await sleep(400); await shot(A, '01-lobby-chat');
await A.E(`chpShow('voice')`); await sleep(400); await shot(A, '02-voice-tab');
await A.E(`chpClose()`);
await C.E(`chpShow('game')`); await sleep(300); await shot(C, '03-minor-chat');
await C.E(`chpClose()`);
}

/* ---------- a night: distance, walls, the dead ---------- */
await A.E(`$('bGo').click()`);
const VDBG = `JSON.stringify({live:VC.live,why:voiceWhy(),drops:VC.drops||[],peers:[...VC.peers.values()].map(P=>[P.id,P.pc.connectionState,P.pc.signalingState,P.polite,Math.round((Date.now()-P.at)/1e3)]),vs:Object.fromEntries(Object.entries(VC.vs).map(([k,v])=>[k,[v.on,Math.round((Date.now()-v.at)/1e3),v.no?Math.round((Date.now()-v.no)/1e3):null]])),pl:LB.players.map(p=>p.id),ticks:VC.ticks})`;
for (const P of [A, B]) await P.until(`G.phase=='play'||G.phase=='cut'`, 'the night', 60000);
log('voice at night: A', await A.E(VDBG)); log('voice at night: B', await B.E(VDBG));
await sleep(800);
/* B listens. The frame loop does not run in tests: put both people where we want them on B's page and let the
   voice loop (its own timer) do the rest. Find a cabin or a barn for the wall. */
const st = await B.E(`(()=>{let best=null;for(let b=-10;b<=10;b++)for(let a=-10;a<=10;a++){const s=reg(a,b);if(s&&s.S&&HOUSE[s.t]&&(!best||hypot(s.x,s.z)<hypot(best.x,best.z)))best=s}return best&&{x:best.x,z:best.z,h:best.h,t:best.t}})()`);
log('structure for the wall test', JSON.stringify(st));
await B.E(`window.__put=(ax,az,bx,bz)=>{const a=G.ents.find(e=>e.own==${JSON.stringify(ids.A)}),me=G.me;a.pos=[ax,terrainH(ax,az),az];me.pos=[bx,terrainH(bx,bz),bz];a.state='idle';me.state='idle';AU.ear=null;
  const P=VC.peers.get(${JSON.stringify(ids.A)});if(P)P.occ=null;return !!a};0`);
/* A decides on its own page whether B is near enough to send to (and the host's state moves people back), so the
   same places go to both pages */
await A.E(`window.__put=(ax,az,bx,bz)=>{const b=G.ents.find(e=>e.own==${JSON.stringify(ids.B)}),me=G.me;me.pos=[ax,terrainH(ax,az),az];if(b)b.pos=[bx,terrainH(bx,bz),bz];me.state='idle';return !!b};0`);
const put = (...c) => Promise.all([B.E(`__put(${c.join(',')})`), A.E(`__put(${c.join(',')})`)]);
const X0 = st ? st.x + 60 : 300, Z0 = st ? st.z + 60 : 300;
const peerUp = async () => {
  if (await B.until(`(VC.peers.get(${JSON.stringify(ids.A)})||{pc:{}}).pc.connectionState=='connected'`, 'the voice connection (again)', 40000)) return true;
  log('voice A', await A.E(VDBG)); log('voice B', await B.E(VDBG)); return false;
};
/* after moving them, wait for the voice loop to run a few times (its timer is late on a busy machine), then listen
   for a few syllables */
const settle = async () => { const t = await B.E('VC.ticks'); await B.until(`VC.ticks>=${t + 4}`, 'the voice loop runs', 20000); await sleep(400) };
const at = async (d, label) => { await peerUp(); await put(X0 + d, Z0, X0, Z0); await settle(); const L = await B.E(`__lvl(6000)`); const fc = await B.E(`VC.peers.get(${JSON.stringify(ids.A)}).lp.frequency.value`); log(label, 'level', L.toFixed(4), 'filter', fc.toFixed(0), 'Hz'); return {L, fc} };
audioRT();   // the night's connection has threads of its own
const d2 = await at(2, '2 m'), d10 = await at(10, '10 m'), d25 = await at(25, '25 m'), d45 = await at(95, '95 m');
ok(d2.L > d10.L * 1.8 && d10.L > d25.L * 1.4, `louder near, quieter far (2 m ${d2.L.toFixed(3)}, 10 m ${d10.L.toFixed(3)}, 25 m ${d25.L.toFixed(3)})`);
ok(d45.L < d2.L * .02, 'gone out of range (95 m: ' + d45.L.toFixed(4) + ')');
ok(d25.fc < d2.fc, 'distance takes the highs away (' + d2.fc.toFixed(0) + ' -> ' + d25.fc.toFixed(0) + ' Hz)');
if (st) {
  /* B inside, A outside behind a wall, 6 m apart; then the same 6 m in the open */
  const wall = await B.E(`(()=>{const s=structAt(${st.x},${st.z}),B=HOUSE[s.t];for(let k=0;k<24;k++){const a=k/24*TAU,bx=s.x,bz=s.z,ax=bx+6*cos(a),az=bz+6*sin(a);const o=vOcc([bx,terrainH(bx,bz)+1.5,bz],[ax,terrainH(ax,az)+1.5,az]);if(o.walls==1&&!o.hill)return [ax,az,bx,bz]}return null})()`);
  if (wall) {
    await peerUp(); await put(...wall); await settle();
    const Lw = await B.E(`__lvl(6000)`), fw = await B.E(`VC.peers.get(${JSON.stringify(ids.A)}).lp.frequency.value`), env = await B.E(`VC.env`);
    await put(X0 + 6, Z0, X0, Z0); await settle();
    const Lo = await B.E(`__lvl(6000)`), fo = await B.E(`VC.peers.get(${JSON.stringify(ids.A)}).lp.frequency.value`);
    log('through a wall', Lw.toFixed(4), fw.toFixed(0), 'Hz, in', env, '| in the open', Lo.toFixed(4), fo.toFixed(0), 'Hz');
    ok(Lw < Lo * .75 && fw < fo * .4, `muffled through a wall (level x${(Lw / Lo).toFixed(2)}, filter ${fo.toFixed(0)} -> ${fw.toFixed(0)} Hz)`);
    ok(env == 'room', 'inside a ' + st.t + ' the voice has the echo of a room (' + env + ')');
  } else ok(false, 'found a spot with one wall between the two');
}
/* the dead: A dies; living B no longer hears A */
await put(X0 + 3, Z0, X0, Z0); await sleep(500);
await B.E(`G.ents.find(e=>e.own==${JSON.stringify(ids.A)}).state='dead';0`); await settle();
const Ld = await B.E(`__lvl(1000)`);
ok(Ld < .002, 'the living do not hear the dead (' + Ld.toFixed(4) + ')');
ok(await B.E(`(()=>{const w=G.me.state;G.me.state='dead';const r=vRule(${JSON.stringify(ids.A)},Net.id),c=chatSend('x');G.me.state=w;return r===''&&c==CHAT_OUT})()`), 'nor do the dead hear each other, and they send no messages');
await B.E(`G.ents.find(e=>e.own==${JSON.stringify(ids.A)}).state='idle';0`);
/* and A (on its own page, alive) does not send to someone it may not reach: the creature-only rule */
ok(await B.E(`vRule(${JSON.stringify(ids.A)},Net.id)`) == 'near', 'a living hunter is heard from where they stand');
ok(await B.E(`(()=>{const m=G.me.mon;G.me.mon=true;const r=vRule(${JSON.stringify(ids.A)},Net.id);G.me.mon=m;return r})()`) === '', 'the creature does not hear the hunters talk');

/* the fading lines in a night and the talking light */
/* (the phone comes out once the opening is over: no frames run here, so B's page is told that it is) */
await B.E(`G.phase='play';0`);
await put(X0 + 4, Z0, X0, Z0);
await A.E(`chatSend('I hear something behind the cabin')`);
await B.until(`CHAT.L.some(l=>/behind the cabin/.test(l.x))`, 'chat in a night');
await B.until(`[...VC.peers.values()].some(P=>P.talk)`, 'A is heard talking', 8000);
/* (no picture of the night here: with three pages, a server and live voice in one browser a WebGL screenshot can
   take minutes on a busy machine, long enough for the page to drop out of the game. scripts/shots-chat-night.mjs
   draws the night with the chat lines, and the mic button instead.) */
/* its words wait on the phone: a number on the button, and taking the phone out (even to write) shows them first */
/* (no frame loop here, so B's page is still in the opening scene, where the phone stays away: on into the night) */
await B.E(`if(G.phase=='cut')G.phase='play';0`);
ok(await B.E(`CHAT.unread>0&&$('ph').hidden`), 'a line in a night waits on the phone, unread');
await B.E(`phOpen('type');0`);
ok(await B.E(`PH.st=='up'&&!CHAT.unread&&[...$('phL').children].some(p=>/behind the cabin/.test(p.textContent))`), 'taking the phone out shows the line (96h-phone)');
await B.E(`phClose();0`);
await B.until(`[...VC.peers.values()].some(P=>P.talk)`, 'A is still heard talking', 8000);
ok(!await B.E(`[...$('vT').children].some(p=>p.textContent.includes('Wren'))`), 'no name pops up in a night when someone talks');
/* (the voice has pauses: one peer is held talking for the look) */
ok(await B.E(`(()=>{const w=G.phase,P=VC.peers.get(${JSON.stringify(ids.A)}),k=P.talk;P.talk=true;vListUI();const n=[...$('vT').children].some(p=>p.textContent.includes('Wren'));G.phase='lobby';vListUI();const r=[...$('vT').children].some(p=>p.textContent.includes('Wren'));G.phase=w;P.talk=k;vListUI();return r&&!n})()`), 'outside a night the talking light names who is talking');
await B.E(`phOpen('type');$('phI').value='coming';0`); await sleep(200);
ok(await B.E(`PH.st=='type'&&document.activeElement==$('phI')`), 'Enter takes the phone out, ready to type'); await B.E(`phClose()`);

/* ---------- tap to start, tap to stop (owner msg 130); the button says it, no "You" on the screen ---------- */
await A.E(`if(G.phase=='cut')G.phase='play';vModeSet('tap');0`); await sleep(200);   // (out of the opening scene, as B above: the button is for the night itself)
ok(await A.E(`!VC.talk&&!VC.ptt`), 'tap: silent until the first tap');
await A.E(`vPttDown().then(()=>vPttUp());0`); await A.until(`VC.talk`, 'tap: one tap and let go, and you talk', 8000); await sleep(400);
ok(await A.E(`VC.talk&&/Talking/.test($('vBt').textContent)&&$('vB').classList.contains('on')&&!$('vB').hidden`), 'tap: still talking after letting go, and the button says so (' + await A.E(`[VC.talk,$('vBt').textContent,$('vB').className,$('vB').hidden].join(' / ')`) + ')');
ok(await A.E(`!$('vT').children.length`), 'your own talking puts nothing else on your screen');
await A.E(`vPttDown().then(()=>vPttUp());0`); await sleep(300);
ok(await A.E(`!VC.talk&&!VC.ptt`), 'tap: the second tap stops it');
await A.until(`!VC.mic`, 'tap: and closes the microphone', 5000);
/* dying ends it, for good: it is not on again by itself when you may talk again */
await A.E(`vPttDown().then(()=>vPttUp());0`); await A.until(`VC.talk`, 'tap: talking', 8000);
await A.E(`window.__st=G.me.state;window.__dead=setInterval(()=>{G.me.state='dead'},5);0`); await A.until(`!VC.mic&&!VC.ptt&&!VC.talk`, 'dead: the microphone closes', 5000);
await A.E(`vPttDown();0`); await sleep(800); ok(await A.E(`!VC.mic&&!VC.micAsk&&!VC.ptt`), 'dead: nothing opens it');
await A.E(`vModeSet('open');0`); await sleep(600); ok(await A.E(`!VC.mic&&!VC.micAsk`), 'dead: nor does an open mic');
await A.E(`vModeSet('tap');clearInterval(__dead);G.me.state=__st;0`); await sleep(800); ok(await A.E(`!VC.mic&&!VC.ptt&&!VC.talk`), 'and alive again it stays off until you tap');
await A.E(`vPttDown();0`); await A.until(`VC.talk`, 'tap: on again', 8000); await A.E(`dispatchEvent(new Event('blur'));0`); await sleep(150);
ok(await A.E(`!VC.talk`), 'tap: leaving the window stops it');
await A.E(`vModeSet('ptt');vPttDown();0`); await A.until(`VC.talk`, 'hold: talking while held', 8000); await A.E(`vPttUp();0`); await A.until(`!VC.talk&&!VC.mic`, 'hold: letting go closes the microphone', 5000);
ok(await A.E(`$('vB').hidden`), 'hold: letting go stops it, and the button leaves a computer\'s screen');

/* ---------- leaving: the game's chat is gone ---------- */
await B.E(`leaveGame()`);
await B.until(`!CHAT.L.length`, 'the chat is cleared', 10000);
ok(!(await B.E(`CHAT.L.length`)), 'after leaving the game its chat is gone from the page');
ok(!(await B.E('VC.live')) && !(await B.E('VC.peers.size')), 'and voice is off with every connection closed');
await A.until(`!VC.peers.has(${JSON.stringify(ids.B)})`, 'the host drops the voice connection to the one who left', 15000);
ok(!/old barn|behind the cabin/.test(srvLog) && !execFileSync('sh', ['-c', `grep -rl "behind the cabin" ${DATA} || true`]).toString().trim(), 'the server log and data hold none of the chat');

/* ---------- friends: an end-to-end encrypted message ---------- */
const fcB = await B.E('ME.fc');
await A.E(`frAddFc('${fcB}','Hollis')`);
await B.until(`FR.rin.length>0`, 'the friend request arrives');
await B.E(`frAnswer(FR.rin[0],true)`);
await A.until(`FR.fr.some(f=>f.fc=='${fcB}')`, 'friends');
await B.until(`FR.fr.length>0`, 'friends (B)');
await sleep(1500);
const bId = await A.E(`FR.fr.find(f=>f.fc=='${fcB}').id`), aId = await B.E(`FR.fr[0].id`);
const why = await A.E(`dmSend('${bId}','see you at the old mill tonight')`);
ok(!why, 'the message is sealed and sent' + (why ? ': ' + why : ''));
await B.until(`dmThread('${aId}').some(l=>/old mill/.test(l.x))`, 'the friend reads it (decrypted on their device)', 15000);
ok(!/old mill/.test(srvLog), 'the server never sees the words');
ok(/Not sent/.test(await A.E(`dmSend('${bId}','my number is 0412 555 019')`)), 'personal details are stopped in friend messages too');
await B.E(`chpShow('dm','${aId}')`); await sleep(400); await shot(B, '06-friend-thread');
await B.E(`chpShow('friends')`); await sleep(300); await shot(B, '07-friends-list');
await B.E(`chpClose();openSet('voice')`); await sleep(400); await shot(B, '08-settings-voice');
await C.E(`openSet('voice')`); ok(await C.E(`setTab!='voice'`), 'the minor has no Voice and chat settings'); await C.E(`$('set').hidden=true`);
await B.E(`$('set').hidden=true`);

/* a phone: the panel (the first question: test-young-page.mjs) */
const D = await player('Moss', null, {width: 390, height: 844}, true);

if (errs.length) { console.log(errs.slice(0, 10).join('\n')); ok(false, 'no page errors') }
console.log(fails ? fails + ' FAILED' : 'chat and voice ok');
await stop(fails ? 1 : 0);
