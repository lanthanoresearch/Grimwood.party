// Every screen with a controller and with only the arrow keys (owner msg 148; docs/work/any-input.md).
// Part "walk": opens every screen, alone and with others in the lobby, at a computer's and a phone's size, and works out
// with the game's own moves (97b navFind) where each arrow leads from each control. It fails when a control cannot be
// reached from where the screen starts, when one cannot be left, when the focus is cut off, covered or out of sight, or
// when something can only be clicked.
// Part "ways": real key presses and a made-up controller through the game (see below).
// No graphics are drawn (lib-nav): about a minute a part.
// Usage: node scripts/test-any-input.mjs [outDir] [parts=pc,side,up,keys,pad,tab] [only=lobby,set] [shots]
import {navBoot} from './lib-nav.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-any-input';
const PARTS = arg('parts', 'pc,side,up,keys,pad,tab').split(','), only = arg('only', '').split(',').filter(Boolean), shots = process.argv.includes('shots');
let fails = 0; const T0 = Date.now();
const ok = (c, what) => { if (!c) fails++; console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(4) + 's ' + (c ? 'ok   ' : 'FAIL ') + what); return c };

const NIGHT = `if(G.phase=='menu'){SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null)}`;
const ROOMS = `[{code:'ABCD',name:'Late night run',host:'Mara',n:2,max:4,mon:1,len:20,at:Date.now()-120000},{code:'WXYZ',name:'',host:'Tobin',n:5,max:6,mon:2,len:45,at:Date.now()},{code:'QRST',name:'Campfire',host:'Ines',n:1,max:6,mon:1,len:30,at:Date.now()-900000}]`;
const HOSTED = `Net.kind='online';hostGame(0);LB.code='WXYZ';LB.players.push({id:'p2',pid:'dp2',name:'Mara',role:'h',ap:randAp()},{id:'p3',pid:'dp3',name:'Tobin',role:'e',ap:randAp()});lobbyUI()`;
const FRIENDS = `Net.kind='online';ME.id='me1';ME.fc='ABC234';ACCT.ready=true;FR.got=1;FR.fr=[{id:'f1',fc:'DEF345',name:'Mara',on:1,st:'menu'},{id:'f2',fc:'GHJ456',name:'Tobin',on:0,at:Date.now()-3600e3},{id:'f3',fc:'KLM567',name:'Ines',on:1,st:'lobby',code:'QRST'}];FR.rin=[{id:'r1',fc:'NPQ678',name:'Oskar'}];FR.rout=[{id:'r2',fc:'RST789',name:'Lena'}]`;
const SCREENS = [
  ['menu', `show('menu')`],
  ['warn', `show('warn')`],
  ['play', `Net.kind='online';Net.who={n:5,g:1,open:2};openPlay()`],
  ['join', `openPlay();playView('join')`],
  ['open', `Net.kind='online';openPlay();playView('open');openList(${ROOMS})`],
  ['open-empty', `Net.kind='online';openPlay();playView('open');openList([])`],
  ['solo', `hostGame(1)`],
  ...['classic', 'night', 'hunt', 'reach', 'obj'].map(m => ['lobby-' + m, `${HOSTED};$('sMode').querySelector('[data-v=${m}]').click()`]),
  ['lobby-monster', `${HOSTED};$('sWho').querySelector('[data-v=pick]').click()`],
  ['lobby-guest', `Net.kind='online';LB.host=false;LB.code='ABCD';LB.players=[{id:'x',name:'Mara',role:'m'},{id:Net.id,name:'You',role:'h'}];LB.cfg={ppl:4,fill:true,mon:1,len:20,opt:{},open:true,name:'Late night run'};show('lobby');lobbyUI()`],
  ['lobby-person', `${HOSTED};$('plist').querySelector('.prow,button')?.click()`],
  ['adv', `${HOSTED};openAdv()`],
  ['saved', `${HOSTED};$('bPre').click()`],
  ...['body', 'feats', 'face', 'hair', 'clothing', 'kit'].map(t => ['cust-' + t, `openCust('${t}')`]),
  ...[1, 2, 3, 4].map(n => ['cust-clothing-' + n, `openCust('clothing');document.querySelectorAll('.csubs button')[${n}]?.click()`]),
  ['cust-more', `openCust('body');custMore(true)`],
  ['cust-ask', `openCust('body');custAsk('rand')`],
  ...['game', 'graphics', 'display', 'sound', 'access', 'notify', 'account', 'voice'].map(t => ['set-' + t, `Net.kind='online';openSet('${t}')`]),
  ...['gen', 'touch', 'kb', 'pad'].map(t => ['set-controls-' + t, `ctlTab='${t}';openSet('controls')`]),
  ['touch-edit', `openSet('controls');openEdit()`],
  ['more', `document.querySelector('#menu [data-lz]').click()`],
  ['friends', `${FRIENDS};frOpen()`],
  ['friends-find', `${FRIENDS};frOpen();$('frTD').click();PROF.dir={q:'',L:[{id:'a1',fc:'DEF345',name:'Mara',on:1},{id:'a2',fc:'GHJ456',name:'Tobin'},{id:'a3',fc:'KLM567',name:'Ines',on:1}],n:3,more:1};dirDraw()`],
  ['friends-me', `${FRIENDS};frOpen();$('frTM').click()`],
  ['achievements', `achOpen()`],
  ['news', `newsOpen()`],
  ['chat', `Net.kind='online';LB.code=Net.room='ABCD';LB.solo=false;LB.in=true;LB.players=[{id:'x',name:'Mara',role:'m'},{id:Net.id,name:'You',role:'h'}];LB.cfg={ppl:4,fill:true,mon:1,len:20,opt:{},open:true};show('lobby');lobbyUI();chatButtons();chpShow('game')`],
  ['chat-friends', `${FRIENDS};chpShow('friends')`],
  ['chat-voice', `Net.kind='online';LB.code=Net.room='ABCD';LB.solo=false;LB.in=true;LB.players=[{id:'x',name:'Mara',role:'m'},{id:Net.id,name:'You',role:'h'}];LB.cfg={ppl:4,fill:true,mon:1,len:20,opt:{},open:true};show('lobby');lobbyUI();chatButtons();chpShow('voice')`],
  ['report', `LB.players=[{id:'x',name:'Mara',role:'m'}];chpReport('x')`],
  ['warn-sure', `show('warn');ageStep('sure')`],
  ['warn-parent', `show('warn');ageStep('parent')`],
  ['age-parent', `openSet('account');[...$('pane').querySelectorAll('button')].find(b=>b.textContent=='Set up').click()`],
  ['own-amounts', `${HOSTED};amtPop()`],
  ['share', `dlgOpen({title:'Share',text:'A link',buttons:[['Close','txt'],['Copy','big']]})`],
  ['hist', `store.set('hist',[1,2,3].map(i=>({at:Date.now()-i*1e6,t:900,len:1200,w:'dawn',me:1,P:[{id:1,n:'You',ok:1,lb:[1,1,1,1],bk:[0,0,0,0],lf:90,wl:1400,at:900}],M:[{id:9,n:'The monster',ok:1,k:2,lf:500,ml:900}]})));openHist()`],
  ['line', `show('line')`],
  ['wait', `waiting=1;show('wait')`],
  ['how', `${NIGHT};openHow(1)`],
  ['pause', `${NIGHT};togglePause(true)`],
  ['pause-set', `${NIGHT};togglePause(true);$('bSet').click()`],
  ['pause-friends', `${NIGHT};togglePause(true);${FRIENDS};frOpen()`],
  ['leave', `${NIGHT};togglePause(true);askLeave()`],
  ['end', `${NIGHT};resScene(result('people'),false)`],
  /* everybody in one heap: their marks on the map lie over one another */
  ['end-heap', `${NIGHT};const A=hunters();A.forEach((h,i)=>{h.pos=[A[0].pos[0]+(i%3)*1.5,A[0].pos[1],A[0].pos[2]+(i>>1)*2];if(i%3==1){h.state='dead';h.deadT=3}});resScene(result('people'),false)`],
];
const RESET = `DLG.on&&dlgClose();document.querySelector('.navpick')?.remove();$('chP').hidden=true;custMore(false);waiting=0;paused=false;$('how').hidden=true;$('edit').hidden=true;$('pause').hidden=true;if(MENU.mode=='cust')closeCust();if(G.phase!='menu')toMenu(1);LB.in=false;LB.code='';LB.players=[];LB.host=false;LB.solo=false;Net.kind='off';show('menu');document.activeElement.blur();NV.hist=[];NV.last=null;NV.root=null;0`;
/* on the page: the whole map of one screen, and what is wrong with it */
const WALK = () => window.__E(`(async()=>{
  const bad=[],T=navKeep(); if(!T)return JSON.stringify({bad:['no screen on top'],n:0});
  const nm=e=>(e.id||(e.getAttribute('aria-label')||e.textContent||e.placeholder||e.tagName).trim().replace(/\\s+/g,' ').slice(0,34));
  await new Promise(r=>setTimeout(r,180));
  const L=navTop().list,start=document.activeElement; if(!L.length)return JSON.stringify({bad:[],n:0,start:''});
  if(!L.includes(start))bad.push('nothing has the focus: '+(start&&nm(start)));
  const to=new Map(),D=[[0,1],[0,-1],[1,0],[-1,0]];
  for(const e of L){ NV.ax=null; navFocus(e,true);
    const r=e.getBoundingClientRect(),c=[clamp(r.left+r.width/2,1,innerWidth-1),clamp(r.top+min(r.height/2,30),1,innerHeight-1)],h=document.elementFromPoint(...c);
    if(document.activeElement!==e){bad.push('cannot have the focus: '+nm(e));continue}
    if(r.bottom>innerHeight+1||r.top<-1||r.left<-1||r.right>innerWidth+1)bad.push('out of sight with the focus: '+nm(e)+' '+[r.left,r.top,r.right,r.bottom].map(round));
    else if(h&&h!==e&&!e.contains(h)&&!h.contains(e)&&!(h.closest('label')&&h.closest('label').contains(e)))bad.push('covered with the focus: '+nm(e)+' by '+(h.id||h.className||h.tagName));
    if(!NV.ring||NV.ring.hidden)bad.push('no frame: '+nm(e));
    const turns=e.type=='range'||e._arrow||e.closest('.step')&&e.closest('.step').querySelector('.sa')?.getClientRects().length;
    const S_=new Set();for(const[x,y]of D){if(x&&turns)continue;const t=navFind(e,L,x,y);if(t)S_.add(navInto(t,e,y))}
    to.set(e,S_); if(!S_.size&&L.length>1)bad.push('cannot be left: '+nm(e));
  }
  const reach=(s,F)=>{const q=[s],seen=new Set(q);while(q.length)for(const t of F(q.pop()))if(!seen.has(t)){seen.add(t);q.push(t)}return seen};
  const fwd=reach(L.includes(start)?start:navFirst(L),e=>to.get(e)||[]);
  for(const e of L)if(!fwd.has(e))bad.push('cannot be reached: '+nm(e));
  const back=reach(L.includes(start)?start:navFirst(L),e=>L.filter(k=>(to.get(k)||new Set()).has(e)));
  for(const e of L)if(fwd.has(e)&&!back.has(e))bad.push('no way back from: '+nm(e));
  /* things that look pressable (a hand on them) and are not in the list */
  const root=navTop().root;for(const e of root.querySelectorAll('*')){if(!navShown(e)||getComputedStyle(e).cursor!='pointer'||e.matches('.sa,.sa *'))continue;if(e.closest('[inert]')||e.closest(NAV_SEL)||e.querySelector(NAV_SEL))continue;const b=e.parentElement&&getComputedStyle(e.parentElement).cursor=='pointer';if(!b)bad.push('only for clicks: '+(e.id||e.className||e.tagName)+' '+nm(e))}
  navFocus(L.includes(start)?start:navFirst(L),true);
  return JSON.stringify({bad,n:L.length,start:nm(start)})})()`);

async function walk(part, w, h, touch) {
  const g = await navBoot({w, h, touch}), {E, p} = g; await p.evaluate(() => { window.__padOn = true });
  await E(`Net.send=()=>{};S.tut=1;setDev('pad');navMode('pad');0`);
  for (const [n, js] of SCREENS) {
    if (only.length && !only.some(o => n == o || n.startsWith(o + '-'))) continue;
    let r;
    try { await E(RESET); await E(js + ';0'); await p.waitForTimeout(40); r = JSON.parse(await p.evaluate(WALK)) } catch (e) { r = {bad: [e.message.split('\n')[0]], n: 0} }
    ok(!r.bad.length, `${part} ${n}: ${r.n} controls, starts on "${r.start}"` + (r.bad.length ? '\n        ' + r.bad.slice(0, 14).join('\n        ') + (r.bad.length > 14 ? '\n        and ' + (r.bad.length - 14) + ' more' : '') : ''));
    if (shots) { await E(`navHints();0`); await g.shot(part + '-' + n, out) }
  }
  ok(!g.errs.length, part + ': no page errors' + (g.errs.length ? ': ' + [...new Set(g.errs)].slice(0, 5).join(' | ') : ''));
  await g.close();
}

/* ---------- the whole way through the game, with nothing but keys, and with nothing but the controller ---------- */
/* the first step from what has the focus towards a control, with the game's own moves: 'Up', 'Down', 'Left', 'Right' */
const STEP = q => window.__E(`(()=>{const T=navKeep(),L=T.list,s=document.activeElement,want=[...document.querySelectorAll(${JSON.stringify(q)})].find(e=>L.includes(e));if(!want)return '?';if(s===want)return '';
  const was=new Map([s].map(e=>[e,'']));const Q=[s],D={Down:[0,1],Up:[0,-1],Right:[1,0],Left:[-1,0]};
  while(Q.length){const e=Q.shift();for(const d in D){const[x,y]=D[d];if(x&&(e.type=='range'||e._arrow||e.closest('.step')?.querySelector('.sa')?.getClientRects().length))continue;let t=navFind(e,L,x,y);if(!t)continue;t=navInto(t,e,y);if(was.has(t))continue;was.set(t,was.get(e)||d);if(t===want)return was.get(t);Q.push(t)}}return '!'})()`);
async function ways(kind) {
  const g = await navBoot({warned: false}), {E, p} = g, key = k => p.keyboard.press(k), wait = ms => p.waitForTimeout(ms);
  const dev = kind == 'pad'
    ? {move: d => g.pad(d), press: () => g.pad('A'), back: () => g.pad('B'), tab: d => g.pad(d > 0 ? 'RB' : 'LB'), start: () => g.pad('Menu')}
    : {move: d => key('Arrow' + d), press: () => key('Enter'), back: () => key('Backspace'), tab: d => key(d > 0 ? 'e' : 'q'), start: () => key('Escape')};
  await E(`window.__sent=[];Net.send=(t,m)=>{__sent.push([t,m])};0`);
  const on = q => E(`document.activeElement&&document.activeElement.matches(${JSON.stringify(q)})`), vis = id => E(`!$('${id}').hidden`);
  /* go to a control and be on it */
  const go = async (q, what, most = 45) => { let n = 0, d; for (; n < most; n++) { d = await p.evaluate(STEP, q); if (d == '' || d == '?' || d == '!') break; await dev.move(d); await wait(most > 100 ? 90 : 20)/* (a long page is read at a person's pace: it scrolls smoothly, in its own time) */ } return ok(d === '', `${kind}: ${what || 'goes to ' + q} (${n} moves)` + (d === '' ? '' : ' - stuck at ' + await g.at() + ' ' + d)) };
  const press = async (q, what, most) => { if (await go(q, what, most)) { await dev.press(); await wait(90) } };
  const N = (n, dt = .033) => E(`for(let i=0;i<${n};i++){T0+=${dt};padPoll(${dt});logic(${dt})}0`);

  /* the first start: how old you are */
  ok(await vis('warn'), kind + ': the page opens with the warning');
  await dev.move('Down'); await wait(60); ok(await on('#wY'), kind + ': the first press shows where you are'); await dev.press(); await wait(90);
  ok(await vis('menu'), kind + ': into the menu');
  /* the parent's part of the question (96a-age): back out of it, then a code typed twice */
  await E(`AGE.v='';ageStep('ask');show('warn');0`); await wait(90); await press('#wM', 'to "I am under 18"'); ok(await E(`$('warn').querySelector('.card').dataset.step=='sure'&&AGE.v==''`), kind + ': it is asked once more');
  await dev.back(); await wait(90); ok(await E(`$('warn').querySelector('.card').dataset.step=='ask'&&!$('warn').hidden`), kind + ': back is one step back, not past the question');
  await press('#wP', 'to the part for parents'); await wait(60);
  for (const n of [1, 2]) {
    await go(`#warn .agein:nth-of-type(${n})`, 'to box ' + n);
    if (kind == 'keys') await p.keyboard.type('qqqqqq'); else { await g.pad('A'); await E(`OSK.up=0;oskDraw();0`); for (let i = 0; i < 6; i++) await g.pad('A'); if (n == 1) await g.pad('B') }
  }
  if (kind == 'keys') await key('Enter'); else await g.pad('Menu');
  for (let i = 0; i < 60 && !await E(`AGE.v`); i++) await wait(100);
  ok(await E(`AGE.v=='m'&&!!AGE.k&&!$('menu').hidden`), kind + ': the code is typed twice and the menu is there'); await E(`Object.assign(AGE,{v:'a',k:'',p:0,d:0});ageSave();ageAfter('m');0`);

  /* customizing: tabs, a slider, a choice, back */
  await press('#bCust', 'Customize'); ok(await E(`MENU.mode=='cust'`), kind + ': the character screen'); await wait(90);
  const t0 = await E('CUST.tab'); await dev.tab(1); await wait(60); const t1 = await E('CUST.tab'); ok(t1 != t0, kind + ': the next tab from the tabs (' + t0 + ', ' + t1 + ')');
  await go('#cbody input[type=range]', 'to a slider'); const v0 = await E('(window.__sl=document.activeElement).value'), ap0 = await E('JSON.stringify(ME.ap)');
  if (kind == 'keys') { await p.keyboard.down('ArrowRight'); await p.keyboard.up('ArrowRight') } else await g.pad('Right', 40);
  ok(await E('document.activeElement.value') != v0 && await E('JSON.stringify(ME.ap)') != ap0, kind + ': right moves the slider, and the person'); await dev.move('Down'); ok(await E(`document.activeElement!==__sl&&document.activeElement!=document.body`), kind + ': down leaves it');
  const openName = async (who) => { await go('#ctabs [data-v=name]', 'the Name tab'); await dev.press(); await wait(120); await go('#cbody .nmchange', 'the Change name button'); await dev.press(); await wait(120); ok(await E(`DLG.on&&$('dlgT').textContent=='Please enter your name'`), who + ': the Change name button in the Name tab opens the change flow') };
  if (kind == 'pad') {
    await openName('pad');
    await g.pad('A'); await wait(50); ok(await E(`!!OSK.on`), 'pad: A on the empty name box opens the keyboard'); await E(`const i=$('dlgB').querySelector('[data-k=nmi]');i.value='';OSK.up=2;oskDraw();0`); for (const k of ['A', 'Right', 'A', 'X', 'Down', 'A', 'Y', 'A']) await g.pad(k); await g.shot('pad-osk', out); ok(await E(`$('dlgB').querySelector('[data-k=nmi]').value`) == 'Qs s', 'pad: types, deletes, spaces ("' + await E(`$('dlgB').querySelector('[data-k=nmi]').value`) + '")'); const upB = await E('OSK.up'); await g.pad('R3'); ok(await E('OSK.up') != upB, 'pad: clicking the right stick changes capitals on the keyboard'); await g.pad('R3'); ok(await E('OSK.up') == upB, 'pad: clicking it again changes capitals back'); await wait(100); await E(`nameCheckLocal($('dlgB').querySelector('[data-k=nmi]').value);0`); await g.pad('Menu'); await wait(150); ok(!await E('!!OSK.on'), 'pad: Start is done with the keyboard'); ok(await E(`DLG.on&&$('dlgT').textContent=='Change your name?'`), 'pad: it asks before changing');
    await go('#dlgR button.big', 'Yes, change it'); await dev.press(); await wait(120); ok(await E(`ME.name=='Qs s'`), 'pad: yes changes the name to Qs s'); ok(!await E('DLG.on'), 'pad: the dialog closes after the change')
  }
  else {
    await openName(kind);
    await p.keyboard.type('Mara Q'); await wait(320); await key('Enter'); await wait(80); ok(await E(`DLG.on&&$('dlgT').textContent=='Change your name?'`), kind + ': letters stay letters and it asks before changing');
    await go('#dlgR button.big', 'Yes, change it'); await dev.press(); await wait(120); ok(await E('ME.name') == 'Mara Q', kind + ': yes changes the name to Mara Q'); ok(!await E('DLG.on'), kind + ': the dialog closes after the change')
  }
  if (kind == 'keys') await key('Escape'); else await dev.back(); await wait(60);
  /* leaving changed work asks first (Save / Discard / Cancel): it starts on Save, so pick Discard with the game's own moves */
  if (await E(`!$('dlg').hidden`)) { ok(await E(`$('dlgT').textContent=='Save your changes?'`), kind + ': leaving unsaved changes asks first'); await press('#dlgR button:nth-child(2)', 'Discard'); }
  ok(await E(`MENU.mode=='home'`), kind + ': back to the menu'); ok(await on('#bCust'), kind + ': on the button you came from');

  /* friends, news, achievements, settings: in and out */
  for (const [b, s] of [['#bFr', 'fr'], ['#bAch', 'ach'], ['#bNews', 'news'], ['#gear', 'set']]) { await press(b, 'the button ' + b); ok(await vis(s), kind + ': opens ' + s); await wait(60); if (s != 'news') { await dev.tab(1); await wait(50) } await dev.move('Down'); await dev.back(); await wait(80); ok(!await vis(s), kind + ': and closes'); ok(await on(b), kind + ': the focus is back on ' + b + ' (' + await g.at() + ')') }
  /* the maker's other games, from What's new: both reached, and back closes them first */
  await press('#bNews', 'What is new'); await press('#news [data-lz]', 'the maker\'s name', 400)/* (below all the news: the page is long, and is read on the way) */; await wait(60); ok(await vis('more'), kind + ': More games opens over it'); await go('#moreL>:last-child a[href]', 'to the last game'); await go('#moreL>:first-child a[href]', 'and to the first');
  if (kind == 'keys') await key('Escape'); else await dev.back(); await wait(80); ok(!await vis('more') && await vis('news'), kind + ': back closes More games first'); ok(await on('#news [data-lz]'), kind + ': on the name again (' + await g.at() + ')'); if (kind == 'keys') await key('Escape'); else await dev.back(); await wait(80); ok(!await vis('news') && await vis('menu'), kind + ': then What is new');
  /* a switch in the settings, drawn again under you */
  await press('#gear', 'the settings'); await go('#pane .tog', 'to a switch'); const k0 = await g.at(), pick = await E('S.pick'); await dev.press(); await wait(60); ok(await E('S.pick') != pick && await g.at() == k0, kind + ': a switch turns and keeps the focus'); await dev.press(); await dev.back(); await wait(50);

  /* a control changed, with nothing but itself: a taken one asks, the answer is picked, and the row is put back */
  const my = kind == 'pad' ? 'pad' : 'kb', of = a => E(`bindsOf('${my}','${a}').join()`);
  await press('#gear', 'the settings'); await press('#tabs button:nth-child(5)', 'Controls'); await press(`.stabs button:nth-child(${kind == 'pad' ? 4 : 3})`, 'its own list'); await go('.key[data-a=drop][data-s="1"]', 'to the second box of Drop'); const d0 = await of('drop'), l0 = await of('view'); await dev.press(); await wait(90);
  ok(await E('!!BCAP'), kind + ': it waits for ' + (kind == 'pad' ? 'a button' : 'a key')); if (kind == 'pad') { await g.step(2); await g.pad('Up'); await g.step(2) } else await key('KeyV'); await wait(90);
  ok(await E(`!!BCON&&!!document.activeElement.closest('.bcon')`), kind + ': a taken one asks, and you are on the question (' + await g.at() + ')'); await dev.press(); await wait(90);
  ok((await of('drop')).endsWith(kind == 'pad' ? 'b12' : 'KeyV') && await of('view') != l0 && await on('.key[data-a=drop]'), kind + ': it is Drop now, and you are back on its box'); await E(`bindReset('${my}');drawSet();0`); ok(await of('drop') == d0 && await of('view') == l0, kind + ': and back');
  await dev.back(); await wait(80); if (await vis('set')) { await dev.back(); await wait(80) } ok(!await vis('set'), kind + ': out of the settings');

  /* a code, the open games */
  await E(`Net.kind='online';0`); await press('#bPlay', 'Play'); await press('#cJoin', 'Join with a code'); await wait(60); await go('#codeIn', 'to the code');
  if (kind == 'keys') { await p.keyboard.type('wxyz'); await key('Enter') } else { await g.pad('A'); ok(await E(`OSK.on==$('codeIn')`), 'pad: the keyboard for the code'); for (const k of ['A', 'Right', 'A', 'Right', 'A', 'Right', 'A']) await g.pad(k); ok(await E(`$('codeIn').value`) == 'QWER', 'pad: capitals by themselves (' + await E(`$('codeIn').value`) + ')'); await g.pad('Menu') }
  await wait(60); ok(await E(`__sent.some(m=>/join|knock|find|ask/.test(m[0]))||!!LB.joining`), kind + ': the code is sent (' + await E(`__sent.map(m=>m[0]).slice(-3).join()`) + ')');
  await E(`LB.joining=null;playView('join');0`); await wait(60); if (kind == 'keys') await key('Escape'); else await dev.back(); await wait(80); ok(await vis('pChoose'), kind + ': back to Play'); await press('#cOpen', 'Open games'); await E(`openList(${ROOMS});0`); await wait(90); await go('#olist .og:last-of-type, #olist button:last-child', 'down the list of games'); await dev.back(); await wait(80); await E(`Net.kind='off';0`);

  /* alone with AI: options, Advanced, and into the night */
  await press('#bSolo', 'Play alone'); ok(await vis('lobby'), kind + ': setting up'); await go('#sMode [data-v=night]', 'to a mode'); await dev.press(); await wait(60); ok(await E(`SET.mode=='night'||$('sMode').querySelector('[data-v=night]').getAttribute('aria-pressed')=='true'`), kind + ': the mode is chosen'); ok(await on('#sMode [data-v=night]'), kind + ': and the focus stays on it (' + await g.at() + ')');
  await press('#bAdv', 'Advanced options'); ok(await vis('adv'), kind + ': they open'); await go('#sDark [data-v="2"]', 'to how dark it is'); await dev.press(); await dev.back(); await wait(80); ok(!await vis('adv') && await vis('lobby'), kind + ': one step back'); ok(await on('#bAdv'), kind + ': on the button it came from');
  await press('#bGo', 'Start the night'); await N(3); ok(await E(`G.phase`) == 'cut', kind + ': the night starts'); await E(`G.ct=CUTL;0`); await N(3); ok(await vis('how'), kind + ': how to play'); await wait(60); await dev.press(); await wait(40); ok(!await vis('how') && await E(`G.phase=='play'&&!paused`), kind + ': and into the woods');

  /* playing */
  if (kind == 'keys') {
    const y = await E('IN.yaw'), q = await E('IN.pitch'); await p.keyboard.down('ArrowLeft'); await N(12); await p.keyboard.up('ArrowLeft'); await p.keyboard.down('ArrowUp'); await N(8); await p.keyboard.up('ArrowUp'); ok(await E('IN.yaw') > y + .2 && await E('IN.pitch') > q + .05, 'keys: the arrow keys look around (' + (await E('IN.yaw') - y).toFixed(2) + ', ' + (await E('IN.pitch') - q).toFixed(2) + ')');
    const y2 = await E('IN.yaw'); await N(5); ok(Math.abs(await E('IN.yaw') - y2) < 1e-6, 'keys: and stop when let go'); await p.keyboard.down('/'); ok(await E('!!IN.uk'), 'keys: / uses what is in your hands'); await p.keyboard.up('/'); await p.keyboard.down('ShiftRight'); ok(await E('IN.rmb==1'), 'keys: the right Shift aims'); await p.keyboard.up('ShiftRight'); ok(await E('IN.rmb==0'), 'keys: and lets go');
  }
  /* the phone in your hand (owner msg 160): it comes out ready to write, its own keys are the keyboard */
  if (kind == 'pad') {
    await E(`window.__k=[Net.kind,LB.code,LB.solo,LB.players];Net.kind='online';LB.code=Net.room='ABCD';LB.solo=false;LB.players=[{id:Net.id,name:'You',role:'h'},{id:'x',name:'Mara',role:'h'}];AGE.v='a';__sent.length=0;0`);
    await g.pad('View'); ok(await E(`PH.st=='type'&&OSK.on==$('phI')&&!$('phK').hidden&&!$('osk')?.offsetWidth`), 'pad: View takes the phone out, ready to write (' + await E('PH.st+" "+chatWhy()') + ')');
    for (const k of ['A', 'Right', 'A', 'Y', 'Down', 'A']) await g.pad(k); ok(await E(`$('phI').value`) == 'Qw s', 'pad: the d-pad and A write on it (' + await E(`$('phI').value`) + ')');
    await g.pad('B'); ok(await E(`PH.st=='down'&&!OSK.on`), 'pad: B closes the phone and its keyboard even with text typed');
    await g.pad('View'); ok(await E(`PH.st=='type'&&OSK.on==$('phI')`), 'pad: View takes the phone out again');
    for (const k of ['A', 'Right', 'A', 'Y', 'Down', 'A']) await g.pad(k); await g.pad('Menu'); ok(await E(`__sent.some(m=>m[0]=='chat'&&/^Qw/.test(m[1].x))&&$('phI').value==''&&PH.st=='type'`), 'pad: Menu sends, and it stays out');
    const w = await E(`(()=>{const p=[...G.me.pos],y=IN.yaw;__pad.axes=[0,-1,.8,0];for(let i=0;i<14;i++){T0+=.033;padPoll(.033);logic(.033)}__pad.axes=[0,0,0,0];padPoll(.033);return [Math.hypot(G.me.pos[0]-p[0],G.me.pos[2]-p[2]),Math.abs(IN.yaw-y)]})()`); ok(w[0] > .2 && w[1] > .1, 'pad: you walk and look round with it out (' + w.map(v => v.toFixed(2)) + ')');
    ok(await E(`!/[0-9] ?[/] ?[0-9]/.test($('ph').textContent)`), 'pad: no counts on it'); await g.pad('B'); ok(await E(`PH.st=='down'&&!OSK.on`), 'pad: B with nothing written puts it away');
    await E(`[Net.kind,LB.code,LB.solo,LB.players]=__k;Net.room='';0`);
  }
  /* another device of the account goes into a night: said plainly, and taken back with one press */
  await E(`ACCT.ready=true;window.__nk=Net.kind;Net.kind='online';ME.tok=ME.tok||'t';__sent.length=0;twoTick();0`); ok(await E(`__sent.some(m=>m[0]=='acct'&&m[1].op=='play'&&m[1].on)`), kind + ': the server hears that you play here');
  await E(`Net.on.acct({from:'server',t:'acct',op:'play',other:1});0`); await wait(90); ok(await E(`DLG.on&&/another device/.test($('dlgT').textContent)&&paused`), kind + ': "You are playing on another device", and the night waits'); await g.shot(kind + '-two', out);
  await dev.back(); await wait(90); ok(await E(`!!DLG.on&&!!DLG.on.o.two`), kind + ': back does not get past it'); await go('#dlgR .big', 'to "Play here"'); await dev.press(); await wait(90); ok(await E(`!DLG.on&&!paused&&__sent.filter(m=>m[1]&&m[1].op=='play'&&m[1].on).length==2`), kind + ': and the night is yours again');
  await E(`Net.kind=__nk;0`);
  await dev.start(); await wait(60); ok(await vis('pause'), kind + ': the menu in the night'); await press('#bSet', 'its settings'); await wait(50); ok(await vis('set'), kind + ': open'); await dev.tab(1); await dev.back(); await wait(50); ok(await vis('pause') && !await vis('set'), kind + ': back to the menu, not to the woods'); await press('#bQuit', 'Leave'); ok(await E('!!DLG.on'), kind + ': asks'); await dev.back(); await wait(60); ok(await E('!DLG.on') && await vis('pause'), kind + ': no'); await dev.back(); await wait(40); ok(!await vis('pause') && await E('!paused'), kind + ': and on with the night');
  await E(`(()=>{const h=G.me;h.state='dead';h.hp=0;h.deadT=3;h.how='bled'})();0`); await N(4); const w0 = await E('CAMV.who'); if (kind == 'keys') { await key('ArrowRight'); await N(2) } else { await g.pad('RB'); await N(2) } ok(await E('CAMV.who') != w0, kind + ': dead, and on to the next person');
  await E(`resScene(result('people'),false);0`); await wait(120); ok(await vis('end'), kind + ': the results'); await dev.move('Right'); await wait(40); await go('#bMenu', 'to the main menu'); await dev.press(); await wait(150);
  if (await E('!!DLG.on')) { await go('#dlgR .big', 'yes'); await dev.press(); await wait(100) } ok(await E(`G.phase=='menu'`) && !await vis('end'), kind + ': and out again'); await wait(100); ok(await E(`document.activeElement!=document.body&&$('menu').contains(document.activeElement)||!$('lobby').hidden`), kind + ': with the focus on something (' + await g.at() + ')');
  ok(!g.errs.length, kind + ': no page errors' + (g.errs.length ? ': ' + [...new Set(g.errs)].slice(0, 5).join(' | ') : ''));
  await g.close();
}
if (PARTS.includes('pc')) await walk('pc', 1280, 720, false);
if (PARTS.includes('side')) await walk('side', 844, 390, true);
if (PARTS.includes('up')) await walk('up', 390, 844, true);
if (PARTS.includes('keys')) await ways('keys');
if (PARTS.includes('pad')) await ways('pad');
/* a tablet held upright: the code is at the top, Open lobby at the foot, and every setting lies between them */
if (PARTS.includes('tab')) {
  const g = await navBoot({w: 820, h: 1180, store: {name: 'Ada'}});
  await g.E(`Net.kind='online';Net.send=()=>{};S.tut=1;menuScene();openPlay();createGame(false);LB.stage=1;useCode('ABCD');lobbyUI();0`);
  await g.pad('Down'); await g.E(`$('bCopy').focus();0`); const seen = [];
  for (let i = 0; i < 16; i++) { await g.pad('Down'); await g.p.waitForTimeout(330); seen.push(await g.E(`(e=>{const r=e.getBoundingClientRect(),s=e.closest('[data-part],section');return (e.id||(s?s.dataset.part||s.id||(s.querySelector('h3')||{}).textContent:'?'))+(r.bottom<20||r.top>innerHeight-20?' OUT OF SIGHT':'')})(document.activeElement)`)) }
  ok(['modesec', 'mapsec', 'monsec', 'bStage'].every(i => seen.some(x => x.startsWith(i))) && !seen.some(x => /OUT/.test(x)), 'tab: down from the code goes through the settings to Open lobby, always in sight: ' + [...new Set(seen)].join(', '));
  ok(await g.E(`!/Not set/.test($('vM').textContent)`), 'tab: the mic button never names a button that is not set');
  await g.close();
}
if (fails) { console.log(fails + ' failed'); process.exit(1) }
console.log('any-input ok'); process.exit(0);
