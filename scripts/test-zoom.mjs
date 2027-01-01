// How far the camera is behind you in third person, as the player set it (owner message 399): a slider for people and one for
// monsters in the settings; it works while it moves, aiming stays as it is, and it is not for your own eyes.
// Usage: node scripts/test-zoom.mjs [outDir]   (needs node scripts/build.mjs)
import {mkdirSync} from 'node:fs'; import {join} from 'node:path'; import {navBoot, PAD} from './lib-nav.mjs';
const out = process.argv[2]; if (out) mkdirSync(out, {recursive: true}); let fails = 0; const ok = (c, w, m) => { console.log((c ? '  ok   ' : '  FAIL ') + w + (c || m === undefined ? '' : ' :: ' + JSON.stringify(m))); if (!c) fails++ };
const g = await navBoot({}), p = g.p, E = s => p.evaluate(s => window.__E(s), s), J = s => E(`JSON.stringify(${s})`).then(JSON.parse);
await E(`hostGame(1);SET.mode='classic';SET.mon=1;SET.mk='b';SET.opt.map=0;const r=castNight();G.pids=r.pids;r.setup.seed='zoom';startMatch(r.setup);G.ct=CUTL;T0+=.05;logic(.05);0`);
/* somebody in the open, the camera settled; how far it is from them */
const far = (who, z, o = '') => J(`(()=>{const e=${who};G.me=e;S.fp=false;S.zoomp=S.zoomm=1;Object.assign(S,${JSON.stringify(z)});e.state='ok';e.aim=0;e.vel=[0,0,0];${o};IN.pitch=-.1;let d=0;for(let i=0;i<90;i++){camFor(e,.05);d=CAMV.dst}return +d.toFixed(3)})()`);
/* (a spot with nothing behind it in any of the cases: the longest it can be is what it gets) */
await E(`{const e=hunters()[0],m=monsters()[0];let n=0;for(const x of [e,m]){for(let i=0;i<600;i++){const a=i*2.4,r=8+i*.25,q=[sin(a)*r,0,cos(a)*r];q[1]=terrainH(q[0],q[2]);if(structAt(q[0],q[2])||waterAt(q[0],q[2])!=null)continue;let free=1;for(const u of[-1,0,1]){const A=add(q,[0,2.5,0]),b=add(A,[sin(IN.yaw+u*.25)*-11,1,cos(IN.yaw+u*.25)*-11]);if(sweep(A,b,.5)<1)free=0}if(free){x.pos=q;x.ground=true;break}}}}0`);
for (const [who, k, n] of [[`hunters()[0]`, 'zoomp', 'a person'], [`monsters()[0]`, 'zoomm', 'a monster']]) {
  const a = await far(who, {}), b = await far(who, {[k]: 1.5}), c = await far(who, {[k]: .7}), o = await far(who, {[k == 'zoomp' ? 'zoomm' : 'zoomp']: 1.5});
  ok(Math.abs(b / a - 1.5) < .04 && Math.abs(c / a - .7) < .04, n + ': half as far again, and two thirds of it', {a, b, c}); ok(Math.abs(o - a) < .02, '  the other slider is not for them', {a, o});
  ok(Math.abs(await far(who, {[k]: 9}) - b) < .02 && Math.abs(await far(who, {[k]: 'x'}) - a) < .02, '  nonsense that was saved does no harm');
}
{ const a = await far(`hunters()[0]`, {}, 'e.aim=1'), b = await far(`hunters()[0]`, {zoomp: 1.5}, 'e.aim=1'); ok(Math.abs(a - b) < .03, 'aiming is as close as ever', {a, b}) }
ok(await J(`(()=>{const e=hunters()[0];G.me=e;e.aim=0;S.zoomp=1.5;S.fp=true;for(let i=0;i<9;i++)camFor(e,.05);S.fp=false;return CAMV.dst})()`) == 0, 'through your own eyes: nothing changes');
/* the settings */
await E(`G.phase='menu';S.zoomp=S.zoomm=1;S.fp=false;toMenu();openSet('game');0`); const rows = () => J(`[...$('pane').querySelectorAll('input[type=range]')].map(i=>i.getAttribute('aria-label')+' '+i.closest('.sr').querySelector('b').textContent)`);
ok((await rows()).join() == 'Camera distance 100%,Camera distance as a monster 100%', 'both are with the view', await rows());
await p.locator('input[aria-label="Camera distance"]').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); ok(await E(`zoomOf('zoomp')`) === 1.1 && (await rows())[0].endsWith('110%'), 'the arrow keys move it', await rows());
await p.locator('input[aria-label="Camera distance as a monster"]').focus(); await E(`setDev('pad');0`); await g.pad(PAD.Left); ok(await E(`zoomOf('zoomm')`) < 1, 'and a controller', await E(`S.zoomm`)); await E(`setDev('kb');0`);
ok(await E(`JSON.parse(localStorage.getItem('gw_set')).zoomp`) === 1.1 && await E(`!SET_ACC.includes('zoomp')`), 'kept on this device');
await E(`S.fp=true;drawSet();0`); ok(!(await rows()).length, 'not there while you see through your own eyes'); await E(`S.fp=false;drawSet();0`);
for (const t of [1, 2]) for (const [w, h] of [[1280, 720], [390, 844], [844, 390], [320, 568], [568, 320]]) {
  await p.setViewportSize({width: w, height: h}); await E(`S.txt=${t};accApply();drawSet();document.querySelector('[aria-label="Camera distance as a monster"]').closest('.sr').scrollIntoView({block:'center'});0`); await p.waitForTimeout(80); if (out) await p.screenshot({path: join(out, `zoom-${w}-${t}.png`)});
  const bad = await J(`(()=>{const o=[],P=$('pane').getBoundingClientRect();for(const r of[...$('pane').querySelectorAll('.sr')].filter(r=>/Camera distance/.test(r.textContent)))for(const e of[r,...r.querySelectorAll('.srl,input,b')]){const q=e.getBoundingClientRect();if(q.left<P.left-.5||q.right>P.right+.5||e.scrollWidth>e.clientWidth+1&&e.tagName!='INPUT')o.push(e.className||e.tagName)}return o})()`); ok(!bad.length, `it fits at ${w} by ${h}${t > 1 ? ', large text' : ''}`, bad);
}
ok(!g.errs.length, 'no page errors', g.errs.slice(0, 3)); await g.b.close(); console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
