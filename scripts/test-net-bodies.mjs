/* Host and guest in one process, a line between them that loses and reorders snapshots as a weak phone's does, and
   creatures that never stop: nobody's body, place or view may ever become 'not a number' on either page (owner messages
   199, 200, 204: people who were hurt vanished on the others' screens, and whoever watched them saw black to the end of the
   night). Then the safety net itself (88j-mend). Usage: node scripts/test-net-bodies.mjs [nights] */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, t, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (x !== '' ? ' (' + x + ')' : '')) };
const CHK = `globalThis.__chk=()=>{const o=[];const go=(v,p,d,S)=>{if(typeof v=='number'){if(v!==v)o.push(p);return}if(!v||typeof v!='object'||d>4||S.has(v)||v instanceof Map||v instanceof Set||G.ents.includes(v))return;S.add(v);if(ArrayBuffer.isView(v)){for(let i=0;i<v.length;i++)if(v[i]!==v[i]){o.push(p+'['+i+']');break}return}for(const k in v)if(k!='ai'&&k!='_hs'&&k!='ap')go(v[k],p+'.'+k,d+1,S)};
  for(const e of G.ents){const S=new Set();for(const k in e)if(k!='ai'&&k!='ap'&&k!='_hs')go(e[k],(e.mon?'M':'H')+e.id+' '+e.state+' '+k,0,S)}return o.slice(0,4)};0`;
const HUNT = `monAI=(m,A,I)=>{let b=null,bd=1e9;for(const h of hunters())if(alive(h)){const d=dist2(h.pos,m.pos);if(d<bd){bd=d;b=h}}if(!b)return;const v=sub(b.pos,m.pos),l=hypot(v[0],v[2])||1;A.wy=atan2(v[0],v[2]);A.wp=bd<3?-.3:0;I.mx=v[0]/l;I.mz=v[2]/l;I.fw=1;I.run=bd>4?1:0;
   if(bd<4.2&&!m.anim){const r=random();if(r<.05)I.atk=1;else if(r<.10)I.grab=1;else if(r<.11)A.hold=.8}if(A.hold>0){A.hold-=.016;I.ah=1;if(A.hold<=0)I.atk=1}if(m.state=='hold'||m.state=='kill'){if(random()<.02)I.atk=1;else if(random()<.01)I.grab=1;else if(random()<.006)I.thr=1}};0`;
const N = +process.argv[2] || 4; let seed = 77; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
let kills = 0, first = null;
for (let n = 0; n < N; n++) {
  const o = {seed: 'NB' + n, land: 1 + n % 5, ai: 1, monsters: 2, hunters: 5, rand: 40 + n}, H = nodeSim(o), C = nodeSim(o); H.ev(CHK); C.ev(CHK); H.ev(HUNT);
  H.ev(`G.setup.solo=false;globalThis.__sent=[];Net.send=(t,d)=>{if(t=='s')__sent.push(JSON.stringify(d))};G.t=60;G.ents.find(e=>e.id==2).own='r2';G.ents.find(e=>e.id==50).own='r3';
    {const c=[G.me.pos[0],G.me.pos[2]];G.ents.forEach((e,i)=>{const a=i*.9,r=e.mon?9:3+i;e.pos=[c[0]+sin(a)*r,0,c[1]+cos(a)*r];e.pos[1]=terrainH(e.pos[0],e.pos[2])})}NSY.full=1;
    {const f=simStep;simStep=(dt,inp)=>{for(const e of G.ents)if(e.own=='r2'||e.own=='r3')e.vt=G.t-.05-random()*.25;return f(dt,inp)}}0`);
  C.ev(`G.setup.solo=false;LB.host=false;G.host=0;Net.id='r2';Net.send=()=>{};G.me=G.ents.find(e=>e.id==2);for(const e of G.ents)e.ai=null;nsReset();globalThis.__now=0;performance.now=()=>__now*1000;0`);
  const Q = []; let T = 0;
  while (T < 26 && +H.ev('hunters().filter(alive).length')) {
    const dt = rnd() < .1 ? .001 + rnd() * .004 : rnd() < .1 ? .05 : .03; T += dt;
    H.ev(`__frame(${dt},{});nsSend(${dt});0`);
    const b = H.json('__chk()'); if (b.length && !first) first = 'host, night ' + n + ', ' + T.toFixed(1) + ' s: ' + b.join(', ');
    for (const s of H.json('__sent.splice(0)')) if (rnd() > .08) Q.push([T + .04 + rnd() * rnd() * .2, s]);
    C.ev(`__now=${T};0`); Q.sort((x, y) => x[0] - y[0]); while (Q.length && Q[0][0] <= T) C.ev(`nsRecv(${Q.shift()[1]});0`);
    C.ev(`T0+=${dt};{const m=G.me;nsFrame(${dt},alive(m)?{...IDLE,yaw:m.look,pitch:0}:null);grips();for(const e of G.ents){if(e.ap)e.fat=e.ap.b;e.rig.update(e,${dt},surf)}}0`);
    const c = C.json('__chk()'); if (c.length && !first) first = 'guest, night ' + n + ', ' + T.toFixed(1) + ' s: ' + c.join(', ');
  }
  kills += +H.ev('hunters().filter(e=>!alive(e)).length');
  if (n == N - 1) { const v = C.json('[...OOPS.keys()]').filter(k => /lost/.test(k)); ok(!v.length, 'the safety net had nothing to do', v.join('; ')) }
}
ok(kills > N * 2, 'the creatures did hurt and kill people', kills + ' in ' + N + ' nights'); ok(!first, 'no one became not a number, on either page', first || '');
/* what the rules change in place (a limb off, one bandage fewer) goes out with the next snapshot, not with the next whole one */
{ const o = {seed: 'NB1', land: 1, ai: 0, monsters: 1, hunters: 2, rand: 4}, H = nodeSim(o), C = nodeSim(o); let T = 0;
  H.ev(`G.setup.solo=false;globalThis.__sent=[];Net.send=(t,d)=>{if(t=='s')__sent.push(JSON.stringify(d))};NSY.full=1;0`);
  C.ev(`G.setup.solo=false;LB.host=false;G.host=0;Net.id='r2';Net.send=()=>{};G.me=G.ents.find(e=>e.id==2);nsReset();globalThis.__now=0;performance.now=()=>__now*1000;0`);
  const run = (s, f) => { for (let t = 0; t < s; t += 1 / 30) { T += 1 / 30; H.ev('__frame(1/30,{});nsSend(1/30);0'); C.ev(`__now=${T};0`); for (const q of H.json('__sent.splice(0)')) C.ev(`nsRecv(${q});0`); C.ev('T0+=1/30;nsFrame(1/30,null);0'); if (f && f()) return t } return 9 };
  H.ev('G.me.pk.med=2;0'); run(2.3); H.ev('NSY.kT=G.t;0'); run(.2); H.ev('wound(G.me,0);G.me.pk.med--;0');
  const t = run(3, () => C.json('(e=>!e.limb[0]&&e.pk.med==1)(G.ents[0])')); ok(t < .5, 'an arm torn off and a bandage used are gone on the other page at once', t.toFixed(2) + ' s');
  H.ev('G.me.life-=20;0'); run(.4); ok(C.ev('G.t-(G.ents[0].hurtT??-9)<1'), 'a blow shows in their face on every page');
  H.ev('{const f=monsterStep;monsterStep=(m,I,dt)=>f(m,{...I,crouch:1},dt)}0'); run(.5); ok(C.ev('monsters()[0].crouch') === true, 'a creature that crouches does so on every page') }
/* the kill known of before its movement */
{ const S = nodeSim({seed: 'NB', land: 1, monsters: 1, hunters: 2}); S.ev(CHK);
  S.ev(`{const m=monsters()[0],h=hunters()[1];m.pos=[...G.me.pos];h.pos=add(m.pos,[0,0,1]);m.state='kill';m.kv=0;m.vic=h.id;m.kp=[...h.pos];h.state='held';h.by=m.id;globalThis.__two=[m,h];m.anim=null;for(let i=0;i<5;i++){grips();for(const e of __two)e.rig.update(e,.03,surf)}}0`);
  ok(!S.json('__chk()').length, 'a kill without its movement yet leaves both whole');
  /* the net: a place, a speed, a bone and the view, broken on purpose */
  S.ev(`{const h=__two[1];h.state='ok';h.by=null;h.an=null;__two[0].state='ok';h.rig.update(h,.03,surf);globalThis.__was=[...h.pos];h.pos=[NaN,1,2];h.vel=[NaN,0,0];h.life=NaN;h.rig.hy=NaN;h.rig.update(h,.03,surf)}0`);
  const r = S.json('({d:dist(__two[1].pos,__was),b:rigBad(__two[1].rig),l:__two[1].life})');
  ok(r.d < .01 && !r.b && r.l > 0, 'someone broken on purpose stands whole where they were, in the same frame', JSON.stringify(r));
  S.ev(`{const h=__two[1];h.state='dead';h.deadT=5;h.rig.update(h,.03,surf);h.rig.sp=NaN;h.rig.ph=NaN;h.rig.hy=NaN;for(let i=0;i<20;i++)h.rig.update(h,.03,surf)}0`); ok(!S.ev('rigBad(__two[1].rig)'), 'and so does a dead body');
  S.ev('CAMV.y=NaN;CAMV.bp=[NaN,1];CAMV.h=NaN;0'); ok(S.ev('mendView([NaN,1,2],[0,0,1],.6)') === false && S.ev('CAMV.y==null&&CAMV.bp==null') && S.ev('mendView([0,1,2],[0,0,1],.6)'), 'a lost view is forgotten and worked out afresh') }
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
