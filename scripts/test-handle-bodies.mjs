/* Bodies are handled like the living (46g-bodies-in-hand, owner messages 226, 303, 360): grabbed, held, carried, let go, thrown
   (whoever it hits goes down), slammed; somebody who dies in its hands stays there, with one quiet sign, until it lets go; nothing goes
   through the ground, stretches or keeps shaking; the dead stay dead, and where they lie is where the results say.
   node scripts/test-handle-bodies.mjs */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const world = (o = {}) => { const S = nodeSim({seed: 'BODY', hunters: 4, rand: 7, ...o});
  S.ev(`globalThis.M_=monsters()[0];globalThis.V_=G.ents[1];globalThis.O_=G.ents[2];M_.ai=null;G.t=40;globalThis.put=(e,x,z)=>{e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0]};globalThis.EV=[];{const f=fxHook;fxHook=e=>{EV.push(e.type+(e.n&&e.type=='snd'?':'+e.n:''));return f(e)}}
    globalThis.B_=(()=>{const p=G.me.pos;let b,bs=1e9;for(let i=0;i<900;i++){const x=p[0]+(i%30-15)*7,z=p[2]+(floor(i/30)-15)*7;if(hypot(x-p[0],z-p[2])<25||structAt(x,z)||waterAt(x,z)!=null)continue;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z-5)<10)c++});const s=c*3+abs(terrainH(x,z+9)-terrainH(x,z-3))*2;if(s<bs){bs=s;b=[x,z]}}return b})();
    put(M_,...B_);put(V_,B_[0],B_[1]+1.7);put(O_,B_[0]+40,B_[1]);M_.yaw=M_.look=0;V_.yaw=V_.look=PI;
    /* what is worst about the body: how deep in the ground, how long a bone, how fast a joint goes against its middle */
    globalThis.W_={u:0,l:0,j:0};globalThis.pp_=null;
    globalThis.see_=()=>{const P=V_.rig.w,c=P.pel,q=['hea','che','knL','knR','anL','anR','wrL','wrR'];for(const k of q)W_.u=max(W_.u,surf(P[k][0],P[k][2],P[k][1]+1)-P[k][1]);for(const [a,b] of [['pel','che'],['hiL','knL'],['knL','anL'],['shR','elR'],['elR','wrR']])W_.l=max(W_.l,dist(P[a],P[b]));const n=q.map(k=>sub(P[k],c));if(pp_)for(let i=0;i<n.length;i++)W_.j=max(W_.j,dist(n[i],pp_[i])*30);pp_=n};
    globalThis.go_=(n,J={},K={})=>{for(let i=0;i<n;i++){T0+=1/30;const I={...IDLE,yaw:0,pitch:0,...K};simStep(1/30,{[G.me.id]:{...IDLE},[M_.id]:M_.ai?undefined:{...I,...J}});grips();for(const e of G.ents){if(e.state=='dead'&&e.frozen)continue;e.rig.update(e,1/30,surf);if(e.state=='dead'&&e.rig.rag&&e.rig.rag.still>.8&&e.deadT>2.5)e.frozen=1}see_();J={}}};
    globalThis.held=()=>bodyHeld(M_)===V_&&V_.anH?dist(V_.rig.w.che,mix3(M_.rig.w.haL,M_.rig.w.haR,.5)):9;0`); return S };
const fine = (S, m) => { const w = S.json('W_'); ok(w.u < .3 && w.l < .62, `${m}: never deep in the ground (${w.u.toFixed(2)} m) nor stretched (${w.l.toFixed(2)} m)`); S.ev('W_={u:0,l:0,j:0};0') };
{ const S = world(); S.ev("killH(V_,'claw');go_(75);W_.j=0;go_(1,{grab:1});go_(48);0");
  ok(S.ev("M_.state=='hold'&&V_.state=='dead'") && S.ev('held()') < .5, `it takes hold of a body and lifts it (${S.ev('held()').toFixed(2)} m from its hands)`); ok(S.ev('bodyMid(V_)[1]-terrainH(V_.pos[0],V_.pos[2])') > .7, 'up off the ground');
  const p0 = S.json('M_.pos'); S.ev('go_(60,{},{mz:1});0'); const p1 = S.json('M_.pos'); ok(Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 2 && S.ev('held()') < .6, `carries it (${Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(1)} m)`);
  S.ev('go_(30);W_.j=0;go_(60);0'); ok(S.ev('W_.j') < 1.6, `it hangs still in its hands (${S.ev('W_.j').toFixed(2)} m/s)`); ok(S.ev('dist2(V_.pos,bodyMid(V_))') < .6, 'where they are is where the body is');
  S.ev('go_(1,{g:1});go_(120);0'); ok(S.ev("M_.state=='ok'&&M_.vic==null&&V_.state=='dead'&&V_.how=='claw'&&V_.by==null"), 'Drop: it lies there again, as dead as before'); fine(S, 'grabbed, carried, dropped');
  S.ev('go_(1,{},{});{const c=bodyMid(V_);put(M_,c[0],c[2]-1.4);M_.yaw=M_.look=0}go_(3);go_(1,{grab:1});go_(30);0'); ok(S.ev("M_.state=='hold'"), 'and it can take it up again'); S.ev('go_(1,{jump:1});go_(5);0'); ok(S.ev("M_.state=='ok'"), 'a leap lets go of it too: it is never locked to it');
}
{ const S = world(); S.ev("killH(V_,'claw');go_(75);go_(1,{grab:1});go_(30);put(O_,M_.pos[0],M_.pos[2]+7);{const o=add(M_.pos,[0,3,-4]),d=norm(sub(add(O_.pos,[0,1.1,0]),o));go_(1,{thr:1},{ao:o,ad:d});go_(50,{},{ao:o,ad:d})}0");
  ok(S.ev("O_.lastHow=='bowled'&&O_.life<100"), `a thrown body knocks over whom it hits (${S.ev('Math.round(100-O_.life)')} damage)`); S.ev('go_(200);0'); ok(S.ev('dist2(V_.pos,M_.pos)') > 5, `it flies as far as anybody (${S.ev('dist2(V_.pos,M_.pos)').toFixed(1)} m)`); ok(S.ev('dist2(V_.pos,bodyMid(V_))') < .8 && S.ev('!!V_.frozen||V_.rig.rag.sleep||V_.rig.rag.still>.5'), 'and comes to rest where the results will show it'); fine(S, 'thrown');
}
{ const S = world(); S.ev("killH(V_,'claw');go_(75);go_(1,{grab:1});go_(30);go_(1,{atk:1});go_(120);0"); ok(S.ev("M_.state=='ok'&&EV.includes('bhit')&&EV.includes('smash')"), 'slammed down like the living'); fine(S, 'slammed'); }
{ /* a wall in the way: a body in hands does not go through it */ const S = world(); S.ev("V_.life=3;monSeize(M_,V_);go_(25);globalThis.n0=EV.length;killH(V_,'bled');go_(2);0");
  ok(S.ev("M_.state=='hold'&&V_.state=='dead'") && S.ev("EV.filter(e=>e=='limp').length") == 1, 'somebody who dies in its hands stays in them, with one sign of it'); S.ev('go_(90);0'); ok(S.ev('held()') < .6 && S.ev("EV.filter(e=>e=='limp').length") == 1, 'for as long as it likes'); fine(S, 'gone limp');
  S.ev("go_(1,{grab:1});go_(5);0"); ok(S.ev('!!V_.maul') && S.ev("M_.state=='hold'"), 'Finish wrenches at it, and it is still held'); S.ev("hurtMon(M_,60,O_,'shotgun');go_(5);0"); ok(S.ev("M_.state!='hold'&&V_.by==null"), 'a hard hit makes it let go'); }
{ /* finished off by a player: the body is still there to be handled */ const S = world(); S.ev('V_.yaw=V_.look=0;monSeize(M_,V_);go_(20);go_(1,{grab:1,gh:1});for(let i=0;i<9;i++)go_(1,{gh:1});go_(120);0'); ok(S.ev("M_.state=='hold'&&V_.state=='dead'&&V_.how=='squeezed'") && S.ev('held()') < .6, 'after the last blow a player still has them'); }
{ /* an AI: with a body before it and somebody near, now and then the one at the other; it does not stay with a body in its hands */ const S = world(); S.ev("killH(V_,'claw');go_(75);M_.ai=mkMonAI(0);put(O_,M_.pos[0],M_.pos[2]+8);O_.ai=null;M_.ai.bod={h:V_.id,o:O_.id,t:G.t};globalThis.h_=0;for(let i=0;i<150;i++){O_.life=100;go_(1);if(M_.state=='hold'&&M_.vic===V_.id)h_++}0");
  ok(S.ev('h_') > 5 && S.ev('h_') < 100, `an AI takes the body up (${(S.ev('h_') / 30).toFixed(1)} s in its hands)`); ok(S.ev("EV.includes('fling')"), 'and throws it at somebody near'); ok(S.ev("M_.vic!==V_.id"), 'and is after the living again'); fine(S, 'thrown by an AI'); }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
