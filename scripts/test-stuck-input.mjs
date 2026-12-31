// Keys and the mouse that stop answering in a night, alone as a hunter (real key presses through the browser):
//   1. A text field from the menus kept the keyboard (the game code typed on the Join screen, the game's name in the
//      lobby, the friends search): once the night starts the field is hidden, but every key still went to it and the
//      game ignored them all (Esc too): no walking, no pause. Keys reach the game once a night starts.
//   2. The browser refused the mouse (pointer lock: it does for a moment after Esc let go of it, so Resume clicked at
//      once gets nothing): the view did not turn and nothing said why. The game says to click.
// Usage: node scripts/test-stuck-input.mjs [outDir]   (needs node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const out = process.argv[2] || '.shots-stuck-input';
let fails = 0;
const ok = (c, what) => { if (c) console.log('ok  ', what); else { fails++; console.log('FAIL', what) } };
const g = await boot({out, role: 'h', w: 640, h: 400});
const {E, p} = g;
const shot = n => g.shot(n).catch(e => console.log('shot failed', n, e.message.split('\n')[0]));

/* 1. a field from the menus had the keyboard when the night started: the screen it is on is shown, the field takes the
   keyboard, and the screen is put away the way a night starting puts it away (startMatch: show(null)). (A second night
   is not built here: on a loaded test machine that costs the page its memory.) */
/* The keys come straight after the screen is put away, before the browser has drawn again (Chrome lets go of a field it
   can no longer see when it next draws; other browsers keep it): sent to whatever has the keyboard, as the browser does */
const key = (code, up) => `(()=>{const t=document.activeElement||document.body;t.dispatchEvent(new KeyboardEvent('${up ? 'keyup' : 'keydown'}',{code:'${code}',key:'${code}',bubbles:true}));return t.id||t.tagName})()`;
const keys = async field => {
  ok(await E(`G.phase=='play'&&!paused`), `night on (${field} had the keyboard)`);
  const r = JSON.parse(await E(`(()=>{$('fr').hidden=true;show(null);const to=${key('KeyW')},w=!!IN.d.fwd;${key('KeyW', 1)};${key('Escape')};const p=paused&&!$('pause').hidden;togglePause(false);return JSON.stringify({to,w,p})})()`));
  ok(r.w, `${field}: W walks (the key went to ${r.to})`);
  ok(r.p, `${field}: Esc pauses`);
  /* and real key presses, later */
  await p.keyboard.down('KeyW'); await p.waitForTimeout(50);
  const w = await E(`!!IN.d.fwd`);
  await p.keyboard.up('KeyW');
  ok(w, `${field}: W walks (a real key, later)`);
};
/* (the test boot hides the screens with visibility, and a field that cannot be seen cannot take the keyboard) */
await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='');0`);
/* (alone and offline, the friends search is not offered: the field and what holds it are shown
   by hand, as they are in an online game) */
const reveal = f => `(()=>{const i=$('${f}');i.disabled=false;for(let e=i;e;e=e.parentElement)e.hidden=false})()`;
for (const [field, open] of [['codeIn', `show('play');playView('join')`], ['cgName', `show('play');playView('choose');Net.kind='tabs';askCreate()`], ['frQ', `frOpen('find');${reveal('frQ')}`]]) {
  await E(`${open};$('${field}').focus();0`);
  const had = await E(`document.activeElement&&document.activeElement.id`);
  ok(had == field, `${field} has the keyboard before the night goes on (${JSON.stringify(had)})`);
  await keys(field);
}

/* 2. the browser refuses the mouse */
/* (a headless browser grants it without a click: here it refuses, as a real one does right after Esc) */
await E(`freePtr();$('c').requestPointerLock=()=>Promise.reject(new DOMException('The user has exited the lock before this request was completed.','SecurityError'));0`);
await p.waitForTimeout(200);
if (await E(`paused`)) await E(`togglePause(false);0`);
await E(`$('msg').textContent='';lockPtr();0`);
await p.waitForTimeout(500);
const m = await E(`document.pointerLockElement?'locked':$('msg').textContent`);
ok(/click/i.test(m), `no mouse: the game says to click (${JSON.stringify(m)})`);
await g.tick(1); await shot('2-click-to-look');

await g.close();
if (fails) { console.log(fails + ' failed'); process.exitCode = 1 } else console.log('stuck-input ok');
