// A kept value of the wrong kind must never stop the game. The end of a night adds it to the kept list of nights
// (startRise: store.get('hist', []).unshift(...)); a 'gw_hist' that was not a list ('null', a number, a record: an
// older or damaged entry) threw there, once, and the night never went on to the sunrise and the results: the screen
// stayed dark on the faded night for good. Found by scripts/soak-errors.mjs. Here each damaged value is kept, a night
// is ended, and the test checks it goes on to the sunrise, nothing is logged, and the history is a list again; also
// every other list or record the game keeps, damaged, then read where the game reads it.
// Runs in Node (lib-node-game). Usage: node scripts/test-store-kinds.mjs
import {bootNode} from './lib-node-game.mjs';

const g = await bootNode({role: 'h', seed: 5, quality: 'low', day: false});
const E = g.ev;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
E(`paused=false;G.howNext=0;0`);
const BAD = ['null', '5', '"x"', '{"a":1}', 'true'];
for (const bad of BAD) {
  /* a fresh night each time, ended by the monster */
  E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.ct=CUTL;T0+=.05;logic(.05);paused=false;G.howNext=0}0`);
  E(`localStorage.setItem('gw_hist',${JSON.stringify(bad)});0`);
  const n0 = g.errs.length;
  E(`endGame('monster');G.endAt=performance.now()-6000;0`);
  for (let i = 0; i < 10; i++) E(`T0+=1/30;tick(1/30);0`);
  const r = JSON.parse(E(`JSON.stringify({ph:G.phase,h:JSON.parse(localStorage.getItem('gw_hist'))})`));
  ok(r.ph == 'rise', `kept history ${bad}: the night goes on to the sunrise (${r.ph})`);
  ok(Array.isArray(r.h) && r.h.length == 1, `kept history ${bad}: the history is a list again, with this night`);
  ok(g.errs.length == n0, `kept history ${bad}: nothing thrown` + (g.errs.length > n0 ? ': ' + g.errs.slice(n0).join(' | ').slice(0, 300) : ''));
}
/* every list or record kept, damaged, read as the game reads it */
for (const [k, d] of [['hist', '[]'], ['statq', '[]'], ['recent', '[]'], ['accs', '[]'], ['set', '{}'], ['lobby', '{}'], ['hostkey', '{}']])
  for (const bad of BAD) {
    E(`localStorage.setItem('gw_${k}',${JSON.stringify(bad)});0`);
    const v = E(`JSON.stringify(store.get('${k}',${d}))`);
    ok(v == d || (d == '{}' && bad == '{"a":1}' && v == bad), `store.get('${k}') of ${bad} gives ${v}`);
  }
/* good values are kept as they are */
E(`localStorage.setItem('gw_hist','[{"w":"dawn"}]');localStorage.setItem('gw_auto','1');localStorage.setItem('gw_q','"high"');0`);
ok(E(`JSON.stringify(store.get('hist',[]))`) == '[{"w":"dawn"}]', 'a good list is kept');
ok(E(`store.get('auto',0)`) === 1 && E(`store.get('q','low')`) == 'high' && E(`store.get('none',7)`) === 7, 'numbers and words are kept, a missing value gives the default');
E(`localStorage.removeItem('gw_hist');0`);
console.log(fails ? `FAIL: ${fails}` : 'all ok');
process.exitCode = fails ? 1 : 0;
