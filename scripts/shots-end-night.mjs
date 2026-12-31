// The end of the night, to be looked at: the map with its marks and the list, the flight down to a body as a strip of
// frames, bodies from eight sides, the next one, back up to the map, and the history (docs/work/end-of-night.md).
// Usage: node scripts/shots-end-night.mjs [size=1280x720] [ppl=9] [mon=1] [mk=b|p|s|r|o: which monster] [dead=N] [mdead=0] [seed=3] [over=3: walks off the edge of the world] [wx=1..4: the night's weather] [at=.5: when it ends] [do=map,fly,look,next,back,hist] [who=0,1,2] [quality=low] [js=code||code] [calm=0] [out=.shots-gp/end]
import {boot} from './lib-gp.mjs';
import {END_SCENE} from './lib-end-night.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const [w, h] = arg('size', '1280x720').split('x').map(Number), ppl = +arg('ppl', 9), mon = +arg('mon', 1), dead = arg('dead', ''), DO = arg('do', 'map,fly,look').split(','), WHO = arg('who', '0,1,2').split(',').map(Number), touch = Math.min(w, h) < 500, tag = arg('tag', `${w}x${h}`);
const g = await boot({out: arg('out', '.shots-gp/end'), role: 'h', w, h, day: false, quality: arg('quality', 'low'), seed: +arg('seed', 3), pre: `SET.max=${ppl};SET.mon=${mon};SET.mk='${arg('mk', 'b')}';${arg('wx', '') ? `SET.opt={...SET.opt,wx:${arg('wx', '')}}` : ''}`});
const {E, p} = g, wait = ms => new Promise(r => setTimeout(r, ms));
await E(END_SCENE); if (touch) await E(`TOUCH=true;DEV='touch';document.body.classList.add('touch');0`); if (arg('calm', '')) await E('S.calm=true;0');
console.log(await E(`__end.make({${dead ? 'dead:' + dead + ',' : ''}mdead:${arg('mdead', 0)}${arg('over', '') ? ',over:' + arg('over', '') : ''}})`));
/* lives=2,1: the first person had two lives before the last one, the second one; do=lives goes through the first one's */
if (arg('lives', '')) await E(`{const N=[${arg('lives', '')}];G.setup.opt.lives=5;N.forEach((n,i)=>{const h=hunters()[i];h.lvs=[];for(let k=0;k<n;k++){const a=i*2+k*2.1,q=[h.trail[0][0]+sin(a)*240,h.trail[0][1]+cos(a)*240],b=k?h.lvs[k-1].dp:[0,0],s=k?[q[0]*.4-b[0]*.6,q[1]*.4-b[1]*.6]:h.trail[0],T=[];for(let j=0;j<=24;j++){const u=j/24;T.push(round(lerp(s[0],q[0],u)+sin(u*8+a)*14),round(lerp(s[1],q[1],u)+cos(u*6)*12))}h.lvs.push({p0:[T[0],T[1]],dp:[T[48],T[49]],tr:T,at:100*k+90})}const l=h.lvs[n-1].dp,o=h.trail;h.trail=o.map((q,j)=>[round(lerp(-l[0]*.5,q[0],j/(o.length-1))),round(lerp(-l[1]*.5,q[1],j/(o.length-1)))]);h.p0=h.trail[0]})}0`);
if (arg('at', '')) await E(`G.t=G.len*${arg('at', '')};0`);   // (part of the night gone when it ends)
await E(`__end.over(${arg('w', "'dawn'")})`);
/* the sunrise, not drawn; its slices of work run in between, as they do between frames */
const t0 = Date.now(); for (let i = 0; i < 60 && await E(`G.phase`) == 'rise'; i++) { await E(`__end.rise(8);0`); await wait(30) }
for (let i = 0; i < 400 && await E(`NMAP.land`) != 2; i++) await wait(50);
console.log('phase', await E('G.phase'), 'land ready', await E('!!NMAP.land'), 'after', Date.now() - t0, 'ms');
/* the frames behind the map: how long each takes (in software here: only the logic part counts) */
const warm = await E(`(()=>{const L=[];for(let i=0;i<260&&(EN.warm||i<4);i++){const t=performance.now();T0+=1/30;stageCam(1/30);L.push(+(performance.now()-t).toFixed(1));if(EN.peek&&i%6==0)tick(.001)}return JSON.stringify([L.length,Math.max(...L),EN.done.size])})()`); console.log('making ready [frames, longest ms, bodies]', warm);
if (DO.includes('time')) console.log('ms', await E(`(()=>{const o={},q=EN.L[${WHO[0]}],T=(k,f)=>{const t=performance.now();const r=f();o[k]=+(performance.now()-t).toFixed(1);return r};const S=T('subject',()=>orbSubject(q.e));T('best view',()=>orbBest(S,1,S.d,S.p,1));T('one step',()=>{orbSet(S.a,1,S.p,S.d);orbStep(.016,S)});OC.on=0;const x=q.e.pos[0]+400,z=q.e.pos[2];const c=T('chunk',()=>chunk(floor(x/CH),floor(z/CH)));T('its ground',()=>terrainMesh(c,Q.tgrid));T('tile',()=>tile(floor(x/TL),floor(z/TL)));T('map marks',endDraw);T('layout',endLayout);return JSON.stringify(o)})()`));
const name = i => E(`EN.L[${i}].name+' '+EN.L[${i}].kind`);
if (DO.includes('map')) { await wait(900); await g.tick(1); await g.shot(tag + '-map'); await E(`endHi(${WHO[0]});0`); await wait(120); await g.shot(tag + '-map-lit'); await E('endHi(-1);0') }
if (DO.includes('lives')) for (let k = 0; k < 4; k++) { await E(`EN.L[0].lvb.click();0`); await wait(150); console.log('lives', k, await E(`EN.L[0].lvb.textContent+' '+EN.lf`)); await g.shot(tag + '-lives' + k) }
if (DO.includes('sheet')) { await E(`endZoom(.001,EN.V0.F.x+EN.V0.F.w/2,EN.V0.F.y+EN.V0.F.h/2);0`); for (let i = 0; i < 200 && await E(`EN.mv||$('enM').inkV!=EN.V?1:0`); i++) await wait(50); await wait(900); await g.shot(tag + '-sheet'); await E(`endWhole();0`); await wait(1500) }
if (DO.includes('near')) { await E(`{const q=EN.L[${WHO[0]}];endZoom(${arg('z', 4)},EN.V.X(q.at[0]),EN.V.Y(q.at[1]))}0`); await wait(700); for (let i = 0; i < 200 && await E(`EN.mv||NMAP.job!=(window.__j||(window.__j=NMAP.job))?1:0`); i++) await wait(50); await wait(3500); await g.shot(tag + '-near'); await E('endWhole();0'); await wait(400) }
let first = 1;
for (const i of WHO) {
  if (!DO.some(d => /fly|look|next|js|zoom|at/.test(d))) break;
  if (!first && !DO.includes('next')) { await E('endUp();0'); for (let k = 0; k < 60 && await E('EN.mode') != 'map'; k++) await g.tick(1) }
  await E(`endPick(${i});0`); console.log('to', await name(i), await E('EN.mode'));
  if (DO.includes('fly') && first || DO.includes('next') && !first) { let n = 0; for (let k = 0; k < 90 && await E('EN.mode') == 'fly'; k++) { await g.tick(1, 1 / 15); if (k % 2 == 0) await g.shot(`${tag}-${first ? 'fly' : 'next' + i}-${String(n++).padStart(2, '0')}`) } }
  else for (let k = 0; k < 6 && (k < 3 || await E('EN.mode') == 'fly'); k++) await E(`for(let i=0;i<20;i++){T0+=1/30;stageCam(1/30)}0`);
  first = 0;
  for (let k = 0; k < 10; k++) await E('T0+=.05;stageCam(.05);0');
  await g.tick(2); await wait(700); await g.shot(`${tag}-at${i}`);
  if (DO.includes('look')) for (let k = 1; k < 8; k++) { await E(`orbTurn(Math.PI/4,0);for(let i=0;i<30;i++){T0+=1/30;stageCam(1/30)}0`); await g.tick(1); await g.shot(`${tag}-at${i}-${k}`) }
  /* js=code||code: tries on this view, one picture each */
  if (DO.includes('js')) for (const [k, c] of arg('js', '').split('||').entries()) { console.log(k, await E(c)); await g.tick(1); await g.shot(`${tag}-at${i}-js${k}`) }
  if (DO.includes('zoom')) { for (const [n, z] of [['near', .2], ['far', 9]]) { await E(`orbZoom(${z});for(let i=0;i<40;i++){T0+=1/30;stageCam(1/30)}0`); await g.tick(1); await g.shot(`${tag}-at${i}-${n}`) } }
}
if (DO.includes('back')) { await E('endUp();0'); for (let k = 0; k < 40 && await E('EN.mode') != 'map'; k++) { await g.tick(1, 1 / 15); if (k % 3 == 0) await g.shot(`${tag}-back-${k}`) } await wait(400); await g.shot(tag + '-back-map') }
if (DO.includes('hist')) {
  await E(`menuScene();openHist&&0;resScene(store.get('hist',[])[0],true);0`); for (let i = 0; i < 400 && await E(`NMAP.land`) != 2; i++) await wait(50); await wait(600);
  for (let i = 0; i < 200; i++) await E('T0+=.03;stageCam(.03);0'); await g.tick(1); await g.shot(tag + '-hist-map');
  await E(`endPick(${WHO[0]});0`); for (let k = 0; k < 6; k++) await E(`for(let i=0;i<20;i++){T0+=1/30;stageCam(1/30)}0`); await g.tick(2); await wait(600); await g.shot(tag + '-hist-at');
}
await g.close();
