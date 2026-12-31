/* Pictures of realistic mode, of what you just took, and of things that light up (owner message 383).
   node scripts/build.mjs && node scripts/shots-realistic.mjs <out> size=desk|up|side what=play|glow|pause|set [day=1: first light] [fp=1] [tx=2] */
import {boot} from './lib-gp.mjs';
import {execFileSync} from 'node:child_process';
const A = Object.fromEntries(process.argv.slice(3).map(a => a.split('='))), out = process.argv[2] || '.shots-real', size = A.size || 'desk', what = A.what || 'play';
const [w, h, touch] = {desk: [1280, 720, 0], up: [390, 844, 1], side: [844, 390, 1]}[size], day = !!A.day, N = `${size}${day ? '-day' : ''}${A.fp ? '-fp' : ''}${A.tx ? '-big' : ''}-`;
const g = await boot({out, role: 'h', w, h, day: false, seed: 5, touch, dpr: touch ? 2 : 1, quality: A.q || 'low'}), {E, p} = g, wait = ms => new Promise(r => setTimeout(r, ms));
await E(`S.fp=${!!A.fp};S.txt=${A.tx || 1};S.tut=1;if(typeof accApply=='function')accApply();{const s=document.createElement('style');s.textContent='#grb.in{animation:none!important}';document.head.append(s)}$('how').hidden=true;coach.on=0;0`);
/* a quiet open place, the monster far off, one friend near */
await E(`(()=>{const e=G.me;for(const m of monsters()){m.pos=[300,terrainH(300,0),0];m.ai=null}clearTimeout(modeIntro.t);clearTimeout(say.t);$('msg').style.opacity=0;
  window.__nm=G.ents.filter(h=>!h.mon&&h!==e);__nm.forEach((h,i)=>{h.ai=null;h.pos=[e.pos[0]+40+i*3,0,e.pos[2]+40];h.pos[1]=terrainH(h.pos[0],h.pos[2])});
  window.__give=(o)=>{for(const k of['tool','lt','back','wt','fh','helm','nvg'])e[k]=null;e.hip=[];e.pk={med:0,rv:0,sg:0,tq:0};Object.assign(e,o);refreshHold(e)};
  window.__put=(k,f,s,x)=>{const y=IN.yaw,it={id:8e5+(__put.n=(__put.n||0)+1),k,p:[e.pos[0]+sin(y)*f-cos(y)*s,0,e.pos[2]+cos(y)*f+sin(y)*s],yaw:.7,d:norm([.8,.02,.5]),...x};it.p[1]=surf(it.p[0],it.p[2],e.pos[1]+1)+.05;G.items.push(it);return it};
  G.items=[];return 0})()`);
if (day) await E(`G.inf=false;G.len=1e5;G.t=.997e5;0`);
const press = k => E(`IN.e.${k};0`), still = () => E(`for(const h of __nm){h.vel=[0,0,0]}0`);
const settle = async (n = 14) => { await g.logic(n); await g.tick(2) };
if (what == 'glow') {
  await E(`S.glow=true;__give({lt:null});IN.pitch=-.42;__put('axe',2.1,.1);__put('shotgun',2.5,-.75,{ammo:2});__put('med',1.9,.8);__put('flash',3,.5,{fuel:200});__put('walkie',2.6,1.2);0`);
  await settle(20); const f = [];
  await E(`T0=Math.ceil(T0*.34)/.34;0`); for (let i = 0; i < 7; i++) { f.push(await g.shot(N + 'glow' + i)); await E(`tick(.42);0`) }
  await E(`S.glow=false;0`); await g.tick(1); f.push(await g.shot(N + 'glow-off'));
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
L=[Image.open(x) for x in sys.argv[2:]];W,H=L[0].size;b=(int(W*.2),int(H*.35),int(W*.85),H);L=[i.crop(b) for i in L];w,h=L[0].size;s=Image.new('RGB',(w*4,h*2))
for i,x in enumerate(L): s.paste(x,(i%4*w,i//4*h))
s.thumbnail((2000,2000));s.save(sys.argv[1])`, `${out}/${N}glow-strip.png`, ...f]);
} else if (what == 'play') {
  for (const real of A.real != null ? [+A.real] : [0, 1]) {
    const M = N + (real ? 'real-' : 'words-');
    await E(`S.realistic=${!!real};G.items=[];IN.pitch=-.2;__give({lt:{id:7e5,k:'torch',lit:1,fuel:200},back:{id:7e5+1,k:'shotgun',ammo:2},tool:{id:7e5+4,k:'knife'},hip:[{id:7e5+2,k:'revolver',ammo:3}],pk:{med:1,rv:0,sg:0,tq:1,hf:2,fg:2}});if(TOUCH)buildTouch();0`);
    await settle(); await g.shot(M + 'hold');
    await E(`IN.e.sb=1;0`); await settle(34); await g.shot(M + 'back');
    await E(`IN.e.sh=1;0`); await settle(24); await g.shot(M + 'belt');
    await E(`__put('axe',1.3,.2);IN.pitch=-.5;0`); await settle(4); await g.shot(M + 'thing');
    await E(`G.items=[];IN.pitch=-.12;{const h=__nm[0],y=IN.yaw;h.pos=[G.me.pos[0]+sin(y)*1.6,0,G.me.pos[2]+cos(y)*1.6];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=y+PI;h.lt={id:7e5+9,k:'flash',lit:1,fuel:200};refreshHold(h);G.me.lt=null;refreshHold(G.me)}0`); await settle(16); await g.shot(M + 'person');
    await E(`{const h=__nm[0];h.pos=[G.me.pos[0]+50,0,G.me.pos[2]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);const e=G.me;e.life=maxLife(e)*.3;e.wound=[.6,0,0,0];e.gore=.6;e.en=8;e.tired=true}0`); await settle(6); await g.shot(M + 'hurt');
    await E(`{const e=G.me;e.wound=[0,0,0,0];e.life=maxLife(e);e.gore=0;e.en=enMax(e);e.tired=false;fall(e,'trip')}0`); await settle(40); await g.shot(M + 'down');
    await E(`{const e=G.me;e.state='ok';e.lie=null;e.pos[1]=terrainH(e.pos[0],e.pos[2])}0`); await settle(4);
  }
} else if (what == 'pause') {
  for (const real of [0, 1]) {
    await E(`S.realistic=${!!real};__give({lt:{id:7e5,k:'torch',lit:1,fuel:200},back:{id:7e5+1,k:'shotgun',ammo:2},tool:{id:7e5+4,k:'axe'},hip:[{id:7e5+2,k:'revolver',ammo:3}],helm:{id:7e5+3,k:'helm'},pk:{med:1,rv:0,sg:0,tq:1,hf:2,fg:2}});{const e=G.me;e.life=maxLife(e)*.5;e.wound=[.4,0,0,0];e.en=20}0`);
    await settle(3); await E(`togglePause(true);$('pause').style.visibility='visible';0`); await wait(700); await g.shot(N + (real ? 'real-' : 'words-') + 'pause'); await E(`togglePause(false);0`); await g.tick(1);
  }
} else if (what == 'set') {
  for (const real of [0, 1]) { await E(`S.realistic=${!!real};togglePause(true);$('pause').hidden=true;openSet('game');$('set').style.visibility='visible';0`); await wait(700); await g.shot(N + (real ? 'real-' : '') + 'set'); await E(`openSet('display');0`); await wait(200); await g.shot(N + (real ? 'real-' : '') + 'set-display'); await E(`$('set').hidden=true;togglePause(false);0`) }
}
if (g.errs.length) console.log('ERR', g.errs.slice(0, 5));
await g.close();
