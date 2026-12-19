// Being on the ground, low movement, falls and slopes (owner messages 64, 66, 73, 74), frame by frame.
// Scenarios (people): prone = get down, belly crawl, stop, get up; downed = knocked down, an early try that fails,
// then getting up; leg = a broken leg: down, cannot stand, a failed try, the wounded crawl; fallN = walking off an
// N metre drop (life lost, bones broken, state); slopeG = walking up (and down) a grade of G (rise per metre).
// For each it prints the worst distance any bone moves in ONE frame (cm, at 60 fps) and where, the HUD state over
// time (groundInfo), and for falls/slopes the outcome. shots=1 saves side-view frames (every 6th frame) to look at;
// rec=1 keeps every frame's bones for scripts/feel-strip.py.
// Usage: node scripts/test-ground.mjs [only=prone,downed,leg,fall3,slope6] [shots=1] [rec=1] [out=.shots-gp/ground]
import {boot as bootB} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
/* node=1: run the logic in Node without a browser (lib-node-game), much lighter; pictures need the browser */
const boot = process.argv.includes('node=1') ? bootNode : bootB;
import {mkdirSync, writeFileSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const OUT = arg('out', '.shots-gp/ground'), SHOTS = !!arg('shots', ''), REC = !!arg('rec', ''), ONLY = arg('only', ''), DBG = arg('dbg', '');
mkdirSync(OUT, {recursive: true});

/* each scenario: set-up JS (h = G.me), then segments [seconds, input]; input: f forward, run, prone, jump (pressed
   that first frame), jh (held), yaw */
const SC = {
  prone: {set: ``, seg: [[.5, {}], [1.6, {prone: 1}], [2.6, {prone: 1, f: 1}], [.9, {prone: 1}], [1.8, {}], [1, {f: 1}]]},
  downed: {set: `h.fallK=[0,.2,1.6];fall(h,'trip')`, seg: [[1.6, {}], [.05, {jump: 1}], [1.5, {}], [.05, {jump: 1, jh: 1}], [3.5, {jh: 1}], [1.2, {}]]},
  leg: {set: `breakLimb(h,3)`, seg: [[3.2, {}], [.05, {jump: 1}], [1.6, {}], [3, {f: 1}]]},
  fall1: {set: `B.block(1.5)`, seg: [[3, {f: 1}]]},
  fall3: {set: `B.block(3)`, seg: [[4, {f: 1}]]},
  fall45: {set: `B.block(4.5)`, seg: [[4, {f: 1}]]},
  fall6: {set: `B.block(6)`, seg: [[4, {f: 1}]]},
  fall9: {set: `B.block(9)`, seg: [[4, {f: 1}]]},
  fall12: {set: `B.block(12)`, seg: [[4.5, {f: 1}]]},
  flat: {set: ``, seg: [[3.5, {f: 1, run: 1}]]},
  slope3: {set: `B.ramp(.3)`, seg: [[3.5, {f: 1, run: 1}]]},
  slope6: {set: `B.ramp(.6)`, seg: [[3.5, {f: 1, run: 1}]]},
  slope9: {set: `B.ramp(.9)`, seg: [[3.5, {f: 1, run: 1}]]},
  slope12: {set: `B.ramp(1.2)`, seg: [[3.5, {f: 1, run: 1}], [1.5, {}]]},
  slopeDown12: {set: `B.ramp(-1.2)`, seg: [[3, {f: 1}]]},
};
let g = null;
const fresh = async () => { for (let i = 0; ; i++) { if (g) try { await g.close() } catch {} ; g = null; try { g = await boot({out: OUT, role: 'h', w: 560, h: 380, seed: 5}); await g.E(`window.__NOPOST=1;0`); return } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)) } } };
await fresh();
const res = {};
for (const [name, sc] of Object.entries(SC)) {
  if (ONLY && !ONLY.split(',').includes(name)) continue;
  for (let tries = 0; tries < 4; tries++) { try { await run(name, sc); break } catch (err) { console.log('retry', name, String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 15000)); await fresh() } }
}
await g.close();
console.log(JSON.stringify(res, null, 1));

async function run(name, sc) {
  await g.E(`(()=>{const h=G.me;if(!window.__S0){window.__S0=surf;window.__T0=terrainH}surf=__S0;terrainH=__T0;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
    Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],dz:0,bal:0,daze:0,vel:[0,0,0],wv:[0,0],ground:true,stum:0,land:0,en:enMax(h),tired:false,fl:0,bmp:0,offEdge:0,prone:false,crouch:false,gtf:null,lastHow:null,getup:0,gdn:0});
    h.lt={id:778,k:'torch',fuel:TORCH_T,lit:1};refreshHold(h);
    h.rig.rag=null;h.rig.first=1;h.rig.lowU=0;h.yaw=0;h.look=0;IN.yaw=0;IN.pitch=-.1;IN.d={};IN.e={};IN.st=0;INM.prone=0;
    let best=null;for(let i=0;i<400&&!best;i++){const x=h.pos[0]+(i%20-10)*3,z=h.pos[2]+(Math.floor(i/20)-10)*3;let ok=1,y0=terrainH(x,z);for(let d=-2;d<=14&&ok;d+=.5)for(const s of[-1,0,1]){const y=__S0(x+s*.6,z+d,y0+3);if(Math.abs(y-y0)>.5||collide([x+s*.6,y,z+d],.4)&&collide.n)ok=0}if(ok)best=[x,z]}
    if(best){h.pos=[best[0],terrainH(best[0],best[1]),best[1]]}
    const O=[...h.pos];
    window.B={O,
      block:(H,L=3)=>{const top=O[1]+H;surf=(x,z,y)=>{const s=__S0(x,z,y);if(Math.abs(x-O[0])<3&&z>O[2]-3&&z<O[2]+L&&(y==null||y>top-.45))return Math.max(s,top);return s};h.pos[1]=top},
      /* a ramp from 1.5 m ahead: rise G per metre (negative: down), as terrain so the slope rules see it */
      ramp:(G_)=>{const f=(x,z)=>__T0(x,z)+(z>O[2]+1.5?(z-O[2]-1.5)*G_:0);terrainH=f;/* surf reads terrainH itself */surf=__S0}};
    ${sc.set};h.rig.first=1;for(let i=0;i<20;i++){T0+=1/60;__aim();logic(1/60)}window.__F=[];window.__G=[];return 0})()`);
  let t = 0, k = 0;
  if (SHOTS) mkdirSync(`${OUT}/${name}`, {recursive: true});
  for (const [dur, inp] of sc.seg) {
    const n = Math.max(1, Math.round(dur * 60));
    for (let j = 0; j < n; j += 6) {
      const m = Math.min(6, n - j);
      await g.E(`(()=>{const h=G.me;for(let f=0;f<${m};f++){IN.d={fwd:${inp.f ? 1 : 0},run:${inp.run ? 1 : 0},jump:${inp.jh ? 1 : 0}};if(${j}==0&&f==0&&${inp.jump ? 1 : 0})IN.e.jump=1;INM.prone=${inp.prone ? 1 : 0};IN.yaw=${inp.yaw || 0};
        T0+=1/60;__aim();logic(1/60);const W=h.rig.w,B={};for(const q in W)if(Array.isArray(W[q])&&W[q].length==3&&/^(pel|spi|che|nec|hea|sh|el|wr|ha|hi|kn|an|ba)[LR]?$/.test(q))B[q]=[...W[q]];
        const gi=groundInfo(h);__F.push({t:G.t,st:h.state,p:[...h.pos],B,v:Math.hypot(h.vel[0],h.vel[2]),life:h.life,brk:[...h.brk],gi:gi?gi.k:'',lt:h.lt?h.lt.k:'',lu:h.rig.lowU||0${DBG ? `,x:(()=>{try{return ${DBG}}catch(e){return String(e)}})()` : ''}})}return 0})()`);
      t += m / 60;
      if (SHOTS && (k++ % 2 == 0)) {
        await g.camAt(`add(G.me.rig.w.pel||G.me.pos,[0,.05,0])`, `1.75`, 3.4, .55, -.2);
        await g.tick(1, .0001);
        await g.shot(`${name}/f${String(Math.round(t * 100)).padStart(4, '0')}`);
      }
    }
  }
  const r = await g.E(`(()=>{const F=__F,d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);let mv=0,mvK='',mvAt=0,root=0;
    for(let i=1;i<F.length;i++){const a=F[i],b=F[i-1];root=Math.max(root,d(a.p,b.p));for(const q in a.B)if(b.B[q]){const m=d(a.B[q],b.B[q]);if(m>mv){mv=m;mvK=q;mvAt=+(a.t-F[0].t).toFixed(2)}}}
    /* HUD states in order, with when each began */
    const gs=[];for(const a of F)if(!gs.length||gs[gs.length-1][0]!=a.gi)gs.push([a.gi,+(a.t-F[0].t).toFixed(2)]);
    const sts=[];for(const a of F)if(!sts.length||sts[sts.length-1][0]!=a.st)sts.push([a.st,+(a.t-F[0].t).toFixed(2)]);
    const L=F[F.length-1],z0=F[0].p[2];
    return{maxBoneMove_cm:+(mv*100).toFixed(1),bone:mvK,at:mvAt,maxRootMove_cm:+(root*100).toFixed(1),states:sts,hud:gs,lifeLost:+(F[0].life-L.life).toFixed(1),brk:L.brk,torch:L.lt,distZ:+(L.p[2]-z0).toFixed(2),rise:+(L.p[1]-F[0].p[1]).toFixed(2),endSpeed:+L.v.toFixed(2)}})()`);
  res[name] = r;
  console.log(name, JSON.stringify(r));
  if (REC) writeFileSync(`${OUT}/${name}.json`, await g.E(`JSON.stringify(__F.map(a=>({t:a.t,st:a.st,g:1,p:a.p,B:a.B,x:a.x})))`));
}
