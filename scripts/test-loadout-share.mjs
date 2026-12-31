// Loadouts from friends (docs/work/loadout-share.md) with the real server: made by hand over the wire (not a friend, rubbish,
// too many, too often, blocked, unfriended), and with pages: friend online, offline then online, no thanks, four already, names, focus.
// The woods are not drawn (lib-nav). Under a minute a size.
// Usage: node scripts/test-loadout-share.mjs [size=wire|desk|side|up|small|game] [shots=dir]     (needs: node scripts/build.mjs; cd server && npm install)
import {mkdirSync, mkdtempSync, writeFileSync, readFileSync, readdirSync, symlinkSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path'; import {tmpdir} from 'node:os'; import {spawn} from 'node:child_process'; import {createHash} from 'node:crypto'; import {createRequire} from 'node:module';
import {navBoot, PAD} from './lib-nav.mjs';
const root = resolve(new URL('..', import.meta.url).pathname), arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1), shots = arg('shots'), only = arg('size');
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (!c && x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++ }, sleep = ms => new Promise(r => setTimeout(r, ms));
if (shots) mkdirSync(shots, {recursive: true});
const tmp = [], dir = () => { const d = mkdtempSync(join(tmpdir(), 'gw-ls-')); tmp.push(d); return d };
const game = dir(); for (const f of readdirSync(root)) if (f != 'index.html' && f != '.git') symlinkSync(join(root, f), join(game, f));
writeFileSync(join(game, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('await buildAssets(tick)', 'await 0'));
/* people: ada has friends bea, cal and eve (and eleven more to look through); dan is nobody's friend */
const seed = () => {
  const byId = {}, now = Date.now(), add = (id, name) => byId[id] = {id, name, fc: (id + 'QQQQQQ').slice(0, 6).toUpperCase(), toks: {[createHash('sha256').update('tok-' + id).digest('hex')]: now}, made: now, seen: now, fr: {}, age: {v: id == 'ukid' ? 'm' : 'a'}, ap: {top: 2, hat: 1}};
  for (const [i, n] of [['uada', 'Ada'], ['ubea', 'Bea'], ['ucal', 'Cal'], ['udan', 'Dan'], ['ueve', 'Eve'], ['ukid', 'Kim']]) add(i, n);   // (Kim is under 18)
  const X = ['Mossy Wren', 'Bartholomew W', 'Ines', 'Callum', 'Ruth', 'Dale', 'Noor', 'Silas', 'June', 'Hale', 'Petra'].map((n, i) => add('ux' + i, n).id);
  for (const i of ['ubea', 'ucal', 'ueve', 'ukid', ...X]) byId.uada.fr[i] = byId[i].fr.uada = now; return JSON.stringify({byId});
};
const serve = async () => {
  const DATA_DIR = dir(), port = 30000 + Math.floor(Math.random() * 20000); writeFileSync(join(DATA_DIR, 'accounts.json'), seed());
  const p = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: game, DATA_DIR}, stdio: ['ignore', 'pipe', 'pipe']});
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d); for (let i = 0; i < 100 && !log.includes('server on'); i++) await sleep(100); return {p, port, DATA_DIR};
};
const wire = async (port, who) => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = []; await new Promise(r => ws.on('open', r)); ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {ws, got, say: o => ws.send(JSON.stringify({t: 'fr', from: who, ...o})), wait: async (op, f = () => true, ms = 2500) => { for (const t = Date.now(); Date.now() - t < ms;) { const i = got.findIndex(m => (m.t == 'fr' || m.t == 'acct') && m.op == op && f(m)); if (i >= 0) return got.splice(i, 1)[0]; await sleep(15) } return null }};
  c.give = async (ids, o = {}) => { c.say({op: 'logive', ids, nm: 'Winter kit', ic: 'snow', ap: {top: 3, ol: 5, st: 4}, ...o}); return c.wait('logive') };
  ws.send(JSON.stringify({t: 'acct', from: who, op: 'hello', tok: 'tok-' + who})); if (!await c.wait('hello', m => m.ok)) ok(false, who + ' is signed in', got); return c;
};
const servers = [], browsers = [];
try {
if (!only || only == 'wire') {
  console.log('--- by hand, over the wire'); const s = await serve(); servers.push(s.p); let r;
  const ada = await wire(s.port, 'uada'), bea = await wire(s.port, 'ubea'), dan = await wire(s.port, 'udan');
  r = await dan.give(['uada']); ok(r && !r.ok && /friends/.test(r.err), 'not a friend: refused by the server', r); r = await dan.give(['uada', '__proto__']); ok(r && !r.ok, 'nor with nonsense for a name', r); ok(!await ada.wait('lo', () => true, 250), 'and nothing arrives');
  r = await ada.give(['ubea', 'udan']); ok(r && !r.ok && !await bea.wait('lo', () => true, 250), 'a stranger among friends: nobody gets it', r);
  r = await ada.give(['ubea']); let l = await bea.wait('lo'); ok(r.ok && l.L.length == 1 && l.L[0].nm == 'Winter kit' && l.L[0].n == 'Ada' && JSON.stringify(l.L[0].ap) == '{"top":3,"ol":5,"st":4}', 'a friend gets it at once', [r, l]);
  r = await ada.give(['ubea']); ok(r.ok && !await bea.wait('lo', () => true, 250), 'the same once more does not make two');
  for (const [n, ap] of [['text', 'hello'], ['a list', [1]], ['nothing', null], ['far too much', Object.fromEntries(Array.from({length: 61}, (_, i) => ['k' + i, 1]))]]) { r = await ada.give(['ucal'], {ap}); ok(r && !r.ok, 'refused: ' + n, r) }
  r = await ada.give(['ucal'], {nm: 'Fucking <b>kit</b> is far too long a name for anything', ic: '<svg>', ap: {top: 2, h: 1, b: .5, hair: 3, sk: 2, sp: 5, st: 1.5, ol: -1, hat: 400, x: 'hello there', constructor: 3, sc: 1}});
  const cal = await wire(s.port, 'ucal'); cal.say({op: 'list'}); l = await cal.wait('lo'); ok(l && JSON.stringify(l.L[0].ap) == '{"top":2,"sc":1}' && !/fuck|</i.test(l.L[0].nm) && l.L[0].nm.length <= 24 && l.L[0].ic == '', 'offline, then here: it waits, with no body, no words and a clean name', l);
  r = await ada.give(['ucal'], {nm: 'call 555 123 4567'}); l = await cal.wait('lo'); ok(r.ok && l.L[1].nm == '', 'a name is no way to pass on a phone number', l && l.L);
  await ada.give(['ucal'], {ap: {top: 5}}); r = await ada.give(['ucal'], {ap: {top: 6}}); ok(!r.ok && /not looked/.test(r.err), 'three waiting from one friend are enough', r); await cal.wait('lo', m => m.L.length == 3);
  cal.say({op: 'lodone', g: l.L[0].g}); l = await cal.wait('lo', m => m.L.length == 2); ok(l && !await ada.wait('lo', () => true, 200), 'answered: it goes, and nobody is told', l);
  r = await ada.give(Array.from({length: 11}, (_, i) => 'ux' + i)); ok(!r.ok && /10/.test(r.err), 'ten friends at a time', r);
  for (let i = 0, n = 0; i < 9; i++) { r = await ada.give(['ubea'], {ap: {top: i}}); const m = await bea.wait('lo', () => true, 200); if (m) for (const x of m.L) bea.say({op: 'lodone', g: x.g}); await sleep(30); if (i == 8) ok(!r.ok && /Try again/.test(r.err), 'nobody gets one after the other all day', r) }
  await ada.give(['ueve']); const eve = await wire(s.port, 'ueve'); eve.say({op: 'list'}); ok((await eve.wait('lo')).L.length == 1, 'eve has one waiting'); ada.say({op: 'rm', id: 'ueve'}); l = await eve.wait('lo'); ok(l && !l.L.length, 'no friends any more: it is taken away', l); r = await ada.give(['ueve']); ok(!r.ok, 'and no new one', r);
  cal.got.length = 0; cal.say({op: 'blk', id: 'uada', v: 1}); l = await cal.wait('lo'); ok(l && !l.L.length, 'blocked: gone too', l); r = await ada.give(['ucal']); ok(!r.ok && /friends/.test(r.err), 'and who is blocked cannot send', r);
  /* a loadout's name is no way round 'no chat under 18' (owner msg 183), in either direction; a picture that is not a word is none */
  await ada.give(['ukid'], {nm: 'meet me at the park'}); const kid = await wire(s.port, 'ukid'); kid.say({op: 'list'}); l = await kid.wait('lo'); ok(l && l.L[0].nm === '' && l.L[0].n == 'Ada' && l.L[0].ap.top == 3, 'to somebody under 18: the loadout, without its name', l);
  await kid.give(['uada'], {nm: 'words from me'}); l = await ada.wait('lo'); ok(l && l.L[0].nm === '', 'and from somebody under 18', l);
  ada.got.length = 0; ada.ws.send('{"t":"fr","from":"uada","op":"logive","ids":["ux0"],"nm":"x","ap":{"top":1},"ic":' + '['.repeat(9000) + '"snow"' + ']'.repeat(9000) + '}'); r = await ada.wait('logive'); r = await ada.give(['ux1'], {ic: ['snow']});
  const no = await new Promise(async q => { const ws = new WebSocket(`ws://127.0.0.1:${s.port}/ws`); ws.on('open', () => ws.send(JSON.stringify({t: 'fr', from: 'zz', op: 'logive', ids: ['uada'], ap: {}}))); ws.on('message', d => { const m = JSON.parse(d); if (m.op == 'logive') q(m) }) }); ok(!!no.err, 'without an account: nothing', no);
  await sleep(800); const kept = JSON.parse(readFileSync(join(s.DATA_DIR, 'accounts.json'), 'utf8')).byId; ok(!kept.ucal.lo && !kept.ueve.lo, 'nothing of it stays on the disk'); ok(kept.ux0.lo[0].ic === '' && kept.ux1.lo[0].ic === '', 'a poisoned picture is not kept', [kept.ux0.lo, kept.ux1.lo]); s.p.kill();
}
const SZ = {desk: [1440, 810, false], side: [844, 390, true], up: [390, 844, true], small: [360, 740, true]};
const los = (n = 2) => [['l1', 'Everyday', 'moon', {st: 1}], ['l2', 'Winter kit', 'snow', {st: 4, ol: 5, sc: 1, top: 3, hat: 2, gl: 2, so: 2}], ['l3', 'The big hunter', 'mark', {st: 3}], ['l4', 'Ghosts', 'star', {ol: 2}]].slice(0, n).map(([id, name, ic, ap]) => ({id, name, ic, ap}));
await Promise.all(Object.keys(SZ).filter(z => !only || only == z).map(async size => {
  const say = (c, w, x) => ok(c, size + ': ' + w, x), s = await serve(); servers.push(s.p); const [w, h, touch] = SZ[size]; let browser = null;
  const boot = async (id, name, n, more) => { const g = await navBoot({w, h, touch, url: `http://127.0.0.1:${s.port}/`, browser, store: {name, tok: 'tok-' + id, id, at: Date.now(), loadouts: los(n), loadout: 'l1', person: {h: 1, sk: 3, hair: 4}, ...more}}); if (!browser) browsers.push(browser = g.b); await g.p.waitForFunction(() => __E(`ACCT.ready&&FR.got`)); return g };
  const J = async (g, x) => JSON.parse(await g.E(`JSON.stringify((()=>{${x}})())`)), until = async (g, x, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await g.E(x)) return true; await sleep(80) } return false };
  const press = async (g, q) => { try { await (touch ? g.p.tap(q, {timeout: 6000}) : g.p.click(q, {timeout: 6000})) } catch (e) { say(false, 'could not press ' + q, String(e).slice(0, 300)) } }, shot = async (g, n) => { if (shots) { await sleep(350); await g.p.screenshot({path: join(shots, size + '-' + n + '.png')}) } };
  const fit = async (g, sel, n) => { const bad = await J(g, `const R=[],T=TOUCH?38:34;for(const e of document.querySelectorAll('${sel} button, ${sel} small, ${sel} span, ${sel} b, ${sel} p, ${sel} li, ${sel} h2')){const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;
    if(e.scrollWidth>e.clientWidth+1&&!e.children.length&&getComputedStyle(e).display!='inline'&&!e.matches('.loWhenV'))R.push('cut off: '+e.textContent);if(r.left<-1||r.right>innerWidth+1)R.push('off the side: '+e.textContent);if(e.tagName=='BUTTON'&&r.height<T)R.push('small '+Math.round(r.height)+': '+e.textContent)}const d=document.querySelector('.dlg'),q=d.getBoundingClientRect();if(q.height&&(q.top<0||q.bottom>innerHeight+1||d.scrollHeight>d.clientHeight+1))R.push('pop-up '+[q.top,q.bottom,d.scrollHeight,d.clientHeight]);return R`); say(!bad.length, 'everything fits: ' + n, bad) };
  const ada = await boot('uada', 'Ada', 2), bea = await boot('ubea', 'Bea', 2);
  await ada.E(`openCust('top');loPopOpen();0`); await shot(ada, '1-window'); await fit(ada, '#loPop', 'the window');
  await press(ada, '#loShare-l2'); say(await ada.E(`$('dlgT').textContent+$('dlgR').querySelector('.big').disabled`) == 'Share Winter kittrue', 'Share asks who, and waits for somebody'); await shot(ada, '2-share'); await fit(ada, '#dlg', 'who');
  await ada.p.fill('.gfts input', 'be'); say((await J(ada, `return [...document.querySelectorAll('.gftr:not([hidden])')].map(e=>e.textContent)`)).join() == 'Bea', 'a friend is found by name'); await ada.p.fill('.gfts input', '');
  if (size == 'desk') { await ada.E(`document.querySelector('.gftr[data-id=ubea]').focus();0`); await ada.p.keyboard.press('Space'); await ada.pad(PAD.Down); await ada.pad(PAD.A); say(await ada.E(`document.querySelectorAll('.gftr[aria-pressed=true]').length`) == 2, 'keys and the controller choose too'); await ada.pad(PAD.A) }
  else await press(ada, '.gftr[data-id=ubea]');
  await shot(ada, '3-chosen'); await press(ada, '#dlgR .big'); say(await until(ada, `$('toast').textContent=='Shared with Bea.'`), 'it says who has it', await ada.E(`$('toast').textContent`));
  say(await until(bea, `NC.list.length&&/Winter kit from Ada/.test($('nc').textContent)`), 'a friend who is here gets a quiet card'); await shot(bea, '4-card');
  await press(bea, '#nc .go'); await sleep(200); say(await bea.E(`$('dlgT').textContent`) == 'Winter kit' && (await J(bea, `return [...document.querySelectorAll('.gftth li')].map(e=>e.textContent)`)).includes('Wool coat'), 'Look: me in it, and what it is', await J(bea, `return $('dlg').textContent`)); await shot(bea, '5-look'); await fit(bea, '#dlg', 'Look');
  await bea.E(`dlgCancel();openCust('top');0`); await shot(bea, '6-button'); say(await bea.E(`$('loBtn').querySelector('.badge').textContent`) == '1', 'the loadouts button says that one waits'); await bea.E(`loPopOpen();0`); await shot(bea, '7-waiting'); await fit(bea, '#loPop', 'what waits');
  await press(bea, '.gftb [data-k=keep]'); await sleep(200);
  let q = await J(bea, `return {L:JSON.parse(localStorage.gw_loadouts),p:JSON.parse(localStorage.gw_person),cur:ME.cur,w:GFT.L.length,d:lookDirty(),t:$('toast').textContent}`);
  say(q.L.length == 3 && q.L[2].name == 'Winter kit 2' && q.L[2].ap.ol == 5 && q.L[2].ap.sk === undefined && q.p.hair == 4 && q.cur == 'l1' && !q.w && !q.d, 'Keep: a copy of my own, my person and what I wear as they were', q); await shot(bea, '8-kept');
  /* one that comes while a name is being typed */
  await bea.E(`$('loEdit-l1').click();0`); await bea.p.fill('#loPop .loCard.editing .loNameIn', 'Half a na'); await ada.E(`gftAsk('l1');document.querySelector('.gftr[data-id=ubea]').click();document.querySelector('#dlgR .big').click();0`); await until(bea, `GFT.L.length==1`); await sleep(100);
  q = await J(bea, `const i=document.querySelector('.loCard.editing .loNameIn');return [i&&i.value,!!document.querySelector('.gftc')]`); say(q[0] == 'Half a na' && !q[1], 'a name being typed is left alone when one comes', q); await bea.E(`$('loEdit-l1').click();0`); say(await bea.E(`!!document.querySelector('.gftc')`), 'and then it is there'); await bea.E(`gftNo(GFT.L[0].g);0`); await sleep(1200);
  /* the draft I am working on is asked about first; no thanks; full */
  await ada.E(`gftAsk('l1');document.querySelector('.gftr[data-id=ubea]').click();document.querySelector('#dlgR .big').click();0`); await until(bea, `GFT.L.length==1`); await bea.p.waitForTimeout(100); await press(bea, '.gftb button:last-child'); say(await bea.E(`GFT.L.length+'/'+ME.loadouts.length`) == '0/3', 'No thanks: gone, nothing added');
  if (touch) say(true, 'focus: a finger needs none'); else say(await bea.E(`$('loPop').contains(document.activeElement)`), 'and the keys are still in the window');
  await sleep(200); await ada.E(`gftAsk('l2');for(const i of ['ueve','ucal'])document.querySelector('.gftr[data-id='+i+']').click();document.querySelector('#dlgR .big').click();0`); say(await until(ada, `$('toast').textContent=='Shared with 2 friends.'`), 'to two at a time, both away');
  const eve = await boot('ueve', 'Eve', 4); say(await until(eve, `/Winter kit from Ada/.test($('nc').textContent)`), 'away, then here: it is there');
  await eve.E(`ME.cur=ME.savedCur='l4';ME.loadouts[0].on=['sea1'];lookSave();openCust('top');loPopOpen();0`); q = await J(eve, `const r=document.querySelector('.gftc').getBoundingClientRect(),l=$('loList').getBoundingClientRect();return [r.top>=l.top-1,r.bottom<=l.bottom+1]`); say(q[0] && q[1], 'what a friend sent is in sight, however many I have', q); await shot(eve, '8b-in-sight');
  await eve.E(`loadoutUse('l1');lookSave();loPopBuild();0`); await eve.E(`ME.ap.top=(ME.ap.top+1)%5;updateSaveBtn();0`); await press(eve, '.gftb [data-k=keep]'); say(await eve.E(`$('dlgT').textContent`) == 'Unsaved changes', 'what I was changing is not lost: asked first'); await press(eve, '#dlgR .big'); await sleep(200);
  say(await eve.E(`$('dlgT').textContent+ME.loadouts.length`) == 'Which one goes?4', 'four already: I choose', await eve.E(`$('dlg').hidden+$('dlgT').textContent`)); await shot(eve, '9-full'); await fit(eve, '#dlg', 'which one goes');
  await press(eve, '#dlgR .txt'); say(await eve.E(`GFT.L.length+'/'+ME.loadouts.map(l=>l.name).join()`) == '1/Everyday,Winter kit,The big hunter,Ghosts', 'Cancel: nothing happened, it still waits'); await press(eve, '.gftb [data-k=keep]'); await sleep(150); await press(eve, '.actl button:first-child'); await sleep(150);
  q = await J(eve, `return {n:ME.loadouts.map(l=>l.name).join(),cur:(ME.loadouts.find(l=>l.id==ME.cur)||{}).name,ol:ME.ap.ol,w:GFT.L.length,s:JSON.parse(localStorage.gw_loadouts).length}`); say(!await eve.E(`ME.loadouts.some(l=>l.on)`), 'when the old one came on by itself went with it'); say(q.n == 'Winter kit 2,Winter kit,The big hunter,Ghosts' && q.cur == 'Winter kit 2' && q.ol == 5 && !q.w && q.s == 4, 'the one I chose, which I wore, is this one now', q);
  await eve.p.reload(); await eve.p.waitForFunction(() => window.__E); await eve.p.evaluate(() => window.__ready); say(await until(eve, `ACCT.ready&&FR.got`) && await eve.E(`GFT.L.length+ME.loadouts[0].name`) == '0Winter kit 2', 'loaded again: kept, and not offered again');
  await ada.E(`gftAsk('l2');document.querySelector('.gftr[data-id=ukid]').click();document.querySelector('#dlgR .big').click();0`); const kid = await boot('ukid', 'Kim', 1, {age: {v: 'm'}});
  say(await until(kid, `/Loadout from Ada/.test($('nc').textContent)`) && !/Winter/.test(await kid.E(`$('nc').textContent`)), 'under 18: a card without the sender\'s words', await kid.E(`$('nc').textContent`)); await shot(kid, '10-kid'); await kid.E(`openCust('top');loPopOpen();0`); await press(kid, '.gftb [data-k=keep]'); await sleep(150);
  q = await J(kid, `return ME.loadouts.map(l=>l.name)`); say(q.join() == 'Everyday,Loadout from Ada', 'and kept it is named after the friend', q); await shot(kid, '11-kid-kept');
  for (const g of [ada, bea, eve, kid]) say(!g.errs.filter(e => !/WebSocket|ERR_|favicon/.test(e)).length, 'no page errors', g.errs.slice(0, 3));
  s.p.kill();
}));
if (!only || only == 'game') {
  console.log('--- in a game: a kept loadout, worn; and one that comes during the night'); const s = await serve(); servers.push(s.p); let b = null, r, q;
  const until = async (g, x, ms = 30000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await g.E(x)) return true; await sleep(100) } return false }, J = async (g, x) => JSON.parse(await g.E(`JSON.stringify((()=>{${x}})())`));
  const boot = async (id, name, w, h, touch) => { const g = await navBoot({w, h, touch, url: `http://127.0.0.1:${s.port}/`, browser: b, store: {name, tok: 'tok-' + id, id, at: Date.now(), loadouts: los(1), loadout: 'l1', person: {h: 1, sk: 3, hair: 4}}}); if (!b) browsers.push(b = g.b); await until(g, `ACCT.ready&&FR.got&&Net.kind=='online'`);
    await g.E(`S.tut=1;window.__toasts=[];{const t0=toast;toast=(t,s)=>{__toasts.push(String(t));return t0(t,s)}};(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);T0+=.05;logic(.05);specHud()}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})();0`); return g };
  const ada = await boot('uada', 'Ada', 900, 560, false), bea = await boot('ubea', 'Bea', 390, 844, true), cal = await wire(s.port, 'ucal');
  /* whatever somebody picked arrives whole: for my own person, by my own page's rules */
  q = await J(ada, `const B=[];for(let i=0;i<400;i++){const a=cleanAp({...randAp(),hp:1+i%2,pg:i>>1&1}),x=splitAp(outAp(a)).l,me=splitAp(ME.saved).p,got=JSON.stringify(outAp(joinAp(me,gftAp(JSON.parse(JSON.stringify(x))))));if(got!=JSON.stringify(outAp(joinAp(me,x))))B.push([x,got])}return B.slice(0,2)`); ok(!q.length, 'four hundred loadouts: each arrives as it was, the gun too', q);
  q = await J(ada, `const g=gftIn({g:'x',id:'<b>',n:'<img src=x onerror=1>',nm:{a:1},ic:'nope',ap:JSON.parse('{"__proto__":{"q":1},"constructor":5,"top":"<b>","hat":9999,"ol":-4,"sk":7,"st":{"a":1}}')});return [g.name,g.by,g.ap,g.ap.sk===undefined,/[<>]/.test(JSON.stringify([g.name,g.by,g.ap]))]`); ok(q[3] && !q[4] && Object.values(q[2]).every(Number.isFinite), 'rubbish from a server becomes a legal loadout', q);
  /* Bea keeps a loadout with a shotgun rather than what is in the hands, and wears it; the game has no guns */
  await ada.E(`gftAsk('l1');0`); await ada.E(`dlgCancel();ME.loadouts.push({id:'l2',name:'Winter kit',ic:'snow',ap:splitAp(cleanAp({...ME.ap,ol:5,st:4,hp:2,pg:1,sc:1})).l,on:['sea0','classic']});lookSave();gftAsk('l2');document.querySelector('.gftr[data-id=ubea]').click();document.querySelector('#dlgR .big').click();0`);
  await until(bea, `GFT.L.length==1`); await bea.E(`gftKeep(GFT.L[0].g);0`); q = await J(bea, `return JSON.parse(localStorage.gw_loadouts)[1]`); ok(q.name == 'Winter kit' && q.ap.hp == 2 && q.ap.pg == 1 && !('on' in q), 'kept whole, and when it comes on by itself did not come along', q);
  await bea.E(`loadoutUse('l2');0`); await ada.E(`SET.mode='night';SET.fill=false;SET.mon=1;SET.who='ai';SET.opt={...SET.opt,kit:1};saveSet();hostGame(0,false,'');0`); await until(ada, `/^[A-Z0-9]{4}$/.test(LB.code)`); await ada.E(`SET.mode='night';SET.fill=false;SET.who='ai';SET.opt.kit=1;LB.locked=1;pushLobby();lobbyUI();0`);
  await bea.E(`joinCode('${await ada.E('LB.code')}');0`); r = await until(ada, `(LB.players.find(p=>p.name=='Bea')||{}).load=='Winter kit'`); ok(r, 'in the lobby the others see who wears it', await J(ada, `return LB.players.map(p=>[p.name,p.load])`));
  await ada.E(`LB.stage=0;startNight();0`); for (const g of [ada, bea]) ok(await until(g, `G.phase=='play'&&G.ents.length>=2`, 60000), 'the night is on');
  const look = g => J(g, `const e=G.ents.find(e=>e.name=='Bea'&&!e.mon);return [e.ap.ol,e.ap.sc,e.ap.st]`); q = [await look(ada), await look(bea)]; ok(q[0].join() == '5,1,4' && q[1].join() == '5,1,4', 'both see it on her, without the gun this game does not allow', q);
  /* one that comes now */
  await ada.E(`G.ents.forEach(e=>{if(e.mon){e.ai=null;e.pos=[e.pos[0]+300,e.pos[1],e.pos[2]]}});0`); await sleep(500); await bea.E(`__toasts.length=0;0`);
  await cal.give(['uada'], {nm: 'Night kit'}); await until(ada, `GFT.L.length==1`); await sleep(400); q = await J(ada, `return [G.phase,!paused,NC.list.map(n=>n.id),NC.later.map(n=>n.id),__toasts,DLG.on]`); ok(q[0] == 'play' && q[1] && !q[2].includes('gft') && q[3].includes('gft') && !q[4].some(t => /kit|Cal/.test(t)) && !q[5], 'during a night nothing comes up', q);
  q = await ada.E(`JSON.stringify(G.me.ap)`); await ada.E(`togglePause(true);0`); ok(await until(ada, `/Night kit from Cal/.test($('nc').textContent)`), 'on the pause screen it is there'); await ada.p.click('#nc .k-gft .go'); await sleep(200); if (shots) await ada.p.screenshot({path: join(shots, 'game-pause-look.png')});
  ok(await ada.E(`$('dlgT').textContent`) == 'Night kit', 'Look works there too'); await ada.p.click('#dlgR .big'); await sleep(200); ok(await ada.E(`ME.loadouts.length+'/'+paused+'/'+!!DLG.on+'/'+G.phase`) == '3/true/false/play' && await ada.E(`JSON.stringify(G.me.ap)`) == q, 'and Keep, with nothing changed in the night', await J(ada, `return [ME.loadouts.length,paused,DLG.on,G.phase,G.me.ap]`));
  await ada.E(`togglePause(false);0`); await cal.give(['uada'], {nm: 'Night kit', ap: {top: 1}}); await until(ada, `GFT.L.length==1`);
  await ada.E(`toMenu();0`); ok(await until(ada, `G.phase=='menu'&&/Night kit from Cal/.test($('nc').textContent)`), 'back in the menus it is there', await J(ada, `return [G.phase,NC.later,$('nc').textContent]`));
  for (const g of [ada, bea]) ok(!g.errs.filter(e => !/WebSocket|ERR_|favicon/.test(e)).length, 'no page errors', g.errs.slice(0, 3)); s.p.kill();
}
} catch (e) { ok(false, e.stack.split('\n').slice(0, 5).join(' ')) }
for (const b of browsers) await b.close(); for (const p of servers) p.kill(); for (const d of tmp) rmSync(d, {recursive: true, force: true});
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
