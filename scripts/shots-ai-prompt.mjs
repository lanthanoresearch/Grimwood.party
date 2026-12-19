// The teammate command on screen (docs/work/ai.md): one browser, frames driven by hand.
//  team-1-prompt     looking at an AI teammate up close: "<name> · Tap E: follow me"
//  team-2-reply      after the tap: their spoken reply over their head
//  team-3-following  a few seconds of walking: the follower behind and to one side (third person)
//  team-4-solo       facing them again: "Go on your own", and the reply
//  team-5-touch      the same prompt with touch controls (the Use button lights up)
//  fire-1-prompt     a burning torch at a cold campfire: "Hold to light the campfire"
//  fire-2-lit        the campfire after holding Use
// Usage: node scripts/shots-ai-prompt.mjs [outDir]
import {boot} from './lib-gp.mjs';

const out = process.argv[2] || '.shots-ai';
const g = await boot({out, role: 'h', w: 960, h: 540, day: false, pre: 'SET.max=4;SET.mon=1;SET.opt.hard=1;SET.len=15'});
const {E} = g;
/* the creature far away and idle; my input scripted: look at someone, walk, tap Use */
await E(`paused=false;G.howNext=0;for(const m of monsters()){m.ai=null;m.pos=[600,0,600];m.pos[1]=surf(600,600,500)}
window.__I={face:null,walk:0,use:0};readInput=e=>{const W=__I,I={...IDLE,yaw:e.look,pitch:-.05};if(W.face!=null){const o=G.ents.find(x=>x.id==W.face);I.yaw=atan2(o.pos[0]-e.pos[0],o.pos[2]-e.pos[2]);I.pitch=-.12}if(W.walk){I.mx=sin(W.walk);I.mz=cos(W.walk);I.yaw=W.walk}if(W.use)I.use=1;return I};
S.fp=0;0`);
const X = await E(`(()=>{const m=G.me,X=hunters().find(h=>h.ai);const a=m.look;X.pos=[m.pos[0]+sin(a)*2.6,0,m.pos[2]+cos(a)*2.6];X.pos[1]=surf(X.pos[0],X.pos[2],m.pos[1]+2);X.vel=[0,0,0];X.yaw=X.look=a+PI;__I.face=X.id;
  /* everyone else out of the way */for(const h of hunters())if(h!==m&&h!==X){h.pos=[m.pos[0]+80,0,m.pos[2]];h.pos[1]=surf(h.pos[0],h.pos[2],500)}return X.id})()`);
const frames = n => g.tick(n);
await frames(30);
await g.shot('team-1-prompt');
console.log(await E(`(()=>{const tf=teamFor(G.me);return tf?nameOf(tf)+' '+teamVerb(G.me,tf):'none'})()`));
await E(`__I.use=1;0`); await frames(3); await E(`__I.use=0;0`); await frames(12);
await g.shot('team-2-reply');
console.log('follows:', await E(`G.ents.find(x=>x.id==${X}).fw==G.me.id`));
await E(`__I.face=null;__I.walk=G.me.look+.4;0`); await frames(150);
await E(`S.fp=0;0`);
await g.shot('team-3-following');
await E(`__I.walk=0;__I.face=${X};0`); await frames(45);
await g.shot('team-4-solo-prompt');
await E(`__I.use=1;0`); await frames(3); await E(`__I.use=0;0`); await frames(12);
await g.shot('team-4-solo');
console.log('follows after second tap:', await E(`G.ents.find(x=>x.id==${X}).fw==G.me.id`));
await E(`setDev('touch',1);0`); await frames(20);
await g.shot('team-5-touch');
await E(`setDev('kb',1);__I.face=null;0`);
/* the campfire */
const ok = await E(`(()=>{const r=REGL.filter(r=>campCold(r)).sort((a,b)=>dist2([a.x,0,a.z],G.me.pos)-dist2([b.x,0,b.z],G.me.pos))[0];if(!r)return 0;window.__R=r;const p=fireP(r),m=G.me;m.lt={id:9e5,k:'torch',lit:1,fuel:200};refreshHold(m);const a=atan2(p[0]-r.x,p[2]-r.z)+.4;m.pos=[p[0]+sin(a)*1.7,0,p[2]+cos(a)*1.7];m.pos[1]=surf(m.pos[0],m.pos[2],p[1]+2);m.vel=[0,0,0];m.look=m.yaw=atan2(p[0]-m.pos[0],p[2]-m.pos[2]);m.pitch=-.4;__I.fire=p;return 1})()`);
if (ok) {
  await E(`readInput=(f=>e=>{const I=f(e);const p=__I.fire;I.yaw=atan2(p[0]-e.pos[0],p[2]-e.pos[2]);I.pitch=-.45;return I})(readInput);0`);
  await frames(20);
  await g.shot('fire-1-prompt');
  await E(`__I.use=1;0`); await frames(40); await g.shot('fire-1b-lighting'); await frames(45); await E(`__I.use=0;0`); await frames(20);
  console.log('lit:', await E(`campLit(__R)`));
  await g.shot('fire-2-lit');
}
await g.close();
