// What is stored shows, tears off and is found again (docs/work/worn-gear.md), in the real simulation without a browser.
// node scripts/test-worn-gear.mjs
import {readFileSync} from 'node:fs';
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5}), {ev} = g, bad = [];
const need = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad.push(t) };
ev(`window.__h=G.me;window.__m=G.ents.find(e=>e.mon);__m.ai=null;G.t=G.len*.3;for(const e of G.ents)if(e!==__h&&e!==__m){e.pos=[e.pos[0]+150,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai=null}
 window.kit=e=>{e.pk={med:2,tq:2,rv:20,sg:7};e.back={id:G.nid++,k:'shotgun',ammo:2};e.helm={id:G.nid++,k:'helm'};e.nvg=null;e.tool=null;e.lt=null;e.gt=0;e.gl=null;refreshHold(e)};
 window.up=(e,n)=>{for(let i=0;i<n;i++){T0+=1/30;e.rig.update(e,1/30,(x,z)=>surf(x,z,e.pos[1]+.4));gearStepView(e)}};0`);

/* everything stored is drawn, at the bone it hangs from, alive and dead, and turns with the body */
ev('kit(__h);up(__h,20);for(let i=0;i<9;i++)wornGear(__h,[]);0');   // (the fit to this look is made on first sight)
const list = () => JSON.parse(ev(`(()=>{const P=[];wornGear(__h,P);const W=__h.rig.w;return JSON.stringify(P.map(p=>({m:p.m,p:p.p,pel:dist(p.p,W.pel),che:dist(p.p,W.che),hea:dist(p.p,W.hea)})))})()`));
let L = list(); const count = m => L.filter(x => x.m == m).length;
need(count('gmed') == 2 && count('gtq') == 2 && count('gpouch') == 1 && count('shotgun') == 1 && count('helm') == 1, 'everything stored is drawn, two of a kind are two: ' + L.map(x => x.m).join(' '));
need(L.filter(x => /^g/.test(x.m)).every(x => x.pel < .36) && L.find(x => x.m == 'shotgun').che < .5 && L.find(x => x.m == 'helm').hea < .25, 'each at its place');
ev(`__h.pk.rv=6;__h.pk.sg=4;0`); L = list(); need(count('gpouch') == 0, 'a pocketful of rounds and shells does not show');
ev('kit(__h);__h.yaw=__h.look=0;up(__h,40);0'); const a = list(); ev('__h.yaw=__h.look=PI;up(__h,60);0'); const b = list(), at = (l, m) => l.find(x => x.m == m).p, P = JSON.parse(ev('JSON.stringify(__h.pos)'));
need((at(a, 'shotgun')[2] - P[2]) * (at(b, 'shotgun')[2] - P[2]) < 0, 'it turns with the body');
ev(`__h.state='dead';__h.life=0;__h.deadT=0;__h.fallK=[2,.3,0];up(__h,90);0`); L = list();
need(L.length == 7 && L.every(x => ev(`terrainH(${x.p[0]},${x.p[2]})`) < x.p[1] + .02), 'the dead keep it, and none of it is under the ground');
ev(`__h.state='ok';__h.life=maxLife(__h);__h.rig=new Rig(false);up(__h,5);0`);

/* pockets are safe, at most two things a blow, a light one mostly loosens, by side */
const hits = (how, f, dir, n = 400) => JSON.parse(ev(`(()=>{const C={},N={max:0,none:0,pk:1};for(let i=0;i<${n};i++){kit(__h);G.items.length=0;const r=gearRip(__h,'${how}',${f},${dir});N.max=max(N.max,r.length);if(!r.length)N.none++;for(const k of r)C[k]=(C[k]||0)+1;if(__h.pk.rv<6||__h.pk.sg<4)N.pk=0}return JSON.stringify({C,N})})()`));
ev('__h.yaw=__h.look=0;up(__h,40);0'); const F = '[0,0,1]', B = '[0,0,-1]', R = '[-1,0,0]', Lf = '[1,0,0]';
let q = hits('claw', 1, F); console.log('  swipe across the back', JSON.stringify(q)); need(q.C.back > 200 && q.N.max == 2 && q.N.pk, 'a swipe across the back takes the slung gun; never more than two things; the pockets are safe');
const qf = hits('claw', 1, B); console.log('  swipe from the front', JSON.stringify(qf)); need((qf.C.back || 0) < q.C.back / 2, 'from the front the gun on the back is much safer');
const ql = hits('claw', 1, R), qr = hits('claw', 1, Lf); console.log('  blow to the left side', JSON.stringify(ql), '\n  to the right side', JSON.stringify(qr));
need((ql.C.med1 || 0) > (qr.C.med1 || 0) * 1.5 && (qr.C.tq1 || 0) > (ql.C.tq1 || 0) * 1.5, 'a blow to one side takes what hangs on that side');
const qg = hits('grab', .85, F); console.log('  grab', JSON.stringify(qg)); need(['med0', 'med1', 'tq0', 'tq1', 'am'].reduce((s, k) => s + (qg.C[k] || 0), 0) > 200, 'a grab at the waist takes the pouches');
const qs = hits('smash', 1.1, F); console.log('  smash', JSON.stringify(qs)); need(qs.C.helm > 200, 'a blow to the head takes the helmet');
const qk = hits('claw', .38, F); console.log('  rake', JSON.stringify(qk)); need(qk.N.none > 300, 'a rake mostly only loosens');
need(ev(`(()=>{let n=0;for(let i=0;i<200;i++){kit(__h);gearRip(__h,'claw',.38,[0,0,1]);gearRip(__h,'claw',.38,[0,0,1]);if(gearRip(__h,'claw',.38,[0,0,1]).length)n++}return n})()`) > 60, 'and what is loose goes more easily');

/* it lands as a normal thing: above the ground, out of deep water, takeable, the same id; the strap is tied again */
const fly = ev(`(()=>{let badH=0,wet=0,n=0,tot=0;for(let i=0;i<60;i++){const a=i*2.4,r=30+i*2;let x=sin(a)*r,z=cos(a)*r;__h.pos=[x,surf(x,z,terrainH(x,z)+1),z];__h.vel=[0,0,0];up(__h,2);kit(__h);G.items.length=0;for(let k=0;k<6&&!G.items.length;k++)gearRip(__h,'backhand',1.3,[sin(i),0,cos(i)]);tot+=G.items.length;for(let s=0;s<360&&G.items.some(o=>o.fly);s++)itemsStep(1/30);itemsStep(1/30);for(const o of G.items){n++;const g=terrainH(o.p[0],o.p[2]);if(o.p[1]<g-.05||o.fly)badH++;const w=wQ(o.p[0],o.p[2]);if(w&&w.d>.8)wet++}}return [n,tot,badH,wet].join()})()`);
console.log('  thrown things, lost under ground, in deep water:', fly); { const [n, t, bh, w] = fly.split(',').map(Number); need(n == t && n > 60 && !bh && !w, 'all of it comes to rest where it can be picked up') }
ev(`kit(__h);G.items.length=0;for(let i=0;i<40&&__h.back;i++)gearRip(__h,'claw',1,[0,0,1]);0`);
need(ev(`!__h.back&&(__h.gt&1)==1&&G.items.some(i=>i.k=='shotgun'&&i.ammo==2)`), 'the gun lies there as it was, the torn sling stays on the body');
ev(`for(let s=0;s<300;s++)itemsStep(1/30);takeItem(__h,G.items.find(i=>i.k=='shotgun'));0`); need(ev(`__h.tool.k=='shotgun'&&!(__h.gt&1)`), 'picked up again, its strap is tied');

/* what everyone else gets: a whole state and a delta carry it, and someone who joins late sees the same */
ev(`kit(__h);__h.gt=5;window.__w=JSON.parse(JSON.stringify(packEnt(__h)));__h.pk=null;__h.back=__h.helm=null;__h.gt=0;unpack(__w,1);0`);
need(ev(`__h.pk.med==2&&__h.pk.tq==2&&__h.back.k=='shotgun'&&__h.helm.k=='helm'&&__h.gt==5`), 'saved, sent and read back whole');

/* and it poses there: every kind of gear, sent through the wire to another page's person with a rig of its own, right and left
   handed, alive and dead. No joint may ever be anything but a number, and nothing in the entry may be written twice */
const src = readFileSync(new URL('../src/js/70-net.js', import.meta.url), 'utf8').split('\n').find(l => l.startsWith('function packEnt'));
{ const keys = t => { const o = []; let d = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if ('{[('.includes(c)) d++; else if ('}])'.includes(c)) d--; else if (d == 0 && (i == 0 || t[i - 1] == ',')) { const m = /^(\w+):/.exec(t.slice(i)); if (m) o.push(m[1]) } } return o };
  const lit = at => { const i = src.indexOf('{', at); let d = 0, j = i; for (; j < src.length; j++) { if ('{[('.includes(src[j])) d++; else if ('}])'.includes(src[j]) && !--d) break } return keys(src.slice(i + 1, j).replace(/\/\*.*?\*\//g, '')) };
  const base = lit(src.indexOf('const o=')), mon = lit(src.indexOf('Object.assign(o,')), hun = lit(src.lastIndexOf('Object.assign(o,'));
  const twice = [mon, hun].flatMap(q => { const l = [...base, ...q]; return l.filter((k, i) => l.indexOf(k) != i) });
  need(base.length > 20 && mon.length > 15 && hun.length > 30 && !twice.length, 'no field of a person is written twice: ' + (twice.join(' ') || base.length + mon.length + hun.length + ' fields')) }
ev(`window.o2=G.ents.find(e=>!e.mon&&e!==__h);window.twin=(lh,set,dead)=>{const o=o2;o.state='ok';o.life=maxLife(o);o.ap=cleanAp({...o.ap,lh});o.lt=o.tool=o.back=o.helm=o.nvg=null;o.pk={med:0,tq:0,rv:0,sg:0};o.gt=0;o.bmp=.4;o.bms=1;eval(set);refreshHold(o);
 const c=mkHunter0({id:o.id,ap:o.ap,name:o.name});c.rig=new Rig(false);const i=G.ents.indexOf(o),get=()=>{const w=JSON.parse(JSON.stringify(packEnt(o)));G.ents[i]=c;unpack(w,1);G.ents[i]=o};
 for(let n=0;n<40;n++){if(n==20&&dead){o.state='dead';o.life=0;o.fallK=[0,.3,1]}get();T0+=.05;c.rig.update(c,.05,(x,z)=>terrainH(x,z));wornGear(c,[]);const W=c.rig.w;for(const k in W)if(Array.isArray(W[k])&&W[k].some(v=>typeof v!='number'||v!==v))return k+' at step '+n;for(const v of c.rig.B)if(v!==v)return 'bones at step '+n}
 return (!!o.back==!!(c.back&&c.back.k==o.back.k)&&c.bms===1?'':'not the same')};0`);
const LOADS = {nothing: '', torch: "o.lt={id:1,k:'torch',fuel:99,lit:1}", flashlight: "o.lt={id:1,k:'flash',fuel:99,lit:1}", ...Object.fromEntries(['stick', 'rock', 'bar', 'axe', 'fork', 'revolver', 'shotgun', 'decoy', 'tq'].map(k => [k + ' in hand', `o.tool={id:2,k:'${k}',ammo:2}`])),
  'belt full': 'o.pk={med:2,tq:2,rv:20,sg:7}', 'gun slung': "o.back={id:3,k:'shotgun',ammo:2}", helmet: "o.helm={id:4,k:'helm'}", goggles: "o.nvg={id:5,k:'nvg'}", 'torn straps': 'o.gt=13', 'all of it': "o.pk={med:2,tq:2,rv:20,sg:7};o.back={id:3,k:'shotgun',ammo:2};o.helm={id:4,k:'helm'};o.tool={id:2,k:'axe'};o.gt=8"};
const broken = []; for (const n in LOADS) for (const lh of [0, 1]) for (const dead of [0, 1]) { const r = ev(`twin(${lh},${JSON.stringify(LOADS[n])},${dead})`); if (r) broken.push(`${n}${lh ? ', left' : ''}${dead ? ', dead' : ''}: ${r}`) }
need(!broken.length, 'every load, sent to another page, poses there with a whole skeleton' + (broken.length ? ': ' + broken.join('; ') : ' (' + Object.keys(LOADS).length + ' loads, both hands, alive and dead)'));

/* taken from a body, one at a time */
ev(`window.__o=G.ents.find(e=>!e.mon&&e!==__h);kit(__o);__o.state='dead';__o.life=0;__o.pos=[__h.pos[0]+.9,__h.pos[1],__h.pos[2]];__o.yaw=0;__o.fallK=[0,.3,1];up(__o,60);__h.pk={med:0,tq:0,rv:0,sg:0};__h.back=__h.helm=__h.tool=__h.lt=null;__h.yaw=__h.look=PI/2;__h.state='ok';refreshHold(__h);G.items.length=0;0`);
const got = []; for (let i = 0; i < 12; i++) { const x = ev(`(()=>{const x=interact(__h);if(!x||x.a!='loot')return x?x.a:'';doUse(__h,x);return x.l.k})()`); got.push(x); if (!x) break }
console.log('  taken from the body:', got.join(' ')); need(got.includes('shotgun') && got.includes('helm') && got.filter(x => x == 'med').length == 2 && got.includes('rounds') && ev(`!__o.back&&!__o.helm&&!__o.pk.med&&__h.pk.med==2&&__h.tool.k=='shotgun'&&!!__h.helm`), 'everything on a dead person can be taken');
if (g.errs.length) { console.log(g.errs.slice(0, 4)); bad.push('errors') }
/* in the water, held up by the monster and hanging on a trunk: a whole skeleton, and everything still at its place on the body */
{ ev(`G.phase='play';__m.ai=null;window.gearFar=e=>{const P=[];wornGear(e,P);const W=e.rig.w;let far=0,ok=[...e.rig.B].every(isFinite)&&P.length>=6;for(const p of P){const d=min(dist(p.p,W.pel),dist(p.p,W.che),dist(p.p,W.hea));if(!isFinite(d))ok=0;else far=max(far,d)}return[ok?1:0,+far.toFixed(2),P.length]};
  window.wet=(()=>{let b=null;for(let x=-300;x<300;x+=4)for(let z=-300;z<300;z+=4){const L=waterAt(x,z);if(L==null)continue;const d=L-terrainH(x,z);if(!b||d>b[3])b=[x,L,z,d]}return b})();0`);
  for (const lh of [0, 1]) for (const st of ['swimming', 'held', 'hanging']) {
    const r = JSON.parse(ev(`(()=>{const e=__h;e.ap={...e.ap,lh:${lh}};kit(e);e.tool={id:G.nid++,k:'revolver',ammo:5};e.life=100;e.state='ok';e.wsw=0;e.ground=true;e.vel=[0,0,0];refreshHold(e);const st='${st}';
      if(st=='swimming'){e.pos=[wet[0],wet[1]-wet[3],wet[2]];e.ground=true}else{e.pos=[40,terrainH(40,12)+(st=='held'?1.6:3),12];e.ground=false}
      let o=[1,0,0],sw=0;for(let i=0;i<120;i++){T0+=1/30;if(st=='swimming'){waterStep(e,1/30);if(e.wsw)swimFloat(e,1/30)}else{e.state=st=='held'?'held':'tree';e.st=(e.st||0)+1/30}sw=max(sw,e.wsw?1:0);e.rig.update(e,1/30,(x,z)=>surf(x,z,e.pos[1]+.4));gearStepView(e);const q=gearFar(e);o=[min(o[0],q[0]),max(o[1],i>30?q[1]:0),q[2]]}e.state='ok';return JSON.stringify([...o,sw])})()`));
    need(r[0] && r[1] < .75 && (st != 'swimming' || r[3]), `${st}, ${lh ? 'left' : 'right'} handed: whole, and nothing further than ${r[1]} m from the body (${r[2]} things)`);
  } }
if (bad.length) { console.error('FAILED: ' + bad.join('; ')); process.exit(1) } console.log('worn gear ok'); process.exit(0);
