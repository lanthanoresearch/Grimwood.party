// The monster never wakes after half the night (docs/work/monster-setup.md, owner message 154), in Node without a
// browser: the waits offered for every length, and that no way into a night gets past it: the setup, a saved setup from
// before, taking a game over, coming back into a night, the public game; and in a real two minute night it is up by half
// time. Usage: node scripts/test-wake-rule.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 3}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
/* a mode with a length: at most half of it, all of them that fit; the owner's own examples */
for (const len of J('LENS')) { const L = J(`wakesIn(${len}*60)`); ok(L.length && L.every(w => w * 2 <= len * 60) && L.length == J('WAKES').filter(w => w * 2 <= len * 60).length, `${len} min: ${L.map(w => w + ' s').join(', ')}`) }
ok(Math.max(...J('wakesIn(120)')) == 60 && Math.max(...J('wakesIn(300)')) <= 150, 'two minutes: up to one; five minutes: not three');
ok(J('wakesIn(0)').length == J('WAKES').length, 'without a length every wait is there');
for (const m of J('MODE_LIST')) for (const len of [2, 5, 20]) for (const w of [0, 30, 60, 120, 180, 9999, 'x']) {
  const r = J(`(()=>{SET.mode='${m}';SET.len=${len};SET.wake=${typeof w == 'string' ? `'${w}'` : w};const s=castNight().setup;return[s.wake,s.len,lobCfg().wake,setWake(SET)]})()`);
  if (!(r[0] === r[2] && r[0] === r[3] && (!r[1] || r[0] * 2 <= r[1]) && J('WAKES').includes(r[0]) && r[0] <= (+w || 0))) ok(false, `${m}, ${len} min, asked for ${w}: ${r}`);
}
ok(true, 'the start of a night and what friends are told hold to it in every mode');
ok(E(`SET.mode='night';SET.len=2;SET.wake=180;const a=setWake(SET);SET.len=20;a==60&&setWake(SET)==180`), 'a shorter night brings the wait down, a longer one brings it back');
/* saved setups, also from before */
ok(E(`LB.host=true;LB.solo=true;presetLoad({n:'old',s:{mode:'hunt',len:5,wake:180}});castNight().setup.wake`) == Math.max(...J('wakesIn(300)')), 'a saved setup with too long a wait starts at the longest allowed');
/* a night made by an older page, a reload in the middle of one: startMatch holds it, whoever made it */
E(`SET.mode='night';SET.len=2;SET.wake=0;hostGame(1);{const s=castNight().setup;s.wake=180;window.__s=JSON.parse(JSON.stringify(s));startMatch(s)}0`); ok(E('G.setup.wake') == 60, 'a night from anywhere else is held to it as it starts');
E(`for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}window.__f=JSON.parse(JSON.stringify(fullState()));startMatch(__s,__f);0`); ok(E('G.setup.wake') == 60 && E('G.phase') == 'play', 'and so is one that is come back into');
/* the public game: always long before its end */
ok(J(`Array.from({length:400},(_,n)=>pubGame(n).wake)`).every(w => w * 2 <= J('PUB_MIN')), 'the public game: never past half of the shortest one');
ok(E(`wakeHold({wake:180,len:0,pub:{end:300}}).wake`) == Math.max(...J('wakesIn(300)')) && E(`wakeHold({wake:180,len:0}).wake`) == 180, 'and it counts to the end it has on the clock');
/* really played: two minutes, asleep at first, up at half time at the latest */
E(`G.phase='menu';SET.mode='night';SET.len=2;SET.wake=180;hostGame(1);startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}G.t=0;0`);
ok(E('monAsleep()'), 'asleep at the start of a two minute night');
E(`for(let i=0;i<620&&!G.winner;i++){T0+=.1;for(const h of hunters())h.life=100;logic(.1)}0`); ok(!E('monAsleep()') && E('G.md.wk') == 1 && E('G.t') < 70, 'awake after ' + E('G.t').toFixed(0) + ' s of 120');
await g.close(); if (g.errs.length) fails++;
console.log(fails ? fails + ' failed' : 'wake rule ok'); process.exit(fails ? 1 : 0);
