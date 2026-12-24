// Objectives (owner messages 227 to 230; src/js/55e-missions.js, 55f-samples.js), in Node without a browser: all of the places
// stand there from the start, done in any order and two at a time; a signal is put out on its own, for good; the sample cases
// are carried, slow you down, fall when you do and cannot be lost; won when the last one lies in the drop zone, whoever is
// there; a late joiner, a new host and an older page agree; the AI does whole nights.
// node scripts/test-missions.mjs [rules,carry,ai]
import {BRING} from './lib-objectives.mjs';
import {nodeSim} from './lib-node-sim.mjs';
const ONLY = (process.argv[2] || '').split(',').filter(Boolean), want = k => !ONLY.length || ONLY.includes(k), t0 = Date.now();
const CAP = +process.env.CAP || 150;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const night = (n, seed, o = {}) => nodeSim({seed, land: o.map ?? 1, rand: 3, hunters: o.h || 2, ai: o.ai ? 1 : 0, setup: {mode: 'obj', goals: n, mis: 1, len: 0, opt: {map: o.map ?? 1, nb: 2}, ...o.s}});
/* put somebody at a job (or at its lamp), looking at it */
const PUT = `globalThis.put=(e,i,lamp)=>{const x=jobsOf().T[i],p=lamp?x.sg:x.p,q=lamp?x.p:x.sg,d=Math.max(.01,dist2(p,q)),k=Math.min(1.1,d*.4);e.state='ok';e.life=100;e.pos=[p[0]+(q[0]-p[0])/d*k,p[1],p[2]+(q[2]-p[2])/d*k];const y=terrainH(e.pos[0],e.pos[2]);if(Math.abs(y-p[1])<2.5&&!structAt(p[0],p[2]))e.pos[1]=y;e.vel=[0,0,0];e.look=e.yaw=atan2(p[0]-e.pos[0],p[2]-e.pos[2]);e.pitch=-.5;e.usedE=0;e.use=e.act=null};globalThis.H=k=>hunters()[k];{const f=say;say=(t,s)=>{globalThis.__said=t;f(t,s)}};
/* two people using at once: their inputs side by side */
globalThis.both=(n,IA,IB)=>{for(let k=0;k<n;k++){T0+=1/30;simStep(1/30,{1:{...IDLE,yaw:H(0).look,pitch:H(0).pitch,...IA},2:{...IDLE,yaw:H(1).look,pitch:H(1).pitch,...IB}});for(const e of G.ents)e.rig.update(e,1/30,surf)}};0`;

if (want('rules')) {
  const S = night(4, 'MISA'), E = S.ev, J = S.json; E(PUT); E(BRING); E(`H(1).own='bo';0`);
  E(`jobsOf().T.forEach((x,i)=>{if(!x.t){Object.assign(x,{...JOBS.box,k:'job',j:'box'});jobsOf().J[i][0]='box'}});0`);   // (work at each of them, whatever this seed gave)
  const T = J(`jobsOf().T.map(x=>[x.j,x.in,x.p,x.sg])`);
  ok(T.length == 4 && E('goalsOf()') == 4 && E('G.mp.S.length') == 1, 'four places from the first second: ' + T.map(t => t[0] + ' ' + t[1]).join(', '));
  const gap = Math.min(...T.flatMap((a, i) => T.slice(i + 1).map(b => Math.hypot(a[2][0] - b[2][0], a[2][2] - b[2][2])))); ok(gap > 60, `spread over the woods: no two nearer than ${gap.toFixed(0)} m`);
  const smoke = () => J(`jobsOf().T.map((x,i)=>{const parts=[],LC=[],keep=jobsOf();const c=[x.sg[0]+60,x.sg[1]+40,x.sg[2]];jobLights({T:keep.T.map((y,k)=>k==i?y:{...y,sg:[9e4,0,9e4],p:[9e4,0,9e4]})},c,LC,parts,null);return parts.filter(p=>p.t==3&&p.c[2]>p.c[0]*2).length})`);
  ok(smoke().every(n => n > 5), 'each has its own blue smoke: ' + smoke().join(' '));
  /* the third first; the prompt at the job is the job, at the lamp the lamp */
  E('put(H(0),2,0)'); let q = J('interact(H(0))'); ok(q && q.a == 'mode' && q.i == 2, 'at the third: ' + (q && q.s));
  E('put(H(0),2,1)'); q = J('interact(H(0))'); ok(q && q.a == 'sig' && q.i == 2 && q.t > 2.5 && q.t < 3.6, 'at its lamp: ' + (q && q.s));
  /* never the lamp when both are in reach */
  ok(J(`(()=>{const x=jobsOf().T[2],k=[...x.sg];x.sg=[...x.p];put(H(0),2,0);const q=interact(H(0));x.sg=k;return q.a})()`) == 'mode', 'the job goes before the lamp when both are in reach');
  /* two at once, at different ones */
  E('put(H(0),2,0);put(H(1),0,0);both(20,{use:1},{use:1})'); ok(E(`!!(H(0).use&&H(1).use)`) && E('jobsDone()') == 0, 'two people at work at once, at different ones');
  E('both(300,{use:1},{use:1})'); ok(E('jobsDone()') == 0 && E('!!(G.md.op[2]&&G.md.op[0]&&!G.md.op[1])') && J('G.md.by')[2] == 1 && J('G.md.by')[0] == 2, 'both done, it is known who did which, and their cases can be taken');
  E('bring(H(0),2);bring(H(1),0)'); S.step(2); ok(E('jobsDone()') == 2 && !E('G.winner') && /brought in a sample case\. Two left\./.test(E('__said')), 'brought in, said in words: ' + E('__said'));
  ok(smoke().every(n => n > 5), 'a finished place goes on smoking');
  /* the signal out: held about three seconds, for good, and nothing else changes */
  E('put(H(0),2,1);G.me=H(0);0'); S.step(60, {use: 1}); ok(!E('sigOut(2)'), 'two seconds at the lamp are not enough'); S.step(70, {use: 1});
  ok(E('sigOut(2)') && E('jobsDone()') == 2, 'then it is out, and the job stays done');
  E('G.t+=30'); let s = smoke(); ok(s[2] == 0 && s[0] > 5 && s[1] > 5 && s[3] > 5, 'its smoke is gone, the others burn on: ' + s.join(' '));
  E('put(H(0),2,1)'); ok((J('interact(H(0))||{}').a) != 'sig', 'nothing more to do at that lamp');
  E('put(H(0),1,1)'); S.step(130, {use: 1}); ok(E('sigOut(1)') && !E('G.md.d[1]'), 'a signal can go out before its job is done');
  E('put(H(0),1,0)'); q = J('interact(H(0))'); ok(q.a == 'mode' && q.i == 1, 'and the job is still there to be done');
  /* the full state for somebody who comes in late; a page whose own list is another one; an older page */
  const F = J('modeWire()'); ok(F.J.length == 4 && F.sg[1] == 1 && F.sg[2] == 1 && F.d[0] == 1, 'the full state has the list, what is done and which signals are out');
  const L = nodeSim({seed: 'MISA', land: 1, rand: 9, setup: {mode: 'obj', goals: 4, mis: 1, opt: {map: 1, nb: 2}}});
  ok(JSON.stringify(L.json('jobsOf().J.map(a=>a.slice(1))')) == JSON.stringify(F.J.map(a => a.slice(1))) && JSON.stringify(L.json('jobsOf().Z')) == JSON.stringify(F.Z), 'a second page makes the same list by itself');
  L.ev(`G.host=0;modeApply(${JSON.stringify(F)});0`); ok(L.ev('jobsDone()') == 2 && L.ev('sigOut(1)&&sigOut(2)&&!sigOut(0)') && L.ev('curStage().k') == 'jobs', 'a late joiner sees the same: 2 done, 2 signals out');
  L.ev(`G.mp.S=[jobStage([['box',10,0,10,12,0,12,null,null]])];modeApply(${JSON.stringify(F)});0`); ok(JSON.stringify(L.json('jobsOf().J')) == JSON.stringify(F.J), 'a page with another list takes the host\'s');
  ok(F.st == 99, 'a page from before knows only stages: it is sent past the last one');
  /* that page becomes the host: it goes on from there */
  L.ev(`G.host=1;G.me.life=100;for(const m of monsters())m.pos=[600,0,600];0`); L.ev(BRING); L.ev('bring(G.me,1);bring(G.me,3)'); L.step(2); ok(L.ev('G.winner') == 'jobs', 'handed over, the new host brings it to the end');
  /* a host with the older page: its setup says nothing, so its rules hold */
  ok(L.json(`modePlan({seed:'old',mode:'obj',goals:4}).S.map(s=>s.k)`).length > 3, 'a host with the older page is followed by the old rules');
  ok(L.json(`(()=>{const a=setGoals({goals:6}),b=setGoals({});return [a,b]})()`).join() == '6,4', 'a saved setup keeps its number');
  /* the end */
  ok(E('modeLateOK()'), 'people may still come in with two left'); E('put(H(0),1,0);G.me=H(0);0'); S.step(260, {use: 1}); E('bring(H(0),1)'); S.step(2); ok(E('jobsDone()') == 3 && !E('G.winner') && !E('modeLateOK()'), 'one left: the night goes on, nobody new comes in for it');
  E('killH(H(1),"claw");put(H(0),3,0);0'); S.step(260, {use: 1}); ok(!E('G.winner'), 'the work at the last place done: not over yet'); E('bring(H(0),3)'); S.step(2);
  ok(E('G.winner') == 'jobs', 'the last case in: won'); const R = J('(()=>{const R=G.R||result("jobs");return {h:modeHead(R),l:modeLine(R),a:R.P.map(p=>[p.ok,jobsDid(p)]),w:monWon(R)}})()');
  ok(R.a[0][0] == 1 && R.a[1][0] == 0 && !R.w && R.a[0][1] && R.a[1][1], `${R.h}. ${R.l} / ${R.a.map(a => a[1]).join(' / ')}`);
  /* nobody left; the monster dead */
  E(`G.winner=null;G.md.d=[];G.md.op=[];G.md.cs=[];H(0).state='ok';0`); ok(E(`(()=>{killH(H(0),'claw');modeEnd();return G.winner})()`) == 'monster', 'everybody dead: the monster\'s night');
  /* few buildings or none: still as many as chosen, no work twice before all have been */
  const W = J(`[1,2,3,4,5,6,7,8].flatMap(n=>['a','b','c','d'].map(s=>modePlan({seed:s+n,mode:'obj',goals:n,mis:1}).S[0].T.map(x=>x.j)))`);
  ok(W.every((w, i) => w.length == Math.floor(i / 4) + 1), 'always as many as chosen'); const all = new Set(W.flat()); ok(all.size == 8, 'every kind comes up: ' + [...all].join(', '));
  ok(W.every(w => Math.abs(w.filter(k => k == 'case').length - w.length / 2) <= 1), 'about half of them are cases to take');
}
if (want('carry')) {
  const S = night(8, 'MISC'), E = S.ev, J = S.json; E(PUT); E(BRING); E(`H(1).own='bo';G.me=H(0);for(const m of monsters()){m.ai=null;m.pos=[0,terrainH(0,-400),-400]};0`);
  E(`globalThis.cases=(e,n)=>{const S=jobsOf();S.T.forEach((x,i)=>{G.md.op[i]=1;if(G.md.d[i])return;G.md.cr[i]=i<n?e.id:null;G.md.cs[i]=null});refreshHold(e)};globalThis.flat=e=>{const Z=jobsOf().Z,a=atan2(-Z[2],-Z[0]);e.state='ok';e.life=100;e.en=100;e.tired=false;e.pos=[Z[0]+sin(a)*3,Z[1],Z[2]+cos(a)*3];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.vel=[0,0,0];e.act=e.use=e.anim=null;e.usedE=0;e.look=e.yaw=a};smpArr();0`);
  /* the drop zone */
  const Z = J(`(()=>{const Z=jobsOf().Z;return {z:Z,far:hypot(Z[0],Z[2]),dry:waterAt(Z[0],Z[2])==null,tree:(()=>{let n=0;treesNear(Z[0],Z[2],q=>{if(hypot(q.x-Z[0],q.z-Z[2])<4)n++});return n})(),near:min(...jobsOf().T.map(x=>dist2(x.p,Z)))}})()`);
  ok(Z.far < 80 && Z.dry && !Z.tree && Z.near > 20, `the drop zone: open dry ground ${Z.far.toFixed(0)} m from the start, ${Z.near.toFixed(0)} m from the nearest place`);
  const red = J(`(()=>{const parts=[],LC=[],Z=jobsOf().Z;dropLights(jobsOf(),[Z[0]+150,Z[1]+40,Z[2]],LC,parts,.03);return [parts.filter(q=>q.t==3&&q.c[0]>q.c[2]*2).length,LC.length,Math.max(...parts.filter(q=>q.t!=3).map(q=>q.p[1]-Z[1]))]})()`);
  ok(red[0] > 8 && red[1] == 2 && red[2] < 15, `red smoke over it, flares on the ground, nothing hanging in the air (${red[0]} puffs)`);
  const Zs = J(`['a','b','c','d','e','f'].map(s=>{const S=modePlan({seed:s,mode:'obj',goals:8,mis:1}).S[0],Z=S.Z;return [hypot(Z[0],Z[2]),waterAt(Z[0],Z[2])==null,min(...S.T.map(x=>dist2(x.p,Z)))]})`); ok(Zs.every(z => z[0] < 80 && z[1] && z[2] > 20), 'on every night: ' + Zs.map(z => z[0].toFixed(0) + ' m').join(' '));
  /* taking one */
  const c0 = J('jobsOf().T.findIndex(x=>!x.t)'), w0 = J('jobsOf().T.findIndex(x=>x.t)');
  E(`put(H(0),${c0},0);(()=>{const e=H(0),p=jobsOf().T[${c0}].h;e.look=e.yaw=atan2(p[0]-e.pos[0],p[2]-e.pos[2]);e.pitch=lookAt(e,p,.25)[1]})();0`); let q = J('interact(H(0))'); ok(q && q.a == 'smp' && q.i == c0, 'at a case: ' + (q && q.s));
  E('both(40,{use:1},{})'); ok(E('loadOf(H(0))') == 1 && J('G.md.br')[c0] == 1, 'held for a moment: they have it');
  E(`(()=>{const e=H(0),p=jobsOf().T[${w0}].h;e.pos=[...p];e.look=0})();0`); ok(!E(`smpLies(jobsOf().T[${w0}],${w0})`) && (J('interact(H(0))||{}').a) != 'smp', 'where there is work to do first, the case is shut away');
  /* how fast, with how many */
  const pace = J(`[0,1,2,3,4,8].map(n=>{const e=H(0);cases(e,n);return n+':'+loadWalk(e)})`); const v = {};
  for (const [n, run] of [[0, 1], [1, 1], [2, 1], [3, 1], [8, 1], [0, 0], [2, 0]]) { E(`flat(H(0));cases(H(0),${n});0`); S.step(45, {mz: 0, mx: 0}); let top = 0; for (let k = 0; k < 10; k++) { E(`H(0).en=100`); S.step(5, {mx: E('sin(H(0).look)'), mz: E('cos(H(0).look)'), run}); top = Math.max(top, E('hypot(H(0).vel[0],H(0).vel[2])')) } v[n + (run ? 'r' : 'w')] = +top.toFixed(2); E(`cases(H(0),0);G.md.cs=[];G.md.d=[];G.winner=null;0`) }
  ok(v['1r'] > v['0r'] * .8 && v['1r'] < v['0r'] * .97 && v['2r'] < v['0w'] * .85 && v['3r'] < v['2r'] && v['8r'] < v['3r'] && v['8r'] > .2, 'metres a second: ' + JSON.stringify(v) + '; ' + pace.join(' '));
  E('flat(H(0));cases(H(0),1);0'); const n1 = E(`(H(0).vel=[0,0,2],noiseOf(H(0)))`); E('cases(H(0),4);0'); ok(E(`(H(0).vel=[0,0,1.5],noiseOf(H(0)))`) > n1, 'more of them are louder');
  /* both hands full: no swing, no shot, no throw; put down with one press, and the hands are free */
  E(`flat(H(0));H(0).pos[0]+=30;H(0).pos[1]=terrainH(H(0).pos[0],H(0).pos[2]);H(0).tool={id:G.nid++,k:'revolver',ammo:5};cases(H(0),3);H(0).cd=0;0`);
  ok(J('H(0).hold').every(h => !h || h.r != 'tool'), 'what they held hangs at the belt'); S.step(1, {atk: 1}); S.step(40, {}); ok(E('H(0).tool.ammo') == 5 && !E('H(0).anim'), 'hands full: no shot'); S.step(1, {thr: 1}); S.step(20); ok(E('!!H(0).tool'), '  and nothing thrown');
  S.step(1, {g: 1}); S.step(20); ok(E('loadOf(H(0))') == 1 && E('!!H(0).tool'), 'one press puts down what is in the hands, one stays on the back');
  const lay = J(`[1,2].map(i=>G.md.cs[i])`); ok(lay.every(p => p && p.every(Number.isFinite)) && E(`dist2(G.md.cs[1],H(0).pos)`) < 2, '  they lie at their feet'); S.step(1, {atk: 1}); S.step(40, {}); ok(E('H(0).tool.ammo') == 4, '  and now a shot goes off');
  S.step(1, {g: 1}); S.step(20); ok(E('loadOf(H(0))') == 0 && E('!!H(0).tool'), 'the second press puts down the last, the third would be the tool'); E('H(0).tool=null;refreshHold(H(0));0');
  /* somebody else takes one of them */
  E(`(()=>{const e=H(1),p=G.md.cs[1];e.state='ok';e.pos=[p[0]+.5,p[1],p[2]];e.look=e.yaw=-PI/2;e.usedE=0})();0`); E('both(40,{},{use:1})'); ok(E('loadOf(H(1))') == 1, 'somebody else picks one up'); ok(E('G.md.br.some(b=>b==2)'), '  and it is theirs now');
  /* down, held, dead: everything falls */
  for (const [w, c] of [['knocked down', `fall(H(0),'trip')`], ['killed', `killH(H(0),'claw')`], ['grabbed', `H(0).state='held'`]]) { E(`flat(H(0));H(0).pos[0]+=25;H(0).pos[1]=terrainH(H(0).pos[0],H(0).pos[2]);cases(H(0),4);${c};smpStep(jobsOf());0`); ok(E('loadOf(H(0))') == 0 && J('G.md.cs.slice(0,4)').every(p => p && p.every(Number.isFinite)), `${w}: all four fall where they are`) }
  E(`G.winner=null;H(0).state='ok';H(0).life=100;H(0).deadT=0;H(0).kst=0;0`);
  /* never lost: over the edge, in deep water, nowhere at all; somebody gone from the game */
  const lost = J(`(()=>{const S=jobsOf(),e=H(0),out=[];let w=null;for(let r=20;r<WR&&!w;r+=6)for(let a=0;a<TAU;a+=.1){const x=cos(a)*r,z=sin(a)*r,l=waterAt(x,z);if(l!=null&&l-terrainH(x,z)>1.5){w=[x,l,z];break}}
    for(const p of [[WR+60,-50,0],w,[NaN,0,NaN],[3e6,0,3e6]]){if(!p){out.push('no water');continue}cases(e,3);e.pos=[...p];smpPut(e,9,0);const L=G.md.cs.slice(0,3);out.push(L.every(q=>q&&q.every(Number.isFinite)&&rimDist(q[0],q[2])<0&&!((waterAt(q[0],q[2])??-1e9)-terrainH(q[0],q[2])>.8)))}return out})()`);
  ok(lost.every(x => x === true || x == 'no water'), 'over the edge, in deep water, nowhere: it lies where somebody can get it: ' + lost.join(' '));
  E(`flat(H(0));cases(H(0),0);G.md.cr[3]=77;smpStep(jobsOf());0`); ok(E('!G.md.cr[3]&&smpLies(jobsOf().T[3],3)'), 'who had it is not in the game any more: it is back where it came from');
  /* the drop zone: a prompt, all at once; and whoever drops one there without meaning to has brought it in as well */
  E(`G.md.d=[];G.md.cs=[];flat(H(0));cases(H(0),3);0`); q = J('interact(H(0))'); ok(q && q.a == 'smpin', 'in the drop zone: ' + (q && q.s)); E('both(40,{use:1},{})'); ok(E('jobsDone()') == 3 && E('loadOf(H(0))') == 0, 'all three are in');
  const slots = J('G.md.cs.slice(0,3)'); ok(new Set(slots.map(p => p[0].toFixed(1) + p[2].toFixed(1))).size == 3 && slots.every(p => Math.hypot(p[0] - Z.z[0], p[2] - Z.z[2]) > 2.5), '  in a row at the side, the middle stays free');
  E(`flat(H(0));G.md.cr[4]=1;killH(H(0),'claw');smpStep(jobsOf());smpStep(jobsOf());0`); ok(E('!!G.md.d[4]') && !E('G.winner'), 'killed in the drop zone with one on them: it counts');
  /* the full state for a late joiner */
  E('G.md.cr[5]=2;0'); const F = J('modeWire()'), L = nodeSim({seed: 'other', land: 1, rand: 9, setup: {mode: 'obj', goals: 3, mis: 1, opt: {map: 1, nb: 2}}});
  L.ev(`G.host=0;modeApply(${JSON.stringify(F)});0`); ok(JSON.stringify(L.json('[jobsOf().J,jobsOf().Z,G.md.cr,G.md.cs,G.md.d,G.md.op]')) == JSON.stringify(J('[jobsOf().J,jobsOf().Z,G.md.cr,G.md.cs,G.md.d,G.md.op]')), 'a late joiner knows where every case is and who has which');
  /* won whoever is there: the last one slides in with nobody near */
  E(`G.md.d=G.md.d.map(()=>1);for(let i=0;i<7;i++)G.md.d[i]=1;G.md.d[7]=0;G.md.cr=[];G.md.op[7]=1;H(1).pos=[200,terrainH(200,0),0];H(1).state='ok';H(1).life=100;0`); S.step(3); ok(!E('G.winner'), 'one still out: not over'); E(`G.md.br[7]=2;G.md.cs[7]=[...jobsOf().Z];0`); S.step(3); ok(E('G.winner') == 'jobs', 'the last case lies there and nobody is near: won');
  ok(J('(()=>{const R=G.R||result("jobs");return R.P.map(p=>jobsDid(p))})()').some(t => /rought in/.test(t)), 'the results say who brought them in');
}
if (want('ai')) for (const [n, h, seed, map] of [[1, 3, 'AIA', 1], [4, 6, 'AIB', 3], [8, 8, 'AIC', 0]]) {
  const S = night(n, seed, {ai: 1, h, map}), E = S.ev, t1 = Date.now();
  /* the first one is the player's and stands still far off: the others do it. The monster hunts as always */
  E(`G.me.pos=[0,terrainH(0,0),0];G.setup.opt.hard=1;0`); let most = 0, log = [], seen = 0;
  while (E('G.t') < 1500 && !E('G.winner')) { S.step(150); const d = E('jobsDone()'); if (d != seen) { seen = d; log.push(Math.round(E('G.t')) + 's') } most = Math.max(most, E(`JOB_CREW?new Set([...JOB_CREW.by.values()].map(q=>q.i)).size:0`)); if (Date.now() - t1 > CAP * 1e3) break }
  const w = E('G.winner') || 'on';
  ok(w == 'jobs' || w == 'people' || seen >= Math.min(n, 1), `${n} jobs, ${h - 1} AI people: ${w} after ${Math.round(E('G.t'))} s, done at ${log.join(' ')}, ${E('G.md.sg.filter(Boolean).length')} signals out, ${E('hunters().filter(alive).length')} of ${h} alive (${((Date.now() - t1) / 1000).toFixed(0)} s here)`);
  if (n > 2) ok(most >= Math.min(3, h - 1), `they split up: ${most} places at a time`);
}
console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (bad ? bad + ' FAILED' : 'ALL GOOD')); process.exit(bad ? 1 : 0);
