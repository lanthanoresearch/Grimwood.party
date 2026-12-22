// The phone's art alone, fast (no game): the handset and the hand that holds it, drawn from src/js/96h-phone.js
// over a dark night backdrop, for every skin tone, at a few sizes. For judging the drawing by eye.
// Usage: node scripts/shots-phone-art.mjs   -> .shots-phone/art-*.png
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), out = join(root, '.shots-phone'); mkdirSync(out, {recursive: true});
const src = readFileSync(join(root, 'src/js/96h-phone.js'), 'utf8'), pic = readFileSync(join(root, 'src/js/96h-phone-art.js'), 'utf8');
const art = src.slice(src.indexOf('const PH = {'), src.indexOf('const phNight'));
const core = readFileSync(join(root, 'src/js/10-characters.js'), 'utf8').split('\n').filter(l => /^const (SKINC|CLOTH|AP0)=/.test(l)).join('\n');
const css = readFileSync(join(root, 'src/css/social3-phone.css'), 'utf8') + readFileSync(join(root, 'src/css/main.css'), 'utf8').split('\n').slice(0, 8).join('\n');
const b = await chromium.launch({args: ['--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}});
await p.setContent(`<!doctype html><style>${css}body{margin:0;background:radial-gradient(80% 90% at 30% 30%,#1b2120,#050706);height:100vh}</style><body></body>`);
await p.addScriptTag({content: `const $=id=>document.getElementById(id);const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const CHAT_MAX=160;const G={me:{ap:{sk:1,c1:0}}};${core}\n${pic}\n${art}\nwindow.show=(sk,c1,s,x,y)=>{G.me.ap={sk,c1};phSkin();const R=$('ph');R.hidden=false;const M=$('phM');
M.style.cssText='width:'+(344*s)+'px;height:'+(640*s)+'px;--fs:'+Math.max(11,12.2*s)+'px;transform:translate3d('+x+'px,'+y+'px,0) rotateZ(-4.5deg) rotateX(4deg)'};
$('phL').innerHTML='<div class="phm1"><b>Hollis</b><span>I hear something behind the cabin</span></div><div class="phm1 me"><span>where is everyone?</span></div>';`});
const tones = process.env.TONES ? process.env.TONES.split(',').map(Number) : [0, 1, 3, 5, 7];
for (const sk of tones) {
  await p.evaluate(([sk]) => show(sk, sk % 12, 1.6, 600, 60), [sk]);
  await p.waitForTimeout(500);
  await p.screenshot({path: join(out, `art-${sk}.png`)});
  console.log('shot art', sk);
}
/* the size it really has on a 1280x720 screen */
await p.evaluate(() => show(1, 0, .98, 900, 150)); await p.waitForTimeout(500); await p.screenshot({path: join(out, 'art-real.png')});
await b.close();
console.log('art ok');
