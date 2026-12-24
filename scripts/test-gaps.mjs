// What looks open is open (owner, message 139: "gaps in a building or something that you should be able to walk through, but
// it doesn't let you"). Node only.
//   drawn   the walls of the barn and the cabin as they are drawn, measured at three heights: every opening wider than 60 cm lets a
//           person through, and no person gets through where boards are drawn
//   walk    a person really walks through each opening both ways, straight and at a slant, short and tall; the creature gets through
//           the barn's big ones, and not through a hole made for people
//   props   under and between everything that stands open (hunting stand, water tower, broken fence) people walk through too
// Usage: node scripts/test-gaps.mjs
import {nodeWorld} from './lib-node-world.mjs';
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const W = nodeWorld(); W.gen('GAP1', 1);
const openings = {barn: [], cabin: []}, CM = .01;
for (const [t, w, l] of [['barn', 4.6, 6.6], ['cabin', 2.7, 3.3]]) {
  const [v, ix, st] = JSON.parse(W.ev(`(()=>{const m=${t}Mesh();return JSON.stringify([Array.from(m.v),Array.from(m.i),m.v.length/m.n])})()`));
  for (const [side, ax, at, len] of [['left', 0, -w, l], ['right', 0, w, l], ['back', 2, -l, w], ['front', 2, l, w]]) {
    const c = new Uint8Array(1 + Math.round(2 * len / CM));
    for (const y of [.55, 1, 1.35]) for (let i = 0; i < ix.length; i += 3) {
      const P = [0, 1, 2].map(q => { const o = ix[i + q] * st; return [v[o], v[o + 1], v[o + 2]] }), ys = P.map(q => q[1]), b = P.map(q => q[2 - ax]);
      if (P.some(q => Math.abs(q[ax] - at) > .2) || Math.min(...ys) > y || Math.max(...ys) < y) continue;
      for (let q = Math.max(0, Math.round((Math.min(...b) + len) / CM)); q <= Math.min(c.length - 1, Math.round((Math.max(...b) + len) / CM)); q++) c[q] = 1;
    }
    for (let i = 0, s = -1; i <= c.length; i++) if (i < c.length && !c[i]) { if (s < 0) s = i } else if (s >= 0) { if ((i - s) * CM > .6) openings[t].push({side, ax, at, a: s * CM - len, b: i * CM - len}); s = -1 }
  }
}
ok(openings.barn.length == 4 && openings.cabin.length == 1, `openings drawn: barn ${openings.barn.map(o => `${o.side} ${(o.b - o.a).toFixed(2)} m`).join(', ')}; cabin ${openings.cabin.map(o => `${o.side} ${(o.b - o.a).toFixed(2)} m`).join(', ')}`);

for (const t of ['barn', 'cabin']) {
  let S = null, E = null;
  for (const seed of ['GAP1', 'GAP2', 'GAP3', 'GAP4', 'GAP5', 'GAP6']) { S = nodeSim({seed, land: 1, ai: 0, hunters: 1, rand: 4}); E = S.ev; if (E(`window.RR=REGL.find(r=>r.S&&r.t=='${t}')||null;!!RR`)) break; S = null }
  if (!S) { ok(false, `no ${t} in six woods`); continue }
  /* walk from a to b (building frame) as a person or the creature, trees and brush out of the way: did it get there? */
  E(`window.toP=(p,s)=>[p[0],p[1]+s];treesNear=()=>{};sapsNear=()=>{};window.__walk=(e,a,b)=>{const A=toW(RR,...a),B=toW(RR,...b);e.pos=[A[0],surf(A[0],A[1],RR.h+.4),A[1]];e.vel=[0,0,0];e.ground=true;e.state='ok';e.en=100;const k=e.mon?.8:.3;
    for(let i=0;i<30*9;i++){const dx=B[0]-e.pos[0],dz=B[1]-e.pos[2],d=hypot(dx,dz);if(d<.45)return 1;e.yaw=e.look=atan2(dx,dz);__me(e,dx/d,dz/d)}return 0};
    window.__v=0;window.__me=(e,x,z)=>{e.pos[1]=surf(e.pos[0],e.pos[2],e.pos[1]+.4);moveBody(e,x,z,__v||(e.mon?3:1.6),20,1/30)};0`);
  const mon = `G.ents.find(e=>e.mon)`;
  for (const o of openings[t]) {
    const m = (o.a + o.b) / 2, wd = o.b - o.a, sg = Math.sign(o.at), P = (d, s) => o.ax ? [s, o.at + sg * d] : [o.at + sg * d, s];
    let n = 0, got = 0, no = [];
    for (const h of [.86, 1, 1.14]) for (const [s0, s1] of [[0, 0], [.7, -.5], [-.7, .5]]) for (const way of [1, -1]) {
      /* (behind the one in the barn's left wall lies hay, 1.5 m in: solid since message 194) */ const D = d => d < 0 && t == 'barn' && o.side == 'left' ? -1.1 : d, a = P(D(1.7 * way), m + s0), b = P(D(-1.7 * way), m + s1); n++; if (E(`(()=>{const e=G.me,k=e.ht;const r=__walk(e,${JSON.stringify(a)},${JSON.stringify(b)});return r})()`)) got++; else no.push(`${h} ${s0} ${way}`);
    }
    ok(got == n, `${t} ${o.side}, ${wd.toFixed(2)} m wide: a person gets through ${got} of ${n}${no.length ? ' (not: ' + no.join('; ') + ')' : ''}`);
    if (t == 'barn') { const r = E(`__walk(${mon},${JSON.stringify(P(2.4, m))},${JSON.stringify(P(-2.4, m))})`), want = wd > 1.37; ok(!!r == want, `  the creature ${want ? 'gets through it' : 'does not'}`);
      if (!want) ok(!E(`(()=>{__v=8;const r=[-.4,0,.3].some(s=>__walk(${mon},toP(${JSON.stringify(P(2.4, m))},s),toP(${JSON.stringify(P(-2.4, m))},-s)));__v=0;return r})()`), '  nor at a run') }
  }
  /* and nobody through the boards: at every 20 cm of every wall that has none of these openings */
  let through = 0, tried = 0; const B = t == 'barn' ? [4.6, 6.6] : [2.7, 3.3];
  for (const [ax, at, len] of [[0, -B[0], B[1]], [0, B[0], B[1]], [2, -B[1], B[0]], [2, B[1], B[0]]]) for (let s = -len + .3; s < len - .3; s += .2) {
    if (openings[t].some(o => o.ax == ax && o.at == at && s > o.a - .5 && s < o.b + .5)) continue;
    tried++; const sg = Math.sign(at), P = d => ax ? [s, at + sg * d] : [at + sg * d, s]; const d = E(`(()=>{const e=G.me,A=toW(RR,...${JSON.stringify(P(1))}),B=toW(RR,...${JSON.stringify(P(-1))});e.pos=[A[0],surf(A[0],A[1],RR.h+.4),A[1]];e.vel=[0,0,0];e.ground=true;const x=B[0]-A[0],z=B[1]-A[1],l=hypot(x,z);for(let i=0;i<45;i++)__me(e,x/l,z/l);const q=toLoc(RR,e.pos[0],e.pos[2]);return abs(q[0])<${B[0]}&&abs(q[1])<${B[1]}})()`); if (d) through++;
  }
  ok(!through, `${t}: nobody through the boards (${through} of ${tried} places)`);
}
/* things that stand open */
{
  const S = nodeSim({seed: 'GAP1', land: 1, ai: 0, hunters: 1, rand: 4}), E = S.ev;
  for (const [k, a, b] of [['stand', [0, 1.8], [0, -1.8]], ['stand', [1.8, 0], [-1.8, 0]], ['tower', [0, 4], [0, -4]], ['fenceB', [0, 1.5], [0, -1.5]]]) {
    const r = E(`(()=>{const P={k:'${k}',x:0,z:0,yaw:0,c:1,s:0,y:0};propsAt=()=>[P];let p=[${a[0]},0,${a[1]}];const l=hypot(${b[0] - a[0]},${b[1] - a[1]}),n=l/.05|0;let nt=natCollide,sp=spanCollide;natCollide=()=>0;spanCollide=()=>0;for(let i=0;i<n*2;i++){const x=${b[0]}-p[0],z=${b[1]}-p[2],d=hypot(x,z);if(d<.1)break;p[0]+=x/d*.05;p[2]+=z/d*.05;propCollide(p,.3,{})}natCollide=nt;spanCollide=sp;return hypot(${b[0]}-p[0],${b[1]}-p[2])})()`);
    ok(r < .3, `${k}: people walk through it (${r.toFixed(2)} m from the other side)`);
  }
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
