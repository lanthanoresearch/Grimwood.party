// The phone in your hand (owner msg 94), without a server: a solo night made to look online (pretend people,
// Net.send recorded), frames drawn by hand (under window.__T the game's frame loop does not run; the phone's own
// animation frame does). Desktop 1280x720, a TV 1920x1080, a phone sideways at 360 px tall and upright.
//   - Enter takes the phone out typing; the game is not paused; Enter sends and it stays up; you can walk with it up
//   - bubbles from others and you, the dead's channel, an error shown on the phone
//   - a line coming in while it is put away lifts it into view (peek) and it goes down again by itself
//   - it moves: walking/running sway, hurt jolt, monster-near tremble (transforms differ)
//   - the controller: View takes it out with ready-made texts; the d-pad picks and A sends
//   - a lit phone counts as a dim light for the monster's eyes (senseLight) and is told to the others ('phl')
//   - the monster: no phone, no chat, no lines of the hunters, no voice
// Usage: node scripts/build.mjs && node scripts/shots-phone-hand.mjs   -> .shots-phone/*.png   (ONLY=desk,tv,side,up)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), out = join(root, '.shots-phone'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const noShots = !!process.env.NOSHOT;
for (const [tag, vp, mob] of [['desk', {width: 1280, height: 720}, 0], ['tv', {width: 1920, height: 1080}, 0], ['side', {width: 800, height: 360}, 1], ['up', {width: 390, height: 844}, 1]]) {
  if (only && !only.includes(tag)) continue;
  const ctx = await b.newContext({viewport: vp, isMobile: !!mob, hasTouch: !!mob});
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}') });
  await p.goto('file://' + join(root, 'index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  const frame = () => E(`tick(.016);draw(.016);0`);
  const shot = async n => { if (noShots) return; await frame(); const t = Date.now(); try { await p.screenshot({path: join(out, tag + '-' + n + '.png'), timeout: 240000}); console.log('shot', tag, n, Date.now() - t, 'ms') } catch (e) { console.log('shot failed', tag, n, e.message.split('\n')[0]) } };
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  if (mob) await E(`setDev('touch',1);0`);
  await E(`audioInit();AU.ctx.resume();S.tut=1;SET.role='h';SET.soloWho='ai';ME.name='Wren';hostGame(1)`);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;logic(.05)`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  /* look online: two other people (Net.send recorded) */
  await E(`window.__sent=[];Net.send=(t,o)=>__sent.push([t,o]);Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.solo=false;
    LB.players=[{id:'me1',name:'Wren'},{id:'p2',name:'Hollis',fc:'ABCDEF'},{id:'p3',name:'Marrow',fc:'GHJKMN'}];G.setup.solo=false;vTick=()=>{};
    const H=G.ents.filter(e=>!e.mon&&e!==G.me);if(H[0])H[0].own='p2';if(H[1])H[1].own='p3';
    /* the monster far away, a camera looking along the path */
    for(const m of G.ents.filter(e=>e.mon)){m.pos=[G.me.pos[0]+120,m.pos[1],G.me.pos[2]+60];m.ai=null}0`);
  await frame();

  /* ---- Enter: the phone comes up typing; the game does not pause ---- */
  await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  const st = () => E(`JSON.stringify({st:PH.st,hidden:$('ph').hidden,paused,phase:G.phase,focus:document.activeElement&&document.activeElement.id,slide:+PH.slide.toFixed(2)})`).then(JSON.parse);
  let s = await st();
  ok(s.st == 'type' && !s.hidden && !s.paused && s.phase == 'play' && s.focus == 'phI', tag + ': Enter takes the phone out, typing, and the game keeps going ' + JSON.stringify(s));
  await p.keyboard.type('where is everyone?', {delay: 10});
  await E(`chatAdd({id:'p2',name:'Hollis',x:'I hear something behind the cabin',k:'all'});chatAdd({id:'p3',name:'Marrow',x:'stay low, it went north',k:'all'});0`);
  await p.waitForTimeout(600);
  ok(await E(`$('phI').value`) == 'where is everyone?' && /18\/160/.test(await E(`$('phN').textContent`)), tag + ': what you type shows on the phone, with the count');
  await shot('1-typing');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  s = await st();
  const sent = await E(`JSON.stringify(__sent.filter(x=>x[0]=='chat').map(x=>x[1].x))`);
  ok(s.st == 'up' && s.focus != 'phI' && /where is everyone/.test(sent), tag + ': Enter sends; the phone stays up and you are no longer typing ' + JSON.stringify(s));
  await E(`const l=CHAT.L.find(l=>l.me);if(l){l.st='ok'};chatChanged();0`);
  /* walk with it up */
  const p0 = await E(`JSON.stringify(G.me.pos)`);
  await E(`IN.d.fwd=1;for(let i=0;i<40;i++)logic(.016);IN.d={};0`);
  const p1 = await E(`JSON.stringify(G.me.pos)`);
  ok(p0 != p1 && await E(`PH.st`) == 'up', tag + ': you walk with the phone up');
  await E(`chatAdd({id:'p2',name:'Hollis',x:'by the old well. hurry',k:'all'});0`); await p.waitForTimeout(500);
  ok(await E(`$('phL').querySelectorAll('.phm1').length`) >= 4, tag + ': messages are bubbles on its screen');
  const fs = await E(`parseFloat(getComputedStyle($('phL')).fontSize)`), r = await E(`JSON.stringify((()=>{const b=$('phS').getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]})())`);
  const R = JSON.parse(r);
  ok(fs >= 11, tag + ': the text on its screen is readable (' + fs + ' px)');
  ok(R[1] >= -1 && R[3] <= vp.height + 1 && R[0] >= 0 && R[2] <= vp.width, tag + ': the whole screen of the phone is in view (' + R.map(Math.round).join(',') + ')');
  const ph = await E(`(()=>{const b=$('phB').getBoundingClientRect();return Math.round(Math.min(b.bottom,innerHeight)-Math.max(0,b.top))})()`);
  console.log(tag, 'phone height in view', ph, 'of', vp.height);
  await shot('2-up');
  /* it moves: still, walking, running, hurt, the monster near */
  const tf = () => E(`$('phM').style.transform`);
  const still = await tf(); await p.waitForTimeout(300); const still2 = await tf();
  ok(still != still2, tag + ': it bobs with breathing even standing still');
  await E(`G.me.vel=[0,0,5.6];0`); await p.waitForTimeout(300); const run1 = await tf(); await p.waitForTimeout(160); const run2 = await tf();
  const num = t => (t.match(/-?[\d.]+/g) || []).map(Number);
  const diff = (a, c) => num(a).reduce((s, v, i) => s + Math.abs(v - (num(c)[i] || 0)), 0);
  console.log(tag, 'breath diff', diff(still, still2).toFixed(1), 'run diff', diff(run1, run2).toFixed(1));
  ok(diff(run1, run2) > diff(still, still2), tag + ': running swings it more than breathing');
  await E(`G.me.vel=[0,0,0];G.me.life-=20;0`); await p.waitForTimeout(80);
  ok(await E(`PH.hurt`) > .3, tag + ': hurt: a jolt');
  await E(`const m=G.ents.find(e=>e.mon);m.pos=[G.me.pos[0]+6,G.me.pos[1],G.me.pos[2]];0`); await p.waitForTimeout(900);
  ok(await E(`PH.fear`) > .3, tag + ': the monster near: it trembles (' + (await E(`PH.fear.toFixed(2)`)) + ')');
  await E(`const m=G.ents.find(e=>e.mon);m.pos=[G.me.pos[0]+120,m.pos[1],G.me.pos[2]+60];0`);
  /* a dim light for the monster, told to the others */
  ok(await E(`phLitOn(G.me)`) && await E(`__sent.some(x=>x[0]=='phl'&&x[1].on==1)`), tag + ': a lit phone is a light the others are told about');
  const [l1, l0] = JSON.parse(await E(`(()=>{SENSE.L.clear();const a=senseLight(G.me);const t=G.phLit[G.me.id];delete G.phLit[G.me.id];SENSE.L.clear();const b=senseLight(G.me);G.phLit[G.me.id]=t;return JSON.stringify([a,b])})()`));
  ok(l1 > l0 && l1 - l0 < .3, tag + ': the monster\'s eyes count it, much dimmer than a flashlight (+' + (l1 - l0).toFixed(2) + ')');
  /* Esc puts it away (and does not pause) */
  await p.keyboard.press('Escape'); await p.waitForTimeout(1300);
  s = await st(); ok(s.st == 'down' && s.hidden && !s.paused, tag + ': Esc puts it away, the game is not paused ' + JSON.stringify(s));
  ok(await E(`__sent.filter(x=>x[0]=='phl').slice(-1)[0][1].on`) == 0, tag + ': and the others are told it is dark again');
  /* a line comes in while it is down: it lifts into view, then goes down by itself */
  await E(`chatAdd({id:'p3',name:'Marrow',x:'it is right behind the barn, do not go in there',k:'all'});0`); await p.waitForTimeout(800);
  ok(await E(`PH.st`) == 'peek' && !(await E(`$('ph').hidden`)), tag + ': a new line lifts the phone into view');
  await shot('3-peek');
  await E(`PH.peekT=.1;0`); await p.waitForTimeout(1500);
  ok(await E(`PH.st`) == 'down' && await E(`$('ph').hidden`), tag + ': and it goes down again by itself');
  /* the dead: their channel */
  await E(`G.me.state='dead';G.me.life=0;phOpen('up');chatAdd({id:'p2',name:'Hollis',x:'it got me too',k:'dead'});0`); await p.waitForTimeout(900);
  ok(/dead/i.test(await E(`$('phH').textContent`)), tag + ': the dead see whom they talk to');
  await shot('4-dead');
  await E(`G.me.state='ok';G.me.life=G.me.maxLife||100;phClose();0`); await p.waitForTimeout(1200);
  /* the controller */
  await E(`setDev('pad',1);phOpen('up');0`); await p.waitForTimeout(900);
  ok(!(await E(`$('phQ').hidden`)) && await E(`$('phQ').children.length`) > 5, tag + ': with a controller, ready-made texts');
  await E(`phPad([0,0,0,0,0,0,0,0,0,0,0,0,0,1],[]);phPad([1],[]);0`);
  ok(/Help me!/.test(await E(`JSON.stringify(__sent.filter(x=>x[0]=='chat').map(x=>x[1].x))`)), tag + ': the d-pad picks and A sends');
  await shot('5-pad');
  await E(`phPad([0,1],[]);setDev('${mob ? 'touch' : 'kb'}',1);0`); await p.waitForTimeout(1200);
  ok(await E(`PH.st`) == 'down', tag + ': B puts it away');
  if (mob) {
    /* touch: the chat button types; the soft key closes */
    await E(`chatButtons();0`);
    ok(!(await E(`$('chT').hidden`)), tag + ': the chat button is there');
    await E(`window.__blur=[];$('phI').addEventListener('blur',()=>__blur.push(String(document.activeElement&&(document.activeElement.id||document.activeElement.tagName))+' '+PH.st+' '+phCan()));0`);
    await p.tap('#chT'); await p.waitForTimeout(900);
    if (await E(`PH.st`) != 'type') console.log(tag, 'after the chat button', await E(`JSON.stringify({st:PH.st,ae:document.activeElement&&(document.activeElement.id||document.activeElement.tagName),can:phCan(),blur:__blur,dev:DEV})`));
    const off = await E(`[...document.querySelectorAll('#touch .tb')].filter(b=>b.classList.contains('phoff')).length+' of '+document.querySelectorAll('#touch .tb').length`);
    console.log(tag, 'touch buttons put aside under the phone:', off);
    await shot('7-touch-typing');
    ok(await E(`PH.st`) == 'type' && await E(`document.activeElement.id`) == 'phI', tag + ': the chat button opens it typing (system keyboard)');
    await p.tap('#phK1', {force: true});   // it never stands still (it breathes) await p.waitForTimeout(1200);
    ok(await E(`PH.st`) == 'down', tag + ': the Close soft key puts it away');
  }
  /* an error shows on the phone */
  await E(`phOpen('type');$('phI').value='call me on 555 123 4567';$('phC').requestSubmit();0`); await p.waitForTimeout(700);
  ok(/personal details|looks like/i.test(await E(`$('phL').textContent`)), tag + ': a refused line says why on the phone');
  await shot('6-error');
  await E(`phClose();0`); await p.waitForTimeout(1200);

  /* ---- the monster: no phone, no chat, nothing of the hunters, no voice ---- */
  await E(`G.me=G.ents.find(e=>e.mon);CHAT.L=[];0`); await p.waitForTimeout(500);
  await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  ok(await E(`PH.st`) == 'down' && await E(`$('ph').hidden`), tag + ': the monster has no phone');
  ok(/Monsters do not talk/.test(await E(`chatWhy()`)) && /Monsters do not talk/.test(await E(`voiceWhy()`)), tag + ': no chat and no voice for the monster');
  await E(`Net.on.chat({from:'p2',code:'K7QX',x:'it is by the well',k:'all'});0`);
  ok(await E(`CHAT.L.length`) == 0, tag + ': the monster does not get the hunters\' lines');
  ok(await E(`vRule('p2','me1')`) == '' && await E(`vRule('me1','p2')`) == '', tag + ': the monster neither hears nor is heard');
  await E(`chatButtons();0`);
  ok(await E(`$('chT').hidden`), tag + ': no chat button for the monster');
  ok(!errs.length, tag + ': no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
await b.close();
console.log(fails ? fails + ' FAILED' : 'phone ok');
process.exit(fails ? 1 : 0);
