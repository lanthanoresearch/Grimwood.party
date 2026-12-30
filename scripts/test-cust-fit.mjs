// The character screen by its boxes, at every text size on the screens people have: no number or mark touches the name of
// a stat, nothing is cut off, "You" and the thing you picked never overlap, every kind of thing is in sight without a
// sideways scroll, and the thing's card only ever shows numbers it has (docs/work/gear-rules.md).
//   node scripts/test-cust-fit.mjs [dir for a picture of each]
import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url'; import {mkdirSync} from 'node:fs';
const root = dirname(dirname(fileURLToPath(import.meta.url))), require = createRequire(import.meta.url), {chromium} = require('playwright');
const out = process.argv[2]; if (out) mkdirSync(out, {recursive: true});
const SCREENS = [[640, 360], [844, 390], [360, 740], [1280, 720], [1920, 1080]];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}}), errs = []; p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto(pathToFileURL(join(root, 'index.html')).href); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`S.calm=1;menuScene();openCust('body');0`);
const fails = []; let n = 0;
/* run in the page: every fault found in the boxes of what is on the screen now */
const BOXES = `(()=>{const F=[],R=e=>e.getBoundingClientRect(),hit=(a,b,g=0)=>a.left<b.right+g&&b.left<a.right+g&&a.top<b.bottom&&b.top<a.bottom,W=innerWidth,H=innerHeight;
 const inside=(n,r)=>{if(r.left<-.5||r.top<-.5||r.right>W+.5||r.bottom>H+.5)F.push(n+' leaves the screen')};
 const words=e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()};
 /* the letters themselves: a line's box has room above the capitals and below the longest tail */
 const ink=e=>{const r=words(e);return{left:r.left,right:r.right,top:r.top+.2*r.height,bottom:r.bottom-.06*r.height}};
 /* the widest mark a line can have, on every line at once, both ways */
 const L=(R($('spanel')).width?[...$('stats').children]:[]).map(r=>({r,k:r.dataset.k,a:r.querySelector('.stn'),d:r.querySelector('.std'),v:r.querySelector('.stv')})),keep=L.map(o=>o.d.innerHTML);
 for(const t of ['+','−']){
  for(const o of L)o.d.innerHTML='<svg viewBox="0 0 10 10">'+STP_ICON.good+'</svg>'+t+(o.k=='speed'?'2.2':'88');
  for(const o of L){o.A=ink(o.a);o.D=ink(o.d);o.V=ink(o.v);o.B=R(o.r);o.cut=o.a.scrollWidth>o.a.clientWidth+1}
  for(const o of L){const {k,A,D,V,B}=o;
   if(A.right>D.left-1)F.push(k+': the mark touches the name');if(D.right>V.left-1)F.push(k+': the mark touches the number');if(A.right>V.left-1)F.push(k+': the number touches the name');
   if(o.cut)F.push(k+': the name is cut off');if(V.right>B.right+.5||A.left<B.left-.5)F.push(k+': out of its line');inside(k,B);
   for(const q of L)if(q!==o&&(hit(A,q.A,-1)||hit(A,q.V,-1)||hit(A,q.D,-1)))F.push(k+' and '+q.k+' overlap')}}
 L.forEach((o,i)=>o.d.innerHTML=keep[i]);
 const S=R($('spanel')),T=R($('thing')),P=R($('cust').querySelector('.cpanel'));inside('you',S);inside('the thing',T);
 /* (upright, the button of the thing stands on the foot of the open stats, beside their tabs) */
 if(hit(W<=H*.8?R($('stats')):S,T)||hit(R($('stTabs')),T))F.push('you and the thing overlap');if(hit(S,P))F.push('you and the lists overlap');if(hit(T,P))F.push('the thing and the lists overlap');
 const c=$('thing');if(c.scrollHeight>c.clientHeight+1||c.scrollWidth>c.clientWidth+1)F.push('the thing is cut off: '+$('thN').textContent);
 if($('thN').scrollWidth>$('thN').clientWidth+1)F.push('its name is cut off: '+$('thN').textContent);
 if(/\\d/.test($('thN').textContent))F.push('a number in the name of a thing: '+$('thN').textContent);
 const ts=$('thS');if(ts&&!ts.hidden&&(ts.scrollHeight>ts.clientHeight+1||ts.scrollWidth>ts.clientWidth+1))F.push('the stats of a thing are cut off: '+$('thN').textContent);
 if(words($('thN')).bottom>T.bottom||words($('thN')).right>T.right)F.push('its name runs out of the card: '+$('thN').textContent);
 /* the tabs of the rail: a kind shows its name inside its box, and on a phone the two sections (Person, Loadouts) are there instead of all the kinds at once */
 const secBtns=[...$('ctabs').querySelectorAll('.csec button')],secVis=secBtns.filter(b=>R(b).width>0),kinds=[...$('ctabs').querySelectorAll('button[data-v]')],kindsVis=kinds.filter(b=>R(b).width>0);
 if(W<900){if(secVis.length!=2)F.push('the phone shows '+secVis.length+' section tabs instead of two');const pr=secBtns.filter(b=>b.getAttribute('aria-pressed')=='true');if(pr.length!=1||pr[0].dataset.sec!=CUST.grp)F.push('the phone tabs do not mark the section that is on');if(!kindsVis.length||kindsVis.some(b=>b.dataset.grp!=CUST.grp))F.push('the phone shows kinds of the other section or none of this one')}
 else if(secVis.length)F.push('the phone section tabs show on a computer');
 for(const t of [...$('ctabs').querySelectorAll('button[data-v], .csec button')]){const r=R(t),s=t.querySelector('span'),w=words(s);if(!r.width&&!r.height)continue;const n=t.dataset.v?'kind '+t.dataset.v:'tab '+t.dataset.sec;inside(n,r);if(w.left<r.left-.5||w.right>r.right+.5||w.bottom>r.bottom+.5||w.bottom>R(s).bottom+2)F.push(n+': its name does not fit');if(W<900&&t.dataset.v&&(r.width<44||r.height<34))F.push('kind '+t.dataset.v+' is small for a thumb: '+r.width.toFixed()+'x'+r.height.toFixed());if(W<900&&t.dataset.sec&&(r.width<40||r.height<30))F.push('the section tab '+t.dataset.sec+' is small for a thumb: '+r.width.toFixed()+'x'+r.height.toFixed())}
 const cb=$('cbody');if(cb.scrollWidth>cb.clientWidth+1)F.push('the list scrolls sideways');
 for(const h of cb.querySelectorAll('.cfh')){const l=h.querySelector('.cfl'),w=h.querySelector('.cfw');if(w&&w.textContent){if(words(l).right>words(w).left-2)F.push(h.parentElement.dataset.k+': its heading and its tag touch');if(w.scrollWidth>w.clientWidth+1)F.push(h.parentElement.dataset.k+': its tag is cut off: '+w.textContent)}}
 for(const k of cb.querySelectorAll('.kc')){const r=R(k),w=words(k.querySelector('b'));if(w.right>r.right-1||w.bottom>r.bottom+.5||w.top<r.top-.5)F.push('card '+k.textContent+' does not fit')}
 return [...new Set(F)]})()`;
const LOOKS = [
  `{}`,
  `{sg:2,f:2,sc:1,ol:4,sh:2,st:4,hp:2,pg:1,so:1,bo:1,top:2}`,
  `{hat:5,fg:1,ol:6,sh:1,st:2,hp:1,pg:0,so:0,bo:2,sx:1}`,
  `{hat:4,f:0,ol:3,sh:0,st:13,hp:2,pg:0,so:2,bo:3}`,
];
for (const [w, h] of SCREENS) for (const txt of [1, 2]) {
  await p.setViewportSize({width: w, height: h});
  await E(`S.txt=${txt};accApply();resize();0`);
  /* (the stats of a phone open and shut in turn: everything there is with them open, the things you can pick with them shut too) */
  /* all of it in one go in the page; the person is taken out of the scene meanwhile, or every tap would dress them */
  const r = JSON.parse(await E(`(()=>{const ents=G.ents,F=[];let n=0;G.ents=[];const still=()=>{for(const a of document.getAnimations())try{a.finish()}catch(e){}},LOOKS=[${LOOKS.join()}],look=at=>{n++;for(const f of ${BOXES})F.push(at+': '+f)};
   for(const [i,L] of LOOKS.entries())for(const t of [...$('ctabs').querySelectorAll('button[data-v]')].map(b=>b.dataset.v)){ME.ap=cleanAp({...AP0,...L});CUST.lk=null;statsShow(!(i%2));menuSync();custGo(t);still();look(t+' look '+i);
    if(!i||i==1&&innerWidth<900)for(const k of [...$('cbody').querySelectorAll('.kc')]){k.click();look(t+' '+k.closest('.cf').dataset.k+' '+k.textContent)}}
   G.ents=ents;return JSON.stringify([n,F])})()`));
  n += r[0]; for (const f of r[1]) fails.push(`${w}x${h} text ${txt} ${f}`);
  if (out) {
    await E(`ME.ap=cleanAp({...AP0,...${LOOKS[1]}});menuSync();custGo('held');MENU.F=null;for(let i=0;i<4;i++){T0+=.05;menuCam(.05)}tick(.05);for(const a of document.getAnimations())try{a.finish()}catch(e){};0`);
    await p.waitForTimeout(200); await p.screenshot({path: join(out, `fit-${w}x${h}-${txt}.png`)});
  }
}
const you = await E(`[...$('stats').children].map(r=>r.dataset.k)`);
for (const k of ['hit', 'far', 'shot', 'range', 'mag', 'from', 'glow', 'lure', 'ties', 'tie']) if (you.includes(k)) fails.push('"You" shows ' + k + ', which is about the thing');
if (errs.length) fails.push(...errs.map(e => 'page error: ' + e));
console.log(fails.length ? 'FAILED (' + new Set(fails).size + ' of ' + n + ' pages)\n' + [...new Set(fails.map(f => f))].slice(0, 90).join('\n') : 'cust fit ok (' + n + ' pages measured)');
await b.close(); process.exit(fails.length ? 1 : 0);
