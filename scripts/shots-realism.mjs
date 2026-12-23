// Pictures and a few checks of people up close: eight different faces in six lights, what a face shows, and hands on
// everything they hold (docs/work/realism.md). Drawn in the small studio (lib-studio.mjs), so it takes about a minute.
// Usage: node scripts/shots-realism.mjs [faces|feel|hands|check|all] [outDir=.shots-realism] [q=high|med|low]
import {mkdirSync} from 'node:fs';
import {studio} from './lib-studio.mjs';
const a = process.argv.slice(2).filter(x => !x.includes('=')), what = a[0] || 'all', out = a[1] || '.shots-realism';
const q = (process.argv.find(x => x.startsWith('q=')) || 'q=high').slice(2), on = k => what == k || what == 'all';
mkdirSync(out, {recursive: true});
const PEOPLE = [['Ann Reed', 'sx:1,sk:0,hair:3,hc:2'], ['Tom Birch', 'sk:0,hair:2,hc:1'], ['Mei Tan', 'sx:1,sk:2,hair:4,hc:0'], ['Joe Marsh', 'sk:3,hair:1,hc:0,beard:2'],
  ['Ada Cole', 'sx:1,sk:6,hair:7,hc:0'], ['Sam Oduya', 'sk:7,hair:1,hc:0'], ['Ruth Hill', 'sx:1,sk:1,hair:5,hc:4'], ['Leo Kay', 'sk:4,hair:6,hc:0,beard:1']];
const nm = n => `e.name='${n}'`;
const s = await studio({q, mon: 0}), bad = [], need = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad.push(t) };
if (on('faces')) for (const [l, ex] of [['studio', 1.6], ['torch', 1.6], ['moon', 2.6], ['day', .8], ['flash', .6]].slice(0, what == 'all' ? 2 : 9))
  await s.shot(`${out}/faces-${l}-${q}.png`, PEOPLE.map(([n, ap], i) => ({n, ap, pre: nm(n), yaw: i % 2 ? .35 : -.35})), {cols: 4, all: {w: 400, h: 460, d: .72, light: l, ex}});
if (on('faces')) await s.shot(`${out}/faces-far-${q}.png`, [2, 5].flatMap(d => PEOPLE.map(([n, ap]) => ({n: n + ' ' + d + ' m', ap, d, pre: nm(n), at: d > 3 ? 1 : 1.35}))), {cols: 8, all: {w: 230, h: 300, light: 'torch', fov: .4}});
if (on('feel')) await s.shot(`${out}/feel-${q}.png`, [['calm', ''], ['fear', 'e.rig.dread=()=>1'], ['pain', 'e.hurtT=G.t'], ['scream', 'e.scrT=G.t-.4;e.rig.dread=()=>1'], ['talking', 'e.rig.vo=.06'], ['asleep', 'e.rig.sleep=1']]
  .flatMap(([n, each]) => [1, 6].map(i => ({n, ap: PEOPLE[i][1], pre: nm(PEOPLE[i][0]), each, frames: 31}))), {cols: 4, all: {w: 400, h: 420, d: .6}});
if (on('hands')) {
  const T = k => `e.tool={k:'${k}',am:2,ammo:2}`, Lt = k => `e.lt={k:'${k}',lit:1,fuel:100}`;
  await s.shot(`${out}/hands-${q}.png`, [
    {n: 'empty', yaw: -1.5, d: .75}, {n: 'thumb side', yaw: .6, d: .6}, {n: 'palm', at: 'haL', yaw: 1.5, each: 'e.rig.fcSet(0,0,1)'}, {n: 'fist', yaw: -.8, each: 'e.rig.fcSet(1,1,1)'},
    {n: 'woman', ap: 'sx:1,sk:1', yaw: -1.2}, {n: 'dark skin', ap: 'sk:7', yaw: -1.2, light: 'flash', ex: 1}, {n: 'revolver', pre: T('revolver'), yaw: -.9}, {n: 'revolver, inside', pre: T('revolver'), yaw: 1.2},
    {n: 'shotgun', pre: T('shotgun'), yaw: .3, d: 1.3}, {n: 'axe', pre: T('axe'), yaw: -1.2, d: 1.2}, {n: 'fork', pre: T('fork'), yaw: .8, d: 1.2}, {n: 'stick', pre: T('stick'), yaw: -1.6},
    {n: 'rock', pre: T('rock'), yaw: .8}, {n: 'torch', at: 'haL', pre: Lt('torch'), yaw: .6}, {n: 'torch, thumb', at: 'haL', pre: Lt('torch'), yaw: 2.6}, {n: 'flashlight', at: 'haL', pre: Lt('flash'), yaw: 1.6},
    {n: 'own eyes: torch, stick', fp: 1, at: 0, pre: `e.fpv=1;${Lt('torch')};${T('stick')}`, fpp: -.55, fov: 1.5, eye3: [0, .1, .02]}, {n: 'own eyes: revolver', fp: 1, at: 0, pre: `e.fpv=1;${T('revolver')};e.aim=true`, fpp: -.3, fov: 1.3, eye3: [0, .1, .02]},
  ], {cols: 4, all: {w: 420, h: 380, d: .7, at: 'haR', frames: 40}});
}
if (on('check')) {
  const r = JSON.parse(await s.E(`(()=>{
    const mk=(n,ap)=>{const e=mkHunter0({id:9,ap:cleanAp(ap),name:n});faceOf(e,e.ap);return e},dl=(a,b)=>{const x=faceDelta(a.ap),y=faceDelta(b.ap);let m=0;for(let i=0;i<x.length;i++)m=max(m,abs(x[i]-y[i]));return m*1000};
    const N=${JSON.stringify(PEOPLE.map(p => p[0]))},a=N.map(n=>mk(n,{sk:2})),pairs=[];for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)pairs.push(dl(a[i],a[j]));
    const L=a.map(e=>{const B=headShape(e.ap),H=headFacts(),q=H.lipRow||{up:[],lo:[]};let u=0,l=0;for(const i of q.up)u+=B.P[i*3+1]/q.up.length;for(const i of q.lo)l+=B.P[i*3+1]/q.lo.length;return(u-l)*1000});
    return JSON.stringify({on:!!FACES.T,least:min(...pairs),same:dl(mk('Ann Reed',{sk:2}),mk('ann reed',{sk:2})),leak:JSON.stringify(a[0].ap).includes('_f')||'_f' in cleanAp(a[0].ap),lips:max(...L),err:gl.getError()})})()`));
  need(r.on, 'the faces are loaded'); need(r.least > 2.5, `no two of eight people of one skin tone share a face (least difference ${r.least.toFixed(1)} mm)`);
  need(r.same == 0, 'the same name has the same face everywhere'); need(!r.leak, 'a face is never stored or sent with a look');
  need(r.lips < 2, `lips meet at rest (widest ${r.lips.toFixed(1)} mm)`); need(!r.err, 'no drawing errors');
}
need(!s.errs.length, 'no page errors ' + s.errs.join('; '));
await s.close();
if (bad.length) { console.error('NOT RIGHT:\n' + bad.join('\n')); process.exit(1) }
console.log('realism ok');
