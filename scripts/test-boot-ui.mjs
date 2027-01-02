// Public and private games, and boot or forgive, as people see them (owner messages 361, 372), with the pages of lib-nav:
//   part=menus  making each kind of game, what was once saved as Semi, the two switches (a public game has none; and what
//               friendly fire off does to them), a week out of public games
//   part=card   the question itself by touch, keys and controller, watching, in the pause and on the results
//   part=net    the real server and three pages: a private game, a kill, Boot; a public game
//   part=pub    the same in the public game: Forgive, then the page that hosts it is booted, and the night goes on
// (Which deaths count as a kill at all: test-boot-kills.mjs; the server's part: test-boot-server.mjs)
// Usage: node scripts/test-boot-ui.mjs part=menus|card|net|pub [out=dir]     Needs: node scripts/build.mjs; for net and pub: cd server && npm install
import {navBoot} from './lib-nav.mjs';
import {END_SCENE} from './lib-end-night.mjs';
import {mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1), part = arg('part') || 'menus', out = arg('out');
let fails = 0; const ok = (c, t, x) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++ };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* people to pick from: friends and people played with, and what the page sends */
const PEOPLE = `Net.kind='online';window.__sent=[];Net.send=(t,o={})=>{__sent.push({t,...JSON.parse(JSON.stringify(o))})};S.tut=1;AGE.v='a';ME.fc='ADA222';
  FR.fr=[['Mara','MARA22'],['Callum','CALL22'],['Ines','INES22'],['Silas','SILA22'],['June','JUNE22'],['Wes','WESS22'],['Odette','ODET22']].map(([name,fc],i)=>({id:'u'+i,name,fc,st:'on',lp:1000+i,seen:1}));
  store.set('recent',[{fc:'RUTH22',name:'Ruth',at:Date.now()-7200e3},{fc:'DALE22',name:'Dale',at:Date.now()-60e3},{fc:'JUNE22',name:'June',at:Date.now()-3600e3}]);0`;
const NIGHT = `{const r=castNight();G.pids=r.pids;startMatch(r.setup);for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);LB.solo=false;G.host=LB.host=true;LB.in=1;LB.code=Net.room='TEST';G.setup.solo=false;G.setup.code='TEST';0}`;
const sent = (g, t) => g.E(`JSON.stringify(__sent.filter(m=>m.t=='${t}'))`).then(JSON.parse);
const J = (g, s) => g.E(`JSON.stringify(${s})`).then(s => s && JSON.parse(s));

if (part == 'menus') {
  const g = await navBoot({w: 390, h: 844, touch: true, store: {name: 'Ada'}}), {E, p} = g; await E(PEOPLE);
  const tap = async s => { await p.locator(s).first().tap(); await sleep(60) }, pic = n => out ? g.shot(n, out) : 0;
  await E(`openPlay();0`); await tap('#cCreate');
  let v = await J(g, `[...$('dlgB').querySelectorAll('.vispick button')].map(b=>[b.dataset.v,b.querySelector('.tn').textContent,!!b.querySelector('small').textContent])`);
  ok(v.map(x => x[1]).join() == 'Public,Private' && v.every(x => x[2]) && !/semi/i.test(await E(`$('dlg').textContent`)), 'making a game: Public or Private, a line under each', v); await pic('create');
  /* Public */
  await tap('.vispick [data-v="1"]'); await tap('#dlgR .big');
  ok((await sent(g, 'host'))[0].lv == 'pub' && await E(`SET.open`), 'Public is made at once, and the server is told so');
  await E(`useCode('PUBL');LB.stage=1;lobbyUI();0`); ok(await E(`$('tBoot').hidden&&$('tAutob').hidden&&bootSet(SET)&&!autobSet(SET)&&/Public/.test($('lKind').textContent)`), 'its setup has no switch for boot or forgive: it is on'); await E(`SET.opt={...SET.opt,boot:false,autob:true};0`); ok(await E(`lobCfg().boot===true&&lobCfg().autob===false`), 'also when it was turned off for private games'); await E(`SET.opt={...SET.opt,boot:true,autob:false};lobbyLeave();__sent=[];openPlay();0`);
  /* Private */
  await tap('#cCreate'); await tap('.vispick [data-v="0"]'); await tap('#dlgR .big');
  ok((await sent(g, 'host'))[0].lv == 'code' && await E(`!SET.open`), 'Private too'); await E(`useCode('PRIV');lobbyUI();0`); ok(await E(`!$('code').hidden&&$('codeL').textContent=='Friends join with this code'`), 'with its code to give away');
  await E(`LB.stage=1;lobbyUI();0`); ok(await E(`navShown($('bInvS'))&&!navShown($('bInv'))`), 'friends can be asked in while it is being set up'); await tap('#bInvS'); ok(await E(`!$('fr').hidden`), 'Invite friends opens the friends'); await E(`$('fr').hidden||frClose(1);0`);
  /* the switches */
  await E(`LB.stage=1;lobbyUI();openAdv('advRules');__sent=[];0`); const T = () => J(g, `['tBoot','tAutob'].map(i=>[$(i).getAttribute('aria-pressed'),$(i).classList.contains('na'),$(i).hidden])`);
  v = await T(); ok(v[0][0] == 'true' && v[1][0] == 'false', 'the switches: boot on, by itself off', v); await p.locator('#tAutob').scrollIntoViewIfNeeded(); await pic('switches');
  await tap('#tBoot'); await tap('#tAutob'); v = await T(); ok(v[0][0] == 'false' && v[1][0] == 'true' && (c => c.boot === false && c.autob === true)((await sent(g, 'lob')).at(-1)?.cfg || await J(g, 'lobCfg()')), 'both turned round, and the others are told', v);
  ok(await E(`presetOf().opt.boot===false&&presetOf().opt.autob===true`), 'a saved setup keeps them');
  await tap('#tFF'); v = await T(); ok(v.every(x => x[0] == 'false' && x[1]), 'friendly fire off: both off and greyed out', v); await tap('#tFF'); v = await T(); ok(v[1][0] == 'true', 'and as they were when it is on again');
  await E(`setupReset('adv');0`); v = await T(); ok(v[0][0] == 'true' && v[1][0] == 'false', 'Back to the defaults: on and off'); await E(`closeAdv();0`);
  await E(`LB.stage=0;LB.locked=1;lobbyUI();0`); ok(await E(`/Boot whoever kills youOn/.test($('sumAdv').textContent)&&!/Kind of game/.test($('sumList').textContent)`), 'everybody in the lobby can read them');
  /* the pause */
  await E(NIGHT); await E(`show('pause');pauseCode();0`); ok(await E(`!$('pcCode').hidden&&$('pcOpen').textContent=='Friends join with this code'`), 'the pause has the code'); await pic('pause'); await E(`toMenu();0`);
  /* a week out of public games: what the server says when they press to join or make one, and as it happens */
  const TILL = Date.now() + 3 * 864e5, day = await J(g, `new Date(${TILL}).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})`), told = () => E(`!!DLG.on&&/^No public games/.test($('dlgT').textContent)&&$('dlgP').textContent.includes(${JSON.stringify(day)})`);
  await E(`openPlay();pubFind();Net.on.no({from:'server',why:'week',code:'',till:${TILL}});0`); ok(await told() && await E(`!$('play').hidden&&pView=='choose'`), 'out of public games: told until when on pressing the public game, and back on Play'); await pic('week'); await E(`dlgClose();0`);
  await E(`joinCode('ABCD');LB.joining='ABCD';Net.on.no({from:'server',why:'week',code:'ABCD',till:${TILL}});0`); ok(await told() && await E(`!LB.joining&&pView=='choose'`), 'on joining an open game'); await E(`dlgClose();0`);
  await E(`createGame(true,'x');Net.on.no({from:'server',why:'week',code:'',till:${TILL}});0`); ok(await told() && await E(`!LB.host&&$('lobby').hidden&&!$('play').hidden`), 'on making one'); await sleep(4300); ok(await E('!LB.code'), 'and none is made after all'); await E(`dlgClose();0`);
  await E(`LB.code='ABCD';Net.on.kicked({from:'server',why:'boot',n:'Bo',b:3,till:${TILL},code:'ABCD'});0`); ok(await told() && await E(`$('toast').hidden`), 'and as the third boot puts them out'); await E(`dlgClose();LB.code='ABCD';Net.on.kicked({from:'server',why:'boot',n:'Bo',b:2,code:'ABCD'});0`); ok(await E(`/^Bo booted you .*One more today/.test($('toast').textContent)`), 'the second one is a warning');
  ok(!g.errs.length, 'no page errors', g.errs); await g.close();
  const o = await navBoot({w: 390, h: 844, touch: true, store: {name: 'Ada', lobby: {max: 8, open: false, vis: 'semi', name: 'Night owls'}, semi: {code: 'SEMI', way: 'only', only: [{k: 'MARA22', name: 'Mara'}], ex: []}, hostset: {code: 'SEMI', s: {open: false, vis: 'semi', name: 'Night owls'}}}});
  ok(await o.E(`SET.open===false&&!('vis' in SET)&&store.get('semi',null)===null`), 'what somebody had saved as Semi is Private'); await o.E(`setTake('SEMI');0`); ok(await o.E(`SET.open===false&&!lobCfg().open&&!lobCfg().vis&&lobCfg().name=='Night owls'`), 'a Semi game they come back to as well'); ok(!o.errs.length, 'no page errors there', o.errs); await o.close();
}

const CLEAR = (id, sel, say) => `(()=>{const r=BF.el.getBoundingClientRect(),L=[...$('${id}').querySelectorAll('${sel}')].filter(b=>{const q=b.getBoundingClientRect();return navShown(b)&&!BF.el.contains(b)&&min(q.right,r.right)-max(q.left,r.left)>1&&min(q.bottom,r.bottom)-max(q.top,r.top)>1}).map(b=>b.id||b.className);return ${say ? 'L.join()' : '!L.length'}})()`;
if (part == 'card') {
  const how = arg('by') ? arg('by').split(',') : ['kb', 'pad', 'touch', 'side'];
  for (const dev of how) {
    const t = dev == 'touch' || dev == 'side', g = await navBoot({w: dev == 'touch' ? 390 : dev == 'side' ? 844 : 1280, h: dev == 'touch' ? 844 : dev == 'side' ? 390 : 720, touch: t, store: {name: 'Ada'}}), {E, p} = g, pic = n => out ? g.shot(dev + '-' + n, out) : 0;
    p.setDefaultTimeout(12000);   // (something lying over a button: say so, not wait for ever)
    await E(PEOPLE); await E(`hostGame(1);0`); await E(NIGHT); await E(`TOUCH=${t};setDev('${t ? 'touch' : dev}');document.body.classList.toggle('touch',${t});$('hud').hidden=false;$('touch').hidden=${!t};G.ents.forEach(e=>{e.ai=null});0`);
    const fr = async (n = 4) => { await E(`for(let i=0;i<${n};i++){T0+=.033;logic(.033);hud(.033);specHud()}0`) }, ask = (n, name) => E(`Net.on.boot({from:'server',code:'TEST',op:'ask',n:${n},name:'${name}'});0`), ans = () => sent(g, 'boot'), up = () => E(`!!BF.el&&!BF.el.hidden`);
    await ask(1, 'Marabelle Quinn'); await fr(2); ok(!await up(), dev + ': nothing while you are on your feet');
    await E(`G.me.life=0;killH(G.me,'shot');G.me.pos=[...G.me.pos];0`); await fr(60); ok(await E('watching()') && await up(), dev + ': dead and watching: the question is up'); await pic('watch');
    const box = await J(g, `(()=>{const r=BF.el.getBoundingClientRect(),hit=i=>{const e=$(i);if(!e||e.hidden)return 0;const q=e.getBoundingClientRect();return q.width&&min(q.right,r.right)-max(q.left,r.left)>1&&min(q.bottom,r.bottom)-max(q.top,r.top)>1?1:0};return {in:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,over:['spP','spN','spName','pz','chT','vB','map'].filter(hit),h:min(...[...BF.el.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height)),t:BF.el.innerText}})()`);
    await E(`toast('Mara disconnected.',3);0`); await fr(3); const tb = await J(g, `(()=>{const q=$('toast').getBoundingClientRect(),r=BF.el.getBoundingClientRect();return {t:[q.top,q.bottom],c:[r.top,r.bottom],css:[getComputedStyle($('toast')).bottom,$('toast').style.cssText,document.body.className,BF.el.parentNode.tagName]}})()`); ok(tb.t[1] <= tb.c[0] || tb.t[0] >= tb.c[1], dev + ': a short message is not across it', tb);
    ok(box.in && !box.over.length && box.h >= 40, dev + ': on the screen, over none of the watching buttons, big enough', box);
    if (t) {
      await sleep(400); await p.locator('#bfc .bfn').tap(); ok((await ans()).map(m => [m.n, m.yes]).join() == '1,0' && !await up(), dev + ': a tap on Forgive');
      await ask(2, 'Cy'); await fr(2); await sleep(400); await p.locator('#bfc .bfy').tap(); ok((await ans()).at(-1).yes == 1, dev + ': a tap on Boot');
    } else {
      const K = ['e', 'f'], down = i => dev == 'kb' ? p.keyboard.down(K[i]) : p.evaluate(i => { window.__padOn = true; Object.assign(window.__pad.buttons[2 + i], {pressed: true, value: 1}) }, i), upk = i => dev == 'kb' ? p.keyboard.up(K[i]) : p.evaluate(i => Object.assign(window.__pad.buttons[2 + i], {pressed: false, value: 0}), i);
      const run = async ms => { const e = Date.now() + ms; while (Date.now() < e) { await E('specHud();0'); await sleep(40) } };
      await E(`BF.at=performance.now();0`); await down(0); await run(900); await upk(0); ok(!(await ans()).length && await up(), dev + ': a press from before the question answers nothing');
      await run(500); await down(0); await run(200); await upk(0); await run(100); ok(!(await ans()).length, dev + ': nor does a short one'); await down(1); await run(900); await upk(1); ok((await ans()).map(m => [m.n, m.yes]).join() == '1,0', dev + ': held: Forgive', await ans());
      await ask(2, 'Cy'); await run(900); await down(0); await run(900); await upk(0); ok((await ans()).at(-1).yes == 1, dev + ': held: Boot');
    }
    /* the pause */
    await ask(3, 'Bo'); await fr(1); await E(`G.me.state='ok';G.me.life=100;bfUI();0`); ok(await E(`!$('toast').hidden&&$('toast').textContent=='Pause to boot or forgive Bo.'&&BF.el.hidden`), dev + ': alive again before the answer: told that it waits in the pause'); await E(`G.me.state='dead';G.me.life=0;0`);
    await E(`G.me.out=0;show('pause');paused=true;pauseCode();bfUI();0`); await sleep(420); ok(await up() && await E(`BF.el.dataset.at=='pause'`), dev + ': in the pause'); await pic('pause');
    ok(await E(`navTop().list.includes(BF.el.querySelector('.bfy'))&&navTop().list.includes(BF.el.querySelector('.bfn'))`), dev + ': the focus can reach it there'); ok(await E(CLEAR('pause', '.pnav button,.pmain button')), dev + ': over nothing of the pause', await E(CLEAR('pause', '.pnav button,.pmain button', 1)));
    if (dev == 'pad') { await E(`navMode('pad');navTop().list[0].focus();0`); let on = 0; for (let i = 0; i < 24 && !on; i++) { await g.pad(['Down', 'Right', 'Up', 'Left'][i % 9 < 5 ? 0 : i % 3 + 1]); on = await E(`BF.el.contains(document.activeElement)`) } ok(on, dev + ': and does, with the d-pad'); await E(`BF.el.querySelector('.bfn').focus();0`); await g.pad('A'); ok((await ans()).at(-1).n == 3, dev + ': A answers') }
    else { t ? await p.locator('#bfc .bfn').tap() : await p.locator('#bfc .bfn').click(); ok((await ans()).at(-1).n == 3, dev + ': answered there') }
    /* the results */
    await E(`show(null);paused=false;0`); await E(END_SCENE); await ask(4, 'Bo'); await E(`G.me.state='ok';G.me.life=100;0`); await E(`__end.make({})`); await E(`__end.over('dawn')`); for (let i = 0; i < 60 && await E('G.phase') == 'rise'; i++) await E('__end.rise(10)'); await sleep(900); await E('bfUI();0'); await sleep(300);
    ok(await up() && await E(`BF.el.dataset.at=='end'`), dev + ': on the results', await J(g, `[G.phase,$('end').hidden,BF.q,G.setup.mid]`)); await pic('end');
    const e = await J(g, `(()=>{const r=BF.el.getBoundingClientRect();return {in:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,over:[...$('end').querySelectorAll('.row button,#enF,#enB,.rwf,.rw,h1')].filter(b=>{const q=b.getBoundingClientRect();return navShown(b)&&q.width&&min(q.right,r.right)-max(q.left,r.left)>3&&min(q.bottom,r.bottom)-max(q.top,r.top)>3}).map(b=>b.id||b.className||b.textContent)}})()`);
    ok(e.in && !e.over.length, dev + ': over neither the map, the list nor the buttons of the results', e); const dk = await J(g, `(()=>{const q=$('chDock').getBoundingClientRect();return [q.width,q.height]})()`); ok(dk[0] < 200 && dk[1] < 80, dev + ': and the chat and voice buttons take only their own corner', dk); await sleep(100); t ? await p.locator('#bfc .bfy').tap() : await p.locator('#bfc .bfy').click(); ok((await ans()).at(-1).n == 4 && !await up(), dev + ': answered there too');
    await ask(5, 'Bo'); await E(`toMenu(1);LB.code='';Net.room=null;bfUI();0`); ok(!await up() && await E('!BF.q.length'), dev + ': out of the game, the question is gone');
    ok(!g.errs.length, dev + ': no page errors', g.errs); await g.close();
  }
}

if (part == 'net' || part == 'pub') {
  const root = resolve(new URL('..', import.meta.url).pathname), port = 20000 + Math.floor(Math.random() * 20000), dir = mkdtempSync(join(tmpdir(), 'gw-bu-'));
  for (const f of readdirSync(root)) if (f != 'index.html' && f != '.git') symlinkSync(join(root, f), join(dir, f)); writeFileSync(join(dir, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('await buildAssets(tick)', 'await 0'));
  const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: dir, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-bd-'))}, stdio: ['ignore', 'pipe', 'pipe']}); let sl = ''; srv.stdout.on('data', d => sl += d); srv.stderr.on('data', d => sl += d); for (let i = 0; i < 100 && !sl.includes('server on'); i++) await sleep(100);
  try {
    const P = {}; let b = null;
    for (const n of ['Ada', 'Bram', 'Cleo']) { const g = P[n] = await navBoot({w: 900, h: 560, store: {name: n}, url: `http://127.0.0.1:${port}/`, browser: b}); b = b || g.b; g.p.setDefaultTimeout(12000); await g.E(`S.tut=1;AGE.v='a';window.__toasts=[];{const t0=toast;toast=(t,s)=>{__toasts.push(String(t));return t0(t,s)}};(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);T0+=.05;logic(.05);specHud()}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})();0`) }
    const until = async (g, x, what, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await g.E(x).catch(() => 0)) { ok(true, what); return true } await sleep(100) } ok(false, what, await g.E(`JSON.stringify([G.phase,G.winner,LB.code,$('jn').textContent,__toasts.slice(-4)])`)); return false };
    const {Ada: A, Bram: B, Cleo: C} = P; for (const g of [A, B, C]) await until(g, `Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'online');
    if (part == 'pub') {
      const M = `G.ents.forEach(e=>{if(e.mon&&!e.put){e.put=1;e.ai=null;e.pos=[e.pos[0]+300,e.pos[1],e.pos[2]]}});0`;
      await A.E(`PRL.pw='h';pubFind();0`); await until(A, `G.phase=='play'&&LB.pub&&LB.host`, 'Ada opens the public game'); if (await A.E('pubLeft()<150')) await until(A, `G.phase=='play'&&LB.host&&pubLeft()>150`, 'it was nearly over: the next one', 240000); await A.E(M);
      for (const g of [B, C]) { await g.E(`PRL.pw='h';pubFind();0`); await until(g, `G.phase=='play'&&!!G.me&&!G.me.mon&&LB.code=='${await J(A, 'LB.code')}'`, 'and somebody else comes in') }
      const code = await J(A, 'LB.code'), id = n => J(A, `G.ents.find(e=>e.name=='${n}'&&!e.mon&&e.own).id`), ia = await id('Ada'), ib = await id('Bram'), ic = await id('Cleo'), kill = (v, k) => A.E(`${M.slice(0, -1)};shotPerson(G.ents.find(e=>e.id==${v}),'torso',500,G.ents.find(e=>e.id==${k}));0`);
      await sleep(1200); ok(await J(A, 'LB.host'), '(Ada still hosts)');
      await kill(ic, ib); await until(C, 'BF.q.length==1&&!BF.el.hidden', 'Bram kills Cleo: she is asked'); await sleep(500); await C.p.locator('#bfc .bfn').click(); await until(C, `!BF.q.length&&__toasts.some(t=>/Bram is forgiven/.test(t))`, 'she forgives him'); ok(await B.E(`G.phase=='play'&&!__toasts.some(t=>/killed/.test(t))`), 'he plays on, and hears nothing of it');
      await until(C, `alive(G.me)`, 'she comes back to life (the public game has no end of lives)', 120000); await kill(ic, ib); await sleep(1500); ok(await C.E('!BF.q.length'), 'killed by him again: not asked again');
      await kill(ib, ia); await until(B, 'BF.q.length==1&&!BF.el.hidden', 'Ada, whose page hosts, kills Bram: he is asked'); if (out) await B.shot('pub-ask', out);
      await sleep(500); await B.p.locator('#bfc .bfy').click(); await until(A, `G.phase=='menu'&&__toasts.some(t=>/^Bram booted you for killing them/.test(t))`, 'Boot: the page that hosted is out'); if (out) await A.shot('pub-booted', out);
      for (let i = 0; i < 100 && !(await B.E('!!LB.host') || await C.E('!!LB.host')); i++) await sleep(100); const h = await B.E('!!LB.host') ? B : C, o = h == B ? C : B; ok(await h.E('LB.host&&G.host'), 'somebody else hosts now');
      for (const g of [h, o]) { await sleep(500); const t0 = await J(g, 'G.t'); await until(g, `G.phase=='play'&&G.t>${t0}+1.5&&LB.code=='${code}'`, 'and the night goes on for ' + (g == h ? 'the new host' : 'the other one'), 20000) } ok(await h.E(`(e=>e.left&&e.state=='dead'||!e.own)(G.ents.find(e=>e.id==${ia}))`), 'nobody plays her person any more'); await until(B, `alive(G.me)`, 'Bram comes back to life there', 120000);
      await A.E(`PRL.pw='h';pubFind();0`); await until(A, `LB.code&&LB.code!='${code}'&&G.phase=='play'`, 'The public game: it takes her to another one, not back into that'); await A.E(`toMenu();0`); await sleep(300); await A.E(`openPlay();joinCode('${code}');0`); await until(A, `/are out of it/.test($('jn').textContent)`, 'nor does the code');
      const errs = [A, B, C].flatMap(g => g.errs).filter(e => !/WebSocket|ERR_|favicon/.test(e)); ok(!errs.length, 'no page errors', errs); await b.close(); throw 0;
    }
    await A.E(`createGame(false,'Night owls');SET.fill=false;SET.mon=1;SET.who='ai';SET.mode='night';0`); await until(A, `/^[A-Z0-9]{4}$/.test(LB.code)`, 'a private game'); const code = await J(A, 'LB.code'); await sleep(500);
    await C.E(`openPlay();playView('open');listAsk();0`); await sleep(600); ok(await C.E(`![...$('olist').children].some(b=>b.dataset.code=='${code}')`), 'it is not under Open games');
    for (const g of [B, C]) { await g.E(`openPlay();joinCode('${code}');0`); await until(g, `LB.in&&!$('lobby').hidden`, 'with the code they come in') }
    await A.E(`LB.stage=0;LB.locked=1;startNight();0`); for (const g of [A, B, C]) await until(g, `G.phase=='play'&&G.ents.length>=3`, 'the night is on');
    await A.E(`G.ents.forEach(e=>{if(e.mon){e.ai=null;e.pos=[e.pos[0]+300,e.pos[1],e.pos[2]]}});0`);
    const id = n => J(A, `G.ents.find(e=>e.name=='${n}').id`), ib = await id('Bram'), ic = await id('Cleo'), ia = await J(A, 'G.me.id'), host = async () => { for (const g of [A, B, C]) if (await g.E('!!LB.host')) return g; return A }, kill = async (v, k) => (await host()).E(`shotPerson(G.ents.find(e=>e.id==${v}),'torso',500,G.ents.find(e=>e.id==${k}));0`);
    /* (a page that stalls hands the hosting on: the kills happen wherever the night runs) the host made it: nobody is asked about them; and Cleo is */
    await kill(ib, ia); await sleep(1500); ok(await B.E(`!BF.q.length`), 'killed by the one who made the game: nothing is asked');
    await (await host()).E(`{const e=G.ents.find(e=>e.id==${ib});e.state='ok';e.life=100;e.killer=null}0`); await sleep(300); await kill(ib, ic); await until(B, `BF.q.length==1&&BF.el&&!BF.el.hidden`, 'killed by Cleo: Bram is asked while he watches'); ok(await C.E('!BF.q.length') && await A.E('!BF.q.length'), 'and nobody else hears of it'); ok(await B.E(`!__toasts.some(t=>/Pause to boot/.test(t))`), 'and he is not told to pause for it: it is there'); if (out) await B.shot('net-ask', out);
    await sleep(500); await B.p.locator('#bfc .bfy').click(); await until(C, `G.phase=='menu'&&__toasts.some(t=>/^Bram booted you for killing them/.test(t))`, 'Boot: Cleo is out, and reads why'); await until(A, `__toasts.some(t=>/Cleo left/.test(t))||G.ents.find(e=>e.id==${ic}).left`, 'the others see that she left');
    if (out) await C.shot('net-booted', out); await C.E(`joinCode('${code}');0`); await until(C, `/are out of it/.test($('jn').textContent)`, 'and she does not get back in'); ok(await A.E(`G.phase=='play'&&!$('lobby').offsetParent`), 'the night goes on');
    const errs = [A, B, C].flatMap(g => g.errs).filter(e => !/WebSocket|ERR_|favicon/.test(e)); ok(!errs.length, 'no page errors', errs); await b.close();
  } catch (e) { if (e) ok(false, 'the test ran: ' + e.message.slice(0, 300)) }
  srv.kill(); rmSync(dir, {recursive: true, force: true}); if (/error/i.test(sl)) ok(false, 'the server had no errors', sl.split('\n').filter(l => /error/i.test(l)).slice(0, 3));
}
console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
