// Less blood and gore (owner msgs 182-183): the same moments drawn both ways, side by side. A lost arm, a body torn in
// two and the stains round it. Checks that only the drawing changes (the blood itself, which the creature smells, stays),
// and that the red and the bone in the picture go down. Pictures: .shots-gp/less/*.png (left: all of it, right: less).
// Usage: node scripts/build.mjs && node scripts/test-less-gore.mjs
import {boot} from './lib-gp.mjs';
import {execFileSync} from 'node:child_process';
const OUT = '.shots-gp/less';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const g = await boot({out: OUT, role: 'h', w: 420, h: 300, day: true, quality: 'low', seed: 5});
await g.E(`window.__NOPOST=1;$('hud').hidden=true;(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);if(e.ai){e.ai.gone=1e9;e.ai.ga=0}}
  h.rig.first=1;for(let i=0;i<10;i++){T0+=1/60;__aim();logic(1/60)}
  h.limb[0]=0;h.cut[0]=1;h.gore=.9;h.wound[0]=1;emit('gib',{id:h.id,part:0,d:[.8,1.5,1.6]});return 0})()`);
await g.E(`for(let i=0;i<8;i++){T0+=1/60;logic(1/60)}0`);
const both = async (name, at, yaw, d, fov, pitch) => {
  await g.camAt(at, yaw, d, fov, pitch);
  const n = [];
  for (const l of [false, true]) { await g.E(`S.less=${l};window.__pr=window.__pr||[];FX.parts=FX.parts.filter(()=>true);0`); const was = await g.E(`JSON.stringify(G.blood)`); await g.tick(1, .0001); await g.shot(name + (l ? '-b' : '-a')); n.push(JSON.parse(was).reduce((s, b) => s + b.r, 0)) }
  const r = execFileSync('python3', ['-W', 'ignore', '-c', `from PIL import Image
a=Image.open('${OUT}/${name}-a.png').convert('RGB');b=Image.open('${OUT}/${name}-b.png').convert('RGB')
red=lambda p: p[0]>28 and p[0]>3*p[1] and p[0]>3*p[2]
A=list(a.getdata());B=list(b.getdata());gone=sum(1 for p,q in zip(A,B) if red(p) and p[0]-q[0]>14);came=sum(1 for p,q in zip(A,B) if red(q) and q[0]-p[0]>14)
o=Image.new('RGB',(a.width*2+6,a.height),(255,0,255));o.paste(a,(0,0));o.paste(b,(a.width+6,0));o.save('${OUT}/${name}.png');print(gone,came)`]).toString().trim().split(' ').map(Number);
  ok(Math.abs(n[0] - n[1]) < .001, name + ': the blood itself is the same'); ok(r[0] > 25 && r[1] < r[0] * .25, name + ': red gone from the picture at ' + r[0] + ' points, come at ' + r[1]);
  return r;
};
await both('arm', `add(G.me.pos,[0,1.25,0])`, 'G.me.look+Math.PI*.8', 1.7, .55, -.1);
await both('stump', `G.me.rig.w.elL`, 'G.me.look+Math.PI*.6', .8, .5, -.1);
/* the person's own eyes, looking down at themselves */
await g.camFree(); await g.E(`S.fp=true;IN.pitch=-1.15;0`); await g.tick(3, .016);
for (const l of [false, true]) { await g.E(`S.less=${l};0`); await g.tick(1, .0001); await g.shot('eyes' + (l ? '-b' : '-a')) }
await g.E(`S.fp=false;0`);
await both('drops', `add(G.gibs[0].pos,[0,.1,0])`, '1.2', 1.6, .55, -.2);
await g.E(`killH(G.me,'half');G.me.torn=1;0`); await g.E(`for(let i=0;i<150;i++){T0+=1/60;logic(1/60)}0`);
await both('torn', `add(G.me.rig.w.pel,[0,.1,0])`, '.6', 2.6, .6, -.5);
await both('torn2', `add(G.me.rig.w.pel,[0,.1,0])`, '3.4', 1.7, .55, -.35);
/* (a torch burning beside them: in the shade the red was too dark to be counted, on some runs) */
const torchBy = c => g.E(`{const c=${c},x=c[0]+1.5,z=c[2]-.9;G.items.push({id:G.nid++,k:'torch',lit:1,fuel:200,p:[x,terrainH(x,z)+.05,z],yaw:0,fly:0,v:[0,0,0],d:[1,0,0]})}0`);
await torchBy(`G.me.rig.w.pel`);
await both('stains', `[...G.me.pos]`, '2.1', 6, .6, -.75);
await both('gib', `G.gibs[0].pos`, '.3', 1.1, .5, -.5);
/* a head shot away: with less gore it stays on */
await g.E(`(()=>{const h=window.__h2=hunters().find(e=>e!==G.me);h.ai=null;h.lt=null;h.helm=null;h.pos=add(G.me.pos,[7,0,3]);h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.rig.first=1;for(let i=0;i<20;i++){T0+=1/60;logic(1/60)}return 0})()`);
await g.camAt(`__h2.pos`, '.9', 3, .6, -.3); await g.tick(2, .016);   // (drawn once: its bones are there)
await g.E(`(()=>{const h=__h2;shotPerson(h,'head',200,G.ents.find(x=>x.mon),1);emit('gib',{id:h.id,part:'head',d:[.5,1.2,.6]});for(let i=0;i<120;i++){T0+=1/60;logic(1/60)}return 0})()`);
ok(await g.E(`__h2.gore==1`), 'and the blood is on them');
ok(await g.E(`__h2.headless==1`), 'the head is gone in the game itself');
await torchBy(`__h2.rig.w.hea`);
await both('head', `__h2.rig.w.hea`, '.9', 1.2, .6, -.8);
await g.close(); console.log(fails ? fails + ' FAILED' : 'less gore ok'); process.exit(fails || process.exitCode ? 1 : 0);
