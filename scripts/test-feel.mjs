// Feel test: scripted movement scenarios for the local person, judged by numbers and by frame sequences.
// Walk or run off drops of 20 cm, 50 cm, 1 m, 2 m (an invisible test block under the feet), step into a hole,
// cross rough ground, make sharp turns at a run, bump into a teammate, stop from a sprint.
// Per scenario it reports: balance lost, whether the person fell, the worst single-frame jerk of the root and
// of every tracked bone (second difference of position, so steady motion does not count, only snaps), and
// how far planted feet slid while they were planted.
// Usage: node scripts/test-feel.mjs [role=m for the creature] [only=a,b] [shots=1] [rec=1] [dump=a,b] [out=.shots-gp/feel]
import {boot as bootB} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
/* node=1: run the logic in Node without a browser (lib-node-game), much lighter; pictures need the browser */
const boot = process.argv.includes('node=1') ? bootNode : bootB;
import {mkdirSync, writeFileSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ROLE = arg('role', 'h'), DUMP = arg('dump', ''), REC = !!arg('rec', ''), ONLY = arg('only', DUMP), SHOTS = !!arg('shots', ''), OUT = arg('out', '.shots-gp/feel'), DBG = arg('dbg', '');
let g = null;
const fresh = async () => { for (let i = 0; ; i++) { if (g) try { await g.close() } catch {} ; g = null; try { g = await boot({out: OUT, role: ROLE, w: 520, h: 390}); await g.E(`window.__NOPOST=1;0`); return } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)) } } };

/* a scenario: setup (JS with h = G.me, B = the test block helper), then a list of [seconds, input] segments.
   input: {f: forward 0..1, run, yaw: direction (radians, relative to the start yaw), jump} */
const SC = {
  drop20: {set: `B.block(.2)`, seg: [[2.2, {f: 1}]]},
  drop50: {set: `B.block(.5)`, seg: [[2.4, {f: 1}]]},
  drop1m: {set: `B.block(1)`, seg: [[2.6, {f: 1}]]},
  drop2m: {set: `B.block(2)`, seg: [[3.2, {f: 1}]]},
  run1m: {set: `B.block(1,6)`, seg: [[2.6, {f: 1, run: 1}]]},
  run2m: {set: `B.block(2,6)`, seg: [[3, {f: 1, run: 1}]]},
  hole: {set: `B.hole(.6,1.1)`, seg: [[3, {f: 1}]]},
  log: {set: `B.log(.35)`, seg: [[3, {f: 1}]]},
  rough: {set: `B.rough()`, seg: [[3.5, {f: 1, run: 1}]]},
  turns: {set: ``, seg: [[1.6, {f: 1, run: 1}], [.9, {f: 1, run: 1, yaw: 1.6}], [.9, {f: 1, run: 1, yaw: -1.4}], [.9, {f: 1, run: 1, yaw: 3.1}], [.6, {}]]},
  stop: {set: ``, seg: [[2.2, {f: 1, run: 1}], [1.6, {}]]},
  bump: {set: `B.mate(4)`, seg: [[2.4, {f: 1, run: 1}], [1, {}]]},
  idle: {set: ``, seg: [[3, {}]]},
  startwalk: {set: ``, seg: [[.6, {}], [1.6, {f: 1}], [1.2, {}]]},
};
const res = {};
await fresh();
for (const [name, sc] of Object.entries(SC)) {
  if (ONLY && !ONLY.split(',').includes(name)) continue;
  for (let tries = 0; tries < 4; tries++) { try { await run(name, sc); break } catch (err) { console.log('retry', name, String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 15000)); await fresh() } }
}
await g.close();
console.log(JSON.stringify(res, null, 1));

async function run(name, sc) {
  /* everyone else far away, a clean healthy person on flat ground, the test geometry under them */
  await g.E(`(()=>{const h=G.me;if(!window.__S0)window.__S0=surf;surf=__S0;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
    if(h.mon)Object.assign(h,{state:'ok',st:0,life:h.maxLife,vel:[0,0,0],wv:[0,0],ground:true,stag:0,offEdge:0,anim:null,charge:0});else Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],dz:0,bal:0,daze:0,vel:[0,0,0],wv:[0,0],ground:true,stum:0,land:0,en:enMax(h),tired:false,fl:0,bmp:0,offEdge:0});
    h.rig.rag=null;h.rig.first=1;h.yaw=0;h.look=0;IN.yaw=0;IN.pitch=-.1;IN.d={};IN.st=0;
    /* find flat-ish open ground near the start */
    let best=null;for(let i=0;i<400&&!best;i++){const x=h.pos[0]+(i%20-10)*3,z=h.pos[2]+(Math.floor(i/20)-10)*3;let ok=1,y0=terrainH(x,z);for(let d=-2;d<=14&&ok;d+=.5)for(const s of[-1,0,1]){const y=__S0(x+s*.6,z+d,y0+3);if(Math.abs(y-y0)>.5||collide([x+s*.6,y,z+d],.4)&&collide.n)ok=0}if(ok)best=[x,z]}
    if(best){h.pos=[best[0],terrainH(best[0],best[1]),best[1]]}
    const O=[...h.pos],TH=(x,z)=>terrainH(x,z);
    /* test geometry: an invisible block you start on, a hole, a log, rough ground */
    window.B={O,
      block:(H,L=3)=>{const top=O[1]+H;surf=(x,z,y)=>{const s=__S0(x,z,y);if(Math.abs(x-O[0])<3&&z>O[2]-3&&z<O[2]+L&&(y==null||y>top-.45))return Math.max(s,top);return s};h.pos[1]=top},
      hole:(D,W)=>{surf=(x,z,y)=>{const s=__S0(x,z,y);if(Math.abs(x-O[0])<1.5&&z>O[2]+2.5&&z<O[2]+2.5+W)return s-D;return s}},
      log:(H)=>{surf=(x,z,y)=>{const s=__S0(x,z,y);if(Math.abs(x-O[0])<.18&&z>O[2]-1&&z<O[2]+3.5&&(y==null||y>s+H-.4))return s+H;return s};h.pos[1]=__S0(O[0],O[2])+H},
      rough:()=>{surf=(x,z,y)=>{const s=__S0(x,z,y);const b=Math.max(0,Math.sin(x*5.3)*Math.sin(z*4.1+1))*.14+Math.max(0,Math.sin(z*2.3+x*.7)-.82)*.5;return s+b}},
      mate:(d)=>{const o=G.ents.find(x=>!x.mon&&x!==h);o.pos=[O[0]+.15,0,O[2]+d];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0];o.state='ok';o.yaw=Math.PI/2;o.rig.first=1;if(o.ai){o.ai.gone=0;o.aiOff=1}window.__mate=o}};
    ${sc.set};h.rig.first=1;for(let i=0;i<30;i++){T0+=1/60;__aim();logic(1/60)}window.__F=[];return 0})()`);
  /* drive the input frame by frame, recording what the eye would see */
  let t = 0, k = 0;
  if (SHOTS) mkdirSync(`${OUT}/${name}`, {recursive: true});
  for (const [dur, inp] of sc.seg) {
    const n = Math.round(dur * 60);
    for (let j = 0; j < n; j += 6) {
      const m = Math.min(6, n - j);
      await g.E(`(()=>{const h=G.me,K=['pel','che','hea','haL','haR','anL','anR','baL','baR','knL','knR','elL','elR','hiL','hiR','shL','shR'];for(let f=0;f<${m};f++){IN.d={fwd:${inp.f ? 1 : 0},run:${inp.run ? 1 : 0}};IN.yaw=${inp.yaw || 0};if(window.__mate){__mate.vel=[0,0,0]}
        T0+=1/60;__aim();logic(1/60);const W=h.rig.w;const fr={t:G.t,st:h.state,p:[...h.pos],y:h.yaw,bal:h.bal||0,g:h.ground?1:0,v:Math.hypot(h.vel[0],h.vel[2]),B:{},ft:h.rig.ft.map(F=>[F.s,F.p[0],F.p[2],F.p[1],F.gs,F.ty,F.cu?1:0,F.mvs?1:0,F.pit]),air:+(h.rig.air||0).toFixed(2),aT:+(h.rig.airT||0).toFixed(2),ph:+h.rig.ph.toFixed(3),land:+(h.land||0).toFixed(2),rz:[h.rig.rz||0,h.rig.drop||0,h.rig.hy]${DBG ? `,x:(()=>{try{return ${DBG}}catch(e){return String(e)}})()` : ''}};for(const q of K)if(W[q])fr.B[q]=[...W[q]];__F.push(fr)}return 0})()`);
      t += m / 60;
      if (SHOTS && (k++ % 2 == 0)) {
        await g.camAt(`add(G.me.rig.w.pel||G.me.pos,[0,.1,0])`, `${(inp.yaw || 0)}+1.75`, 4.2, .5, -.12);
        await g.tick(1, .0001);
        await g.shot(`${name}/f${String(Math.round(t * 100)).padStart(4, '0')}`);
      }
    }
  }
  /* the numbers */
  const r = await g.E(`(()=>{const F=__F,J=(a,b,c)=>Math.hypot(a[0]-2*b[0]+c[0],a[1]-2*b[1]+c[1],a[2]-2*b[2]+c[2]);let root=0,rootAt=0,bone=0,boneK='',boneAt=0,slip=0,maxBal=0,fell=0,sink=0,sinkAt='',flo=0;
    for(let i=2;i<F.length;i++){const a=F[i],b=F[i-1],c=F[i-2];const jr=J(a.p,b.p,c.p);if(jr>root){root=jr;rootAt=a.t}
      for(const q in a.B)if(b.B[q]&&c.B[q]){const j=J(a.B[q],b.B[q],c.B[q]);if(j>bone){bone=j;boneK=q;boneAt=a.t}}
      for(let s=0;s<2;s++){if(a.ft[s][0]<0&&b.ft[s][0]<0&&a.st=='ok'&&b.st=='ok'&&a.air<.05&&b.air<.05){slip=Math.max(slip,Math.hypot(a.ft[s][1]-b.ft[s][1],a.ft[s][2]-b.ft[s][2]))}}
      maxBal=Math.max(maxBal,a.bal);if(a.st=='down')fell=1}
    /* planted feet vs the ground under them */
    for(const a of F){if(a.st!='ok'||!a.g)continue;for(const S of['L','R']){const ba=a.B['ba'+S];if(!ba)continue;const gy=surf(ba[0],ba[2],ba[1]+.5);const d=ba[1]-gy-(G.me.mon?MJ.baL[1]:HJ.baL[1]*((G.me.ap&&G.me.ap.h)||1));if(d<sink){sink=d;sinkAt=a.t+':'+S}}}
    const r3=x=>+x.toFixed(4);return{frames:F.length,fell,maxBal:r3(maxBal),rootJerk_cm:r3(root*100),rootAt:r3(rootAt),boneJerk_cm:r3(bone*100),boneK,boneAt:r3(boneAt),footSlipPerFrame_cm:r3(slip*100),footBelowGround_cm:r3(sink*100),sinkAt,endSpeed:r3(F[F.length-1].v)}})()`);
  res[name] = r;
  /* rec=1: keep every frame's bones for scripts/feel-strip.py, which draws them as stick figures */
  if (REC) { mkdirSync(OUT, {recursive: true}); writeFileSync(`${OUT}/${name}.json`, await g.E(`JSON.stringify(__F.map(a=>({t:a.t,st:a.st,g:a.g,p:a.p,B:a.B,ft:a.ft,rz:a.rz,x:a.x})))`)) }
  if (DUMP) console.log((await g.E(`__F.map((a,i)=>{const gb=S=>a.B["ba"+S]?(a.B["ba"+S][1]-surf(a.B["ba"+S][0],a.B["ba"+S][2],a.B["ba"+S][1]+.5)).toFixed(2):"";const b=__F[i-1],c=__F[i-2];if(!c)return'';let j=0,jk='';for(const q in a.B)if(b.B[q]&&c.B[q]){const v=Math.hypot(a.B[q][0]-2*b.B[q][0]+c.B[q][0],a.B[q][1]-2*b.B[q][1]+c.B[q][1],a.B[q][2]-2*b.B[q][2]+c.B[q][2]);if(v>j){j=v;jk=q}}return [i,a.st,'g'+a.g,'air'+a.air,'aT'+a.aT,'y'+a.p[1].toFixed(3),'z'+a.p[2].toFixed(2),'v'+a.v.toFixed(2),'bal'+a.bal.toFixed(2),'ph'+a.ph,'land'+a.land,'jerk'+(j*100).toFixed(1)+jk,'ft',a.ft.map(f=>f[0].toFixed(2)+'@'+f[1].toFixed(2)+','+f[3].toFixed(2)+','+f[2].toFixed(2)).join(' '),"gb",gb("L"),gb("R"),'baL',a.B.baL&&a.B.baL[1].toFixed(2),'pel',a.B.pel[1].toFixed(2),'DL',['L','R'].map(S=>a.B['hi'+S]&&a.B['an'+S]?(Math.hypot(...a.B['hi'+S].map((v,j)=>v-a.B['an'+S][j]))/((G.me.rig.l[2]+G.me.rig.l[3])*(G.me.rig.k||1))).toFixed(3):'').join('/')].join(' ')}).join('\\n')`)));
  console.log(name, JSON.stringify(r));
}
