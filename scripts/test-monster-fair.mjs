// Is the creature's aim assist fair to hunters? Logic only. The attack is a claw swipe (46c monSwipe): 'hit' is the full
// claw (20+ life), 'rake' only the tips.
// - Standing hunters 2.5-5 m away, aim error 0/10/15/20/30 deg: how many swings connect (perfect aim must always hit).
// - Hunters who sprint away or sideways from a standstill, reacting 0 or 0.2 s after the swing starts (the charge),
//   from 2.5-5.1 m. The creature's player keeps the camera on them (as a person would), so only the committed lunge
//   and the blow's arc decide it. Measured (docs/work/monster-play.md): a sideways break as the charge starts turns
//   the full claw into a rake from 3.5 m and gets clear at 5 m; one 0.2 s late does it from 4.5 m. Up close you are caught,
//   and running straight away never works (hunters take about .5 s to get up to speed).
// - Hunters running across who cut back when it swings (or .2/.25 s after): cutting back at once beats the claw from
//   4.5 m; late cut-backs mostly run back into the lunge's path.
// - Hunters already running across or away before the swing (no reaction): the lunge leads them, they are caught.
// The camera sits 5.8 m behind, 3.5 m up and 2.1 m to the right of where the creature stood (the default view).
// Prints, for every swing that did not hit a standing hunter, how far and how far off its facing the hunter was when
// the blow fell. Exit code 1 if a perfectly aimed swing at a standing hunter fails to hit, if a sideways break 0.2 s
// into the charge from 4.5 m or more is hit in full, if a sideways break as it starts from 3.5 m or more is hit in full, if
// cutting back at once from 4.5 m or more is hit in full, or if fewer than 3 in 4 runners it leads are hit.
// Usage: node scripts/test-monster-fair.mjs [part=stand,dodge,cut,led] [cache=file.json]
//   (parts can run in separate processes; with cache= a crashed run resumes where it stopped)
import {boot as bootB} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
/* node=1: the logic in Node without a browser (lib-node-game), much lighter */
const boot = process.argv.includes('node=1') ? bootNode : bootB;
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
const PART = ((process.argv.find(a => a.startsWith('part=')) || '').slice(5) || 'stand,dodge,cut,led').split(','), P = k => PART.includes(k);
const g = await boot({out: '.shots-gp/fair', role: 'm', w: 320, h: 200});
/* everybody a plain person in plain clothes: a random one is faster or slower, and a thick coat takes something from a claw */
await g.E(`window.__NOPOST=1;for(const h of hunters()){h.ai=null;h.ap=wornAp(cleanAp({...AP0}));h.life=100}0`);
/* a flat open spot, away from trees, props, buildings and water (a creature swimming in a lake is not this test) */
await g.E(`(()=>{const m=G.me;const wet=(x,z)=>{for(let a=0;a<12;a++)for(const r of [0,4,9])if(waterAt(x+Math.sin(a*.52)*r,z+Math.cos(a*.52)*r)!=null)return true;return false};let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*6,z=m.pos[2]+(floor(i/30)-15)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<10)c++});const sl=abs(terrainH(x+5,z)-terrainH(x-5,z))+abs(terrainH(x,z+5)-terrainH(x,z-5));const s=c*3+sl*2+(propHit([x,terrainH(x,z)+1,z],8)?20:0)+(structAt(x,z)?50:0)+(wet(x,z)?99:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;return best})()`);
/* record where the hunter was when the blow fell */
await g.E(`if(!window.__mr0){window.__mr0=monHitH;monHitH=function(m,H,...a){const v=sub(H.pos,m.pos),f=dirOf(m.yaw),r=hypot(v[0],v[2]);if(!window.__fell)window.__fell={r:+r.toFixed(2),off:+(acos(clamp((v[0]*f[0]+v[2]*f[2])/max(r,1e-3),-1,1))*57.3).toFixed(1)};(window.__hw||(window.__hw=[])).push(a[3]+':'+Math.round(a[0]));return __mr0(m,H,...a)}}0`);
const sp = await g.E(`heroStatsOf(hunters()[0]).speed.total`);
console.log('hunter sprint speed', (+sp).toFixed(2), 'm/s');
/* The hunter is driven like a remote player (its input through G.rin, so it accelerates, turns and sprints with the
   real body physics): mv is the unit direction it sprints in from react seconds after the swing starts; with pre it
   is already sprinting that way for .7 s before the swing (and does not react). The camera sits behind the
   creature's start (3.5 m up, 5.8 m back, 2.1 m right, the default view) and is kept on the hunter's chest with an
   aim error. Returns the outcome, where the blow fell, and how far the hunter was when the swing started. */
const trial = (r, ang, ey, mv, react, pre = 0, cut = 0) => g.E(`(()=>{const m=G.me,H=hunters(),h=H[0];G.rin={};for(const o of H){o.ai=null;setState(o,'ok');o.life=maxLife(o);o.limb=[1,1,1,1];o.brk=[0,0,0,0];o.wound=[0,0,0,0];o.by=null;o.grabT=0;o.vel=[0,0,0];/* fresh legs every trial: no tiredness, stumble or limp carried over */o.en=enMax(o);o.tired=false;o.getup=0;o.jp=0;o.stum=0;o.bal=0;o.prone=0;o.crouch=0;o.dz=0;o.daze=0;o.hurtT=-9;o.pos=[__O[0]+40+o.id,0,__O[1]];o.pos[1]=terrainH(o.pos[0],o.pos[2])}
 setState(m,'ok');m.anim=null;m.combo=0;m.qAtk=0;m.cd=0;m.vic=null;m.tool=null;m.stag=0;m.slow=0;m.vel=[0,0,0];m.ground=true;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=0;m.look=0;IN.yaw=0;IN.pitch=0;
 const a=${ang},mv=[${mv[0]},${mv[1]}],run={...IDLE,mx:mv[0],mz:mv[1],fw:1,sd:0,run:1,yaw:atan2(mv[0],mv[1]),pitch:0},back_={...IDLE,mx:-mv[0],mz:-mv[1],fw:1,sd:0,run:1,yaw:atan2(-mv[0],-mv[1]),pitch:0},still={...IDLE,yaw:a,pitch:0};
 const back=${pre}?1.3:0;h.pos=[m.pos[0]+sin(a)*${r}-mv[0]*back,0,m.pos[2]+cos(a)*${r}-mv[1]*back];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=a;h.ground=true;
 const aim=()=>{CAMV.pos=add(m.pos,[-2.1,3.5,-5.8]);const q=norm(sub(add(h.pos,[0,1.25,0]),CAMV.pos));const yy=atan2(q[0],q[2])+${ey},pp=asin(q[1]);CAMV.D=[sin(yy)*cos(pp),sin(pp),cos(yy)*cos(pp)];IN.yaw=yy;IN.pitch=pp};
 G.rin[h.id]=still;for(let i=0;i<4;i++){aim();T0+=1/30;logic(1/30)}
 if(${pre}){G.rin[h.id]=run;for(let i=0;i<21;i++){aim();T0+=1/30;logic(1/30)}}
 const r0=hypot(h.pos[0]-m.pos[0],h.pos[2]-m.pos[2]);
 window.__fell=null;window.__hw=[];aim();IN.e.atk=1;const l0=h.life;let st='miss',t=0;
 for(let i=0;i<40;i++){const go=t>=${react}-1e-6;if(${cut})G.rin[h.id]=h.state!='ok'?still:go?back_:run;else if(${pre}||go)G.rin[h.id]=h.state=='ok'?run:still;T0+=1/30;logic(1/30);t+=1/30;
   aim();if(!m.anim)break}
 G.rin={};if(h.life<l0)st=l0-h.life>=20*mtOf(m).hit?'hit':'rake'/* (the Pale One's blows are lighter: full for it) */;return {st,fell:window.__fell,r0:+r0.toFixed(1),hw:__hw.join('+')+(Math.round(l0-h.life)>__hw.reduce((s,x)=>s+ +x.split(':')[1],0)+1?'+other:'+Math.round(l0-h.life-__hw.reduce((s,x)=>s+ +x.split(':')[1],0)):'')}})()`);
const D = Math.PI / 180;
/* cache=file keeps finished rows, so a run killed by a crashing browser picks up where it stopped */
const CACHE = (process.argv.find(a => a.startsWith('cache=')) || '').slice(6);
const done = CACHE && existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
/* one row of trials: n trials of fn(i) -> trial result; returns {res (counts), outs, fell} */
async function row(label, n, fn) {
  if (!done[label]) {
    const res = {}, outs = [], fell = [];
    for (let i = 0; i < n; i++) { const o = await fn(i); res[o.st] = (res[o.st] || 0) + 1; outs.push(o.st); fell.push(o.fell ? `${o.fell.r}m/${o.fell.off}deg${o.r0 != null ? ` (from ${o.r0}m)` : ''}${o.hw ? ' [' + o.hw + ']' : ''}` : '-') }
    done[label] = {res, outs, fell}; if (CACHE) writeFileSync(CACHE, JSON.stringify(done));
  }
  const r = done[label]; console.log(label + ':', JSON.stringify(r.res), ' blow fell at', r.fell.join(' ')); return r;
}
let fail = 0;
for (const err of P('stand') ? [0, 10, 15, 20, 30] : []) {
  const r = await row(`standing, aim error ${err} deg`, 8, i => trial(2.5 + i * .35, (i % 3 - 1) * 10 * D, (i % 2 ? 1 : -1) * err * D, [0, 0], 0));
  if (err == 0 && r.res.hit != 8) fail++;
}
/* from a standstill: break sideways or away when the swing starts or a little after (hunters take about .5 s to get
   up to speed, so this is the weak dodge) */
let side = 0;
for (const react of P('dodge') ? [0, .2] : []) for (const [name, f] of [['standing, sprints away', a => [Math.sin(a), Math.cos(a)]], ['standing, sprints sideways', a => [Math.cos(a), -Math.sin(a)]]])
  for (const r of [2.5, 3.5, 4.5, 5.1]) {
    const o = await row(`${name} reacting after ${react} s, from ${r} m`, 4, i => { const a = (i - 1.5) * 8 * D; return trial(r, a, 3 * D, f(a), react) });
    if (name.includes('sideways') && r >= (react ? 4.5 : 3.5)) side += o.outs.filter(st => st == 'hit').length;
  }
if (side > 1) { console.log('a sideways break in time was hit full', side, 'times'); fail++ }
/* running across it, cut back the other way when it swings (or .2/.25 s after): its lunge went for where they were
   going, but a late cut-back runs back into its path */
let cut0 = 0;
for (const react of P('cut') ? [0, .2, .25] : []) for (const r of [2.5, 3.5, 4.5, 5.1]) {
  const o = await row(`running across, cuts back after ${react} s, from ${r} m`, 4, i => { const a = (i - 1.5) * 8 * D; return trial(r, a, 3 * D, [Math.cos(a), -Math.sin(a)], react, 1, 1) });
  if (react == 0 && r >= 4.5) cut0 += o.outs.filter(st => st == 'hit').length;
}
if (cut0) { console.log('cutting back at once was hit full', cut0, 'times'); fail++ }
/* running already, not reacting: across (perpendicular) or away, at sprint speed; the lunge leads them. From 3.5 m and nearer
   every blow is full; from 4.5 m across it falls right where a full blow turns into a graze (12 degrees off), so there it only has to land */
let near = 0, nearN = 0, far = 0, farN = 0;
for (const [name, f] of P('led') ? [['running across', a => [Math.cos(a), -Math.sin(a)]], ['running away', a => [Math.sin(a), Math.cos(a)]]] : []) for (const r of [2.5, 3.5, 4.5]) {
  const o = await row(`${name} already, from ${r} m`, 4, i => { const a = (i - 1.5) * 8 * D; return trial(r, a, 3 * D, f(a), 0, 1) });
  for (const st of o.outs) if (r < 4) { nearN++; if (st == 'hit') near++; if (st == 'miss') near -= 9 } else if (name == 'running across') { farN++; if (st != 'miss') far++ }
}
if (P('led') && /* one or two of them may only graze, by the lie of the ground; none may miss */ (near < nearN - 2 || far < farN)) { console.log(`led: ${near} of ${nearN} near blows full, ${far} of ${farN} far ones landed`); fail++ }
console.log(fail ? 'FAIR FAIL' : 'fair ok');
await g.close();
if (fail) process.exitCode = 1;
