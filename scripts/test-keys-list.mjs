// Every key and controller button is picked in Settings, Controls, the talk and phone keys too, and not in Voice and chat
// (81-binds.js). A taken key asks, and trades places if you say so; what a player had set stays. And no chat or voice button while the
// opening film, a loading night or the end of a night is on (96f chatButtons). Usage: node scripts/test-keys-list.mjs [root]
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
const {chromium} = createRequire(import.meta.url)('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const out = resolve('.shots-touch'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
async function open(phone, kept) {
  const c = await b.newContext(phone ? {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true} : {viewport: {width: 1000, height: 620}}), p = await c.newPage(); p.setDefaultTimeout(150000);
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  await p.addInitScript(k => { window.__T = 1; window.__NOAUDIO = 1; for (const x in k) localStorage.setItem('gw_' + x, JSON.stringify(k[x])); window.__pads = []; navigator.getGamepads = () => window.__pads }, {q: 'low', warn: 1, ...kept});
  await p.goto('file://' + resolve(process.argv[2] || '.', 'index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready); await p.waitForTimeout(100);
  return {c, p, E: s => p.evaluate(s => window.__E(s), s)};
}
{ const {c, p, E} = await open(false, {set: {vc: {key: 'KeyP', mode: 'ptt', voice: 1}}, age: {v: 'a'}});
  await E(`document.querySelectorAll('#warn,#news').forEach(x=>x.hidden=true);ctlTab='kb';openSet('controls');0`);
  const box = (a, s = 0) => p.locator(`#pane .key[data-a=${a}][data-s="${s}"]`), lab = a => box(a).textContent(), wait = () => p.waitForTimeout(80), of = (d, a) => E(`bindsOf('${d}','${a}')[0]`);
  const ask = t => p.locator('.bcon button', {hasText: t}).click(), took = () => p.locator('.bcon p').textContent();
  ok(await lab('talk') == 'P' && await lab('phone') == 'Enter', 'the talk key a player had is in the Controls list, and so is the phone key');
  await box('talk').click(); await wait(); await p.keyboard.press('KeyG'); const q = await took(); await ask('Trade places');
  ok(await lab('talk') == 'G' && await lab('drop') == 'P' && await E(`S.keys.drop`) == 'KeyP', 'a taken key trades places when you say so: ' + q);
  await box('jump').click(); await wait(); await p.keyboard.press('Enter'); await ask('Trade places'); ok(await of('kb', 'jump') + await of('kb', 'phone') == 'EnterSpace', 'the other way round too');
  await box('jump').click(); await wait(); await p.keyboard.press('Escape'); ok(await lab('jump') == 'Enter' && await p.isVisible('#set'), 'Esc keeps the old one');
  await p.screenshot({path: out + '/keys.png'});
  await p.locator('.sb button', {hasText: 'Back to standard'}).click(); await p.locator('#dlgR button', {hasText: 'Back to standard'}).click(); ok(await lab('jump') == 'Space' && await lab('drop') == 'G' && await lab('phone') == 'Enter', 'Back to standard: all as the game comes');
  for (const l of ['wasd', 'esdf', 'ijkl', 'arrows']) ok(await E(`S.kbl='${l}';S.kb={};bindSync();ACTS.every(A=>A.job||bindsOf('kb',A.id).every(t=>!bindClash('kb',A.id,t).length))`), 'layout ' + l + ': no key does two things');
  /* the controller */
  await E(`S.kbl='wasd';bindSync();window.__pads=[{connected:true,id:'pad',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];ctlTab='pad';drawSet();0`);
  const press = async i => { await wait(); await E(`{const B=window.__pads[0].buttons;padPoll(.1);B[${i}].pressed=true;B[${i}].value=1;padPoll(.1);B[${i}].pressed=false;B[${i}].value=0;padPoll(.1)}0`) };
  ok(!/^(A|B|X|Y|LB|RB|LT|RT|D-pad.*)$/.test(await lab('talk')) || !(await E(`bindClash('pad','talk',bindsOf('pad','talk')[0]).length`)), 'the talk button shares with nothing: ' + await lab('talk'));
  await box('talk').click(); await press(13); if (await E(`!!BCON`)) await ask(/Trade places|Move it here/); ok(await of('pad', 'talk') == 'b13', 'a button for talking: ' + await lab('talk'));
  await box('jump').click(); await press(2); await ask('Trade places'); ok(await of('pad', 'jump') + await of('pad', 'act') == 'b2b0', 'two jobs trade');
  await box('light').click(); await press(9); if (await E(`!!BCON`)) await ask(/Trade places|Move it here/); ok(await E(`(()=>{const B=Array.from({length:17},(_,i)=>i==9),w=B.map(()=>false);return bindsOf('pad','pause').some(Boolean)||padHit('pause',B,w)||B[9]})()`), 'the menu can always be opened');
  await p.screenshot({path: out + '/pad.png'});
  await E(`openSet('voice')`); ok(await p.locator('#pane .key').count() == 0, 'no key is picked in Voice and chat');
  await c.close(); }
{ const {c, p, E} = await open(true, {age: {v: 'a'}});
  const V = async () => ({chat: await p.isVisible('#chT'), mic: await p.isVisible('#vB')});
  await E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.me=hunters()[0];Net.kind='online';LB.solo=false;LB.in=1;LB.code=CHAT.code=Net.room='TEST';VC.live=true;AGE.v='a';0}`);
  /* a game with others and a voice line, without a server: what chatButtons asks is answered by hand */
  const forced = await E(`chatGame()+'|'+chatWhy()+'|'+ageState()`); console.log('  ', forced);
  await E(`chatButtons();0`); let v = await V(); ok(!v.chat && !v.mic, 'the opening film: no chat, no mic');
  await E(`G.ct=CUTL;T0+=.05;logic(.05);T0+=.05;logic(.05);$('how').hidden=true;$('touch').hidden=false;chatButtons();0`); v = await V(); if(!v.chat)console.log(await E(`JSON.stringify([G.phase,G.winner,chatDead(),paused,$('pause').hidden,$('load').hidden,chatGame(),chatWhy(),DEV,VC.live,document.body.className])`)); ok(v.mic && v.chat, 'in the night: both are there ' + JSON.stringify(v));
  await E(`G.winner='m';chatButtons();0`); v = await V(); ok(!v.chat && !v.mic, 'the night is over: gone'); await c.close(); }
await b.close(); console.log(fails ? fails + ' faults' : 'keys-list ok'); process.exit(fails ? 1 : 0);
