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
const run = n => E(`for(let i=0;i<${n};i++){T0+=1/30;stageCam(1/30)}0`), mode = () => E('EN.mode+EN.at');
/* watching the others: dead, then the edges, the wheel, the keys */
await E(END_SCENE); await E(`G.ents.forEach(e=>{e.ai=null});const h=G.me;h.killer=0;killH(h,'fell',1);for(let i=0;i<60;i++){T0+=1/30;logic(1/30)}0`);
await g.tick(3); ok(await E('watching()'), 'dead: watching'); ok(await E('OC.on') == 1, 'with the orbit camera'); await g.shot(tag + '-watch-me');
const s0 = await E('CAMV.spec'); await p.keyboard.press('ArrowRight'); for (let i = 0; i < 4; i++) await g.tick(4); await g.tick(6); ok(await E('OC.who!=G.me.id'), 'Right goes to somebody else'); await g.shot(tag + '-watch-next');
const d0 = await E('OC.dT'); await p.mouse.move(w / 2, h / 2); await p.mouse.wheel(0, 300); await wait(150); ok(await E('OC.dT') > d0, 'the wheel zooms out');
ok(await E('$("spN").hidden') == true, 'no edge buttons with a mouse');
await E(`TOUCH=true;DEV='touch';0`); await g.tick(1); ok(!await E('$("spN").hidden'), 'edge buttons on touch'); await g.shot(tag + '-watch-touch'); const w0 = await E('OC.who'); await E(`$('spN').click();0`); await g.tick(2); ok(await E('OC.who') != w0, 'the right edge is the next one');
await E(`TOUCH=false;DEV='kb';0`);
/* the end */
await E(`__end.make({})`); await E(`__end.over('dawn')`); for (let i = 0; i < 60 && await E('G.phase') == 'rise'; i++) await E('__end.rise(10)');
for (let i = 0; i < 400 && !await E('!!NMAP.land'); i++) await wait(50);
await E('$("enM").classList.contains("in")'); await run(40); await wait(1300);
ok(await mode() == 'map-1', 'the map is first'); ok(await E('endHidden()'), 'nothing is drawn under the map');
const box = await E(`JSON.stringify([...document.querySelectorAll('.enm')].map(b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}))`).then(JSON.parse);
ok(box.length > 0 && box.length == await E(`EN.L.filter(q=>!q.mon&&q.kind=='dead'&&q.at).length`), `an X for each of the ${box.length} dead, and for nobody else`);
ok(await E(`EN.L.every(q=>!q.mk||!q.mon&&q.kind=='dead')`), 'nobody who lived and no monster on the map'); ok(box.every(b => b[0] > 0 && b[1] > 0 && b[0] < w && b[1] < h), 'all on the screen');
await p.mouse.move(box[0][0], box[0][1]); await wait(80); ok(await E('EN.hi') == -1, 'nothing on the map answers the pointer');
await p.mouse.click(box[0][0], box[0][1]); await wait(80); ok(await mode() == 'map-1', 'or a click');
const DEAD = await E(`EN.L.find(q=>q.mk).i`);
await p.hover('#tbl .rw >> nth=' + DEAD); await wait(80); ok(await E(`EN.hi==${DEAD}&&EN.L[${DEAD}].mk.classList.contains('on')&&$('enK').classList.contains('one')`), 'a row lights its X');
await p.hover('#tbl .rw >> nth=3'); await wait(80); ok(await E(`EN.hi==3&&EN.L[3].row.getAttribute('aria-pressed')`) == 'true', 'and shows it is the one');
await p.click('#tbl .rw >> nth=1'); ok(await mode() == 'fly1', 'a click on a row flies'); await run(60); ok(await mode() == 'look1', 'and arrives'); ok(await E('EN.cover') == 0, 'the map is gone');
const y0 = await E('OC.yT'); await p.mouse.move(w * .5, h * .45); await p.mouse.down(); await p.mouse.move(w * .6, h * .45, {steps: 4}); await p.mouse.up(); ok(Math.abs(await E('OC.yT') - y0) > .3, 'a drag turns it');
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
await E(`S.calm=false;menuScene();0`); ok(await E(`EN.mode==''&&!NMAP.land&&$('enM').width==1&&!EN.near.length&&!document.querySelector('.enz')`), 'nothing of it stays in memory'); await g.tick(2);
await g.close(); console.log(bad ? bad + ' failed' : 'end of the night by hand ok'); process.exit(bad || process.exitCode ? 1 : 0);
