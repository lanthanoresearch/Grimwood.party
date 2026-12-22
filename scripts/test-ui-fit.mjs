// No text ever runs outside its box (owner message 98).
// Boots the game headlessly (window.__T: frames are driven by hand), then for every viewport opens every screen and
// pop-up the game has, filled with stress strings (long names with no spaces, wide letters, accents, emoji, the longest
// real labels), and checks every piece of visible text:
//   - an element whose text is wider/taller than its box (scrollWidth/scrollHeight beyond clientWidth/clientHeight)
//     where the box neither scrolls nor ends the line with an ellipsis (or clamps its lines);
//   - text drawn outside the nearest box it sits in (a card, dialog, button, chip: anything with a background or a
//     border), or cut off by a parent that hides its overflow;
//   - text outside the viewport (inside the safe area), unless it sits in a scrolling list.
// Prints each offender with screen, viewport, selector, text and sizes; saves a screenshot of each screen that has
// one (or of every screen with "shots"); exits non-zero on any offender or page error.
// Usage: node scripts/test-ui-fit.mjs [outDir] [vp=dt1920,pl844,...] [only=lobby,fr-...] [shots] [q=low|med|high]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') && process.argv[2] != 'shots' ? process.argv[2] : '.ui-fit'); mkdirSync(out, {recursive: true});
const allShots = process.argv.includes('shots');
/* [name, width, height, touch, large text (root font 125% and Settings > Text size Large)] */
const VP = [
  ['dt1920', 1920, 1080, 0], ['dt1280', 1280, 720, 0], ['tab1024', 1024, 768, 0], ['big1280', 1280, 720, 0, 1],
  ['pl844', 844, 390, 1], ['pl740', 740, 360, 1], ['pl640', 640, 360, 1], ['pp390', 390, 844, 1], ['pp360', 360, 740, 1], ['bigpl844', 844, 390, 1, 1],
];
const vpOnly = arg('vp', '').split(',').filter(Boolean), only = arg('only', '').split(',').filter(Boolean);
const want = n => !only.length || only.some(o => n == o || n.startsWith(o + '-') || n.startsWith(o));

/* ---------- stress strings ---------- */
const N24 = 'Bartholomewvanderwoodsen';           // 24 letters, no spaces (names are cut to 14 where the game shows them)
const WW = 'WWWWWWWWWWWWWW', W24 = 'WWWWWWWWWWWWWWWWWWWWWWWW';
const ACC = 'Ðéçłàñœûßøåïô', EMO = '🐺🌲Wölfi🌕✨🔥', MIX = 'Ŵŵŵŵ Ĝřïmwøøđ';
const NAMES = [N24, WW, ACC, EMO, MIX, 'Al'];
const LONGW = 'Aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const J = JSON.stringify;
/* friends, requests, invites and people in this game, all with stress names */
const SOCIAL = `Net.kind='online';ACCT.ready=true;ME.fc=ME.fc||'ABCDEF';
  FR.fr=${J(NAMES)}.map((n,i)=>({id:'f'+i,fc:'FC'+i+'XYZ',name:n,st:['lobby','night','off','menu','res','off'][i],g:{ph:'night',name:${J(W24)},n:3,cap:6},code:i==0?'QRST':undefined}));
  FR.rin=[{id:'r1',fc:'RQ1XYZ',name:${J(N24)}},{id:'r2',fc:'RQ2XYZ',name:${J(EMO)}}];FR.rout=[];FR.blk=[];FR.got=1;
  FR.inv=[{id:'f1',code:'KQ7D',name:${J(WW)},g:{ph:'night',name:${J(W24)},n:5,cap:8},at:Date.now()}]`;
/* a lobby full of long names, the game named with 24 wide letters */
const LOBBY = (host) => `Net.kind='online';Net.id='me1';LB.host=${host};LB.solo=false;LB.code='ABCD';SET.name=${J(W24)};
  LB.players=[{id:'me1',name:${J(WW)},role:'h'},...${J(NAMES)}.map((n,i)=>({id:'x'+i,pid:'x'+i,name:n,role:['m','h','e','h','m','h'][i],fc:'FC'+i+'XYZ',host:i==0}))];
  LB.cfg={ppl:8,max:8,fill:true,mon:2,len:20,opt:{},open:false,name:${J(W24)}};show('lobby');lobbyUI()`;
/* chat lines: a word with no spaces as long as a line can be, emoji, accents */
const CHATSET = `AGE.v='a';ageSave();Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.host=false;LB.solo=false;
  LB.players=[{id:'me1',name:${J(WW)}},{id:'p2',name:${J(N24)},fc:'ABCDEF'},{id:'p3',name:${J(EMO)},fc:'GHJKMN'},{id:'p4',name:${J(ACC)}}];
  CHAT.code='K7QX';CHAT.L.length=0;
  chatAdd({id:'p2',name:${J(N24)},x:${J(LONGW.repeat(2).slice(0, 160))},k:'all',n:'a',st:'ok'});
  chatAdd({me:1,id:'me1',name:${J(WW)},x:${J(W24 + ' ' + W24 + ' ' + W24)},k:'all',n:'b',st:'ok'});
  chatAdd({id:'p3',name:${J(EMO)},x:'🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥 something is moving',k:'all',n:'c',st:'ok'});
  chatAdd({id:'p4',name:${J(ACC)},x:'https://grimwood.party/?join=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',k:'all',n:'d',st:'ok'});
  ${SOCIAL};
  dmPut('f2',{me:0,x:${J(LONGW.slice(0, 120))},at:Date.now()-3600e3,mid:'m1',st:'ok'});dmPut('f2',{me:1,x:${J(W24 + W24)},at:Date.now()-3500e3,mid:'m2',st:'ok'})`;
/* someone else's profile, as the server would send it */
const PROFP = (rel) => `${SOCIAL};PROF.want={id:'zz'};frOpen('prof');PROF.busy=0;PROF.err='';
  PROF.p={id:'zz',fc:'ZZZXYZ',name:${J(N24)},ap:ME.ap,rel:'${rel}',pr:{s:'night',g:{name:${J(W24)},n:3,cap:6}},st:{n:999,s:888,k:777,m:66,t:123456,w:987654,x:55,mp:44,f:Date.now()-400*864e5},
  ach:Object.fromEntries(ACH.slice(0,30).map((a,i)=>[a.id,Date.now()-i*864e5])),since:Date.now()-90*864e5,made:Date.now()-500*864e5,first:Date.now()-400*864e5,nfr:1234};profDraw()`;
const GAME = `if(G.phase=='menu'){SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<40&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;buildTouch()}`;
const GAMEN = `${GAME};for(const [i,e] of G.ents.entries())if(e!==G.me)e.name=${J(NAMES)}[i%${NAMES.length}];G.me.name=${J(WW)}`;
/* the longest name of an achievement, and its text */
const ACHL = `ACH.slice().sort((a,b)=>(b.name+b.d).length-(a.name+a.d).length)[0]`;

/* the screens: [name, js that opens it, frames to draw] (each starts from the main menu, nothing else open) */
const SCREENS = [
  ['warn', `show('warn')`, 2],
  ['home', `ME.name=${J(WW)};show('menu')`, 4],
  ['toast', `toast('This browser has no full screen. On an iPhone, use Share, then Add to Home Screen.')`, 1],
  ['toast-name', `toast(${J(N24 + ' ' + W24 + ' accepted your request')})`, 1],
  ['share', `shareFallbackShow('https://grimwood.party/?join=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmn')`, 2],
  ['upd', `updShow('Updating the game','Getting the newest version. This only takes a moment.',.4)`, 1],
  ['load', `$('load').hidden=false;$('lt').textContent='Painting bark, leaves and stone';$('bar').firstChild.style.width='40%'`, 0],
  /* customise: every tab, the extra menu, the confirm dialog, the name box with a wide name */
  ['cust-body', `ME.name=${J(WW)};openCust('body')`, 4],
  ['cust-face', `openCust('face')`, 4],
  ['cust-clothing', `openCust('clothing')`, 4],
  ['cust-kit', `openCust('kit')`, 4],
  ['cust-feats', `openCust('feats')`, 4],
  ['cust-more', `openCust('body');custMore(true)`, 2],
  ['cust-confirm', `openCust('body');custAsk('rand')`, 2],
  /* play */
  ['play', `Net.kind='online';Net.who={n:12345,g:1234,open:999};openPlay()`, 1],
  ['play-off', `Net.kind='off';openPlay()`, 1],
  ['join', `Net.kind='online';openPlay();playView('join');$('codeIn').value='WWWW';joinMsg('Found it. Tap Join.','good',{name:${J(W24)},host:${J(N24)},n:7,max:8,mon:2,len:45})`, 1],
  ['join-err', `Net.kind='online';openPlay();playView('join');$('codeIn').value='WWWW';joinMsg('That game is full. Every place is taken, by people or bots.','bad')`, 1],
  ['open', `Net.kind='online';openPlay();playView('open');openList([{code:'ABCD',name:${J(W24)},host:${J(N24)},n:7,max:8,mon:2,len:45,at:Date.now()-120000},{code:'WXYZ',name:${J(ACC + ACC)},host:${J(EMO)},n:5,max:6,mon:2,len:45,at:Date.now()},{code:'QRST',name:'',host:${J(WW)},n:1,max:6,mon:1,len:30,at:Date.now()-900000}])`, 1],
  ['create', `Net.kind='online';SET.name=${J(W24)};hostGame(0)`, 1],
  ['solo', `hostGame(1)`, 1],
  ['adv', `Net.kind='online';hostGame(0);openAdv()`, 1],
  ['lobby-host', `${LOBBY(true)}`, 1],
  ['lobby-joined', `${LOBBY(false)}`, 1],
  ['hist', `store.set('hist',[{at:Date.now(),t:900,len:1200,w:'dawn',me:1,P:[{id:1,n:${J(WW)},ok:1,lb:[1,1,1,1],bk:[0,0,0,0],lf:90,wl:1400,at:900},{id:2,n:${J(N24)},ok:0,how:'claw',lb:[1,1,1,1],bk:[0,0,0,0],lf:0,wl:400,at:600}],M:[{id:9,n:${J(EMO)},ok:1,k:2,lf:500,ml:900}]}]);openHist()`, 1],
  /* settings: every tab */
  ['set-game', `openSet('game')`, 1],
  ['set-graphics', `openSet('graphics')`, 1],
  ['set-display', `openSet('display')`, 1],
  ['set-sound', `openSet('sound')`, 1],
  ['set-controls-gen', `ctlTab='gen';openSet('controls')`, 1],
  ['set-controls-touch', `ctlTab='touch';openSet('controls')`, 1],
  ['set-controls-kb', `ctlTab='kb';openSet('controls')`, 1],
  ['set-controls-pad', `ctlTab='pad';openSet('controls')`, 1],
  ['set-access', `openSet('access')`, 1],
  ['set-chat', `AGE.v='a';openSet('chat')`, 1],
  ['set-account', `Net.kind='online';ACCT.ready=true;ME.name=${J(WW)};ME.fc='WWWWWW';openSet('account')`, 1],
  /* friends, the player list, profiles */
  ['fr-list', `${SOCIAL};frOpen()`, 1],
  ['fr-find', `${SOCIAL};frOpen('find');PROF.dirBusy=0;dirGot({q:PROF.q,sort:PROF.sort,off:0,n:6,L:${J(NAMES)}.map((n,i)=>({id:'d'+i,fc:'DD'+i+'XYZ',name:n,ap:null,pr:i%2?{s:'night'}:null,rel:['none','fr','in','out','none','none'][i]}))})`, 1],
  ['fr-me', `${SOCIAL};ME.name=${J(WW)};profOpen('me')`, 2],
  ['fr-me-edit', `${SOCIAL};ME.name=${J(WW)};profOpen('me');PROF.edit=true;profDraw()`, 2],
  ['fr-prof', `${PROFP('none')}`, 2],
  ['fr-prof-friend', `${PROFP('fr')}`, 2],
  ['fr-prof-err', `${SOCIAL};PROF.want={id:'zz'};frOpen('prof');PROF.p={stub:1,id:'zz',name:${J(N24)}};PROF.err='This profile cannot be shown. The player may have left, or no longer be listed.';profDraw()`, 1],
  ['fr-more', `${SOCIAL};frOpen();frMore(FR.fr[0])`, 1],
  /* cards that pop up: invites, requests, achievements */
  ['nc-inv', `${SOCIAL};frInvIn({id:'f1',code:'KQ7D',name:${J(N24)},g:{ph:'night',name:${J(W24)},n:5,cap:8}});ncReq({id:'r9',fc:'RQ9XYZ',name:${J(WW)}})`, 1],
  ['ach-toast', `achToast(${ACHL})`, 2],
  ['ach-toast-group', `for(const id of ['t_dmg','n_1','s_1','t_kill','t_krev','e_wade'])ACH_BY[id]&&achToast(ACH_BY[id])`, 2],
  /* achievements: every category, a tile open, the Done filter */
  ['ach-all', `achOpen('all')`, 1],
  ['ach-cats', `achOpen();for(const b of $('achCats').children){b.click()}const t=$('achL').querySelector('.acht');t&&t.click()`, 1],
  ['ach-open', `achOpen('all');const T=[...$('achL').querySelectorAll('.acht')].sort((a,b)=>b.textContent.length-a.textContent.length)[0];T&&T.click()`, 1],
  /* what's new */
  ['news', `newsOpen()`, 1],
  ['news-note', `store.set('hist',[{t:1}]);NEWSP.seen='2000-01-01';newsPopup(true)`, 1],
  /* the age question */
  ['age', `AGE.v='';ageAsk()`, 1],
  ['age-birthday', `ageBirthday()`, 1],
  ['age-thanks', `AGE.v='m';AGE.at='2031-01-01';dlgOpen({title:'Thanks',text:'Until '+ageDay(AGE.at)+', voice chat and chat with people who are not your friends stay off. You can still play with anyone, and send messages to your friends.',buttons:[['OK','big']]})`, 1],
  /* the chat panel (the phone) and its tabs */
  ['chat-game', `${CHATSET};chpShow('game')`, 2],
  ['chat-friends', `${CHATSET};chpShow('friends')`, 2],
  ['chat-dm', `${CHATSET};chpShow('dm','f2')`, 2],
  ['chat-voice', `${CHATSET};CHP.tab='voice';chpShow('voice')`, 2],
  ['chat-person', `${CHATSET};chpShow('voice');chpPerson('p2')`, 2],
  ['chat-report', `${CHATSET};chpShow('voice');chpReport('p2')`, 2],
  ['chat-lobby', `${CHATSET};show('lobby');lobbyUI();chatButtons();vMeUI&&vMeUI()`, 2],
  /* the yes/no dialogs */
  ['dlg-remove', `${SOCIAL};frOpen();frMore(FR.fr[0]);[...$('dlgR').children].find(b=>/Remove/.test(b.textContent)).click()`, 1],
  ['dlg-block', `${PROFP('none')};blkAsk(PROF.p)`, 1],
  ['dlg-signin', `Net.kind='online';ACCT.ready=true;signinAsk()`, 1],
  ['dlg-signed', `Net.kind='online';signedIn({me:{id:'q',name:${J(N24)},fc:'QQQXYZ'}})`, 1],
  ['dlg-link', `Net.kind='online';linkShow({sc:'ABCDEFGH',ms:600e3})`, 1],
  ['dlg-forget', `accForget({id:'q',name:${J(N24)}})`, 1],
  ['dlg-friend-link', `Net.kind='online';ACCT.ready=true;frLinkLook({ok:1,fc:'ABCXYZ',name:${J(N24)},id:'zz'})`, 1],
  /* in a night: the HUD lines, the coach tip, a caption, the touch buttons, pause, how to play, results */
  ['line', `LB.line={pos:123,n:4567,est:5000,rough:0};showLine()`, 1],
  ['wait', `waitFor('Connection lost','Trying to get you back in. This can take a moment on a slow connection.')`, 1],
  /* in a night: built once per viewport, these come last (the results end it) */
  ['fr-ingame', `${GAMEN};togglePause(true);${SOCIAL};frOpen()`, 2, 1],
  ['fr-ai', `${GAMEN};togglePause(true);frOpen();const a=aiPeople()[0];a&&profOpen({ai:a.ai,name:a.name})`, 2, 1],
  ['dlg-join', `${SOCIAL};${GAME};G.setup.solo=false;LB.solo=false;frJoin('QRST',${J(N24)})`, 1, 1],
  ['dlg-leave', `${GAME};G.setup.solo=false;LB.solo=false;togglePause(true);$('bQuit').click()`, 1, 1],
  ['game-hud', `${GAMEN};say(${J(N24 + ' ' + W24 + ' was torn apart by the monster')},9);coach.on=1;coach.i=5;coach.sh=-1;coach.L=coach.L||[];coach.tick(0)`, 2, 1],
  ['game-cap', `${GAME};capShow('The first night','Stay together. Keep the fire. The monster hunts by sound, so keep quiet when it is near.');$('cap').classList.add('on')`, 2, 1],
  ['how', `${GAME};openHow(0)`, 1, 1],
  ['pause', `${GAMEN};togglePause(true)`, 1, 1],
  ['pause-online', `${GAMEN};G.setup.solo=false;LB.solo=false;togglePause(true);$('pcBox').hidden=false;$('pcCode').textContent='WWWW'`, 1, 1],
  ['end', `${GAMEN};resScene(result('people'),false)`, 3, 1],
];

const errs = [], bad = [];
let total = 0;
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
/* one page per kind of device (touch or not) and text size: each boots the game once */
const groups = [];
for (const v of VP) if (!vpOnly.length || vpOnly.includes(v[0])) { const k = v[3] + '/' + (v[4] || 0); let g = groups.find(g => g.k == k); if (!g) groups.push(g = {k, touch: v[3], big: v[4], vps: []}); g.vps.push(v) }
/* one group: boot the game once, then every viewport and screen from where a crashed try stopped */
const done = new Set();
async function runGroup(grp) {
  const ctx = await b.newContext({viewport: {width: grp.vps[0][1], height: grp.vps[0][2]}, isMobile: !!grp.touch, hasTouch: !!grp.touch, deviceScaleFactor: 1});
  const p = await ctx.newPage();
  try {
  p.setDefaultTimeout(600000);
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/favicon|ERR_FILE_NOT_FOUND|WebSocket|net::/.test(m.text()) && errs.push('console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; });
  /* the lightest renderer (layout is what is measured; a full world on a loaded machine can run out of memory) */
  await p.addInitScript(q => { localStorage.setItem('gw_q', JSON.stringify(q)) }, arg('q', 'low'));
  if (grp.big) await p.addInitScript(() => { localStorage.setItem('gw_set', JSON.stringify({txt: 2})); document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '125%' }) });
  await p.goto('file://' + resolve('index.html'), {timeout: 600000});
  await p.waitForFunction(() => window.__E, null, {timeout: 600000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) try { a.finish() } catch (e) {} r(); }))));
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  /* answer the age question (adult), no server, no first-night tips */
  await E(`if(typeof dlgClose=='function')dlgClose(true);AGE.v='a';ageSave();Net.send=()=>{};S.tut=1;${grp.touch ? `setDev('touch',1);` : ''}0`);
  await p.evaluate(FIT);
  /* the 3D view drawn tiny: on a loaded machine a full-size software-rendered frame takes seconds */
  await E(`dynScale=.04;0`);
  for (const [vn, w, h] of grp.vps) {
    await p.setViewportSize({width: w, height: h});
    await E(`if(G.phase!='menu'){paused=false;LB.solo=true;toMenu()}dispatchEvent(new Event('resize'));dynScale=.04;resize();menuScene();show('menu');tick(1/15);0`);
    for (const [sn, js, fr, inGame] of SCREENS) {
      if (!want(sn) || done.has(vn + ' ' + sn)) continue;
      const t0 = Date.now();
      /* back to the main menu, nothing else open */
      await E(`for(const f of [()=>{$('load').hidden=true},()=>updHide(),()=>{$('toast').hidden=true},()=>capHide(),()=>{$('cap').hidden=true},()=>skipBtn(0),()=>shareFallbackHide(),()=>dlgClose(true),()=>custMore(false),
        ()=>{if(G.phase!='menu'&&(!${inGame ? 1 : 0}||G.phase=='res')){paused=false;LB.solo=true;toMenu()}},()=>{paused=false},()=>{if(MENU.mode=='cust')closeCust()},()=>{$('how').hidden=true;$('edit').hidden=true;$('adv').hidden=true},()=>{waiting=0;clearInterval(waitFor.t)},
        ()=>frClose(true),()=>achClose(),()=>newsClose(),()=>chpClose(),()=>{for(const n of [...NC.list])ncDrop(n.id)},()=>{CHAT.L.length=0;$('chF').textContent=''},()=>{ACHP.q.length=0;$('achT').hidden=true;ACHP.cur=null},()=>{$('set').hidden=true},()=>{$('pause').hidden=true},
        ()=>{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()},()=>{Net.kind='off';if(G.phase=='menu'){LB.players=[];show('menu')}else show(null)}])try{f()}catch(e){}0`);
      const res = await E(`try{${js};for(let i=0;i<${inGame ? fr : 0};i++)tick(1/15);'ok'}catch(e){'ERR '+e.message}`);
      done.add(vn + ' ' + sn);
      if (res != 'ok') { bad.push(`${vn} ${sn}: could not open (${res})`); console.log(`  ${vn.padEnd(9)} ${sn.padEnd(18)} COULD NOT OPEN: ${res}`); continue }
      await settle(); await p.waitForTimeout(80); await settle();
      const found = await p.evaluate(() => window.__fit());
      total++;
      for (const f of found) bad.push(`${vn} ${sn}: ${f}`);
      console.log(`  ${vn.padEnd(9)} ${sn.padEnd(18)} ${String(((Date.now() - t0) / 1000).toFixed(1)).padStart(5)}s ${found.length ? found.length + ' OFFENDERS\n      ' + found.join('\n      ') : 'ok'}`);
      if (found.length || allShots) await p.screenshot({path: `${out}/${vn}-${sn}.png`, timeout: 600000}).catch(e => console.log('    (no screenshot: ' + e.message.split('\n')[0] + ')'));
    }
  }
  } finally { await ctx.close().catch(() => {}) }
}
for (const grp of groups) {
  /* Chromium can be killed on a loaded machine ("Target crashed"): open the page again and go on from there */
  for (let tries = 0; ; tries++) {
    try { await runGroup(grp); break }
    catch (e) {
      if (tries >= 2 || !/crash|closed|Target/i.test(e.message)) throw e;
      console.log(`  (the page was lost: ${e.message.split('\n')[0]}; opening it again)`);
    }
  }
}
await b.close();
console.log(`\n${total} screens checked, ${bad.length} offenders`);
if (errs.length) { console.error('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
if (bad.length) { console.log('UI FIT FAILED'); process.exit(1); }
console.log('ui fit ok');

/* ---------- the check, run in the page ---------- */
function FIT() {
  window.__fit = () => {
    const W = innerWidth, H = innerHeight, out = [];
    /* the safe area (the notch, the home bar) */
    const pr = document.createElement('div');
    pr.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.append(pr); const ps = getComputedStyle(pr), SA = {l: parseFloat(ps.paddingLeft), r: W - parseFloat(ps.paddingRight), t: parseFloat(ps.paddingTop), b: H - parseFloat(ps.paddingBottom)}; pr.remove();
    const CS = new Map(), cs = e => { let s = CS.get(e); if (!s) CS.set(e, s = getComputedStyle(e)); return s };
    const shown = e => { for (let x = e; x && x != document.documentElement; x = x.parentElement) { if (x.hidden) return false; const s = cs(x); if (s.display == 'none' || +s.opacity < .05 || s.contentVisibility == 'hidden') return false } return cs(e).visibility != 'hidden' };
    const scrolls = v => v == 'auto' || v == 'scroll';
    const name = e => { const p = []; for (let x = e; x && x != document.body && p.length < 3; x = x.parentElement) { p.unshift(x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className == 'string' && x.className.trim() ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); if (x.id) break } return p.join('>') };
    const R = r => `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right - r.left)}x${Math.round(r.bottom - r.top)}`;
    const boxy = e => { const s = cs(e); if (s.display == 'inline' && e.tagName != 'BUTTON') return false; const bg = s.backgroundColor.match(/[\d.]+/g); if (s.backgroundImage != 'none' || bg && (bg.length < 4 || +bg[3] > .08)) return true; return ['Top', 'Right', 'Bottom', 'Left'].filter(k => parseFloat(s['border' + k + 'Width']) > 0 && !/rgba\(.*, 0\)|transparent/.test(s['border' + k + 'Color'])).length >= 3 };
    const ellipsis = e => { for (let x = e; x && x != document.body; x = x.parentElement) { const s = cs(x); if (s.textOverflow == 'ellipsis' && s.overflowX != 'visible') return true; if (s.display != 'inline') return false } return false };
    const clamped = e => { for (let x = e; x && x != document.body; x = x.parentElement) { const s = cs(x); if (s.webkitLineClamp && s.webkitLineClamp != 'none') return true; if (s.display != 'inline') return false } return false };
    const seen = new Set();
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      if (!n.data.trim()) continue;
      const p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|OPTION|NOSCRIPT|TEXTAREA|TITLE)$/.test(p.tagName) || p.closest('#c,canvas,select,[data-fit-skip]') || !shown(p)) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const rs = [...rg.getClientRects()].filter(r => r.width > .5 && r.height > .5); if (!rs.length) continue;
      /* a line's rect is the font's whole content area (taller than the letters): keep its em box, where the ink is */
      const fs = parseFloat(cs(p).fontSize) || 14, cut = r => Math.max(0, (r.height - fs) / 2);
      const u = {left: Math.min(...rs.map(r => r.left)), right: Math.max(...rs.map(r => r.right)), top: Math.min(...rs.map(r => r.top + cut(r))), bottom: Math.max(...rs.map(r => r.bottom - cut(r)))};
      /* screen-reader-only text (clipped to a pixel) */
      if (cs(p).clip != 'auto' && cs(p).position == 'absolute' || p.closest('.sr,.vh,.sronly')) continue;
      const txt = '"' + n.data.trim().slice(0, 24) + '"';
      /* a line that ends with an ellipsis shows only what fits its box */
      const ell = ellipsis(p) && (() => { let x = p; while (cs(x).display == 'inline') x = x.parentElement; return x.getBoundingClientRect() })();
      if (ell) { u.left = Math.max(u.left, ell.left); u.right = Math.min(u.right, ell.right) }
      /* and a block clamped to a few lines (-webkit-line-clamp) only its first lines */
      const clp = clamped(p) && (() => { let x = p; while (cs(x).display == 'inline') x = x.parentElement; return x.getBoundingClientRect() })();
      if (clp) { u.top = Math.max(u.top, clp.top); u.bottom = Math.min(u.bottom, clp.bottom) }
      /* 1. the element that lays this text out: its own box must hold it */
      let blk = p; while (blk && blk != document.body && cs(blk).display == 'inline' && blk.tagName != 'BUTTON') blk = blk.parentElement;
      if (blk && blk != document.body && !seen.has(blk)) {
        seen.add(blk);
        const s = cs(blk);
        /* taller only counts past the slack of a tight line height (the letters still fit; see the em box below) */
        const ox = blk.scrollWidth - blk.clientWidth, oy = blk.scrollHeight - blk.clientHeight;
        if (ox > 1 && !scrolls(s.overflowX) && !ellipsis(p) && blk.clientWidth > 0) out.push(`${name(blk)} ${txt} text wider than its box: ${blk.scrollWidth} > ${blk.clientWidth}`);
        else if (oy > Math.max(2, parseFloat(s.fontSize) * .3) && !scrolls(s.overflowY) && !clamped(p) && blk.clientHeight > 0 && s.overflowY != 'visible') out.push(`${name(blk)} ${txt} text taller than its box: ${blk.scrollHeight} > ${blk.clientHeight}`);
      }
      /* 2. clipped by a parent, or outside the nearest box around it (up to a scrolling list: what is out of its
         view scrolls into it) */
      let inScroll = false, boxDone = false, found = false;
      for (let a = p; a && a != document.body; a = a.parentElement) {
        const s = cs(a), r = a.getBoundingClientRect();
        const sx = scrolls(s.overflowX), sy = scrolls(s.overflowY);
        const outX = u.left < r.left - 1 || u.right > r.right + 1, tY = Math.max(1, fs * .1), outY = u.top < r.top - tY || u.bottom > r.bottom + tY;   // letters leave a little room in their em box
        if (!found && !boxDone && boxy(a) && r.width > 0) {
          boxDone = true;
          if ((outX && !sx && !(ellipsis(p) && a.contains(p))) || (outY && !sy && !clamped(p))) { out.push(`${name(p)} ${txt} outside its box ${name(a)}: text ${R(u)} box ${R(r)}`); found = true }
        }
        /* a fade at a clipping edge (mask) is meant: the oldest chat lines fade out there */
        if (s.maskImage && s.maskImage != 'none' || s.webkitMaskImage && s.webkitMaskImage != 'none') { inScroll = true; break }
        if (s.overflowX != 'visible' || s.overflowY != 'visible') {
          if (!found && ((outX && !sx && s.overflowX != 'visible' && !ellipsis(p)) || (outY && !sy && s.overflowY != 'visible' && !clamped(p)))) { out.push(`${name(p)} ${txt} cut off by ${name(a)}: text ${R(u)} clip ${R(r)}`); found = true }
          if (sx || sy) { inScroll = true; break }
        }
        if (s.position == 'fixed') break;
      }
      /* 3. on the screen, clear of the notch */
      if (!inScroll && !found && (u.left < SA.l - 1 || u.right > SA.r + 1 || u.top < SA.t - 1 || u.bottom > SA.b + 1)) out.push(`${name(p)} ${txt} off the screen: text ${R(u)} screen ${Math.round(SA.r - SA.l)}x${Math.round(SA.b - SA.t)}`);
    }
    return [...new Set(out)];
  };
}
