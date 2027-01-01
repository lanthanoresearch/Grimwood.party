// No place and no thing half in the ground or hanging over it (owner: "a whole camp and stuff is into the ground because the ground is a
// hill"; src/js/22g-stand.js), in 30 woods on all five lands, two at a time; a night with the older mark is the wood it was; which
// mark the host gives; a silo's ground is level; what is left out is nowhere. Under a minute. node scripts/test-places-ground.mjs [sums]
import {groundRun, jobsOf, wood} from './qa-places-ground.mjs';
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const S = nodeSim({seed: 'STAND', rand: 5}), E = S.ev, J = s => S.json(s);
E(`globalThis.__land=(code,o)=>{chunks.clear();tiles.clear();GONE.clear();reseed(codeSeed(code));buildRegions(landOf(o),mapOf(o),objOf(o),amtLv(o,'nb'),densOn(o),o.dens|0);itemsFor(o)};
 globalThis.__sum=()=>{let h=7;const a=v=>{h=(Math.imul(h,31)+round(v*100))|0},t=s=>{for(const c of s)h=(Math.imul(h,31)+c.charCodeAt(0))|0};for(const r of REGL){t(r.t);a(r.x);a(r.z);a(r.yaw);if(r.S)a(r.h)}for(const i of ITEMS){t(i.k);for(const v of i.p)a(v)}for(const p of PROPS){t(p.k);a(p.x);a(p.y);a(p.z);for(const v of p.q)a(v)}for(const q of TRAILS)for(const p of q.pts)a(p[0]);for(let i=0;i<700;i++)a(terrainH(cos(i*2.4)*i*1.5,sin(i*2.4)*i*1.5));return h};0`);
const OLD = [['OLDA', 1, 2], ['OLDB', 3, 4], ['OLDC', 4, 3], ['OLDD', 2, 0], ['OLDE', 0, 1]], sums = OLD.map(j => { E(`__land('${j[0]}',${JSON.stringify(wood(j, 1))});0`); return E('__sum()') });
if (process.argv[2] == 'sums') { console.log(JSON.stringify(sums)); process.exit(0) }
/* (the same for mark 2, the first that stands on its ground: a page from Dec 31 in the lobby, and everybody makes its woods) */
const two = OLD.map(j => { E(`__land('${j[0]}',${JSON.stringify(wood(j, 2))});0`); return E('__sum()') }), WAS2 = [697439188,-1581754566,1903246891,2021159723,-1842089544] /* (new on Jan 1: rifles among the loot, and the legendary finds as one setting: without the finds the sums are what they were) */;
if (process.argv[2] == 'sums2') { console.log(JSON.stringify(two)); process.exit(0) }
ok(two.join() == WAS2.join(), `and with mark 2 what it was with that (${two})`);
const WAS = [1116283458,873854666,1218331856,-90845761,-859069931];
ok(sums.join() == WAS.join(), `with the mark of before a wood is what it was, to the last thing (${sums})`);
/* ---- every thing in every wood ---- */
const J_ = jobsOf(2, [0, 2, 3], 'TG'), R = await groundRun(J_, 3), pl = R.filter(r => r[1]), th = R.filter(r => !r[1] && !/^item/.test(r[0])), it = R.filter(r => /^item/.test(r[0])), say = L => L.slice(0, 6).map(r => `; ${r[0]} at ${r[2]},${r[3]} in ${r[4]} over ${r[5]} (seed ${r[9]})`).join('');
const off = (L, a, b) => L.filter(r => r[4] > a || r[5] > b), P = off(pl, .06, .06), fence = r => /^fence/.test(r[0]), T = off(th.filter(r => !fence(r)), .2, .11), F = off(th.filter(fence), .32, .1), I = it.filter(r => r[4] > .05);
ok(pl.length > 1000 && !P.length, `${pl.length} camps, lamps, wrecks, huts, houses and barns in ${J_.length} woods: none more than 6 cm in the ground or over it${say(P)}`);
ok(th.length > 5000 && !T.length, `${th.length} things that stand about: none more than 20 cm in the ground or 10 over it${say(T)}`);
ok(!F.length, `fences: no post hangs, no hump over the lower rail${say(F)}`); ok(!I.length, `${it.length} things to be found on the ground: none in it${say(I)}`);
/* ---- the ground they walk on, what is left out, the mark ---- */
const r = J(`(()=>{const o=${JSON.stringify(wood(['x', 1, 3], 3))};let silo=0,n=0,off=0,all=0,lit=0,walk=0,led=0,ends=0;for(const c of['STA','STB','STC']){__land(c,o);for(const p of SILOS){n++;for(let i=0;i<16;i++)silo=max(silo,abs(terrainH(p.x+sin(i)*3.6,p.z+cos(i)*3.6)-p.y))}
  all+=PROPS.length;off+=PROPS.filter(p=>p.off).length;for(const p of PROPS)if(p.off&&(PLIGHTS.includes(p)||propsAt(p.x,p.z).includes(p)||p.loot))lit++;
  /* round every place, twelve ways out: no bank that was not in the land */for(const r of REGL)if(r.S&&!HOUSE[r.t])for(let i=0;i<12;i++){let y=r.h;for(let m=0;m<34;m+=2){const x=r.x+sin(i/12*TAU)*m,z=r.z+cos(i/12*TAU)*m,h=terrainH(x,z);if(m>1&&abs(h-y)>2.2&&abs(h-y)>1.3*abs(hFeat(x,z)-hFeat(r.x+sin(i/12*TAU)*(m-2),r.z+cos(i/12*TAU)*(m-2))))walk++;y=h}}
  for(const t of TRAILS)if(!t.xs)for(const p of[t.pts[0],t.pts[t.pts.length-1]]){ends++;if(hypot(p[0],p[1])<1||REGL.some(r=>r.S&&hypot(r.x-p[0],r.z-p[1])<1)||PONDS.some(q=>hypot(q.x+q.R+6-p[0],q.z-p[1])<1))led++}}return{silo,n,off,all,lit,walk,led,ends}})()`);
ok(r.n > 3 && r.silo < .1, `${r.n} silos on level ground (at worst ${r.silo.toFixed(2)} m off)`);
ok(r.off < r.all * .02 && !r.lit, `${r.off} of ${r.all} things left out where nothing could stand, and nothing of them stays (${r.lit})`);
ok(!r.walk, `no bank round any of them that one cannot walk up (${r.walk})`); ok(r.led == r.ends, `every old trail still ends where it led to (${r.led} of ${r.ends})`);
const m = J(`(()=>{const P0=LB.players,s0=LB.solo;LB.solo=false;const c=(...d)=>{LB.players=[{id:Net.id,pid:'me',name:'Me',ap:{},role:'h',dn:DENS_V},...d.map((dn,i)=>({id:'p'+i,pid:'p'+i,name:'P'+i,ap:{},role:'h',dn}))];return castNight().setup.opt.dens||0},r=[c(),c(3),c(3,2),c(3,1),c(3,undefined)];LB.players=P0;LB.solo=s0;return[r.join(),[{nb:2,dens:3},{nb:0,dens:3},{nb:2,dens:2},{nb:0,dens:2},{nb:2,dens:1},{nb:0,dens:1},{}].map(densNeed).join()]})()`);
ok(m[0] == '4,3,2,1,0' && m[1] == '3,3,2,2,1,0,0', `the host marks the night with what every page there can make (${m[0]}), and a page that cannot make it waits for the next (${m[1]})`);
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
