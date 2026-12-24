// Which weather a night gets (owner message 161): a chosen one from the first second to the last, a changing one that brings something nine times in ten,
// starts as anything and turns at most once, about half way or three quarters through. Node only. Usage: node scripts/test-weather-plan.mjs
import {nodeWorld} from './lib-node-world.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const W = nodeWorld({seed: 5}), J = s => JSON.parse(W.ev(`JSON.stringify(${s})`));
const night = (seed, len, ch) => J(`(()=>{wxNight('${seed}',${len},${ch});const L=isFinite(${len})?${len}:900,o={r:[9,0],f:[9,0],s:[9,0],r0:wxCh(1,0),f0:wxCh(2,0),r1:wxCh(1,L-1),f1:wxCh(2,L-1),wet0:wxCh(6,0),step:0,seg:WXN.seg.filter(x=>x.a<L).map(x=>x.k),big:[]};
  for(let t=0;t<L;t+=2){for(const [k,c] of [['r',1],['f',2],['s',3]]){const v=wxCh(c,t);o[k][0]=min(o[k][0],v);o[k][1]=max(o[k][1],v)}if(t>2)o.step=max(o.step,abs(wxCh(1,t)-wxCh(1,t-2)))}
  if(!isFinite(${len}))o.wrap=[1,2,3].map(c=>abs(wxCh(c,899)-wxCh(c,901)));return o})()`);
for (const len of [300, 900, 1500]) for (let i = 0; i < 12; i++) {
  const a = night('A' + i, len, 2), b = night('A' + i, len, 3), c = night('A' + i, len, 4), d = night('A' + i, len, 1);
  if (a.r[0] < .3 || a.r0 < .3 || a.r1 < .3 || a.wet0 < .5) ok(false, `rain ${len} ${i}: ${JSON.stringify(a)}`);
  if (b.r[0] < .5 || b.s[0] < .7) ok(false, `storm ${len} ${i}: ${JSON.stringify(b)}`);
  if (c.f[0] < .55 || c.r[1] > .01) ok(false, `fog ${len} ${i}: ${JSON.stringify(c)}`);
  if (d.r[1] > .01 || d.f[1] > .4) ok(false, `clear ${len} ${i}: ${JSON.stringify(d)}`);
}
ok(!fails, 'chosen rain, storm, fog and clear: there from the first second to the last, 36 nights each');
let some = 0, start = {}, stay = 0, turn = 0, n = 300, st = 0;
for (let i = 0; i < n; i++) { const o = night('C' + i, 900, 0), any = o.r[1] > .4 || o.f[1] > .7; some += any; st = Math.max(st, o.step);
  const s = o.r0 > .3 ? 'rain' : o.f0 > .6 ? 'fog' : 'fair', e = o.r1 > .3 ? 'rain' : o.f1 > .6 ? 'fog' : 'fair'; start[s] = (start[s] || 0) + 1; if (any) s == e ? stay++ : turn++ }
console.log('  of', n, 'changing nights:', {some, start, stay, turn});
ok(some / n > .85 && some / n < .95, `nine in ten bring something (${(some / n * 100).toFixed(0)} %)`); ok(start.rain > 50 && start.fog > 30 && start.fair > 80, 'they start as anything'); ok(turn > stay, 'more turn than stay'); ok(st < .3, /* (the eerie calm stops it within 14 s, on purpose) */ `rain never comes or goes at once (${st.toFixed(2)} in 2 s)`);
let w = 0; for (let i = 0; i < 40; i++) w = Math.max(w, ...night('E' + i, 'Infinity', 0).wrap); ok(w < .2, `an endless night goes round without a jump (${w.toFixed(2)})`);
process.exit(fails ? 1 : 0);
