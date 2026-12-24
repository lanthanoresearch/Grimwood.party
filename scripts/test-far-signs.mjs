// Nothing on the screen points the way (owner messages 224 to 228): no marker, arrow, direction or distance; the world shows it. Flares:
// a tight red column with a glare and now and then a rocket; tasks: blue smoke and a thin beam. Seen from open ground far off,
// hardly among the trunks. The goal's words go away by themselves.
// node scripts/test-far-signs.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const night = mode => { const S = nodeSim({seed: 'SIGN' + mode, land: 1, ai: 0, rand: 3}); S.ev(`G.setup.mode='${mode}';G.setup.goals=3;modeStart(G.setup);0`); return S };
{ const S = night('reach'), J = S.json;
  const r = J(`(()=>{const out={};const see=(d,t)=>{const p=[...curStage().T[0].p],cam=[p[0]+d,p[1]+60,p[2]],parts=[],LC=[];G.t=t;flareSigns(p,d,cam,parts,LC,0);return {n:parts.length,top:Math.max(...parts.map(q=>q.p[1]-p[1])),hot:Math.max(0,...parts.filter(q=>q.t!=3).map(q=>q.p[1]-p[1])),wide:Math.max(...parts.filter(q=>q.t==3).map(q=>q.s)),nan:parts.some(q=>!q.p.every(isFinite)||!q.c.every(isFinite)||!isFinite(q.s)),off:Math.max(...parts.filter(q=>q.t==3).map(q=>hypot(q.p[0]-p[0],q.p[2]-p[2])))}};
   out.near=see(30,20);out.far=see(500,20);out.rocket=[...Array(48)].map((_,i)=>see(500,i+48).hot);return out})()`);
  ok(!r.near.nan && !r.far.nan, 'every puff and light has a place and a colour');
  ok(r.far.top > 60 && r.far.wide < 10 && r.far.off < 110, `flares: a column ${r.far.top.toFixed(0)} m high, its puffs at most ${r.far.wide.toFixed(1)} m wide`);
  ok(r.rocket.filter(v => v > 110).length > 5 && r.rocket.filter(v => v < 40).length > 15 && r.far.n < 70, `now and then a rocket stands high over it (${r.rocket.filter(v => v > 110).length} of 48 s); ${r.far.n} things to draw`) }
{ const S = night('obj'), J = S.json;
  const r = J(`(()=>{const p=[100,20,100],f=(d,w)=>{const parts=[],LC=[];taskSigns(p,d,[100+d,60,100],parts,LC,1,w);return {n:parts.length,smoke:parts.filter(q=>q.t==3).length,beam:parts.filter(q=>q.t==0).length,top:Math.max(...parts.map(q=>q.p[1]-20)),blue:parts.filter(q=>q.t==3&&q.c[2]>q.c[0]*2).length,nan:parts.some(q=>!q.p.every(isFinite)||!q.c.every(isFinite)||!isFinite(q.s))}};return [f(200),f(3),f(200,1),curStage().T.map(x=>x.p.every(isFinite))]})()`);
  ok(!r[0].nan && r[0].blue > 5 && r[0].beam > 8 && r[0].top > 90, `a task: blue smoke (${r[0].smoke} puffs) and a beam ${r[0].top.toFixed(0)} m high`);
  ok(r[1].beam == 0, 'the beam does not stand in your face at the lamp itself');
  const g = J(`(()=>{const S0=curStage();G.phase='play';T0=100;const a=goalShown(S0,'play');T0+=GOAL_S-1;const b=goalShown(S0,'play');T0+=2;if(modeNote.n)modeNote.n=null;const c=goalShown(S0,'play');G.md.d[0]=1;const d=goalShown(S0,'play');return [a,b,c,d]})()`);
  ok(g[0] && g[1] && !g[2] && g[3], 'the goal in words: some seconds when new, then away, back when something of it is done') }
{ const {readFileSync, readdirSync} = await import('node:fs'); const src = readdirSync('src/js').map(f => readFileSync('src/js/' + f, 'utf8')).join('\n');
  ok(!/dirTxt|mobja|class="mar/.test(src), 'no arrow, no direction in words anywhere in the page') }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
