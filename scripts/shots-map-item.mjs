// The map you carry, in the browser (owner messages 216, 223; 36d-map-item): opened with the mouse, the touch button and the
// controller, seen by you by day, at dusk and at night with a torch, on somebody else, folded in the hand and on the ground.
// Usage: node scripts/shots-map-item.mjs [size=1280x720] [quality=low] [out=.shots-gp/map] [seed=5]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, [w, h] = arg('size', '1280x720').split('x').map(Number), touch = Math.min(w, h) < 500, tag = w + 'x' + h;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const g = await boot({out: arg('out', '.shots-gp/map'), role: 'h', w, h, day: true, quality: arg('quality', 'low'), seed: +arg('seed', 5), touch: touch ? 1 : 0, pre: 'SET.max=3;SET.mon=1'}), {E, p} = g;
/* pictures straight off the game's canvas in the frame that drew them: a page picture waits for the whole browser, which on a machine full of
   other work took longer than anybody waits. One picture of the page itself (buttons, words) comes last */
const {writeFileSync, readFileSync} = await import('node:fs'), page = g.shot;
g.shot = async n => { const u = await E(`(()=>{tick(1/60);return gl.canvas.toDataURL('image/png')})()`), f = g.out + '/' + n + '.png'; writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log('shot', n); return f };
await E(`monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0];m.ai=null});hunters().filter(h=>h!==G.me).forEach(h=>{h.ai=null});
  window.keep=()=>monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0];m.vel=[0,0,0]});window.fwd=n=>{for(let i=0;i<n;i++){T0+=1/30;logic(1/30);keep()}};
  {const r=REGL.filter(r=>r.t=='cabin').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0],[x,z]=toW(r,0,16),e=G.me;e.pos=[x,terrainH(x,z),z];IN.yaw=atan2(r.x-x,r.z-z);IN.pitch=-.05;e.lt=null;e.tool={id:77001,k:'map'};e.ap.st=8;refreshHold(e);CAMV.bp=null}
  ${touch ? `TOUCH=true;DEV='touch';document.body.classList.add('touch');buildTouch();$('touch').hidden=false;` : ''}0`);
/* a night of Objectives with several jobs, the first of them done: what stands on the map (36e, owner message 290) */
await E(`Object.assign(G.setup,{mode:'obj',goals:5,seed:'${arg('night', 'N1')}'});modeStart(G.setup);stageNext();0`);
await g.tick(3, 1 / 20); await g.shot(tag + '-folded');
/* the drawing gets ready by itself while it is in the hand */
let n = 0; for (; n < 400 && await E(`MAPT.wc!==mapKey()`); n++) await E(`for(let i=0;i<4;i++)mapTick();0`); ok(n < 400, 'the sheet is drawn while you carry it'); 
ok(await E('!!(MS.mapO&&MS.map&&MS.mapO.n>10&&MS.mapO.va)'), 'the sheet has a mesh to draw in the hands'); 
ok(await E(`(()=>{const it=mapDraw();let a=[],t;do{t=performance.now();var r=it.next();a.push([Math.round(performance.now()-t),a.length])}while(!r.done);const all=a.reduce((s,q)=>s+q[0],0);a.sort((x,y)=>y[0]-x[0]);window.__sl=a.slice(0,5).map(q=>q[0]+' ms at '+q[1]).join(', ')+'; '+a.length+' slices, '+all+' ms in all'+(()=>{const t=performance.now();if(MAPT.cv&&MAPT.tex){mapUpload();gl.finish()}return ', marked and shown in '+Math.round(performance.now()-t)+' ms'})();return a[0][0]<all*.15})()`), `in slices, none of them a big part of it (${await E('window.__sl')}; this machine is loaded)`);
/* the sheet by itself, as it goes to the graphics card; and there is land on it, in every part of it, not a blank or black page */
{ const u = await E(`(()=>{const C=document.createElement('canvas');C.width=C.height=1024;C.getContext('2d').drawImage(MAPT.top,0,0,1024,1024);return C.toDataURL('image/jpeg',.85)})()`); writeFileSync(g.out + '/' + tag + '-sheet.jpg', Buffer.from(u.split(',')[1], 'base64'));
  const q = JSON.parse(await E(`(()=>{const C=MAPT.cv,n=C.width,d=C.getContext('2d').getImageData(0,0,n,n).data,o=[];for(let j=0;j<4;j++)for(let i=0;i<4;i++){let k=0,m=0;for(let y=j*n/4|0;y<(j+1)*n/4;y+=2)for(let x=i*n/4|0;x<(i+1)*n/4;x+=2){m++;if(d[(y*n+x)*4]<110)k++}o.push(k/m)}return JSON.stringify(o)})()`)); ok(q.every(v => v > .01 && v < .6), 'there is land in every part of it, ink on paper (' + q.map(v => Math.round(v * 100)).join() + ' % ink)');
  ok(await E(`nightPlaces(G.me).some(q=>q.done)&&nightPlaces(G.me).some(q=>q.k=='out')&&MAPT.mk==mapMarks()`), 'with tonight\'s places on it') }
/* how bright the sheet is on the screen, in the middle of the view */
const lum = async f => await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const w = Math.round(i.width * .1), h = Math.round(i.height * .1), d = x.getImageData((i.width >> 1) - w, (i.height >> 1) - h, 2 * w, 2 * h).data; let hi = []; for (let k = 0; k < d.length; k += 16) hi.push(d[k]); hi.sort((a, b) => a - b); return [hi[hi.length * .15 | 0], hi[hi.length * .85 | 0]] }, readFileSync(f).toString('base64'));
/* a real finger on the button (what the browser makes of a touch, not an event of ours) */
const cdp = touch && await p.context().newCDPSession(p), tap = async () => { const [x, y, top] = JSON.parse(await E(`(()=>{const b=TB.use.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,t=document.elementFromPoint(x,y);return JSON.stringify([x,y,t===TB.use||TB.use.contains(t)])})()`)); ok(top, 'the button is there to be pressed'); await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y, id: 1}]}); await E(`fwd(2);0`); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await E(`fwd(25);0`) };
if (touch) { await tap(); ok(await E('mapUp(G.me)'), 'a finger on the button opens it'); await tap(); ok(!await E('mapUp(G.me)'), 'and folds it'); await tap(); ok(await E('mapUp(G.me)'), 'and opens it again') }
else { await E(`useDown();fwd(1);useUp();fwd(25);0`); ok(await E('mapUp(G.me)'), 'a click opens it') }
await g.tick(8, 1 / 20); { const f = await g.shot(tag + '-open'), l = await lum(f); ok(l[1] > 60 && l[1] - l[0] > 25, 'on a clear night without a light it can be read (' + l + ')') }
/* the other three ways round: the paper never goes black because the light is behind it */
{ const y = await E('IN.yaw'); for (const k of [1, 2, 3]) { await E(`IN.yaw=${y}+${k}*PI/2;fwd(12);0`); await g.tick(4, 1 / 20); const l = await lum(await g.shot(tag + '-open-' + k)); ok(l[1] > 60 && l[1] - l[0] > 25, 'and turned ' + k * 90 + ' degrees (' + l + ')') } await E(`IN.yaw=${y};fwd(12);0`) }
ok(await E(`!(+aimDotEl().style.opacity>0)`), 'no aiming dot on the sheet');
await E(`IN.my=1;fwd(30);0`); await g.tick(2, 1 / 20); await g.shot(tag + '-walking'); await E('IN.my=0;0');
/* look up over it */
await E(`IN.pitch=.35;0`); await g.tick(4, 1 / 20); await g.shot(tag + '-look-up'); await E(`IN.pitch=-.05;0`);
/* at night: with nothing, with a torch */
await E(`window.DAY=0;G.t=G.len*.4;0`); await g.tick(6, 1 / 20); { const l = await lum(await g.shot(tag + '-night')); ok(l[1] > 60 && l[1] - l[0] > 20, 'at night without a light: dim, but it can be read (' + l + ')') }
await E(`G.me.lt={id:77002,k:'torch',fuel:300,lit:1};refreshHold(G.me);fwd(20);0`); await g.tick(8, 1 / 20); await g.shot(tag + '-night-torch');
await E(`G.me.lt={id:77003,k:'flash',fuel:300,lit:1};refreshHold(G.me);fwd(20);0`); await g.tick(8, 1 / 20); await g.shot(tag + '-night-flash');
/* somebody else with one */
await E(`window.DAY=1;G.me.lt=null;G.me.tool=null;refreshHold(G.me);{const o=hunters().find(h=>h!==G.me),e=G.me,a=IN.yaw;o.lt={id:77012,k:'torch',fuel:300,lit:1};o.tool={id:77009,k:'map',open:1};refreshHold(o);const x=e.pos[0]+sin(a)*2.3,z=e.pos[2]+cos(a)*2.3;o.pos=[x,terrainH(x,z),z];o.yaw=o.look=a+PI*.7;window.oth=o;keep0=keep;keep=()=>{keep0();o.pos=[x,terrainH(x,z),z];o.yaw=o.look=a+PI*.7}}fwd(30);0`.replace('keep0=keep;keep=', 'const keep0=keep;window.keep=')); await g.tick(8, 1 / 20); await g.shot(tag + '-other'); await E(`oth.lt={id:77013,k:'flash',fuel:300,lit:1};refreshHold(oth);fwd(20);0`); await g.tick(6, 1 / 20); await g.shot(tag + '-other-flash');
/* on the ground */
await E(`dropItem(oth,'tool');fwd(40);IN.pitch=-.5;0`); await g.tick(6, 1 / 20); await g.shot(tag + '-ground');
/* a controller */
if (!touch) { await E(`G.me.tool={id:77011,k:'map'};refreshHold(G.me);DEV='pad';fwd(10);window.__pb=Array.from({length:17},()=>({pressed:false,value:0}));navigator.getGamepads=()=>[{connected:true,mapping:'standard',id:'x',index:0,axes:[0,0,0,0],buttons:__pb}];0`);
  await E(`{const b=+bindsOf('pad','use')[0].slice(1);for(let i=0;i<4;i++){padPoll(.03);fwd(1)}__pb[b]={pressed:true,value:1};for(let i=0;i<2;i++){padPoll(.03);fwd(1)}__pb[b]={pressed:false,value:0};padPoll(.03);fwd(20)}0`); ok(await E('mapUp(G.me)'), 'the controller opens it') }
await E(`G.me.tool={id:77013,k:'map',open:1};refreshHold(G.me);IN.pitch=-.05;fwd(25);0`); await g.tick(3, 1 / 20); ok(await E(`document.body.classList.contains('mapup')&&['pr','atp','nah'].every(i=>!$(i)||getComputedStyle($(i)).visibility=='hidden')`), 'no names and no offers over the drawing'); await page(tag + '-page').catch(e => console.log('no picture of the page: ' + e.message.split('\n')[0]));
console.log(bad ? bad + ' failed' : 'the map in your hands: ok'); await g.close(); process.exit(bad || process.exitCode ? 1 : 0);
