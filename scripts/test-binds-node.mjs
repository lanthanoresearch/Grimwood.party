// The rules behind Settings, Controls without a browser (81-binds, 80b-jobs, 47b-aim-stop): layouts without clashes, a
// taken key traded, a job given a key that was taken, old saves and other devices' settings, aiming that always stops.
// The same on real screens with real keys: test-controls, test-aim-stop. Usage: node scripts/test-binds-node.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
const S = nodeSim({seed: 'GEAR', land: 1}), E = S.ev, J = S.json;
E(`drawSet=()=>jobPend();/* (what the real one does first: 81 drawBinds) */bindFocus=()=>{};toast=()=>{};uiBlocked=()=>false;paused=false;waiting=0;DEV='kb';TOUCH=false;window.__fresh=()=>{S.kbl='wasd';S.ply='std';S.kb={};S.pb={};S.sep={};JUI.pend=null;BCAP=BCON=null;bindSync();bindFree();IN.e={}};__fresh();0`);

/* ---------- layouts ---------- */
const bad = J(`(()=>{const o=[];for(const l in KBL){S.kbl=l;for(const A of ACTS)if(!A.job)for(const t of bindsOf('kb',A.id))if(bindClash('kb',A.id,t).length)o.push(l+' '+A.id+' '+t)}for(const l in PLY){S.ply=l;for(const A of ACTS)if(!A.job)for(const t of bindsOf('pad',A.id))if(bindClash('pad',A.id,t).length)o.push(l+' '+A.id+' '+t)}__fresh();return o})()`);
ok(!bad.length, 'no ready-made layout has two things on one input ' + bad);
ok(J(`(()=>{const o=[];for(const l in KBL){S.kbl=l;o.push(...jobsDead('kb'))}for(const l in PLY){S.ply=l;o.push(...jobsDead('pad'))}__fresh();return o})()`).length == 0, 'and none leaves a job of the night undone');

/* ---------- taken ---------- */
E(`BCON={dev:'kb',a:'bind',slot:0,tok:'KeyE',cl:bindClash('kb','bind','KeyE')};bindResolve('swap');0`);
ok(J(`[bindsOf('kb','bind')[0],bindsOf('kb','act')[0]]`).join() == 'KeyE,KeyH', 'a taken key trades places');
/* a job given its own control, and the key pressed for it was taken: it keeps both the job and the key */
for (const how of ['swap', 'both']) {
  E(`__fresh();jobSplit('punch');JUI.pend={id:'punch',dev:'kb',was:undefined};BCON={dev:'kb',a:'oPunch',slot:0,tok:'KeyG',cl:bindClash('kb','oPunch','KeyG')};bindResolve('${how}');jobPend();0`);
  const q = J(`[S.sep.punch||0,bindsOf('kb','oPunch')[0],bindsOf('kb','drop')[0],jobHere('punch','kb')]`);
  ok(q[0] == 1 && q[1] == 'KeyG' && q[2] == (how == 'swap' ? null : 'KeyG') && q[3] === false, `a job given a taken key (${how}) has it: ${q}`);
}
E(`__fresh();jobSplit('punch');JUI.pend={id:'punch',dev:'kb',was:undefined};jobPend();0`); ok(!J(`Object.keys(S.sep)`).length, 'given up on: the job is back where it was');

/* ---------- what was set before ---------- */
E(`S.keys={...KEYS0,act:'KeyJ',light:'KeyL'};S.vc={key:'KeyU',ckey:'KeyO'};S.padk={jump:3,talk:13,drop:-1};S.bv=0;S.shake=1;bindMove();bindSync();0`);
ok(J(`[bindsOf('kb','act')[0],bindsOf('kb','light')[0],bindsOf('kb','grab')[0],bindsOf('kb','talk')[0],bindsOf('kb','phone')[0],bindsOf('pad','jump')[0],bindsOf('pad','talk')[0],bindsOf('pad','drop')[0]]`).join() == 'KeyJ,KeyL,KeyL,KeyU,KeyO,b3,b13,', 'own keys, voice and phone keys and controller buttons come along');
/* the account's settings, saved by a page from before: its keys, but this device's own talk key, which was never the account's */
const from = set => E(`adopt(${JSON.stringify({name: 'Ash', at: 9, set})});0`), old = k => J(`({...KEYS0,...${JSON.stringify(k)}})`);
E(`__fresh();S.bv=1;S.vc={};setBind('kb','talk',0,'KeyU');0`); from({kbl: 'wasd', keys: old({drop: 'KeyP'})});
ok(J(`[bindsOf('kb','drop')[0],bindsOf('kb','talk')[0],S.bv]`).join() == 'KeyP,KeyU,1', 'an older page\'s account: its keys, and the talk key here stays ' + J(`[bindsOf('kb','drop')[0],bindsOf('kb','talk')[0]]`));
E(`__fresh();S.bv=1;S.vc={};setBind('kb','talk',0,'KeyU');0`); from({kbl: 'wasd', keys: old({drop: 'KeyU'})});
ok(J(`bindsOf('kb','drop')[0]=='KeyU'&&bindsOf('kb','talk')[0]!='KeyU'`), 'unless that key does something else now');
E(`__fresh();S.bv=1;0`); from({bv: 1, kbl: 'wasd', keys: old({}), kb: {drop: ['KeyP', 'M3']}, pb: {}, sep: {}}); ok(J(`bindsOf('kb','drop')`).join() == 'KeyP,M3', 'a new page\'s account: both keys of an action');

/* ---------- aiming always stops ---------- */
const gun = `G.me.mon=0;G.me.state='ok';G.me.tool={k:'pistol',id:91,ammo:4};bindFree();IN.e={};AIMS.key=null`;
for (const [n, js] of [['Run', `bindTok('kb','ShiftLeft',1)`], ['Cancel', `bindTok('kb','Tab',1)`], ['letting go', `bindTok('kb','M2',0)`], ['the window left', `bindFree()`], ['a menu', `paused=true;aimGuard();paused=false`], ['another thing in your hands', `aimGuard();G.me.tool={k:'axe',id:92};aimGuard()`]]) {
  E(`__fresh();${gun};bindTok('kb','M2',1);window.__on=!!IN.rmb;${js};0`); ok(J(`__on&&!IN.rmb&&!IN.thw&&!IN.uk`), 'a gun held up is lowered by ' + n);
}
/* every input that goes down comes up again, whatever the action */
ok(J(`(()=>{const o=[];for(const A of ACTS)if(!A.job)for(const d of ['kb','pad'])for(const t of bindsOf(d,A.id))if(t&&A.id!='pause'&&A.id!='phone'){__fresh();bindTok(d,t,1);bindTok(d,t,0);if(BH.size)o.push(A.id+' '+t);for(const k of ['fwd','back','left','right','run','jump','bind','act'])if(IN.d[k])o.push(A.id+' leaves '+k)}return o})()`).length == 0, 'nothing stays held when a key or button comes up');
console.log(fails ? fails + ' failed' : 'binds ok'); process.exit(fails ? 1 : 0);
