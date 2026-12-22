// The end of a night runs once (logic: G.shown=1, then showEnd -> startRise). An exception there used to leave the
// screen on the faded night for good: the sunrise never started, the results never came (the same way a kept history
// that was not a list did, scripts/test-store-kinds.mjs). Here the account's totals throw (the sunrise must still
// play), then the sunrise itself cannot start (the night must go straight to the results); each error logged once.
// Runs in Node (lib-node-game). Usage: node scripts/test-end-fenced.mjs
import {bootNode} from './lib-node-game.mjs';

const g = await bootNode({role: 'h', seed: 7, quality: 'low', day: false});
const E = g.ev;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
E(`paused=false;G.howNext=0;window.__o={};0`);
const CASES = [
  ['the account\'s totals throw', `__o.a=acctStat;acctStat=()=>{throw Error('BOOM-acct')}`, `acctStat=__o.a`, ['rise', 'res'], 'BOOM-acct'],
  ['the sunrise cannot start', `__o.s=startRise;startRise=()=>{throw Error('BOOM-rise')}`, `startRise=__o.s`, ['res'], 'BOOM-rise'],
];
for (const [name, put, back, want, tag] of CASES) {
  E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.ct=CUTL;T0+=.05;logic(.05);paused=false;G.howNext=0}0`);
  E(`${put};0`);
  E(`endGame('monster');G.endAt=performance.now()-6000;0`);
  let thrown = 0;
  for (let i = 0; i < 10; i++) try { E(`T0+=1/30;tick(1/30);0`) } catch (x) { thrown++ }
  const ph = E(`G.phase=='res'&&!RS.R?'res without results':G.phase`);
  E(`${back};0`);
  const logged = g.errs.filter(e => e.includes(tag));
  ok(thrown == 0, `${name}: nothing escapes the frame`);
  ok(want.includes(ph), `${name}: the night goes on (${ph}, wanted ${want.join(' or ')})`);
  ok(logged.length == 1 && /\n\s+at /.test(logged[0]), `${name}: logged once, with its stack (${logged.length})`);
  /* and the game is playable after it: the next night starts and runs */
  E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.ct=CUTL;paused=false;G.howNext=0}0`);
  const n0 = g.errs.length;
  for (let i = 0; i < 30; i++) E(`T0+=1/30;tick(1/30);0`);
  ok(E(`G.phase`) == 'play' && g.errs.length == n0, `${name}: the next night plays with nothing logged`);
}
console.log(fails ? `FAIL: ${fails}` : 'all ok');
process.exitCode = fails ? 1 : 0;
