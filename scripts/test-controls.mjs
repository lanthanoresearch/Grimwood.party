// Settings, Controls: any key, mouse button, wheel turn or controller button for anything, on real screens with real
// focus (lib-nav: no pictures are made, so it is quick). Checks: every action is in the lists and does something; no
// ready-made layout has a clash; setting a key with the keyboard, the mouse and a controller; a taken key asks; what
// a player had set before comes along; the voice key is in Controls and not in Voice and chat; nothing stays held.
// node scripts/build.mjs && node scripts/test-controls.mjs [shots]
import {navBoot} from './lib-nav.mjs';
const shots = process.argv.includes('shots'), OUT = '.shots-controls';
let fails = 0, oks = 0;
const check = (c, m) => { if (c) { oks++; console.log('ok   ' + m) } else { fails++; console.log('FAIL ' + m) } };
let g = await navBoot({}); let {E, p} = g;
p.setDefaultTimeout(150000);
const J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
const key = async (c, ms = 0) => { await p.keyboard.down(c); if (ms) await p.waitForTimeout(ms); await p.keyboard.up(c) };
const openCtl = t => E(`openSet('controls');ctlTab='${t}';drawSet();0`);
const night = mon => E(`if(G.phase!='menu')toMenu(1);DEV='kb';SET.role='${mon ? 'm' : 'h'}';SET.soloWho='${mon ? 'me' : 'ai'}';hostGame(1);$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);IN.d={};IN.e={};0`);
await E(`Net.send=()=>{};S.tut=1;0`);

/* ---------- the lists ---------- */
{
  const c = await J(`(()=>{const o=[];const k0=S.kbl,p0=S.ply;for(const l in KBL){S.kbl=l;S.kb={};for(const A of ACTS)if(!A.job)for(const t of bindsOf('kb',A.id)){const q=bindClash('kb',A.id,t);if(q.length)o.push(l+' '+A.id+' '+t+' '+q)}}S.kbl=k0;for(const l in PLY){S.ply=l;S.pb={};for(const A of ACTS)if(!A.job)for(const t of bindsOf('pad',A.id)){const q=bindClash('pad',A.id,t);if(q.length)o.push('pad '+l+' '+A.id+' '+t+' '+q)}}S.ply=p0;return o})()`);
  check(!c.length, 'no ready-made layout has two things on one key or button' + (c.length ? ': ' + c.join('; ') : ''));
  const w = await J(`['fwd','back','left','right','run','jump','crouch','prone','use','aim','cancel','act','drop','bind','ask','light','dropl','flare','sback','torch','torchDn','gogg','head','sight','grab','roar','map','view','phone','talk','specN','specP','specIn','specOut','pause'].filter(a=>!ACT[a])`);
  check(!w.length, 'every action is in the list ' + w);
  const n = await J(`JOBS.filter(j=>jobOf(j).some(a=>!ACT[a])||j.own&&!ACT[j.own]).map(j=>j.id)`); check(!n.length, 'every job has a control that exists ' + n);
  await openCtl('kb'); const rows = await J(`[...$('pane').querySelectorAll('.kr2 .key')].map(b=>b.dataset.a+b.dataset.s)`), all = await J(`ACTS.filter(A=>!A.job).flatMap(A=>[A.id+0,A.id+1])`);
  check(all.every(a => rows.includes(a)), `the keyboard list shows all ${all.length / 2} actions, two boxes each`);
  if (shots) await g.shot('kb', OUT);
  await openCtl('pad'); check((await J(`$('pane').querySelectorAll('.kr2 .key').length`)) == all.length, 'and so does the controller list'); if (shots) await g.shot('pad', OUT);
  await E(`openSet('voice');0`); check(!(await J(`/Talk key|Phone key/.test($('pane').textContent)`)), 'the talk and phone keys are not set in Voice and chat any more');
  const T = await J(`(()=>{const o=[];ctlTab='kb';openSet('controls');const f=$('pane').getBoundingClientRect();for(const b of $('pane').querySelectorAll('.key')){const r=b.getBoundingClientRect();if(b.scrollWidth>b.clientWidth+1)o.push(b.textContent)}return o})()`); check(!T.length, 'every key name fits its box ' + T);
}

/* ---------- setting one: keyboard, mouse, wheel ---------- */
{
  await openCtl('kb'); await p.locator('.key[data-a=drop][data-s="0"]').click(); await p.waitForTimeout(80);
  check(await J(`capt=='drop'&&/Press a key/.test($('pane').querySelector('.key.w').textContent)`), 'a click on a box waits for a key');
  await key('KeyJ'); check((await J(`bindsOf('kb','drop')`))[0] == 'KeyJ' && await J(`S.keys.drop=='KeyJ'&&capt==null`), 'the key pressed is taken, and S.keys follows');
  await p.locator('.key[data-a=drop][data-s="1"]').click(); await p.waitForTimeout(80); await p.mouse.move(400, 300); await p.mouse.down({button: 'middle'}); await p.mouse.up({button: 'middle'});
  check((await J(`bindsOf('kb','drop')`))[1] == 'M1', 'a second one: the middle mouse button');
  await p.locator('.key[data-a=ask][data-s="0"]').click(); await p.waitForTimeout(80); await key('Backspace');   // (it has one from the start: 488)
  await p.locator('.key[data-a=ask][data-s="0"]').click(); await p.waitForTimeout(80); await p.mouse.move(400, 300); await p.mouse.wheel(0, 120); await p.waitForTimeout(60);
  check(await J(`!!BCON&&BCON.a=='ask'&&BCON.tok=='WD'`), 'the wheel is taken (Torch lower): it asks'); if (shots) await g.shot('taken', OUT);
  await p.locator('.bcon button', {hasText: 'Move it here'}).click(); check(await J(`bindsOf('kb','ask')[0]=='WD'&&bindsOf('kb','torchDn')[0]==null`), 'Move it here moves it');
  /* esc keeps, backspace empties */
  await p.locator('.key[data-a=run][data-s="0"]').click(); await p.waitForTimeout(80); await key('Escape'); check(await J(`bindsOf('kb','run')[0]=='ShiftLeft'&&!$('set').hidden&&capt==null`), 'Esc keeps the old key, and the settings stay open');
  await p.locator('.key[data-a=view][data-s="0"]').click(); await p.waitForTimeout(80); await key('Backspace'); check(await J(`bindsOf('kb','view')[0]==null`), 'Backspace leaves it empty');
  /* a taken key: trade places */
  await p.locator('.key[data-a=bind][data-s="0"]').click(); await p.waitForTimeout(80); await key('KeyE'); await p.locator('.bcon button', {hasText: 'Trade places'}).click();
  check(await J(`bindsOf('kb','bind')[0]=='KeyE'&&bindsOf('kb','act')[0]=='KeyH'`), 'Trade places trades them');
  /* the arrow of a row, and all */
  await E(`$('pane').querySelector('.key[data-a=bind]').parentNode.querySelector('.kz').click();0`); check(await J(`bindsOf('kb','bind')[0]=='KeyH'&&/Same key as/.test([...$('pane').querySelectorAll('.kr2')].find(r=>r.querySelector('[data-a=bind]')).textContent)`), 'a row goes back on its own, and says that a key is there twice');
  await p.locator('.sb button', {hasText: 'Back to standard'}).click(); await p.locator('#dlgR button', {hasText: 'Back to standard'}).click(); check(await J(`!Object.keys(S.kb).length&&S.keys.act=='KeyE'`), 'all keys go back');
  /* the everyday ones on top, the rest under More, each way of playing for itself */
  for (const [d, more] of [['kb', ['Up and down speed', 'Speed while aiming', 'Turning with keys']], ['pad', ['Up and down speed', 'Speed while aiming', 'Walk with', 'Dead zone, walking stick', 'Dead zone, looking stick', 'Trigger point']], ['touch', ['Up and down speed', 'Speed while aiming', 'Show the thumb stick', 'Button visibility']]]) {
    await openCtl(d); const see = () => J(`[...$('pane').querySelectorAll('.srl')].map(e=>e.childNodes[0].textContent)`), a = await see();
    check(['Look speed', 'Flip up and down', 'Hold to run', ...(/pad/.test(d) ? [] : ['Tap to crouch'])].every(n => a.includes(n)) && !more.some(n => a.includes(n)), d + ': the everyday ones are there, the rest is folded away');
    await p.locator('#pane .cmore').click(); const b = await see(); check(more.every(n => b.includes(n)), d + ': More has the rest ' + more.filter(n => !b.includes(n))); if (shots) await g.shot('more-' + d, OUT);
    await E(`{const i=[...$('pane').querySelectorAll('input[type=range]')].find(i=>i.getAttribute('aria-label')=='Look speed');i.value=2;i.oninput()}0`); check(await J(`ctlOf('s','${d}')==2&&['kb','pad','touch'].filter(k=>ctlOf('s',k)==2).length==1`), d + ': its look speed is its own');
    await p.locator('#pane .cmore').click(); await E(`ctlStd('${d}');drawSet();0`) }
  await openCtl('kb'); await p.waitForTimeout(80);   // (opening puts the focus on the tab, a moment later)
  /* with only the keyboard: to the box, Enter, a key */
  await E(`document.querySelector('.key[data-a=jump][data-s="1"]').focus();0`); await key('Enter'); await p.waitForTimeout(80); await key('KeyO');
  check(await J(`bindsOf('kb','jump')[1]=='KeyO'&&document.activeElement.dataset.a=='jump'&&document.activeElement.dataset.s=='1'`), 'with only the keyboard: Enter, the key, and the focus is still on the box');
  /* a job on a key of its own */
  await E(`JUI.open.use=1;drawSet();0`); await p.locator('.job', {hasText: 'Fire the gun'}).locator('button').first().click(); await p.waitForTimeout(80); await key('KeyL');
  check(await J(`S.sep.fire==1&&bindsOf('kb','oFire')[0]=='KeyL'&&!jobHere('fire','kb')&&!!$('pane').querySelector('.kr2.sub')`), 'a job gets a key of its own and a row'); if (shots) { await E(`$('pane').querySelector('.jobs').scrollIntoView();0`); await g.shot('jobs', OUT) }
  await E(`$('pane').querySelector('.kr2.sub .kz').click();0`); check(await J(`!S.sep.fire&&!S.kb.oFire`), 'and goes back');
  await p.locator('.job', {hasText: 'Fire the gun'}).locator('button').first().click(); await p.waitForTimeout(80); await key('Escape'); check(await J(`!S.sep.fire`), 'backing out of it changes nothing');
  await p.locator('.key[data-a=drop][data-s="0"]').click(); await p.waitForTimeout(80); await E(`closeSet();0`); check(await J(`capt==null&&!BCAP`), 'closing the settings while it waits stops the waiting');
  await E(`bindReset('kb');0`);
}

/* ---------- with a controller ---------- */
{
  await p.evaluate(() => { window.__padOn = true }); await openCtl('pad'); await p.waitForTimeout(80); await E(`setDev('pad');navMode('pad');navFocus(document.querySelector('.key[data-a=drop][data-s="1"]'),true);NV.fresh=0;0`);
  await g.pad('A'); check(await J(`!!BCAP&&BCAP.a=='drop'`), 'A on a box waits for a button');
  await g.step(2); await g.pad(11); check((await J(`bindsOf('pad','drop')`))[1] == null && await J(`!!BCON`), 'the right stick press is taken (Roar, for the monster): it asks');
  check(await J(`!!document.activeElement.closest('.bcon')`), 'and the focus is on the question'); if (shots) await g.shot('pad-taken', OUT);
  await g.pad('Right'); await g.pad('A'); check(await J(`bindsOf('pad','drop')[1]=='b11'&&bindsOf('pad','roar')[0]=='b11'&&document.activeElement.dataset.a=='drop'`), 'Use it for both, and the focus is back on the box');
  await E(`navFocus(document.querySelector('.key[data-a=lookU][data-s="0"]'),true);0`); await g.pad('A'); await g.step(2); await p.evaluate(() => { window.__pad.axes[1] = -1 }); await g.step(2); await p.evaluate(() => { window.__pad.axes[1] = 0 }); await g.step(2);
  check((await J(`bindsOf('pad','lookU')`))[0] == 'a1-', 'a push of a stick can be set too');
  check(await J(`document.activeElement.dataset.a=='lookU'`), 'and the push does not move the focus');
  await E(`bindReset('pad');closeSet();0`);
}

/* ---------- in a night: every input does its own thing ---------- */
const hit = async (code, js) => { await E(`IN.e={};0`); await p.keyboard.down(code); const r = await J(js); await p.keyboard.up(code); return r };
{
  await E(`setDev('kb',1);0`); await night(0); check(await J(`playing()&&!G.me.mon&&!navUi()`), 'a night as a person');
  for (const [k, js, n] of [['KeyW', 'IN.d.fwd', 'W walks'], ['ArrowLeft', 'IN.d.lookL', 'an arrow looks'], ['KeyG', 'IN.e.g', 'G drops'], ['KeyF', '(G.me.lt?IN.e.f:1)', 'F is the light'], ['KeyX', 'IN.e.x', 'X drops the light'], ['KeyQ', 'IN.e.q', 'Q is the goggles'], ['KeyN', 'IN.e.n||!G.me.nvg', 'N takes them off'], ['KeyH', 'IN.d.bind', 'H ties your wound'], ['Slash', 'IN.uk', '/ uses'], ['ShiftRight', 'IN.rmb', 'the right Shift aims'], ['ShiftLeft', 'IN.d.run', 'Shift runs']]) check(!!(await hit(k, js + '||0')), n);
  check(!(await J(`Object.values(IN.d).some(Boolean)||IN.rmb||IN.uk||BH.size`)), 'nothing stays held');
  check(await hit('KeyV', 'S.fp') === true && await hit('KeyV', 'S.fp') === false, 'V changes the view');
  /* the flashlight: T, and the wheel (it stops at the top and at the bottom); the cue says so */
  await E(`globalThis.__fl=G.me.lt;G.me.lt={id:G.nid++,k:'flash',lit:1,fuel:200};refreshHold(G.me);torchLevel();TQ.lv=1;0`); await hit('KeyT', '1'); check(await J(`torchLevel()==2&&$('tcue').classList.contains('on')&&$('tcue').textContent=='Flashlight held high'`), 'T lifts the flashlight, and a word says it');
  await hit('KeyT', '1'); check(await J(`torchLevel()==0`), 'and from high it goes round to low'); await p.mouse.move(600, 300); await p.mouse.wheel(0, -120); await p.waitForTimeout(120); check(await J(`torchLevel()==1`), 'the wheel lifts it a step'); await p.waitForTimeout(250); await p.mouse.wheel(0, 120); await p.waitForTimeout(120); check(await J(`torchLevel()==0`), 'and lowers it'); await E(`G.me.lt=globalThis.__fl;refreshHold(G.me);0`);
  const lv = await J('torchLevel()'); await E(`G.me.lt=G.me.lt||{id:G.nid++,k:'torch',lit:1,fuel:200};TQ.lv=1;0`);
  await hit('KeyP', '1'); check(await J(`!$('pause').hidden`), 'P opens the menu'); await hit('KeyP', '1'); check(await J(`$('pause').hidden`), 'and closes it');
  await key('Escape'); check(await J(`!$('pause').hidden`), 'Esc opens it'); await p.keyboard.down('KeyW'); check(!(await J('IN.d.fwd||0')), 'a key in the menu does not walk'); await p.keyboard.up('KeyW'); await key('Escape'); check(await J(`$('pause').hidden`), 'and Esc closes it');
  /* the mouse */
  await p.mouse.move(600, 300); await p.mouse.down(); check(await J('!!IN.uk||!!IN.e.atk'), 'the left button uses'); await p.mouse.up(); await p.mouse.down({button: 'right'}); check(await J('!!IN.rmb'), 'the right button aims'); await p.mouse.up({button: 'right'}); check(!(await J('IN.rmb||IN.uk||0')), 'and both let go');
  /* two keys for one thing: it goes on until both are up */
  await E(`setBind('kb','fwd',1,'KeyI');0`); await p.keyboard.down('KeyW'); await p.keyboard.down('KeyI'); await p.keyboard.up('KeyW'); const a = await J('!!IN.d.fwd'); await p.keyboard.up('KeyI'); check(a && !(await J('IN.d.fwd||0')), 'two keys for one thing: held until both are up');
  /* the window lost with keys down */
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await E(`dispatchEvent(new Event('blur'));0`); check(!(await J('IN.d.fwd||IN.d.run||0')), 'the window left: nothing stays held'); await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft');
  await p.keyboard.down('KeyW'); check(await J('!!IN.d.fwd'), 'and the key works again at once'); await p.keyboard.up('KeyW');
  /* the controller */
  await E(`setDev('pad',1);0`); await p.evaluate(() => { window.__padOn = true; for (const b of window.__pad.buttons) { b.pressed = false; b.value = 0 } }); await g.step(2);
  const down = async (i, js) => { await E('IN.e={};0'); await p.evaluate(i => { Object.assign(window.__pad.buttons[i], {pressed: true, value: 1}); window.__padOn = true }, i); await g.step(1); const r = await J(js); await p.evaluate(i => Object.assign(window.__pad.buttons[i], {pressed: false, value: 0}), i); await g.step(1); return r };
  await E(`globalThis.__lt=G.me.lt;G.me.lt=null;0`); check(!!(await down(14, 'IN.e.sb||0')), 'left on the D-pad is Back');
  await E(`G.me.lt={id:9e6,k:'torch',lit:1,fuel:99};0`); check(!!(await down(14, 'IN.hp&&IN.hp.sback&&IN.hp.sback[0]=="dropl"||0')), 'and with a light in the hand, held, it drops the light'); await E(`G.me.lt=globalThis.__lt;0`);
  for (const [i, js, n] of [[0, 'IN.d.jump', 'A jumps'], [1, 'IN.st', 'B crouches'], [2, 'IN.d.act', 'X picks up'], [4, 'IN.e.g', 'LB drops'], [5, 'IN.d.bind', 'RB ties your wound'], [6, 'IN.rmb', 'LT aims'], [7, 'IN.uk||IN.e.atk', 'RT uses'], [10, 'IN.d.run', 'the left stick runs'], [15, 'BLT.on||IN.e.sh', 'right on the D-pad is Belt'], [13, 'IN.e.n||IN.hp&&IN.hp.gogg', 'down is the goggles and the helmet']]) check(!!(await down(i, js + '||0')), n);
  check(!(await J(`Object.values(IN.d).some(Boolean)||IN.rmb||IN.uk||BH.size`)), 'nothing stays held on the controller');
  await down(9, '1'); check(await J(`!$('pause').hidden`), 'Menu opens the menu'); await down(9, '1'); check(await J(`$('pause').hidden`), 'and closes it');
  await E(`setBind('pad','pause',0,null);0`); await down(9, '1'); check(await J(`!$('pause').hidden`), 'with nothing set for the menu, Menu still opens it'); await down(9, '1'); await E(`bindReset('pad');0`);
  await p.evaluate(() => { Object.assign(window.__pad.buttons[10], {pressed: true, value: 1}) }); await g.step(1); const run = await J('!!IN.d.run'); await p.evaluate(() => { window.__padOn = false }); await g.step(1); check(run && !(await J('IN.d.run||0')), 'a controller that goes away lets everything go');
  await p.evaluate(() => { window.__pad.buttons[10].pressed = false; window.__pad.buttons[10].value = 0; window.__padOn = true });
  /* watching someone after you die */
  await E(`setDev('kb',1);G.me.state='dead';G.me.deadT=5;G.me.out=0;0`); if (await J('watching()')) {
    const w0 = await J('specOf().id'); await key('ArrowRight'); const w1 = await J('specOf().id'); await key('ArrowLeft'); const w2 = await J('specOf().id'); check(w0 != w1 && w2 == w0, 'dead: the arrows go to the next one and back');
    await key('KeyD'); check((await J('specOf().id')) == w1, 'and so do the keys you walked with');
    await E('OC.d0=1;OC.d1=20;OC.dT=5;0'); await p.mouse.move(600, 300); await p.mouse.wheel(0, 240); await p.waitForTimeout(50); const z = await J('OC.dT'); check(z > 5, 'the wheel goes further away');
    await p.keyboard.down('Equal'); await E('specZoom(null,.3);0'); await p.keyboard.up('Equal'); check((await J('OC.dT')) < z, 'and = comes closer');
  } else check(false, 'dead: watching');
  await night(1); check(await J('G.me.mon'), 'a night as the monster');
  for (const [k, js, n] of [['KeyQ', 'IN.e.q', 'Q is night sight'], ['KeyF', 'IN.e.grab', 'F grabs'], ['KeyR', 'IN.e.roar', 'R roars'], ['Space', 'IN.d.jump', 'Space loads a leap']]) check(!!(await hit(k, js + '||0')), 'monster: ' + n);
  await key('KeyM'); check(await J('MONMAP.off'), 'monster: M puts its map away'); await key('KeyM');
  /* what it hears still comes as a ring on that map (the key's own switch once had the name the rings asked for) */
  await E(`{const m=G.me;NOISE.rings=[];noiseMade([m.pos[0]+12,m.pos[1],m.pos[2]],60,'fright');drawMap(m)}0`); check((await J('NOISE.rings.length')) == 1, 'monster: a noise in earshot is a ring on its map');
  { const o = JSON.parse(await E('JSON.stringify([...OOPS.values()].map(o=>o.k+": "+o.msg))')); check(!o.length, 'nothing threw and was caught ' + o.slice(0, 4).join(' | ')) }
  await E('toMenu(1);0');
}
check(!g.errs.length, 'no page errors ' + [...new Set(g.errs)].slice(0, 4).join(' | '));
const b = g.b; await g.cx.close();

/* ---------- what a player had before ---------- */
for (const [n, set, js] of [
  ['own keys', {warn: 1, tut: 1, kbl: 'wasd', keys: {fwd: 'KeyW', act: 'KeyJ', light: 'KeyL', sight: 'KeyT', torch: 'KeyQ', cancel: 'KeyB'}}, `bindsOf('kb','act')[0]=='KeyJ'&&bindsOf('kb','light')[0]=='KeyL'&&bindsOf('kb','grab')[0]=='KeyL'&&bindsOf('kb','sight')[0]=='KeyT'&&bindsOf('kb','gogg')[0]=='KeyT'&&bindsOf('kb','torch')[0]=='KeyQ'&&bindsOf('kb','cancel')[0]=='KeyB'&&bindsOf('kb','talk')[0]=='KeyZ'&&S.keys.act=='KeyJ'`],
  ['own voice and phone keys', {warn: 1, tut: 1, vc: {key: 'KeyU', ckey: 'KeyO'}}, `bindsOf('kb','talk')[0]=='KeyU'&&bindsOf('kb','phone')[0]=='KeyO'`],
  ['the arrows layout', {warn: 1, tut: 1, kbl: 'arrows', keys: null}, `bindsOf('kb','fwd')[0]=='ArrowUp'&&bindsOf('kb','lookL')[0]=='KeyA'&&bindsOf('kb','phone')[0]=='KeyY'`],
  ['own controller buttons', {warn: 1, tut: 1, padk: {jump: 3, light: 0, talk: 13, menu: 8, drop: -1}}, `bindsOf('pad','jump')[0]=='b3'&&bindsOf('pad','light')[0]=='b0'&&bindsOf('pad','sight')[0]=='b0'&&bindsOf('pad','talk')[0]=='b13'&&bindsOf('pad','pause')[0]=='b8'&&bindsOf('pad','drop')[0]==null`],
]) {
  const h = await navBoot({browser: b, store: {set}});
  const layout = n == 'the arrows layout'; if (layout) await h.E(`S.keys={...KEYS0,...KBL.arrows[1]};S.bv=0;bindMove();bindSync();0`);
  const r = await h.E(`!!(${js})`), c = JSON.parse(await h.E(`JSON.stringify(ACTS.filter(A=>!A.job).flatMap(A=>bindsOf('kb',A.id).filter(t=>bindClash('kb',A.id,t).length).map(t=>A.id+' '+t)))`));
  check(r === true, `${n} come along` + (r === true ? '' : ' ' + await h.E(`JSON.stringify([S.kb,S.pb])`))); check(!c.length, `${n}: nothing new sits on a key they had ` + c);
  await h.E(`bindSync();store.set('set',S);S.bv;0`); await h.cx.close();
}
await b.close();
console.log(`\ncontrols: ${oks} ok, ${fails} failed`);
process.exit(fails ? 1 : 0);
