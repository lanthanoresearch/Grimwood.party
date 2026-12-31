// Settings, Controls, Control type: Automatic, Touch, Keyboard and mouse, Controller (owner messages 338, 339; 80d-control-type).
//   auto   it changes at the first real press and never for a trembling mouse, a stick off its middle, a made-up mouse
//          event after a tap, Alt, or a stuck stick
//   menus  whatever is chosen, a finger, a mouse, keys and a controller each open Settings, Controls and set it back
//   night  a fixed choice plays and is what is shown; another one in use is offered Automatic, by itself nothing changes;
//          Esc and the controller's Menu open the night's menu; a controller that goes away opens it too
//   feel   categories open as you come onto them, a held move goes faster, Back returns to where you were, the right stick
//          scrolls, the ring is there for keys and controllers only and never cut off, and a night is played by keys alone
// No pictures (lib-nav). Usage: node scripts/test-control-type.mjs [auto,menus,night,feel] [outDir for the pictures of the line and the ring]
import {navBoot} from './lib-nav.mjs';
import {FRIENDS, HOSTED} from './lib-screens.mjs';
const PARTS = (process.argv[2] || 'auto,menus,night,feel').split(',');
let fails = 0; const T0 = Date.now();
const ok = (c, m) => { if (!c) fails++; console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(4) + 's ' + (c ? 'ok   ' : 'FAIL ') + m); return c };
const NIGHT = `SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);0`;
const wait = (g, ms) => g.p.waitForTimeout(ms);
const spot = (g, q) => g.p.evaluate(q => { const e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length); if (!e) return null; e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }, q);

if (PARTS.includes('auto')) {
  const g = await navBoot({w: 1000, h: 640, touch: false}), {E, p} = g, dev = () => E('DEV'), axes = a => E(`__padOn=true;__pad.axes=[${a}];for(let i=0;i<4;i++)padPoll(.016);0`);
  const move = L => E(`for(const[x,y]of ${JSON.stringify(L)})dispatchEvent(new MouseEvent('mousemove',{movementX:x,movementY:y,bubbles:true}));0`);
  ok(await dev() == 'kb', 'a computer starts with the keyboard and mouse');
  await g.pad('Down'); ok(await dev() == 'pad', 'a button: the controller, at once');
  await move(Array.from({length: 60}, (_, i) => [i % 2 ? 2 : -2, i % 4 > 1 ? 1 : -1])); ok(await dev() == 'pad', 'a mouse that trembles changes nothing');
  await move([[300, 40]]); ok(await dev() == 'pad', 'nor does one single jump of it');
  await wait(g, 520); await move([[9, 1], [12, 2], [10, 0]]); ok(await dev() == 'kb', 'a mouse that moves: keyboard and mouse');
  await axes([.12, -.09, .1, .06]); ok(await dev() == 'kb', 'a stick that rests a little off its middle changes nothing');
  await axes([0, .9, 0, 0]); ok(await dev() == 'pad', 'a stick pushed: the controller');
  await wait(g, 520); await move([[9, 1], [12, 2], [10, 0]]); await axes([0, .9, 0, 0]); ok(await dev() == 'kb', 'a stick that is stuck out does not take it back from the mouse');
  await axes([0, 0, 0, 0]); await axes([0, .9, 0, 0]); ok(await dev() == 'pad', 'let go and pushed again it does'); await wait(g, 520); await E(`for(const v of [.8,.9,.7]){__pad.axes=[0,v,0,0];padPoll(.016)}for(const[x,y]of [[9,1],[12,2],[10,0]])dispatchEvent(new MouseEvent('mousemove',{movementX:x,movementY:y,bubbles:true}));0`); ok(await dev() == 'pad', 'a knock to the mouse while a thumb is moving the stick does not take it');
  await E(`__pad.axes=[0,.8,0,0];padPoll(.016);for(let i=0;i<20;i++)dispatchEvent(new MouseEvent('mousemove',{movementX:12,movementY:2,bubbles:true}));0`); ok(await dev() == 'kb', 'a mouse that is really taken up does'); await axes([0, 0, 0, 0]); await axes([0, .9, 0, 0]); await axes([0, 0, 0, 0]);
  await p.keyboard.press('Alt'); ok(await dev() == 'pad', 'Alt is not a key of the game'); await p.keyboard.press('ArrowDown'); ok(await dev() == 'kb', 'an arrow key is');
  await E(`dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));0`); ok(await E('DEV+TOUCH') == 'touchtrue', 'a finger on a laptop: touch');
  await move([[9, 1], [12, 2], [10, 0]]); ok(await dev() == 'touch', 'the mouse events made up after a tap change nothing');
  ok(!g.errs.length, 'auto: no page errors ' + g.errs.slice(0, 3)); await g.close();
}

if (PARTS.includes('menus')) for (const phone of [false, true]) {
  const g = await navBoot(phone ? {w: 390, h: 844, touch: true} : {w: 1280, h: 720}), {E, p} = g, on = phone ? 'phone' : 'computer';
  await E(`openSet('controls');0`); await wait(g, 60);
  ok(await E(`$('pane').firstElementChild.id=='ctRow'&&[...$('ctRow').querySelectorAll('button[data-v]')].map(b=>b.textContent).join()=='Automatic,Touch,Keyboard and mouse,Controller'`), on + ': the first row of Controls is Control type, with the four words');
  ok(await E(`$('ctNow').textContent`) == 'Now: ' + (phone ? 'Touch' : 'Keyboard and mouse') + '. It follows whatever you use.', on + ': it says what it is now (' + await E(`$('ctNow').textContent`) + ')');
  await g.pad('Right'); ok(/^Now: Controller/.test(await E(`$('ctNow').textContent`)), on + ': and changes with you'); await E(`closeSet();0`);
  for (const by of phone ? ['tap', 'pad'] : ['mouse', 'keys', 'pad']) for (const c of ['touch', 'kb', 'pad']) {
    await E(`closeSet();show('menu');ctypeSet('${c}');document.activeElement.blur();NV.hist=[];NV.last=null;0`);
    const press = async q => {
      if (by == 'tap' || by == 'mouse') { const s = await spot(g, q); if (!s) return; await (by == 'tap' ? p.touchscreen.tap(...s) : p.mouse.click(...s)); await wait(g, 90); return }
      for (let i = 0; i < 60; i++) { const d = await E(`(()=>{const T=navKeep(),L=T.list,s=document.activeElement,want=[...document.querySelectorAll(${JSON.stringify(q)})].find(e=>L.includes(e));if(!want)return '?';if(s===want)return '';const was=new Map([[s,'']]),Q=[s],D={Down:[0,1],Up:[0,-1],Right:[1,0],Left:[-1,0]};while(Q.length){const e=Q.shift();for(const d in D){const[x,y]=D[d];if(x&&e.closest('.step')?.querySelector('.sa')?.getClientRects().length)continue;let t=navFind(e,L,x,y);if(!t)continue;t=navInto(t,e,y);if(was.has(t))continue;was.set(t,was.get(e)||d);if(t===want)return was.get(t);Q.push(t)}}return '!'})()`); if (!d) break; if (/[!?]/.test(d) && i > 3) return; if (by == 'pad') await g.pad(/[!?]/.test(d) ? 'Down' : d); else await p.keyboard.press('Arrow' + (/[!?]/.test(d) ? 'Down' : d)); await wait(g, 25) }
      if (by == 'pad') await g.pad('A'); else await p.keyboard.press('Enter'); await wait(g, 60);
    };
    await press('#gear'); await press('#tabs button:nth-child(5)'); 
    if (await E(`$('ctRow')?.querySelector('.sa').getClientRects().length`)) for (let i = 0; i < 4 && await E(`ctype()!='auto'`); i++) {
      if (by == 'tap') await press('#ctRow .sa'); else { await press('#ctRow [aria-pressed=true]') }
    } else await press('#ctRow [data-v=auto]');
    ok(await E(`S.input=='auto'`), `${on}, set to ${c}: with ${by} alone it is Automatic again` + (await E(`S.input`) == 'auto' ? '' : ' (' + await g.at() + ')'));
  }
  ok(!g.errs.length, on + ': no page errors ' + g.errs.slice(0, 3)); await g.close();
}

if (PARTS.includes('night')) for (const phone of [false, true]) {
  const g = await navBoot(phone ? {w: 844, h: 390, touch: true} : {w: 1280, h: 720}), {E, p} = g, on = phone ? 'phone' : 'computer', is = async (js, m) => ok(await E(`!!(${js})`), on + ': ' + m);
  const N = (n = 2) => E(`for(let i=0;i<${n};i++){T0+=.033;padPoll(.033);logic(.033)}0`), set = async c => { await E(`toggle=0;ctypeSet('${c}');CT.off=0;0`.replace('toggle=0;', '')); await N() }, up = `CT.box&&!CT.box.hidden`;
  await E(NIGHT); await N();
  if (phone) {
    await is(`TOUCH&&!$('touch').hidden&&!$('pz').hidden`, 'touch: its buttons are there');
    await set('pad'); await is(`DEV=='pad'&&$('touch').hidden&&$('pz').hidden`, 'Controller: no touch buttons');
    await p.touchscreen.tap(500, 120); await N(); await is(`DEV=='pad'&&!(${up})`, 'one tap changes nothing and asks nothing');
    await p.touchscreen.tap(500, 130); await N(); await is(`DEV=='pad'&&${up}&&/^Using touch/.test(CT.box.textContent)`, 'a second (no controller is here): the line offers Automatic');
    const s = await spot(g, '#ctOffer'); await p.touchscreen.tap(...s); await wait(g, 120); await N(); await is(`S.input=='auto'&&TOUCH&&!$('touch').hidden&&!$('pz').hidden&&$('touch').querySelectorAll('.tb').length>3&&!(${up})`, 'a tap on it: Automatic, and the touch buttons are back');
  } else {
    await set('kb'); await is(`DEV=='kb'`, 'Keyboard and mouse');
    const y = await E('IN.yaw'); await E(`__padOn=true;__pad.axes=[0,0,.9,0];0`); await N(8); await E(`__pad.axes=[0,0,0,0];0`); await N(); ok(Math.abs(await E('IN.yaw') - y) < 1e-6 && await E(`DEV=='kb'`), on + ': the controller does not play then');
    await g.pad('A'); await g.pad('X'); await is(`!(${up})||CT.n>=3`, 'not at once'); await g.pad('X'); await is(`${up}&&/^Using a controller/.test(CT.box.textContent)&&DEV=='kb'`, 'after a few presses the line is there');
    await p.keyboard.press('KeyW'); await is(`!(${up})`, 'a key, the chosen one: the line goes'); for (let i = 0; i < 3; i++) await g.pad('X'); await is(up, 'and comes again'); await g.pad('A'); await is(`S.input=='auto'&&DEV=='pad'`, 'A takes it');
    await set('kb'); await g.pad('Menu'); await is(`paused&&!$('pause').hidden`, 'its Menu button opens the menu of the night whatever is chosen'); await is(`NV.mode=='pad'`, 'and it moves there'); await g.pad('B'); await N(); await is(`!paused&&DEV=='kb'`, 'back in the night the chosen one plays');
    await set('pad'); await is(`DEV=='pad'`, 'Controller'); const y2 = await E('IN.yaw'); await p.keyboard.down('ArrowLeft'); await N(6); await p.keyboard.up('ArrowLeft'); ok(Math.abs(await E('IN.yaw') - y2) < 1e-6, on + ': keys do not play then');
    for (const k of ['KeyW', 'KeyA', 'KeyW']) await p.keyboard.press(k); await is(`${up}&&/^Using the keyboard/.test(CT.box.textContent)`, 'keys are offered Automatic'); await p.keyboard.press('Enter'); await is(`S.input=='auto'&&DEV=='kb'`, 'Enter takes it');
    await set('touch'); await is(`TOUCH&&!$('touch').hidden`, 'Touch on a computer: the touch buttons'); await p.keyboard.press('Escape'); await is(`paused`, 'Esc opens the menu'); await p.keyboard.press('Escape'); await N(); await is(`!paused&&TOUCH`, 'and closes it');
    for (let i = 0; i < 3; i++) await p.mouse.click(640, 200 + i); await is(`${up}&&/^Using a mouse/.test(CT.box.textContent)`, 'the mouse is offered it'); const s = await spot(g, '#ctOffer'); await p.mouse.click(...s); await wait(g, 60); await is(`S.input=='auto'&&DEV=='kb'`, 'a click takes it');
    /* it goes away */
    await g.pad('X'); await is(`DEV=='pad'`, 'the controller again'); await E(`__padOn=false;dispatchEvent(new Event('gamepaddisconnected'));0`); await is(`paused&&!$('pause').hidden&&DEV=='kb'`, 'it goes away: the menu of the night, and the keyboard'); await p.keyboard.press('Escape'); await is(`!paused`, 'on with keys');
  }
  ok(!g.errs.length, on + ', night: no page errors ' + g.errs.slice(0, 3)); await g.close();
}
if (PARTS.includes('feel')) {
  const g = await navBoot({w: 1280, h: 720}), {E, p} = g, key = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k) }, is = async (js, m) => { const v = await E(`JSON.stringify(${js})`); ok(v && v != 'false' && v != 'null' && v != '0', m + (v == 'true' ? '' : ' (' + v + ')')) };
  const out = process.argv[3], tab = `$('tabs').querySelector('[aria-selected=true]')`, ring = `$('navR')&&!$('navR').hidden&&getComputedStyle($('navR')).opacity>0&&$('navR').getClientRects().length>0`;
  const inside = `(()=>{const r=$('navR').getBoundingClientRect(),a=document.activeElement.getBoundingClientRect();return r.left<=a.left+1&&r.top<=a.top+1&&r.right>=a.right-1&&r.bottom>=a.bottom-1&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})()`;
  /* to the gear, in, through the categories, into a page and back out to the gear */
  await E(`show('menu');navMode('kb');NV.fresh=0;navFocus($('gear'),true);0`); await key('Enter'); await wait(g, 80);
  await is(`document.activeElement===${tab}`, 'Settings opens on the category that is open'); await is(ring, 'the ring is there for keys');
  const t0 = await E(`${tab}.textContent`); await key('ArrowDown'); await wait(g, 30); await is(`${tab}===document.activeElement&&${tab}.textContent!=${JSON.stringify(t0)}`, 'down: the next category is open at once');
  await key('ArrowRight'); await is(`$('pane').contains(document.activeElement)&&document.activeElement===navList($('pane'))[0]||document.activeElement.closest('.sr,.seg,.qn')===navList($('pane'))[0].closest('.sr,.seg,.qn')`, 'right: the top of its page');
  await key('ArrowDown', 6); await is(ring + '&&' + inside, 'the ring lies whole round what it is on'); if (out) await g.shot('feel-ring', out);
  const was = await E(`${tab}.textContent`); await key('ArrowLeft', 6); await is(`document.activeElement===${tab}&&${tab}.textContent==${JSON.stringify(was)}`, 'left: back on the same category');
  await key('KeyE'); await is(`${tab}.textContent!=${JSON.stringify(was)}`, 'E: the next category'); await key('KeyQ'); await is(`${tab}.textContent==${JSON.stringify(was)}`, 'Q: the one before');
  await key('KeyS'); await is(`document.activeElement===${tab}&&${tab}.textContent!=${JSON.stringify(was)}`, 'S moves like the arrow'); await key('KeyW');
  await key('Escape'); await wait(g, 60); await is(`document.activeElement===$('gear')`, 'Back: on the gear again');
  /* held: slowly, then faster. On the longest list there is */
  await E(`ctlTab='kb';openSet('controls');0`); await wait(g, 60); await key('ArrowRight');
  const seen = `window.__n=[];document.addEventListener('focusin',()=>__n.push(performance.now()));`; await E(seen + '0');
  await E(`__padOn=true;__pad.buttons[13].pressed=true;__pad.buttons[13].value=1;window.__c=0;for(let i=0;i<30;i++)padPoll(.033);window.__a=__n.length;for(let i=0;i<30;i++)padPoll(.033);window.__b=__n.length-__a;__pad.buttons[13].pressed=false;__pad.buttons[13].value=0;padPoll(.016);0`);
  await is('[__a,__b]', 'held on a controller: moves in the first second, and in the second'); await is('__a>=4&&__b>__a', 'it goes faster');
  /* a thumb that shakes at the edge of the stick, or leans, makes one step */
  await E(`openSet('game');navMode('pad');NV.fresh=0;0`); await wait(g, 60); await E(`navFocus($('tabs').firstElementChild,true);__n.length=0;for(const v of [.6,.5,.58,.52,.6,.45,.57])for(let i=0;i<2;i++){__pad.axes=[v*.7,v,0,0];padPoll(.016)}__pad.axes=[0,0,0,0];padPoll(.016);0`); await is(`document.activeElement===$('tabs').children[1]`, 'a stick that shakes at its edge: one step'); await E(`ctlTab='kb';openSet('controls');0`); await wait(g, 40);
  await E(`$('pane').scrollTop=0;__pad.axes=[0,0,0,.9];for(let i=0;i<30;i++)padPoll(.033);__pad.axes=[0,0,0,0];padPoll(.016);0`); await wait(g, 40); await is(`round($('pane').scrollTop||[...document.querySelectorAll('#set *')].reduce((a,e)=>max(a,e.scrollTop),0))`, 'the right stick scrolls the page');
  await p.mouse.move(300, 300); for (let i = 1; i < 8; i++) await p.mouse.move(300 + i * 12, 300 + i * 6); await wait(g, 40); await is(`!(${ring})`, 'a mouse that moves: no ring');
  await E(`closeSet();0`);
  /* walking along tabs: the page behind does not take the focus, even a moment later; and a page in columns keeps to the column */
  await E(`${FRIENDS};frOpen();navMode('kb');NV.fresh=0;0`); await wait(g, 80); await E(`navFocus($('frTabs').firstElementChild,true);0`);
  await key('ArrowRight'); await wait(g, 120); await is(`document.activeElement===$('frTabs').children[1]`, 'on to Find players: still on the tab, not in its search box'); await key('ArrowRight'); await wait(g, 120); await is(`document.activeElement===$('frTabs').children[2]`, 'and on to Your profile');
  await key('ArrowRight'); await is(`document.activeElement===$('frTabs').children[2]`, 'right from the last tab stays'); await key('ArrowDown'); await is(`$('frV3').contains(document.activeElement)`, 'down: into its page');
  await key('ArrowDown', 9); await key('ArrowUp', 3); await is(`$('frV3').contains(document.activeElement)`, 'up from its foot: through the page again, what is out of sight too, not at once to the tabs'); await E(`frClose();0`);
  await E(`openCust('hands');navMode('kb');NV.fresh=0;0`); await wait(g, 250); await E(`navFocus($('ctabs').querySelector('[aria-selected=true]'),true);0`); await key('ArrowRight'); await is(`$('cbody').contains(document.activeElement)`, 'Customize, a category far down with a short page: right goes into it'); await E(`closeCustNow();0`);
  await E(`${HOSTED};openAdv();navMode('kb');NV.fresh=0;0`); await wait(g, 90); const x0 = await E(`document.activeElement.getBoundingClientRect().left`); await key('ArrowDown', 4); await is(`abs(document.activeElement.getBoundingClientRect().left-${x0})<250`, 'Advanced options: down stays in its column'); await E(`closeAdv();show('menu');0`);
  /* a night by keys alone */
  await E(NIGHT); const N = n => E(`for(let i=0;i<${n};i++){T0+=.033;padPoll(.033);logic(.033)}0`); await E(`setDev('kb');0`); await N(2);
  const s0 = JSON.parse(await E(`JSON.stringify([IN.yaw,IN.pitch,G.me.pos[0],G.me.pos[2]])`));
  await p.keyboard.down('ArrowRight'); await N(8); await p.keyboard.up('ArrowRight'); await p.keyboard.down('ArrowUp'); await N(8); await p.keyboard.up('ArrowUp'); const s1 = JSON.parse(await E(`JSON.stringify([IN.yaw,IN.pitch])`));
  ok(Math.abs(s1[0] - s0[0]) > .1 && Math.abs((s1[1] ?? 0) - (s0[1] ?? 1)) > .05, 'a night by keys: the arrows look round and up (' + [...s0.slice(0, 2), ...s1] + ')');
  await p.keyboard.down('KeyW'); await N(20); const w = await E(`!!IN.d.fwd`); await p.keyboard.up('KeyW'); const s2 = JSON.parse(await E(`JSON.stringify([G.me.pos[0],G.me.pos[2]])`)); ok(w && Math.hypot(s2[0] - s0[2], s2[1] - s0[3]) > .3, 'W walks (' + s2 + ')');
  await key('Escape'); await N(1); await is(`paused&&document.activeElement===$('bRes')`, 'Esc: the menu of the night, on Resume'); await key('ArrowDown'); await key('Enter'); await wait(g, 60); await is(`!$('set').hidden`, 'down and Enter: Settings'); await key('Escape'); await wait(g, 40); await is(`!$('pause').hidden&&document.activeElement===$('bSet')`, 'Back: on Settings in the menu again');
  await key('Escape'); await N(1); await is(`!paused`, 'and on with the night');
  if (out) { await E(`ctypeSet('pad');0`); await N(1); for (const k of ['KeyW', 'KeyA', 'KeyW']) await key(k); await is(`CT.box&&!CT.box.hidden`, 'the line'); await g.shot('feel-line', out) }
  ok(!g.errs.length, 'feel: no page errors ' + g.errs.slice(0, 3)); await g.close();
}
console.log(fails ? fails + ' failed' : 'control-type ok'); process.exit(fails ? 1 : 0);
