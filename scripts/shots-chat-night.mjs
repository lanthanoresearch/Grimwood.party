// Chat and voice in a night, without a server: a solo night made to look online (pretend people, Net.send off),
// frames drawn by hand (under window.__T the frame loop does not run). Desktop, phone sideways and phone upright.
//   - the night HUD: fading chat lines, the talking names, the phone's mic button beside the chat button
//   - leaving and coming back: out of focus keeps the audio clock running for voice; hidden stops it; back on the
//     pause screen voice runs again while the game stays silent (checked, and logged)
//   - the pause screen with the Chat and mic dock
//   - the People tab of someone under 18 (Block and Report in plain sight), and a voice connection that failed
// Usage: node scripts/build.mjs && node scripts/shots-chat-night.mjs   -> .shots-chat/night-*.png
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), out = join(root, '.shots-chat'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const [tag, vp, mob] of [['desk', {width: 1280, height: 720}, 0], ['side', {width: 844, height: 390}, 1], ['up', {width: 390, height: 844}, 1]]) {
  if (only && !only.includes(tag)) continue;
  const ctx = await b.newContext({viewport: vp, isMobile: !!mob, hasTouch: !!mob});
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}') });
  await p.goto('file://' + join(root, 'index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  const shot = async n => { const t = Date.now(); try { await p.screenshot({path: join(out, 'night-' + tag + '-' + n + '.png'), timeout: 240000}); console.log('shot', tag, n, Date.now() - t, 'ms') } catch (e) { console.log('shot failed', tag, n, e.message.split('\n')[0]) } };
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  if (mob) await E(`setDev('touch',1);0`);
  await E(`audioInit();AU.ctx.resume();S.tut=1;SET.role='h';SET.soloWho='ai';hostGame(1)`);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  /* make it look online: three other people, voice on (the voice loop is stopped: no real connections here) */
  await E(`Net.send=()=>{};Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.solo=false;
    LB.players=[{id:'me1',name:ME.name||'You'},{id:'p2',name:'Hollis',fc:'ABCDEF'},{id:'p3',name:'Marrow',fc:'GHJKMN'}];G.setup.solo=false;vTick=()=>{};VC.live=true;0`);
  await p.waitForTimeout(800);
  for (let i = 0; i < 4; i++) await E(`tick(.016);draw(.016)`);

  /* ---- the night: chat lines, who is talking, the mic button ---- */
  await E(`CHAT.L=[];$('chF').textContent='';
    chatAdd({id:'p2',name:'Hollis',x:'I hear something behind the cabin',k:'all'});chatAdd({id:'p3',name:'Marrow',x:'stay low, it went north',k:'all'});chatAdd({me:1,id:'me1',name:'You',x:'coming',k:'all',st:'ok'});
    VC.talk=true;VC.peers.set('p2',{id:'p2',talk:true,rule:'near',g:1,pc:{connectionState:'connected'}});vListUI();chatButtons();vMeUI();askHud();0`);
  await shot('1-hud');
  if (mob) {
    /* the mic button sits in the top bar, clear of the buttons on the right and of the chat button */
    const r = await E(`JSON.stringify((()=>{const R=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]};const v=$('vB'),t=$('chT');const hits=[...document.querySelectorAll('#touch button, #touch .tb, #touch [class*=btn], #pz')].filter(x=>x.offsetParent).map(R);return {v:R(v),t:R(t),hidden:v.hidden,hits}})())`);
    const o = JSON.parse(r), ov = (a, c) => a[0] < c[2] && c[0] < a[2] && a[1] < c[3] && c[1] < a[3];
    ok(!o.hidden && !ov(o.v, o.t) && !o.hits.some(h => ov(o.v, h)), tag + ': the mic button overlaps nothing (' + o.v.map(Math.round).join(',') + ')');
  }
  ok(await E(`!$('vT').children.length`), tag + ': in a night nobody\'s name pops up when they talk, nor your own');
  /* a character near the left edge says something. In a night no names show (96f); once it is decided they do again:
     the line goes beside or under them, and stays on the screen */
  await E(`G.winner='h';VC.peers.set('p3',{id:'p3',talk:true,rule:'near',g:1,pc:{connectionState:'connected'}});vListUI();scrPlace();window.__ap=askProject;0`);
  const T = await E(`(()=>{const r=$('vT').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()`);
  let bad = 0; const line = 'Might be something useful in the old car.';
  for (const [x, y] of [[30, T[1] + 12], [T[0] + 60, T[3]], [T[2] + 40, T[1] + 30], [T[0] + 20, T[3] + 14], [vp.width - 20, 200]]) {
    const r = await E(`(()=>{askProject=()=>[${x},${y}];const h=G.ents.find(e=>e!==G.me&&!e.mon);ASKUI.msg={id:h.id,s:': \u201c${line}\u201d',until:T0+1e6};askHud();const r=ASKUI.el.getBoundingClientRect();return [ASKUI.el.style.opacity,r.left,r.top,r.right,r.bottom]})()`);
    if (r[0] != '1' || r[1] < 0 || r[3] > vp.width || r[1] < T[2] && T[0] < r[3] && r[2] < T[3] && T[1] < r[4]) { bad++; console.log('  at', x, y, JSON.stringify(r), 'names', JSON.stringify(T)) }
  }
  ok(!bad, tag + ': a spoken line never runs into the names of who is talking, nor off the screen');
  await E(`askProject=()=>[${T[0] + 60},${T[3]}];askHud();0`); await p.waitForTimeout(400); await shot('1b-line');
  await E(`askProject=window.__ap;ASKUI.msg=null;askHud();G.winner=null;VC.peers.delete('p3');vListUI();0`); await p.waitForTimeout(300);
  /* the mic button: starting (on a computer it comes up for it); an open mic waiting for you to speak; tap to talk */
  await E(`VC.talk=false;VC.ptt=true;VC.micAsk=1;vMeUI();0`);
  ok(await E(`!$('vB').hidden&&/Mic starting/.test($('vB').textContent)`), tag + ': the button says the microphone is starting'); await shot('1c-mic-starting');
  await E(`VC.micAsk=null;VC.ptt=false;VC.mic={};vcSet('mode','open');vMeUI();0`); await shot('1d-open-mic'); await E(`VC.mic=null;vcSet('mode','tap');vMeUI();0`);
  if (mob) { ok(await E(`/Tap to talk/.test($('vB').textContent)&&!$('vB').classList.contains('live')`), tag + ': tap to talk, and no light: the microphone is off'); await shot('1e-tap') }
  await E(`vcSet('mode','ptt');vMeUI();0`);
  await E(`VC.peers.clear();VC.talk=false;vListUI();vMeUI();0`);

  /* ---- leaving and coming back ---- */
  const st = () => E(`JSON.stringify({ctx:AU.ctx.state,paused,muted:LIFE.muted,gain:+AU.m.gain.value.toFixed(3),pause:!$('pause').hidden,dock:!$('chDock').hidden,mic:!$('vM').hidden})`).then(JSON.parse);
  /* the audio clock runs to start with (a page that was clicked) */
  await E(`AU.ctx.resume();0`); await p.waitForTimeout(300);
  console.log(tag, 'before', JSON.stringify(await st()));
  await E(`appLeave();0`); await p.waitForTimeout(300);
  let s = await st(); console.log(tag, 'out of focus', JSON.stringify(s));
  ok(s.ctx == 'running' && !s.paused && s.gain < .01, tag + ': out of focus the game goes quiet, but the audio clock keeps running for voice');
  await E(`Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));0`);
  /* (the clock takes a moment to stop, longer on a busy machine) */
  for (let i = 0; i < 20 && (await st()).ctx != 'suspended'; i++) await p.waitForTimeout(150);
  s = await st(); console.log(tag, 'hidden', JSON.stringify(s));
  ok(s.ctx == 'suspended', tag + ': hidden, everything stops (voice too)');
  await E(`Object.defineProperty(document,'hidden',{get:()=>false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));0`); await p.waitForTimeout(500);
  s = await st(); console.log(tag, 'back', JSON.stringify(s));
  ok(s.ctx == 'running' && !s.pause && s.gain > .01, tag + ': back in the game voice and sound run again');
  /* the mic button there wakes a stopped clock (a press is a user gesture) */
  await E(`AU.ctx.suspend();0`); await p.waitForTimeout(200);
  await E(`vWake();0`); await p.waitForTimeout(300);
  ok(await E(`AU.ctx.state`) == 'running', tag + ': a press on the mic wakes the audio clock');
  await E(`chatButtons();0`);
  await shot('2-pause');
  await E(`togglePause(false);0`); await p.waitForTimeout(400);
  s = await st(); ok(s.ctx == 'running' && !s.muted, tag + ': Resume brings the game\'s sound back');

  /* ---- a voice connection that would not come up ---- */
  await E(`VC.vs={p2:{on:1,at:Date.now()},p3:{on:1,at:Date.now()}};VC.fail={p2:{n:1,at:Date.now()}};VC.peers.set('p3',{id:'p3',talk:false,rule:'near',g:.4,pc:{connectionState:'connected'}});chpShow('voice');0`);
  await p.waitForTimeout(400); await shot('3-voice-failed');
  ok(/Could not connect/.test(await E(`$('chPB').textContent`)) && /Voice could not reach Hollis/.test(await E(`$('chPB').textContent`)), tag + ': the Voice tab says the connection failed, and why');
  await E(`chpClose();VC.peers.clear();VC.fail={};0`);

  /* ---- someone under 18: People, with Block and Report ---- */
  await E(`AGE.v='m';AGE.at='2031-04-01';VC.live=false;chatAgeChanged();chpShow('voice');0`);
  await p.waitForTimeout(400); await shot('4-minor-people');
  const txt = await E(`$('chP').textContent`);
  ok(/People/.test(txt) && (await E(`$('chPB').querySelectorAll('.chpr.min').length`)) == 2 && /Report/.test(txt) && /Block/.test(txt), tag + ': a minor sees People with Block and Report for each person');
  await E(`chpShow('game');0`); await p.waitForTimeout(300); await shot('5-minor-game');
  ok(/in People/.test(await E(`$('chPB').textContent`)), tag + ': This game points a minor to People');
  await E(`chpClose();0`);
  if (errs.length) { console.log(errs); fails++ }
  await ctx.close();
}
await b.close();
console.log(fails ? fails + ' FAILED' : 'chat night shots ok');
process.exit(fails ? 1 : 0);
