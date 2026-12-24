// Rain hides what is far, the same for everyone (owner message 157): what a hunter, the creature and its heat sight make out at each
// distance follows the very number the picture is drawn with (wxRainK, 31b), so nobody is seen through rain that hides them on
// the screen; near by, rain changes little; a light still shows, but less far. Node only. Usage: node scripts/test-rain-sight.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, m, g) => { console.log((c ? '  ok   ' : '  FAIL ') + m + (g !== undefined ? '   (' + g + ')' : '')); if (!c) fails++ };
const S = nodeSim({seed: 'GEAR', land: 1, ai: 0, hunters: 2}), E = S.ev, J = S.json;
/* on open ground under a clear moon, a clear line between them, the target standing, walking slowly */
E(`los=()=>1;senseSky=()=>1;senseCover=()=>0;globalThis.__far=(mon,r,o={})=>{const v=mon?monsters()[0]:hunters()[1],h=G.me;WXN.force={r,w:.4,f:0,s:0,calm:0,wet:1,fl:0,shut:1,hush:0};WXN.nowT=null;WX.force=o.moon??1;
  v.pos=[0,0,0];v.look=v.yaw=0;v.pow=o.heat?1:0;v.nvg=null;h.lt=o.torch?{id:1,k:'torch',lit:1,fuel:99}:null;h.vel=[1,0,0];h.look=h.yaw=o.torch?PI:0;let d=1;for(;d<130;d++){h.pos=[0,0,d];SENSE.L.clear();if(!(senseSee(v,h)>0))break}return d-1};0`);
const W = [0, .3, .6, .8, 1], T = {}, V = J(`${JSON.stringify(W)}.map(r=>{for(let d=1;d<400;d++)if(wxRainOD(d,r)>Math.log(1/.04))return d;return 999})`);
for (const [n, m, o] of [['hunter', 0, {}], ['creature', 1, {}], ['heat', 1, {heat: 1, moon: 0}], ['torch', 0, {torch: 1, moon: 0}]]) { T[n] = W.map(r => J(`__far(${m},${r},${JSON.stringify(o)})`)); console.log('  ' + n.padEnd(9), W.map((r, i) => `rain ${r}: ${T[n][i]} m`).join('   ')) }
console.log('  on the screen things are gone at', V.map(v => v > 200 ? 'no limit' : v.toFixed(0) + ' m').join(', '));
for (const n in T) ok(T[n].every((d, i) => !i || d <= T[n][i - 1]), n + ': the harder it rains, the less far');
for (const n of ['hunter', 'creature', 'heat']) ok(W.every((r, i) => T[n][i] <= V[i]), n + ': never past where the screen shows nothing', T[n].join(' '));
ok(T.hunter[4] < T.hunter[0] * .62 && T.creature[4] < T.creature[0] * .62, 'in a storm people and the creature see clearly less far');
ok(T.hunter[4] >= 8 && T.heat[4] >= 12, 'near by there is still something to see'); ok(T.hunter[1] > T.hunter[0] * .8, 'a drizzle hardly matters');
ok(T.torch[4] < T.torch[0] * .5 && T.torch[4] > T.hunter[4], 'a torch shows less far in it, but further than who has none');
const K = J('[3,6,30].map(d=>Math.exp(-wxRainOD(d,1)))'); ok(K[0] > .85 && K[1] > .65 && K[2] < .08, 'in a storm what is a few steps off is clear, thirty metres off it is gone', K.map(v => v.toFixed(2)).join(' '));
ok(E('wxSee(10)') > .75, 'ten metres off it takes little', E('wxSee(10)'));
/* water in the eyes (31g): only looking up into it with a bare face, once, and never at a bad moment */
E(`WXN.force={r:.9,w:.4,f:0,s:0,calm:0,wet:1,fl:0,shut:1,hush:0};WXN.nowT=null;S.fp=1;S.calm=0;CAMV.hide=G.me;G.me.fpv=1;globalThis.__eyes=(secs,p,mon,hat)=>{const m=G.me,q=monsters()[0];m.ap={...(m.ap||{}),hat,f:0,ol:0};m.nvg=null;m.helm=null;let b=0,l=0;
  for(let i=0;i<secs*20;i++){logic(1/20);G.t=300;WXD.open=1;m.pitch=p;m.state='ok';q.pos=[m.pos[0]+mon,m.pos[1],m.pos[2]];rainFeel(m.pos,1/20);if(RAINB.U[0]>.3)b++;if(RAINB.U[1]>.5)l++}return[b/20,l/20]};0`);
const eyes = (...a) => J(`__eyes(${a})`), none = a => a[0] == 0 && a[1] == 0;
ok(none(eyes(8, 0, 300, 0)), 'looking ahead: no water in the eyes');
let r = eyes(8, 1, 300, 0); ok(r[0] > .5 && r[0] < 3.5 && r[1] > 0 && r[1] < .4, 'looking up into heavy rain: soft for a moment, and a blink', r.join(' s, lids ') + ' s');
ok(none(eyes(20, 1, 300, 0)), 'not again soon'); E('RAINB.next=0;S.calm=1;0'); ok(none(eyes(8, 1, 300, 0)), 'not with Less motion');
E('S.calm=0;RAINB.next=0;0'); ok(none(eyes(8, 1, 300, 4)), 'not under a brim'); E('RAINB.next=0;0'); eyes(3.2, 1, 300, 0); const mid = E('RAINB.wet>0'); E('G.me.fpv=0;0'); eyes(.05, 1, 300, 0); ok(mid && E('RAINB.wet==0&&RAINB.blur==0&&RAINB.lid==0'), 'the outside view ends it at once'); E('G.me.fpv=1;RAINB.next=0;0'); eyes(3.2, 1, 300, 0); eyes(.05, 1, 300, 4); ok(E('RAINB.wet==0&&RAINB.blur==0'), 'so does a hat'); E('RAINB.next=0;0'); ok(none(eyes(8, 1, 12, 0)), 'not with the creature near');
process.exit(fails ? 1 : 0);
