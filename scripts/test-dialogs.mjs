// The first night's "how to play" dialog and the mouse; leaving the app.
// Desktop (keyboard and mouse): the controls dialog must not show during the sunset, must come up after it with a
// free cursor (no pointer lock requested while it is open), be usable with arrows + Enter and Esc, and only then
// ask for the mouse. Pause, settings and dialogs never grab the mouse. Hiding the page mutes at once and pauses;
// coming back keeps the night paused and quiet until Resume.
// Usage: node scripts/test-dialogs.mjs [outDir]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.smoke-ui-phone'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
const p = await b.newPage({viewport: {width: 960, height: 540}});
const errs = [], fails = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg) };
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
/* count pointer lock requests; pretend they succeed so the rest of the game sees a locked mouse */
await E(`window.__pl={req:0,exit:0,el:null};Object.defineProperty(document,'pointerLockElement',{get:()=>__pl.el,configurable:true});
  canvas.requestPointerLock=()=>{__pl.req++;__pl.el=canvas;document.dispatchEvent(new Event('pointerlockchange'));return Promise.resolve()};
  document.exitPointerLock=()=>{__pl.exit++;__pl.el=null;document.dispatchEvent(new Event('pointerlockchange'))};
  S.tut=0;setDev('kb',1);0`);
/* start a night alone, by clicking Start (a real click, as a player would) */
await E(`SET.role='h';SET.soloWho='ai';hostGame(1);0`);
{ const t0 = Date.now(); await p.click('#bGo', {timeout: 180000}); console.log('     (Start took ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); }
await E(`for(let i=0;i<6;i++)tick(1/30);0`);
ok(await E(`G.phase`) == 'cut', 'the night starts with the sunset');
ok(await E(`$('how').hidden`), 'no controls dialog during the sunset');
ok(await E(`__pl.req`) == 0, 'the mouse is not taken while the first-night dialog is still to come');
/* the sunset ends: the dialog comes up */
await E(`G.ct=CUTL;tick(1/30);tick(1/30);0`);
ok(!await E(`$('how').hidden`), 'the controls dialog shows when the sunset is over');
ok(await E(`__pl.el==null&&__pl.req==0`), 'the cursor is free while it shows');
await p.waitForTimeout(80);
ok(await E(`document.activeElement==$('hwY')`), 'its main button has keyboard focus');
await p.screenshot({path: `${out}/how-first.png`});
await p.keyboard.press('ArrowRight');
ok(await E(`document.activeElement==$('hwS')`), 'arrow keys move between its buttons');
/* a click from the player lands on a button (the cursor is visible and nothing is captured) */
const box = await p.locator('#hwS').boundingBox();
ok(!!box && box.width > 40, 'Skip is on screen and clickable');
await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
ok(await E(`$('how').hidden&&!paused`), 'clicking Skip closes it and the night goes on');
ok(await E(`__pl.req`) == 1, 'only then is the mouse taken (by that click)');
/* Esc on the first-night dialog takes the default (Teach me as I go) */
await E(`openHow(1);0`); await p.waitForTimeout(60);
ok(await E(`__pl.el==null`), 'opening the dialog gives the mouse back');
await p.keyboard.press('Escape');
ok(await E(`$('how').hidden&&coach.on==1`), 'Esc takes the default choice');
/* pause, settings and dialogs never take the mouse */
await E(`__pl.req=0;togglePause(true);0`);
ok(await E(`!$('pause').hidden&&__pl.el==null`), 'pause frees the mouse');
await E(`$('bSet').click();lockPtr();0`);
ok(await E(`__pl.req==0`), 'nothing can take the mouse while settings are open');
await E(`closeSet();0`);
await p.keyboard.press('ArrowDown');
ok(await E(`!!document.activeElement&&$('pause').contains(document.activeElement)`), 'arrow keys move through the pause screen');
await E(`togglePause(false);0`);
ok(await E(`__pl.req==1&&__pl.el==canvas`), 'Resume takes the mouse back');
await E(`dlgOpen({title:'A question',text:'Yes or no?',buttons:[['No','txt'],['Yes','big']]});0`);
ok(await E(`__pl.el==null`), 'a dialog over the night frees the mouse');
ok(await E(`!$('pause').hidden||paused==false`), 'and that is not taken for leaving the game');
await E(`dlgClose();0`);
/* leaving the app: mute at once and pause; coming back stays paused and quiet until Resume */
await E(`window.__hid=false;Object.defineProperty(document,'hidden',{get:()=>__hid,configurable:true});0`);
const gain = () => E(`AU&&AU.m?AU.m.gain.value:-1`);
await E(`__hid=true;document.dispatchEvent(new Event('visibilitychange'));0`);
await p.waitForTimeout(120);
ok(await E(`LIFE.muted==1&&paused&&!$('pause').hidden`), 'hiding the page mutes and pauses (alone: a real pause)');
const st = await E(`AU.ctx?AU.ctx.state:'none'`);
ok(st != 'running' || await gain() <= 0.01, 'the sound is off within a few hundredths of a second (audio ' + st + ', gain ' + (await gain()).toFixed(3) + ')');
await E(`__hid=false;document.dispatchEvent(new Event('visibilitychange'));0`);
await p.waitForTimeout(80);
ok(await E(`LIFE.muted==1&&paused&&!$('pause').hidden`), 'coming back keeps the night paused and quiet');
await p.click('#bRes', {timeout: 120000});
await p.waitForTimeout(350);
ok(await E(`LIFE.muted==0&&!paused`), 'Resume brings the sound back');
/* in the menus the sound comes straight back */
await E(`toMenu();0`);
await E(`__hid=true;document.dispatchEvent(new Event('visibilitychange'));0`);
ok(await E(`LIFE.muted==1`), 'menus: hiding the page mutes');
await E(`__hid=false;document.dispatchEvent(new Event('visibilitychange'));0`);
ok(await E(`LIFE.muted==0`), 'menus: coming back unmutes');
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
if (fails.length) { console.error(fails.length + ' checks failed'); process.exit(1); }
console.log('dialogs ok');
