// Aiming always ends when it should, and never by firing or throwing (docs/work/controls.md, owner message 103).
// Every way to aim (a gun held up or tapped up, a throw held or tapped on; keys and mouse, a controller, touch) against
// every way to stop: Run, Stop aiming, tapping again, letting go, being hit down, grabbed, dead, sitting, the thing in
// your hands changing, a menu, the window left, the controller gone, a mouse button let go where the page never saw it.
// The host's simulation and the player's own prediction must agree. In Node, no browser: node scripts/test-aim-stop.mjs
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 7});
let fails = 0, oks = 0;
const check = (c, m) => { if (c) { oks++; console.log('ok   ' + m) } else { fails++; console.log('FAIL ' + m) } };
const J = s => JSON.parse(g.ev(`JSON.stringify(${s})`));
g.ev(`for(const o of G.ents)if(o!==G.me){o.ai=null;o.pos=[o.pos[0]+160,0,o.pos[2]+160];o.pos[1]=terrainH(o.pos[0],o.pos[2])}
globalThis.step=(n=1)=>{for(let i=0;i<n;i++){T0+=1/30;bindTick(1/30);logic(1/30)}};
/* things on the ground near you (someone far off may drop theirs) */globalThis.lying=()=>G.items.filter(i=>i.p&&dist2(i.p,G.me.pos)<30).length;globalThis.P0=[...G.me.pos];globalThis.set=(k,ammo=2)=>{const m=G.me;m.pos=[...P0];m.vel=[0,0,0];letGoAll();BH.clear();IN.e={};INM.rmb=0;setState(m,'ok');m.anim=null;m.cd=0;m.aq=0;m.aimT=0;m.use=null;m.act=null;m.en=100;m.seat=null;m.brb=null;m.wsw=0;m.wnd=[];m.hp=m.maxHp||m.hp;paused=false;S.aimToggle=false;S.runToggle=false;S.sep={};S.x={};m.lt=null;m.tool=k?{id:G.nid++,k,...(GUN[k]?{ammo}:{})}:null;m.ammo={};refreshHold(m);DEV='kb';step(3);globalThis.N0=lying();globalThis.A0=ammo};0`);
/* what is true after a try: aiming or not, fired or not, thrown or not */
const st = () => J(`({aim:aimState(),e:!!G.me.aim,rmb:IN.rmb?1:0,held:G.me.tool?G.me.tool.k:null,ammo:G.me.tool?G.me.tool.ammo:null,items:lying()-N0,thr:IN.e.thr||0,atk:IN.e.atk||0,run:readInput(G.me).run})`);
const clean = (s, k, ammo) => !s.aim && !s.e && s.held === k && (ammo == null || s.ammo === ammo) && s.items === 0 && !s.thr && !s.atk;
const down = {gun: `bindTok('kb','M2',1);`, throw: `bindTok('kb','M2',1);`}, up = `bindTok('kb','M2',0);`;

/* --- keys and mouse, a controller: hold and tap --- */
const stops = {
  'Run': [`bindTok('kb','ShiftLeft',1);step(3);`, `bindTok('kb','ShiftLeft',0);`],
  'Stop aiming (Q)': [`bindTok('kb','KeyQ',1);step(3);`, `bindTok('kb','KeyQ',0);`],
  'the pause screen': [`togglePause(true);step(2);togglePause(false);step(2);`, ''],
  'the window losing focus': [`bindFree();step(3);`, ''],
  'hit down': [`setState(G.me,'down');step(2);`, ''],
  'grabbed': [`G.me.state='held';step(1);globalThis.gr=aimState();G.me.state='ok';step(2);`, ''],
  'the thing in your hands changing': [`globalThis.old=G.me.tool;G.me.tool={id:G.nid++,k:'axe'};refreshHold(G.me);step(3);G.me.tool=old;refreshHold(G.me);step(2);`, ''],
  'sitting down': [`G.me.seat=[...G.me.pos,0];step(1);G.me.seat=null;step(2);`, ''],
  'swimming': [`G.me.wsw=1;bindTick(1/30);G.me.wsw=0;step(2);`, ''],
  'a text field taking the keyboard': [`globalThis.ae=document;document={activeElement:{tagName:'INPUT',type:'text'}};aimGuard();document=ae;step(2);`, ''],
};
for (const tap of [0, 1]) for (const [what, k, ammo] of [['a gun', 'shotgun', 2], ['a throw', 'axe', null]]) for (const dev of ['kb', 'pad']) {
  if (dev == 'pad' && what == 'a throw' && tap) continue;
  const t = dev == 'kb' ? 'M2' : 'b6', n = `${dev == 'kb' ? 'mouse' : 'controller'}, ${tap ? 'tapped' : 'held'} ${what}`;
  const start = `set('${k}',${ammo ?? 0});S.aimToggle=${!!tap};DEV='${dev}';bindTok('${dev}','${t}',1);step(4);${tap ? `bindTok('${dev}','${t}',0);step(3);` : ''}0`;
  g.ev(start); const a = st();
  check(a.aim == (k == 'axe' ? 'throw' : 'gun') && (k == 'axe' || a.e), `${n}: aims (${a.aim})`);
  for (const [s, [f, after]] of Object.entries(stops)) {
    if (dev == 'pad' && !/Run|focus|hit/.test(s)) continue;
    g.ev(start); try { g.ev(f + '0') } catch (e) { check(false, `${n}: ${s}: ${e.message}`); continue }
    const m = st(); if (!tap) g.ev(`bindTok('${dev}','${t}',0);step(3);0`); else g.ev('step(3);0');
    const z = st(); check(clean(m, k, ammo) && clean(z, k, ammo), `${n}: ends with ${s}; nothing fired or thrown, letting go afterwards neither` + (clean(m, k, ammo) && clean(z, k, ammo) ? '' : ' ' + JSON.stringify([m, z])));
    if (s == 'Run') check(m.run == 1, `${n}: and then you run`);
    if (after) g.ev(after + '0');
  }
  /* it can be aimed again with a fresh press */
  g.ev(start); g.ev(`stopAim();step(2);0`); const w = st(); if (!tap) g.ev(`bindTok('${dev}','${t}',0);step(2);0`); g.ev(`IN.e={};bindTok('${dev}','${t}',1);step(4);0`); const z = st();
  check(!w.aim && !!z.aim, `${n}: stays down until a fresh press, then aims again`);
}
/* letting go: a gun comes down, a throw goes; tapping again */
g.ev(`set('shotgun',2);bindTok('kb','M2',1);step(4);bindTok('kb','M2',0);step(4);0`); check(clean(st(), 'shotgun', 2), 'held: letting Aim go lowers a gun');
g.ev(`set('axe',0);bindTok('kb','M2',1);step(4);bindTok('kb','M2',0);step(12);0`); check(st().held == null, 'held: letting Aim go throws what you hold');
g.ev(`set('shotgun',2);S.aimToggle=true;for(let i=0;i<2;i++){bindTok('kb','M2',1);step(2);bindTok('kb','M2',0);step(3)}0`); check(clean(st(), 'shotgun', 2), 'tapped: Aim again lowers a gun');
g.ev(`set('axe',0);S.aimToggle=true;for(let i=0;i<2;i++){bindTok('kb','M2',1);step(2);bindTok('kb','M2',0);step(3)}0`); check(clean(st(), 'axe'), 'tapped: Aim again calls the throw off');
g.ev(`set('axe',0);S.aimToggle=true;bindTok('kb','M2',1);step(2);bindTok('kb','M2',0);step(3);bindTok('kb','M0',1);bindTok('kb','M0',0);step(12);0`); check(st().held == null, 'tapped: Use throws it');
g.ev(`set('shotgun',2);S.aimToggle=true;bindTok('kb','M2',1);bindTok('kb','M2',0);step(3);0`); check(st().aim == 'gun', 'tapped: a tap shorter than a frame still aims');
/* Run held already: aiming wins (you walk), Run pressed again stops it */
g.ev(`set('shotgun',2);bindTok('kb','ShiftLeft',1);step(2);bindTok('kb','M2',1);step(4);0`); { const a = st(); check(a.aim == 'gun' && a.e && !a.run, 'aiming while Run is held: you aim and walk') }
g.ev(`bindTok('kb','ShiftLeft',0);step(1);bindTok('kb','ShiftLeft',1);step(3);0`); { const a = st(); check(!a.aim && a.run == 1, 'Run pressed again: you run') }
g.ev(`bindTok('kb','ShiftLeft',0);0`);
g.ev(`set('shotgun',2);S.runToggle=true;S.aimToggle=true;IN.d.fwd=1;bindTok('kb','M2',1);bindTok('kb','M2',0);step(3);bindTok('kb','ShiftLeft',1);bindTok('kb','ShiftLeft',0);step(3);0`); { const a = st(); check(!a.aim && a.run == 1, 'tap to run and tap to aim: one tap of Run stops the aim and runs') }
/* dying */
g.ev(`set('shotgun',2);bindTok('kb','M2',1);step(4);0`); g.ev(`globalThis.al0=G.me.state;G.me.state='dead';aimGuard();0`); check(!J('!!(IN.rmb||INM.aim||IN.thw)'), 'dying ends it'); g.ev(`G.me.state='ok';0`);
/* a mouse button let go outside the window: the next move of the mouse says so */
g.ev(`set('axe',0);bindTok('kb','M2',1);step(4);for(let i=0;i<2;i++)mouseLost({isTrusted:true,buttons:0,movementX:3,movementY:0});step(6);0`); check(clean(st(), 'axe') && !J('BH.size'), 'a right button let go outside the window: the throw is called off, nothing stays held');
g.ev(`set('axe',0);bindTok('kb','M2',1);step(4);for(let i=0;i<3;i++)mouseLost({isTrusted:true,buttons:2,movementX:3,movementY:0});for(let i=0;i<3;i++)mouseLost({isTrusted:true,buttons:0,movementX:0,movementY:0});step(2);0`); check(st().aim == 'throw', 'with the button really down, moving the mouse changes nothing, nor do the moves the browser makes up');
/* a controller unplugged with its trigger down */
g.ev(`set('axe',0);bindTok('kb','M2',0);globalThis.pg={id:'x',connected:true,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]};globalThis.navigator={getGamepads:()=>pg?[pg]:[]};S.input='pad';DEV='pad';padPoll(1/30);pg.buttons[6].pressed=true;padPoll(1/30);step(3);0`);
if (st().aim == 'throw') { g.ev(`pg=null;padPoll(1/30);step(6);0`); check(clean(st(), 'axe'), 'a controller unplugged while aiming a throw: nothing is thrown') } else console.log('skip the controller unplug here (test-controls.mjs has it)');
g.ev(`S.input='auto';DEV='kb';0`);

/* --- touch (the buttons' own handlers, 86a tbDown / tbUp) --- */
g.ev(`globalThis.B=()=>({classList:{add(){},remove(){},toggle(){}}});TB.act=B();0`);
g.ev(`set('shotgun',2);DEV='touch';globalThis.x=B();tbDown('use',x);step(4);0`); check(st().aim == 'gun', 'touch: holding Use aims the gun');
g.ev(`x._cx=1;tbUp('use',x,0);step(6);0`); check(clean(st(), 'shotgun', 2), 'touch: sliding onto Stop and letting go does not fire');
g.ev(`set('shotgun',2);DEV='touch';x=B();tbDown('use',x);step(4);tbUp('use',x,1);step(6);0`); check(clean(st(), 'shotgun', 2), 'touch: a finger the phone takes away (a call, a gesture) does not fire');
g.ev(`set('shotgun',2);DEV='touch';x=B();tbDown('use',x);step(4);tbUp('use',x,0);step(16);0`); check(st().ammo == 1, 'touch: letting go of Use fires');
g.ev(`set('shotgun',2);DEV='touch';x=B();tbDown('use',x);step(4);globalThis.y=B();tbDown('act',y);tbUp('act',y,0);step(2);tbUp('use',x,0);step(6);0`); check(clean(st(), 'shotgun', 2), 'touch: Stop with another finger; the first finger letting go does not fire, and nothing is dropped');
g.ev(`set('shotgun',2);DEV='touch';x=B();tbDown('use',x);step(4);tbDown('run',B());step(3);0`); { const a = st(); g.ev(`IN.d.run=0;tbUp('use',x,0);step(6);0`); check(!a.aim && a.run == 1 && clean(st(), 'shotgun', 2), 'touch: Run stops the aim and runs') }
g.ev(`set('axe',0);DEV='touch';x=B();tbDown('throw',x);step(4);0`); check(st().aim == 'throw', 'touch: holding Throw aims a throw');
g.ev(`x._cx=1;tbUp('throw',x,0);step(8);0`); check(clean(st(), 'axe'), 'touch: sliding onto Stop calls the throw off');
g.ev(`set('axe',0);DEV='touch';x=B();tbDown('throw',x);step(4);tbUp('throw',x,0);step(12);0`); check(st().held == null, 'touch: letting go of Throw throws');
g.ev(`set('shotgun',2);DEV='touch';x=B();tbDown('aim',x);x._at-=100;tbUp('aim',x,0);step(4);0`); check(st().aim == 'gun', 'touch: a tap on Aim aims');
g.ev(`x=B();tbDown('aim',x);tbUp('aim',x,0);step(4);0`); check(clean(st(), 'shotgun', 2), 'touch: another tap stops');
g.ev(`x=B();tbDown('aim',x);step(4);0`); { const a = st().aim; g.ev(`x._at-=900;tbUp('aim',x,0);step(4);0`); check(a == 'gun' && clean(st(), 'shotgun', 2), 'touch: Aim held aims only while held') }

/* --- the host and the prediction --- */
g.ev(`set('shotgun',2);0`);
const both = J(`(()=>{const o=[];for(const I of [{aim:1,run:0},{aim:1,run:1},{aim:0,run:1},{aim:0,run:0}])o.push([aimHeld(G.me,I),!!I.aim&&!I.run]);return o})()`);
check(both.every(([a, b]) => a === b), 'an input that runs and aims is not aiming, on the host');
g.ev(`globalThis.sim=I0=>{const m=G.me;m.aim=0;for(let i=0;i<6;i++)hunterStep(m,{mx:0,mz:1,fw:1,sd:0,yaw:0,pitch:0,...I0},1/30);return [!!m.aim,hypot(m.vel[0],m.vel[2])]};0`);
const h1 = J(`sim({aim:1,run:1})`), h0 = J(`sim({aim:1,run:0})`);
check(!h1[0] && h0[0], `the host's hunter: run and aim together runs (${h1[1].toFixed(2)} m/s), aim alone aims (${h0[1].toFixed(2)} m/s)`);
/* the prediction has no aim to look at, only how fast it goes */
const pr = J(`(()=>{const o=[];for(const I of [{aim:1,run:1},{aim:1,run:0},{aim:0,run:0}]){const c=Object.assign(Object.create(G.me),{pos:[...G.me.pos],vel:[0,0,0],aim:0,anim:null,aq:0});for(let i=0;i<12;i++)nsHunMove(c,{mx:0,mz:1,fw:1,sd:0,yaw:0,pitch:0,...I},1/30);o.push(hypot(c.vel[0],c.vel[2]))}return o})()`);
check(pr[0] > pr[2] && pr[1] < pr[2], `the player's own prediction says the same: running ${pr[0].toFixed(2)}, aiming ${pr[1].toFixed(2)}, walking ${pr[2].toFixed(2)} m/s`);

/* --- jobs on controls of their own (80b-jobs) --- */
g.ev(`set('shotgun',2);S.sep={fire:1};setBind('kb','oFire',0,'KeyL');bindTok('kb','M0',1);bindTok('kb','M0',0);step(16);0`); check(st().ammo == 2, 'jobs: with Fire on L, Use no longer fires');
g.ev(`bindTok('kb','KeyL',1);bindTok('kb','KeyL',0);step(16);0`); check(st().ammo == 1, 'jobs: L fires');
g.ev(`set('axe',0);S.sep={fire:1};bindTok('kb','M0',1);bindTok('kb','M0',0);step(1);0`); check(J(`!!(G.me.anim&&G.me.anim.n!='shot')`), 'jobs: Use still swings an axe');
g.ev(`set('shotgun',2);S.sep={fire:1};setBind('kb','oFire',0,null);bindTok('kb','M0',1);bindTok('kb','M0',0);step(16);0`); check(st().ammo == 1, 'jobs: with nothing set for Fire yet, Use still fires');
g.ev(`set('shotgun',2);S.sep={sight:1};setBind('kb','oSight',0,'KeyL');bindTok('kb','M2',1);step(4);0`); { const a = st().aim; g.ev(`bindTok('kb','M2',0);bindTok('kb','KeyL',1);step(4);0`); check(!a && st().aim == 'gun', 'jobs: aiming a gun on L, Aim no longer does it'); g.ev(`bindTok('kb','KeyL',0);step(3);0`); check(clean(st(), 'shotgun', 2), 'jobs: letting L go lowers it ' + JSON.stringify([st(), J('[G.me.anim&&G.me.anim.n,G.me.aq,G.me.act]')])) }
/* picking up: something on the ground in front, the job on another key */
g.ev(`globalThis.lay=()=>{const m=G.me;const i={id:G.nid++,k:'axe',p:[m.pos[0]+sin(m.look||0)*.6,terrainH(m.pos[0],m.pos[2]),m.pos[2]+cos(m.look||0)*.6],ry:0};G.items.push(i);return globalThis.li=i};set(null);S.sep={take:1};setBind('kb','oTake',0,'KeyL');lay();bindTok('kb','KeyE',1);step(12);bindTok('kb','KeyE',0);step(2);0`);
{ const a = J('G.me.tool?1:0'); g.ev(`bindTok('kb','KeyL',1);step(12);bindTok('kb','KeyL',0);step(20);0`); check(!a && J('G.me.tool?G.me.tool.k:0') == 'axe', `jobs: picking up on L: Pick up leaves the axe (${a}), L takes it (${JSON.stringify(J('[G.me.tool&&G.me.tool.k,G.me.lt&&G.me.lt.k,(interactAs(G.me,4)||{}).s,G.me.state,G.me.act&&G.me.act.k,G.me.use,G.me.dis,G.me.wsw,li.p,G.me.pos,G.me.look,G.items.includes(li)]'))})`) }
check(J(`(()=>{S.sep={};const a=readInput(G.me);S.sep={take:1};IN.d.act=1;IN.jd=new Set(['act']);const b=readInput(G.me);letGoAll();return [a.jm==null,b.jm===(JALL&~JBIT.take)]})()`).every(Boolean), 'jobs: the input only says which jobs when one has moved');
g.ev(`S.sep={};S.kb={};bindSync();0`);
check(J('G.me.pos.every(isFinite)&&isFinite(G.me.yaw)'), 'the player is still in one place at the end');
if (g.errs.length) { console.log('ERRORS\n' + [...new Set(g.errs)].slice(0, 8).join('\n')); fails++ }
console.log(`\naim-stop: ${oks} ok, ${fails} failed`);
process.exit(fails ? 1 : 0);
