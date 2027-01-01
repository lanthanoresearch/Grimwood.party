// A blow needs a free line (40b-aim-turn meleePick, 46c blowFree and monCanTouch). In Node, the real world and its real buildings:
//   1. A person strikes at another, at the creature, and the Skinwalker as a person at somebody, along every outer and inner wall of a
//      barn, a cabin and the farmhouse, and through the closed sides of an outhouse and a silo: never through the boards.
//   2. The same through an open door, a window and a hole torn in the wall, over a fence and over a table: they land.
//   3. The creature's claws, fists, club, charge and the body it slams down beside somebody: not through a wall either.
// Usage: node scripts/test-blows-walls.mjs [verbose]
import {nodeSim} from './lib-node-sim.mjs';
const verbose = process.argv.includes('verbose'); let bad = 0;
const ok = (c, s) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + s) };
const S = nodeSim({seed: 9, land: 1, ai: 0, monsters: 1, hunters: 4, rand: 5});
S.ev(`G.t=40;G.setup.opt.ff=true;{const m=monsters()[0];m.ai=null;globalThis.M_=m;const H=hunters().filter(e=>e!==G.me);globalThis.A_=G.me;globalThis.V_=H[0];globalThis.U_=H[1];for(const e of G.ents){e.ai=null;e.pos=[900+e.id*9,0,900];e.pos[1]=0}
  globalThis.__away=()=>{for(const e of G.ents)e.pos=[900+e.id*9,0,900]};
  globalThis.__fresh=(e,p,q)=>{Object.assign(e,{state:'ok',st:0,life:maxLife(e),vel:[0,0,0],wv:[0,0],limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],dz:0,bal:0,stum:0,prone:0,crouch:0,kst:0,grabT:0,anim:null,cd:0,hitT:-99,hurtT:-9,at:null,armor:null,vic:null,by:null,stag:0,ground:true,en:100,hs:0});e.rig.rag=null;e.rig.first=1;e.pos=[...p];e.yaw=e.look=atan2(q[0]-p[0],q[2]-p[2]);e.pitch=0;e.rig.update(e,.03,surf)};
  /* one blow of a with thing k at b: how much life it took */
  globalThis.__hit=(a,b,k,p,q)=>{__away();__fresh(a,p,q);__fresh(b,q,p);a.tool=k=='none'?null:{id:7,k,ammo:0};a.lt=null;const l=b.life;a.anim={n:'stab',t:.4,len:1,sl:1,w:1,hit:1};melee(a);a.tool=null;return l-b.life};
  /* the Skinwalker as a person (53e): its blow goes the same way */
  globalThis.__skin=(b,p,q)=>{__away();__fresh(M_,p,q);__fresh(b,q,p);const P={id:M_.id,of:M_,state:'ok',pos:[...p],yaw:M_.yaw,look:M_.yaw,pitch:0,vel:[0,0,0],tool:null,lt:null,anim:{n:'stab',t:.4},rig:M_.rig,limb:[1,1,1,1]};const l=b.life;skinBlow(P);return l-b.life};
  /* the creature at somebody: what it does, played out */
  globalThis.__mon=(b,how,p,q)=>{__away();__fresh(M_,p,q);__fresh(b,q,p);const l=b.life;M_.tool=null;if(how=='smash'){M_.anim={n:'smash',t:.4,len:1,ch:1};smashHit(M_,M_.anim)}
    else if(how=='club'){M_.tool={id:8,k:'bar'};M_.anim={n:'bash',t:.4,len:.8,tg:b.id};bashHit(M_);M_.tool=null}
    else if(how=='charge'){M_.vel=[sin(M_.yaw)*7,0,cos(M_.yaw)*7];M_.anim={n:'barge',t:.1,len:.8,v0:7,hits:[],side:1};bargeStep(M_,M_.anim)}
    else if(how=='slam'){__fresh(U_,madd(p,dirOf(M_.yaw),.9),p);M_.state='hold';M_.vic=U_.id;U_.state='held';U_.by=M_.id;monRelease(M_,U_,'slam')}
    else for(const v of [1,2,3]){const a=M_.anim={n:'claw',t:.26,len:.9,v,arm:v==1?0:1,dir:v==3?-1:1,tg:b.id,hits:[],rt:0};for(let t=.26;t<.58;t+=.02){a.t=t;swipeStep(M_,a)}}
    M_.anim=null;M_.state='ok';return l-b.life};
  for(const k in WALL_TOUGH)WALL_TOUGH[k]=1e9}0`);
const TOOLS = ['none', 'stick', 'bar', 'fork', 'axe', 'rock', 'machete', 'spear'].filter(k => S.ev(`!!WPN['${k}']`));
/* pairs of places on both sides of a wall: every half metre along it, half a step from the boards on either side. free: the same through what is open */
const pairs = S.json(`(()=>{const out=[];for(const t of ['barn','cabin','house']){const r=REGL.find(r=>r.t==t&&r.h!=null);if(!r)continue;
  for(const [k,c,t0,t1] of WALL_RUN[t])for(let s=t0+.35;s<t1-.3;s+=.5){const A=wallPt(k,c-.55,s),B=wallPt(k,c+.55,s),P=toW(r,...A),Q=toW(r,...B),y=x=>surf(x[0],x[1],r.h+.6),p=[P[0],y(P),P[1]],q=[Q[0],y(Q),Q[1]];if(propHit([p[0],p[1]+1,p[2]],.1)||propHit([q[0],q[1]+1,q[2]],.1))continue;
    /* is there an opening here, so wide that an arm goes through? */
    const on=segR(r).filter(x=>wallOn(x,k,c)).some(x=>{const i=k=='u'?0:1;return s>min(x[i],x[i+2])-.02&&s<max(x[i],x[i+2])+.02}),H=holR(r).filter(h=>{const i=k=='u'?0:1,j=1-i;return abs(h[j]-c)<.01&&s>min(h[i],h[i+2])+.1&&s<max(h[i],h[i+2])-.1})[0];
    const near=segR(r).filter(x=>wallOn(x,k,c)).some(x=>{const i=k=='u'?0:1;return s>min(x[i],x[i+2])-.25&&s<max(x[i],x[i+2])+.25});
    if(on||!near)out.push({t,p,q,what:on?'wall':H?(H[4]>.3?'window':'door'):'door'})}}return out})()`);
const tally = (name, fn, list) => { const R = {}; for (const P of list) { const a = R[P.t + ' ' + P.what] ||= [0, 0]; for (const [p, q] of [[P.p, P.q], [P.q, P.p]]) { a[1]++; if (fn(p, q) > 0) a[0]++ } } return Object.entries(R).map(([k, [a, b]]) => [k, a, b]) };
const J = JSON.stringify;
const say = (name, fn) => {
  const R = tally(name, fn, pairs), W = R.filter(r => / wall$/.test(r[0])), O = R.filter(r => !/ wall$/.test(r[0])), s = L => L.map(([k, a, b]) => `${k} ${a}/${b}`).join(', ');
  ok(W.length && W.every(r => r[1] == 0), `${name} through a wall: lands ${s(W)}`); ok(O.length && O.every(r => r[1] > r[2] * .9), `${name} through what is open: lands ${s(O)}`);
};
console.log(`${pairs.length} places along the walls`);
{ let i = 0; say('a person at a person', (p, q) => S.ev(`__hit(A_,V_,'${TOOLS[i++ % TOOLS.length]}',${J(p)},${J(q)})`)) }
{ let i = 0; say('a person at the creature', (p, q) => S.ev(`__hit(A_,M_,'${TOOLS[i++ % TOOLS.length]}',${J(p)},${J(q)})`)) }
say('the Skinwalker as a person', (p, q) => S.ev(`__skin(V_,${J(p)},${J(q)})`));
for (const how of ['claw', 'smash', 'club', 'charge', 'slam']) { const R = tally(how, (p, q) => S.ev(`__mon(V_,'${how}',${J(p)},${J(q)})`), pairs.filter((_, i) => i % 3 == 0 || _.what != 'wall')), W = R.filter(r => / wall$/.test(r[0])), D = R.filter(r => / door$/.test(r[0])), s = L => L.map(([k, a, b]) => `${k} ${a}/${b}`).join(', ');
  ok(W.every(r => r[1] == 0), `the creature's ${how} through a wall: lands ${s(W)}`); ok(D.every(r => r[1] > r[2] * .6), `  through an open door: ${s(D)}`) }
/* crouched and lying, both of them */
{ let n = 0, m = 0; for (const P of pairs.filter(P => P.what == 'wall' && P.t != 'house').slice(0, 40)) for (const st of ['crouch', 'prone']) { m++; if (S.ev(`(()=>{const f=__fresh;globalThis.__fresh=(e,p,q)=>{f(e,p,q);e.${st}=1};try{return __hit(A_,V_,'fork',${J(P.p)},${J(P.q)})}finally{globalThis.__fresh=f}})()`) > 0) n++ } ok(n == 0, `crouched or lying, through a wall: lands ${n} of ${m}`) }
/* things with closed sides, and things one strikes over: put down on a flat free spot, if there is none in this wood */
const prop = k => S.ev(`(()=>{let b=PROPS.find(p=>p.k=='${k}'&&!p.off&&propsAt(p.x,p.z).includes(p));for(let i=0;i<600&&!b;i++){const a=i*2.4,r=40+i*.7,x=sin(a)*r,z=cos(a)*r;if(propsAt(x,z).length||waterAt(x,z)!=null||structAt(x,z)||abs(terrainH(x+2,z)-terrainH(x-2,z))+abs(terrainH(x,z+2)-terrainH(x,z-2))>.3)continue;let t=0;treesNear(x,z,q=>{if(hypot(q.x-x,q.z-z)<4)t=1});if(t)continue;
  b=addProp('${k}',x,z,.3);propLay(b);for(const i of [-3,0,3])for(const j of [-3,0,3]){const k=fgk(b.x+i,b.z+j);let a=PGRID.get(k);if(!a)PGRID.set(k,a=[]);if(!a.includes(b))a.push(b)}}globalThis.THING_=b;return !!b})()`);
const at = (u, w) => S.json(`(()=>{const [x,z]=pW(THING_,${u},${w});return [x,surf(x,z,THING_.y+.8),z]})()`), poke = (a, b) => S.ev(`__hit(A_,V_,'fork',${J(at(...a))},${J(at(...b))})`);
{ const L = prop('outhouse') ? [[[1.35, 0], [0, .1]], [[-1.35, .2], [0, .1]], [[0, -1.4], [0, .1]], [[0, .1], [1.35, 0]]].map(q => poke(...q)) : [9]; ok(L.every(v => v == 0), `an outhouse: not through its sides or its back (life taken ${L.map(v => v.toFixed(0)).join(', ')})`) }
ok(poke([0, 1.9], [0, .2]) > 0 && poke([0, .2], [0, 1.9]) > 0, '  in and out at its door');
ok(prop('fence') && poke([0, -.6], [0, .6]) > 0, 'over a fence'); ok(prop('woodpile') && poke([0, -.9], [0, .9]) > 0, 'over a woodpile');
/* (three swings: the boards take them all, the last one breaks them, and whoever stood behind them keeps their life) */
{ prop('outhouse'); S.ev('THING_.dm=0;0'); const c = S.ev(`__mon(V_,'claw',${J(at(2, 0))},${J(at(0, .1))})`), br = S.ev('smashList().has(THING_.id)?1:0') || prop('outhouse') && 0, d = S.ev(`__mon(V_,'claw',${J(at(0, 2.2))},${J(at(0, .2))})`); ok(c == 0 && d > 0, `the creature's claws at somebody in an outhouse: ${c.toFixed(0)} through its side (${br ? 'then it is broken' : 'it still stands'}), ${d.toFixed(0)} in at its door`) }
{ const r = S.json(`SILOS.length`), q = r ? S.json(`(()=>{const P=SILOS[0],L=[];for(let i=0;i<24;i++){const a=i/24*TAU,f=r=>{const [x,z]=pW(P,sin(a)*r,cos(a)*r);return [x,P.y+1.1,z]};L.push([f(SILO.r-.6),f(SILO.r+.6),siloHole(a,0)?1:0])}return L})()`) : []; let n = 0; for (const [p, s, h] of q) if (!h && S.ev(`__hit(A_,V_,'fork',${J(s)},${J(p)})`) > 0) n++; if (r) ok(n == 0, `through the wall of a silo: lands ${n} of ${q.filter(x => !x[2]).length}`) }
console.log(bad ? `blows and walls: ${bad} FAILED` : 'blows and walls: ALL GOOD'); process.exit(bad ? 1 : 0);
