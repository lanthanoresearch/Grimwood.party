// How much of everything there is (src/js/39c-amounts.js), counted in Node: for every land and every amount over
// several seeds the woods really hold that many weapons, ammunition, medical things, gear and lights, and that many
// buildings; None is none; each amount changes only its own; most lies at places and some out in the forest, on dry
// ground and never inside a tree; one kind switched off stays off; the lands are what they say (open or not, barns on
// farms); the same seed makes the same woods; a setup from before makes the same woods every time (new sums with the rock formations and the rifles).
// Usage: node scripts/test-amounts.mjs [seeds=3]
import {nodeWorld} from './lib-node-world.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const W = nodeWorld(), E = W.ev, NS = +(process.argv[2] || 3), LAND = JSON.parse(E('JSON.stringify(MAP_TYPES.map(m=>m[0]))'));
E(`gl=document;0`);
const N = lv => ({nb: lv, nw: lv, na: lv, nm: lv, ng: lv, nl: lv});
/* what lies in the old crates out in the woods (40b gunInCrate) is above the ground, in a box: that is where it belongs */
E(`window.__box=i=>GCRATES.some(c=>hypot(c.x-i.p[0],c.z-i.p[2])<.9);0`);
/* one woods: how many of each group, how many places, where they lie */
const count = (seed, o) => JSON.parse(E(`(()=>{const o=${JSON.stringify(o)};loadWorld('${seed}',o);const c={};let wild=0,bad=0,home=0;
 for(const g in AMT_G)c[g]=ITEMS.filter(i=>AMT_G[g].k[i.k]).length;
 for(const i of ITEMS){if(i.k=='stick'||i.id>=60000/* laid on a wagon, a table, a pickup's bed: 22e, 22f */)continue;const s=structAt(i.p[0],i.p[2])||REGL.find(r=>r.S&&hypot(r.x-i.p[0],r.z-i.p[2])<r.R+8);if(s||__box(i))home++;else{wild++;if(waterAt(i.p[0],i.p[2])!=null||rimDist(i.p[0],i.p[2])>-20||abs(i.p[1]-terrainH(i.p[0],i.p[2]))>.3)bad++;treesNear(i.p[0],i.p[2],t=>{if(hypot(t.x-i.p[0],t.z-i.p[2])<t.r)bad++})}}
 const S=REGL.filter(r=>r.S),k={};for(const r of S)k[r.t]=(k[r.t]||0)+1;
 return JSON.stringify({...c,nb:S.length,k,wild,home,bad,ids:new Set(ITEMS.map(i=>i.id)).size==ITEMS.length,sum:ITEMS.filter(i=>i.k!='map'&&i.k!='thg'&&!__box(i)).reduce((a,i)=>(a*31+i.id*7+round(i.p[0]*10)+round(i.p[2]*10))%1e9,7)})})()`));
const want = JSON.parse(E(`JSON.stringify(Object.fromEntries(Object.entries(AMT_G).map(([g,d])=>[g,AMT_X.map(x=>round(d.n*x))])))`)), G = Object.keys(want);
const nbs = LAND.map(() => []);
for (let m = 0; m < 5; m++) for (let lv = 0; lv < 5; lv++) {
  let off = 0, bad = 0, ids = true, wild = 0, home = 0; const nb = [];
  for (let s = 0; s < NS; s++) { const c = count('AMT' + s, {map: m, ...N(lv)}); for (const g of G) off = Math.max(off, Math.abs(c[g] - want[g][lv])); bad += c.bad; ids &&= c.ids; wild += c.wild; home += c.home; nb.push(c.nb); if (!lv && Object.keys(c.k).some(k => k != 'camp')) bad += 100 }
  nbs[m].push(nb.reduce((a, b) => a + b, 0) / NS);
  ok(off <= 1 && !bad && ids && (lv ? wild > 0 && wild / (wild + home) < .3 : wild + home == 0), `${LAND[m]}, ${E('AMT_N')[lv].toLowerCase()}: ${G.map(g => g + ' ' + want[g][lv]).join(', ')} (off by ${off} at most), ${(wild / NS).toFixed(0)} out in the forest, ${nbs[m][lv].toFixed(1)} buildings and places${bad ? ', BAD SPOTS ' + bad : ''}`);
}
for (let m = 0; m < 5; m++) ok(nbs[m][0] <= 6 && nbs[m].every((v, i) => !i || v > nbs[m][i - 1] * 1.25), `${LAND[m]}: more buildings with every step: ${nbs[m].map(v => v.toFixed(1)).join(', ')}`);

/* each its own: one at A lot or None, the others Normal */
for (const g of G) for (const lv of [0, 4]) { const c = count('ONE', {map: 1, ...N(2), [g]: lv}); ok(G.every(h => Math.abs(c[h] - want[h][h == g ? lv : 2]) <= 1), `only ${g} at ${E('AMT_N')[lv].toLowerCase()}: ${G.map(h => h + ' ' + c[h]).join(', ')}`) }
{ const a = count('ONE', {map: 1, ...N(3), nb: 0}), b = count('ONE', {map: 1, ...N(3), nb: 4}); ok(G.every(h => Math.abs(a[h] - b[h]) <= 1) && a.nb < 6 && b.nb > 30, `as many things without buildings as with a lot of them (${a.nb} and ${b.nb} places)`) }
{ const c = count('OFF', {map: 1, ...N(3), items: {shotgun: false, nvg: false}}); ok(E(`!ITEMS.some(i=>i.k=='shotgun'||i.k=='nvg')`) && Math.abs(c.nw - want.nw[3]) <= 1, 'a kind switched off stays off, and there are as many weapons all the same') }
ok(E(`loadWorld('AMMO0',{map:1,...${JSON.stringify({...N(2), na: 0})}}),ITEMS.filter(i=>GUNS[i.k]).every(i=>!i.ammo)&&!ITEMS.some(i=>AMMO_FOR[i.k])`), 'no ammunition: also none in the guns, and no night with the great gun');

/* the same woods every time; a setup from before as it always was (fixed numbers from the game before this;
   heat vision goggles and the crates came later and are left out of the sum) */
ok(count('SAME', {map: 3, ...N(3)}).sum == count('SAME', {map: 3, ...N(3)}).sum, 'the same seed and amounts: the same woods');
/* (the sums move when a release puts something new into every wood: the farms and the farmhouse, 2026-12-24) */
const old = {OLD1: [{map: 1, obj: 1, amt: 1, ammo: 2}], OLD2: [{map: 2, obj: 3, amt: 3, ammo: 3}], OLD3: [{map: 4, obj: 0, amt: 0, ammo: 0}]}, OLDSUM = [-987665562, -478656653, -904087907];
Object.entries(old).forEach(([s, [o]], i) => { const c = count(s, o); ok(c.sum == OLDSUM[i], `a setup from before makes the woods it always made (${s}: ${c.sum})`) });
ok(E(`JSON.stringify(amtUp({map:2,amt:3,obj:0,ammo:1,hard:2}))`) == '{"map":2,"hard":2,"nb":1,"na":1,"nl":4,"ng":4,"nm":4,"nw":4}', 'a saved setup from before in the new amounts: ' + E(`JSON.stringify(amtUp({map:2,amt:3,obj:0,ammo:1,hard:2}))`));

/* the lands are what they say: how much of the ground is open (12 m from any trunk), and what stands there */
const open = m => { let n = 0, o = 0; for (let s = 0; s < NS; s++) { const r = E(`(()=>{loadWorld('LAND${s}',{map:${m},...${JSON.stringify(N(2))}});let o=0,n=0;for(let k=0;k<900;k++){const a=hsh(k,1,901)*TAU,r=sqrt(hsh(k,2,902))*900,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null)continue;n++;let f=1;const i0=floor(x/TS),j0=floor(z/TS);for(let j=j0-3;j<=j0+3&&f;j++)for(let i=i0-3;i<=i0+3&&f;i++){const t=treeAt(i,j);if(t&&hypot(t.x-x,t.z-z)<12)f=0}o+=f}return o/n})()`); o += r; n++ } return o / n };
const O = [0, 1, 2, 3, 4].map(open), P = O.map((v, i) => LAND[i] + ' ' + (v * 100).toFixed(0) + '%').join(', ');
ok(O[0] < .03 && O[1] > .05 && O[1] < .16 && O[2] > .45 && O[3] > .16 && O[3] < .32 && O[4] > .38 && O[4] < .75, 'open ground: ' + P);
{ let b = 0, t = 0; for (let s = 0; s < NS; s++) { const c = count('BARN' + s, {map: 4, ...N(3)}); b += c.k.barn || 0; t += c.nb } ok(b / t > .3, `Farmland: barns are what stands there (${b} of ${t} places)`) }
/* Farmland is fields: most of the land is worked, every kind of field is there, you start in one with a barn close by and
   corn beyond it, no crop stands in water or on a trail, and no tree in a field but those of its rows and orchards */
for (let s = 0; s < NS; s++) {
  const r = JSON.parse(E(`(()=>{loadWorld('FARM${s}',{map:4,...${JSON.stringify(N(2))}});const k={};let n=0,tr=0,bad=0,crop=0;for(let i=0;i<3000;i++){const a=hsh(i,1,903)*TAU,r=sqrt(hsh(i,2,904))*(WR-60),x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null)continue;n++;const f=fieldAt(x,z).k;k[f]=(k[f]||0)+1}
   for(let j=-60;j<60;j++)for(let i=-60;i<60;i++){const t=treeAt(i,j);if(!t)continue;const F=fieldAt(t.x,t.z);if(F.k&&F.k!=6&&F.e>3)tr++}
   for(let j=-5;j<5;j++)for(let i=-5;i<5;i++)for(const o of tile(i,j).o)if(o[0]>8){crop++;if(waterAt(o[1],o[3])!=null||maskAt(o[1],o[3],0)>.4||abs(o[2]-terrainH(o[1],o[3]))>.5)bad++}
   const b=REGL.filter(r=>r.t=='barn').map(r=>hypot(r.x,r.z)).sort((a,b)=>a-b)[0];return JSON.stringify({k,n,tr,bad,crop,b,home:fieldAt(0,0).k,hay:PROPS.filter(p=>p.k=='hay').length,scare:PROPS.filter(p=>p.k=='scare').length})})()`));
  const wood = (r.k[0] || 0) / r.n; ok(wood < .5 && [1, 2, 3, 4, 5].every(k => r.k[k] > 20) && r.home == 2 && r.b < 110 && !r.tr && !r.bad && r.crop > 2000 && r.hay > 40 && r.scare > 3, `Farmland FARM${s}: ${(100 - wood * 100).toFixed(0)}% fields (${JSON.stringify(r.k)}), a barn ${r.b.toFixed(0)} m from the start, ${r.crop} plants near it (${r.bad} badly placed), ${r.tr} stray trees, ${r.hay} bales`);
}
ok(E(`loadWorld('X',{map:3,...${JSON.stringify(N(2))}}),!FLD.on&&!fieldAt(5,5).k`), 'no fields on the other lands');
console.log(fails ? fails + ' failed' : 'amounts ok'); process.exit(fails ? 1 : 0);
