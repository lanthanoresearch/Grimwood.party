// The phone says which square of the map you are in (owner message 314; 96h-phone.js, 36f-grid.js), in the browser: taken out alone with the
// keyboard, a real finger and a controller; big and alone with nobody to write to, in the heading with messages, never under them or under
// what you type; at every size. Usage: node scripts/test-phone-gps.mjs [out=folder for pictures]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const out = (process.argv.find(a => a.startsWith('out=')) || '').slice(4) || '.shots-gp/gps';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ }, wait = ms => new Promise(r => setTimeout(r, ms));
const g = await boot({out, role: 'h', w: 844, h: 390, day: false, quality: 'low', seed: 5, touch: 1, pre: 'SET.max=3;SET.mon=1'}), {E, p} = g, J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
await E(`G.ents.forEach(e=>{if(e!==G.me)e.ai=null});monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0]});window.keep=()=>monsters().forEach(m=>{m.pos=[900,terrainH(900,0),0];m.vel=[0,0,0]});window.fwd=n=>{for(let i=0;i<n;i++){T0+=1/30;logic(1/30);keep()}};window.at=(x,z)=>{G.me.pos=[x,terrainH(x,z),z];G.me.vel=[0,0,0]};at(-40,100);0`);
/* the phone moves by the browser's own frames: wait for it, however slow the machine */
const until = async (s, n = 200) => { for (let i = 0; i < n && !await E(s); i++) await wait(60); return !!await E(s) }, up = () => until(`PH.st!='down'&&PH.slide<.05`), down = () => until(`PH.st=='down'&&$('ph').hidden`);
const pic = async n => { await g.tick(2, 1 / 30); await p.screenshot({path: `${out}/${n}.png`, timeout: 600000}).then(() => console.log('shot', n)).catch(() => console.log('no picture', n)) };
/* what can be read of it: the square, where, how big, and what lies over it */
const seen = id => J(`(()=>{const b=$('${id}'),r=b.getBoundingClientRect(),L=$('phS').getBoundingClientRect(),t=document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2).filter(e=>/TEXTAREA|BUTTON/.test(e.tagName)||e.classList.contains('phm1'));return {t:b.textContent,h:r.height,in:r.width>0&&r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.y>=L.y-2&&r.bottom<=L.bottom+2,free:!t.length}})()`);
const sizes = [[844, 390], [390, 844], [1280, 720]];
/* alone in the woods */
ok(await E(`!phChat()&&!chatGame()`), 'a night alone: nobody to write to');
await E(`window.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true}));0`); ok(await up(), 'the key takes it out all the same'); let q = await seen('phGB'); ok(q.t == await E('gridOf(...[G.me.pos[0],G.me.pos[2]])') && q.t == 'E6', `it says ${q.t}`); ok(await E(`$('phC').hidden&&$('phL').offsetHeight==0&&!$('phB').textContent.match(/\\d+ ?(m|ft)\\b/)`), 'nothing to write, no distance');
for (const [w, h] of sizes) for (const fp of [0, 1]) { await p.setViewportSize({width: w, height: h}); await E(`TOUCH=${w < 1000};DEV='${w < 1000 ? 'touch' : 'kb'}';document.body.classList.toggle('touch',TOUCH);if(TOUCH)buildTouch();$('touch').hidden=!TOUCH;S.fp=${!!fp};PH.idleT=0;fwd(4);phDraw();0`); await wait(700); q = await seen('phGB'); ok(q.h >= 34 && q.in && q.free, `${w}x${h}${fp ? ', own eyes' : ''}: large and whole on its screen (${Math.round(q.h)} px)`); await pic(`${w}x${h}-alone${fp ? '-eyes' : ''}`) }
await E(`at(500,-900);PH.t+=1;phStatus();0`); await E(`PH.t+=5;PH.idleT=0;phStatus();0`); ok((await seen('phGB')).t == 'H2', 'gone somewhere else, it says so a few seconds later');
await E(`window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}));0`); ok(await down(), 'Escape puts it away');
/* a finger */
await p.setViewportSize({width: 390, height: 844}); await E(`TOUCH=true;DEV='touch';document.body.classList.add('touch');chatButtons();0`); const cdp = await p.context().newCDPSession(p);
const tap = async s => { const [x, y, hit] = await J(`(()=>{const b=${s},r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);return [x,y,!!t&&(t===b||b.contains(t))]})()`); await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y, id: 1}]}); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); return hit };
ok(await E(`!$('chT').hidden`) && await tap(`$('chT')`) && await up(), 'a finger on the phone button takes it out'); ok(await tap(`$('phK1')`) && await down(), 'and on Close puts it away');
/* a controller */
await E(`DEV='pad';window.__b=[...Array(17)].map(()=>0);window.__o=[...Array(17)].map(()=>0);__b[padMap().phone]=1;phPad(__b,__o);0`); ok(await up(), 'View takes it out'); ok(await E(`(()=>{const b=[...Array(17)].map(()=>0);b[2]=1;return phPad(b,__o)})()`) === false, 'the other buttons stay the game\'s'); await E(`{const b=[...Array(17)].map(()=>0);b[1]=1;phPad(b,__o)}0`); ok(await down(), 'B puts it away');
/* with others: messages, and typing (nothing goes out: this page is alone) */
await E(`chatWhy=()=>'';for(const [n,x] of [['Sam','Where are you?'],['Ada','By the red barn, come quick'],['Sam','I found a torch and two bandages in the cabin']])CHAT.L.push({id:'x'+n,name:n,x,text:x,at:Date.now(),n:CHAT.L.length+1});0`);
for (const [w, h] of sizes) { await p.setViewportSize({width: w, height: h}); await E(`TOUCH=${w < 1000};DEV='${w < 1000 ? 'touch' : 'kb'}';document.body.classList.toggle('touch',TOUCH);$('touch').hidden=!TOUCH;S.fp=false;CHAT.unread=0;if(PH.st=='down')phOpen('type');$('phI').value='I am in the same square, look at the map and come here, all of you';phDraw();0`); await up(); await wait(700); q = await seen('phG'); ok(q.t == 'H2' && q.h >= 12 && q.in && q.free, `${w}x${h}: over the messages and what you type (${Math.round(q.h)} px)`); ok(await E(`(()=>{const a=$('phG').getBoundingClientRect(),l=$('phL').getBoundingClientRect(),c=$('phC').getBoundingClientRect();return a.bottom<=l.top+1&&l.height>20&&c.top>=l.bottom-1})()`), 'and it covers neither'); await pic(`${w}x${h}-chat`) }
/* the creature has none */
await E(`phClose();$('phI').value='';window.__m=G.me;0`); await down(); ok(await E(`(()=>{const M=G.ents.find(e=>e.mon),o=G.me;G.me=M;chatButtons();const r=[phCan(),$('chT').hidden];phOpen('up');r.push(PH.st);G.me=o;return r.join()})()`) == 'false,true,down', 'the creature has no phone and no button for one');
console.log(bad ? bad + ' failed' : 'the phone and the grid: ok'); await g.close(); process.exit(bad || process.exitCode ? 1 : 0);
