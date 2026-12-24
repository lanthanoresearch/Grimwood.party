// Pictures of names in the game itself (docs/work/names.md): the tags people wear, by the light one has, and a dead one's
// tag held up to be read; names above heads; the prompt at a person.
// Usage: node scripts/shots-names.mjs [out=dir] [q=med] [only=tag,look,heads,prompt]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'tag,look,heads,prompt').split(',');
const g = await boot({out: arg('out', '.shots-names'), w: 1280, h: 720, day: false, quality: arg('q', 'med'), seed: 5});
g.logic = n => g.E(`for(let i=0;i<${n};i++){__aim();T0+=1/30;logic(1/30)}0`);
const V = (w, h) => g.p.setViewportSize({width: w, height: h});
/* everybody else and the monster far off; me with a flashlight; Bo a few steps ahead, facing me */
await g.E(`(()=>{const me=G.me,A=hunters().filter(h=>h!==me);window.__bo=A[0];window.__sam=A[1];__bo.name='Bo Lindqvist';__sam.name='Samantha Q';me.name='Robin';
  for(const m of monsters()){m.pos=[me.pos[0]+190,0,me.pos[2]+60];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ai=null}
  A.forEach((h,i)=>{h.ai=null;h.ia=1;h.pos=[me.pos[0]-80-i*4,0,me.pos[2]-50];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0]});
  me.tool=null;me.lt={id:777,k:'flash',lit:1};refreshHold(me);G.items=G.items.filter(i=>dist2(i.p,me.pos)>5);
  window.__put=(h,d,s,turn)=>{const f=dirOf(IN.yaw),r=[f[2],0,-f[0]];h.pos=add(madd(me.pos,f,d),mul(r,s||0));h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=IN.yaw+PI+(turn||0);h.vel=[0,0,0];h.pitch=0;h.lt=h.tool=null;refreshHold(h)};
  me.look=me.yaw;IN.yaw=me.yaw;IN.pitch=-.12;S.pick=true;return 0})()`);
if (only.includes('tag')) {
  await g.E(`S.fp=true;__put(__bo,2,.1);0`); await g.logic(20); await g.tick(3); await g.shot('tag-2m-flash');
  await g.E(`__put(__bo,1.1,.1);IN.pitch=-.2;0`); await g.logic(20); await g.tick(2); await g.shot('tag-1m-flash');
  await g.E(`G.me.lt={id:778,k:'torch',lit:1,fuel:300};refreshHold(G.me);__put(__bo,2,.1);S.fp=false;0`); await g.logic(20); await g.tick(3); await g.shot('tag-2m-torch-3p');
}
if (only.includes('look')) {
  for (const [fp, w, h, n] of [[1, 1280, 720, 'fp'], [0, 1280, 720, '3p'], [0, 390, 844, 'phone']]) {
    await V(w, h);
    await g.E(`(()=>{const me=G.me;S.fp=${!!fp};me.lt={id:777,k:'flash',lit:1};refreshHold(me);window.__d=G.ents.filter(h=>!h.mon&&h!==me&&h!==__bo&&alive(h))[0];__d.name='Samantha Q';__put(__d,1.3,0,.6);IN.pitch=-.3;return 0})()`);
    await g.logic(8); await g.E(`killH(__d,'neck',1);0`); await g.logic(70);
    await g.E(`(()=>{const p=__d.rig.w.che;IN.yaw=atan2(p[0]-G.me.pos[0],p[2]-G.me.pos[2]);IN.pitch=-.65;G.items=G.items.filter(i=>dist2(i.p,G.me.pos)>4);return 0})()`); await g.logic(12); await g.tick(2);
    await g.shot('look-' + n + '-0'); await g.E('IN.d.act=1;0'); await g.logic(16); await g.tick(1, .03);
    /* (the lifting runs on the clock of the page) */
    await new Promise(r => setTimeout(r, 900)); await g.tick(2, .03); await g.logic(16); await g.tick(1); await new Promise(r => setTimeout(r, 500)); await g.tick(1); await g.shot('look-' + n + '-1');
    console.log(n, await g.E(`JSON.stringify([G.me.use,G.me.fnd,TAG.look,TAG.n])`));
    await g.E(`IN.d={};TAG.look=null;__d.pos[0]+=60;__d.out=1;0`); await g.logic(4);
  }
  await V(1280, 720);
}
await g.close();
