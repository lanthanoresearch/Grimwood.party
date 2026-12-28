// Owner-reported gameplay glitches (2026-12-28): dead bodies floating in midair, limbs stretching, a beam line
// drawn out of a player's forehead, and hands freezing (belt swap and gun trigger doing nothing).
// Node only. Usage: node scripts/test-glitches.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const check = (ok, what, more) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${ok || more === undefined ? '' : ' :: ' + JSON.stringify(more)}`); if (!ok) fails++ };
const S = nodeSim({seed: 'GLITCH', land: 1, ai: 0, rand: 7, hunters: 2}), E = S.ev, J = S.json;
E(`{let p=null;const hit=q=>{const c=collide([...q],.6);if(Math.hypot(c[0]-q[0],c[2]-q[2])>.01)return 1;return 0};
 for(let i=0;i<900&&!p;i++){const a=i*2.4,r=20+i*.5,q=[Math.sin(a)*r,0,Math.cos(a)*r];q[1]=terrainH(q[0],q[2]);if(maskAt(q[0],q[2],2)<.2&&maskAt(q[0],q[2],0)<.2&&waterAt(q[0],q[2])==null&&!hit(q))p=q}window.__P=p}0`);

/* 1. a death high in the air must fall to the ground and never freeze there floating */
E(`(()=>{const h=G.me;h.rig.rag=null;h.rig.first=1;Object.assign(h,{vel:[1,0,.4],ground:false,fallK:[0,0,0],frozen:0,deadT:0,act:null,use:null,anim:null,life:100,limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],torn:0,headless:0,state:'ok'});h.pos=[__P[0],terrainH(__P[0],__P[2])+7,__P[2]];h.rig.first=1;killH(h,'fell');return 0})()`);
E(`for(let i=0;i<30*8;i++)__frame(1/30,{});0`);
const air = J(`(()=>{const h=G.me,W=h.rig.w;let hi=9;if(W&&W.hea&&W.che&&W.pel)hi=Math.max(W.hea[1],W.che[1],W.pel[1])-surf(h.pos[0],h.pos[2],h.pos[1]+.35);let gap=9,sleep=0;const R=h.rig&&h.rig.rag;for(const k of ['pel','che','hea','shL','shR','elL','elR','wrL','wrR','haL','haR','knL','knR','ftL','ftR','ancL','ancR']){const a=W&&W[k];if(a)gap=Math.min(gap,a[1]-terrainH(a[0],a[2]))}if(R)sleep=R.sleep?1:0;return{gap,sleep,state:h.state,deadT:h.deadT,frozen:!!h.frozen,hi,pel:W&&W.pel?W.pel[1]:null}})()`);
check(air.state == 'dead' && air.hi < .6, 'a body killed high in the air has fallen to the ground, not frozen floating', air);
check(!air.frozen || air.hi < .45, 'a dead body is never frozen high in the air', air);
check(air.gap > -.07, 'no part of the resting dead body sinks under the ground (' + air.gap.toFixed(2) + ' m lowest joint above the ground)', air);
check(air.sleep === 1 || air.frozen, 'the dead body has settled to rest on the ground instead of twitching', air);

/* 2. dead limbs keep their bone lengths (no stretching) */
const stretch = J(`(()=>{const h=G.me,W=h.rig.w,J0=h.rig.J,k=h.rig.k||1;if(!W||!J0)return 99;let mx=0;const P=[['pel','spi'],['spi','che'],['che','nec'],['nec','hea'],['che','shL'],['shL','elL'],['elL','wrL'],['wrL','haL'],['che','shR'],['shR','elR'],['elR','wrR'],['wrR','haR'],['pel','hiL'],['hiL','knL'],['knL','anL'],['pel','hiR'],['hiR','knR'],['knR','anR']];for(const[a,b]of P){if(!W[a]||!W[b]||!J0[a]||!J0[b])continue;const r=dist(W[a],W[b])/(dist(J0[a],J0[b])*k||1);if(r>mx)mx=r}return +mx.toFixed(3)})()`);
check(stretch <= 1.12, 'dead limbs stay their proper length (largest bone ratio ' + stretch + ')', stretch);
const hands = J(`(()=>{const W=G.me.rig.w;const hi=Math.max(W.che[1],W.pel[1]);return{L:+(W.haL[1]-hi).toFixed(2),R:+(W.haR[1]-hi).toFixed(2),shL:+(W.haL[1]-W.shL[1]).toFixed(2),shR:+(W.haR[1]-W.shR[1]).toFixed(2)}})()`);
check(hands.shL < .3 && hands.shR < .3, 'a dead body\'s hands do not point straight up above the shoulders', hands);
check(hands.L < .45 && hands.R < .45, 'dead hands rest near the body\'s level, never stretched up above it', hands);
const fin = J(`(()=>{const W=G.me.rig.w;for(const k in W){const v=W[k];if(v&&v.length==3&&typeof v[0]=='number'&&!v.every(Number.isFinite))return k}return ''})()`);
check(!fin, 'no dead joint is a broken number' + (fin ? ' (' + fin + ')' : ''));

/* 3. night-vision goggles show a glow at the forehead, never a line drawn out in the look direction */
const beam = J(`(()=>{const me=G.me,o=G.ents.find(e=>e!==me&&!e.mon);me.nvg={k:'nvg',up:0};me.state='ok';o.state='ok';o.nvg={k:'nvg',up:0};o.rig.update(o,1/60,surf);const p=add(o.rig.w.hea,m3v(o.rig.w.Rh,[0,.118,.135]));const LC=[],parts=[],cam=add(o.pos,[1.5,1.5,-6]);irBeams(LC,parts,cam);return{n:parts.length,far:parts.filter(q=>dist(q.p,p)>1).length,lc:LC.filter(l=>l.ir).length}})()`);
check(beam.lc >= 1, 'the night-vision lamp still lights the dark for a night-vision viewer', beam);
check(beam.far === 0, 'no beam line is drawn out from the forehead', beam);

/* 4. a broken timer or action never freezes the hands: belt swap and gun trigger still work afterwards */
E(`(()=>{const h=G.me;G.items=[];h.rig.rag=null;h.rig.first=1;Object.assign(h,{pos:[...__P],vel:[0,0,0],ground:true,state:'ok',life:100,en:100,limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],torn:0,headless:0,cd:0,dis:0,stum:0,bal:0,act:null,use:null,anim:null,seat:null,by:null,kst:0,back:null,wt:null,lt:null,fh:null,tool:null,frozen:0,deadT:0});h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.pk={med:0,rv:0,sg:0,tq:0,hf:0};h.ap=wornAp(cleanAp({...AP0}));h.hip=[{id:9002,k:'map'}];h.tool={id:9001,k:'revolver',ammo:6};h.cd=NaN;h.dis=NaN;h.aq=NaN;h.anim={n:'stab',t:NaN,len:.3};h.act={k:'swap',c:1,sl:'belt',t:NaN,len:.44};h.use={key:'x',k:'take',t:NaN};setState(h,'ok');refreshHold(h);__frame(1/30,{});return 0})()`);
const clean = J(`(()=>{const h=G.me;return{act:h.act,use:h.use,anim:h.anim,cd:Number.isFinite(h.cd),dis:Number.isFinite(h.dis)}})()`);
check(!clean.act && !clean.use && !clean.anim && clean.cd && clean.dis, 'a broken timer or half-finished action is cleared instead of freezing the hands', clean);
E(`for(let i=0;i<36;i++)__frame(1/30,{atk:1,yaw:G.me.look});0`);
const shot = J(`(()=>{const h=G.me;return{k:h.tool&&h.tool.k,ammo:h.tool&&h.tool.ammo}})()`);
check(shot.k == 'revolver' && shot.ammo < 6, 'the revolver fires after the bad state (rounds left ' + shot.ammo + ')', shot);
E(`__frame(1/30,{sh:1});for(let i=0;i<25;i++)__frame(1/30,{});0`);
const belt = J(`(()=>{const h=G.me;return{tool:h.tool&&h.tool.k,wt:h.wt&&h.wt.k,hip:(h.hip||[]).map(t=>t.k),act:!!h.act}})()`);
check(belt.tool == 'map' && belt.wt == 'revolver' && !belt.act, 'Belt swaps the map into the hands and keeps the revolver handy', belt);
E(`__frame(1/30,{sb:1});for(let i=0;i<25;i++)__frame(1/30,{});0`);
const back = J(`(()=>{const h=G.me;return{tool:h.tool&&h.tool.k,hip:(h.hip||[]).map(t=>t.k),act:!!h.act}})()`);
check(back.tool == 'revolver' && back.hip.includes('map') && !back.act, 'Back swaps the revolver back into the hands and puts the map on the belt', back);

/* 5. a living person running over rough ground never sinks through it and never pops back up */
{
  const S2 = nodeSim({seed: 'GLIDE', land: 1, ai: 0, rand: 4}), E2 = S2.ev, J2 = S2.json;
  E2(`(()=>{const h=G.me;h.rig.rag=null;h.rig.first=1;return 0})()`);
  let under = 0, minGap = 9, maxUp = 0, prev = null;
  for (let b = 0; b < 16; b++) {
    const a = b / 16 * Math.PI * 2;
    for (let i = 0; i < 90; i++) {
      S2.step(1, {mx: Math.sin(a), mz: Math.cos(a), run: 1});
      const q = J2(`(()=>{const h=G.me;return{y:h.pos[1],th:terrainH(h.pos[0],h.pos[2]),g:h.ground,st:h.state}})()`);
      const gap = q.y - q.th; if (gap < minGap) minGap = gap; if (gap < -.06) under++;
      if (prev != null && q.g && prev.g && q.st == 'ok' && q.y - prev.y > maxUp) maxUp = q.y - prev.y;
      prev = q;
    }
  }
  check(under == 0 && minGap > -.06, 'running over rough ground never puts a player under the ground (' + minGap.toFixed(2) + ' m lowest gap)', {under, minGap});
  check(maxUp < .25, 'walking up a slope or step does not pop a player back up out of the ground (' + maxUp.toFixed(2) + ' m in a frame at most)', maxUp);
}

console.log(fails ? `FAILED (${fails})` : 'glitches ok'); process.exit(fails ? 1 : 0);
