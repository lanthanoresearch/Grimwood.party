// Controls: rebinding on every device and the whole night's verbs on each input type (docs/work/controls.md item 5).
// - Keyboard and mouse: real key, mouse-button and wheel events. Set a key in Settings by pressing it, set a mouse button and
//   the wheel, a clash asks (swap / both / cancel), reset one action and the whole device, and it is all still there after
//   a reload. Then a night played on the keyboard and mouse alone: every action does its thing through the bindings.
// - Controller: a stubbed navigator.getGamepads (an Xbox pad). Set a button and a stick direction by pressing them, a clash,
//   reset, after a reload; then every action from the pad alone.
// - Touch: the buttons by pointer events; the layout editor keeps upright and sideways apart, per-button size and opacity.
// - Screenshots of the controls screens at desktop and phone sizes (out: .shots-gp/controls).
// Usage: node scripts/test-controls.mjs [only=kb,pad,touch,shots]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', '').split(',').filter(Boolean), want = s => !ONLY.length || ONLY.includes(s);
const out = resolve('.shots-gp/controls'); mkdirSync(out, {recursive: true});
let fails = 0, oks = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (ok) oks++; else fails++ };

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const ctx = await b.newContext({viewport: {width: 1280, height: 720}});
const errs = [];
/* a controller the page can see: buttons and axes this script moves */
await ctx.addInitScript(() => {
  window.__T = 1;
  try { localStorage.setItem('gw_q', JSON.stringify('low')) } catch (e) {}
  const pad = {id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', index: 0, connected: true, mapping: 'standard',
    buttons: Array.from({length: 17}, () => ({pressed: false, value: 0, touched: false})), axes: [0, 0, 0, 0], vibrationActuator: null};
  window.__pad = pad; window.__padOn = false;
  Object.defineProperty(navigator, 'getGamepads', {value: () => window.__padOn ? [pad] : [], configurable: true});
});
let p, E;
async function open() {
  p = await ctx.newPage();
  p.on('pageerror', e => { errs.push(e.message); console.error('pageerror: ' + e.message) });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  E = s => p.evaluate(s => window.__E(s), s);
  /* the canvas is never drawn here (__T): hide it so the screenshots are the interface alone */
  await E(`canvas.style.visibility='hidden';document.querySelectorAll('#warn').forEach(x=>x.hidden=true);0`);
}
async function night(role = 'h') {
  await E(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1)`);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  /* the sunset's film class is taken off by a drawn frame (85-fx-camera-input); frames here are not drawn */
  await E(`document.body.classList.remove('cine');0`);
  /* everyone else far away and still, so nothing interrupts */
  await E(`for(const o of G.ents)if(o!==G.me){o.ai=null;o.pos=[o.pos[0]+120,0,o.pos[2]+120];o.pos[1]=terrainH(o.pos[0],o.pos[2])}window.DAY=1;0`);
}
const logic = (n = 1) => E(`for(let i=0;i<${n};i++){T0+=1/30;padPoll(1/30);logic(1/30)}0`);
const fresh = () => E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.use=null;m.act=null;m.en=100;IN.d={};IN.e={};IN.rmb=0;IN.thw=0;IN.st=0;INM.prone=0;BH.clear();paused=false;$('pause').hidden=true;return 0})()`);
const openCtl = async tab => { await E(`openSet('controls');ctlTab='${tab}';drawSet();0`); await p.waitForTimeout(80) };
/* the slot button of an action's row in the open list */
const slot = (n, s) => p.locator('#pane .kr2').filter({has: p.locator('.srl', {hasText: new RegExp('^' + n.replace(/[()]/g, '\\$&'))})}).locator('.key').nth(s);
const resetBtn = n => p.locator('#pane .kr2').filter({has: p.locator('.srl', {hasText: new RegExp('^' + n.replace(/[()]/g, '\\$&'))})}).locator('.kz');
const J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
/* a real wheel turn. It goes through the compositor, which on a loaded machine can take seconds to hand it to the page
   (and the call itself can hang): wait for it until done() is true, and if it never comes send the page's own wheel
   event, which the same listeners take */
const wheel = async (dy, done) => {
  await Promise.race([p.mouse.wheel(0, dy), new Promise(r => setTimeout(r, 3000))]);
  for (let i = 0; i < 20 && !(await J(done)); i++) await p.waitForTimeout(150);
  if (!(await J(done))) await E(`dispatchEvent(new WheelEvent('wheel',{deltaY:${dy},cancelable:true}));0`);
};
const shot = async name => { await p.screenshot({path: `${out}/${name}.png`}); console.log('shot', name) };

await open();
if (await p.isVisible('#wY')) await E(`$('wY').click()`);

/* ---------------- keyboard and mouse ---------------- */
if (want('kb')) {
  await E(`S.ctlAdv=true;saveAll();0`);
  await openCtl('kb');
  /* set Jump to K by pressing it */
  await slot('Jump', 0).click(); await p.keyboard.press('KeyK');
  check((await J(`bindsOf('kb','jump')`))[0] == 'KeyK', 'keyboard: Jump set to K by pressing it');
  /* a clash: Jump -> E (already Pick up) asks, Swap gives Pick up the K */
  await slot('Jump', 0).click(); await p.keyboard.press('KeyE');
  check(await p.isVisible('#pane .bcon'), 'keyboard: E for Jump warns that E is already Pick up');
  await p.locator('#pane .bcon button', {hasText: 'Swap'}).click();
  check((await J(`[bindsOf('kb','jump')[0],bindsOf('kb','act')[0]]`)).join() == 'KeyE,KeyK', 'keyboard: Swap: Jump on E, Pick up takes K');
  /* Cancel leaves things alone */
  await slot('Jump', 0).click(); await p.keyboard.press('KeyG'); await p.locator('#pane .bcon button', {hasText: 'Cancel'}).click();
  check((await J(`bindsOf('kb','jump')[0]`)) == 'KeyE', 'keyboard: Cancel keeps the old key');
  /* a mouse button and the wheel */
  await slot('Drop what you hold', 1).click(); await p.waitForTimeout(120); await p.mouse.move(640, 300); await p.mouse.down({button: 'middle'}); await p.mouse.up({button: 'middle'});
  check((await J(`bindsOf('kb','drop')[1]`)) == 'M1', 'mouse: middle click set as the second Drop');
  await slot('Look left', 0).click(); await p.waitForTimeout(120); await p.mouse.move(640, 300); await wheel(120, '!BCAP');
  /* the wheel already lowers the torch: it asks; keep it for both */
  const wst = await J(`JSON.stringify({BCAP,BCON:BCON&&{a:BCON.a,tok:BCON.tok},n:document.querySelectorAll('.bcon').length})`);
  const wc = await p.isVisible('#pane .bcon'); if (wc) await p.locator('#pane .bcon button', {hasText: 'Use it for both'}).click();
  check(wc && (await J(`[bindsOf('kb','lookL')[0],bindsOf('kb','torchDn')[0]]`)).join() == 'WD,WD', `mouse: wheel down for Look left asks (it lowers the torch), and Use it for both keeps it on both${wc ? '' : ' ' + wst}`);
  /* Backspace empties a slot; Esc keeps the old one */
  await slot('Look left', 0).click(); await p.keyboard.press('Backspace');
  check((await J(`bindsOf('kb','lookL')[0]`)) == null, 'keyboard: Backspace empties a slot');
  await slot('Run', 0).click(); await p.keyboard.press('Escape');
  check((await J(`bindsOf('kb','run')[0]`)) == 'ShiftLeft' && await p.isVisible('#set'), 'keyboard: Esc keeps the old key and the settings stay open');
  /* reset one action */
  await resetBtn('Pick up').click();
  check((await J(`bindsOf('kb','act')[0]`)) == 'KeyE', 'keyboard: the reset arrow puts Pick up back on E');
  await shot('kb-desktop-clash-none');
  /* survives a reload */
  await E(`setBind('kb','map',0,'M4');setBind('kb','specP',1,'KeyJ');0`);
  await p.reload(); await p.waitForFunction(() => window.__E, null, {timeout: 180000}); await p.evaluate(() => window.__ready);
  check((await J(`[bindsOf('kb','jump')[0],bindsOf('kb','drop')[1],bindsOf('kb','map')[0],bindsOf('kb','specP')[1]]`)).join() == 'KeyE,M1,M4,KeyJ', 'keyboard and mouse: every change is still there after a reload');
  /* reset the whole device */
  await E(`canvas.style.visibility='hidden';0`); await openCtl('kb');
  await p.locator('#pane .sr', {hasText: 'Every key and mouse button'}).locator('button').click();
  check((await J(`[bindsOf('kb','jump')[0],bindsOf('kb','drop')[1],Object.keys(S.kb).length]`)).join() == 'Space,,0', 'keyboard: Reset puts every key back');
  /* one control's jobs, and giving one of them its own key (owner message 103) */
  await E(`JUI.open={};S.sep={};S.ctlAdv=false;drawSet();0`);
  const useRow = p.locator('#pane .kr2').filter({has: p.locator('.jnm', {hasText: /^Use$/})});
  check(/Fire a gun/.test(await useRow.textContent()) && /Punch/.test(await useRow.textContent()), 'jobs: Use says under its name what it does');
  await useRow.locator('.jbt').click();
  const job = n => p.locator('#pane .job').filter({has: p.locator('b', {hasText: n})});
  check(await p.locator('#pane .job').count() == await J(`jobsOf('use','kb').length`), 'jobs: it opens to the whole list');
  await job('Fire the gun').locator('button', {hasText: 'Give it its own control'}).click();
  check(await J('BCAP&&BCAP.a') == 'oFire', 'jobs: Give it its own control asks for a key at once');
  await p.keyboard.press('Escape');
  check(!(await J('S.sep.fire||0')), 'jobs: backing out leaves it where it was');
  await job('Fire the gun').locator('button', {hasText: 'Give it its own control'}).click(); await p.keyboard.press('KeyL');
  check((await J(`[bindsOf('kb','oFire')[0],S.sep.fire,jobHere('fire','kb')]`)).join() == 'KeyL,1,false' && await p.locator('#pane .kr2.sub').count() == 1, 'jobs: L for it: Fire is on L only, with a row of its own under Use');
  check(/Only on L/.test(await job('Fire the gun').textContent()), 'jobs: the list says where it is now');
  await job('Fire the gun').locator('button', {hasText: 'Put it back'}).click();
  check(await J(`jobHere('fire','kb')&&!bindsOf('kb','oFire')[0]`) && !(await p.locator('#pane .kr2.sub').count()), 'jobs: Put it back puts it back on Use');
  /* emptying what a night needs asks first */
  await slot('Aim', 0).click(); await p.keyboard.press('Backspace');
  check(await p.isVisible('#dlg') && (await J(`bindsOf('kb','aim')[0]`)) == 'M2', 'jobs: emptying Aim warns first and keeps it meanwhile');
  await p.locator('#dlg button', {hasText: 'Leave it as it was'}).click();
  await E(`setBind('kb','aim',0,null);drawSet();0`); check(await p.isVisible('#pane .bcon'), 'jobs: what nothing does any more is said on top'); await p.locator('#pane .bcon button', {hasText: 'Fix it'}).click();
  check((await J(`bindsOf('kb','aim')[0]`)) == 'M2', 'jobs: Fix it gives it back');
  await E(`JUI.open={};bindReset('kb');S.ctlAdv=true;closeSet();0`);

  /* a night on the keyboard and mouse alone, through the bindings */
  await E(`setBind('kb','jump',0,'KeyK');setBind('kb','drop',1,'M1');setBind('kb','torchDn',0,'KeyB');0`);
  await night('h'); await fresh();
  const kd = async (code, s) => { await p.keyboard.down(code); const r = await J(s); await p.keyboard.up(code); return r };
  check(await kd('KeyW', `IN.d.fwd`) == 1, 'keyboard night: W moves forward');
  await p.keyboard.down('KeyW'); const iw = await J(`(()=>{const I=readInput(G.me);return [I.fw,hypot(I.mx,I.mz)]})()`); await p.keyboard.up('KeyW');
  check(iw[0] == 1 && iw[1] > .99, `keyboard night: holding W sends the sim a full step forward (${iw})`);
  await fresh(); check(await kd('KeyK', `IN.e.jump`) == 1, 'keyboard night: K (rebound) jumps');
  await fresh(); check(await kd('Space', `IN.e.jump||0`) == 0, 'keyboard night: Space no longer jumps');
  await fresh(); check(await kd('ShiftLeft', `IN.d.run`) == 1, 'keyboard night: Shift runs');
  /* crouch cycles: stand, crouch, lie flat, stand */
  await fresh(); const st = [];
  /* a quick tap in one go (on a loaded machine two separate key calls can be further apart than a tap) */
  for (let i = 0; i < 3; i++) { await E(`dispatchEvent(new KeyboardEvent('keydown',{code:'KeyC'}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyC'}));0`); st.push(await J(`stanceNow()`)) }
  check(st.join() == '1,2,0', `keyboard night: C cycles crouch, lie flat, stand (${st})`);
  await fresh(); await p.keyboard.press('KeyZ'); check(await J(`stanceNow()`) == 2, 'keyboard night: Z lies flat at once'); await p.keyboard.press('KeyZ'); check(await J(`stanceNow()`) == 0, 'keyboard night: Z again stands up');
  await fresh(); check(await kd('KeyE', `IN.d.act`) == 1, 'keyboard night: E picks up / uses');
  await fresh(); check(await kd('KeyG', `IN.e.g`) == 1, 'keyboard night: G drops');
  await fresh(); check(await kd('KeyF', `IN.e.f`) == 1, 'keyboard night: F works the light');
  await fresh(); check(await kd('KeyH', `IN.d.bind`) == 1, 'keyboard night: H ties off a wound');
  await fresh(); check(await kd('KeyX', `IN.e.x`) == 1, 'keyboard night: X drops the light');
  await fresh(); check(await kd('KeyN', `IN.e.n`) == 1, 'keyboard night: N takes off goggles or a helmet');
  await fresh(); const fp0 = await J('S.fp'); await p.keyboard.press('KeyV'); check(await J('S.fp') == !fp0, 'keyboard night: V changes the view'); await E(`S.fp=${fp0};0`);
  /* the torch: T up, B (rebound) down */
  await fresh(); await E(`(()=>{const m=G.me;m.tool=null;m.lt={id:G.nid++,k:'torch',fuel:300,lit:1};refreshHold(m);TQ.lv=1;return 0})()`);
  await p.keyboard.press('KeyT'); const t1 = await J('torchLevel()'); await p.keyboard.press('KeyB'); const t2 = await J('torchLevel()');
  await p.mouse.move(640, 360); await wheel(-120, 'torchLevel()==2'); const t3 = await J('torchLevel()');
  check(t1 == 2 && t2 == 1 && t3 == 2, `keyboard night: T raises the torch, B (rebound) lowers it, the wheel raises it (${t1},${t2},${t3})`);
  /* the mouse: left uses, right aims, middle (rebound) drops (the canvas must be there to be clicked) */
  await E(`canvas.style.visibility='';0`); await fresh(); await E(`(()=>{const m=G.me;m.lt=null;m.tool={id:G.nid++,k:'axe'};refreshHold(m);return 0})()`);
  await p.mouse.move(640, 360); await p.mouse.down({button: 'left'}); const atk = await J('IN.e.atk||0'); await p.mouse.up({button: 'left'});
  check(atk == 1, 'mouse night: left click swings');
  await fresh(); await p.mouse.down({button: 'right'}); const aim = await J('[IN.rmb,IN.thw?1:0]'); await p.mouse.up({button: 'right'});
  check(aim.join() == '1,1', 'mouse night: right button aims a throw');
  await fresh(); await p.mouse.down({button: 'middle'}); const mg = await J('IN.e.g||0'); await p.mouse.up({button: 'middle'});
  check(mg == 1, 'mouse night: middle click (rebound) drops');
  /* pause on P and back */
  await fresh(); await p.keyboard.press('KeyP'); const pz = await J('paused'); await p.keyboard.press('KeyP');
  check(pz && !(await J('paused')), 'keyboard night: P pauses and P resumes');
  await E(`canvas.style.visibility='hidden';0`);
  await E(`toMenu();0`);
}

/* ---------------- controller ---------------- */
const padBtn = async (i, on) => E(`(()=>{const b=__pad.buttons[${i}];b.pressed=${on};b.value=${on ? 1 : 0};return 0})()`);
const padAxis = async (i, v) => E(`__pad.axes[${i}]=${v};0`);
if (want('pad')) {
  await E(`__padOn=true;bindReset('pad');0`);
  await padBtn(0, true); await E(`padPoll(1/30)`); await padBtn(0, false); await E(`padPoll(1/30)`);
  check(await J('DEV') == 'pad', 'controller: a button press switches to the controller');
  await E(`canvas.style.visibility='hidden';0`); await openCtl('pad');
  await shot('pad-desktop');
  /* set Jump to Y by pressing it (the row is chosen with a click here; A on it works the same, see padNav) */
  await slot('Jump', 0).click(); await E(`padPoll(1/30)`); await padBtn(3, true); await E(`padPoll(1/30)`); await padBtn(3, false); await E(`padPoll(1/30)`);
  check(await p.isVisible('#pane .bcon'), 'controller: Y for Jump warns that Y is already the light');
  await shot('pad-desktop-clash');
  await p.locator('#pane .bcon button', {hasText: 'Swap'}).click();
  check((await J(`[bindsOf('pad','jump')[0],bindsOf('pad','light')[0]]`)).join() == 'b3,b0', 'controller: Swap: Jump on Y, the light on A');
  /* a stick direction: right stick up for the view */
  await E(`S.ctlAdv=true;drawSet();0`);
  await slot('First or third person', 1).click(); await E(`padPoll(1/30)`); await padAxis(3, -.95); await E(`padPoll(1/30)`); await padAxis(3, 0); await E(`padPoll(1/30)`);
  check((await J(`bindsOf('pad','view')[1]`)) == 'a3-', 'controller: right stick up set as the second view button');
  /* the controller can choose the row itself: focus it, A starts listening, then the button */
  await E(`(()=>{const k=[...document.querySelectorAll('#pane .kr2')].find(r=>r.querySelector('.srl').textContent.startsWith('Monster: roar')).querySelector('.key');k.focus();return 0})()`);
  await padBtn(0, true); await E(`padPoll(1/30)`); await padBtn(0, false); await E(`padPoll(1/30)`);
  await padBtn(9, true); await E(`padPoll(1/30)`); await padBtn(9, false); await E(`padPoll(1/30)`);
  const rc = await p.isVisible('#pane .bcon'); if (rc) await p.locator('#pane .bcon button', {hasText: 'Use it for both'}).click();
  check((await J(`bindsOf('pad','roar')[0]`)) == 'b9', `controller: A on a row, then Menu, sets the monster's roar to Menu from the controller alone${rc ? ' (after the clash with Pause)' : ''}`);
  await resetBtn('Monster: roar').click();
  check((await J(`bindsOf('pad','roar')[0]`)) == 'b11', 'controller: the reset arrow puts the roar back');
  await p.reload(); await p.waitForFunction(() => window.__E, null, {timeout: 180000}); await p.evaluate(() => window.__ready);
  check((await J(`[bindsOf('pad','jump')[0],bindsOf('pad','light')[0],bindsOf('pad','view')[1]]`)).join() == 'b3,b0,a3-', 'controller: the buttons are still there after a reload');
  await E(`canvas.style.visibility='hidden';__padOn=true;0`);

  /* a night on the controller alone */
  await padBtn(1, true); await E(`padPoll(1/30)`); await padBtn(1, false); await E(`padPoll(1/30)`);
  await night('h'); await fresh(); await E(`DEV='pad';padPoll(1/30);0`);
  const pb = async (i, s) => { await padBtn(i, true); await E(`padPoll(1/30)`); const r = await J(s); await padBtn(i, false); await E(`padPoll(1/30)`); return r };
  check(await pb(3, 'IN.e.jump') == 1, 'controller night: Y (rebound) jumps');
  await fresh(); check(await pb(0, 'IN.e.f||0') == 1, 'controller night: A (swapped) works the light');
  await fresh(); check(await pb(10, 'IN.d.run') == 1, 'controller night: left stick press runs');
  await fresh(); check(await pb(2, 'IN.d.act') == 1, 'controller night: X picks up');
  await fresh(); check(await pb(4, 'IN.e.g') == 1, 'controller night: LB drops');
  await fresh(); check(await pb(5, 'IN.d.bind') == 1, 'controller night: RB ties off a wound');
  await fresh(); await E(`(()=>{const m=G.me;m.lt=null;m.tool={id:G.nid++,k:'axe'};refreshHold(m);return 0})()`); check(await pb(7, 'IN.e.atk||0') == 1, 'controller night: RT swings');
  await fresh(); await padBtn(6, true); await E(`padPoll(1/30)`); const pa = await J('[IN.rmb,IN.thw?1:0]'); await padBtn(6, false); await E(`padPoll(1/30)`);
  check(pa.join() == '1,1', 'controller night: LT aims a throw');
  await fresh(); const st = []; for (let i = 0; i < 3; i++) { await E(`__pad.buttons[1].pressed=true;padPoll(1/30);__pad.buttons[1].pressed=false;padPoll(1/30);0`); st.push(await J('stanceNow()')) }
  check(st.join() == '1,2,0', `controller night: B cycles crouch, lie flat, stand (${st})`);
  await fresh(); const fp0 = await J('S.fp'); await padAxis(3, -.95); await E(`padPoll(1/30)`); await padAxis(3, 0); await E(`padPoll(1/30)`);
  check(await J('S.fp') == !fp0, 'controller night: right stick up (bound) changes the view'); await E(`S.fp=${fp0};0`);
  /* the left stick moves (dead zone: a small push does nothing) */
  await fresh(); await padAxis(1, -.1); await E(`padPoll(1/30)`); const small = await J('IN.pm'); await padAxis(1, -.9); await E(`padPoll(1/30)`); const big = await J('IN.pm'); await padAxis(1, 0);
  check(small[1] == 0 && big[1] > .7, `controller night: the stick's dead zone (${small[1]}) and a full push (${big[1].toFixed(2)})`);
  await fresh(); await padBtn(9, true); await E(`padPoll(1/30)`); await padBtn(9, false); await E(`padPoll(1/30)`); const pz = await J('paused');
  await padBtn(9, true); await E(`padPoll(1/30)`); await padBtn(9, false); await E(`padPoll(1/30)`);
  check(pz && !(await J('paused')), 'controller night: Menu pauses and Menu resumes');
  await E(`toMenu();__padOn=false;0`);
}

/* ---------------- touch ---------------- */
if (want('touch')) {
  for (const [w, h, ori] of [[844, 390, 'L'], [390, 844, 'P']]) {
    await p.setViewportSize({width: w, height: h});
    await E(`TOUCH=true;DEV='touch';S.input='touch';0`);
    await night('h'); await fresh(); await E(`buildTouch();$('touch').hidden=false;0`);
    check(await J(`touchOri()`) == ori && await J(`S.pos===S.pos${ori}`), `touch ${ori}: the ${ori == 'P' ? 'upright' : 'sideways'} layout is the one in use`);
    const tap = async (id, s) => { const r = await J(`(()=>{const x=TB['${id}'];x.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7}));const r=${s};x.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7}));return r})()`); return r };
    check(await tap('jump', 'IN.e.jump') == 1, `touch ${ori}: Jump`);
    await fresh(); const st = []; for (let i = 0; i < 3; i++) { await tap('crouch', '0'); st.push(await J('stanceNow()')) }
    check(st.join() == '1,2,0', `touch ${ori}: the crouch button cycles (${st})`);
    await fresh(); await E(`(()=>{const m=G.me;m.lt=null;m.tool={id:G.nid++,k:'rock'};refreshHold(m);return 0})()`);
    check(await tap('use', 'IN.e.atk||0') == 1, `touch ${ori}: Use bashes with a rock`);
    /* the button rects must not overlap, and stay on screen */
    const ov = await J(`(()=>{const r=Object.values(TB).filter(x=>!x.hidden).map(x=>[x.getAttribute('aria-label'),x.getBoundingClientRect()]);const o=[];for(let i=0;i<r.length;i++){const a=r[i][1];if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)o.push(r[i][0]+' off screen');for(let j=i+1;j<r.length;j++){const b=r[j][1];if(a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)o.push(r[i][0]+' / '+r[j][0])}}return o})()`);
    const seen = await J(`Object.values(TB).filter(x=>!x.hidden&&x.getBoundingClientRect().width>20).length`);
    check(seen >= 4 && !ov.length, `touch ${ori}: ${seen} buttons on screen, none overlap or leave the screen ${ov.join(', ')}`);
    await E(`canvas.style.visibility='hidden';0`);
    await shot(`touch-${ori}-hud`);
    /* with a gun up: Pick up is the Stop button; sliding onto it and letting go fires nothing (a real finger's path) */
    await fresh();
    await E(`(()=>{const m=G.me;m.lt=null;m.tool={id:G.nid++,k:'revolver',ammo:4};refreshHold(m);const x=TB.use,r=x.getBoundingClientRect(),q=TB.act.getBoundingClientRect(),ev=(t,a,b)=>x.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:9,buttons:1,pressure:.5,clientX:a,clientY:b}));ev('pointerdown',r.x+r.width/2,r.y+r.height/2);window.__sl=()=>ev('pointermove',q.x+q.width/2,q.y+q.height/2);window.__up=()=>ev('pointerup',q.x+q.width/2,q.y+q.height/2);return 0})()`);
    await logic(5); await E(`hud(1/30);0`); const sb = await J(`[aimState(),TB.act.classList.contains('stopb'),TB.act.getAttribute('aria-label')]`); await shot(`touch-${ori}-aiming`);
    await E(`__sl();0`); await shot(`touch-${ori}-aiming-stop`); await E(`__up();0`); await logic(8);
    check(sb.join() == 'gun,true,Stop aiming' && await J(`aimState()==''&&G.me.tool.ammo==4&&!!G.me.tool`), `touch ${ori}: with a gun up Pick up is a Stop button, and sliding onto it fires nothing (${sb})`);
    /* the layout editor: drag Jump, make it bigger and fainter; only this orientation changes */
    await E(`openSet('controls');ctlTab='touch';drawSet();0`); await shot(`touch-${ori}-settings`);
    await E(`openEdit();0`);
    const j = p.locator('#edit .tb[aria-label="Jump"]'); const bb = await j.boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width / 2 - 30, bb.y + bb.height / 2 - 40, {steps: 5}); await p.mouse.up();
    const moved = await J(`S.pos${ori}.jump`);
    await j.click(); await p.waitForTimeout(60);
    await E(`(()=>{for(const[l,v]of[['Size','1.4'],['Shows','.5']]){const i=document.querySelector('#eSel input[aria-label^="'+l+'"]');i.value=v;i.dispatchEvent(new Event('input'))}return 0})()`);
    await shot(`touch-${ori}-editor`);
    const ent = await J(`S.pos${ori}.jump`), other = await J(`S.pos${ori == 'P' ? 'L' : 'P'}.jump||null`);
    check(moved && ent[2] == 1.4 && ent[3] == .5 && (ori == 'L' ? other == null : JSON.stringify(other) != JSON.stringify(ent)), `touch ${ori}: Jump moved (${moved}), size ${ent[2]}, shows ${ent[3]}; the other layout is untouched`);
    /* undo and redo, the other layout from here, Cancel asks, Save keeps it over a reload of the settings */
    const j1 = await J(`S.pos${ori}.jump`); await E(`edUndo(-1);0`); const j2 = await J(`S.pos${ori}.jump||null`); await E(`edUndo(1);0`); const j3 = await J(`S.pos${ori}.jump`);
    check(JSON.stringify(j2) != JSON.stringify(j1) && JSON.stringify(j3) == JSON.stringify(j1), `touch ${ori}: undo and redo`);
    const oth = ori == 'P' ? 'L' : 'P', keep = await J(`JSON.stringify(S.pos${ori})`); await p.locator('#edBar button', {hasText: oth == 'P' ? 'Upright' : 'Sideways'}).click(); await p.waitForTimeout(60);
    { const s = await p.locator('#edStage [data-id="act"]').boundingBox(); await p.mouse.move(s.x + s.width / 2, s.y + s.height / 2); await p.mouse.down(); await p.mouse.move(s.x + s.width / 2 - 4, s.y - 30, {steps: 4}); await p.mouse.up();
      check(await J(`!!S.pos${oth}.act`) && await J(`JSON.stringify(S.pos${ori})`) == keep, `touch ${ori}: the other layout is changed from here, this one stays`); await E(`edUndo(-1);0`) }
    await E(`ED.ori='${ori}';ED.sel=null;edDraw();0`);
    /* two on top of each other are said, and made room for */
    await E(`edDo(()=>{const a=tbRect('act',ED.V);edPutAt('run',a.l+6,a.t+6)});0`); const o1 = await J('edCheck().length'), said = await p.isVisible('#edMsg.bad'); await p.locator('#edMsg button').click(); await p.waitForTimeout(40);
    check(o1 > 0 && said && await J('edCheck().length') == 0, `touch ${ori}: an overlap is said in red, Make room moves them apart (${o1} before)`);
    await E(`edUndo(-1);edUndo(-1);0`);
    /* nothing leaves the screen, wherever it is put */
    check(await J(`['use','act','jump','run','crouch'].every(id=>[[-900,-900],[9000,9000],[-900,9000]].every(([l,t])=>{const e=tbEntry(id,{...tbRect(id,ED.V),l,t},ED.V),r=tbRect(id,ED.V,e);return r.l>=0&&r.t>=0&&r.l+r.w<=ED.V.W&&r.t+r.h<=ED.V.H&&r.w>=44}))`), `touch ${ori}: no button can leave the screen or get too small`);
    /* Cancel asks, a saved layout of your own comes back */
    await E(`edCancel();0`); check(await p.isVisible('#dlg'), `touch ${ori}: Cancel with changes asks first`); await p.locator('#dlg button', {hasText: 'Keep editing'}).click();
    await E(`edTry(true);0`); check(await p.isVisible('#edTry') && await J(`(()=>{tryPress('aim',TRY.B.aim);TRY.B.aim._at-=100;tryRelease('aim',TRY.B.aim);const a=TRY.aim;tryPress('run',TRY.B.run);return a=='gun'&&TRY.aim==''})()`), `touch ${ori}: Try it: aim, and Run stops it`); await E(`edBack();0`);
    await E(`$('eD').click();0`); if (await p.isVisible('#dlg')) await p.locator('#dlg button', {hasText: 'Save as it is'}).click();
    check(await J(`$('edit').hidden&&S.pos${ori}.jump[2]==1.4&&store.get('set',{}).pos${ori}.jump[2]==1.4`), `touch ${ori}: Save keeps it`);
    /* a job with a button of its own */
    await E(`ctlTab='touch';JUI.open={use:1};drawSet();0`); await p.locator('#pane .job').filter({has: p.locator('b', {hasText: 'fire the gun'})}).locator('button', {hasText: 'Give it its own button'}).click();
    check(await J(`!!TB.oFire&&!jobHere('fire','touch')&&!!S.posL.oFire&&!!S.posP.oFire`), `touch ${ori}: Fire gets a button of its own, placed in both layouts`);
    check(await J(`['L','P'].every(o=>{const V=layView(o),r=tbRect('oFire',V);return tBtns(0,V.pos).every(id=>id=='oFire'||tbOver(r,tbRect(id,V))<2)})`), `touch ${ori}: it is not on top of another`);
    await E(`jobMerge('fire');closeSet();$('touch').hidden=false;0`); check(await J(`!TB.oFire&&jobHere('fire','touch')`), `touch ${ori}: put back, the button goes`);
    const sz = await J(`TB.jump.getBoundingClientRect().width/(66*TBL.jump[2]*SC())`), op = await J(`+TB.jump.style.opacity`);
    check(sz > 1.25 && op < .6, `touch ${ori}: in the night Jump is bigger (${sz.toFixed(2)}x) and fainter (${op})`);
    await E(`toMenu();0`);
  }
  await p.setViewportSize({width: 1280, height: 720});
  await E(`TOUCH=false;S.input='auto';setDev('kb',1);0`);
}

/* ---------------- the controls screens, desktop and phone ---------------- */
if (want('shots')) {
  for (const [w, h, tag] of [[1280, 720, 'desktop'], [844, 390, 'phone-sideways'], [390, 844, 'phone-upright']]) {
    await p.setViewportSize({width: w, height: h}); await E(`canvas.style.visibility='hidden';S.ctlAdv=false;0`);
    for (const t of ['gen', 'kb', 'pad', 'touch']) { await openCtl(t); await shot(`screen-${tag}-${t}`) }
    await E(`S.ctlAdv=true;drawSet();0`); await openCtl('kb'); await E(`$('pane').scrollTop=9999;0`); await shot(`screen-${tag}-kb-all-end`);
    await E(`closeSet();0`);
  }
}

await b.close();
if (errs.length) { console.log('PAGE ERRORS:\n' + [...new Set(errs)].join('\n')); fails++ }
console.log(`\ncontrols: ${oks} ok, ${fails} failed`);
process.exit(fails ? 1 : 0);
