/* The whole game loop with the wild animals in it, in a browser: scripts/smoke.mjs only boots (its frames never run under
   __T), so this plays real frames (tick: simulation, AI, animals, sound, drawing) as a hunter and as the creature, and
   fails on any error, also those the loop catches and reports. It checks that animals were really worked out and drawn.
     node scripts/test-wildlife-play.mjs outDir [frames] [q=low|med|high] */
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), A = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const out = resolve(process.argv[2] || ".wildlife-play"), N = parseInt(process.argv[3]) || 40; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 480, height: 300 } }), errs = []; p.setDefaultTimeout(900000); let bad = 0;
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() == 'error' || m.type() == 'warning' && !/GPU stall due to ReadPixels/.test(m.text())) /* (that one is the screenshots) */ errs.push(m.type() + ': ' + m.text()) });
await p.addInitScript(q => { window.__T = 1; try { const s = JSON.parse(localStorage.gw_s || '{}'); s.q = q; localStorage.gw_s = JSON.stringify(s) } catch (e) {} }, A('q') || 'med');
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), wait = ms => new Promise(r => setTimeout(r, ms));
const check = (ok, s) => { console.log((ok ? 'ok   ' : 'FAIL ') + s); if (!ok) bad++ };
if (A('q')) await E(`Q=QUAL.${A('q')};0`);
for (const role of ['h', 'm']) {
  await E(`LB.host=true;SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1);0`); await wait(500); await E(`$('bGo').click();0`);
  for (let i = 0; i < 400 && !(await E(`G.phase=='cut'||G.phase=='play'`)); i++) await wait(500);
  await E('G.ct=CUTL;for(let i=0;i<4;i++)tick(.05);0'); for (let i = 0; i < 400 && !(await E('!!WILM_.kinds')); i++) await wait(500);
  /* deer in front of the player, an owl overhead, a burst of birds */
  await E(`{const m=G.me;let s=null;for(let k=0;k<300&&!s;k++){const a=(m.yaw||0)+((k%2?1:-1)*(k>>1))*.05,r=${role == 'm' ? 60 : 24}+k*.05,x=m.pos[0]+sin(a)*r,z=m.pos[2]+cos(a)*r;if(wilOk(x,z,.8))s=[x,z]}
    const C=wilCast(0),X=[];C.forEach((c,a)=>X.push(round(s[0]*10+sin(a*2.4)*(a?26:0)),round(s[1]*10+cos(a*2.4)*(a?26:0))));wilSay(0,{n:7,t:G.t,x:X,d:100,m:0,dl:0,tf:0,D:0,w:-1});
    wilSay(21,[r2(G.t),round(s[0]*10),round((terrainH(...s)+8)*10),round(s[1]*10),0,10,0]);window.__max={};window.__big=0;window.__sm=0;window.__s=s}0`);
  const t0 = await E('G.t'); for (let i = 0; i < N; i++) await E(`{tick(.05);__big=max(__big,WIL.g.reduce((a,g)=>a+(g&&g.awake?g.an.filter(q=>q.rig).length:0),0));__sm=max(__sm,WLF.N)}0`);
  const s = JSON.parse(await E('JSON.stringify({phase:G.phase,t:G.t,big:__big,small:__sm,q:Q===QUAL.low?"low":Q===QUAL.high?"high":"med",glerr:gl.getError(),mon:!!G.me.mon})'));
  check(s.phase == 'play' && s.t - t0 > N * .03, `${role}: ${N} frames of a night were played (${(s.t - t0).toFixed(1)} s, ${s.q})`); check(s.big > 0 && s.small > 0, `${role}: animals were in them (${s.big} bodies, ${s.small} small)`); check(!s.glerr, `${role}: no drawing error (${s.glerr})`);
  await E(`document.querySelectorAll('#menu,#warn,.scr,#hud,.panel,#how').forEach(x=>x.style.visibility='hidden');{const c=$('hwS').closest('body>*');if(c&&c.tagName!='CANVAS')c.style.visibility='hidden'}ST.dc=0;tick(.05);0`); check(await E('ST.dc') > 50, `${role}: the frame was drawn (${await E('ST.dc')} calls)`); await p.screenshot({ path: `${out}/play-${role}.png` }); await E('toMenu();0'); await wait(500);
}
const U = [...new Set(errs)]; check(!U.length, 'no errors' + (U.length ? ':\n' + U.slice(0, 10).join('\n') : '')); await b.close(); process.exit(bad ? 1 : 0);
