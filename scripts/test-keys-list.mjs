// Every key and controller button is picked in Settings, Controls, the talk and phone keys too, and not in Voice and chat
// (81b-keys.js). A taken key trades places and says so; what a player had set stays. And no chat or voice button while the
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
  const lab = a => p.locator(`#pane .key[data-a=${a}]`).textContent();
  ok(await lab('talk') == 'P' && await lab('phone') == 'Enter', 'the talk key a player had is in the Controls list, and so is the phone key');
  await p.locator('#pane .key[data-a=talk]').click(); await p.keyboard.press('KeyG');
  ok(await lab('talk') == 'G' && await lab('drop') == 'P' && await E(`pttKey()+S.keys.drop`) == 'KeyGKeyP', 'a taken key trades places: ' + await p.textContent('#toast'));
  await p.locator('#pane .key[data-a=jump]').click(); await p.keyboard.press('Enter'); ok(await E(`S.keys.jump+chatKey()`) == 'EnterSpace', 'the other way round too');
  await p.locator('#pane .key[data-a=jump]').click(); await p.keyboard.press('Escape'); ok(await lab('jump') == 'Enter' && await p.isVisible('#set'), 'Esc keeps the old one');
  await p.screenshot({path: out + '/keys.png'});
  await p.getByRole('button', {name: 'Put back'}).click(); ok(await lab('jump') == 'Space' && await lab('drop') == 'G' && await lab('phone') == 'Enter', 'Put back: all as the layout has them');
  await E(`vcSet('key','KeyU');keySet0('ijkl');0`); ok(await E(`new Set([...Object.values(S.keys),pttKey(),chatKey()]).size==Object.keys(S.keys).length+2`), 'a layout never leaves two jobs on one key');
  for (const l of ['wasd', 'esdf', 'ijkl', 'arrows']) ok(await E(`keySet0('${l}');new Set([...Object.values(S.keys),pttKey(),chatKey()]).size==Object.keys(S.keys).length+2`), 'layout ' + l + ': no key twice');
  /* the controller */
  await E(`window.__pads=[{connected:true,id:'pad',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];ctlTab='pad';drawSet();0`);
  const press = i => E(`{const B=window.__pads[0].buttons;padPoll(.1);B[${i}].pressed=true;padPoll(.1);B[${i}].pressed=false;padPoll(.1)}0`);
  ok(await lab('talk') == 'Not set', 'nothing talks on a controller until it is set');
  await p.locator('#pane .key[data-a=talk]').click(); await press(13); ok(await E(`padMap().talk+','+padMap().head`) == '13,-1' && await lab('head') == 'Not set', 'a button for talking: ' + await p.textContent('#toast'));
  await p.locator('#pane .key[data-a=head]').click(); await press(3); ok(await E(`padMap().head==3&&padMap().light==-1`), 'the job without one takes another');
  await p.locator('#pane .key[data-a=light]').click(); await press(9); ok(await E(`padMap().menu==9&&padMap().light==-1`), 'the menu button is never lost');
  await p.locator('#pane .key[data-a=jump]').click(); await press(2); ok(await E(`padMap().jump==2&&padMap().act==0`), 'two jobs trade');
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
