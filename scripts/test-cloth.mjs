// Cloth, in Node (no browser): the world's flags, washing, tents and tarps are made, hang and move in the wind without
// blowing up or falling off their pins, are pushed aside by someone walking through, and the creature tears them.
// Usage: node scripts/test-cloth.mjs
import {nodeSim} from './lib-node-sim.mjs';
const S = nodeSim({seed: 'CLOT', land: 2, ai: 0});
const E = S.ev, J = S.json;
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++ };
E(`loadWorld('BLD1',{land:2,obj:3});CL.ver=-1;clothTick(0);0`);
const kinds = J(`CL.list.reduce((a,c)=>(a[c.k]=(a[c.k]||0)+1,a),{})`);
console.log('cloth in the world:', kinds);
for (const k of ['flag', 'wash', 'tent', 'tarp']) ok(kinds[k] > 0, `there are ${k} pieces`);
/* simulate every piece for 6 s (the camera is everywhere: nothing frozen) */
E(`window.__cs=()=>{for(const C of CL.list){let bad=0,lo=1e9,hi=-1e9,mv=0;for(let k=0;k<C.n;k++){const y=C.p[k*3+1];if(!isFinite(y)||!isFinite(C.p[k*3]))bad++;lo=Math.min(lo,y-C.gy[k]);hi=Math.max(hi,hypot(C.p[k*3]-C.r[k*3],C.p[k*3+1]-C.r[k*3+1],C.p[k*3+2]-C.r[k*3+2]))}C.st={bad,lo,hi}}};0`);
const t0 = Date.now();
E(`for(const C of CL.list)C.live=0;for(let i=0;i<360;i++){CL.t+=1/60;for(const C of CL.list)clStep(C,1/60,[])}__cs();0`);
const ms = (Date.now() - t0) / 360;
const st = J(`CL.list.map(C=>({k:C.k,...C.st,pins:[...C.pn].reduce((a,b)=>a+b,0)}))`);
ok(st.every(s => s.bad == 0), 'no piece blows up (no NaN)');
ok(st.every(s => s.lo > -.05), 'nothing sinks through the ground');
ok(st.filter(s => s.k != 'flag').every(s => s.hi < 1.6), 'pieces keep near their rest shape (largest drift ' + Math.max(...st.map(s => s.hi)).toFixed(2) + ' m)');
ok(st.every(s => s.pins > 0), 'every piece still hangs from its pins');
const N = J(`CL.list.reduce((a,c)=>a+c.n,0)`);
console.log(`     ${st.length} pieces, ${N} particles, ${ms.toFixed(2)} ms per step for all of them`);
ok(ms / st.length < 1, 'a piece steps in under 1 ms (only the few near the camera run in play)');
/* the flag streams out with the wind: its free edge is away from the pole and moves */
const fl = J(`(()=>{const C=CL.list.find(c=>c.k=='flag');const a=[];for(let i=0;i<30;i++){CL.t+=1/60;clStep(C,1/60,[]);const k=C.nu-1+3*C.nu;a.push([C.p[k*3],C.p[k*3+1],C.p[k*3+2]])}const d=a.map(q=>hypot(q[0]-a[0][0],q[1]-a[0][1],q[2]-a[0][2]));return {move:Math.max(...d),out:hypot(a[29][0]-C.p[0],a[29][2]-C.p[2])}})()`);
ok(fl.move > .02 && fl.out > .5, `the flag flies (its far edge ${fl.out.toFixed(2)} m out from the pole, moving ${fl.move.toFixed(2)} m in half a second)`);
/* someone walks through washing: it is pushed aside, not passed through */
const w = J(`(()=>{const C=CL.list.find(c=>c.k=='wash');const k=Math.floor(C.n/2),p=[C.p[k*3],C.p[k*3+1]-1.4,C.p[k*3+2]];const e={pos:[...p],vel:[1,0,0],state:'ok'};p[1]=C.gy[k]-.03;e.pos=[C.p[k*3],C.gy[k]-.03,C.p[k*3+2]];
  for(let i=0;i<10;i++){CL.t+=1/60;clStep(C,1/60,[e])}let inside=0;for(let q=0;q<C.n;q++){const d=hypot(C.p[q*3]-e.pos[0],C.p[q*3+2]-e.pos[2]);if(d<.3&&C.p[q*3+1]>e.pos[1]&&C.p[q*3+1]<e.pos[1]+1.7)inside++}return {inside}})()`);
ok(w.inside == 0, 'washing is pushed aside by someone standing in it');
/* the creature tears a tent: quads go, the index list shrinks, pins near the tear let go */
const t = J(`(()=>{const C=CL.list.find(c=>c.k=='tent');const q0=[...C.quad].reduce((a,b)=>a+b,0),k=Math.floor(C.n/2)+2;clTear(C,[C.p[k*3],C.p[k*3+1],C.p[k*3+2]],.45);for(let i=0;i<120;i++){CL.t+=1/60;clStep(C,1/60,[])}let bad=0;for(let q=0;q<C.n*3;q++)if(!isFinite(C.p[q]))bad++;return {q0,q1:[...C.quad].reduce((a,b)=>a+b,0),torn:C.torn,bad}})()`);
ok(t.q1 < t.q0 && t.torn == 1 && !t.bad, `the creature tears the tent (${t.q0 - t.q1} of ${t.q0} pieces of canvas gone)`);
/* a claw swing beside a tarp sends a tear event everyone plays */
const sl = J(`(()=>{const C=CL.list.find(c=>c.k=='tarp');const m=G.ents.find(e=>e.mon);const k=Math.floor(C.n/2);m.pos=[C.p[k*3]-1.2,C.gy[k],C.p[k*3+2]];m.yaw=Math.PI/2;m.look=m.yaw;const n0=G.ev.length,r=clSlash(m),E_=G.ev.slice(n0).filter(e=>e.type=='bd'&&e.k=='cl');E_.forEach(bldEv);return {r,ev:E_.length,torn:C.torn}})()`);
ok(sl.r && sl.ev == 1 && sl.torn == 1, 'a claw swing at a tarp tears it, for everyone (a bd cl event)');
console.log(fail ? `${fail} FAILED` : 'cloth ok');
process.exit(fail ? 1 : 0);
