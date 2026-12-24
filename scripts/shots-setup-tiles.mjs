// Pictures of setting up a game: the setup and its Advanced options, alone and with friends, at any size.
// Usage: node scripts/shots-setup-tiles.mjs outDir [sizes=844x390,390x844] [who=alone,make,friends,guest]   (make: setting up for others; friends, guest: its lobby) [modes=classic] [adv=1] [full=1]
//   mon=0-3 how many monsters; people=5 how many people with friends (2-12); touch=0 a computer
//   full=1 scrolls the lists and takes one picture per screenful. (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = resolve(process.argv[2] || '.shots-setup-tiles'), A = Object.fromEntries(process.argv.slice(3).map(a => a.split('=')));
mkdirSync(out, {recursive: true});
const sizes = (A.sizes || '844x390,390x844,1280x720').split(',').map(s => s.split('x').map(Number)), who = (A.who || 'alone,friends').split(','), modes = (A.modes || 'classic').split(','), errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await (await b.newContext({viewport: {width: 844, height: 390}, isMobile: A.touch != '0', hasTouch: A.touch != '0'})).newPage(); p.setDefaultTimeout(300000);
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`Net.tr=()=>{};if(!$('warn').hidden)$('warn').hidden=true;0`);
/* one picture per screenful of whatever scrolls (box: the element with the list) */
async function shoot(name, box) {
  await E(`(${box}).scrollTop=0;0`); await p.waitForTimeout(350);
  for (let i = 0; i < 6; i++) {
    await p.screenshot({path: `${out}/${name}${i ? '-' + i : ''}.png`});
    if (!A.full || await E(`(()=>{const e=${box},t=e.scrollTop;e.scrollTop+=e.clientHeight*.8;return e.scrollTop-t<4})()`)) break;
    await p.waitForTimeout(80);
  }
}
const scroller = id => `([$('hostOnly'),$('advO'),$('rules'),document.querySelector('.lcols')].find(e=>e.closest('#${id}')&&e.scrollHeight>e.clientHeight+4&&/auto|scroll/.test(getComputedStyle(e).overflowY))||$('${id}'))`;
for (const w of who) {
  await E(`menuScene();${w == 'make' ? 'makeGame()' : `hostGame(${w == 'alone' ? 1 : 0})`};if(${w != 'alone' && w != 'make'}){LB.code='KRTM';for(let i=0;i<${(A.people || 5) - 1};i++)LB.players.push({...LB.players[0],id:'q'+i,pid:'z'+i,role:'hem'[i%3],name:['Maple','Old Tom','Wren','Wilhelmina','Bee','Hollis','Juniper','Ash','Fern','Rowan','Birch'][i]});if(${w == 'guest'}){LB.host=false;LB.cfg={...lobCfg(),name:"Maple's night"}}lobbyUI()}0`);
  for (const m of modes) {
    await E(`SET.mode='${m}';SET.mon=${A.mon ?? 1};if(LB.cfg)LB.cfg.mode='${m}';lobbyUI();0`);
    for (const [W, H] of sizes) {
      await p.setViewportSize({width: W, height: H}); await p.waitForTimeout(200);
      if (A.main != '0') await shoot(`${w}-${m}-${W}x${H}`, scroller('lobby'));
      if (A.adv == '1') { await E(`openAdv();0`); await shoot(`${w}-${m}-${W}x${H}-adv`, scroller('adv')); await E(`closeAdv();0`) }
    }
  }
}
if (errs.length) console.log('page errors:', errs.slice(0, 5)); await b.close(); console.log('pictures in ' + out); process.exit(errs.length ? 1 : 0);
