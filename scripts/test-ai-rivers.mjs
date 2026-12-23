// AI people always get where they are going, rivers or not (docs/work/ai.md; owner: "AI players never get stuck").
// In Node (scripts/lib-node-sim.mjs): one AI hunter, nothing else in the woods, is sent again and again from one bank of
// a river to a place well over on the other side (and from the water's edge, already wading, and from far along the
// river, where the straight way runs beside it), the way the Objectives task sends the nearest two to a radio or a
// car. Each trip must end at the place, in good time for the walk; the times are printed.
// Usage: node scripts/test-ai-rivers.mjs [seeds=3,4] [trips per river=5] [only trip number n]
import {nodeSim} from './lib-node-sim.mjs';
const SEEDS = (process.argv[2] || '3,4').split(',').map(Number), TRIPS = +(process.argv[3] || 5), ONLY = process.argv[4] == null ? -1 : +process.argv[4];
let fails = 0, steep = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
for (const seed of SEEDS) {
  const S = nodeSim({seed, land: 1, ai: 1, monsters: 0, hunters: 2, rand: 1});
  const E = S.ev;
  /* the hunter goes where it is told (in place of the Objectives task, which is where 50-ai asks for it) and nothing
     else gets in: the player far off and out of it, no items to fetch */
  E(`{const me=G.me;me.pos=[0,-400,0];me.state='dead';me.out=1;G.items.length=0;
    globalThis.__GO=null;modeAI=(e,A,I)=>{if(!__GO||e.id!=__GO.id)return false;A.why='task';go(e,I,__GO.T,dist2(__GO.T,e.pos)>30&&e.en>30,1.1);return true}}0`);
  const n = E('RIVERS.length');
  if (!n) { console.log(`seed ${seed}: no river`); continue }
  /* trips: [kind, start, target], all on dry open ground inside the rim, the target over the river */
  const trips = JSON.parse(E(`(()=>{let s=${seed * 7919 + 13};const R=()=>(s=(s*16807)%2147483647)/2147483647;const out=[];
    const dry=(x,z)=>!wQ(x,z)&&!worldAvoid(x,z)&&rimDist(x,z)<-40&&!wQ(x+3,z)&&!wQ(x-3,z)&&!wQ(x,z+3)&&!wQ(x,z-3);
    const at=(Rv,i,sd,d)=>{const nx=-Rv.TZ[i],nz=Rv.TX[i],w=Math.max(Rv.WL[i],Rv.WR[i]);return [Rv.X[i]+nx*sd*(w+d),Rv.Z[i]+nz*sd*(w+d)]};
    for(const Rv of RIVERS)for(let k=0,tries=0;k<${TRIPS}&&tries<400;tries++){
      const kind=['bank','edge','along'][k%3],i=40+Math.floor(R()*(Rv.n-80)),sd=R()<.5?1:-1;
      const a=kind=='edge'?at(Rv,i,sd,-1.2):at(Rv,i,sd,10+R()*25);
      const j=Math.max(5,Math.min(Rv.n-6,kind=='along'?i+(R()<.5?-1:1)*(25+Math.floor(R()*20)):i+Math.floor((R()-.5)*30))),b=at(Rv,j,-sd,40+R()*90);
      if((kind!='edge'&&!dry(a[0],a[1]))||(kind=='edge'&&(!wQ(a[0],a[1])||wBad({pos:[a[0],0,a[1]],ai:{}},a[0],a[1])>.3))||!dry(b[0],b[1]))continue;
      out.push([kind,[a[0],surf(a[0],a[1],500),a[1]],[b[0],surf(b[0],b[1],500),b[1]]]);k++}
    return JSON.stringify(out)})()`));
  for (const [n, [kind, a, b]] of trips.entries()) {
    if (ONLY >= 0 && ONLY != n) continue;
    S.rand(n);   // the same trip every time, whichever ran before it
    const D = Math.hypot(b[0] - a[0], b[2] - a[2]);
    E(`{const h=hunters().find(x=>x.ai);h.pos=${JSON.stringify(a)};h.vel=[0,0,0];h.state='ok';h.life=h.maxLife||100;h.en=100;for(const k of['wx','dto','goal','nogo','wdg','wtr','wsh','nw','wno'])h.ai[k]=null;h.ai.wok=h.ai.wsok=h.ai.unst=0;h.ai.gt=G.t+1e4;__GO={id:h.id,T:${JSON.stringify(b)}};globalThis.__H=h}0`);
    /* in good time: four times the straight walk at a stroll, and two minutes to find the way over */
    const lim = 120 + D / 1.4 * 1.6;
    let t = 0, got = false, wet = 0;
    while (t < lim) { S.step(30); t += 1; if (E('__H.wL!=null')) wet++; if (process.env.TRACE && t % +process.env.TRACE == 0) console.log(t, E(process.env.WHY || `__H.pos.map(v=>v.toFixed(1))+' '+__H.state+' '+(__H.wsw?'swimming ':'')+JSON.stringify(__H.ai.wx,(k,v)=>k=='R'?0:typeof v=='number'?+v.toFixed(1):v)`)); if (E(`dist2(__H.pos,__GO.T)<4`)) { got = true; break } }
    const where = E(`__H.pos.map(Math.round).join(',')`);
    /* not there: is there a way for legs at all? A search over the real ground from the goal back (nothing steeper than a
       person can climb or stand on, 42b-ground SLOPE.h; water does not count against it) to where they started or ended up,
       60 m wider than the trip on every side. If there is none, it is a hilltop nobody can walk to, and says nothing about rivers */
    if (!got && !E(`(()=>{const D=1.5,b=${JSON.stringify(b)},a=${JSON.stringify(a)},p=__H.pos,x0=Math.min(a[0],b[0],p[0])-60,x1=Math.max(a[0],b[0],p[0])+60,z0=Math.min(a[2],b[2],p[2])-60,z1=Math.max(a[2],b[2],p[2])+60,K=(i,j)=>(i+500)*1000+j+500,seen=new Set([K(0,0)]),H=new Map(),
      h=(i,j)=>{const k=K(i,j);let v=H.get(k);if(v===undefined){const x=b[0]+i*D,z=b[2]+j*D,g=slopeAt(x,z);v=x<x0||x>x1||z<z0||z>z1||Math.hypot(g[0],g[1])>SLOPE.h.slide-.1&&Math.abs(i)+Math.abs(j)>2?null:terrainH(x,z);H.set(k,v)}return v},q=[[0,0]];
      for(let n=0;n<q.length;n++){const [i,j]=q[n],y=h(i,j),x=b[0]+i*D,z=b[2]+j*D;if(Math.hypot(x-p[0],z-p[2])<3||Math.hypot(x-a[0],z-a[2])<4)return true;for(let c=-1;c<=1;c++)for(let d=-1;d<=1;d++){if(!c&&!d)continue;const k=K(i+c,j+d);if(seen.has(k))continue;const y2=h(i+c,j+d);if(y2==null||(y-y2)/D/Math.hypot(c,d)>SLOPE.h.climb-.08)continue;seen.add(k);q.push([i+c,j+d])}}return false})()`)) { console.log(`--   seed ${seed}, to ${b.map(Math.round).join(',')}: a hilltop too steep to climb from this side, not counted`); steep++; continue }
    ok(got, `seed ${seed}, from ${kind == 'edge' ? 'the water\'s edge' : kind == 'along' ? 'along the river' : 'a bank'} ${a.map(Math.round).join(',')} to ${b.map(Math.round).join(',')} (${Math.round(D)} m straight): ${got ? 'there in ' + t + ' s' : 'not there after ' + Math.round(lim) + ' s, at ' + where + ', ' + E('__H.ai.why')}, ${wet} s in water`);
  }
}
if (steep > 2) { fails++; console.log('FAIL too many goals nobody can walk to: ' + steep) }
console.log(fails ? fails + ' FAILED' : 'all ok');
process.exit(fails ? 1 : 0);
