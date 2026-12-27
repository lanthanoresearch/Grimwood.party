// Owner fix: a hold-to-act charge shows a clear filling bar; the X cancel bubble only comes when the thumb
// slides up, not on every hold. Usage: node scripts/test-hold-charge.mjs
import {boot} from './lib-gp.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await boot({w: 844, h: 390, touch: 1, day: false, quality: 'low', seed: 4, out: '/tmp/hold-charge-test'}), E = g.E;
await E(`TOUCH=true;DEV='touch';document.body.classList.remove('cine');document.body.classList.add('tc');$('hud').hidden=false;$('touch').hidden=false;buildTouch();hud(.03);0`);
const r = JSON.parse(await E(`JSON.stringify((()=>{
  const h=G.me; h.use={key:'x',k:'relight',t:.5,len:2}; h.act=null; hud(.03);
  const u=$('use'), i=u.firstChild, cs=getComputedStyle(u), ci=getComputedStyle(i);
  const o={shown:!u.hidden,pct:i.style.width,w:u.getBoundingClientRect().width,h:u.getBoundingClientRect().height,fill:i.getBoundingClientRect().width,bg:ci.backgroundImage,hid:cs.display};
  h.use=null; hud(.03); o.after=$('use').hidden;
  return o;
})())`));
ok(r.shown && r.pct === '25%' && r.fill > r.w * .2 && r.fill < r.w * .3, 'hold at 25%: the bar fills a quarter of its width (' + r.fill.toFixed(1) + ' of ' + r.w + ' px)');
ok(r.h >= 6 && r.h <= 12 && r.w >= 120, 'the touch hold bar is tall and wide enough to read (' + r.w + 'x' + r.h + ')');
ok(/gradient/.test(r.bg) && /linear-gradient/.test(r.bg), 'the filled part is a bright bar');
ok(r.after, 'the bar goes away when the hold ends');
const c = JSON.parse(await E(`JSON.stringify((()=>{
  CXL.btn=TB.use; CXL.k='work'; CXL.t=1; CXL.armed=0; cancelHud(.03);
  const o={hold:!!(CXL.el&&CXL.el.isConnected&&!CXL.el.hidden)};
  CXL.armed=1; cancelHud(.03); o.armed=!!(CXL.el&&CXL.el.isConnected&&!CXL.el.hidden&&CXL.el.classList.contains('on'));
  CXL.armed=0; CXL.btn=null; CXL.k=null; cancelHud(.03); o.gone=!!(CXL.el&&!CXL.el.hidden);
  return o;
})())`));
ok(!c.hold, 'a normal hold does not show the dashed X bubble');
ok(c.armed, 'sliding up arms the red X');
ok(!c.gone, 'letting go hides the X again');
await g.close(); if (g.errs.length) fails++;
console.log(fails ? fails + ' failed' : 'hold charge ok'); process.exit(fails ? 1 : 0);
