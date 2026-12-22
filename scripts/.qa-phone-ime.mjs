// QA probe: a phone's system keyboard (Android Chrome sends keydown key 'Unidentified', keyCode 229 for every key)
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), out = join(root, '.qa-chat');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const ctx = await b.newContext({viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true});
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}') });
await p.goto('file://' + join(root, 'index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`setDev('touch',1);0`);
await E(`audioInit();S.tut=1;SET.role='h';SET.soloWho='ai';ME.name='Wren';hostGame(1)`);
await E(`$('bGo').click()`);
for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;logic(.05)`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
await E(`window.__sent=[];Net.send=(t,o)=>__sent.push([t,o]);Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.solo=false;
  LB.players=[{id:'me1',name:'Wren'},{id:'p2',name:'Hollis'}];G.setup.solo=false;vTick=()=>{};
  for(const m of G.ents.filter(e=>e.mon)){m.pos=[G.me.pos[0]+120,m.pos[1],G.me.pos[2]+60];m.ai=null}chatButtons();0`);
await p.tap('#chT'); await p.waitForTimeout(1500);
const st = () => E(`JSON.stringify({dev:DEV,st:PH.st,touchHidden:$('touch').hidden,tb:document.querySelectorAll('#touch .tb').length,chT:$('chT').hidden,ph:$('phI').placeholder,x:PH.geo&&Math.round(PH.geo.x)})`);
console.log('after chat button', await st());
/* one key on the system keyboard, as Android Chrome reports it */
await E(`$('phI').dispatchEvent(new KeyboardEvent('keydown',{key:'Unidentified',keyCode:229,bubbles:true,cancelable:true}));$('phI').value='h';$('phI').dispatchEvent(new InputEvent('input',{bubbles:true}));0`);
await p.waitForTimeout(800);
console.log('after one IME key', await st());
await E(`$('phI').value='hello';$('phC').requestSubmit();0`); await p.waitForTimeout(1500);
console.log('after send', await st());
await E(`tick(.016);draw(.016);0`); await p.screenshot({path: join(out, 'ime-after-send.png'), timeout: 300000});
/* walking with it up on touch: the stick */
await E(`phOpen('up');0`); await p.waitForTimeout(800);
console.log('up', await st());
console.log('errs', errs.join(' | ') || 'none');
await b.close();
