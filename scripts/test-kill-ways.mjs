/* Many ways to go (46f-ways-to-kill, owner messages 164, 165, 365): every finishing move of every kind, from the front, from
   behind and off the ground, tapped and held down, ends in its own death, with the movement and the grip it should have; a friend's
   blow still frees them before the end; into a trunk, over the edge, down from above; and an AI does not repeat itself.
   node scripts/test-kill-ways.mjs */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
/* a flat, open place; M_ is led by a player, V_ stands before it, O_ is somebody else a good way off */
const S = nodeSim({seed: 'WAYS', hunters: 3, rand: 5});
S.ev(`globalThis.M_=monsters()[0];globalThis.V_=G.ents[1];globalThis.O_=G.ents[2];M_.ai=null;G.t=40;
  globalThis.put=(e,x,z)=>{e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0]};
  globalThis.B_=(()=>{const p=G.me.pos;let b,bs=1e9;for(let i=0;i<900;i++){const x=p[0]+(i%30-15)*7,z=p[2]+(floor(i/30)-15)*7;if(hypot(x-p[0],z-p[2])<25||structAt(x,z)||waterAt(x,z)!=null)continue;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z-3)<9)c++});const s=c*3+abs(terrainH(x,z+8)-terrainH(x,z-3))*2+abs(terrainH(x+4,z)-terrainH(x-4,z));if(s<bs){bs=s;b=[x,z]}}return b})();
  globalThis.go_=(n,J={},K={})=>{for(let i=0;i<n;i++){T0+=1/30;const I={...IDLE,yaw:0,pitch:0,...K};simStep(1/30,{[G.me.id]:{...IDLE},[M_.id]:{...I,...J}});grips();for(const e of G.ents){if(e.state=='dead'&&e.frozen)continue;e.rig.update(e,1/30,surf)}J={}}};
  /* everything as at the start, and the kind of monster */
  globalThis.fresh=(k,x=B_[0],z=B_[1],yaw=PI,low=0)=>{for(const e of [V_,O_]){setState(e,'ok');Object.assign(e,{life:100,how:null,limb:[1,1,1,1],cut:[0,0,0,0],brk:[0,0,0,0],wound:[0,0,0,0],headless:0,torn:0,tornG:0,kst:0,gore:0,dz:0,stun:0,by:null,an:null,anH:0,grabT:0,frozen:0,taken:0,deadT:0,flyT:0,flyA:0,ovT:0,lastHow:null,lastMon:null,scarfT:1,helm:0,prone:false,deadDir:1});e.rig.rag=null;e.ai=null}
    setState(M_,'ok');Object.assign(M_,{mtype:k,anim:null,cd:0,vic:null,fatal:false,stag:0,pain:0,life:M_.maxLife,fnT:0,vd:null,topY:null,yaw:0,look:0,at:null,kvWant:null});put(M_,x,z);put(V_,x,z+1.8);put(O_,x+40,z);V_.yaw=V_.look=yaw;go_(3);if(low){fall(V_,'trip');go_(24);V_.pos=[x,V_.pos[1],z+1.6]}};0`);
const names = ['the Beast', 'the Pale One', 'the Skinwalker'], END = JSON.parse(S.ev('JSON.stringify(END_BY)')), HOW = {bite: 'head', half: 'half', throat: 'neck', ...S.json('Object.fromEntries(Object.keys(ENDS).map(k=>[k,ENDS[k].how]))')}, all = new Set();
for (let k = 0; k < 3; k++) for (const [g, t] of [['f', 'from the front'], ['b', 'from behind'], ['l', 'off the ground']]) for (const big of [0, 1]) {
  S.ev(`fresh(${k},...B_,${g == 'b' ? 0 : 'PI'},${g == 'l' ? 1 : 0});monSeize(M_,V_);go_(20);go_(1,{grab:1,gh:1});for(let i=0;i<9&&M_.state!='kill';i++)go_(1,{gh:${big}});0`);
  const w = END[k][g][big]; all.add(HOW[w]); const way = S.ev("M_.anim&&M_.anim.way||['bite','half','throat'][M_.kv]"), mv = S.ev("M_.anim&&M_.anim.way?(M_.rig.F?M_.rig.F.k:'none'):'own'"), free = S.ev("V_.state=='held'");
  /* its hands are where the body is; the body stays whole and above the ground */
  let far = 0, deep = 0, bone = 0;
  for (let i = 0; i < 18; i++) { S.ev('go_(6);0'); const q = S.json(`(()=>{const P=V_.rig.w,W=M_.rig.w,c=P.che;let u=0,l=0;for(const k of ['hea','che','pel','knL','knR','wrL','wrR'])if(P[k])u=max(u,terrainH(P[k][0],P[k][2])-P[k][1]);for(const [a,b] of V_.torn?[]:[['pel','che'],['hiL','knL'],['knL','anL'],['shR','elR'],['elR','wrR']])l=max(l,dist(P[a],P[b]));return [M_.state=='kill'&&M_.anim.t>.6&&M_.anim.t<2?min(dist(c,W.haL),dist(c,W.haR)):0,u,l]})()`); far = Math.max(far, q[0]); deep = Math.max(deep, q[1]); bone = Math.max(bone, q[2]) }
  const how = S.ev('V_.how'), st = S.ev('V_.state'), whole = S.ev('!V_.torn');
  ok(way == w && how == HOW[w] && st == 'dead', `${names[k]}, ${t}, ${big ? 'held down' : 'tapped'}: ${w} (${how})`);
  if (mv != 'own') ok(mv == S.ev(`ENDS.${w}.mv`) && far < 1.1 && deep < .25 && bone < .62, `   its own movement, hands on them (${far.toFixed(2)} m), nothing in the ground (${deep.toFixed(2)} m) or stretched (${bone.toFixed(2)} m)`);
  if (!free) ok(false, '   alive until the end of it');
}
ok(all.size >= 11, `${all.size} different deaths from the hold alone`);
{ S.ev('fresh(0,...B_,0);monSeize(M_,V_);go_(20);go_(1,{grab:1});go_(16);0'); const was = S.ev("M_.state+(M_.anim&&M_.anim.way||'')"); S.ev("hurtMon(M_,40,O_,'fork');go_(3);0"); ok(was == 'killpull' && S.ev("alive(V_)&&V_.state!='held'&&M_.state!='kill'"), 'a friend\'s blow in the middle of it still frees them') }
/* into a trunk: the way it faces, right in front */
{ S.ev(`globalThis.T_=(()=>{let b,bd=1e9;for(let i=0;i<900;i++){const x=B_[0]+(i%30-15)*7,z=B_[1]+(floor(i/30)-15)*7;treesNear(x,z,t=>{if(t.r<.18||t.r>.45||t.x==null)return;let c=0;treesNear(t.x,t.z,q=>{if(q!==t&&hypot(q.x-t.x,q.z-t.z+2)<4.5)c++});const s=c*4+abs(terrainH(t.x,t.z)-terrainH(t.x,t.z-5))*2;if(s<bd){bd=s;b=t}})}return b})();
    fresh(0,T_.x+.15,T_.z-2.9);V_.pos[2]=T_.z-1.4;monSeize(M_,V_);go_(20);0`);
  ok(S.ev('(dashAt(M_)||{}).how') == 'dashTree', 'a trunk right in front is something to drive them into'); S.ev('go_(1,{atk:1});go_(14);0'); const near = S.ev('hypot(V_.rig.w.che[0]-T_.x,V_.rig.w.che[2]-T_.z)-T_.r'); S.ev('go_(12);0');
  ok(S.ev("V_.lastHow") == 'dashTree' && S.ev('V_.life') < 70 && near < 1.2, `driven into it: ${S.ev('Math.round(100-V_.life)')} damage, their chest ${near.toFixed(2)} m from the bark`);
  S.ev('fresh(0);monSeize(M_,V_);go_(20);go_(1,{atk:1});go_(20);0'); ok(S.ev('V_.lastHow') == 'slam', 'with nothing there, down into the ground as ever') }
/* over the edge */
{ const e = S.json(`(()=>{for(let r=0;r<9000;r+=1.5)for(let i=0;i<80;i++){const a=i/80*TAU,x=B_[0]+sin(a)*r,z=B_[1]+cos(a)*r,d=rimDist(x,z);if(d>-13&&d<-9){put(M_,x,z);const e=wayEdge(M_);if(e)return e}}return null})()`);
  ok(!!e, 'it sees an edge to throw somebody over'); if (e) { S.ev(`fresh(0,${e.p[0]},${e.p[2]});M_.yaw=M_.look=${e.a};put(V_,M_.pos[0]+sin(${e.a})*1.7,M_.pos[2]+cos(${e.a})*1.7);monSeize(M_,V_);go_(22,{},{yaw:${e.a}});go_(1,{thr:1},{yaw:${e.a},pitch:.12});for(let i=0;i<400&&V_.state!='dead';i++)go_(1,{},{yaw:${e.a}});0`);
    ok(S.ev('V_.how') == 'over' && S.ev('V_.lastMon===M_.id'), `thrown over it: a death of its own, and the monster's (${S.ev('V_.how')}, ${S.ev('V_.state')})`) } }
/* down from above */
/* (the blow itself is looked at, on the step it lands: knocked away by it they may bump into a trunk a moment later, which counts as a fall) */
{ const L = []; for (let n = 0; n < 6; n++) { S.ev('fresh(0);put(V_,B_[0],B_[1]+5);go_(2);M_.pos[1]+=6;M_.ground=false;M_.vel=[0,1,5.6];M_.leapT=1;globalThis.L_=null;for(let i=0;i<50;i++){go_(1);if(!L_&&V_.life<99.9)L_=[V_.lastHow,Math.round(100-V_.life)]}0'); L.push(S.json('[L_&&L_[0],L_&&L_[1],V_.life]')) }
  ok(L.every(q => q[0] == 'pounce' && q[1] > 20 && q[2] < 80), `down onto somebody from six metres, six times (${L.map(q => q[0] + ' ' + q[1]).join(', ')} damage)`);
  S.ev('fresh(0);put(V_,B_[0]+7,B_[1]+5);go_(2);M_.pos[1]+=6;M_.ground=false;M_.vel=[0,1,5.6];M_.leapT=1;go_(50);0'); ok(S.ev('V_.life') > 99, 'and nobody it does not come down on') }
/* what an AI makes of it: never the last two while something else fits, and nothing much more often than the rest */
{ const r = S.json(`(()=>{fresh(0);M_.ai=mkMonAI(0);const n={};let rep=0,prev=[];for(let i=0;i<400;i++){const w=wayPick(M_,[['bite',1],['half',1],['pull',1],['slam',.8],['dashTree',1.3],['bowled',1.6]]);const f=wayFam(END_HOW(w));if(prev.includes(f))rep++;wayDid(M_,END_HOW(w));prev=[f,prev[0]];n[w]=(n[w]||0)+1}const one=wayPick(M_,[['bite',1]]);M_.ai=null;return {n,rep,one}})()`), top = Math.max(...Object.values(r.n)) / 400;
  ok(r.rep == 0, 'the last two ways are never used again while another fits'); ok(top < .25, `none above a quarter (${(top * 100).toFixed(0)}%)`); ok(r.one == 'bite', 'and with one way only, it is that one') }
ok(S.ev("Object.values(ENDS).every(E=>MON_DIE[E.how]&&DIE[E.how])&&['dashTree','dashWall','over'].every(k=>DIE[k])"), 'every way has its words for the results');
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
