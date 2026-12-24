// Text chat and voices, each turned off completely, and the two clean-up switches (docs/work/hunt-chat.md, part 2):
// one real page (with a fake microphone) through server/server.js, about a minute.
//   - the two big switches are the first thing in Settings, Voice and chat, whatever the age answer
//   - Text chat off: no line, no friend's message, no number, no pop-up, no chat button, no phone; rows under it hidden;
//     a friend's message waits and is there when it is on again; the others are told
//   - Voices off: nothing is heard, no connection, the microphone shut, no mic button; the others are told
//   - Family friendly names and Clean up chat are two switches; whoever had the one old switch off has both off
// SHOTS=folder also takes pictures of the settings at 844x390, 390x844 and 1280x720.
// Usage: node scripts/build.mjs && node scripts/test-chat-off.mjs
import {createRequire} from 'node:module';
import {mkdtempSync, mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname);
const T0 = Date.now(), log = (...a) => void console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };

const port = 20000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-chatoff-'));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 200 && !srvLog.includes('server on'); i++) await sleep(100);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']});
const stop = async code => { try { await b.close() } catch (e) {} srv.kill(); process.exit(code) };
const errs = [];
const ctx = await b.newContext({viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 1});
await ctx.grantPermissions(['microphone']);
const p = await ctx.newPage();
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|voice/.test(m.text()) && errs.push('console: ' + m.text()));
/* someone who had the one old family friendly switch off (S.ff false, no S.ffc yet) */
await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}'); if (!localStorage.getItem('gw_set')) localStorage.setItem('gw_set', '{"ff":false}') } catch (e) {} });
await p.goto(`http://127.0.0.1:${port}/`, {timeout: 180000, waitUntil: 'domcontentloaded'});
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(expr)) return true; await sleep(120) } ok(false, 'timed out: ' + what); return false };
/* what is on the screen, as a person would see it */
const seen = s => p.isVisible(s);
if (await seen('#wY')) await E(`$('wY').click()`);
await E(`ME.name='Wren';S.tut=1;audioInit();AU.ctx&&AU.ctx.resume();0`);
log('page up');

/* ---------- the two clean-up switches ---------- */
ok(await E(`S.ff===false&&S.ffc===false`), 'the old switch off: names and chat both stay off');
await E(`S.ff=true;S.ffc=true;openSet('access')`);
const acc = await E(`JSON.stringify([...$('pane').querySelectorAll('.tog .srl')].map(e=>e.firstChild.textContent))`);
ok(/"Family friendly names","Clean up chat"/.test(acc), 'Family friendly names and Clean up chat stand next to each other');
const bad = Buffer.from('c2hpdA==', 'base64').toString();
await E(`[...$('pane').querySelectorAll('.tog')].find(e=>/Clean up chat/.test(e.textContent)).click()`);
ok(await E(`S.ffc===false&&S.ff===true&&chatText({x:'${bad}'})=='${bad}'&&cleanName('${bad}')=='----'`), 'Clean up chat off changes chat, not names');
await E(`[...$('pane').querySelectorAll('.tog')].find(e=>/Clean up chat/.test(e.textContent)).click()`);
ok(await E(`chatText({x:'${bad}'})=='----'`), 'and on again cleans it');

/* ---------- the switches come first, whatever the age ---------- */
const order = `JSON.stringify([$('pane').firstElementChild.className,[...$('pane').querySelectorAll('.offb b')].map(e=>e.textContent)])`;
for (const [age, what] of [["{v:'a',at:''}", 'an adult'], ["{v:'m',at:'2099-01-01'}", 'someone under 18'], ["{v:'',at:''}", 'someone who has not answered']]) {
  await E(`(()=>{const o=${age};AGE.v=o.v;AGE.at=o.at;openSet('voice')})()`);
  ok(await E(order) == '["offsw",["Text chat","Voices"]]', 'the two switches are the first thing for ' + what);
}
await E(`AGE.v='a';AGE.at='';$('set').hidden=true;0`);

/* ---------- a game with someone in it ---------- */
await until(`Net.kind=='online'&&ACCT.ready`, 'online and signed in');
await E(`SET.open=false;SET.fill=false;SET.max=6;SET.mon=1;SET.who='ai';hostGame(0)`);
await until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a game code');
/* the other person is made up here: what they send comes in through the same door as from the server */
await E(`window.__sent=[];{const f=Net.send.bind(Net);Net.send=(t,o)=>{__sent.push([t,JSON.parse(JSON.stringify(o||{}))]);return f(t,o)}}
  LB.players.push({id:'zz',name:'Hollis',fc:'',ap:ME.ap});FR.fr=[{id:'acc2',name:'Marlow',st:'on',ap:ME.ap}];
  window.__line=x=>Net.on.chat({from:'zz',code:chatGame(),x,k:'all'});window.__dm=n=>dmGot({f:'acc2',id:ME.id,mid:n,n,at:Date.now(),box:{}});0`);
const keep = `if(!LB.players.some(p=>p.id=='zz'))LB.players.push({id:'zz',name:'Hollis',fc:'',ap:ME.ap});if(!FR.fr.length)FR.fr=[{id:'acc2',name:'Marlow',st:'on',ap:ME.ap}];`;
await until(`!$('lobby').hidden&&!!chatGame()&&CHAT.code==LB.code`, 'the lobby');   // (its chat starts empty)
await E(keep + `__line('see the barn?')`);
ok(await E(`CHAT.L.length==1&&CHAT.unread==1&&$('chF').children.length==1&&!$('chDock').hidden`) || log(await E(`JSON.stringify([CHAT.L.length,CHAT.unread,$('chF').children.length,$('chDock').hidden])`)), 'with chat on a line comes in, is counted and shows');
await until(`VC.live`, 'voice on', 20000);

/* ---------- Text chat off, in the game ---------- */
await E(`openSet('voice');$('pane').querySelectorAll('.offb')[0].click()`);
ok(await E(`S.vc.text===0&&JSON.parse(localStorage.getItem('gw_set')).vc.text===0`), 'Text chat off is kept on this device');
const heads = await E(`$('pane').textContent`);
ok(!/Game chat|Phone key|Messages from friends|Show new messages/.test(heads.split('Text in game chat')[0]) && /How you talk/.test(heads), 'its rows are gone, those of voices stay');
ok(await E(`CHAT.L.length==0&&CHAT.unread==0&&!$('chF').children.length`), 'what was on the screen is gone at once');
await E(`$('set').hidden=true;` + keep + `__line('anyone?');__dm('m1')`); await sleep(700);
ok(await E(`CHAT.L.length==0&&!$('chF').children.length&&CHAT.unread==0&&dmUnreadN()==0&&$('chBn').hidden`), 'no line, no message, no number');
ok(!(await E(`$('nc').children.length`)), 'no card about a friend\'s message');
ok(await E(`__sent.some(s=>s[0]=='dm'&&s[1].op=='off'&&s[1].id=='acc2')`), 'the friend is told that messages are off here');
await until(`__sent.some(s=>s[0]=='vs'&&s[1].xo)`, 'the others in the game are told', 5000);
await E(`document.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true}))`);
ok(await E(`$('chQ').hidden&&!!chatWhy()&&!!dmWhy(FR.fr[0])`), 'and there is no way to write either');
ok(/People/.test(await E(`$('chB').textContent`)), 'the button in the lobby is People (voices, block and report), not Chat');
await E(`$('chB').click()`);
ok(await E(`!$('chP').hidden&&CHP.tab=='voice'&&!$('chP').querySelector('textarea,.chcomp,form')`), 'it opens the people, with nowhere to write');
await E(`chpClose()`);

/* ---------- Voices off, too ---------- */
await until(`VC.live`, 'voice still runs with text chat off', 5000);
await E(`vcSet('mode','open');0`); await until(`!!VC.mic`, 'the microphone is open (open mic)', 20000);
await E(keep + `openSet('voice');$('pane').querySelectorAll('.offb')[1].click()`);
ok(await E(`!VC.live&&!VC.peers.size&&!voicesOn()`), 'Voices off stops voice at once');
await sleep(1500);
ok(await E(`!VC.mic&&!VC.live`), 'the microphone is shut');
ok(!/How you talk|Voice volume/.test(await E(`$('pane').textContent`)), 'its rows are gone');
await E(`__sent.length=0;$('set').hidden=true;` + keep + `Net.on.vs({from:'zz',on:1,t:1})`); await sleep(500);
ok(await E(`!VC.peers.size&&!__sent.some(s=>s[0]=='rtc')&&$('vM').hidden&&$('vB').hidden`), 'someone talking: no connection is made, no mic button');
await E(`vPttDown()`); await sleep(300);
ok(await E(`!VC.live&&!VC.mic`), 'the talk key does nothing');
await E(`CHOFF.saidAt=0;offSay(1)`); ok(await E(`__sent.some(s=>s[0]=='vs'&&s[1].vo&&s[1].xo&&!s[1].on)`), 'the others are told that both are off');

/* ---------- a night: no chat button, no phone, no mic button ---------- */
await E(`$('bGo').click()`); await until(`G.phase=='play'||G.phase=='cut'`, 'the night', 90000);
await E(`G.phase='play';` + keep + `__line('run!');__dm('m2');chatButtons()`); await sleep(500);
ok(await E(`$('chT').hidden&&$('vB').hidden&&$('phP').hidden&&PH.st=='down'&&dmUnreadN()==0`), 'in a night: no chat button, no phone, no pop-up, no mic button');
await E(`phOpen('type')`); ok(await E(`PH.st=='down'`), 'and the phone stays away');

/* ---------- on again ---------- */
await E(`textSet(1);voicesSet(1)`);
await E(keep + `__line('still there?')`); ok(await E(`CHAT.L.length==1`), 'on again: lines come in (the same line as before, so off was what kept it out)');
ok(await E(`dmUnreadN()==2&&dmThread('acc2').length==2`), 'on again: the friend\'s messages waited, unread');
await until(`VC.live`, 'voice comes back', 8000);
/* what I see of someone else who has it off */
await E(keep + `Net.on.vs({from:'zz',on:0,xo:1,vo:1})`);
ok(await E(`hasOff('zz')=='Chat and voices off'&&allTextOff()`), 'someone who has both off is shown so');

if (process.env.SHOTS) {
  mkdirSync(process.env.SHOTS, {recursive: true});
  const shot = async n => { await sleep(400); try { await p.screenshot({path: join(process.env.SHOTS, n + '.png'), timeout: 120000}); log('shot', n) } catch (e) { log('no shot', n) } };
    for (const [w, h] of [[844, 390], [1280, 720], [390, 844]]) {
    await p.setViewportSize({width: w, height: h});
    await E(`textSet(1);voicesSet(1);openSet('voice');$('pane').scrollTop=0`); await shot(`voice-on-${w}`);
    await E(`textSet(0);voicesSet(0);drawSet();$('pane').scrollTop=0`); await shot(`voice-off-${w}`);
    await E(`openSet('access');$('pane').scrollTop=0`); await shot(`access-${w}`);
  }
  await p.setViewportSize({width: 844, height: 390});
  await E(`$('set').hidden=true;textSet(0);voicesSet(1);` + keep + `chpShow('voice')`); await shot('people-844');
}
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(fails ? fails + ' failed' : 'chat off ok');
await stop(fails ? 1 : 0);
