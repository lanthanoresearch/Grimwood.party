// review probe: phone landscape touch HUD and the torch button (synthetic touch pointer events). node scripts/r2-touch.mjs
import {boot} from './lib-gp.mjs';
const OUT = '.shots-r2/touch';
let g;
for (let i = 0; ; i++) { try { g = await boot({out: OUT, role: 'h', w: 844, h: 390, day: false}); break } catch (e) { if (i > 30) throw e; console.log('boot retry'); await new Promise(r => setTimeout(r, 20000)) } }
const {E} = g;
await E(`window.__NOPOST=1;(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
 h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};h.tool=null;refreshHold(h);h.yaw=0;IN.yaw=0;IN.pitch=-.05;G.t=G.len*.3;audioInit=()=>{};setDev('touch');TOUCH=true;DEV='touch';buildTouch();$('touch').hidden=false;document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');
 window.__pe=(t,x,y)=>{const b=TB.torch;b.dispatchEvent(new PointerEvent(t,{pointerType:'touch',pointerId:7,clientX:x,clientY:y,bubbles:true,cancelable:true,buttons:t=='pointerup'?0:1,pressure:t=='pointerup'?0:.5}))};return 0})()`);
const st = () => E(`JSON.stringify({dev:DEV,lv:torchLevel(),pitch:+IN.pitch.toFixed(3),hidden:TB.torch&&TB.torch.hidden,thS:+(G.me.rig.thS||0).toFixed(2),tb:TB.torch&&(()=>{const r=TB.torch.getBoundingClientRect();return [r.x|0,r.y|0,r.width|0,r.height|0]})()})`);
const adv = async () => { await g.logic(20, 1 / 30); await E('hud(1/30);0') };
await adv(); console.log('start', await st());
const c = JSON.parse(await st()).tb, x = c[0] + c[2] / 2, y = c[1] + c[3] / 2;
for (let i = 0; i < 4; i++) { await E(`__pe('pointerdown',${x},${y});__pe('pointerup',${x},${y});0`); await adv(); console.log('tap', i, await st()) }
await E(`__pe('pointerdown',${x},${y});__pe('pointermove',${x},${y + 15});__pe('pointermove',${x},${y + 35});__pe('pointerup',${x},${y + 35});0`); await adv(); console.log('swipe down', await st());
await E(`__pe('pointerdown',${x},${y});__pe('pointermove',${x},${y - 15});__pe('pointermove',${x},${y - 35});__pe('pointerup',${x},${y - 35});0`); await adv(); console.log('swipe up', await st());
await E(`G.me.lt=null;refreshHold(G.me);0`); await adv(); console.log('no torch', await st());
await E(`G.me.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};refreshHold(G.me);0`); await adv(); console.log('torch back', await st());
await g.tick(2, 1 / 30); await g.shot('t9-tp');
await g.close();
