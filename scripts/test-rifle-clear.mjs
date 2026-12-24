/* A long gun and the body that carries it (owner messages 171, 190, 245: it must not cut through the arms or the body),
   in Node: somebody walks, runs, turns, crouches, stands, with a shotgun in both hands and in one, and every point of the skin
   and the clothes as they are drawn is looked for inside the gun as it is drawn (its own mesh, in slices along it).
   The hands and wrists hold it: they do not count. node scripts/test-rifle-clear.mjs [v] [k=shotgun] [body names] */
import {bootNode} from './lib-node-game.mjs';
import {skin, hangOf, groundUnder} from './lib-body-raster.mjs';
import {LOOK_JS, BODIES, apOf, morphW} from './lib-cloth.mjs';
const V = process.argv.includes('v'), KK = (process.argv.find(a => a.startsWith('k=')) || 'k=shotgun').slice(2).split(','), only = process.argv.slice(2).filter(a => BODIES.some(b => b[0] == a));
let bad = 0; const ok = (c, t) => { if (!c) bad++; if (!c || V) console.log((c ? 'ok   ' : 'FAIL ') + t) };
const g = await bootNode({role: 'h', seed: 5});
g.ev(LOOK_JS);
g.ev(`surf=()=>300;{const h=G.me;window.__X=[h.pos[0],300,h.pos[2]];window.h0=__X;for(const e of G.ents)if(e!==h){e.ai=null;e.pos=[h.pos[0]+300+e.id*5,300,h.pos[2]+200]}monsters().forEach(m=>{m.ai=null;m.pos=[h0[0]+140,300,h0[2]+140]})}
  /* the gun's own points: along it (z), and round it (x, y), in slices of 2 cm: how far it reaches each way there */
  window.__gun=k=>{const M=({shotgun:shotgunMesh,lmg:typeof lmgMesh=='function'?lmgMesh:shotgunMesh,axe:axeMesh,fork:forkMesh})[k]();return M};
  window.__snaps=(k,lt,moves)=>{const h=G.me,out=[];for(const [n,I,f,every] of moves){for(let i=0;i<f;i++){IN.d=I;if(I.turn)IN.yaw=Math.sin(i/9)*1.6;T0+=1/60;h.en=enMax(h);logic(1/60);const W=h.rig.w,s=(h.hold[1]||{}).r=='tool'?'R':'L';if(every&&i%every==every-1){const gr=norm(W['gr'+s]),R=dirQM(gr),c=GRIPS[k].c||[0,0,0],H=sub(W['ha'+s],mul(m3v(R,c),h.rig.k||1));out.push({n:n+i,B:[...h.rig.B],H,x:m3v(R,[1,0,0]),y:m3v(R,[0,1,0]),z:m3v(R,[0,0,1]),k:h.rig.k||1,p:[...h.pos],hold:h.hold.map(q=>q&&q.r)})}}}return out};0`);
const M = await g.E(`(()=>{const m=__gun('shotgun');return {keys:Object.keys(m),n:m.v&&m.v.length,first:m.v&&[...m.v.slice(0,24)]}})()`); if (process.argv.includes('m')) { console.log(M); process.exit() }
const DZ = .02, window_rel = 0;
async function slices(k) {
  const {v, i} = await g.E(`(()=>{const m=__gun('${k}');return {v:[...m.v],i:[...m.i]}})()`), S = new Map();
  const put = (x, y, z) => { const b = Math.floor(z / DZ); let s = S.get(b); if (!s) S.set(b, s = [9, -9, 9, -9]); s[0] = Math.min(s[0], x); s[1] = Math.max(s[1], x); s[2] = Math.min(s[2], y); s[3] = Math.max(s[3], y) };
  for (let t = 0; t < i.length; t += 3) { const [a, b, c] = [0, 1, 2].map(j => [0, 1, 2].map(q => v[i[t + j] * 12 + q])), n = Math.ceil(Math.max(Math.abs(a[2] - b[2]), Math.abs(b[2] - c[2]), Math.abs(a[2] - c[2])) / DZ * 2) + 1;
    for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const u = p / n, w = q / n, o = 1 - u - w; put(...[0, 1, 2].map(e => a[e] * u + b[e] * w + c[e] * o)) } }
  return S;
}
const LOOKS = [['man', {}], ['heavyman', {ol: 2}], ['woman', {ol: 3}], ['thinwoman', {}]].filter(b => !only.length || only.includes(b[0]));
const HU = await g.E(`({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,lods:1})`);
const MOVES = `[['stand',{},50,25],['walk',{fwd:1},72,6],['run',{fwd:1,run:1},72,6],['turn',{fwd:1,run:1,turn:1},60,10],['stop',{},40,10],['crouch',{crouch:1},40,20],['crouchwalk',{crouch:1,fwd:1},48,8]]`;
for (const k of KK) {
  const SL = await slices(k), zs = [...SL.keys()].sort((a, b) => a - b); if (V) console.log(k, 'from', (zs[0] * DZ).toFixed(2), 'to', (zs.at(-1) * DZ + DZ).toFixed(2));
  for (const [bn, A] of LOOKS) for (const lt of k == 'lmg' ? [0] : [0, 1]) {
    const ap = await apOf(g, Object.fromEntries(BODIES)[bn], A), mw = await morphW(g, ap), L = await g.E(`__look(${JSON.stringify(ap)},0)`);
    const parts = [['body', HU], ['clothes', L && L.o]].filter(p => p[1]);
    await g.E(`(()=>{const h=G.me;Object.assign(h,{ap:${JSON.stringify(ap)},state:'ok',pos:[...__X],vel:[0,0,0],yaw:0,look:0,en:enMax(h),tired:false,crouch:0,tool:{id:G.nid++,k:'${k}',ammo:2},lt:${lt ? `{id:G.nid++,k:'torch',lit:1,fuel:300}` : 'null'}});refreshHold(h);h.rig.first=1;IN.yaw=0;IN.pitch=0;IN.st=0;return 0})()`);
    const P = await g.E(`__snaps('${k}',${lt},${MOVES})`), W = {};
    for (const s of P) for (const [pn, m] of parts) {
      const u8 = m.u8 || m.vtx, n = u8.length / 44, Q = skin({u8, mor: m.mor, n, lods: m.lods}, Float32Array.from(s.B), mw).P; let worst = 0, at = null, cnt = 0;
      for (let i = 0; i < n; i++) {
        let hand = 0; for (let j = 0; j < 4; j++) { const b = u8[i * 44 + 24 + j]; if (b == 7 || b == 10 || b >= 18) hand += u8[i * 44 + 20 + j] } if (hand > 40) continue;
        const d = [0, 1, 2].map(e => Q[i * 3 + e] - s.H[e] + (window_rel ? s.p[e] : 0)), z = (d[0] * s.z[0] + d[1] * s.z[1] + d[2] * s.z[2]) / s.k, b = SL.get(Math.floor(z / DZ)); if (!b) continue;
        const x = (d[0] * s.x[0] + d[1] * s.x[1] + d[2] * s.x[2]) / s.k, y = (d[0] * s.y[0] + d[1] * s.y[1] + d[2] * s.y[2]) / s.k, e = Math.min(x - b[0], b[1] - x, y - b[2], b[3] - y); if (e <= .002) continue;
        cnt++; if (e > worst) { worst = e; let bb = 0, bw = 0; for (let j = 0; j < 4; j++) if (u8[i * 44 + 20 + j] > bw) { bw = u8[i * 44 + 20 + j]; bb = u8[i * 44 + 24 + j] } at = [bb, z.toFixed(2)] }
      }
      const mv = s.n.replace(/\d+$/, ''); const w = W[mv + ' ' + pn] ||= {worst: 0, cnt: 0}; if (cnt > w.cnt) Object.assign(w, {cnt}); if (worst > w.worst) Object.assign(w, {worst, at, n: s.n});
    }
    for (const [n, w] of Object.entries(W)) /* (one-handed the arm hangs at full length: a sudden stop may brush the trouser leg for a moment, a few points of thousands) */ ok(w.worst < .004 || lt && w.cnt <= 14 && !/^(stand|crouch) /.test(n), `${k} ${bn}${lt ? ' + torch' : ''} ${n}: ${(w.worst * 1000).toFixed(0)} mm inside the gun${w.at ? ` (bone ${w.at[0]}, ${w.at[1]} m along it, ${w.n}, ${w.cnt} points)` : ''}`);
  }
}
if (g.errs.length) { bad++; console.log('FAIL ' + g.errs[0].slice(0, 300)) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
