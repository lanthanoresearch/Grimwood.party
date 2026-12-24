// One button of a controller goes standing, crouched, crawling, standing (owner message 284), and a stick that does not come
// back to its middle, or a controller that goes away, never walks or crouches anybody (279). Real buttons of a made-up
// controller through padPoll, on the button as it comes, moved elsewhere and with the other layouts, in third person and in
// own eyes. Usage: node scripts/test-pad-stance.mjs
import {nodeNight} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, n, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x === '' ? '' : '   ' + x)) };
const N = nodeNight({role: 'h', seed: 'PADS'}), E = N.E, J = s => JSON.parse(E(`JSON.stringify(${s})`));
E(`for(const e of G.ents)e.ai=null;for(const m of monsters())m.pos=[G.me.pos[0]+300,0,G.me.pos[2]];globalThis.__now=performance.now();performance.now=()=>__now;window.__b=Array.from({length:17},()=>({pressed:false,value:0}));window.__on=1;window.__gp={buttons:__b,axes:[0,0,0,0],mapping:'standard',connected:true,index:0,id:'x'};Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>__on?[__gp]:[],userAgent:'x'}});paused=false;waiting=false;setDev('pad');0`);
/* frames of the page: the controller is read, and what the night would be told; the clock goes along */
const step = (n = 1) => J(`(()=>{const L=[];for(let i=0;i<${n};i++){__now+=33;padPoll(1/30);L.push(readInput(G.me).stance)}return L})()`);
const btn = (i, d) => E(`__b[${i}].pressed=${!!d};__b[${i}].value=${d ? 1 : 0};0`), W = ['standing', 'crouched', 'crawling'];
ok(J('bindsOf("pad","crouch")').join() == 'b1,' && J('ACTS.filter(A=>!A.job&&A.id!="crouch"&&bindsOf("pad",A.id).includes("b1")).map(A=>A.id)').length == 0, 'as it comes it is B, and nothing else is on it');
ok(E('ACT.crouch.n') == 'Crouch, crawl, stand', 'the list calls it what it does', E('ACT.crouch.n'));
for (const [how, js, i] of [['as it comes', '0', 1], ['moved to another button', `setBind('pad','crouch',0,'b5');setBind('pad','bind',0,'b1');0`, 5], ['a second button', `bindReset('pad');setBind('pad','crouch',1,'b16');0`, 16], ['Bumpers', `bindReset('pad');S.ply='bump';0`, 1], ['Tap to crouch once set to off', `S.ply='std';S.dv={...S.dv,pad:{crouch:false}};0`, 1]]) for (const fp of [false, true]) {
  E(js); E(`S.fp=${fp};stanceSet(0);0`); btn(i, 0); step(3); const r = [];
  /* quick, slow and very long presses: the step comes with the press, and stays through holding and letting go */
  for (const [k, hold] of [[1, 2], [2, 40], [0, 9], [1, 60], [2, 1], [0, 90]]) { btn(i, 1); const a = step(1)[0], b = step(hold); btn(i, 0); const c = step(12); if (a != k || [...b, ...c].some(q => q != k)) r.push(`${W[k]} wanted: ${W[a]}, held ${[...new Set(b)].map(q => W[q])}, let go ${[...new Set(c)].map(q => W[q])}`) }
  ok(!r.length, `${how}, ${fp ? 'own eyes' : 'third person'}: crouched, crawling, standing, one step a press`, r.join('; '));
}
E(`S.dv={};S.fp=false;bindReset('pad');0`);
for (const k of [1, 2]) { E(`stanceSet(${k});0`); step(2); btn(0, 1); step(1); btn(0, 0); const s = step(4); ok(s.every(q => !q), `Jump while ${W[k]} stands you up`); ok(E('!IN.e.jump'), 'and does no more than that') }
/* it is really done in the night */
E(`stanceSet(0);G.me.state='ok';0`); const live = () => E(`for(let i=0;i<30;i++){__now+=33;T0+=1/30;padPoll(1/30);logic(1/30)}[G.me.crouch?1:0,G.me.prone?1:0].join()`), hit = () => { btn(1, 1); const a = live(); btn(1, 0); live(); return a };
const seen = [hit(), hit(), hit()]; ok(seen[0].startsWith('1') && seen[1].endsWith('1') && seen[2] == '0,0', 'and the person in the night does it', seen.join(' | '));
/* from a controller to the keys and back: as low as you were */
E(`stanceSet(0);0`); btn(1, 1); step(1); btn(1, 0); step(1); E(`setDev('kb');0`); ok(step(5).every(q => q == 1), 'a hand on the mouse changes nothing'); E(`setDev('pad');0`); btn(1, 1); ok(step(1)[0] == 2, 'and the next press goes on from there'); btn(1, 0); step(1);
E(`stanceSet(0);setDev('kb');crDown();__now+=80;crUp();0`); step(1); E(`setDev('pad');0`); ok(step(40).every(q => !q), 'a tap of the key before does not lay you down later'); btn(1, 1); ok(step(1)[0] == 1, 'nor count as a step'); btn(1, 0); E('stanceSet(0);0'); step(1);
/* a throw held back is called off with the right stick pressed in, not with the crouch button */
E(`{const e=G.me;e.tool={id:G.nid++,k:'stick'};e.lt=null;e.fh=null;e.anim=null;e.act=null;refreshHold(e)}0`); btn(6, 1); step(8); const th = E('!!IN.thw'); btn(11, 1); step(2); btn(11, 0); const off = E('!IN.thw'); btn(6, 0); step(3); ok(th && off && E('!IN.e.thr&&!IN.st'), 'a throw is called off with the right stick pressed in');

/* ---------- sticks ---------- */
const ax = a => E(`__gp.axes=${JSON.stringify(a)};0`), fresh = () => E(`PREST[0]=PREST[1]=null;IN.yaw=0;IN.pitch=0;0`), walk = () => E(`(()=>{const I=readInput(G.me);return Math.hypot(I.fw,I.sd)})()`);
ax([0, 0, 0, 0]); fresh(); step(3); ax([.1, -.09, .08, .1]); step(5); ok(walk() == 0 && E('IN.yaw') == 0, 'a stick a little off its middle does nothing');
ax([.27, -.1, .24, .12]); fresh(); step(60); ok(walk() == 0 && E('IN.yaw') == 0, 'one that rests well off its middle does nothing either');
ax([.27, -1, 0, 0]); step(2); ok(walk() > .6, 'and still walks when it is pushed', walk().toFixed(2)); ax([.27, -.1, 0, 0]); step(2); ok(walk() == 0, 'and stops when it is let go');
ax([0, 0, 0, 0]); fresh(); step(3); ax([0, -1, 0, 0]); step(30); ax([.03, -.28, 0, 0]); step(20); const w0 = walk(); step(100); ok(w0 > 0 && walk() == 0, 'one that hangs after a push is still after three seconds', w0.toFixed(2));
ax([0, 0, 0, 0]); step(3); ax([0, -.3, 0, 0]); step(2); ok(walk() > 0, 'back in its middle, that middle counts again');
/* a thumb that walks slowly: it trembles a little, and goes on walking */
ax([0, 0, 0, 0]); step(2); let stop = 0; for (let i = 0; i < 200; i++) { ax([.02 * (i % 3 - 1), -.3 + .02 * (i % 2), 0, 0]); step(1); if (i > 2 && !(walk() > 0)) stop++ } ok(!stop, 'a thumb that walks slowly for six seconds is not taken for that');
/* the controller goes away in the middle of it */
ax([0, -1, 0, 0]); btn(1, 1); btn(10, 1); btn(7, 1); step(3); ok(walk() > .9 && E('!!IN.d.run'), 'walking and running'); const st = E('IN.st'); E('__on=0;0'); const s2 = step(5); ok(walk() == 0 && E('!IN.d.run&&!IN.uk&&!BH.size'), 'the controller goes away: nothing goes on by itself'); ok(s2.every(q => q == st), 'and you stay as low as you were');
for (const i of [1, 10, 7]) btn(i, 0); ax([0, 0, 0, 0]); E('__on=1;0'); step(5); ok(walk() == 0 && E('IN.st') == st && E('!IN.d.run'), 'back again: nothing happens until you touch it');
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
