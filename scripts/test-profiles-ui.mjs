// Profiles in the browser: starts server/server.js on a random port and plays with several pages (one browser):
//   1. Find players and profiles: Bram finds Ada by name and by her friend code (typed with a dash, lower case); her
//      profile shows her look, name and code, and keeps when she joined / started playing / her friend count hidden;
//      Bram sends a request from the profile; Ada opens his profile from the request and accepts there; Ada turns on
//      two of the optional details and Bram sees exactly those; Ada shows her online status to nobody and Bram sees
//      her offline; Ada renames herself on her profile and Bram's list follows; Back from a profile goes back to the
//      list it came from, then closes the panel.
//   2. Decline and block: Cleo asks Ada; Ada declines from Cleo's profile (Cleo still sees "Asked": a quiet no); Ada
//      blocks Cleo; Cleo can no longer find Ada; Ada unblocks.
//   3. The lobby (message 64): making a game asks first if it is public (listed under Open games) or code only, with
//      a picture on each choice and a big Create game button that waits for the pick, and the choice stays with that
//      game (the settings never show or change it); a public game shows no code, only Share
//      link; a code-only one shows its code; "Let people join mid-game" is on by default; with it off, Bram joining
//      during a night waits ("the next one"), is let into the party on the results and goes into the next night
//      with everyone.
// Usage: node scripts/test-profiles-ui.mjs [outDir] [parts=1,2,3]    Needs: node scripts/build.mjs; cd server && npm install
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') && !/^[\d,]+$/.test(process.argv[2]) ? process.argv[2] : '.shots-profiles-ui'); mkdirSync(out, {recursive: true});
const PARTS = (process.argv.find(a => /^[\d,]+$/.test(a)) || '1,2,3').split(',').map(Number);
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const SLOW = +process.env.SLOW || 1;   // SLOW=4 on a very busy machine: every wait is that much longer
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-pui-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const DESK = {viewport: {width: 1280, height: 720}}, PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true}, UPRIGHT = {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true};
const DRIVE = `(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
async function player(name, opt = DESK) {
  const ctx = await b.newContext(opt), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.goto(url);
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1`); await E(DRIVE);
  const until = async (x, what, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms * SLOW) { try { if (await E(x)) return true } catch (e) {} await p.waitForTimeout(150) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,view:PROF.view,p:PROF.p&&{id:PROF.p.id,stub:PROF.p.stub,rel:relNow(PROF.p)},err:PROF.err,dir:PROF.dir&&PROF.dir.L.map(x=>x.name),fr:FR.fr.map(f=>f.name+':'+f.st),rin:FR.rin.map(r=>r.name),rout:FR.rout.map(r=>r.name),lb:{host:LB.host,code:LB.code,in:LB.in,hold:LB.hold,n:LB.players.length},jn:$('jn').textContent})`)) } catch (e) {} return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'signed in automatically', 60000);
  return {p, E, until, name, close: () => ctx.close()};
}
const shot = async (P, n) => { await sleep(600); try { await P.p.screenshot({path: `${out}/${n}.png`}); log('shot', n) } catch (e) { log('shot failed', n, e.message.split('\n')[0]) } };
/* the profile's buttons and toggles by their keys */
const tap = (P, k) => P.E(`(()=>{const b=$('frV3').querySelector('[data-k="${k}"]');if(!b||b.disabled)return 0;b.click();return 1})()`);
/* type a search and wait for its answer (a new one, even when the words are the same as last time) */
const search = async (P, q) => { const t = await P.E(`PROF.dirT||0`); await P.E(`$('frQ').value=${JSON.stringify(q)};$('frQ').oninput()`); await P.until(`PROF.dirT>${t}&&PROF.dir&&PROF.dir.q==${JSON.stringify(q)}&&!PROF.dirBusy`, 'search "' + q + '" answered') };

async function part1() {
  log('--- part 1: Find players and profiles');
  const A = await player('Ada'), B = await player('Bram', PHONE);
  const fa = await A.E('ME.fc'), ida = await A.E('ME.id');
  /* Bram finds Ada by name */
  await B.E(`frOpen();$('frTD').click()`); await B.until(`PROF.view=='find'&&!$('frV2').hidden`, 'Find players opens');
  await search(B, 'ad');
  ok(await B.E(`PROF.dir.L.some(p=>p.name=='Ada')&&!!$('frDL').querySelector('.dr[data-id="${ida}"]')`), 'Bram finds Ada by part of her name');
  await shot(B, '01-find-by-name-phone');
  /* and by her code, typed with a dash in lower case */
  await search(B, fa.slice(0, 3).toLowerCase() + '-' + fa.slice(3).toLowerCase());
  ok(await B.E(`PROF.dir.L[0]&&PROF.dir.L[0].id=='${ida}'`), 'and by her friend code (dash, lower case)');
  /* her profile: from the row */
  await B.E(`$('frDL').querySelector('.dr[data-id="${ida}"] .drb').click()`);
  await B.until(`PROF.view=='prof'&&PROF.p&&PROF.p.id=='${ida}'&&!PROF.p.stub`, 'Ada\'s profile opens from the row');
  ok(await B.E(`$('frV3').querySelector('.pfn').textContent.startsWith('Ada')&&$('frV3').querySelector('.pfc .fcode').textContent==fmtFc('${fa}')`), 'it shows her name and friend code');
  ok(await B.E(`PROF.p.made===undefined&&PROF.p.first===undefined&&PROF.p.nfr===undefined&&!$('frV3').querySelector('.pfd')`), 'when she joined, when she started playing and her friend count are hidden (off by default)');
  await B.until(`$('frV3').querySelector('.port.stage.in')`, 'her look is drawn');
  await shot(B, '02-profile-stranger-phone');
  /* Back: to the list it came from, then the panel closes */
  await B.E(`frClose()`); ok(await B.E(`!$('fr').hidden&&PROF.view=='find'`), 'Back from the profile goes back to Find players');
  await B.E(`$('frDL').querySelector('.dr[data-id="${ida}"] .drb').click()`); await B.until(`PROF.view=='prof'&&PROF.p&&!PROF.p.stub`, 'profile again');
  /* a request from the profile */
  ok(await tap(B, 'add'), 'Bram taps Add friend on her profile');
  await B.until(`relNow(PROF.p)=='out'&&$('frV3').querySelector('[data-k=cancel]')`, 'the profile says Asked, with Cancel request');
  await A.until(`NC.list.some(n=>n.id.startsWith('req'))`, 'Ada gets a card');
  /* Ada opens Bram's profile from the request in her Friends panel, and accepts there */
  await A.E(`frOpen()`); await A.until(`[...$('frL').querySelectorAll('.frr')].some(r=>/Bram/.test(r.textContent))`, 'the request is in Ada\'s panel');
  await A.E(`[...$('frL').querySelectorAll('.frr')].find(r=>/Bram/.test(r.textContent)).querySelector('.frt').click()`);
  await A.until(`PROF.view=='prof'&&PROF.p&&!PROF.p.stub&&PROF.p.name=='Bram'`, 'the name opens Bram\'s profile');
  ok(await A.E(`!!$('frV3').querySelector('[data-k=ok]')&&!!$('frV3').querySelector('[data-k=no]')`), 'it offers Accept and Decline');
  await shot(A, '03-profile-asking-desktop');
  await tap(A, 'ok');
  await A.until(`relNow(PROF.p)=='fr'&&$('frV3').querySelector('.frtag.ok')`, 'Ada accepts: the profile says Friend');
  await B.until(`relNow(PROF.p)=='fr'`, 'Bram\'s open profile of Ada follows: Friend');
  await A.E(`frClose()`); ok(await A.E(`PROF.view=='friends'&&!$('fr').hidden`), 'Back goes to the Friends list it came from');
  /* Ada shows when she joined and how many friends she has */
  await A.E(`$('frTM').click()`); await A.until(`PROF.want&&PROF.want.me&&PROF.p&&!PROF.p.local&&!PROF.p.stub`, 'Your profile opens');
  ok(await A.E(`['pvmade','pvfirst','pvnfr'].every(k=>$('frV3').querySelector('[data-k='+k+']').getAttribute('aria-pressed')=='false')`), 'her three optional details start off');
  await tap(A, 'pvmade'); await sleep(200); await tap(A, 'pvnfr');
  await A.until(`ME.pv&&ME.pv.made==1&&ME.pv.nfr==1`, 'the server keeps them on');
  await shot(A, '04-your-profile-desktop');
  await B.E(`profOpen({id:'${ida}'})`); await B.until(`PROF.p&&!PROF.p.stub&&PROF.p.made>0`, 'Bram opens her profile again');
  ok(await B.E(`PROF.p.made>0&&PROF.p.nfr==1&&PROF.p.first===undefined&&/Joined/.test($('frV3').querySelector('.pfd').textContent)&&!/Started/.test($('frV3').querySelector('.pfd').textContent)`), 'Bram now sees when she joined and her friend count, still not when she started playing');
  await shot(B, '05-profile-friend-details-phone');
  /* online to nobody: Bram sees her offline */
  await A.E(`$('frV3').querySelector('[data-k=onno]').click()`);
  await B.until(`FR.fr.some(f=>f.name=='Ada'&&f.st=='off')`, 'online to nobody: Bram sees Ada offline');
  await A.E(`$('frV3').querySelector('[data-k=onall]').click()`);
  await B.until(`FR.fr.some(f=>f.name=='Ada'&&f.st!='off')`, 'online to everyone again');
  /* a new name, right on the profile: shown as a name, opens the flow, checks it, asks first */
  ok(await A.E(`$('frV3').querySelector('.pfn').textContent.startsWith('Ada')&&!$('frV3').querySelector('.pfne input')`), 'her name is shown as a name, not a text box');
  await tap(A, 'name'); await A.until(`DLG.on&&$('dlgB').querySelector('[data-k=nmi]')`, 'the name opens the change flow');
  ok(await A.E(`$('dlgB').querySelectorAll('input').length==1&&!$('dlgB').querySelector('.nmcur')&&[...$('dlgR').children].some(b=>b.textContent=='OK')`), 'the name flow has one box, for the new name only, and an OK button');
  await A.E(`const i=$('dlgB').querySelector('[data-k=nmi]');i.value='Ada Lune';i.dispatchEvent(new Event('input',{bubbles:true}));0`);
  await A.until(`/available/i.test($('dlgB').querySelector('[data-k=nmstat]').textContent)`, 'the new name is checked as available');
  await A.E(`[...$('dlgR').children].find(b=>b.textContent=='OK').click()`);
  await A.until(`DLG.on&&$('dlgT').textContent=='Change your name?'&&[...$('dlgR').children].some(b=>b.textContent=='Yes, change it')`, 'a clear confirmation is asked');
  await A.E(`[...$('dlgR').children].find(b=>b.textContent=='Yes, change it').click()`);
  ok(await A.until(`ME.name=='Ada Lune'&&$('frV3').querySelector('.pfn').textContent.startsWith('Ada Lune')`, 'the confirmed name is applied to her profile'), 'Ada renames herself on her profile after confirming');
  await B.until(`FR.fr.some(f=>f.name=='Ada Lune')`, 'Bram\'s list shows her new name', 15000);
  await A.E(`frClose()`); ok(await A.E(`$('fr').hidden`), 'Back from a tab closes the panel');
  await A.close(); await B.close();
}

async function part2() {
  log('--- part 2: decline and block');
  const A = await player('Ada'), C = await player('Cleo', UPRIGHT);
  const ida = await A.E('ME.id'), idc = await C.E('ME.id');
  await C.E(`frOpen('find')`); await search(C, 'Ada');
  await C.E(`profOpen(PROF.dir.L.find(p=>p.id=='${ida}'))`); await C.until(`PROF.p&&!PROF.p.stub`, 'Cleo opens Ada\'s profile');
  await tap(C, 'add'); await A.until(`FR.rin.some(r=>r.id=='${idc}')`, 'Ada gets Cleo\'s request');
  await A.E(`profOpen(FR.rin.find(r=>r.id=='${idc}'))`); await A.until(`PROF.p&&!PROF.p.stub&&relNow(PROF.p)=='in'`, 'Ada opens Cleo\'s profile');
  await tap(A, 'no'); await A.until(`!FR.rin.length&&relNow(PROF.p)==''`, 'Ada declines: the request goes, Cleo is a stranger to her');
  await sleep(500); await C.E(`Net.send('fr',{op:'list'})`); await sleep(500);
  ok(await C.E(`relNow(PROF.p)=='out'`), 'Cleo still sees "Asked" (a quiet no)');
  await shot(C, '06-asked-upright');
  /* block */
  await tap(A, 'blk'); await A.until(`DLG.on`, 'Block asks first');
  await shot(A, '07-block-ask-desktop');
  await A.E(`[...$('dlgR').children].find(b=>b.textContent=='Block').click()`);
  await A.until(`relNow(PROF.p)=='blk'&&$('frV3').querySelector('[data-k=unblk]')`, 'Ada\'s view: Blocked, with Unblock');
  await C.E(`frView('find')`); await search(C, 'Ada');
  ok(await C.E(`!PROF.dir.L.some(p=>p.id=='${ida}')`), 'Cleo can no longer find Ada');
  await tap(A, 'unblk'); await A.until(`relNow(PROF.p)==''`, 'Ada unblocks Cleo');
  await search(C, 'Ad'); ok(await C.E(`PROF.dir.L.some(p=>p.id=='${ida}')`), 'Cleo finds Ada again');
  await A.close(); await C.close();
}

async function part3() {
  log('--- part 3: the lobby: open games share a link, join mid-game');
  const A = await player('Ada'), B = await player('Bram', PHONE);
  const made = `SET.max=4;SET.fill=false;SET.who='ai';SET.mon=1;SET.len=10;SET.late=true;openPlay();$('cCreate').click()`;
  await A.E(made);
  ok(await A.E(`!!DLG.on&&$('dlgT').textContent=='Create a game'&&/public/i.test($('dlgP').textContent)&&$('dlgB').querySelectorAll('.vispick button[data-v]').length==2&&$('dlgB').querySelectorAll('.vispick svg.ti').length==2&&[...$('dlgB').querySelectorAll('.vispick button[data-v]')].every(b=>b.getAttribute('aria-pressed')=='false')&&[...$('dlgR').children].map(b=>b.textContent).join()=='Cancel,Create game'&&$('dlgR').querySelector('.big').disabled`), 'making a game first asks, with a picture on each: public game or code only; the big Create game waits for a pick');
  await A.E(`$('dlgR').querySelector('.big').click()`);
  ok(await A.E(`!!DLG.on&&!LB.host&&$('lobby').hidden`), 'Create game does nothing until one of the two is picked');
  await A.E(`$('dlgB').querySelector('.vispick [data-v="1"]').click()`);
  ok(await A.E(`$('dlgB').querySelector('.vispick [data-v="1"]').getAttribute('aria-pressed')=='true'&&$('dlgB').querySelector('.vispick [data-v="0"]').getAttribute('aria-pressed')=='false'&&!$('dlgR').querySelector('.big').disabled`), 'picking Public game marks it and turns Create game on');
  await A.E(`$('dlgR').querySelector('.big').click()`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'a code from the server');
  const code = await A.E('LB.code');
  ok(await A.E(`!DLG.on&&SET.open&&$('codeRow').classList.contains('open')&&$('code').hidden&&$('bCopy').hidden&&!$('bShareG').hidden&&/Share link/.test($('bShareG').textContent)`), 'a public game is listed under Open games and shows no code, only Share link');
  ok(await A.E(`$('tLate').getAttribute('aria-pressed')=='true'`), '"Let people join mid-game" is on by default');
  ok(await A.E(`!$('sVis')&&!$('visRow')&&!/anyone|only with the code|open games/i.test($('psec').textContent+$('sumList').textContent)`), 'the settings do not show or change who can join');
  await shot(A, '08-lobby-open-desktop');
  /* the choice belongs to the game that was made: a code-only game shows its code and keeps it */
  await A.E(`lobbyLeave();` + made);
  ok(await A.E(`!!DLG.on&&[...$('dlgB').querySelectorAll('.vispick button[data-v]')].every(b=>b.getAttribute('aria-pressed')=='false')&&$('dlgR').querySelector('.big').disabled`), 'a new game asks again, with nothing picked yet');
  await A.E(`$('dlgB').querySelector('.vispick [data-v="0"]').click();$('dlgR').querySelector('.big').click()`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&LB.code!='${code}'`, 'a second game, with its own code from the server');
  const code2 = await A.E('LB.code');
  ok(await A.E(`!SET.open&&!$('code').hidden&&$('code').textContent==LB.code&&!$('bCopy').hidden&&$('bShareG').querySelector('span').textContent=='Share'`), 'a code-only game shows its code, with Copy and Share');
  ok(await A.E(`(()=>{const p=presetOf();store.set('presets',[{n:'Old',at:1,s:{...p,open:true}}]);try{presetLoad(presets()[0])}catch(e){}return !('open' in p)&&!SET.open})()`), 'a saved setup cannot change who can join');
  await A.E(`$('tLate').click()`);
  ok(await A.E(`SET.late===false&&$('tLate').getAttribute('aria-pressed')=='false'`), 'the host turns joining mid-game off');
  await A.E(`$('bGo').click()`); await A.until(`G.phase=='play'`, 'the night starts');
  /* Bram, with the code, during the night: he waits for the next one */
  const bn = JSON.stringify(await B.E('ME.name'));   // (names are one of a kind on a server: the Bram of part 1 has his)
  await B.E(`openPlay();playView('join');joinCode('${code2}')`);
  await B.until(`/next one/.test($('jn').textContent)`, 'Bram is told he will be in for the next night');
  await shot(B, '09-join-next-night-phone');
  ok(await B.E(`G.phase=='menu'`) && !(await A.E(`G.ents.some(e=>e.name==${bn})`)), 'he is not put into the night');
  /* the night ends: on the results he joins the party; Play again takes him in */
  await A.E(`endGame('dawn');G.endAt=performance.now()-6000`);
  await A.until(`G.phase=='rise'||G.phase=='res'`, 'night over');
  await A.E(`if(G.phase=='rise'){capHide();skipBtn(false);resScene(G.R||result('dawn'),false)}`);
  await A.until(`LB.players.some(p=>p.name==${bn})`, 'on the results, the host lets Bram into the party', 20000);
  await B.until(`/next one starts with you/.test($('jn').textContent)`, 'Bram hears that the next night starts with him');
  await A.E(`$('bAgain').click()`);
  await B.until(`G.phase=='play'&&G.setup&&G.setup.code=='${code2}'&&G.me&&G.me.name==${bn}`, 'Play again: Bram is in the next night with everyone', 60000);
  /* the pause card: a code-only game shows its code */
  await A.E(`togglePause(true)`); await A.until(`!$('pause').hidden`, 'pause');
  ok(await A.E(`!$('pcCode').hidden&&$('pcCode').textContent=='${code2}'`), 'the pause card of a code-only game shows its code');
  await A.E(`togglePause(false)`);
  await A.close(); await B.close();
}

try {
  if (PARTS.includes(1)) await part1();
  if (PARTS.includes(2)) await part2();
  if (PARTS.includes(3)) await part3();
} catch (e) { fails++; console.error(e) }
await b.close(); srv.kill();
if (/social error|TypeError|ReferenceError/.test(srvLog)) { fails++; log('server errors:\n' + srvLog.split('\n').filter(l => /error/i.test(l)).slice(0, 8).join('\n')) }
for (const e of errs) log('page error:', e);
if (errs.length) fails++;
if (fails) { console.log(fails + ' failed'); process.exit(1) }
console.log('profiles ui ok');
