// The edge of the world is a cliff all the way round (owner message 129): for every map type and a number of seeds, in
// 360 directions, nobody can walk past the rim without a drop of at least 30 m within a few metres, no slope leads down,
// and no tree, rock, log or prop hangs in the air out there. Runs in Node, no browser.
// Usage: node scripts/test-edge.mjs [seeds=20] [from=0]
import {nodeWorld} from './lib-node-world.mjs';
const arg = (k, d) => +((process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d);
const W = await nodeWorld(), N = arg('seeds', 20), F = arg('from', 0);
let bad = 0;
for (let s = F; s < F + N; s++) for (let map = 0; map < 5; map++) {
  const r = W.ev(`(()=>{reseed(codeSeed('EDGE${s}'));buildRegions(${s % 3},${map});applyOpts({});
    /* the highest ground within a slab's inner reach */const rimTop=(x,z)=>{const d=hypot(x,z);return max(terrainH(x,z),terrainH(x*(1-.8/d),z*(1-.8/d)))};
    const B=[];let minDrop=1e9,maxRun=0,lipLo=1e9,lipHi=-1e9,hang=0,trees=0,rocks=0;
    for(let i=0;i<360;i++){const a=(i+.5)/360*TAU,c=cos(a),s=sin(a),R=rimR(c*WORLD_R,s*WORLD_R);
      /* the lip: the last ground before it falls 7 m or more within the next metre and a half */
      let lip=null,lh=0;for(let e=-9;e<14&&lip==null;e+=.25){const h=terrainH(c*(R+e),s*(R+e));if(h-terrainH(c*(R+e+1.5),s*(R+e+1.5))>7){lip=e;lh=h}}
      if(lip==null){B.push([i,'no lip']);continue}
      const in8=terrainH(c*(R-8),s*(R-8));lipLo=min(lipLo,lh);lipHi=max(lipHi,lh);
      /* how far out it takes to have fallen 30 m */
      let run=0;while(run<20&&lh-terrainH(c*(R+lip+run),s*(R+lip+run))<30)run+=.25;maxRun=max(maxRun,run);if(run>6)B.push([i,'ramp '+run]);
      let lo=1e9;for(let e=lip+7;e<lip+80;e+=1){const d=lh-terrainH(c*(R+e),s*(R+e));lo=min(lo,d)}minDrop=min(minDrop,lo);{const e=lip+3,p=[c*(R+max(e,1)),0,s*(R+max(e,1))];p[1]=terrainH(p[0],p[2]);if(!worldEdgeKill(p)&&!worldEdgeKill([c*(R+lip+7),terrainH(c*(R+lip+7),s*(R+lip+7)),s*(R+lip+7)]))B.push([i,'you live on down there']);if(worldEdgeKill([c*(R+lip-.3),terrainH(c*(R+lip-.3),s*(R+lip-.3)),s*(R+lip-.3)]))B.push([i,'you die on the lip'])}if(lo<30)B.push([i,'shallow '+lo.toFixed(1)+' lip '+lip]);
      /* nowhere to stand in the face before the fall is a death (9 m, worldEdgeKill): never two gentle steps in a row there */
      let flat=0;for(let e=lip;e<lip+16;e+=.5){const h=terrainH(c*(R+e),s*(R+e)),d=lh-h;if(d<3||d>11)continue;if(h-terrainH(c*(R+e+.5),s*(R+e+.5))<.4){if(++flat>1){B.push([i,'shelf at '+d.toFixed(1)]);break}}else flat=0}}
    /* leaning trees, slabs and boulders */let slabs=0,lean=0;
    /* things near the rim stand on or in the ground */
    const seen=new Set();for(let i=0;i<360;i++){const a=i/360*TAU,R=rimR(cos(a)*WORLD_R,sin(a)*WORLD_R);for(const o of[-50,0,40]){const cx=floor(cos(a)*(R+o)/CH),cz=floor(sin(a)*(R+o)/CH),k=cx*4096+cz;if(seen.has(k))continue;seen.add(k);const q=chunk(cx,cz);
      for(const t of q.trees){const e=rimDist(t.x,t.z);if(e>-12){trees++;if(t.tl>.2)lean++;const w=qTree(t),up=[2*(w[0]*w[1]-w[3]*w[2]),0,2*(w[1]*w[2]+w[3]*w[0])];if(t.tl>.2&&up[0]*t.x+up[2]*t.z<=0)B.push(['leans in',e.toFixed(1)])}if(e>-20){let lo=1e9;for(let w=0;w<8;w++)lo=min(lo,terrainH(t.x+cos(w)*t.r,t.z+sin(w)*t.r));if(t.y>lo+1.2){hang++;B.push(['tree',e.toFixed(1),(t.y-lo).toFixed(1)])}}}
      for(const r of q.rocks){const e=rimDist(r.x,r.z);if(e>-6)rocks++;if(e>-14&&r.y>rimTop(r.x,r.z)+.3){hang++;B.push(['rock',e.toFixed(1),(r.y-terrainH(r.x,r.z)).toFixed(1)])}}
      if(q.rim){slabs+=q.rim.rocks.length+q.rim.roots.length;for(const r of q.rim.rocks){/* wedged in: its middle, or its inner half, is inside the rock */const d=hypot(r.x,r.z),m=max(r.k[0],r.k[2])*.7;if(terrainH(r.x*(1-m/d),r.z*(1-m/d))<r.y-.5){hang++;B.push(['boulder hangs',rimDist(r.x,r.z).toFixed(1),(r.y-terrainH(r.x*(1-m/d),r.z*(1-m/d))).toFixed(1)])}}}
      for(const l of q.logs){for(const p of[l.a,l.b])if(rimDist(p[0],p[2])>-14&&p[1]>terrainH(p[0],p[2])+3){hang++;B.push(['log',rimDist(p[0],p[2]).toFixed(1)])}}
      for(const p of q.props)if(rimDist(p.x,p.z)>-6){hang++;B.push(['prop',p.k])}}}
    chunks.clear();return JSON.stringify({minDrop,maxRun,lipLo,lipHi,hang,trees,lean,slabs,rocks,bad:B.length,B:B.slice(0,6)})})()`);
  const j = JSON.parse(r); bad += j.bad;
  console.log((j.bad ? 'BAD ' : 'ok  ') + `seed ${s} map ${map} drop>=${j.minDrop.toFixed(0)} run<=${j.maxRun} lip ${j.lipLo.toFixed(0)}..${j.lipHi.toFixed(0)} trees ${j.trees} (${j.lean} lean) dressing ${j.slabs} rocks ${j.rocks}` + (j.bad ? ' ' + j.bad + ' ' + JSON.stringify(j.B) : ''));
}
console.log(bad ? `FAILED: ${bad}` : 'edge ok'); process.exit(bad ? 1 : 0);
