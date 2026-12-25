// In the films (the sunset before the night, the sunrise after it) and in the results nobody walks on the spot (owner message
// 275): their feet stay where they are while the body is not moved. Usage: node scripts/test-cut-still.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const g = await bootNode({role: 'h', seed: 5});
g.ev(`window.__walk=(n,cam)=>{const at=()=>G.ents.map(e=>({f:[...(e.rig.w.anL||[0,0,0])],p:[...e.pos]}));let a=at();const F=G.ents.map(()=>0);
 for(let i=0;i<n;i++){T0+=1/30;cam(1/30);logic(1/30);const b=at();b.forEach((q,j)=>{F[j]+=max(0,dist(q.f,a[j].f)-dist(q.p,a[j].p)*2.5)});a=b}return max(...F.map((v,j)=>G.ents[j].state=='dead'?0:v))};0`);
const f = v => (v * 100).toFixed(0) + ' cm';
let v = +g.ev(`(()=>{G.phase='cut';G.ct=.2;for(const e of G.ents){e.vel=[.3,0,.2]}__walk(20,cutCam);return __walk(40,cutCam)})()`); ok(v < .12, 'the sunset: feet at rest (' + f(v) + ' in 1.3 s)');
for (const [w, n] of [['dawn', 'the sunrise with survivors'], ['monster', 'the sunrise of the monster']]) {
  v = +g.ev(`(()=>{G.phase='play';let k=0;for(const e of G.ents){const a=k++*1.3;e.ai=null;e.state='ok';if(!e.mon&&'${w}'=='monster'&&k>1){e.kst=1}e.vel=[sin(a)*5,0,cos(a)*5]}G.R=null;G.winner='${w}';startRise();__walk(45,riseCam);const mon=RISE.mon;if(mon){RISE.mon=mon;const f=RISE.t;RISE.t=0}return __walk(40,riseCam)})()`);
  ok(v < .25, n + ': feet at rest (' + f(v) + ' in 1.3 s)'); g.ev('for(const e of G.ents)e.kst=0;0');
}
v = +g.ev(`(()=>{for(const e of G.ents)e.vel=[3,0,1];resScene(G.R,false);__walk(20,keptLive);return __walk(40,keptLive)})()`); ok(v < .15, 'the results: feet at rest (' + f(v) + ' in 1.3 s)');
if (g.errs.length) { bad++; console.log('FAIL ' + String(g.errs[0]).slice(0, 300)) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
