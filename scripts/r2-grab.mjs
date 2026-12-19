// review probe (logic only): record victim + monster bones frame by frame for death/grab cases. node scripts/r2-grab.mjs only=grab0,grab1,grab2
import {boot} from './lib-gp.mjs';
import {writeFileSync, mkdirSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'grab2,grab0,grab1,shot,claw,bled').split(','), OUT = arg('out', '.shots-r2/grab'), SECS = +arg('secs', 7);
mkdirSync(OUT, {recursive: true});
const CASES = {
  shot: `h.fallK=[0,0,0];h.vel=[1,0,.5];shotPerson(h,'torso',200,m)`,
  head: `shotPerson(h,'head',200,m)`,
  claw: `h.fallK=[2.4,.3,1.2];h.vel=[3,1.4,1];h.ground=false;blowTo(h,300,m,'claw')`,
  bled: `h.wound=[0,0,1,0];h.life=1;h.limb=[1,1,0,1]`,
  grab0: `grab(0)`, grab1: `grab(1)`, grab2: `grab(2)`,
};
let g = null;
const fresh = async () => { for (let i = 0; ; i++) { if (g) try { await g.close() } catch {} ; g = null; try { g = await boot({out: OUT, role: 'h', w: 320, h: 200}); await g.E(`window.__NOPOST=1;0`); return } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)) } } };
await fresh();
for (const name of ONLY) for (let tries = 0; tries < 6; tries++) try {
  await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);for(const e of G.ents)if(e!==h&&e!==m){e.pos=[e.pos[0]+80,0,e.pos[2]+80];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
    Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],dz:0,bal:0,daze:0,kst:0,torn:0,tornG:0,headless:0,frozen:0,deadT:0,vel:[0,0,0],ground:true,by:null,an:null,gore:0});
    h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};refreshHold(h);
    h.rig.rag=null;h.rig.first=1;h.yaw=0;h.pos=[h.pos[0],0,h.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);
    m.ai=null;Object.assign(m,{state:'ok',anim:null,vic:null,vel:[0,0,0],yaw:Math.PI});m.pos=[h.pos[0],0,h.pos[2]+1.55];m.pos[1]=terrainH(m.pos[0],m.pos[2]);
    window.grab=kv=>{const H=h;m.vic=H.id;H.by=m.id;H.esc=0;H.sc=.12;m.kv=kv;m.fatal=false;setState(m,'kill');m.anim={n:'kill',t:0,len:kv==2?4.2:3.7};setState(H,kv==2?'pinned':'held');H.deadDir=-1;H.anim=null;m.kp=[...H.pos]};
    for(let i=0;i<20;i++){T0+=1/60;__aim();logic(1/60)}window.__P0=[...h.pos];window.__F=[];return 0})()`);
  await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);${CASES[name]};return 0})()`);
  for (let s = 0; s < SECS; s += .5) await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);for(let i=0;i<30;i++){T0+=1/60;logic(1/60);const W=h.rig.w,B={};for(const q in W)if(Array.isArray(W[q])&&W[q].length==3)B[q]=W[q].map(v=>+(v-0).toFixed(4));const MB={};for(const q of ['haL','haR','hea','pel'])if(m.rig.w[q])MB[q]=[...m.rig.w[q]];__F.push({t:+(__F.length/60).toFixed(3),st:h.state,ms:m.state,B,MB,P0:__P0})}return 0})()`);
  writeFileSync(`${OUT}/${name}.json`, await g.E(`JSON.stringify(__F)`));
  console.log('done', name);
  break;
} catch (err) { console.log('retry', name, String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 15000)); await fresh() }
await g.close();
