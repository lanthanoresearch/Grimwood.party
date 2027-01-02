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

/* everything has a control from the start (owner message 488); a controller walks and looks with its sticks */
ok(!J(`(()=>{const o=[];for(const [d,Y,k] of [['kb',KBL,'kbl'],['pad',PLY,'ply']])for(const l in Y){S[k]=l;for(const A of ACTS)if(!A.job&&!bindsOf(d,A.id).some(Boolean)&&!(d=='pad'&&padStickN(A.id)))o.push(d+' '+l+' '+A.id)}__fresh();return o})()`).length, 'every action has a key and a button in every ready-made layout');
ok(J(`(()=>{const pr=HOLD_OF.prone[1],n=performance.now;let t=1000;performance.now=()=>t;const o=[],w=(k,m)=>{DEV='pad';bindTok('pad',k,1);t+=m;bindTick(.016);o.push(IN.st);bindTok('pad',k,0);t+=50;bindTick(.016)};G.phase='play';IN.st=0;w('b11',80);w('b11',pr+50);w('b11',pr+50);w('b1',900);w('b1',900);performance.now=n;IN.st=0;__fresh();return o})()`).join() == '0,2,0,1,2', 'a controller: the right stick tapped does nothing, held it lies you down, held again it gets you up; Crouch is one step a press, however long');
{ const mine = J(`(()=>{const o=[];for(const [d,a,t] of [['kb','drop','KeyU'],['pad','roar','b5']]){__fresh();S[d=='kb'?'kb':'pb']={[a]:[t,null]};S.bv=2;bindMove();bindSync();const L=ACTS.filter(A=>!A.job).flatMap(A=>bindsOf(d,A.id).filter(t=>t&&bindClash(d,A.id,t).length).map(()=>A.id)),n=ACTS.filter(A=>!A.job&&!bindsOf(d,A.id).some(Boolean)&&!(d=='pad'&&padStickN(A.id))).map(A=>A.id);o.push([bindsOf(d,a)[0]==t,L.join('+'),n.join('+')])}__fresh();return o})()`); ok(mine.every(q => q[0] && !q[1] && !q[2]), 'and the new ones keep off what a player had picked: ' + JSON.stringify(mine)) }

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
/* the account's settings: the keys and buttons of a device are its own (owner messages 149, 394) */
E(`__fresh();S.bv=1;S.vc={};setBind('kb','drop',0,'KeyP');adopt({name:'Ash',at:9,set:{bv:1,kbl:'wasd',keys:{...KEYS0,drop:'KeyU'},kb:{drop:['KeyU','M3']},pb:{},sep:{}}});0`);
ok(J(`bindsOf('kb','drop')`)[0] == 'KeyP', 'another device\'s keys do not come along: this one keeps its own');

/* ---------- aiming always stops ---------- */
const gun = `G.me.mon=0;G.me.state='ok';G.me.tool={k:'revolver',id:91,ammo:4};bindFree();IN.e={};AIMS.key=null`;
for (const [n, js] of [['Run', `bindTok('kb','ShiftLeft',1)`], ['Cancel', `bindTok('kb','Tab',1)`], ['letting go', `bindTok('kb','M2',0)`], ['the window left', `bindFree()`], ['a menu', `paused=true;aimGuard();paused=false`], ['another thing in your hands', `aimGuard();G.me.tool={k:'axe',id:92};aimGuard()`]]) {
  E(`__fresh();${gun};bindTok('kb','M2',1);window.__on=!!IN.rmb;${js};0`); ok(J(`__on&&!IN.rmb&&!IN.thw&&!IN.uk`), 'a gun held up is lowered by ' + n);
}
/* every input that goes down comes up again, whatever the action */
ok(J(`(()=>{const o=[];for(const A of ACTS)if(!A.job)for(const d of ['kb','pad'])for(const t of bindsOf(d,A.id))if(t&&A.id!='pause'&&A.id!='phone'){__fresh();bindTok(d,t,1);bindTok(d,t,0);if(BH.size)o.push(A.id+' '+t);for(const k of ['fwd','back','left','right','run','jump','bind','act'])if(IN.d[k])o.push(A.id+' leaves '+k)}return o})()`).length == 0, 'nothing stays held when a key or button comes up');

/* ---------- Belt and Back (86d-belt-pick): pressed, held, pointed at; and what shares a button of the controller with them ---------- */
const fl = `__fresh();bindFree();IN.e={};IN.d={};G.phase='play';paused=false;G.me.mon=0;G.me.state='ok';G.me.tool=null;G.me.fh=null;G.me.nvg=null;G.me.lt=null;G.me.hip=[{k:'knife',id:81},{k:'decoy',id:82}];G.me.pk.fg=3;G.me.pk.hf=1;DEV='pad'`;
/* pressed for ms, with something done in between; what came of it: Back, Belt's number, the light put down, the view turned over, the torch */
const hold = (t, ms, mid = '', dev = 'pad') => J(`(()=>{const o=performance.now,tn=torchNudge;let x=o.call(performance)+1e4,tq=0;torchNudge=()=>{tq=1};performance.now=()=>x;const fp=S.fp;bindTok('${dev}','${t}',1);const a={...IN.e},v=S.fp!=fp;x+=${ms};bindTick(.016);${mid};bindTok('${dev}','${t}',0);bindTick(.016);performance.now=o;torchNudge=tn;const r=[a.sb||a.x||v?1:0,IN.e.sb||0,IN.e.sh||0,IN.e.x||0,S.fp!=fp,tq,BLT.on];IN.e={};return r})()`).join();
const L5 = J(`(()=>{${fl};return beltList(G.me)})()`), code = k => J(`beltCode('${k}')`); ok(L5.join() == 'flaregun,knife,decoy,flare', 'on the belt, in their order: ' + L5);
E(fl + ';0'); ok(hold('b15', 100) == '0,0,1,0,false,0,0', 'right on the d-pad is Belt: pressed, the thing used last'); ok(hold('b15', 600) == `0,0,${code('flaregun')},0,false,0,0`, 'held and let go, the same thing, which was lit');
for (const [x, k] of [[-1, 'flaregun'], [1, 'flare'], [-.35, 'knife'], [.35, 'decoy']]) ok(hold('b15', 600, `beltAim(${x},${Math.abs(x) == 1 ? 0 : -.9})`) == `0,0,${code(k)},0,false,0,0`, `held, the stick towards ${k}`);
ok(hold('KeyR', 600, 'beltStep(1);beltStep(1)', 'kb') == `0,0,${code('decoy')},0,false,0,0`, 'R held and the wheel turned'); ok(hold('KeyR', 600, 'for(let i=0;i<9;i++)look(12,0,.002,"kb")', 'kb') == `0,0,${code('flare')},0,false,0,0`, 'or the mouse moved');
ok(J(`(()=>{const y=IN.yaw;look(30,0,.002,'kb');return IN.yaw!=y})()`), 'and after it the mouse turns you again');
ok(hold('KeyR', 600, `bindTok('kb','Tab',1);bindTok('kb','Tab',0)`, 'kb') == '0,0,0,0,false,0,0', 'Cancel: nothing');
ok(J(`(()=>{IN.e={};const r=[];for(const c of ['Digit1','Digit3','Digit5']){r.push(beltDigit(c),IN.e.sh||0);IN.e={}}setBind('kb','drop',0,'Digit1');r.push(beltDigit('Digit1'));__fresh();return r})()`).join() == `true,${code('flaregun')},true,${code('decoy')},true,0,false`, '1 to 5 take one at once, unless a number is something else of yours');
E(fl + ';0'); ok(hold('b14', 100) == '1,1,0,0,false,0,0', 'left on the d-pad is Back, at once'); ok(hold('KeyY', 50, '', 'kb') == '1,1,0,0,false,0,0', 'and Y');
E(`G.me.lt={k:'torch',id:83,lit:1,fuel:99};0`); ok(hold('b14', 100) == '0,1,0,0,false,0,0' && hold('b14', 600) == '0,0,0,1,false,0,0', 'with a light, held it puts the light down');
ok(hold('b12', 100) == '0,0,0,0,true,0,0' && hold('b12', 600) == '0,0,0,0,false,1,0', 'up on the d-pad: tapped the view, held the torch higher');
E(`G.me.lt={k:'flash',id:84,lit:1,fuel:99};0`); ok(hold('b12', 100) == '0,0,0,0,true,0,0' && hold('b12', 600) == '0,0,0,0,false,1,0', 'and with a flashlight the same');
E(`G.me.lt=null;0`); ok(hold('b12', 600) == '1,0,0,0,true,0,0', 'without a torch the view does not wait');
ok(J(`(()=>{G.me.pk.fg=null;G.me.pk.hf=0;G.me.hip=[];return beltList(G.me).length})()`) == 0 && hold('b15', 600) == '0,0,1,0,false,0,0', 'nothing on the belt: nothing is shown');
ok(J(`[bindLbl('flare'),bindLbl('sback'),(DEV='pad',bindLbl('dropl')),bindTxt('torch')]`).every((s, i) => i > 1 ? s.startsWith('Hold ') : s == 'RY'[i]) || J(`(DEV='kb',[bindLbl('flare'),bindLbl('sback')])`).join() == 'R,Y', 'and the hints say hold where it is held');
for (const [n, t] of [['empty hands', 'null'], ['an axe', `{k:'axe',id:92}`], ['the belt gun', `{k:'lmg',id:93,ammo:50}`]]) { E(fl + `;DEV='kb';G.me.tool=${t};G.me.fh={k:'flaregun'};bindTok('kb','M0',1);0`); ok(J(`[IN.e.atk,IN.d.auto||0]`).join() == '1,0', 'the flare gun fires with ' + n + ' at the belt'); E(`bindTok('kb','M0',0);0`) }
E(fl + `;DEV='kb';G.me.tool=null;G.me.fh={k:'flaregun'};bindTok('kb','M2',1);bindTick(.016);window.__on=!!IN.rmb&&!IN.thw&&loadKind(G.me)=='aim';bindTok('kb','ShiftLeft',1);0`); ok(J(`__on&&!IN.rmb`), 'aimed, and lowered by Run');
E(fl + `;G.me.tool={k:'lmg',id:93,ammo:50};IN.touchUse=1;useDown();window.__l=loadKind(G.me);window.__a=IN.d.auto;useUp();0`); ok(J(`[__l,__a,IN.d.auto]`).join() == ',1,0', 'the belt gun on a touch screen fires as long as it is held, and stops');
E(`__fresh();S.keys={...KEYS0,act:'Digit1',flare:'KeyR',flare2:'KeyO'};S.vc={};S.padk={view:16};S.bv=0;bindMove();bindSync();0`);
ok(J(`[bindsOf('kb','act')[0],bindsOf('kb','flare')[0],bindsOf('pad','view')[0]]`).join() == 'Digit1,KeyR,b16', 'old keys stay where they were');
/* a page from before Belt and Back (S.bv 1): whatever had been picked stays, and the two new ones keep off it */
const mv = o => J(`(()=>{__fresh();Object.assign(S,${JSON.stringify(o)});S.bv=1;bindMove();bindSync();const r=[bindsOf('kb','flare')[0],bindsOf('kb','sback')[0],bindsOf('pad','flare')[0],bindsOf('pad','sback')[0],S.bv,ACTS.filter(A=>!A.job&&['kb','pad'].some(d=>bindsOf(d,A.id).some(t=>bindClash(d,A.id,t).length))).map(A=>A.id).join('+')];__fresh();return r})()`).join();
ok(mv({}) == 'KeyR,KeyY,b15,b14,3,', 'Belt and Back come to R and Y, right and left'); ok(mv({kb: {drop: ['KeyR', null], talk: ['KeyY', null]}}).startsWith('KeyU,KeyO,b15,b14,3,'), 'not onto keys you had given to something else');
ok(mv({kb: {flare: ['KeyU', null], hflare: ['KeyO', null]}}).startsWith('KeyU,KeyY'), 'your own key for the flare gun is Belt now'); ok(/^KeyR,KeyY,b1[^5],b14,3,$/.test(mv({pb: {view: ['b15', null]}})), 'the same on a controller: ' + mv({pb: {view: ['b15', null]}}));
ok(J(`(()=>{__fresh();S.sep={sling:1,tq:2};S.bv=1;bindMove();return [Object.keys(S.sep).length,jobHere('sling')]})()`).join() == '0,true', 'jobs that are no more do no harm');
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
/* ---------- talking with a controller (owner message 358) ---------- */
E(`__fresh();DEV='pad';S.vc={mode:'ptt'};window.__v=[];vPttDown=()=>__v.push('talk');vPttUp=()=>__v.push('quiet');phoneKey=()=>__v.push('phone');AGE.v='a';AGE.lk='';Net.kind='online';Net.room=LB.code='ABCD';LB.solo=false;LB.host=true;window.__ui=false;uiBlocked=()=>__ui;G.phase='play';G.winner=null;G.setup=G.setup||{};G.me=G.me||G.ents.find(e=>!e.mon);BH.clear();IN.hp={};0`);
const wait = ms => new Promise(r => setTimeout(r, ms)), v = () => J(`__v.splice(0)`).join();
E(`bindTok('pad','b8',1);0`); await wait(60); E(`bindTick(.02);bindTok('pad','b8',0);0`); ok(v() == 'phone', 'View tapped takes out the phone, and nobody talks');
E(`bindTok('pad','b8',1);0`); await wait(300); E(`bindTick(.02);0`); const a1 = v(); E(`bindTick(.02);bindTok('pad','b8',0);0`); ok(a1 == 'talk' && v() == 'quiet', 'View held talks until it is let go, and no phone comes out');
E(`LB.solo=true;bindTok('pad','b8',1);0`); ok(v() == 'phone', 'alone there is nobody to talk to: the phone at once'); E(`bindTok('pad','b8',0);LB.solo=false;0`); v();
E(`__ui=true;window.__B=n=>Array.from({length:17},(x,i)=>i===n);padTalk(__B(8),__B(-1));0`); const b1 = v(); E(`padTalk(__B(8),__B(8));padTalk(__B(-1),__B(8));0`); ok(b1 == 'talk' && v() == 'quiet', 'and in the lobby, the results and the menus of a game');
E(`padTalk(__B(8),__B(-1));DEV='kb';padTalkTick();0`); ok(v() == 'talk,quiet', 'the controller put away: nobody is left talking');

console.log(fails ? fails + ' failed' : 'binds ok'); process.exit(fails ? 1 : 0);
