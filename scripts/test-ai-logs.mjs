/* every river log and footbridge of a few woods: from 6 places round its near end, over it to the far side */
const [root, seeds = '3,4,5'] = process.argv.slice(2);
const {nodeSim} = await import(root + '/scripts/lib-node-sim.mjs');
let bad = 0, n = 0, wetN = 0;
for (const seed of seeds.split(',').map(Number)) {
  const S = nodeSim({seed, land: 1, ai: 1, monsters: 0, hunters: 2}), E = S.ev;
  E(`{const me=G.me;me.pos=[0,-400,0];me.state='dead';me.out=1;G.items.length=0;globalThis.__GO=null;modeAI=(e,A,I)=>{if(!__GO||e.id!=__GO.id)return false;A.why='task';go(e,I,__GO.T,dist2(__GO.T,e.pos)>30&&e.en>30,1.1);return true}}0`);
  const L = JSON.parse(E(`JSON.stringify([...RLOGS.map(l=>['log',l.a,l.b]),...RCROSS.filter(c=>c.t=='bridge').map(c=>{const i=min(c.R.n-2,max(0,floor(c.s/RSTEP))),nx=-c.R.TZ[i],nz=c.R.TX[i];return ['bridge',[c.x+nx*5,0,c.z+nz*5],[c.x-nx*5,0,c.z-nz*5]]})])`));
  for (const [k, a, b] of L) for (const f of [0, 1]) for (const [al, sd] of [[-6, 0], [-3, 5], [-3, -5], [0, 2.5], [0, -2.5], [1.5, 1.6]]) {
    const A = f ? b : a, B = f ? a : b, d = Math.hypot(B[0] - A[0], B[2] - A[2]), ux = (B[0] - A[0]) / d, uz = (B[2] - A[2]) / d;
    const p = [A[0] + ux * al - uz * sd, A[2] + uz * al + ux * sd], q = [B[0] + ux * 22, B[2] + uz * 22];
    if (!E(`!worldAvoid(${p},null)&&!worldAvoid(${q},null)&&!wQ(${q})&&wBad({pos:[0,0,0],ai:{}},${p})<.3&&rimDist(${p})<-30&&rimDist(${q})<-30`)) continue;
    E(`{const h=hunters().find(x=>x.ai);h.pos=[${p[0]},surf(${p},500),${p[1]}];h.vel=[0,0,0];h.wv=[0,0];h.state='ok';h.life=h.maxLife||100;h.en=100;h.ai.wx=null;h.ai.dto=null;h.ai.goal=null;h.ai.wok=0;h.ai.wsok=0;h.ai.nogo=null;h.ai.gt=G.t+1e4;__GO={id:h.id,T:[${q[0]},surf(${q},500),${q[1]}]};globalThis.__H=h}0`);
    let t = 0, got = 0, wet = 0; while (t < 75) { S.step(30); t++; if (E('__H.wL!=null&&__H.wd>.5')) wet++; if (E('dist2(__H.pos,__GO.T)<3')) { got = 1; break } }
    n++; if (wet) wetN++; if (!got) bad++;
    console.log(`${got ? 'ok  ' : 'BAD '} seed ${seed} ${k} ${A.map(Math.round)} dir ${f} from ${al},${sd}: ${t} s, in water ${wet} s ${got ? '' : E(`__H.pos.map(v=>v.toFixed(1))+' off '+((__H.ai.wx||{}).off||0)+' in '+((__H.ai.wx||{}).in||0)`)}`);
  }
}
console.log(`${n} trips, ${bad} not there in 75 s, ${wetN} got wet above the knee`);
process.exit(0);
