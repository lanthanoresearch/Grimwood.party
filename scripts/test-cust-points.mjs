// The body page and the points page: what matters is in reach, and nobody's feats are ever lost (docs/work/body-build.md).
// At six screens and both text sizes: the Quick build button and all three body sliders are in sight as Customize
// opens; nothing shows above the points line while the list scrolls under it; the page opens at the top every time.
// Then the feats: a body with fewer points takes some back and gives them back, after a reload too; a look that comes from
// outside (signing in, a newer one from the server) keeps its own feats through every later change, and Undo cannot bring
// the last account's look into this one. Saves a picture of each screen.
// Usage: node scripts/test-cust-points.mjs [outDir] [only=<part of a screen's name>, or feats] [pics=0]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {BODIES_SRC} from './lib-bodies.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-cust-points'); mkdirSync(out, {recursive: true});
let fails = 0; const ok = (v, what) => { console.log(v ? '  ok  ' : '  FAIL', what); if (!v) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}}); p.setDefaultTimeout(0);
p.on('pageerror', e => ok(false, 'page error: ' + e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', JSON.stringify('low')) });
const E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
async function load() { await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready); await E(BODIES_SRC + '0'); if (await p.isVisible('#wY')) await E(`$('wY').click()`) }
await load();
const only = arg('only', ''), pics = arg('pics', '1') != '0';
const SCREENS = [['computer', 1280, 720], ['big-computer', 1920, 1080], ['phone-up', 390, 844], ['small-phone-up', 360, 640], ['phone-side', 844, 390], ['small-phone-side', 667, 375]].filter(s => s[0].includes(only));
await E(`window.__fin=()=>{for(const x of document.getAnimations())try{x.finish()}catch(e){}};0`);
for (const [n, w, h] of SCREENS) for (const txt of [1, 2]) {
  const at = `${n} text ${txt}`; await p.setViewportSize({width: w, height: h});
  await E(`S.txt=${txt};S.calm=1;accApply();ME.ap=cleanAp({ol:1,sx:${txt - 1}});menuScene();openCust('body');__fin();0`);
  const hid = await J(`(()=>{const c=$('cbody').getBoundingClientRect(),L=[...document.querySelectorAll('.pbar,.qbb,.cf.sl')];return L.filter(e=>{const r=e.getBoundingClientRect();return r.top<c.top-.5||r.bottom>c.bottom+.5||e.scrollWidth>e.clientWidth+1||r.right>c.right}).map(e=>(e.dataset.k||e.textContent).slice(0,20))})()`);
  ok(!hid.length, at + ': Quick build and all three sliders are in sight' + (hid.length ? ', except ' + hid.join(', ') : ''));
  if (pics) { await E(`setAp(apOfBody(BODIES[2],ME.ap));MENU.F=null;for(let i=0;i<4;i++)tick(.1);__fin();0`); await p.screenshot({path: `${out}/${n}-t${txt}.png`}) }
  /* scrolled to every place: whatever is at the top edge of the list is the points line */
  for (const t of ['body', 'points']) {
    const r = await J(`(()=>{document.querySelector('#ctabs [data-v=${t}]').click();__fin();const c=$('cbody'),q=c.getBoundingClientRect(),L=[];for(let y=0;y<=c.scrollHeight-c.clientHeight+3;y+=3){c.scrollTop=y;const b=c.querySelector('.pbar').getBoundingClientRect();if(b.top>q.top+.5||b.top<q.top-.5)L.push(y+': '+(b.top-q.top).toFixed(1))}return L})()`);
    ok(!r.length, `${at} ${t}: nothing shows above the points line` + (r.length ? ' (' + r.slice(0, 3) + ')' : ''));
    if (pics && txt == 1) await p.screenshot({path: `${out}/${n}-t${txt}-${t}-end.png`});
  }
  /* the points: every plus and minus on the page can be got at, and its page stands next to Body */
  ok(await E(`(()=>{document.querySelector('#ctabs [data-v=points]').click();__fin();const c=$('cbody'),q=c.getBoundingClientRect(),P=c.querySelector('.pbar').getBoundingClientRect(),B=[...c.querySelectorAll('.feat button')];return $('ctabs').querySelectorAll('button[data-v]')[1].dataset.v=='points'&&B.length>=12&&B.every(b=>{b.scrollIntoView({block:'nearest'});let r=b.getBoundingClientRect();if(r.top<P.bottom){c.scrollTop-=P.bottom-r.top+2;r=b.getBoundingClientRect()}const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.top>=P.bottom-.5&&r.bottom<=q.bottom+.5&&(e===b||b.contains(e))})})()`), at + ': Points is the second page, and every plus and minus can be pressed');
  await E(`document.querySelector('#ctabs [data-v=body]').click();$('cbody').scrollTop=400;closeCustNow();openCust();0`);
  ok(await E(`$('cbody').scrollTop`) == 0, at + ': opens at the top again'); await E(`closeCustNow();0`);
}
if (!only || only == 'feats') {
  const F = 'featsOf(ME.ap)', say = `document.querySelector('.pbl').textContent`, eq = (a, o) => Object.keys(o).every(k => a[k] == o[k]);
  await E(`S.txt=1;accApply();ME.ap=cleanAp({sp:5,str:5,ey:2,tg:0,sta:0,ft:0});menuSync();openCust('body');0`);
  const slide = v => E(`{const i=document.querySelector('.cf[data-k=h] input');i.value=${v};i.dispatchEvent(new Event('input',{bubbles:true}))}0`);
  await slide(1.173); ok(await E(say) == '1 taken back' && eq(await J(F), {sp: 5, str: 4}), 'the tallest gets a point less, and the page says it was taken back');
  await E(`custGo('points');0`); ok(await E(say) == '1 taken back' && await E(`document.querySelectorAll('.pips i.was').length`) == 1, 'and Points shows which one'); if (pics) await p.locator('.cpanel').screenshot({path: out + '/taken-back.png'});
  await E(`custGo('body');saveDraft();0`); await load(); await E(`openCust('body');0`); ok(await E(say) == '1 taken back', 'after a reload it still knows');
  await slide(1); ok(eq(await J(F), {sp: 5, str: 5, ey: 2}), 'back at the middle the point is back');
  /* an old save with more points than its body gets now */
  await E(`for(const k of ['gw_apw','gw_loadouts','gw_person','gw_loadout'])localStorage.removeItem(k);localStorage.setItem('gw_ap',JSON.stringify({sp:4,str:4,ey:4,tg:0,sta:0,ft:0,h:1.08,b:1}));0`); await load(); await E(`openCust('body');0`);
  ok(/taken back/.test(await E(say)), 'an old save that loses points says so: ' + await E(say));
  /* signing in: the account's feats, whatever is changed afterwards */
  await E(`ME.ap=cleanAp({sp:5,str:5,ey:2,tg:0,sta:0,ft:0});menuSync();0`); await slide(1.05); await slide(1.173);
  const acc = {sp: 0, str: 0, ey: 2, tg: 5, sta: 5, ft: 0};
  await E(`adopt({name:'Ann',ap:${JSON.stringify({...acc, sk: 2})},at:Date.now()+1e6});0`);
  ok(eq(await J(F), acc) && await E(say) == 'None left', 'after signing in nothing is said to be taken back: ' + await E(say));
  ok(await E(`$('bUndo').disabled&&!CUST.undo.length`), 'and Undo does not reach into the other account');
  await E(`document.querySelectorAll('#cbody [data-k=sk] button')[4].click();0`); ok(eq(await J(F), acc), 'another skin tone keeps the account\'s feats');
  await slide(1.173); await slide(1); ok(eq(await J(F), acc), 'so does the height, there and back'); await E(`custUndo();custUndo();0`); ok(eq(await J(F), acc), 'and Undo');
  await E(`saveDraft();0`);
  const st = await J(`{ap:store.get('ap'),w:store.get('apw')}`); ok(eq(st.ap, acc) && eq(st.w, acc), 'and what is saved');
}
await b.close(); console.log(fails ? fails + ' faults' : 'all ok'); process.exit(fails ? 1 : 0);
