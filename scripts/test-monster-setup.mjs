// Setting up the monsters (docs/work/three-monsters.md section 2, src/js/94d-monsters-setup.js), in Node without a browser:
// every mix of what they are and who plays them, "Who is the monster" outside never saying anything else than the rows,
// what everyone else in the lobby sees, a change of host, joining late, saved setups, the open woods, a monster that comes
// back, older saves and older pages in the same game.
// Usage: node scripts/test-monster-setup.mjs
import {nodeWorld} from './lib-node-world.mjs';
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++ };
/* one page: a host with three friends (B wants to be the monster, C does not mind, D would rather not) */
const PEOPLE = `[{id:Net.id,pid:myPid(),name:'Host',ap:ME.ap,role:'h'},{id:'cB',pid:'dB',name:'Bea',ap:ME.ap,role:'m'},{id:'cC',pid:'dC',name:'Cal',ap:ME.ap,role:'e'},{id:'cD',pid:'dD',name:'Dot',ap:ME.ap,role:'h'}]`;
const page = (keep, seed = 3) => { const W = nodeWorld({seed, keep: keep || {}}), E = W.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`)); E(`Net.id='cA';gl=document;0`); return {E, J} };
const lobby = (P, solo = 0) => P.E(`LB.host=true;LB.solo=${!!solo};LB.code=${solo ? "''" : "'WXYZ'"};LB.players=${solo ? PEOPLE + '.slice(0,1)' : PEOPLE};SET.max=8;0`);
/* the monsters of a night as cast: who (a connection, or 'ai') and what */
const CAST = `(()=>{const s=castNight().setup;return {M:s.ents.filter(e=>e.mon).map(e=>[e.own||'ai',e.mtype,e.skin,e.rk||0,e.name]),H:s.ents.filter(e=>!e.mon).length,HP:s.ents.filter(e=>!e.mon&&e.own).map(e=>e.own),n:s.ents.length}})()`;

{ const P = page(); lobby(P);
  console.log('-- every mix of kinds and players');
  const KIND = {b: [0], p: [1], r: [0, 1]}, own = {me: 'cA', 'p:dB': 'cB', 'p:dD': 'cD', ai: 'ai'};
  let n = 0, bad = [], seen = {};
  for (const mon of [1, 2]) for (const k0 of 'bpr') for (const k1 of mon > 1 ? 'bpr' : 'b') for (const w0 of ['rand', 'me', 'ai', 'p:dB', 'p:dD']) for (const w1 of mon > 1 ? ['rand', 'me', 'ai', 'p:dB', 'p:dD'] : ['ai']) {
    if (w0 == w1 && w0 != 'rand' && w0 != 'ai') continue;   // one person cannot be both (the setup changes places)
    P.E(`SET.mon=${mon};SET.mk=['${k0}','${k1}'];SET.mw=['${w0}','${w1}'];SET.fill=${n % 2 == 0};0`);
    const r = P.J(CAST), W = [w0, w1], K = [k0, k1]; n++;
    let good = r.M.length == mon && r.H >= 1 && r.n <= 8 && new Set([...r.M.map(m => m[0]).filter(x => x != 'ai'), ...r.HP]).size == 4 && r.M.filter(m => m[0] != 'ai').length + r.HP.length == 4;
    r.M.forEach((m, i) => { if (!KIND[K[i]].includes(m[1]) || m[2] != i || m[3] != (K[i] == 'r' ? 1 : 0) || W[i] != 'rand' && m[0] != own[W[i]]) good = false; if (K[i] == 'r') seen[m[1]] = 1 });
    /* Random: Bea asked, so she is always one of them when a place is drawn; Dot never */
    if (W.slice(0, mon).includes('rand') && (!r.M.some(m => m[0] == 'cB') || r.M.some((m, i) => m[0] == 'cD' && W[i] == 'rand'))) good = false;
    if (!good) bad.push([mon, k0, k1, w0, w1, r]);
  }
  ok(!bad.length, n + ' mixes: each monster is what its row says, played by who its row says, everyone in once', bad.slice(0, 2));
  ok(seen[0] && seen[1], 'Random draws both kinds');
  /* small and full tables */
  bad = []; for (const mon of [1, 2]) for (const max of [2, 3, 4, 5]) for (const w of [['rand', 'rand'], ['ai', 'ai'], ['me', 'p:dB'], ['ai', 'p:dD'], ['pick', 'pick']]) for (const np of [1, 2, 3, 4]) {
    if (np > max) continue; P.E(`SET.max=${max};SET.mon=${mon};SET.mw=${JSON.stringify(w)};LB.players=${PEOPLE}.slice(0,${np});0`); const r = P.J(CAST);
    if (!(r.M.length >= 1 && r.H >= 1 && r.n <= max + (np == max && !r.M.some(m => m[0] != 'ai') ? 1 : 0))) bad.push([mon, max, w, np, r]);
  }
  ok(!bad.length, 'small and full tables: at least one monster and one hunted, and no more than the Players number', bad.slice(0, 3));
}
{ const P = page(); lobby(P);
  console.log('-- the rows and "Who is the monster" outside agree');
  P.E(`SET.mon=2;SET.mw=['rand','rand'];mwOuter('me');0`); ok(P.J('SET.mw') + '' == 'me,rand', 'outside fills the first row only', P.J('SET.mw'));
  P.E(`mwSet(1,'me');0`); ok(P.J('SET.mw') + '' == 'rand,me' && P.J('mwOuterVal()') == 'rand', 'someone who already plays the other one changes places', P.J('SET.mw'));
  P.E(`mwSet(0,'p:'+myPid());0`); ok(P.J('SET.mw')[1] == 'rand', 'also when it is the host picked by name', P.J('SET.mw'));
  P.E(`SET.mw=['rand','ai'];mwOuter('pick');0`); ok(P.J('mwOuterVal()') == 'pick' && P.J('mwView()')[0].w == 'pick' && P.J('mwLobby()')[0].k == 'pick', 'Pick, nobody tapped yet');
  P.E(`mwTap(LB.players[1]);mwTap(LB.players[3]);0`); ok(P.J('mwView().map(v=>v.id)') + '' == 'cB,cD' && P.E('mwOuterVal()') == 'pick' && P.J('LB.players.map(p=>monWill(p))') + '' == 'false,true,false,true', 'tapping people fills the first, then the second', P.J('mwView()'));
  P.E(`mwTap(LB.players[1]);0`); ok(P.J('mwView().map(v=>v.w)') + '' == 'pick,i', 'tapping again lets them go, and the other keeps their monster');
  P.E(`SET.mon=1;mwOuter('ai');0`); ok(P.E('ROOM()') == 7, 'an AI monster takes a place'); P.E(`SET.mon=2;0`); ok(P.J('SET.mw') + '' == 'ai,ai' && P.E('ROOM()') == 6, 'a second one follows the first until it is set', P.J('SET.mw'));
  P.E(`mwSet(1,'p:dB');LB.players.splice(1,1);0`); ok(P.J('mwView()')[1].w == 'pick' && P.J(CAST).M.map(m => m[0]) + '' == 'ai,ai', 'a picked person who left: the AI plays it', P.J('mwView()'));
  P.E(`LB.players.push({id:'cB2',pid:'dB',name:'Bea',role:'m'});0`); ok(P.J('mwView()')[1].id == 'cB2', '... and it is theirs again when they come back');
}
{ const P = page(); lobby(P, 1);
  console.log('-- alone with AI');
  for (const [v, want] of [['ai', 'ai'], ['me', 'me'], ['rand', 'rand']]) for (const mon of [1, 2]) { P.E(`SET.mon=${mon};SET.mwA=['ai','ai'];mwOuter('${v}');0`); if (P.E('mwOuterVal()') != want) ok(false, 'alone: ' + v) }
  P.E(`SET.mon=2;SET.mk=['b','p'];SET.mwA=['ai','me'];0`); let r = P.J(CAST);
  ok(P.E('mwOuterVal()') == 'me' && r.M[1][0] == 'cA' && r.M[1][1] == 1 && r.M[0][0] == 'ai' && r.M[0][1] == 0, 'you choose which of the two you play as', r);
  P.E(`mwOuter('ai');0`); ok(P.J('SET.mwA') + '' == 'ai,ai', '"Hunted" outside: neither row says you');
  let me = 0; for (let i = 0; i < 60; i++) { P.E(`SET.mwA=['rand','ai'];0`); if (P.J(CAST).M.some(m => m[0] == 'cA')) me++ } ok(me > 12 && me < 48, 'Either is a coin toss (' + me + ' of 60)');
  P.E(`SET.soloWho='me';0`); ok(P.J('SET.mwA') + '' == 'me,ai', 'the older word still works');
}
{ const A = page(), B = page(); lobby(A); lobby(B); B.E(`Net.id='cB';0`);
  console.log('-- everyone else in the lobby, and a change of host');
  let bad = [], bad2 = [], bad3 = [];
  for (const mk of [['b', 'p'], ['p', 'p'], ['r', 'b']]) for (const mw of [['me', 'p:dB'], ['rand', 'p:dD'], ['p:dB', 'ai'], ['ai', 'rand'], ['p:dC', 'me']]) for (const mon of [1, 2]) {
    A.E(`SET.mon=${mon};SET.mk=${JSON.stringify(mk)};SET.mw=${JSON.stringify(mw)};0`);
    const cfg = A.E('JSON.stringify(lobCfg())'); if (/dB|dC|dD/.test(cfg)) bad3.push(cfg);
    B.E(`LB.host=false;G.phase='menu';LB.players=${PEOPLE.replace('Net.id,pid:myPid()', "'cA',pid:'cA'")}.map(({pid,...p})=>p);LB.cfg=${cfg};0`);
    if (A.E('JSON.stringify(mwView())') != B.E('JSON.stringify(mwView())') || A.E('mwText(mwLobby()).replace("you","Bea")') .replace(/Bea|Host/g, 'X') != B.E('mwText(mwLobby())').replace(/you|Bea|Host/g, 'X') && mon > 1) bad.push([mk, mw, mon, A.J('mwView()'), B.J('mwView()'), B.E('mwText(mwLobby())')]);
    /* the host leaves: B hosts now */
    B.E(`LB.code='WXYZ';becomeHost('cA');0`);
    const v = B.J('mwView()'), want = mw.slice(0, mon).map(w => w == 'me' ? 'rand' : w == 'p:dB' ? 'cB' : w == 'p:dC' ? 'cC' : w == 'p:dD' ? 'cD' : w);
    if (v.map(x => x.id || x.w) + '' != want + '' || v.map(x => x.mk) + '' != mk.slice(0, mon) + '' || !B.J(CAST).M.length) bad2.push([mk, mw, mon, v, want]);
  }
  ok(!bad.length, 'they see the same monsters and the same people', bad[0]); ok(!bad3.length, 'nobody\'s lasting id is told to the others', bad3[0]);
  ok(!bad2.length, 'the new host has the same monsters and people; the one who left is drawn again', bad2[0]);
  /* an older page hosting: only the older words */
  for (const [c, want] of [[{mon: 2, who: 'pick', pickIds: ['cB']}, 'b:cB,b:pick'], [{mon: 1, who: 'me', mk: ['p', 'b']}, 'p:cA'], [{mon: 2, who: 'ai'}, 'b:ai,b:ai'], [{who: 'rand'}, 'b:rand'], [{mon: 9, who: {}, mk: 7, mw: 'x', pickIds: 5}, 'b:rand,b:rand'], [{mon: 2, mk: ['z', 'p'], mw: ['i:nobody', null]}, 'b:pick,p:rand']]) {
    B.E(`LB.host=false;LB.players=${PEOPLE.replace('Net.id', "'cA'")};LB.cfg=${JSON.stringify(c)};0`);
    const v = B.J('mwView()').map(x => x.mk + ':' + (x.id || x.w)) + ''; ok(v == want, 'a host with ' + JSON.stringify(c), v);
    B.E('lobbyUI();mwText(mwLobby());0');
  }
  /* an older page joining us: the older words it reads */
  A.E(`SET.mon=2;SET.mw=['ai','me'];0`); let c = A.J('lobCfg()'); ok(c.who == 'pick' && c.pickIds + '' == 'cA', 'an older page is told who, in its own words', c);
  A.E(`SET.mw=['me','ai'];0`); c = A.J('lobCfg()'); ok(c.who == 'me' && c.mon == 2, '... the host and the AI');
}
{ const A = page(), B = page();
  console.log('-- the night itself: everyone builds the same monsters, late ones too');
  lobby(A); A.E(`SET.mon=2;SET.mk=['p','b'];SET.mw=['ai','p:dB'];const {setup,pids}=castNight();G.pids=pids;Net.kind='tabs';Net.room='WXYZ';window.__sent=[];Net.send=(t,m)=>{__sent.push(JSON.stringify({t,...m}))};startMatch(setup);G.phase='play';G.ct=CUTL;0`);
  const kinds = P => P.J(`G.ents.filter(e=>e.mon).map(e=>[mtypeOf(e),e.own||'ai',monTitle(e)])`);
  ok(kinds(A) + '' == '1,ai,The Pale One,0,cB,The Beast', 'the host', kinds(A));
  A.E(`for(let i=0;i<10;i++){T0+=.05;logic(.05)}lateJoin({id:'cE',pid:'dE',name:'Eve',ap:ME.ap,role:'h'});0`);
  const res = A.J('__sent').map(JSON.parse).filter(m => m.t == 'resume').pop();
  B.E(`Net.id='cE';LB.host=false;LB.code='WXYZ';LB.players=[];startMatch(${JSON.stringify(res.setup)},${JSON.stringify(res.full)});0`);
  ok(kinds(B) + '' == kinds(A) + '' && B.E('G.me&&G.me.name') == 'Eve', 'someone who joins late', kinds(B));
  const R = A.J(`(()=>{__sent.length=0;const m=G.ents.find(e=>e.mon&&isPale(e));modeSend=o=>__sent.push(JSON.stringify(o));respawnM(m);return {k:mtypeOf(G.ents.find(e=>e.id==m.id)),s:__sent.map(x=>JSON.parse(x)).find(x=>x.e=='mresp')}})()`);
  ok(R.k == 1 && R.s && R.s.d.mt == 1, 'a Pale One that comes back is still the Pale One, for everyone', R);
  /* a night from an older host: no kinds in it */
  const old = res.setup; for (const e of old.ents) { delete e.mtype; delete e.rk } delete old.opt.mnv;
  B.E(`G.phase='menu';startMatch(${JSON.stringify(old)});0`); ok(kinds(B).every(k => k[0] == 0), 'a night of an older host: Beasts', kinds(B));
}
{ console.log('-- what this device remembers');
  const get = lob => { const P = page({gw_lobby: lob}); lobby(P); return P };
  for (const [lob, want] of [[{who: 'ai', mon: 2}, 'ai,ai|ai'], [{who: 'me', mon: 2, soloWho: 'me'}, 'me,ai|me'], [{who: 'pick', mon: 2, pick: ['dB', 'dC']}, 'p:dB,p:dC|pick'], [{who: 'pick', pick: []}, 'pick,pick|pick'], [{ppl: 5}, 'rand,rand|rand'], [{who: 'rand', mk: ['p']}, 'rand,rand|rand'],
    [{mon: 2, mw: ['p:dB', 'me'], who: 'pick', mk: ['p', 'b']}, 'p:dB,me|pick'], [{mon: 1, mw: ['p:dB', 'me'], who: 'ai', mk: ['p', 'b']}, 'ai,ai|ai'], [{mw: [7, {}], mwA: 'x', mk: 'q', who: 'me'}, 'me,ai|me'], [{mw: null, who: null, mon: 'x'}, 'rand,rand|rand']]) {
    const P = get(lob), v = P.J('SET.mw') + '|' + P.E('SET.who'); ok(v == want && P.J(CAST).M.length >= 1, 'saved ' + JSON.stringify(lob), v);
  }
  const P = get({who: 'ai'}); P.E(`SET.mon=2;SET.mk=['p','r'];SET.mw=['p:dB','ai'];svL();0`);
  const s = P.J(`store.get('lobby',{})`); ok(s.who == 'pick' && s.pick + '' == 'dB' && s.mw + '' == 'p:dB,ai', 'saved with the older words too', s);
  const Q = page({gw_lobby: s}); ok(Q.J('[SET.mon,SET.mk,SET.mw]') + '' == '2,p,r,p:dB,ai', 'and read back as it was');
  console.log('-- saved setups, Reset, the open woods');
  P.E(`presetSave('Two');SET.mon=1;SET.mk=['b','b'];SET.mw=['rand','rand'];presetLoad(presets()[0]);0`);
  ok(P.J('[SET.mon,SET.mk,SET.mw]') + '' == '2,p,r,pick,ai' && !JSON.stringify(P.J('presets()')).includes('dB'), 'a saved setup brings the monsters back (people are picked again)', P.J('[SET.mon,SET.mk,SET.mw]'));
  P.E(`SET.mk=['p','p'];presetLoad({n:'Old',s:{mode:'classic',mon:2,who:'me',opt:{}}});0`); ok(P.J('[SET.mk,SET.mw]') + '' == 'b,b,me,ai', 'an older saved setup: Beasts, and who it said', P.J('[SET.mk,SET.mw]'));
  P.E(`presetLoad({n:'Bad',s:{mon:'z',mk:[1],mw:['p:'],mwA:{}}});0`); ok(P.J(CAST).M.length >= 1, 'a broken one breaks nothing');
  P.E(`SET.opt={...SET_DEF.opt};SET.wake=0;SET.mon=1;SET.mk=['b','b'];0`); const a = P.E('sameOpts(SET,SET_DEF)'); P.E(`SET.mk=['p','b'];0`); const b = P.E('sameOpts(SET,SET_DEF)'); P.E('advReset()'); ok(a && !b && P.E('sameOpts(SET,SET_DEF)'), 'Reset to defaults knows the monsters');
  P.E(`SET.mon=2;SET.mk=['p','p'];SET.mw=['me','p:dB'];pubOn();0`); const pub = P.J('[SET.mon,SET.mk[0],SET.mw]') + ''; P.E('pubOff()');
  ok(pub == '1,r,ai,ai' && P.J('[SET.mon,SET.mk,SET.mw]') + '' == '2,p,p,me,p:dB', 'the open woods have their own monster, and leave yours alone', [pub, P.J('[SET.mon,SET.mk,SET.mw]')]);
}
console.log(fails ? 'FAIL: ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
