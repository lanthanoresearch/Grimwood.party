// A message from a friend while you are on the main menu (owner message 380: "whenever I get a message, the phone icon, the icons ...
// make sure that doesn't glitch out"): the chat button comes in as one of the small tools in the corner. No icon lies on another or on
// the name of the game, none of the others moves, all are the same size, nothing leaves the screen, and it goes again when it is read.
// Usage: node scripts/test-menu-message.mjs [folder for pictures]   (needs the build; SIZES=390x844,844x390 for some of them)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright'), root = resolve(new URL('..', import.meta.url).pathname), out = process.argv[2];
if (out) mkdirSync(out, {recursive: true});
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; return c };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']});
const only = (process.env.SIZES || '').split(',').filter(Boolean);
for (const [w, h, touch] of [[1280, 720, false], [390, 844, true], [320, 568, true], [360, 740, true], [430, 932, true], [844, 390, true], [667, 375, true], [820, 1180, true]].filter(q => !only.length || only.includes(q[0] + 'x' + q[1]))) {
  const c = await b.newContext({viewport: {width: w, height: h}, hasTouch: touch, isMobile: touch}), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  await p.goto('file://' + root + '/index.html'); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s), T = `${w}x${h}: `;
  await E(`S.tut=1;S.age=18;renderScene=()=>{};menuScene();toMenu&&toMenu(1);document.querySelectorAll('.pop,.dlg').forEach(e=>e.hidden=true);0`); await p.waitForTimeout(900);
  const look = () => E(`(()=>{const r=e=>{const q=e.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom].map(x=>Math.round(x))},o={};for(const i of ['chB','bShare','bNews','gear']){const e=$(i);if(e&&e.getClientRects().length)o[i]=r(e)}
    const g=document.querySelector('#menu .logo'),R=document.createRange();R.selectNodeContents(g);const q=R.getBoundingClientRect();o.logo=[q.left,q.top,q.right,q.bottom].map(x=>Math.round(x));return JSON.stringify(o)})()`).then(JSON.parse);
  const A = await look(); ok(!A.chB && A.bShare && A.bNews && A.gear, T + 'nothing new: no message button, the other three are there');
  await E(`$('load').hidden=true;FR.fr=[{id:'q1',name:'Bo',online:1}];DM.unread={q1:2};0`);
  await E(`chatButtons();0`); await p.waitForTimeout(250); const B = await look();
  if (!ok(B.chB, T + 'a message came: the button shows' + (B.chB ? '' : ' ' + await E(`JSON.stringify({n:dmUnreadN(),minor:ageMinor(),dlg:!!DLG.on,on:['set','fr','adv','how','load','cust','chP','menu','lobby','pause','end'].filter(i=>!$(i).hidden)})`)))) continue;
  if (out) await p.screenshot({path: `${out}/${w}x${h}.png`});
  const hit = (x, y) => x[0] < y[2] - .5 && y[0] < x[2] - .5 && x[1] < y[3] - .5 && y[1] < x[3] - .5, K = Object.keys(B), over = [];
  for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) if (hit(B[K[i]], B[K[j]])) over.push(K[i] + ' on ' + K[j]);
  ok(!over.length, T + 'no icon lies on another or on the name of the game ' + over.join(', '));
  ok(['bShare', 'bNews', 'gear'].every(k => B[k].join() == A[k].join()), T + 'the others stay where they were');
  const s = B.chB, n = B.bNews; ok(s[2] - s[0] == n[2] - n[0] && s[3] - s[1] == n[3] - n[1] && (s[1] == n[1] || s[0] == B.gear[0] && s[1] > B.gear[3]) && s[0] >= 0 && s[2] <= w, T + `same size as the others and in line with them, or under the gear (${s} against ${n})`);
  ok(await E(`(()=>{const q=$('chB').getBoundingClientRect(),e=document.elementFromPoint((q.left+q.right)/2,(q.top+q.bottom)/2);return !!e&&$('chB').contains(e)})()`), T + 'and it can be pressed');
  ok(await E(`(()=>{const n=$('chBn'),q=n.getBoundingClientRect(),r=$('chB').getBoundingClientRect();return n.textContent=='2'&&q.width>8&&q.right>r.right-14&&q.top<r.top+8&&q.right<=innerWidth})()`), T + 'with how many there are at its corner');
  await E(`for(let i=0;i<30;i++)chatButtons();0`); const C = await look(); ok(JSON.stringify(C) == JSON.stringify(B), T + 'it stands still');
  await E(`DM.unread={};chatButtons();0`); ok(!(await look()).chB, T + 'read: it is gone again');
  ok(!errs.length, T + 'no page errors ' + errs.slice(0, 2).join(' | ')); await c.close();
}
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
