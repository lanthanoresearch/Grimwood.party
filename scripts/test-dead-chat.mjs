// Dead in a night with other people (docs/work/clear-screen.md): the chat opens by itself as a window at the right side
// and follows what is written; it can be put away and brought back; the chat button is off and there is no way to write
// or talk (that the server refuses it too: test-chat-server); nothing in it says who is dead. A phone, a keyboard and a
// controller. Frames are driven by hand, nothing is drawn; the network is off and what would be sent is kept.
// Usage: node scripts/build.mjs && node scripts/test-dead-chat.mjs [shots=dir]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), dir = (process.argv.find(a => a.startsWith('shots=')) || '').slice(6);
if (dir) mkdirSync(dir, {recursive: true});
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
for (const [dev, w, h] of [['touch', 844, 390], ['kb', 1280, 720], ['pad', 1280, 720]]) {
  const mob = dev == 'touch', ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: mob, hasTouch: mob});
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}') });
  await p.goto('file://' + join(root, 'index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s), until = async (s, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await E(s)) return true; await p.waitForTimeout(100) } return false };
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;S.calm=true;SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}show(null);$('hud').hidden=false;document.body.classList.remove('cine');setDev('${dev}',1);
    window.__sent=[];Net.send=(t,o)=>{__sent.push(t)};Net.kind='online';Net.id='me1';G.me.own='me1';Net.room=LB.code='K7QX';LB.in=true;LB.solo=false;G.setup.solo=false;LB.players=[{id:'me1',name:'You'},{id:'p2',name:'Hollis'},{id:'p3',name:'Marrow'}];vTick=()=>{};VC.live=true;
    const m=monsters()[0];m.ai=null;m.pos=[G.me.pos[0]+120,0,G.me.pos[2]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);clearTimeout(modeIntro.t);0`);
  const F = (n = 1, dt = .1) => E(`for(let i=0;i<${n};i++){T0+=${dt};logic(${dt});hud(${dt})}dlogTick();chatButtons();0`);
  const line = (n, x) => E(`chatAdd({id:'${n == 'Hollis' ? 'p2' : 'p3'}',name:'${n}',x:${JSON.stringify(x)},k:'all'});dlogTick();0`);
  await F(); await line('Hollis', 'I hear something behind the cabin');
  ok(await E(`$('dlog').hidden&&$('dlogT').hidden&&!$('chT').disabled`), dev + ': alive, no such window');
  await E(`killH(G.me,'claw');for(const h of hunters())if(h!==G.me){h.ai=null;h.life=99}0`); await F(5);
  ok(await E(`$('dlog').hidden`), dev + ': the moment of dying is not covered');
  await F(20);
  ok(await E(`!$('dlog').hidden&&/Hollis I hear something/.test($('dlogL').textContent)`), dev + ': then the chat opens by itself, with what was written');
  const R = await E(`(()=>{const r=$('dlog').getBoundingClientRect();return [r.left,r.right,innerWidth]})()`);
  ok(R[0] > R[2] * .6 && R[1] <= R[2], dev + ': it stands at the right side of the screen (' + R.map(Math.round) + ')');
  for (let i = 0; i < 24; i++) await line(i % 2 ? 'Marrow' : 'Hollis', 'line ' + i + ' of what the others say to each other');
  const end = () => E(`(()=>{const L=$('dlogL');return L.scrollHeight-L.scrollTop-L.clientHeight})()`);
  ok(await end() < 4 && /line 23/.test(await E(`$('dlogL').lastChild.textContent`)), dev + ': it follows what is written');
  await E(`$('dlogL').scrollTop=10;0`); await line('Marrow', 'one more');
  ok(await end() > 50, dev + ': read further up, it stays there'); await E(`$('dlogL').scrollTop=1e6;0`);
  if (dir) await p.screenshot({path: join(dir, 'dead-' + dev + '.png'), timeout: 120000});
  /* no way to write or talk */
  await E(`__sent=[];0`);
  if (mob) ok(await E(`!$('chT').hidden&&$('chT').disabled&&getComputedStyle($('chT')).pointerEvents=='none'`), dev + ': the chat button is there and off');
  else ok(await E(`$('chT').hidden`), dev + ': no sign of a chat key');
  await E(`$('chT').click();phOpen('type');vPttDown();0`); await p.waitForTimeout(150);
  ok(await E(`$('ph').hidden&&PH.st=='down'&&$('chP').hidden&&$('chQ').hidden&&$('vB').hidden&&!VC.ptt&&chatSend('hello')==chatOut()&&!__sent.includes('chat')&&!$('dlog').querySelector('input,textarea')`), dev + ': nothing to write or talk with, and nothing is sent');
  ok(!/dead|died|killed/i.test(await E(`$('dlog').textContent`)), dev + ': it never says who is dead');
  ok(!/dead/i.test(await E(`$('prt').textContent`)), dev + ': nor does the line about whom you watch');
  /* away and back */
  const key = async () => { if (mob) await p.tap(await E(`$('dlog').hidden`) ? '#dlogT' : '#dlogX'); else if (dev == 'kb') await p.keyboard.press('Enter'); else await E(`phPad([0,0,0,0,0,0,0,0,1],[]);0`); await F() };
  const who = await E(`CAMV.who`);
  await key(); ok(await E(`$('dlog').hidden&&!$('dlogT').hidden`), dev + ': it can be put away');
  await line('Hollis', 'are you there'); ok(await until(`!$('dlogN').hidden&&$('dlogN').textContent=='1'`), dev + ': its tab counts what is new');
  await key(); ok(await E(`!$('dlog').hidden&&$('dlogT').hidden&&/are you there/.test($('dlogL').lastChild.textContent)`), dev + ': and brought back');
  ok(await E(`CAMV.who`) == who, dev + ': that is not a click on the woods');
  /* the pause screen: not over it; alive again: gone */
  await E(`togglePause(true);dlogTick();0`); ok(await E(`$('dlog').hidden`), dev + ': not over the pause screen');
  /* the pause screen's own Chat and talk buttons are off too, and nothing opens the panel on the game's chat or voice */
  await E(`__sent=[];chatButtons();vMeUI();0`); await p.waitForTimeout(60);
  ok(await E(`$('chB').disabled&&$('vM').disabled&&!$('chDock').hidden&&$('chBn').hidden`), dev + ': the Chat and talk buttons on the pause screen are off');
  await p.click('#chB', {force: true}).catch(() => {}); await E(`$('chB').click();$('vM').dispatchEvent(new PointerEvent('pointerdown',{pointerId:1}));chpShow('game');chpShow('voice');chpShow();0`);
  ok(await E(`$('chP').hidden&&!VC.ptt&&!__sent.length`), dev + ': no panel, no voice from there');
  if (dir) await p.screenshot({path: join(dir, 'dead-pause-' + dev + '.png'), timeout: 120000});
  await E(`chpShow('friends');0`); ok(await E(`!$('chP').hidden&&$('chPT').children.length==1&&CHP.tab=='friends'`), dev + ': friends outside the game can still be written to, and only them');
  await E(`chpClose();togglePause(false);0`);
  /* what it says about when: until the night is over, or until you are back where the night brings you back */
  const mode0 = await E(`G.setup.mode`), foot = m => E(`(()=>{G.setup.mode='${m}';dlogTick();return $('dlogF').textContent+' / '+chatOut()})()`);
  for (const [m, re] of [['classic', /night is over.*night is over/], ['night', /night is over.*night is over/], ['hunt', /until you are back.*when you are back/], ['roam', /until you are back.*when you are back/]]) { const t = await foot(m); ok(re.test(t), dev + ', ' + m + ': ' + t) }
  await E(`G.setup.mode=${JSON.stringify(mode0)};dlogTick();0`);
  await E(`Object.assign(G.me,{state:'ok',life:100,deadT:0});0`); await F();
  ok(await E(`$('dlog').hidden&&$('dlogT').hidden&&!$('chT').disabled&&!$('chB').disabled&&!$('vM').disabled`), dev + ': alive again it is gone and the chat button works');
  /* a monster reads none of it, nor does someone with the chat off */
  await E(`Object.assign(G.me,{state:'dead',deadT:5,mon:true});dlogTick();0`); ok(await E(`$('dlog').hidden&&$('dlogT').hidden`), dev + ': a dead monster reads nothing'); await E(`G.me.mon=false;0`);
  await E(`vcSet('chat',false);dlogTick();0`); ok(await E(`$('dlog').hidden`), dev + ': with game chat off it stays away'); await E(`vcSet('chat',true);0`);
  ok(!errs.length, dev + ': no page errors ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}
await b.close();
console.log(fails ? fails + ' FAILED' : 'dead chat ok');
process.exit(fails ? 1 : 0);
