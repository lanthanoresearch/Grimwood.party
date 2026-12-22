// Screenshots of the chat and voice pieces on a phone (upright and sideways), without a server: the age question,
// the birthday, the chat panel (with a pretend game and friends filled in), the mic button and the talking names.
// Usage: node scripts/build.mjs && node scripts/shots-chat-phone.mjs   -> .shots-chat/phone-*.png
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), out = join(root, '.shots-chat'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const errs = [];
for (const [tag, vp] of [['up', {width: 390, height: 844}], ['side', {width: 844, height: 390}]]) {
  const ctx = await b.newContext({viewport: vp, isMobile: true, hasTouch: true});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(tag + ': ' + e.message));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
  await p.goto('file://' + join(root, 'index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 120000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`setDev('touch',1);0`); await p.waitForTimeout(1500);
  /* a dialog or the panel is shot once it has finished fading in (a fixed wait was too short on a busy machine) */
  const shot = async n => {
    await p.waitForTimeout(450);
    try { await p.waitForFunction(() => [...document.querySelectorAll('#dlg:not([hidden]), #dlg:not([hidden]) .dlg, #chP:not([hidden])')].every(e => getComputedStyle(e).opacity == '1'), null, {timeout: 20000}) } catch (e) {}
    await p.screenshot({path: join(out, 'phone-' + tag + '-' + n + '.png'), timeout: 240000}); console.log('shot', tag, n);
  };
  await E(`ageAsk()`); await shot('1-age');
  await E(`$('dlgR').querySelector('button').click()`); await p.waitForTimeout(200); await shot('2-birthday');
  await E(`dlgClose(1);AGE.v='a';ageSave();0`);
  /* a pretend game with three others, a few lines, one talking */
  await E(`Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.host=false;LB.solo=false;
    LB.players=[{id:'me1',name:ME.name||'You'},{id:'p2',name:'Hollis',fc:'ABCDEF'},{id:'p3',name:'Marrow',fc:'GHJKMN'},{id:'p4',name:'Ash'}];
    CHAT.code='K7QX';
    chatAdd({id:'p2',name:'Hollis',x:'anyone see the old barn from here?',k:'all',n:'a',st:'ok'});
    chatAdd({me:1,id:'me1',name:'You',x:'North-east, past the stream.',k:'all',n:'b',st:'ok'});
    chatAdd({id:'p3',name:'Marrow',x:'something is moving in the trees',k:'all',n:'c',st:'ok'});
    FR.fr=[{id:'f1',fc:'ABCDEF',name:'Hollis',st:'lobby'},{id:'f2',fc:'QRSTUV',name:'Wren',st:'off'}];ACCT.ready=true;
    dmPut('f2',{me:0,x:'you up for a night later?',at:Date.now()-3600e3,mid:'m1',st:'ok'});dmPut('f2',{me:1,x:'yes, after nine',at:Date.now()-3500e3,mid:'m2',st:'ok'});0`);
  await E(`chpShow('game')`); await shot('3-panel-game');
  await E(`chpShow('dm','f2')`); await shot('4-panel-thread');
  await E(`CHP.tab='voice';VC.live=true;chpDraw()`); await shot('5-panel-voice');
  await E(`chpClose();VC.live=false;0`);
  /* the lobby buttons: Chat and the mic */
  await E(`show('lobby');VC.live=true;chatButtons();vMeUI();VC.peers.set('p2',{id:'p2',talk:true,rule:'flat',g:1,pc:{connectionState:'connected'}});VC.talk=true;vListUI();0`);
  await shot('6-lobby-buttons');
  await E(`VC.peers.clear();VC.talk=false;VC.live=false;vListUI();chatButtons();0`);
}
await b.close();
if (errs.length) { console.log(errs.join('\n')); process.exit(1) }
console.log('phone shots ok');
