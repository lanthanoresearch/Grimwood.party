// Nobody is ever moved or crouched by the game (owner message 279: "it's making me move when I'm not moving and
// crouching when you're not crouching", in the public game). Input is only what a hand is doing now.
//   hands: one page in a browser, with real touches (through the browser, a phone's page) and a made-up controller:
//      everything that can take a finger's or a button's end away from the game (buttons built anew under it, the screen
//      changing, the next night beginning, dying and coming back, another device taking over, a controller that is
//      unplugged, a finger whose end never comes), and stances left from before.
//   net: the public game's messages between three whole games in Node (no browser): who sees whom as whom when people
//      take an AI's place, when somebody was missed, when the host changes, and what is still held when a page says no more.
//   live: three pages against server/server.js in the public game, nobody touching anything: people join in the middle,
//      a connection drops and comes back, the host leaves, the next night begins. No person anybody plays ever walks or
//      crouches.
// Usage: node scripts/test-moves-itself.mjs [part=hands,net,live] [live=1,2,3,4] [outDir]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const parts = arg('part', 'hands,net,live').split(','), T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what, more) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what, more == null ? '' : ':: ' + (typeof more == 'string' ? more : JSON.stringify(more))) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ================================================= hands ================================================= */
async function hands() {
  const {boot} = await import('./lib-gp.mjs');
  const g = await boot({role: 'h', w: 844, h: 390, touch: 1, seed: 7}), {E, p} = g, J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
  const cdp = await p.context().newCDPSession(p);
  /* real fingers: the ones on the glass now */
  const F = new Map(), send = type => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: [...F].map(([id, [x, y]]) => ({id, x, y}))});
  const down = (id, x, y) => { F.set(id, [x, y]); return send('touchStart') }, move = (id, x, y) => { F.set(id, [x, y]); return send('touchMove') }, up = id => { F.delete(id); return send('touchEnd') };
  const at = async id => J(`(r=>[r.left+r.width/2,r.top+r.height/2])(TB.${id}.getBoundingClientRect())`);
  const press = async (id, k) => down(id, ...await at(k)), stick = async id => { await down(id, 150, 250); await move(id, 150, 190) };
  await E(`document.querySelectorAll('.scr').forEach(x=>x.style.visibility='');for(const m of monsters()){m.ai=null;m.pos=[170,terrainH(170,0),0]}
    window.__pads=[];navigator.getGamepads=()=>window.__pads;window.__home=[...G.me.pos];
    window.pad=(o={})=>({id:'Pad',connected:true,mapping:'standard',axes:o.ax||[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:!!(o.b||[]).includes(i),value:(o.b||[]).includes(i)?1:0}))});0`);
  /* what the person does over a second with what the game takes for input now: how fast, which stance */
  const does = (s = 1) => J(`(()=>{const h=G.me,a=[...h.pos];let v=0,c=0;for(let i=0;i<${Math.round(s * 30)};i++){T0+=1/30;padPoll(1/30);logic(1/30);if(i>=min(20,${Math.round(s * 15)})){v=max(v,hypot(h.vel[0],h.vel[2]));c=max(c,h.prone?2:h.crouch?1:0)}}return{v:+v.toFixed(2),c,d:+hypot(h.pos[0]-a[0],h.pos[2]-a[2]).toFixed(2),in:[IN.mx,IN.my,IN.d,IN.st||0]}})()`);
  const still = async (what, o = {}) => { const r = await does(o.s); ok(r.v < .15 && r.c == (o.c || 0), what, r); return r };
  /* a fresh start before each: everything let go of the hard way, standing in the same place */
  const fresh = async (dev = 'touch') => {
    for (const id of [...F.keys()]) await up(id);
    await E(`__pads=[];for(let i=0;i<3;i++)padPoll(.03);S.input='auto';setDev('${dev}',1);if(paused)togglePause(false);show(null);IN.d={};IN.e={};IN.mx=IN.my=0;IN.st=0;INM.prone=0;IN.trun=false;IN.uk=null;IN.rmb=0;
      {const h=G.me;Object.assign(h,{state:'ok',deadT:0,life:maxLife(h),pos:[...__home],vel:[0,0,0],crouch:false,prone:false,use:null,act:null,en:enMax(h)});}
      TB.use&&$('touch').querySelectorAll('.on').forEach(b=>b.classList.remove('on'));0`);
    await does(1.5);
  };
  const btn = async a => +(await E(`bindsOf('pad','${a}')[0]`)).slice(1);
  const only = arg('case', '').split(',').filter(Boolean);
  const test = async (n, f, dev) => { if (only.length && !only.includes(n)) return; await fresh(dev); await f() };

  /* ---- fingers ---- */
  await test('stick', async () => {
    await stick(1); const r = await does(); ok(r.v > 1, 'touch: the stick walks', r); await up(1); await still('touch: the finger off the stick, he stands');
  });
  await test('rebuilt', async () => {
    for (const [k, key] of [['run', 'run'], ['crouch', 'crouch'], ['jump', 'jump'], ['act', 'act']]) {
      await fresh(); if (!await E(`!!TB.${k}`)) continue;
      await press(1, k); await sleep(350); const [bx, by] = F.get(1); await move(1, bx - 60, by - 30); await E(`dispatchEvent(new Event('resize'));0`); await move(1, 480, 60); await up(1); await sleep(60);
      ok(!await E(`!!IN.d.${key}`), `touch: the buttons are built anew under a thumb on ${k}: letting go still lets go`, await J('IN.d'));
      if (k == 'crouch') await still('touch: ...and nobody stays crouched');
    }
  });
  await test('screen', async () => {
    await stick(1); await does(.6); await E(`show('wait');0`); await up(1); await E(`show(null);0`); await still('touch: the finger lifted while another screen was up: he stands');
    await fresh(); await stick(1); await press(2, 'run'); await does(.6); await E(`document.body.classList.add('cine')`); await up(2); await up(1); await E(`document.body.classList.remove('cine')`); await still('touch: fingers lifted during a cutscene: he stands');
    await fresh(); await stick(1); await does(.6); await E(`togglePause(true)`); await move(1, 150, 180); await E(`togglePause(false)`); await up(1); await still('touch: a thumb that moves on under the pause screen: he stands');
  });
  /* (the page's own timers have had their turn: on a busy machine a wait out here says nothing about that) */
  const turn = () => E(`new Promise(r=>setTimeout(()=>setTimeout(r,120),0)).then(()=>0)`);
  await test('lost', async () => {
    /* the end of a touch never reaches the page (the system took the finger: a gesture, a call, the app switched) */
    await E(`{const s=e=>{if(window.__eat){e.stopImmediatePropagation()}};for(const t of ['pointerup','pointercancel','lostpointercapture','touchend','touchcancel'])window.addEventListener(t,s,{capture:true});}0`);
    await E(`window.__eat=1;0`);
    /* (the listener above came after the game's own on window, so those are shut out by hand: the page is only told of the next touch) */
    await E(`window.__lose=()=>{for(const id of [901,902]){}};0`);
    await E(`{const T=$('touch'),ev=(t,o)=>T.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerType:'touch',pressure:t=='pointerup'?0:.5,...o}));ev('pointerdown',{pointerId:901,isPrimary:true,clientX:150,clientY:250});ev('pointermove',{pointerId:901,isPrimary:true,clientX:150,clientY:190})}0`);
    const r = await does(.6); ok(r.v > 1, 'touch: a stick held (its end will never come)', r);
    await E(`window.__eat=0;0`); await down(3, 600, 120); await turn(); await still('touch: the next touch is the only finger there is, so the lost one holds nothing'); await up(3);
    await stick(4); await turn(); const q = await does(.8); ok(q.v > 1, 'touch: and the stick works again', q); await up(4); await still('touch: and lets go again');
  });
  await test('busy', async () => {
    /* the other way round: nothing that is really held is let go of */
    await E(`window.__slow=e=>{const t=performance.now();while(performance.now()-t<160);};$('touch').addEventListener('pointerdown',__slow,true);0`);
    for (const k of ['run', 'jump']) { await fresh(); await press(1, k); await turn(); ok(await E(`!!IN.d.${k}`), `touch: the page is busy for a moment just as the thumb comes down on ${k}: it is held all the same`, await J('IN.d')); await up(1) }
    await fresh(); await stick(1); await turn(); const r = await does(.8); ok(r.v > 1, 'touch: and so is the stick', r); await up(1); await E(`$('touch').removeEventListener('pointerdown',__slow,true);0`);
    /* another body, and a press before the game has gone on by one step */
    await fresh(); await press(1, 'run'); await E(`handsOff.me=null;0`); await press(2, 'jump'); await does(.1); ok(await E('!IN.d.run&&!!IN.d.jump'), 'touch: a new body: what the last one held is let go of, what is pressed now counts', await J('IN.d')); await up(2); await up(1);
    /* (to the page's body, as a real key goes: sent to the window itself, the listeners there hear it in another order) */
    await fresh('kb'); await E(`handsOff.me=null;{const c=bindsOf('kb','fwd')[0];document.body.dispatchEvent(new KeyboardEvent('keydown',{code:c,bubbles:true}))}0`); const q = await does(.8); ok(q.v > 1, 'keys: walking pressed first thing in a new body counts', q); await E(`dispatchEvent(new KeyboardEvent('keyup',{code:bindsOf('kb','fwd')[0]}));0`); await still('keys: and lets go');
    await fresh('pad'); await E(`__pads=[pad()];padPoll(.03);handsOff.me=null;__pads=[pad({b:[${await btn('run')}]})];padPoll(.03);logic(.03);0`); ok(await E('!!IN.d.run||!!IN.trun'), 'controller: a button pressed first thing in a new body counts', await J('IN.d')); await E(`__pads=[];padPoll(.03);0`);
  });
  await test('away', async () => {
    await stick(1); await press(2, 'run'); await does(.6); await E(`Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));if(G.me.away)lvBack(G.me);0`);
    F.clear(); await still('touch: the phone was locked with the thumb on the stick: he stands'); await cdp.send('Input.dispatchTouchEvent', {type: 'touchCancel', touchPoints: []}).catch(() => {});
  });

  /* ---- a stance left from before ---- */
  await test('respawn', async () => {
    await E(`IN.st=1`); const r = await does(); ok(r.c == 1, 'crouched by a tap', r);
    await E(`window.__me=G.me;respawnH(G.me);0`).catch(e => ok(false, 'respawn: ' + e.message)); await E(`__home=[...G.me.pos];0`);
    await still('dead crouched, back as somebody who stands (Hunt, the public game)');
  });
  await test('taps', async () => {
    /* a controller (owner message 284): every press of crouch is one step, and nothing else takes a step */
    const tap = async a => { const i = await btn(a); await E(`__pads=[pad({b:[${i}]})];padPoll(.03);__pads=[pad()];0`); await E(`padPoll(.03);0`) };
    await E(`__pads=[pad()];setDev('pad',1);0`);
    await tap('crouch'); await does(1); await still('controller: one press of crouch, a second later he is crouched, no more', {c: 1});
    await tap('jump'); await does(1.2); await still('controller: then a jump: he stands, and does not lie down');
    /* keys, crouch on hold: one quick tap, and a jump much later */
    await fresh('kb'); const key = (a, on) => E(`bindTok('kb',bindsOf('kb','${a}')[0],${on});0`), tapK = async a => { await key(a, 1); await key(a, 0) };
    await tapK('crouch'); await does(1); await still('keys: one quick tap of crouch on hold, a second later he stands'); await tapK('jump'); await does(1.2); await still('keys: then a jump: he does not lie down');
    await key('fwd', 1); await key('crouch', 1); await does(.6); await E(`dispatchEvent(new Event('blur'));0`); await still('keys: walking crouched as the page lost the focus: he stands');
  }, 'pad');

  /* ---- a controller ---- */
  await test('padhold', async () => {
    const hold = (...b) => E(`__pads=[pad({b:[${b}],ax:[0,-1,0,0]})];for(let i=0;i<20;i++){T0+=.033;padPoll(.033);logic(.033)}0`), run = await btn('run');
    await E(`setDev('pad',1);0`);
    await hold(run); await down(1, 600, 120); await does(.2); await E(`__pads=[pad()];0`); await does(.2); await up(1); await still('controller: running while a finger touches the screen, then let go: he stands');
    await fresh('pad'); await hold(run); await E(`__pads=[];dispatchEvent(new Event('gamepaddisconnected'));0`); await still('controller: unplugged while running: he stands');
  }, 'pad');

  /* ---- the next night (last: it builds one) ---- */
  await test('night', async () => {
    await stick(1); await press(2, 'run'); await does(.6);
    await E(`IN.st=1;G.setup.mid+='x';startMatch(G.setup);0`); await up(2); await up(1); await E(`G.ct=CUTL;T0+=.05;logic(.05);if(!$('how').hidden)$('hwS').click();for(const m of monsters()){m.ai=null;m.pos=[170,terrainH(170,0),0]}__home=[...G.me.pos];0`);
    await still('touch: the next night begins with a thumb on the stick, on run, and a crouch from before: he stands');
    await E(`for(const d of ['kb','pad','touch'])ctlSet('crouch',d,false);IN.st=1;startMatch(G.setup);G.ct=CUTL;T0+=.05;logic(.05);for(const m of monsters()){m.ai=null;m.pos=[170,terrainH(170,0),0]}0`); await still('hold to crouch: a new night after an odd number of taps does not begin lying down'); await E(`for(const d of ['kb','pad','touch'])ctlSet('crouch',d,null);0`);
  });
  await g.close();
}
/* ================================================= net ================================================= */
/* three whole games in one Node process, their messages passed on as server.js does: only to the same room, only to
   whom they are for, and what only a host may say only from the host. One made-up clock for all of them. */
async function net() {
  const {bootNode} = await import('./lib-node-game.mjs');
  const vt = {t: 1000}, P = [], bus = [];
  let host = null;
  for (const n of ['Ada', 'Bram', 'Cleo']) {
    const g = await bootNode({role: 'h', seed: 5 + P.length, day: false}), E = s => g.ev(s);
    const Q = {n, g, E, J: s => JSON.parse(E(`JSON.stringify(${s})??'null'`)), on: 1, hid: 0};
    E(`{const d0=document;globalThis.document=new Proxy(d0,{get:(t,k)=>k=='hidden'?!!window.__hid:d0[k]})}performance.now=()=>globalThis.__vt();0`);
    E('globalThis').__vt = () => vt.t; E('globalThis').__tx = m => { if (Q.on) bus.push([Q, JSON.parse(JSON.stringify(m))]) };
    E(`toMenu();Net.tr=m=>__tx(m);Net.kind='tabs';Net.id='p${P.length + 1}';ME.name='${n}';S.tut=1;for(const d of ['kb','pad','touch'])ctlSet('crouch',d,true);0`); P.push(Q);
  }
  const [A, B, C] = P, HOST_ONLY = ['s', 'go', 'ok', 'resume', 'add', 'hold', 'hello', 'taken', 'bk'];
  const deliver = () => { while (bus.length) { const [f, m] = bus.shift(); if (HOST_ONLY.includes(m.t) && f !== host) continue; for (const q of P) if (q !== f && q.on) { q.E('globalThis').__m = m; q.E(`Net.rx(__m)`) } } };
  /* a page whose woods are ready to be built builds them (its own timers do not run here) */
  const build = q => q.E(`if(resumeIn.next){const n=resumeIn.next;resumeIn.next=null;buildResume(n)}0`);
  const run = (s, o = {}) => { for (let i = 0; i < Math.round(s * 20); i++) { vt.t += 50; for (const q of P) if (q.on && !q.asleep) { q.E(`T0+=.05;if(G.phase!='menu'&&G.phase!='res')logic(.05)`); if (i % 10 == 0) q.E(`G.phase!='menu'&&lvClient()`) } deliver(); if (!o.nobuild) P.forEach(q => q.on && build(q)) } };
  const ent = n => `G.ents.find(e=>e.name=='${n}'&&!e.left)`, st = (q, n) => q.J(`(e=>e&&{id:e.id,own:e.own||0,ai:e.ai?1:0,away:e.away?1:0,s:e.state,c:e.prone?2:e.crouch?1:0,v:+hypot(e.vel[0],e.vel[2]).toFixed(2),p:v2(e.pos)})(${ent(n)})`);
  const calm = q => q.E(`for(const e of G.ents){if(e.mon){e.ai=null;e.pos=[190,0,190];e.pos[1]=terrainH(190,190)}}0`);
  const hold = (q, s) => q.E(`IN.my=${s.f || 0};IN.d={run:${s.run || 0},crouch:0};IN.st=${s.st || 0};0`);
  const far = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);
  /* Ada opens the public game (or one without a monster) and is in it alone, with AI */
  const open = (o = {}) => {
    for (const q of P) { q.asleep = 0; q.on = 1; q.E(`window.__hid=0;paused=false;toMenu();IN.d={};IN.mx=IN.my=0;IN.st=0;INM.prone=0;LB.pids=null;0`) } bus.length = 0; host = A;
    A.E(`hostGame(0);LB.host=true;LB.solo=false;LB.code='PUBX';Net.room='PUBX';LB.key='k';LB.in=1;pubOn(5);LB.players=[{id:Net.id,pid:'dAda',name:'Ada',ap:ME.ap,role:'h'}];Object.assign(SET,{mode:'${o.mode || 'hunt'}',mon:${o.mon ?? 1},who:'ai',fill:true,late:true,max:${o.max || 4},wake:0});if(${o.pub ?? 1})0;else LB.pub=0;startNight();0`);
    for (let i = 0; i < 80 && A.E('G.phase') != 'play'; i++) A.E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
    calm(A); bus.length = 0; run(.5);
  };
  const join = q => { q.E(`LB.code='PUBX';LB.joining='PUBX';Net.room='PUBX';LB.host=false;LB.solo=false;LB.in=0;Net.send('join',{pid:'d${q.n}',name:'${q.n}',ap:ME.ap,role:'h',dn:typeof DENS_V=='undefined'?0:DENS_V,code:'PUBX'});0`); deliver() };
  const migrate = (to, old) => { host = to; const who = {}; for (const q of P) who[q.E('Net.id')] = 'd' + q.n; for (const q of P) if (q.on) { q.E('globalThis').__m = {t: 'mig', from: 'server', code: 'PUBX', host: to.E('Net.id'), old: old.E('Net.id'), who}; q.E('Net.rx(__m)') } deliver(); };
  const leaves = q => { const id = q.E('Net.id'); q.E('toMenu()'); bus.length = 0; q.on = 0; return id };
  const byeOf = (id, drop) => { for (const q of P) if (q.on) { q.E('globalThis').__m = {t: 'bye', from: id, code: 'PUBX', ...(drop ? {drop: 1} : {})}; q.E('Net.rx(__m)') } deliver() };

  /* 1. somebody comes in while another page is still building its woods; then the host leaves */
  log('--- net 1: two come in together, then the host leaves');
  open(); join(B); join(C); run(1.5); for (const q of [B, C]) q.E(`IN.mx=IN.my=0;IN.d={};0`);
  ok(B.E(`G.phase=='play'&&!!G.me`) && C.E(`G.phase=='play'&&!!G.me`), 'Bram and Cleo are in');
  ok(!!st(B, 'Cleo') && !!st(C, 'Bram'), 'each has the other in their night (who came in while the woods were being built)', [B.J('G.ents.map(e=>[e.id,e.name])')]);
  migrate(B, A); { const id = leaves(A); byeOf(id) } calm(B); run(2);
  ok(!!st(B, 'Cleo') && st(B, 'Cleo').own == 'p3' && !st(B, 'Cleo').ai, 'Bram hosts: Cleo is hers, no AI in her', st(B, 'Cleo'));
  hold(C, {f: 1}); { const a = st(B, 'Cleo'); run(1.5); const b = st(B, 'Cleo'); ok(a && b && far(a, b) > 1, 'Cleo\'s own stick moves Cleo', [a, b]) } hold(C, {}); run(1.5);
  /* and now somebody new comes in (Ada, anew): nobody else's person is theirs */
  A.on = 1; A.E(`Net.id='p9';0`); join(A); run(1.5); calm(B);
  { const ids = B.J(`G.ents.map(e=>e.id)`), me = [A, B, C].map(q => q.E('G.me&&G.me.id')); ok(new Set(ids).size == ids.length && new Set(me).size == 3, 'three people, three different persons', me); }
  { const c0 = C.J('v2(G.me.pos)'); /* (away from her: one who runs into you does push you) */ A.E('IN.yaw+=PI;0'); hold(A, {f: 1, run: 1, st: 0}); run(1.5); hold(A, {st: 1}); run(.6); const c = C.J(`({p:v2(G.me.pos),c:G.me.prone?2:G.me.crouch?1:0})`); hold(A, {}); ok(Math.hypot(c.p[0] - c0[0], c.p[2] - c0[2]) < .1 && !c.c, 'the newcomer runs and crouches: Cleo, who touches nothing, stands still', [c0, c]) }
  A.E(`Net.id='p1';0`);

  /* 2. a newcomer in the place of the AI that had the highest number: no page takes them for the AI */
  log('--- net 2: in an AI\'s place, then the host leaves');
  open({mode: 'classic', mon: 1}); join(B); run(1);
  A.E(`window.__bf=botToFade;botToFade=()=>{const L=hunters().filter(h=>h.ai&&!h.own);return L.length?L[L.length-1].id:0};{const m=hunters().filter(h=>h.ai&&!h.own).pop();const top=Math.max(...G.ents.map(e=>e.id));for(const e of G.ents)if(e.id>m.id&&e!==m){}window.__rm=m.id;window.__top=top}0`);
  /* (a night without a monster: the AI are the last on the list) */
  for (const q of [A, B]) q.E(`{const ids=[],f=x=>x.filter(e=>!e.mon);G.ents=f(G.ents);G.setup.ents=f(G.setup.ents);const L=G.setup.ents.filter(d=>d.ai),t=Math.max(...G.setup.ents.map(d=>d.id)),z=L[L.length-1],e=G.ents.find(e=>e.id==z.id),n=t+1;e.id=z.id=n}0`);
  A.E('NSY.full=1;0'); run(.6); A.E(`G.setup.max=G.ents.length;0`); join(C); run(1.2); A.E('botToFade=__bf;0');
  ok(!!st(B, 'Cleo') && !B.E(`aiIsBot(${ent('Cleo')}.id)`), 'Bram\'s page knows Cleo, and not as an AI', B.J('G.setup.ents.map(d=>[d.id,d.name,d.ai||0])'));
  migrate(B, A); byeOf(leaves(A)); run(.5);
  { const a = st(C, 'Cleo') || C.J(`({p:v2(G.me.pos),id:G.me.id})`); let w = 0, c = 0; for (let i = 0; i < 24; i++) { run(.25); w = Math.max(w, C.E('hypot(G.me.vel[0],G.me.vel[2])')); c = c || C.E('G.me.crouch||G.me.prone?1:0') } ok(!B.E(`!!(G.ents.find(e=>e.id==${a.id})||{}).ai`) && w < .1 && !c, 'Bram hosts, Cleo touches nothing: no AI walks her', {w, c}) }

  /* 3. dead with the stick held, the phone put away; coming back somewhere else (Hunt) */
  log('--- net 3: what was held at death');
  open(); join(B); run(1); hold(B, {f: 1, st: 1}); run(.6);
  A.E(`{const h=${ent('Bram')};h.life=0;killH(h,'claw',-1)}0`); run(1); ok(st(A, 'Bram').s == 'dead', 'Bram dies with the stick held');
  B.asleep = 1; run(2); A.E(`respawnH(${ent('Bram')});0`); { const a = st(A, 'Bram'); let w = 0; for (let i = 0; i < 16; i++) { run(.25); w = Math.max(w, st(A, 'Bram').v) } const b = st(A, 'Bram'); ok(w < .1 && !b.c && far(a, b) < .1, 'he comes back while his page sleeps: his person stands still', {w, b}) }
  B.asleep = 0; hold(B, {}); run(1);

  /* 4. the page says nothing more, with the stick held: it stops within a second, also while it only says it is there */
  log('--- net 4: a page that goes quiet');
  open(); join(B); run(1); hold(B, {f: 1}); run(1); ok(st(A, 'Bram').v > 1, 'Bram walks'); B.E(`window.__s=Net.on.s;Net.on.s=()=>{};waiting=1;0`); run(1.4); { const a = st(A, 'Bram'); run(4); const b = st(A, 'Bram'); ok(far(a, b) < .1, 'his page waits for the host: nobody walks on for him', [a, b]) } B.E(`Net.on.s=__s;waiting=0;0`); hold(B, {}); run(.5);

  /* 5. a second page of the same player takes over: what the first one held is let go of */
  log('--- net 5: a second page of the same player');
  hold(B, {f: 1}); run(1); B.asleep = 1;
  { C.E(`LB.code='PUBX';LB.joining='PUBX';Net.room='PUBX';LB.host=false;LB.solo=false;LB.in=0;Net.send('join',{pid:'dBram',name:'Bram',ap:ME.ap,role:'h',dn:typeof DENS_V=='undefined'?0:DENS_V,code:'PUBX'});0`); deliver(); run(.3); const a = st(A, 'Bram'); let w = 0; for (let i = 0; i < 10; i++) { run(.2); w = Math.max(w, st(A, 'Bram').v) } ok(a.own == 'p3' && w < .1, 'he stands until the new page moves him', {a, w}) }
  B.asleep = 0; run(.5); ok(B.E(`G.phase=='menu'`), 'the first page has stepped out'); 

  /* 6. a dropped connection that is back at once: the stance is the player's own, not what the night made of it */
  log('--- net 6: back after a dropped connection');
  open(); join(B); run(1); A.E(`${ent('Bram')}.crouch=true;0`); A.E(`{const e=${ent('Bram')};const f=fullState();for(const o of f.E)if(o.i==e.id){o.c=1}Net.send('resume',{to:'p2',setup:G.setup,full:f,eid:e.id,back:1})}0`);
  B.E(`{const w=G.phase;window.__r=resumeIn;waiting=1}0`); deliver(); run(1.5); ok(st(A, 'Bram').c == 0 && !B.E('waiting'), 'he does not stay crouched for good because he was seen crouched as he came back', st(A, 'Bram'));
  /* 7. the player who hosts comes in on a second device as well (the same account): two hands, two people */
  log('--- net 7: the host\'s own second device');
  open(); C.E(`LB.code='PUBX';LB.joining='PUBX';Net.room='PUBX';LB.host=false;LB.solo=false;LB.in=0;Net.send('join',{pid:'dAda',name:'Ada',ap:ME.ap,role:'h',dn:typeof DENS_V=='undefined'?0:DENS_V,code:'PUBX'});0`); deliver(); run(1);
  { const a = A.E('G.me.id'), c = C.E('G.me?G.me.id:0'), p0 = A.J('v2(G.me.pos)'); hold(C, {f: 1, run: 1}); run(1); const p1 = A.J('v2(G.me.pos)'), e = A.J(`(e=>e&&+hypot(e.vel[0],e.vel[2]).toFixed(1))(G.ents.find(e=>e.id==${c}))`); hold(C, {}); ok(c && a != c && Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) < .1 && e > 1, 'each device has a person of its own, and moves only that one', {a, c, e}) }
  migrate(C, A); byeOf(leaves(A), 1); run(.5); ok(C.E(`G.pids[myPid()]==G.me.id||Object.values(G.pids).includes(G.me.id)`) && C.E('!!G.me&&alive(G.me)'), 'and it plays on when the first one goes');
  log('--- net 8: out of the public game and in again');
  open(); B.asleep = C.asleep = 1; A.E(`Net.kind='online';leaveGame();openPlay();$('cPub').onclick();$('pRole').querySelector('[data-v=h]').click();Net.on.pub({t:'pub',from:'server',to:Net.id,code:'WXYZ'});0`);
  ok(A.E('LB.joining') == 'WXYZ', 'who left goes in again (the game that was left is not still theirs)', A.J('[LB.code,LB.joining]')); A.E(`joinStop();Net.kind='tabs';0`);
  for (const q of P) if (q.g.errs.length) ok(false, q.n + ': no errors', [...new Set(q.g.errs)].slice(0, 4));
}

/* ================================================= live ================================================= */
async function live() {
  const {chromium} = createRequire(import.meta.url)('playwright');
  const root = resolve(new URL('..', import.meta.url).pathname), port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`, SLOW = 240000;
  const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, GW_HOST_SILENT: '60000', DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-mi-'))}, stdio: ['ignore', 'pipe', 'pipe']});
  let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
  for (let i = 0; i < 150 && !slog.includes('server on'); i++) await sleep(100);
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--autoplay-policy=no-user-gesture-required']}), errs = [], P = [];
  const DRIVE = `(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);padPoll(.05);logic(.05);__look()}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(60,2*(performance.now()-t)))})()`;
  /* on the host's page, every frame: what moves each person that is somebody's own. An input that walks or crouches, or an
     AI's brain in them, is written down (H: those whose hands really are on something now) */
  const LOOK = `window.__bad=[];window.__hands=[];window.__look=()=>{if(!G.host||G.phase!='play'||!G.setup||G.winner)return;for(const m of monsters()){m.ai=null;if(alive(m)&&dist2(m.pos,[190,0,190])>9){m.pos=[190,terrainH(190,190),190];m.vel=[0,0,0]}}for(const e of G.ents){if(!e.own||!alive(e))continue;e.life=max(e.life,60);const I=G.inp[e.id]||{},w=hypot(I.mx||0,I.mz||0)>.1,why=e.ai?'an AI plays them':__hands.includes(e.name)?'':w?'walks':I.stance>0||I.crouch?'crouches':'';if(why&&__bad.length<40)__bad.push([e.name,why,round(G.t)])}}`;
  const player = async (name, opt) => {
    const ctx = await b.newContext(opt), p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
    p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|AudioContext/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
    await p.addInitScript(n => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)); localStorage.setItem('gw_warnOK', 'true') } catch (e) {} }, name);
    await p.goto(url, {timeout: SLOW}); await p.waitForFunction(() => window.__E, null, {timeout: SLOW}); await p.evaluate(() => window.__ready);
    const E = s => p.evaluate(s => window.__E(s), s); if (await p.isVisible('#wY')) await E(`$('wY').click()`);
    await E(`S.tut=1;PB.used=performance.now()+1e9;${LOOK};0`); await E(DRIVE);
    const until = async (x, what, ms = SLOW) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await E(x)) return true } catch (e) {} await sleep(200) } ok(false, name + ': ' + what + ' (timed out)', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,j:LB.joining,w:waiting,jn:$('jn').textContent})`)); return false };
    const Q = {name, p, E, until, on: 1, J: async s => JSON.parse(await E(`JSON.stringify(${s})??'null'`))}; P.push(Q);
    await until(`Net.kind=='online'&&ACCT.ready`, 'online'); return Q;
  };
  const DESK = {viewport: {width: 900, height: 500}}, PHONE = {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
  const jumpIn = async Q => { await Q.until(`Net.kind=='online'`, 'online'); await Q.E(`$('bPlay').click();$('cPub').click();$('pRole').querySelector('[data-v=h]').click()`) }, inNight = Q => Q.until(`G.phase=='play'&&!!G.me&&!waiting`, 'in the public game');
  /* everybody's page agrees whose person is whose, and no two people are one */
  const agree = async when => {
    const all = P.filter(q => q.on); let r;
    for (let i = 0; i < 40; i++) { r = await Promise.all(all.map(async q => [q.name, await q.E('G.me&&G.me.id'), await q.J(`G.ents.filter(e=>e.own&&!e.left||e===G.me).map(e=>[e.id,e.name]).sort((a,b)=>a[0]-b[0])`)])); if (r.every(x => JSON.stringify(x[2]) == JSON.stringify(r[0][2])) && new Set(r.map(x => x[1])).size == all.length && r.every(x => r[0][2].some(y => y[0] == x[1] && y[1] == x[0]))) return ok(true, when + ': every page knows the same people, each their own'); await sleep(500) }
    ok(false, when + ': every page knows the same people, each their own', r);
  };
  /* nobody touches anything for a while: nobody's person is made to walk or crouch */
  const quiet = async (when, s = 6) => {
    const all = P.filter(q => q.on); let H = null; for (const q of all) if (await q.E('LB.host')) H = q; if (!H) return ok(false, when + ': somebody hosts');
    await sleep(1200); const t0 = await H.E(`__bad.length=0;__hands=[];G.t`); for (let i = 0; i < 200 && await H.E('G.t') - t0 < s; i++) await sleep(300);
    const bad = await H.J('__bad'); ok(!bad.length, when + ': nobody walks or crouches who touches nothing', bad.slice(0, 6));
    for (const q of all) { const m = await q.J(`({c:G.me.prone?2:G.me.crouch?1:0,s:G.me.state})`); if (m.s == 'ok') ok(!m.c, '  ' + q.name + ' stands, on their own page too', m) }
  };
  try {
    const D = await player('Dov', DESK), E = await player('Eve', PHONE), LV = arg('live', '1,2,3,4').split(','), H = LV.includes('1') ? await player('Hal', DESK) : null;   // (a piece by itself makes do with two pages)
    log('--- live 1: two come into the public game together'); await jumpIn(D); await inNight(D); await sleep(1500);
    await Promise.all([E, H].filter(q => q).map(jumpIn)); await inNight(E); if (H) await inNight(H); await agree('two at once'); await quiet('two at once');

    const cdp = await E.p.context().newCDPSession(E.p), touch = (type, ...t) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: t.map(([x, y], id) => ({x, y, id}))}), crouch = await E.J(`(r=>[r.left+r.width/2,r.top+r.height/2])(TB.crouch.getBoundingClientRect())`);
    if (LV.includes('2')) {
    log('--- live 2: Eve walks, crouches, and her line drops with the thumb down');
    await D.E(`__hands=['Eve'];0`); await touch('touchStart', [150, 250]); await touch('touchMove', [150, 190]);
    const eid = await E.E('G.me.id'), on = `G.ents.find(e=>e.id==${eid})`; await D.until(`hypot(${on}.vel[0],${on}.vel[2])>1`, 'Eve walks by her stick');
    await touch('touchStart', [150, 190], crouch); await sleep(700); await D.until(`${on}.crouch`, 'and crouches while she holds the button');
    await E.E(`Net.sock.close();0`); await sleep(400); await touch('touchEnd'); await E.until(`Net.kind=='online'&&!waiting&&G.phase=='play'`, 'back by herself'); await D.until(`!${on}.away`, 'Eve is back'); await quiet('back after a dropped line, the thumbs lifted meanwhile');
    }
    if (LV.includes('3')) {
    log('--- live 3: the host leaves, somebody new comes in'); D.on = 0; await D.E(`leaveGame();0`);
    for (let i = 0; i < 300 && !(await E.E('LB.host') || H && await H.E('LB.host')); i++) await sleep(200);
    await quiet('another host'); await D.E(`ME.name='Dov';0`); D.on = 1; await jumpIn(D); await inNight(D); await agree('somebody new'); await quiet('somebody new');
    }
    if (LV.includes('4')) {
    log('--- live 4: the next night begins with a thumb on the stick'); let X = E; for (const q of P) if (await q.E('LB.host')) X = q; const n0 = await X.E('G.setup.mid');
    await X.E(`__hands=['Eve'];0`); await touch('touchStart', [150, 250]); await touch('touchMove', [150, 190]); await E.E(`IN.st=1;0`); await sleep(800);
    await X.E(`endGame('dawn');0`); await sleep(1500); await touch('touchEnd');
    /* (the results of the public game stand for 45 s: shorter here) */
    for (const q of P) await q.until(`G.phase=='res'||(G.phase=='rise'&&(PB.at=performance.now()-4000,1)&&0)||G.setup&&G.setup.mid!='${n0}'`, 'the results'); await X.E(`PB.at=performance.now()+1500;0`); for (const q of P) if (q != X) await q.E(`PB.at=performance.now()+1e6;0`);
    for (const q of P) await q.until(`G.setup&&G.setup.mid!='${n0}'&&G.phase=='play'&&!!G.me`, 'in the next one'); await agree('the next night'); await quiet('the next night');
    }
    ok(!errs.length, 'no page errors', errs.slice(0, 5));
  } catch (e) { ok(false, 'live ran to the end', String(e.stack || e).slice(0, 600)) } finally { await b.close().catch(() => {}); srv.kill() }
}

if (parts.includes('hands')) await hands();
if (parts.includes('net') && typeof net == 'function') await net();
if (parts.includes('live') && typeof live == 'function') await live();
console.log(fails ? fails + ' failed' : 'moves-itself ok'); process.exit(fails ? 1 : 0);
