// The whole way through the game with nothing but a mouse, and with nothing but a finger (owner msg 210: the controls of
// everything): the first start, the character, a game of your own, the night, its menu, a control changed in the
// settings, dying, watching the others, the results, and another night. Every press is a real one at a place on the
// screen, and only counts if the control is what lies there: covered, cut off or out of reach fails.
// The same way with only keys and only a controller: test-any-input, part "ways". No pictures are made (lib-nav).
// Usage: node scripts/test-mouse-touch.mjs [mouse,side,up]
import {navBoot} from './lib-nav.mjs';
const WHO = (process.argv[2] || 'mouse,side,up').split(',');
let fails = 0; const T0 = Date.now();
const ok = (c, m) => { if (!c) fails++; console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(4) + 's ' + (c ? 'ok   ' : 'FAIL ') + m); return c };

async function way(kind) {
  const touch = kind != 'mouse', [w, h] = {mouse: [1280, 720], side: [844, 390], up: [390, 844]}[kind];
  const g = await navBoot({w, h, touch, warned: false}), {E, p} = g, wait = ms => p.waitForTimeout(ms), vis = id => E(`!$('${id}').hidden`);
  const cdp = await g.cx.newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts});
  await E(`window.__sent=[];Net.send=(t,m)=>{__sent.push([t,m])};0`);
  const N = (n, dt = .033) => E(`for(let i=0;i<${n};i++){T0+=${dt};padPoll(${dt});logic(${dt})}0`);
  /* where a control is, once what it sits in has been rolled to it the way a wheel or a finger can */
  const spot = q => p.evaluate(q => {
    const e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length && getComputedStyle(e).visibility != 'hidden'); if (!e) return {no: 'it is not there'}; if (e.disabled) return {no: 'it is off'};
    const seen = () => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = x > 0 && y > 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y); return {x, y, t, on: t && (t === e || e.contains(t))} };
    let s = seen();
    if (!s.on) {
      for (let b = e.parentElement; b; b = b.parentElement) {
        const o = getComputedStyle(b); if (!/auto|scroll/.test(o.overflowY + o.overflowX)) continue;
        const r = e.getBoundingClientRect(), c = b.getBoundingClientRect(); b.scrollTop += r.top + r.height / 2 - c.top - b.clientHeight / 2; b.scrollLeft += r.left + r.width / 2 - c.left - b.clientWidth / 2;
      }
      s = seen();
    }
    return s.on ? {x: s.x, y: s.y} : {no: s.t ? 'covered by ' + (s.t.id || s.t.className || s.t.tagName) : 'off the screen'};
  }, q);
  const find = async (q, what) => { const s = await spot(q); return ok(!s.no, `${kind}: ${what}${s.no ? ' - ' + s.no : ''}`) ? s : null };
  const press = async (q, what, then = 110) => { const s = await find(q, what); if (!s) return false; if (touch) await p.touchscreen.tap(s.x, s.y); else await p.mouse.click(s.x, s.y); await wait(then); return true };
  const is = async (js, what) => ok(await E(`!!(${js})`), `${kind}: ${what}`);
  const went = async (from, what) => is(`Math.hypot(G.me.pos[0]-(${from[0]}),G.me.pos[2]-(${from[2]}))>.3`, what), pos = async () => JSON.parse(await E('JSON.stringify([...G.me.pos])'));

  /* the first start */
  await is(`!$('warn').hidden`, 'the page opens with the first question'); await press('#wY', 'on with it'); await is(`!$('menu').hidden`, 'into the menu'); await E(`AGE.v='a';0`);
  /* the character: another tab, and back */
  await press('#bCust', 'Customize', 250); await is(`MENU.mode=='cust'`, 'the character screen'); const t0 = await E('CUST.tab'); await press('#cust [role=tab][aria-selected=false]', 'another tab'); ok(await E('CUST.tab') != t0, kind + ': it opens');
  await press('#bCDone', 'Done', 250); await is(`MENU.mode=='home'`, 'back to the menu');
  /* a game of your own */
  await E(`Net.kind='online';0`); await press('#bPlay', 'Play'); await press('#cCreate', 'Create a game', 250);
  await is(`!!DLG.on&&$('dlgT').textContent=='Create a game'&&/public/i.test($('dlgP').textContent)&&$('dlgB').querySelectorAll('.vispick button[data-v]').length==2&&$('dlgB').querySelectorAll('.vispick svg.ti').length==2&&[...$('dlgB').querySelectorAll('.vispick button[data-v]')].every(b=>b.getAttribute('aria-pressed')=='false')&&$('dlgR').querySelector('.big').textContent=='Create game'&&$('dlgR').querySelector('.big').disabled`, 'asked first, a picture for each: public game or code only; Create game waits for a pick');
  await press('#dlgR button:nth-child(1)', 'cancel on that'); await is(`!DLG.on&&$('lobby').hidden`, 'cancel: no game is made');
  await press('#cCreate', 'Create a game again', 250);
  await is(`$('dlgR').querySelector('.big').disabled`, 'nothing picked: Create game is still off');
  await press('#dlgB .vispick [data-v="0"]', 'Code only', 150);
  await is(`!$('dlgR').querySelector('.big').disabled&&$('dlgB').querySelector('.vispick [data-v="0"]').getAttribute('aria-pressed')=='true'`, 'picked: Create game turns on');
  await press('#dlgR .big', 'Create game', 250);
  await is(`!$('lobby').hidden&&!SET.open&&!$('sVis')&&!$('visRow')&&!/anyone|only with the code/i.test($('psec').textContent)`, 'setting it up: code only, and the settings do not show or change who can join');
  await press('#sMode [data-v=night]', 'a mode'); await is(`SET.mode=='night'`, 'it is chosen');
  await press('#bAdv', 'Advanced options'); await is(`!$('adv').hidden`, 'they open'); await press('#adv .back', 'back from them'); await is(`$('adv').hidden&&!$('lobby').hidden`, 'to the game');
  await E(`LB.code='TEST';lobbyUI();0`);   // (the room the server would have given)
  console.log('     the big button says: ' + await E(`$('bGo').textContent.trim()`)); await find('#bGo', 'the big button is in reach');
  await press('#bLeave', 'and leave again', 200); if (await E('!!DLG.on')) await press('#dlgR .big', 'yes', 200);
  /* a night alone, which needs no server */
  if (await E(`$('play').hidden`)) await press('#bPlay', 'Play again from the menu');
  await press('#bSolo', 'Play alone', 200); await E(`SET.role='h';SET.soloWho='ai';0`);
  await press('#bGo', 'Start the night', 200); await N(3); await is(`G.phase=='cut'`, 'the night starts'); await E(`G.ct=CUTL;0`); await N(3);
  if (await vis('how')) await press('#how .big', 'how to play, and on'); await is(`$('how').hidden&&G.phase=='play'&&!paused`, 'into the woods'); await N(2);
  /* playing */
  if (touch) {
    const a = {x: w * .2, y: h * .7, id: 1}, a2 = {...a, y: a.y - 50}, b = {x: w * .55, y: h * .35, id: 2}, P0 = await pos(), y0 = await E('IN.yaw');
    await T('touchStart', [a]); await T('touchMove', [a2]); await N(20); await went(P0, 'the left thumb walks');
    await T('touchStart', [a2, b]); await T('touchMove', [a2, {...b, x: b.x + 60}]); await wait(200)/* (a page hears of a moving finger with its next frame) */; ok(Math.abs(await E('IN.yaw') - y0) > .1, kind + ': the right one looks, at the same time');
    await T('touchEnd', []); await is(`!IN.mx&&!IN.my`, 'let go: nothing is held');
    const r = await find('#touch .tb[data-k=run]', 'the run button'); if (r) { await T('touchStart', [{x: r.x, y: r.y}]); await is(`IN.d.run||IN.trun`, 'it runs'); await T('touchEnd', []); await E(`IN.trun=false;0`) }
    await press('#touch .tb[data-k=crouch]', 'crouch'); await N(3); await is(`stanceNow()>0`, 'you crouch'); await press('#pz', 'the menu button');
  } else {
    const y0 = await E('IN.yaw'); await p.mouse.move(600, 260); await p.mouse.down(); await p.mouse.move(700, 260, {steps: 4}); ok(Math.abs(await E('IN.yaw') - y0) > .05, 'mouse: it looks round'); await p.mouse.up();
    await p.mouse.down({button: 'right'}); await is(`IN.rmb==1`, 'the right button aims'); await p.mouse.up({button: 'right'}); await is(`IN.rmb==0`, 'and lets go');
    await E(`togglePause(true);0`);   // a mouse has no button for the menu until you give it one (below); Esc and P open it
  }
  await is(`!$('pause').hidden&&paused`, 'the menu in the night');
  /* a control changed */
  await press('#bSet', 'Settings'); await is(`!$('set').hidden`, 'they open'); await press('#tabs button:nth-child(5)', 'Controls');
  if (touch) {
    await press('.stabs button:nth-child(1)', 'Touch'); await E(`{const f=[...$('pane').querySelectorAll('button')].find(b=>/Move and resize/.test(b.textContent));if(f)f.id='__mv'}0`);
    await press('#__mv', 'Move and resize'); await is(`!$('edit').hidden`, 'the editor');
    const r = await find('#edit .tb', 'a button to drag');
    if (r) { const s0 = await E('JSON.stringify(S)'); await T('touchStart', [{x: r.x, y: r.y}]); for (let i = 1; i < 6; i++) await T('touchMove', [{x: r.x - i * 8, y: r.y - i * 8}]); await T('touchEnd', []); await wait(400)/* (a tap within a tenth of a second of a swipe counts as part of the swipe in Chrome; nobody's thumb is that quick) */; ok(await E('JSON.stringify(S)') != s0, kind + ': it moves with the finger') }
    await press('#eD', 'Done'); await is(`$('edit').hidden&&!$('set').hidden`, 'back in the settings');
  } else {
    await press('.stabs button:nth-child(2)', 'Keyboard and mouse'); await press('.key[data-a=fwd][data-s="1"]', 'a second one for walking forward'); await p.mouse.click(640, 300, {button: 'middle'}); await wait(80); await is(`bindsOf('kb','fwd')[1]=='M1'`, 'the wheel button walks now');
    await press('.key[data-a=pause][data-s="1"]', 'and one for the menu');
    /* (the side button: Playwright has no name for it) */
    for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', {type, x: 640, y: 300, button: 'back', buttons: type == 'mousePressed' ? 8 : 0, clickCount: 1}); await wait(80);
    await press('.bcon button', 'the side button is Back now, so move it to the menu', 150);
    await is(`bindsOf('kb','pause')[1]=='M3'`, 'the side button opens it (' + await E(`JSON.stringify([bindsOf('kb','pause'),BCAP,BCON,DEV])`) + ')');
  }
  await press('#bDone', 'Done'); await is(`$('set').hidden&&!$('pause').hidden`, 'back to the menu of the night'); await press('#bRes', 'Go on'); await is(`!paused&&$('pause').hidden`, 'and on');
  if (!touch) {
    const a = await pos(); await p.mouse.move(600, 260); await p.mouse.down({button: 'middle'}); await N(25); await p.mouse.up({button: 'middle'}); await went(a, 'and it does walk'); await is(`!IN.d.fwd`, 'let go: you stand');
    for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', {type, x: 600, y: 260, button: 'back', buttons: type == 'mousePressed' ? 8 : 0, clickCount: 1}); await wait(80); await is(`paused&&!$('pause').hidden`, 'the side button opens the menu'); await press('#bRes', 'Go on');
  }
  /* dead: the others */
  await E(`(()=>{const h=G.me;h.state='dead';h.hp=0;h.deadT=3;h.how='bled'})();0`); await N(4); await E(`hud(.03);specHud();/* (part of drawing, and nothing is drawn here) */0`); await wait(60); const w0 = await E('CAMV.who');
  if (touch) await press('#spN', 'the arrow to the next person'); else await p.mouse.click(700, 300);
  await N(3); ok(await E('CAMV.who') != w0, kind + ': dead, and on to the next person');
  /* the results, and again */
  await E(`resScene(result('people'),false);0`); await wait(200); await is(`!$('end').hidden`, 'the results'); await press('#bAgain', 'Play again', 400);
  await is(`$('end').hidden`, 'the results are gone'); await is(`!$('lobby').hidden||G.phase=='cut'||G.phase=='play'||!$('load').hidden`, 'and on to another night (' + await E('G.phase') + ')');
  ok(!g.errs.length, kind + ': no page errors' + (g.errs.length ? ': ' + [...new Set(g.errs)].slice(0, 5).join(' | ') : '')); await g.close();
}
for (const k of WHO) await way(k).catch(e => ok(false, k + ': ' + e.message.split('\n').slice(0, 3).join(' ')));
console.log(fails ? fails + ' failed' : 'mouse-touch ok'); process.exit(fails ? 1 : 0);
