// A controller in a night alone: paused, the night stops, and so did reading the controller (the frame loop returned
// before the controller was polled). The pause screen, or the first night's how-to-play card, could then not be
// closed or even moved through with the controller: the game looked frozen to someone playing with a pad only.
// Drives the real frame() by hand with a fake controller (navigator.getGamepads), alone as a hunter:
//   1. Menu button pauses; Menu again resumes.
//   2. Paused: the D-pad moves between the pause screen's buttons, B resumes.
//   3. The first night's how-to-play card (it pauses the night) closes with A.
// Usage: node scripts/test-pad-pause.mjs [outDir]   (needs node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const out = process.argv[2] || '.shots-pad-pause';
let fails = 0;
const ok = (c, what) => { if (c) console.log('ok  ', what); else { fails++; console.log('FAIL', what) } };
const g = await boot({out, role: 'h', w: 640, h: 400});
const {E, p} = g;
/* a standard-mapping pad; the frame loop driven by hand (requestAnimationFrame does nothing, frame() is called; nothing
   is drawn, which only costs memory on a loaded test machine) */
await E(`(()=>{const pad={id:'Test pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))};window.__pad=pad;navigator.getGamepads=()=>[pad];window.requestAnimationFrame=()=>0;draw=()=>{};running=true;window.__now=performance.now();last=__now;window.__f=n=>{for(let i=0;i<(n||1);i++){__now+=50;frame(__now)}};window.__press=b=>{pad.buttons[b].pressed=true;pad.buttons[b].value=1;__f(1);pad.buttons[b].pressed=false;pad.buttons[b].value=0;__f(1)}})();0`);
/* the harness hides the screens (lib-gp); here they are what is tested: shown as in the game, so their buttons take focus */
await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='');__f(2)`);
const MENU = 9, A = 0, B = 1, DOWN = 13;

/* 1. Menu pauses, Menu resumes */
await E(`__press(${MENU})`);
ok(await E(`paused&&!$('pause').hidden`), 'Menu on the controller pauses the night');
await p.waitForTimeout(100);
await g.shot('1-paused');
await E(`__press(${MENU})`);
ok(await E(`!paused&&$('pause').hidden`), 'Menu again resumes it (the controller is still read while paused)');

/* 2. paused: D-pad moves, B resumes */
await E(`__press(${MENU})`); await p.waitForTimeout(80);
const f0 = await E(`document.activeElement&&document.activeElement.id`);
await E(`__press(${DOWN})`);
const f1 = await E(`document.activeElement&&document.activeElement.id`);
ok(f1 && f1 != f0 && await E(`$('pause').contains(document.activeElement)`), `the D-pad moves through the pause screen (${f0} -> ${f1})`);
await E(`__press(${B})`);
ok(await E(`!paused&&$('pause').hidden`), 'B closes the pause screen');

/* 3. the first night's how-to-play card */
await E(`openHow(1)`); await p.waitForTimeout(80);
ok(await E(`paused&&!$('how').hidden`), 'the how-to-play card is up and the night waits for it');
await E(`__press(${A})`);
ok(await E(`$('how').hidden&&!paused`), 'A on its button closes it and the night goes on');
const t0 = await E('G.t'); await E(`__f(10)`);
ok(await E('G.t') > t0 + .2, 'the night runs again');

await g.close();
if (fails) { console.log(fails + ' failed'); process.exitCode = 1 } else console.log('pad-pause ok');
