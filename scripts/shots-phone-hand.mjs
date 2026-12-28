// The phone in your hand (owner msg 94), without a server: a solo night made to look online (pretend people,
// Net.send recorded), frames drawn by hand (under window.__T the game's frame loop does not run; the phone's own
// animation frame does). Desktop 1280x720, a TV 1920x1080, a phone sideways at 360 px tall and upright.
//   - Enter takes the phone out typing; the game is not paused; Enter sends and it stays up; you can walk with it up
//   - bubbles from others and you, no phone for the dead, an error shown on the phone
//   - a line coming in while it is put away shows no words over the game: a number on the chat button (owner msg 116),
//     and taking the phone out opens what is new to read, once more writes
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
const noShots = !!process.env.NOSHOT, quick = !!process.env.NEWS;   // NEWS=1: only as far as a line coming in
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
  /* wait for a state (the phone animates on its own frames; a loaded machine may be slow), true when it came */
  const until = (x, ms = 60000) => p.waitForFunction(x => window.__E(x), x, {timeout: ms, polling: 100}).then(() => true, () => false);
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
  await p.keyboard.press('Enter'); await until(`PH.st=='type'&&PH.slide<.2`);
  const st = () => E(`JSON.stringify({st:PH.st,hidden:$('ph').hidden,paused,phase:G.phase,focus:document.activeElement&&document.activeElement.id,slide:+PH.slide.toFixed(2)})`).then(JSON.parse);
  let s = await st();
  ok(s.st == 'type' && !s.hidden && !s.paused && s.phase == 'play' && s.focus == 'phI', tag + ': Enter takes the phone out, typing, and the game keeps going ' + JSON.stringify(s));
  await p.keyboard.type('where is everyone? the light by the barn went out and i cannot see the path back', {delay: 5});
  await E(`chatAdd({id:'p2',name:'Hollis',x:'I hear something behind the cabin',k:'all'});chatAdd({id:'p3',name:'Marrow',x:'stay low, it went north',k:'all'});0`);
  await p.waitForTimeout(600);
  ok(/^where is everyone\? the light/.test(await E(`$('phI').value`)) && !/[0-9] ?[/] ?[0-9]/.test(await E(`$("phC").textContent`)), tag + ": what you type shows on the phone, without a count");
  const lines = await E(`(()=>{const i=$('phI');return Math.round(i.clientHeight/parseFloat(getComputedStyle(i).lineHeight))})()`);
  ok(lines >= 2 && lines <= 4, tag + ': a long line wraps over several lines, like an old phone (' + lines + ' lines)');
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
  /* the most it moves between drawn frames .1 to .3 s apart, over 1.5 s of its own time (a busy machine may draw none for a while) */
  const sway = async () => { let a = await tf(), m = 0, t = await E(`PH.t`); const end = t + 1.5; while (t < end) { const t0 = t; for (let i = 0; i < 400 && (t = await E(`PH.t`)) < t0 + .1; i++) await p.waitForTimeout(25); const c = await tf(); m = Math.max(m, diff(a, c)); a = c; if (t == t0) break } return m };
  const num = t => (t.match(/-?[\d.]+/g) || []).map(Number);
  const diff = (a, c) => num(a).reduce((s, v, i) => s + Math.abs(v - (num(c)[i] || 0)), 0);
  const calm0 = await sway();
  ok(calm0 > 0, tag + ': it bobs with breathing even standing still');
  /* (the springs and timers run on real time: a slow frame moves them on, never in slow motion) */
  await E(`window.__run=1;(()=>{const f=()=>{if(__run){G.me.vel=[0,0,5.6];requestAnimationFrame(f)}};f()})();0`); await p.waitForTimeout(300); const run0 = await sway(); await E(`__run=0;0`);
  console.log(tag, 'breathing moves it', calm0.toFixed(1), 'running', run0.toFixed(1));
  ok(run0 > calm0, tag + ': running swings it more than breathing');
  await E(`window.__hm=0;(()=>{const f=()=>{__hm=Math.max(__hm,PH.hurt);if(__hm<.3)requestAnimationFrame(f)};f()})();G.me.vel=[0,0,0];G.me.life-=20;0`);
  ok(await until(`__hm>.3`, 20000), tag + ': hurt: a jolt');
  await E(`const m=G.ents.find(e=>e.mon);m.pos=[G.me.pos[0]+6,G.me.pos[1],G.me.pos[2]];0`); await until(`PH.fear>.3`, 20000);
  ok(await E(`PH.fear`) > .3, tag + ': the monster near: it trembles (' + (await E(`PH.fear.toFixed(2)`)) + ')');
  await E(`const m=G.ents.find(e=>e.mon);m.pos=[G.me.pos[0]+120,m.pos[1],G.me.pos[2]+60];0`);
  /* a dim light for the monster, told to the others */
  await until(`phLitOn(G.me)&&__sent.some(x=>x[0]=='phl'&&x[1].on==2)`, 20000);
  ok(await E(`phLitOn(G.me)`) && await E(`__sent.some(x=>x[0]=='phl'&&x[1].on==2)`), tag + ': a lit phone is a light the others are told about');
  const [l1, l0] = JSON.parse(await E(`(()=>{SENSE.L.clear();const a=senseLight(G.me);const t=G.phLit[G.me.id];delete G.phLit[G.me.id];SENSE.L.clear();const b=senseLight(G.me);G.phLit[G.me.id]=t;return JSON.stringify([a,b])})()`));
  ok(l1 > l0 && l1 - l0 < .3, tag + ': the monster\'s eyes count it, much dimmer than a flashlight (+' + (l1 - l0).toFixed(2) + ')');
  await p.waitForTimeout(250);
  const gl = JSON.parse(await E(`(()=>{const L=FX.lights.find(l=>l.d&&l.t!=null);if(!L)return JSON.stringify({has:0});const q=norm(sub(add(G.me.pos,[0,1.45,0]),L.p));return JSON.stringify({has:1,dot:dot(L.d,q),len:len(L.d),c:L.c,r:L.r})})()`));
  ok(gl.has && gl.dot > .6 && Math.abs(gl.len - 1) < .05 && gl.r <= 4, tag + ': the phone glow leaves the screen toward the holder (a small directional light, not a bubble)', gl);
  /* Esc puts it away (and does not pause) */
  await p.keyboard.press('Escape'); await until(`PH.st=='down'&&$('ph').hidden`);
  s = await st(); ok(s.st == 'down' && s.hidden && !s.paused, tag + ': Esc puts it away, the game is not paused ' + JSON.stringify(s));
  await until(`__sent.filter(x=>x[0]=='phl').slice(-1)[0][1].on==0`, 20000);
  ok(await E(`__sent.filter(x=>x[0]=='phl').slice(-1)[0][1].on`) == 0, tag + ': and the others are told it is dark again');
  /* a line comes in while it is put away: no words over the game, a number on the chat button; opened, it is there to read */
  const btn = () => E(`JSON.stringify((()=>{const T=$('chT'),N=$('chTn'),r=T.getBoundingClientRect(),q=N.getBoundingClientRect();return {st:PH.st,ph:$('ph').hidden,feed:$('chF').children.length,btn:!T.hidden,n:N.hidden?0:+N.textContent,key:$('chTk').hidden?'':$('chTk').textContent,
    said:[...document.body.querySelectorAll('*')].some(e=>!e.children.length&&/behind the barn/.test(e.textContent)&&e.getClientRects().length),inView:r.width>0&&q.top>=-1&&q.right<=innerWidth+1,over:[...document.querySelectorAll('#touch .tb,#pz,#vB')].filter(b=>{const a=b.getBoundingClientRect();return a.width&&a.left<r.right-1&&a.right>r.left+1&&a.top<r.bottom-1&&a.bottom>r.top+1}).length}})())`).then(JSON.parse);
  if (mob) await E(`setDev('touch',1);chatButtons();0`);   // (Esc on this test's keyboard made it a keyboard game)
  let B0 = await btn(); ok(!B0.n && B0.btn == !!mob, tag + ': nothing new: ' + (mob ? 'the chat button has no number' : 'no sign at all') + ' ' + JSON.stringify(B0));
  await E(`chatAdd({id:'p3',name:'Marrow',x:'it is right behind the barn, do not go in there',k:'all'});0`); await p.waitForTimeout(500);
  B0 = await btn();
  ok(B0.st == 'down' && B0.ph && !B0.feed && !B0.said, tag + ': a new line never shows its words over the game ' + JSON.stringify(B0));
  ok(B0.btn && B0.n == 1 && B0.inView && !B0.over && (mob ? !B0.key : B0.key == 'Enter'), tag + ': the chat button shows 1 new, in view, over no other button');
  await E(`chatAdd({id:'p2',name:'Hollis',x:'go round the back',k:'all'});0`); B0 = await btn(); ok(B0.n == 2, tag + ': and counts on (' + B0.n + ')');
  await shot('3-new');
  if (mob) await p.tap('#chT'); else await p.keyboard.press('Enter');
  await until(`PH.st=='up'&&PH.slide<.2`, 20000); B0 = await btn();
  ok(B0.st == 'up' && !B0.n && B0.said, tag + ': taking the phone out opens them to read, and the number is gone ' + JSON.stringify(B0));
  await shot('3-read');
  if (mob) await p.tap('#phL', {force: true}); else await p.keyboard.press('Enter');
  ok(await until(`PH.st=='type'`, 20000), tag + ': once more writes');
  await E(`$('phI').blur();PH.st='up';phDraw();0`);
  /* a swing (or aiming) puts it away at once: the hand goes back to what it holds */
  await E(`PH.st='up';IN.ut=performance.now()+1;0`); ok(await until(`PH.st=='down'&&$('ph').hidden`, 20000), tag + ': using what is in your hands puts it away');
  await E(`IN.ut=0;0`);
  /* turned on in Settings: what comes in slides out under the chat button on a small screen, by itself, and goes again */
  await E(`vcSet('pop',1);G.me.tool={id:9001,k:'axe'};G.me.lt=null;refreshHold(G.me);chatAdd({id:'p3',name:'Marrow',x:'the lights by the lake just went out, is that you?',k:'all'});clearTimeout(PH.popT);0`); await p.waitForTimeout(500);   // held for the picture
  const pop = JSON.parse(await E(`JSON.stringify((()=>{const C=$('phP'),r=C.getBoundingClientRect();return {st:PH.st,on:!C.hidden,txt:C.textContent,n:+$('chTn').textContent,tool:!!G.me.tool&&!phMine(G.me,1),x:[r.left,r.top,r.right,r.bottom].map(Math.round),in:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<innerHeight*.6,
    over:[...document.querySelectorAll('#touch .tb,#pz,#vB,#chT,#stk')].filter(b=>{const a=b.getBoundingClientRect();return a.width&&a.left<r.right-1&&a.right>r.left+1&&a.top<r.bottom-1&&a.bottom>r.top+1}).map(b=>b.id||b.getAttribute('aria-label'))}})())`));
  ok(pop.on && pop.st == 'down' && /lights by the lake/.test(pop.txt) && pop.n == 1 && pop.tool, tag + ': turned on, a new message shows by itself; the phone and what you carry stay as they were ' + JSON.stringify(pop));
  ok(pop.in && !pop.over.length, tag + ': it covers no button and stays in view');
  await shot('3-auto');
  await E(`clearTimeout(PH.popT);phPop();vcSet('pop',0);0`); ok(await E(`$('phP').hidden`), tag + ': and it goes away');
  if (quick) { await ctx.close(); continue }
  /* a free hand takes the phone: what you carry stays in the other */
  const hand = async (what, set) => { await E(`${set};refreshHold(G.me);phClose();0`); await until(`$('ph').hidden`); await E(`phOpen('up');0`); await until(`PH.slide<.1&&PHA.done`, 20000); await p.waitForTimeout(400);
    return JSON.parse(await E(`JSON.stringify((()=>{const pr=[];for(let i=0;i<40;i++){logic(.016)}G.me.fpv=S.fp?1:0;heldProps(G.me,pr);const r=$('phS').getBoundingClientRect();return {what:'${what}',hand:PH.hand,mid:+((r.left+r.right)/2/innerWidth).toFixed(2),in:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1,props:pr.map(q=>q.m)}})())`)) };
  for (const fp of [0, 1]) {
    await E(`S.fp=${!!fp};0`); const f = fp ? 'first person' : 'third person';
    let h = await hand('axe', `G.me.tool={id:9001,k:'axe'};G.me.lt=null`); await shot('9-axe-' + (fp ? 'fp' : 'tp'));
    ok(h.hand == 0 && h.in && h.props.includes('axe') && (fp && !mob ? h.mid < .5 : h.mid > .5), tag + ', ' + f + ': an axe in the right hand stays there, the phone is in the left ' + JSON.stringify(h));
    h = await hand('light', `G.me.tool=null;G.me.lt={id:9002,k:'flash',fuel:200,lit:1}`);
    ok(h.hand == 1 && h.in && h.mid > .5 && h.props.includes('flash'), tag + ', ' + f + ': a flashlight in the left stays, the phone is in the right ' + JSON.stringify(h));
    h = await hand('both', `G.me.tool={id:9001,k:'axe'};G.me.lt={id:9002,k:'flash',fuel:200,lit:1}`);
    ok(h.hand == 1 && h.props.includes('flash') && h.props.includes('axe') == !fp, tag + ', ' + f + ': both hands full: the light stays on, ' + (fp ? 'the axe is put away while you read ' : 'your figure keeps the axe ') + JSON.stringify(h));
    h = await hand('gun', `G.me.tool={id:9003,k:'shotgun',ammo:0};G.me.lt=null`);
    ok(h.hand == 0 && h.props.some(m => /shotgun/.test(m)), tag + ', ' + f + ': a long gun stays in the right hand, the left lets go of it for the phone ' + JSON.stringify(h));
    await shot('9-gun-' + (fp ? 'fp' : 'tp'));
  }
  await E(`S.fp=false;G.me.tool=null;G.me.lt=null;refreshHold(G.me);phClose();0`); await until(`$('ph').hidden`);
  /* once you are dead: the phone goes away and stays away, and nothing says who else is dead (owner msg 132) */
  await E(`phOpen('up');0`); await until(`PH.slide<.2`, 20000);
  await E(`G.me.state='dead';G.me.life=0;0`); ok(await until(`$('ph').hidden`, 20000), tag + ': dying puts the phone away');
  await E(`phOpen('type');chatAdd({id:'p2',name:'Hollis',x:'it got me too',k:'dead'});0`); await p.waitForTimeout(300);
  ok(await E(`$('ph').hidden&&PH.st=='down'&&chatSend('hello')==CHAT_OUT&&$('chT').hidden`), tag + ': the dead take out no phone and send nothing');
  await E(`G.me.state='ok';G.me.life=G.me.maxLife||100;phClose();0`); await until(`$('ph').hidden`);
  /* the controller */
  await E(`setDev('pad',1);phOpen('up');0`); await until(`PH.slide<.2`, 20000);
  ok(!(await E(`$('phK').hidden`)) && await E(`PH.st=='type'&&OSK.on==$('phI')`), tag + ': with a controller its keys are the keyboard, ready to write');
  await E(`phPad([1],[]);phPad([0,0,0,1],[]);phPad([0,0,0,0,0,0,0,0,0,0,0,0,0,1],[]);phPad([1],[]);phPad([0,0,0,0,0,0,0,0,0,1],[]);0`);
  ok(/Q a/.test(await E(`JSON.stringify(__sent.filter(x=>x[0]=='chat').map(x=>x[1].x))`)), tag + ': the d-pad and A write, Menu sends');
  ok(/Close$/.test(await E(`$('phK1').textContent`)) && /^(Menu|Options)Send$/.test(await E(`$('phK2').textContent`)), tag + ': the soft keys name the controller\'s buttons');
  ok(await E(`bindsOf('pad','phone')[0]`) == 'b8' && await E(`!!ACT.phone.n`), tag + ': the phone is in the controller\'s list');
  await shot('5-pad');
  await E(`phPad([0,1],[]);setDev('${mob ? 'touch' : 'kb'}',1);0`); await until(`PH.st=='down'`);
  ok(await E(`PH.st`) == 'down', tag + ': B puts it away');
  if (mob) {
    /* touch: the chat button types; the soft key closes */
    await E(`chatButtons();0`);
    ok(!(await E(`$('chT').hidden`)), tag + ': the chat button is there');
    await E(`window.__blur=[];$('phI').addEventListener('blur',()=>__blur.push(String(document.activeElement&&(document.activeElement.id||document.activeElement.tagName))+' '+PH.st+' '+phCan()));0`);
    await p.tap('#chT'); await until(`PH.st=='type'`, 20000);
    if (await E(`PH.st`) != 'type') console.log(tag, 'after the chat button', await E(`JSON.stringify({st:PH.st,ae:document.activeElement&&(document.activeElement.id||document.activeElement.tagName),can:phCan(),blur:__blur,dev:DEV})`));
    const off = await E(`[...document.querySelectorAll('#touch .tb')].filter(b=>b.classList.contains('phoff')).length+' of '+document.querySelectorAll('#touch .tb').length`);
    console.log(tag, 'touch buttons put aside under the phone:', off);
    await shot('7-touch-typing');
    ok(await E(`PH.st`) == 'type' && await E(`document.activeElement.id`) == 'phI', tag + ': the chat button opens it typing (system keyboard)');
    /* a phone's own keyboard: Android reports each key as 'Unidentified' (keyCode 229); that is still touch */
    await E(`$('phI').dispatchEvent(new KeyboardEvent('keydown',{key:'Unidentified',keyCode:229,bubbles:true,cancelable:true}));$('phI').value='omw';$('phI').dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));0`);
    await p.waitForTimeout(300);
    let q = JSON.parse(await E(`JSON.stringify({dev:DEV,touch:$('touch').hidden,chT:$('chT').hidden})`));
    ok(q.dev == 'touch' && !q.touch && !q.chT, tag + ': typing on the phone\'s own keyboard keeps the touch controls ' + JSON.stringify(q));
    /* its Enter: a line break put in by the keyboard sends, and the keyboard stays for the next line */
    await E(`$('phI').value='omw\\n';$('phI').dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertLineBreak'}));0`);
    await p.waitForTimeout(300);
    q = JSON.parse(await E(`JSON.stringify({st:PH.st,v:$('phI').value,ph:$('phI').placeholder,sent:__sent.some(x=>x[0]=='chat'&&x[1].x=='omw')})`));
    ok(q.sent && q.st == 'type' && q.v == '' && !/Press/.test(q.ph), tag + ': the keyboard\'s Enter sends and keeps typing ' + JSON.stringify(q));
    await p.tap('#phK1', {force: true});   // it never stands still (it breathes)
    await until(`PH.st!='type'`, 5000); if (await E(`PH.st`) != 'down') await p.tap('#phK1', {force: true});   // typing: Back, then Close
    ok(await until(`PH.st=='down'`, 20000), tag + ': the soft keys put it away');
  }
  /* an error shows on the phone */
  await until(`$('ph').hidden`);
  await E(`phOpen('type');$('phI').value='call me on 555 123 4567';$('phC').requestSubmit();0`); await until(`/personal details|looks like/i.test($('phL').textContent)`, 20000);
  ok(/personal details|looks like/i.test(await E(`$('phL').textContent`)), tag + ': a refused line says why on the phone');
  await shot('6-error');
  await E(`phClose();0`); await until(`$('ph').hidden`);

  /* ---- a friend's private message in the night: on the phone, not a card ---- */
  await E(`FR.fr.push({id:'f1',name:'Mara',fc:'MARAAA'});DM.T.f1=[{me:0,x:'are you ok out there? call when you can',at:Date.now(),st:'ok'}];DM.unread.f1=1;window.__nc=0;const o=ncCard;ncCard=(...a)=>{__nc++;return o(...a)};phDm('f1');0`);
  await p.waitForTimeout(300);
  let dm = JSON.parse(await E(`JSON.stringify({st:PH.st,n:+$('chTn').textContent,btn:!$('chT').hidden,nc:__nc,unread:DM.unread.f1||0})`));
  ok(dm.st == 'down' && dm.n == 1 && dm.btn && !dm.nc && dm.unread == 1, tag + ': a friend\'s message waits behind the number too, unread, with no card ' + JSON.stringify(dm));
  await E(`phOpen('type');0`); await until(`PH.st=='up'&&PH.slide<.2`, 20000);
  dm = JSON.parse(await E(`JSON.stringify({th:PH.thread,h:$('phH').textContent,txt:$('phL').textContent,unread:DM.unread.f1||0})`));
  ok(dm.th == 'f1' && /Mara \(private\)/.test(dm.h) && /are you ok/.test(dm.txt) && !dm.unread, tag + ': opened, the phone is on their messages, read ' + JSON.stringify(dm));
  await shot('8-dm');
  /* what is half written stays with whom it is for: never ready to go to everyone */
  await E(`phOpen('type');$('phI').value='fine, by the well';0`);
  ok(!(await E(`DM.unread.f1`)), tag + ': opened, it is read');
  ok(await E(`document.activeElement.id`) == 'phI', tag + ': answering goes straight to writing');
  await p.keyboard.press('Tab');
  let sw = JSON.parse(await E(`JSON.stringify({th:PH.thread,v:$('phI').value})`)); ok(sw.th == null && !/well/.test(sw.v), tag + ': Tab goes to the game\'s messages, without the words meant for the friend ' + JSON.stringify(sw));
  await p.keyboard.press('Tab');
  sw = JSON.parse(await E(`JSON.stringify({th:PH.thread,v:$('phI').value})`)); ok(sw.th == 'f1' && sw.v == 'fine, by the well', tag + ': and back, where they still are ' + JSON.stringify(sw));
 await E(`window.__dms=[];dmSend=(id,x)=>{__dms.push([id,x]);return ''};$('phC').requestSubmit();0`);
  ok(await until(`__dms.length&&__dms[0][0]=='f1'`, 5000), tag + ': and the answer goes to that friend only');
  await E(`$('phI').blur();PH.st='up';phDraw();0`); await E(`$('phK1').click();0`);
  ok(await E(`PH.thread`) == null && /Messages/.test(await E(`$('phH').textContent`)), tag + ': Back goes to the game\'s messages');
  await E(`phClose();0`); await until(`$('ph').hidden`);

  /* ---- third person: your figure takes its phone out (owner msg 130), the handset floats up without a hand; the others see it too ---- */
  if (!mob) {
    await E(`S.fp=false;phOpen('up');0`); await until(`PH.slide<.3`, 20000);
    await E(`draw(.02);0`);   // the camera steps out of your head
    for (let i = 0; i < 14; i++) await E(`PH.idleT=0;logic(.05);0`);
    const tp = JSON.parse(await E(`(()=>{const a=[];heldProps(G.me,a);return JSON.stringify({k:+G.me.rig.phK.toFixed(2),phone:a.some(q=>q.m=='phone'),hand:phHand(G.me)})})()`));
    ok(tp.k > .8 && tp.phone, tag + ': in third person your figure holds its phone up ' + JSON.stringify(tp));
    await shot('9-third-person');
    const H = await E(`(()=>{const h=G.ents.find(e=>!e.mon&&e!==G.me&&e.own=='p2');window.__ph2=()=>Net.on.phl({from:'p2',e:h.id,on:2});__ph2();return h.id})()`);
    for (let i = 0; i < 14; i++) await E(`__ph2();logic(.05);0`);
    ok(await E(`G.ents.find(e=>e.id==${H}).rig.phK`) > .8, tag + ': another player holding a phone up is seen doing it');
    await E(`phClose();S.fp=true;0`); await until(`$('ph').hidden`);
  }
  /* calm (Accessibility): no tremble, no jolt, no buzz */
  await E(`S.calm=1;phOpen('up');PH.fear=1;PH.hurt=1;PH.buzz=1;0`); await until(`Math.abs(PH.slide)<.01&&Math.abs(PH.sv)<.02`, 20000);
  const c1 = await tf(); await p.waitForTimeout(120); const c2 = await tf();
  console.log(tag, 'calm diff', diff(c1, c2).toFixed(2));
  ok(diff(c1, c2) < 6, tag + ': calm: it barely moves (' + diff(c1, c2).toFixed(2) + ')');
  await E(`S.calm=0;PH.fear=0;PH.hurt=0;phClose();0`); await until(`$('ph').hidden`);

  /* ---- the monster: no phone, no chat, nothing of the hunters, no voice ---- */
  await E(`G.me=G.ents.find(e=>e.mon);CHAT.L=[];0`); await p.waitForTimeout(300);
  await p.keyboard.press('Enter'); await p.waitForTimeout(800);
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
