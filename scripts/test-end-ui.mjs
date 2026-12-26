// The end of the night by hand: marks and rows light up together, a click or a tap flies down, dragging turns, the
// wheel and a pinch zoom, keys and a controller go to the next one and back to the map, the camera stays out of the
// ground, and after you die the same camera watches the others (docs/work/end-of-night.md).
// Usage: node scripts/test-end-ui.mjs [size=1280x720]
import {boot} from './lib-gp.mjs';
import {END_SCENE} from './lib-end-night.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const [w, h] = arg('size', '1280x720').split('x').map(Number), tag = `ui-${w}x${h}`;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t) };
const g = await boot({out: '.shots-gp/end', role: 'h', w, h, day: false, seed: 4, pre: 'SET.max=9;SET.mon=1'}), {E, p} = g, wait = ms => new Promise(r => setTimeout(r, ms));
/* the pictures are for a person to look at; a slow software renderer must not fail the checks */
const shot = async n => { try { await g.shot(n, 30000) } catch (e) { console.log('(no screenshot ' + n + ': ' + e.message.split('\n')[0] + ')') } };
const run = n => E(`for(let i=0;i<${n};i++){T0+=1/30;stageCam(1/30)}0`), mode = () => E('EN.mode+EN.at');
/* watching the others: dead, then the edges, the wheel, the keys */
await E(END_SCENE); await E(`G.ents.forEach(e=>{e.ai=null});const h=G.me;h.killer=0;killH(h,'fell',1);for(let i=0;i<60;i++){T0+=1/30;logic(1/30)}0`);
await g.tick(3); ok(await E('watching()'), 'dead: watching'); ok(await E('OC.on') == 1, 'with the orbit camera'); await shot(tag + '-watch-me');
const s0 = await E('CAMV.spec'); await p.keyboard.press('ArrowRight'); for (let i = 0; i < 4; i++) await g.tick(4); await g.tick(6); ok(await E('OC.who!=G.me.id'), 'Right goes to somebody else'); await shot(tag + '-watch-next');
const d0 = await E('OC.dT'); await p.mouse.move(w / 2, h / 2); await p.mouse.wheel(0, 300); await wait(150); ok(await E('OC.dT') > d0, 'the wheel zooms out');
ok(await E('$("spN").hidden') == true, 'no edge buttons with a mouse');
await E(`TOUCH=true;DEV='touch';0`); await g.tick(1); ok(!await E('$("spN").hidden'), 'edge buttons on touch'); await shot(tag + '-watch-touch'); const w0 = await E('OC.who'); await E(`$('spN').click();0`); await g.tick(2); ok(await E('OC.who') != w0, 'the right edge is the next one');
await E(`TOUCH=false;DEV='kb';0`);
/* the end */
await E(`__end.make({})`); await E(`__end.over('dawn')`); for (let i = 0; i < 60 && await E('G.phase') == 'rise'; i++) await E('__end.rise(10)');
for (let i = 0; i < 400 && await E('NMAP.land') != 2; i++) await wait(50);
await E('$("enM").classList.contains("in")'); await run(40); await wait(1300);
ok(await mode() == 'map-1', 'the map is first'); ok(await E('endHidden()'), 'nothing is drawn under the map');
/* only the map sheet is paper; the heading, list and buttons sit on the game's dark screen (owner) */
ok(await E(`(()=>{const rp=document.querySelector('#end .rp'),en=$('enS');return getComputedStyle(en).backgroundImage.includes('radial-gradient')&&getComputedStyle(rp).backgroundImage.includes('linear-gradient')&&getComputedStyle(rp).color=='rgb(236, 228, 208)'&&getComputedStyle(rp,'::after').content=='none'})()`),'only the map is paper; the panel is dark like the game');
/* an X for everyone who died, exactly there, and nothing else: no monster, nobody who lived, no words, and nothing that answers a press (owner message 250) */
const box = await E(`JSON.stringify(EN.L.filter(q=>q.mk).map(q=>{const r=q.mk.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,EN.V.X(q.at[0]),EN.V.Y(q.at[1])]}))`).then(JSON.parse);
ok(box.length > 1 && box.length == await E(`EN.L.filter(q=>!q.mon&&q.kind=='dead').length`) && await E(`document.querySelectorAll('.enm').length`) == box.length && await E(`EN.L.some(q=>q.kind!='dead'&&!q.mon&&!q.mk)&&EN.L.filter(q=>q.mon).every(q=>!q.mk)`), `an X for each of the ${box.length} who died, none for a monster or whoever lived`);
ok(box.every(b => Math.hypot(b[0] - b[2], b[1] - b[3]) < 1.5 && b[0] > 0 && b[1] > 0 && b[0] < w && b[1] < h), 'each exactly where it was');
ok(await E(`document.querySelectorAll('#enS :is(button,a,[role=button],[tabindex],.enm[onclick]):not(#enZ)').length==0&&[...document.querySelectorAll('.enm')].every(b=>getComputedStyle(b).pointerEvents=='none')`), 'nothing on the map is a button');
await p.mouse.move(box[1][0], box[1][1]); await wait(80); ok(await E('EN.hi') == -1, 'the pointer over an X does nothing');
await p.mouse.click(box[1][0], box[1][1]); await wait(400); ok(await mode() == 'map-1' && await E('EN.hi') == -1, 'nor does a click');
await p.hover('#tbl .rw >> nth=3'); await wait(80); ok(await E(`EN.hi==3&&(!EN.L[3].mk||EN.L[3].mk.classList.contains('on'))&&$('enK').classList.contains('one')`), 'a row lights its way');
/* ink on paper and no names (owner message 214) */
ok(await E(`!$('enK').textContent.trim()`), 'no names and no words on the map');
/* blood where somebody died, no two alike (owner message 223), and none anywhere else */
const red = JSON.parse(await E(`(()=>{const C=$('enY'),c=C.getContext('2d'),V=EN.V,S=C.width/(V.W*(1+2*NM_OVER)),red=q=>{const n=Math.round(13*S),d=c.getImageData(Math.round((V.X(q.at[0])+V.W*NM_OVER)*S)-n,Math.round((V.Y(q.at[1])+V.H*NM_OVER)*S)-n,2*n,2*n).data;let r=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>60&&d[i]>d[i+1]*1.7)r++;return r/(4*n*n)},D=EN.L.filter(q=>q.mk);return JSON.stringify({dead:D.map(red),live:EN.L.filter(q=>q.at&&!q.mk&&!D.some(o=>hypot(V.X(o.at[0])-V.X(q.at[0]),V.Y(o.at[1])-V.Y(q.at[1]))<75)).map(red)})})()`));
ok(red.dead.every(v => v > .25) && new Set(red.dead.map(v => v.toFixed(3))).size > 1 && red.live.every(v => v < .05), 'blood where somebody died, no two alike, and none where they lived ' + JSON.stringify([red.dead, red.live].map(a => a.map(v => +v.toFixed(2)))));
ok(await E(`(()=>{for(const id of ['enM','enY']){const C=$(id),d=C.getContext('2d').getImageData(0,0,C.width,C.height).data;for(let i=0;i<d.length;i+=4)if(d[i+3]>90&&(d[i+1]>d[i]+8||d[i+2]>d[i+1]+8||id=='enM'&&d[i]>60&&d[i]>d[i+1]*2))return false}return true})()`), 'ink and paper, nothing in colours, and no blood but the stains on the jottings');
/* the map pushed about and brought nearer (owner message 214: "I can't hover and zoom around people") */
await p.mouse.move(5, h - 5); const V = () => E('JSON.stringify([EN.V.k/EN.V0.k,EN.V.wx,EN.V.wz,EN.hi,$("enZ").hidden,EN.V.X(EN.L[1].at[0]),EN.V.Y(EN.L[1].at[1]),EN.mode])').then(JSON.parse), fr = JSON.parse(await E('JSON.stringify(EN.V.F)')), cx = fr.x + fr.w / 2, cy = fr.y + fr.h / 2;
let v0 = await V(); await p.mouse.move(cx, cy); for (let i = 0; i < 4; i++) await p.mouse.wheel(0, -120); await wait(250); let v1 = await V(); ok(v1[0] > 1.8 && !v1[4], 'the wheel brings the map nearer ' + v1[0].toFixed(2));
await p.mouse.down(); await p.mouse.move(cx + 60, cy + 40, {steps: 4}); await p.mouse.up(); await wait(150); let v2 = await V(); ok(v2[1] < v1[1] - 1 && v2[2] < v1[2] - 1 && v2[7] == 'map', 'a drag pushes it, and flies nowhere');
for (let i = 0; i < 200 && await E('NMAP.land!=2||$("enM").inkV.k!=EN.V.k'); i++) await wait(60); ok(await E('$("enM").inkV.k==EN.V.k'), 'and it is drawn anew for there');
await E(`$('enZ').click();0`); await wait(150); v2 = await V(); ok(Math.abs(v2[0] - 1) < .001 && v2[4] && Math.hypot(v2[5] - v0[5], v2[6] - v0[6]) < 1, 'Back to the night: as it was');
/* fingers on the map: two apart bring it nearer, two quick taps on paper bring it back */
await E(`DEV='touch';TOUCH=true;0`); const fing = (t, id, x, y, sel) => E(`${sel || "$('enK')"}.dispatchEvent(new PointerEvent('${t}',{pointerId:${id},pointerType:'touch',isPrimary:${id == 21},clientX:${x},clientY:${y},bubbles:true}));0`);
await fing('pointerdown', 21, cx - 20, cy); await fing('pointerdown', 22, cx + 20, cy); for (let i = 1; i < 6; i++) { await fing('pointermove', 21, cx - 20 - i * 12, cy); await fing('pointermove', 22, cx + 20 + i * 12, cy) } await fing('pointerup', 21, 0, 0); await fing('pointerup', 22, 0, 0); await wait(150); v1 = await V(); ok(v1[0] > 1.6 && v1[7] == 'map', 'two fingers bring the map nearer ' + v1[0].toFixed(2));
for (let i = 0; i < 2; i++) { await fing('pointerdown', 21, cx, cy); await fing('pointerup', 21, cx, cy) } await wait(150); v1 = await V(); ok(Math.abs(v1[0] - 1) < .001, 'two quick taps bring it back');
await E(`EN.L[3].row.click();0`); ok(await mode() == 'fly3', 'a row goes there with the first tap'); await run(60); await E(`endUp();0`); await run(60); ok(await mode() == 'map-1', 'and back');
await E(`DEV='kb';TOUCH=false;endHi(-1);0`);
await E('EN.L[1].row.click();0'); ok(await mode() == 'fly1', 'a click flies'); await run(60); ok(await mode() == 'look1', 'and arrives'); ok(await E('EN.cover') == 0, 'the map is gone');
const y0 = await E('OC.yT'); await p.mouse.move(w * .5, h * .45); await p.mouse.down(); await p.mouse.move(w * .5 + 128, h * .45, {steps: 4}); await p.mouse.up(); ok(Math.abs(await E('OC.yT') - y0) > .3, 'a drag turns it');
const z0 = await E('OC.dT'); await p.mouse.wheel(0, -200); await wait(150); ok(await E('OC.dT') < z0, 'the wheel zooms in');
/* every way round, near and far: never in the ground, never through what it looks at */
let low = 0, far = 0; for (let i = 0; i < 24; i++) { await E(`orbTurn(TAU/12,${i % 2 ? .3 : -.3});orbZoom(${i % 3 ? 1.3 : .5});0`); await run(8); const [a, b] = JSON.parse(await E(`JSON.stringify([OC.c,(()=>{const D=orbDir(OC.y,max(ORB_DN,OC.p+OC.pp)),c=madd(OC.aim,D,-OC.c);return c[1]-terrainH(c[0],c[2])})()])`)); if (b < -.6) low++; if (a > 12) far++ } ok(!low && !far, `round and round it stays out of the ground (${low} low)`);
await p.keyboard.press('ArrowRight'); ok(await mode() == 'fly2', 'Right flies to the next'); await run(90); ok(await mode() == 'look2', 'and arrives'); await p.keyboard.press('ArrowLeft'); await run(90); ok(await mode() == 'look1', 'Left goes back');
await p.keyboard.press('Escape'); ok((await mode()).startsWith('fly'), 'Escape lifts off'); await run(60); ok(await mode() == 'map-1', 'to the map'); ok(!await E('$("end").hidden'), 'still on the results');
await E(`EN.L[4].row.focus();0`); await p.keyboard.press('Enter'); await run(60); ok(await mode() == 'look4', 'Enter on a row flies there');
ok(await E('endBack()') === true, 'the Back button goes to the map'); await run(60); ok(await mode() == 'map-1', 'there'); ok(await E('endBack()') === false, 'then Back is the menu\'s own');
/* a controller */
await E(`endPick(1);0`); await run(60); await E(`window.__b=[...Array(17)].map(()=>0);window.__g={buttons:[...Array(17)].map(()=>({value:0,pressed:false}))};__b[5]=1;endPad(__b,[],__g,[0,0],[0,0],.016);0`); ok(await mode() == 'fly2', 'the right bumper'); await run(90);
const y1 = await E('OC.yT'); await E('__b[5]=0;endPad(__b,[],__g,[0,0],[.9,0],.05);0'); ok(await E('OC.yT') != y1, 'the right stick turns'); await E('__b[1]=1;endPad(__b,[],__g,[0,0],[0,0],.016);0'); await run(60); ok(await mode() == 'map-1', 'B: the map');
/* fingers */
await E(`TOUCH=true;DEV='touch';endPick(3);0`); await run(60); const t0 = await E('OC.dT'), send = (t, id, x, y) => E(`$('end').dispatchEvent(new PointerEvent('${t}',{pointerId:${id},pointerType:'touch',clientX:${x},clientY:${y},bubbles:true}));0`);
await send('pointerdown', 11, w * .45, h * .5); await send('pointerdown', 12, w * .55, h * .5); for (let i = 1; i < 6; i++) { await send('pointermove', 11, w * (.45 - i * .02), h * .5); await send('pointermove', 12, w * (.55 + i * .02), h * .5) } await send('pointerup', 11, 0, 0); await send('pointerup', 12, 0, 0); ok(await E('OC.dT') < t0, 'two fingers apart: nearer');
/* less motion */
await E(`S.calm=true;endPick(5);0`); await run(4); ok(await E('!!EN.cut&&!OC.fly'), 'calm: the picture goes dark first'); await run(20); ok(await mode() == 'look5' && await E('!OC.fly'), 'and there it is, no flight'); await E('endUp();0'); await run(20); ok(await mode() == 'map-1', 'and back');
/* torn in half: two halves lying apart, both drawn by the camera's subject; the blood of the one in a house at its floor */
const torn = JSON.parse(await E(`JSON.stringify(G.ents.filter(e=>e.torn&&e.rig&&e.rig.w).map(e=>[dist2(e.rig.w.pel,e.rig.w.che),e.rig.w.pel[1]-terrainH(e.rig.w.pel[0],e.rig.w.pel[2])]))`)); ok(torn.length && torn.every(q => q[0] > .5), 'torn in half: the halves lie apart ' + torn);
/* the same night again, or another: its list from the top */
await E(`$('tbl').scrollTop=9999;0`); const st = await E(`$('tbl').scrollTop`); await E(`resScene(G.R,false);0`); ok(st > 0 && await E(`$('tbl').scrollTop`) == 0, 'the list opens at its top');
/* and on: the menu, with nothing left behind */
await E(`S.calm=false;menuScene();0`); ok(await E(`EN.mode==''&&!NMAP.land&&$('enM').width==1&&$('enY').width==1`), 'nothing of it stays in memory'); await g.tick(2);
await g.close(); console.log(bad ? bad + ' failed' : 'end of the night by hand ok'); process.exit(bad || process.exitCode ? 1 : 0);
