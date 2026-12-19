// Numeric settle test for deaths and knock-downs: kills (or floors) a person in every way the game can,
// steps the simulation frame by frame and measures the body. A death must collapse and come to rest:
// kinetic energy and joint speeds fall to ~0 within ~2 s and stay there (no jiggle, no "twerking"). restAt: seconds
// from death until nothing moves faster than 0.3 m/s.
// Usage: node scripts/test-settle.mjs [only=shot,claw,...] [shots=1] [out=.shots-gp/settle] [mon=1 also floor the monster]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', ''), SHOTS = arg('shots', ''), FPS = 60;
/* the test machine is shared and Chromium sometimes dies under load: reboot and carry on */
let g = null;
const fresh = async () => { for (let i = 0; ; i++) { if (g) try { await g.close() } catch {} ; g = null; try { g = await boot({out: arg('out', '.shots-gp/settle'), role: 'h', w: 480, h: 360}); await g.E(`window.__NOPOST=1;0`); return } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)) } } };
await fresh();

/* each case: JS run on h (the victim, G.me) and m (the monster) once everyone is in place */
const CASES = {
  shot: `h.fallK=[0,0,0];h.vel=[1,0,.5];shotPerson(h,'torso',200,m)`,
  head: `shotPerson(h,'head',200,m)`,
  claw: `h.fallK=[2.4,.3,1.2];h.vel=[3,1.4,1];h.ground=false;blowTo(h,300,m,'claw')`,
  bled: `h.wound=[0,0,1,0];h.life=1;h.limb=[1,1,0,1]`,
  fell: `h.pos[1]+=7;h.rig.first=1;h.ground=false;h.vel=[1.5,0,.5]`,
  water: `h.fallK=[0,0,0];killH(h,'drown')`,
  grab0: `grab(0)`, grab1: `grab(1)`, grab2: `grab(2)`,
  down: `jolt(h,1.2,[1,0,0])`,
  downback: `jolt(h,1.2,[-Math.sin(h.yaw),0,-Math.cos(h.yaw)])`,
};
const res = {};
for (const [name, js] of Object.entries(CASES)) {
  if (ONLY && !ONLY.split(',').includes(name)) continue;
  for (let tries = 0; tries < 4; tries++) { try { await runCase(name, js); break } catch (err) { console.log('retry', name, String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)); await fresh() } }
}
await g.close();
/* deaths must come to rest; knock-downs (still alive, getting up) are reported but not judged here */
const ok = Object.values(res).every(r => !r.afterDeath || r.afterDeath.ok);
console.log(ok ? 'settle ok' : 'settle FAILED');
async function runCase(name, js) {
  /* a fresh body on flat-ish ground, the monster parked next to it with its brain off */
  await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);for(const e of G.ents)if(e!==h&&e!==m){e.pos=[e.pos[0]+80,0,e.pos[2]+80];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
    Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],dz:0,bal:0,daze:0,kst:0,torn:0,tornG:0,headless:0,frozen:0,deadT:0,vel:[0,0,0],ground:true,by:null,an:null,gore:0});
    h.rig.rag=null;h.rig.first=1;h.yaw=0;h.pos=[h.pos[0],0,h.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);
    m.ai=null;Object.assign(m,{state:'ok',anim:null,vic:null,vel:[0,0,0],yaw:Math.PI});m.pos=[h.pos[0],0,h.pos[2]+1.55];m.pos[1]=terrainH(m.pos[0],m.pos[2]);
    window.grab=kv=>{const H=h;m.vic=H.id;H.by=m.id;H.esc=0;H.sc=.12;m.kv=kv;m.fatal=false;setState(m,'kill');m.anim={n:'kill',t:0,len:kv==2?4.2:3.7};setState(H,kv==2?'pinned':'held');H.deadDir=-1;H.anim=null;m.kp=[...H.pos]};
    for(let i=0;i<20;i++){T0+=1/60;logic(1/60)}return 0})()`);
  await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);${js};window.__R=[];return 0})()`);
  /* step, recording per frame: body KE (from the particles), the biggest joint move, pelvis height */
  const N = (/^grab/.test(name) ? 9.5 : 7) * FPS;
  const rows = await g.E(`(()=>{const h=G.me,out=[];let prev=null;for(let f=0;f<${N};f++){T0+=1/60;logic(1/60);
    const r=h.rig.rag,W=h.rig.w;let ke=0,vmax=0;if(r)for(const q in r.p){const a=r.p[q],b=r.o[q],v=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*90;ke+=.5*v*v/r.w[q];vmax=Math.max(vmax,v)}
    let jump=0,jk='';const cur={};for(const k of ['pel','che','hea','haL','haR','anL','anR','knL','knR','elL','elR']){if(!W[k])continue;cur[k]=[...W[k]];if(prev&&prev[k]){const d=Math.hypot(cur[k][0]-prev[k][0],cur[k][1]-prev[k][1],cur[k][2]-prev[k][2]);if(d>jump){jump=d;jk=k}}}prev=cur;
    out.push([h.state,+ke.toFixed(4),+vmax.toFixed(3),+jump.toFixed(4),jk,W.pel?+(W.pel[1]-terrainH(W.pel[0],W.pel[2])).toFixed(3):0,h.frozen?1:0,r?+r.still.toFixed(2):-1])}return out})()`);
  /* windows: per-frame joint motion (m/s) is what the eye sees */
  const win = (a, b) => { const s = rows.slice(a * FPS, b * FPS); return {ke: Math.max(...s.map(r => r[1])), mv: Math.max(...s.map(r => r[3])) * FPS} };
  const dead = rows.findIndex(r => r[0] == 'dead');
  const fz = rows.findIndex(r => r[6]);
  /* jiggle: after 2 s, count reversals of pelvis height direction bigger than 1 mm */
  let rev = 0, lastD = 0;
  for (let i = 2 * FPS + 1; i < rows.length; i++) { const d = rows[i][5] - rows[i - 1][5]; if (Math.abs(d) > .001) { if (lastD && Math.sign(d) != Math.sign(lastD)) rev++; lastD = d } }
  /* a death is judged from 2 s after it happens (a kill can take a few seconds before the body dies):
     nothing moving faster than 0.3 m/s and no bobbing up and down */
  let after = null, restAt = '-';
  /* when the body came to rest: from here on nothing moves faster than 0.3 m/s (seconds after death) */
  if (dead >= 0) { let k = rows.length; while (k > dead && rows[k - 1][3] * FPS < .3) k--; restAt = ((k - dead) / FPS).toFixed(2) }
  if (dead >= 0) { const a = dead + 2.0 * FPS, s = rows.slice(a); let rv = 0, ld = 0; for (let i = a + 1; i < rows.length; i++) { const d = rows[i][5] - rows[i - 1][5]; if (Math.abs(d) > .001) { if (ld && Math.sign(d) != Math.sign(ld)) rv++; ld = d } } after = {mv: s.length ? Math.max(...s.map(r => r[3])) * FPS : 0, rev: rv, ok: s.length > FPS && Math.max(...s.map(r => r[3])) * FPS < .3 && rv < 3} }
  res[name] = {deadAt: dead < 0 ? '-' : (dead / FPS).toFixed(2), restAt, frozenAt: fz < 0 ? '-' : (fz / FPS).toFixed(2), w0_1: win(0, 1), w1_2: win(1, 2), w2_3: win(2, 3), w3_7: win(3, 7), pelvisReversalsAfter2s: rev, afterDeath: after, final: rows[rows.length - 1].join(' ')};
  console.log(name, JSON.stringify(res[name]));
  /* dump=1: every frame (state, KE, fastest particle, biggest joint move and which, pelvis height, frozen, still) */
  if (arg('dump', '')) rows.forEach((r, i) => { if (r[3] > .05 || i % 30 == 0) console.log(name, i, (i / FPS).toFixed(2), r.join(' ')) });
  if (SHOTS) { await g.camAt(`add(G.me.rig.w.pel||G.me.pos,[0,.2,0])`, 'G.me.yaw+1.9', 2.6, .45, -.5); await g.tick(1, .0001); await g.shot(`${name}-after`) }
}
