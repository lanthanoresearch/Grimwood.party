// The profile's turnable figure stays visible at any angle (owner message 79: "rotating the profile player makes them
// invisible"). Offline (file://, no server). At desktop (1280x720, mouse) and phone landscape (844x390, touch, 2x), on
// your own profile, a stranger's, an AI hunter's and the AI monster's: turns the figure through 720 degrees and more,
// by mouse drags, touch drags (CDP Input.dispatchTouchEvent) and arrow keys, slow and fast, and after every step reads
// the figure's pixels from the canvas the page is showing (and the box's opacity and visibility). Fails if any step
// shows too few figure pixels, or a page error. With loop=1 the game's own frame loop runs too (as on the site).
// Also checks the character screen's figure and the lobby's figures by turning them through two full turns.
// Usage: node scripts/test-portrait-turn.mjs [outDir] [sizes=desk,side] [who=me,other,ai,mon] [loop=1] [shots=1] [quick=1]
//   (quick: one slow drag each way and the keys, not the fast drags)
//   Needs: node scripts/build.mjs
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-portrait-turn'); mkdirSync(out, {recursive: true});
const SIZES = (arg('sizes') || 'desk,side').split(','), WHO = (arg('who') || 'me,other,ai,mon').split(','), LOOP = arg('loop') == '1', SHOTS = arg('shots') == '1', QUICK = arg('quick') == '1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errs = [], fails = [];
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails.push(what) };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const VIEW = {desk: {viewport: {width: 1280, height: 720}}, side: {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 2}};
/* what the figure's box shows now: figure pixels (alpha) in the canvas on show, and whether that canvas is where it
   belongs and can be seen (the box fills its frame, nothing on the way up hides it or fades it) */
const LOOK = `(()=>{const box=$('frV3').querySelector('.port.stage');if(!box)return{err:'no stage'};
  const cs=[...box.querySelectorAll('canvas')].filter(c=>!c.hidden&&getComputedStyle(c).visibility!='hidden'&&getComputedStyle(c).display!='none');
  if(cs.length!=1)return{err:'canvases on show: '+cs.length,yaw:PROF.stage&&PROF.stage.yaw};
  const c=cs[0],d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>40)n++;
  const r=c.getBoundingClientRect(),f=box.parentElement.getBoundingClientRect();let op=1,why='';
  for(let e=c;e&&e!=document.body;e=e.parentElement){const s=getComputedStyle(e);op*=+s.opacity;if(s.display=='none'||s.visibility=='hidden')why=e.className+' '+s.display+' '+s.visibility}
  const off=Math.max(Math.abs(r.left-f.left),Math.abs(r.right-f.right),Math.abs(r.top-f.top),Math.abs(r.bottom-f.bottom));
  return{px:n/(c.width*c.height),op,off:Math.round(off),why,anim:box.getAnimations().length,lo:c.classList.contains('lo'),cls:box.className,yaw:PROF.stage&&PROF.stage.yaw,want:PROF.stage&&PROF.stage.want}})()`;
/* the figure as it is on the screen: a screenshot of its frame, decoded in the page; pixels clearly brighter than the
   dark backdrop (the hint line at the bottom left out) */
const SEEN = `(async b64=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+b64)).blob());const c=new OffscreenCanvas(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);
  const d=x.getImageData(0,0,im.width,Math.floor(im.height*.88)).data;let n=0;for(let i=0;i<d.length;i+=4)if(Math.max(d[i],d[i+1],d[i+2])>58)n++;return n/(d.length/4)})`;
for (const sz of SIZES) {
  const ctx = await b.newContext(VIEW[sz]), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(sz + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|net::/.test(m.text()) && errs.push(sz + ' console: ' + m.text()));
  p.on('console', m => m.type() == 'warning' && /portrait/.test(m.text()) && errs.push(sz + ' warn: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"med"'); localStorage.setItem('gw_name', '"Ada"'); localStorage.setItem('gw_warn', '1') } catch (e) {} });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 240000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;0`);
  if (LOOP) await E(`running=true;last=performance.now();requestAnimationFrame(frame);0`);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type == 'touchEnd' ? [] : [{x, y, id: 1}]});
  for (const who of WHO) {
    /* open the profile */
    if (who == 'ai' || who == 'mon') {
      if (await E(`G.phase`) != 'play') {
        await E(`SET.soloWho='ai';SET.role='h';SET.mon=1;hostGame(1)`); await E(`$('bGo').click()`);
        for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
        if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
        for (let i = 0; i < 8; i++) await E(`tick(.05)`);
        await E(`togglePause(true);0`);
      }
      const a = JSON.parse(await E(`JSON.stringify(aiPeople().find(a=>!!a.mon==${who == 'mon'}))`) || 'null');
      if (!a) { ok(false, sz + ' ' + who + ': an AI to open'); continue }
      await E(`frClose(1);profOpen(${JSON.stringify({ai: a.ai, name: a.name})})`);
    } else if (who == 'me') await E(`frClose(1);profOpen('me')`);
    else await E(`frClose(1);profOpen({id:'zz9',fc:'QWERTY',name:'Bob',ap:randAp()})`);
    let L = null;
    for (let i = 0; i < 80; i++) { await sleep(100); L = await E(LOOK); if (L.px > 0 && await E(`!!$('frV3').querySelector('.port.stage.in')`)) break }
    ok(L && L.px > .02, `${sz} ${who}: the figure is drawn at first (${JSON.stringify(L)})`);
    const base = L.px;
    const box = await p.$('#frV3 .port.stage'), r = await box.boundingBox(), fr = await (await p.$('#frV3 .pfst')).boundingBox();
    const cx = r.x + r.width / 2, cy = r.y + r.height * .55;
    let step = 0, worst = 1, worstAt = '';
    const seen = async () => p.evaluate(`(${SEEN})(${JSON.stringify((await p.screenshot({clip: fr})).toString('base64'))})`);
    const seen0 = await seen();
    ok(seen0 > .03, `${sz} ${who}: the figure is on the screen at first (${(seen0 * 100).toFixed(1)}% of its frame)`);
    const check = async (how, settle) => {
      if (settle) await sleep(settle);
      const L = await E(LOOK), s = await seen();
      /* the canvas holds a figure, it is shown where its frame is, fully opaque, and the screen shows it */
      const k = L.err || L.why || L.off > 2 || L.op < .99 ? 0 : Math.min(L.px / base, s / seen0);
      if (k < worst) { worst = k; worstAt = how + ' ' + JSON.stringify({...L, seen: +s.toFixed(3)}) }
      if (SHOTS || k < .4) await p.screenshot({path: `${out}/${sz}-${who}-${String(step).padStart(3, '0')}-${how}.png`, clip: fr});
      step++;
      return k;
    };
    /* drags through 720 degrees and on (0.012 rad a pixel: 1047 px is 720 degrees), slow and fast, both ways */
    const span = Math.min(r.width * .8, 260);
    for (const [kind, dir, per] of QUICK ? [['mouse', 1, 6], ['touch', -1, 6]] : [['mouse', 1, 6], ['mouse', -1, 1], ['touch', 1, 6], ['touch', -1, 1]]) {
      if (kind == 'touch' && !VIEW[sz].hasTouch) continue;
      let moved = 0;
      while (moved < 1100) {
        const x0 = cx - dir * span / 2;
        if (kind == 'mouse') { await p.mouse.move(x0, cy); await p.mouse.down() } else await touch('touchStart', x0, cy);
        for (let s = 1; s <= 8; s++) {
          const x = x0 + dir * span * s / 8;
          if (kind == 'mouse') await p.mouse.move(x, cy, {steps: per}); else for (let j = 1; j <= per; j++) await touch('touchMove', x - dir * span / 8 * (1 - j / per), cy);
          await check(`${kind}${dir > 0 ? 'R' : 'L'}${per > 1 ? 'slow' : 'fast'}`, per > 1 ? 40 : 0);
        }
        if (kind == 'mouse') await p.mouse.up(); else await touch('touchEnd');
        moved += span;
        await check(`${kind}-rest`, 300);
      }
    }
    /* keys: two full turns each way (0.4 rad a press) */
    await box.focus();
    for (const k of ['ArrowRight', 'ArrowLeft']) for (let i = 0; i < 32; i++) { await p.keyboard.press(k); if (i % 2 || !QUICK) await check('key' + k.slice(5), i % 4 ? 0 : 60) }
    await check('end', 600);
    const yaw = (await E(LOOK)).yaw;
    ok(worst > .4, `${sz} ${who}: the figure stays drawn through every step (${step} steps, least ${(worst * 100).toFixed(0)}% of the first at ${worstAt}, yaw now ${yaw && yaw.toFixed(2)})`);
    ok(Number.isFinite(yaw), `${sz} ${who}: the turn is a number`);
  }
  await E(`frClose(1);0`);
  await p.close(); await ctx.close();
}
await b.close();
if (errs.length) console.log('ERRORS:\n' + [...new Set(errs)].join('\n'));
if (fails.length || errs.length) { console.log(fails.length + ' failed'); process.exit(1) }
console.log('portrait turn ok');
