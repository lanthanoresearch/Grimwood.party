// Grabs, tears and deaths, frame by frame, over many seeded runs (the ragdoll uses random numbers, so one run
// can look fine while another snaps). For each case and seed it records the victim's bones every frame at 60 fps
// and reports the worst single-frame movement of any bone and the worst second difference (a snap), split into
// while held / pinned and after death, plus "pops": a joint of a dead body jumping up more than 8 cm in one frame
// while the pelvis does not rise (the knee tenting up on a corpse).
// Usage: node scripts/test-grabs.mjs [only=grab0,grab1,grab2,claw,shot,bled] [seeds=1-6] [secs=6] [rec=1] [out=.shots-gp/grabs]
// rec=1 writes OUT/<case>-<seed>.json for scripts/grab-strip.py (side-view stick strips).
import {boot as bootB} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
/* node=1: run the logic in Node without a browser (lib-node-game), much lighter; pictures need the browser */
const boot = process.argv.includes('node=1') ? bootNode : bootB;
import {writeFileSync, mkdirSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'grab0,grab1,grab2,claw,shot,bled').split(','), OUT = arg('out', '.shots-gp/grabs'), SECS = +arg('secs', 6), REC = !!arg('rec', '');
const sr = arg('seeds', '1-6').split('-').map(Number), SEEDS = []; for (let s = sr[0]; s <= (sr[1] ?? sr[0]); s++) SEEDS.push(s);
mkdirSync(OUT, {recursive: true});
const CASES = {
  shot: `h.fallK=[0,0,0];h.vel=[1,0,.5];shotPerson(h,'torso',200,m)`,
  head: `shotPerson(h,'head',200,m)`,
  claw: `h.fallK=[2.4,.3,1.2];h.vel=[3,1.4,1];h.ground=false;blowTo(h,300,m,'claw')`,
  bled: `h.wound=[0,0,1,0];h.life=1;h.limb=[1,1,0,1]`,
  grab0: `grab(0)`, grab1: `grab(1)`, grab2: `grab(2)`,
};
let g = null;
const fresh = async () => { for (let i = 0; ; i++) { if (g) try { await g.close() } catch {} ; g = null; try { g = await boot({out: OUT, role: 'h', w: 320, h: 200, seed: 7}); await g.E(`window.__NOPOST=1;0`); return } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)) } } };
await fresh();
const res = {};
for (const name of ONLY) for (const seed of SEEDS) for (let tries = 0; tries < 6; tries++) try {
  await g.E(`(()=>{__seed(${seed * 977});const h=G.me,m=G.ents.find(x=>x.mon);for(const e of G.ents)if(e!==h&&e!==m){e.pos=[e.pos[0]+80,0,e.pos[2]+80];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
    Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],dz:0,bal:0,daze:0,kst:0,torn:0,tornG:0,headless:0,frozen:0,deadT:0,vel:[0,0,0],ground:true,by:null,an:null,gore:0,fallK:null,how:null});
    h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};refreshHold(h);
    h.rig.rag=null;h.rig.first=1;h.yaw=0;h.pos=[h.pos[0],0,h.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);
    m.ai=null;Object.assign(m,{state:'ok',anim:null,vic:null,vel:[0,0,0],yaw:Math.PI});m.pos=[h.pos[0],0,h.pos[2]+1.55];m.pos[1]=terrainH(m.pos[0],m.pos[2]);
    window.grab=kv=>{const H=h;m.vic=H.id;H.by=m.id;H.esc=0;H.sc=.12;m.kv=kv;m.fatal=false;setState(m,'kill');m.anim={n:'kill',t:0,len:kv==2?4.2:3.7};setState(H,kv==2?'pinned':'held');H.deadDir=-1;H.anim=null;H.vel=[0,0,0];m.kp=[...H.pos]};
    for(let i=0;i<20;i++){T0+=1/60;__aim();logic(1/60)}window.__P0=[...h.pos];window.__F=[];return 0})()`);
  await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);${CASES[name]};return 0})()`);
  for (let s = 0; s < SECS; s += .5) await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);for(let i=0;i<30;i++){T0+=1/60;logic(1/60);const W=h.rig.w,B={};for(const q in W)if(Array.isArray(W[q])&&W[q].length==3&&/^(pel|spi|che|nec|hea|sh|el|wr|ha|hi|kn|an|ba)/.test(q))B[q]=[...W[q]];const MB={};for(const q of ['haL','haR','hea','pel'])if(m.rig.w[q])MB[q]=[...m.rig.w[q]];__F.push({t:+(__F.length/60).toFixed(3),st:h.state,ms:m.state,B,MB,P0:__P0})}return 0})()`);
  const r = await g.E(`(()=>{const F=__F,d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),J=(a,b,c)=>Math.hypot(a[0]-2*b[0]+c[0],a[1]-2*b[1]+c[1],a[2]-2*b[2]+c[2]);
    const o={held:{mv:0,mvK:'',mvAt:0,jk:0,jkK:'',jkAt:0},dead:{mv:0,mvK:'',mvAt:0,jk:0,jkK:'',jkAt:0},pop:0,popK:'',popAt:0,deadAt:null,restY:null};
    for(let i=2;i<F.length;i++){const a=F[i],b=F[i-1],c=F[i-2];const S=a.st=='dead'?o.dead:o.held;if(a.st=='dead'&&o.deadAt==null)o.deadAt=a.t;
      for(const q in a.B){if(!b.B[q]||!c.B[q])continue;const m=d(a.B[q],b.B[q]),j=J(a.B[q],b.B[q],c.B[q]);if(m>S.mv){S.mv=m;S.mvK=q;S.mvAt=a.t}if(j>S.jk){S.jk=j;S.jkK=q;S.jkAt=a.t}
        if(a.st=='dead'&&b.st=='dead'){const up=(a.B[q][1]-b.B[q][1])-Math.max(0,a.B.pel[1]-b.B.pel[1]);if(up>o.pop){o.pop=up;o.popK=q;o.popAt=a.t}}}}
    const c=x=>+(x*100).toFixed(1);for(const k of['held','dead']){o[k].mv=c(o[k].mv);o[k].jk=c(o[k].jk)}o.pop=c(o.pop);return JSON.stringify(o)})()`);
  res[name + '-' + seed] = JSON.parse(r);
  console.log(name, seed, r);
  if (REC) writeFileSync(`${OUT}/${name}-${seed}.json`, await g.E(`JSON.stringify(__F)`));
  break;
} catch (err) { console.log('retry', name, String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 15000)); await fresh() }
await g.close();
/* summary: worst per case over all seeds */
const W = {};
for (const [k, v] of Object.entries(res)) { const c = k.replace(/-\d+$/, ''); const w = W[c] || (W[c] = {heldMv: 0, heldJk: 0, deadMv: 0, deadJk: 0, pop: 0}); w.heldMv = Math.max(w.heldMv, v.held.mv); w.heldJk = Math.max(w.heldJk, v.held.jk); w.deadMv = Math.max(w.deadMv, v.dead.mv); w.deadJk = Math.max(w.deadJk, v.dead.jk); w.pop = Math.max(w.pop, v.pop) }
console.log('worst (cm per frame):', JSON.stringify(W));
