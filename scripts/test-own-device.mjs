// Each device keeps its own controls, screen and sound, and no choice of what to play with can lock anyone out (owner
// message 149): an account set to Controller on the computer, signed in on a phone, left the phone with nothing that
// worked. A phone and a computer, real taps, keys and a made-up controller.
// Usage: node scripts/test-own-device.mjs [root]
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
async function open(phone, kept) {
  const c = await b.newContext(phone ? {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 1} : {viewport: {width: 1000, height: 600}}), p = await c.newPage(); p.setDefaultTimeout(120000);
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  await p.addInitScript(k => { window.__T = 1; window.__NOAUDIO = 1; for (const x in k) localStorage.setItem('gw_' + x, JSON.stringify(k[x])); window.__pads = []; navigator.getGamepads = () => window.__pads }, {q: 'low', warn: 1, ...kept});
  await p.goto('file://' + resolve(process.argv[2] || '.', 'index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready); await p.waitForTimeout(100);
  const E = s => p.evaluate(s => window.__E(s), s); return {c, p, E};
}
const PC = {input: 'pad', bright: 1.4, vol: .2, pick: false, op: .3, full: false, txt: 2, units: 'met', fp: true, calm: true, keys: {jump: 'KeyJ'}};
{ /* a phone that already took the computer's choice, as every such phone has now */
  const {c, p, E} = await open(true, {set: {input: 'pad'}});
  ok(await E(`DEV`) == 'touch', 'a phone kept on Controller, with none there, starts with touch');
  await p.touchscreen.tap(5, 385); ok(await E(`DEV+TOUCH`) == 'touchtrue', 'a tap is touch');
  /* the account from the computer arrives */
  await E(`S.input='auto';S.bright=1;S.vol=.9;S.pick=true;adopt({name:'Ash',ap:{...ME.ap,hair:4},set:${JSON.stringify(PC)},at:5});0`);
  ok(await E(`[S.input,S.bright,S.vol,S.pick,S.op,S.full,S.txt].join()`) == 'auto,1,0.9,true,1,true,1', 'signing in leaves this device\'s controls, screen, sound and prompts alone');
  ok(await E(`[ME.name,ME.ap.hair,S.units,S.fp,S.calm,S.keys.jump].join()`) == 'Ash,4,met,true,true,KeyJ', 'the name, the person and how you play come along');
  /* chosen by hand on the phone */
  await E(`S.input='kb';setDev('kb',1);0`); await p.touchscreen.tap(5, 385); ok(await E(`TOUCH`), 'even set to Keyboard, a tap brings touch back');
  await E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.ct=CUTL;T0+=.05;logic(.05);G.me=G.me||hunters()[0];S.input='pad';setDev('pad',1)}0`);
  await p.touchscreen.tap(420, 60); ok(await E(`TOUCH&&!$('touch').hidden&&$('touch').querySelectorAll('.tb').length>3`), 'in a night set to Controller, a tap brings the touch buttons');
  await c.close();
}
{ const {c, p, E} = await open(false, {set: {input: 'pad'}});
  ok(await E(`DEV`) == 'kb', 'a computer kept on Controller, with none there, starts with the keyboard');
  await E(`window.__pads=[{connected:true,id:'pad',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];0`);
  await p.evaluate(() => dispatchEvent(new Event('gamepadconnected'))); ok(await E(`DEV`) == 'pad', 'plugged in: the controller');
  await p.keyboard.press('KeyL'); ok(await E(`DEV`) == 'pad', 'with it there the choice counts: a key does not change it');
  await E(`window.__pads=[];0`); await p.evaluate(() => dispatchEvent(new Event('gamepaddisconnected'))); ok(await E(`DEV`) == 'kb', 'pulled out: the keyboard again');
  await c.close();
}
await b.close(); console.log(fails ? fails + ' faults' : 'own-device ok'); process.exit(fails ? 1 : 0);
