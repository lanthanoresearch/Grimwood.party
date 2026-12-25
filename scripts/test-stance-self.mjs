// Nobody lies down or crouches by themselves (owner message 279). With Crouch held or tapped, one tap and then a jump, the next
// night, or coming back into it: the stance is what the hand asked for. Usage: node scripts/test-stance-self.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const g = await bootNode({role: 'h', seed: 5}), wait = ms => new Promise(r => setTimeout(r, ms));
const N = ['standing', 'crouched', 'lying'];
const run = async (tog, steps, n = 6) => { g.ev(`S.crouchToggle=${tog};if(typeof ctlSet=='function')ctlSet('crouch','kb',${tog});G.me.ai=null;Object.assign(IN,{st:0,ct:0,d:{},e:{}});Object.assign(INM,{st:0,taps:[],prone:0});0`);
  for (const s of steps) { if (s == 'tap') { g.ev('crDown();0'); await wait(40); g.ev('readInput(G.me);crUp();0') } else if (s == 'jump') g.ev('IN.e.jump=1;0'); else if (s == 'night') { g.ev("startMatch({seed:5,opt:G.opt,solo:1,ents:G.ents.length,me:G.me.id},0);0") } else if (typeof s == 'number') await wait(s); else g.ev(s + ';0'); g.ev('window.__I=readInput(G.me);0') }
  const L = []; for (let i = 0; i < n; i++) { L.push(+g.ev('readInput(G.me).stance')); await wait(60) } return L };
const T = [[false, ['tap', 600, 'jump'], 0, 'held Crouch: a tap, then a jump'], [false, ['tap', 600, 'tap', 600, 'jump'], 0, 'held Crouch: two slow taps, then a jump'], [false, ['tap', 60, 'tap'], 2, 'held Crouch: two quick taps lie down'],
  [false, ['tap', 60, 'tap', 300, 'jump'], 0, 'held Crouch: and Jump gets up again'], [false, ['tap', 60, 'tap', 60, 'tap', 600, 'jump'], 0, 'held Crouch: three taps, then a jump'],
  [false, ['tap', 600, 'stanceSet(0);IN.d={}'], 0, 'held Crouch: a tap, then the next night'], [false, ['tap', 60, 'tap', 300, 'stanceSet(0);IN.d={}'], 0, 'held Crouch: lying at dawn, the next night starts on your feet'],
  [true, ['tap'], 1, 'tapped Crouch: one tap crouches'], [true, ['tap', 60, 'tap'], 2, 'tapped Crouch: two lie down'], [true, ['tap', 'jump'], 0, 'tapped Crouch: Jump stands up']];
for (const [tog, st, want, n] of T) { const L = await run(tog, st); ok(L.every(q => q == want), `${n}: ${N[want]}` + (L.every(q => q == want) ? '' : ' wanted, got ' + L.map(q => N[q]).join(' '))) }
/* nothing else may set the button's counter by itself */
const fs = await import('fs'), D = new URL('../src/js/', import.meta.url), W = []; for (const f of fs.readdirSync(D)) for (const m of fs.readFileSync(new URL(f, D), 'utf8').matchAll(/IN\.st ?= ?(?!=)/g)) W.push(f);
ok(W.includes('47-input-modes.js') && W.every(f => /^(47-input-modes|85-fx-camera-input)/.test(f)), 'the stance is set in one place: ' + W.join(', '));
if (g.errs.length) { bad++; console.log('FAIL ' + String(g.errs[0]).slice(0, 300)) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
