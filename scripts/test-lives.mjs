// Number of lives, for any game, and the way of every life on the end map (55e-lives, 92b-night-map; owner messages 266, 276). In Node, no browser.
//   node scripts/test-lives.mjs
import {nodeNight} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
/* one game's page for all of it; each part starts its own night with the setup it needs */
const N = nodeNight({role: 'h', seed: 5, pre: `SET.max=4;SET.mon=1;SET.fill=true;SET.mode='classic';SET.opt.hard=0`}), E = N.E, J = s => JSON.parse(E(`JSON.stringify(${s})`));
const night = (mode, opt = '', n = 4) => E(`{G.winner=null;SET.max=${n + 1};SET.mon=1;SET.mode='${mode}';SET.opt={...SET_DEF.opt,hard:0,${opt}};const s=castNight().setup;startMatch(s);G.ct=CUTL;T0+=.05;logic(.05);monsters()[0].ai=null;for(const h of hunters())h.ai=null;const m=monsters()[0];m.pos=[m.pos[0]+3000,m.pos[1],m.pos[2]];G.phase}`);
/* the rules without walking about: time goes on, the mode's own step and end are asked, nobody moves */
const wait = s => E(`for(let i=0;i<${s * 4};i++){if(G.winner)break;G.t+=.25;for(const h of hunters())if(!alive(h))h.deadT=(h.deadT||0)+.25;modeStep(.25);if(G.winner)break;if(!lvEnd()&&!modeEnd()){const H=hunters(),M=monsters();if(!H.some(inIt))endGame('monster');else if(!M.some(alive))endGame('people')}}G.winner||''`);
const kill = (i, how = 'claw') => E(`{const h=hunters()[${i}];h.lastMon=monsters()[0].id;killH(h,'${how}');0}`);
const up = () => E('hunters().filter(alive).length');

/* ---------- one life, in every mode, unless the host says so ---------- */
for (const m of ['classic', 'night', 'hunt', 'reach', 'obj']) {
  night(m);
  const n = E('hunters().length'); kill(1); wait(30);
  ok(E('livesN()') == 1 && up() == n - 1, m + ': one life, whoever dies stays dead');
  ok(E('livesTxt(G.me)') === '', m + ': nothing on the screen about lives');
}
ok(E(`{G.winner=null;const o={...G.setup.opt};delete o.lives;G.setup={...G.setup,mode:'hunt',opt:o};livesN()}`) === Infinity, 'a hunt from before this (no lives in its setup) brings people back as it did');
ok(E(`setLives({opt:{lives:7}})`) == 1 && E(`setLives({opt:{lives:0}})`) == 0 && E(`setLives({opt:{}})`) == 1 && E(`setLives({})`) == 1, 'a setup with something odd in it: one life');

/* ---------- three lives ---------- */
night('hunt', 'lives:3');
let p0 = J('hunters()[1].pos'); kill(1); ok(E('livesLeft(hunters()[1])') == 2 && E('livesTxt(hunters()[1])') == '2 more lives', 'three lives: dead once, two more');
wait(6); ok(up() == 3, 'not back at once'); wait(6);
ok(up() == 4 && E('G.winner||""') === '', 'back after a few seconds'); const p1 = J('hunters()[1].pos');
ok(Math.hypot(p0[0] - p1[0], p0[2] - p1[2]) > 20 && E('dist2(hunters()[1].pos,monsters()[0].pos)') > 40, 'somewhere else, away from the monster');
ok(E('hunters()[1].life') > 90 && E('livesTxt(hunters()[1])') == '1 more life', 'whole again, one more life');
kill(1); wait(12); ok(up() == 4 && E('livesTxt(hunters()[1])') == 'last life', 'the last life'); kill(1); wait(20); ok(up() == 3, 'then dead for good');
ok(J('result("time")').P[1].lvs.length == 2 && J('result("time")').P[1].dn == 3, 'the end map gets a place for each death, the results the number');
ok(J('result("time")').M[0].k == 1, 'the monster got one person, however often');
/* everybody out: lost, and only then */
for (const i of [0, 2, 3]) for (let k = 0; k < 3; k++) { kill(i); if (i == 3 && k == 2) break; ok(wait(12) === '', `still on (${i}, ${k + 1})`) }
ok(wait(2) == 'monster', 'nobody has a life left: the hunt is lost'); ok(E('modeHead(result("monster"))') == 'It hunted them down', 'and it says so');

/* ---------- each mode's end ---------- */
night('classic', 'lives:2'); kill(1); kill(2); kill(3); ok(wait(1) === '' && wait(10) === '' && up() == 4, 'last man standing: three down with a life left, nobody has won'); kill(1); kill(2); kill(3); ok(wait(1) == 'last', 'they are out: the last one wins');
night('classic', 'lives:2'); kill(1); wait(12); kill(1); kill(2); wait(12); kill(2); kill(3); wait(12); kill(0); kill(3);
{ const w = wait(1), R = J('result("last")'); ok(w == 'last' && R.P[0].ok == 1 && R.P.filter(p => p.ok).length == 1, 'dead for the moment but with a life left when the others are out: that is the winner'); ok(!E(`lived(${JSON.stringify(R.P[0])})`), 'which is no night survived'); }
for (const m of ['night', 'reach', 'obj']) { night(m, 'lives:2'); for (let i = 0; i < 4; i++) kill(i); ok(wait(3) === '' && wait(9) === '' && up() == 4, m + ': everybody dead at once with a life left, it goes on'); for (let i = 0; i < 4; i++) kill(i); ok(wait(2) == 'monster', m + ': nobody left, lost') }
night('hunt', 'lives:0'); for (let k = 0; k < 7; k++) { kill(2); wait(12) } ok(up() == 4 && E('livesTxt(hunters()[2])') === '' && E('G.md.dn[hunters()[2].id]') == 7, 'unlimited: back every time, and nothing about it on the screen');
E(`killH(monsters()[0]&&hunters()[1],'claw');monsters()[0].life=0;setState(monsters()[0],'dead');0`); ok(wait(1) == 'people', 'the monster has one life: dead, the hunt is won');

/* ---------- nobody gets a life back by leaving, and no statistics out of it ---------- */
night('hunt', 'lives:3'); kill(1); wait(12);
ok(J(`(()=>{const h=hunters()[1],k='dtest1';G.pids={[k]:h.id};LB.solo=false;G.setup.solo=0;lvDie(h);const e=mkLate({id:99,name:'Back',ap:{}},[0,0,0],0);G.ents.push(e);livesCarry(e,G.pids['-'+k]);LB.solo=true;return [livesLeft(h),livesLeft(e),livesTxt(e)]})()`).join() == '0,0,last life', 'left on the second life and came in again: the last one');
ok(!E('lived({ok:1,dn:1})') && E('lived({ok:1})') === true && !E('lived({ok:0})'), 'only a night on one life counts as survived');
ok(J('modeWire()').dn[2] == 1, 'everybody is told who has died how often');

/* ---------- the end map: the way and the end of every life ---------- */
night('hunt', 'lives:3'); E(`{const h=hunters()[1];h.trail=[[0,0],[30,10],[60,10]];h.p0=[0,0];0}`);
const D = []; for (let k = 0; k < 3; k++) { D.push(J(`v2([hunters()[1].pos[0],0,hunters()[1].pos[2]])`)); kill(1); wait(12) }
{ const R = J(`(()=>{const R=result('time');nmClean(R);return R})()`), p = R.P[1], near = (q, d) => q && Math.hypot(q[0] - d[0], q[1] - d[2]) < 3;
  ok(p.lvs && p.lvs.length == 2 && !R.P[0].lvs, 'two lives before the last one, and nothing for those with one life'); ok(near(p.lvs[0].dp, D[0]) && near(p.lvs[1].dp, D[1]) && near(p.dp, D[2]), 'each with the place it ended');
  ok(p.lvs[0].tr && p.lvs[0].tr.length >= 4, 'and its own way there');
  ok(J(`nmLives(${JSON.stringify(p)})`).length == 3, 'three ways to draw'); }
{ const L = E(`{const mk=n=>livesPack(Array.from({length:n},()=>({p0:[1,2],dp:[3,4],tr:Array.from({length:120},(_, i)=>i),at:5})));[mk(2),mk(19)].map(l=>l.reduce((a,q)=>a+q.tr.length/2,0)).join()}`).split(',').map(Number); ok(L[0] == 120 && L[1] < 280, 'many lives are thinned out, so the result stays small (' + L + ' points)'); }
/* ---------- with others in it (94c lvEnd), and more than one life ---------- */
{ const net = () => E(`LB.solo=false;G.setup.solo=0;LV.stuck=0;for(const h of hunters())if(h!==G.me)h.own=h.own||'x'+h.id;0`), end = () => { const w = wait(1); E('LB.solo=true;0'); return w };
  night('reach', 'lives:2'); net(); E(`for(const h of hunters())h.out=G.t;0`); ok(end() == 'esc', 'Escape with friends: everybody got out, so they got out (it said the monster had them)');
  night('reach', 'lives:2'); net(); E(`{const h=hunters()[0];h.out=G.t;for(const o of hunters())if(o!==h){G.md.dn[o.id]=1}}0`); for (const i of [1, 2, 3]) kill(i); wait(70); E('LB.solo=true;0'); ok(E('G.winner') == 'esc', 'one got out, the rest have no life left: some got out', E('G.winner'));
  night('hunt', 'lives:2'); net(); for (let i = 0; i < 4; i++) { E(`G.md.dn[hunters()[${i}].id]=1;0`); kill(i) } ok(end() == 'monster', 'a hunt with friends, nobody has a life left: the monster\'s');
  night('night', 'lives:2'); net(); E(`G.ents=hunters();0`); for (let i = 0; i < 4; i++) { E(`G.md.dn[hunters()[${i}].id]=1;hunters()[${i}].lastMon=null;hunters()[${i}].state='dead';0`) } ok(end() == 'lost', 'no monster in it and nobody has a life left: the night had them'); }

/* ---------- a page that is not the host keeps the ways too, so that whoever takes the night over has them ---------- */
night('hunt', 'lives:3'); E(`{G.host=false;const h=hunters()[1];h.trail=[[0,0],[40,10]];h.p0=[0,0];killH(h,'claw');G.trT=0;trailStep(.1);const e=mkLate({id:h.id,own:null,name:h.name,ap:h.ap},[90,0,90],0);modeFx({e:'resp',id:h.id,d:{id:h.id,own:null,name:h.name,ap:h.ap},o:packEnt(e)});G.host=true}0`);
ok(J('hunters()[1].lvs').length == 1 && J('hunters()[1].lvs[0].tr').length >= 4 && J('result("time")').P[1].lvs.length == 1, 'taken over from another host: the life before is on the map');
/* the public game: unlimited, whatever its setup says */
ok(E(`setLives({...SET_DEF,opt:{...SET_DEF.opt,lives:1}})`) == 1, 'a new game: one life each');
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
