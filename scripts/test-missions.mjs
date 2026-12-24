// Objectives, all of them at once (owner messages 227 to 230; src/js/55e-missions.js), in Node without a browser:
// they all stand there from the start, done in any order and two at a time; a signal is put out on its own, for good; won
// by whoever is alive when the last is done; a late joiner, a new host and an older page agree; the AI does whole nights.
// node scripts/test-missions.mjs [rules,ai]
import {nodeSim} from './lib-node-sim.mjs';
const ONLY = (process.argv[2] || '').split(',').filter(Boolean), want = k => !ONLY.length || ONLY.includes(k), t0 = Date.now();
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const night = (n, seed, o = {}) => nodeSim({seed, land: o.map ?? 1, rand: 3, hunters: o.h || 2, ai: o.ai ? 1 : 0, setup: {mode: 'obj', goals: n, mis: 1, len: 0, opt: {map: o.map ?? 1, nb: 2}, ...o.s}});
/* put somebody at a job (or at its lamp), looking at it */
const PUT = `globalThis.put=(e,i,lamp)=>{const x=jobsOf().T[i],p=lamp?x.sg:x.p,q=lamp?x.p:x.sg,d=Math.max(.01,dist2(p,q)),k=Math.min(1.1,d*.4);e.state='ok';e.life=100;e.pos=[p[0]+(q[0]-p[0])/d*k,p[1],p[2]+(q[2]-p[2])/d*k];const y=terrainH(e.pos[0],e.pos[2]);if(Math.abs(y-p[1])<2.5&&!structAt(p[0],p[2]))e.pos[1]=y;e.vel=[0,0,0];e.look=e.yaw=atan2(p[0]-e.pos[0],p[2]-e.pos[2]);e.pitch=-.5;e.usedE=0;e.use=e.act=null};globalThis.H=k=>hunters()[k];
/* two people using at once: their inputs side by side */
globalThis.both=(n,IA,IB)=>{for(let k=0;k<n;k++){T0+=1/30;simStep(1/30,{1:{...IDLE,yaw:H(0).look,pitch:H(0).pitch,...IA},2:{...IDLE,yaw:H(1).look,pitch:H(1).pitch,...IB}});for(const e of G.ents)e.rig.update(e,1/30,surf)}};0`;

if (want('rules')) {
  const S = night(4, 'MISA'), E = S.ev, J = S.json; E(PUT); E(`H(1).own='bo';0`);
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
  E('both(300,{use:1},{use:1})'); ok(E('jobsDone()') == 2 && J('G.md.by')[2] == 1 && J('G.md.by')[0] == 2, 'both done, and it is known who did which');
  ok(!E('G.winner') && J('jobHud()')[0] == 'Done. 2 left.', 'said in words: ' + J('jobHud()')[0]);
  ok(smoke().every(n => n > 5), 'a finished one goes on smoking');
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
  ok(JSON.stringify(L.json('jobsOf().J')) == JSON.stringify(F.J), 'a second page makes the same list by itself');
  L.ev(`G.host=0;modeApply(${JSON.stringify(F)});0`); ok(L.ev('jobsDone()') == 2 && L.ev('sigOut(1)&&sigOut(2)&&!sigOut(0)') && L.ev('curStage().k') == 'jobs', 'a late joiner sees the same: 2 done, 2 signals out');
  L.ev(`G.mp.S=[jobStage([['box',10,0,10,12,0,12,null,null]])];modeApply(${JSON.stringify(F)});0`); ok(JSON.stringify(L.json('jobsOf().J')) == JSON.stringify(F.J), 'a page with another list takes the host\'s');
  ok(F.st == 99, 'a page from before knows only stages: it is sent past the last one');
  /* that page becomes the host: it goes on from there */
  L.ev(`G.host=1;G.me.life=100;for(const m of monsters())m.pos=[600,0,600];jobDo(G.me,1);jobDo(G.me,3);0`); L.step(2); ok(L.ev('G.winner') == 'jobs', 'handed over, the new host brings it to the end');
  /* a host with the older page: its setup says nothing, so its rules hold */
  ok(L.json(`modePlan({seed:'old',mode:'obj',goals:4}).S.map(s=>s.k)`).length > 3, 'a host with the older page is followed by the old rules');
  ok(L.json(`(()=>{const a=setGoals({goals:6}),b=setGoals({});return [a,b]})()`).join() == '6,4', 'a saved setup keeps its number');
  /* the end */
  ok(E('modeLateOK()'), 'people may still come in with two left'); E('put(H(0),1,0);G.me=H(0);0'); S.step(260, {use: 1}); ok(E('jobsDone()') == 3 && !E('G.winner') && !E('modeLateOK()'), 'one left: the night goes on, nobody new comes in for it');
  E('killH(H(1),"claw");put(H(0),3,0);0'); S.step(260, {use: 1});
  ok(E('G.winner') == 'jobs', 'the last one done: won'); const R = J('(()=>{const R=G.R||result("jobs");return {h:modeHead(R),l:modeLine(R),a:R.P.map(p=>[p.ok,jobsDid(p)]),w:monWon(R)}})()');
  ok(R.a[0][0] == 1 && R.a[1][0] == 0 && !R.w && R.a[0][1] && R.a[1][1], `${R.h}. ${R.l} / ${R.a.map(a => a[1]).join(' / ')}`);
  /* nobody left; the monster dead */
  E(`G.winner=null;G.md.d=[];H(0).state='ok';0`); ok(E(`(()=>{killH(H(0),'claw');modeEnd();return G.winner})()`) == 'monster', 'everybody dead: the monster\'s night');
  /* few buildings or none: still as many as chosen, no work twice before all have been */
  const W = J(`[1,2,3,4,5,6,7,8].flatMap(n=>['a','b','c','d'].map(s=>modePlan({seed:s+n,mode:'obj',goals:n,mis:1}).S[0].T.map(x=>x.j)))`);
  ok(W.every((w, i) => w.length == Math.floor(i / 4) + 1), 'always as many as chosen'); const all = new Set(W.flat()); ok(all.size == 8, 'every kind comes up: ' + [...all].join(', '));
  ok(W.every(w => Math.abs(w.filter(k => k == 'case').length - w.length / 2) <= 1), 'about half of them are cases to take');
}
if (want('ai')) for (const [n, h, seed, map] of [[1, 3, 'AIA', 1], [4, 6, 'AIB', 3], [8, 8, 'AIC', 0]]) {
  const S = night(n, seed, {ai: 1, h, map}), E = S.ev, t1 = Date.now();
  /* the first one is the player's and stands still far off: the others do it. The monster hunts as always */
  E(`G.me.pos=[0,terrainH(0,0),0];G.setup.opt.hard=1;0`); let most = 0, log = [], seen = 0;
  while (E('G.t') < 1500 && !E('G.winner')) { S.step(150); const d = E('jobsDone()'); if (d != seen) { seen = d; log.push(Math.round(E('G.t')) + 's') } most = Math.max(most, E(`JOB_CREW?new Set([...JOB_CREW.by.values()].map(q=>q.i)).size:0`)); if (Date.now() - t1 > 150e3) break }
  const w = E('G.winner') || 'on';
  ok(w == 'jobs' || w == 'people' || seen >= Math.min(n, 1), `${n} jobs, ${h - 1} AI people: ${w} after ${Math.round(E('G.t'))} s, done at ${log.join(' ')}, ${E('G.md.sg.filter(Boolean).length')} signals out, ${E('hunters().filter(alive).length')} of ${h} alive (${((Date.now() - t1) / 1000).toFixed(0)} s here)`);
  if (n > 2) ok(most >= Math.min(3, h - 1), `they split up: ${most} places at a time`);
}
console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (bad ? bad + ' FAILED' : 'ALL GOOD')); process.exit(bad ? 1 : 0);
