// Back and Belt played on the real page as a person does (docs/work/slots.md): with fingers on a phone, with keys and mouse, and with
// a controller. Pictures go to .shots-slots. Usage: node scripts/play-slots.mjs [touch|keys|pad] [w=640 h=360] [left]
import {boot} from './lib-gp.mjs';
const A = process.argv.slice(2), num = (k, d) => +((A.find(a => a.startsWith(k + '=')) || '').split('=')[1] || d), how = A.find(a => /^(touch|keys|pad)$/.test(a)) || 'touch', touch = how == 'touch', w = num('w', touch ? 640 : 1280), h = num('h', touch ? 360 : 720), left = A.includes('left');
let fails = 0; const ok = (c, m, x) => { console.log((c ? '  ok   ' : '  FAIL ') + m + (c || x === undefined ? '' : '   ' + JSON.stringify(x))); if (!c) fails++ };
const g = await boot({out: '.shots-slots', w, h, touch: touch ? 1 : 0, seed: 7}), {p, E} = g, J = async s => JSON.parse(await E(`JSON.stringify(${s})`)), n = `${how}-${w}x${h}${left ? '-left' : ''}-`;
const wait = ms => p.waitForTimeout(ms), tick = k => g.tick(1, 1 / 30).then(() => k > 1 ? E(`for(let i=0;i<${k - 1};i++){T0+=1/30;bindTick(1/30);logic(1/30)}hud(.1);0`) : 0);
await E(`{monsters().forEach(m=>{m.ai=null;m.pos=[G.me.pos[0]+300,0,G.me.pos[2]+300]});S.swap=${left};S.tut=1;coach.on=0;const h=G.me;h.tool={id:9101,k:'axe'};h.back={id:9102,k:'shotgun',ammo:2};h.wt=null;h.lt=null;h.hip=[{id:9103,k:'knife'},{id:9104,k:'decoy'}];h.pk={med:1,tq:0,rv:0,sg:0,hf:3,fg:3};refreshHold(h);DEV='${touch ? 'touch' : how == 'pad' ? 'pad' : 'kb'}';IN.pitch=-.1;buildTouch()}0`);
const st = () => J(`[G.me.tool&&G.me.tool.k,G.me.back&&G.me.back.k,G.me.fh&&G.me.fh.k,G.me.wt&&G.me.wt.k,G.me.lt&&G.me.lt.k]`), is = async (want, m) => { const s = await st(); ok(s.join() == want, m, s.join()) };
const overlaps = () => J(`(()=>{const V=[...$('touch').querySelectorAll('.tb:not(.mkr),.bti')].filter(e=>getComputedStyle(e).display!='none').map(e=>[e.dataset.id||e.className+' '+(e.getAttribute('aria-label')||''),e.getBoundingClientRect()]),o=[];V.forEach(([n,a],i)=>{if(a.left<-1||a.top<-1||a.right>innerWidth+1||a.bottom>innerHeight+1)o.push(n+' off');for(let j=0;j<i;j++){const b=V[j][1];if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)o.push(n+' on '+V[j][0])}});return o})()`);
await tick(3); await is('axe,shotgun,,,', 'an axe in the hands, the shotgun on the back'); await g.shot(n + '1');
if (touch) {
  const c = await p.context().newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', {type, touchPoints: pts.map((q, i) => ({x: q[0], y: q[1], id: q[2] ?? i}))});
  const mid = s => J(`(()=>{const r=${s}.getBoundingClientRect();return[(r.left+r.right)/2,(r.top+r.bottom)/2]})()`), tile = k => mid(`BLT.el.children[BLT.L.indexOf('${k}')]`);
  const tap = async q => { await T('touchStart', [q]); await wait(40); await T('touchEnd', []) };
  ok(!(await overlaps()).length, 'no button on another', await overlaps());
  await tap(await mid('TB.sback')); await tick(22); await is('shotgun,axe,,,', 'Back, tapped: they change places'); await g.shot(n + '2');
  await tap(await mid('TB.flare')); await tick(16); await is('shotgun,axe,flaregun,,', 'Belt, tapped: the flare gun'); await g.shot(n + '3');
  await tap(await mid('TB.flare')); await tick(16); await is('shotgun,axe,,,', 'tapped again: it is away and the shotgun is back');
  const B = await mid('TB.flare'), K = [left ? w * .85 : w * .15, h * .75];
  /* walking with one thumb all the while */
  await T('touchStart', [[...K, 0]]); await T('touchMove', [[K[0], K[1] - 50, 0]]); await tick(3); const P0 = await J('G.me.pos');
  await T('touchStart', [[K[0], K[1] - 50, 0], [...B, 1]]); await wait(300); await tick(2);
  ok(await E('BLT.open&&BLT.el.children.length') == 4, 'held: four things are shown', await J('[BLT.open,BLT.L]')); ok(!(await overlaps()).length, 'on nothing else', await overlaps()); await g.shot(n + '4');
  ok(await E('BLT.L[BLT.sel]') == 'flaregun', 'lit: what a press would bring');
  const t = await tile('knife'); await T('touchMove', [[K[0], K[1] - 50, 0], [...t, 1]]); await tick(2); ok(await E('BLT.L[BLT.sel]') == 'knife', 'slid onto the knife'); await g.shot(n + '5');
  await tick(16); const P1 = await J('G.me.pos'); ok(Math.hypot(P1[0] - P0[0], P1[2] - P0[2]) > .6, 'walking all the while', [P0, P1]);
  await T('touchEnd', []); await tick(16); await is('knife,axe,,shotgun,', 'let go: the knife is out'); ok(!await E('!!BLT.el'), 'and the row is gone at once');
  await T('touchStart', [[...B, 1]]); await wait(300); await tick(2); const t2 = await tile('decoy'); await T('touchStart', [[...B, 1], [...t2, 2]]); await tick(1); await T('touchEnd', []); await tick(18); await is('decoy,axe,,shotgun,', 'held, and another one tapped with a second finger');
  await T('touchStart', [[...B, 1]]); await wait(300); await tick(2); await T('touchMove', [[w / 2, 20, 1]]); await T('touchEnd', []); await tick(16); await is('decoy,axe,,shotgun,', 'slid away and let go: nothing happens');
  await g.shot(n + '6');
} else if (how == 'keys') {
  const key = async k => { await p.keyboard.press(k); };
  await key('y'); await tick(22); await is('shotgun,axe,,,', 'Y: they change places'); await key('r'); await tick(16); await is('shotgun,axe,flaregun,,', 'R: the flare gun'); await key('r'); await tick(16); await is('shotgun,axe,,,', 'R: away');
  await key('2'); await tick(16); await is('knife,axe,,shotgun,', '2: the knife');
  await p.keyboard.down('w'); await tick(3); await p.keyboard.down('r'); await wait(300); await tick(2); ok(await E('BLT.open') == 1, 'R held'); await g.shot(n + '2');
  await p.mouse.wheel(0, 100); await wait(120); await tick(1); await p.mouse.wheel(0, 100); await wait(120); await tick(1); await g.shot(n + '3'); const s = await E('BLT.L[BLT.sel]'); await p.keyboard.up('r'); await p.keyboard.up('w'); await tick(18); const q = await st(); ok([q[0], q[2]].includes(s), 'the wheel, and let go: ' + s, q);
} else {
  const pad = (b, ax = [0, 0, 0, 0]) => E(`navigator.getGamepads=()=>[{index:0,id:'made up',connected:true,mapping:'standard',axes:${JSON.stringify(ax)},buttons:[...Array(17)].map((q,i)=>({pressed:${JSON.stringify(b)}.includes(i),value:${JSON.stringify(b)}.includes(i)?1:0}))}];0`);
  const press = async (b, k) => { await pad([b]); await tick(2); await pad([]); await tick(k) };
  await press(14, 22); await is('shotgun,axe,,,', 'left on the cross: they change places'); await press(15, 16); await is('shotgun,axe,flaregun,,', 'right: the flare gun'); await press(15, 16); await is('shotgun,axe,,,', 'right again: away');
  const y0 = await E('IN.yaw'); await pad([15], [0, -1, 0, 0]); await tick(2); await wait(300); await tick(2); ok(await E('BLT.open') == 1, 'right held'); await pad([15], [0, -1, 1, 0]); await tick(4); ok(await E('BLT.L[BLT.sel]') == 'flare', 'the right stick points at the last one'); await g.shot(n + '2');
  await pad([15], [0, -1, -.35, -.9]); await tick(2); const s = await E('BLT.L[BLT.sel]'); ok(await E('IN.yaw') == y0, 'and the view stands still'); await pad([]); await tick(18); const q = await st(); ok([q[0], q[2]].includes(s), 'let go: ' + s, q); await g.shot(n + '3');
}
await E(`{G.me.wound=[.4,0,0,0];paused=false;togglePause(true)}0`); await wait(200); await E(`$('pause').style.visibility='visible';0`); await g.shot(n + 'pause'); ok(await E(`$('pcar').textContent.length>0&&!$('pcar').hidden`), 'the pause screen says what is carried');
await g.close(); console.log(fails ? fails + ' failed' : 'play ok'); process.exit(fails || g.errs.length ? 1 : 0);
