// The maker's name opens "More games by LanTHANZero": both games, their pictures, links that open in a new tab, nothing cut
// off at any size, and Back, Esc and the controller's B close it. node scripts/test-more-games.mjs [outDir] (needs scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const out = process.argv[2] || '.shots-more', bad = [], ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad.push(t) };
const g = await boot({out, role: 'h', w: 1280, h: 720}), {E, p} = g;
await E(`document.querySelectorAll('.scr').forEach(x=>x.style.visibility='');G.phase='menu';show('menu');0`);
for (const [n, w, h] of [['desktop', 1280, 720], ['upright', 390, 844], ['small', 320, 568], ['sideways', 844, 390], ['tablet', 820, 1180]]) {
  await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(1300); await g.shot('menu-' + n);
  await p.click('#mHome [data-lz]'); await p.waitForTimeout(500);
  const q = JSON.parse(await E(`(()=>{const A=[...document.querySelectorAll('.lzg')];return JSON.stringify({open:!$('more').hidden,l:A.map(a=>[a.href,a.target,a.rel]),pic:A.every(a=>{const i=a.querySelector('img');return i&&i.complete&&i.naturalWidth>0}),wide:A.every(a=>{const r=a.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1}),cut:[...document.querySelectorAll('#more .lzb,#more .lzgo,#more h2')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+(e.tagName=='H2'?6:3)/* the heading's tall letters reach a little past their line; nothing clips them */).length+[...document.querySelectorAll('.lzg')].filter(a=>a.scrollHeight>a.clientHeight+2).length,title:$('moreH').textContent})})()`));
  ok(q.open && q.title == 'More games by LanTHANZero', n + ': the name opens the page');
  ok(q.l.length == 2 && q.l[0][0] == 'https://ballpit.party/' && q.l[1][0] == 'https://visualsuffering.party/' && q.l.every(x => x[1] == '_blank' && x[2] == 'noopener'), n + ': both games, in a new tab');
  ok(q.pic, n + ': both pictures are there'); ok(q.wide && !q.cut, n + ': nothing is cut off');
  await g.shot('more-' + n);
  if (n == 'upright') await E('navStep();0'); else if (n == 'small') await p.click('#bMoreX'); else await p.keyboard.press('Escape');
  await p.waitForTimeout(80); ok(await E(`$('more').hidden&&!$('menu').hidden`), n + ': and closes again');
}
await g.close(); console.log(bad.length ? bad.length + ' FAILED' : 'ALL GOOD'); process.exit(bad.length ? 1 : 0);
