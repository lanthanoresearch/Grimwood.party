// The five maps of game setup, side by side: for each map type (opt.map) and a few seeds, a plan of the woods
// (every tree, the open clearings and the places, 1.2 km across) and two views from a hill (day-lit debug light and
// the real night), plus tree counts. Shows that the map choice changes the world and that the amounts change how
// many places there are.
// Usage: node scripts/shots-maps.mjs [outDir] [seeds=ab12,qq77] [maps=0,1,2,3,4] [obj=2: 0 none to 4 a lot] [views=1]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-maps'); mkdirSync(out, {recursive: true});
const seeds = arg('seeds', 'ab12,qq77').split(','), maps = arg('maps', '0,1,2,3,4').split(',').map(Number), obj = +arg('obj', '2'), views = arg('views', '1') == '1';
const AM = ['nb', 'nw', 'na', 'nm', 'ng', 'nl'].map(k => k + ':' + obj).join();   // how much of everything (39c-amounts)
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 900, height: 520}});
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const COUNT = `(()=>{let t=0,o=0;const R=600,st=TS;for(let z=-R;z<R;z+=st)for(let x=-R;x<R;x+=st){const i=floor(x/TS),j=floor(z/TS);if(treeAt(i,j))t++}const pl=REGL.filter(r=>r.S&&hypot(r.x,r.z)<900).length,op=REGL.filter(r=>RT[r.t].clr>30&&hypot(r.x,r.z)<900).length;return JSON.stringify({trees:t,places:pl,open:op})})()`;
// a plan: trees as dots, open clearings green, places orange, water blue
const PLAN = `(()=>{const S=600,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.fillStyle='#6b7a4a';g.fillRect(0,0,S,S);const k=S/1200,P=(x,z)=>[(x+600)*k,(z+600)*k];
 for(let z=-600;z<600;z+=4)for(let x=-600;x<600;x+=4){if(waterAt(x,z)!=null){g.fillStyle='#24456a';const[a,b]=P(x,z);g.fillRect(a,b,2,2)}else if(maskAt(x,z,0)>.35){g.fillStyle='#5b5240';const[a,b]=P(x,z);g.fillRect(a,b,2,2)}}
 if(FLD.on)for(let z=-600;z<600;z+=4)for(let x=-600;x<600;x+=4){const F=fieldAt(x,z);if(F.k&&waterAt(x,z)==null&&maskAt(x,z,0)<.35){g.fillStyle=F.e<2?'#566a3a':['','#c9a94a','#cdbb86','#8a6a4c','#d8c060','#8fae5a','#7f9a55'][F.k];const[a,b]=P(x,z);g.fillRect(a,b,2,2)}}
 else for(const r of REGL){const cl=clrOf(r);if(cl>30){const[a,b]=P(r.x,r.z);g.fillStyle='rgba(190,205,120,.45)';g.beginPath();g.arc(a,b,cl*k,0,7);g.fill()}}
 g.fillStyle='#0d120a';for(let j=floor(-600/TS);j<600/TS;j++)for(let i=floor(-600/TS);i<600/TS;i++){const t=treeAt(i,j);if(t){const[a,b]=P(t.x,t.z);g.fillRect(a-.8,b-.8,1.7,1.7)}}
 for(const r of REGL)if(r.S){const[a,b]=P(r.x,r.z);g.fillStyle='#e8692b';g.fillRect(a-3,b-3,6,6)}
 g.strokeStyle='#fff';g.strokeRect(P(0,0)[0]-2,P(0,0)[1]-2,4,4);document.body.append(c);c.id='plan';c.style.cssText='position:fixed;left:0;top:0;z-index:99';return 'ok'})()`;
console.log('map'.padEnd(12), 'seed', 'trees within 600 m, places and open clearings within 900 m');
for (const m of maps) for (const sd of seeds) {
  const r = await E(`(()=>{const pl=document.getElementById('plan');if(pl)pl.remove();loadWorld('${sd}',{map:${m},${AM}});return ${COUNT}})()`);
  console.log(String(['Deep Forest', 'Woodland', 'Meadows', 'Mixed', 'Farmland'][m]).padEnd(12), sd, r);
  await E(PLAN);
  await p.screenshot({path: `${out}/plan-${m}-${sd}-o${obj}.png`, clip: {x: 0, y: 0, width: 600, height: 600 > 520 ? 520 : 600}});
  await E(`document.getElementById('plan').remove();0`);
}
if (views) {
  // a night on each map, seen from above the start: day-lit (debug) and the real night
  for (const m of maps) {
    const sd = seeds[0];
    await E(`(()=>{if(G.phase!='menu'){paused=false;G.phase='menu'}SET.opt={...SET.opt,map:${m},${AM}};SET.soloWho='ai';hostGame(1);const {setup}=castNight();setup.seed='${sd}';G.pids={};startMatch(setup);for(let i=0;i<40&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=true;G.ents.forEach(e=>e.ai=null);return G.phase})()`);
    for (const [nm, day] of [['day', 1], ['night', 0]]) {
      await E(`window.DAY=${day};G.t=G.len*.45;G.warm=1;const c=[-60,terrainH(-60,-40)+70,-40],a=[120,terrainH(120,60),60];CAMV.force=[c,norm(sub(a,c)),.9];0`);
      for (let i = 0; i < 4; i++) await E(`draw(.016);0`);
      await p.screenshot({path: `${out}/view-${m}-${nm}.png`});
    }
    await E(`CAMV.force=null;window.DAY=0;0`);
  }
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
console.log('maps ok');
