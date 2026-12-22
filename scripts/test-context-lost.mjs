// The graphics taken away in the middle of a night (a phone short of memory takes them from a tab in the background,
// a driver reset). Before, the frame loop stopped for good and the screen said to reload the page, with no button and
// nothing kept: the night was lost, and a night hosted on that page stood still for everyone else.
// Alone as a hunter (WEBGL_lose_context loses and restores the context, as the browser does):
//   1. Lost: the cover says what happened and has a Reload button; the sound goes quiet.
//   2. Restored: the page reloads by itself, with the night kept, and comes back into it (the same night, the same
//      person, at the same time of night).
// Usage: node scripts/test-context-lost.mjs [outDir]   (needs node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const out = process.argv[2] || '.shots-context-lost';
let fails = 0;
const ok = (c, what) => { if (c) console.log('ok  ', what); else { fails++; console.log('FAIL', what) } };
const g = await boot({out, role: 'h', w: 640, h: 400});
const {E, p} = g;
const shot = n => g.shot(n).catch(e => console.log('shot failed', n, e.message.split('\n')[0]));
await g.logic(60);
const before = JSON.parse(await E(`JSON.stringify({mid:G.setup.mid,id:G.me.id,t:G.t,pos:G.me.pos})`));

/* 1. lost */
await E(`window.__lx=gl.getExtension('WEBGL_lose_context');__lx.loseContext();0`);
await p.waitForFunction(() => window.__E('gl.isContextLost()'), null, {timeout: 10000, polling: 200});
await p.waitForTimeout(300);
ok(await E(`!$('load').hidden&&/graphics/i.test($('lt').textContent)`), 'the cover says the graphics were lost');
ok(await E(`!!$('ldR')&&!$('ldR').hidden&&$('ldR').offsetParent!==null`), 'it has a Reload button');
await shot('1-lost');

/* 2. restored: the page reloads, the night is kept */
const nav = p.waitForEvent('framenavigated', {timeout: 20000}).then(() => true, () => false);
await E(`__lx.restoreContext();0`);
ok(await nav, 'the page reloads by itself when the graphics come back');
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const m = JSON.parse(await E(`JSON.stringify(resumable()||null)`));
ok(m && m.host && m.setup && m.setup.mid == before.mid && m.full, 'the night was kept');
/* the test page does not resume by itself (window.__T): press Back into the night as the page would */
await E(`$('bBack2').onclick()`);
for (let i = 0; i < 40 && await E(`G.phase`) != 'play'; i++) await g.logic(1);
const after = JSON.parse(await E(`JSON.stringify({mid:G.setup.mid,id:G.me&&G.me.id,t:G.t,pos:G.me&&G.me.pos,phase:G.phase})`));
ok(after.phase == 'play' && after.mid == before.mid && after.id == before.id, 'back in the same night as the same person');
ok(Math.abs(after.t - before.t) < 6 && Math.hypot(after.pos[0] - before.pos[0], after.pos[2] - before.pos[2]) < 3, `at the same time of night, where they were (t ${before.t.toFixed(1)} -> ${after.t.toFixed(1)})`);
await g.tick(2); await shot('2-back');

await g.close();
if (fails) { console.log(fails + ' failed'); process.exitCode = 1 } else console.log('context-lost ok');
