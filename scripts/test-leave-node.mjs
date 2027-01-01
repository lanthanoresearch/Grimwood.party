// Disconnecting and leaving a night (owner message 101, docs/work/join-anytime.md), in Node without a browser: the host's
// page with other people in the night. No AI ever plays a real person. Disconnected (a page gone quiet, hidden, closed):
// the person freezes as they are, can be hurt, keeps bleeding, and is given back as they are. Left on purpose (or removed):
// they drop dead with no blood, no killer and no credit to anyone, what they held beside them. Also: every state someone
// can be in when it happens, monster players, how the night ends, coming back after each, hosts changing, totals.
// Usage: node scripts/test-leave-node.mjs [seed]
import {bootNode} from './lib-node-game.mjs';
const SEED = +(process.argv[2] || 5);
let fails = 0;
const ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more == null ? '' : ' :: ' + (typeof more == 'string' ? more : JSON.stringify(more)))); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: SEED, day: false});
const E = s => g.ev(s), J = s => JSON.parse(E(`JSON.stringify(${s})??'null'`));
const t0 = Date.now();
const run = s => E(`for(let i=0;i<${Math.round(s * 20)};i++){T0+=.05;logic(.05)}0`);
/* the page is in sight (the stub document would say hidden), records what it sends, what happens and what is said */
E(`{const d0=document;globalThis.document=new Proxy(d0,{get:(t,k)=>k=='hidden'?!!window.__hid:d0[k]})}
  window.SENT=[];Net.tr=m=>SENT.push(m);window.EVS=[];window.SAID=[];
  {const f=fxHook;fxHook=e=>{EVS.push({...e});return f(e)};const t=toast;toast=(m,...a)=>{SAID.push(String(m));return t(m,...a)};const s=say;say=(m,...a)=>{SAID.push(String(m));return s(m,...a)}}0`);
/* a night: me (host), Mara and Odd (hunters), Rook (a monster if mon), bots or not */
const night = (o = {}) => {
  E(`paused=false;window.__hid=0;menuScene();LB.host=true;LB.solo=false;LB.code='TKAB';LB.key='k';LB.in=1;LB.pub=0;
  LB.players=[{id:Net.id,pid:'dme',name:'Me',ap:ME.ap,role:'h'},{id:'p2',pid:'a222222',name:'Mara',ap:randAp(),role:'h',fc:'MARA22'},{id:'p4',pid:'a444444',name:'Odd',ap:randAp(),role:'h',fc:'ODDD44'},{id:'p3',pid:'a333333',name:'Rook',ap:randAp(),role:'m',fc:'ROOK33'}];
  SET.mon=${o.mons || 1};SET.who='pick';SET.pick=['${o.me ? 'dme' : 'a333333'}'];SET.fill=${!!o.fill};SET.max=${o.fill ? 7 : 4};SET.mode='${o.mode || 'night'}';SET.len=${o.len ?? 30};SET.wake=0;SET.open=false;SET.late=true;SET.opt={...SET.opt,map:1,lives:${o.lives ?? 1}};
  startNight();Net.room='TKAB';${o.sunset ? '' : `for(let i=0;i<80&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}`}paused=false;SENT.length=EVS.length=SAID.length=0;0`);
  /* everyone well apart, the monster far off */
  E(`{let i=0;for(const e of G.ents){if(e.mon){e.pos=[150+i*9,0,150];e.pos[1]=terrainH(e.pos[0],e.pos[2])}i++}}0`);
};
const ent = n => `G.ents.find(e=>e.name=='${n}')`;
const FROM = {Mara: 'p2', Odd: 'p4', Rook: 'p3'};
/* everyone listed keeps sending (standing still, or I) for s seconds */
let qn = 0;
const live = (who, s, I = {}) => { for (let i = 0; i < Math.round(s * 20); i++) { qn++; for (const n of who) E(`{const e=${ent(n)};e&&Net.on.in({from:'${FROM[n]}',eid:e.id,I:{...IDLE,yaw:e.look,pitch:e.pitch,...${JSON.stringify(I)}},c:G.t,q:${qn}})}`); E('T0+=.05;logic(.05)') } };
const bye = (n, drop) => E(`Net.on.bye({from:'${FROM[n] || n}',code:'TKAB'${drop ? ',drop:1' : ''}})`);
/* (what others nearby do, a scream at the creature say, is theirs; an axe landing in the leaves makes its thud) */
const evs = (re, n = 'Mara') => J(`(id=>EVS.filter(e=>e.id==null||e.id==id).map(e=>e.type=='snd'?'snd:'+e.n:e.type))(${ent(n)}.id)`).filter(x => re.test(x));
const GORE = /^(blood|burst|gib|dead|mdead|snd:(scream|crunch|tear|hurt|stab|gasp|fall|chomp|bite))$/;
const people = ['Mara', 'Odd', 'Rook'];
const st = n => J(`(e=>({s:e.state,ai:!!e.ai,away:!!e.away,afk:e.afk||0,own:e.own,left:e.left||0,how:e.how||'',life:Math.round(e.life),pos:e.pos.map(v=>Math.round(v*100)/100),v:Math.hypot(...e.vel),tool:e.tool&&e.tool.k||'',lt:e.lt&&e.lt.k||'',crouch:!!e.crouch,prone:!!e.prone,seat:!!e.seat,gore:e.gore||0,k:e.killer??null,lm:e.lastMon??null,wsw:e.wsw||0}))(${ent(n)})`);
const near = (a, b, d = .15) => Math.hypot(a[0] - b[0], a[2] - b[2]) < d;

/* ---------- disconnected ---------- */
night();
live(people, .5);
E(`{const e=${ent('Mara')};e.tool={id:40999,k:'axe'};refreshHold(e)}0`);
live(people, 1.5, {mx: 1, mz: 0, fw: 1, run: 1});
ok(st('Mara').v > 2, 'Mara runs while her page sends', st('Mara'));
/* a page that stops talking while a key is down */
const quiet = s => live(['Odd', 'Rook'], s);
quiet(1.6); const q1 = st('Mara'); quiet(1);
ok(near(q1.pos, st('Mara').pos), 'quiet for two seconds: she has stopped, no key stays held', [q1, st('Mara')]);
quiet(3.5);
{ const m = st('Mara'); ok(m.away && m.afk == 1 && !m.ai && m.own == 'p2', 'quiet for six seconds: disconnected, no AI, her page can still take her back', m) }
{ const a = st('Mara'); quiet(60); const b = st('Mara'); ok(near(a.pos, b.pos, .05) && !b.ai && b.s == 'ok' && b.tool == 'axe', 'a minute later: the same spot, the same pose, no AI, the axe in hand', [a, b]) }
ok(E(`packEnt(${ent('Mara')}).aw`) == 2, 'the others are told (aw 2)');
ok(E(`lvTag(inGamePeople().find(p=>p.name=='Mara'))`) == 'Disconnected' && !E(`aiPeople().some(p=>p.name=='Mara')`), 'lists: Mara, "Disconnected", never among the AI');
live(people, .1);
ok(!st('Mara').away && !st('Mara').ai, 'her first input: hers again');
/* hidden page, pause screen, resume */
E(`Net.on.aw({from:'p2',st:'h'})`); ok(st('Mara').away && !st('Mara').ai, 'her page hidden: frozen at once');
E(`Net.on.aw({from:'p2',st:'p'})`); ok(!st('Mara').away, 'on her pause screen: there, standing still');
E(`Net.on.aw({from:'p2',st:'h'});Net.on.aw({from:'p2',st:'b'})`); ok(!st('Mara').away, 'playing again: hers');
for (let i = 0; i < 9; i++) { E(`Net.on.aw({from:'p2',st:'p'})`); quiet(1) }
ok(!st('Mara').away, 'nine seconds on the pause screen: not disconnected');
/* the host's own page */
E(`window.__hid=1`); live(people, .2); ok(E(`G.me.away&&G.me.afk==1&&!G.me.ai`), 'the host\'s page hidden: the host freezes, no AI');
E(`window.__hid=0`); live(people, .2); ok(E(`!G.me.away&&!G.me.ai`), 'in sight again: the host plays');
/* crouched, lying, sitting: kept, from the moment the page stops sending or pauses */
live(people, 1.2, {stance: 1}); quiet(3); ok(st('Mara').crouch && !st('Mara').away, 'crouched, and her page goes quiet: she stays crouched'); quiet(4); ok(st('Mara').crouch && st('Mara').away, 'and freezes crouched');
live(people, 1.2, {stance: 1}); bye('Mara', 1); { quiet(8); const m = st('Mara'); ok(m.crouch && m.away && !m.own && !m.ai && !m.left, 'the connection drops while crouched: frozen crouched', m) }
ok(J('SAID').some(s => s == 'Mara disconnected.'), 'one plain line: "Mara disconnected."', J('SAID'));
E(`admitBack('p2',${ent('Mara')},{pid:'a222222',acc:'222222'})`); ok(st('Mara').away && st('Mara').own == 'p2', 'back in: still frozen until the page plays');
ok(J('SAID').includes('Mara is back.'), 'and everyone hears she is back');
live(people, 2, {stance: 2}); bye('Mara', 1); quiet(8); ok(st('Mara').prone && !st('Mara').ai, 'lying down: frozen lying down', st('Mara'));
E(`admitBack('p2',${ent('Mara')},{pid:'a222222',acc:'222222'})`); live(people, 2);
E(`{const e=${ent('Mara')};e.seat=[e.pos[0],0,e.pos[2],1];e.yaw=1}0`); live(people, .3);
ok(st('Mara').seat, 'she sits'); bye('Mara', 1); quiet(6); ok(st('Mara').seat, 'sitting: frozen sitting');
/* hurt, bleeding and killed like anyone */
{ const l = st('Mara').life; E(`${ent('Mara')}.wound[1]=.6`); quiet(6); ok(st('Mara').life < l - 3 && st('Mara').away, 'wounds keep bleeding while she is gone', [l, st('Mara').life]); E(`${ent('Mara')}.wound[1]=0;${ent('Mara')}.life=60`) }
/* in the air */
E(`admitBack('p2',${ent('Mara')},{pid:'a222222',acc:'222222'})`); live(people, .3);
E(`{const e=${ent('Mara')};e.seat=null;e.pos[1]+=1.1;e.ground=false;e.vel=[1.5,1,0]}0`); bye('Mara', 1); quiet(4);
ok(E(`(e=>Math.abs(e.pos[1]-surf(e.pos[0],e.pos[2],e.pos[1]+.3))<.05&&e.state=='ok')(${ent('Mara')})`), 'in mid-air: settles on the ground, on her feet', st('Mara'));
/* on the ground */
E(`{const e=${ent('Mara')};fall(e,'hit')}0`); quiet(12); ok(st('Mara').s == 'down', 'knocked down while frozen: stays lying there', st('Mara'));
E(`admitBack('p2',${ent('Mara')},{pid:'a222222',acc:'222222'})`); for (let i = 0; i < 12 && st('Mara').s != 'ok'; i++) live(people, 2, {mx: 1, mz: 0}); /* (she may slip once or twice on the way up) */ ok(st('Mara').s == 'ok', 'her player back: she gets up', st('Mara'));
/* swimming */
{ const w = J(`(()=>{for(let r=20;r<420;r+=6)for(let a=0;a<60;a++){const x=Math.cos(a/60*TAU)*r,z=Math.sin(a/60*TAU)*r,q=wQ(x,z);if(q&&q.d>2.2)return[x,z,q.L,q.spd]}return null})()`);
  if (w) {
    E(`{const e=${ent('Mara')};e.pos=[${w[0]},${w[2]}-1.2,${w[1]}];e.vel=[0,0,0];e.ground=false}0`); live(people, 2); const s0 = st('Mara'); bye('Mara', 1); quiet(1); const s1 = st('Mara'); quiet(45); const s2 = st('Mara');
    ok(s0.wsw && s2.wsw && s2.life >= s1.life - 1 && near(s1.pos, s2.pos, .6) && s2.s == 'ok', 'swimming: floats on the spot for most of a minute, does not tire or drown', [s0, s1, s2]);
    /* leaving while swimming */
    E(`admitBack('p2',${ent('Mara')},{pid:'a222222',acc:'222222'})`); live(people, .2); E('EVS.length=0'); bye('Mara'); ok(st('Mara').s == 'dead' && !evs(GORE).length, 'leaving while swimming: goes limp in the water, no blood', evs(GORE)); quiet(3);
    ok(!st('Mara').ai && st('Mara').how == 'left', 'and stays dead');
  } else console.log('      (no deep water in these woods)');
}

/* ---------- left on purpose ---------- */
night();
live(people, .5);
E(`{const e=${ent('Mara')};e.tool={id:40999,k:'axe'};refreshHold(e)}0`); live(people, 1);
E('EVS.length=SAID.length=0');
{ const b = st('Mara'), B0 = E('G.blood.length'); bye('Mara'); const m = st('Mara');
  ok(m.s == 'dead' && m.how == 'left' && m.left && !m.ai && !m.own && !m.away, 'Leave: she drops dead on the spot', m);
  ok(m.k == null && m.lm == null && m.gore == b.gore, 'no killer, no monster to credit, no gore', m);
  ok(!m.tool && !m.lt && E(`G.items.some(i=>i.id==40999)`) , 'what she held is out of her hands, in the woods');
  live(['Odd', 'Rook'], 6);
  ok(E(`dist2(G.items.find(i=>i.id==40999).p,${ent('Mara')}.pos)`) < 2.5, 'and lies beside her', E(`dist2(G.items.find(i=>i.id==40999).p,${ent('Mara')}.pos)`));
  ok(!evs(GORE).length && E('G.blood.length') == B0, 'no blood, no scream, no sound of a blow, no kill', evs(GORE));
  ok(near(b.pos, st('Mara').pos, 1), 'the body lies where she stood');
  ok(E(`(r=>!!r&&r.p.hea[1]*(${ent('Mara')}.rig.k||1)-${ent('Mara')}.pos[1]<.55)(${ent('Mara')}.rig.rag)`), 'lying down, by the ragdoll');
  ok(J('SAID').filter(s => /Mara/.test(s)).join('|') == 'Mara left the game.', 'one plain line: "Mara left the game."', J('SAID')) }
ok(E(`lvTag(inGamePeople().find(p=>p.name=='Mara'))`) == 'Left the game', 'lists: "Left the game"');
{ const R = J(`result('dawn')`), p = R.P.find(p => p.n == 'Mara'); ok(!p.ok && p.how == 'left' && !p.kb && E(`fate(${JSON.stringify(p)})`).startsWith('Left the game') && R.M[0].k == 0, 'results: Mara, "Left the game", no kill for the monster', [p, R.M[0]]) }
/* in again: as anyone new, the old body stays (in a mode that takes people in halfway: Survive the night does not) */
{ const id = E(`${ent('Mara')}.id`); E(`SENT.length=0;G.setup.mode='hunt';Net.on.join({t:'join',from:'p2',pid:'a222222',acc:'222222',name:'Mara',ap:randAp(),fc:'MARA22',code:'TKAB'});G.setup.mode='night'`);
  ok(E(`G.ents.filter(e=>e.name=='Mara').length==2&&G.ents.find(e=>e.id==${id}).state=='dead'&&G.ents.some(e=>e.own=='p2'&&e.id!=${id}&&alive(e))&&G.pids.a222222!=${id}`), 'joining again: a new person, the old body stays dead', J(`SENT.map(m=>[m.t,m.why])`));
  const L = J(`inGamePeople().filter(p=>p.name=='Mara')`); ok(L.length == 1 && !L[0].left && !L[0].away, 'listed once, as here', L) }
/* dead already when leaving: nothing happens to the body, and no second death */
E(`killH(${ent('Odd')},'claw',1);EVS.length=0`); live(['Rook'], 1); bye('Odd'); ok(st('Odd').how == 'claw' && st('Odd').left, 'dead already, then leaves: still died of what they died of');

/* in the creature's hands */
for (const state of ['hold', 'pinned', 'kill']) {
  night(); live(people, .4);
  E(`{const m=${ent('Rook')},v=${ent('Mara')};m.pos=[v.pos[0]+1.5,v.pos[1],v.pos[2]];m.yaw=-PI/2;m.vic=v.id;v.by=m.id;v.lastMon=m.id;
    if('${state}'=='hold'){setState(m,'hold');m.ht=0;setState(v,'held')}else{setState(m,'kill');m.kv=${state == 'pinned' ? 2 : 0};m.fatal=false;m.anim={n:'kill',t:.3,len:${state == 'pinned' ? 5 : 4.2}};setState(v,'${state == 'pinned' ? 'pinned' : 'held'}')}}0`);
  live(people, .3); const was = st('Mara').s; E('EVS.length=0'); bye('Mara'); const m = st('Mara'); live(['Odd', 'Rook'], 3); const r = st('Rook');
  ok(/held|pinned/.test(was) && m.s == 'dead' && m.how == 'left' && m.lm == null && r.s == 'ok' && E(`${ent('Rook')}.vic==null`) && !evs(/^(blood|burst|gib|dead|mdead|snd:(scream|crunch|tear))$/).length, `leaving while ${state == 'hold' ? 'held' : state == 'pinned' ? 'pinned' : 'about to be killed'}: drops out of its hands, no blood, no kill`, [was, m, r, evs(GORE)]);
  if (state == 'hold') ok(J(`result('dawn')`).M[0].k == 0, 'no kill counted');
}
/* the monster player drops, or leaves, with someone in its hands */
for (const drop of [1, 0]) {
  night({mons: 2, fill: true}); live(people, .4);
  E(`{const m=${ent('Rook')},v=${ent('Mara')};m.pos=[v.pos[0]+1.5,v.pos[1],v.pos[2]];m.vic=v.id;v.by=m.id;setState(m,'hold');setState(v,'held')}0`); live(people, .3); E('EVS.length=0'); bye('Rook', drop); live(['Mara', 'Odd'], .5);
  const r = st('Rook'), v = st('Mara'); ok((drop ? r.s == 'ok' && r.away && !r.ai : r.s == 'dead' && r.how == 'left') && !/held|dead/.test(v.s) && !evs(/^(mdead|gib|burst)$/, 'Rook').length, drop ? 'monster player disconnected while holding someone: lets go, stands frozen, no AI' : 'monster player left while holding someone: it drops dead, she is free, no kill', [r, v, evs(GORE)]);
  if (drop) { live(['Mara', 'Odd'], 8); ok(near(r.pos, st('Rook').pos, .3) && E('G.phase') == 'play' && !E('G.winner'), 'the frozen monster stays where it is, the night goes on') }
}
/* up a tree */
night({mons: 2}); live(people, .3);
{ const t = J(`(()=>{let b=null;treesNear(20,20,t=>{if(!b&&t.r>.15)b=[t.x,t.z]});return b})()`);
  E(`{const m=${ent('Rook')};m.pos=[${t[0]}+1.3,terrainH(${t[0]}+1.3,${t[1]}),${t[1]}];m.yaw=-PI/2;m.look=-PI/2;m.ground=true}0`); live(['Rook'], .1, {use: 1}); live(['Rook'], .5, {fw: 1, mx: -1});
  if (st('Rook').s == 'tree') { bye('Rook', 1); const a = st('Rook'); live(['Mara', 'Odd'], 10); ok(st('Rook').s == 'tree' && Math.abs(a.pos[1] - st('Rook').pos[1]) < .6, 'disconnected up a tree: keeps hold', [a, st('Rook')]); E(`admitBack('p3',${ent('Rook')},{pid:'a333333',acc:'333333'})`); live(['Rook'], .2); bye('Rook'); live(['Mara', 'Odd'], 4); ok(st('Rook').s == 'dead' && E(`(e=>e.pos[1]-terrainH(e.pos[0],e.pos[2])<.5)(${ent('Rook')})`), 'leaving up a tree: falls and lies on the ground', st('Rook')) }
  else console.log('      (did not get up the tree: ' + st('Rook').s + ')') }

/* ---------- how a night ends ---------- */
night(); live(people, .4); E('EVS.length=0'); bye('Rook'); live(['Mara', 'Odd'], .2);
{ const R = J(`EVS.find(e=>e.type=='end').R`); ok(R.w == 'mleft' && E(`riseHead(${JSON.stringify(R)})`) == 'The monster left' && /^Rook left the game/.test(E(`riseLine(${JSON.stringify(R)})`)) && R.M[0].lv && !evs(/mdead|blood/, 'Rook').length, 'the only monster left: the night ends and says so, not as a kill', [R.w, E(`riseLine(${JSON.stringify(R)})`), evs(GORE)]) }
night(); live(people, .4); E(`killH(${ent('Odd')},'claw',1);killH(G.me,'claw',1);EVS.length=SAID.length=0`); live(['Mara', 'Rook'], 1); bye('Mara'); live(['Rook'], .3);
ok(E('G.winner') == 'monster', 'the last one standing leaves: the night is over as if they were dead', E('G.winner'));
night(); live(people, .4); E(`killH(${ent('Odd')},'claw',1);killH(G.me,'claw',1);SAID.length=0`); bye('Mara', 1); live(['Rook'], 2); E('LV.stuck&&(LV.stuck-=200)'); live(['Rook'], 2); ok(!E('G.winner'), 'only frozen people left, but the monster\'s player is there: they go on (it can hunt them)');
bye('Rook', 1); live([], 5); ok(!E('G.winner') && J('SAID').some(s => /still in it is disconnected/.test(s)), 'nobody left who can play: everyone is told', J('SAID')); E('LV.stuck-=80'); live([], 1); ok(!E('G.winner'), 'a minute and a half to come back'); E('LV.stuck-=10'); live([], 1);
ok(E('G.winner') == 'away' && E(`riseHead(result('away'))`) == 'Nobody came back', 'and the night ends instead of hanging', E('G.winner'));
night({mode: 'hunt', len: 0, lives: 0}); live(people, .4); bye('Mara'); live(['Odd', 'Rook'], 15); ok(st('Mara').s == 'dead' && st('Mara').left, 'Hunt: someone who left does not come back to life', st('Mara'));
E(`killH(${ent('Odd')},'claw',1)`); bye('Odd', 1); live(['Rook'], 15); ok(st('Odd').s == 'dead' && !st('Odd').left, 'Hunt: someone disconnected comes back to life when they are here again');
E(`admitBack('p4',${ent('Odd')},{pid:'a444444',acc:'444444'})`); live(['Odd', 'Rook'], 1); ok(st('Odd').s == 'ok' && st('Odd').own == 'p4', '...as soon as they are', st('Odd'));

/* ---------- the sunset, two at once, a new host, totals ---------- */
night({sunset: 1, fill: true}); E(`for(let i=0;i<20;i++){T0+=.05;logic(.05)}EVS.length=0`); bye('Mara'); ok(st('Mara').s == 'ok', 'leaving during the sunset: nobody drops on the stage');
bye('Odd', 1); E(`for(let i=0;i<80&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}0`); live(['Rook'], 1);
ok(st('Mara').s == 'dead' && st('Mara').how == 'left' && st('Odd').s == 'ok' && st('Odd').away && !st('Odd').ai && !evs(GORE).length, 'as the night begins the one who left drops, the one disconnected stands', [st('Mara'), st('Odd'), evs(GORE)]);
night({fill: true}); live(people, .4); bye('Mara'); bye('Odd'); live(['Rook'], 1); ok(st('Mara').s == 'dead' && st('Odd').s == 'dead' && !E(`G.ents.some(e=>e.ai&&!aiIsBot(e.id))`), 'two leave at once: both drop');
E(`LB.pub=1`); ok(E(`(id=>id&&aiIsBot(id))(botToFade())`) && !E('nightFull()'), 'their places are free for someone new'); E(`LB.pub=0`);
night({fill: true}); live(people, .4); bye('Odd', 1); ok(E('nightFull()'), 'a disconnected person\'s place stays theirs'); E(`LB.pids={...G.pids};LB.host=false;G.host=false;for(const e of G.ents){e.ai=null}LB.players=[{id:'p2',name:'Mara'},{id:Net.id,name:'Me'},{id:'p3',name:'Rook'}];SAID.length=0;becomeHost('p2')`);
live(['Rook'], .5); ok(!E(`G.ents.some(e=>e.ai&&!aiIsBot(e.id))`) && E(`G.ents.filter(e=>aiIsBot(e.id)).every(e=>e.ai)`) && st('Odd').away, 'another page hosts: the bots think again, people never do');
bye('Mara', 1); live(['Rook'], .5); ok(st('Mara').away && st('Mara').s == 'ok' && J('SAID').includes('Mara disconnected. You are hosting now.'), 'the old host dropped: frozen', J('SAID'));
night({fill: true}); live(people, .4); E(`LB.pids={...G.pids};LB.host=false;G.host=false;LB.players=[{id:'p2',name:'Mara'},{id:Net.id,name:'Me'},{id:'p3',name:'Rook'}];SAID.length=0;becomeHost('p2')`); bye('Mara'); live(['Rook'], .5);
ok(st('Mara').s == 'dead' && st('Mara').how == 'left' && J('SAID').includes('Mara left the game. You are hosting now.'), 'the old host left: drops dead', J('SAID'));
bye('Odd', 1); E(`SENT.length=0;Net.kind='online';lvCred(G.R=result('dawn'));Net.kind='offline'`);
{ const c = J(`SENT.find(m=>m.t=='cred')`), k = (c ? c.L : []).map(x => x.k + ':' + x.d.s).sort().join(); ok(k == 'a222222:0,a444444:1', 'the night counts for the accounts of those gone: not survived for the one who left', k) }
/* a leave this page could not hear (it was reloading, or not hosting yet), told again by the server after a snapshot */
night({fill: true}); live(people, .4); E(`LB.pids={...G.pids};LB.host=false;G.host=false;LB.players=[{id:'p2',name:'Mara'},{id:'p4',name:'Odd'},{id:Net.id,name:'Me'},{id:'p3',name:'Rook'}];becomeHost('p3')`); bye('Rook', 1);
ok(st('Mara').s == 'ok' && st('Odd').s == 'ok', '(Mara and Odd went while nobody hosted: the new host knows nothing of it)'); E('SAID.length=EVS.length=0');
E(`Net.on.gone({from:'server',code:'TKAB',id:'p2',acc:'222222',pid:'a222222'});Net.on.gone({from:'server',code:'TKAB',id:'p4',acc:'444444',pid:'a444444',drop:1});Net.on.gone({from:'server',code:'TKAB',id:'p3',acc:'333333',pid:'a333333',drop:1})`); live([], 1);
ok(st('Mara').s == 'dead' && st('Mara').how == 'left' && st('Odd').s == 'ok' && st('Odd').away && !st('Odd').own && st('Rook').away && !evs(GORE).length && J('SAID').join('|') == 'Mara left the game.|Odd disconnected.', 'told again: the one who left drops dead, the one who dropped is frozen, each said once', [st('Mara'), st('Odd'), J('SAID')]);
E(`SAID.length=0;Net.on.gone({from:'server',code:'TKAB',id:'p2',acc:'222222',pid:'a222222'});Net.on.gone({from:'server',code:'TKAB',id:'p4',pid:'a444444',acc:'444444',drop:1})`); ok(!J('SAID').length, 'told a third time: nothing more happens');
E(`Net.on.gone({from:'server',code:'TKAB',id:'zz9',acc:'444444',pid:'a444444'})`); ok(st('Odd').s == 'dead' && st('Odd').how == 'left', 'disconnected, and later the player says they had left (no signal as they tapped Leave): drops dead');
E(`Net.on.gone({from:'server',code:'TKAB',id:'zz8',pid:G.me.own,acc:''});Net.on.gone({from:'p3',code:'TKAB',id:'p3'})`); ok(E('alive(G.me)') && st('Rook').s == 'ok', 'never the host themselves, never on another player\'s word');
/* the host removes someone from the Friends panel, disconnected or not */
night(); live(people, .4); bye('Odd', 1); E('SENT.length=0');
{ const L = J(`inGamePeople().map(p=>[p.name,!!lvKick(p)])`); ok(L.length == 3 && L.every(x => x[1]), 'the host can remove anyone in the night, disconnected too', L);
  E(`kickDo({id:'',eid:${ent('Odd')}.id,name:'Odd',pid:'a444444'})`); ok(st('Odd').s == 'dead' && st('Odd').how == 'left' && J(`SENT.filter(m=>m.t=='kick')`)[0].pid == 'a444444', 'removing someone disconnected: drops dead, and is kept out');
  E(`kickDo({id:'p2',eid:${ent('Mara')}.id,name:'Mara',pid:'a222222'})`); ok(st('Mara').s == 'dead' && st('Mara').how == 'left' && !evs(GORE).length, 'removing someone who is here: the same, no blood');
  ok(!E(`inGamePeople().some(p=>p.left&&lvKick(p))`), 'nothing to remove about someone who left'); }
/* nobody treats someone who is not there as if they were: no asking them for what they hold, and an ask under way is dropped */
night(); live(people, .4);
E(`{const o=${ent('Odd')};o.pos=[o.pos[0]+30,terrainH(o.pos[0]+30,o.pos[2]),o.pos[2]]}0`);   // (or it is Odd, close by, who can be asked)
E(`{const m=${ent('Mara')},f=dirOf(G.me.look=G.me.yaw);m.tool={id:40999,k:'axe'};refreshHold(m);G.me.tool=null;refreshHold(G.me);m.pos=[G.me.pos[0]+f[0]*1.4,G.me.pos[1],G.me.pos[2]+f[2]*1.4]}0`);
ok(E(`(x=>x&&x.h.name)(askFor(G.me))`) == 'Mara', '(Mara, next to me with an axe: I can ask her for it)');
E(`askStart(G.me,${ent('Mara')},'tool');EVS.length=0`); bye('Mara', 1);
ok(E(`!${ent('Mara')}.ask&&!G.me.asking&&!askFor(G.me)`) && !/ask/.test(JSON.stringify(J(`interact(G.me)&&interact(G.me).a`))) && !J(`EVS.map(e=>e.type)`).includes('askr'), 'disconnected while I ask: the question is dropped, and there is nobody to ask');
E(`askStart(G.me,${ent('Mara')},'tool')`); ok(E(`!${ent('Mara')}.ask&&!G.me.asking`), 'asking her anyway: nothing');
E(`admitBack('p2',${ent('Mara')},{pid:'a222222',acc:'222222'})`); live(people, .2); ok(E(`(x=>x&&x.h.name)(askFor(G.me))`) == 'Mara', 'her player back: she can be asked again');
/* the results say who was disconnected, and never that they walked out */
bye('Mara', 1); live(['Odd', 'Rook'], .5);
for (const [w, re] of [['dawn', /2 people|3 people/], ['mleft', /^Rook left.* 2 people walked out\.$|night ends here\. 2 people walked out\.$/], ['away', /lost their connection/], ['people', /2 walked out\.$/]]) {
  const R = J(`result('${w}')`), F = R.P.map(p => p.n + ': ' + E(`fate(${JSON.stringify(p)},${JSON.stringify(R)})`)), l = E(`riseLine(${JSON.stringify(R)})`);
  ok(F.some(s => s == 'Mara: Disconnected, but alive') && !F.some(s => /^Mara.*Walked/.test(s)) && (w != 'away' || !F.some(s => /Walked/.test(s))) && re.test(l), `results (${w}): "Disconnected, but alive"`, [F, l]);
}
bye('Rook', 1); ok(E(`monFate(result('away').M[0])`) == 'Disconnected', 'the same for a monster');
/* one row a person: someone who left twice and is back is listed once, with all they did */
night(); E('LB.kicked=null;0'); live(people, .4);
{ const again = () => E(`SENT.length=0;G.setup.mode='hunt';Net.on.join({t:'join',from:'p2',pid:'a222222',acc:'222222',name:'Mara',ap:randAp(),fc:'MARA22',code:'TKAB'});G.setup.mode='night'`), me_ = `G.ents.filter(e=>e.name=='Mara').pop()`;
  E(`${me_}.sd=10;${me_}.sh=1;0`); bye('Mara'); again(); E(`${me_}.sd=20;${me_}.sh=2;0`); live(['Odd', 'Rook'], .5); bye('Mara'); again(); E(`${me_}.sd=5;0`);
  const id = E(`${me_}.id`), R = J(`result('dawn')`), P = R.P.filter(p => p.n == 'Mara');
  ok(E(`G.ents.filter(e=>e.name=='Mara').length`) == 3 && P.length == 1 && P[0].id == id && P[0].ok && P[0].sd == 35 && P[0].sh == 3 && R.P.length == 3, 'left twice and back: one row in the results, with everything they did', P);
  bye('Mara'); const Q = J(`result('dawn')`).P.filter(p => p.n == 'Mara'); ok(Q.length == 1 && Q[0].how == 'left' && Q[0].sd == 35, 'gone again for good: one row, "Left the game"', Q); }
/* a monster that leaves: every page knows it left (the soft fall) */
night({mons: 2, fill: true}); live(people, .4);
E(`G.setup.sec=0;0`);   // (kept secret, the list leaves it out: test-mon-secret)
ok(J(`aiPeople().filter(a=>a.mon).map(a=>a.name)`).join() == 'The second monster', 'the AI monster\'s name is not cut short', J(`aiPeople().map(a=>a.name)`));
bye('Rook'); ok(E(`JSON.parse(JSON.stringify(packEnt(${ent('Rook')}))).hw`) == 'left' && E(`packEnt(G.ents.find(e=>e.mon&&alive(e))).hw===undefined`), 'a monster\'s player leaving is told to every page as that');
bye('Mara', 1); E(`kickDo({id:'',eid:${ent('Mara')}.id,name:'Mara',pid:'a222222'})`); ok(E(`lvTag(inGamePeople().find(p=>p.name=='Mara'))`) == 'Removed', 'removed by the host: the list says so', E(`lvTag(inGamePeople().find(p=>p.name=='Mara'))`));
/* the page that leaves says so until the server has it */
E(`Net.kind='online';ACCT.ready=true;SENT.length=0;lvLeftSay.t=0;store.set('left',{code:'QQQQ',at:Date.now()});lvLeftSay();lvLeftSay()`);
ok(J(`SENT.filter(m=>m.t=='gone')`).length == 1, 'a leave the server may have missed is said again once online'); E(`Net.on.gone({from:'server',code:'QQQQ',ok:1,wait:1})`); ok(E(`!!lvLeftGet()`), 'asked to wait: kept'); E(`Net.on.gone({from:'server',code:'QQQQ',ok:1})`); ok(!E(`!!lvLeftGet()`), 'taken down: forgotten');
E(`store.set('left',{code:'TKAB',at:Date.now()});lvLeftSay.t=0;SENT.length=0;lvLeftSay()`); ok(!E(`!!lvLeftGet()`) && !J(`SENT.filter(m=>m.t=='gone')`).length, 'back in that game: it is not said any more'); E(`Net.kind='offline'`);
night({fill: true}); live(people, .4); bye('Mara'); bye('Odd', 1); live(['Rook'], .5);
/* the host's own page reloaded: the others stand frozen until they are back, bots play */
{ const n = E(`(()=>{const s=JSON.parse(JSON.stringify(G.setup)),f=JSON.parse(JSON.stringify(fullState()));s.ents.forEach(d=>{const mine=d.id==G.me.id;d.own=mine?Net.id:null;d.away=!mine&&!d.ai&&!d.left?1:0});startMatch(s,f);return G.ents.filter(e=>e.ai&&!aiIsBot(e.id)).length})()`); run(1);
  ok(n == 0 && st('Odd').away && !st('Odd').ai && st('Mara').s == 'dead' && st('Mara').left && !st('Mara').away, 'the host\'s page reloaded: people frozen, the one who left still dead, bots play', [n, st('Odd'), st('Mara')]) }
await g.close();
console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (fails ? fails + ' failed' : 'leave ok'));
process.exit(fails || process.exitCode ? 1 : 0);
