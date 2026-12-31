// Pictures of things on their ground, from a player's eyes. node scripts/shots-ground.mjs out list.json [n=10] [dens=1] [sea=0] [night fraction=.5] [moon=1]
// list.json: rows of scripts/qa-places-ground.mjs (its fourth argument writes one)
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {wood} from './qa-places-ground.mjs';
const {chromium} = createRequire(import.meta.url)('playwright'), [, , out, list, n = 10, dens = 1, sea = 0, t = .5, moon = 1] = process.argv, L = JSON.parse(readFileSync(list, 'utf8')).slice(0, +n);
mkdirSync(out, {recursive: true}); const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']}), p = await b.newPage({viewport: {width: 800, height: 450}});
p.on('pageerror', e => console.error('pageerror: ' + e.message)); await p.addInitScript(() => { window.__T = 1 }); await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 120000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s); await E(`Q=QUAL.med;SET.role='h';SET.soloWho='ai';hostGame(1)`); await E(`$('bGo').click()`); for (let i = 0; i < 30 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
await E(`window.__cam=[0,60,0];window.__dir=[1,0,0];camFor=(e,dt)=>[window.__cam,window.__dir];$('hud').hidden=true;G.ents.forEach(e=>{e.ai=null});0`); let was = '';
for (let i = 0; i < L.length; i++) {
  const r = L[i], code = JSON.stringify(r[9]); if (code != was) { was = code; await E(`{const o={...${JSON.stringify(wood(r[9], +dens))},sea:${+sea}};loadWorld('${r[9][0]}',o);itemsFor(o);G.items=ITEMS}0`) }
  /* from the side the ground falls to, or the one with the clearest look */
  const T = r[1] ? 9 : /tower|silo|stand/.test(r[0]) ? 12 : 5.5;
  await E(`{/* (moved since? the nearest of its kind) */const q=[...REGL.filter(r=>r.S&&r.t=='${r[0]}'),...PROPS.filter(p=>!p.off&&p.k=='${r[0]}')].sort((a,b)=>hypot(a.x-(${r[2]}),a.z-(${r[3]}))-hypot(b.x-(${r[2]}),b.z-(${r[3]})))[0]||{x:${r[2]},z:${r[3]}},x=q.x,z=q.z,y=terrainH(x,z);let b=null,bs=-1e9;for(let i=0;i<16;i++){const a=i/16*TAU,X=x+sin(a)*${T},Z=z+cos(a)*${T},Y=terrainH(X,Z)+1.7,s=sweep([X,Y,Z],[x,y+1.6,z],.05)*3-abs(terrainH(X,Z)-y)*.25+sin(i*7)*.1;if(s>bs){bs=s;b=[X,Y,Z]}}__cam=b;__dir=norm(sub([x,y+.7,z],b));G.t=G.len*${t};G.warm=1;const e=G.me;e.pos=[b[0],b[1]-1.7,b[2]];e.look=e.yaw=atan2(__dir[0],__dir[2]);if(${+moon}){WX.force=.2}}0`);
  for (let k = 0; k < 4; k++) await E(`draw(.016)`);
  await p.screenshot({path: `${out}/${String(i).padStart(2, '0')}-${r[0].replace(':', '_')}.png`}); console.log(i, r.slice(0, 9).join(' '));
}
await b.close();
