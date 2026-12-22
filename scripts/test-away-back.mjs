// Leaving the app and coming back in a night (switching apps, locking the phone, hiding the tab), alone as a hunter.
// Going away stops all sound and pauses; coming back must leave a game that answers and has its sound again:
//   1. Away in the middle of the night: back, the pause screen is up; Resume brings the sound back and the keys work.
//   2. Away while the first night's how-to-play card is up (it pauses the night): back, the card is still there; its
//      button starts the night, with sound. Before, the sound stayed off for the whole night: only Resume on the
//      pause screen turned it back on, and the card is not the pause screen.
//   3. Away and back, and the night ends (online) before Resume: the sunrise and the results have their sound.
// The page is hidden and shown the way the browser does it (document.hidden and a visibilitychange event).
// Usage: node scripts/test-away-back.mjs [outDir]   (needs node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const out = process.argv[2] || '.shots-away-back';
let fails = 0;
const ok = (c, what) => { if (c) console.log('ok  ', what); else { fails++; console.log('FAIL', what) } };
const g = await boot({out, role: 'h', w: 640, h: 400});
const {E, p} = g;
const shot = n => g.shot(n).catch(e => console.log('shot failed', n, e.message.split('\n')[0]));
await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='');audioInit();0`);
await p.waitForTimeout(300);
ok(await E(`!!AU.ctx&&AU.ctx.state=='running'`), 'sound on in the night');
/* the browser hides the page, then shows it again */
await E(`window.__hid=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hid});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>window.__hid?'hidden':'visible'});0`);
const away = async () => { await E(`__hid=true;document.dispatchEvent(new Event('visibilitychange'));0`); await p.waitForTimeout(400); await E(`__hid=false;document.dispatchEvent(new Event('visibilitychange'));0`); await p.waitForTimeout(200) };
const sound = () => E(`JSON.stringify({muted:LIFE.muted,state:AU.ctx.state,gain:+AU.m.gain.value.toFixed(2)})`).then(JSON.parse);

/* 1. away in the middle of the night */
await away();
ok(await E(`paused&&!$('pause').hidden`), 'back: the pause screen is up');
await p.click('#bRes'); await p.waitForTimeout(600);
let s = await sound();
ok(!(await E('paused')) && !s.muted && s.state == 'running' && s.gain > 0, `Resume: the night goes on with its sound (${JSON.stringify(s)})`);
await p.keyboard.down('KeyW'); await p.waitForTimeout(50);
ok(await E(`!!IN.d.fwd`), 'the keys work');
await p.keyboard.up('KeyW');

/* 2. away while the first night's how-to-play card is up (as at the end of the first sunset: 85 logic) */
await E(`openHow(1);0`);
ok(await E(`paused&&!$('how').hidden`), 'the how-to-play card is up and the night waits');
await away();
ok(await E(`!$('how').hidden`), 'back: the card is still there');
await shot('2-how-card-back');
await p.click('#hwY'); await p.waitForTimeout(600);
s = await sound();
ok(await E(`!paused&&$('how').hidden&&G.phase=='play'`), 'its button starts the night');
ok(!s.muted && s.state == 'running' && s.gain > 0, `with its sound (${JSON.stringify(s)})`);
await p.keyboard.down('KeyW'); await p.waitForTimeout(50);
ok(await E(`!!IN.d.fwd`), 'the keys work');
await p.keyboard.up('KeyW');

/* 3. away and back (the pause screen up, no sound), and the night ends before Resume is pressed (online the night
   goes on behind the pause screen: here it is ended by hand): the pause screen goes, and the sound comes back for the
   sunrise and the results. Before, it stayed off there and through the next night too. */
await away();
ok(await E(`paused&&!$('pause').hidden&&LIFE.muted==1`), 'away and back: paused, no sound');
await E(`endGame('dawn');showEnd();0`); await p.waitForTimeout(600);
s = await sound();
ok(await E(`G.phase=='rise'&&!paused&&$('pause').hidden`), 'the night ends: the pause screen and the pause go');
ok(!s.muted && s.state == 'running' && s.gain > 0, `the sunrise has its sound (${JSON.stringify(s)})`);

await g.close();
if (fails) { console.log(fails + ' failed'); process.exitCode = 1 } else console.log('away-back ok');
