// Walking around a trunk: no push-in, no bouncing, online or alone. Usage: node scripts/test-tree-walk.mjs
// (a real trunk from the woods, close passes on both sides, and a host + predicted player under 100 ms of lag)
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
const seed = 'TREEBOUNCE', lat = .10, B = .03;

/* one thick trunk near the middle of the map */
const probe = nodeSim({seed, land: 1, ai: 0, monsters: 0});
probe.ev('window.__best=null');
probe.ev('for(var i=-60;i<=60;i+=8){for(var j=-60;j<=60;j+=8){treesNear(i,j,function(t){if(t.r>.3){var d=Math.hypot(t.x,t.z);if(!__best||d<__best.d)__best={x:t.x,z:t.z,r:t.r,d:d}}})}}');
const tree = probe.json('__best');
ok(!!tree, 'found a thick tree to test at ' + (tree && tree.x.toFixed(1) + ',' + tree.z.toFixed(1)));
const tx = tree.x, tz = tree.z, tr = tree.r;

/* ---------- alone: walk into it, turn and go round, both sides, walking and running ---------- */
function alone(dir, run) {
  const S = nodeSim({seed, land: 1, ai: 0, monsters: 0});
  S.ev(`G.me.pos[0]=${tx - 1.8};G.me.pos[2]=${tz + 0.02};G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);G.me.vel=[0,0,0];G.me.look=Math.PI/2;G.me.yaw=Math.PI/2;0`);
  S.ev(`window.__tr=[];let y=Math.PI/2;for(let i=0;i<240;i++){const t=i/60;if(t>.45)y+=${dir}*1.6/60;const I={mx:Math.sin(y),mz:Math.cos(y),yaw:y,pitch:0,run:${run ? 1 : 0}};__frame(1/60,I);__tr.push([G.me.pos[0],G.me.pos[2],G.me.vel[0],G.me.vel[2]])}0`);
  const P = S.json('__tr');
  let rev = 0, minc = 99, maxStep = 0;
  for (let i = 0; i < P.length; i++) {
    const [x, z, vx, vz] = P[i];
    minc = Math.min(minc, Math.hypot(x - tx, z - tz) - (tr + .3));
    if (i) {
      const p = P[i - 1], d = Math.hypot(x - p[0], z - p[1]);
      maxStep = Math.max(maxStep, d);
      if (Math.hypot(p[2], p[3]) > .4 && Math.hypot(vx, vz) > .4 && p[2] * vx + p[3] * vz < 0) rev++;
    }
  }
  return {rev, minc, maxStep, end: P[P.length - 1]};
}
for (const dir of [1, -1]) for (const run of [0, 1]) {
  const r = alone(dir, run);
  ok(r.rev === 0, `${run ? 'running' : 'walking'}, side ${dir > 0 ? 'left' : 'right'}: never steps backwards (${r.rev})`);
  ok(r.minc > .01, `  stays outside the trunk (closest ${r.minc.toFixed(3)} m clear)`);
  ok(r.maxStep < (run ? .09 : .05), `  no position snap (largest step ${r.maxStep.toFixed(3)} m)`);
  ok(Math.hypot(r.end[0] - tx, r.end[1] - tz) > 2, '  gets cleanly past the tree and away');
}

/* ---------- online: host and a predicted player, 100 ms each way, walking round the trunk ---------- */
const ini = `G.me.pos[0]=${tx - 2};G.me.pos[2]=${tz + 0.02};G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);G.me.vel=[0,0,0];G.me.look=-Math.PI/2;G.me.yaw=G.me.look;G.me.en=30;0`;
function online(dir) {
  const inputFn = `const inputAt=t=> t<.65?[1,.05]: t<1.75?[-.15,${dir}]:[1,${dir * .1}];`;
  const dry = nodeSim({seed, land: 1, ai: 0, monsters: 0}); dry.ev(ini);
  const sent = dry.json(`(()=>{${inputFn}
    NSY.ct=0;NSY.dct=0;NSY.q=0;NSY.inT=0;NSY.lastIn=null;NSY.pr=null;NSY.vis=[0,0,0];NSY.sent=new Map();NSY.W=new Map();NSY.st={corr:[],snap:0};NSY.mute=0;
    const out=[];Net.send=(t,d)=>{if(t=='in')out.push({q:d.q,I:{mx:d.I.mx,mz:d.I.mz,run:1,yaw:d.I.yaw,pitch:0}})};const me=G.me;
    NSY.W.set(me.id,{p:[...me.pos],v:[0,0,0],yaw:me.yaw,g:1});
    for(let f=0;f<330;f++){const dt=1/60;NSY.dct=dt;NSY.ct+=dt;const v=inputAt(f/60);const I={mx:v[0],mz:v[1],run:1,yaw:me.look,pitch:0};nsOwn(me,I,dt);nsSendIn(dt,I)}
    return {out,sent:[...NSY.sent.entries()]}})()`);
  const H = nodeSim({seed, land: 1, ai: 0, monsters: 0}); H.ev(ini);
  const snaps = H.json(`(()=>{const sent=${JSON.stringify(sent.out)}, cm=${JSON.stringify(Object.fromEntries(sent.sent))};const qs=sent.map(x=>({q:x.q,I:x.I,due:cm[x.q]+${lat}+${B}}));
    let activeI={mx:0,mz:0},activeQ=0,iqT=0;const snaps=[];
    for(let f=0;f<180;f++){const t=f/30;let ch=1;while(ch){ch=0;for(const s of qs)if(!s.ap&&s.due<=t+1e-9){s.ap=1;activeI=s.I;activeQ=s.q;iqT=s.due;ch=1}}
      __frame(1/30,{...activeI,yaw:G.me.look,pitch:0});snaps.push({send:t+.0333,iq:activeQ,ia:Math.round((t+.0333-iqT)*1000)/1000,p:[...G.me.pos],v:[...G.me.vel],g:1})}
    return snaps})()`);
  const C = nodeSim({seed, land: 1, ai: 0, monsters: 0}); C.ev(ini); C.ev(`window.__SN=${JSON.stringify(snaps)};0`);
  const res = C.json(`(()=>{${inputFn}
    NSY.ct=0;NSY.dct=0;NSY.q=0;NSY.inT=0;NSY.lastIn=null;NSY.pr=null;NSY.vis=[0,0,0];NSY.sent=new Map();NSY.W=new Map();NSY.st={corr:[],snap:0};NSY.mute=0;Net.send=()=>{};
    const snaps=window.__SN;let ix=0;const me=G.me;NSY.W.set(me.id,{p:[...me.pos],v:[0,0,0],yaw:me.yaw,g:1});const track=[];
    for(let f=0;f<330;f++){const t=f/60,dt=1/60;NSY.dct=dt;NSY.ct+=dt;
      while(ix<snaps.length&&snaps[ix].send+${lat}<=t+1e-9){const w=snaps[ix++];NSY.W.set(me.id,w);nsReconcile(me,w)}
      const v=inputAt(t);const I={mx:v[0],mz:v[1],run:1,yaw:me.look,pitch:0};nsOwn(me,I,dt);nsSendIn(dt,I);
      track.push({x:me.pos[0],z:me.pos[2],vx:me.vel[0],vz:me.vel[2]})}
    return {track,corr:NSY.st.corr,max:Math.max(0,...NSY.st.corr),snaps:NSY.st.snap}})()`);
  let rev = 0, minc = 99;
  for (let i = 0; i < res.track.length; i++) {
    const b = res.track[i], a = res.track[i - 1];
    minc = Math.min(minc, Math.hypot(b.x - tx, b.z - tz) - (tr + .3));
    if (a && Math.hypot(a.vx, a.vz) > .4 && Math.hypot(b.vx, b.vz) > .4 && a.vx * b.vx + a.vz * b.vz < 0) rev++;
  }
  return {rev, minc, n: res.corr.length, avg: res.corr.reduce((a, b) => a + b, 0) / Math.max(1, res.corr.length), max: res.max, snaps: res.snaps};
}
for (const dir of [1, -1]) {
  const r = online(dir);
  ok(r.rev === 0, `online, side ${dir > 0 ? 'left' : 'right'}: predicted walk never reverses (${r.rev})`);
  ok(r.minc > .01, `  never pulled into the trunk (closest ${r.minc.toFixed(3)} m clear)`);
  ok(r.avg < .035 && r.max < .09, `  corrections small, no rubber-band (avg ${r.avg.toFixed(3)} m, worst ${r.max.toFixed(3)} m, ${r.n} checks)`);
  ok(r.snaps === 0, '  no snap teleports');
}
console.log(fails ? fails + ' FAILED' : 'tree walk ok');
process.exit(fails ? 1 : 0);
