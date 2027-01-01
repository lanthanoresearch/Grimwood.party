// The monster's radar (owner messages 178, 296): circles of people that overlap are one shape, filled once, with a line only
// round its very edge; a runner inside it does not show, outside it does; the dead keep theirs, also when they come back
// somewhere else. The real drawing on a real canvas, looked at pixel by pixel.
// Usage: node scripts/build.mjs && node scripts/test-radar.mjs [folder for pictures]
import {writeFileSync, mkdirSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const out = process.argv[2]; if (out) mkdirSync(out, {recursive: true}); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const g = await boot({role: 'm', w: 300, h: 300, seed: 7, quality: 'low'}), {E} = g;
/* people at these places seen from the monster (metres), each with how little it knows (radius); only their circles are drawn */
await E(`window.requestAnimationFrame=()=>0;G.t=100;window.__c=document.createElement('canvas');__c.width=__c.height=392;window.__x=__c.getContext('2d');
  window.__see=(L,n=30)=>{const me=G.me,H=196,k=(H-14)/270;hunters().forEach((h,i)=>{const q=L[i];h.left=q?0:1;h.kst=0;if(!q)return;h.mz=[me.pos[0]+q[0],me.pos[2]+q[1]];h.fv=h.fr=q[2]});const f0=fuzz;
    window.__f=h=>[h.mz[0],h.mz[1]];for(let i=0;i<n;i++){__x.setTransform(1,0,0,1,0,0);__x.clearRect(0,0,392,392);__x.save();__x.translate(H,H);radarPeople(__x,p=>[(p[0]-me.pos[0])*k,(p[2]-me.pos[2])*k],k,H);__x.restore()}return 0};
  window.__at=(x,z)=>{const k=182/270;return [...__x.getImageData(Math.round(196+x*k),Math.round(196+z*k),1,1).data]};
  window.__ring=(x,z,r)=>{let n=0;const N=180;for(let i=0;i<N;i++){const a=i/N*TAU;let m=0;for(const d of [-1.5,0,1.5]){m=max(m,__at(x+cos(a)*(r+d),z+sin(a)*(r+d))[3])}if(m>100)n++}return n/N};0`);
await E(`fuzz=h=>h.mz?[h.mz[0],h.mz[1]]:[h.pos[0],h.pos[2]];0`).catch(() => 0);
const fz = await E(`(()=>{const h=hunters()[0];h.mz=[1,2];const f=fuzz(h);return f[0]==1&&f[1]==2})()`).catch(() => false);
if (!fz) console.log('     (the circles move a little by themselves here: only wide margins are looked at)');
const J = async s => JSON.parse(await E(`JSON.stringify(${s})`)), pic = async n => { if (out) writeFileSync(`${out}/${n}.png`, Buffer.from((await E(`(()=>{const c=document.createElement('canvas');c.width=c.height=392;const x=c.getContext('2d');x.fillStyle='#101410';x.fillRect(0,0,392,392);x.drawImage(__c,0,0);return c.toDataURL()})()`)).split(',')[1], 'base64')) };
await E(`__see([[0,-60,50]],1)`); let one = (await J('__at(0,-60)'))[3], r1 = await E('__ring(0,-60,50)'); await pic('one'); ok(one > 30 && one < 100 && r1 > .95, `one person: filled (${one}), a line all round (${Math.round(r1 * 100)} %)`);
await E(`__see([[-25,-60,50],[25,-60,50],[0,-20,50]],1)`); await pic('three'); let mid = (await J('__at(0,-50)'))[3];
ok(abs_(mid - one) < 6, `three that overlap: the middle is filled once (${mid})`);
const inside = await J(`(()=>{let m=0;for(let x=-20;x<=20;x+=1)for(let z=-60;z<=-35;z+=1)m=max(m,__at(x,z)[3]);return m})()`); ok(inside < 100, `no line inside the shape (strongest there ${inside})`);
const left = await J(`(()=>{let m=0;for(let d=-4;d<=4;d+=.5)m=max(m,__at(-75+d,-60)[3]);return m})()`); ok(left > 100, `a line at its very edge (${left})`);
await E(`__see([[-90,0,40],[90,0,40]],1)`); ok(await E('__ring(-90,0,40)') > .95 && await E('__ring(90,0,40)') > .95, 'two far apart: each has a whole line of its own');
await E(`__see([[0,-60,55],[10,-55,1.5]])`); await pic('runner-in'); let q = await J('__at(10,-55)'); ok(q[3] < 100, `a runner inside somebody else's circle does not show (${q[3]})`);
await E(`__see([[0,-60,55],[100,20,1.5]])`); await pic('runner-out'); q = await J('__at(100,20)'); ok(q[3] > 200 && q[0] > 180, `outside it: a bright dot (${q})`);
/* somebody dies and comes back elsewhere: a circle stays where they died */
await E(`__see([[-60,60,40]],1);(()=>{const h=hunters()[0];h.state='dead';const e={...h,state:'ok',pos:[G.me.pos[0]+120,0,G.me.pos[2]-100],mz:null,fz:null,mg:null};radarKeep(h,e);G.ents[G.ents.indexOf(h)]=e;})();0`);
const drawNow = `__x.setTransform(1,0,0,1,0,0);__x.clearRect(0,0,392,392);__x.save();__x.translate(196,196);{const me=G.me,k=182/270;radarPeople(__x,p=>[(p[0]-me.pos[0])*k,(p[2]-me.pos[2])*k],k,196)}__x.restore();0`;
await E(drawNow); await pic('came-back'); ok((await J('__at(-60,60)'))[3] > 30, 'dead and back somewhere else: the circle where they died is still there'); await E(`G.t+=120;0`); await E(drawNow); ok((await J('__at(-60,60)'))[3] < 10, '  and gone a while later');
/* the dead fade with the warmth of their body (owner message 446): nothing to see for a while, half after some minutes, then gone; one that is fading never makes a strong one stronger or cuts into it */
{ const see = async (t, L) => { await E(`hunters().forEach(h=>{h.state='ok';h.mg=null;h.deadT=0;h.deadAt=null});{const h=hunters()[0];h.state='dead';h.deadT=${t};h.deadAt=G.t-${t}}__see(${L},1)`); return (await J('__at(0,-60)'))[3] }, A = '[[0,-60,50]]', v = []; for (const t of [0, 30, 120, 200, 300, 480]) v.push(await see(t, A));
  ok(v[0] == one && v[1] > one * .9 && v[2] < one * .85 && v[2] > one * .4 && v[3] < v[2] && v[4] < one * .3 && v[5] == 0, `somebody dead fades slowly: ${v} (alive ${one})`);
  const both = await see(200, '[[0,-60,50],[40,-60,50]]'), r = (await J(`(()=>{let m=0;for(let d=-3;d<=3;d+=.5)m=max(m,__at(50+d,-60)[3]);return m})()`)), far = (await J('__at(70,-60)'))[3]; await pic('fading'); ok(abs_(both - one) < 7 && abs_(far - one) < 7 && r < 100, `where it lies under somebody else's circle that one looks as always (${both}, ${far}; its line ${r})`); await E(`hunters().forEach(h=>h.state='ok');0`) }
await E(`drawMap(G.me);0`); ok(!g.errs.length, 'the whole radar draws without a fault'); await g.close?.();
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
function abs_(v) { return Math.abs(v) }
