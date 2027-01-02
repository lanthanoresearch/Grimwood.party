// The results on a phone always answer a finger (owner message 356), with the real frame loop running and every picture of the
// woods made to take 1.5 s (test-end-freeze and test-end-touch draw nothing, so they never saw what a drawing costs):
//   no picture is drawn that nobody sees; nothing of the night lies over the results; the list scrolls and the buttons work by
//   real touches, and also when the browser gives no click or does not scroll; a tap there never asks for full screen.
// Usage: node scripts/test-end-phone.mjs [390x700 | 844x390]
import {boot} from './lib-gp.mjs';
import {END_SCENE} from './lib-end-night.mjs';
const [w, h] = (process.argv[2] || '390x700').split('x').map(Number), wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t) };
const g = await boot({out: '.shots-gp/end', w, h, day: false, seed: 4, quality: 'low', touch: 1, pre: 'window.__KITLAZY=1;SET.max=9;SET.mon=1'}), {E, p} = g;
const c = await p.context().newCDPSession(p), T = (type, ...pts) => c.send('Input.dispatchTouchEvent', {type, touchPoints: pts.map(([x, y], id) => ({x, y, id}))});
const until = async (s, n = 80) => { for (let i = 0; i < n; i++) { if (await E(s)) return true; await wait(100) } return false };
const mid = async s => JSON.parse(await E(`(()=>{const r=${s}.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2,r.height])})()`));
await E(END_SCENE);
await E(`TOUCH=true;DEV='touch';document.body.classList.add('touch');window.__n=0;renderScene=()=>{if(G.phase!='res')return;__n++;const t=performance.now();while(performance.now()-t<1500);};
 window.__fs=0;document.documentElement.requestFullscreen=()=>{__fs++;return Promise.reject(Error('no'))};window.__scr=1;buildTouch();$('touch').hidden=false;$('pz').hidden=false;running=true;last=performance.now();requestAnimationFrame(frame);0`);
/* a finger is still on the stick when the night ends */
await T('touchStart', [w * .2, h * .7]);
await E(`G.howNext=0;__end.make({});G.t=G.len*.99;__end.over('dawn');0`); await E(`RISE.t=RISEL-.3;0`);
ok(await until(`G.phase=='res'&&!$('end').hidden`, 200), 'the results open'); await T('touchEnd'); await E(`__n=0;__fs=0`);
await wait(500); ok(await E(`EN.mode`) == 'map', 'a finger lifted from the stick picks nobody: ' + await E(`EN.mode`));
await until(`NMAP.land==2`, 100); await wait(6000);
ok(await E(`__n`) == 0, 'no picture is drawn behind the map: ' + await E('__n'));
/* the night's own layers over it: gone within a second */
await E(`$('touch').hidden=false;$('pz').hidden=false;0`); await wait(1500);
ok(await E(`$('touch').hidden`), 'the buttons of the night do not stay over the results');
const top = () => E(`(()=>{const o=[];for(const b of [$('bAgain'),$('bMenu'),document.querySelector('#tbl .rw')]){const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!e||!b.contains(e))o.push(b.id||'row')}return o.join()})()`);
ok(await top() == '', 'the buttons and the first row are on top');
/* a real swipe */
const L = await mid(`$('tbl')`), swipe = async () => { await E(`$('tbl').scrollTop=0`); const a = L[1] + L[2] * .3; await T('touchStart', [L[0], a]); for (let i = 1; i <= 8; i++) { await T('touchMove', [L[0], a - i * L[2] * .06]); await wait(16) } await T('touchEnd'); await wait(500); return E(`$('tbl').scrollTop`) };
let s = await swipe(); ok(s > 25, 'a swipe scrolls the list: ' + s);
/* a browser that moves nothing and clicks nothing */
const fake = (x, y, x2, y2) => E(`(()=>{const f=(t,x,y)=>{const e=document.elementFromPoint(${x},${y});e.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,composed:true,pointerId:77,pointerType:'touch',isPrimary:true,buttons:t=='pointerup'?0:1,clientX:x,clientY:y}))};f('pointerdown',${x},${y});for(let i=1;i<=6;i++)f('pointermove',${x}+(${x2}-${x})*i/6,${y}+(${y2}-${y})*i/6);f('pointerup',${x2},${y2});return 0})()`);
await E(`$('tbl').scrollTop=0`); await fake(L[0], L[1] + 40, L[0], L[1] - 20); s = await E(`$('tbl').scrollTop`); ok(s > 25, 'and it is moved by hand where the browser does not: ' + s);
await wait(500); ok(await E(`EN.mode=='map'`), 'a swipe picks nobody');
await E(`$('tbl').scrollTop=0`);
await E(`window.__c=0;$('bMenu').__o=$('bMenu').onclick;$('bMenu').onclick=()=>{__c++};0`);
const m = await mid(`$('bMenu')`); await fake(m[0], m[1], m[0], m[1]); await wait(500); ok(await E('__c') == 1, 'a tap without a click still presses: ' + await E('__c'));
await E('__c=0'); await T('touchStart', m); await T('touchEnd'); await wait(700); ok(await E('__c') == 1, 'a real tap presses once: ' + await E('__c'));
ok(await E('__fs') == 0, 'a tap on the results never asks for full screen');
await E(`$('bMenu').onclick=$('bMenu').__o;renderScene=()=>{};0`);
/* zoomed out, the whole sheet lies there at once, sharp; and back at the night that one (owner message 503) */
ok(await until(`EN.all&&EN.all.full`, 400), 'the whole sheet is drawn out of sight while nobody touches the page');
const full = `endFills($('enM'),EN.V)`, sharp = `EN.V.k/$('enM').inkV.k>.83&&EN.V.k/$('enM').inkV.k<1.2`, F_ = `EN.V.F.x+EN.V.F.w/2,EN.V.F.y+EN.V.F.h/2`;
ok(await E(`endZoom(.001,${F_});${full}&&${sharp}`), 'zoomed all the way out the map is there at once'); await wait(700); ok(await E(`${full}&&${sharp}&&!NMAP.busy&&$('enM')===EN.all`), 'and is not drawn again');
ok(await E(`endZoom(2.2,${F_});${full}`), 'half way in the frame is filled at once'); ok(await E(`endWhole();${full}&&${sharp}`), 'the whole night too'); await wait(400);
/* one person's path: a button on their row */
const pb = async n => { await E(`EN.L[${n}].row.scrollIntoView({block:"nearest"});0`); return mid(`EN.L[${n}].lvb`) }, tap = async q => { await T('touchStart', q); await T('touchEnd'); await wait(250) };
await tap(await pb(0)); ok(await E(`EN.hi==0&&EN.mode=='map'&&EN.L[0].lvb.classList.contains('on')`), 'Path lights the path of that person and goes nowhere');
await tap(await pb(1)); ok(await E(`EN.hi==1&&!EN.L[0].lvb.classList.contains('on')&&EN.L[1].lvb.classList.contains('on')`), 'then of the next one');
await E(`endZoom(.001,${F_});0`); await wait(500); await tap(await pb(0)); ok(await E(`EN.hi==0&&endAt0()`), 'zoomed out, the map comes back to where the paths are');
await tap(await pb(0)); ok(await E(`EN.hi==-1&&EN.mode=='map'`), 'pressed again: all of them');
ok(await E(`EN.L.every(q=>!q.mon||!q.lvb)`), 'a monster has none');
ok(await E(`EN.L.filter(q=>q.lvb).every(q=>{const a=q.lvb.getBoundingClientRect(),b=q.row.getBoundingClientRect(),t=q.row.querySelector('.ra b').getBoundingClientRect(),c=q.row.closest('.rwf').querySelector('.rwfa'),d=c&&c.getBoundingClientRect();return b.height>40&&a.height>=32&&a.top>=b.top-1&&a.bottom<=b.bottom+1&&t.right<=a.left+1&&(!d||d.left>=a.right-1||d.top>=a.bottom-3)})`), 'the button covers no name and no other button');
/* somebody of the list, and back */
const r = await mid(`document.querySelector('#tbl .rw')`); await T('touchStart', r); await T('touchEnd'); ok(await until(`EN.mode=='look'`, 120), 'a tap on a row goes to them');
const B = await mid(`$('enB')`); await T('touchStart', B); await T('touchEnd'); ok(await until(`EN.mode=='map'`, 120), 'and the Map button back'); await wait(600);
const M = await mid(`$('bMenu')`); await T('touchStart', M); await T('touchEnd'); ok(await until(`$('end').hidden&&!$('menu').hidden`, 50), 'Main menu leaves');
console.log(g.errs.slice(0, 4).join('\n'), bad ? bad + ' FAILED' : 'ALL GOOD'); await g.close(); process.exit(bad ? 1 : 0);
