// The helicopter and the woods (54h-heli; owner messages 410, 411), in Node:
// - whoever its light finds in the open away from the flares it keeps in its light, and takes them from there, and that is luck: the flares are the sure way;
// - a monster waiting by the flares with nobody there: it does not hang about, and looks over the woods; somebody at the flares is still fetched;
// - having taken somebody it goes, and does not wait about for people who are not really coming; somebody elsewhere with a light does not keep it from the flares.
// Usage: node scripts/test-heli-woods.mjs
import {nodeSim} from './lib-node-sim.mjs';
import {Worker, isMainThread, workerData} from 'node:worker_threads'; import {fileURLToPath} from 'node:url';
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (x != null ? '   (' + x + ')' : '')); if (!c) bad++ };
const night = (seed, land) => { const S = nodeSim({seed, land, ai: 0, rand: 5, hunters: 5}); S.ev(`G.setup.mode='reach';G.setup.flares=2;modeStart(G.setup);G.len=1e9;window.__H=hunters();window.__f=heliSite(curStage().T[0]).f;
  for(const m of monsters()){m.ai=null;m.pos=[0,terrainH(0,0),0]}window.__put=(e,p,lit)=>{setState(e,'ok');e.ai=null;e.out=0;e.left=0;e.life=100;e.hsn=0;e.pos=[p[0],terrainH(p[0],p[1]),p[1]];e.vel=[0,0,0];e.lt=lit?{k:'torch',lit:1,fuel:1e6}:null;e.fh=e.tool=null};
  /* everybody in the dark of a far corner */window.__hide=()=>__H.forEach((e,i)=>{__put(e,[3+i,3],0);e.left=1});
  /* an open place d metres from the flares, seen from above */window.__open=(d,n=0)=>{for(let i=0;i<900;i++){const a=i*2.4+n,r=d+i*.06,x=__f[0]+cos(a)*r,z=__f[2]+sin(a)*r;if(rimDist(x,z)>-60||!spotOK(x,z))continue;const q=heliSite(heliBeside([r1(x),r1(z)]));if(q.y-q.f[1]>40)continue;let free=1;solids(x,z,16,c=>{for(const t of c.trees)if(hypot(t.x-x,t.z-z)<7)free=0});if(free)return[x,z]}return null};
  window.__run=(s,f)=>{const t=G.t+s;while(G.t<t){G.t+=.1;heliStep(.1);if(f&&f(G.md.hl))return G.t}return null};0`); return S };
const SEEDS = [['HWA', 0], ['HWC', 2], ['HWE', 4]], [seed, land] = isMainThread ? [] : SEEDS[workerData.i];
if (!isMainThread) {
  const S = night(seed, land);
  /* alone with a torch in the open, 130 to 300 m from the flares: found or not within five minutes, and where the rope comes down */
  const a = S.json(`(()=>{const e=__H[0],R=[];for(let k=0;k<14;k++){const p=__open(130+k*12,k);if(!p)continue;__hide();G.md.hl=null;G.t=k*700;__put(e,p,1);const t0=G.t,t=__run(300,h=>h.up.length),h=G.md.hl;R.push(t?[round(t-t0),h.i,dist2(heliPlace(h.i).f,e.pos)]:0)}return R})()`);
  const hit = a.filter(Boolean); ok(a.length >= 8 && hit.every(x => x[1] == 9 && x[2] < 9), `${seed}: found in the open with a light, it takes them from there: ${hit.length} of ${a.length} within five minutes`, JSON.stringify(a)); ok(hit.length > 0 && hit.length <= a.length * .8, `${seed}: which is luck`);
  /* and in the dark there: (nearly) never */
  const b = S.json(`(()=>{const e=__H[0];let n=0;for(let k=0;k<5;k++){const p=__open(130+k*20,k);if(!p)continue;__hide();G.md.hl=null;G.t=k*700;__put(e,p,0);if(__run(240,h=>h.up.length))n++}return n})()`); ok(b <= 1, `${seed}: without one hardly ever`, b + ' of 5');
  /* a monster by the flares */
  const c = S.json(`(()=>{const m=monsters()[0],w=(mon)=>{__hide();G.md.hl=null;G.t=5e3;m.pos=mon?[__f[0]+12,terrainH(__f[0]+12,__f[2]),__f[2]]:[0,terrainH(0,0),0];let n=0,all=0;__run(900,h=>{all++;if(h.i==0&&(h.k=='look'||h.k=='hover'))n++;return 0});return n/all};const free=w(0),guard=w(1);
    /* and somebody there all the same */const e=__H[0];__put(e,[__f[0]+2,__f[2]],1);const t=G.t,u=__run(240,h=>h.up.length);m.pos=[0,terrainH(0,0),0];return{free,guard,got:u&&round(u-t)}})()`);
  ok(c.guard < c.free * .6 && c.guard > 0, `${seed}: a monster waits at the flares: it is there ${(c.guard * 100).toFixed(0)} % of the time, not ${(c.free * 100).toFixed(0)} %`); ok(c.got && c.got < 200, `${seed}: and still fetches whoever comes to them`, c.got + ' s');
  /* one is taken, another stands 45 m off and does not come */
  const d = S.json(`(()=>{const [e,o]=__H;__hide();G.md.hl=null;G.t=2e4;__put(e,[__f[0]+2,__f[2]],1);const esc=escape;escape=x=>{x.out=1};const t0=__run(300,h=>h.ab.length);__put(o,[__f[0]+20,__f[2]+12],0);const t1=__run(60,h=>h.k=='fly');escape=esc;return t1&&t1-t0})()`); ok(d && d < 9, `${seed}: with somebody aboard it goes at once`, d && d.toFixed(1) + ' s');
  /* five with lights all about, one at the flares */
  const g = S.json(`(()=>{const W=[];for(let k=0;k<5;k++){__hide();G.md.hl=null;G.t=3e4+k*900;const L=__H;L.slice(1).forEach((e,i)=>{const p=__open(100+i*25,k*3+i);if(p)__put(e,p,1)});__run(60+k*17);const t=G.t;__put(L[0],[__f[0]+2,__f[2]+1],1);__run(400,h=>h.up.some(x=>x[0]==L[0].id));W.push(round(G.t-t))}return W})()`); ok(Math.max(...g) < 260, `${seed}: with people and lights all over the woods, whoever waits at the flares is still fetched`, g + ' s');
  process.exitCode = bad ? 1 : 0;
} else {
  const r = await Promise.all(SEEDS.map((_, i) => new Promise(r => { const w = new Worker(fileURLToPath(import.meta.url), {workerData: {i}}); w.on('exit', r); w.on('error', e => { console.log('FAIL ' + e.stack); r(1) }) }))); const n = r.filter(Boolean).length; console.log(n ? n + ' FAILED' : 'ALL GOOD'); process.exit(n ? 1 : 0);
}
