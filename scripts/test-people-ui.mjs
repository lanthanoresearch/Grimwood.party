// The Friends page, Find players, profiles, the chat panel and the small news, in the real built page with a real
// server and made-up people (owner message 336). At a desk, on a phone upright and on a phone held sideways:
//   - Friends: Online, then Offline, in each whoever played last first; Find players: last played first, over two pages;
//   - exactly one tab is lit (aria-selected and visibly different) in Friends, Find players and Your profile, none while
//     looking at somebody else; Back goes where you came from;
//   - a row: the name and one line, never cut; one main button and the dots; the dots open a neat column of things to do;
//   - somebody new: the page says what to do; Message opens the chat over the page and Back returns to it;
//   - the news (a friend's card, an achievement, a line) never lie over a header, a tab, a main button or each other;
//   - with a controller: LB/RB change the tab, A opens, B steps back.
// Usage: node scripts/build.mjs && node scripts/test-people-ui.mjs [outDir] [only=desk,up,side]     Needs: cd server && npm install
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync, writeFileSync, readFileSync, readdirSync, symlinkSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {navInit, PAD} from './lib-nav.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), H = s => createHash('sha256').update(s).digest('hex'), sleep = ms => new Promise(r => setTimeout(r, ms));
const out = process.argv[2] && !process.argv[2].includes('=') ? resolve(process.argv[2]) : '', only = (process.argv.find(a => a.startsWith('only=')) || 'only=desk,up,side').slice(5).split(',');
if (out) mkdirSync(out, {recursive: true});
const DATA = mkdtempSync(join(tmpdir(), 'gw-people-')), port = 30000 + Math.floor(Math.random() * 20000);
/* ---- the people ---- */
const now = Date.now(), HR = 3600e3, A = {}, ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ2345678';
const acc = (id, name, o = {}) => { A[id] = {id, fc: (id.toUpperCase() + 'XXXXX').slice(0, 6), name, toks: {[H('tok-' + id)]: 1}, made: now - 900 * HR, seen: now - 2 * HR, fr: {}, rin: {}, st: {n: 3, s: 1, k: 0}, ...o} };
const FR = ['Marabelle Quin', 'Bram', 'Callum', 'Dov', 'Ines'], id = n => 'fr' + n.slice(0, 3).toLowerCase();   // last played 1, 2 ... hours ago
FR.forEach((n, i) => acc(id(n), n, {lp: now - (i + 1) * HR, fr: {ada: now}, made: now - ((i * 3) % 5) * HR}));
for (let i = 0; i < 27; i++) acc('w' + ABC[i] + 'xyzq', 'Walker ' + String(i).padStart(2, '0'), {lp: now - (i + 10) * HR, made: now - ((i * 7) % 27) * HR});
acc('asking', 'Tobin'); acc('ada', 'Ada', {fr: Object.fromEntries(FR.map(n => [id(n), now])), rin: {asking: now}}); acc('nobody', 'Newt', {st: {n: 0}});
writeFileSync(join(DATA, 'accounts.json'), JSON.stringify({byId: A}));
/* ---- the same files with a page that skips making the pictures ---- */
const game = mkdtempSync(join(tmpdir(), 'gw-peoplep-')); for (const f of readdirSync(root)) if (f != 'index.html' && f != '.git') symlinkSync(join(root, f), join(game, f));
writeFileSync(join(game, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('await buildAssets(tick)', 'await 0'));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: game, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d); for (let i = 0; i < 200 && !log.includes('server on'); i++) await sleep(50);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
async function on(who) { const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`); await new Promise(r => ws.on('open', r)); ws.send(JSON.stringify({t: 'ping', from: who, c: 1})); ws.send(JSON.stringify({t: 'acct', from: who, op: 'hello', tok: 'tok-' + who})); await sleep(150); return ws }
const here = [await on(id('Callum')), await on(id('Marabelle Quin')), await on(id('Ines'))];   // three of them are online
let fails = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) fails++ }, errs = [];
const b = await chromium.launch({args: ['--disable-gpu', '--autoplay-policy=no-user-gesture-required']});
async function page(w, h, touch, who) {
  const cx = await b.newContext({viewport: {width: w, height: h}, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await cx.newPage(); p.setDefaultTimeout(180000);
  p.on('pageerror', e => { errs.push(e.message); console.log('page error: ' + (e.stack || e.message).slice(0, 500)) });
  await p.addInitScript(navInit, {store: {name: A[who].name, tok: 'tok-' + who, set: {warn: 1, tut: 1}, age: {v: 'a'}}, warned: true, ps: false});
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.__E, null, {timeout: 180000}); await p.evaluate(() => window.__ready); await p.evaluate(() => window.__E('PR.te||={p:{},u:new Proxy({},{get:()=>({})})};0'));
  const E = s => p.evaluate(s => window.__E(s), s);
  const until = async (x, t, ms = 25000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await E(x).catch(() => 0)) return true; await sleep(100) } ok(false, t + ' (timed out: ' + x.slice(0, 120) + ')'); return false };
  const press = async (k, n = 1) => { for (let i = 0; i < n; i++) { await p.evaluate(k => { window.__padOn = true; Object.assign(__pad.buttons[k], {pressed: true, value: 1}); __E(`fenced('input',padPoll,.016);0`); Object.assign(__pad.buttons[k], {pressed: false, value: 0}); __E(`fenced('input',padPoll,.016);0`) }, k); await sleep(120) } };
  await until(`Net.kind=='online'&&ACCT.ready&&FR.got`, 'signed in');
  return {p, E, until, press, close: () => cx.close(), shot: n => out && p.screenshot({path: join(out, n + '.png')})};
}
/* the tabs that are lit: by what they say and by how they look */
const LIT = `(()=>{const B=[...$('frTabs').children],bg=b=>getComputedStyle(b).backgroundColor,sh=b=>getComputedStyle(b).boxShadow,off={};for(const b of B){const k=bg(b)+sh(b);off[k]=(off[k]||0)+1}const same=Object.values(off);
  return JSON.stringify({say:B.filter(b=>b.getAttribute('aria-selected')=='true').map(b=>b.dataset.v),words:B.every(b=>/^(true|false)$/.test(b.getAttribute('aria-selected'))),look:B.filter(b=>sh(b)!='none'&&bg(b)!='rgba(0, 0, 0, 0)').map(b=>b.dataset.v)})})()`;
const lit = async (P, want, t) => { await P.p.mouse.move(2, 2); await sleep(220); const r = JSON.parse(await P.E(LIT)); ok(r.words && r.say.join() == want && r.look.join() == want, t + ': lit is ' + (r.say.join() || 'none') + (r.look.join() == r.say.join() ? '' : ', but it looks like ' + (r.look.join() || 'none'))) };
/* text cut off, or over the edge of its row, in what is open */
const CUT = q => `JSON.stringify([...document.querySelectorAll('${q}')].filter(e=>e.getClientRects().length&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.slice(0,40)))`;
const SIZES = {desk: [1440, 810, false], up: [390, 844, true], side: [844, 390, true]};
try {
  for (const sz of only) {
    const [w, h, touch] = SIZES[sz]; console.log('--- ' + sz + ' ' + w + 'x' + h); const P = await page(w, h, touch, 'ada'), {E, until} = P;
    /* ---- Friends ---- */
    await E(`frOpen();0`); await until(`FR.fr.filter(f=>f.st!='off').length==3`, 'three are online'); await sleep(200);
    const rows = JSON.parse(await E(`JSON.stringify([...$('frL').children].map(e=>e.matches('.frh')?'# '+e.firstChild.textContent:e.querySelector('.frt b')?.textContent))`));
    ok(rows.join('|') == '# Friend requests|Tobin|# Online|Marabelle Quin|Callum|Ines|# Offline|Bram|Dov', 'requests first, then Online and Offline, last played first in each: ' + rows.join(', '));
    await lit(P, 'friends', 'Friends'); await P.shot(sz + '-friends');
    ok(await E(CUT('#fr .frt b,#fr .frt span,#fr button')) == '[]', 'no words cut off: ' + await E(CUT('#fr .frt b,#fr .frt span,#fr button')));
    ok(await E(`[...$('frL').querySelectorAll('.frr')].slice(1).every(r=>r.querySelectorAll('.fra button').length==2)`), 'a friend: one thing to press and the dots');
    ok(await E(`[...$('frL').querySelectorAll('.fra button')].every(b=>{const r=b.getBoundingClientRect();return r.height>=${touch ? 38 : 36}&&r.width>=36})`), 'the buttons are big enough');
    await E(`$('frL').querySelector('[data-k^=m]').click();0`); await sleep(150);
    const col = JSON.parse(await E(`JSON.stringify([...$('dlgB').querySelectorAll('.actl button')].map(b=>{const r=b.getBoundingClientRect();return[b.textContent,r.left|0,r.width|0,r.top|0]}))`));
    ok(col.length >= 4 && col.every(c => c[1] == col[0][1] && c[2] == col[0][2]) && col.every((c, i) => !i || c[3] > col[i - 1][3]), 'the dots: one column: ' + col.map(c => c[0]).join(', ')); await P.shot(sz + '-dots');
    await E(`dlgClose();0`);
    /* message: over this page, and back to it */
    await E(`$('frL').querySelector('[data-k^=c]').click();0`); await sleep(250); ok(await E(`!$('chP').hidden&&CHP.thread=='${id('Marabelle Quin')}'&&!$('fr').hidden&&$('chPT').hidden&&$('chPW').querySelector('b').textContent=='Marabelle Quin'`), 'Message: the conversation, with who it is in its header'); await P.shot(sz + '-chat');
    await E(`$('chPK').click();0`); ok(await E(`$('chP').hidden&&!$('fr').hidden`), 'Back: Friends again');
    /* Esc: the chat steps back first, the page under it stays (and the focus is on the row's button again) */
    await E(`$('frL').querySelector('[data-k^=c]').click();0`); await sleep(120); await P.p.keyboard.press('Escape'); await sleep(80); ok(await E(`$('chP').hidden&&!$('fr').hidden&&PROF.view=='friends'`), 'Esc in the chat: Friends again, not closed with it');
    if (sz != 'up') {
      await E(`$('frL').querySelector('[data-k^=c]').click();0`); await sleep(400); await E(`$('chP').querySelector('input.chin').value='Hello';0`); await P.p.mouse.click(20, h - 20); await sleep(100); ok(await E(`!$('chP').hidden&&$('chP').querySelector('input.chin').value=='Hello'&&!$('fr').hidden`), 'a tap beside the chat keeps words that are not sent');
      await E(`$('chP').querySelector('input.chin').value='';0`); await sleep(500); await P.p.mouse.click(20, h - 20); await sleep(100); ok(await E(`$('chP').hidden&&!$('fr').hidden&&!DLG.on&&PROF.view=='friends'`), 'with none it puts the chat away, and presses nothing under it');
    }
    /* ---- somebody's profile ---- */
    await E(`$('frL').querySelector('[data-pid=${id('Callum')}]').click();0`); await until(`PROF.p&&!PROF.p.stub&&PROF.p.name=='Callum'`, 'Callum'); await lit(P, '', 'somebody else\'s profile'); await P.shot(sz + '-profile');
    ok(await E(CUT('#frV3 b,#frV3 button,#frV3 .pfl')) == '[]', 'nothing cut off there: ' + await E(CUT('#frV3 b,#frV3 button,#frV3 .pfl')));
    await E(`$('bFrX').click();0`); ok(await E(`PROF.view=='friends'&&!$('fr').hidden`), 'Back: to Friends, where it was opened'); await lit(P, 'friends', 'and there');
    /* ---- Find players ---- */
    await E(`$('frTD').click();0`); await until(`PROF.dir&&PROF.dir.L.length==24&&!PROF.dirBusy`, 'the first page'); await lit(P, 'find', 'Find players');
    ok(await E(`[...$('frSort').children].filter(b=>b.getAttribute('aria-pressed')=='true').map(b=>b.dataset.v).join()`) == 'last', 'it starts at Last played');
    const sel = await E(`getComputedStyle($('frSort').querySelector('[aria-pressed=true]')).backgroundColor==getComputedStyle($('frTD')).backgroundColor`); ok(sel, 'a chosen order looks like a chosen tab'); await P.shot(sz + '-find');
    ok(await E(CUT('#frDL b,#frDL span,#frSort button')) == '[]', 'rows and orders whole: ' + await E(CUT('#frDL b,#frDL span,#frSort button')));
    await E(`$('frDL').querySelector('.drmore').click();0`); await until(`PROF.dir.L.length==PROF.dir.n&&!PROF.dirBusy`, 'the second page');
    const find = JSON.parse(await E(`JSON.stringify([...$('frDL').querySelectorAll('.frt b')].map(b=>b.textContent))`)), W = Array.from({length: 27}, (_, i) => 'Walker ' + String(i).padStart(2, '0'));
    ok(find.slice(0, 5).join() == 'Marabelle Quin,Tobin,Bram,Callum,Dov' || find.filter(n => FR.includes(n)).join() == FR.join(), 'the people who played last come first: ' + find.slice(0, 7).join(', '));
    ok(find.filter(n => /^Walker/.test(n)).join() == W.join() && new Set(find).size == find.length, 'the rest in order, over both pages, nobody twice');
    await E(`$('frDL').querySelector('.drb').click();0`); await until(`PROF.view=='prof'`, 'a profile from there'); await E(`$('bFrX').click();0`); ok(await E(`PROF.view=='find'`), 'Back: to Find players');
    /* ---- yours ---- */
    await E(`$('frTM').click();0`); await until(`PROF.p&&!PROF.p.local`, 'your profile'); await lit(P, 'me', 'Your profile'); await P.shot(sz + '-me');
    await E(`$('bFrX').click();0`); ok(await E(`$('fr').hidden`), 'Back from a tab closes the page');
    /* ---- a person with no look yet: nobody else stands there in their place ---- */
    await E(`frOpen('find');0`); await sleep(150); await E(`$('frTM').click();0`); await sleep(150); await E(`$('frTD').click();[...$('frDL').querySelectorAll('.drb')].find(b=>/Walker/.test(b.textContent)).click();0`); await until(`PROF.p&&!PROF.p.stub&&/Walker/.test(PROF.p.name)`, 'a Walker');
    ok(!/Ada/.test(await E(`$('frV3').querySelector('.stage').getAttribute('aria-label')||''`)), 'somebody without a look: the last person shown is gone from the picture');
    if (!touch) { await sleep(120); ok(await E(`document.activeElement.closest('#frV3 .pfa')!=null`), 'keys start on what you can do with them: ' + await E(`document.activeElement.textContent.slice(0,20)`)) }
    await E(`frClose(true);0`);
    /* ---- the news ---- */
    const NEWS = `ncCard({id:'t1',k:'inv',title:'Mara invited you to her game',text:'Survive the night · 2 of 7',acts:[['Join','big'],['Not now','txt']],ttl:60});ncCard({id:'t2',k:'on',title:'Bram is online',ttl:60});$('achT').hidden=false;$('achT').textContent='';$('achT').append(el('i','achm'),el('div','achtt','Achievement unlocked'));toast('Copied ABC-DEF',60);notePlace()`;
    for (const [n, open] of [['home', `toMenu()`], ['friends', `$('fr').hidden=false;frView('find')`], ['play', `$('fr').hidden=true;openPlay()`], ['settings', `toMenu();openSet('game')`], ['news', `closeSet();newsOpen()`], ['lobby', `newsClose();createGame(false);LB.stage=2;lobbyUI()`]]) {
      await E(`for(const n of [...NC.list])ncDrop(n.id);$('achT').hidden=$('toast').hidden=true;${open};0`).catch(e => ok(false, n + ': ' + e.message.split('\n')[0])); await sleep(500);
      await E(`(()=>{const h=$('fr').hidden;$('fr').hidden=true;${NEWS};$('fr').hidden=h;notePlace()})()`); await sleep(450); await P.shot(sz + '-news-' + n);
      const r = JSON.parse(await E(`(()=>{const R=e=>e.getBoundingClientRect(),X=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1,N=[...$('nc').children,$('achT'),$('toast')].filter(e=>e.getClientRects().length&&!e.hidden&&!e.classList.contains('out')),bad=[];
        const top=e=>{const r=R(e),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;if(r.width<4||x<0||y<0||x>innerWidth||y>innerHeight||!e.checkVisibility({visibilityProperty:true}))return false;for(const n of N)n.style.visibility='hidden';const t=document.elementFromPoint(x,y);for(const n of N)n.style.visibility='';return t&&(e.contains(t)||t.contains(e))};
        for(const e of document.querySelectorAll('.vh>*,.shead>*,.lhead>*,.frtabs button,[role=tab],.big,h1'))if(top(e))for(const n of N)if(X(R(e),R(n)))bad.push((n.id||n.className)+' over '+(e.id||e.className||e.tagName));
        for(let i=0;i<N.length;i++){for(let j=0;j<i;j++)if(X(R(N[i]),R(N[j])))bad.push('one over another');const r=R(N[i]);if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)bad.push((N[i].id||N[i].className)+' off the screen')}
        return JSON.stringify({n:N.length,bad:[...new Set(bad)]})})()`));
      ok(!r.bad.length && r.n >= (touch ? 1 : 3), n + ': ' + r.n + ' at once, over nothing that matters' + (r.bad.length ? ': ' + r.bad.join(', ') : ''));
    }
    await E(`for(const n of [...NC.list])ncDrop(n.id);$('achT').hidden=$('toast').hidden=true;lobbyLeave();toMenu();0`).catch(() => 0);
    /* ---- a controller ---- */
    if (sz == 'desk') {
      await E(`frOpen();0`); await sleep(200); await P.press(PAD.Down); await P.press(PAD.RB); ok(await E(`PROF.view=='find'`), 'RB: the next tab'); await P.press(PAD.RB); ok(await E(`PROF.view=='prof'&&PROF.want.me`), 'RB again: your profile'); await P.press(PAD.LB, 2); ok(await E(`PROF.view=='friends'`), 'LB twice: Friends');
      await E(`$('frL').querySelector('[data-k^=m]').focus();0`); await P.press(PAD.A); ok(await E(`!!DLG.on&&document.activeElement.closest('.actl')`), 'A on the dots: the list, with the first of it picked'); await P.press(PAD.Down); ok(await E(`document.activeElement===$('dlgB').querySelectorAll('.actl button')[1]`), 'down: the next one'); await P.press(PAD.B); ok(await E(`!DLG.on&&!$('fr').hidden`), 'B: closed, still in Friends');
      await E(`$('frL').querySelector('[data-k^=c]').focus();0`); await P.press(PAD.A); await sleep(200); ok(await E(`!$('chP').hidden`), 'A on Message: the chat'); await P.press(PAD.B); await P.press(PAD.B); ok(await E(`$('chP').hidden`), 'B: away again');
    }
    await P.close();
  }
  /* ---- nobody yet ---- */
  const N = await page(390, 844, true, 'nobody'); await N.E(`frOpen();0`); await sleep(300); await N.shot('up-nobody');
  ok(await N.E(`/No friends yet/.test($('frL').textContent)&&!!$('frL').querySelector('[data-k=nfind]')&&!!$('frL').querySelector('[data-k=nshare]')`), 'no friends yet: find players, or share your code');
  await N.E(`$('frL').querySelector('[data-k=nfind]').click();0`); ok(await N.E(`PROF.view=='find'`), 'and the button goes there'); await N.close();
} catch (e) { fails++; console.error(e) }
for (const c of here) c.close(); await b.close(); srv.kill(); for (const d of [game]) rmSync(d, {recursive: true, force: true});
if (/social error|TypeError|ReferenceError/.test(log)) { fails++; console.log(log.split('\n').filter(l => /rror/.test(l)).slice(0, 5).join('\n')) }
if (errs.length) fails++; console.log(fails ? fails + ' failed' : 'people ui ok'); process.exit(fails ? 1 : 0);
