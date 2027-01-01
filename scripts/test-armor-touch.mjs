// The suit of armor on a touch screen: as long as it is worn there is a Drop button, it lies over no other button, and it takes the suit off.
// Usage: node scripts/test-armor-touch.mjs   (four screens, two at a time)
import {boot} from './lib-gp.mjs';
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c ? '' : '  ' + x)); if (!c) bad++ };
async function one([w, h]) {
  const g = await boot({out: '.shots-armor', w, h, touch: 1, seed: 5}), E = g.E, n = `${w}x${h}: `;
  try {
    await E(`for(const m of monsters()){m.ai=null;m.pos=[-900,0,0]}{const e=G.me;e.tool=e.lt=e.fh=e.wt=null;e.pk={};refreshHold(e)}0`); await g.logic(3); await g.tick(2);
    ok(await E(`!TB.drop`), n + 'no Drop button before');
    await E(`G.me.amr={id:991,k:'armor',a:[...ARM_FULL]};0`); await g.logic(3); await g.tick(3); ok(await E(`!!TB.drop`), n + 'with the suit on there is one');
    const L = await E(`[...document.querySelectorAll('#touch .tb')].filter(b=>b.offsetParent).map(b=>{const r=b.getBoundingClientRect();return [b.dataset.k||b.getAttribute('aria-label'),r.left,r.top,r.right,r.bottom]})`), over = [];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], d = Math.hypot((a[1] + a[3] - b[1] - b[3]) / 2, (a[2] + a[4] - b[2] - b[4]) / 2), r = (a[3] - a[1] + b[3] - b[1]) / 2; if (d < r - 4) over.push(a[0] + '/' + b[0]) }
    ok(!over.length && L.every(r => r[1] >= -1 && r[2] >= -1 && r[3] <= w + 1 && r[4] <= h + 1), n + 'over no other button, all on the screen', over.join());
    await E(`{const r=TB.drop.getBoundingClientRect(),o={pointerId:7,bubbles:true,isPrimary:true,pointerType:'touch',clientX:(r.left+r.right)/2,clientY:(r.top+r.bottom)/2};TB.drop.dispatchEvent(new PointerEvent('pointerdown',o));TB.drop.dispatchEvent(new PointerEvent('pointerup',o))}0`);
    await g.logic(90); await g.tick(3); ok(await E(`!G.me.amr&&G.items.some(i=>i.k=='armor')`), n + 'it takes the suit off'); ok(await E(`!TB.drop`), n + 'and goes with it');
  } catch (e) { ok(0, n + e.message.split('\n')[0]) }
  ok(!g.errs.length, n + 'no errors', g.errs[0]); await g.close();
}
const Q = [[390, 844], [844, 390], [320, 568], [568, 320]]; await Promise.all([0, 1].map(async () => { while (Q.length) await one(Q.shift()) }));
console.log(bad ? bad + ' FAILED' : 'armor by touch ok'); process.exit(bad ? 1 : 0);
