// Gloves cover the hand (docs/work/gear-rules.md): the skin is painted a colour nothing else has, the free hand is drawn
// close up from all round with the game's own shader (95a-portrait, the picture on the thing card), and no skin may show
// through a whole glove or between its cuff and the sleeve. Bare hands must show plenty and fingerless gloves some, or
// the check sees nothing. Pictures in .shots-gloves. Usage: node scripts/test-gloves.mjs [outDir]
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = resolve(process.argv[2] || '.shots-gloves'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 320, height: 240}}), errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 0});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`for(const c of SKINC){c[0]=.9;c[1]=0;c[2]=.9}palCache.clear();
window.__skin=(o,yaw)=>{const c=portDraw(cleanAp({...AP0,hat:0,f:0,sg:0,op:0,st:1,...o}),{close:'gl',w:180,h:180,dpr:1,yaw}),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,all=0;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;all++;if(Math.min(d[i],d[i+2])>40&&d[i+1]<.45*Math.min(d[i],d[i+2]))n++}return{n,all,url:c.toDataURL()}};0`);
let fails = 0; const ok = (c, s) => { console.log((c ? '  ok ' : '  FAIL ') + s); if (!c) fails++ };
const NAMES = JSON.parse(await E('JSON.stringify(APN.gl)')), YAWS = [0, 1.57, 3.14, -1.57];
const TOPS = [['a shirt', 'ol:0,sx:0'], ['a wool coat, a heavy woman', 'ol:5,sx:1,b:1'], ['a poncho, a thin man', 'ol:1,sx:0,b:-1']];
for (const [what, o] of TOPS) for (const gl of [0, 1, 2, 3]) {
  if (gl == 0 && o != TOPS[0][1]) continue;
  let n = 0, least = 1e9;
  for (const [i, y] of YAWS.entries()) {
    const r = await E(`__skin({${o},gl:${gl}},${y})`); n = Math.max(n, r.n); least = Math.min(least, r.all);
    if (what == 'a shirt' || r.n && gl % 3) writeFileSync(`${out}/${gl}-${TOPS.findIndex(t => t[0] == what)}-${i}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
  }
  const s = `${NAMES[gl]} with ${what}: ${n} pixels of skin at most, of ${least} drawn`;
  ok(least > 2000 && (gl == 0 ? n > 1500 : gl == 3 ? n > 60 : n <= 3), s);
}
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
await b.close(); console.log(fails ? `FAILED (${fails})` : 'all ok'); process.exit(fails ? 1 : 0);
