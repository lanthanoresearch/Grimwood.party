/* The small life of the woods (src/js/34d-wildlife-small.js) in Node, no browser: the owl, birds bursting from trees, crows,
   bats, fish and frogs run without errors, turn up where they should, keep away from people, and a second machine that
   only gets the host's words (or joins late) has the same owl and the same birds.
     node scripts/test-wildlife-small.mjs [seed] */
import { nodeSim } from './lib-node-sim.mjs';
const seed = process.argv[2] || 'SMALL1', A = nodeSim({ seed, rand: 1 }), B = nodeSim({ seed, rand: 1 }); let bad = 0;
const check = (ok, s) => { console.log((ok ? 'ok   ' : 'FAIL ') + s); if (!ok) bad++ };
for (const S of [A, B]) S.ev(`WLF.m=WLF.m||{};window.__c={};window.__snd={};window.__evs=[];sfx=(n)=>{__snd[n]=(__snd[n]||0)+1};{const f=fxHook;fxHook=e=>{if(e.type=='wl')__evs.push(JSON.stringify(e));f(e)}}
  window.__life=dt=>{wilTick(dt);wilLife(dt);for(const k in WLF.list){__c[k]=max(__c[k]||0,WLF.list[k].length/12);for(const v of WLF.list[k])if(!isFinite(v))throw Error('not a number: '+k)}};0`);
B.ev('G.host=0;0');
const tick = (n, I = '{}', set = '') => { for (let k = 0; k < n; k++) {
  A.ev(`{for(let i=0;i<3;i++){${set}__frame(1/30,${I});G.ev.length=0}G.me.hp=G.me.hpM||G.me.hp;CAMV.pos=[...G.me.pos];CAMV.pos[1]+=1.6;__life(.1)}0`);
  const ev = A.json('__evs.splice(0)'); B.ev(`{G.t=${A.ev('G.t')};T0=${A.ev('T0')};CAMV.pos=${A.ev('JSON.stringify(CAMV.pos)')};for(const e of ${JSON.stringify(ev)})fxHook(JSON.parse(e));__life(.1)}0`) } };
tick(300); console.log('after 30 s', A.json('__c'), A.json('__snd'), 'burst/crow', A.json('!!WLF.owl'));
/* ponds: fish hold, frogs sit; then walk into them */
const n = A.ev('PONDS.length'); console.log('ponds', n);
if (n) {
  A.ev(`{const P=PONDS[0];let r=P.R*2.2;G.me.pos=[P.x+r,0,P.z];G.me.pos[1]=terrainH(P.x+r,P.z);window.__c={};G.t=300;0}0`); B.ev('G.t=300;__c={};0');
  tick(300); console.log('by a pond', A.json('__c'), A.json('__snd'), 'frogs', A.ev('WLF.frogs.length'), 'fish places', A.ev('WLF.fish.length'));
  A.ev('window.__f=WLF.frogs.filter(f=>f.k==0).sort((a,b)=>hypot(a.x-G.me.pos[0],a.z-G.me.pos[2])-hypot(b.x-G.me.pos[0],b.z-G.me.pos[2]))[0];0'); tick(120, '{...(a=>({mx:sin(a),mz:cos(a),yaw:a}))(atan2(__f.x-G.me.pos[0],__f.z-G.me.pos[2])),run:1}'); console.log('running in', A.json('__c'), A.json('__snd'));
  check(A.json('__c').frog > 0, 'frogs sit by the pond'); check(A.json('__snd').frog > 0, 'and are heard'); check(A.json('__snd').plop > 0, 'and plop in when somebody comes');
}
for (const S of [A, B]) S.ev('env.dk=1;0');
/* the owl and the roosts: a long run through the trees */
A.ev('G.t=400;window.__snd={};window.__y=0;0'); let owls = 0, close = 99;
for (let k = 0; k < 40; k++) { tick(30, '{mx:sin(__y),mz:cos(__y),yaw:__y,run:1}', "if(hypot(G.me.vel[0],G.me.vel[2])<.5)__y+=.7;"); if (k == 4 || k == 20) A.ev(`WLF.bT=0;for(let i=0;i<30&&!WLF.burst.length;i++)wilLifeHost(G.ents.filter(e=>e.pos),[{p:[G.me.pos[0]+random()*60-30,G.me.pos[1],G.me.pos[2]+random()*60-30],r:120}]);0`), tick(1);
  const o = A.json('WLF.owl&&[WLF.owl.b,WLF.owl.y,G.t>WLF.owl.t+WLF.owl.T,dist(WLF.owl.b,G.me.pos),WLF.owl.t]'), p = B.json('WLF.owl&&[WLF.owl.b,WLF.owl.y]'); if (o && p) { owls++; if (JSON.stringify(o.slice(0, 2)) != JSON.stringify(p)) check(0, 'owl differs ' + JSON.stringify([o, p])); if (o[2]) close = Math.min(close, o[3]) } }
console.log('run', A.json('__c'), A.json('__snd'), 'other machine', B.json('__c'), 'owl seen', owls, 'closest', close.toFixed(1));
check(owls > 3, 'an owl, in the same place on both'); check(A.json('__snd').burstb > 0 && A.json('__c').bird > 0, 'birds burst from a tree'); check(B.json('__c').bird > 0, 'on the other machine too');
check(A.json('__c').bat > 0, 'bats after dark');
const C = nodeSim({ seed }); C.ev(`G.host=0;G.t=${A.ev('G.t')};wilApply(${JSON.stringify(A.json('wilState()'))});CAMV.pos=[...G.me.pos];wilTick(.1);wilLife(.1);0`);
check(JSON.stringify(C.json('WLF.owl&&WLF.owl.b')) == JSON.stringify(A.json('WLF.owl&&WLF.owl.b')), 'late join has the owl');
/* the host leaves: the other machine takes over, startles the deer, and the first one (now only listening) still agrees */
A.ev('G.host=0;__evs.length=0;0'); B.ev('G.host=1;__evs.length=0;G.me.pos=[...CAMV.pos];G.me.pos[1]-=1.6;0'); let words = 0, off = 0, n2 = 0;
/* (an animal whose way is still being worked out on one of them, q.wt, is not compared: how long that takes is up to the machine) */
const where = S => S.json('WIL.g.map(g=>g&&g.awake?g.an.map(q=>q.ok&&!q.wt?[q.o.x,q.o.z]:0):0)');
for (let k = 0; k < 300; k++) {
  if (k == 40) B.ev('{const g=WIL.g.find(g=>g&&g.awake&&g.an.some(q=>q.ok));if(g)wilRun(g,g.an.filter(q=>q.ok),[1,.3],null)}0');
  B.ev('G.t+=.1;T0+=.1;__life(.1);0'); const ev = B.json('__evs.splice(0)'); words += ev.length;
  A.ev(`{G.t=${B.ev('G.t')};T0=${B.ev('T0')};CAMV.pos=${B.ev('JSON.stringify(CAMV.pos)')};for(const e of ${JSON.stringify(ev)})fxHook(JSON.parse(e));__life(.1)}0`);
  if (k % 5 == 0) { const P = where(A), Q = where(B); P.forEach((g, i) => g && g.forEach((q, j) => { if (q && Q[i] && Q[i][j]) { off = Math.max(off, Math.hypot(q[0] - Q[i][j][0], q[1] - Q[i][j][1])); n2++ } })) }
}
check(words > 0 && n2 > 50 && off < .05, `after a change of host both still agree (${words} words, ${n2} looks, ${off.toFixed(3)} m)`);
/* a game without an end (the open woods): the calls are drawn up a stretch at a time, never for all of its ten million seconds */
const E1 = A.json(`(()=>{G.inf=true;G.len=1e7;const o=[];for(const t of [5,1300,36000]){G.t=t;if(wlfStale())wlfCalls();o.push([WLF.calls.length,WLF.calls[0].t,WLF.calls.at(-1).t,wlfStale()?1:0,WLF.crows.length])}return o})()`);
check(E1.every(([n, a, b, st], i) => n > 3 && n < 60 && !st && a >= [0, 1200, 36000][i] && b < [0, 1200, 36000][i] + 1300), 'without an end the calls come a stretch at a time ' + JSON.stringify(E1));
process.exit(bad ? 1 : 0);
