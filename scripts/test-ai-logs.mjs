// AI hunters walk over fallen river logs and footbridges instead of getting stuck at them (docs/work/ai.md).
// In Node (scripts/lib-node-sim.mjs): a hunter is put at 6 places round each end of every log and footbridge of a wood
// (straight before it, behind it to either side, right beside its end, beside it a step further on) and sent 22 m past
// the far end. Every trip is printed with how it went, and a failure with where it ended and why.
// What counts: a trip from a place you can stand to a place legs can get to. Checked, never assumed:
//   rescue       the start is in water that takes you off your feet, or a bank you slide down into it: that is about
//                getting out of a river, not about crossing it (run and printed, and counted apart)
//   no way       no way for legs exists at all, by a flood over the ground from the goal back to the start
// Usage: node scripts/test-ai-logs.mjs [seeds=3,4,5] [all] [part=0/3] [only=log|bridge|<crossing number>] [from=<0-5>] [dir=0|1]
//        [secs=75] [trace=5]
//   without arguments: the short run of the release gate, two of the six places at each end, others at the next.
//   all: all six. part=i/n: every n-th crossing from the i-th (to run parts side by side). trace=n: how it goes every n s.
import {nodeSim} from './lib-node-sim.mjs';
const O = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a, 1] : [a.slice(0, i), a.slice(i + 1)] }));
const SEEDS = String(O.seeds || '3,4,5').split(',').map(Number), [PI_, PN] = (O.part || '0/1').split('/').map(Number), SECS = +(O.secs || 75);
const SHORT = process.argv.length < 3;
const PLACES = [[-6, 0], [-3, 5], [-3, -5], [0, 2.5], [0, -2.5], [1.5, 1.6]];
const cpu = () => (process.cpuUsage().user / 1e6).toFixed(1);
const N = {ok: 0, bad: 0, rescue: 0, 'no way': 0}, NB = {rescue: 0, 'no way': 0}, t00 = Date.now();
let num = -1, steep = 0;
for (const seed of SEEDS) {
  const S = nodeSim({seed, land: 1, ai: 1, monsters: 0, hunters: 2, rand: 1}), E = S.ev;
  E(`{const me=G.me;me.pos=[0,-400,0];me.state='dead';me.out=1;G.items.length=0;globalThis.__GO=null;
    modeAI=(e,A,I)=>{if(!__GO||e.id!=__GO.id)return false;A.why='task';if(__GO.wait)return true;go(e,I,__GO.T,dist2(__GO.T,e.pos)>30&&e.en>30,1.1);return true};
    /* (bodies are posed now and then only while they are on their feet: most of the time a trip takes went into that) */
    const up=Rig.prototype.update;let nf=0;Rig.prototype.update=function(e,...a){if(e!==me&&(e.state!='ok'||nf++%8==0))up.call(this,e,...a)};
    /* the places legs can get to C from (a flood backwards from it, .7 m cells): grades a person climbs, water an AI may cross */
    globalThis.__flood=(C,R)=>{const s=.7,n=ceil(R/s),W=2*n+1,seen=new Uint8Array(W*W),Y=new Float32Array(W*W).fill(NaN),bad=new Uint8Array(W*W),e={pos:[0,0,0],ai:{},ap:null};
      const y=(i,j)=>{const k=j*W+i;if(Y[k]!==Y[k]){const x=C[0]+(i-n)*s,z=C[2]+(j-n)*s;Y[k]=surf(x,z,terrainH(x,z)+3);const c=collide([x,Y[k],z],.3);bad[k]=hypot(c[0]-x,c[2]-z)>.35||wBad(e,x,z)>.7||worldAvoid(x,z)?1:0}return Y[k]};
      const at=(x,z)=>[round((x-C[0])/s)+n,round((z-C[2])/s)+n],inn=(i,j)=>i>=0&&j>=0&&i<W&&j<W;
      const L=RLOGS.map(l=>({a:l.a,b:l.b})),q=[[n,n]];seen[n*W+n]=1;y(n,n);
      const put=(i,j)=>{if(inn(i,j)&&!seen[j*W+i]){y(i,j);if(!bad[j*W+i]){seen[j*W+i]=1;q.push([i,j])}}};
      while(q.length){const[i,j]=q.pop(),h=y(i,j),x=C[0]+(i-n)*s,z=C[2]+(j-n)*s;
        for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&inn(i+a,j+b)&&!seen[(j+b)*W+i+a]){const d=hypot(a,b)*s,h2=y(i+a,j+b);if(h-h2<max(.62,.95*d)&&h2-h<2.5)put(i+a,j+b)}
        for(const l of L)for(const[p,o]of[[l.a,l.b],[l.b,l.a]])if(hypot(p[0]-x,p[2]-z)<1.3){const u=norm([o[0]-p[0],0,o[2]-p[2]]);for(const k of[0,.7])put(...at(o[0]+u[0]*k,o[2]+u[2]*k))}}
      return(x,z)=>{const[i,j]=at(x,z);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(inn(i+a,j+b)&&seen[(j+b)*W+i+a])return true;return false}};
    /* why it is not getting on: where it is, its plan, and what each way steer() could take is blocked by */
    globalThis.__why=()=>{const e=__H,A=e.ai,X=A.wx,f=v=>v.toFixed(1),T=X&&!X.none?X.in?wLineAhead(e.pos,X.a,X.b):X.p||X.a:__GO.T,D=A.dto?A.dto.p:T,a=atan2(D[0]-e.pos[0],D[2]-e.pos[2]),y0=e.pos[1];
      const pr=[0,.6,-.6,1.2,-1.2,2.2,-2.2].map(o=>{let w='.';for(const d of[2.3,1.1]){const x=e.pos[0]+sin(a+o)*d,z=e.pos[2]+cos(a+o)*d;if(surf(x,z,y0)-y0>.6*max(1,d/1.2))w='step';treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<t.r+.45)w='tree'});if(propHit([x,y0+.35,z],.2,y0))w='prop';if(worldAvoid(x,z,y0))w='drop';if(wAvoid(e,x,z))w='water'}return w}).join(' ');
      const ol=X&&X.a?wOnLine(e.pos,X.a,X.b):null;
      return'at '+e.pos.map(f)+' '+e.state+(e.wsw?' swimming':'')+(e.wL!=null?' water '+f(e.wd)+' m, '+f(e.wspd||0)+' m/s':'')+', grade '+f(hypot(...slopeAt(e.pos[0],e.pos[2])))+(X?X.none?', plan: none':X.bank?', plan: along the bank':', plan: '+(X.nar?'narrow ':'')+X.a.map(Math.round)+' > '+X.b.map(Math.round)+(X.in?' on it':'')+' back '+(X.off||0)+(ol?' (along '+f(ol[0])+'/'+f(ol[2])+' beside '+f(ol[1])+')':''):', no plan')+(A.dto?', detour '+A.dto.p.map(f):'')+', '+f(dist2(__GO.T,e.pos))+' m to go, ahead 0 .6 -.6 1.2 -1.2 2.2 -2.2: '+pr}}0`);
  const L = JSON.parse(E(`JSON.stringify([...RLOGS.map(l=>['log',l.a,l.b,l.r]),...SPANS.filter(S=>S.R&&spOpen(S)).map(S=>['bridge',...spEnds(S,.6),0,S.k+(S.brk?' '+S.brk:'')])])`));
  for (const [k, a, b, r, how] of L) {
    num++;
    if (O.only && O.only != k && O.only !== String(num) || num % PN != PI_) continue;
    for (const f of [0, 1]) {
      if (O.dir && +O.dir != f) continue;
      const A = f ? b : a, B = f ? a : b, d = Math.hypot(B[0] - A[0], B[2] - A[2]), ux = (B[0] - A[0]) / d, uz = (B[2] - A[2]) / d, q = [B[0] + ux * 22, B[2] + uz * 22];
      const head = `seed ${seed} ${k} ${num}${how ? ' (' + how + ')' : ''} ${A.map(Math.round)} dir ${f}`;
      /* (a goal in water or over the rim is nowhere to send anyone) */
      if (!E(`!worldAvoid(${q},null)&&!wQ(${q})&&rimDist(${q})<-30`)) { console.log(`--   ${head}: no dry ground 22 m past the far end`); continue }
      /* (nor one on a hillside steeper than anyone walks up: that is about climbing, not about crossing) */
      { const g = E(`hypot(...slopeAt(${q}))`); if (g > .9) { steep++; console.log(`--   ${head}: the goal is on a hillside of grade ${g.toFixed(1)}`); continue } }
      let fl = 0;
      for (const [pi, [al, sd]] of PLACES.entries()) {
        if (O.from && +O.from != pi || SHORT && (pi + num * 2 + f) % 3) continue;
        const p = [A[0] + ux * al - uz * sd, A[2] + uz * al + ux * sd];
        if (!E(`rimDist(${p})<-30`)) continue;
        S.rand(num * 100 + f * 10 + pi);
        E(`{const h=hunters().find(x=>x.ai);h.pos=[${p[0]},surf(${p},500),${p[1]}];h.vel=[0,0,0];h.wv=[0,0];h.sv=[0,0];h.state='ok';h.bal=0;h.wsw=0;h.wL=null;h.wclb=null;h.liftY=null;h.tired=false;h.brth=null;h.life=h.maxLife||100;h.en=100;h.ground=true;
          for(const k of['wx','dto','goal','nogo','wdg','wtr','wsh','nw','wno'])h.ai[k]=null;h.ai.wok=0;h.ai.wsok=0;h.ai.unst=0;h.ai.stT=0;h.ai.wck=0;h.ai.gt=G.t+1e4;__GO={id:h.id,wait:1,T:[${q[0]},surf(${q},500),${q[1]}]};globalThis.__H=h}0`);
        /* a second and a half standing still: do the feet hold here? */
        const bad0 = E(`wBad(__H,${p})>=.3`); S.step(45);
        let cls = bad0 || E(`__H.wL!=null&&(__H.wsw||__H.state!='ok'||wBad(__H,__H.pos[0],__H.pos[2])>=.3)`) ? 'rescue' : '';
        E('__GO.wait=0;0');
        let t = 0, got = 0, wet = 0; const from = E('__H.pos.map(v=>v.toFixed(1))+""');
        while (t < SECS) {
          S.step(30); t++;
          if (E('__H.wL!=null&&__H.wd>.5')) wet++;
          if (O.trace && t % (+O.trace) == 0) console.log(`  ${t} s ${E('__why()')}`);
          if (E('dist2(__H.pos,__GO.T)<3')) { got = 1; break }
        }
        /* not there: was there a way at all? (the flood takes seconds, and a trip that got there has shown one) */
        if (!got && !cls) { if (!fl) fl = E(`globalThis.__fl=__flood([${q[0]},0,${q[1]}],70);1`); if (!E(`__fl(${p})`)) cls = 'no way' }
        if (cls) { N[cls]++; if (!got) NB[cls]++ } else N[got ? 'ok' : 'bad']++;
        console.log(`${got ? 'ok  ' : cls ? '(no)' : 'BAD '} ${cls ? '[' + cls + '] ' : ''}${head} from ${al},${sd}: ${got ? 'there in ' : 'not there in '}${t} s, in water ${wet} s${got ? '' : ', started ' + from + (r ? ', log r ' + r.toFixed(2) : '') + ', ' + E('__why()')}`);
      }
    }
  }
}
console.log(`${N.ok + N.bad} trips, ${N.bad} not there in ${SECS} s; not counted: ${N.rescue} rescues (${NB.rescue} not there), ${N['no way']} with no way for legs (${NB['no way']} not there), ${steep} goals on hillsides too steep; ${Math.round((Date.now() - t00) / 1000)} s (${cpu()} s of processor)`);
process.exit(N.bad ? 1 : 0);
