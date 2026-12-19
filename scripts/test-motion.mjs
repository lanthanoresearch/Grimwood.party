// Per-frame motion audit for people and the creature: every number is the distance a bone moves in ONE frame
// (60 fps), not a second difference. For each scenario it reports
//   abs   the biggest one-frame move of any bone (cm) and which, when
//   rel   the biggest one-frame move of a bone relative to the pelvis (cm): a limb popping while the body goes on
//   root  the biggest one-frame move of the root (cm)
//   sink  how far a foot (ankle/ball) goes below the ground under it while standing on it (cm)
//   knee  the highest a knee comes relative to its hip while running (cm; 0 = level with the hip, goose-step)
// Usage: node scripts/test-motion.mjs [role=h|m] [only=a,b] [rec=1] [dump=name] [out=.shots-gp/motion] [browser=1]
// rec=1 writes OUT/<role>-<name>.json for scripts/feel-strip.py (side-view stick figures).
import {boot as bootB} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
import {mkdirSync, writeFileSync} from 'node:fs';
const boot = process.argv.includes('browser=1') ? bootB : bootNode;
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ROLE = arg('role', 'h'), ONLY = arg('only', ''), REC = !!arg('rec', ''), OUT = arg('out', '.shots-gp/motion'), DUMP = arg('dump', '');
mkdirSync(OUT, {recursive: true});

/* scenarios: set-up (h = G.me, B = test geometry), then [seconds, input] segments; input: f forward, run, yaw */
const SC = {
  startrun: {set: ``, seg: [[.6, {}], [2.4, {f: 1, run: 1}], [1.4, {}]]},
  startwalk: {set: ``, seg: [[.6, {}], [2, {f: 1}], [1.2, {}]]},
  rough: {set: `B.rough(.14)`, seg: [[4, {f: 1, run: 1}]]},
  roughwalk: {set: `B.rough(.12)`, seg: [[4, {f: 1}]]},
  drop50: {set: `B.block(.5)`, seg: [[2.6, {f: 1}]]},
  drop1m: {set: `B.block(1)`, seg: [[2.8, {f: 1}]]},
  drop2m: {set: `B.block(2)`, seg: [[3.4, {f: 1}]]},
  run1m: {set: `B.block(1,6)`, seg: [[2.8, {f: 1, run: 1}]]},
  run2m: {set: `B.block(2,6)`, seg: [[3.4, {f: 1, run: 1}]]},
  hole: {set: `B.hole(.6,1.1)`, seg: [[3, {f: 1}]]},
  holerun: {set: `B.hole(.6,1.1)`, seg: [[3, {f: 1, run: 1}]]},
  turns: {set: ``, seg: [[1.6, {f: 1, run: 1}], [.9, {f: 1, run: 1, yaw: 1.6}], [.9, {f: 1, run: 1, yaw: -1.4}], [.9, {f: 1, run: 1, yaw: 3.1}], [.8, {}]]},
  stop: {set: ``, seg: [[2.2, {f: 1, run: 1}], [1.6, {}]]},
};
const BONES = ['pel', 'spi', 'che', 'hea', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'haL', 'haR', 'hiL', 'hiR', 'knL', 'knR', 'anL', 'anR', 'baL', 'baR'];
let g = null;
const fresh = async () => { if (g) try { await g.close() } catch {} g = await boot({out: OUT, role: ROLE, w: 400, h: 300, seed: 5}); await g.E(`window.__NOPOST=1;0`) };
await fresh();
const res = {};
for (const [name, sc] of Object.entries(SC)) {
  if (ONLY && !ONLY.split(',').includes(name)) continue;
  await run(name, sc);
}
await g.close();
const W = {abs: 0, rel: 0, sink: 0, knee: -99};
for (const r of Object.values(res)) { W.abs = Math.max(W.abs, r.abs); W.rel = Math.max(W.rel, r.rel); W.sink = Math.max(W.sink, r.sink); W.knee = Math.max(W.knee, r.knee) }
console.log('worst', ROLE, JSON.stringify(W));

async function run(name, sc) {
  await g.E(`(()=>{const h=G.me;if(!window.__S0){window.__S0=surf;window.__X0=[...h.pos]}surf=__S0;
    for(const e of G.ents)if(e!==h){e.pos=[__X0[0]+90+e.id*3,0,__X0[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9);e.vel=[0,0,0]}
    if(h.mon)Object.assign(h,{state:'ok',st:0,life:h.maxLife,vel:[0,0,0],wv:[0,0],ground:true,stag:0,offEdge:0,anim:null,charge:0,bal:0,land:0,vic:null,carry:null});
    else Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],dz:0,bal:0,daze:0,vel:[0,0,0],wv:[0,0],ground:true,stum:0,land:0,en:enMax(h),tired:false,fl:0,bmp:0,offEdge:0,prone:false,crouch:false,tripT:99});
    h.rig.rag=null;h.rig.first=1;h.yaw=0;h.look=0;IN.yaw=0;IN.pitch=-.1;IN.d={};IN.st=0;
    /* open, nearly flat ground: ahead for the runs, and to both sides for the turns */
    if(!window.__BEST){let best=null;for(let i=0;i<1600&&!best;i++){const x=__X0[0]+(i%40-20)*4,z=__X0[2]+(Math.floor(i/40)-20)*4;let ok=1,y0=terrainH(x,z);for(let d=-6;d<=18&&ok;d+=.75)for(let s=-9;s<=9&&ok;s+=1.5){const y=__S0(x+s,z+d,y0+3);if(Math.abs(y-y0)>.5||collide([x+s,y,z+d],.7)&&collide.n)ok=0}if(ok)best=[x,z]}window.__BEST=best||[__X0[0],__X0[2]]}const best=__BEST;
    if(best)h.pos=[best[0],terrainH(best[0],best[1]),best[1]];
    const O=[...h.pos];
    window.B={O,
      block:(H,L=3)=>{const top=O[1]+H;surf=(x,z,y)=>{const s=__S0(x,z,y);if(Math.abs(x-O[0])<3&&z>O[2]-3&&z<O[2]+L&&(y==null||y>top-.45))return Math.max(s,top);return s};h.pos[1]=top},
      hole:(D,W)=>{surf=(x,z,y)=>{const s=__S0(x,z,y);if(Math.abs(x-O[0])<2&&z>O[2]+2.5&&z<O[2]+2.5+W)return s-D;return s}},
      /* lumps and roots up to A high, from 1 m ahead */
      rough:(A)=>{surf=(x,z,y)=>{const s=__S0(x,z,y);if(z<O[2]+1)return s;const b=Math.max(0,Math.sin(x*5.3)*Math.sin(z*4.1+1))*A*.7+Math.max(0,Math.sin(z*2.3+x*.7)-.8)*A*5;return s+Math.min(A,b)}}};
    ${sc.set};h.rig.first=1;for(let i=0;i<40;i++){T0+=1/60;__aim();logic(1/60)}window.__F=[];return 0})()`);
  for (const [dur, inp] of sc.seg) {
    const n = Math.round(dur * 60);
    await g.E(`(()=>{const h=G.me,K=${JSON.stringify(BONES)},J=h.mon?MJ:HJ,k=h.rig.k||1;for(let f=0;f<${n};f++){IN.d={fwd:${inp.f ? 1 : 0},run:${inp.run ? 1 : 0}};IN.yaw=${inp.yaw || 0};
      T0+=1/60;__aim();logic(1/60);const W=h.rig.w,fr={st:h.state,g:h.ground?1:0,p:[...h.pos],v:Math.hypot(h.vel[0],h.vel[2]),bal:+(h.bal||0).toFixed(3),B:{},gnd:{}};
      for(const q of K)if(W[q])fr.B[q]=[...W[q]];for(const q of['anL','anR','baL','baR'])if(W[q])fr.gnd[q]=surf(W[q][0],W[q][2],W[q][1]+.6);
      fr.off={an:J.anL[1]*k,ba:J.baL[1]*k};__F.push(fr)}return 0})()`);
  }
  const F = await g.E(`JSON.stringify(__F)`).then(JSON.parse);
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const r = {abs: 0, absK: '', absAt: 0, rel: 0, relK: '', relAt: 0, root: 0, sink: 0, sinkK: '', sinkAt: 0, knee: -99, kneeAt: 0, maxBal: 0, fell: 0, endV: 0};
  for (let i = 1; i < F.length; i++) {
    const a = F[i], b = F[i - 1], t = +(i / 60).toFixed(3);
    r.root = Math.max(r.root, d(a.p, b.p));
    r.maxBal = Math.max(r.maxBal, a.bal); if (a.st != 'ok') r.fell = 1;
    for (const q of BONES) {
      if (!a.B[q] || !b.B[q]) continue;
      const m = d(a.B[q], b.B[q]); if (m > r.abs) { r.abs = m; r.absK = q; r.absAt = t }
      if (q != 'pel') { const rl = d(a.B[q].map((v, j) => v - a.B.pel[j]), b.B[q].map((v, j) => v - b.B.pel[j])); if (rl > r.rel) { r.rel = rl; r.relK = q; r.relAt = t } }
    }
    if (a.st == 'ok') for (const q of ['anL', 'anR', 'baL', 'baR']) {
      /* the ankle's centre stays above the ground by most of its height, the ball of the foot by about half */
      const lim = a.gnd[q] + (q[0] == 'a' ? a.off.an * .5 : a.off.ba * .3), s = lim - a.B[q][1];
      if (s > r.sink) { r.sink = s; r.sinkK = q; r.sinkAt = t }
    }
    if (a.st == 'ok' && a.v > 2.5) for (const S of ['L', 'R']) { const kh = a.B['kn' + S][1] - a.B['hi' + S][1]; if (kh > r.knee) { r.knee = kh; r.kneeAt = t } }
  }
  r.endV = +F[F.length - 1].v.toFixed(2);
  for (const k of ['abs', 'rel', 'root', 'sink', 'knee']) r[k] = +(r[k] * 100).toFixed(1);
  res[name] = r;
  console.log(ROLE, name, JSON.stringify(r));
  if (REC) writeFileSync(`${OUT}/${ROLE}-${name}.json`, JSON.stringify(F.map((a, i) => ({t: i / 60, st: a.st, g: a.g, p: a.p, B: a.B}))));
  if (DUMP == name) F.forEach((a, i) => { if (!i) return; const b = F[i - 1]; let m = 0, mk = '', rl = 0, rk = ''; for (const q of BONES) { if (!a.B[q] || !b.B[q]) continue; const x = d(a.B[q], b.B[q]); if (x > m) { m = x; mk = q } if (q != 'pel') { const y = d(a.B[q].map((v, j) => v - a.B.pel[j]), b.B[q].map((v, j) => v - b.B.pel[j])); if (y > rl) { rl = y; rk = q } } } console.log(i, (i / 60).toFixed(3), a.st, 'g' + a.g, 'v' + a.v.toFixed(2), 'bal' + a.bal, 'y' + a.p[1].toFixed(3), 'abs', (m * 100).toFixed(1) + mk, 'rel', (rl * 100).toFixed(1) + rk, 'baL', (a.B.baL[1] - a.gnd.baL).toFixed(3), 'baR', (a.B.baR[1] - a.gnd.baR).toFixed(3), 'knL-hiL', (a.B.knL[1] - a.B.hiL[1]).toFixed(2), 'knR-hiR', (a.B.knR[1] - a.B.hiR[1]).toFixed(2), 'sink', Math.max(...['anL', 'anR', 'baL', 'baR'].map(q => a.gnd[q] + (q[0] == 'a' ? a.off.an * .5 : a.off.ba * .3) - a.B[q][1])).toFixed(3)) });
}
