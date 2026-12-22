// Who plays the monster tonight (owner msg 94), without a server: a solo game made to look online (pretend people,
// Net.send off), frames drawn by hand (under window.__T the frame loop does not run).
//   - the lobby roster line: Random (drawn later), the host, a picked friend, a stranger, the AI, two monsters
//   - the sunset card, a late joiner's card, the pause screen and the results
//   - the words for every case (friend / stranger / AI / you / two monsters / an AI playing for someone away)
// Usage: node scripts/build.mjs && node scripts/shots-mon-who.mjs   -> .shots-mon-who/*.png   (ONLY=desk,side,up)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), out = join(root, '.shots-mon-who'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const [tag, vp, mob] of [['desk', {width: 1280, height: 720}, 0], ['side', {width: 800, height: 360}, 1], ['up', {width: 390, height: 844}, 1]]) {
  if (only && !only.includes(tag)) continue;
  const ctx = await b.newContext({viewport: vp, isMobile: !!mob, hasTouch: !!mob});
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}') });
  await p.goto('file://' + join(root, 'index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  const E = async s => { const t = Date.now(); const r = await p.evaluate(s => window.__E(s), s); if (process.env.DBG) console.log('  E', Date.now() - t, 'ms', s.slice(0, 70).replace(/\s+/g, ' ')); return r };
  const shot = async n => { if (process.env.NOSHOT || process.env.FROM && parseInt(n) < +process.env.FROM) return; await E(`draw(.016);0`); const t = Date.now(); try { await p.screenshot({path: join(out, tag + '-' + n + '.png'), timeout: 240000}); console.log('shot', tag, n, Date.now() - t, 'ms') } catch (e) { console.log('shot failed', tag, n, e.message.split('\n')[0]) } };
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  if (mob) await E(`setDev('touch',1);0`);
  await E(`audioInit();S.tut=1;SET.role='h';SET.soloWho='ai';ME.name='Wren';hostGame(1)`);
  /* the lobby, made to look like a game with others: Mara a friend, Kestrel a stranger */
  await E(`Net.send=()=>{};Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.solo=false;LB.host=true;
    LB.players=[{id:'me1',pid:'dme1',name:'Wren'},{id:'p2',pid:'dp2',name:'Mara',fc:'ABCDEF'},{id:'p3',pid:'dp3',name:'Kestrel',fc:'GHJKMN'}];
    FR.fr=[{id:'am',fc:'ABCDEF',name:'Mara',st:'on'}];SET.max=6;SET.mon=1;SET.who='rand';lobbyUI();0`);
  const line = () => E(`$('lwho')&&!$('lwho').hidden?$('lwho').textContent:''`);
  ok(/drawn at random when the night starts/.test(await line()), tag + ': Random: "' + await line() + '"');
  await shot('1-lobby-random');
  await E(`SET.who='pick';SET.pick=['dp2'];lobbyUI();0`);
  ok(await line() == 'The monster tonight: Mara (your friend)', tag + ': picked friend: "' + await line() + '"');
  await shot('2-lobby-friend');
  await E(`SET.pick=['dp3'];lobbyUI();0`);
  ok(await line() == 'The monster tonight: a stranger, Kestrel', tag + ': picked stranger: "' + await line() + '"');
  await E(`SET.who='ai';lobbyUI();0`);
  ok(await line() == 'The monster tonight is played by the game (AI).', tag + ': AI: "' + await line() + '"');
  await E(`SET.mon=2;lobbyUI();0`);
  ok(await line() == 'The monsters tonight are both played by the game (AI).', tag + ': two AI: "' + await line() + '"');
  await E(`SET.who='pick';SET.pick=['dp2','dp3'];lobbyUI();0`);
  ok(await line() == 'The monsters tonight: Mara (your friend) and a stranger, Kestrel', tag + ': two picked: "' + await line() + '"');
  await shot('3-lobby-two');
  await E(`SET.who='me';lobbyUI();0`);
  ok(await line() == 'The monsters tonight: you and the game (AI)', tag + ': me and the AI: "' + await line() + '"');
  /* someone who joined: the host's choice comes in LB.cfg */
  await E(`LB.host=false;LB.cfg={who:'pick',pickIds:['p2'],mon:1,max:6};lobbyUI();0`);
  ok(await line() == 'The monster tonight: Mara (your friend)', tag + ': a joiner sees the host\'s pick: "' + await line() + '"');
  await E(`LB.host=true;SET.mon=1;SET.who='pick';SET.pick=['dp2'];lobbyUI();0`);

  /* ---- the night: Mara (a friend) is the monster; the sunset card ---- */
  await E(`LB.solo=true;Net.kind='off';$('bGo').click()`);
  /* (no voice in this check: its audio graph alone keeps a busy machine without a GPU from drawing) */
  await E(`vTick=()=>{};if(VC.live)voiceStop();Net.kind='online';LB.solo=false;G.setup.solo=false;const m=G.ents.find(e=>e.mon);m.own='p2';m.name='Mara';0`);
  /* (a frame takes seconds on a busy machine: as few as possible) */
  await E(`G.ct=4;logic(.016);mwTick();0`); await p.waitForTimeout(1800); await E(`draw(.016)`);
  ok(await E(`!$('mwC').hidden&&$('mwC').classList.contains('on')&&$('mwC').getAttribute('aria-label')`) == 'The monster tonight: Mara (your friend)', tag + ': the sunset card names the friend');
  await shot('4-sunset-friend');
  await E(`const m=G.ents.find(e=>e.mon);m.own='p3';m.name='Kestrel';mwTick();0`);
  ok(/a stranger, Kestrel/.test(await E(`$('mwC').getAttribute('aria-label')`)), tag + ': a stranger');
  await shot('5-sunset-stranger');
  /* past the sunset the card goes */
  await E(`G.ct=CUTL;logic(.05);mwTick();0`); await p.waitForTimeout(1200); await E(`mwTick()`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  ok(await E(`$('mwC').hidden||!$('mwC').classList.contains('on')`), tag + ': the card is gone once the night starts');
  /* (the monster far from the camera: up close it takes minutes to draw on a busy machine without a GPU) */
  await E(`for(const m of G.ents.filter(e=>e.mon)){m.pos=[G.me.pos[0]+120,m.pos[1],G.me.pos[2]+60];m.ai=null}0`);
  /* the pause screen */
  await E(`togglePause(true);mwTick();0`); await p.waitForTimeout(300);
  ok(/a stranger, Kestrel/.test(await E(`$('pwho').textContent`)), tag + ': the pause screen says it: "' + await E(`$('pwho').textContent`) + '"');
  await shot('6-pause');
  await E(`togglePause(false);0`);
  /* a late joiner: a new night seen first in play */
  await E(`G.setup.mid='late1';const m=G.ents.find(e=>e.mon);m.own=null;m.name='The monster';mwTick();0`); await p.waitForTimeout(1300);
  await E(`mwTick();0`); await p.waitForTimeout(1300);
  ok(await E(`!$('mwC').hidden&&$('mwC').getAttribute('aria-label')`) == 'The monster tonight is played by the game (AI).', tag + ': a late joiner is told too (AI)');
  /* (from here the pictures are of the words only: past the sunset a frame of the woods can take minutes to draw on
     a busy machine without a GPU, long enough for the browser to give up) */
  await E(`document.querySelector('canvas').style.visibility='hidden';draw=()=>{};MW.hold=1;0`);
  await shot('7-late-ai');
  /* the words for two monsters, one of them you, and an AI playing for someone who left */
  const t2 = await E(`(()=>{const L=[{k:'you',n:'Wren'},{k:'friend',n:'Mara'}];mwCardFill(L);return mwText(L)})()`);
  ok(t2 == 'The monsters tonight: you and Mara (your friend)', tag + ': "' + t2 + '"');
  await E(`mwCard(true)`); await p.waitForTimeout(1500); await shot('8-card-two');
  /* a monster whose player dropped out is still that player (owner msg 97), marked away, never 'the game (AI)' */
  const t3 = await E(`(()=>{const m=G.ents.find(e=>e.mon);const o={own:m.own,away:m.away,name:m.name};MW_SEEN.set(m.id,{k:'friend',n:'Mara'});m.own=null;m.away=true;m.name='Mara';const t=mwText(mwNight());Object.assign(m,o);MW_SEEN.delete(m.id);return t})()`);
  ok(t3 == 'The monster tonight: Mara (your friend, away)', tag + ': "' + t3 + '"');
  /* the results */
  await E(`MW.hold=0;mwCard(false);MW.last=[{k:'friend',n:'Mara'},{k:'stranger',n:'Kestrel'}];G.winner='h';showEnd();0`);
  await E(`RISE.t=RISEL;riseCam(.016);mwTick();0`);
  for (let i = 0; i < 20 && await E(`$('end').hidden`); i++) await E(`riseCam(.05);mwTick();0`);
  await E(`mwTick();0`); await p.waitForTimeout(1500);
  ok(/Mara \(your friend\) and a stranger, Kestrel/.test(await E(`$('ewho')?$('ewho').textContent:''`)), tag + ': the results say it');
  await shot('9-results');
  ok(!errs.length, tag + ': no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
await b.close();
console.log(fails ? fails + ' FAILED' : 'mon-who ok');
process.exit(fails ? 1 : 0);
