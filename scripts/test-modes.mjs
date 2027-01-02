// Game modes in the page (no server): each mode played alone with AI, driven step by step. Checks the monster starts
// far away and can be held asleep, Hunt brings the dead back somewhere else, Escape ends when someone reaches the
// flares, Objectives goes through its stages, Survive the night has the cold and a monster that comes back, the open
// woods never end and keep making tasks, Last man standing ends with the last one standing, each mode's own choice, the
// late-join rules, presets, and the lobby's new options.
// Usage: node scripts/test-modes.mjs [classic,hunt,reach,obj,night,roam,lobby]   (after build.mjs)
import {heliTakes} from './lib-heli.mjs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const SLOW = +process.env.SLOW || 1;   // SLOW=4 on a very busy machine: every wait is that much longer
const {chromium} = require('playwright');
let fails = 0;
const ONLY = (process.argv[2] || '').split(',').filter(Boolean), want = k => !ONLY.length || ONLY.includes(k);   // e.g. node scripts/test-modes.mjs reach,obj
const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || x == null ? '' : ' :: ' + x)); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
let p = null;
const errs = [];
/* a fresh page for each part (a page that builds many nights in a row runs out of memory under software GL) */
async function fresh() {
  if (p) await p.close();
  p = await b.newPage({viewport: {width: 1100, height: 700}}); p.setDefaultTimeout(60000 * SLOW);
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/favicon|ERR_FILE_NOT_FOUND|WebSocket/.test(m.text()) && errs.push('console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000 * SLOW});
  await p.evaluate(() => window.__ready);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`Net.send=()=>{};S.tut=1;0`);
}
const E = s => p.evaluate(s => window.__E(s), s);
/* a night alone with AI in this mode; returns when the sunset is over */
const night = (mode, len = 20, wake = 0, extra = '') => E(`(()=>{if(G.phase!='menu'){paused=false;menuScene()}SET.role='h';SET.soloWho='ai';hostGame(1);${extra}SET.mode='${mode}';SET.len=${len};SET.wake=${wake};lobbyUI();$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);return G.phase})()`);
/* the sim only (no drawing): n seconds in steps of 1/20 */
const run = (sec, js = '') => E(`(()=>{for(let i=0;i<${sec}*20&&!G.winner;i++){logic(.05);${js}}return G.winner||''})()`);
const far = `Math.min(...monsters().map(m=>Math.min(...hunters().map(h=>dist2(h.pos,m.pos)))))`;

try {
  if (want('classic')) {
    await fresh();
    /* ---------- Classic ---------- */
    ok(await night('classic', 20, 30) == 'play', 'classic: the night starts');
    const d0 = await E(far); ok(d0 > 150, 'the monster starts plenty far away: ' + Math.round(d0) + ' m');
    ok(await E(`monAsleep()&&G.setup.wake==30`), 'the monster is asleep at the start (wakes after 30 s)');
    const p0 = await E(`JSON.stringify(monsters()[0].pos)`); await run(10);
    ok(await E(`JSON.stringify(monsters()[0].pos)`) == p0 || await E(`(()=>{const a=JSON.parse('${p0}'),m=monsters()[0].pos;return Math.hypot(a[0]-m[0],a[2]-m[2])<.5})()`), 'asleep, it stays where it is');
    await run(22); ok(await E(`!monAsleep()&&G.md.wk==1`), 'it wakes after 30 s');
    ok(await E(`G.inf&&G.len>1e6`), 'last man standing: no dawn, whatever length was set before');
    ok(await E(`modeClock()`).then(t => /still standing/.test(t)), 'the clock says how many are left: ' + await E(`modeClock()`));
    /* the last one standing */
    await fresh(); await night('classic', 0);
    await E(`(()=>{const H=hunters();for(const h of H.slice(1))killH(h,'claw');return H.length})()`);
    const w0 = await run(1); ok(w0 == 'last', 'the last one standing wins (' + w0 + ')');
    ok(await E(`riseHead(G.R||result('last'))`) == 'Last one standing', 'the results say: Last one standing');
    ok(await E(`!monWon(result('last'))`), "and it is not the monster's win");
  }
  if (want('hunt')) {
    await fresh();
    /* ---------- Hunt ---------- */
    await night('hunt', 10, 0, 'SET.opt={...SET.opt,lives:0};');   // (unlimited lives: with one, the usual, the dead stay dead: test-lives)
    ok(await E(`livesN()==Infinity&&modeLateOK()`), 'hunt: people can join mid-night');
    const hid = await E(`(()=>{const h=hunters().find(h=>h!==G.me);killH(h,'claw');return h.id})()`);
    await run(4); ok(await E(`hunters().find(h=>h.id==${hid}).state=='dead'`), 'hunt: dead for a few seconds');
    await run(7); ok(await E(`alive(hunters().find(h=>h.id==${hid}))&&G.md.dn[${hid}]==1`), 'hunt: back after 9 s, one death counted');
    /* it howls: everyone knows where, the AI hunters go there */
    await E(`monsters()[0].hwN=G.t`); await run(1);
    ok(await E(`!!G.md.hk&&G.t-G.md.hk.t<1.6&&dist2(G.md.hk.p,monsters()[0].pos)<20`), 'hunt: it howls and everyone knows where');
    await run(3); ok(await E(`hunters().filter(h=>h.ai&&alive(h)).some(h=>/hunt|fight|item/.test(h.ai.why))`), 'hunt: the AI hunters go after it (' + await E(`hunters().filter(h=>h.ai).map(h=>h.ai.why).join(',')`) + ')');
    await E(`(()=>{for(const m of monsters()){m.life=0;m.state='dead'}})()`);
    ok(await run(1) == 'people', 'hunt: kill it and the hunters win');
    ok(/hunted it down/.test(await E(`riseHead(G.R)`)), 'results head: ' + await E(`riseHead(G.R)`));
    await fresh(); await night('hunt', 2); await run(2); await E(`G.t=G.len-1`); const wt = await run(3); ok(wt == 'time', 'hunt, 2 min: at dawn it got away (' + wt + ')');
    ok(await E(`monWon(G.R)`), "and that counts as the monster's night");
  }
  if (want('reach')) {
    await fresh();
    /* ---------- Escape ---------- */
    await night('reach', 10);
    ok(await E(`!modeLateOK()`), 'escape: nobody joins mid-night');
    const fp = await E(`JSON.stringify(curStage().T[0].p)`); const fd = await E(`dist2(curStage().T[0].p,G.me.pos)`);
    ok(fd > 200, 'escape: the flares are far out (' + Math.round(fd) + ' m)');
    await E(`(()=>{const p=${fp};G.me.pos=[p[0]+1,p[1]+.1,p[2]+1];G.me.vel=[0,0,0]})()`);
    await run(3);
    ok(await E(`!G.me.out&&alive(G.me)`), 'escape: reaching the flares does not get you out at once');
    await E(heliTakes('me'));
    ok(await E(`!!G.me.out&&!alive(G.me)`), 'escape: the helicopter takes you from there');
    await E(`(()=>{for(const h of hunters())if(!h.out)killH(h,'claw')})()`);
    const we = await run(1); ok(we == 'esc', 'escape: everyone else dead, one out: they got out (' + we + ')');
    ok(await E(`G.R.P.find(p=>p.id==G.me.id).ok==1&&/Got out/.test(fate(G.R.P.find(p=>p.id==G.me.id)))`), 'the results: you got out at ' + await E(`fate(G.R.P.find(p=>p.id==G.me.id))`));
  }
  if (want('obj')) {
    await fresh();
    /* ---------- Objectives: the pieces, in any order (all of its rules: test-pieces, in Node; here the page: words, pause, drawing) ---------- */
    await night('obj', 30, 0, `SET.goals=5;if(!window.__c0)window.__c0=castNight;castNight=()=>{const r=window.__c0();r.setup.seed='objA';return r};`);
    ok(await E(`pcN()`) == 5 && await E(`G.inf`), 'objectives: five of them, no length: ' + await E(`goalOf(G.me)`));
    await E(`for(const e of G.ents)if(e!==G.me)e.ai=null;for(const m of monsters()){m.pos=[0,terrainH(0,-420),-420]}0`);
    /* at one of them: the prompt, the work held to its end, the words, the smoke */
    const at = (i, sm) => E(`(()=>{const x=pcS().T[${i}],p=${sm ? 'x.sg' : 'x.p'},me=G.me;let q=null;for(let r=1;r<1.8&&!q;r+=.25)for(let k=0;k<16&&!q;k++){const a=k*.393,X=p[0]+sin(a)*r,Z=p[2]+cos(a)*r,Y=surf(X,Z,p[1]+.6);if(abs(Y-p[1])<1.3&&waterAt(X,Z)==null)q=[X,Y,Z]}me.pos=q||[...p];me.vel=[0,0,0];me.state='ok';me.life=100;me.use=me.act=null;me.usedE=0;IN.yaw=me.look=me.yaw=atan2(p[0]-me.pos[0],p[2]-me.pos[2]);IN.pitch=-.4;const t=interact(me);return t&&t.s||''})()`);
    const s2 = await at(2); ok(/^Hold to /.test(s2), 'objectives: at the third one: "' + s2 + '"'); await E(`doUse(G.me,interact(G.me))`); await run(.3);
    const m2 = await E(`$('msg').textContent`); ok(/^You have the .*\. Bring it to any red flares\.$/.test(m2), '  its piece is yours: "' + m2 + '"');
    const s3 = await at(2, 1); ok(s3 == 'Hold to put out the smoke', '  then at the smoke: "' + s3 + '"'); await E(`doUse(G.me,interact(G.me))`); await run(.3); ok(await E(`G.md.sm[2]`) == 1, '  and it is out');
    ok(!/put out/.test(await at(0, 1)), '  a smoke whose work is not done cannot be put out');
    await E(`togglePause(true)`); await run(.8); const pl = await E(`[...$('ppcs').children].map(l=>l.textContent).join(' | ')`); ok(await E(`!$('ppcs').hidden&&$('ppcs').children.length`) == 5 && /You have it/.test(pl) && !/\d+ ?(m|ft)\b/.test(pl), 'objectives: the pause screen lists the five, never where: ' + pl); await E(`togglePause(false)`);
    await E(`modeDo(hunters()[1],{i:0});modeDo(hunters()[1],{i:4});killH(hunters()[1],'claw')`); await run(.5); ok(await E(`pcHave()`) == 1 && /No smoke marks it\. 0 of 5 delivered/.test(await E(`$('msg').textContent`)), 'objectives: somebody with two dies: "' + await E(`$('msg').textContent`) + '"');
    await E(`modeDo(G.me,{i:1});modeDo(G.me,{i:3});modeDo(G.me,{i:5})`); await run(.3); ok(!await E(`G.winner`), '  one still on the ground: not over'); await E(`modeDo(G.me,{i:9})`); const w4 = await run(.5); ok(!w4, '  the living have all five: still to be delivered'); await E(`{const f=heliSite(pcAir().T[1]).f;G.md.hl={dp:1,k:'hover',t:G.t-9,T:60,i:1,i0:-1,rm:0,lv:[0,0,0,0,0],up:[],ab:[],q:[],n:0,rs:G.t-8,r:0,sn:0,a:[f[0],f[2]],va:[0,0],b:[f[0],f[2]],vb:[0,0],yb:0,last:G.t};for(const h of hunters())if(alive(h)&&pcLoad(h).length){h.pos=[f[0]+.7,f[1],f[2]];for(let k=0;k<80&&pcWhy(h,pcBox());k++)G.t+=.25;const x=interact(h);if(x&&x.bx)modeDo(h,x)}}0`); const w5 = await run(1); ok(w5 == 'set', 'objectives: all five in the helicopter\'s box: won (' + w5 + ')');
    ok(/recorder/.test(await E(`riseHead(G.R)`)) && /All 5 pieces/.test(await E(`riseLine(G.R)`)), '  "' + await E(`riseHead(G.R)`) + '. ' + await E(`riseLine(G.R)`) + '"');
  }
  if (want('night')) {
    await fresh();
    /* ---------- Survive the night ---------- */
    await night('night', 2);
    ok(await E(`!modeLateOK()&&!G.inf`), 'night: nobody joins mid-night, and no "no limit"');
    ok(await E(`(()=>{SET.mode='night';SET.len=0;return castNight().setup.len==1200})()`), 'night: "No limit" is not offered (falls back to 20 min)');
    await E(`(()=>{const m=monsters()[0];m.life=0;m.state='dead';m.deadAt=G.t})()`);
    ok(await run(3) == 'people', 'night: killing it wins the night by default (it does not come back)');
    /* the Advanced toggle: it comes back after about a minute */
    await night('night', 2, 0, `SET.monBack=true;`);
    ok(await E(`G.setup.monBack===true&&G.setup.mode=='night'`), 'night: the host can turn on "It comes back a minute later"');
    await E(`(()=>{const m=monsters()[0];m.life=0;m.state='dead';m.deadAt=G.t})()`);
    await run(3); await E(`G.t+=27;monsters()[0].deadAt=G.t-28`); await run(1); ok(await E(`monsters()[0].state=='dead'&&!G.winner`), 'night: with the toggle on, killing it does not end the night');
    await E(`G.t+=31`); await run(2); ok(await E(`alive(monsters()[0])`), 'night: with the toggle on, it comes back a minute later');
    ok(await E(`Math.min(...hunters().filter(alive).map(h=>dist2(h.pos,monsters()[0].pos)))>130`), 'night: far from everyone');
    await E(`SET.monBack=false;0`);
    const c0 = await E(`(()=>{const h=hunters().find(h=>h!==G.me&&alive(h));return h.cold||0})()`); await run(25);
    ok(await E(`!hunters().some(h=>h.cold)&&!winterOn()`), 'night: outside winter nobody gets cold (owner messages 255, 256)'); await E('SEA.n=1;0'); await run(25);
    ok(await E(`(()=>{const L=hunters().filter(alive);for(const h of L){h.lt=null;h.tool=null}const h=L.find(h=>heatAt(h)<=.3&&shelterAt(h)<2)/* (not one who stands by a fire) */;if(!h)return false;if(heatAt(h)>.3||shelterAt(h)>=2)return false;h.cold=0;h.wk=0;h.vel=[0,0,0];for(let i=0;i<90*20;i++)coldStep(h,.05);return (h.cold||0)>0.04})()`)/* (standing still, in whatever they wear: a walk in thick clothes keeps it off) */, 'night: in winter the cold gets into people away from fire');
    ok(await E(`typeof frostFor=='function'&&typeof frostU=='function'&&!!FROST_GLSL`), 'night: the frost overlay is there');
    await E('SEA.n=0;0');
    await E(`G.t=G.len-1`); const wn = await run(3); ok(wn == 'dawn' || wn == 'monster', 'night: ends only at dawn or when everyone is dead (' + wn + ')');
  }
  if (want('roam')) {
    await fresh();
    /* ---------- the open woods ---------- */
    await E(`(()=>{if(G.phase!='menu'){paused=false;menuScene()}pubOn();return 1})()`);
    await night('roam', 0, 0, `pubOn();LB.solo=true;`);
    ok(await E(`modeId()=='roam'&&G.inf`), 'open woods: no end');
    const s0 = await E(`curStage().k`);
    for (let i = 0; i < 4; i++) await E(`(()=>{const S=curStage(),me=G.me;if(S.k=='reach'){const p=S.T[0].p;me.pos=[p[0],p[1]+.1,p[2]];me.vel=[0,0,0]}else if(S.k=='fire'){const r=reg(S.T[0].ri[0],S.T[0].ri[1]);r.lit=G.setup}else S.T.forEach((x,i)=>{if(!G.md.d[i])modeDo(me,{i})})})()`), await run(.3);
    ok(await E(`G.md.sc>=4&&!G.winner`), 'open woods: tasks keep coming (' + await E(`G.md.sc`) + ' done; first was ' + s0 + ')');
    await E(`killH(G.me,'claw')`); await run(12);
    ok(await E(`alive(G.me)`), 'open woods: you come back when you die');
    await E(`for(const h of hunters())killH(h,'claw')`); ok(!(await run(2)), 'open woods: never ends, even with everyone dead');
    await E(`(()=>{paused=false;menuScene();pubOff();return 1})()`);
    ok(await E(`SET.mode!='roam'&&!LB.pub`), 'leaving the open woods gives back your own setup');
  }
  if (want('lobby')) {
    await fresh();
    /* ---------- the lobby: lengths, wake, presets ---------- */
    await E(`(()=>{if(G.phase!='menu'){paused=false;menuScene()}Net.kind='online';SET.mode='night';hostGame(0);LB.code='WXYZ';lobbyUI();return 1})()`);   // (a night has a length; Last man standing has none)
    ok(await E(`{const r=$('sLen').querySelector('input'),L=[];for(let i=0;i<=+r.max;i++){r.value=i;r.oninput();L.push($('sLen').dataset.v)}window.__l=L.join()};window.__l`) == '2,5,10,15,20,25,30,45,60,120', 'lengths: 2 min to 2 hours', await E('window.__l'));
    await E(`$('sMode').querySelector('[data-v=night]').click()`);
    for (const [m, row] of [['classic', 'lastRow'], ['hunt', 'lenRow'], ['reach', 'flareRow'], ['obj', 'goalRow'], ['night', 'lenRow']]) { await E(`$('sMode').querySelector('[data-v=${m}]').click()`); ok(await E(`['lenRow','lastRow','goalRow','flareRow'].filter(i=>!$(i).hidden).join()`) == row, m + ': shows ' + (row || 'no choice of its own')) }
    ok(await E(`SET.mode=='night'&&$('tLate').disabled`), 'night chosen: late join off and explained: ' + await E(`$('lateWhy').textContent`));
    await E(`$('sMode').querySelector('[data-v=hunt]').click();{const r=$('sLen').querySelector('input');r.value=LENS.indexOf(45);r.oninput()};$('sWake').querySelector('[data-v="60"]').click()`);
    ok(await E(`SET.mode=='hunt'&&SET.len==45&&SET.wake==60&&lobCfg().mode=='hunt'&&lobCfg().wake==60`), 'hunt, 45 min, wakes after 1 min: in the lobby the others see');
    ok(await E(`castNight().setup.len==2700&&castNight().setup.wake==60&&castNight().setup.mode=='hunt'`), 'and in the night that starts');
    await E(`store.set('presets',[]);presetSave('Long hunt')`);
    await E(`SET.mode='classic';SET.len=10;SET.wake=0;lobbyUI()`);
    await E(`presetLoad(presets()[0])`);
    ok(await E(`SET.mode=='hunt'&&SET.len==45&&SET.wake==60`), 'a saved setup loads back');
    await E(`store.set('presets',[{n:'Old open',at:9,s:{...presetOf(),open:true}}]);SET.open=false;presetLoad(presets()[0])`);
    ok(await E(`!SET.open&&!('open' in presetOf())`), 'a saved setup does not change who can join');
    await E(`openPresets()`); ok(await E(`$('dlg').querySelectorAll('.preld').length==1&&!$('dlg').hidden`), 'Saved setups lists it'); await E(`dlgClose(true)`);
    /* join and leave in the lobby: a word, a lit row */
    await E(`LB.players.push({id:'zz',pid:'pzz',name:'Mara',role:'h'});lobbyUI()`);
    ok(await E(`!!$('plist').querySelector('li.fresh')&&$('plist').querySelectorAll('.kick').length==1`), 'someone came in: their row lights up, with Remove for the host');
    await E(`kickDo(LB.players.find(p=>p.id=='zz'))`);
    ok(await E(`!LB.players.some(p=>p.id=='zz')&&LB.kicked.has('pzz')`), 'removed, and kept out');
    ok(await E(`(()=>{let said='';const s0=Net.send;Net.send=(t,d)=>{if(t=='no')said=d.why};Net.on.join({from:'zz',pid:'pzz',name:'Mara',code:LB.code,t:'join'});Net.send=s0;return said})()`) == 'kicked', 'trying again: told they were removed');
  }
} catch (e) { console.log('ERROR', e.message); fails++ }
await b.close();
if (errs.length) { console.log('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 12).join('\n')); fails++ }
console.log(fails ? fails + ' failed' : 'all ok');
process.exit(fails ? 1 : 0);
