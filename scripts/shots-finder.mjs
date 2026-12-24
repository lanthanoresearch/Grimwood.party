// The signal finder on the phone and flares nobody is told about, in a real page, with a finger, the keys and a made-up
// controller; then pictures of it on a phone held both ways and on a computer (look at them), and of the glow over the trees.
//   - its button stands by the pause button, clear of everything else that can be tapped; one tap takes the phone out on it
//   - the needle points, roughly, before anyone knows a place, and exactly once you know one; Tell them tells everyone
//   - Z opens and closes it, Enter tells; on a controller View takes it out, A tells, B puts it away
//   - the corner of the screen: the goal in words, no arrow, and it goes after a few seconds
//   - the setup (pictures: shots-modes.mjs only=create-escape,adv-way) shows how far the flares are (Escape only) and how the way is shown
// Usage: QA_NOAUDIO=1 node scripts/shots-finder.mjs [outDir]   (after node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };
const g = await boot({out: process.argv[2] || '.shots-finder', w: 844, h: 390, seed: 5, day: false, pre: `SET.mode='reach';SET.max=5;SET.mon=1;SET.fill=true;SET.opt={...SET_DEF.opt,wx:1}`});
const {E, p, tick, logic, shot} = g;
const step = async (n = 2) => { await logic(n); await tick(1) };
const phone = (s = 1.2) => E(`{for(let i=0;i<${Math.round(s * 20)};i++){PH.last=performance.now()-50;phFrame(performance.now())}0}`);
await E(`paused=false;G.howNext=0;for(const e of G.ents)if(e!==G.me)e.ai=null;{const m=monsters()[0];m.pos=[0,terrainH(0,-300),-300]}setDev('touch',1);document.body.classList.add('tc');buildTouch();show(null);0`);
await logic(8); await E('fnButton();chatButtons();0'); await tick(2);
ok(await E('curStage().hid&&curStage().T.length==4'), 'four places, and nobody knows one');
/* the button */
const boxes = (W, H, w) => E(`{const r=$('fnT').getBoundingClientRect(),o=[];for(const b of document.querySelectorAll('button,a,#mobj')){if(b.id=='fnT'||!b.getClientRects().length||getComputedStyle(b).visibility=='hidden')continue;const q=b.getBoundingClientRect();if(q.right>r.left+1&&q.left<r.right-1&&q.bottom>r.top+1&&q.top<r.bottom-1)o.push(b.id||b.className)}JSON.stringify({h:$('fnT').hidden,w:r.width,hh:r.height,in:r.left>=0&&r.right<=${W}&&r.top>=0&&r.bottom<=${H},o})}`).then(JSON.parse).then(r => ok(!r.h && r.w >= 40 && r.hh >= 40 && r.in && !r.o.length, `${w}: its button, ${Math.round(r.w)} by ${Math.round(r.hh)}, on the screen and clear of the rest${r.o.length ? ': over ' + r.o : ''}`));
await boxes(844, 390, 'phone sideways');
await E('modeHud.t=1;modeHud(0);0'); ok(await E(`$('mobj').querySelector('span').firstChild.hidden&&/Find a way out/.test($('mobj').textContent)&&!/ ft| mi|\\dm/.test($('mobj').textContent)`), 'the corner: what to do, no arrow and no distance: ' + await E(`$('mobj').textContent`));
await shot('01-touch-start');
await E(`$('fnT').click();0`); await phone(); ok(await E(`PH.st=='up'&&PH.app=='find'&&!$('phF').hidden&&$('fnT').hidden`), 'one tap: the phone comes out on the finder');
await tick(2); await phone(3); ok(/about .*(ft|mi)|no signal/.test(await E(`$('fnD').textContent`)), 'roughly how far: ' + await E(`$('fnD').textContent+' / '+$('fnM').textContent+' / bars '+FN.bars`)); await shot('02-touch-finder');
/* the needle: off by some, less when you stand still; never exact without a signal */
const off = await E(`{const q=[];for(let i=0;i<200;i++){PH.last=performance.now()-60;phFrame(performance.now());const n=curStage().T.map(x=>x.p).sort((a,b)=>dist2(a,G.me.pos)-dist2(b,G.me.pos))[0];if(FN.a!=null)q.push(abs(wrapA(FN.a-atan2(n[0]-G.me.pos[0],n[2]-G.me.pos[2]))))}JSON.stringify([q.reduce((a,b)=>a+b,0)/q.length,Math.max(...q)])}`).then(JSON.parse);
ok(off[0] > .04 && off[0] < 1.2, `the needle is off by ${(off[0] * 57.3).toFixed(0)} degrees on average, ${(off[1] * 57.3).toFixed(0)} at the most`);
/* find one */
await E(`{const F=curStage().T[0].p,r=hypot(F[0],F[2]),k=1-70/r;G.me.pos=[F[0]*k,terrainH(F[0]*k,F[2]*k),F[2]*k];IN.yaw=G.me.yaw=G.me.look=atan2(F[0],F[2]);IN.pitch=.12;CAMV.p=null;__aim()}0`); await step(20); await tick(4); await step(20); await tick(2);
ok(await E('flKnows(G.me,0)'), 'close enough to see the glow: you know the place'); await phone(2);
ok(await E(`abs(wrapA(FN.a-atan2(curStage().T[0].p[0]-G.me.pos[0],curStage().T[0].p[2]-G.me.pos[2])))<.05`) && !/about/.test(await E(`$('fnD').textContent`)) && /Tell them/.test(await E(`$('phK2').textContent`)), 'now the needle is steady: ' + await E(`$('fnD').textContent+' / '+$('phK2').textContent`)); await shot('03-touch-found');
await E(`$('phK2').click();0`); await step(6); await phone(.5); ok(await E('hunters().every(h=>flKnows(h,0))'), 'Tell them: everyone knows'); ok(/^You: Flares to the/.test(await E(`$('fnM').textContent`)), '  in these words: ' + await E(`$('fnM').textContent`));
await E(`$('phK1').click();0`); await phone(2); ok(await E(`PH.st=='down'&&$('ph').hidden`), 'Close puts it away');
/* the goal goes from the corner */
await E('T0+=20;modeNote.n=null;modeHud.t=1;modeHud(0);0'); ok(await E(`$('mobj').classList.contains('gone')`), 'the goal is gone from the corner after a few seconds'); await tick(2); await new Promise(r => setTimeout(r, 1800)); await shot('04-glow-70m');
/* a word from somebody else */
await E(`{const h=hunters()[2];G.md.kn={...G.md.kn,[h.id]:2};flareTell(h)}fnButton();0`); await step(2); ok(await E(`FN.unread==1&&!$('fnTn').hidden&&$('fnTn').textContent=='1'`), 'somebody else tells: a number on the button, no words on the screen'); await shot('05-touch-told');
await p.setViewportSize({width: 390, height: 844}); await E(`dispatchEvent(new Event('resize'));fnButton();0`); await step(4); await boxes(390, 844, 'phone upright'); await E(`fnOpen();0`); await phone(2); await tick(2); await shot('06-upright');
ok(await E(`{const s=$('phS').getBoundingClientRect(),m=$('fnM').getBoundingClientRect(),c=$('fnC').getBoundingClientRect();m.bottom<=s.bottom&&c.height>50&&c.top>=s.top}`), 'the dial and the words fit the little screen');
await E(`phClose();0`); await phone(2);
/* the keys */
await p.setViewportSize({width: 1280, height: 720}); await E(`setDev('kb',1);dispatchEvent(new Event('resize'));IN.yaw=2;0`); await step(4);
const press = async c => { await E(`dispatchEvent(new KeyboardEvent('keydown',{code:'${c}',bubbles:true,cancelable:true}));dispatchEvent(new KeyboardEvent('keyup',{code:'${c}',bubbles:true}));0`); await phone(1.5); await step(2) };
await press('KeyZ'); ok(await E(`PH.st=='up'&&PH.app=='find'`), 'Z takes it out'); await tick(2); await shot('07-computer');
await E(`G.md.tl=0;G.md.kn={[G.me.id]:1};fnDraw();0`); ok(/Enter/.test(await E(`$('phK2').textContent`)), 'and says which key tells: ' + await E(`$('phK2').textContent`)); await press('Enter'); ok(await E('G.md.tl==1'), 'Enter tells them'); await press('KeyZ'); ok(await E(`PH.st=='down'`), 'Z puts it away');
/* a controller */
await E(`{const pad={id:'Test pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))};globalThis.PAD=pad;navigator.getGamepads=()=>[pad]}setDev('pad',1);padPoll(.033);0`);
const btn = async i => { await E(`PAD.buttons[${i}]={pressed:true,value:1};padPoll(.033);PAD.buttons[${i}]={pressed:false,value:0};padPoll(.033);0`); await phone(1.5); await step(2) };
await E('fnButton();0'); await btn(8); ok(await E(`PH.st=='up'&&PH.app=='find'`), 'View takes it out'); await E(`G.md.tl=0;G.md.kn={[G.me.id]:1};fnDraw();0`); await btn(0); ok(await E('G.md.tl==1'), 'A tells them'); await tick(2); await shot('08-controller'); await btn(1); ok(await E(`PH.st=='down'`), 'B puts it away');
/* the glow from further off, in the clear and in fog */
await E(`setDev('kb',1);G.md.kn={};G.md.tl=0;0`);
for (const [d, f, n] of [[150, '{f:0,r:0,s:0}', '09-glow-150m'], [300, '{f:0,r:0,s:0}', '10-glow-300m'], [60, '{f:1,r:0,s:0}', '11-glow-fog-60m']]) { await E(`WXN.force=${f};{const F=curStage().T[1].p,r=hypot(F[0],F[2]),k=1-${d}/r;G.me.pos=[F[0]*k,terrainH(F[0]*k,F[2]*k),F[2]*k];IN.yaw=G.me.yaw=G.me.look=atan2(F[0],F[2]);IN.pitch=.1;CAMV.p=null}0`); await step(6); await tick(6); await shot(n) }
/* back in the menu nothing of it is left on the screen, and only Escape and Objectives ask about it in the setup */
await E(`WXN.force=null;toMenu();fnButton();0`); ok(await E(`$('fnT').hidden&&PH.st=='down'`), 'in the menu its button is gone');
await E(`LB.solo=false;hostGame(1);SET.mode='reach';lobbyUI();0`); ok(await E(`!$('farRow').hidden&&$('lenRow').hidden&&[...$('sFar').querySelectorAll('button[data-v]')].every(b=>/(ft|mi|m|km)$/.test(b.textContent))`), 'Escape: how far the flares are: ' + await E(`[...$('sFar').querySelectorAll('button[data-v]')].map(b=>b.textContent).join(', ')`));
await E(`$('sMode').querySelector('[data-v=night]').click();0`); ok(await E(`$('farRow').hidden&&$('wayRow').hidden`), 'Survive the night has neither row'); await E(`$('sMode').querySelector('[data-v=obj]').click();0`); ok(await E(`$('farRow').hidden&&!$('wayRow').hidden&&$('wayH').textContent.length>10`), 'Objectives: how the way is shown');
await g.close(); console.log(fails ? fails + ' failed' : 'all good'); if (fails) process.exitCode = 1;
