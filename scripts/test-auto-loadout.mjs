// Loadouts that come on by themselves for a season or a mode (docs/work/auto-loadout.md, src/js/93e-auto-loadout.js), the
// whole game twice in Node without a browser: a host and somebody who joins, with the messages between them carried by hand.
// The rules (one loadout for each, a mode before a season, picked by hand stays, what you wore before comes back), what is
// kept, and that the others are told once for each change.
// Usage: node scripts/test-auto-loadout.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (!c && x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++ };
const A = await bootNode({bare: true}), B = await bootNode({bare: true}), J = (g, s) => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`));
const LO = `[{id:'l1',name:'Everyday',ap:{st:1}},{id:'l2',name:'Cold gear',ap:{st:2}},{id:'l3',name:'Hunter',ap:{st:3}},{id:'l4',name:'Other',ap:{st:4}}]`;

/* ---------- the rules ---------- */
const W = J(A, `return loWhens()`), modes = J(A, `return MODE_LIST`);
ok(W.slice(0, 2).map(x => x[1]).join() == 'Summer,Winter' && W.slice(2).map(x => x[0]).join() == modes.join() && W.every(x => x[1]), 'every season and every mode of the game can be chosen: ' + W.map(x => x[1]).join(', '));
ok(J(A, `MODE_LIST.push('zz');MODES.zz={n:'New one'};const r=loWhens().at(-1);MODE_LIST.pop();delete MODES.zz;return r`).join() == 'zz,New one', 'a mode added later is there by itself');
const R = J(A, `const L=${LO},o={};o.none=loChoose(L,{mode:'hunt',sea:1},null,'l1');o.m0=loGive(L,'l2','sea1');loGive(L,'l3','hunt');loGive(L,'l3','reach');
  o.w=loChoose(L,{mode:'classic',sea:1},null,'l1');o.h=loChoose(L,{mode:'hunt',sea:1},null,'l1');o.s=loChoose(L,{mode:'classic',sea:0},null,'l1');o.no=loChoose(L,null,null,'l1');
  o.from=(loGive(L,'l4','sea1')||{}).id;o.moved=L.map(l=>(l.on||[]).join('+'));loGive(L,'l4','sea1');o.off=L.map(l=>'on' in l);return o`);
ok(R.none.id == 'l1' && !R.none.k, 'none by default: the loadout of the main menu');
ok(R.w.id == 'l2' && R.w.k == 'sea1' && R.s.id == 'l1' && R.no.id == 'l1', 'Winter puts its loadout on, summer does not, nor a night nothing is known about', R);
ok(R.h.id == 'l3' && R.h.k == 'hunt', 'the hunt in winter: the mode goes before the season');
ok(R.m0 === null && R.from == 'l2' && R.moved.join() == ',,hunt+reach,sea1' && R.off.join() == 'false,false,true,false', 'given to another it moves, and taken off nothing is left of it', R);
const H = J(A, `const L=${LO};loGive(L,'l2','sea1');loGive(L,'l3','hunt');const c=(m,s,h)=>loChoose(L,{mode:m,sea:s},h,'l1').id,w={id:'l4',k:'sea1'},n={id:'l4',k:''};
  return [c('classic',1,w),c('night',1,w),c('hunt',1,w),c('classic',1,w),c('classic',0,w),c('classic',0,n),c('classic',1,n),c('classic',0,n),c('classic',1,{id:'gone',k:'sea1'})]`);
ok(H.slice(0, 2).join() == 'l4,l4', 'picked by hand in winter: it stays, in another mode too', H);
ok(H[2] == 'l3' && H[3] == 'l4', 'until the host makes it a hunt, which has a loadout of its own; back in the winter night it is the one you picked', H);
ok(H[4] == 'l4' && H[5] == 'l4' && H[6] == 'l2' && H[7] == 'l4', 'picked where nothing came on: until the night becomes one with its own', H);
ok(H[8] == 'l2', 'picked by hand and removed since: as if never picked', H);

/* ---------- what is kept ---------- */
const K = J(A, `const L=loOnClean([{id:'a',on:['sea1','sea1','hunt']},{id:'b',on:['hunt','reach',5,null,'<b>']},{id:'c',on:'hunt'},{id:'d'},{id:'e',on:['later9']}]);return L.map(l=>l.on||0)`);
ok(JSON.stringify(K) == '[["hunt","sea1"],["reach"],0,0,["later9"]]', 'from an old, a broken or a newer save: each once, nothing breaks, unknown ones stay', K);
const S = J(A, `ME.loadouts=${LO};ME.cur='l1';ME.ap=joinAp(ME.person,{st:1});lookSave();const a=lookDirty();loGive(ME.loadouts,'l2','sea1');const b=lookDirty(),u=!store.get('loadouts',[])[1].on;loGive(ME.loadouts,'l2','sea1');const c=lookDirty();loGive(ME.loadouts,'l2','sea1');loGive(ME.loadouts,'l3','hunt');lookSave();return [a,b,u,c,lookDirty(),store.get('loadouts',[]).map(l=>l.on||0),myLoadouts().map(l=>l.on||0)]`);
ok(S.slice(0, 5).join() == 'false,true,true,false,false' && JSON.stringify(S[5]) == '[0,["sea1"],["hunt"],0]' && JSON.stringify(S[6]) == JSON.stringify(S[5]), 'part of the look: unsaved until Save, then kept with the loadout', S);

/* ---------- alone ---------- */
const st = g => J(g, `const p=LB.players.find(p=>p.id==Net.id)||{};return [p.load,p.ap&&p.ap.st,loWhy()]`);
A.ev(`G.phase='menu';Net.id='A';SET.opt=seaPick(SET.opt,0);SET.mode='classic';hostGame(1);0`);
ok(st(A)[0] == 'Everyday', 'alone in summer: your own', st(A));
A.ev(`SET.opt=seaPick(SET.opt,1);svL();0`); let s = st(A); ok(s[0] == 'Cold gear' && s[1] == 2 && s[2] == 'For Winter', 'switched to winter: ' + s.join(', '), s);
A.ev(`SET.mode='hunt';svL();0`); s = st(A); ok(s[0] == 'Hunter' && s[2] == 'For Hunt the monster', 'and to the hunt: ' + s.join(', '), s);
ok(J(A, `return castNight().setup.ents.find(e=>e.own=='A').ap.st`) == 3, 'and that is who walks into the woods');
A.ev(`lobbyPickLoadout('l4');0`); ok(st(A)[0] == 'Other' && !st(A)[2], 'picked by hand: ' + st(A)[0]);
A.ev(`nextNight();0`); ok(st(A)[0] == 'Other', 'and still after that night'); A.ev(`hostGame(1);0`); ok(st(A)[0] == 'Hunter', 'a new game starts anew');
A.ev(`SET.mode='classic';SET.opt=seaPick(SET.opt,0);svL();0`);
ok(st(A)[0] == 'Everyday' && J(A, `return [ME.cur,ME.savedCur,ME.ap.st,lookDirty(),store.get('loadout','')]`).join() == 'l1,l1,1,false,l1', 'back in summer you wear what you had, and nothing of yours has changed', [st(A), J(A, `return [ME.cur,ME.savedCur,ME.ap.st,lookDirty(),store.get('loadout','')]`)]);

/* ---------- a host and somebody who joins ---------- */
let log = [], meta = null; const G = {A, B};
/* (what a page sends is kept in the page and fetched from there) */
for (const n in G) G[n].ev(`Net.id='${n}';Net.kind='online';window.__out=[];Net.send=(t,d)=>{__out.push(JSON.stringify({t,from:'${n}',code:Net.room,...d}))};0`);
const pump = (max = 40) => { let n = 0; for (; n < max; n++) {
  let any = 0;
  for (const n of ['A', 'B']) for (const x of G[n].ev(`__out.splice(0)`)) {
    any = 1; const m = JSON.parse(x); log.push(m); if (m.t == 'lob') meta = {...m.cfg, opt: undefined, ph: m.ph};
    if (m.t == 'host') G[n].ev(`Net.on.code({from:'server',code:'ABCD'});0`);
    else if (m.t == 'peek') G[n].ev(`Net.on.peek(${JSON.stringify({from: 'server', code: m.code, meta})});0`);
    else for (const o of ['A', 'B']) if (o != n && (!m.to || m.to == o) && hears(o, m.t)) G[o].ev(`Net.on[${JSON.stringify(m.t)}](JSON.parse(${JSON.stringify(x)}));0`);
  }
  if (!any) break;
} return n };
const hears = (o, t) => G[o].ev(`typeof Net.on[${JSON.stringify(t)}]`) == 'function';
const cnt = t => log.filter(m => m.t == t).length;
B.ev(`G.phase='menu';ME.name='Bea';ME.loadouts=${LO};ME.cur='l1';ME.ap=joinAp(ME.person,{st:1});loGive(ME.loadouts,'l2','sea1');loGive(ME.loadouts,'l3','hunt');lookSave();0`);
A.ev(`ME.name='Ada';SET.fill=false;SET.late=true;hostGame(0,false,'');0`); pump(); A.ev(`LB.locked=1;LB.stage=0;pushLobby();0`); pump();
const seen = () => J(A, `const p=LB.players.find(p=>p.id=='B')||{};return [p.load,p.ap&&p.ap.st]`);
A.ev(`SET.opt=seaPick(SET.opt,1);svL();0`); pump(); log = [];
B.ev(`joinCode('ABCD');0`); let n = pump();
ok(cnt('peek') == 1 && log.find(m => m.t == 'join').load == 'Cold gear' && seen().join() == 'Cold gear,2' && cnt('load') == 0, 'joining a winter lobby by its code: dressed for it as you come in, and the host sees it', [log.map(m => m.t), seen()]);
ok(st(B)[2] == 'For Winter' && n < 12, 'the line on your page says why');
log = []; A.ev(`SET.mode='hunt';svL();0`); n = pump(); ok(seen()[0] == 'Hunter' && st(B)[0] == 'Hunter' && cnt('load') == 1 && n < 12, 'the host makes it a hunt: told once, and it is quiet again', [log.map(m => m.t), n]);
log = []; for (let i = 0; i < 20; i++) { A.ev(`pushLobby();0`); pump() } ok(cnt('load') == 0, 'twenty more lists from the host: not a word');
/* an older list still on its way: the person in the ring does not change back */
log = []; B.ev(`const P=JSON.parse(JSON.stringify(LB.players));P.find(p=>p.id=='B').ap.st=1;Net.on.lob({from:'A',ph:'lobby',P,cfg:LB.cfg});0`); ok(st(B)[1] == 3 && (pump(), cnt('load') == 0), 'an older list from the host changes nothing on you');
B.ev(`lobbyPickLoadout('l4');0`); pump(); ok(seen()[0] == 'Other' && !st(B)[2], 'picked by hand: everybody sees it');
A.ev(`SET.len=30;svL();SET.opt={...SET.opt,dark:2};svL();0`); pump(); ok(seen()[0] == 'Other', 'and the host changing other things does not touch it');
B.ev(`LB.loadId='';LB.in=0;LB.code='';Net.room=null;0`); A.ev(`LB.players=LB.players.filter(p=>p.id!='B');0`); B.ev(`joinCode('ABCD');0`); pump(); ok(seen()[0] == 'Other', 'out and in again: still the one you picked for this game');
A.ev(`SET.mode='classic';svL();0`); pump(); ok(seen()[0] == 'Cold gear', 'the host changes to a night with a loadout of its own: that one');
A.ev(`SET.opt=seaPick(SET.opt,0);svL();0`); pump(); ok(seen()[0] == 'Other', 'nothing fits: what you had in this game');
/* into a night that is on */
B.ev(`LB.loadId='';LOA.hand=null;LB.in=0;LB.code='';Net.room=null;LB.peek=null;0`); A.ev(`LB.players=LB.players.filter(p=>p.id!='B');SET.mode='hunt';svL();0`); pump();
meta = {...meta, ph: 'night'}; log = []; B.ev(`joinCode('ABCD');0`); pump(3); ok(log.find(m => m.t == 'join').load == 'Hunter', 'into a running hunt: dressed for it before the host puts you in');
/* the public game: during its results they are dressed for the next one already */
pump(); const pub = J(B, `LB.in=1;LB.joining=null;LB.code='ABCD';LB.loadId='';let n=100;while(pubGame(n+1).mode!='hunt'||pubGame(n).mode=='hunt')n++;PB.off=(900*n+600)*1000-Date.now();PB.at=0;G.phase='play';LB.cfg={pub:1,pn:n,mode:pubGame(n).mode,opt:{sea:0}};const a=loNow(myLoadouts()).id;G.phase='res';const b=loNow(myLoadouts()).id;PB.off=0;G.phase='menu';return [a,b]`);
ok(pub.join() == 'l1,l3', 'the public game goes on to a hunt: the hunter is on before it begins', pub);
const beh = J(B, `LB.in=1;LB.joining=null;LB.code='ABCD';let n=100;while(pubGame(n).mode!='hunt'||pubGame(n+1).mode=='hunt')n++;G.phase='res';G.setup={pub:{n:n-1}};LB.cfg={pub:1,pn:n,mode:'hunt',opt:{sea:0}};const a=loNow(myLoadouts()).id;G.setup=null;G.phase='menu';return a`);
ok(beh == 'l3', 'the next one is on and this page is behind: dressed for that one, not for the one after', beh);
/* who comes in during the results of the public game, before the lobby is ever seen: in the next night in the right clothes */
B.ev(`__out.length=0;LB.host=false;LB.in=0;LB.hold=null;PB.wait=null;LB.code=LB.joining='ABCD';Net.room='ABCD';LB.loadId='';LOA.hand=null;let n=100;while(pubGame(n+1).mode!='hunt'||pubGame(n).mode=='hunt')n++;window.__n=n;PB.off=(900*n+600)*1000-Date.now();LB.peek={code:'ABCD',meta:{mode:pubGame(n).mode}};joinAsk('ABCD');0`);
const d0 = B.ev(`__out.splice(0)`).map(x => JSON.parse(x)); const lobR = `Net.on.lob({from:'A',ph:'res',P:[{id:'A',name:'Ada'},{id:'B',name:'Bea',ap:{st:1}}],cfg:{pub:1,pn:__n,left:30,mode:pubGame(__n).mode,opt:{sea:0},mon:1}});0`;
B.ev(`Net.on.ok({from:'A',res:1,nx:1});0`); B.ev(lobR); B.ev(lobR); const d1 = B.ev(`__out.splice(0)`).map(x => JSON.parse(x)).filter(m => m.t == 'load');
ok(d0[0].load == 'Everyday' && d1.length == 1 && d1[0].load == 'Hunter', 'into the public game during its results: dressed for the next one, told once', [d0.map(m => m.load), d1.map(m => m.load)]);
/* somebody else hosts, or the line was down: said once more, in case it got lost */
B.ev(`Net.on.mig({from:'server',code:'ABCD',host:'C',old:'A'});0`); B.ev(lobR); B.ev(lobR); const d2 = B.ev(`__out.splice(0)`).filter(x => JSON.parse(x).t == 'load'); ok(d2.length == 1, 'another host: told once more, not more often', d2.length);
/* held at the door while the next night begins: what kind it is now is asked again */
B.ev(`window.__later=[];window.setTimeout=f=>{__later.push(f);return 1};PB.off=0;LB.in=0;LB.cfg=null;LB.joining=LB.code='ABCD';LB.peek=LOA.used={code:'ABCD',meta:{mode:'classic'}};Net.on.hold({from:'A',why:'cut'});__later.splice(0).forEach(f=>f());0`);
const d3 = B.ev(`__out.splice(0)`).map(x => JSON.parse(x).t); B.ev(`Net.on.peek({from:'server',code:'ABCD',meta:{mode:'hunt'}});0`); const d4 = B.ev(`__out.splice(0)`).map(x => JSON.parse(x));
ok(d3.join() == 'peek' && d4.length == 1 && d4[0].t == 'join' && d4[0].load == 'Hunter', 'held at the door as another night begins: asked again, and dressed for that one', [d3, d4.map(m => [m.t, m.load])]);
B.ev(`LB.joining=null;LB.hold=null;LB.code='';window.setTimeout=()=>0;0`);
/* said once in a night nobody saw it before, and never to the monster */
const say = J(B, `LOA.why='sea1';LOA.name='Cold gear';LOA.said='';G.me={mon:1};const m=loLine();G.me={};const a=loLine(),b=loLine();G.me=null;return [m,a,b]`);
ok(say.join('|') == '|Cold gear is on for Winter.|', 'into a night without having seen it: said once, not to the monster', say);
/* a page without the server's answer */
const as = J(B, `Net.kind='online';LB.joining='WXYZ';LB.peek=null;let k=0;loAsk('WXYZ',()=>k++);const a=k;loAsked();loAsked();return [a,k]`);
ok(as.join() == '0,1', 'the server does not answer: you go in all the same, once', as);
ok(A.errs.length + B.errs.length == 0, 'no errors', [...A.errs, ...B.errs].slice(0, 3));
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
