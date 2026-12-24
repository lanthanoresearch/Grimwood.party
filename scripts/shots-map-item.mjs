// The map you carry, in the browser (owner messages 216, 223; 36d-map-item): opened with the mouse, the touch button and the
// controller, seen by you by day, at dusk and at night with a torch, on somebody else, folded in the hand and on the ground.
// Usage: node scripts/shots-map-item.mjs [size=1280x720] [quality=low] [out=.shots-gp/map] [seed=5]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, [w, h] = arg('size', '1280x720').split('x').map(Number), touch = Math.min(w, h) < 500, tag = w + 'x' + h;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const g = await boot({out: arg('out', '.shots-gp/map'), role: 'h', w, h, day: true, quality: arg('quality', 'low'), seed: +arg('seed', 5), pre: 'SET.max=3;SET.mon=1'}), {E, p} = g;
await E(`monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0];m.ai=null});hunters().filter(h=>h!==G.me).forEach(h=>{h.ai=null});
  window.keep=()=>monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0];m.vel=[0,0,0]});window.fwd=n=>{for(let i=0;i<n;i++){T0+=1/30;logic(1/30);keep()}};
  {const r=REGL.filter(r=>r.t=='cabin').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0],[x,z]=toW(r,0,16),e=G.me;e.pos=[x,terrainH(x,z),z];IN.yaw=atan2(r.x-x,r.z-z);IN.pitch=-.05;e.lt=null;e.tool={id:77001,k:'map'};e.ap.st=8;refreshHold(e);CAMV.bp=null}
  ${touch ? `TOUCH=true;DEV='touch';document.body.classList.add('touch');buildTouch();$('touch').hidden=false;` : ''}0`);
await g.tick(3, 1 / 20); await g.shot(tag + '-folded');
/* the drawing gets ready by itself while it is in the hand */
let n = 0; for (; n < 400 && await E(`MAPT.wc!==mapKey()`); n++) await E(`for(let i=0;i<4;i++)mapTick();0`); ok(n < 400, 'the sheet is drawn while you carry it'); 
ok(await E(`(()=>{const it=mapDraw();let m=0,t;do{t=performance.now();var r=it.next();m=Math.max(m,performance.now()-t)}while(!r.done);window.__sl=Math.round(m);return m<250})()`), `in small slices (longest ${await E('window.__sl')} ms on this machine)`);
if (touch) { await E(`{const b=TB.use.getBoundingClientRect(),o=t=>TB.use.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:5,pointerType:'touch',clientX:b.x+b.width/2,clientY:b.y+b.height/2}));o('pointerdown');fwd(1);o('pointerup');fwd(25)}0`); ok(await E('mapUp(G.me)'), 'the touch button opens it') }
else { await E(`useDown();fwd(1);useUp();fwd(25);0`); ok(await E('mapUp(G.me)'), 'a click opens it') }
await g.tick(8, 1 / 20); await g.shot(tag + '-open');
ok(await E(`!(+aimDotEl().style.opacity>0)`), 'no aiming dot on the sheet');
await E(`IN.my=1;fwd(30);0`); await g.tick(2, 1 / 20); await g.shot(tag + '-walking'); await E('IN.my=0;0');
/* look up over it */
await E(`IN.pitch=.35;0`); await g.tick(4, 1 / 20); await g.shot(tag + '-look-up'); await E(`IN.pitch=-.05;0`);
/* at night: with nothing, with a torch */
await E(`window.DAY=0;G.t=G.len*.4;0`); await g.tick(6, 1 / 20); await g.shot(tag + '-night');
await E(`G.me.lt={id:77002,k:'torch',fuel:300,lit:1};refreshHold(G.me);fwd(20);0`); await g.tick(8, 1 / 20); await g.shot(tag + '-night-torch');
await E(`G.me.lt={id:77003,k:'flash',fuel:300,lit:1};refreshHold(G.me);fwd(20);0`); await g.tick(8, 1 / 20); await g.shot(tag + '-night-flash');
/* somebody else with one */
await E(`window.DAY=1;G.me.lt=null;G.me.tool=null;refreshHold(G.me);{const o=hunters().find(h=>h!==G.me),e=G.me,a=IN.yaw;o.lt={id:77012,k:'torch',fuel:300,lit:1};o.tool={id:77009,k:'map',open:1};refreshHold(o);const x=e.pos[0]+sin(a)*2.3,z=e.pos[2]+cos(a)*2.3;o.pos=[x,terrainH(x,z),z];o.yaw=o.look=a+PI*.7;window.oth=o;keep0=keep;keep=()=>{keep0();o.pos=[x,terrainH(x,z),z];o.yaw=o.look=a+PI*.7}}fwd(30);0`.replace('keep0=keep;keep=', 'const keep0=keep;window.keep=')); await g.tick(8, 1 / 20); await g.shot(tag + '-other'); await E(`oth.lt={id:77013,k:'flash',fuel:300,lit:1};refreshHold(oth);fwd(20);0`); await g.tick(6, 1 / 20); await g.shot(tag + '-other-flash');
/* on the ground */
await E(`dropItem(oth,'tool');fwd(40);IN.pitch=-.5;0`); await g.tick(6, 1 / 20); await g.shot(tag + '-ground');
/* a controller */
if (!touch) { await E(`G.me.tool={id:77011,k:'map'};refreshHold(G.me);DEV='pad';fwd(10);window.__pb=Array.from({length:17},()=>({pressed:false,value:0}));navigator.getGamepads=()=>[{connected:true,mapping:'standard',id:'x',index:0,axes:[0,0,0,0],buttons:__pb}];0`);
  await E(`{const b=padMap().use;for(let i=0;i<4;i++){padPoll(.03);fwd(1)}__pb[b]={pressed:true,value:1};for(let i=0;i<2;i++){padPoll(.03);fwd(1)}__pb[b]={pressed:false,value:0};padPoll(.03);fwd(20)}0`); ok(await E('mapUp(G.me)'), 'the controller opens it') }
console.log(bad ? bad + ' failed' : 'the map in your hands: ok'); await g.close(); process.exit(bad || process.exitCode ? 1 : 0);
