// Joining a night that is on, from the joiner's side: the messages a host sends ('ok' late, then 'resume' with the
// whole night) in the orders a slow host produces them, played straight into one page (no server, no second browser,
// so it runs the same on a loaded machine). Checks:
//   1. one late resume: the "Going into the woods" cover shows, the night is built, the cover goes, we are our person.
//   2. a late resume and a plain one back to back (the host was asked twice): built once, the cover goes.
//   3. the same copy again after we are in: nothing rebuilt, no cover.
//   4. the Back button's guard while the night is built under the cover and the page is blocked for seconds (as on a
//      phone): no "Leave the game?" appears by itself afterwards, and Back still asks.
//   5. back after a dropped connection to the night we still show: brought up to date, not rebuilt.
// Usage: node scripts/test-resume.mjs [outDir]     (needs node scripts/build.mjs first)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-resume'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const b = await chromium.launch({args: ['--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errs = [];
const p = await (await b.newContext({viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true})).newPage();
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"med"') } catch (e) {} });
await p.goto('file://' + root + '/index.html');
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`ME.name='Bram';S.tut=1`);

/* a night to join: made here as a solo night, then dressed as someone else's online game */
await E(`SET.fill=true;SET.max=5;SET.mon=1;SET.soloWho='ai';hostGame(1);startNight();0`);
const night = await E(`(()=>{const s=JSON.parse(JSON.stringify(G.setup));s.solo=false;s.code='WXYZ';s.open=true;const bot=s.ents.find(d=>!d.mon&&d.ai);bot.ai=0;bot.own='host1';
  const me=s.ents.find(d=>!d.mon&&!d.ai&&d.own==Net.id);me.own='other';return JSON.stringify({setup:s,full:fullState(),eid:me.id})})()`);
log('night', night.length, 'bytes');
/* back to the menu as a player asking to join WXYZ (Play > Join with a code) */
const toJoin = async () => {
  await E(`lateCover(0);toMenu();G.phase='menu';G.setup=null;G.me=null;LB.solo=false;LB.host=false;openPlay();playView('join');LB.joining='WXYZ';LB.code='WXYZ';LB.in=0;Net.room='WXYZ';0`);
  await sleep(600);   // the Back guard goes on (the play screen is somewhere to go back from)
};
const msg = (late, extra = '') => `Object.assign(JSON.parse(${JSON.stringify(night)}),{t:'resume',from:'host1',late:${late ? 1 : 0}${extra}})`;
const state = () => E(`JSON.stringify({ph:G.phase,load:!$('load').hidden,me:G.me&&G.me.id,dlg:DLG.on?$('dlg').textContent:'',nav:NAV.on,builds:window.__builds|0})`).then(JSON.parse);
await E(`window.__builds=0;{const f=startMatch;startMatch=(...a)=>{__builds++;return f(...a)}}0`);
const eid = JSON.parse(night).eid;

/* 1 */
await toJoin();
ok(await E(`Net.on.ok({from:'host1',late:1});Net.on.resume(${msg(1)});!$('load').hidden&&G.phase=='menu'`), '1: the joining cover shows first, and the night is built after it has painted');
await p.screenshot({timeout: 90000, path: out + '/1-cover.png'}).catch(e => console.log("  (screenshot skipped: " + e.message.split("\n")[0] + ")"));
for (let i = 0; i < 40 && (await state()).ph == 'menu'; i++) await sleep(100);
let s = await state(); log('   ', JSON.stringify(s));
ok(s.ph != 'menu' && !s.load && s.me == eid && s.builds == 1, '1: in the night as our person, built once, the cover gone');

/* 2 */
await E(`__builds=0`); await toJoin();
await E(`Net.on.ok({from:'host1',late:1});Net.on.resume(${msg(1)});Net.on.resume(${msg(0)});0`);
for (let i = 0; i < 40 && (await state()).ph == 'menu'; i++) await sleep(100);
await sleep(500); s = await state(); log('   ', JSON.stringify(s));
ok(s.ph != 'menu' && !s.load && s.me == eid && s.builds == 1, '2: a late and a plain resume back to back: built once, the cover gone');
/* plain first, then late */
await E(`__builds=0`); await toJoin();
await E(`Net.on.resume(${msg(0)});Net.on.resume(${msg(1)});0`);
for (let i = 0; i < 40 && (await state()).ph == 'menu'; i++) await sleep(100);
await sleep(500); s = await state(); log('   ', JSON.stringify(s));
ok(s.ph != 'menu' && !s.load && s.me == eid && s.builds <= 2, '2b: a plain then a late resume: in, the cover gone');

/* 3 */
await E(`__builds=0`);
await E(`Net.on.resume(${msg(1)});0`); await sleep(500); s = await state();
ok(s.builds == 0 && !s.load, '3: the same night again once we are in: nothing rebuilt, no cover');

/* 4: the build blocks the page for 4 s (a phone); afterwards nothing asks by itself, and Back asks */
await E(`__builds=0;{const f=startMatch;startMatch=(...a)=>{const r=f(...a);const t=performance.now();while(performance.now()-t<4000);return r}}0`);
await toJoin();
const navBefore = (await state()).nav;
/* the guard's own check runs while the cover is up, and the page is busy right after (a phone starting the build) */
const kept = await E(`Net.on.ok({from:'host1',late:1});Net.on.resume(${msg(1)});navSync();const k=NAV.on&&!$('load').hidden;{const t=performance.now();while(performance.now()-t<2500);}k`);
ok(kept, '4: under the cover the guard stays as it is (no Back of our own to land later in the night)');
for (let i = 0; i < 80 && (await state()).ph == 'menu'; i++) await sleep(100);
await sleep(3000); s = await state(); log('   ', JSON.stringify(s), 'guard before', navBefore);
ok(s.ph != 'menu' && !s.dlg && s.nav, '4: after a long build: in the night, no "Leave the game?" by itself, the guard is on');
await p.screenshot({timeout: 90000, path: out + '/4-arrived.png'}).catch(e => console.log("  (screenshot skipped: " + e.message.split("\n")[0] + ")"));
await p.goBack().catch(() => {}); await sleep(800); s = await state();
ok(/Leave the game\?/.test(s.dlg), '4: Back in the night asks "Leave the game?"');
await p.screenshot({timeout: 90000, path: out + '/4-back.png'}).catch(e => console.log("  (screenshot skipped: " + e.message.split("\n")[0] + ")"));

/* what someone sees while the game gets them back in: the "Connection lost" panel over the woods */
await E(`if(DLG.on)dlgClose(true);waitFor('Connection lost','Trying to get you back in.');0`);
for (const [w, h] of [[844, 390], [740, 360], [390, 844]]) {
  await p.setViewportSize({width: w, height: h}); await sleep(300);
  await E(`try{for(let i=0;i<2;i++)draw(.016)}catch(e){}0`);
  await p.screenshot({timeout: 90000, path: `${out}/wait-${w}x${h}.png`}).catch(e => console.log("  (screenshot skipped: " + e.message.split("\n")[0] + ")"));
}
ok(await E(`!$('wait').hidden`), 'the Connection lost panel shows (screenshots wait-*.png)');
/* 5: the connection came back and the host sends the night again (back): the woods this page already has are kept
   (a rebuild froze a phone for seconds every time its signal dropped), the night is brought up to date, the panel goes */
await E(`__builds=0;{const t=performance.now();while(performance.now()-t<10);}0`);
s = JSON.parse(await E(`(()=>{const m=${msg(0, ',back:1')};const o=m.full.E.find(o=>o.i==m.eid);o.p=[o.p[0]+3,o.p[1],o.p[2]];Net.on.resume(m);return JSON.stringify({x:o.p[0],me:G.me&&G.me.pos[0],builds:__builds,wait:!$('wait').hidden,ph:G.phase,id:G.me&&G.me.id})})()`));
log('   ', JSON.stringify(s));
ok(s.builds == 0 && !s.wait && s.ph == 'play' && s.id == eid && Math.abs(s.me - s.x) < .01, '5: back after a dropped connection: nothing rebuilt, the panel gone, where the host has us');
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
console.log(fails ? fails + ' failed' : 'resume ok');
process.exit(fails ? 1 : 0);
