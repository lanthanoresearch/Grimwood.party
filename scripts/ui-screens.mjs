// Every screen of the game with ordinary names on it, for scripts/test-words.mjs (the words and the pictures).
// (scripts/test-ui-fit.mjs has the same screens with the longest names there can be, to check that everything fits.)
// Each screen: [name, js that opens it (run in the game), 1 in a night, only on 0 keyboard / 1 touch]
const J = JSON.stringify;
const F = ['Sam', 'Rosa', 'Milo', 'Ines', 'Theo', 'Juno'];
export const SOCIAL = `Net.kind='online';ACCT.ready=true;ME.fc=ME.fc||'ABCDEF';
  FR.fr=${J(F)}.map((n,i)=>({id:'f'+i,fc:'FC'+i+'XYZ',name:n,st:['lobby','night','off','on','res','off'][i],g:i<2||i==4?{ph:'night',name:'Night of Foxes',n:3,cap:6}:undefined,code:i==0?'QRST':undefined}));
  FR.rin=[{id:'r1',fc:'RQ1XYZ',name:'Nora'}];FR.rout=[{id:'r3',fc:'RQ3XYZ',name:'Otis'}];FR.blk=[];FR.got=1;
  FR.inv=[{id:'f1',code:'KQ7D',name:'Rosa',g:{ph:'night',name:'Old Mill',n:5,cap:8},at:Date.now()}];frChanged()`;
const LOBBY = host => `Net.kind='online';Net.id='me1';LB.host=${host};LB.solo=false;LB.code='ABCD';SET.name='Night of Foxes';
  LB.players=[{id:'me1',name:'Alex',role:'h'},...${J(F.slice(0, 3))}.map((n,i)=>({id:'x'+i,pid:'x'+i,name:n,role:['m','h','e'][i],fc:'FC'+i+'XYZ',host:i==0}))];
  LB.cfg={ppl:6,max:6,fill:true,mon:1,len:20,opt:{},open:false,name:'Night of Foxes'};show('lobby');lobbyUI()`;
const CHATSET = `AGE.v='a';ageSave();Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.host=false;LB.solo=false;
  LB.players=[{id:'me1',name:'Alex'},{id:'p2',name:'Sam',fc:'ABCDEF'},{id:'p3',name:'Rosa',fc:'GHJKMN'}];CHAT.code='K7QX';CHAT.L.length=0;
  chatAdd({id:'p2',name:'Sam',x:'Meet at the barn?',k:'all',n:'a',st:'ok'});chatAdd({me:1,id:'me1',name:'Alex',x:'On my way',k:'all',n:'b',st:'ok'});
  ${SOCIAL};dmPut('f1',{me:0,x:'One more night?',at:Date.now()-3600e3,mid:'m1',st:'ok'})`;
const PROFP = rel => `${SOCIAL};PROF.want={id:'zz'};frOpen('prof');PROF.busy=0;PROF.err='';
  PROF.p={id:'zz',fc:'ZZZXYZ',name:'Milo',ap:ME.ap,rel:'${rel}',pr:{s:'night',g:{name:'Night of Foxes',n:3,cap:6}},st:{n:42,s:19,k:12,m:9,t:98000,w:187654,x:55,mp:4,f:Date.now()-90*864e5},
  ach:Object.fromEntries(ACH.slice(0,9).map((a,i)=>[a.id,Date.now()-i*864e5])),since:Date.now()-30*864e5,made:Date.now()-120*864e5,first:Date.now()-90*864e5,nfr:7};profDraw()`;
const GAME = `if(G.phase=='menu'){SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<40&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;buildTouch();window.__hunter=G.me.id};G.me.name='Alex';document.body.classList.remove('cine');$('hud').hidden=false;$('pz').hidden=!TOUCH;$('touch').hidden=!TOUCH`;
const NIGHTON = `${GAME};Net.kind='online';Net.id='me1';Net.room=LB.code='K7QX';LB.in=true;LB.host=true;LB.solo=false;G.setup.solo=false;LB.players=[{id:'me1',name:'Alex'},{id:'p2',name:'Sam',fc:'ABCDEF'},{id:'p3',name:'Rosa',fc:'GHJKMN'}];CHAT.code='K7QX'`;
const TIP = i => `coach.start();coach.i=${i};coach.sh=-1;coach.ok=0;coach.tick(0);coach.on=1`;
const HIST = `store.set('hist',[{at:Date.now()-3600e3,t:900,len:1200,w:'dawn',me:1,P:[{id:1,n:'Alex',ok:1,lb:[1,1,1,1],bk:[0,0,0,0],lf:90,wl:1400,at:900},{id:2,n:'Sam',ok:0,how:'claw',lb:[1,1,1,1],bk:[0,0,0,0],lf:0,wl:400,at:600}],M:[{id:9,n:'Rosa',ok:1,k:1,lf:500,ml:900}]}])`;
const HUD = n => `for(let i=0;i<${n};i++)hud(1/15)`;

export const SCREENS = [
  ['warn', `show('warn')`],
  ['home', `ME.name='Alex';${SOCIAL};Net.who={n:42,g:9,open:3,pub:6,pubg:1};netUI();if(typeof pubUI=='function')pubUI();show('menu')`],
  ['home-off', `ME.name='Alex';Net.kind='off';Net.tried=1;FR.fr=[];FR.rin=[];FR.inv=[];frChanged();netUI();if(typeof pubUI=='function')pubUI();show('menu')`],
  ['share', `shareFallbackShow('https://grimwood.party/')`],
  ['load', `$('load').hidden=false;$('bar').firstChild.style.width='40%'`],
  ['upd', `updShow('Updating the game','Getting the newest version. This only takes a moment.',.4)`],
  ['play', `Net.kind='online';Net.who={n:42,g:9,open:3,pub:5,pg:{n:pubClock(pubTime()).n,left:400}};PB.on=performance.now();openPlay()`],
  ['play-off', `Net.kind='off';openPlay()`],
  ['go', `Net.kind='online';openPlay();LB.joining='ABCD';LB.peek={code:'ABCD',meta:{name:'Night of Foxes',host:'Sam',n:3,max:6,mon:1,len:20,last:1,mode:'hunt',map:1}};goView();joinMsg('Joining','wait')`],
  ['go-gone', `Net.kind='online';openPlay();goView();joinMsg(WHY.none,'bad')`],
  ['join', `Net.kind='online';openPlay();playView('join');$('codeIn').value='ABCD';joinMsg('Found it','good',{name:'Night of Foxes',host:'Sam',n:3,max:6,mon:1,len:20})`],
  ['join-err', `Net.kind='online';openPlay();playView('join');$('codeIn').value='ABCD';joinMsg(WHY.full,'bad')`],
  ['open', `Net.kind='online';openPlay();playView('open');openList(LB.list=[{code:'ABCD',name:'Night of Foxes',host:'Sam',n:3,max:6,mon:1,len:20,at:Date.now()-120000},{code:'WXYZ',name:'Old Mill',host:'Rosa',n:5,max:8,mon:2,len:45,at:Date.now()}])`],
  ['open-none', `Net.kind='online';openPlay();playView('open');openList(LB.list=[])`],
  ['create', `Net.kind='online';SET.name='Night of Foxes';hostGame(0)`],
  ['solo', `hostGame(1)`],
  ['adv', `Net.kind='online';hostGame(0);openAdv()`],
  ['adv-what', `Net.kind='online';hostGame(0);openAdv();setTimeout(()=>{$('sTough').querySelector('button').focus();whAsk()},40)`],
  ['adv-changed', `Net.kind='online';hostGame(0);SET.opt={...SET.opt,tough:2,dark:3};SET.mon=2;lobbyUI()`],
  ['lobby-host', LOBBY(true)],
  ['lobby-joined', LOBBY(false)],
  ['line', `LB.line={pos:3,n:12,est:300,rough:0};showLine()`],
  ['hist', `${HIST};openHist()`],
  ...['game', 'graphics', 'display', 'sound'].map(t => ['set-' + t, `openSet('${t}')`]),
  ...['gen', 'touch', 'kb', 'pad'].map(t => ['set-controls-' + t, `ctlTab='${t}';openSet('controls')`]),
  ...['game', 'graphics', 'sound'].map(t => ['set-' + t + '-adv', `SFOLD.${t}=1;openSet('${t}')`]),
  ...['gen', 'touch', 'kb', 'pad'].map(t => ['set-controls-' + t + '-adv', `SFOLD.${t}=1;ctlTab='${t}';openSet('controls')`]),
  ['set-access', `openSet('access')`],
  ['set-voice', `AGE.v='a';openSet('voice')`],
  ['set-voice-adv', `AGE.v='a';SFOLD.voice=1;openSet('voice')`],
  ['set-notify', `openSet('notify')`],
  ['set-notify-from', `${SOCIAL};FR.fr[1].mute=1;SFOLD.nfr=1;openSet('notify')`],
  ['set-account', `Net.kind='online';ACCT.ready=true;ME.name='Alex';ME.fc='ABCDEF';openSet('account')`],
  ['fr-list', `${SOCIAL};FR.fr[1].mute=1;frOpen()`],
  ['fr-none', `${SOCIAL};FR.fr=[];FR.rin=[];FR.rout=[];FR.inv=[];frOpen()`],
  ['fr-find', `${SOCIAL};frOpen('find');PROF.dirBusy=0;dirGot({q:PROF.q,sort:PROF.sort,off:0,n:6,L:${J(F)}.map((n,i)=>({id:'d'+i,fc:'DD'+i+'XYZ',name:n,ap:null,pr:i%2?{s:'night'}:null,rel:['none','fr','in','out','none','none'][i]}))})`],
  ['fr-me', `${SOCIAL};ME.name='Alex';ME.st={n:12,s:5,k:3,m:2,t:18000,w:40000};profOpen('me')`],
  ['fr-prof', PROFP('none')],
  ['fr-prof-friend', PROFP('fr')],
  ['fr-prof-err', `${SOCIAL};PROF.want={id:'zz'};frOpen('prof');PROF.p={stub:1,id:'zz',name:'Milo'};PROF.err='This profile cannot be shown';profDraw()`],
  ['fr-more', `${SOCIAL};frOpen();frMore(FR.fr[0])`],
  ['nc-inv', `${SOCIAL};frInvIn({id:'f1',code:'KQ7D',name:'Rosa',g:{ph:'night',name:'Old Mill',n:5,cap:8}});ncReq({id:'r9',fc:'RQ9XYZ',name:'Nora'})`],
  ['ach-all', `achOpen('all')`],
  ['ach-open', `achOpen('all');const T=$('achL').querySelector('.acht');T&&T.click()`],
  ['ach-toast', `achToast(ACH[3])`],
  ['news', `newsOpen()`],
  ['age', `AGE.v='';ageAsk()`],
  ['age-birthday', `ageBirthday()`],
  ['chat-game', `${CHATSET};chpShow('game')`],
  ['chat-friends', `${CHATSET};chpShow('friends')`],
  ['chat-dm', `${CHATSET};chpShow('dm','f1')`],
  ['chat-voice', `${CHATSET};chpShow('voice')`],
  ['chat-person', `${CHATSET};chpShow('voice');chpPerson('p2')`],
  ['chat-report', `${CHATSET};chpShow('voice');chpReport('p2')`],
  ['dlg-remove', `${SOCIAL};frOpen();frMore(FR.fr[0]);[...$('dlgR').children].find(b=>/Remove/.test(b.textContent)).click()`],
  ['dlg-block', `${PROFP('none')};blkAsk(PROF.p)`],
  ['dlg-signin', `Net.kind='online';ACCT.ready=true;signinAsk()`],
  ['dlg-signed', `Net.kind='online';signedIn({me:{id:'q',name:'Alex',fc:'QQQXYZ'}})`],
  ['dlg-link', `Net.kind='online';linkShow({sc:'ABCDEFGH',ms:600e3})`],
  ['dlg-forget', `accForget({id:'q',name:'Sam'})`],
  ['dlg-friend-link', `Net.kind='online';ACCT.ready=true;frLinkLook({ok:1,fc:'ABCXYZ',name:'Milo',id:'zz'})`],
  ['wait', `waitFor('Connection lost','Getting you back in')`],
  ['cust-body', `ME.name='Alex';openCust('body')`],
  /* a night */
  ['sunset-one', `${GAME};mwCardFill([{k:'friend',n:'Sam'}]);$('hud').hidden=true;$('touch').hidden=true;$('pz').hidden=true;$('mwC').hidden=false;$('mwC').classList.add('on');skipBtn(1,()=>{})`, 1],
  ['sunset-you', `${GAME};mwCardFill([{k:'you',n:'Alex'}]);$('hud').hidden=true;$('touch').hidden=true;$('pz').hidden=true;$('mwC').hidden=false;$('mwC').classList.add('on');skipBtn(1,()=>{})`, 1],
  ['game-hud', `${GAME};${HUD(3)};${TIP(2)}`, 1],
  ['mon-hud', `${GAME};G.me=G.ents.find(e=>e.mon);buildTouch();${HUD(3)}`, 1],
  ['say-died', `${GAME};annClear();say('Sam died',60,'5 still alive')`, 1],
  ['say-task', `${GAME};annClear();say('Find the fuel',60,'0 of 3')`, 1],
  ['how', `${GAME};openHow(0)`, 1],
  ['how-monster', `${GAME};G.me=G.ents.find(e=>e.mon);openHow(1)`, 1],
  ['pause', `${GAME};togglePause(true)`, 1],
  ['pause-online', `${NIGHTON};togglePause(true);$('pcBox').hidden=false;$('pcCode').textContent='K7QX';chatButtons()`, 1],
  ['dlg-leave', `${NIGHTON};togglePause(true);$('bQuit').click()`, 1],
  ['dlg-join', `${SOCIAL};${GAME};G.setup.solo=false;LB.solo=false;frJoin('QRST','Sam')`, 1],
  ['edit', `${GAME};openEdit()`, 1, 1],
  ['end-dawn', `${GAME};resScene(result('dawn'),false)`, 1],
  ['end-dead', `${GAME};for(const e of G.ents)if(!e.mon){e.state='dead';e.dt=e.dt||G.t}resScene(result('monster'),false)`, 1],
];

/* everything closed, back on the main menu (in a night: back to the night, which goes on) */
export const RESET = night => `for(const f of [()=>{for(const k in SFOLD)delete SFOLD[k]},()=>whHide(),()=>{SET.opt={...SET.opt,tough:1,dark:1};SET.mon=1},()=>annClear(),()=>{$('load').hidden=true},()=>updHide(),()=>{$('toast').hidden=true},()=>{$('stall').hidden=true},()=>{capHide();$('cap').hidden=true},()=>skipBtn(0),()=>shareFallbackHide(),()=>dlgClose(true),()=>custMore(false),
  ()=>{MW.hold=1;$('mwC').hidden=true;$('mwC').classList.remove('on')},()=>{if(CHAT.quick)chatQuick(false)},()=>{PH.st='down';PH.slide=1;PH.sv=0;PH.thread=null;$('ph').hidden=true;document.body.classList.remove('phpk')},()=>{VC.live=false;$('vB').hidden=true;$('vT').textContent='';$('chT').hidden=true},
  ()=>{$('msg').style.opacity=0;$('tip').hidden=true;coach.on=0},()=>{if(GH.el){GH.el.hidden=true;GH.btn.hidden=true}},()=>{$('rot').hidden=true;$('edit').hidden=true},
  ()=>{const h=G.ents&&G.phase=='play'&&G.ents.find(e=>window.__hunter==e.id);if(h)G.me=h},
  ()=>{if(G.phase!='menu'&&(!${night ? 1 : 0}||G.phase=='res')){paused=false;LB.solo=true;Net.kind='off';toMenu()}},()=>{paused=false},()=>{if(MENU.mode=='cust')closeCust()},()=>{$('how').hidden=true;$('adv').hidden=true},()=>{waiting=0;clearInterval(waitFor.t)},
  ()=>frClose(true),()=>achClose(),()=>newsClose(),()=>chpClose(),()=>{for(const n of [...NC.list])ncDrop(n.id);$('nc').textContent=''},()=>{CHAT.L.length=0;CHAT.unread=0;$('chF').textContent=''},()=>{ACHP.q.length=0;$('achT').hidden=true;ACHP.showing=0;clearTimeout(ACHP.tT)},()=>{$('set').hidden=true},()=>{$('pause').hidden=true},
  ()=>{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()},()=>{Net.kind='off';LB.code='';LB.in=false;if(G.phase=='menu'){LB.players=[];show('menu')}else{G.setup.solo=true;LB.solo=true;show(null)}},()=>{for(const e of document.querySelectorAll('.ui,.ui *'))if(e.scrollTop)e.scrollTop=0}])try{f()}catch(e){}0`;
