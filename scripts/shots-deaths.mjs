// Film strips of deaths and grabs, rendered: the same cases as test-settle.mjs, a shot at set times after the
// start, from the side, at night with a light on the body. Judge by eye: no snap into the monster's hands or
// onto the ground, a believable collapse, and a body that then lies still.
// Usage: node scripts/shots-deaths.mjs [only=grab2,grab0,shot,claw] [t=0,.1,.25,.5,1,1.5,2.5,4] [out=.shots-gp/deaths]
// Writes one PNG per shot and a strip per case (<case>-strip.png, needs python3 with PIL).
import {boot} from './lib-gp.mjs';
import {execFileSync} from 'node:child_process';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'grab2,grab0,shot,claw').split(','), TS = arg('t', '0,.1,.25,.5,1,1.5,2.5,4').split(',').map(Number), OUT = arg('out', '.shots-gp/deaths');
const CASES = {
  shot: `h.fallK=[0,0,0];h.vel=[1,0,.5];shotPerson(h,'torso',200,m)`,
  head: `shotPerson(h,'head',200,m)`,
  claw: `h.fallK=[2.4,.3,1.2];h.vel=[3,1.4,1];h.ground=false;blowTo(h,300,m,'claw')`,
  bled: `h.wound=[0,0,1,0];h.life=1;h.limb=[1,1,0,1]`,
  grab0: `grab(0)`, grab1: `grab(1)`, grab2: `grab(2)`,
};
let g = null;
const fresh = async () => { for (let i = 0; ; i++) { if (g) try { await g.close() } catch {} ; g = null; try { g = await boot({out: OUT, role: 'h', w: 480, h: 320, day: false}); await g.E(`window.__NOPOST=1;0`); return } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)) } } };
await fresh();
for (const name of ONLY) {
  for (let tries = 0; tries < 5; tries++) {
    try {
      await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);for(const e of G.ents)if(e!==h&&e!==m){e.pos=[e.pos[0]+80,0,e.pos[2]+80];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
        Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],dz:0,bal:0,daze:0,kst:0,torn:0,tornG:0,headless:0,frozen:0,deadT:0,vel:[0,0,0],ground:true,by:null,an:null,gore:0});
        h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};refreshHold(h);
        h.rig.rag=null;h.rig.first=1;h.yaw=0;h.pos=[h.pos[0],0,h.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);
        m.ai=null;Object.assign(m,{state:'ok',anim:null,vic:null,vel:[0,0,0],yaw:Math.PI});m.pos=[h.pos[0],0,h.pos[2]+1.55];m.pos[1]=terrainH(m.pos[0],m.pos[2]);
        window.grab=kv=>{const H=h;m.vic=H.id;H.by=m.id;H.esc=0;H.sc=.12;m.kv=kv;m.fatal=false;setState(m,'kill');m.anim={n:'kill',t:0,len:kv==2?4.2:3.7};setState(H,kv==2?'pinned':'held');H.deadDir=-1;H.anim=null;m.kp=[...H.pos]};
        for(let i=0;i<20;i++){T0+=1/60;__aim();logic(1/60)}window.__P0=[...h.pos];return 0})()`);
      await g.E(`(()=>{const h=G.me,m=G.ents.find(x=>x.mon);${CASES[name]};return 0})()`);
      let t = 0;
      for (const T of TS) {
        const n = Math.round((T - t) * 60); t = T;
        if (n > 0) await g.E(`for(let i=0;i<${n};i++){T0+=1/60;logic(1/60)}0`);
        await g.camAt(`add(__P0,[0,.75,.8])`, 'Math.PI/2', 4.2, .55, -.12);
        await g.tick(1, .0001);
        await g.shot(`${name}-${String(Math.round(T * 100)).padStart(3, '0')}`);
      }
      break;
    } catch (err) { console.log('retry', name, String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)); await fresh() }
  }
  /* one strip per case */
  try { execFileSync('python3', ['-c', `import glob,sys
from PIL import Image
f=sorted(glob.glob('${OUT}/${name}-[0-9]*.png'));ims=[Image.open(x) for x in f];w,h=ims[0].size
o=Image.new('RGB',(w*len(ims)//2,h//2*1))
for i,im in enumerate(ims): o.paste(im.resize((w//2,h//2)),(i*w//2,0))
o.save('${OUT}/${name}-strip.png')`]) } catch (err) { console.log('no strip', String(err).split('\n')[0]) }
}
await g.close();
