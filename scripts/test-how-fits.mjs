// The window with the first controls (90-menu-ui openHow) on every size of screen: it stands inside the screen, both buttons
// are in view and can be pressed, nothing in it lies on something else, and where the list is longer than its room, keys, a
// controller and a finger or wheel reach its end. The page without its pictures (lib-nav).
// Usage: node scripts/test-how-fits.mjs [shots]     (shots: pictures of a few in .shots-how)
import {navBoot} from './lib-nav.mjs';
const SHOTS = process.argv[2] == 'shots'; let fails = 0, n = 0;
const g = await navBoot({w: 960, h: 540}), {p, E} = g;
const bad = (w, m) => { fails++; console.log('  FAIL ' + w + ': ' + m) };
await E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.setup.solo=true;for(let i=0;i<2;i++){G.ct=CUTL;T0+=.05;logic(.05)}$('how').hidden=true;S.calm=true;accApply();0}`);
const see = () => E(`(()=>{const c=$('how').querySelector('.card').getBoundingClientRect(),k=$('hwK'),R=k.getBoundingClientRect(),out=[];
  if(c.top<-.5||c.left<-.5||c.bottom>innerHeight+.5||c.right>innerWidth+.5)out.push('the card is off the screen '+[c.left,c.top,c.right,c.bottom].map(Math.round));
  if($('how').scrollHeight>$('how').clientHeight+1)out.push('the whole page scrolls');
  for(const i of ['hwY','hwS']){if($(i).hidden)continue;const r=$(i).getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(t!==$(i)||r.bottom>c.bottom||r.top<R.bottom-.5)out.push(i+' is not in view')}
  if($('hwG').getBoundingClientRect().bottom>R.top+.5)out.push('the list lies on the words over it');
  if(R.height<60)out.push('no room for the list: '+Math.round(R.height));if(k.scrollWidth>k.clientWidth+1)out.push('the list is wider than its room');
  return{out,more:k.scrollHeight>k.clientHeight+3,mark:k.classList.contains('mdn'),h:Math.round(R.height)+' of '+k.scrollHeight,rows:k.children.length,bT:document.activeElement&&document.activeElement.id}})()`);
for (const [w, h] of [[1280, 720], [960, 540], [932, 430], [844, 390], [740, 360], [640, 360], [568, 320], [430, 932], [390, 844], [360, 640], [320, 568], [1920, 1080]]) {
  await p.setViewportSize({width: w, height: h}); const scr = [];
  for (const dev of ['kb', 'pad', 'touch']) for (const who of ['h', 'm']) for (const txt of [1, 2]) for (const first of [1, 0]) {
    const name = `${w}x${h} ${dev} ${who == 'm' ? 'monster' : 'hunter'}${txt == 2 ? ' large text' : ''}${first ? '' : ' from the menu'}`; n++;
    await E(`S.txt=${txt};accApply();DEV='${dev}';TOUCH=${dev == 'touch'};G.me=${who == 'm' ? 'monsters' : 'hunters'}()[0];openHow(${first});0`); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const q = await see(); for (const o of q.out) bad(name, o); if (q.more != q.mark) bad(name, 'the soft edge: ' + JSON.stringify(q));
    if (dev != 'touch' && q.bT != 'hwY') bad(name, 'the focus is on ' + q.bT);
    if (q.more) {
      scr.push(name.replace(`${w}x${h} `, '') + ' ' + q.h);
      const end = () => E(`(()=>{const k=$('hwK');return k.scrollTop+k.clientHeight>=k.scrollHeight-4&&!k.classList.contains('mdn')&&k.classList.contains('mup')})()`);
      if (dev == 'touch') { const r = JSON.parse(await E(`(()=>{const r=$('hwK').getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2])})()`)); await p.mouse.move(...r); await p.mouse.wheel(0, 900); for (let i = 0; i < 40 && !await end(); i++) { if (i % 10 == 9) await p.mouse.wheel(0, 900); await p.waitForTimeout(50) } }
      else for (let i = 0; i < 12 && !await end(); i++) { if (dev == 'pad') await g.pad('Down'); else await p.keyboard.press('ArrowDown'); await p.waitForTimeout(25) }
      if (!await end()) bad(name, 'its end is not reached'); const z = await see(); for (const o of z.out) bad(name + ', at the end', o);
    }
    if (SHOTS && first && txt == 1 && /^(960x540|740x360|640x360|390x844|1280x720)$/.test(w + 'x' + h)) { await E(`$('hwK').scrollTop=0;howEdge();0`); await g.shot(name.replace(/ /g, '-'), '.shots-how') }
    await E(`openHow.f=0;$('how').hidden=true;paused=false;0`);
  }
  console.log(`  ${w}x${h}` + (scr.length ? ': the list scrolls for ' + scr.join('; ') : ': all of it fits'));
}
{ const o = JSON.parse(await E('JSON.stringify([...OOPS.values()].map(o=>o.k+": "+o.msg))')); if (o.length) bad('caught', o.slice(0, 4).join(' | ')) }
if (g.errs.length) bad('page', g.errs.slice(0, 3).join(' | '));
console.log(fails ? fails + ' faults' : `how-fits ok (${n} ways)`); await g.close(); process.exit(fails ? 1 : 0);
