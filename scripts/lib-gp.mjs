// Shared helpers for the gameplay test scripts (scripts/test-*.mjs, scripts/shots-gameplay.mjs).
// Boots the built index.html headlessly with window.__T set (the frame loop does not run), starts a
// solo night, skips the cutscene, and lets a script drive frames by hand and take screenshots.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

export async function boot({out = '.shots-gameplay', role = 'h', w = 640, h = 400, day = true, quality = 'low', pre = '', seed = 0, touch = 0, dpr = 1} = {}) {
  /* touch: a phone's page (fingers, phone.css); dpr: dots of the screen to a css px (a phone has 2 or more) */
  /* pre: extra script run before the night is set up, e.g. "SET.max=12;SET.mon=2" */
  out = resolve(out); mkdirSync(out, {recursive: true});
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required',
    /* one process for the GPU: on a shared, loaded machine the separate GPU process gets killed for memory */
    '--in-process-gpu', ...(process.env.QA_EXTRA ? process.env.QA_EXTRA.split(' ') : [])]});
  try { return await boot2(b, {out, role, w, h, day, quality, pre, seed, touch, dpr}) } catch (err) { await b.close().catch(() => {}); throw err }
}
async function boot2(b, {out, role, w, h, day, quality, pre, seed, touch, dpr}) {
  const errs = [];
  const p = await b.newPage({viewport: {width: w, height: h}, deviceScaleFactor: dpr, ...(touch ? {hasTouch: true, isMobile: true} : {})});
  p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message + '\n' + (e.stack || '')) });
  p.on('console', m => { if (m.type() == 'error') errs.push('console: ' + m.text()); if (m.text().startsWith('[t]')) console.log(m.text()) });
  /* build the assets at the test quality too (low keeps the headless renderer's memory down) */
  await p.addInitScript(q => { window.__T = 1; if (q) try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch (e) {} }, quality);
  /* QA_NOAUDIO=1: no sound bank (it is built in the background for the first minute or so and is the biggest memory user then) */
  if (process.env.QA_NOAUDIO) await p.addInitScript(() => { window.__NOAUDIO = 1 });
  /* seed=N: Math.random is a seeded generator (the game binds it at load), so a run can be repeated exactly;
     window.__seed(n) re-seeds it between cases */
  if (seed) await p.addInitScript(s => { let a = s >>> 0; window.__seed = n => { a = n >>> 0 }; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }, seed);
  await p.goto('file://' + resolve('index.html'), {timeout: 240000});
  await p.waitForFunction(() => window.__E, null, {timeout: 120000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (quality) await E(`Q=QUAL['${quality}'];0`);
  /* MK=p (or r, o): the same test with the other kind of monster, the Pale One (39b-monsters) */
  if (process.env.MK) pre = `SET.mk='${process.env.MK}';` + pre;
  await E(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';${pre};hostGame(1)`);
  await E(`$('bGo').click()`);
  /* skip the cutscene without drawing it (drawing it only costs memory on a loaded test machine) */
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');0`);
  if (day) await E('window.DAY=1');
  let n = 0;
  /* in third person the game reads where you look from the camera; frames driven without drawing keep a
     stale camera, so test loops put the camera behind the person looking along IN.yaw / IN.pitch first */
  await E(`window.__aim=()=>{const h=G.me,Y=IN.yaw,P=IN.pitch,D=[Math.sin(Y)*Math.cos(P),Math.sin(P),Math.cos(Y)*Math.cos(P)];CAMV.D=D;CAMV.pos=madd(add(h.pos,[0,1.6,0]),D,-3)};0`);
  const api = {
    p, E, errs, out,
    /* run the whole game loop (sim + rig + draw) for n frames of dt */
    tick: (frames = 1, dt = 1 / 30) => E(`for(let i=0;i<${frames};i++)tick(${dt});0`),
    /* sim + rigs only, no drawing (fast) */
    logic: (frames = 1, dt = 1 / 30) => E(`for(let i=0;i<${frames};i++){T0+=${dt};logic(${dt})}0`),
    /* point the camera: at a world point from a direction (yaw around it), distance, height offset */
    camAt: (target, yaw, d, fov = .5, pitch = -.15) => E(`(()=>{const t=${target};const y=${yaw};const D=norm([-Math.sin(y),${pitch},-Math.cos(y)]);CAMV.force=[madd(t,D,-${d}),D,${fov}];return 0})()`),
    camFree: () => E(`CAMV.force=null;0`),
    /* ms: how long to wait for the picture; a busy software renderer can stall one, which says nothing about the game */
    shot: async (name, ms = 400000) => { const f = `${out}/${name}.png`; await p.screenshot({path: f, timeout: ms}); console.log('shot', name); return f },
    close: async () => { await b.close(); if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exitCode = 1 } },
  };
  return api;
}
