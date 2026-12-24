// The end of the night must never go dead (owner messages 214 and 216: "the whole page seems unresponsive", nothing
// could be scrolled, picked, left or started again). On a phone's page, with the real frame loop running:
//   1. a night with places in it that are none (NaN, Infinity, a million metres away, null): the results still open, all
//      marks are on the screen, the list scrolls and Main menu works.
//   2. a finger on the page: nothing is built behind the map meanwhile (it used to be busy without a pause for as long as
//      the woods took), and a list and a map can be moved by touch.
//   3. four frames a second: the flight to somebody still takes about its second and a half.
//   4. the view of somebody throws every frame, the map's opening throws, a line of the list throws: the screen is there,
//      and Play again and Main menu work.
// Usage: node scripts/test-end-freeze.mjs [size=390x844] [only=1,2,3,4]
import {boot} from './lib-gp.mjs';
import {END_SCENE} from './lib-end-night.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const [w, h] = arg('size', '390x844').split('x').map(Number), ONLY = arg('only', '1,2,3,4').split(','), wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t) };
const g = await boot({out: '.shots-gp/end', role: 'h', w, h, day: false, seed: 4, touch: 1, pre: 'window.__KITLAZY=1;SET.max=7;SET.mon=1'}), {p} = g;
/* the page not answering is the failure this test is for. (The end of a night is seconds of work in one go: on a machine
   shared by many tests it took up to 78 s, so the limit is far above that) */
const E = async (s, ms = 400000) => { let t; const r = await Promise.race([g.E(s), new Promise(r => { t = setTimeout(() => r('DEAD'), ms) })]); clearTimeout(t); if (r === 'DEAD') { console.log('FAIL the page is dead: no answer for ' + ms / 1000 + ' s to ' + s.slice(0, 80)); process.exit(1) } return r };
const cdp = await p.context().newCDPSession(p), T = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts.map(([x, y], id) => ({x, y, id}))});
const until = async (s, n = 60) => { for (let i = 0; i < n; i++) { if (await E(s)) return true; await wait(100) } return false };
const mid = async s => JSON.parse(await E(`(()=>{const r=document.querySelector('${s}').getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2])})()`));
const tap = async s => { const q = await mid(s); await T('touchStart', q); await T('touchEnd') };
await E(END_SCENE); await E(`TOUCH=true;DEV='touch';document.body.classList.add('touch');window.__draw=renderScene;renderScene=()=>{};0`);
await E(`running=true;last=performance.now();requestAnimationFrame(frame);0`);
/* a night to its results. spoil: what goes wrong with it before */
const night = async (spoil = '0') => {
  if (await E(`G.phase`) != 'play') { await E(`LB.host=LB.solo=true;LB.in=1;{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.ct=CUTL}0`); await until(`G.phase=='play'`) }
  await E(`G.howNext=0;__end.make({})`); await E(`${spoil};0`); await E(`G.t=G.len*.99;__end.over('dawn')`); await E(`RISE.t=RISEL-.3;0`); return until(`G.phase=='res'&&!$('end').hidden`, 150);
};
const menu = async t => { await tap('#bMenu'); ok(await until(`G.phase=='menu'&&$('end').hidden`, 30), t) };
const swipe = async () => { const r = JSON.parse(await E(`JSON.stringify($('tbl').getBoundingClientRect())`)), x = r.x + r.width / 2, y = r.y + r.height * .8, s0 = await E(`$('tbl').scrollTop`); await T('touchStart', [x, y]); for (let k = 1; k < 9; k++) { await T('touchMove', [x, y - k * r.height * .06]); await wait(16) } await T('touchEnd'); return until(`$('tbl').scrollTop>${s0 + 20}`, 10) };

if (ONLY.includes('1')) for (const [name, v] of [['NaN', 'NaN'], ['Infinity', 'Infinity'], ['a million metres away', '1e6']]) {
  ok(await night(`{const H=hunters(),far=${v};H[0].trail=[[far,far],[1,2],[far,3]];H[1].p0=[far,0];H[2].dp=[far,-far];H[3].pos=[far,5,far];H[3].end&&(H[3].end.p=[far,5,far]);monsters()[0].trail.push([far,far])}`), `places that are ${name}: the results come`);
  await wait(400);
  ok(await E(`EN.L.every(q=>!q.mk||(r=>r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight)(q.mk.getBoundingClientRect()))`), 'every mark is on the screen');
  ok(await E(`EN.V.w<9000&&EN.V.k>.02`), 'the map is of the world and no larger'); ok(await swipe(), 'the list scrolls'); await wait(500); await menu('Main menu leaves');
}
if (ONLY.includes('2')) {
  await night(); await E(`window.__work=0;for(const n of ['terrainMesh','treeAt','kitPump','nmCrown','tile'])eval(n+'=(f=>(...a)=>{__work++;return f(...a)})('+n+')');0`);
  const q = await mid('#tbl'); await T('touchStart', q); await wait(150); await E('__work=0;0'); for (let i = 0; i < 25; i++) { await T('touchMove', [q[0], q[1] - (i % 6) * 9]); await wait(40) }
  const n = await E('__work'); await T('touchEnd'); ok(n === 0, `nothing is built while a finger is on the page (${n} pieces)`);
  ok(await until(`__work>0`, 80), 'and it goes on when the finger is gone'); await wait(400); await menu('Main menu leaves');
}
if (ONLY.includes('3')) {
  await night(); await wait(600); await E(`renderScene=()=>{const t=performance.now();while(performance.now()-t<250);};endPick(1);window.__f0=performance.now();0`);
  await until(`EN.mode=='look'`, 200); const ms = await E(`Math.round(performance.now()-__f0)`); ok(ms < 4000, `at four frames a second the flight takes ${ms} ms`); await E(`renderScene=()=>{};0`);
}
if (ONLY.includes('4')) {
  await night(); await wait(300); g.errs.length = 0;
  await E(`window.__o=orbStep;orbStep=()=>{throw Error('BOOM-view')};endPick(1);0`); ok(await until(`EN.mode=='map'&&!$('end').classList.contains('look')`), 'the view of somebody throws: the map again'); ok(await swipe(), 'and its list scrolls');
  await E(`orbStep=__o;0`); await wait(500); await tap('#bAgain'); ok(await until(`G.phase=='cut'`, 250), 'Play again plays again ' + await E(`G.phase+' '+$('bAgain').hidden+' '+LB.host+LB.solo+LB.code`));
  await E(`G.ct=CUTL;0`); await until(`G.phase=='play'`); await E(`window.__o=[resStats,endOpen];resStats=()=>{throw Error('BOOM-line')};endOpen=()=>{throw Error('BOOM-open')};0`);
  ok(await night(), 'the list and the map throw: the results still come'); await wait(300); await menu('and Main menu leaves'); await E(`[resStats,endOpen]=__o;0`);
  /* and out, when even that part throws */
  await night(); await wait(300); await E(`window.__o=endShut;endShut=()=>{throw Error('BOOM-shut')};0`); await menu('Main menu leaves when closing the map throws'); await E(`endShut=__o;0`);
  const odd = [...new Set(g.errs)].filter(e => !/BOOM/.test(e)); ok(!odd.length, 'nothing else threw ' + odd.join(' / ').slice(0, 300)); g.errs.length = 0;
}
await g.close(); console.log(bad ? bad + ' failed' : 'the end of the night never goes dead: ok'); process.exit(bad || process.exitCode ? 1 : 0);
