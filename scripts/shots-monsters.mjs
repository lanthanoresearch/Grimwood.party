// The monster stream's screens (docs/work/monsters.md): the monster's map (people as areas, a roar narrowing the
// circles, arrows at the edge for far-off people), the Pale One in play (its listening head, its sound sight with
// people walking and a shot), and the end of the night with the map of the night.
// Usage: node scripts/shots-monsters.mjs [out=.shots-monsters] [only=map,pale,night] [q=low]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'map,pale,night').split(',');
const out = arg('out', '.shots-monsters'), q = arg('q', 'low');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
const ok = (c, what) => { console.log((c ? '  ok   ' : '  FAIL ') + what); if (!c) bad++ };

/* 1. the Beast's map: circles, a roar, arrows */
if (only.includes('map')) {
  const g = await boot({out, role: 'm', w: 640, h: 360, day: false, quality: q, pre: "SET.max=5;SET.mon=1;SET.mk=['b','b'];SET.fill=true"});
  /* people: two near (one still, one running), three far off in different directions */
  await g.E(`(()=>{const m=G.me;IN.yaw=0;for(const h of hunters()){h.ai=null;setState(h,'ok')}const H=hunters();const P=[[20,30,0],[-40,10,5],[230,60,0],[-160,-200,1]];
    H.forEach((h,i)=>{const p=P[i%P.length];h.pos=[m.pos[0]+p[0],0,m.pos[2]+p[1]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[p[2],0,0];h.mz=null;h.fv=null});return H.length})()`);
  for (let i = 0; i < 40; i++) await g.E(`(()=>{G.t+=.25;for(const h of hunters()){fuzz(h)}drawMap(G.me);return 0})()`);
  await canvasPng(g, 'mapC', 'map-1-normal');
  const r0 = await g.E(`hunters()[0].fv*mapShrink(G.me)`);
  await g.E(`emit('snd',{n:'roar',p:[...G.me.pos],id:G.me.id});0`);
  for (let i = 0; i < 12; i++) await g.E(`(()=>{G.t+=.25;for(const h of hunters())fuzz(h);drawMap(G.me);return 0})()`);
  await canvasPng(g, 'mapC', 'map-2-roar');
  ok(await g.E(`mapShrink(G.me)`) < .7, 'after a roar the circles are narrower (' + (await g.E(`mapShrink(G.me)`)).toFixed(2) + ' of ' + r0.toFixed(1) + ' m)');
  await g.E(`(()=>{G.t+=12;for(const h of hunters())fuzz(h);drawMap(G.me);return 0})()`);
  ok(await g.E(`mapShrink(G.me)`) == 1, 'the circles ease back after the roar');
  await canvasPng(g, 'mapC', 'map-3-after');
  await g.close();
}

/* 2. the Pale One in play: the body moving in the night, its head listening; its own sight with people walking */
if (only.includes('pale')) {
  const g = await boot({out, role: 'h', w: 640, h: 360, day: false, quality: q, pre: "SET.max=3;SET.mon=1;SET.mk=['p','b'];SET.who='ai'"});
  /* watch it from a hunter's eyes, lit by a torch close by */
  await g.E(`(()=>{const m=monsters()[0],h=G.me;m.ai=null;for(const o of hunters())o.ai=null;m.pos=madd(h.pos,[0,0,1],7);m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.yaw=m.look=PI;return 0})()`);
  await g.E(`AU.ctx&&AU.ctx.suspend();0`);
  for (let f = 0; f < 4; f++) {
    await g.logic(12, 1 / 30);
    await g.E(`(()=>{const m=monsters()[0];CAMV.force=[madd(add(m.pos,[0,1.7,0]),[Math.sin(.5),-.05,Math.cos(.5)],4.2),norm([-Math.sin(.5),-.12,-Math.cos(.5)]),.42];return 0})()`);
    await glShot(g, 'pale-listen-' + f);
  }
  /* a shot behind it: the head snaps to the sound */
  const y0 = await g.E(`monsters()[0].rig.pty||0`);
  await g.E(`(()=>{const m=monsters()[0];emit('shot',{p:add(m.pos,[6,1.4,-1]),d:[0,0,1],sg:0,id:G.me.id});return 0})()`);
  await g.logic(6, 1 / 30);
  const y1 = await g.E(`monsters()[0].rig.pty||0`);
  ok(abs(y1) > .4 || abs(y1 - y0) > .3, `its head turns to a sound (yaw ${y0.toFixed(2)} -> ${y1.toFixed(2)})`);
  await glShot(g, 'pale-snap');
  await g.close();
}

/* 3. the end of the night: results, then the map of the night */
if (only.includes('night')) {
  /* the night itself is played in Node (no browser: light on a crowded machine), with two people dying on the way;
     the page then only shows its results from the menu, the way a past night is shown */
  const {nodeNight} = await import('./lib-node-sim.mjs');
  const N = nodeNight({role: 'h', pre: `SET.max=4;SET.mon=2;SET.who='ai';SET.mk=['p','b'];SET.fill=true`, seed: 6});
  const kill = () => N.E(`(()=>{const H=hunters().filter(h=>h!==G.me&&alive(h));if(H[0]){H[0].life=0;killH(H[0],'claw')}return 0})()`);
  N.run(60); kill(); N.run(60); kill(); N.run(40);
  const R = N.E(`JSON.stringify(result('dawn'))`);
  console.log('  night of', N.E('Math.round(G.t)'), 's, result', R.length, 'bytes');
  /* a desktop window, then a phone held sideways (touch), the owner's two ways of playing */
  for (const [w, h, touch, tag] of [[1280, 720, 0, 'desk'], [844, 390, 1, 'phone']]) {
    const g = await bootMenu(out, w, h, touch);
    await g.E(`resScene(${R},false);0`);
    /* the 3D scene behind is not drawn here (memory on the shared test machine): the screens themselves are what is checked */
    await g.E(`canvas.style.visibility='hidden';document.body.style.background='#0b0d0c';for(const a of document.getAnimations())a.finish();0`);
    ok(await g.p.isVisible('#nmT'), tag + ': the results show the map of the night');
    for (let i = 0; i < 240 && !(await g.E(`!!NMAP.land`)); i++) await sleep(250);
    ok(await g.E(`!!NMAP.land`), tag + ': the land is drawn');
    /* nothing on the results sits on top of anything else */
    const lap = await g.E(`(()=>{const r=e=>e.getBoundingClientRect(),T=r($('tbl')),A=[...document.querySelectorAll('#end .rht>*,#bNMap,#tbl>.rw,#end .row>button')].filter(e=>e.offsetParent).map(e=>{let q=r(e);/* a row scrolled out of the table is clipped by it */if(e.classList.contains('rw'))q={left:q.left,right:q.right,top:max(q.top,T.top),bottom:min(q.bottom,T.bottom)};return[e.id||e.className,q]}).filter(([,q])=>q.bottom>q.top);const L=[];
      for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const[a,p]=A[i],[b,q]=A[j];if(p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1){if(/rw/.test(a)&&/rw/.test(b))continue;L.push(a+' / '+b)}}return L.join('; ')})()`);
    ok(!lap, tag + ': nothing overlaps on the results' + (lap ? ' (' + lap + ')' : ''));
    await g.E(`for(const a of document.getAnimations())a.finish();0`);
    await g.shot(`night-${tag}-1-results`);
    await g.E(`$('bNMap').click();0`);
    await g.E(`for(const a of document.getAnimations())a.finish();0`);
    const ov = await g.E(`(()=>{const a=$('nmC').getBoundingClientRect(),b=document.querySelector('.nms').getBoundingClientRect();return a.right>b.left+1&&a.bottom>b.top+1&&b.bottom>a.top+1?Math.round(a.right-b.left):0})()`);
    ok(!ov, tag + ': the key does not cover the map' + (ov ? ' (' + ov + ' px)' : ''));
    await g.shot(`night-${tag}-2-map`);
    await g.E(`$('nmL').querySelectorAll('.nmk')[1].click();0`);
    await g.shot(`night-${tag}-3-picked`);
    await canvasPng(g, 'nmC', `night-${tag}-4-map-canvas`);
    await g.E(`nmClose();0`);
    ok(await g.E(`$('nmap').hidden`), tag + ': Back closes the map');
    await g.close();
  }
}
console.log(bad ? 'FAILED ' + bad : 'monsters shots ok');
process.exit(bad ? 1 : 0);
function abs(x) { return Math.abs(x) }
/* the page at the menu only (no night started) */
async function bootMenu(out, w, h, touch) {
  const {createRequire} = await import('node:module'), {resolve} = await import('node:path'), {mkdirSync} = await import('node:fs');
  const {chromium} = createRequire(import.meta.url)('playwright');
  out = resolve(out); mkdirSync(out, {recursive: true});
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
  const p = await b.newPage({viewport: {width: w, height: h}, hasTouch: !!touch, isMobile: !!touch}), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 300000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  return {p, E, out, shot: async n => { await p.screenshot({path: `${out}/${n}.png`, timeout: 400000}); console.log('shot', n) },
    close: async () => { await b.close(); if (errs.length) { console.log('page errors:', errs.slice(0, 5)); bad++ } }};
}
/* one frame drawn and read straight from the WebGL canvas (no page screenshot: on a loaded machine the compositor
   path stalls); the HUD is not in it */
async function glShot(g, name) {
  const {writeFileSync} = await import('node:fs');
  const d = await g.E(`(()=>{tick(1/30);return canvas.toDataURL('image/png')})()`);
  writeFileSync(`${g.out}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', name);
}
/* a 2D canvas of the page as a PNG, without a screenshot */
async function canvasPng(g, id, name) {
  const {writeFileSync} = await import('node:fs');
  const d = await g.E(`(()=>{const c=typeof ${id}!='undefined'&&${id}.canvas?${id}.canvas:$('${id}');return c.toDataURL('image/png')})()`);
  writeFileSync(`${g.out}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log('saved', name);
}
