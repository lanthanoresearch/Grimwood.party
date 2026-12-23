// Pictures of every kind of bridge, whole and broken, of logs and of what happens on them (docs/work/crossings.md).
// Usage: node scripts/shots-crossings.mjs [outDir] [only=name,name] [t=.04]     env W,H,Q as in shots-world
// Each view builds the kind asked for in place of a bridge of the wood that is there, so all are seen on real banks.
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url), {chromium} = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').split('=')[1];
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-crossings'); mkdirSync(out, {recursive: true});
const only = (arg('only') || '').split(',').filter(Boolean), dusk = +(arg('t') || .04), errs = [];
/* [name, kind, how broken, camera (u, h, w), look at (u, h, w), night?, js] : u across, w along, h above the deck's ends */
const side = [[9, 1.6, -7], [0, .2, 0]], along = [[.1, 1.55, 'e-1.6'], [0, .5, 4]], low = [[5.5, -.4, -3], [0, 0, 1]];
const V = [
  ['plank', 'plank', 0, ...side], ['plank-on', 'plank', 0, ...along], ['plank-low', 'plank', 0, ...low],
  ['plank-night', 'plank', 0, [2.2, 1.9, 'e-3'], [0, .4, 1], 1],
  ['rope', 'rope', 0, ...side], ['rope-on', 'rope', 0, ...along], ['rope-night', 'rope', 0, [2.2, 1.9, 'e-3'], [0, .4, 1], 1],
  ['log', 'log', 0, ...side], ['log-on', 'log', 0, ...along],
  ['stone', 'stone', 0, ...side], ['stone-on', 'stone', 0, ...along], ['stone-low', 'stone', 0, ...low],
  ['road', 'road', 0, [13, 2.6, -11], [0, 0, 0]], ['road-on', 'road', 0, ...along], ['road-low', 'road', 0, [8, -.2, -4], [0, 0, 1]],
  ['gaps', 'plank', 'gaps', ...side], ['gaps-on', 'plank', 'gaps', ...along], ['gaps-night', 'plank', 'gaps', [.1, 1.6, 'e-.5'], [0, .1, 3], 1],
  ['lean', 'plank', 'lean', ...side], ['lean-on', 'plank', 'lean', ...along], ['washed', 'plank', 'washed', ...side], ['washed-on', 'plank', 'washed', ...along],
  ['norail', 'plank', 'norail', ...side], ['posts', 'plank', 'posts', ...side], ['posts-on', 'plank', 'posts', ...along],
  ['rope-gaps', 'rope', 'gaps', ...side], ['rope-washed', 'rope', 'washed', ...side], ['rope-posts', 'rope', 'posts', ...side], ['stone-norail', 'stone', 'norail', ...side], ['stone-washed', 'stone', 'washed', ...side],
  /* on nature's own (22c): [name, 'nat', what, camera, look, night?, js]; js runs with N the thing (or its log), e me */
  ['nlog', 'nat', 'log', [4.6, 1.5, -4], [0, .6, 0]], ['nlog-wobble', 'nat', 'log', [1.2, 1.3, -3.4], [0, .8, 0], 0, 'wob(.8)'], ['nlog-sit', 'nat', 'log', [2.6, 1, -1.6], [0, .4, 0], 0, 'e.strd=1;e.onl=1;'],
  ['nlog-night', 'nat', 'log', [2, 1.5, -3.6], [0, .5, 0], 1, 'wob(.6)'], ['njam', 'nat', 'jam', [6, 2.2, -5], [0, 0, 0]], ['ndam', 'nat', 'dam', [5, 1.8, -5], [0, 0, 0]], ['nramp', 'nat', 'ramp', [-4.5, 1.8, -4], [0, .4, 0]],
  ['nsnag', 'nat', 'snag', [11, 3, -9], [0, 2, -3]], ['nrope', 'nat', 'rope', [4, 1.6, -6], [0, 0, 0]],
  ['leg', 'plank', 'gaps', [1.9, 1, -1.8], [0, .5, -.2], 0, 'e.lgt=2;e.lgi=1;'],
];
let b, p; const E = s => p.evaluate(s => window.__E(s), s);
const num = (q, S) => q.map(v => typeof v == 'string' ? `-S.hl+${v.slice(1)}` : v);
const todo = V.filter(([n]) => !only.length || only.some(o => n == o || o.endsWith('*') && n.startsWith(o.slice(0, -1))));
/* (a crowded machine kills a browser now and then: start another and go on with what is left) */
for (let go = 0; todo.length && go < 40; go++) try {
/* and wait for room: a night in a software-rendered browser takes about 2 GB */
for (let i = 0; i < 60 && +/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo', 'utf8'))[1] < (+process.env.FREE || 3500) * 1024; i++) await new Promise(r => setTimeout(r, 5e3));
b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
p = await b.newPage({viewport: {width: +(process.env.W || 960), height: +(process.env.H || 540)}});
p.on('pageerror', e => { errs.push(e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(q => { window.__T = 1; if (q) try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch (e) {} }, process.env.Q || '');
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 240000}); await p.evaluate(() => window.__ready);
if (process.env.Q) await E(`Q=QUAL['${process.env.Q}']`);
/* (nothing is built ahead of time and the far woods are left out: a crowded machine has no room for them) */
await E(`Q.R=${process.env.FAR || 140};0`);
console.log('loaded'); await E(`SET.role='h';SET.soloWho='ai';SET.seed='${arg('seed') || 'T1'}';SET.max=2;hostGame(1)`); await E(`$('bGo').click()`);
for (let i = 0; i < 30 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
console.log('playing'); await E(`window.__cam=[0,60,0];window.__dir=[1,0,0];camFor=(e,dt)=>{CAMV.hide=null;for(const q of G.ents)q.fpv=0;return[window.__cam,window.__dir]};S.fp=false;$('hud').hidden=true;
 window.__sp=(k,brk)=>{const W=S=>S.L!=null&&S.R?max(S.R.WL[S.ri],S.R.WR[S.ri]):99,fit=SPANS.filter(S=>!S.creek&&S.cr&&(k=='road')==(S.cr.k=='road')).sort((a,b)=>k=='rope'?W(b)-W(a):W(a)-W(b));let i=0,S0=window['__s_'+(k=='road')+(k=='rope')]||fit[0]||SPANS[0];
  let S=spanBest(k,S0.x,S0.z,S0.yaw,S0.L,W(S0)<90?W(S0):3.2,{cr:S0.cr,R:S0.R,ri:S0.ri},1);S.id=S0.id;if(brk)spanBreak(S,brk,rng(5));spGaps(S);S.f=0;S.y00=S.y.slice();S.b0=S.b.slice();S.r0=S.ra.map(q=>q.slice());SPANS[SPANS.indexOf(S0)]=S;for(const a of SGRID.values()){const j=a.indexOf(S0);if(j>=0)a[j]=S}window['__s_'+(k=='road')+(k=='rope')]=S;window.__S=S;bakeDirty(S.x,S.z);return S};
 window.__at=(q)=>{const S=window.__S,w=q[2];const x=spW(S,q[0],w);return[x[0],S.y0+q[1],x[1]]};0`);
  while (todo.length) {
  const [n, k, brk, cam, at, night, js] = todo[0];
  if (k == 'nat') {
    if (brk != 'log' && !await E(`NATS.some(n=>n.k=='${brk}'&&(n.k!='snag'||n.R))`)) { console.log('no', brk, 'in this wood'); todo.shift(); continue }
    const t0 = Date.now();
    await E(`{const e=G.me,k='${brk}',T=k=='log'?RLOGS.find(l=>l.l<14)||RLOGS[0]:NATS.find(n=>n.k==k&&(k!='snag'||n.R)),N=k=='jam'?T.ls[3]:k=='ramp'||k=='snag'?T.l:T,yaw=k=='rope'?atan2(T.b[0]-T.a[0],T.b[2]-T.a[2]):N.yaw,s=sin(yaw),c=cos(yaw),X=N.x,Z=N.z,Y=N.a?(N.a[1]+N.b[1])/2:N.L;
      const P=q=>[X+c*q[0]+s*q[2],Y+q[1],Z-s*q[0]+c*q[2]],cm=P([${cam}]);cm[1]=max(cm[1],terrainH(cm[0],cm[2])+.4,(waterAt(cm[0],cm[2])??-99)+.3);window.__cam=cm;window.__dir=norm(sub(P([${at}]),cm));G.t=G.len*${night ? .5 : dusk};G.warm=0;
      const wob=v=>{e.onl=1;e.wb=v;e.wa=atan2(c,-s)};e.ai=null;e.strd=e.onl=e.wb=e.lgt=0;e.state='ok';e.pos=k=='snag'?[T.x-s*.9,terrainH(T.x-s*.9,T.z-c*.9),T.z-c*.9]:[X,surf(X,Z,1e4),Z];e.yaw=e.look=yaw;e.vel=[0,0,0];e.ground=true;${night ? "e.lt={k:'torch',lit:1,fuel:300};refreshHold(e);" : ''}${js || ''}}0`);
    for (let i = 0; i < 12; i++) await E(`G.ents.forEach(e=>e.ai=null);${js && js.includes('wob') ? 'G.me.onl=1;' : ''}{const e=G.me;if(${i}<1)e.rig.first=1;e.rig.update(e,.05,surf)}draw(.05)`);
    await p.screenshot({path: `${out}/${n}.png`}); console.log('shot', n, Date.now() - t0, 'ms', await E(`JSON.stringify({tri:ST.tri,dc:ST.dc})`)); todo.shift(); continue;
  }
  const t0 = Date.now();
  await E(`{const S=__sp('${k}',${JSON.stringify(brk)});const c=__at([${num(cam)}]),a=__at([${num(at)}]);window.__cam=c;window.__cam[1]=max(c[1],terrainH(c[0],c[2])+.4);window.__dir=norm(sub(a,window.__cam));G.t=G.len*${night ? .5 : dusk};G.warm=0;
    const e=G.me;e.ai=null;const q=spW(S,.15,${night ? '-S.hl+1.2' : '-.6'}),y=spanSurf(q[0],q[1],1e4,-1e9);e.pos=[q[0],y>-1e8?y:S.y0,q[1]];e.yaw=e.look=S.yaw;e.vel=[0,0,0];e.ground=true;${night ? "e.lt={k:'torch',lit:1,fuel:300};refreshHold(e);" : ''}${js || ''}}0`);
  for (let i = 0; i < 14; i++) await E(`G.ents.forEach(e=>e.ai=null);{const e=G.me;if(${i}<1)e.rig.first=1;e.rig.update(e,.03,surf)}draw(.03)`);
  await p.screenshot({path: `${out}/${n}.png`}); console.log('shot', n, Date.now() - t0, 'ms', await E(`JSON.stringify({tri:ST.tri,dc:ST.dc})`)); todo.shift();
}
} catch (e) { if (!/crash|closed/i.test(e.message)) throw e; console.log('browser gone, again'); await b.close().catch(() => 0); await new Promise(r => setTimeout(r, 2e4)) }
await b.close(); if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 10).join('\n')); process.exit(1) } console.log('shots ok');
