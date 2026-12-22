// Hide and seek against the AI creature, in Node (no browser). A person tucks into a hiding place in a building
// (under a bed, in a wardrobe...) and the creature, which knows roughly where they went, comes looking. It should
// find them sometimes but not always; someone standing in the open in the same room it should find nearly always.
// Usage: node scripts/test-hide.mjs [trials]
import {nodeSim} from './lib-node-sim.mjs';
const N = +(process.argv[2] || 14);
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++ };
const S = nodeSim({seed: 'HIDE', land: 2, ai: 1, hunters: 1});
const E = S.ev, J = S.json;
E(`loadWorld('BLD1',{land:2,obj:3});0`);
const spots = J(`BLD.list.flatMap(B=>bldHideSpots(B.x,B.z,B.R+1).filter(h=>h.B===B).map(h=>({s:h.s,k:h.k,cov:h.cov,b:B.k})))`);
console.log('hiding places in the world:', spots.length, [...new Set(spots.map(s => s.k))].join(' '));
ok(spots.length > 40, 'plenty of hiding places in the buildings');
/* every kind of hiding place in turn */
const kinds = [...new Set(spots.map(s => s.k))], pickSp = i => { const g = spots.filter(s => s.k == kinds[i % kinds.length]); return g[Math.floor(i / kinds.length) % g.length] };
const run = (hide, i) => {
  const sp = pickSp(i);
  return J(`(()=>{const me=G.me,m=G.ents.find(e=>e.mon);for(const b of BLD.list)bldReset(b);
    const h=bldSpotOf('${sp.s}');if(!h)return {err:1};
    me.state='ok';me.life=maxLife(me);me.hide=null;me.vel=[0,0,0];me.ai=null;me.lt=null;
    if(${hide})bldHide(me,h);else{const f=madd(h.p,dirOf(h.yaw),1.2);me.pos=[f[0],surf(f[0],f[2],h.p[1]+1),f[2]]}
    /* the creature: 25 m off, knowing roughly where they went (a sound a few seconds ago) */
    const a=${i}*2.4,x=h.p[0]+Math.sin(a)*25,z=h.p[2]+Math.cos(a)*25;m.pos=[x,surf(x,z,terrainH(x,z)+3),z];m.vel=[0,0,0];m.state='ok';m.life=m.maxLife;m.ai=mkMonAI(0);m.ai.rest=0;
    const K={p:[h.p[0]+3,h.p[1],h.p[2]-2],v:[0,0,0],t:G.t-4,q:${hide?0:1},lp:[h.p[0]+3,h.p[1],h.p[2]-2],lt:G.t-4,m:0};m.ai.know.set(me.id,K);
    G.t=G.len*.55;window.__t0=G.t;return {ok:1}})()`);
};
const res = {hid: [], open: []};
for (const hide of [1, 0]) for (let i = 0; i < N; i++) {
  const r = run(hide, i); if (r.err) continue;
  let found = 0, t = 0;
  for (; t < 100 && !found; t += 1) {
    S.step(30, {});
    found = J(`(()=>{const me=G.me;return me.state!='ok'||me.hide&&me.hide.found||!${hide}&&G.ents.find(e=>e.mon).ai.know.get(me.id).m>=1?1:0})()`);
  }
  const info = J(`(()=>{const m=G.ents.find(e=>e.mon),me=G.me;return {d:+dist(m.pos,me.pos).toFixed(1),st:me.state,mode:m.ai.mode,why:m.ai.why,last:m.ai.hsLast||null}})()`);
  (hide ? res.hid : res.open).push(found);
  console.log(`     ${hide ? 'hidden' : 'in the open'} ${pickSp(i).k} in the ${pickSp(i).b}: ${found ? 'found after ' + t + ' s' : 'not found in 100 s'} (creature ${info.d} m off, ${info.mode}/${info.why}, person ${info.st}${info.last ? ', last look p=' + info.last.p.toFixed(2) : ''})`);
}
const fh = res.hid.reduce((a, b) => a + b, 0) / res.hid.length, fo = res.open.reduce((a, b) => a + b, 0) / res.open.length;
console.log('looks into occupied hiding places:', J('G.hsStat||{}'));
console.log(`found: hidden ${(fh * 100).toFixed(0)}%, in the open ${(fo * 100).toFixed(0)}%`);
ok(fh > 0 && fh < 1, 'people hidden are found sometimes, not always');
ok(fo >= fh, 'people in the open are found at least as often as hidden ones');
console.log(fail ? `${fail} FAILED` : 'hide ok');
process.exit(fail ? 1 : 0);
