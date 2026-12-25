// Young players, the page's half (owner msgs 182-183), in a real browser against server/server.js:
//   - the first question on a phone (upright and sideways) and on a computer: nothing gets past it but an answer;
//   - under 18: locked after a reload, no word about chat, voice or messages on any screen, nothing others write arrives,
//     rude words always hidden, less blood; a cleared entry in the browser does not open it;
//   - a parent's code: typed twice, a wrong one is refused and slowed down, the right one opens everything again, also
//     without a connection;
//   - resetting: everything on the device goes, the account too, and the question comes back.
// Pictures go to .shots-young/ - look at them.
// Usage: node scripts/build.mjs && node scripts/test-young-page.mjs [only]    only: ask, child, parent, reset, off (else all)
import {createRequire} from 'node:module';
import {mkdtempSync, mkdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const {chromium} = createRequire(import.meta.url)('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), only = process.argv[2] || '';
const shots = join(root, '.shots-young'); mkdirSync(shots, {recursive: true});
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const port = 20000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-youngp-'));
let srv, srvLog = '';
async function serve() {
  srvLog = ''; srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
  srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
  for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
}
await serve();
const disk = () => JSON.parse(readFileSync(join(DATA, 'accounts.json'), 'utf8')).byId;
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--in-process-gpu']});
const errs = [];
async function player(name, vp, mobile) {
  const ctx = await b.newContext({viewport: vp, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: 1});
  const p = await ctx.newPage(), P = {p, ctx, name};
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message + '\n' + String(e.stack).slice(0, 300)));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { if (!localStorage.getItem('gw_q')) localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  P.E = s => p.evaluate(s => window.__E(s), s);
  P.ready = async () => { await p.waitForFunction(() => window.__E, null, {timeout: 170000}); await p.evaluate(() => window.__ready) };
  P.until = async (expr, what, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await P.E(expr)) return true } catch (e) {} await sleep(150) } ok(false, name + ': ' + what + ' (timed out)'); return false };
  P.online = () => P.until(`Net.kind=='online'&&ACCT.ready`, 'online and signed in');
  P.shot = async n => { await sleep(500); await p.screenshot({path: join(shots, n + '.png'), timeout: 170000}); console.log('     picture', n) };
  P.go = async () => { await p.goto(`http://127.0.0.1:${port}/`, {timeout: 170000, waitUntil: 'domcontentloaded'}); await P.ready() };
  P.reload = async () => { await p.reload({timeout: 170000, waitUntil: 'domcontentloaded'}); await P.ready() };
  P.click = t => p.evaluate(t => { const L = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim() == t); if (!L.length) throw Error('no button ' + t); L.pop().click() }, t);
  /* every word that can be seen or is read out, on the page as it is now */
  P.words = () => p.evaluate(() => { const o = []; const w = document.createTreeWalker(document.body, 5); while (w.nextNode()) { const n = w.currentNode; if (n.nodeType == 3) { const e = n.parentElement; if (n.data.trim() && !/SCRIPT|STYLE/.test(e.tagName) && e.checkVisibility({checkVisibilityCSS: true})) o.push(n.data.trim()) } else if (n.checkVisibility && n.checkVisibility({checkVisibilityCSS: true})) for (const a of ['aria-label', 'title', 'placeholder', 'data-hint']) if (n.getAttribute(a)) o.push(n.getAttribute(a)) } return o });
  await P.go(); return P;
}
/* a card that fits its screen, with buttons big enough for a thumb */
const fits = P => P.p.evaluate(() => { const c = document.querySelector('#warn .card').getBoundingClientRect(); const B = [...document.querySelectorAll('#warn button')].map(b => b.getBoundingClientRect()); return c.top >= -1 && c.left >= -1 && c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1 && B.every(r => r.height >= 40 && r.right <= innerWidth) });
const CHATTY = /\b(chat|voices?|voice chat|messages?|talk|microphone|mic|18(?! jobs)|minor|adult)\b/i;
let A, K;
try {
  if (!only || only == 'ask') {
    K = await player('phone', {width: 390, height: 844}, true);
    ok(await K.p.isVisible('#warn') && await K.p.isHidden('#menu'), 'a new player gets the question first');
    const w = (await K.words()).join(' | '); console.log('     ' + w);
    ok(/Are you 18 or older\?/.test(w) && !/blood|gore|chat|birth|name/i.test(w), 'it asks only that: nothing about blood, chat, a birthday or a name');
    ok(await fits(K), 'it fits an upright phone'); await K.shot('1-phone-ask');
    await K.p.keyboard.press('Escape'); await K.p.goBack({timeout: 20000, waitUntil: 'commit'}).catch(() => {}); await sleep(1500);
    /* (back is the empty page this one was opened from) */
    if (!K.p.url().includes(String(port)) || !await K.p.evaluate(() => !!window.__E).catch(() => false)) await K.go();
    ok(await K.E(`!$('warn').hidden&&$('menu').hidden&&AGE.v==''`), 'Esc and Back do not get past it');
    await K.click('I am under 18'); ok(/cannot be changed later/.test((await K.words()).join(' ')), 'under 18 is asked once more, short and plain'); ok(await fits(K), 'which fits too'); await K.shot('2-phone-sure');
    ok(await K.E(`AGE.v==''`), 'nothing is decided until then');
    await K.click('Go back'); await K.click('I am a parent setting this up for my child'); ok(await fits(K), 'the parent\'s part fits'); await K.shot('3-phone-parent');
    await K.p.setViewportSize({width: 780, height: 360}); await sleep(300); ok(await fits(K), 'sideways too'); await K.shot('4-side-parent');
    await K.click('Go back'); await sleep(200); ok(await fits(K), 'and the question sideways'); await K.shot('5-side-ask');
    await K.p.setViewportSize({width: 1280, height: 720}); await sleep(300); await K.shot('6-desk-ask'); await K.ctx.close();
  }
  if (!only || only == 'child') {
    A = await player('Wren', {width: 900, height: 560}); await A.online();
    await A.p.click('#wY'); ok(await A.E(`!$('menu').hidden&&ageState()=='a'&&vcs('chat')===1&&vcs('voice')===1&&familyOn()&&!lessGore()`), '18 or older: chat and voice are on, blood too, rude words hidden to begin with');
    await A.E(`ME.name='Wren';saveAll();S.tut=1;0`);
    K = await player('Kit', {width: 844, height: 390}, true); await K.online();
    await K.click('I am under 18'); await K.click('Yes, that is right');
    ok(await K.E(`!$('menu').hidden&&ageState()=='m'`), 'under 18: into the menu');
    await K.E(`ME.name='Kit';saveAll();S.tut=1;0`);
    await K.until(`!AGE.d&&AGE.acc==ME.id`, 'the account knows');
    await K.reload(); ok(await K.E(`!$('menu').hidden&&$('warn').hidden&&ageState()=='m'`), 'still under 18 after a reload, and not asked again'); await K.online();
    await K.E(`S.ff=false;S.less=false;S.vc={chat:1,feed:1,pop:1,dm:1,voice:1,mode:'open'};saveAll();S.tut=1;0`);
    ok(await K.E(`familyOn()&&lessGore()&&!['chat','feed','pop','dm','voice'].some(vcs)`), 'whatever the settings say: rude words hidden, less blood, no chat');
    /* the entry in the browser cleared: the account locks it again */
    await K.p.evaluate(() => localStorage.removeItem('gw_age')); await K.reload(); await K.until(`ageState()=='m'&&!$('menu').hidden`, 'locked again by the account'); ok(await K.E(`ageState()=='m'`), 'clearing the answer in the browser does not open it');
    await K.p.evaluate(() => localStorage.setItem('gw_age', '{"v":"a"}')); await K.reload(); await K.online(); await sleep(500);
    ok(await K.E(`ageState()=='m'&&!vcs('chat')`), 'nor does writing "adult" there');

    /* ---- every screen: no word about what they do not have ---- */
    const quiet = async what => { const L = (await K.words()).filter(t => CHATTY.test(t) && !/^\w+ 18, \d{4}$/.test(t));   // (a date is only a date)
      ok(!L.length, 'no word about chat: ' + what + (L.length ? ' - ' + JSON.stringify(L.slice(0, 4)) : '')) };
    await quiet('the menu');
    for (const [v, n] of await K.E(`setTabs().map(t=>[t[0],t[1]])`)) { await K.E(`openSet('${v}');0`); if (v == 'controls') for (const c of ['gen', 'touch', 'kb', 'pad']) { await K.E(`ctlTab='${c}';drawSet();0`); await quiet('Settings, Controls, ' + c) } else await quiet('Settings, ' + n); if (v == 'account') await K.shot('10-child-account'); if (v == 'access') { ok(!(await K.words()).some(t => /family friendly|gore/i.test(t)), 'no switch for rude words or blood'); await K.shot('11-child-access') } }
    ok(!(await K.E(`setTabs().some(t=>t[0]=='voice')`)), 'no Voice and chat tab'); await K.E(`openSet('voice');0`); ok(await K.E(`setTab!='voice'`), 'not even when asked for');
    await K.E(`closeSet();newsOpen();0`); await quiet('What\'s new'); await K.E(`newsClose();openHow(0);0`); await quiet('How to play'); await K.E(`$('how').hidden=true;0`);

    /* ---- a friend, and a game together, hosted by the child ---- */
    await A.online(); const fc = await K.E('ME.fc'); await A.E(`frAddFc('${fc}','Kit');0`); await K.until(`FR.rin.length`, 'the request'); await K.E(`frAnswer(FR.rin[0],true);0`); await A.until(`FR.fr.length`, 'friends');
    await K.until(`FR.fr.length`, 'friends (child)'); await K.E(`frOpen();0`); await sleep(400); await quiet('Friends'); await K.shot('12-child-friends'); await K.E(`frClose();0`);
    await A.E(`dmKeyInit().then(()=>dmSend('${await K.E('ME.id')}','SECRETWORD hello'));0`);
    await A.until(`(DM.T['${await K.E('ME.id')}']||[]).some(l=>l.st=='err')`, 'the message is answered');
    const why = await A.E(`(DM.T['${await K.E('ME.id')}']||[]).map(l=>l.err).join()`); ok(/messages are closed/.test(why) && !/18|child|young/.test(why), 'the friend hears only: "' + why + '"');
    await K.E(`SET.open=false;SET.fill=false;SET.max=6;SET.mon=1;SET.who='ai';hostGame(0)`); await K.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a game code');
    const code = await K.E('LB.code');
    await A.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`); await A.until(`!$('lobby').hidden&&LB.in`, 'in the lobby'); await K.until(`LB.players.length>1`, 'both in the lobby');
    ok(await A.E(`chatWhy()==''`), 'the grown-up in the same game can chat');
    await A.E(`chatSend('SECRETWORD is anyone there');0`); await A.until(`CHAT.L.some(l=>l.st=='ok')`, 'it went out'); await sleep(900);
    ok(!(await K.words()).some(t => /SECRETWORD/.test(t)) && !(await K.E('CHAT.L.length')), 'nothing they write reaches the child\'s page');
    ok(await K.E(`$('chDock').hidden||!$('chDock').offsetParent`) && !(await K.E(`$('vB').offsetParent||$('chT').offsetParent`)), 'no chat or voice button in the lobby'); await quiet('the lobby'); await K.shot('13-child-lobby');
    await K.E(`$('toast').hidden=true;dispatchEvent(new KeyboardEvent('keydown',{code:'Enter'}));dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB'}));chpShow('game');phOpen('type');vPttDown();0`); await sleep(200);
    ok(await K.E(`$('chP').hidden&&$('chQ').hidden&&$('ph').hidden&&$('toast').hidden`), 'no key opens it, and nothing says why' + (await K.E(`$('toast').hidden`) ? '' : ' (toast: ' + await K.E(`$('toast').textContent`) + ')'));
    await K.E(`profOpen({fc:'${await A.E('ME.fc')}',name:'Wren'});0`); await sleep(1200); await quiet('a player\'s profile'); ok((await K.words()).includes('Report') && (await K.words()).includes('Block'), 'block and report are in the profile'); await K.shot('14-child-profile');
    await K.click('Report'); await sleep(300); await quiet('the report'); await K.shot('15-child-report'); await K.E(`dlgClose(1);frClose(true);0`);
    /* ---- in a night ---- */
    await K.E(`$('bGo').click();0`); await K.until(`G.setup&&G.phase!='menu'`, 'the night starts', 60000); await K.E(`for(let i=0;i<40&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}0`); await sleep(700);
    await A.E(`Net.send('chat',{x:'SECRETWORD in the dark',k:'all',n:'q9'});0`); await sleep(700);
    ok(!(await K.words()).some(t => /SECRETWORD/.test(t)), 'nor in a night'); await quiet('the night'); await K.E(`togglePause(true);0`); await sleep(700); await quiet('the pause screen'); await K.shot('16-child-pause');
    /* rude names (the filter's own list; nothing is spelled out here) */
    ok(await K.E(`(()=>{const w=ffLists().block.find(b=>!b.word).k;return cleanName(w)!=w})()`), 'a rude name is dashes');
    await K.ctx.close(); await A.ctx.close();
  }
  if (!only || only == 'parent') {
    let r0 = ''; const P = await player('Pim', {width: 1000, height: 620}); await P.online();
    await P.click('I am a parent setting this up for my child');
    const type = async (a, c) => { const I = await P.p.$$('.agein'); await I[0].fill(a); if (I[1]) await I[1].fill(c) };
    const msg = () => P.p.evaluate(() => [...document.querySelectorAll('.agemsg')].filter(e => e.offsetParent).map(e => e.textContent).join());
    await type('12', '12'); await P.click('Done'); ok(/at least 4/.test(await msg()), 'a code has at least four');
    await type('4711', '4712'); await P.click('Done'); ok(/not the same/.test(await msg()), 'typed twice the same'); await P.shot('20-desk-parent');
    await type('4711', '4711'); await P.click('Done'); await P.until(`ageState()=='m'&&!$('menu').hidden`, 'set up for a child');
    await P.until(`!AGE.d`, 'the account knows'); await sleep(700);
    const ls = await P.p.evaluate(() => JSON.stringify(localStorage)); ok(!/(^|[^0-9a-z])4711([^0-9a-z]|$)/i.test(ls), 'the code itself is not on the device');
    await P.reload(); await P.online(); ok(await P.E(`ageState()=='m'&&AGE.p==1`), 'locked after a reload');
    await P.E(`openSet('account');0`); await P.click('Enter code'); await P.p.fill('.agein', '0000'); await P.click('Open'); await sleep(200); await P.p.waitForFunction(() => { const e = [...document.querySelectorAll('.agemsg')].find(e => e.offsetParent); return e && /not the code/.test(e.textContent) }, null, {timeout: 20000}); ok(await P.E(`ageState()=='m'`), 'a wrong code: "' + await msg() + '"'); await P.shot('21-wrong-code');
    await P.p.fill('.agein', ' 47 11 '); await P.click('Open'); await P.until(`ageState()=='a'`, 'the right code opens it');
    await sleep(400); ok(await P.E(`vcs('chat')&&vcs('voice')&&!lessGore()&&setTabs().some(t=>t[0]=='voice')&&!DLG.on`), 'chat, voice and blood are back'); await P.shot('22-adult-account');
    await P.reload(); await P.online(); await sleep(400); ok(await P.E(`ageState()=='a'`), 'and stay back after a reload');
    /* locked again from Settings; then opened without a connection, which the account hears later */
    await P.E(`openSet('account');0`); await P.click('Set up'); await type('blue door', 'Blue Door'); await P.click('Done'); await P.until(`ageState()=='m'&&!AGE.d&&!DLG.on`, 'set up from Settings');
    srv.kill(); await sleep(500); await P.E(`Net.kind='off';0`);
    ok(await P.E(`ageOpen('nope')`) == 'That is not the code.', 'without a connection: a wrong code is refused'); ok(await P.E(`ageOpen('bluedoor')`) === '' && await P.E(`ageState()=='a'&&!!AGE.o`), 'and the right one opens it here');
    await serve(); await P.reload(); await P.online(); await P.until(`!AGE.o&&ageState()=='a'`, 'the account opens too'); await sleep(900); ok(disk()[await P.E('ME.id')].age.v == 'a', 'and the account is open once there is a connection');
    /* another account on the child's device: a new one (the sign-in cleared by hand) and a grown-up's */
    await P.E(`openSet('account');0`); await P.click('Set up'); await type('5555', '5555'); await P.click('Done'); await P.until(`ageState()=='m'&&!AGE.d&&!DLG.on`, 'set up again');
    const id0 = await P.E('ME.id'); await P.p.evaluate(() => localStorage.removeItem('gw_tok')); await P.reload(); await P.online(); await P.until(`!AGE.d`, 'the new account knows'); await sleep(900);
    const id1 = await P.E('ME.id'); ok(id1 != id0 && await P.E(`ageState()=='m'`) && disk()[id1].age.v == 'm', 'a new account on this device is under 18 from the start');
    ok(await P.E(`ageOpen('6666')`) == 'That is not the code.' && disk()[id1].age.pin, 'with the same parent\'s code');
    const Gr = await player('Gwen', {width: 800, height: 500}); await Gr.online(); await Gr.p.click('#wY'); await Gr.until(`AGE.acc==ME.id&&!AGE.d`, 'a grown-up\'s account'); await sleep(900);
    const gt = await Gr.E('ME.tok'), gi = await Gr.E('ME.id'); await Gr.ctx.close();
    await P.E(`accSwitch({tok:'${gt}',rc:null,id:'${gi}',fc:'',name:'Gwen'});0`); await P.until(`ACCT.ready&&ME.id=='${gi}'`, 'signed in to it'); await sleep(900);
    ok(await P.E(`ageState()=='m'&&!vcs('chat')`), 'signing in to a grown-up\'s account does not open the child\'s device'); ok(disk()[gi].age.v == 'a', 'and leaves that account as it was');
    await P.E(`accSwitch(ACCT.accs.find(a=>a.id=='${id1}'));0`); await P.until(`ACCT.ready&&ME.id=='${id1}'`, 'back'); await sleep(600);
    r0 = await P.E(`ageOpen('5555')`); ok(r0 === '' && await P.E(`ageState()=='a'`), 'the parent\'s code still opens it' + (r0 ? ': ' + r0 : ''));
    /* the fifth wrong try and what follows */
    await P.E(`openSet('account');0`); await P.click('Set up'); await type('9999', '9999'); await P.click('Done'); await P.until(`ageState()=='m'&&!AGE.d&&!DLG.on`, 'set up once more');
    let r = ''; for (let i = 0; i < 6; i++) r = await P.E(`ageOpen('100${i}')`); ok(/Wait ten minutes/.test(r), 'after five wrong codes: "' + r + '"');
    await P.E(`AGE.w=[];ageSave();0`); r = await P.E(`ageOpen('9999')`); ok(/Wait ten minutes/.test(r) && await P.E(`ageState()=='m'`), 'the account counts for itself, whatever is cleared here: "' + r + '"');
    await P.ctx.close();
  }
  if (!only || only == 'reset') {
    const R = await player('Rae', {width: 390, height: 844}, true); await R.online();
    await R.click('I am under 18'); await R.click('Yes, that is right'); await R.until(`!AGE.d&&ME.id`, 'the account knows');
    await R.E(`ME.name='Rae';saveAll();store.set('hist',[{x:1}]);dmKeyInit().then(()=>0)`); await sleep(1800); const id = await R.E('ME.id'); ok(!!disk()[id], 'an account with a name and records');
    await R.E(`openSet('account');0`); await R.shot('30-reset-row'); await R.click('Reset'); await R.shot('31-reset-ask');
    await R.click('Delete everything'); ok(await R.E(`ageState()=='m'&&DLG.on&&!ageReset.on`), 'nothing happens without typing RESET');
    await R.p.fill('.agein', 'reset'); const nav = R.p.waitForNavigation({timeout: 60000}); await R.click('Delete everything'); await nav; await R.ready();
    ok(await R.E(`AGE.v==''&&!$('warn').hidden&&!store.get('hist',null)&&ME.name!='Rae'`), 'it starts over with the first question'); await R.online(); await sleep(900);
    ok(await R.E('ME.id') != id && !disk()[id], 'the old account is gone from the server');
    ok(await R.p.evaluate(async () => !(await indexedDB.databases()).some(d => d.name == 'gw-keys')) , 'and the keys from the device');
    await R.ctx.close();
  }
  /* an adult who switches messages off: friends hear the same words as from a child, and they come again when it is on */
  if (!only || only == 'off') {
    const G1 = await player('Gwen', {width: 900, height: 560}), H1 = await player('Hal', {width: 900, height: 560});
    for (const X of [G1, H1]) { await X.online(); await X.p.click('#wY'); await X.E(`ME.name='${X.name}';saveAll();S.tut=1;0`); await X.until(`AGE.acc==ME.id&&!AGE.d`, 'the account knows') }
    await G1.E(`frAddFc('${await H1.E('ME.fc')}','Hal');0`); await H1.until(`FR.rin.length`, 'the request'); await H1.E(`frAnswer(FR.rin[0],true);0`); await G1.until(`FR.fr.length`, 'friends');
    const hid = await H1.E('ME.id'), gid = await G1.E('ME.id'), flip = () => H1.p.evaluate(() => { const r = [...document.querySelectorAll('#set button, #set label')].find(e => e.offsetParent && /^Messages from friends/.test(e.textContent.trim())); r.click() });
    await H1.E(`openSet('voice');0`); await sleep(400); await H1.shot('40-messages-switch'); await flip(); ok(await H1.E(`!vcs('dm')`), 'an adult switches messages from friends off'); await sleep(1800);
    await G1.E(`dmSend('${hid}','are you there');0`); await G1.until(`(DM.T['${hid}']||[]).some(l=>l.st=='err')`, 'the message is answered');
    const w = await G1.E(`DM.T['${hid}'].map(l=>l.err).join()`); ok(w == 'Not sent: their messages are closed.', 'the friend hears the same as from a child: "' + w + '"');
    await flip(); await sleep(1800); await G1.E(`dmSend('${hid}','and now');0`); await H1.until(`(DM.T['${gid}']||[]).some(l=>l.x=='and now')`, 'switched on again, the next one comes'); ok(await G1.E(`DM.T['${hid}'].some(l=>l.x=='and now'&&l.st=='ok')`), 'messages come again');
    /* the switch follows the account to another device */
    await flip(); await sleep(1800); const H2 = await player('Hal2', {width: 600, height: 500}); await H2.online(); await H2.p.click('#wY');
    await H2.E(`accSwitch({tok:'${await H1.E('ME.tok')}',rc:null,id:'${hid}',fc:'',name:'Hal'});0`); await H2.until(`ACCT.ready&&ME.id=='${hid}'&&!vcs('dm')`, 'off on their other device too'); ok(await H2.E(`!vcs('dm')&&vcs('chat')===1`), 'only messages follow, the rest of chat is that device\'s own');
    await G1.ctx.close(); await H1.ctx.close(); await H2.ctx.close();
  }
} catch (e) { console.error(e); fails++ }
if (errs.length) { console.log([...new Set(errs)].slice(0, 8).join('\n')); ok(false, 'no page errors') }
await b.close(); srv.kill();
console.log(fails ? `${fails} FAILED` : 'young players: page tests passed');
process.exit(fails ? 1 : 0);
