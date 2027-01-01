// A monster that runs or leaps into something: it stops there and comes down by its own weight (owner message 434). It is never thrown back off it,
// never goes up again, and none of its parts whips about. Logic only, in Node. Usage: node scripts/test-monster-crash.mjs [kinds, e.g. bp] [v: numbers only]
import {bootNode} from './lib-node-game.mjs';
const V = process.argv.includes('v'), KINDS = (process.argv[2] || '').match(/^[bpsf]+$/) ? [...process.argv[2]] : ['b', 'p', 's', 'f'], NAME = {b: 'the Beast', p: 'the Pale One', s: 'the Skinwalker', f: 'the Shrike'};
let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
for (const kind of KINDS) {
  const g = await bootNode({role: 'm', seed: 7, pre: `SET.mon=1;SET.mk='${kind}';SET.wake=0`});
  /* (first: later the night is over, and nothing hurts any more) */
  if (kind != 'f') { const F = JSON.parse(await g.ev(`(()=>{for(let i=0;i<30;i++){T0+=1/60;logic(1/60)}const m=G.me,o=[];for(const h of [5,14]){Object.assign(m,{state:'ok',anim:null,life:m.maxLife,ground:false,tree:null,vel:[0,0,0],landed:0,lie:null,go:null,gp:0,stag:0});m.rig.rag=null;IN.d={};const p=[...DG_];m.pos=[p[0],terrainH(p[0],p[2])+h,p[2]];m.offY=m.pos[1];m.rig.first=1;m.rig.update(m,1/60,surf);m.rig.update(m,1/60,surf);setState(m,'down');m.downT=1;for(let i=0;i<200;i++){T0+=1/60;logic(1/60)}o.push(1-m.life/m.maxLife)}m.life=m.maxLife;return JSON.stringify(o)})()`.replace('DG_', 'G.me.pos'))); ok(F[0] < .005 && F[1] > .01, `  knocked down in the air it still falls: 5 m costs ${(F[0] * 100).toFixed(1)} %, 14 m ${(F[1] * 100).toFixed(1)} %`) }
  const R = JSON.parse(g.ev(`(()=>{const m=G.me;for(const e of G.ents)if(e!==m){e.ai=null;e.pos=[e.pos[0]+400,0,e.pos[2]+400]}
    const trees=[];for(let x=-200;x<200;x+=9)for(let z=-200;z<200;z+=9)treesNear(x,z,t=>{if(t.sp==null||t.H<9||trees.includes(t))return;let near=0;treesNear(t.x,t.z,o=>{if(o!==t&&hypot(o.x-t.x,o.z-t.z)<4)near++});const h=terrainH(t.x,t.z);if(!near&&[0,1,2,3].every(i=>abs(terrainH(t.x+6*sin(i*1.57),t.z+6*cos(i*1.57))-h)<1))trees.push(t)});
    const out={};
    /* a full leap of its own, landing so far lower than where it began */
    for(const D of [0,3,7,12,20]){const o=out['lands '+D+' m lower']={life:0,down:0,stag:0,n:0};for(let s=0;s<3;s++){const t=trees[s*5+1],x=t.x+7,z=t.z+3,y=terrainH(x,z)+D;
      Object.assign(m,{state:'ok',anim:null,life:m.maxLife,ground:false,offY:y,lpd:1,leapT:2,flopT:0,lie:null,go:null,gp:0,stag:0,bal:0,hitT:-99});m.rig.rag=null;m.rig.first=1;m.pos=[x,y+.1,z];m.yaw=m.look=IN.yaw=0;m.vel=[0,16,2];IN.d={};
      for(let i=0;i<330;i++){T0+=1/60;if(!m.ground)m.vel[0]=m.vel[2]=0;const g0=m.ground;logic(1/60);if(m.state=='down')o.down=1;if(m.ground&&!g0)o.stag=max(o.stag,m.stag);if(m.state=='tree')setState(m,'ok')}o.life+=(m.maxLife-m.life)/m.maxLife/3}o.life=+o.life.toFixed(3)}
    /* v: how fast, off: how far beside the middle of the trunk it aims, how: a leap, a run, or dead at that moment */
    for(const [n,v,off,how] of [['leap head-on',11,0,'leap'],['leap, glancing',11,.45,'leap'],['leap, Jump let go',12,.1,'fly'],['leap, Jump let go, glancing',15,.5,'fly'],['flat out, Jump let go',20,0,'fly'],['gallop',10,.1,'run'],['tripped at a run',10,9,'trip'],['killed in the leap',12,.2,'dead'],['killed running in the open',11,9,'dead']]){
      const o=out[n]={back:0,up:0,fast:0,turn:0,down:0,rest:0,far:0};
      for(let s=0;s<4;s++){const t=trees[(s*7+3)%trees.length],a=s*1.7+.4,d=[sin(a),0,cos(a)],l=[d[2],0,-d[0]];
        Object.assign(m,{state:'ok',anim:null,vic:null,cd:0,stag:0,bal:0,life:m.maxLife,ground:how!='leap',flopT:0,crT:0,lie:null,go:null,gp:0,deadT:0,fallK:null,downT:0,tree:null,noLatch:0,airS:0,land:0,hitT:-99});m.rig.rag=null;m.rig.first=1;m.rig.mix=0;if(m.wg)m.wg=null;
        const p=[t.x-d[0]*4+l[0]*off,0,t.z-d[2]*4+l[2]*off];p[1]=terrainH(p[0],p[2])+(/leap|fly/.test(how)||n=='killed in the leap'?1.3:0);m.pos=p;m.yaw=m.look=IN.yaw=a;m.vel=[0,0,0];T0+=1/60;m.rig.update(m,1/60,surf);m.rig.update(m,1/60,surf);
        m.vel=[d[0]*v,/leap|fly/.test(how)?1.5:0,d[2]*v];IN.d={};if(how!='leap')IN.d=how=='run'?{fwd:1,run:1}:{};else IN.d=how=='leap'?{jump:1}:{};if(how=='fly')m.leapT=2;
        if(how=='trip')monTrip(m,d,1);if(how=='dead'){if(n=='killed in the leap')m.ground=false;m.life=1;hurtMon(m,50,null,'bullet')}
        let P0=null,lo=1e9,mxA=-1e9,still=0,low=0,U0=null,hit=0;const c0=[...m.pos];
        for(let i=0;i<210;i++){T0+=1/60;if(how!='run')m.noLatch=/leap|fly/.test(how)&&off?0:m.noLatch;logic(1/60);const P=m.rig.w;if(!P||!P.pel)continue;
          const al=(P.pel[0]-c0[0])*d[0]+(P.pel[2]-c0[2])*d[2];mxA=max(mxA,al);o.back=max(o.back,mxA-al);if(how=='run'&&i>40)IN.d={};
          const y=P.pel[1]-terrainH(P.pel[0],P.pel[2]);if(m.state=='down'||m.state=='dead'){low++;if(m.state=='dead'||!(m.gp>0)){lo=min(lo,y);o.up=max(o.up,y-lo)}const U=norm(sub(P.nec,P.pel));if(U0)o.turn=max(o.turn,acos(clamp(dot(U,U0),-1,1))*60);U0=U}
          if(P0&&i>2&&/down|dead/.test(m.state))for(const q of ['pel','che','hea','haL','haR','anL','anR'])o.fast=max(o.fast,dist(P[q],P0[q])*60);P0={};for(const q in P)if(Array.isArray(P[q]))P0[q]=[...P[q]];
          if(m.state=='tree'){setState(m,'ok');o.tree=(o.tree||0)+1;break}}
        o.down=max(o.down,low/60);o.far=max(o.far,mxA);if(how=='dead')m.state='ok'}
      for(const k in o)o[k]=+o[k].toFixed(2)}
    out.trees=trees.length;return JSON.stringify(out)})()`));
  console.log(NAME[kind] + ', ' + R.trees + ' trees'); delete R.trees;
  for (const n in R) { const o = R[n]; if (V) { console.log('  ' + n.padEnd(28), JSON.stringify(o)); continue }
    if (/lands/.test(n)) { const D = +n.match(/\d+/)[0]; ok((D < 9 ? o.life < .005 && !o.down : kind == 'f' || o.life > .01) && (D < 15 || kind == 'f' || o.down), `  ${n}: costs ${(o.life * 100).toFixed(1)} % of its life${o.down ? ', and it goes down' : ''}`); continue }
    ok(o.back < (/killed in/.test(n) ? 2.2 /* (dropped on its knees at the trunk a dead one may keel over backward: no more than its own length) */ : /killed/.test(n) ? .95 : .7) && o.up < (/killed/.test(n) ? .65 : .55) && o.fast < 24 && o.turn < 12, `  ${n}: back ${o.back} m, up again ${o.up} m, its quickest part ${o.fast} m/s, trunk turns ${o.turn} rad/s, lies ${o.down} s`) }
  await g.close();
}
console.log(bad ? bad + ' failed' : 'monster crash ok'); process.exit(bad ? 1 : 0);
