// QA round 1 probe for stream weapons: touch buttons per held thing (phone 844x390), throws (spear, rock), rifle,
// aim toggle, held weapons at night with the HUD, first and third person at desktop size.
// Usage: node scripts/qa-weapons-r1.mjs [part=touch,throw,rifle,night]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const PART = arg('part', 'touch,throw,rifle,night').split(',');
const OUT = '.shots-qa/r1';
let g;
for (let i = 0; ; i++) { try { g = await boot({out: OUT, role: 'h', w: +arg('w', 844), h: +arg('h', 390), day: false}); break } catch (e) { if (i > 10) throw e; console.log('boot retry', e.message); await new Promise(r => setTimeout(r, 20000)) } }
const {E} = g;
const log = async (lbl, s) => console.log(lbl, await E(s));
await E(`window.__NOPOST=1;audioInit=()=>{};(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(i%20-10)*6,z=m.pos[2]+(floor(i/20)-10)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<7)c++});const sl=abs(terrainH(x+5,z)-terrainH(x-5,z))+abs(terrainH(x,z+5)-terrainH(x,z-5));const s=c*3+sl*3+(propHit([x,terrainH(x,z)+1,z],6)?20:0)+(structAt(x,z)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+70+o.id*3,0,best[1]+70];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}
 window.__ev=[];const f0=fxHook;fxHook=e=>{f0(e);if(/shot|hitm|thr/.test(e.type)||e.type=='snd')__ev.push(e.type+':'+(e.n||''))};G.t=G.len*.3;return best})()`);
const place = (k, sl = 'tool', ex = '') => E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.use=null;m.act=null;m.vel=[0,0,0];m.life=maxLife(m);m.en=100;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.05;IN.d={};IN.e={};IN.rmb=0;IN.thw=0;
 m.lt=null;m.tool=null;${k ? (sl == 'lt' ? `m.lt={id:G.nid++,k:'${k}',fuel:300,lit:1}` : `m.tool={id:G.nid++,k:'${k}'${k == 'shotgun' ? ',ammo:2' : k == 'revolver' ? ',ammo:6' : k == 'rifle' ? ',ammo:5' : ''}}`) : ''};refreshHold(m);CAMV.force=null;${ex};__ev=[];return 0})()`);
const run = n => g.logic(n);
/* a page screenshot of a WebGL frame hangs on this loaded machine: read the canvas, show it as an image under the HUD, screenshot that */
const NODRAW = arg('nodraw', '') == '1';
g.shot = async n => { if (NODRAW) { await E(`canvas.style.visibility='hidden';0`); await g.p.screenshot({path: `${OUT}/${n}.png`, timeout: 300000}); await E(`canvas.style.visibility='';0`); console.log('shot (HUD only)', n); return }
  await g.tick(1); const u = await E(`(()=>{tick(1e-4);return canvas.toDataURL('image/jpeg',.92)})()`);
  await E(`(()=>{let im=document.getElementById('__qi');if(!im){im=document.createElement('img');im.id='__qi';canvas.parentNode.insertBefore(im,canvas.nextSibling)}const r=canvas.getBoundingClientRect();im.style.cssText='position:fixed;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;pointer-events:none;z-index:'+(getComputedStyle(canvas).zIndex=='auto'?0:getComputedStyle(canvas).zIndex);im.src=${JSON.stringify('')}+arguments[0];return 0})()`.replace('arguments[0]', JSON.stringify(u)));
  await E(`canvas.style.visibility='hidden';0`); await g.p.screenshot({path: `${OUT}/${n}.png`, timeout: 300000}); await E(`canvas.style.visibility='';document.getElementById('__qi').remove();0`); console.log('shot', n) };
console.log('booted');

if (PART.includes('touch')) {
  await E(`setDev('touch',1);TOUCH=true;DEV='touch';S.hint=1;buildTouch();$('touch').hidden=false;
   window.__tb=id=>{const b=TB[id];if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,b.hidden]};
   window.__pe=(id,t)=>{const b=TB[id];const r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent(t,{pointerType:'touch',pointerId:9,clientX:r.x+r.width/2,clientY:r.y+r.height/2,bubbles:true,cancelable:true,buttons:t=='pointerup'?0:1,pressure:t=='pointerup'?0:.5}))};0`);
  const st = () => E(`JSON.stringify({use:TB.use&&TB.use.innerHTML.length,useI,thr:TB.throw?TB.throw.hidden:'none',tool:G.me.tool&&G.me.tool.k,lt:G.me.lt&&G.me.lt.k,anim:G.me.anim&&G.me.anim.n,ev:__ev.slice(-6)})`);
  for (const [k, sl] of [['rock'], ['stick'], ['knife'], ['spear'], ['sledge'], ['flash', 'lt'], ['torch', 'lt'], ['shotgun'], [null]]) {
    await place(k, sl); await run(3); await E('hud(1/30);0');
    console.log('touch hold', k, await st());
    if (k == 'rock' || k == 'spear') await g.shot(`touch-${k}-idle`);
    // tap Use: should bash, item stays in hand
    await E(`__pe('use','pointerdown');0`); await run(3); await E(`__pe('use','pointerup');0`); await run(8); await E('hud(1/30);0');
    console.log('  after Use tap', k, await st());
    if (k == 'rock') await g.shot(`touch-${k}-after-use`);
  }
  // walk next to a flashlight lying on the ground with a rock in hand: does Use icon swap?
  await place('rock'); await E(`(()=>{const m=G.me;G.items.push({id:G.nid++,k:'flash',p:[m.pos[0]+.6,terrainH(m.pos[0]+.6,m.pos[2]+.6)+.05,m.pos[2]+.6],yaw:0});return 0})()`);
  await run(3); await E('hud(1/30);0'); console.log('rock near a flashlight on the ground', await st()); await g.shot('touch-rock-near-flash');
  // hold Throw with a rock, let go: should throw
  await place('rock'); await run(2);
  await E(`__pe('throw','pointerdown');0`); await run(10); await E('hud(1/30);0'); console.log('throw held', await st(), await E('JSON.stringify({thw:IN.thw,rmb:IN.rmb})'));
  await g.shot('touch-rock-throw-aim');
  await E(`__pe('throw','pointerup');0`); await run(10); console.log('throw released', await st());
  // spear throw on touch
  await place('spear'); await run(2); await E(`__pe('throw','pointerdown');0`); await run(10); await g.shot('touch-spear-throw-aim'); await E(`__pe('throw','pointerup');0`); await run(10); console.log('spear throw released', await st());
  // loaded shotgun: tap Throw
  await place('shotgun'); await run(2); await E(`__pe('throw','pointerdown');0`); await run(2); await E(`__pe('throw','pointerup');0`); await run(10); console.log('loaded shotgun, Throw tapped', await st());
  await E(`setDev('kb',1);TOUCH=false;DEV='kb';buildTouch();$('touch').hidden=true;0`);
}

if (PART.includes('throw')) {
  // spear thrown at a trunk from the side: sequence
  await place('spear');
  const tr = await E(`(()=>{const m=G.me;let b=null,bd=1e9;treesNear(m.pos[0],m.pos[2],t=>{const d=hypot(t.x-m.pos[0],t.z-m.pos[2]);if(d>6&&d<bd){bd=d;b=t}});if(!b)return null;window.__tr=b;const p=[b.x-sin(.0)*0,0,b.z];m.pos=[b.x,0,b.z-7];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;IN.yaw=0;const v=[b.x-m.pos[0],terrainH(b.x,b.z)+1.4-(m.pos[1]+1.6),b.z-m.pos[2]];IN.yaw=atan2(v[0],v[2]);IN.pitch=atan2(v[1],hypot(v[0],v[2]))+.05;return [b.x,b.z,bd]})()`);
  console.log('tree', tr);
  await E(`S.fp=0;0`); await run(15);
  await E(`IN.rmb=1;throwAimDown();0`); await run(14); await g.shot('spear-throw-aim-tp');
  await E(`IN.rmb=0;throwAimUp();0`);
  for (let i = 0; i < 8; i++) { await run(3); if (i == 1) await E(`(()=>{const m=G.me;const y=IN.yaw+1.4;const t=add(m.pos,[sin(IN.yaw)*3.5,1.4,cos(IN.yaw)*3.5]);const D=norm([-sin(y),-.05,-cos(y)]);CAMV.force=[madd(t,D,-5),D,.6];return 0})()`); await g.shot(`spear-throw-f${i}`) }
  console.log('flying/stuck', await E(`JSON.stringify(G.items.filter(i=>i.k=='spear').map(i=>({p:i.p.map(v=>+v.toFixed(2)),v:i.v&&i.v.map(v=>+v.toFixed(2)),stuck:i.stuck||i.st||null})))`));
  await E('CAMV.force=null;0');
}

if (PART.includes('rifle')) {
  await E(`setDev('kb',1);S.fp=0;0`);
  await place('rifle'); await run(16); await g.shot('rifle-tp-rest');
  await E(`IN.rmb=1;0`); await run(14); await g.shot('rifle-tp-aim');
  await E(`IN.e.atk=1;0`); await run(2); await g.shot('rifle-tp-fire'); await run(30);
  console.log('rifle fire events', await E(`JSON.stringify({ammo:G.me.tool&&G.me.tool.ammo,ev:__ev})`));
  await E(`IN.rmb=0;S.fp=1;0`); await place('rifle'); await run(16); await g.shot('rifle-fp-rest');
  await E(`IN.rmb=1;0`); await run(14); await g.shot('rifle-fp-aim'); await E(`IN.e.atk=1;0`); await run(2); await g.shot('rifle-fp-fire'); await E(`IN.rmb=0;S.fp=0;0`);
  // aim toggle setting with the rifle vs the shotgun
  for (const k of ['shotgun', 'rifle']) {
    await place(k); await E(`S.aimToggle=1;INM.aim=0;INM.rmb=0;0`);
    await E(`IN.rmb=1;0`); await run(2); await E(`IN.rmb=0;0`); await run(8);
    console.log('aim toggle latched?', k, await E(`JSON.stringify({INMaim:INM.aim,aim:!!G.me.aim})`));
    await E(`S.aimToggle=0;INM.aim=0;0`);
  }
}

if (PART.includes('night')) {
  await g.p.setViewportSize({width: 1280, height: 720}); await E(`dispatchEvent(new Event('resize'));0`);
  await E(`setDev('kb',1);S.hint=1;0`);
  for (const k of ['knife', 'hatchet', 'machete', 'spear', 'bat', 'shovel', 'sledge', 'pan', 'rifle']) {
    await E('S.fp=0;0'); await place(k); await run(20); await g.shot(`night-tp-${k}`);
    await E(`IN.e.atk=1;0`); await run(6); await g.shot(`night-tp-${k}-swing`); await run(20);
    await E('S.fp=1;0'); await place(k); await run(20); await g.shot(`night-fp-${k}`);
    await E(`IN.e.atk=1;0`); await run(5); await g.shot(`night-fp-${k}-swing`); await run(20);
  }
  await E('S.fp=0;0');
}
await g.close();
