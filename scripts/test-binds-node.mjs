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
const gun = `G.me.mon=0;G.me.state='ok';G.me.tool={k:'revolver',id:91,ammo:4};bindFree();IN.e={};AIMS.key=null`;
for (const [n, js] of [['Run', `bindTok('kb','ShiftLeft',1)`], ['Cancel', `bindTok('kb','Tab',1)`], ['letting go', `bindTok('kb','M2',0)`], ['the window left', `bindFree()`], ['a menu', `paused=true;aimGuard();paused=false`], ['another thing in your hands', `aimGuard();G.me.tool={k:'axe',id:92};aimGuard()`]]) {
  E(`__fresh();${gun};bindTok('kb','M2',1);window.__on=!!IN.rmb;${js};0`); ok(J(`__on&&!IN.rmb&&!IN.thw&&!IN.uk`), 'a gun held up is lowered by ' + n);
}
/* every input that goes down comes up again, whatever the action */
ok(J(`(()=>{const o=[];for(const A of ACTS)if(!A.job)for(const d of ['kb','pad'])for(const t of bindsOf(d,A.id))if(t&&A.id!='pause'&&A.id!='phone'){__fresh();bindTok(d,t,1);bindTok(d,t,0);if(BH.size)o.push(A.id+' '+t);for(const k of ['fwd','back','left','right','run','jump','bind','act'])if(IN.d[k])o.push(A.id+' leaves '+k)}return o})()`).length == 0, 'nothing stays held when a key or button comes up');

/* ---------- the flares: tapped and held on one button of a controller, keys of their own (54c) ---------- */
const fl = `__fresh();bindFree();IN.e={};IN.d={};G.phase='play';paused=false;G.me.mon=0;G.me.state='ok';G.me.tool=null;G.me.fh=null;G.me.nvg=null;G.me.pk.fg=3;G.me.pk.hf=1;DEV='pad'`;
const hold = (t, ms) => J(`(()=>{const o=performance.now;let x=o.call(performance)+1e4;performance.now=()=>x;const fp=S.fp;bindTok('pad','${t}',1);const a={...IN.e},v=S.fp!=fp;x+=${ms};bindTick(.016);bindTok('pad','${t}',0);bindTick(.016);performance.now=o;const r=[a.fk||a.hk||a.x||v?1:0,IN.e.fk||0,IN.e.hk||0,IN.e.x||0,S.fp!=fp];IN.e={};return r})()`).join();
E(fl + ';0'); ok(hold('b12', 100) == '0,0,0,0,true', 'a tap up on the d-pad is the view'); ok(hold('b12', 500) == '0,1,0,0,false', 'held it is the flare gun, and only that');
ok(hold('b14', 100) == '0,0,0,1,false', 'a tap left puts the light down'); ok(hold('b14', 500) == '0,0,1,0,false', 'held it strikes a flare');
E(`G.me.pk.fg=null;G.me.pk.hf=0;0`); ok(hold('b12', 500) == '1,0,0,0,true' && hold('b14', 500) == '1,0,0,1,false', 'with no flares both do their own thing at once');
E(fl + `;setBind('pad','flare',0,'b16');0`); ok(hold('b16', 10) == '1,1,0,0,false' && hold('b12', 500) == '1,0,0,0,true', 'with a button of its own the flare gun waits for nothing, and nor does the view');
E(fl + `;DEV='kb';bindTok('kb','Digit1',1);bindTok('kb','Digit1',0);bindTok('kb','Digit2',1);bindTok('kb','Digit2',0);0`); ok(J(`[IN.e.fk,IN.e.hk]`).join() == '1,1', 'keys 1 and 2');
ok(J(`[bindLbl('flare'),(DEV='pad',bindLbl('flare')),bindTxt('hflare')]`).every((s, i) => i ? s.startsWith('Hold ') : s == '1'), 'and the hints say hold where it is held');
for (const [n, t] of [['empty hands', 'null'], ['an axe', `{k:'axe',id:92}`], ['the belt gun', `{k:'lmg',id:93,ammo:50}`]]) { E(fl + `;DEV='kb';G.me.tool=${t};G.me.fh={k:'flaregun'};bindTok('kb','M0',1);0`); ok(J(`[IN.e.atk,IN.d.auto||0]`).join() == '1,0', 'the flare gun fires with ' + n + ' at the belt'); E(`bindTok('kb','M0',0);0`) }
E(fl + `;DEV='kb';G.me.tool=null;G.me.fh={k:'flaregun'};bindTok('kb','M2',1);bindTick(.016);window.__on=!!IN.rmb&&!IN.thw&&loadKind(G.me)=='aim';bindTok('kb','ShiftLeft',1);0`); ok(J(`__on&&!IN.rmb`), 'aimed, and lowered by Run');
E(fl + `;G.me.tool={k:'lmg',id:93,ammo:50};IN.touchUse=1;useDown();window.__l=loadKind(G.me);window.__a=IN.d.auto;useUp();0`); ok(J(`[__l,__a,IN.d.auto]`).join() == ',1,0', 'the belt gun on a touch screen fires as long as it is held, and stops');
E(`__fresh();S.keys={...KEYS0,act:'Digit1',flare2:'KeyO'};S.vc={};S.padk={view:16};S.bv=0;bindMove();bindSync();0`);
ok(J(`[bindsOf('kb','act')[0],bindsOf('kb','flare')[0],bindsOf('kb','hflare')[0],bindsOf('pad','flare')[0]]`).join() == 'Digit1,Digit2,KeyO,b16', 'old keys stay where they were, the flares keep off them ' + J(`[bindsOf('kb','act')[0],bindsOf('kb','flare')[0],bindsOf('kb','hflare')[0]]`));
E(`S.padk={};S.keys={...KEYS0};__fresh();DEV='kb';bindFree();IN.e={};G.me.fh=G.me.tool=null;0`);

/* ---------- each way of playing has its own feel (81c) ---------- */
E(`__fresh();S.sens=1.4;S.inv=true;S.runToggle=true;S.crouchToggle=undefined;S.aimToggle=false;delete S.dv;ctlMove();0`);
ok(J(`['kb','pad','touch'].every(d=>ctlOf('s',d)==1.4&&ctlOf('i',d)&&ctlOf('run',d)&&!ctlOf('aim',d))&&ctlOf('crouch','touch')&&!ctlOf('crouch','kb')`), 'what was set for all of them before is kept for each');
E(`S.dv={};G.phase='play';paused=false;window.__turn=(d,aim)=>{CAMV.ai=aim?1:0;IN.yaw=0;IN.pitch=0;look(10,10,.002,d);return[IN.yaw,IN.pitch]};0`);
const T = (d, a) => J(`__turn('${d}',${a ? 1 : 0})`), near = (a, b) => Math.abs(a - b) < 1e-6; let q = T('kb');
ok(near(q[0], -.02) && near(q[1], -.02) && near(T('kb', 1)[0], -.012), 'as the game comes: 1, and .6 while aiming');
E(`ctlSet('s','kb',2);ctlSet('y','kb',.5);ctlSet('a','kb',.25);ctlSet('i','pad',true);ctlSet('ks','kb',.5);0`); q = T('kb');
ok(near(q[0], -.04) && near(q[1], -.02) && near(T('kb', 1)[0], -.01), 'speed, up and down, and aiming for the mouse');
ok(near(T('pad')[0], -.02) && near(T('pad')[1], .02) && near(T('touch')[1], -.02), 'the controller is flipped on its own, a finger is as it was'); ok(near(T('keys')[0], -.01), 'and turning with keys has its own');
ok(J(`(()=>{ctlSet('trig','pad',.5);const a=[padDown({pressed:true,value:.3},7),padDown({pressed:true,value:.6},7),padDown({pressed:true,value:1},0),padDown({pressed:true,value:0},7)];ctlSet('trig','pad',null);return [...a,padDown({pressed:true,value:.2},7)]})()`).join() == 'false,true,true,true,true', 'the trigger point');
ok(J(`[stickOut(.1,0,.17)[0],stickOut(.1,0,.05)[0]>0,stickOut(1,0,.17)[0]]`).join() == '0,true,1', 'dead zones');
ok(J(`(()=>{const a=padSwap();S.ply='south';const b=padSwap();ctlSet('swap','pad',false);const c=padSwap();return[a,b,c]})()`).join() == 'false,true,false', 'which stick walks: the layout\'s, until you say so');
E(`setBind('kb','drop',0,'KeyP');setBind('pad','drop',0,'b3');jobSplit('punch');setBind('pad','oPunch',0,'b16');jobSplit('swing',2);ctlStd('kb');0`);
ok(J(`[Object.keys(S.dv.kb).length,ctlOf('swap','pad'),bindsOf('kb','drop')[0],bindsOf('pad','drop')[0],JSON.stringify(S.sep)]`).join() == '0,false,KeyG,b3,{"punch":1}' && !J(`jobsDead('kb')`).length, 'back to standard for one leaves the other alone');
E(`ctlStd('pad');ctlStd('touch');0`); ok(J(`!Object.keys(S.sep).length&&!Object.keys(S.pb).length&&S.ply=='std'&&!padSwap()`), 'and then the other');
console.log(fails ? fails + ' failed' : 'binds ok'); process.exit(fails ? 1 : 0);
