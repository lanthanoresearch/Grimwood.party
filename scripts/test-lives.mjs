// Lives, a gun for everybody and extra ammunition, for any game (55e-lives, 39b-gear; owner messages 264, 266). In Node, no browser.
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
  ok(E('gearHud(G.me,true),livesTxt(G.me)') === '', m + ': nothing on the screen about lives');
}
ok(E(`{G.winner=null;const o={...G.setup.opt};delete o.lives;G.setup={...G.setup,mode:'hunt',opt:o};livesN()}`) === Infinity, 'a hunt from before this (no lives in its setup) brings people back as it did');
ok(E(`setLives({lives:7})`) == 1 && E(`setLives({lives:0})`) == 0 && E(`setLives({})`) == 1 && E(`setLives()`) == 1, 'a setup with something odd in it: one life');

/* ---------- three lives ---------- */
night('hunt', 'lives:3');
let p0 = J('hunters()[1].pos'); kill(1); ok(E('livesLeft(hunters()[1])') == 2 && E('livesTxt(hunters()[1])') == '2 more lives', 'three lives: dead once, two more');
wait(6); ok(up() == 3, 'not back at once'); wait(6);
ok(up() == 4 && E('G.winner||""') === '', 'back after a few seconds'); const p1 = J('hunters()[1].pos');
ok(Math.hypot(p0[0] - p1[0], p0[2] - p1[2]) > 20 && E('dist2(hunters()[1].pos,monsters()[0].pos)') > 40, 'somewhere else, away from the monster');
ok(E('hunters()[1].life') > 90 && E('livesTxt(hunters()[1])') == '1 more life', 'whole again, one more life');
kill(1); wait(12); ok(up() == 4 && E('livesTxt(hunters()[1])') == 'Last life', 'the last life'); kill(1); wait(20); ok(up() == 3, 'then dead for good');
ok(J('result("time")').P[1].xs.length == 2 && J('result("time")').P[1].dn == 3, 'the end map gets a place for each death, the results the number');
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
ok(J(`(()=>{const h=hunters()[1],k='dtest1';G.pids={[k]:h.id};LB.solo=false;G.setup.solo=0;lvDie(h);const e=mkLate({id:99,name:'Back',ap:{}},[0,0,0],0);G.ents.push(e);livesCarry(e,G.pids['-'+k]);LB.solo=true;return [livesLeft(h),livesLeft(e),livesTxt(e)]})()`).join() == '0,0,Last life', 'left on the second life and came in again: the last one');
ok(!E('lived({ok:1,dn:1})') && E('lived({ok:1})') === true && !E('lived({ok:0})'), 'only a night on one life counts as survived');
ok(J('modeWire()').dn[2] == 1, 'everybody is told who has died how often');

/* ---------- a gun for everybody ---------- */
night('classic'); ok(E('hunters().every(h=>!h.pk.rv&&!h.pk.sg)'), 'off: nobody carries spare bullets');
const kits = J(`(()=>{const o={};for(const gun of ['','revolver','shotgun','mixed'])for(const st of [0,START_KIT.indexOf('axe'),START_KIT.indexOf('shotgun'),START_KIT.indexOf('tq')]){if(st<0)continue;const L=[1,2].map(id=>{const e={...hunters()[0],id,ap:cleanAp({...AP0,st}),hold:[null,null]};giveStartKit(e,{gun,spare:1,kit:0});return [e.tool&&e.tool.k,e.tool&&e.tool.ammo,e.back&&e.back.k,e.pk.rv,e.pk.sg,e.pk.tq,e.lt&&e.lt.k]});o[gun+'/'+START_KIT[st]]=L}return o})()`);
ok(kits['/axe'][0][0] == 'axe', 'off: their own thing'); ok(Object.entries(kits).filter(([k]) => k.startsWith('revolver')).every(([, L]) => L.every(x => x[0] == 'revolver' && x[1] == 6 && x[3] == 12)), 'revolver: in every hand, loaded, whatever they picked');
ok(Object.entries(kits).filter(([k]) => k.startsWith('shotgun')).every(([, L]) => L.every(x => x[0] == 'shotgun' && x[1] == 2 && x[4] == 6)), 'shotgun: the same');
ok(kits['mixed/axe'].map(x => x[0]).sort().join() == 'revolver,shotgun', 'mixed: some of each'); ok(!kits['revolver/shotgun'] || kits['revolver/shotgun'][0][2] == 'shotgun', 'a shotgun of their own goes on the back'); ok(!kits['revolver/tq'] || kits['revolver/tq'][0][5] == 1, 'a tourniquet goes on the belt');
ok(J(`(()=>{const e={...hunters()[0],ap:cleanAp({...AP0}),hold:[null,null]};giveStartKit(e,{gun:'revolver',spare:0,kit:3,guns:false});return [e.tool.k,e.tool.ammo,e.pk.rv]})()`).join() == 'revolver,6,0', 'also with the picks of guns off; no extra ammunition: just what is in the gun');
/* loading */
night('classic', "gun:'revolver',spare:1"); E(`{const e=G.me;e.tool.ammo=0;e.shotT=G.t;e.aim=false;0}`);
const load = s => E(`{const e=G.me;for(let i=0;i<${s * 20};i++){G.t+=.05;loadStep(e,.05)}e.tool.ammo+','+e.pk.rv}`);
ok(load(.4) == '0,12', 'empty: not at once'); const a1 = load(1).split(',').map(Number); ok(a1[0] >= 1 && a1[0] < 4 && a1[0] + a1[1] == 12, 'then one round after another (' + a1 + ')'); ok(load(6) == '6,6', 'till it is full, from the belt');
E('G.me.tool.ammo=3;G.me.shotT=G.t;G.me.aim=true;0'); ok(load(5) == '3,6', 'not while aiming'); E('G.me.aim=false;0'); ok(load(5) == '6,3', 'the gun lowered: topped up'); E('G.me.tool.ammo=0;G.me.shotT=G.t-9;0'); ok(load(9) == '3,0', 'and no more than there is');
E(`{const it={id:G.nid++,k:'rounds',n:12,p:[...G.me.pos]};G.items.push(it);takeItem(G.me,it);0}`); ok(E('G.me.tool.ammo+","+G.me.pk.rv') == '6,9', 'rounds found: the gun, then the belt');
night('classic', "gun:'revolver'"); E(`{const it={id:G.nid++,k:'rounds',n:12,p:[...G.me.pos]};G.me.tool.ammo=2;G.items.push(it);takeItem(G.me,it);0}`); ok(E('G.me.tool.ammo+","+(G.me.pk.rv|0)') == '6,0', 'without extra ammunition nobody carries any: only what fits in the gun');
night('hunt', "gun:'mixed',spare:2,lives:2"); E('hunters()[1].tool=null;hunters()[1].pk.rv=0;0'); kill(1); wait(12); ok(E('!!hunters()[1].tool&&hunters()[1].tool.ammo>0'), 'back with their own starting things');
ok(E(`{const o=unpack,e=hunters()[1],w=packEnt(e);w.pk.sg>0||w.pk.rv>0}`), 'the belt goes over the network');
/* the public game */
ok(E(`{const o={...SET_DEF.opt};setLives(o)==1&&!gunStart(o)}`), 'the public game: one life, nobody is given a gun');
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
