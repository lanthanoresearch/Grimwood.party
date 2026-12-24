// The end of the night: how everyone lies is the same on the host, on another player's page and from the history of
// nights (docs/work/end-of-night.md, Proof). 20 nights with bodies in the open, in buildings, in rivers, torn and
// without limbs, one or two monsters, dead or alive. No browser: the whole game runs in Node (lib-node-game).
// Usage: node scripts/test-end-night.mjs [nights=20]
import {bootNode} from './lib-node-game.mjs';
import {END_SCENE} from './lib-end-night.mjs';
const N = +((process.argv.find(a => a.startsWith('nights=')) || '').slice(7)) || 20;
let bad = 0; const ok = (c, w) => { if (!c) { bad++; console.log('FAIL', w) } };
const H = await bootNode({role: 'h', seed: 5, pre: 'SET.max=9;SET.mon=1'}), C = await bootNode({role: 'h', seed: 99, pre: 'SET.max=9;SET.mon=1'});
for (const g of [H, C]) g.ev(END_SCENE);
let edge = 0, big = 0, tot = 0, river = 0, inside = 0, gibs = 0;
for (let n = 0; n < N; n++) {
  const mon = n % 3 == 2 ? 2 : 1, ppl = [6, 9, 12, 16][n % 4], mdead = n % 2;
  H.ev(`__seed(${100 + n});menuScene();SET.max=${ppl};SET.mon=${mon};hostGame(1);startNight();for(let i=0;i<40&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}paused=false;0`);
  /* the other page: the same night, started the way 'go' starts it, everyone where the host has them */
  const setup = H.ev('JSON.stringify(G.setup)');
  C.ev(`__seed(${900 + n});LB.host=false;LB.hostId='host';startMatch(JSON.parse(${JSON.stringify(setup)}));G.host=false;G.phase='play';paused=false;0`);
  const who = JSON.parse(H.ev(`__end.make({mdead:${mdead}${n % 4 == 1 ? ',over:3' : ''}})`)); river += who.filter(w => w[1] == 'river').length; inside += who.filter(w => /barn|cabin/.test(w[1])).length;
  C.ev(`applyFull(JSON.parse(${JSON.stringify(H.ev('JSON.stringify(fullState())'))}));for(let i=0;i<60;i++){T0+=1/30;for(const e of G.ents)if(!(e.state=='dead'&&e.frozen))e.rig.update(e,1/30,surf);}0`);
  const at = JSON.parse(H.ev(`JSON.stringify(G.ents.filter(e=>alive(e)).map(e=>[e.id,...e.pos]))`));
  const cap = H.ev(`window.__net=[];if(!Net.send0)Net.send0=Net.send;Net.send=(t,d)=>{if(t=='rest')__net.push(JSON.stringify(d))};LB.solo0=LB.solo;LB.host=true;G.setup.solo=false;__end.over(${mdead ? "'people'" : "'dawn'"})`);
  ok(cap == 'rise', 'night ' + n + ': the sunrise plays (' + cap + ')');
  ok(H.ev('__end.rise()') == 'res', 'night ' + n + ': the results open');
  H.ev('for(let i=0;i<20;i++){T0+=1/30;logic(1/30);stageCam(1/30)}G.setup.solo=true;0');
  const sent = JSON.parse(H.ev('JSON.stringify(__net)')); ok(sent.length == 1, 'night ' + n + ': the host says it once (' + sent.length + ')');
  if (!sent.length) continue;
  big = Math.max(big, sent[0].length); tot += sent[0].length / JSON.parse(sent[0]).K.E.length;
  const h = H.ev('__end.lie()');
  /* over the edge of the world (21c): told apart in the results, the mark on the edge, the camera on the land, no body in the air */
  if (n % 4 == 1) {
    edge++; const o = JSON.parse(H.ev(`(()=>{const q=EN.L[3],e=q.e,L=orbLip(e);if(!L)return '{}';const S=orbSubject(e);orbSet(S.a,S.face+PI,S.p,S.d);let c;for(let i=0;i<30;i++)c=orbStep(1/30,S)[0];OC.on=0;return JSON.stringify({w:q.row?q.row.textContent:'',f:fate(q.p,RS.R),gone:keptGone(e),deep:L.a[1]-e.pos[1],at:rimDist(...q.at),cam:rimDist(c[0],c[2]),up:c[1]-terrainH(c[0],c[2])})})()`));
    ok(o.f == 'Fell off the world' && o.gone && o.deep > 100 && Math.abs(o.at) < 7 && o.cam < o.at - 2 && o.up > .15, `night ${n}: gone over the edge, looked at from the edge ${JSON.stringify(o)}`);
  }
  /* the other player's page: its own results, then the host's word */
  const R = H.ev('JSON.stringify(RS.R)');
  C.ev(`G.R=JSON.parse(${JSON.stringify(R)});G.winner=G.R.w;G.shown=1;showEnd();Net.on.rest({from:'host',...JSON.parse(${JSON.stringify(sent[0])})});__end.rise();for(let i=0;i<20;i++){T0+=1/30;logic(1/30);stageCam(1/30)}0`);
  const c = C.ev('__end.lie()');
  /* somebody let in while the others are on the results: from the menu, with nothing of that night (92e endGuest) */
  let gst = null;
  if (n < 3) {
    H.ev(`__net=[];endShare('g1',0)`); const m = JSON.parse(H.ev('JSON.stringify(__net)'))[0]; ok(m, 'night ' + n + ': the host sends the night to somebody let in');
    C.ev(`menuScene();LB.host=false;LB.in=1;LB.code='TEST';Net.on.rest({from:'host',...JSON.parse(${JSON.stringify(m || '{}')})});for(let i=0;i<10;i++){T0+=1/30;logic(1/30);stageCam(1/30)}0`); ok(C.ev('G.phase') == 'res', 'night ' + n + ': they are on the results');
    gst = C.ev('__end.lie()'); C.ev('LB.in=0;LB.code=null;0');
  }
  /* and the history: this night opened from the list afterwards */
  H.ev(`menuScene();const _R=store.get('hist',[])[0];resScene(_R,true);for(let i=0;i<10;i++){T0+=1/30;logic(1/30);stageCam(1/30)}0`);
  const p = H.ev('__end.lie()');
  for (const [w, x] of [['another page', c], ['the history', p], ...(gst ? [['somebody let in', gst]] : [])]) {
    const A = JSON.parse(h), B = JSON.parse(x); ok(A.E.length == B.E.length && A.P.length == B.P.length && A.B.length == B.B.length, `night ${n}, ${w}: as many bodies, parts and pools (${A.E.length}/${B.E.length} ${A.P.length}/${B.P.length} ${A.B.length}/${B.B.length})`);
    let worst = 0, what = '';
    for (const e of A.E) { const f = B.E.find(f => f.i == e.i); if (!f) { ok(0, 'missing ' + e.i); continue } ok(e.s == f.s, `night ${n}, ${w}: ${e.i} is ${e.s}, not ${f.s}`); for (const k of ['p', 'b']) if (e[k]) e[k].forEach((v, i) => { const d = f[k] ? Math.abs(v - f[k][i]) : 1e9; if (d > worst) { worst = d; what = e.i + ' ' + k + i } }) }
    A.P.forEach((g, j) => g.forEach((v, i) => { const d = Math.abs(v - (B.P[j] || [])[i]); if (!(d <= worst)) { worst = isFinite(d) ? d : 1e9; what = 'part ' + j + ' ' + i } }));
    gibs += A.P.length;
    ok(worst <= 2 /* mm, or thousandths of a matrix: rounding */, `night ${n}, ${w}: everyone lies the same (off by ${worst} mm: ${what})`);
  }
  /* nobody alive has moved, nobody dead hangs in the air or under the ground */
  const E = JSON.parse(h).E; for (const [id, x, y, z] of at) { const e = E.find(e => e.i == id); if (e && e.s != 'dead') ok(Math.hypot(e.p[0] / 1e3 - x, e.p[2] / 1e3 - z) < 25, `night ${n}: ${id} is where they were (moved ${Math.hypot(e.p[0] / 1e3 - x, e.p[2] / 1e3 - z).toFixed(1)} m)`) }
}
console.log(`${N} nights, ${river} bodies in rivers, ${inside} in buildings, ${edge} over the edge of the world, ${gibs / 2 | 0} torn-off parts; the record is ${Math.round(tot / N)} bytes a body, ${Math.round(big / 1024)} KB at most`);
/* old nights keep only their map */
const L = JSON.parse(H.ev(`JSON.stringify([store.get('hist',[]).length,store.get('kn',[]).length,store.get('kn',[]).filter(a=>!store.get('kn_'+a,0)).length])`)); ok(L[1] == Math.min(N, 14) && !L[2], 'the latest 14 nights keep their bodies: ' + L);
if (N > 14) { H.ev(`menuScene();resScene(store.get('hist',[])[${Math.min(N, 40) - 1}],true);stageCam(.03);0`); ok(H.ev('G.ents.length') == 0 && H.ev('EN.L.length') > 0, 'an older night still opens, as a map') }
for (const g of [H, C]) for (const e of new Set(g.errs)) ok(0, 'error: ' + e.slice(0, 300));
console.log(bad ? bad + ' failed' : 'end of the night ok'); process.exit(bad ? 1 : 0);
