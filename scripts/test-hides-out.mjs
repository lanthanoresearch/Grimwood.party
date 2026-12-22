// Hiding places out in the woods, in Node: hollow logs, rock shelters and thickets exist on every map, can be named
// over the network, you get in and out of them cleanly (out in the open, not inside a rock), and the AI creature
// searches them: found sometimes, not always.
// Usage: node scripts/test-hides-out.mjs [trials]
import {nodeSim} from './lib-node-sim.mjs';
const N = +(process.argv[2] || 8);
const S = nodeSim({seed: 'HOUT', land: 1, ai: 1, hunters: 1});
const E = S.ev, J = S.json;
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++ };
for (const map of [0, 2, 4]) {
  E(`loadWorld('HO${map}',{map:${map},obj:1});0`);
  const c = J(`({hlog:PROPS.filter(p=>p.k=='hlog').length,shelter:PROPS.filter(p=>p.k=='shelter').length})`);
  ok(c.hlog >= 8 && c.shelter >= 4, `map ${map}: ${c.hlog} hollow logs, ${c.shelter} rock shelters`);
}
E(`loadWorld('HOUT',{map:1,obj:1});0`);
/* thickets near the logs (the undergrowth is everywhere) */
const sp = J(`(()=>{const out=[];for(const P of [...PROPS.filter(p=>p.k=='hlog').slice(0,6),...PROPS.filter(p=>p.k=='shelter').slice(0,6)])for(const h of propHides(P.x,P.z,14))if(!out.some(q=>q.s==h.s))out.push({s:h.s,k:h.k,cov:h.cov,p:h.p});return out})()`);
const kinds = [...new Set(sp.map(s => s.k))];
console.log('     spots near them:', sp.length, kinds.join(' '));
ok(kinds.includes('thicket'), 'thickets in the undergrowth are hiding places too');
const rt = J(`${JSON.stringify(sp.map(s => s.s))}.every(s=>{const h=bldSpotOf(s);return h&&h.s==s})`);
ok(rt, 'every spot comes back from its name (network)');
/* in and out: out lands clear of the prop (collide does not move it) and on the ground */
const io = J(`(()=>{const me=G.me,bad=[];for(const s of ${JSON.stringify(sp.slice(0, 24).map(s => s.s))}){const h=bldSpotOf(s);me.state='ok';me.hide=null;bldHide(me,h);bldPost(me,1/30);const inn=[...me.pos];bldUnhide(me);const p=[...me.pos];collide(p,.3);const moved=hypot(p[0]-me.pos[0],p[2]-me.pos[2]);if(moved>.05||abs(me.pos[1]-surf(me.pos[0],me.pos[2],me.pos[1]+1))>.3)bad.push([h.k,+moved.toFixed(2)]);me.hide=null}return bad})()`);
ok(io.length == 0, 'coming out of each puts you in the open, on the ground ' + JSON.stringify(io));
/* hide and seek, outdoors */
let found = 0, n = 0;
const byK = k => sp.filter(s => s.k == k), out = [...byK('hlog').slice(0, 3), ...byK('shelter').slice(0, 3), ...byK('thicket').slice(0, 3)].slice(0, N + 1);
for (let i = 0; i < out.length; i++) {
  const s = out[i];
  J(`(()=>{const me=G.me,m=G.ents.find(e=>e.mon);const h=bldSpotOf('${s.s}');me.state='ok';me.life=maxLife(me);me.hide=null;me.vel=[0,0,0];me.ai=null;me.lt=null;bldHide(me,h);
    const a=${i}*2.4,x=h.p[0]+Math.sin(a)*25,z=h.p[2]+Math.cos(a)*25;m.pos=[x,surf(x,z,terrainH(x,z)+3),z];m.vel=[0,0,0];m.state='ok';m.life=m.maxLife;m.ai=mkMonAI(0);m.ai.rest=0;
    const K={p:[h.p[0]+3,h.p[1],h.p[2]-2],v:[0,0,0],t:G.t-4,q:0,lp:[h.p[0]+3,h.p[1],h.p[2]-2],lt:G.t-4,m:0};m.ai.know.set(me.id,K);G.t=G.len*.55;return 1})()`);
  let f = 0, t = 0;
  for (; t < 100 && !f; t++) { S.step(30, {}); f = J(`G.me.state!='ok'||G.me.hide&&G.me.hide.found?1:0`) }
  const info = J(`(()=>{const m=G.ents.find(e=>e.mon);return {d:+dist(m.pos,G.me.pos).toFixed(1),mode:m.ai.mode,why:m.ai.why,last:m.ai.hsLast}})()`);
  console.log(`     ${s.k}: ${f ? 'found after ' + t + ' s' : 'not found in 100 s'} (creature ${info.d} m off, ${info.mode}/${info.why}${info.last ? ', last look p=' + info.last.p.toFixed(2) : ''})`);
  found += f; n++;
}
ok(found > 0 && found < n, `outdoors, hidden people are found sometimes, not always (${found} of ${n})`);
console.log(fail ? `${fail} FAILED` : 'hides out ok');
process.exit(fail ? 1 : 0);
