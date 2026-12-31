/* A body can be struck like anybody else (owner message 226, 88o-bodies): by a player's creature (feet, hands), by people's
   weapons and shots; it moves, comes to rest again, loses what is struck often enough; the AI leaves the dead alone.
   node scripts/test-bodies-struck.mjs */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const world = (o = {}) => { const S = nodeSim({seed: 9, land: 1, ai: 0, monsters: 1, hunters: 3, rand: 5, ...o});
  S.ev(`G.setup.solo=false;G.setup.opt={...G.setup.opt,ff:true};G.t=40;RISK.k=0;{const me=G.me,m=monsters()[0];globalThis.M_=m;m.ai=null;const H=hunters().filter(e=>e!==me);globalThis.V_=H[0];H[1].pos[0]+=60;V_.pos=add(me.pos,[2,0,0]);V_.pos[1]=terrainH(V_.pos[0],V_.pos[2]);m.pos=add(me.pos,[40,0,0]);m.pos[1]=terrainH(m.pos[0],m.pos[2]);
    globalThis.mid=()=>bodyMid(V_);globalThis.beat=(I,n)=>{for(let i=0;i<n;i++)__frame(1/30,I)}}0`); return S };
const dead = S => { S.ev("killH(V_,'bled');0"); S.step(150) };
/* the creature a player leads: G.me is the creature here */
const asMon = S => S.ev(`G.me=M_;{const c=mid();M_.pos=add(c,[0,0,-1.3]);M_.pos[1]=terrainH(M_.pos[0],M_.pos[2]);M_.yaw=M_.look=0;M_.vel=[0,0,0]}0`);
{ const S = world(); dead(S); ok(S.ev("V_.state=='dead'&&!!V_.rig.rag.sleep"), 'a body lies still'); asMon(S); S.step(5);
  ok(S.ev('!!monTarget(M_)'), 'the creature goes for a body as for anybody'); const p0 = S.json('mid()'); let ev = 0, mv = 0;
  S.ev('globalThis.__b=0;{const f=fxHook;fxHook=e=>{if(e.type=="bhit")__b++;return f(e)}}0');
  for (let i = 0; i < 12; i++) { S.ev('{const c=mid();M_.look=atan2(c[0]-M_.pos[0],c[2]-M_.pos[2]);0}'); S.step(1, {atk: 1}); S.step(40); const p = S.json('mid()'); mv = Math.max(mv, Math.hypot(p[0] - p0[0], p[2] - p0[2])) } ev = S.ev('__b');
  ok(ev >= 6, `its blows land on it (${ev} of 12)`); ok(mv > .05 && mv < 4, `it is pushed about (${mv.toFixed(2)} m)`);
  ok(S.ev("V_.state=='dead'"), 'and stays dead'); const left = S.ev('V_.limb.filter(Boolean).length+(V_.headless?0:1)'); ok(left < 5, `parts come off (${left} of 5 left)`);
  S.ev('M_.pos[0]+=30;M_.pos[1]=terrainH(M_.pos[0],M_.pos[2]);0'); S.step(330);
  /* (at rest is either mark: asleep (41), or frozen once it has been still for .8 s (85), whichever comes first; and then no part of it moves) */
  S.ev('globalThis.__r=Object.entries(V_.rig.rag.p).map(([k,p])=>[k,[...p]]);0'); const rest = S.ev('!!(V_.rig.rag.sleep||V_.frozen)'); S.step(60); const crept = S.ev('max(...__r.map(([k,p])=>dist(p,V_.rig.rag.p[k])))');
  ok(rest && crept < .001, `it comes to rest again (moved ${(crept * 1000).toFixed(2)} mm in two seconds)`); ok(!S.ev('Object.values(V_.rig.rag.p).some(p=>p.some(x=>x!==x))'), 'every place stays a place') }
{ const S = world(); dead(S); asMon(S); S.step(3); S.ev('globalThis.__b=0;{const f=fxHook;fxHook=e=>{if(e.type=="bhit")__b++;return f(e)}}0'); for (let i = 0; i < 5; i++) { S.step(1, {grab: 1}); S.step(45) }
  ok(S.ev('__b') >= 3, `its hands wrench at it (${S.ev('__b')} of 5)`); ok(S.ev("M_.state=='hold'&&V_.state=='dead'"), 'and has hold of it (owner message 303)'); S.step(1, {g: 1}); S.step(5); ok(S.ev("M_.state=='ok'&&V_.state=='dead'"), 'until it lets go') }
{ const S = world({ai: 1}); dead(S); S.ev('M_.ai=mkMonAI(0);M_.pos=add(mid(),[0,0,-1.3]);0'); ok(!S.ev('monTarget(M_)===V_') && !S.ev('canStrike(M_,V_)'), 'the AI creature leaves the dead alone') }
{ const S = world(); dead(S); S.ev(`globalThis.__b=0;{const f=fxHook;fxHook=e=>{if(e.type=="bhit")__b++;return f(e)}}{const c=mid(),me=G.me;me.pos=add(c,[0,0,-.9]);me.pos[1]=terrainH(me.pos[0],me.pos[2]);me.look=me.yaw=0;me.tool={id:7,k:'axe'};refreshHold(me)}0`);
  for (let i = 0; i < 6; i++) { S.ev('{const c=mid(),m=G.me;m.look=atan2(c[0]-m.pos[0],c[2]-m.pos[2]);m.en=100;0}'); S.step(1, {atk: 1}); S.step(80) } ok(S.ev('__b') >= 4, `a person's axe lands on it (${S.ev('__b')} of 6)`); ok(S.ev('G.me.life') > 99, 'nothing happens to whoever strikes') }
{ const S = world(); dead(S); S.ev(`globalThis.__b=0;{const f=fxHook;fxHook=e=>{if(e.type=="bhit")__b++;return f(e)}}{const c=mid(),me=G.me;me.pos=add(c,[0,0,-3]);me.pos[1]=terrainH(me.pos[0],me.pos[2]);const o=add(me.pos,[0,1.45,0]),h=shotHit(me,o,norm(sub(c,o)),40,false);globalThis.__h=h&&h.h===V_;if(h)shotPerson(h.h,h.part,78,me,1)}0`); ok(S.ev('__h&&__b==1'), 'a shot meets it') }
{ /* the living beside a body: the creature is not kept from them */ const S = world(); dead(S); asMon(S); S.ev("{const o=hunters().find(e=>alive(e));globalThis.O_=o;o.ai=null;o.pos=add(M_.pos,[.2,0,2.2]);o.pos[1]=terrainH(o.pos[0],o.pos[2]);M_.at=null}0");
  S.step(1, {atk: 1}); S.step(30); console.log('     (somebody standing over the body: life ' + S.ev('O_.life|0') + ')') }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
