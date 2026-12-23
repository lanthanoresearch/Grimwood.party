// Pictures of every kind of bridge, whole and broken, of logs and of what happens on them (docs/work/crossings.md).
// Usage: node scripts/shots-crossings.mjs [outDir] [only=name,name] [t=.04]     env W,H,Q as in shots-world
//        night=1: every view at night | light=torch|flash|none in the person's hand (night views: a torch) | wx={"r":1,"wet":1}: that
//        weather (31b WXN) | moon=0..1: how clear the sky is (31 WX) | tall=.83..1.17: how tall the person is
// Each view builds the kind asked for in place of a bridge of the wood that is there, so all are seen on real banks.
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url), {chromium} = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').split('=')[1];
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-crossings'); mkdirSync(out, {recursive: true});
const only = (arg('only') || '').split(',').filter(Boolean), dusk = +(arg('t') || .04), errs = [];
/* [name, kind, how broken, camera (u, h, w), look at (u, h, w), night?, js] : u across, w along, h above the deck's ends */
const allNight = +(arg('night') || 0), wx = arg('wx'), moon = arg('moon'), tall = arg('tall');
const HAND = n => { const l = arg('light') || (n ? 'torch' : ''); return !l ? '' : l == 'none' ? 'e.lt=null;refreshHold(e);' : `e.lt={id:G.nid++,k:'${l}',lit:1,fuel:300,ba:300};refreshHold(e);` };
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
  ['nlog-night', 'nat', 'log', [2, 1.5, -3.6], [0, .5, 0], 1, 'wob(.6)'], ['njam', 'nat', 'jam', [6, 2.2, -5], [0, 0, 0]], ['ndam', 'nat', 'dam', [5, 1.8, -5], [0, 0, 0]], ['nramp', 'nat', 'ramp', [-2.6, 1.9, -3.4], [0, .4, 0], 1],
  ['nsnag', 'nat', 'snag', [11, 3, -9], [0, 2, -3]], ['nrope', 'nat', 'rope', [4, 1.6, -6], [0, 0, 0]],
  ['nlog-root', 'nat', 'log', [2.2, 1.1, 'a-1.9'], [0, .1, 'a+.6']], ['nlog-tip', 'nat', 'log', [1.7, 1.1, 'b+1.5'], [0, .1, 'b-.8']], ['nlog-bark', 'nat', 'log', [1.5, 1, -1], [0, .1, .3]],
  ['njam-on', 'nat', 'jam', [.5, 2.1, 'a-1.5'], [0, .1, 2]], ['nrope-low', 'nat', 'rope', [2.6, .5, -4], [0, .1, 1]],
  ['ngully', 'nat', 'gully', [5.5, 2.4, -6], [0, -.6, 0]], ['ngully-in', 'nat', 'gully', [6, -.5, 0], [0, -.4, 0]], ['ngully-night', 'nat', 'gully', [1.6, 1.8, -5.5], [0, .2, 0], 1], ['ngully-far', 'nat', 'gully', [15, 7, -13], [0, -.5, 0]],
  ['nice', 'nat', 'ice', [6, 2.2, -4], [0, 0, 0]], ['nice-in', 'nat', 'ice', [1.4, 1.5, -2.6], [0, 0, .6]],
  /* the running game, frame by frame: [name, 'seq', what] */
  ['seq-slip', 'seq', 'slip'], ['seq-fall', 'seq', 'fall'], ['seq-fp', 'seq', 'fp'],
  ['seq-push', 'seq', 'push'], ['seq-mpush', 'seq', 'mpush'], ['seq-rope', 'seq', 'rope'], ['seq-mlog', 'seq', 'mlog'],
  ['leg', 'plank', 'gaps', [1.9, 1, -1.8], [0, .5, -.2], 0, 'e.lgt=2;e.lgi=1;'],
];
let b, p; const E = s => p.evaluate(s => window.__E(s), s);
/* LIT=1: a lamp over the camera's shoulder, to judge shapes and bark by */
const LAMP = process.env.LIT ? `{const c=window.__cam,d=window.__dir;FX.lights.push({p:[c[0]-d[2]*2.4+d[0],c[1]+2.6,c[2]+d[0]*2.4+d[2]],c:[1,.93,.8].map(v=>v*${10 * process.env.LIT}),r:30,t:.09})}` : '';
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
/* (a night rolls its own wood: this one is the one asked for, the same as nodeSim's) */
await E(`{const f=startMatch;startMatch=(s,x)=>f({...s,seed:'${arg('seed') || 'T1'}'},x)}0`);
console.log('loaded'); await E(`SET.role='h';SET.soloWho='ai';SET.max=3;hostGame(1)`); await E(`$('bGo').click()`);
for (let i = 0; i < 30 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
console.log('playing'); await E(`WX.settle=1;${moon != null ? `WX.force=${moon};` : ''}${wx ? `WXN.force={r:0,w:.4,f:0,s:0,calm:0,wet:0,fl:0,fa:1,hush:0,...${wx}};` : ''}${tall ? `G.me.ap.h=hOfTall(${tall},G.me.ap);G.me.rig=new Rig(0);` : ''}0`); await E(`window.__cam=[0,60,0];window.__dir=[1,0,0];window.__cf=camFor;camFor=(e,dt)=>{if(window.__own)return window.__cf(e,dt);CAMV.hide=null;for(const q of G.ents)q.fpv=0;return[window.__cam,window.__dir]};S.fp=false;$('hud').hidden=true;
 window.__sp=(k,brk)=>{const W=S=>S.L!=null&&S.R?max(S.R.WL[S.ri],S.R.WR[S.ri]):99,fit=SPANS.filter(S=>!S.creek&&S.cr&&(k=='road')==(S.cr.k=='road')).sort((a,b)=>k=='rope'?W(b)-W(a):W(a)-W(b));let i=0,S0=window['__s_'+(k=='road')+(k=='rope')]||fit[0]||SPANS[0];
  let S=spanBest(k,S0.x,S0.z,S0.yaw,S0.L,W(S0)<90?W(S0):3.2,{cr:S0.cr,R:S0.R,ri:S0.ri},1);S.id=S0.id;if(brk)spanBreak(S,brk,rng(5));spGaps(S);S.f=0;S.y00=S.y.slice();S.b0=S.b.slice();S.r0=S.ra.map(q=>q.slice());SPANS[SPANS.indexOf(S0)]=S;for(const a of SGRID.values()){const j=a.indexOf(S0);if(j>=0)a[j]=S}window['__s_'+(k=='road')+(k=='rope')]=S;window.__S=S;bakeDirty(S.x,S.z);return S};
 window.__nan=e=>{const o=[],see=new Set(),go=(v,p,d)=>{if(typeof v=='number'){if(!isFinite(v)&&o.length<12)o.push(p)}else if(v&&typeof v=='object'&&d<6&&!see.has(v)){see.add(v);if(ArrayBuffer.isView(v)){for(let i=0;i<v.length;i++)if(!isFinite(v[i])){o.push(p+'['+i+']');break}}else for(const k in v)if(!['ai','R','pr'].includes(k))go(v[k],p+'.'+k,d+1)}};go({pos:e.pos,vel:e.vel,fallK:e.fallK,bal:e.balA,lp:e.lp,wb:e.wb,wa:e.wa,rig:e.rig},'e',0);return o.join(' ')};
 window.__at=(q)=>{const S=window.__S,w=q[2];const x=spW(S,q[0],w);return[x[0],S.y0+q[1],x[1]]};0`);
  while (todo.length) {
  const [n, k, brk, cam, at, night, js] = todo[0];
  if (k == 'seq') {
    if (brk == 'fall') await E(`{const S=__sp('plank',0),m=G.ents.find(e=>e.mon),e=G.me;S.rot=.9;G.t=G.len*.3;const put=(e,u,w)=>{const q=spW(S,u,w);e.state='ok';e.life=100;e.vel=[0,0,0];e.pos=[q[0],spY(S,w),q[1]];e.ground=true;e.ai=null;e.rig.first=1};put(e,.2,-1.7);put(m,0,.5);e.yaw=e.look=S.yaw;m.yaw=m.look=S.yaw+PI;e.lt={id:G.nid++,k:'torch',lit:1,fuel:300};refreshHold(e);window.__cam=__at([6,1.7,-3.5]);window.__dir=norm(sub(__at([0,.4,0]),window.__cam));window.__own=0;window.__in={};spanGive(S,.5)}0`);
    else if (/push/.test(brk)) await E(`{const N=NATS.find(n=>n.k=='snag'&&n.R&&!n.st),e=G.me,s=sin(N.yaw),c=cos(N.yaw),m=G.ents.find(e=>e.mon),o=hunters().find(h=>h!==e);window.__N=N;G.t=G.len*.06;const put=(e,u,w)=>{e.ai=null;e.state='ok';e.life=100;e.vel=[0,0,0];e.pos=[N.x+s*w+c*u,0,N.z+c*w-s*u];e.pos[1]=surf(e.pos[0],e.pos[2],1e4);e.ground=true;e.yaw=e.look=N.yaw;e.rig.first=1};
      ${brk == 'mpush' ? 'put(m,0,-1.9);put(e,6,-12)' : 'put(e,-.3,-1);if(o)put(o,.35,-1)'};window.__all={mx:s,mz:c};window.__cam=[N.x-s*2.6+c*3.4,N.y+1.7,N.z-c*2.6-s*3.4];window.__dir=norm(sub([N.x-s*.4,N.y+1.2,N.z-c*.4],window.__cam))}0`);
    else if (brk == 'rope') await E(`{const N=NATS.find(n=>n.k=='rope');if(!N)throw new Error('no rope in this wood: another seed=');const e=G.me,ux=(N.b[0]-N.a[0])/N.ln,uz=(N.b[2]-N.a[2])/N.ln,Rv=N.R,i=N.i;G.t=G.len*.06;e.ai=null;e.state='ok';e.life=100;e.pos=[N.a[0]+ux*N.ln*.25+Rv.TX[i]*.45,0,N.a[2]+uz*N.ln*.25+Rv.TZ[i]*.45];e.pos[1]=surf(e.pos[0],e.pos[2],1e4);e.vel=[0,0,0];e.wv=[0,0];e.bal=0;e.rp=N.id+1;e.ground=true;e.yaw=e.look=atan2(ux,uz);e.rig.first=1;window.__in={mx:ux,mz:uz};const L=[lerp(N.a[0],N.b[0],.42),N.a[1]-.4,lerp(N.a[2],N.b[2],.42)];window.__cam=[L[0]+Rv.TX[i]*3.4+ux*1.6,L[1]+1.1,L[2]+Rv.TZ[i]*3.4+uz*1.6];window.__dir=norm(sub(L,window.__cam))}0`);
    else if (brk == 'mlog') await E(`{const l=RLOGS.slice().sort((a,b)=>a.r-b.r)[0],s=sin(l.yaw),c=cos(l.yaw),m=G.ents.find(e=>e.mon),X=l.a[0]+s*.8,Z=l.a[2]+c*.8;window.__l=l;G.t=G.len*.06;m.ai=null;m.state='ok';m.pos=[X,surf(X,Z,1e4),Z];m.vel=[0,0,0];m.ground=true;m.yaw=m.look=l.yaw;m.rig.first=1;window.__all={mx:s,mz:c};window.__cam=[l.x+c*7-s*3,l.a[1]+2,l.z-s*7-c*3];window.__dir=norm(sub([l.x,l.a[1]+1,l.z],window.__cam))}0`);
    else await E(`{const l=RLOGS.find(l=>l.l<14&&l.r>.3)||RLOGS[0],s=sin(l.yaw),c=cos(l.yaw),e=G.me;G.t=G.len*.3;window.__l=l;e.ai=null;e.state='ok';e.life=100;e.wb=e.wbv=0;e.rig.first=1;const X=l.x-s*1.5,Z=l.z-c*1.5;e.pos=[X,surf(X,Z,1e4),Z];e.vel=[0,0,0];e.ground=true;e.yaw=e.look=l.yaw;e.lt={id:G.nid++,k:'torch',lit:1,fuel:300};refreshHold(e);window.__cam=[l.x+c*3.4-s*3,e.pos[1]+1.5,l.z-s*3.4-c*3];window.__dir=norm(sub([l.x,e.pos[1]+.6,l.z],window.__cam));e.wb=0;S.fp=${brk == 'fp'};window.__own=${brk == 'fp' ? 1 : 0};${brk == 'slip' ? 'e.wb=.6;e.wbv=1.2;' : 'e.wb=.35;'}window.__in={mx:s,mz:c,run:${brk == 'slip' ? 1 : 0}}}0`);
    const at = brk == 'fall' ? [8, 34, 42, 54, 75] : brk == 'slip' ? [9, 13, 16, 19, 22, 26, 32, 45] : brk == 'push' ? [20, 40, 70, 95] : brk == 'mpush' ? [14, 28, 50, 75] : brk == 'rope' ? [20, 60, 90] : brk == 'mlog' ? [20, 50, 80, 110, 150] : [4, 16]; let f = 0;
    for (const t of at) {
      for (; f < t; f++) { await E(`{const e=G.me;for(const q of G.ents)q.ai=null;${brk == 'slip' && f == 10 ? 'const b=logUnder(e);if(b)logFall(e,b,-1,3);' : ''}T0+=1/30;simStep(1/30,Object.fromEntries(G.ents.map(q=>[q.id,{...IDLE,yaw:q.look,pitch:0,...(window.__all||(q===e?window.__in:0))}])));for(const q of G.ents){q.rig.update(q,1/30,surf)}spansFx(1/30)}0`) }
      { const q = await E(`__nan(G.me)`); if (q) { console.log('NOT A NUMBER after the step to frame', t, q); errs.push('nan ' + q) } }
      for (let i = 0; i < 3; i++) await E(`${LAMP}draw(.03)`);
      { const q = await E(`__nan(G.me)`); if (q) { console.log('NOT A NUMBER after drawing frame', t, q); errs.push('nan ' + q) } }
      await p.screenshot({path: `${out}/${n}${t}.png`});
    }
    console.log('shot', n, await E(`G.me.state+' '+G.me.pos.map(v=>v.toFixed(1))`)); await E(`S.fp=false;window.__own=0;window.__all=null;window.__in=null`); todo.shift(); continue;
  }
  if (k == 'nat') {
    if (brk != 'log' && !await E(`'${brk}'=='gully'?NLOGS.some(l=>l.gully):NATS.some(n=>n.k=='${brk}'&&(n.k!='snag'||n.R))`)) { console.log('no', brk, 'in this wood'); todo.shift(); continue }
    const t0 = Date.now();
    await E(`{const e=G.me,k='${brk}',T=k=='log'?RLOGS.find(l=>l.l<14)||RLOGS[0]:k=='gully'?NLOGS.find(l=>l.gully):NATS.find(n=>n.k==k&&(k!='snag'||n.R)),N=k=='jam'?T.ls[3]:k=='ramp'||k=='snag'?T.l:T,yaw=k=='rope'?atan2(T.b[0]-T.a[0],T.b[2]-T.a[2]):N.yaw,s=sin(yaw),c=cos(yaw),X=N.x,Z=N.z,Y=N.a?(N.a[1]+N.b[1])/2:N.L;
      const a=N.l?-N.l/2:0,b=-a,P=q=>[X+c*q[0]+s*q[2],Y+q[1],Z-s*q[0]+c*q[2]],cm=P([${cam}]);cm[1]=max(cm[1],terrainH(cm[0],cm[2])+.4,(waterAt(cm[0],cm[2])??-99)+.3);window.__cam=cm;window.__dir=norm(sub(P([${at}]),cm));G.t=G.len*${night || allNight ? .5 : dusk};G.warm=0;
      const wob=v=>{e.onl=1;e.wb=v;e.wa=atan2(c,-s)};e.ai=null;e.strd=e.onl=e.wb=e.lgt=0;e.state='ok';e.pos=k=='snag'?[T.x-s*.9,terrainH(T.x-s*.9,T.z-c*.9),T.z-c*.9]:[X,surf(X,Z,1e4),Z];e.yaw=e.look=yaw;e.vel=[0,0,0];e.ground=true;${HAND(night || allNight)}${js || ''}}0`);
    for (let i = 0; i < 12; i++) await E(`G.ents.forEach(e=>e.ai=null);${js && js.includes('wob') ? 'G.me.onl=1;' : ''}{const e=G.me;if(${i}<1)e.rig.first=1;e.rig.update(e,.05,surf)}${LAMP}draw(.05)`);
    await p.screenshot({path: `${out}/${n}.png`}); console.log('shot', n, Date.now() - t0, 'ms', await E(`JSON.stringify({tri:ST.tri,dc:ST.dc})`)); todo.shift(); continue;
  }
  const t0 = Date.now();
  await E(`{const S=__sp('${k}',${JSON.stringify(brk)});const c=__at([${num(cam)}]),a=__at([${num(at)}]);window.__cam=c;window.__cam[1]=max(c[1],terrainH(c[0],c[2])+.4);window.__dir=norm(sub(a,window.__cam));G.t=G.len*${night || allNight ? .5 : dusk};G.warm=0;
    const e=G.me;e.ai=null;const q=spW(S,.15,${night ? '-S.hl+1.2' : '-.6'}),y=spanSurf(q[0],q[1],1e4,-1e9);e.pos=[q[0],y>-1e8?y:S.y0,q[1]];e.yaw=e.look=S.yaw;e.vel=[0,0,0];e.ground=true;${HAND(night || allNight)}${js || ''}}0`);
  for (let i = 0; i < 14; i++) await E(`G.ents.forEach(e=>e.ai=null);{const e=G.me;if(${i}<1)e.rig.first=1;e.rig.update(e,.03,surf)}${LAMP}draw(.03)`);
  await p.screenshot({path: `${out}/${n}.png`}); console.log('shot', n, Date.now() - t0, 'ms', await E(`JSON.stringify({tri:ST.tri,dc:ST.dc})`)); todo.shift();
}
} catch (e) { if (!/crash|closed/i.test(e.message)) throw e; console.log('browser gone, again'); await b.close().catch(() => 0); await new Promise(r => setTimeout(r, 2e4)) }
await b.close(); if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 10).join('\n')); process.exit(1) } console.log('shots ok');
