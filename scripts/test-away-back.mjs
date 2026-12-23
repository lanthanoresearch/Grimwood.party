// Leaving the app and coming back in a night (switching apps, locking the phone, hiding the tab), alone as a hunter.
// Going away stops all sound and never the night (owner msg 124); coming back is straight into a game that answers:
//   1. Away in the middle of the night: back, no menu is up, the sound is on and the keys work. While the page is
//      hidden the night goes on.
//   2. Away while the first night's how-to-play card is up: back, the card is still there; its button closes it.
//   3. Away with the menu open, and the night ends: the menu goes, the sunrise and the results have their sound.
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
ok(await E(`!paused&&$('pause').hidden`), 'back: straight in the game, no menu');
await p.waitForTimeout(600);
let s = await sound();
ok(!(await E('paused')) && !s.muted && s.state == 'running' && s.gain > 0, `with its sound (${JSON.stringify(s)})`);
await p.keyboard.down('KeyW'); await p.waitForTimeout(50);
ok(await E(`!!IN.d.fwd`), 'the keys work');
await p.keyboard.up('KeyW');

/* 2. away while the first night's how-to-play card is up (as at the end of the first sunset: 85 logic) */
await E(`openHow(1);0`);
ok(await E(`paused&&!$('how').hidden`), 'the how-to-play card is up');
await away();
ok(await E(`!$('how').hidden`), 'back: the card is still there');
await shot('2-how-card-back');
await p.click('#hwY'); await p.waitForTimeout(600);
s = await sound();
ok(await E(`!paused&&$('how').hidden&&G.phase=='play'`), 'its button closes it');
ok(!s.muted && s.state == 'running' && s.gain > 0, `with its sound (${JSON.stringify(s)})`);
await p.keyboard.down('KeyW'); await p.waitForTimeout(50);
ok(await E(`!!IN.d.fwd`), 'the keys work');
await p.keyboard.up('KeyW');

/* hidden for a while: the night goes on without being drawn (90-menu-ui runs it once a second) */
{ const t0 = await E('G.t'); await E(`__hid=true;document.dispatchEvent(new Event('visibilitychange'));0`); let t1 = t0; for (let i = 0; i < 60 && t1 < t0 + 1; i++) { await p.waitForTimeout(500); t1 = await E('G.t') } await E(`__hid=false;document.dispatchEvent(new Event('visibilitychange'));0`); ok(t1 >= t0 + 1, `hidden, alone: the night goes on (${(t1 - t0).toFixed(1)} s)`) }

/* 3. away and back with the menu open, and the night ends: the menu goes, and the sunrise and the results have sound */
await E(`togglePause(true);0`); await away(); await p.waitForTimeout(400);
ok(await E(`paused&&!$('pause').hidden&&LIFE.muted==0`), 'away and back: the menu you had open is still open, with sound');
await E(`endGame('dawn');showEnd();0`); await p.waitForTimeout(600);
s = await sound();
ok(await E(`G.phase=='rise'&&!paused&&$('pause').hidden`), 'the night ends: the menu goes');
ok(!s.muted && s.state == 'running' && s.gain > 0, `the sunrise has its sound (${JSON.stringify(s)})`);

await g.close();
if (fails) { console.log(fails + ' failed'); process.exitCode = 1 } else console.log('away-back ok');
