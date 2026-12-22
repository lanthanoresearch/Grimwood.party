// The AI taking over someone who leaves a night (owner message 97, docs/work/join-anytime.md), in Node without a
// browser: the host's page with two other people in the night (a hunter and the monster player; a second, AI monster
// and bots fill the rest). Each way of going is played out on the host: a page that goes quiet (a locked phone),
// says it is hidden, sits on its pause screen, leaves for good, the monster player leaving; then coming back.
// Checks: the AI takes over at once and plays (moves, hunts), the person keeps what they hold, their wounds, life,
// look and name; they stay a person (no AI profile, their own row in Friends with "Away, AI playing", their name in
// the results), bots still make way in the open woods but a person never does; back, they have it where the AI left it;
// the night's totals are sent for the one who left. Usage: node scripts/test-takeover-node.mjs [seed]
import {bootNode} from './lib-node-game.mjs';
const SEED = +(process.argv[2] || 5);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: SEED, day: false});
const E = s => g.ev(s);
const t0 = Date.now();
const run = s => E(`for(let i=0;i<${Math.round(s * 20)};i++){T0+=.05;logic(.05)}0`);
/* the page is in sight (the stub document would say hidden) and records what it sends */
E(`{const d0=document;globalThis.document=new Proxy(d0,{get:(t,k)=>k=='hidden'?false:d0[k]})}window.SENT=[];Net.tr=m=>SENT.push(m);0`);
/* a multiplayer night: me (host), Mara (hunter), Rook (picked as the monster), a second AI monster, bots */
E(`paused=false;menuScene();LB.host=true;LB.solo=false;LB.code='TKAB';LB.key='k';LB.in=1;
  LB.players=[{id:Net.id,pid:'dme',name:'Me',ap:ME.ap,role:'h'},{id:'p2',pid:'a222222',name:'Mara',ap:randAp(),role:'h',fc:'MARA22'},{id:'p3',pid:'a333333',name:'Rook',ap:randAp(),role:'m',fc:'ROOK33'}];
  SET.mon=2;SET.who='pick';SET.pick=['a333333'];SET.fill=true;SET.max=7;SET.mode='classic';SET.len=30;SET.wake=0;SET.open=false;SET.opt={...SET.opt,map:1};
  startNight();Net.room='TKAB';for(let i=0;i<80&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}paused=false;0`);
ok(E('G.phase') == 'play' && !E('G.setup.solo'), 'a multiplayer night is on');
const id = n => E(`G.ents.find(e=>e.name=='${n}').id`);
const M = id('Mara'), R = id('Rook');
ok(E(`G.setup.ents.find(d=>d.id==${M}).fc`) == 'MARA22' && E(`G.setup.ents.find(d=>d.id==${R}).fc`) == 'ROOK33', 'the night keeps each person\'s friend code (so their profile can be opened after they go)');
ok(E(`monsters().length`) == 2 && E(`G.ents.find(e=>e.id==${R}).mon`) && E(`aiIsBot(monsters().find(m=>m.id!=${R}).id)`), 'Rook is the first monster, an AI the second');
/* 0. the host's own page hidden: the AI plays the host's person, and gives it back on return */
E(`window.__hid=1;globalThis.document=new Proxy(document,{get:(t,k)=>k=='hidden'?!!window.__hid:t[k]})`);
run(.2);
ok(E(`!!G.me.ai&&G.me.afk==1`), 'the host\'s page hidden: the AI plays for the host ' + E(`JSON.stringify({alive:alive(G.me),out:G.me.out,own:G.me.own==Net.id,hid:document.hidden,ph:G.phase,w:G.winner})`));
E(`window.__hid=0`);
run(.2);
ok(E(`!G.me.ai&&!G.me.away`), 'in sight again: the host plays again');
/* Mara holds a torch and is hurt; her page sends inputs for a while */
E(`{const e=G.ents.find(e=>e.id==${M});e.tool={id:40999,k:'torch'};e.life=55;e.wound[1]=1;refreshHold(e)}0`);
const snap = n => E(`(()=>{const e=G.ents.find(e=>e.id==${n});return JSON.stringify({name:e.name,ap:e.ap,tool:e.tool&&e.tool.k,life:Math.round(e.life),wound:(e.wound||[]).map(v=>v>0?1:0),mon:!!e.mon,skin:e.skin})})()`);
const feed = (from, eid, s) => { for (let i = 0; i < s * 20; i++) { E(`Net.on.in({from:'${from}',eid:${eid},I:{...IDLE},c:G.t,q:${i + 1}});T0+=.05;logic(.05)`) } };
feed('p2', M, 2); feed('p3', R, 0.1);
ok(!E(`G.ents.find(e=>e.id==${M}).ai`), 'Mara plays herself while her page sends');
/* 1. her page goes quiet (a locked phone, a frozen page): the AI takes her person within a few seconds, she stays hers */
const before = snap(M), p0 = E(`G.ents.find(e=>e.id==${M}).pos.slice()`);
run(3);
ok(!E(`G.ents.find(e=>e.id==${M}).ai`), 'quiet for 3 s: still hers');
run(3.5);
ok(E(`!!G.ents.find(e=>e.id==${M}).ai&&G.ents.find(e=>e.id==${M}).afk==1&&G.ents.find(e=>e.id==${M}).own=='p2'`), 'quiet for 6.5 s: the AI plays for her (her page can still take it back)');
ok(E(`packEnt(G.ents.find(e=>e.id==${M})).aw`) == 2, 'everyone is told she is away (aw 2)');
{ const a = JSON.parse(snap(M)), b = JSON.parse(before); delete a.life; delete b.life; ok(JSON.stringify(a) == JSON.stringify(b), 'the same person: name, look, the torch in hand, the wound' + (JSON.stringify(a) == JSON.stringify(b) ? '' : ' ' + JSON.stringify(a) + ' was ' + JSON.stringify(b))) }
/* the Friends panel: her own row, a quiet note; no AI profile */
const row = () => E(`JSON.stringify(inGamePeople().find(p=>p.name=='Mara')||null)`);
ok(JSON.parse(row()).away && E(`tkLine(inGamePeople().find(p=>p.name=='Mara'))`) == 'Away, AI playing', 'Friends, In this game: "Mara", "Away, AI playing"');
ok(!E(`aiPeople().some(p=>p.ai==${M})`), 'not listed among the AI people (no AI profile)');
/* she taps the screen again: her first input gives it back, where it is now */
const pa = E(`G.ents.find(e=>e.id==${M}).pos.slice()`);
feed('p2', M, 0.1);
ok(E(`!G.ents.find(e=>e.id==${M}).ai&&!G.ents.find(e=>e.id==${M}).away`), 'her first input: hers again');
ok(Math.hypot(pa[0] - E(`G.ents.find(e=>e.id==${M}).pos[0]`), pa[2] - E(`G.ents.find(e=>e.id==${M}).pos[2]`)) < 1, 'from where the AI left her');
/* 2. her page says it is hidden: the AI at once; on her pause screen it keeps playing; back playing, hers */
E(`Net.on.aw({from:'p2',st:'h'})`);
ok(E(`!!G.ents.find(e=>e.id==${M}).ai`), 'hidden: the AI at once');
for (let i = 0; i < 6; i++) { E(`Net.on.aw({from:'p2',st:'p'})`); run(1) }
ok(E(`!!G.ents.find(e=>e.id==${M}).ai`), 'back but on her pause screen: the AI keeps playing until she resumes');
E(`Net.on.aw({from:'p2',st:'b'})`);
ok(E(`!G.ents.find(e=>e.id==${M}).ai`), 'Resume: hers');
/* on the pause screen without having gone: she keeps her person (no AI) as long as the page says it is there */
for (let i = 0; i < 9; i++) { E(`Net.on.aw({from:'p2',st:'p'})`); feed('p3', R, 0.05); run(.95) }
ok(!E(`G.ents.find(e=>e.id==${M}).ai`), 'paused for 9 s with her page in sight: still hers');
/* 3. she leaves for good (Leave, or the tab closed: the server's bye) */
feed('p2', M, 0.2);
const b2 = snap(M);
E(`Net.on.bye({from:'p2',code:'TKAB',drop:1})`);
const e2 = `G.ents.find(e=>e.id==${M})`;
ok(E(`!!${e2}.ai&&!${e2}.own&&${e2}.away`), 'she left: the AI plays for her at once');
ok(snap(M) == b2, 'still Mara: name, look, torch, life and wound unchanged');
ok(E(`aiIsBot(${M})`) == false && !E(`aiPeople().some(p=>p.ai==${M})`), 'still a person, not an AI player (no AI profile)');
const r2 = JSON.parse(row());
ok(r2 && r2.gone && r2.fc == 'MARA22' && E(`tkLine(inGamePeople().find(p=>p.name=='Mara'))`) == 'Away, AI playing', 'still in Friends, In this game, with her friend code (her own profile opens): "Away, AI playing"');
/* the AI plays her: she moves about over the next half minute */
let path = 0, last = E(`${e2}.pos.slice()`);
for (let i = 0; i < 30; i++) { run(1); const p = E(`${e2}.pos.slice()`); path += Math.hypot(p[0] - last[0], p[2] - last[2]); last = p }
ok(path > 8, `the AI plays her (${path.toFixed(0)} m walked in 30 s)`);
ok(E(`${e2}.tool&&${e2}.tool.k`) == 'torch' || E(`G.items.some(it=>it.id==40999)`), 'the torch is still hers (or put down by the AI, still in the woods)');
/* the open woods: a bot makes way for a joiner, never someone who left */
E(`LB.pub=1`);
const fade = E(`botToFade()`);
ok(fade && fade != M && E(`aiIsBot(${fade})`), 'open woods: a bot makes way for a joiner (' + E(`G.ents.find(e=>e.id==${fade}).name`) + '), not Mara');
E(`LB.pub=0`);
/* 4. the monster player leaves (removed by the host, or gone) */
feed('p3', R, 0.2);
const bR = snap(R);
E(`Net.on.bye({from:'p3',code:'TKAB'})`);
const eR = `G.ents.find(e=>e.id==${R})`;
ok(E(`!!${eR}.ai&&${eR}.ai.idx==monsters().indexOf(${eR})&&${eR}.away`), 'the monster player left: the AI plays it as the first monster');
ok(snap(R) == bR, 'still Rook\'s monster: name, skin, life');
let mp = 0; last = E(`${eR}.pos.slice()`);
for (let i = 0; i < 20; i++) { run(1); const p = E(`${eR}.pos.slice()`); mp += Math.hypot(p[0] - last[0], p[2] - last[2]); last = p }
ok(mp > 15, `the AI hunts with Rook's monster (${mp.toFixed(0)} m in 20 s)`);
/* the results: both credited as themselves */
const res = JSON.parse(E(`JSON.stringify(result('people'))`));
const pr = res.P.find(p => p.id == M), mr = res.M.find(m => m.id == R), ma = res.M.find(m => m.id != R);
ok(pr && pr.n == 'Mara' && !pr.ai, 'results: Mara by name, not marked AI');
ok(mr && mr.n == 'Rook' && ma && ma.n == '', 'results: Rook\'s monster by name; the AI monster stays unnamed (shown as an AI)');
/* 5. Mara comes back (a new page, her account): her person exactly where the AI left it, the AI on until she plays */
const pb = E(`${e2}.pos.slice()`), lb = E(`Math.round(${e2}.life)`);
E(`SENT.length=0;admitBack('p2b',${e2},{pid:'a222222',acc:'222222'})`);
ok(E(`${e2}.own=='p2b'&&${e2}.afk==1&&!!${e2}.ai`), 'back: hers, the AI holding on until her page plays');
ok(E(`SENT.some(m=>m.t=='resume'&&m.eid==${M})&&SENT.some(m=>m.t=='bk'&&m.own=='p2b')`), 'she gets the whole night and her person; everyone hears she is back');
feed('p2b', M, 0.1);
const pn = E(`${e2}.pos.slice()`);
ok(E(`!${e2}.ai&&!${e2}.away`) && Math.hypot(pb[0] - pn[0], pb[2] - pn[2]) < 1.5 && Math.abs(lb - E(`Math.round(${e2}.life)`)) < 5, 'she plays on from where the AI left her');
ok(!JSON.parse(row()).away, 'Friends: no longer away');
/* 6. the night ends: the totals of someone who left go to their account (the server checks the rest) */
E(`SENT.length=0;Net.kind='online';tkCred(G.R=result('people'));Net.kind='offline'`);
const c = JSON.parse(E(`JSON.stringify(SENT.find(m=>m.t=='cred')||null)`));
ok(c && c.L.length == 1 && c.L[0].k == 'a333333' && c.L[0].d.m == 1, 'the night counts for Rook\'s account (gone), not Mara\'s (back: her page counts it)');
/* 8. a resumed host (its page reloaded): the others are people, the AI playing for them, not bots */
E(`{const s=JSON.parse(JSON.stringify(G.setup));s.ents.forEach(d=>{const mine=d.id==G.me.id;d.own=mine?Net.id:null;d.away=!mine&&!d.ai?1:0});G.setup=s}`);
ok(E(`!aiIsBot(${M})&&!aiIsBot(${R})`), 'after the host takes a night back: people are not counted as bots');
await g.close();
console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (fails ? fails + ' failed' : 'takeover ok'));
process.exit(fails || process.exitCode ? 1 : 0);
