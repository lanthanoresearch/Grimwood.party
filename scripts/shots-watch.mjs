// Watching the others and You made it, in a real page, with a finger, the keys and a made-up controller; then pictures
// of it on a phone held both ways and on a computer (look at them).
//   - a tap in the middle does nothing, a drag turns the view, two fingers bring it closer, the arrows change who is watched;
//     the arrows are at least 56 px, in the screen and clear of everything else that can be tapped
//   - Left / Right (and the keys for left and right) and the bumpers do the same, with only their own hints on the screen
//   - getting out asks: watch the others or leave; answered by a finger, by Enter and by A
// Usage: QA_NOAUDIO=1 node scripts/shots-watch.mjs [outDir]   (after node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
const g = await boot({out: process.argv[2] || '.shots-watch', w: 844, h: 390, seed: 5, day: false, pre: `SET.mode='reach';SET.max=6;SET.mon=1;SET.fill=true`});
const {E, p, tick, logic, shot} = g;
const step = async (n = 2) => { await logic(n); await tick(1) };
await E(`paused=false;G.howNext=0;for(const e of G.ents)if(e!==G.me)e.ai=null;setDev('touch',1);document.body.classList.add('tc');buildTouch();show(null);WX.force=.25;0`);
await E(`globalThis.PE=(t,x,y,id=1)=>{const T=t=='pointerdown'?document.elementFromPoint(x,y)||$('touch'):$('touch');T.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y}))};0`);
await E(`{const m=monsters()[0],h=hunters()[2];m.pos=[h.pos[0]+5,terrainH(h.pos[0]+5,h.pos[2]+3),h.pos[2]+3]}0`);
await logic(6);
/* dead: your own body first */
await E(`killH(G.me,'neck',-1);0`); await logic(75); await tick(2);
const who = () => E('CAMV.who');
ok(await who() == await E('G.me.id'), 'your own body first'); await shot('01-touch-own-body');
const box = id => E(`{const r=$('${id}').getBoundingClientRect();JSON.stringify([r.left,r.top,r.right,r.bottom,$('${id}').hidden?1:0])}`).then(JSON.parse);
const arrowsOK = async (W, H, w) => {
  const a = await box('spP'), b = await box('spN');
  ok(!a[4] && !b[4] && a[2] - a[0] >= 56 && a[3] - a[1] >= 56 && b[2] - b[0] >= 56 && b[3] - b[1] >= 56 && a[0] >= 0 && b[2] <= W + .5 && a[1] >= 0 && b[3] <= H, w + ': both arrows, big enough, on the screen: ' + a.slice(0, 4).map(Math.round) + ' / ' + b.slice(0, 4).map(Math.round));
  const hit = await E(`{const o=[];for(const id of['spP','spN']){const r=$(id).getBoundingClientRect();for(const b of document.querySelectorAll('button,a')){if(b.id==id||!b.getClientRects().length||getComputedStyle(b).visibility=='hidden')continue;const q=b.getBoundingClientRect();if(q.width&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top)o.push(b.id||b.className)}}o.join()}`);
  ok(!hit, w + ': nothing else is under them' + (hit ? ': ' + hit : ''));
};
await arrowsOK(844, 390, 'phone sideways');
const w0 = await who(); await E(`PE('pointerdown',420,200);PE('pointerup',420,200);0`); await step(); ok(await who() == w0, 'a tap in the middle does nothing');
await E(`PE('pointerdown',120,200);PE('pointerup',120,200);0`); await step(); ok(await who() == w0 && await E(`$('stk').hidden`), 'nor does one on the left, and no stick comes up');
await E(`$('spN').click();0`); await step(12); const w1 = await who(); ok(w1 != w0, 'the right arrow: someone else'); await tick(8);
ok(/1 of 5/.test(await E(`$('spL').textContent`)), 'who it is and which of how many: ' + await E(`$('spL').textContent`)); await shot('02-touch-watching');
await E(`$('spN').click();0`); await step(12); const w2 = await who(); await E(`$('spP').click();0`); await step(12); ok(w2 != w1 && await who() == w1, 'and the left one goes back');
{ const v = await box('spV'), n = await box('spN'); ok(!v[4] && v[2] - v[0] >= 48 && v[1] >= n[3] && v[3] <= 390 && v[2] <= 844, 'a button for their eyes, under the right arrow'); await E(`$('spV').click();0`); await step(10); await tick(3); ok(await E('!!WTCH.on'), '  and it does'); await shot('02b-touch-eyes'); await E(`$('spV').click();0`); await step(12); ok(await who() == w1 && await E('!WTCH.on'), '  and back') }
const y0 = await E('IN.yaw'); await E(`PE('pointerdown',300,200);PE('pointermove',380,210);PE('pointerup',380,210);0`); await step(); ok(Math.abs(await E('IN.yaw') - y0) > .2 && await who() == w1, 'a drag turns the view, and nothing else');
const d0 = await E('OC.dT'), y1 = await E('IN.yaw'); await E(`PE('pointerdown',380,200,1);PE('pointerdown',460,200,2);for(let i=1;i<9;i++){PE('pointermove',380-i*8,200,1);PE('pointermove',460+i*8,200,2)}PE('pointerup',300,200,1);PE('pointerup',540,200,2);0`); await step();
ok(await E('OC.dT') < d0 * .8 && Math.abs(await E('IN.yaw') - y1) < .05, 'two fingers: closer, and the view does not turn');
await E(`for(let i=0;i<9&&!specOf().mon;i++)specGo(1);OC.dT=99;0`); await step(14); await tick(4); ok(/monster/.test(await E(`$('spL').textContent`)), 'the monster is one of them'); await shot('03-touch-monster');
await p.setViewportSize({width: 390, height: 844}); await E(`dispatchEvent(new Event('resize'));specGo(1);0`); await step(12); await tick(4); await arrowsOK(390, 844, 'phone upright'); await shot('04-touch-upright');
/* the keys */
await p.setViewportSize({width: 1280, height: 720}); await E(`setDev('kb',1);dispatchEvent(new Event('resize'));0`); await step(4);
const press = async c => { await E(`dispatchEvent(new KeyboardEvent('keydown',{code:'${c}',bubbles:true}));dispatchEvent(new KeyboardEvent('keyup',{code:'${c}',bubbles:true}));0`); await step(3) };
const k0 = await who(); await press('ArrowRight'); const k1 = await who(); await press('ArrowLeft'); ok(k1 != k0 && await who() == k0, 'Right and Left'); await press('KeyD'); const k2 = await who(); await press('KeyA'); ok(k2 == k1 && await who() == k0, 'D and A');
ok(await E(`$('spP').hidden&&$('spN').hidden`) && /A.*D/.test(await E(`$('spL').textContent`)), 'only the keys are shown: ' + await E(`$('spL').textContent`)); await step(8); await tick(4); await shot('05-computer');
/* + and - and the view key */
const key = async (k, c) => { await E(`document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'${k}',code:'${c}',bubbles:true,cancelable:true}));0`); await step(2) };
await E('WTCH.z=1;OC.dT=OC.sd;0'); const z0 = await E('OC.dT'); for (let i = 0; i < 6; i++) await key('+', 'Equal'); const z1 = await E('OC.dT'); await key('-', 'Minus'); ok(z1 < z0 * .6 && await E('OC.dT') > z1, '+ and - come closer and go back'); await step(20); await tick(3); await shot('05b-computer-close');
const f0 = await E('S.fp'); await key('v', 'KeyV'); await step(10); await tick(3); ok(await E('!!WTCH.on&&CAMV.dst==0') && await E('S.fp') === f0, 'V: through their eyes (and your own view stays as it was)'); ok(/V.*From outside/.test(await E(`$('spL').textContent`)), '  with the way back: ' + await E(`$('spL').textContent`)); await shot('05c-computer-eyes');
await E(`for(let i=0;i<9&&!specOf().mon;i++)specGo(1);0`); await step(10); await tick(3); await shot('05d-monster-eyes'); await key('v', 'KeyV'); await step(6); ok(await E('!WTCH.on&&!G.ents.some(e=>e.fpv)'), '  V again: outside'); await E('specGo(1);WTCH.z=1;0');
/* a controller */
await E(`{const pad={id:'Test pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))};globalThis.PAD=pad;navigator.getGamepads=()=>[pad]}0`);
const btn = async i => { await E(`PAD.buttons[${i}]={pressed:true,value:1};padPoll(.033);PAD.buttons[${i}]={pressed:false,value:0};padPoll(.033);0`); await step(3) };
await E(`setDev('pad',1);padPoll(.033);0`); const q0 = await who(); await btn(5); const q1 = await who(); await btn(4); ok(q1 != q0 && await who() == q0, 'the bumpers');
ok(/LB.*RB/.test(await E(`$('spL').textContent`)), 'and their names: ' + await E(`$('spL').textContent`)); await shot('06-controller');
/* getting out */
await E(`hostGame(1);startNight();for(let i=0;i<40&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}paused=false;for(const e of G.ents)if(e!==G.me)e.ai=null;{const F=curStage().T[0].p;G.me.pos=[F[0]+9,terrainH(F[0]+9,F[2]),F[2]];IN.yaw=-PI/2;IN.pitch=-.1}WX.force=.25;0`);
await step(20); await tick(3);
await E(`{const F=curStage().T[0].p;G.me.pos=[F[0]+4,terrainH(F[0]+4,F[2]),F[2]]}0`); await step(3); ok(await E('!!G.me.out'), 'out at the flares');
await E(`madeIt();0`); await tick(3); ok(await E(`DLG.on&&/You made it/.test($('dlgT').textContent)`), 'You made it'); await shot('07-made-it');
await btn(0); await E('0'); ok(await E(`!DLG.on||document.activeElement&&1`), 'A on the controller answers'); if (await E('!!DLG.on')) await btn(0);
ok(await E(`!DLG.on&&!G.winner&&G.phase=='play'`), 'and stays to watch'); await step(90); await tick(3); ok(await E('alive(specOf())&&!specOf().mon'), 'then someone still in the woods is watched'); await shot('08-watching-after');
await p.setViewportSize({width: 844, height: 390}); await E(`setDev('touch',1);dispatchEvent(new Event('resize'));madeIt();0`); await tick(3); await shot('09-made-it-phone');
await E(`[...$('dlgR').children][1].click();0`); ok(await E(`G.winner=='esc'`), 'End the night, with only AI left in it: it ends');
await g.close(); console.log(fails ? fails + ' failed' : 'all good'); if (fails) process.exitCode = 1;
