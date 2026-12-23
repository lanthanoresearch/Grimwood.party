// What the Pale One sees (docs/work/three-monsters.md 2b), as rows of frames: standing still with people round it (one calm
// and close, one who just ran, one far, one hurt), walking, running, stopping again (it settles), a shot close by, and its
// click. Each row is one picture (frames left to right). Usage: node scripts/shots-pale-life.mjs [out=.shots-pale-life]
// [q=low|med|high] [w=640 h=360] [only=still,walk,run,settle,shot,click,mon,calm] [fp=1]
import {boot} from './lib-gp.mjs';
import {writeFileSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const W = +arg('w', 640), H = +arg('h', 360), only = arg('only', '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
const g = await boot({out: arg('out', '.shots-pale-life'), role: 'm', w: W, h: H, day: false, quality: arg('q', 'low'), pre: "SET.max=7;SET.mon=2;SET.mk=['p','b'];SET.mwA=['me','ai'];SET.fill=true;S.fp=" + arg('fp', 0)});
await g.E(`AU.ctx&&AU.ctx.suspend();0`);
/* an open spot with trees round it; everyone placed and holding still; frames kept in a row on one canvas */
await g.E(`(()=>{const m=G.me;for(const o of G.ents)o.ai=null;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*9,z=m.pos[2]+(floor(i/30)-15)*9;let c=0;treesNear(x,z,t=>{const d=hypot(t.x-x,t.z-z);if(d<5)c+=3;else if(d<24)c-=.3});let w=0;for(let k=5;k<32;k+=4)w=max(w,abs(terrainH(x,z+k)-terrainH(x,z)));const s=c+w*2+(structNear(x,z,30)?50:0)+(waterInfo(x,z)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 window.__place=()=>{const m=G.me;setState(m,'ok');m.anim=null;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.10;IN.d={};
  const P=[[-2.2,7,0],[4.5,13,1],[-7.5,21,0],[9,27,2],[0,-20,0],[30,60,0]];hunters().forEach((h,i)=>{const q=P[i%6];setState(h,'ok');h.vel=[0,0,0];h.life=q[2]==2?35:100;h.en=q[2]==1?15:100;h.crouch=i==0;h.lt=null;h.pos=[m.pos[0]+q[0],0,m.pos[2]+q[1]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=PI});
  const b=monsters().find(o=>o!==m);if(b){setState(b,'ok');b.vel=[0,0,0];b.pos=[m.pos[0]+__bx,0,m.pos[2]+16];b.pos[1]=terrainH(b.pos[0],b.pos[2])}};window.__bx=60;
 window.__row=(n,cols)=>{const c=document.createElement('canvas');c.width=canvas.width*cols;c.height=canvas.height*ceil(n/cols);window.__c=c;__c.x=c.getContext('2d');__c.i=0;__c.k=cols};
 window.__snap=()=>{tick(1/30);const i=__c.i++;__c.x.drawImage(canvas,(i%__c.k)*canvas.width,floor(i/__c.k)*canvas.height)};__place();return 0})()`);
const save = async n => { const d = await g.E(`__c.toDataURL('image/png')`); writeFileSync(`${g.out}/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('saved', n) };
/* frames: [seconds to let pass before each] */
const row = async (n, gaps, cols = 3) => { await g.E(`__row(${gaps.length},${cols});0`); for (const s of gaps) { const k = Math.max(0, Math.round(s * 30) - 1); if (k) await g.logic(k, 1 / 30); await g.E(`__snap();0`) } await save(n) };
const calmDown = async () => { await g.E(`__place();0`); await g.logic(75, 1 / 30) };
if (want('still')) { await calmDown(); await row('1-still', [.03, .2, .2, .2, .2, .2]) }
if (want('mon')) { await g.E(`__bx=-1;0`); await calmDown(); await row('1b-other-monster', [.03, .3, .3]); await g.E(`__bx=60;0`) }
if (want('walk')) { await calmDown(); await g.E(`hunters()[1].vel=[0,0,0];IN.d={KeyW:1};IN.walk=1;0`); await row('2-walk', [.1, .2, .4, .4, .4, .4]); await g.E(`IN.d={};0`) }
if (want('run') || want('settle')) { await calmDown(); await g.E(`IN.d={KeyW:1,ShiftLeft:1};0`); await row('3-run', [.1, .2, .3, .3, .3, .3]); console.log('speed', await g.E(`hypot(G.me.vel[0],G.me.vel[2]).toFixed(1)+' mess '+paleMess(G.me).toFixed(2)`)); await g.E(`IN.d={};0`); await row('4-settle', [.05, .3, .3, .3, .3, .5]) }
if (want('shot')) { await calmDown(); await g.E(`(()=>{const h=hunters()[1];emit('shot',{p:add(h.pos,[0,1.4,0]),d:[0,0,-1],sg:1,id:h.id});return 0})()`); await row('5-shot-close', [.03, .13, .25, .5, .5, .5]) }
if (want('click')) { await calmDown(); await g.E(`IN.e.q=1;0`); await row('6-click', [.1, .25, .3, .4, .5, .7]) }
if (want('calm')) { await g.E(`S.calm=true;0`); await calmDown(); await g.E(`IN.d={KeyW:1,ShiftLeft:1};0`); await row('7-calm-run', [.3, .4, .4]); await g.E(`IN.d={};S.calm=false;0`) }
await g.close();
