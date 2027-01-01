// Each monster with a difficulty and numbers of its own (owner message 373, docs/work/mon-each.md).
//  1 the simulation in Node: a night with nothing set has the numbers it always had; two of the same kind at different levels
//    in one night differ in life, blows, speed, senses and how clever they are; wrong numbers do nothing; coming back; the power
//  2 the page (a host and a guest on the real server, a WebGL that draws nothing): one level for all, the switch, the card, Details, what the guest reads, the night
//    on both pages, a page from before, saved setups, the next night, the host leaves; and that it fits every screen
// Usage: node scripts/test-mon-each.mjs [outDir] [part=1|2]   Needs: node scripts/build.mjs; cd server && npm install
import {mkdirSync, mkdtempSync} from 'node:fs'; import {join, resolve} from 'node:path'; import {tmpdir} from 'node:os'; import {spawn} from 'node:child_process';
const root = resolve(new URL('..', import.meta.url).pathname), part = (process.argv.find(a => /^part=/.test(a)) || 'part=12').slice(5), out = process.argv.slice(2).find(a => !/=/.test(a)), sleep = ms => new Promise(r => setTimeout(r, ms)); if (out) mkdirSync(out, {recursive: true});
let fails = 0; const ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };

if (part.includes('1')) {
  const {bootNode} = await import('./lib-node-game.mjs');
  const g = await bootNode({role: 'h', seed: 7, pre: `SET.mon=3;SET.soloWho='ai';SET.max=6;SET.wake=0;SET.mode='night';LB.solo=1;mcPut([{w:'a',k:'b',x:{l:0}},{w:'a',k:'b',x:{l:3}},{w:'a',k:'b'}])`}), J = s => JSON.parse(g.ev(`JSON.stringify(${s})`));
  /* the numbers of the monsters as they were before there was any of this */
  const base = J(`(()=>{const o=G.setup.opt,r=[];for(let h=0;h<4;h++)for(let t=0;t<4;t++){o.hard=h;o.tough=t;const m=monsters()[2];r.push([hardOf(m),hardOf(),monLife(m),monLife()])}o.hard=1;o.tough=1;return r})()`);
  ok(base.every(([a, b, c, d], i) => a == b && a == (i >> 2) && c == d && c == [400, 700, 1100, 2500][i & 3]), 'nothing set: life and how clever follow the game, all sixteen ways', base);
  const mul = J(`MTYPES.map((t,i)=>{const m={mon:1,mtype:i,eye:0};return ['run','walk','climb','leap'].every(k=>monMul(m,k)===t[k])&&monBlow(m)==1&&monSen(m)==1})`); ok(mul.every(Boolean), 'and every kind keeps its speed, blows and senses');
  /* one night, three Beasts: weak, ridiculous, as the game */
  g.ev(`window.__M=monsters();for(const e of G.ents)e.ai=null;window.__O=[];for(let i=0;i<400&&!__O.length;i++){const x=(i%20-10)*14,z=(floor(i/20)-10)*14,h=terrainH(x,z);if(spotOK(x,z,0,2)&&[4,8,12,16,20,24].every(d=>abs(terrainH(x,z+d)-h)<1.2&&spotOK(x,z+d,0,2)))__O=[x,z]}0`);
  const run = i => J(`(()=>{const m=__M[${i}],a=[...m.pos];m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];m.vel=[0,0,0];m.wv=[0,0];m.yaw=m.look=0;m.anim=null;m.stag=m.slow=0;const at=[];for(let k=0;k<75;k++){monsterStep(m,{...IDLE,mx:0,mz:1,run:1,yaw:0},1/30);at.push(hypot(m.vel[0],m.vel[2]))}m.pos=a;m.vel=[0,0,0];return max(...at)})()`);
  const hit = i => J(`(()=>{const h=hunters()[1];h.state='ok';h.life=100;h.dz=0;h.ai=null;monHitH(__M[${i}],h,20,[0,0,1],.3,'ram',[...h.pos]);const d=100-h.life;h.life=100;return d})()`);
  /* how clever, seen in what it does: 45 m from somebody standing in a lit open place, how soon does it strike; it looks a set way each time (left over from the run before, it was luck whether it ever noticed them) */
  const hunt = i => J(`(()=>{let T=0;for(let n=0;n<14;n++){__seed(40+n);const m=__M[${i}],h=hunters()[1];for(const e of G.ents)if(e!==m&&e!==h){e.pos=[__O[0]+900,0,__O[1]+(e.id*3)];e.vel=[0,0,0]}
    Object.assign(h,{state:'ok',life:1e5,pos:[__O[0],terrainH(__O[0],__O[1]),__O[1]],vel:[0,0,0]});h.lft=null;m.pos=[__O[0]+26,0,__O[1]+36];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.wv=[0,0];m.look=m.yaw=n*PI/7;m.anim=null;m.cd=0;setState(m,'ok');m.ai=mkMonAI(0,m);m.ate=-99;const t0=G.t;let k=0;
    for(;k<1800&&!(m.ate>t0);k++){G.t+=1/30;m.life=m.maxLife;const I=aiThink(m,1/30)||m.ai.I;monsterStep(m,I,1/30);h.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];h.life=1e5;setState(h,'ok')}T+=k/30;m.ai=null;G.t=t0}return T/14})()`);
  const N = J(`__M.map(m=>({life:m.maxLife,h:hardOf(m),s:monSen(m),mx:m.mx}))`), R = [0, 1, 2].map(run), D = [0, 1, 2].map(hit); let H = []; try { H = [0, 1].map(hunt) } catch (x) { H = [String(x)] }
  const f = v => +v.toFixed(2); console.log('     weak / ridiculous / as the game:  life ' + N.map(n => n.life).join(' / ') + '   run ' + R.map(f).join(' / ') + ' m/s   a blow of 20 ' + D.map(f).join(' / ') + '   clever ' + N.map(n => n.h).join(' / ') + '   seconds until it strikes ' + H.map(v => typeof v == 'number' ? f(v) : v).join(' / '));
  ok(N[0].life / N[2].life < .6 && N[1].life / N[2].life > 3.5, 'life: the weak one has much less, the ridiculous one much more', N); ok(N[2].mx === undefined && N[2].h == 1, 'the third is as the game has it');
  ok(abs(R[0] / R[2] - .9) < .03 && abs(R[1] / R[2] - 1.15) < .03, 'speed: a tenth slower, and 15% faster', R); ok(abs(D[0] / D[2] - .7) < .01 && abs(D[1] / D[2] - 1.6) < .01, 'blows: .7 and 1.6 times', D);
  ok(N[0].h == 0 && N[1].h == 3 && H[1] < H[0] * .7, 'the clever one comes sooner', H); function abs(v) { return Math.abs(v) }
  const see = J(`(()=>{const l0=los,c0=covered;los=()=>true;covered=()=>false;const h=hunters()[1],r=__M.map(m=>{m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];m.look=0;m.pow=0;let d=0;for(let q=5;q<150;q+=.5){h.pos=[__O[0],terrainH(__O[0],__O[1]+q),__O[1]+q];h.vel=[0,0,4];h.lt={k:'torch',lit:0};if(senseSee(m,h)>0)d=q}return d});los=l0;covered=c0;return r})()`); console.log('     makes out somebody running at up to ' + see.join(' / ') + ' m'); ok(see[0] < see[2] && see[2] < see[1], 'eyes: less far, and further', see.map(f));
  /* wrong numbers */
  const W = J(`[mxClean({l:9}),mxClean({l:1.5,t:'3',d:-1}),mxClean('x'),mxClean(null),mxClean([3]),mxClean({l:2,p:7,b:1,zz:4}),mxClean({t:1e9,h:3})].map(x=>x||0)`); ok(JSON.stringify(W) == '[0,0,0,0,0,{"l":2,"b":1},{"h":3}]', 'a wrong number is thrown away', W);
  const Z = J(`(()=>{const s=JSON.parse(JSON.stringify(G.setup));for(const d of s.ents)if(d.mon)d.mx={l:99,t:-4,r:1e6,d:'x',h:NaN};startMatch(s);return monsters().map(m=>[m.maxLife,monMul(m,'run'),hardOf(m),monBlow(m)])})()`); ok(Z.every(r => r.join() == Z[0].join() && r[1] == 1 && r[2] == 1 && r[3] == 1), 'a night with broken numbers is a usual night', Z);
  /* one with life of its own, the rest by its difficulty; coming back; the power */
  const S = J(`(()=>{const s=JSON.parse(JSON.stringify(G.setup));s.monBack=false;s.wake=0;[{l:3,t:0,b:1},{b:0,p:0},{l:0}].forEach((x,i)=>s.ents.filter(d=>d.mon)[i].mx=x);startMatch(s);G.phase='play';const M=monsters();return {l:M.map(m=>m.maxLife),h:M.map(m=>hardOf(m)),p:M.map(m=>monSightOn(m)),b:M.map(m=>monReturnOn(m)),any:monReturnOn()}})()`);
  ok(S.l[0] < S.l[1] && S.l[0] == S.l[2] && S.h.join() == '3,1,0', 'ridiculous with little life: the life is its own, the rest ridiculous', S); ok(S.p.join() == 'true,false,true' && S.b.join() == 'true,false,false' && S.any, 'one has no power, one comes back', S);
  const E = J(`(()=>{const M=monsters();for(const m of M){m.life=0;setState(m,'dead')}G.winner=null;const a=modeEnd()&&G.winner;for(const m of M)m.deadAt=G.t-monReturnWait()-5;modeStep(.1);const L=monsters().map(m=>[alive(m),JSON.stringify(m.mx||0),m.maxLife]);G.winner=null;const m0=monsters().find(alive);if(m0){m0.life=0;setState(m0,'dead');m0.mx={...m0.mx,b:0}}modeEnd();return {a,L,w:G.winner}})()`);
  ok(!E.a && E.L.map(x => x[0]).join() == 'true,false,false' && E.L[0][1] == '{"l":3,"t":0,"b":1}' && E.L[0][2] == S.l[0], 'all dead: the night waits for the one that comes back, and it comes back as it was', E); ok(!!E.w, 'none left that comes back: the night is won', E.w);
  /* who is on a page from before */
  ok(JSON.stringify(J(`[mxFor({l:3},{px:0},false),mxFor({l:3},{px:1},false),mxFor({l:3},{},true),mxFor({l:3},null,false),mxFor(undefined,{px:0},false)||0]`)) == '[{"l":3,"r":1,"s":1},{"l":3},{"l":3},{"l":3},0]', 'played on a page from before: its speed and eyes stay usual, the rest is its own');
  await g.close();
}

if (part.includes('2')) {
  const {navBoot} = await import('./lib-nav.mjs'), port = 20000 + Math.floor(Math.random() * 20000);
  const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-me-'))}, stdio: ['ignore', 'pipe', 'pipe']});
  let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d); for (let i = 0; i < 100 && !slog.includes('server on'); i++) await sleep(100);
  let browser = null; const pages = [];
  async function player(name, o = {}) {
    const g = await navBoot({url: `http://127.0.0.1:${port}/`, browser, store: {name}, ...o}); browser = g.b; const p = g.p, E = s => p.evaluate(s => window.__E(s), s);
    const me = {name, p, errs: g.errs, E, J: s => E(`JSON.stringify(${s})`).then(JSON.parse), until: async (s, what) => { for (let i = 0; i < 120; i++) { if (await E(s).catch(() => 0)) return ok(true, what); await sleep(100) } ok(false, what, await E(`$('mcLob').textContent`).catch(String)) }}; pages.push(me); return me;
  }
  try {
    const A = await player('Ada', {w: 1280, h: 720}), B = await player('Bram', {w: 390, h: 844, touch: true});
    await A.until(`Net.kind=='online'`, 'the host is online'); await A.E(`hostGame(0);Object.assign(SET,{mode:'classic',sec:false,mon:2,mk:'b',who:'ai',cast:null,each:undefined,max:8,fill:true,wake:0});lobbyUI();0`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'a game with a code');
    /* the card in the setup: one press */
    const card = (g, box, i) => g.J(`(()=>{const c=$('${box}').querySelectorAll(${i}<0?'.mxall .mxc':'.mcard .mxc')[max(0,${i})];return {on:[...c.querySelectorAll('.mxs button')].filter(b=>b.getAttribute('aria-pressed')=='true').map(b=>b.textContent).join(),n:c.querySelector('.mxn').textContent,hid:c.hidden,ro:c.querySelector('.mxs').hidden}})()`);
    let c = await card(A, 'mcSet', -1); ok(c.on == 'Normal' && c.n == 'Each kind as it is meant to be.' && !c.hid && (await card(A, 'mcSet', 0)).hid, 'to begin with: one level for all, the usual one, and nothing on the cards', c); ok(await A.E(`castNight().setup.ents.filter(d=>d.mon).every(d=>d.mx===undefined)&&!JSON.stringify(presetOf().cast).includes('"x"')`), 'and then nothing is sent or saved about it');
    await A.p.click('#mcSet .mxall .mxs button[data-v="2"]'); ok(JSON.stringify(await A.J(`castNight().setup.ents.filter(d=>d.mon).map(d=>d.mx)`)) == '[{"l":2},{"l":2}]' && (await card(A, 'mcSet', -1)).on == 'Tough', 'one press sets them all');
    ok(await A.E(`(()=>{$('sMon').querySelector('[data-v="3"]').click();const a=mcNow().map(s=>s.x&&s.x.l).join();$('sMon').querySelector('[data-v="2"]').click();return a})()`) == '2,2,2', 'one more monster has the same level');
    ok(await A.E(`!/[0-9]/.test($('mcSet').textContent)`), 'no numbers anywhere', await A.E(`$('mcSet').textContent`)); if (out) await A.p.screenshot({path: `${out}/same-desk.png`});
    /* the switch */
    await A.p.click('#mcSet .mxt'); ok((await card(A, 'mcSet', -1)).hid && (await card(A, 'mcSet', 1)).on == 'Tough' && await A.E(`$('mcSet').querySelector('.mxt').getAttribute('aria-pressed')`) == 'false', 'the switch off: each has the row on its own card, and begins with the level they had');
    await A.p.click('#mcSet .mcard:nth-of-type(2) .mxs button[data-v="3"]'); await A.p.click('#mcSet .mcard:nth-of-type(3) .mxs button[data-v="0"]'); await A.E(`{const L=mcNow();L[1]={...L[1],k:'p'};mcSet(L)}0`);
    ok((await card(A, 'mcSet', 0)).on == 'Ridiculous' && (await card(A, 'mcSet', 1)).on == 'Weak', 'one press each: the Beast ridiculous, the Pale One weak');
    { const a = await A.E(`(mxFlip(),mcNow().map(s=>s.x&&s.x.l).join())`), b = await A.E(`(mxFlip(),mcNow().map(s=>s.x&&s.x.l).join())`); ok(a == '3,3' && b == '3,0', 'the switch there and back: one level for all, then what each had', [a, b]) }
    /* Details */
    await A.p.click('#mcSet .mcard:nth-of-type(3) .mxm'); await sleep(80); const rows = await A.J(`[...$('dlgB').querySelectorAll('.mxr')].map(r=>r.dataset.k+':'+r.querySelector('small').textContent)`); ok(rows.map(r => r[0]).join('') == 'tdrshp', 'Details has life, blows, speed, senses, how clever, its power; coming back only where it can', rows);
    await A.p.click('#dlgB .mxr[data-k="r"] button[data-v="3"]'); ok(await A.E(`DLG.on&&$('dlgB').querySelector('.mxr[data-k="r"] button[data-v="3"]').getAttribute('aria-pressed')=='true'&&$('dlgT').textContent`) == 'The second monster: The Pale One', 'a choice in it stays open and is marked');
    c = await card(A, 'mcSet', 1); ok(c.on == 'Weak' && c.n == 'Changed: very fast', 'the card says plainly what was changed', c); if (out) await A.p.screenshot({path: `${out}/details-desk.png`});
    await A.E(`$('dlgB').querySelector('.mxr button').focus();0`); await A.p.keyboard.press('ArrowRight'); await A.p.keyboard.press('ArrowRight'); await A.p.keyboard.press('Enter'); await sleep(40); const kb = await A.J(`mcNow()[1].x`); await A.p.keyboard.press('ArrowLeft'); await A.p.keyboard.press('ArrowLeft'); await A.p.keyboard.press('Enter'); await sleep(40); ok(kb.t === 2 && (await A.J(`mcNow()[1].x`)).t === undefined, 'keys move along a row and choose (a controller goes the same way)', kb);
    await A.p.keyboard.press('Escape'); await sleep(60); ok(!await A.E(`!!DLG.on`), 'Escape closes it');
    /* the lobby: everybody reads it, only the host changes it */
    await A.E(`LB.stage=1;createLobbyNow();0`); await B.until(`Net.kind=='online'`, 'Bram is online'); await B.E(`SET.role='e';joinCode(${JSON.stringify(await A.E('LB.code'))});0`); await A.until(`LB.players.length==2`, 'Bram is in'); await B.until(`!$('lwho').hidden`, 'and sees the lobby'); await B.E(`$('lwho').click();0`);
    await B.until(`mcNow().length==2`, 'both monsters'); const r = [await card(B, 'mcLob', 0), await card(B, 'mcLob', 1)]; ok(r[0].n == 'Ridiculous' && r[1].n == 'Weak, very fast' && r[0].ro, 'the guest reads the level of each and has no buttons', r); ok(await B.E(`(mxPut(0,'l',0),mxAsk(0),!DLG.on)`), 'and changes nothing');
    if (out) await B.p.screenshot({path: `${out}/guest-390.png`});
    ok(JSON.stringify(await A.J(`(()=>{const p=presetOf();return mcPlan(p).map(s=>s.x)})()`)) == '[{"l":3},{"l":0,"r":3}]', 'a saved setup keeps it'); ok(await A.E(`(()=>{const p=presetOf(),b=JSON.parse(JSON.stringify(SET));SET.cast=null;presetLoad({n:'x',s:p});const r=JSON.stringify(mcNow().map(s=>s.x));return r})()`) == '[{"l":3},{"l":0,"r":3}]', 'and brings it back');
    ok(await A.E(`(()=>{const L=mcNow();mcSet([{...L[0],w:'m'},L[1]]);mcAskWho(1);[...$('dlgB').querySelectorAll('.mcl button')].find(b=>/you/.test(b.textContent)).click();const r=JSON.stringify(mcNow().map(s=>[s.w,s.k,s.x]));return r})()`) == '[["a","b",{"l":3}],["m","p",{"l":0,"r":3}]]', 'who plays which changes places, the difficulty stays with the monster', await A.J(`mcNow()`));
    /* the monster of a player: nothing about the AI */
    ok(await A.E(`(mxAsk(1),!$('dlgB').querySelector('.mxr[data-k=h]')&&!!$('dlgB').querySelector('.mxr[data-k=t]'))`), 'played by a person: nothing about how clever it is'); await A.E(`dlgClose(1);SET.mode='night';lobbyUI();mxAsk(0);0`); ok(await A.E(`!!$('dlgB').querySelector('.mxr[data-k=b]')&&!!$('dlgB').querySelector('.mxr[data-k=h]')`), 'Survive the night: coming back can be set'); await A.E(`dlgClose(1);SET.mode='classic';mcSend();0`);
    /* a page from before plays the second one */
    ok(await A.J(`(()=>{const p=LB.players[1],L=mcNow(),was=JSON.stringify(SET.cast),q=p.px;mcPut([L[0],{...L[1],w:'p',p:p.pid||p.id}]);const f=()=>castNight().setup.ents.filter(d=>d.mon)[1].mx,a=f();p.px=0;const b=f();p.px=q;mcPut(L);return [q,a,b]})()`).then(v => JSON.stringify(v)) == '[1,{"l":0,"r":3},{"l":0,"r":1,"s":1}]', 'a player on a page from before: usual speed and eyes');
    ok(await A.J(`(()=>{const L=mcNow();LB.pub=1;const r=castNight().setup.ents.filter(d=>d.mon).map(d=>d.mx||0),c=lobCfg();LB.pub=0;return [r.every(x=>!x),!c.cast]})()`).then(v => v.join()) == 'true,true', 'the public game has none of it');
    /* it fits */
    for (const [w, h, tx] of [[360, 740, 0], [390, 844, 0], [360, 740, 2], [844, 390, 0], [1280, 720, 0], [1920, 1080, 0]]) for (const open of ['card', 'more']) {
      await A.p.setViewportSize({width: w, height: h}); await A.E(`document.documentElement.classList.toggle('tx2',${tx == 2});DLG.on&&dlgClose(1);lobPop('');$('lwho').click();0`); await sleep(120); if (open == 'more') await A.E(`mxAsk(0);0`); await sleep(120);
      const bad = await A.J(`(()=>{const o=[],R=${open == 'card' ? `$('lobMon')` : `$('dlg').firstElementChild`},q=R.getBoundingClientRect();if(q.left<0||q.right>innerWidth+1||q.top<0||q.bottom>innerHeight+1)o.push('box');for(const e of R.querySelectorAll('.mxs button,.mxm,.mxn,.mxr small')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.left<q.left||r.right>q.right+1||e.scrollWidth>e.clientWidth+1||e.tagName=='BUTTON'&&r.height<38)o.push([e.textContent,r.width|0,e.scrollWidth,r.height|0])}for(const e of R.querySelectorAll('#dlgR button')){const r=e.getBoundingClientRect();if(r.bottom>q.bottom||r.right>q.right)o.push(e.textContent+' out of sight')}return o})()`);
      ok(!bad.length, `${open} fits ${w}x${h}${tx ? ', large text' : ''}`, bad); if (out) await A.p.screenshot({path: `${out}/${open}-${w}x${h}${tx ? '-tx' : ''}.png`});
    }
    await A.E(`document.documentElement.classList.remove('tx2');DLG.on&&dlgClose(1);lobPop('');0`); await A.p.setViewportSize({width: 1280, height: 720});
    /* the night, on both pages */
    await A.E(`startNight();0`); await B.until(`G.phase!='menu'&&monsters().length==2`, 'the night begins'); const q = `monsters().map(m=>[mtypeOf(m),m.maxLife,hardOf(m),+monMul(m,'run').toFixed(3),monBlow(m)])`, a = await A.J(q), b = await B.J(q); ok(JSON.stringify(a) == JSON.stringify(b) && a[0][1] > 5 * a[1][1] && a[0][2] == 3 && a[1][2] == 0, 'the same numbers on both pages: ' + a.map(r => r.join(' ')).join(' | '), b);
    /* the host goes: the night, then the lobby, keep them */
    await A.E(`G.winner='dawn';nextNight();0`); await B.E(`nextNight();0`); await A.until(`G.phase=='menu'`, 'back in the lobby'); ok(JSON.stringify(await A.J(`mcNow().map(s=>s.x)`)) == '[{"l":3},{"l":0,"r":3}]', 'the next night starts from the same'); await A.until(`LB.players.length==2`, 'with both'); await sleep(300); await A.E(`lobbyLeave();0`); await B.until(`LB.host`, 'the host leaves, Bram hosts'); ok(JSON.stringify(await B.J(`mcNow().map(s=>s.x)`)) == '[{"l":3},{"l":0,"r":3}]', 'and every monster keeps its difficulty', await B.J(`mcNow()`));
    /* (what a review found) one rule on coming back once there is one monster; another monster joins the one level; the switch remembers only its own setup; a game taken over is kept as it is */
    { const r = await B.J(`(()=>{const keep=JSON.parse(JSON.stringify(SET)),o=[],two=(a,b)=>[{w:'r',k:'b',x:a},{w:'r',k:'p',x:b}],mx=()=>castNight().setup.ents.filter(d=>d.mon).map(d=>(d.mx||{}).b??null);
      SET.mode='night';SET.mon=2;SET.each=true;SET.monBack=false;mcPut(two({b:1},undefined));SET.mon=1;const lk=LB.locked;LB.locked=false;lobbyUI();o.push(SET.monBack===true&&mx().every(b=>b==null));$('tMonBack').onclick();o.push(SET.monBack===false&&mx().every(b=>b==null));LB.locked=lk;
      SET.mon=1;delete SET.each;SET.opt={...SET.opt,tough:3,hard:3};mcPut([{w:'r',k:'b'}]);lobbyUI();SET.mon=2;lobbyUI();o.push(!mxEach(SET)&&mcNow().every(s=>s.x&&s.x.l==3));
      SET.each=true;SET.monBack=false;mcPut(two({b:1},undefined));const b0=mcNow().map(s=>mxNow(s,'b')).join();mxFlip();mxFlip();o.push(b0=='1,0'&&mcNow().map(s=>mxNow(s,'b')).join()==b0);
      mcPut(two({l:3},{l:0}));mxFlip();presetLoad({n:'q',s:{mode:'classic',mon:2,each:false,cast:{L:two(undefined,undefined)}}});mxFlip();o.push(mcNow().every(s=>!s.x||s.x.l==null));
      SET.each=false;mcTake({cast:{L:[{w:'r',k:'b',x:{l:3}},{w:'r',k:'p',x:{l:0}}]}},x=>x);o.push(SET.each===true);
      for(const k in SET)delete SET[k];Object.assign(SET,keep);lobbyUI();return o})()`); ok(r.length == 6 && r.every(v => v === true), 'coming back, a second monster, the switch, a saved setup and a game taken over keep to what was chosen', r); }
    /* put all back */
    await B.E(`mxAsk(1);[...$('dlgR').children].find(b=>b.textContent=='Undo changes').click();0`); ok(await B.E(`!!DLG.on&&JSON.stringify(mcNow()[1].x)=='{"l":0}'&&[...$('dlgB').querySelectorAll('.mxr')].every(r=>r.querySelector('[data-v="'+(r.dataset.k=='p'?1:0)+'"]').getAttribute('aria-pressed')=='true')`), 'Undo changes leaves the level, and stays open'); await B.E(`dlgClose(1);0`);
  } catch (x) { ok(false, 'the test ran to its end', String(x && x.stack || x).slice(0, 600)) }
  const errs = pages.flatMap(g => g.errs.map(e => g.name + ' ' + e)).filter(e => !/WebSocket|ERR_|favicon/.test(e)); ok(!errs.length, 'no page errors', errs.slice(0, 5)); if (browser) await browser.close(); srv.kill();
}
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
