// People of very different size in the woods (docs/work/body-build.md): crouched in tall grass, standing by a trunk, on a
// bench, in the creature's grip, in deep water, and what the shortest and the tallest see in first person.
// Usage: node scripts/shots-body-night.mjs [outDir] [only=grass,stand,bench,held,water,fp] [dark] [torch] [who=short|tall]
// who: one of the two only, so that every picture can have its own browser (on a machine short of memory the second dies)
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const out = process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-body-night', only = ((process.argv.find(a => a.startsWith('only=')) || '').slice(5)).split(',').filter(Boolean);
const who = (process.argv.find(a => a.startsWith('who=')) || '').slice(4), WHO = [[0, 'short'], [2, 'tall']].filter(x => !who || x[1] == who);
const g = await boot({out, role: 'h', w: 640, h: 360, day: !process.argv.includes('dark'), quality: 'low', seed: 5}), want = k => !only.length || only.includes(k);
console.log('in the night');
await g.E(`document.querySelectorAll('#hud,#touch,#menu,#toast,#ach').forEach(x=>x.style.visibility='hidden');S.fp=false;S.tut=1;
 window.__trio=(X,Z,Y,gap,o={})=>{const m=G.ents.find(e=>e.mon),r=[Math.cos(Y),0,-Math.sin(Y)];const L=[-1,0,1].map((t,i)=>{const x=X+r[0]*gap*(i-1),z=Z+r[2]*gap*(i-1),
   e=mkHunter({id:60+i,name:'',ap:cleanAp({...AP0,h:hOfTall(1+TALL_SPAN*t,{sx:0}),sx:0,...o}),pos:[x,surf(x,z,500),z],yaw:Y});e.look=Y;e.lt=null;e.tool=null;refreshHold(e);e.ground=1;return e});G.ents=[m,...L];G.me=L[1];m.pos=[X+120,0,Z];m.pos[1]=surf(m.pos[0],m.pos[2],500);m.ai=null;return L};
 /* people only move their bodies here, nobody thinks: a frame of posing and a frame drawn */
 window.__pose=n=>{for(let i=0;i<n;i++)for(const e of G.ents)if(!e.mon||e.vic)e.rig.update(e,1/30,(x,z,y)=>surf(x,z,y))};window.__still=()=>{paused=true};0`);
const cam = (at, to, fov) => g.E(`(()=>{const a=${at},t=${to};CAMV.force=[a,norm(sub(t,a)),${fov}];return 0})()`), draw = async n => {
  /* read straight from the canvas in the same breath as the frame: lighter than a page screenshot on a busy machine */
  const t = Date.now(), d = await g.E(`paused=true;tick(1/60);canvas.toDataURL('image/png')`);
  writeFileSync(`${out}/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', n, ((Date.now() - t) / 1000).toFixed(0) + ' s');
};
if (want('grass') || want('stand')) {
  /* the best of some places: tall grass all along a row of three, open towards the camera */
  console.log('cover of the row', await g.E(`(()=>{let bv=-1;const H=(x,z)=>surf(x,z,500);for(let i=0;i<9000;i++){const x=(i*37.7)%300-150,z=(i*91.3)%300-150;if(!spotOK(x,z)||!spotOK(x+.6,z+7,0,3))continue;
    const D=[-1.3,0,1.3],y=H(x,z);if(D.some(d=>Math.abs(H(x+d,z)-y)>.15)||Math.abs(H(x,z+7)-y)>.5)continue;
    const v=Math.min(...D.map(d=>senseCover([x+d,0,z],1.1)));if(v<=bv||D.some(d=>!los([x+.6,H(x+.6,z+7)+1.7,z+7],[x+d,H(x+d,z)+.6,z])))continue;bv=v;window.__G=[x,z];if(v>.6)break}return bv})()`));
  for (const [n, cr] of [['stand', 0], ['grass', 1]]) if (want(n)) {
    await g.E(`(()=>{const [x,z]=__G,L=__trio(x,z,0,1.3);for(const e of L)e.crouch=${!!cr};__pose(40);return 0})()`);
    await cam(`[__G[0]+.6,surf(__G[0],__G[1]+7,500)+1.7,__G[1]+7]`, `[__G[0],surf(__G[0],__G[1],500)+.8,__G[1]]`, .33); await draw(n);
  }
}
if (want('bench')) {
  await g.E(`(()=>{let s=null;for(const r of LAMPS()){for(let a=0;a<12&&!s;a++)for(let d=1;d<7&&!s;d++){const x=r.x+Math.sin(a*.52)*d,z=r.z+Math.cos(a*.52)*d;s=seatNear([x,surf(x,z,500),z],1.3)}if(s)break}window.__s=s;return 0})()`);
  for (const [i, n] of WHO) {
    await g.E(`(()=>{const s=__s;if(!s)return 0;const L=__trio(s[0],s[2],s[3],3);G.ents=[G.ents[0],L[${i}]];G.me=L[${i}];const e=L[${i}],f=dirOf(s[3]);e.seat=s;e.yaw=e.look=s[3];e.pos=[s[0]+f[0]*.1,surf(s[0],s[2],500),s[2]+f[2]*.1];__pose(50);return 0})()`);
    await cam(`(()=>{const s=__s,f=dirOf(s[3]+.8);return[s[0]+f[0]*3.4,surf(s[0],s[2],500)+1.3,s[2]+f[2]*3.4]})()`, `[__s[0],surf(__s[0],__s[2],500)+.8,__s[2]]`, .36); await draw('bench-' + n);
  }
}
if (want('held')) for (const [i, n] of WHO) {
  await g.E(`(()=>{let q=[0,0];for(let i=0;i<4000;i++){const x=(i*53.1)%240-120,z=(i*29.9)%240-120;if(spotOK(x,z,0,6)&&spotOK(x+4.2,z+1.7,0,3)&&los([x,surf(x,z,500)+1.6,z],[x+4.2,surf(x+4.2,z+1.7,500)+1.8,z+1.7])&&senseCover([x,0,z],1)<.1){q=[x,z];break}}window.__H=q;
    const L=__trio(q[0],q[1],0,2),h=L[${i}],m=G.ents[0];G.ents=[m,h];G.me=h;m.pos=[q[0],surf(...q,500),q[1]-1.5];m.yaw=m.look=0;h.pos=[q[0],surf(...q,500),q[1]];h.yaw=h.look=Math.PI;
    m.vic=h.id;h.by=m.id;h.esc=0;h.sc=.12;m.kv=0;m.fatal=false;setState(m,'kill');m.anim={n:'kill',t:0,len:3.7};setState(h,'held');h.deadDir=-1;m.kp=[...h.pos];paused=false;for(let k=0;k<45;k++){T0+=1/30;logic(1/30)}return 0})()`);
  await cam(`(()=>{const m=G.ents[0];return add(m.pos,[4.2,1.8,3.2])})()`, `add(G.ents[0].pos,[0,1.7,1])`, .4); await draw('held-' + n);
}
if (want('water')) {
  await g.E(`(()=>{let q=null;for(let i=0;i<6000&&!q;i++){const x=(i*17.3)%700-350,z=(i*61.7)%700-350,w=waterAt(x,z);if(w==null)continue;const d=w-terrainH(x,z);if(d>1.28&&d<1.5)q=[x,z,w]}window.__W=q;if(!q)return 0;const L=__trio(q[0],q[1],0,1.2);paused=false;for(const e of L){e.human=1;e.ai=null}for(let k=0;k<50;k++){T0+=1/30;logic(1/30)}return 0})()`);
  if (await g.E(`!!window.__W`)) { await cam(`[__W[0]+1,__W[2]+1.5,__W[1]+5.5]`, `[__W[0],__W[2]+.1,__W[1]]`, .4); await draw('water') }
}
if (want('fp')) for (const [k, t] of [['shotgun', `e.lt=null;e.tool={id:9002,k:'shotgun',ammo:2}`], ['torch', `e.lt={id:9001,k:'torch',fuel:TORCH_T,lit:1};e.tool=null`]].filter(x => !process.argv.includes('torch') || x[0] == 'torch')) for (const [i, n] of WHO) {
  await g.E(`(()=>{const [x,z]=window.__G||[0,0],L=__trio(x,z,0,1.3),e=L[${i}];G.ents=[G.ents[0],e];G.me=e;${t};refreshHold(e);S.fp=true;CAMV.force=null;IN.yaw=0;IN.pitch=-.12;paused=false;__pose(10);for(let k=0;k<20;k++){T0+=1/30;logic(1/30)}return 0})()`); console.log('ready', n, k);
  await g.E(`G.me.fpv=1;__pose(30);0`);   // the drawing tells the rig it is seen from inside: said here, so one frame is enough
  await draw(`fp-${n}-${k}`);
}
await g.close();
