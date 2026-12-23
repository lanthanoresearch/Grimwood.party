// How a person looks holding the phone up, from outside (96h-phone phProp, 11-rig phK): front, side and close, by day
// (to judge the pose) and at night (the glow), with a torch in the left hand, an axe, and nothing in the hands.
// Usage: node scripts/build.mjs && node scripts/shots-phone-body.mjs   -> .shots-phone/body-*.png   (ONLY=torch,axe,none,both)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), out = join(root, '.shots-phone'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const only = process.env.ONLY ? process.env.ONLY.split(',') : ['torch', 'axe', 'none', 'both'];
const p = await b.newPage({viewport: {width: 620, height: 620}}); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}') });
await p.goto('file://' + join(root, 'index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`S.tut=1;S.fp=false;SET.role='h';SET.soloWho='ai';ME.name='Wren';hostGame(1)`);
await E(`$('bGo').click()`);
for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;logic(.05)`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
await E(`document.querySelectorAll('#hud,#touch,#ph,#cap').forEach(x=>x.style.visibility='hidden');
  for(const m of G.ents.filter(e=>e.mon)){m.pos=[G.me.pos[0]+120,m.pos[1],G.me.pos[2]+60];m.ai=null}
  G.ents.filter(e=>!e.mon&&e!==G.me).forEach((e,i)=>{e.pos=[G.me.pos[0]-14-i*2,e.pos[1],G.me.pos[2]-20];e.ai=null});0`);
for (const k of only) {
  await E(`(()=>{const e=G.me;e.tool=null;e.lt=null;${k == 'torch' ? "e.lt={k:'torch',on:true,fuel:300,b:1}" : k == 'axe' ? "e.tool={k:'axe'}" : k == 'both' ? "e.lt={k:'torch',on:true,fuel:300,b:1};e.tool={k:'axe'}" : ''};refreshHold(e);e.vel=[0,0,0];return 0})()`);
  for (const day of [1, 0]) {
    await E(`window.DAY=${day};0`);
    for (const [n, yaw, d, h] of [['front', .35, 2.6, 1.05], ['close', .75, 1.15, 1.35], ['behind', 2.75, 1.9, 1.3]]) {
      if (!day && n == 'behind') continue;
      await E(`for(let i=0;i<${n == 'front' ? 25 : 2};i++){G.phLit[G.me.id]={t:performance.now()+1e6,up:1};logic(.04)}
        {const e=G.me,y=e.yaw+${yaw},t=add(e.pos,[0,${h},0]),D=norm([-Math.sin(y),-.06,-Math.cos(y)]);CAMV.force=[madd(t,D,-${d}),D,.42]}0`);
      await p.waitForTimeout(250);   // the glow is placed by a timer
      await E(`draw(.02);draw(.02);0`);
      await p.screenshot({path: join(out, `body-${k}-${day ? 'day' : 'night'}-${n}.png`), timeout: 240000});
      console.log('shot', k, day ? 'day' : 'night', n, await E(`G.me.rig.phK.toFixed(2)+' '+JSON.stringify(G.me.hold)`));
    }
  }
}
await b.close(); console.log(errs.length ? errs.join(' | ') : 'body ok');
