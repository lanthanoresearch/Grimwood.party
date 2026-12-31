// Talking with nothing but a controller (owner message 358): View held talks in the lobby, in a night, on the pause page and
// on the results; tapped in a night it is the phone; the foot of the screen says so; alone it does nothing in a menu.
// Usage: node scripts/test-pad-talk.mjs [folder for pictures]
import {navBoot} from './lib-nav.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t) }, wait = ms => new Promise(r => setTimeout(r, ms));
const g = await navBoot({w: 1280, h: 720}), {E, p, step} = g;
const set = (i, on) => p.evaluate(([i, on]) => { window.__padOn = true; Object.assign(window.__pad.buttons[i], {pressed: on, value: on ? 1 : 0}) }, [i, on]);
await E(`S.input='auto';window.__v=[];vPttDown=()=>{__v.push('talk')};vPttUp=()=>{__v.push('quiet')};{const p0=phoneKey;phoneKey=()=>{__v.push('phone')}}0`);
const v = () => E(`__v.splice(0).join()`), hold = async () => { await set(8, true); await step(1); await wait(320); await step(2); const a = await v(); await set(8, false); await step(2); return [a, await v()].join(' / ') };
await set(0, false); await E(`setDev('pad');0`);
ok(await hold() == ' / ', 'the main menu, nobody there: nothing');
await E(`Net.kind='online';hostGame(0);LB.code=Net.room='WXYZ';LB.players.push({id:'p2',pid:'dp2',name:'Mara',role:'h',ap:randAp()});lobbyUI();0`); await E(`setDev('pad');navMode('pad');0`); await step(3);
ok(await hold() == 'talk / quiet', 'the lobby'); await wait(500);
const foot = await E(`navHints();($('navH')||{}).textContent||''`); ok(/Hold to talk/.test(foot), 'the foot of the screen says how: ' + foot); const lb = await E(`$('vM').textContent`); ok(lb == 'Hold View', 'and the mic button: ' + lb); if (process.argv[2]) await g.shot('pad-talk-lobby', process.argv[2]);
await E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup)}for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);LB.solo=false;Net.room=LB.code;setDev('pad');0`);
ok(await E(`G.phase=='play'&&!navUi()&&!!chatGame()&&!G.me.mon`), 'a night with others'); await v();
ok(await hold() == 'talk / quiet', 'in a night, held');
await set(8, true); await step(1); await set(8, false); await step(2); ok(await v() == 'phone', 'tapped: the phone');
await E(`togglePause(true);0`); await step(2); ok(await hold() == 'talk / quiet', 'the menu of a night'); ok(await E('paused'), 'which stays open'); await E(`togglePause(false);0`);
await set(8, true); await step(1); await wait(320); await step(2); await v(); await E(`window.__padOn=false;0`); await p.evaluate(() => { window.__padOn = false }); await step(2); ok(await v() == 'quiet', 'the controller goes to sleep: the microphone is off'); await set(8, false); await step(1); await E(`setDev('pad');0`); await v();
await E(`endGame('dawn');fenced('r',resScene,G.R||result('dawn'),false);LB.solo=false;Net.room=LB.code;setDev('pad');navMode('pad');0`); await step(3); ok(await hold() == 'talk / quiet', 'the results: ' + await E('G.phase'));
const e = g.errs.filter(x => !/WebSocket|ERR_/.test(x)); console.log(e.slice(0, 4).join('\n'), bad ? bad + ' FAILED' : 'ALL GOOD'); await g.close(); process.exit(bad ? 1 : 0);
