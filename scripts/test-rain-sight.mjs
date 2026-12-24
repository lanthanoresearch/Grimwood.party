// Rain hides what is far, the same for everyone (owner message 157): what a hunter, the creature and its heat sight make out at each
// distance follows the very number the picture is drawn with (wxRainK, 31b), so nobody is seen through rain that hides them on
// the screen; near by, rain changes little; a light still shows, but less far. Node only. Usage: node scripts/test-rain-sight.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, m, g) => { console.log((c ? '  ok   ' : '  FAIL ') + m + (g !== undefined ? '   (' + g + ')' : '')); if (!c) fails++ };
const S = nodeSim({seed: 'GEAR', land: 1, ai: 0, hunters: 2}), E = S.ev, J = S.json;
/* on open ground under a clear moon, a clear line between them, the target standing, walking slowly */
E(`los=()=>1;senseSky=()=>1;senseCover=()=>0;globalThis.__far=(mon,r,o={})=>{const v=mon?monsters()[0]:hunters()[1],h=G.me;WXN.force={r,w:.4,f:0,s:0,calm:0,wet:1,fl:0,shut:1,hush:0};WXN.nowT=null;WX.force=o.moon??1;
  v.pos=[0,0,0];v.look=v.yaw=0;v.pow=o.heat?1:0;v.nvg=null;h.lt=o.torch?{id:1,k:'torch',lit:1,fuel:99}:null;h.vel=[1,0,0];h.look=h.yaw=o.torch?PI:0;let d=1;for(;d<130;d++){h.pos=[0,0,d];SENSE.L.clear();if(!(senseSee(v,h)>0))break}return d-1};0`);
const W = [0, .3, .6, .8, 1], T = {}, V = J(`${JSON.stringify(W)}.map(r=>wxRainK(r)?Math.log(1/.04)/wxRainK(r):999)`);
for (const [n, m, o] of [['hunter', 0, {}], ['creature', 1, {}], ['heat', 1, {heat: 1, moon: 0}], ['torch', 0, {torch: 1, moon: 0}]]) { T[n] = W.map(r => J(`__far(${m},${r},${JSON.stringify(o)})`)); console.log('  ' + n.padEnd(9), W.map((r, i) => `rain ${r}: ${T[n][i]} m`).join('   ')) }
console.log('  on the screen things are gone at', V.map(v => v > 200 ? 'no limit' : v.toFixed(0) + ' m').join(', '));
for (const n in T) ok(T[n].every((d, i) => !i || d <= T[n][i - 1]), n + ': the harder it rains, the less far');
for (const n of ['hunter', 'creature', 'heat']) ok(W.every((r, i) => T[n][i] <= V[i]), n + ': never past where the screen shows nothing', T[n].join(' '));
ok(T.hunter[4] < T.hunter[0] * .62 && T.creature[4] < T.creature[0] * .62, 'in a storm people and the creature see clearly less far');
ok(T.hunter[4] >= 8 && T.heat[4] >= 12, 'near by there is still something to see'); ok(T.hunter[1] > T.hunter[0] * .8, 'a drizzle hardly matters');
ok(T.torch[4] < T.torch[0] * .5 && T.torch[4] > T.hunter[4], 'a torch shows less far in it, but further than who has none');
ok(E('wxSee(10)') > .75, 'ten metres off it takes little', E('wxSee(10)'));
process.exit(fails ? 1 : 0);
