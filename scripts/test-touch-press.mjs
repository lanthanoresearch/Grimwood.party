// Every touch button that can ever show up, pressed with a real finger (owner msg 322: "when a new button shows up on touch
// controls, it actually works"). All of them are on at once; each has to be what lies under the finger, and has to do its
// job in the game: hunter, monster, on the ground, asked for something, behind the More button, dead. As the game comes,
// left-handed, and with some moved and made big. And a button that comes or goes while a thumb is on another one: the one
// under the thumb stays where it is and hears the letting go. The page without its pictures (lib-nav).
// Usage: node scripts/test-touch-press.mjs [WxH ...]
import {navBoot} from './lib-nav.mjs';
let fails = 0, n = 0; const SZ = process.argv.slice(2).filter(a => /^\d+x\d+$/.test(a)).map(a => a.split('x').map(Number));
const g = await navBoot({w: 640, h: 360, touch: true}), {p, E} = g, cdp = await g.cx.newCDPSession(p);
const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts});
const ok = (c, m) => { n++; if (!c) { fails++; console.log('  FAIL ' + m) } return c };
const N = (k = 4) => E(`for(let i=0;i<${k};i++){T0+=.033;logic(.033);hud(.033);specHud()}0`);
await E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.setup.solo=true;for(let i=0;i<3;i++){G.ct=CUTL;T0+=.05;logic(.05)}Net.kind='online';Net.send=()=>{};LB.solo=false;LB.in=1;G.host=LB.host=true;LB.code=CHAT.code=Net.room='TEST';VC.live=true;AGE.v='a';$('how').hidden=true;document.querySelectorAll('.scr').forEach(e=>e.hidden=true);$('hud').hidden=false;TOUCH=true;DEV='touch';$('touch').hidden=false;$('pz').hidden=false;MW.hold=1;vMic=()=>new Promise(()=>{});G.setup.mid=0;S.calm=true;
  for(const e of G.ents)e.ai=null;window.H0=hunters()[0];window.M0=monsters()[0];window.O=hunters()[1];
  /* an open, flat place, with the others far away */
  let b=null,bd=-1;for(let i=0;i<500;i++){const a=i*2.4,r=20+i*.7,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null||structAt(x,z))continue;const s=abs(terrainH(x+1.5,z)-terrainH(x-1.5,z))+abs(terrainH(x,z+1.5)-terrainH(x,z-1.5)),c=min(canopyAt(x,z),6)-s*4;if(c>bd){bd=c;b=[x,z]}}window.P0=[b[0],terrainH(...b),b[1]];
  /* everybody whole again, and nothing burning on the ground: whoever stands parked in a dropped torch burns to death (54e), and every check after that fails */
  window.__fresh=(e)=>{for(const h of G.ents)if(h!==e){h.pos=[P0[0]+150,0,P0[2]+G.ents.indexOf(h)*4];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.ask=null}
    letGoAll();stanceSet(0);IN.e={};IN.trun=false;IN.mx=IN.my=0;ATP.h=null;G.items=G.items.filter(i=>dist2(i.p,P0)>6&&!(i.lit&&!i.fly));G.me=e;Object.assign(e,{pos:[...P0],vel:[0,0,0],state:'ok',life:e.mon?e.maxLife||e.life:maxLife(e),brn:0,brx:0,use:null,act:null,anim:null,cd:0,ask:null,asking:null,tb:null,ground:1,prone:0,crouch:0,deadT:0});if(e.wound)e.wound=[0,0,0,0];if(e.limb)e.limb=[1,1,1,1];IN.yaw=e.yaw=e.look=0;IN.pitch=0;
    if(!e.mon){e.nvg={k:'nvg',id:7};e.lt={id:771,k:'torch',lit:1,fuel:200};e.wt=null;e.tool={id:772,k:'axe'};e.fh=null;e.pk={fg:3,hf:2};e.belt=1;refreshHold(e)}else{e.tool=null;e.pow=0;e.roarT=0}
    document.body.classList.remove('gone','onground');$('map').hidden=$('mst').hidden=!e.mon}}0`);
await E(`globalThis.__at=(q,r=0)=>{let e=typeof q=='string'?[...document.querySelectorAll(q)].find(e=>e.getClientRects().length):q;if(!e)return{no:'is not there'};const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,t=document.elementFromPoint(x,y);return t&&(t===e||e.contains(t))||r?{x,y}:{no:'lies under '+(t?t.id||t.className||t.tagName:'nothing')}};0`);
/* id: [what it needs, true while the finger is on it, true after it has gone (n steps on)] */
const H = {
  use: ['', '', '!!G.me.anim', 3, 1], jump: ['', 'IN.d.jump==1', 'window.__up>.05'], run: ['S.hold={}', '!!(IN.d.run||IN.trun)', '1'],
  act: [`G.me.tool=G.me.lt=null;refreshHold(G.me);{const f=dirOf(0);G.items.push({id:9001,k:'bat',p:[P0[0]+f[0]*.5,terrainH(P0[0]+f[0]*.5,P0[2]+f[2]*.5),P0[2]+f[2]*.5],v:[0,0,0],r:0})}`, 'IN.d.act==1', `!!(G.me.tool&&G.me.tool.k=='bat')`, 40, 40],
  crouch: ['', '', 'stanceNow()==1'], torch: ['window.__l=torchLevel()', '', 'torchLevel()!=__l'], gog: ['', '', '!!(G.me.nvg&&G.me.nvg.up)'],
  flare: ['', '', `!!G.me.fh&&G.me.fh.k=='flaregun'`, 30], sback: [`G.me.back={id:775,k:'bat'};refreshHold(G.me)`, '', `!!(G.me.tool&&G.me.tool.k=='bat')`, 30], drop: ['', '', '!G.me.tool', 30], throw: [`G.me.tool={id:773,k:'rock'};refreshHold(G.me)`, '!!(IN.thw&&IN.rmb)', '!G.me.tool', 30, 8],
  light: ['', '', `!G.me.lt||!G.me.lt.lit||!!G.me.act&&G.me.act.k=='snuff'`], bind: ['G.me.wound=[.8,0,0,0];G.me.limb[0]=1', 'IN.d.bind==1', '!!window.__use', 4, 14], view: ['window.__fp=S.fp', '', 'S.fp!=__fp'],
  prone: ['', '', 'stanceNow()==2'], ask: [`{const f=dirOf(0);O.pos=[P0[0]+f[0]*1.5,0,P0[2]+f[2]*1.5];O.pos[1]=terrainH(O.pos[0],O.pos[2]);O.yaw=O.look=PI;O.state='ok';O.fw=null;O.lt={id:774,k:'flash',lit:1};refreshHold(O);G.me.lt=null;refreshHold(G.me)}`, '', '!!(O.ask&&O.ask.by===G.me.id)||!!window.__ask', 3, 12], dropl: ['', '', '!G.me.lt', 30],
  mkfire: [`G.me.pk={...G.me.pk,fkit:3};G.me.wt={id:777,k:'stick',vr:3};G.me.tool={id:776,k:'fkit',o:1};refreshHold(G.me)`, 'IN.d.act==1', `!!window.__use&&__use.k=='mkfire'`, 4, 14]};
const M = {use: ['', '', '!!window.__anim', 3, 4], act: [`G.items.push({id:9002,k:'boulder',p:[P0[0],P0[1],P0[2]+1.6],v:[0,0,0],r:0})`, 'IN.d.act==1', '1'], jump: ['', 'IN.d.jump==1', 'window.__up>.05', 6, 10], run: ['', '!!(IN.d.run||IN.trun)', '1'], sight: ['', '', 'G.me.pow>0'], throw: ['', 'IN.d.grab==1', '!!window.__anim||!IN.d.grab'], mview: ['window.__fp=S.fp', '', 'S.fp!=__fp'], drop: [`G.me.tool={id:775,k:'axe'};refreshHold(G.me)`, '', '!G.me.tool', 30], roar: ['', '', 'G.me.roarT>0'], map: ['window.__m=MONMAP.off', '', 'MONMAP.off!=__m']};
const press = async (name, q, during, after, steps = 6, hold = 2) => {
  const s = await E(`__at(${JSON.stringify(q)})`); if (!ok(!s.no, `${name} ${s.no}`)) return;
  await E(`window.__up=0;window.__use=window.__anim=window.__ask=0;window.__y=G.me.pos[1];0`);
  const watch = k => E(`for(let i=0;i<${k};i++){T0+=.033;logic(.033);__up=max(__up,G.me.pos[1]-__y);__use=__use||G.me.use;__anim=__anim||G.me.anim;__ask=__ask||G.me.asking;hud(.033);specHud()}0`);
  await T('touchStart', [{x: s.x, y: s.y}]); if (during) ok(await E(during), name + ': pressed, and it does not do it'); await watch(hold); if (hold > 8) await p.waitForTimeout(420), await watch(hold);
  await T('touchEnd', []); await watch(steps); ok(await E(after), name + ': it does not do its job'); const h = await E(`Object.entries(IN.d).filter(q=>q[1]).map(q=>q[0]).join()`); ok(!h, name + ': still held after letting go: ' + h);
};
/* knocked down for real, lying there with the breath back */
const DOWN = `{const e=G.me;fall(e,'trip');for(let i=0;i<240&&!(e.state=='down'&&groundInfo(e).k=='ready');i++){T0+=.033;logic(.033)}hud(.033)}0`;
const MOVED = {use: [150, 170, 1.7], act: [20, 20, 1.3], jump: [320, 200, 1], run: [30, 260, 1.4]};
const LAY = {'as it comes': {}, 'left-handed': {swap: true}, 'moved and enlarged': {pos: MOVED, posU: MOVED}};
const setUp = (set, x, who) => E(`{Object.assign(S,{swap:false,stick:'float',size:1,txt:1,x:{},pos:{},posU:undefined,grp:{on:false,ids:[]},pick:true},${JSON.stringify(set)},{x:${JSON.stringify(x)}});accApply();__fresh(${who});buildTouch();chatButtons();hud(.03);0}`);
const XH = {drop: 1, throw: 1, light: 1, bind: 1, view: 1, prone: 1, ask: 1, dropl: 1, mkfire: 1}, XM = {drop: 1, view: 1, roar: 1, map: 1};
for (const [w, h] of SZ.length ? SZ : [[640, 360], [844, 390], [360, 640], [390, 844]]) for (const [ln, set] of Object.entries(LAY)) {
  if (ln != 'as it comes' && !SZ.length && w != 640 && w != 360) continue;
  await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(60); const at = `${w}x${h}, ${ln}, `, f0 = fails, n0 = n;
  for (const [who, L, X] of [['H0', H, XH], ['M0', M, XM]]) {
    await setUp(set, X, who); const ids = await E('Object.keys(TB)'); for (const i of ids) ok(L[i], at + 'no check here for the button ' + i); for (const i in L) ok(ids.includes(i), at + (who == 'H0' ? 'person ' : 'monster ') + i + ' did not come up');
    for (const i of ids) { if (!L[i]) continue; const [pre, during, after, steps, hold] = L[i]; await E(`__fresh(${who});${pre};hud(.03);0`); await press(at + (who == 'H0' ? 'person: ' : 'monster: ') + i, `#touch .tb[data-k=${i}]`, during, after, steps, hold) }
  }
  /* a flashlight has the torch's button, with its own picture: a tap and a swipe; nothing else you carry has it */
  { await setUp(set, XH, 'H0'); const q = '#touch .tb[data-k=torch]', pic = await E(`TB.torch.innerHTML`), F = `G.me.lt={id:779,k:'flash',lit:1,fuel:200};refreshHold(G.me);torchLevel();TQ.lv=0;hud(.03);`;
    await E(F + '0'); ok(await E(`!TB.torch.hidden&&TB.torch.innerHTML!=${JSON.stringify(pic)}&&/^Flashlight/.test(TB.torch.getAttribute('aria-label'))`), at + 'the height button does not show the flashlight');
    await press(at + 'person: flashlight higher', q, '', 'torchLevel()==1&&TB.torch.dataset.lv=="1"'); await E(F + '0'); const z = await E(`__at('${q}')`); if (ok(!z.no, at + 'flashlight, swipe ' + z.no)) { await T('touchStart', [{x: z.x, y: z.y}]); await T('touchMove', [{x: z.x, y: z.y - 20}]); await T('touchMove', [{x: z.x, y: z.y - 40}]); await T('touchEnd', []); await N(2); ok(await E('torchLevel()==1'), at + 'a swipe up does not raise the flashlight') }
    await E(`G.me.lt=null;refreshHold(G.me);hud(.03);0`); ok(await E('TB.torch.hidden'), at + 'the height button is there with only an axe') }
  /* on the ground: Get up; asked for your torch: both lines over them, with everything else on */
  await setUp(set, XH, 'H0');
  /* (a try may fail and go back down, by the game's dice, and then the time here is not enough: after nine tries the next one always holds, 42-body pf) */
  await E(DOWN); await E('G.me.gtry=9;0'); await press(at + 'Get up', '#gup', 'IN.d.jump==1&&IN.e.jump==1', `G.me.state=='ok'`, 60, 60);
  for (const [i, k, what] of [[0, `!G.me.lt&&!G.me.ask`, 'Give'], [1, `!!G.me.lt&&!G.me.ask`, 'Keep it']]) {
    await E(`__fresh(H0);{const o=O,me=G.me;o.lt=null;refreshHold(o);const f=dirOf(0);o.pos=[P0[0]+f[0]*1.5,0,P0[2]+f[2]*1.5];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.yaw=o.look=PI;o.state='ok';askStart(o,me,'lt');logic(.033);window.__cam=()=>{const h=headTop(o),D=[0,0,1];Object.assign(CAMV,{D,rt:[-1,0,0],up:[0,1,0],hy:.6,hx:.6*innerWidth/innerHeight,pos:[h[0]-.2,h[1],h[2]-3]});for(let i=0;i<3;i++){frameNo++;o._ws=null;ATP.t=0;ATP.a=1;o._wo=null;atHud()}};hud(.03);__cam()}0`);
    const s = await E(`(()=>{if(!ATP.now||ATP.now.length<2)return{no:'does not show its two lines'};if(ATP.off)return{none:1};const b=ATP.el.children[${i}].getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,t=document.elementFromPoint(x,y);return t&&t.closest('.tb,button')?{no:'lies under '+(t.id||t.className)}:{x,y}})()`);
    if (s.none) continue; if (!ok(!s.no, at + 'asked for the torch, ' + what + ' ' + s.no)) continue;
    await T('touchStart', [{x: s.x, y: s.y}]); await T('touchEnd', []); await N(2); await p.waitForTimeout(180); await E('for(let i=0;i<30;i++){T0+=.033;logic(.033);atHeld(G.me)}0'); ok(await E(k), at + 'asked for the torch, a tap on ' + what + ': ' + await E(`JSON.stringify([G.me.lt,!!G.me.ask,IN.d.act])`)); ok(!await E('IN.d.act'), at + what + ': the button stays held');
  }
  /* what is behind the More button */
  await setUp({...set, grp: {on: true, ids: ['flare', 'gog', 'drop']}}, {}, 'H0');
  for (const [i, k, st] of [['gog', '!!G.me.nvg.up', 4], ['flare', `!!G.me.fh&&G.me.fh.k=='flaregun'`, 30], ['drop', '!G.me.tool', 30]]) { await E(`__fresh(H0);hud(.03);0`); await press(at + 'More', '#touch .tb[data-k=more]', '', '!!TLAY.fly', 1); await press(at + 'behind More: ' + i, `.tfb[data-id=${i}]`, '', k, st) }
  /* one comes while the thumb is on another: goggles found with Run or Pick up held */
  for (const [i, held] of [['run', 'IN.d.run||IN.trun'], ['act', 'IN.d.act'], ['jump', 'IN.d.jump']]) {
    await setUp(set, XH, 'H0'); await E(`G.me.nvg=null;G.me.pk={};G.me.tool=null;hud(.03);0`); const s = await E(`__at('#touch .tb[data-k=${i}]')`); if (!ok(!s.no, at + i + ' ' + s.no)) continue; const n1 = await E('Object.keys(TB).length'), b0 = await E(`JSON.stringify(TLAY.L.R)`);
    await T('touchStart', [s]); await E(`window.__b=TB.${i};G.me.pk={fg:3,hf:1};G.me.nvg={k:'nvg',id:7};hud(.03);0`);
    ok(await E('Object.keys(TB).length') == n1 + 1, at + 'goggles found: their button comes'); ok(await E(`TB.${i}===__b`) && await E(`JSON.stringify(TLAY.L.R)`) == b0, at + 'and nothing moves, the held ' + i + ' stays the same button'); ok(await E(`!!(${held})`), at + i + ' goes on while they come');
    if (i == 'run') { await p.setViewportSize({width: h, height: w}); await p.waitForTimeout(80); await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(80) /* (turned over and back with the thumb on it) */; ok(await E(`!!(${held})&&TB.run===__b`), at + 'the phone turned over and back with the thumb on Run: it goes on') }
    await T('touchEnd', []); await E(`IN.trun=false;0`); ok(!await E(`!!(${held})`), at + i + ': let go of, and it stops');
    ok(!(await E(`__at('#touch .tb[data-k=flare]')`)).no && !(await E(`__at('#touch .tb[data-k=gog]')`)).no, at + 'the new ones can be pressed');
  }
  /* the same with the stick and a look round held, and with buttons going instead of coming; then the held one itself goes */
  { await setUp(set, XH, 'H0'); await E(`G.me.nvg=null;G.me.pk={};hud(.03);0`); const L = JSON.parse(await E(`JSON.stringify((()=>{const f=(x0,x1)=>{for(let y=innerHeight*.9;y>innerHeight*.3;y-=6)for(let x=innerWidth*x0;x<innerWidth*x1;x+=6)if(document.elementFromPoint(x,y)===$('touch'))return{x,y}};return[f(.08,.45),f(.55,.95)]})())`)), [a, b] = set.swap ? [L[1], L[0]] : L;
    if (ok(a && b, at + 'there is room for the thumb that walks and the one that looks')) {
      const A = {...a, id: 1}, B = {...b, id: 2}, A2 = {...A, y: A.y - 40}, B2 = {...B, x: B.x + 30}; await T('touchStart', [A]); await T('touchStart', [A, B]); await T('touchMove', [A2, B]); await p.waitForTimeout(80); ok(await E('IN.my>.5'), at + 'the stick walks');
      await E(`G.me.pk={fg:3,hf:1};G.me.nvg={k:'nvg',id:7};hud(.03);window.__y0=IN.yaw;0`); await T('touchMove', [A2, B2]); await p.waitForTimeout(80); ok(await E('IN.my>.5&&IN.yaw!=__y0'), at + 'and goes on, and so does looking, while buttons come'); await T('touchEnd', []); ok(await E('!IN.mx&&!IN.my'), at + 'the stick let go of: you stand'); }
    await setUp(set, XH, 'H0'); const r = await E(`__at('#touch .tb[data-k=run]')`), f = await E(`__at('#touch .tb[data-k=flare]')`); if (ok(!r.no && !f.no, at + 'Run and the Belt button')) {
      await T('touchStart', [{x: r.x, y: r.y, id: 1}]); await T('touchStart', [{x: r.x, y: r.y, id: 1}, {x: f.x, y: f.y, id: 2}]); await p.waitForTimeout(320); await E('T0+=.033;padPoll(.033);logic(.033);0'); ok(await E('!!BLT.open'), at + 'holding the Belt button shows what is on the belt'); await E(`G.me.nvg=null;hud(.03);0`);
      ok(await E('!!TB.flare&&!TB.gog&&!!(IN.d.run||IN.trun)'), at + 'the goggles gone: their button goes and lets go, Run goes on'); await T('touchEnd', []); await E('IN.trun=false;0'); ok(!await E('IN.d.run'), at + 'and Run stops when let go of') } }
  /* Get up goes while the finger is still on it */
  { await setUp(set, {}, 'H0'); await E(DOWN); const s = await E(`__at('#gup')`); if (ok(!s.no, at + 'Get up ' + s.no)) { await T('touchStart', [s]); await E(`G.me.state='ok';hud(.03);0`); ok(!await E('IN.d.jump'), at + 'on your feet with the finger still there: the jump is let go'); await T('touchEnd', []); ok(!await E('IN.d.jump'), at + 'and stays so') } }
  /* dead: the arrows, and the menu, the chat, the mic */
  await setUp(set, {}, 'H0'); await E(`Object.assign(G.me,{state:'dead',deadT:12,how:'bled'});for(const h of hunters())if(h!==G.me){h.state='ok';h.name='Ash'+h.id}CAMV.who=G.me.id;hud(.03);specHud();0`); await N(2);
  for (const i of ['spN', 'spP']) { await E('window.__w=OC.i??CAMV.who;window.__g=0;{const f=specGo;}0'); const s = await E(`__at('#${i}')`); if (ok(!s.no, at + 'dead, the arrow ' + i + ' ' + s.no)) { const a = await E('JSON.stringify([specOf()&&specOf().id])'); await p.touchscreen.tap(s.x, s.y); await N(2); ok(await E('JSON.stringify([specOf()&&specOf().id])') != a, at + 'dead, ' + i + ': nobody else is shown') } }
  for (const [i, k, un] of [['pz', `paused&&!$('pause').hidden`, 'togglePause(false)'], ['chT', `PH.st!='down'||!$('chP').hidden`, `typeof chpClose=='function'&&chpClose();phClose()`]]) for (const dead of i == 'pz' ? [1, 0] : [0]) { if (!dead) await setUp(set, XH, 'H0'); const s = await E(`__at('#${i}')`); if (ok(!s.no, at + i + ' ' + s.no)) { await p.touchscreen.tap(s.x, s.y); await p.waitForTimeout(60); ok(await E(`!!(${k})`), at + i + (dead ? ', dead' : '') + ': it does not open'); await E(un + ';0'); await p.waitForTimeout(60) } }
  { const s = await E(`__at('#vB')`); if (ok(!s.no, at + 'the mic ' + s.no)) { await T('touchStart', [s]); const d = await E('!!VC.ptt'); await T('touchEnd', []); await p.waitForTimeout(40); ok(d, at + 'the mic: a press does nothing'); ok(!await E('VC.ptt'), at + 'the mic: it stays open after letting go') } }
  { await E(`TRN.chipNo=0;TRN.chipG=G.setup;S.ori='auto';paused=false;$('pause').hidden=true;$('hud').hidden=false;scrChip('land');hudPack(1);window.__pk=0;0`); const s = await E(`__at('#turnB')`); if (ok(!s.no, at + 'Turn the game ' + s.no)) { await p.touchscreen.tap(s.x, s.y); await p.waitForTimeout(80); ok(await E(`$('turnB').hidden`), at + 'Turn the game: a tap does nothing') } await E(`TRN.last=TRN.want=null;S.ori='auto';0`) }
  console.log(`  ${fails == f0 ? 'ok  ' : 'BAD '} ${at}${n - n0} checks`);
}
{ const o = JSON.parse(await E('JSON.stringify([...OOPS.values()].map(o=>o.k+": "+o.msg))')); ok(!o.length, 'something threw and was caught: ' + o.slice(0, 4).join(' | ')) }
if (g.errs.length) ok(false, 'errors on the page: ' + [...new Set(g.errs)].slice(0, 4).join(' | '));
console.log(fails ? fails + ' failed of ' + n : `touch-press ok (${n} checks)`); await g.close(); process.exit(fails ? 1 : 0);
