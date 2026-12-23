// No text ever runs outside its box, and no pop-up lies over another or over a control (owner message 98).
// Boots the game ONCE, headlessly (window.__T: frames are driven by hand), and opens every screen and pop-up it has,
// filled with stress strings (long names with no spaces, wide letters, accents, emoji, the longest real labels).
// Each one is opened once per kind of device (keyboard, touch) and then measured in place at every screen size and
// both text sizes, by resizing the page: nothing is reloaded. Every piece of visible text is checked:
//   - an element whose text is wider/taller than its box (scrollWidth/scrollHeight beyond clientWidth/clientHeight)
//     where the box neither scrolls nor ends the line with an ellipsis (or clamps its lines);
//   - text drawn outside the nearest box it sits in (a card, dialog, button, chip: anything with a background or a
//     border), or cut off by a parent that hides its overflow;
//   - text outside the viewport (inside the safe area), unless it sits in a scrolling list;
//   - text half covered by something else, or two texts drawn over each other;
//   - a pop-up of the night (achievement card, invite, toast, tip, message) over a button, the map or another pop-up.
// Prints each offender with screen, viewport, selector, text and sizes; saves a screenshot of each screen that has
// one (or of every screen with "shots", or "shots=pp390,pl667L" at those sizes); exits non-zero on any offender or page error.
// Usage: node scripts/test-ui-fit.mjs [outDir] [vp=dt1920,pp390L,...] [only=lobby,fr-...] [shots[=vp,...]]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') && process.argv[2] != 'shots' ? process.argv[2] : '.ui-fit'); mkdirSync(out, {recursive: true});
const allShots = process.argv.includes('shots'), shotVp = (process.argv.find(a => a.startsWith('shots=')) || '').slice(6).split(',').filter(Boolean);
/* [name, width, height, touch, safe area (left, top, right, bottom) of a phone with a notch]. Each is measured with
   Text size Normal and Large (Large: the game's own setting and a browser with bigger text, root font 125%; its
   name gets an L) */
const VP0 = [
  ['dt1920', 1920, 1080, 0], ['dt1280', 1280, 720, 0], ['tab1024', 1024, 768, 0],
  ['pp390', 390, 844, 1, [0, 47, 0, 34]], ['pp360', 360, 640, 1], ['pl844', 844, 390, 1, [47, 0, 47, 21]], ['pl667', 667, 375, 1], ['pl640', 640, 360, 1],
];
const VP = VP0.flatMap(v => [[v[0], v[1], v[2], v[3], 0, v[4]], [v[0] + 'L', v[1], v[2], v[3], 1, v[4]]]);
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
const GAME = `if(G.phase=='menu'){SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<40&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;buildTouch();window.__hunter=G.me.id}document.body.classList.remove('cine')`;
const GAMEN = `${GAME};for(const [i,e] of G.ents.entries())if(e!==G.me)e.name=${J(NAMES)}[i%${NAMES.length}];G.me.name=${J(WW)}`;
/* the same night with other people in it: chat and the mic have their buttons */
const NIGHTON = `${GAMEN};Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.host=true;LB.solo=false;G.setup.solo=false;LB.players=[{id:'me1',name:${J(WW)}},{id:'p2',name:${J(N24)},fc:'ABCDEF'},{id:'p3',name:${J(EMO)},fc:'GHJKMN'}];CHAT.code='K7QX';VC.live=true;vMeUI();chatButtons()`;
/* messages on the phone */
const LINES = `${SOCIAL};CHAT.L.length=0;for(const o of [{id:'p2',name:${J(N24)},x:${J(LONGW)},st:'ok'},{me:1,id:'me1',name:'Al',x:'Where are you?',st:'err',err:'Not sent: no answer from the server.'},{id:'p3',name:${J(EMO)},x:${J(W24 + ' ' + W24)},k:'dead',st:'ok'},{id:'p2',name:${J(N24)},x:'It is by the barn. Do not run.',st:'ok'}])CHAT.L.push({k:'all',n:Math.random(),at:Date.now(),...o});
  DM.L=DM.L||{};dmPut('f2',{me:0,x:${J(LONGW.slice(0, 120))},at:Date.now(),mid:'n1',st:'ok'})`;
/* the coach's tip number i, whatever has been done already */
const TIP = i => `coach.start();coach.i=${i};coach.sh=-1;coach.ok=0;coach.tick(0);coach.on=1`;
/* the prompt at the bottom (what a key does), and the bar under it */
const PRT = t => `hud(.1);$('prt').textContent=${J(t)};$('use').hidden=false`;
/* the card over the sunset, with Skip */
const SUNSET = `$('hud').hidden=true;$('touch').hidden=true;$('pz').hidden=true;$('mwC').hidden=false;$('mwC').classList.add('on');skipBtn(1,()=>{})`;
/* a teammate's line, over someone at the top right corner of the screen */
const ASKAT = `q._w=q.offsetWidth/2;q._h=q.offsetHeight;askPut(q,innerWidth,0);window.onresize=()=>{q._w=q.offsetWidth/2;q._h=q.offsetHeight;askPut(q,innerWidth,0)}`;
/* the longest name of an achievement, and its text */
const ACHL = `ACH.slice().sort((a,b)=>(b.name+b.d).length-(a.name+a.d).length)[0]`;

/* the screens: [name, js that opens it, hud frames, in a night?, only on 0 keyboard / 1 touch] (each starts from the main
   menu, or from the running night, with nothing else open) */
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
  ['open', `Net.kind='online';openPlay();playView('open');openList(LB.list=[{code:'ABCD',name:${J(W24)},host:${J(N24)},n:7,max:8,mon:2,len:45,at:Date.now()-120000},{code:'WXYZ',name:${J(ACC + ACC)},host:${J(EMO)},n:5,max:6,mon:2,len:45,at:Date.now()},{code:'QRST',name:'',host:${J(WW)},n:1,max:6,mon:1,len:30,at:Date.now()-900000}])`, 1],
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
  ['set-voice', `AGE.v='a';openSet('voice')`, 1],
  ['set-notify', `openSet('notify')`, 1],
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
  ['ach-toast-secret', `achToast(ACH.filter(a=>a.hid).sort((a,b)=>b.name.length-a.name.length)[0])`, 2],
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
  /* who the monster is, in the lobby (96g) */
  ['lobby-mwho', `${LOBBY(true)};SET.mon=2;SET.who='pick';SET.pick=['dx0','dx1'];LB.players.forEach((p,i)=>{p.pid='d'+p.id});lobbyUI()`, 1],
  ['wait', `waitFor('Connection lost','Trying to get you back in. This can take a moment on a slow connection.')`, 1],
  /* in a night: built once per viewport, these come last (the results end it) */
  ['fr-ingame', `${GAMEN};togglePause(true);${SOCIAL};frOpen()`, 2, 1],
  ['fr-ai', `${GAMEN};togglePause(true);frOpen();const a=aiPeople()[0];a&&profOpen({ai:a.ai,name:a.name})`, 2, 1],
  ['dlg-join', `${SOCIAL};${GAME};G.setup.solo=false;LB.solo=false;frJoin('QRST',${J(N24)})`, 1, 1],
  ['dlg-leave', `${GAME};G.setup.solo=false;LB.solo=false;togglePause(true);$('bQuit').click()`, 1, 1],
  /* the night's own words: the line in the middle, the coach's tip, what the keys do */
  ['game-hud', `${GAMEN};say(${J(N24 + ' ' + W24 + ' was torn apart by the monster')},9);${TIP(5)};${PRT('Hold to tie off your wound. One arm makes it slow')}`, 0, 1],
  ['game-slow', `${GAMEN};say('Running slowly? Lower the graphics: pause, Settings, Graphics.',9);${TIP(2)}`, 1, 1],
  /* everything at once on a phone: chat and the mic, a tip, an achievement, an invite, a toast, the host gone quiet */
  ['game-ach', `${NIGHTON};achToast(${ACHL})`, 1, 1],
  ['game-ach-group', `${NIGHTON};for(const id of ['t_dmg','n_1','s_1','t_kill','t_krev','e_wade'])ACH_BY[id]&&achToast(ACH_BY[id])`, 1, 1],
  ['game-ach-tip', `${NIGHTON};${TIP(5)};achToast(${ACHL});say('You joined the night. Find the others.',9)`, 1, 1],
  ['game-toast', `${NIGHTON};toast('This browser has no full screen. On an iPhone, use Share, then Add to Home Screen.');say('Stay alive until dawn.',9)`, 1, 1],
  ['game-stall', `${NIGHTON};$('stall').textContent='Still waiting for the host. If they do not come back, someone else takes over the game.';$('stall').hidden=false;achToast(${ACHL})`, 1, 1],
  ['game-inv', `${NIGHTON};${SOCIAL};frInvIn({id:'f1',code:'KQ7D',name:${J(N24)},g:{ph:'night',name:${J(W24)},n:5,cap:8}});ncReq({id:'r9',fc:'RQ9XYZ',name:${J(WW)}});achToast(${ACHL});toast(${J(WW + ' accepted your request')});say('Stay alive until dawn.',9)`, 1, 1],
  ['game-ask', `${NIGHTON};askHud();const q=ASKUI.el;q.innerHTML='${N24.slice(0, 14)} asks for your flashlight · <b>Use</b> give · <b>Drop</b> no (12)';q.style.opacity=1;${ASKAT}`, 1, 1],
  ['game-ground', `${GAMEN};groundHudEls();GH.el.hidden=false;GH.el.querySelector('b').textContent='You cannot stand';GH.el.querySelector('span').textContent='Your leg will not take your weight. Crawl';if(TOUCH)GH.btn.hidden=false;achToast(${ACHL})`, 0, 1],
  ['game-talk', `${NIGHTON};VC.live=true;VC.talk=true;for(const id of ['p2','p3'])VC.peers.set(id,{id,talk:1,rule:'near',pc:{connectionState:'connected'},g:1});vMeUI();VC.peers.clear()`, 1, 1],
  /* the phone in your hand (96h): a glance, held up, writing, a friend's private message, the controller's texts */
  ['phone-glance', `${NIGHTON};${LINES};PH.st='peek';PH.peekT=99;PH.slide=0;phWake();phDraw()`, 1, 1],
  ['phone-up', `${NIGHTON};${LINES};DM.unread={f2:1};PH.st='up';PH.slide=0;phWake();phDraw()`, 1, 1],
  ['phone-type', `${NIGHTON};${LINES};phOpen('type');PH.slide=0;$('phI').value=${J(LONGW.slice(0, 70) + ' ' + W24)};phDraw()`, 1, 1],
  ['phone-dm', `${NIGHTON};${LINES};PH.st='up';PH.slide=0;phThread('f2');phErr('Not sent: that looks like a phone number. Personal details stay out of chat, to keep everyone safe.');phWake()`, 1, 1],
  ['phone-pad', `${NIGHTON};${LINES};setDev('pad',1);PH.st='up';PH.slide=0;phWake();phDraw()`, 1, 1, 0],
  ['chat-quick', `${NIGHTON};chatQuick(true);$('chQh').textContent='Not sent: that looks like a phone number. Personal details stay out of chat, to keep everyone safe.'`, 1, 1, 0],
  /* the monster: its map, its life, its buttons, the same pop-ups */
  ['mon-hud', `${GAMEN};G.me=G.ents.find(e=>e.mon);S.x.roar=1;S.x.view=1;buildTouch();hud(.2);say(${J(N24 + ' ' + W24 + ' got away')},9);${TIP(0)};achToast(${ACHL})`, 1, 1],
  ['mon-hold', `${GAMEN};G.me=G.ents.find(e=>e.mon);buildTouch();hud(.2);${PRT('Slam them down. Right click: throw. Left shift: finish. Backspace: let go')};toast('Monsters do not talk. Your roar is your only voice tonight.')`, 0, 1],
  /* the sunset and the sunrise: who the monster is (96g), the captions, Skip */
  ['sunset-one', `${GAME};mwCardFill([{k:'friend',n:${J(WW)}}]);${SUNSET}`, 0, 1],
  ['sunset-two', `${GAME};mwCardFill([{k:'friend',n:${J(WW)},away:1},{k:'stranger',n:${J(N24.slice(0, 14))}}]);${SUNSET}`, 0, 1],
  ['sunset-you', `${GAME};mwCardFill([{k:'you',n:'Al'}]);${SUNSET}`, 0, 1],
  ['sunset-ai', `${GAME};mwCardFill([{k:'ai'},{k:'ai'}]);${SUNSET}`, 0, 1],
  ['game-cap', `${GAME};$('hud').hidden=true;$('touch').hidden=true;$('pz').hidden=true;capShow('The first night','Stay together. Keep the fire. The monster hunts by sound, so keep quiet when it is near.');$('cap').classList.add('on');skipBtn(1,()=>{})`, 0, 1],
  ['edit', `${GAME};openEdit()`, 0, 1, 1],
  ['rot', `${GAMEN};$('rot').hidden=false;$('rot').style.opacity=1`, 0, 1, 1],
  ['how', `${GAME};openHow(0)`, 1, 1],
  ['pause', `${GAMEN};togglePause(true)`, 1, 1],
  ['how-monster', `${GAME};G.me=G.ents.find(e=>e.mon);openHow(1)`, 1, 1],
  ['pause-online', `${NIGHTON};togglePause(true);$('pcBox').hidden=false;$('pcCode').textContent='WWWW';{const L=[{k:'friend',n:${J(WW)},away:1},{k:'stranger',n:${J(N24.slice(0, 14))}}];for(const [i,a] of [['pwho','pinfo'],['ewho','es']]){const w=mwLine(i,$(a));w.hidden=false;delete w.dataset.k;mwWrite(w,L)}};chatButtons()`, 1, 1],
  ['pause-ach', `${NIGHTON};togglePause(true);achToast(${ACHL})`, 1, 1],
  ['end', `${GAMEN};resScene(result('people'),false)`, 3, 1],
  ['end-online', `${NIGHTON};resScene(result('people'),false);{const L=[{k:'friend',n:${J(WW)},away:1},{k:'stranger',n:${J(N24.slice(0, 14))}}];for(const [i,a] of [['pwho','pinfo'],['ewho','es']]){const w=mwLine(i,$(a));w.hidden=false;delete w.dataset.k;mwWrite(w,L)}};VC.live=true;vMeUI();chatButtons();achToast(${ACHL})`, 3, 1],
];

const errs = [], bad = [];
let total = 0;
const launch = () => chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
let b = await launch();
const vps = VP.filter(v => !vpOnly.length || vpOnly.includes(v[0]));
const devs = [0, 1].filter(t => vps.some(v => v[3] == t));
/* everything closed, back on the main menu (a night goes on: the next screen of the night uses it) */
const RESET = night => `for(const f of [()=>{$('load').hidden=true},()=>updHide(),()=>{$('toast').hidden=true},()=>{$('stall').hidden=true},()=>{capHide();$('cap').hidden=true},()=>skipBtn(0),()=>shareFallbackHide(),()=>dlgClose(true),()=>custMore(false),
  ()=>{MW.hold=1;$('mwC').hidden=true;$('mwC').classList.remove('on')},()=>{if(CHAT.quick)chatQuick(false)},()=>{PH.st='down';PH.slide=1;PH.sv=0;PH.thread=null;$('ph').hidden=true;document.body.classList.remove('phpk')},()=>{VC.live=false;VC.talk=false;$('vB').hidden=true;$('vT').textContent='';$('chT').hidden=true},
  ()=>{$('msg').style.opacity=0;$('tip').hidden=true;coach.on=0},()=>{$('tcue')&&$('tcue').classList.remove('on')},()=>{if(GH.el){GH.el.hidden=true;GH.btn.hidden=true}},()=>{window.onresize=null;if(ASKUI.el)ASKUI.el.style.opacity=0},()=>{$('rot').hidden=true;$('edit').hidden=true},
  ()=>{const h=G.ents&&G.phase=='play'&&G.ents.find(e=>window.__hunter==e.id);if(h)G.me=h},
  ()=>{if(G.phase!='menu'&&(!${night ? 1 : 0}||G.phase=='res')){paused=false;LB.solo=true;Net.kind='off';toMenu()}},()=>{paused=false},()=>{if(MENU.mode=='cust')closeCust()},()=>{$('how').hidden=true;$('adv').hidden=true},()=>{waiting=0;clearInterval(waitFor.t)},
  ()=>frClose(true),()=>achClose(),()=>newsClose(),()=>chpClose(),()=>{for(const n of [...NC.list])ncDrop(n.id);$('nc').textContent=''},()=>{CHAT.L.length=0;CHAT.unread=0;$('chF').textContent=''},()=>{ACHP.q.length=0;$('achT').hidden=true;ACHP.showing=0;clearTimeout(ACHP.tT)},()=>{$('set').hidden=true},()=>{$('pause').hidden=true},
  ()=>{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()},()=>{Net.kind='off';LB.code='';LB.in=false;if(G.phase=='menu'){LB.players=[];show('menu')}else{G.setup.solo=true;LB.solo=true;show(null);buildTouch();hud(.1)}},()=>{for(const e of document.querySelectorAll('.ui,.ui *'))if(e.scrollTop)e.scrollTop=0}])try{f()}catch(e){}0`;
const done = new Set();
/* the whole run in one page, from where a crashed try stopped */
async function run() {
  if (!b.isConnected()) b = await launch();
  const ctx = await b.newContext({viewport: {width: vps[0][1], height: vps[0][2]}, deviceScaleFactor: 1});
  const p = await ctx.newPage();
  try {
  p.setDefaultTimeout(600000);
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/favicon|ERR_FILE_NOT_FOUND|WebSocket|net::/.test(m.text()) && errs.push('console: ' + m.text()));
  await p.addInitScript(() => {
    window.__T = 1;
    /* the lightest renderer (layout is what is measured) */
    localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}');
    /* while a screen is measured its time stands still: a card that goes away by itself waits until we are done */
    const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window), Q = new Map();
    window.__hold = v => { window.__held = v; if (!v) { const L = [...Q.values()]; Q.clear(); for (const f of L) try { f() } catch (e) {} } };
    window.setTimeout = (f, d, ...a) => { if (typeof f != 'function' || !(d >= 1000)) return st(f, d, ...a); const id = st(() => { if (window.__held) Q.set(id, () => f(...a)); else f(...a) }, d); return id };
    window.clearTimeout = id => { Q.delete(id); ct(id) };
  });
  await p.goto('file://' + resolve('index.html'), {timeout: 600000});
  await p.waitForFunction(() => window.__E, null, {timeout: 600000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  /* let the page lay out and its small placement timers run, then end every animation */
  const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) try { a.finish() } catch (e) {} r() }))));
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  /* no server, no first-night card, the 3D view tiny and not composited (a software-drawn frame takes seconds) */
  await E(`if(typeof dlgClose=='function')dlgClose(true);AGE.v='a';ageSave();Net.send=()=>{};S.tut=1;hostWatch=()=>{};vTick=()=>{};dynScale=.04;$('c').style.visibility='hidden';0`);
  await p.evaluate(FIT);
  for (const [sn, js, fr, inGame, dev] of SCREENS) {
    if (!want(sn)) continue;
    for (const t of devs) {
      const L = vps.filter(v => v[3] == t && !done.has(v[0] + ' ' + sn)); if (!L.length || dev != null && dev != t) continue;
      const t0 = Date.now(), notes = [];
      await p.setViewportSize({width: L[0][1], height: L[0][2]});
      await p.evaluate(() => window.__hold(false));
      await E(`setDev('${t ? 'touch' : 'kb'}',1);0`); await E(RESET(inGame));
      const res = await E(`try{${js};for(let i=0;i<${inGame ? fr : 0};i++)hud(1/15);'ok'}catch(e){'ERR '+e.message+' '+String(e.stack).split('\\n')[1]}`);
      if (res != 'ok') { for (const v of L) done.add(v[0] + ' ' + sn); bad.push(`${sn}: could not open (${res})`); console.log(`  ${sn.padEnd(18)} COULD NOT OPEN: ${res}`); continue }
      await settle(); await p.waitForTimeout(260);
      await p.evaluate(() => window.__hold(true));
      for (const [vn, w, h, , big, sa] of L) {
        await p.setViewportSize({width: w, height: h});
        await p.evaluate(([big, sa]) => { const r = document.documentElement; r.style.fontSize = big ? '125%' : ''; ['l', 't', 'r', 'b'].forEach((k, i) => sa ? r.style.setProperty('--s' + k, sa[i] + 'px') : r.style.removeProperty('--s' + k)) }, [big, sa || null]);
        await E(`S.txt=${big ? 2 : 1};accApply();0`);
        /* what small timers do every 200 ms, at once; no waiting for frames (a busy machine draws few of them) */
        await E(`puTick();if(!$('ph').hidden){PH.geo=null;PH.tbAt=0;cancelAnimationFrame(PH.raf);PH.raf=0;PH.last=performance.now();phFrame(PH.last);const M=$('phM');M.style.transform=M.style.transform.replace(/ rotate.*/,'');cancelAnimationFrame(PH.raf);PH.raf=0;$('phL').scrollTop=1e6}PUP.c=null;window.onresize&&window.onresize();0`);   // (the phone held straight: a tilted box cannot be measured)
        const found = await p.evaluate(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) try { a.finish() } catch (e) {} return window.__fit() });
        total++; done.add(vn + ' ' + sn);
        for (const f of found) bad.push(`${vn} ${sn}: ${f}`);
        if (found.length) notes.push(`    ${vn}: ${found.length} OFFENDERS\n      ` + found.join('\n      '));
        if (found.length || allShots || shotVp.includes(vn)) await p.screenshot({path: `${out}/${sn}-${vn}.png`, timeout: 600000}).catch(e => console.log('    (no screenshot: ' + e.message.split('\n')[0] + ')'));
      }
      console.log(`  ${sn.padEnd(18)} ${t ? 'touch' : 'keys '} ${String(((Date.now() - t0) / 1000).toFixed(1)).padStart(5)}s ${notes.length ? '\n' + notes.join('\n') : 'ok'}`);
    }
  }
  } finally { await ctx.close().catch(() => {}) }
}
/* Chromium can be killed on a loaded machine ("Target crashed"): open the page again and go on from there */
for (let tries = 0; ; tries++) {
  try { await run(); break }
  catch (e) {
    if (tries >= 4 || !/crash|closed|Target/i.test(e.message)) throw e;
    await new Promise(r => setTimeout(r, 20000));
    console.log(`  (the page was lost: ${e.message.split('\n')[0]}; opening it again)`);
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
    /* the safe area (the notch, the home bar): the page's own variables, which the test sets for a notched phone */
    const rs0 = getComputedStyle(document.documentElement), px = k => parseFloat(rs0.getPropertyValue(k)) || 0;
    const SA = {l: px('--sl'), r: W - px('--sr'), t: px('--st'), b: H - px('--sb')};
    const CS = new Map(), cs = e => { let s = CS.get(e); if (!s) CS.set(e, s = getComputedStyle(e)); return s };
    const shown = e => { for (let x = e; x && x != document.documentElement; x = x.parentElement) { if (x.hidden) return false; const s = cs(x); if (s.display == 'none' || +s.opacity < .05 || s.contentVisibility == 'hidden') return false } return cs(e).visibility != 'hidden' };
    const scrolls = v => v == 'auto' || v == 'scroll';
    const name = e => { const p = []; for (let x = e; x && x != document.body && p.length < 3; x = x.parentElement) { p.unshift(x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className == 'string' && x.className.trim() ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); if (x.id) break } return p.join('>') };
    const R = r => `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right - r.left)}x${Math.round(r.bottom - r.top)}`;
    const boxy = e => { const s = cs(e); if (s.display == 'inline' && e.tagName != 'BUTTON') return false; const bg = s.backgroundColor.match(/[\d.]+/g); if (s.backgroundImage != 'none' || bg && (bg.length < 4 || +bg[3] > .08)) return true; return ['Top', 'Right', 'Bottom', 'Left'].filter(k => parseFloat(s['border' + k + 'Width']) > 0 && !/rgba\(.*, 0\)|transparent/.test(s['border' + k + 'Color'])).length >= 3 };
    const ellipsis = e => { for (let x = e; x && x != document.body; x = x.parentElement) { const s = cs(x); if (s.textOverflow == 'ellipsis' && s.overflowX != 'visible') return true; if (s.display != 'inline') return false } return false };
    const clamped = e => { for (let x = e; x && x != document.body; x = x.parentElement) { const s = cs(x); if (s.webkitLineClamp && s.webkitLineClamp != 'none') return true; if (s.display != 'inline') return false } return false };
    const seen = new Set(), texts = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      if (!n.data.trim()) continue;
      const p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|OPTION|NOSCRIPT|TEXTAREA|TITLE)$/.test(p.tagName) || p.closest('#c,canvas,select,[data-fit-skip],.phpk .phsk,.phpk .phc') || !shown(p)) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const rs = [...rg.getClientRects()].filter(r => r.width > .5 && r.height > .5); if (!rs.length) continue;
      /* a line's rect is the font's whole content area (taller than the letters): keep its em box, where the ink is */
      const fs = parseFloat(cs(p).fontSize) || 14, cut = r => Math.max(0, (r.height - fs) / 2);
      const u = {left: Math.min(...rs.map(r => r.left)), right: Math.max(...rs.map(r => r.right)), top: Math.min(...rs.map(r => r.top + cut(r))), bottom: Math.max(...rs.map(r => r.bottom - cut(r)))};
      /* (skipped above: the phone's soft keys and writing line during a glance, when it is only half lifted) */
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
      if (!found) texts.push({p, txt, rs});
      /* a plain word is never broken in the middle ("Tw" / "o"); made-up long names may be.
         (Not checked on the Customize page's kit cards, which are being remade.) */
      if (!p.closest('.kitg')) for (const c of p.childNodes) if (c.nodeType == 3) for (const m of c.data.matchAll(/(?<![\p{L}\p{N}])\p{Lu}?\p{Ll}{1,12}(?![\p{L}\p{N}])/gu)) {
        const g = document.createRange(); g.setStart(c, m.index); g.setEnd(c, m.index + m[0].length);
        const L = [...g.getClientRects()].filter(r => r.width > .5); if (L.length > 1 && L[L.length - 1].top > L[0].top + 2) out.push(`${name(p)} ${txt} breaks the word ${m[0]}`);
      }
    }
    for (const e of document.querySelectorAll('#pcCode,#code')) if (shown(e) && e.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(e); const L = [...g.getClientRects()].filter(r => r.width > .5); if (L.length > 1 && L[L.length - 1].top > L[0].top + 2) out.push(`${name(e)} "${e.textContent}" is on two lines`) }
    /* a code's box shows all its letters (other fields scroll as you write) */
    const ci = document.getElementById('codeIn'); if (ci && shown(ci) && ci.scrollWidth > ci.clientWidth + 1) out.push(`#codeIn "${ci.value}" wider than its box: ${ci.scrollWidth} > ${ci.clientWidth}`);
    /* 4. half covered by something else, or two texts over each other. What is under each point, painted or not by
       pointer-events; a text wholly under a panel is simply behind it, and what a list scrolls away is not covered */
    const all = document.createElement('style'); all.textContent = '*{pointer-events:auto!important}'; document.head.append(all);
    const night = G_night(), passing = night ? '#chP' : '#toast,#achT,#nc,#stall,#chP,#chF.menus';   // (in the menus these pass over the page; the chat panel slides in over it)
    const hasText = (e, x, y) => { for (const c of e.childNodes) if (c.nodeType == 3 && c.data.trim()) { const g = document.createRange(); g.selectNodeContents(c); const f = parseFloat(getComputedStyle(e).fontSize) || 14; for (const r of g.getClientRects()) { const k = Math.max(0, (r.height - f) / 2); if (x > r.left && x < r.right && y > r.top + k && y < r.bottom - k) return true } } return false };
    const coverAt = (p, x, y) => {
      for (const h of document.elementsFromPoint(x, y)) {
        if (h == p || h.contains(p) || p.contains(h)) return null;
        if (h.closest('.phx,.phgl,.phv,.phled,#c') || h.closest(passing) || +getComputedStyle(h).opacity < .05) continue;
        if (getComputedStyle(h).position != 'sticky' && !h.closest('.cmenu') && (h.tagName == 'CANVAS' || hasText(h, x, y))) return h;
        /* (a pinned button or header over a list that scrolls, and a menu that drops down, are meant to cover) */
        for (let b = h; b && !b.contains(p); b = b.parentElement) { if (getComputedStyle(b).position == 'sticky' || b.classList.contains('cmenu')) return null; if (boxy(b)) return b }
      }
      return null;
    };
    for (const {p, txt, rs} of texts) {
      let clip = [0, 0, W, H];
      for (let a = p; a && a != document.body; a = a.parentElement) { const s = cs(a); if (s.overflowX != 'visible' || s.overflowY != 'visible') { const r = a.getBoundingClientRect(); clip = [Math.max(clip[0], r.left), Math.max(clip[1], r.top), Math.min(clip[2], r.right), Math.min(clip[3], r.bottom)] } if (s.position == 'fixed') break }
      let free = 0; const by = new Set(), sticky = [];
      for (const r of rs.slice(0, 4)) for (const k of [.04, .3, .5, .7, .96]) {
        const x = r.left + r.width * k, y = (r.top + r.bottom) / 2; if (x < clip[0] || x > clip[2] || y < clip[1] + 3 || y > clip[3] - 3) continue;
        const c = coverAt(p, x, y); if (c) by.add(c); else free++;
      }
      if (free && by.size) out.push(`${name(p)} ${txt} partly covered by ${[...by].map(name).slice(0, 2).join(' and ')}`);
    }
    /* two texts written over each other with nothing solid between them */
    {
      const T = []; for (const {p, txt, rs} of texts) { const f = parseFloat(cs(p).fontSize) || 14; for (const r of rs.slice(0, 6)) { const k = Math.max(0, (r.height - f * .8) / 2); T.push({p, txt, l: r.left, r: r.right, t: r.top + k, b: r.bottom - k}) } }
      const told = new Set();
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
        const a = T[i], c = T[j]; if (a.p == c.p) continue;
        const l = Math.max(a.l, c.l), r = Math.min(a.r, c.r), t = Math.max(a.t, c.t), b = Math.min(a.b, c.b); if (r - l < 3 || b - t < 3) continue;
        if (a.p.contains(c.p) || c.p.contains(a.p) || a.p.closest(passing) || c.p.closest(passing)) continue;
        const L = document.elementsFromPoint((l + r) / 2, (t + b) / 2), x = L.indexOf(a.p), y = L.indexOf(c.p); if (x < 0 || y < 0) continue;
        const low = L[Math.max(x, y)]; if (L.slice(Math.min(x, y), Math.max(x, y)).some(e => !e.contains(low) && (boxy(e) || cs(e).position == 'sticky'))) continue;
        const m = `${name(a.p)} ${a.txt} written over ${name(c.p)} ${c.txt}`; if (!told.has(m)) { told.add(m); out.push(m) }
      }
    }
    all.remove();
    /* 5. the pop-ups of a night: clear of the controls and of each other (an invite's card is over nothing else) */
    if (night) {
      const vis = q => [...document.querySelectorAll(q)].filter(e => shown(e) && e.getClientRects().length);
      const box = e => { const r = e.getBoundingClientRect(); return {n: name(e), e, left: r.left, right: r.right, top: r.top, bottom: r.bottom} };
      /* (a text's lines as tall as the letters, not as the font's whole line) */
      const txt = e => { const g = document.createRange(); g.selectNodeContents(e); const f = parseFloat(getComputedStyle(e).fontSize), L = [...g.getClientRects()].filter(r => r.width > .5), k = r => Math.max(0, (r.height - f) / 2); return {n: name(e), e, left: Math.min(...L.map(r => r.left)), right: Math.max(...L.map(r => r.right)), top: Math.min(...L.map(r => r.top + k(r))), bottom: Math.max(...L.map(r => r.bottom - k(r)))} };
      const P = [...vis('#achT,#toast,#stall,#tip,#nc .ncard,#gnd,#askh,#rot,#chQ').map(box), ...vis('#msg,#prt,.vt p span,#mwC .mwe,#mwC .mwp b,#mwC .mwp small,#capT,#capS').map(txt)].filter(r => r.right > r.left);
      const C = vis('#pz,#gear,#chT,#vB,#bSkip,#map,#mst,#gup,#touch .tb:not(.phoff),#edit .tb').map(box);
      const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5;
      const B = vis('#touch .tb:not(.phoff)').map(e => ({...box(e), n: 'button "' + e.getAttribute('aria-label') + '"'})), gap = (a, b) => Math.hypot((a.left + a.right - b.left - b.right) / 2, (a.top + a.bottom - b.top - b.bottom) / 2) - (a.right - a.left + b.right - b.left) / 2;
      B.forEach((a, i) => { for (const b of B.slice(i + 1)) if (gap(a, b) < -1) out.push(`${a.n} over ${b.n}: ${R(a)} and ${R(b)}`) });
      P.forEach((a, i) => { for (const b of [...C, ...P.slice(i + 1)]) if (a.e != b.e && !a.e.contains(b.e) && !b.e.contains(a.e) && over(a, b)) out.push(`${a.n} over ${b.n}: ${R(a)} and ${R(b)}`) });
      for (const a of P) if (a.left < SA.l - 1 || a.right > SA.r + 1 || a.top < SA.t - 1 || a.bottom > SA.b + 1) out.push(`${a.n} off the screen: ${R(a)}`);
    }
    return [...new Set(out)];
  };
  const G_night = () => { const h = document.getElementById('hud'), up = id => !document.getElementById(id).hidden; return !h.hidden || up('mwC') || up('cap') || up('edit') };
}
