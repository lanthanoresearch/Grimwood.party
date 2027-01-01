// The public game asks what you want to be (src/js/94f-pub-role.js, owner message 295), with whole games talking to each
// other in Node (no browser, no drawing): the wish goes along with the join and is kept from game to game; a monster an AI
// plays is taken over as it is (life, wounds, place), never in the middle of a grab or a kill and never with somebody in
// reach; two who ask at once: one gets it, the other hears so; its player leaves, drops out, puts the phone away, comes
// back; the host is it, the host goes; the next games' turns; an older page; a night without a monster; a dead monster.
// Usage: node scripts/test-pub-role.mjs [seeds=4] [only=<part of a case's name>]
import {bootNode} from './lib-node-game.mjs';
const SEEDS = +(process.argv.find(a => /^seeds=/.test(a)) || 'seeds=4').slice(6), ONLY = (process.argv.find(a => /^only=/.test(a)) || 'only=').slice(5);
let fails = 0; const ok = (c, what, more) => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more === undefined ? '' : '  ' + JSON.stringify(more))) };
const vt = {t: 1000}, P = [], bus = []; let host = null, seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const n of ['Ada', 'Bram', 'Cleo']) {
  const g = await bootNode({role: 'h', seed: 5 + P.length, day: false}), E = s => g.ev(s);
  const Q = {n, g, E, J: s => JSON.parse(E(`JSON.stringify(${s})??'null'`)), on: 1, id: 'p' + (P.length + 1)};
  E(`{const d0=document;globalThis.document=new Proxy(d0,{get:(t,k)=>k=='hidden'?!!window.__hid:d0[k]})}performance.now=()=>globalThis.__vt();0`);
  E('globalThis').__vt = () => vt.t; E('globalThis').__tx = m => { if (Q.on) bus.push([Q, JSON.parse(JSON.stringify(m))]) };
  /* what it says on screen, and the state of the monster at the moment it is handed over */
  E(`globalThis.crypto={getRandomValues:a=>{for(let i=0;i<a.length;i++)a[i]=random()*256;return a}};0`);   // (every game has a number of its own)
  E(`window.__said=[];{const s0=say,t0=toast;say=(t,s)=>{__said.push(t);s0(t,s)};toast=(t,s)=>{__said.push(t);t0(t,s)}}
    window.__give=[];{const g0=roleGive;roleGive=e=>{const H=hunters().filter(h=>alive(h)&&!h.out);__give.push({t:+G.t.toFixed(1),s:e.state,a:e.anim?e.anim.n:'',near:Math.round(H.reduce((d,h)=>min(d,dist2(h.pos,e.pos)),999)),quick:!e.subN&&e.subF-e.subAt<ROLE_QUICK?1:0,wait:+(G.t-(e.subF??G.t)).toFixed(1)});g0(e)}}0`);
  E(`toMenu();Net.tr=m=>__tx(m);Net.kind='tabs';Net.id='${Q.id}';ME.name='${n}';S.tut=1;0`); P.push(Q);
}
/* == */
const [A, B, C] = P, HOST_ONLY = ['s', 'go', 'ok', 'resume', 'add', 'hold', 'hello', 'taken', 'bk', 'mp'];
/* the picture behind the menu is not looked at here: without its woods this takes half the time */
for (const q of P) q.E(`menuScene=()=>{RS.T=null;G.phase='menu';G.me=null;G.setup=null;G.humans=0;G.winner=null;G.ents=[]};0`);
const rx = (q, m) => { if (!'s i ev fx sw'.split(' ').includes(m.t) && (!m.to || m.to == q.E('Net.id'))) { (q.log = q.log || []).push(m.t + (m.why ? ' ' + m.why : '')); q.log.splice(0, q.log.length - 14) } q.E('globalThis').__m = m; q.E('Net.rx(__m)') };
const deliver = () => { let n = 0; const seen = []; while (bus.length) { const [f, m] = bus.shift(); seen.push(f.n + ' ' + m.t); if (++n > 400) { bus.length = 0; throw Error('messages without end: ' + seen.slice(-12).join(', ')) } if (HOST_ONLY.includes(m.t) && f !== host) continue; for (const q of P) if (q !== f && q.on) rx(q, m) } };
const build = q => q.E(`if(resumeIn.next){const n=resumeIn.next;resumeIn.next=null;buildResume(n)}0`);
let steps = 0;
const run = (s, o = {}) => { for (let i = 0; i < Math.round(s * 20); i++) {
  vt.t += 50; steps++;
  for (const q of P) if (q.on && !q.asleep) { q.E(`T0+=.05;if(G.phase!='menu'&&G.phase!='res')logic(.05)`); if (steps % 5 == 0) q.E(`G.phase!='menu'&&lvClient();roleUI()`); if (steps % 40 == 0) q.E(`LB.host&&pushLobby()`) }
  deliver(); for (const q of P) if (q.on && !(o.slow || []).includes(q)) build(q); if (o.each && o.each()) return true;
} return false };
/* a long time in a moment: the night's clock put on (nobody moves meanwhile) */
const skip = s => { host.E(`G.t+=${s - 3};0`); run(3) };
/* the monster(s) as the host has them, and as a page has them */
const mon = (q, i = 0) => q.J(`(m=>m&&{id:m.id,own:m.own||0,ai:m.ai?1:0,sub:m.sub||0,name:m.name,s:m.state,life:Math.round(m.life),p:v2(m.pos),me:m===G.me?1:0,bot:aiIsBot(m.id)?1:0,pow:m.pow>0?1:0,away:m.away?1:0,left:m.left?1:0})(monsters()[${i}])`);
const hold = (q, s) => q.E(`IN.my=${s.f || 0};IN.d={};0`);
const phase = q => q.E('G.phase');
/* everybody's page has the same people and monsters, each played by one, nobody twice, no number twice */
const agree = when => {
  const L = P.filter(q => q.on && !q.asleep && phase(q) == 'play'), S = q => q.J(`G.ents.filter(e=>!e.left).map(e=>[e.id,e.away?0:e.own||0,e.mon?1:0,e.mon?e.name:0,aiIsBot(e.id)?1:0]).sort((a,b)=>a[0]-b[0])`), a = S(host), ids = a.map(x => x[0]), own = a.map(x => x[1]).filter(Boolean);
  ok(new Set(ids).size == ids.length && new Set(own).size == own.length && L.every(q => JSON.stringify(S(q)) == JSON.stringify(a) && host.E(`(G.ents.find(e=>e.id==${q.E('G.me.id')})||{}).own`) == q.E('Net.id')), when + ': every page knows the same people and monsters, each played by one', L.map(q => [q.n, q.E('G.me.id'), S(q)]));
};
const fresh = () => { for (const q of P) { q.asleep = 0; q.on = 1; q.E(`Net.id='${q.id}';ME.id=null;ME.dev='dev${q.n}';window.__hid=0;paused=false;waiting=0;toMenu();LB.code='';LB.joining=null;resumeIn.next=null;IN.d={};IN.mx=IN.my=0;LB.pids=null;LB.mt=null;LB.cfg=null;LB.players=[];Net.kind='tabs';__said.length=0;__give.length=0;0`) } bus.length = 0 };
/* Ada answers and is the first one in. o: the game's mode and monsters for this case, and how strong the AI plays */
let opens = 0;
const open = (w, o = {}) => {
  fresh(); const kd = o.kind ?? opens++ % 2;   // (the Beast and the Pale One in turn; the Skinwalker in its own case)
  A.E(`window.__ck=window.__ck||castKinds;castKinds=(k,n)=>Array(n).fill(${kd});0`); host = A; const m = o.mode || 'classic', n = o.mon ?? 1;
  for (const q of P) q.E(`window.__pg=window.__pg||pubGame;pubGame=n=>({...__pg(n),mode:'${m}',mon:${n},wake:0,hard:2});0`); A.E('openPlay();roleAsk();0');
  const asked = A.E('pView') == 'role'; if (asked != n > 0) ok(false, n ? 'the question comes before anything else' : 'no monster in any game: no question', A.E('pView'));
  if (asked) A.E(`roleSet('${w}');0`); for (let i = 0; i < 80 && phase(A) != 'play'; i++) A.E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
  if (phase(A) != 'play') ok(false, 'the first one in is in the game', phase(A)); bus.length = 0;
};
/* somebody answers and the server sends them there. w '': by a friend's link (no question) */
const ask = (q, w) => { const c = A.E('LB.code') || host.E('LB.code'); q.on = 1; w ? q.E(`openPlay();if(roleMatters())roleAsk();LB.code='';PRL.pw='${w}';PRL.fresh=1;Net.on.pub({t:'pub',from:'server',to:Net.id,code:'${c}'});0`) : q.E(`openPlay();joinCode('${c}');0`) };
const join = (q, w, o) => { ask(q, w); deliver(); run(.2, o); if (!(o && o.slow) && !q.E(`G.phase=='play'&&!!G.me`)) ok(false, q.n + ' is in the game', [q.J(`[G.phase,LB.code,LB.joining,LB.hold,LB.in,pView,!!resumeIn.next,Net.room]`), host.J(`[G.phase,G.winner,LB.players.map(p=>p.id),roleReal().length,modeLateOK()]`), q.J('__said').slice(-3), q.g.errs.slice(-2)]) };
const migrate = to => { const old = host; host = to; const who = {}; for (const q of P) who[q.E('Net.id')] = q.E('myPid()'); for (const q of P) if (q.on && q !== old) rx(q, {t: 'mig', from: 'server', code: to.E('LB.code'), host: to.E('Net.id'), old: old.E('Net.id'), who}); deliver() };
const bye = (id, drop) => { for (const q of P) if (q.on) rx(q, {t: 'bye', from: id, code: host.E('LB.code'), ...(drop ? {drop: 1} : {})}); deliver() };
const leaves = q => { const id = q.E('Net.id'); q.E('leaveGame()'); q.on = 0; bus.length = 0; bye(id) }, drops = q => { q.on = 0; bye(q.E('Net.id'), 1) };
/* a lost connection is back (another connection id, the same lasting one) */
const back = (q, id) => { q.on = 1; q.E(`Net.id='${id}';G.setup.ents.forEach(d=>{if(G.me&&d.id==G.me.id)d.own=Net.id});waitFor('Connection lost','');Net.room=LB.code;askBack();0`); deliver() };
const said = (q, re) => q.J('__said').some(s => re.test(s));
/* it is really theirs: their stick moves it, and nobody else thinks for it */
const plays = (q, what) => { const a = mon(host, 0), me = q.E('G.me&&G.me.id'); let p1; const now = () => host.J(`(e=>[v2(e.pos),e.ai?1:0,e.sub||0])(G.ents.find(e=>e.id==${me}))`), p0 = a.id == me ? a.p : null;
  /* (up against a rock, a trunk or the edge of the world: another way) */
  for (let i = 0; i < 4; i++) { if (i) q.E('IN.yaw+=PI/2;0'); hold(q, {f: 1}); run(1.5); hold(q, {}); p1 = now(); if (!p0 || Math.hypot(p1[0][0] - p0[0], p1[0][2] - p0[2]) > 1) break }
  ok((!p0 || Math.hypot(p1[0][0] - p0[0], p1[0][2] - p0[2]) > 1) && !p1[1] && !p1[2], what, [p0, p1]) };
const gives = (what, H = host) => { const L = H.J('__give'); ok(L.length && L.every(g => !g.a && (g.s == 'ok' || g.s == 'tree') && (g.near >= 10 || g.quick)), what + ' (handed over: ' + JSON.stringify(L) + ')') };
const wait = (q, s = 60) => run(s, {each: () => q.E(`!!G.me&&!!G.me.mon&&!G.me.sub&&G.phase=='play'`)});
const CASES = [];
const test = (n, f) => CASES.push([n, f]);

test('the first one in', () => {
  open('m'); run(.5); let m = mon(A); ok(m.me && !m.ai && m.own == 'p1' && m.pow, 'the first one in wanted to be the monster: they are, and an AI plays nobody of theirs', m);
  ok(A.E('hunters().length>=7&&hunters().every(h=>h.ai)'), '  with AI people to hunt'); plays(A, '  and it moves as they say');
  join(B, 'm'); m = mon(A); ok(!B.E('G.me.mon') && m.own == 'p1' && said(B, /^The monster was taken\. You are a person\.$/), '  the next one who asks for it is a person, and hears why', B.J('__said')); agree('  then');
  open('h'); ok(!A.E('G.me.mon') && mon(A).bot, 'wanted to be a person: they are'); open('e'); ok(!A.E('G.me.mon') && mon(A).bot, 'either, alone: a person');
});
test('the other kind', () => {
  /* the Pale One (39b-monsters): the same body, its own words, and the AI's name for it when it is given back */
  open('h', {kind: 1}); run(1); const ml = A.E('monsters()[0].maxLife');
  join(B, 'm'); wait(B); ok(A.E('isPale(monsters()[0])') && B.E('isPale(G.me)') && B.E('G.me.maxLife') == ml, 'a Pale One is taken over as a Pale One', [A.E('isPale(monsters()[0])'), B.E('isPale(G.me)'), ml, B.E('G.me.maxLife')]);
  ok(said(B, /You are the Pale One/), '  and hears so', B.J('__said')); plays(B, '  their stick moves it'); agree('  then');
  leaves(B); run(1); const m = mon(A); ok(m.bot && m.ai && A.E('isPale(monsters()[0])') && m.name == 'The Pale One', '  they leave: the AI has it again, under its own name', m);
  /* (a page that says nothing of the kinds it knows, from before there were two) */
  A.E('globalThis').__m = {t: 'join', code: A.E('Net.room'), from: 'old', pid: 'dold', name: 'Old', ap: null, role: 'h', dn: A.E("typeof DENS_V=='undefined'?0:DENS_V"), pw: 'm', ask: 1, to: 'p1'}; A.E('Net.rx(__m)'); bus.length = 0;
  ok(!A.E('monsters()[0].own') && A.E(`hunters().some(h=>h.own=='old')`), '  somebody on an old page cannot play it: a person', A.J('G.ents.map(e=>[e.name,e.own||0])'));
});
test('the Skinwalker', () => {
  /* only a page that knows it may have it: one from before there were kinds, and one from the Pale One's time, are people */
  open('h', {kind: 2}); run(1); const asks = (id, mk) => { A.E('globalThis').__m = {t: 'join', code: A.E('Net.room'), from: id, pid: 'd' + id, name: 'Old', ap: null, role: 'h', dn: A.E("typeof DENS_V=='undefined'?0:DENS_V"), pw: 'm', ask: 1, ...(mk ? {mk} : {}), to: 'p1'}; A.E('Net.rx(__m)'); bus.length = 0; return !A.E('monsters()[0].own') && A.E(`hunters().some(h=>h.own=='${id}')`) };
  ok(asks('old0') && asks('old1', 1), 'a page that does not know the Skinwalker does not get it: a person', A.J('G.ents.map(e=>[e.name,e.own||0])'));
  /* somebody whose page does: it goes about as a person just then, close to somebody, and draws back before they have it */
  open('h', {kind: 2}); run(1); A.E(`{const m=monsters()[0],h=G.me;m.form=1;m.fm=1;m.dis=skinLook();m.pos=[h.pos[0]+9,terrainH(h.pos[0]+9,h.pos[2]),h.pos[2]];m.swT=G.t+99}0`);
  join(B, 'm'); wait(B); ok(A.E('isSkin(monsters()[0])') && B.E('isSkin(G.me)') && !B.E('G.me.sub') && said(B, /You are the Skinwalker/), 'somebody else is it, and hears so', [B.J('[G.me.mtype,G.me.sub||0]'), B.J('__said')]); gives('  at a good moment, though it went about as a person');
  plays(B, '  their stick moves it'); agree('  then'); const f = A.E('monsters()[0].form|0'); B.E(`IN.e.q=1;0`); run(3.6); ok((A.E('monsters()[0].form|0') != f) && B.E('(G.me.form|0)==' + (1 - f)), '  and their button changes its shape', [f, A.J('[monsters()[0].form|0,monsters()[0].fm]'), B.J('[G.me.form|0,G.me.fm]')]);
  leaves(B); run(1); const m = mon(A); ok(m.bot && m.ai && A.E('isSkin(monsters()[0])') && m.name == 'The Skinwalker', '  they leave: the AI has it again, under its own name', m);
});
test('the Shrike', () => {
  /* taken over high in the air, and left there again */
  open('h', {kind: 3}); run(1); A.E(`{const m=monsters()[0];let p=null;for(let i=0;i<3000&&!p;i++){const a=i*2.4,r=40+i*.1,x=sin(a)*r,z=cos(a)*r;if(rimDist(x,z)>-60||coverOver([x,terrainH(x,z),z])||structNear(x,z,16))continue;let f=1;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<10)f=0});if(f)p=[x,terrainH(x,z)+25,z]}window.__open=[p[0],terrainH(p[0],p[2]),p[2]];m.pos=p;m.vel=[0,0,0];setState(m,'ok');m.ground=false;shrikeSet(m,{air:1,perch:0,dive:0,ld:0})}0`);
  const up = (q, i = 0) => q.J(`(m=>[wingOf(m).air||wingOf(m).perch,Math.round(m.pos[1]-terrainH(m.pos[0],m.pos[2])),m.state,Math.round(m.life)])(monsters()[${i}])`);
  join(B, 'm'); wait(B); ok(A.E('isShrike(monsters()[0])') && B.E('isShrike(G.me)') && !B.E('G.me.sub') && said(B, /You are the Shrike/), 'somebody else is it, and hears so', [B.J('[G.me.mtype,G.me.sub||0]'), B.J('__said')]); gives('  at a good moment'); agree('  then');
  /* (wherever the AI had left it, under a trunk or in the middle of landing: on its feet in the open) */
  A.E(`{const m=monsters()[0];m.pos=[...__open];m.vel=[0,0,0];m.wv=[0,0];m.anim=null;m.ground=true;setState(m,'ok');shrikeSet(m,{air:0,perch:0,dive:0,ld:0})}0`); run(.5);
  if (!B.E('wingOf(G.me).air')) { B.E('IN.e.q=1;0'); run(.5) } B.E('window.__D=CAMV.D;CAMV.D=[0,.64,.77];IN.d={jump:1};0'); run(3); B.E('CAMV.D=__D;0');/* (it goes where you look since message 399; no camera moves here) */ B.E('IN.d={};0'); run(.5); const a = up(A), b = up(B); ok(a[0] && b[0] && a[1] > 12 && Math.abs(a[1] - b[1]) < 2, '  it flies up where its player looks, the same on both pages', [a, b]);
  leaves(B); run(.3); const c = up(A), l = A.E('monsters()[0].life'); run(6); const m = mon(A); ok(c[0] && m.bot && m.ai && m.name == 'The Shrike' && A.E('monsters()[0].life') >= l - 1 && A.E('alive(monsters()[0])'), '  they leave while it is up there: the AI flies on with it, unhurt', [c, up(A), m]);
});
test('taken over', () => {
  open('h'); run(1); A.E(`{const m=monsters()[0];m.life=Math.round(m.maxLife*.6);m.gore=.4}0`); const m0 = mon(A), ml = A.E('monsters()[0].maxLife');
  ask(B, 'm'); deliver(); run(.05, {slow: [B]}); const m1 = mon(A); ok(m1.own == 'p2' && m1.sub && m1.ai && m1.id == m0.id && Math.hypot(m1.p[0] - m0.p[0], m1.p[2] - m0.p[2]) < 3, 'it is kept for them at once, and the AI goes on while their page is still building the woods', m1);
  run(3, {slow: [B]}); ok(mon(A).ai && A.J('__give').length == 0, '  for as long as that takes'); ok(A.E('G.ents.filter(e=>!e.left).length') == A.E('G.setup.ents.length') && !B.E('G.me&&G.me.mon&&0'), '  nobody new is added');
  const l0 = mon(A).life; wait(B); const m2 = mon(A); ok(B.E('!!G.me&&!!G.me.mon&&!G.me.sub') && !m2.ai && !m2.sub && m2.id == m0.id, 'then it is theirs, the same one', m2);
  ok(Math.abs(m2.life - l0) < ml * .25 && m2.life < ml, `  with its wounds (${m0.life}, ${m2.life} of ${ml})`); ok(m2.pow && m2.name == 'Bram' && mon(B).name == 'Bram' && !A.E('aiIsBot(monsters()[0].id)'), '  under their name, with night sight');
  ok(said(B, /You are the (monster|Pale One)/) && said(A, /^Bram is the (monster|Pale One) now\.$/), '  and everybody hears it (nothing is secret in the public game: 396)', [B.J('__said'), A.J('__said')]); gives('  at a good moment'); plays(B, '  their stick moves it'); agree('  then');
  ok(B.E('nsCanPredict(G.me)||G.me.state!="ok"') && B.E('chatWho&&G.me.mon'), '  and on their own screen it answers at once');
  join(C, 'h'); ok(!C.E('G.me.mon') && !said(C, /taken/), 'a person who asked for a person: a person'); ok(C.J('monsters().map(m=>[m.name,m.own])')[0][1] == 'p2', '  who knows who the monster is'); agree('  three');
});
test('two at once', () => {
  open('h'); run(.5); ask(B, 'm'); ask(C, 'm'); deliver(); run(.5); const L = [B, C].map(q => q.E('G.me.mon')); ok(L[0] && !L[1] && said(C, /The monster was taken\. You are a person\./), 'two ask for it at the same moment: one has it, the other is a person and hears it', [L, C.J('__said')]); agree('  then');
  open('h', {mon: 2}); run(.5); ask(B, 'm'); ask(C, 'm'); deliver(); run(.5); ok(B.E('G.me.mon') && C.E('G.me.mon') && B.E('G.me.id') != C.E('G.me.id'), 'two monsters: each has one'); agree('  then'); wait(B); wait(C); gives('  at a good moment');
});
test('either', () => {
  open('h'); join(B, 'e'); ok(B.E('G.me.mon'), 'either, with one person in: the monster'); join(C, 'e'); ok(!C.E('G.me.mon') && !said(C, /taken/), '  the next: a person'); agree('  then');
  open('m'); join(B, 'e'); ok(!B.E('G.me.mon'), 'either, with only a monster in: a person');
  open('h', {mon: 2}); join(B, 'e'); join(C, 'e'); ok(B.E('G.me.mon') && !C.E('G.me.mon'), 'either, with two monsters: not both against one');
});
test('no question', () => {
  open('h'); join(B, ''); ok(!B.E('G.me.mon') && !B.E('LB.pw') && B.J('__said').includes('You joined the night. Find the others.'), 'by a friend\'s link: no wish, a person, as before', B.J('__said'));
  /* an older page: its join says nothing about it, and it does not know the new message */
  C.E(`LB.code=LB.joining='${A.E('LB.code')}';Net.room=LB.code;LB.host=false;LB.solo=false;LB.in=0;delete Net.on.mp;0`); C.E(`Net.send('join',{pid:myPid(),name:'Cleo',ap:ME.ap,role:'h',dn:typeof DENS_V=='undefined'?0:DENS_V});0`); deliver(); run(.5); ok(C.E('G.phase=="play"&&!G.me.mon'), 'an older page: a person'); agree('  then');
  open('h', {mon: 0}); ok(!A.E('monsters().length'), 'a night without a monster'); join(B, 'm'); ok(!B.E('G.me.mon') && said(B, /^No monster is free right now\. You are a person\.$/), '  whoever wanted it is a person, and hears why', B.J('__said')); agree('  then');
});
test('a good moment', () => {
  /* while it hunts: many joins at many moments of a hunt, the people kept near it */
  for (let s = 0; s < SEEDS; s++) {
    seed = 77 + s * 991; open('h', {mon: 1 + s % 2}); A.E(`__seed(${100 + s});for(const m of monsters()){m.ai.rest=0}0`); A.E(`{const m=monsters()[0],L=hunters();L.forEach((h,i)=>{const a=i*.8,x=m.pos[0]+sin(a)*22,z=m.pos[2]+cos(a)*22;h.pos=[x,surf(x,z,500),z]})}0`);
    const want = s % 4 == 0 ? 'hold' : s % 4 == 1 ? 'kill' : '';
    run(want ? 60 : 3 + rnd() * 20, {each: () => { A.E(`{const m=monsters()[0];if(alive(m)){m.life=max(m.life,m.maxLife*.5);if(m.ai){m.ai.rest=min(m.ai.rest,0);if(m.ai.mode=='flee'&&m.ai.mt>2)m.ai.mode='prowl'}}G.me.life=100}0`); return want && A.E('monsters()[0].state') == want } });
    const at = mon(A).s, n0 = A.J('Object.keys(G.md.dn||{}).length'); join(B, 'm', {slow: s % 3 == 2 ? [B] : []}); if (s % 3 == 2) run(4 + rnd() * 8, {slow: [B]});
    const t = wait(B, 90), L = A.J('__give'); ok(t && B.E('G.me.mon'), `${s}: asked while it is "${at}" with people round it: they have it` + (L.length ? ` (${L[0].wait} s after they were ready, the nearest ${L[0].near} m away)` : ''), [mon(A), L]); gives('  at a good moment'); agree('  then');
    ok(A.E(`!hunters().some(h=>h.state=='held'&&!monsters().some(m=>m.vic==h.id))`), '  nobody hangs in the air');
  }
});
test('never a good moment', () => {
  /* the AI never gets clear of everybody: after a while it is somewhere else, and theirs at once */
  for (const kind of [1, 3]) {
    open('h', {kind}); run(1); A.E('window.__rc=roleCalm;roleCalm=()=>false;window.__rs=0;window.__rm=respawnM;respawnM=(m,k)=>{__rs++;return __rm(m,k)};0');
    join(B, 'm'); let t = 0; while (t < 40 && B.E('!G.me||!G.me.mon||!!G.me.sub')) { run(1); t++ }
    ok(t > 15 && t < 30 && A.E('__rs') == 1 && A.E('hunters().every(h=>dist2(h.pos,monsters()[0].pos)>100)'), (kind == 3 ? 'the Shrike: ' : '') + 'no good moment: it is moved once, far from everybody, and theirs', [t, A.E('__rs')]); plays(B, '  their stick moves it'); A.E('roleCalm=__rc;respawnM=__rm;0');
  }
});
test('leaves', () => {
  open('h'); run(.5); join(B, 'm'); wait(B); run(1); const m0 = mon(A); leaves(B); run(1); let m = mon(A);
  ok(m.bot && m.ai && !m.own && m.s != 'dead' && !m.left && m.id == m0.id && /monster|Pale One/.test(m.name) && !A.E('G.winner'), 'its player leaves: it does not fall dead, an AI plays it again', m); ok(said(A, /^Bram left the game\.$/) && !A.E(`Object.values(G.pids).includes(${m.id})`), '  and everybody hears they left', A.J('__said'));
  join(C, 'm'); ok(C.E('G.me.mon') && C.E('G.me.id') == m0.id, '  the next one who wants it has it'); wait(C); agree('  then'); plays(C, '  and plays it');
  B.on = 1; join(B, 'm'); ok(!B.E('G.me.mon') && said(B, /taken/), '  whoever left comes in again as anyone new', B.J('__said')); leaves(C); run(.5); leaves(B); run(.5); join(B, 'h'); ok(!B.E('G.me.mon'), '  and as a person the time after, if they like'); agree('  then');
  ok(!P.some(q => q.on && q.E(`G.ents.some(e=>e.mon&&(e.left||e.away))`)), '  no monster stands frozen or lies there');
});
test('drops out', () => {
  open('h'); run(.5); join(B, 'm'); wait(B); run(8); A.J('__give.splice(0)'); drops(B); run(.3); let m = mon(A);
  ok(m.ai && m.sub && !m.own && !m.away && m.s != 'dead' && !m.bot, 'their connection drops: an AI goes on with it at once', m); const p = m.p; run(12); ok(!A.E('G.winner'), '  and the night goes on');
  C.E('0'); join(C, 'm'); ok(!C.E('G.me.mon'), '  it is kept for them for a while'); back(B, 'p2b'); run(.5); wait(B, 40); m = mon(A); ok(B.E('!!G.me.mon&&!G.me.sub') && m.own == 'p2b' && !m.ai && !B.E('waiting'), '  back on another connection: it is theirs again', m); gives('  at a good moment'); agree('  then'); plays(B, '  and plays');
  ok(said(B, /yours again|You are back\. Hunt on/), '  and hears it', B.J('__said'));
  /* back at once: nothing to wait for */
  A.J('__give.splice(0)'); drops(B); run(1.5); back(B, 'p2c'); run(1.2); ok(B.E('!G.me.sub') && A.J('__give').length == 1, '  gone for a second: theirs at once', A.J('__give'));
  /* gone for good without a word: somebody else may have it */
  drops(B); run(1); skip(92); m = mon(A); leaves(C); join(C, 'm'); ok(C.E('G.me.mon') && C.E('G.me.id') == m.id, 'gone for a minute and a half: somebody else may have it', mon(A)); wait(C); agree('  then');
  back(B, 'p2d'); run(1.5); ok(B.E(`G.phase=='play'&&!!G.me&&!G.me.mon&&!waiting`) && said(B, /The monster was taken/), '  who comes back after that is in the game as a person, not shut out', [phase(B), B.J('__said'), B.log, B.J(`[$('wait').hidden,waiting,Net.room,LB.code,LB.joining,Net.id]`), A.J('G.pids'), B.g.errs]); run(.5); agree('  then');
});
test('out of sight', () => {
  open('h'); run(.5); join(B, 'm'); wait(B); run(6); B.E(`window.__hid=1;lvHide();0`); B.asleep = 1; deliver(); run(.2); let m = mon(A); ok(m.sub && m.ai && m.own == 'p2', 'the phone is put away: an AI goes on with it at once', m); run(10);
  B.asleep = 0; B.E('window.__hid=0;lvClient();0'); ok(wait(B, 40), '  taken out again: theirs'); agree('  then'); plays(B, '  and plays');
  B.E('togglePause(true);0'); run(3); ok(!mon(A).sub, 'on the pause screen for a moment: it stands and waits'); A.E('G.t+=28;0'); run(4); ok(mon(A).sub && mon(A).ai, '  for longer: the AI goes on'); B.E('togglePause(false);0'); ok(wait(B, 40), '  back: theirs');
  /* hidden for minutes, and somebody else wants it */
  B.E(`window.__hid=1;lvHide();0`); B.asleep = 1; deliver(); run(1); skip(185); join(C, 'm'); ok(C.E('G.me.mon'), 'out of sight for three minutes: somebody else may have it'); B.asleep = 0; B.E('window.__hid=0;0'); run(2); ok(B.E(`G.phase=='play'&&!G.me.mon`), '  and they are a person when they look again', [phase(B), B.E('G.me&&G.me.id')]); run(.5); agree('  then');
});
test('asks for the other', () => {
  open('h'); run(.5); join(B, 'h'); const id = B.E('G.me.id'); drops(B); run(1); B.E(`toMenu(1);Net.id='p2x';0`); B.on = 1; bus.length = 0; join(B, 'm'); ok(B.E('G.me.mon'), 'a person drops out, comes in again and asks for the monster: they have it'); ok(A.E(`(e=>!e||e.left||e.state=='dead')(G.ents.find(e=>e.id==${id}))`), '  and no second body is theirs'); wait(B); agree('  then');
  drops(B); run(1); B.E(`toMenu(1);Net.id='p2y';0`); B.on = 1; bus.length = 0; join(B, 'h'); ok(!B.E('G.me.mon') && mon(A).bot, 'the monster drops out and asks for a person: they are one, and the AI has the monster', mon(A)); agree('  then');
  drops(B); run(1); B.E(`toMenu(1);Net.id='p2z';0`); B.on = 1; bus.length = 0; const b = A.E(`hunters().find(h=>h.name=='Bram'&&!h.left).id`); join(B, 'e'); ok(B.E('G.me.id') == b, 'either: they are who they were'); agree('  then');
});
test('the host', () => {
  open('m'); run(2); join(B, 'h'); join(C, 'm'); ok(A.E('G.me.mon') && !C.E('G.me.mon'), 'the host is the monster');
  A.E('window.__hid=1;0'); run(1); ok(mon(A).sub && mon(A).ai, 'the host\'s page is out of sight: an AI goes on with it'); A.E('window.__hid=0;0'); run(.5); ok(!mon(A).sub && !mon(A).ai, '  back: theirs'); A.E('paused=true;0'); run(1); skip(33); ok(mon(A).ai, '  paused for long: the AI'); A.E('paused=false;0'); wait(A, 40); ok(!mon(A).ai, '  back: theirs');
  const id = mon(A).id; migrate(B); leaves(A); run(1); let m = mon(B); ok(m.id == id && m.bot && m.ai && m.s != 'dead' && !B.E('G.winner'), 'the host leaves: another page hosts, and an AI plays the monster', m); agree('  then');
  A.on = 1; join(A, 'm'); ok(A.E('G.me.mon'), '  who left may have it again'); wait(A); agree('  then');
  /* the host goes while somebody else plays it */
  migrate(C); { const i = B.E('Net.id'); B.on = 0; bye(i, 1) } run(2); m = mon(C); ok(m.own == A.E('Net.id') && !m.ai && A.E('G.me.mon&&!G.me.sub'), 'the host drops out: whoever is the monster stays it', m); agree('  then'); plays(A, '  and plays on');
  /* ... and while the AI stands in */
  open('h'); run(.5); join(C, 'h'); join(B, 'm'); wait(B); run(6); B.E(`window.__hid=1;lvHide();0`); B.asleep = 1; deliver(); run(1); migrate(C); leaves(A); run(1); m = mon(C); ok(m.own == 'p2' && m.sub && m.ai, 'the host leaves while an AI stands in for its player: it still does', m); B.asleep = 0; B.E('window.__hid=0;0'); run(1); ok(wait(B, 60), '  and it is theirs when they are back', mon(C)); agree('  then');
});
test('from game to game', () => {
  open('m'); join(B, 'm'); join(C, 'h'); run(.5); const L = [];
  const next = () => { host.E(`G.winner='last';G.phase='res';0`); for (const q of P) if (q.on) q.E(`G.phase='res';0`); host.E('pubNext();0'); deliver(); for (let i = 0; i < 80 && P.some(q => q.on && phase(q) != 'play'); i++) for (const q of P) if (q.on && phase(q) == 'cut') q.E(`G.ct=CUTL;T0+=.05;logic(.05);0`); run(1); return host.J(`monsters().map(m=>m.name)`).join('+') };
  for (let i = 0; i < 4; i++) L.push(next()); ok(L.join() == 'Bram,Ada,Bram,Ada' , 'two who want to be it have it in turns; who does not is never asked', L); agree('  then');
  ok(said(A, /^Somebody else is the monster this time\. You are a person\.$/), '  and hear when it is not their turn', [A.J('__said'), A.J(`[PRL.mid,G.setup.mid,LB.pw,G.t,G.me.mon,G.phase]`), B.J('__said')]); ok(!said(C, /Somebody else/), '  (the others hear nothing)');
  /* the turns are known to the next host too */
  migrate(B); leaves(A); run(.5); A.on = 1; join(A, 'm'); run(.5); const was = B.J('monsters().map(m=>m.name)')[0], M = [next(), next(), next()]; ok(M.every((x, i) => i == 0 || x != M[i - 1]) && M.every(x => x == 'Ada' || x == 'Bram'), 'after another page took over: still in turns', [was, M]); agree('  then');
  /* either: only while there are people enough */
  open('e'); join(B, 'e'); join(C, 'e'); const K = [next(), next(), next()]; ok(new Set(K).size == 3 && K.every(x => /^(Ada|Bram|Cleo)$/.test(x)), 'three who do not mind: each in turn', K);
});
test('dead', () => {
  open('h', {mode: 'night'}); A.E('G.setup.monBack=true;0'); run(.5); A.E(`{const m=monsters()[0];m.life=0;setState(m,'dead');m.deadT=0;m.deadAt=G.t}0`); run(2); join(B, 'm'); ok(B.E('G.me.mon') && !B.E('alive(G.me)'), 'dead, where it comes back: they have it'); skip(16); wait(B); ok(mon(A).s != 'dead' && !mon(A).ai && mon(A).own == 'p2', '  and are back soon, far from everybody', mon(A)); gives('  at a good moment'); agree('  then');
  A.E(`{const m=monsters()[0];m.life=0;setState(m,'dead');m.deadT=0;m.deadAt=G.t}0`); run(1); drops(B); run(3); ok(mon(A).sub && !mon(A).left, '  dead and dropped out'); skip(62); ok(mon(A).s != 'dead' && mon(A).ai, '  it comes back with an AI', mon(A)); back(B, 'p2q'); wait(B, 60); ok(B.E('!!G.me.mon&&!G.me.sub'), '  and is theirs again when they are'); agree('  then');
  open('h'); join(B, 'm'); wait(B); A.E(`{const m=monsters()[0];m.life=0;setState(m,'dead');m.deadAt=G.t}0`); run(1); ok(A.E('G.winner') == 'people', 'dead where it does not come back: the people have won'); const R = A.J('G.R||result("people")'); ok(R.M[0].n == 'Bram' && R.M[0].k == 0, '  and the results name who played it, without what the AI did before', R.M[0]);
});
test('full', () => {
  /* eight who are really there: only then nobody else, and whoever drops out keeps the place */
  open('h'); const join1 = (i, w) => { A.E('globalThis').__m = {t: 'join', code: A.E('Net.room'), from: 'x' + i, pid: 'dx' + i, name: 'X' + i, ap: null, role: 'h', dn: A.E("typeof DENS_V=='undefined'?0:DENS_V"), mk: 2, ...(w ? {pw: w, ask: 1} : {}), to: 'p1'}; A.E('Net.rx(__m)'); const r = bus.filter(([, m]) => m.to == 'x' + i).map(([, m]) => m.t + (m.why || '')); bus.length = 0; return r };
  const r = []; for (let i = 0; i < 7; i++) { r.push(join1(i, i == 3 ? 'm' : i % 2 ? 'h' : '')); run(.3) } ok(r.every(x => x.join() == 'ok,resume'), 'seven more come in', r); ok(A.E('monsters()[0].own') == 'x3' && A.E('hunters().filter(h=>!h.left&&aiIsBot(h.id)).length') == 0, '  one of them the monster, and no AI is left', A.J('G.ents.map(e=>[e.name,e.own||0,e.left||0])'));
  ok(A.J('lobCfg().full') && A.J('lobCfg().mo') == 0 && A.J('lobCfg().po') == 0, '  the server hears that it is full'); ok(join1(9, 'm').join() == 'nofull', '  the ninth does not fit');
  open('h'); for (let i = 0; i < 6; i++) { join1(i, 'h'); run(.2) } ok(!A.J('lobCfg().full') && A.J('lobCfg().mo') == 1, 'seven people and the AI\'s monster: one more fits'); ok(join1(7, 'h').join() == 'ok,resume' && A.E(`hunters().some(h=>h.own=='x7')`), '  as a person if they like'); ok(A.E(`(()=>{const L=castNight().setup.ents;return L.length==9&&L.filter(d=>d.own).length==8&&L.filter(d=>d.mon).every(d=>d.ai)})()`), '  and the next game has all eight, with the AI\'s monster');
});
for (const [n, f] of CASES) { if (!n.includes(ONLY)) continue; const t = Date.now(); console.log('--- ' + n); for (const q of P) q.E('window.__mp=window.__mp||Net.on.mp;Net.on.mp=__mp;0'); try { f() } catch (e) { ok(false, n + ' threw', (e.stack || String(e)).slice(0, 700)) } console.log(`    (${((Date.now() - t) / 1000).toFixed(0)} s)`) }
for (const q of P) if (q.g.errs.length) ok(false, q.n + ': no errors', [...new Set(q.g.errs)].slice(0, 5));
console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
