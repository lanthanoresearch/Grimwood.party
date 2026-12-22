// Buildings, in Node (no browser): every kind can be got into by the creature from outside — through a door, a hole
// it tears open, or the roof — and never through a wall; people get in by the doors; the solid parts hold.
// Usage: node scripts/test-buildings.mjs [kind,kind...]
import {nodeSim} from './lib-node-sim.mjs';
const only = process.argv[2] ? process.argv[2].split(',') : null;
const S = nodeSim({seed: 'BLDT', land: 2, ai: 0});
const E = S.ev, J = S.json;
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++ };
/* the world the screenshots use: every kind of building in it */
E(`loadWorld('BLD1',{land:2,obj:3});G.ents.forEach(e=>{e.pos=[e.pos[0]+600,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])});0`);
const kinds = J(`[...new Set(BLD.list.map(b=>b.k))]`);
ok(kinds.length >= 7, 'every kind of building is in the world: ' + kinds.join(' '));

/* --- plans: every opening the creature can tear open leaves a hole it fits through; walls are closed --- */
for (const k of J('BKINDS')) for (const v of [0, 1]) {
  const r = J(`(()=>{const P=bldPlan('${k}',${v}),B={P,st:{br:new Uint8Array(P.ops.length),hp:[],dr:new Float32Array(P.ops.length),da:new Float32Array(P.ops.length),rf:new Uint8Array(P.rf.length)},w:P.w,l:P.l};
    const ways=P.ops.filter(o=>{const was=B.st.br[o.id];if(BLD_TORN[o.t])B.st.br[o.id]=1;const p=bldPass(B,o,.8);B.st.br[o.id]=was;return p===true&&P.walls[o.wi].ext});
    const ppl=P.ops.filter(o=>P.walls[o.wi].ext&&bldPass(B,o,.3));
    return {ways:ways.length,ppl:ppl.length,roof:P.rf.length,doors:P.doors.length}})()`);
  ok(r.ways >= 1, `${k}${v}: ${r.ways} ways in for the creature, ${r.ppl} for people, ${r.roof} roof spots, ${r.doors} doors`);
  ok(r.ppl >= 1, `${k}${v}: people can get in`);
}

/* --- walking in: the creature from behind each building, people from in front --- */
E(`window.__drive=(e,T,run)=>{const I={...IDLE,yaw:e.look,pitch:0};const A=e.ai;A.I=I;A.unst=max(0,(A.unst||0)-1/30);A.stT=(A.stT||0)-1/30;A.clk=(A.clk||0)+1/30;const there=go(e,I,T,run,.6);I.yaw=A.wy!=null?A.wy:atan2(I.mx,I.mz)||e.look;A.wy=null;return there?null:I};
  aiThink=(e,dt)=>__drive(e,window.__T,window.__run)||{...IDLE,yaw:e.look};0`);
for (const k of kinds) {
  if (only && !only.includes(k)) continue;
  for (const who of ['mon', 'man']) {
    const r = J(`(()=>{const B=BLD.list.find(b=>b.k=='${k}'),P=B.P;for(const b of BLD.list)bldReset(b);
      const m=G.ents.find(e=>${who == 'mon' ? 'e.mon' : 'e===G.me'});G.ents.forEach((e,i)=>{if(e!==m){e.ai=null;e.pos=[B.x+500+i*40,0,B.z];e.pos[1]=terrainH(e.pos[0],e.pos[2])}});m.life=m.maxLife||100;
      /* creature: behind the building, where there is no door; people: out in front */
      const [x,z]=bW(B,${who == 'mon' ? 'P.w*.3,-P.l-7' : '-P.w*.4,P.l+(P.porch?P.porch.d:0)+5'});m.pos=[x,surf(x,z,terrainH(x,z)+3),z];m.vel=[0,0,0];m.state='ok';m.ai={};
      const c=bW(B,${k == 'ranger' ? '0,1.6' : '0,0'});window.__T=[c[0],B.y,c[1]];window.__run=0;return 1})()`);
    let t = 0, inside = false, wall = 0, prev = J(`(()=>{const B=BLD.list.find(b=>b.k=='${k}');return bldWhere(G.ents.find(e=>${who == 'mon' ? 'e.mon' : 'e===G.me'}).pos)===B})()`);
    for (; t < 75 && !inside; t += 1) {
      S.step(30);
      const s = J(`(()=>{const B=BLD.list.find(b=>b.k=='${k}'),m=G.ents.find(e=>${who == 'mon' ? 'e.mon' : 'e===G.me'});const [u,w]=bL(B,m.pos[0],m.pos[2]);
        /* inside the wall's thickness but not in an opening that is open: through a wall */
        let inWall=0;for(const q of bldPieces(B)){const X=q[2]-q[0],Z=q[3]-q[1],t=clamp(((u-q[0])*X+(w-q[1])*Z)/(X*X+Z*Z));if(hypot(u-q[0]-X*t,w-q[1]-Z*t)<q[7]*.5&&m.pos[1]-B.y+.5>q[4]&&m.pos[1]-B.y+.5<q[5])inWall=1}
        return {in:bldWhere(m.pos)===B,inWall,br:[...B.st.br].reduce((a,b)=>a+b,0),rf:[...B.st.rf].reduce((a,b)=>a+b,0),dr:[...B.st.dr].reduce((a,b)=>a+b,0),p:m.pos.map(v=>+v.toFixed(1)),u:+u.toFixed(1),w:+w.toFixed(1),st:m.state,lf:m.life|0,via:(()=>{const t=via(m,__T),[a,b]=bL(B,t[0],t[2]);return [+a.toFixed(1),+b.toFixed(1)]})()}})()`);
      if (s.inWall) wall++;
      inside = s.in;
      if (inside || t == 74) console.log(`     ${who} ${k}: ${inside ? 'inside after ' + (t + 1) + ' s' : 'NOT inside after 75 s'} broken ${s.br} roof ${s.rf} doors open ${s.dr} at u ${s.u} w ${s.w} ${s.st} ${s.lf} via ${s.via}`);
    }
    ok(inside, `${who == 'mon' ? 'the creature' : 'a person'} gets into the ${k} from outside`);
    ok(!wall, `${who == 'mon' ? 'the creature' : 'a person'} never stood in a wall of the ${k} (${wall})`);
  }
}
/* --- the solid parts: nobody walks straight through a wall --- */
{
  const r = J(`(()=>{const B=BLD.list.find(b=>b.k=='cabin');bldReset(B);const p=[...bW(B,0,-B.l-2)];const q=[p[0],B.y,p[1]];let n=0;const d=bDir(B,[0,1]);for(let i=0;i<80;i++){q[0]+=d[0]*.1;q[2]+=d[1]*.1;collide(q,.8)}const [u,w]=bL(B,q[0],q[2]);return {w:+w.toFixed(2)}})()`);
  ok(r.w < -J(`BLD.list.find(b=>b.k=='cabin').l`) + .5, `pushing into the cabin's back wall stops outside it (w ${r.w})`);
}
console.log(fail ? `${fail} FAILED` : 'buildings ok');
process.exit(fail ? 1 : 0);
