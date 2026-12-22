// QA probe (review only): phone sideways 844x390 touch, portrait 390x844, desktop first person; peek and the touch buttons
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), out = join(root, '.qa-chat');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const [tag, vp, mob, fp] of [['side844', {width: 844, height: 390}, 1, 1], ['up390', {width: 390, height: 844}, 1, 0], ['desk-fp', {width: 1280, height: 720}, 0, 1]]) {
  if (only && !only.includes(tag)) continue;
  const ctx = await b.newContext({viewport: vp, isMobile: !!mob, hasTouch: !!mob});
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}') });
  await p.goto('file://' + join(root, 'index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  const shot = async n => { await E(`tick(.016);draw(.016);0`); try { await p.screenshot({path: join(out, tag + '-' + n + '.png'), timeout: 300000}); console.log('shot', tag, n) } catch (e) { console.log('shot failed', n, e.message.split('\n')[0]) } };
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  if (mob) await E(`setDev('touch',1);0`);
  await E(`audioInit();S.tut=1;S.fp=${fp ? 'true' : 'false'};SET.role='h';SET.soloWho='ai';ME.name='Wren';hostGame(1)`);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;logic(.05)`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  await E(`window.__sent=[];Net.send=(t,o)=>__sent.push([t,o]);Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.solo=false;
    LB.players=[{id:'me1',name:'Wren'},{id:'p2',name:'Hollis',fc:'ABCDEF'},{id:'p3',name:'Marrow',fc:'GHJKMN'}];G.setup.solo=false;vTick=()=>{};
    const H=G.ents.filter(e=>!e.mon&&e!==G.me);if(H[0])H[0].own='p2';if(H[1])H[1].own='p3';
    for(const m of G.ents.filter(e=>e.mon)){m.pos=[G.me.pos[0]+120,m.pos[1],G.me.pos[2]+60];m.ai=null}chatButtons();0`);
  await shot('0-hud');
  const tbs = () => E(`JSON.stringify([...document.querySelectorAll('#touch .tb')].map(b=>{const r=b.getBoundingClientRect();return [b.id||b.className,Math.round(r.left),Math.round(r.top),b.classList.contains('phoff')?'HIDDEN':'']}))`);
  if (mob) console.log(tag, 'buttons before', await tbs());
  console.log(tag, 'chT', await E(`(()=>{const r=$('chT').getBoundingClientRect();return [$('chT').hidden,Math.round(r.left),Math.round(r.top)].join()})()`));
  /* a line comes in while it is down: peek */
  await E(`chatAdd({id:'p2',name:'Hollis',x:'I hear something behind the cabin',k:'all'});0`); await p.waitForTimeout(2500);
  console.log(tag, 'peek state', await E(`PH.st+' '+PH.slide.toFixed(2)`));
  if (mob) console.log(tag, 'buttons during peek', await tbs());
  await shot('1-peek');
  /* open it typing, touch: chat button */
  await E(`phOpen('type');0`); await p.waitForTimeout(2500);
  await E(`chatAdd({id:'p3',name:'Marrow',x:'stay low, it went north, toward the old radio tower past the creek',k:'all'});0`);
  await p.keyboard.type('ok on my way, wait for me by the well please', {delay: 5});
  await p.waitForTimeout(800);
  if (mob) console.log(tag, 'buttons typing', await tbs());
  console.log(tag, 'phS rect', await E(`JSON.stringify((()=>{const b=$('phS').getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)})())`), 'fs', await E(`getComputedStyle($('phL')).fontSize`));
  await shot('2-typing');
  await E(`$('phC').requestSubmit();0`); await p.waitForTimeout(1500);
  await shot('3-up');
  /* hurt with it up */
  await E(`G.me.life-=30;0`); await p.waitForTimeout(150); await shot('4-hurt');
  console.log(tag, 'errs', errs.join(' | ') || 'none');
  await ctx.close();
}
await b.close();
