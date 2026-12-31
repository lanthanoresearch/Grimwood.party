/* Wild animals (docs/work/wildlife.md), without a browser. Whole nights in Node:
   - every animal, every tenth of a second, stands on open ground: out of trunks, rocks, buildings and deep water, inside the land;
   - nothing jumps: no animal moves faster than its own gallop between two looks;
   - nobody can walk (or run) up to one; the host's words are few and short;
   - a second machine that only gets the host's words has every animal in the same place, one that joins late (full state) too.
     node scripts/test-wildlife.mjs [nights] [seconds] */
import { nodeSim } from './lib-node-sim.mjs';
const N = +(process.argv[2] || 3), SECS = +(process.argv[3] || 300); let bad = 0;
const check = (ok, s) => { console.log((ok ? 'ok   ' : 'FAIL ') + s); if (!ok) bad++ };
for (let n = 0; n < N; n++) {
  const seed = 'WILD' + n, A = nodeSim({ seed }), B = nodeSim({ seed }), t0 = Date.now(); let C = null;
  for (const S of [A, B]) S.ev(`window.__pos=()=>JSON.stringify(WIL.g.map(g=>g&&g.awake?g.an.map(q=>q.ok&&!q.wt?[q.o.x,q.o.z,q.o.act,+(!q.o.leg.P||q.o.leg.act!='flee')]:0):0));window.__evs=[];{const f=fxHook;fxHook=e=>{if(e.type=='wl')__evs.push(JSON.stringify(e));f(e)}}0`);
  /* on both: a group's clock never goes back, and nothing stops a flight that has just begun */
  for (const S of [A, B]) S.ev('window.__clk={back:0,stop:0,l:{}};window.__tock=()=>{for(const g of WIL.g){if(!g||!g.awake)continue;const k=g.i+":"+g.n,c=wilClock(g,G.t);if(__clk.l[k]>c+.02)__clk.back=max(__clk.back,__clk.l[k]-c);__clk.l[k]=c;if(g.m==1&&g.D&&g.tf<g.t+1.4)__clk.stop++}};0');
  B.ev('G.host=0;0');
  A.ev(`window.__chk=()=>{const o=[];for(const g of WIL.g){if(!g||!g.awake)continue;g.an.forEach(q=>{if(!q.ok)return;const x=q.o.x,z=q.o.z,r=WILM[q.c.k].r;let w='';wilSolids(x,z,2,(X,Z,k)=>{if(hypot(X-x,Z-z)<k+r*.45)w='in something '+[X-x,Z-z,k].map(v=>v.toFixed(2))});if(structNear(x,z,6.5))w='in a building';const d=wilWet(x,z);if(d>(q.o.act=='flee'||g.m==1&&q.n<4?.6:.2))w='in water '+d.toFixed(2);if(rimDist(x,z)>0)w='off the land';if(w)o.push(WILS[g.i].k+' '+q.o.act+' '+w)})}return JSON.stringify(o)};0`);
  /* a person who walks about the woods all night, sometimes running, sometimes creeping up on the nearest animal */
  A.ev(`window.__go=(t)=>{const me=G.me;me.st=1;me.hp=me.hpM||me.hp;if(!window.__a||t>__a.t||hypot(me.vel[0],me.vel[2])<.3&&t>__a.t-10){let y=random()*TAU;const all=[];for(const g of WIL.g)if(g&&g.awake)for(const q of g.an)if(q.ok)all.push([hypot(q.o.x-me.pos[0],q.o.z-me.pos[2]),q.o,WILS[g.i].k]);all.sort((a,b)=>a[0]-b[0]);const stalk=all.length&&random()<.6?all[0][1]:null;window.__a={t:t+12,y,stalk,run:random()<.3,cr:random()<.4}}const a=__a,y=a.stalk?atan2(a.stalk.x-me.pos[0],a.stalk.z-me.pos[2]):a.y;return{mx:sin(y),mz:cos(y),yaw:y,run:+a.run,stance:a.cr?1:0,crouch:+a.cr}};window.__near={};0`);
  let probs = {}, nP = 0, looks = 0, jump = 0, diff = 0, dl = 0, last = null, seen = {}, near = {}, sync = 0, joined = 0, bytes = 0, evs = 0, k0 = 0;
  for (let k = 0; k < SECS * 10; k++) {
    A.ev(`{for(let i=0;i<3;i++){__frame(1/30,{...__go(G.t)});G.ev.length=0}CAMV.pos=[...G.me.pos];wilTick(.1);if(G.me.state=='dead')G.me.state='stand'}0`);
    const ev = JSON.parse(A.ev('JSON.stringify(__evs.splice(0))')); for (const e of ev) { bytes += e.length; evs++ }
    B.ev(`{G.t=${A.ev('G.t')};CAMV.pos=${A.ev('JSON.stringify(G.me.pos)')};const E=${JSON.stringify(ev)};for(const e of E)fxHook(JSON.parse(e));wilTick(.1)}0`);
    A.ev('__tock();0'); B.ev('__tock();0');
    const p = A.ev('__pos()'), P = JSON.parse(p), Q = JSON.parse(B.ev('__pos()'));
    for (const s of JSON.parse(A.ev('__chk()'))) { nP++; probs[s] = (probs[s] || 0) + 1 }
    P.forEach((g, i) => g && g.forEach((q, a) => { if (!q) return; looks++; const kd = A.ev(`WILS[${i}].k`); seen[kd] = (seen[kd] || 0) + 1; const l = last && last[i] && last[i][a]; if (l && !ev.some(e => JSON.parse(e).i == i)) { const d = Math.hypot(q[0] - l[0], q[1] - l[1]); jump = Math.max(jump, d) }
      if (Q[i] && Q[i][a]) { const e = Math.hypot(q[0] - Q[i][a][0], q[1] - Q[i][a][1]); diff = Math.max(diff, e); sync++ } }));
    last = P;
    const nn = JSON.parse(A.ev(`JSON.stringify(WIL.g.flatMap(g=>g&&g.awake?g.an.filter(q=>q.ok).map(q=>[WILS[g.i].k,hypot(q.o.x-G.me.pos[0],q.o.z-G.me.pos[2])]):[]))`)); for (const [kk, d] of nn) near[kk] = Math.min(near[kk] ?? 99, d);
    /* someone comes in, four times a night, with nothing but the full state */
    if (k > 0 && k % (SECS * 2) == 0) { joined = 0; k0 = k; C = C || nodeSim({ seed }); C.ev(`G.host=0;WIL.s=null;window.__pos=()=>JSON.stringify(WIL.g.map(g=>g&&g.awake?g.an.map(q=>q.ok&&!q.wt?[q.o.x,q.o.z]:0):0));wilApply(${JSON.stringify(A.json('wilState()'))});0`) }
    if (C && !joined) { C.ev(`G.t=${A.ev('G.t')};CAMV.pos=${A.ev('JSON.stringify(G.me.pos)')};for(const e of ${JSON.stringify(ev)})fxHook(JSON.parse(e));wilTick(.1);0`); const R = JSON.parse(C.ev('__pos()')); if (k > k0 + 60) { let c = 0; R.forEach((g, i) => g && g.forEach((q, a) => { if (q && P[i] && P[i][a]) { dl = Math.max(dl, Math.hypot(q[0] - P[i][a][0], q[1] - P[i][a][1])); c++ } })); if (k > k0 + 260) joined = 1 } }
  }
  console.log(`night ${n}: ${looks} looks, ${JSON.stringify(seen)}, nearest ${Object.entries(near).map(([k, v]) => k + ' ' + v.toFixed(1)).join(' ')}, ${evs} words ${(bytes / Math.max(1, evs)).toFixed(0)} bytes each, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (nP) console.log(Object.entries(probs).slice(0, 8));
  check(looks > 500, 'there are animals about'); check(nP < looks * .002, `on open ground (${nP} bad of ${looks})`); check(jump < 1.45, `no jumps (most ${jump.toFixed(2)} m in 0.1 s)`);
  check(!(near.deer < 3.8) && !(near.fox < 3) && !(near.coon < 2.5) && !(near.rabbit < 1.2), 'nobody reaches one')/* (how close they let you come: test-animals-close) */; check(sync > 300 && diff < .05, `two machines agree (${sync} looks, ${diff.toFixed(3)} m)`); check(dl < .05, `and one that joins late (${dl.toFixed(3)} m)`);
  const ck = [A, B].map(S => S.json('[__clk.back,__clk.stop]')); check(ck.every(c => c[0] < .02 && !c[1]), `a group's clock never goes back (${Math.max(ck[0][0], ck[1][0]).toFixed(3)} s), nothing stops a flight that has just begun (${ck[0][1] + ck[1][1]})`);
  check(bytes / SECS < 60, `few bytes (${(bytes / SECS).toFixed(1)} a second)`);
}
process.exit(bad ? 1 : 0);
