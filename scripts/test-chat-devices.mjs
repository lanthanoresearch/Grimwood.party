// Writing and reading on every device (owner message 359): the whole way through the chat, that is finding it, opening it,
// writing, sending, reading what came and putting it away, in a lobby, in a night (the phone in your hand, 96h) and on the
// results, with a finger upright and sideways (with a phone's keyboard up, the iPhone's way and the other way), with only a
// keyboard and with only a controller; and what becomes of a line when the connection goes. The page is the real game without
// its pictures (lib-nav) on a real server, through a gate that can be shut; the others in the game are small players in here.
//   up, side, kb, pad: that device. small: small phones, what is in sight and big enough. type: a phone's keyboard that puts
//   words together itself (IME), its Enter, pasting. states: sitting, crawling, in water, holding things...; what you type
//   moves nobody. drop: the connection goes while a line is on its way, stays away, comes back; an answer that is lost; another
//   host; the filter. friend: private messages: away, the server started anew, somebody who is no friend. mixed: many lines written
//   without a connection; a keyboard put away with Back; an iPhone that moves the page up; words for a friend and words for everyone
//   side by side in a night; dead; another account on the same device.
// Usage: node scripts/build.mjs && node scripts/test-chat-devices.mjs [parts=up,side,kb,pad,small,type,states,drop,friend,mixed] [out=folder for pictures] [game=another copy to try]
//   about half a minute a part. Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import net from 'node:net';
import {createRequire} from 'node:module';
import {navBoot} from './lib-nav.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, root = resolve(arg('game', new URL('..', import.meta.url).pathname));
const PARTS = arg('parts', 'up,side,kb,pad,small,type,states,drop,friend,mixed').split(','), OUT = arg('out', '');
let req; try { req = createRequire(join(root, 'server/package.json')); req.resolve('ws') } catch (e) { req = createRequire('/home/user/Grimwood.party/server/package.json') }
const WebSocket = req('ws'), {subtle} = crypto, T0 = Date.now();
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(4) + 's ' + (c ? 'ok   ' : 'FAIL ') + t); return c };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 15000) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) return v; await sleep(60) } };

/* ---------- the server, and the gate in front of it ---------- */
const port = 20000 + Math.floor(Math.random() * 15000), DATA = mkdtempSync(join(tmpdir(), 'gw-cd-'));
let srv, slog = '';
async function serve() {
  slog = ''; srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA, GW_HOST_SILENT: '900000'}, stdio: ['ignore', 'pipe', 'pipe']});
  for (const s of [srv.stdout, srv.stderr]) s.on('data', d => slog += d); await until(() => slog.includes('server on'));
}
await serve();
/* up, down: what goes through each way; open: whether anybody gets in */
const gate = {up: 1, down: 1, open: 1, all: new Set()};
const door = net.createServer(a => { if (!gate.open) return a.destroy(); const b = net.connect(port, '127.0.0.1'); gate.all.add(a);
  a.on('data', d => gate.up && b.write(d)); b.on('data', d => gate.down && a.write(d)); for (const [x, y] of [[a, b], [b, a]]) { x.on('end', () => y.end()); x.on('close', () => { y.end(); gate.all.delete(x) }); x.on('error', () => {}) } });
await new Promise(r => door.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${door.address().port}/`, cut = () => { for (const s of gate.all) s.destroy() };

/* ---------- somebody else in the game, without a page ---------- */
async function player(name, tok) {
  const id = 'b' + Math.random().toString(36).slice(2, 10), ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = []; await new Promise(r => ws.on('open', r)); ws.on('message', d => got.push(JSON.parse(d)));
  const c = {id, ws, got, name, send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})), wait: (t, f = () => true, ms = 15000) => until(() => { const i = got.findIndex(m => m.t == t && f(m)); return i >= 0 && got.splice(i, 1)[0] }, ms),
    said: () => got.filter(m => m.t == 'chat' && m.from != 'server').map(m => m.x), say: x => c.send('chat', {code: c.code, x, k: 'all', n: 'n' + Math.random().toString(36).slice(2, 9)})};
  c.send('acct', {op: 'hello', tok, name}); const m = await c.wait('acct', m => m.op == 'hello'); c.me = m.me; c.tok = m.tok || tok; c.send('acct', {op: 'age', tok: c.tok, v: 'a'}); await c.wait('acct', m => m.op == 'age');
  c.join = async code => { c.code = code; c.send('join', {code, name, pid: 'd' + id, role: 'h', ap: {}}); return c.wait('ok') }; return c;
}

/* ---------- the page ---------- */
/* a phone's keyboard: kb px of the screen (only what is seen gets smaller) */
const VV = `(()=>{const v=new EventTarget;window.__kb=0;Object.defineProperties(v,{height:{get:()=>innerHeight-window.__kb},width:{get:()=>innerWidth},offsetTop:{get:()=>window.__ot||0},offsetLeft:{get:()=>0},scale:{get:()=>1}});Object.defineProperty(window,'visualViewport',{configurable:true,get:()=>v});window.__kbd=n=>{window.__kb=n;v.dispatchEvent(new Event('resize'))};addEventListener('resize',()=>v.dispatchEvent(new Event('resize')))})()`;
let g, E, p, page = {};
async function boot(o) {
  if (g) await g.close(); g = await navBoot({url, ...o}); ({E, p} = g); page = {dev: o.touch ? 'touch' : o.pad ? 'pad' : 'kb'}; await p.evaluate(VV);
  await E(`{const n0=vMic;vMic=()=>{}}setDev('${page.dev}',1);0`);
  if (o.pad) await g.pad('L3');   // (the first press only says that there is a controller)
  ok(await until(() => E(`Net.kind=='online'&&ACCT.ready`), 25000), 'the page is on the server') || (console.log(g.errs.slice(0, 3).join('\n')), srv.kill(), process.exit(1)); await until(() => E(`!!ME.id`)); await sleep(300);
}
/* the page's own game with somebody in it */
async function lobby(name = 'Mara') { await E(`hostGame(0);0`); const code = await until(() => E(`LB.code`)); const b = await player(name); await b.join(code); await until(() => E(`LB.players.length==2&&!!chatGame()`)); await until(() => E(`CHAT.code==LB.code`)); await E(`setDev('${page.dev}',1);${page.dev == 'pad' ? "navMode('pad');" : ''}chatButtons();0`); return b }
const night = async () => { await E(`{const r=castNight();r.setup.code=LB.code;G.pids=r.pids;startMatch(r.setup)}for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);document.body.classList.remove('cine')/* (the frames would) */;LB.solo=false;Net.room=LB.code;setDev('${page.dev}',1);pushLobby();chatButtons();0`);
  ok(await until(() => E(`G.phase=='play'&&!navUi()&&!!chatGame()&&!G.me.mon&&phCan()`)), 'a night with others') };
const results = async () => { await E(`endGame('dawn');fenced('r',resScene,G.R||result('dawn'),false);LB.solo=false;Net.room=LB.code;setDev('${page.dev}',1);pushLobby();chatButtons();0`); ok(await until(() => E(`G.phase=='res'&&!$('end').hidden`)), 'the results') };
/* where something is, and whether a finger lands on it */
const at = s => E(`JSON.stringify((()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,t=document.elementFromPoint(x,y);return {x,y,l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,free:!!t&&(t==e||e.contains(t)||t.contains(e)&&!t.matches('button')),v:innerHeight-window.__kb+(window.__ot||0)}})())`).then(JSON.parse);
async function tap(s, big = 34) { const q = await at(s); if (!q || !q.free || q.y > q.v || Math.max(q.w, q.h) < big || Math.min(q.w, q.h) < big - 6) ok(0, `${s} can be tapped: ${JSON.stringify(q)}`); if (q) await p.touchscreen.tap(q.x, q.y); await sleep(120); return q }
const val = s => E(`(document.querySelector(${JSON.stringify(s)})||{}).value`), shot = n => OUT && g.shot(n, OUT);
/* the box, Send and the newest line are over the keyboard */
async function sight(what, box, send, last) {
  const [b, s, l] = [await at(box), await at(send), await at(last)], [top, low] = await E(`(()=>{const L=document.querySelector(${JSON.stringify(last)})?.parentNode;return L?[L.getBoundingClientRect().top,L.scrollHeight-L.scrollTop-L.clientHeight<4]:[0,0]})()`), v = b && b.v, turn = what.includes('phone') ? 16 : 0;   // (the phone is held a little turned: so are the boxes round its lines)
  ok(b && s && l && low && b.b <= v + 1 && s.b <= v + 1 && l.b <= b.t + 3 + turn && l.b - top > 12 && b.t >= 0 && l.b > 0, `${what}: the box, Send and the newest line are in sight over the keyboard (of ${v}: line to ${l && Math.round(l.b)}, box ${b && Math.round(b.t)}-${b && Math.round(b.b)}, Send ${s && Math.round(s.w)}x${s && Math.round(s.h)})`);
}
/* the controller types: moves over its keys as a thumb does */
async function padType(t) {
  for (const ch of t) { if (ch == ' ') { await g.pad('Y'); continue }
    const [r, c] = await E(`(()=>{const R=oskRows(),r=R.findIndex(x=>x.includes('${ch}'));return [r,R[r].indexOf('${ch}')]})()`);
    for (let i = 0; i < 12; i++) { const [a, b] = await E(`[OSK.r,OSK.c]`); if (a == r && b == c) break; await g.pad(a < r ? 'Down' : a > r ? 'Up' : b < c ? 'Right' : 'Left') } await g.pad('A') }
}
/* the small news (a card, a line about somebody who came in) is not over the box or Send */
const clear = async what => { await E(`toast('Mara joined',6);0`); await sleep(500); const r = await E(`(()=>{const C=document.querySelector('#chPB .chcomp').getBoundingClientRect(),v=innerHeight-__kb;return ['toast','achT','nc'].map(i=>$(i)).filter(e=>!e.hidden&&e.offsetHeight>4).map(e=>{const r=e.getBoundingClientRect();return [e.id,r.top<C.bottom&&r.bottom>C.top&&r.left<C.right&&r.right>C.left,r.bottom>v+1||r.top<0]})})()`); ok(r.length && !r.some(x => x[1] || x[2]), `${what}: news is in sight and not over what you write (${JSON.stringify(r)})`); await E(`$('toast').hidden=true;0`) };
const phUp = () => until(() => E(`PH.st!='down'&&PH.slide<.05`)), phDown = () => until(() => E(`PH.st=='down'&&$('ph').hidden`));
/* the panel, in a lobby and on the results */
async function panel(m, where, kb) {
  const D = page.dev, w = where + ', the panel', box = '#chPB input.chin'; m.got.length = 0;
  m.say('are you there'); ok(await until(() => E(`!$('chDock').hidden&&$('chBn').textContent=='1'&&!$('chBn').hidden`)), `${where}: something new: the Chat button says 1`);
  if (D == 'touch') await tap('#chB'); else if (D == 'kb') { for (let i = 0; i < 60 && await g.at() != 'chB'; i++) await p.keyboard.press('Tab'); ok(await g.at() == 'chB', 'Tab goes to the Chat button'); await p.keyboard.press('Enter') } else { await E(`navMode('pad');navFocus($('chB'),true);0`); await g.pad('A') }
  ok(await until(() => E(`!$('chP').hidden`)) && await E(`CHAT.unread`) == 0 && await E(`$('chPB').textContent.includes('are you there')`), `${w}: opens on what came, and nothing is new any more`);
  if (D == 'touch') { await tap(box); if (kb) await E(`__kbd(${kb});0`); await sleep(260); await sight(w, box, '#chPB .chsend', '#chPB .chlog .chm:last-child'); await clear(w); await shot(`${where}-${page.name}-panel`); await p.keyboard.type('over by the barn', {delay: 5}); m.say('wait for me'); await until(() => E(`$('chPB').textContent.includes('wait for me')`)); await tap('#chPB .chsend') }
  else if (D == 'kb') { ok(await E(`document.activeElement.matches('.chin')`), 'ready to type'); await p.keyboard.type('over by the '); m.say('wait for me'); await until(() => E(`$('chPB').textContent.includes('wait for me')`)); await p.keyboard.type('barn'); await p.keyboard.press('Enter') }
  else { if (!await E(`document.activeElement.matches('.chin')`)) await E(`navFocus(document.querySelector('.chin'),true);0`); await g.pad('A'); ok(await E(`!!OSK.on&&!OSK.ph`), 'A opens the keyboard'); await padType('over by'); m.say('wait for me'); await until(() => E(`$('chPB').textContent.includes('wait for me')`)); await g.step(2); ok(await E(`!!OSK.on`), 'a line that comes in leaves the keyboard open'); await padType(' the barn'); await shot(`${where}-pad-panel`); await g.pad('Menu') }
  ok(await until(() => m.said().length) && m.said().join().toLowerCase() == 'over by the barn', `${w}: written and sent, once and whole (${m.said().join('|')})`); ok(await until(async () => await val(box) === ''), 'the box is empty'); ok(await until(() => E(`CHAT.L.filter(l=>l.me).pop().st=='ok'`)), 'and the page knows it arrived');
  if (kb) { ok(await E(`document.activeElement&&document.activeElement.matches('.chin')`), 'a phone\'s keyboard stays for the next line'); await E(`document.activeElement.blur();__kbd(0);0`); await sleep(250) }
  if (D == 'touch') await tap('#chPX'); else if (D == 'kb') await p.keyboard.press('Escape'); else await g.pad('B');
  ok(await until(() => E(`$('chP').hidden&&!OSK.on`)), `${w}: put away`);
}
/* the phone in your hand */
async function phone(m, kb) {
  const D = page.dev, open = () => D == 'touch' ? tap('#chT') : D == 'kb' ? p.keyboard.press('Enter') : g.pad('View'); m.got.length = 0;
  m.say('where are you'); ok(await until(() => E(`!$('chT').hidden&&$('chTn').textContent=='1'&&!$('chTn').hidden`)), 'a night: something new: its button says 1'); ok(await E(`$('phP').hidden&&$('ph').hidden`), 'and nothing is over the woods');
  await open(); ok(await phUp() && await E(`$('phL').textContent.includes('where are you')&&CHAT.unread==0`), 'the phone comes out with it'); const w0 = await E(`G.me.pos.join()`);
  if (D == 'touch') { if (await E(`PH.st!='type'`)) await tap('#phK2', 26); ok(await E(`document.activeElement==$('phI')`), 'ready to write'); if (kb) await E(`__kbd(${kb});0`); await sleep(1400); await sight('a night, the phone', '#phC', '#phK2', '#phL .phm1:last-child'); const k = await at('#phK2'); ok(k && k.h >= 26 && k.w >= 40, `Send is big enough for a thumb (${k && Math.round(k.w)}x${k && Math.round(k.h)})`); for (const s of ['#vB', '#chT']) { const q = await E(`$('${s.slice(1)}').hidden`) ? null : await at(s); if (q) ok(await E(`!!document.elementFromPoint(${q.l + 4},${q.y})?.closest('${s}')`), `the phone is not over ${s}`) } await shot(`night-${page.name}-phone`); await p.keyboard.type('by the river', {delay: 5}); m.say('coming'); await until(() => E(`$('phL').textContent.includes('coming')`)); await tap('#phK2', 26) }
  else if (D == 'kb') { if (await E(`PH.st!='type'`)) await p.keyboard.press('Enter'); await p.keyboard.type('by the '); m.say('coming'); await until(() => E(`$('phL').textContent.includes('coming')`)); await p.keyboard.type('river'); await p.keyboard.press('Enter') }
  else { await g.step(3); await padType('by the '); m.say('coming'); await until(() => E(`$('phL').textContent.includes('coming')`)); await padType('river'); await shot('night-pad-phone'); await g.pad('Menu') }
  ok(await until(() => m.said().length) && m.said().join().toLowerCase() == 'by the river', `the phone: written and sent, once and whole (${m.said().join('|')})`); ok(await val('#phI') === '' && await until(() => E(`CHAT.L.filter(l=>l.me).pop().st=='ok'`)), 'its box is empty, and it arrived');
  if (kb) { ok(await E(`document.activeElement==$('phI')`), 'the keyboard stays for the next line'); await E(`$('phI').blur();__kbd(0);0`); await sleep(900) }
  await E(`for(let i=0;i<4;i++){T0+=.03;logic(.03)}0`); ok(await E(`!Object.values(IN.d).some(v=>v===1)&&!IN.e.act`) , 'nothing typed walks, shoots or is still held');
  if (D == 'touch') await tap('#phK1', 26); else if (D == 'kb') await p.keyboard.press('Escape'); else await g.pad('B'); ok(await phDown() && await E(`!paused`), 'put away, and the night goes on');
}
const DEV = {up: {w: 390, h: 844, touch: true, kb: 336}, side: {w: 844, h: 390, touch: true, kb: 205}, kb: {w: 1280, h: 720}, pad: {w: 1280, h: 720, pad: 1}};
for (const k of ['up', 'side', 'kb', 'pad']) if (PARTS.includes(k)) {
  console.log('--- ' + k); const d = DEV[k]; await boot(d); page.name = k; const m = await lobby(); await panel(m, 'lobby', d.kb); await night(); await phone(m, d.kb); await results(); await panel(m, 'results', d.kb); m.ws.close();
}

/* ---------- small phones, both kinds of keyboard ---------- */
if (PARTS.includes('small')) {
  console.log('--- small'); await boot({w: 320, h: 568, touch: true}); const m = await lobby(), S = [[320, 568, 253], [360, 740, 300], [740, 360, 200], [568, 320, 172], [390, 844, 336], [844, 390, 209]];
  for (let i = 0; i < 9; i++) await E(`chatAdd({id:'x',name:'Mara',x:'Line ${i}, over by the old barn, bring the light',k:'all'});0`);
  const each = async (what, open, box, send, last, shut) => { for (const [w, h, k] of S) for (const page of [0, 1]) {
    await p.setViewportSize({width: w, height: h}); await E(`document.activeElement&&document.activeElement.blur();__kbd(0);0`); await sleep(80); await open(); if (page) await p.setViewportSize({width: w, height: h - k}); else await E(`__kbd(${k});0`); await sleep(1100);
    await sight(`${what} ${w}x${h}${page ? ', the page itself shrinks' : ''}`, box, send, last); await shot(`small-${what.split(' ').pop()}-${w}x${h}-${page}`); await shut() } };
  await each('the panel', async () => { await E(`chpShow('game');0`); await tap('#chPB input.chin') }, '#chPB input.chin', '#chPB .chsend', '#chPB .chlog .chm:last-child', () => E(`chpClose();0`));
  ok(parseFloat(await E(`chpShow('game'),getComputedStyle(document.querySelector('.chin')).fontSize`)) >= 16, 'an iPhone does not zoom in on the box (16px and more)'); await E(`chpClose();0`);
  await night(); await each('the phone', async () => { await E(`PH.st='down';CHAT.unread=0;$('ph').hidden=true;PH.slide=1;phOpen('type');$('phI').value='I am in the same square, look at the map and come here';phDraw();0`) }, '#phC', '#phK2', '#phL .phm1:last-child', () => E(`phClose();0`));
  /* a page shown full screen whose keyboard says nothing: a guess keeps the box in the upper half */
  await p.setViewportSize({width: 390, height: 844}); await E(`Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>document.body});KB.told=0;/* (another device: this one was heard of in full screen just now) */phOpen('type');0`); await sleep(2200); let q = await at('#phC'); ok(q && q.b < 844 * .56, `full screen, a keyboard the page hears nothing of: the phone moves up (${q && Math.round(q.b)} of 844)`); await E(`phClose();delete document.fullscreenElement;0`); m.ws.close();
}

/* ---------- a keyboard that puts words together ---------- */
if (PARTS.includes('type')) {
  console.log('--- type'); await boot({w: 390, h: 844, touch: true}); const m = await lobby(), cdp = await g.cx.newCDPSession(p), ime = t => cdp.send('Input.imeSetComposition', {text: t, selectionStart: t.length, selectionEnd: t.length});
  await tap('#chB'); await tap('#chPB input.chin');
  for (const t of ['n', 'ni', 'nih', 'niho']) await ime(t); m.say('hello'); await until(() => E(`$('chPB').textContent.includes('hello')`)); await sleep(150);
  ok(await val('#chPB input.chin') == 'niho' && await E(`document.activeElement.matches('.chin')&&!!document.activeElement._ime`), 'a line that comes in leaves a half made word as it is, still being made'); await ime('nihon'); await cdp.send('Input.insertText', {text: 'nihon'}); await p.keyboard.type(' go'); ok(await val('#chPB input.chin') == 'nihon go', `no letter lost or doubled (${await val('#chPB input.chin')})`);
  await ime('kudasai'); await tap('#chPB .chsend'); await sleep(400); ok(m.said().join() == 'nihon gokudasai', `Send with a word still being made takes it along (${m.said().join('|')})`); ok(await val('#chPB input.chin') === '', 'and it is not in the box again'); await p.keyboard.type('next'); ok(await val('#chPB input.chin') == 'next', 'the next line starts clean'); await tap('#chPX');
  await night(); m.got.length = 0; await tap('#chT'); if (await E(`PH.st!='type'`)) await tap('#phK2', 26); await phUp();
  await E(`$('phI').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:229,bubbles:true,cancelable:true}));0`); await ime('kita'); await E(`{const e=new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true});Object.defineProperty(e,'keyCode',{value:229});$('phI').dispatchEvent(e)}0`); await sleep(200); ok(!m.said().length && await val('#phI') == 'kita', 'the phone: Enter that only ends a word sends nothing');
  await cdp.send('Input.insertText', {text: 'kita'}); ok(await E(`DEV`) == 'touch', 'and typing leaves the touch buttons'); await E(`{const i=$('phI');i.setRangeText('\\n',i.value.length,i.value.length,'end');i.dispatchEvent(new InputEvent('input',{inputType:'insertLineBreak',bubbles:true}))}0`); await until(() => m.said().length); ok(m.said().join() == 'kita' && await val('#phI') === '', 'an Enter that comes as a line break sends');
  m.got.length = 0; await E(`{const i=$('phI');i.value='one\\ntwo';i.dispatchEvent(new InputEvent('input',{inputType:'insertFromPaste',bubbles:true}))}0`); await sleep(200); ok(!m.said().length && await val('#phI') == 'one two', 'pasted lines become one, and wait for Send'); m.ws.close();
}

/* ---------- every state you may hold it in ---------- */
if (PARTS.includes('states')) {
  console.log('--- states'); await boot({w: 844, h: 390, touch: true}); const m = await lobby(); await tap('#chB'); await tap('#chPB input.chin'); await p.keyboard.type('see you out th'); await night();
  ok(await until(() => E(`$('chP').hidden`)), 'the night begins under an open panel: it is out of the way'); await tap('#chT'); ok(await phUp() && await val('#phI') == 'see you out th', 'and what you were writing is on the phone'); await tap('#phK1', 26); await phDown();
  await E(`monsters().forEach(q=>{q.ai=null;q.pos=[900,terrainH(900,0),0]});0`);
  const S = {'walking': `me.vel=[2,0,1]`, 'crawling': `me.state='crawl'`, 'down': `me.state='down'`, 'crouched': `me.crouch=true`, 'both hands full': `me.tool={t:'rifle',n:3};me.lt={t:'torch',n:1};refreshHold(me)`, 'in water': `me.wa={...(me.wa||{}),d:1.2,sw:1}`, 'own eyes': `S.fp=true`};
  for (const [n, s] of Object.entries(S)) { await E(`{const me=G.me;window.__st=me.state;${s}}0`); await tap('#chT'); const up = await until(() => E(`PH.st!='down'&&PH.slide<.1`), 4000); ok(up, n + ': it comes out'); await E(`phClose();{const me=G.me;me.state=window.__st;me.vel=[0,0,0];me.crouch=false;S.fp=false}0`); await phDown() }
  await tap('#chT'); await E(`if(PH.st!='type')phOpen('type');$('phI').value='behind y';phDraw();G.me.state='held';0`); ok(await phDown() && await E(`document.activeElement!=$('phI')`), 'the monster has you: it is gone'); await E(`G.me.state=window.__st;0`); await tap('#chT'); ok(await phUp() && await val('#phI') == 'behind y', 'free again: what you had written is still there');
  await E(`if(PH.st!='up')phOpen('up');IN.ut=performance.now()+9;0`); ok(await phDown(), 'using what is in your hands puts it away'); await E(`IN.ut=0;0`); await tap('#chT'); ok(await phUp() && await val('#phI') == 'behind y', 'and keeps your words too'); await tap('#phK1', 26); await phDown(); await tap('#chT'); ok(await phUp() && await val('#phI') === '', 'putting it away yourself empties it');
  await E(`navStep();0`); ok(await phDown() && !await E(`DLG.on`), 'Android\'s Back puts it away and does not ask to leave');
  await tap('#chT'); await E(`$('phI').value='old words';endGame('dawn');fenced('r',resScene,G.R||result('dawn'),false);0`); ok(await phDown(), 'the night ends: it is gone'); m.ws.close();
}

/* ---------- the connection ---------- */
if (PARTS.includes('drop')) {
  console.log('--- drop'); await boot({w: 390, h: 844, touch: true});
  /* somebody else's game, so this page is a guest that has to come back */
  const h = await player('Ada'), key = 'k' + Math.random().toString(36).slice(2) + 'abcdef'; h.send('host', {key}); h.code = (await h.wait('code')).code; const P = [{id: h.id, name: 'Ada', role: 'h'}], lob = () => h.send('lob', {code: h.code, key, ph: 'lobby', P, cfg: {open: true, max: 6, ppl: 6, opt: {}}}); lob();
  const joins = setInterval(() => { for (let m; (m = h.got.findIndex(m => m.t == 'join')) >= 0;) { const j = h.got.splice(m, 1)[0]; if (!P.some(q => q.id == j.from)) P.push({id: j.from, name: j.name, role: 'h', fc: j.fc}); h.send('ok', {code: h.code, to: j.from}); lob() } }, 50);
  await E(`joinCode('${h.code}',1);0`); ok(await until(() => E(`!!LB.in&&!$('lobby').hidden&&CHAT.code=='${h.code}'`)), 'in somebody\'s game'); const last = () => E(`JSON.stringify(CHAT.L.filter(l=>l.me).pop()||{})`).then(JSON.parse), count = x => h.said().filter(y => y == x).length;
  h.say('hello there'); await until(() => E(`CHAT.L.length`)); await tap('#chB'); await tap('#chPB input.chin'); const box = '#chPB input.chin';
  /* it goes silent while the line is on its way, then breaks, then is back */
  gate.up = 0; await p.keyboard.type('first line'); await p.keyboard.press('Enter'); await sleep(300); await p.keyboard.type('half a li'); ok((await last()).st == 'send', 'the connection dies under it: the line is on its way'); gate.open = 0; cut(); await until(() => E(`Net.kind!='online'`)); await sleep(900);
  ok(await E(`CHAT.L.length>=2&&$('chPB').textContent.includes('hello there')&&$('chPB').textContent.includes('Waiting for the connection')&&!$('chPB').querySelector('.chnet').hidden`), 'no connection: the chat stays, and says that the line waits'); ok(await val(box) == 'half a li' && await E(`document.activeElement.matches('.chin')`), 'what you are writing stays under your thumbs'); await shot('drop-waiting');
  await p.keyboard.type('ne'); await p.keyboard.press('Enter'); await sleep(200); gate.open = gate.up = 1; ok(await until(() => count('first line') && count('half a line'), 30000), 'back: both go by themselves'); await sleep(1500);
  ok(h.said().join('|') == 'first line|half a line', `once each and in their order (${h.said().join('|')})`); ok((await last()).st == 'ok' && await E(`CHAT.L.filter(l=>l.sys).length==1&&!$('chPB').textContent.includes('Waiting')`), 'both arrived, and one line says that you were cut off');
  /* the line gets there, the answer does not */
  h.got.length = 0; gate.down = 0; await p.keyboard.type('only once please'); await p.keyboard.press('Enter'); await until(() => count('only once please')); await sleep(6500); ok((await last()).st == 'send' && count('only once please') == 1, 'an answer that never came: sent again, and they read it once'); cut(); gate.down = 1; ok(await until(async () => (await last()).st == 'ok', 30000) && count('only once please') == 1, 'back: the page hears that it arrived, still once');
  /* the same from the others: twice on the wire, once on the screen */
  { const n = 'twice1'; for (let i = 0; i < 2; i++) h.send('chat', {code: h.code, x: 'said twice', k: 'all', n}); await sleep(500); ok(await E(`CHAT.L.filter(l=>l.x=='said twice').length`) == 1, 'a line of theirs that is sent twice is read once') }
  /* no use trying any more: it says so, and one press tries again */
  gate.up = 0; await p.keyboard.type('try me again'); await p.keyboard.press('Enter'); await sleep(200); await E(`{const l=CHAT.L.filter(l=>l.me).pop();l.tries=9;l.next=0}0`); ok(await until(() => E(`$('chPB').querySelector('.chagain')&&$('chPB').textContent.includes('no connection')`)), 'in the end it says that it was not sent'); await shot('drop-again'); gate.up = 1; await tap('#chPB .chagain', 14); ok(await until(() => count('try me again')) && await until(async () => (await last()).st == 'ok') && count('try me again') == 1, 'one press, and it arrives, once');
  /* too many, too fast */
  await E(`chatRetry();0`); ok(count('try me again') == 1, 'nothing that arrived goes again');
  /* the filter */
  ok(await E(`document.activeElement.matches('.chin')`), 'and you can go on writing'); await p.keyboard.type('call me 555 123 4567'); await tap('#chPB .chsend'); await sleep(300); ok(await val(box) == 'call me 555 123 4567' && await E(`$('chPB').querySelector('.cherr').textContent.startsWith('Not sent')`), 'the filter: your words stay in the box, with why'); await E(`document.querySelector('.chin').value='';window.__pf=piiFind;piiFind=()=>null;0`); await tap(box); await p.keyboard.type('call me 555 123 4567'); await p.keyboard.press('Enter'); ok(await until(async () => await val(box) == 'call me 555 123 4567') && (await last()).st == 'err' && !count('call me 555 123 4567'), 'refused by the server itself: they come back into it too'); await E(`piiFind=window.__pf;document.querySelector('.chin').value='';0`);
  /* somebody new who writes at once; the host goes */
  const n = await player('Ines'); n.code = h.code; n.send('join', {code: h.code, name: 'Ines', pid: 'dn', role: 'h', ap: {}}); n.say('just came in'); ok(await until(() => E(`$('chPB').textContent.includes('just came in')&&$('chPB').textContent.includes('Ines')`)), 'somebody who came in a moment ago has their name at their words'); clearInterval(joins); const len = await E(`CHAT.L.length`); h.send('bye', {code: h.code, host: true}); await sleep(200); h.ws.close(); await until(() => E(`LB.host`), 12000); ok(await E(`CHAT.L.length>=${len}&&!chatWhy()`), 'another host: the chat goes on'); n.got.length = 0; await tap(box); await p.keyboard.type('still here'); await p.keyboard.press('Enter'); ok(await until(() => n.said().includes('still here')), 'and can be written in');
  /* the phone in a night, the page hosting it */
  await tap('#chPX'); await E(`$('plist');0`); await night(); await tap('#chT'); if (await E(`PH.st!='type'`)) await tap('#phK2', 26); await phUp(); n.got.length = 0; gate.open = 0; cut(); await until(() => E(`Net.kind!='online'`)); await p.keyboard.type('it is close'); await p.keyboard.press('Enter'); await sleep(900);
  ok(await E(`PH.st=='type'&&$('phL').textContent.includes('Waiting for the connection')`), 'the phone, no connection: it stays out and the line waits on its screen'); await shot('drop-phone'); gate.open = 1; ok(await until(() => n.said().includes('it is close'), 30000) && n.said().length == 1 && await until(async () => (await last()).st == 'ok'), 'back: it goes by itself, once');
  gate.up = 0; await p.keyboard.type('and again'); await p.keyboard.press('Enter'); await sleep(200); await E(`{const l=CHAT.L.filter(l=>l.me).pop();l.tries=9;l.next=0}0`); ok(await until(() => E(`$('phK2').textContent=='Again'`)), 'one that failed for good: the key says Again'); gate.up = 1; await tap('#phK2', 26); ok(await until(() => n.said().includes('and again')) && n.said().length == 2, 'and sends it, once'); n.ws.close();
}

/* ---------- private messages ---------- */
if (PARTS.includes('friend')) {
  console.log('--- friend'); await boot({w: 390, h: 844, touch: true});
  const b64 = u => Buffer.from(u).toString('base64url'), un = s => new Uint8Array(Buffer.from(s, 'base64url')), enc = s => new TextEncoder().encode(s), kp = await subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']), pub = b64(new Uint8Array(await subtle.exportKey('raw', kp.publicKey))), dev = 'devwren1';
  const wrap = async (theirs, d) => subtle.deriveKey({name: 'HKDF', hash: 'SHA-256', salt: enc('grimwood-dm-1'), info: enc([dev, d].sort().join('|'))}, await subtle.importKey('raw', await subtle.deriveBits({name: 'ECDH', public: await subtle.importKey('raw', un(theirs), {name: 'ECDH', namedCurve: 'P-256'}, false, [])}, kp.privateKey, 256), 'HKDF', false, ['deriveKey']), {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  const read = async m => { const b = m.box, w = b.w[dev], k = await subtle.decrypt({name: 'AES-GCM', iv: un(w[0])}, await wrap(b.k, b.s), un(w[1])); return JSON.parse(new TextDecoder().decode(await subtle.decrypt({name: 'AES-GCM', iv: un(b.iv), additionalData: enc('gw-dm|' + m.f + '>' + m.id)}, await subtle.importKey('raw', k, 'AES-GCM', false, ['decrypt']), un(b.c)))).x };
  const here = async (tok, acks = 1) => { const w = await player('Wren', tok); w.send('dm', {op: 'key', dev, pub, acks}); await w.wait('dm', m => m.op == 'key'); w.pull = async () => { w.send('dm', {op: 'pull'}); await w.wait('dm', m => m.op == 'pull'); return w.got.filter(m => m.op == 'msg') }; return w };
  let w = await here(), me = JSON.parse(await E(`JSON.stringify({id:ME.id,fc:ME.fc})`)); const wid = w.me.id, tok = w.tok;
  /* not friends yet */
  await E(`Net.on.dm=(f=>m=>{(window.__dm=window.__dm||[]).push(m);f(m)})(Net.on.dm);0`); ok(await E(`dmSend('${wid}','hello stranger')`).catch(() => '') == 'You can only message friends.' && await E(`dmThread('${wid}').length`) == 0, 'somebody who is no friend: the page does not write to them'); await E(`chpShow('dm','${wid}');0`); ok(await E(`!$('chPB').querySelector('input,textarea,.chsend')&&$('chPB').textContent.includes('only message friends')`), 'nor is there a box to write in'); await E(`chpClose();0`);
  await E(`Net.send('dm',{op:'send',id:'${wid}',n:'forced1',box:{v:1,c:'x'}});Net.send('dm',{op:'keys',id:'${wid}'});0`); ok(await until(() => E(`(window.__dm||[]).filter(m=>m.err=='friend').length==2`)) && !w.got.some(m => m.t == 'dm' && m.op == 'msg'), 'and a changed page is refused by the server, for the message and for their key');
  w.send('fr', {op: 'add', fc: me.fc}); await until(() => E(`FR.rin.length`)); await E(`Net.send('fr',{op:'ok',id:'${wid}'});0`); ok(await until(() => E(`!!frById('${wid}')`)), 'friends now'); const last = () => E(`JSON.stringify(dmThread('${wid}').filter(l=>l.me).pop()||{})`).then(JSON.parse), txt = () => E(`$('chPB').textContent`), box = '#chPB input.chin';
  const write = async t => { await tap(box); await p.keyboard.type(t); await p.keyboard.press('Enter') };
  await E(`chpShow('dm','${wid}');0`); await write('are you coming'); let m = await w.wait('dm', m => m.op == 'msg'); ok(m && await read(m) == 'are you coming', 'a friend who is here gets it, and only they can read it'); w.send('dm', {op: 'got', ids: [m.mid]}); ok(await until(async () => (await last()).st == 'ok'), 'the page hears that they have it');
  /* away */
  w.ws.close(); await sleep(400); await write('for when you are back'); ok(await until(async () => (await last()).st == 'wait') && await until(async () => (await txt()).includes('waiting for them'), 6000), 'a friend who is away: it waits, and says so'); await shot('friend-waits'); w = await here(tok); let L = await w.pull(); ok(L.length == 1 && await read(L[0]) == 'for when you are back', 'they are back: there it is'); w.send('dm', {op: 'got', ids: [L[0].mid]}); ok(await until(async () => (await last()).st == 'ok' && !(await txt()).includes('waiting for them')), 'and it does not wait any more');
  /* the server is started anew while one waits (each update does): it keeps nothing, the page still knows */
  w.ws.close(); await sleep(400); await write('through a restart'); await until(async () => (await last()).st == 'wait'); srv.kill(); await until(() => E(`Net.kind!='online'`)); await write('and while it is gone'); ok(await until(async () => (await txt()).includes('waiting for the connection')), 'written with no server: it waits for the connection'); await sleep(2300); await serve(); await until(() => E(`Net.kind=='online'`), 20000); ok(await until(async () => (await last()).st == 'wait', 25000), 'the server is back: it goes by itself'); await sleep(6500);
  w = await here(tok); L = await w.pull(); const T = []; for (const m of L) T.push(await read(m)); ok(T.slice().sort().join('|') == 'and while it is gone|through a restart', `both reach them, once each (${T.join('|')})`);
  /* theirs, twice, and one while the page is not looking: the count is true */
  await E(`chpClose();0`); const seal = async (x, n) => { const keys = (w.send('dm', {op: 'keys', id: me.id}), await w.wait('dm', m => m.op == 'keys')).keys, k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12)), c = await subtle.encrypt({name: 'AES-GCM', iv, additionalData: enc('gw-dm|' + wid + '>' + me.id)}, await subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']), enc(JSON.stringify({x}))), wr = {}; for (const q of keys) { const wi = crypto.getRandomValues(new Uint8Array(12)); wr[q.d] = [b64(wi), b64(new Uint8Array(await subtle.encrypt({name: 'AES-GCM', iv: wi}, await wrap(q.k, q.d), k)))] } w.send('dm', {op: 'send', id: me.id, n, box: {v: 1, s: dev, k: pub, iv: b64(iv), c: b64(new Uint8Array(c)), w: wr}}); return w.wait('dm', m => m.op == 'send' && m.n == n) };
  await seal('good night', 'w1'); await seal('good night', 'w1'); await until(() => E(`dmUnreadN()`)); await sleep(600); ok(await E(`dmUnreadN()`) == 1 && await E(`dmThread('${wid}').filter(l=>l.x=='good night').length`) == 1, 'a message of theirs that comes twice counts once'); ok(await w.wait('dm', m => m.op == 'send' && m.live == 1 && m.n == 'w1'), 'and they hear that it is here'); await E(`chpShow('dm','${wid}');0`); ok(await E(`dmUnreadN()`) == 0, 'read: nothing new any more'); w.ws.close();
}
/* ---------- side by side, and odd moments ---------- */
if (PARTS.includes('mixed')) {
  console.log('--- mixed'); await boot({w: 390, h: 844, touch: true}); const J = s => E(`JSON.stringify(${s})`).then(JSON.parse), m = await lobby(), fid = m.me.id, box = '#chPB input.chin', abc = [...'abcdefghijkl'], me = await J(`({id:ME.id,fc:ME.fc})`);
  const befriend = async fc => { m.send('fr', {op: 'add', fc}); await until(() => E(`FR.rin.length`)); await E(`Net.send('fr',{op:'ok',id:'${fid}'});0`); await until(() => E(`!!frById('${fid}')`)) }; m.send('dm', {op: 'key', dev: 'devmara1', pub: 'B' + 'A'.repeat(86), acks: 1}); await befriend(me.fc);
  await tap('#chB'); await tap(box); gate.open = 0; cut(); await until(() => E(`Net.kind!='online'`)); for (const c of abc) { await p.keyboard.type('line ' + c); await p.keyboard.press('Enter') } gate.open = 1;
  await until(() => m.said().length >= 12, 40000); ok(m.said().join() == abc.map(c => 'line ' + c).join(), `twelve lines written without a connection all arrive, in order (${m.said().length})`); await tap('#chPX');
  /* a sideways iPhone moves the page up for its keyboard */
  await p.setViewportSize({width: 844, height: 390}); await tap('#chB'); await tap(box); await E(`window.__ot=120;__kbd(209);0`); await sleep(500); const x = await at('#chPX'); ok(x && x.t >= 119 && x.b < 301, `an iPhone that moves the page up: the panel's X is in what is seen (${x && Math.round(x.t)}, seen from 120)`); await sight('the same', box, '#chPB .chsend', '#chPB .chlog > :last-child'); await shot('mixed-moved-up'); await E(`document.activeElement.blur();window.__ot=0;__kbd(0);0`); await tap('#chPX'); await p.setViewportSize({width: 390, height: 844});
  /* half written to a friend as the night begins */
  await E(`dmPut('${fid}',{me:0,x:'psst',at:Date.now(),mid:'q1',n:'q1',st:'ok'});chpShow('dm','${fid}');0`); await tap(box); await p.keyboard.type('secret for you'); await night(); await sleep(500); m.got.length = 0;
  await tap('#chT'); await phUp(); await sleep(400); ok(await E(`PH.thread`) == fid && await val('#phI') == 'secret for you' && await E(`$('phH').textContent.includes('private')`), 'a night begins while you write to a friend: the phone comes out on that friend, with the words'); const c = await at('#phC'); ok(c.h < 60, `and its box is as high as they need (${Math.round(c.h)})`); await shot('mixed-friend');
  await tap('#phW', 14); ok(await E(`PH.thread`) == null && await val('#phI') === '', 'over to the game: its box is empty'); await tap('#phW', 14); ok(await E(`PH.thread`) == fid && await val('#phI') == 'secret for you', 'and back to the friend: the words are there');
  await E(`PH.st='up';IN.ut=performance.now()+9;0`); await phDown(); await E(`IN.ut=0;0`); await tap('#chT'); await phUp(); ok(await E(`PH.thread`) == fid && await val('#phI') == 'secret for you', 'a swing puts it away: it comes out on the friend again'); if (await E(`PH.st!='type'`)) await tap('#phK2', 26); await tap('#phK2', 26); await sleep(1200); ok(!m.said().length && await E(`dmThread('${fid}').some(l=>l.me&&l.x=='secret for you')`), 'sent to the friend, and to nobody else');
  await E(`PH.st='up';0`); await tap('#phK1', 26); await tap('#phK1', 26); await phDown();
  /* full screen: the keyboard is put away with Back, and the box keeps the focus */
  await E(`Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>document.body});0`); await tap('#chT'); if (await E(`PH.st!='type'`)) await tap('#phK2', 26); await phUp(); await E(`__kbd(336);0`); await sleep(1300); const a = await at('#phC'); await E(`__kbd(0);0`); await sleep(2000); const b = await at('#phC'); ok(a.b < 508 && b.b > 844 * .6, `a keyboard put away with Back: the phone goes down again (${Math.round(a.b)}, then ${Math.round(b.b)})`); await tap('#phK1', 26); await phDown(); await E(`delete document.fullscreenElement;0`);
  /* dead */
  gate.open = 0; cut(); await until(() => E(`Net.kind!='online'`)); await E(`chatSend('too late');G.me.state='dead';G.me.life=0;0`); gate.open = 1; await until(() => E(`!!chatGame()`), 20000); await sleep(1500); await E(`chatRetry();phOpen('type');chpShow('game');0`); await sleep(700); ok(!m.said().includes('too late') && await E(`PH.st=='down'&&!$('chPB').querySelector('input,.chsend')&&!!chatSend('x')`), 'dead: nothing on its way goes any more, and there is nothing to write with'); m.ws.close();
  /* somebody else signs in on this device while a private message waits for the connection */
  await boot({w: 390, h: 844, touch: true}); const w = await player('Wren'), o = await player('Other'), id = w.me.id, fr = async () => { w.send('fr', {op: 'add', fc: await E(`ME.fc`)}); await until(() => E(`FR.rin.length`)); await E(`Net.send('fr',{op:'ok',id:'${id}'});0`); return until(() => E(`!!frById('${id}')`)) };
  w.send('dm', {op: 'key', dev: 'devwren2', pub: 'B' + 'A'.repeat(86), acks: 1}); await fr(); gate.open = 0; cut(); await until(() => E(`Net.kind!='online'`)); await E(`ACCT.ready=true;dmSend('${id}','from the first one');0`); await E(`acctSet('tok','${o.tok}');acctSet('id',null);acctSet('fc',null);window.__s=[];Net.send=(f=>function(t,d){if(t=='dm'&&d.op=='keys')__s.push(ME.id);return f.call(this,t,d)})(Net.send);0`); gate.open = 1;
  await until(() => E(`Net.kind=='online'&&ME.id=='${o.me.id}'&&!!DM.up`), 20000); ok(await fr(), 'another account on this device, a friend of the same person'); await sleep(2500); ok(!(await J(`window.__s`)).length && await E(`dmThread('${id}').some(l=>l.x=='from the first one'&&l.st=='send')`), 'what the first one wrote does not go under the second one\'s name'); w.ws.close(); o.ws.close();
}
const errs = g ? g.errs.filter(x => !/WebSocket|ERR_|Failed to load/.test(x)) : []; if (errs.length) { bad++; console.log('FAIL errors on the page:\n' + errs.slice(0, 4).join('\n')) }
if (g) await g.close(); srv.kill(); door.close();
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
