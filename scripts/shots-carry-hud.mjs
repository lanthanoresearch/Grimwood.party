// The carry button and the cue in the real page (small, one boot): a phone held sideways with a torch and a hatchet
// (tap, then resting on the button for the weapon), with an axe, and a keyboard player's cue.
// Usage: node scripts/shots-carry-hud.mjs   (pictures in .shots-gp/carry-hud)
import {boot} from './lib-gp.mjs';
const g = await boot({out: '.shots-gp/carry-hud', role: 'h', w: 844, h: 390, day: true}), {E} = g;
const say = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) process.exitCode = 1 };
await E(`(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
 h.lt={id:777,k:'torch',fuel:200,lit:1};h.tool={id:778,k:'hatchet'};refreshHold(h);IN.pitch=-.1;audioInit=()=>{};S.fp=true;TOUCH=true;DEV='touch';buildTouch();$('touch').hidden=false;$('hud').hidden=false;document.querySelectorAll('#warn,.scr').forEach(x=>x.hidden=true);
 window.__pe=(t,dy)=>{const b=TB.torch,r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent(t,{pointerType:'touch',pointerId:7,clientX:r.x+r.width/2,clientY:r.y+r.height/2+(dy||0),bubbles:true,cancelable:true}))};return 0})()`);
const adv = async n => { await g.logic(n || 20, 1 / 30); await E('hud(1/30);0') }, lv = k => E(`carryLevel('${k}')`);
await adv(); await E(`__pe('pointerdown');__pe('pointerup');0`); await adv(); say(await lv('torch') == 2 && await lv('hatchet') == 1, 'a tap raises the torch');
await g.tick(1, 1 / 30); await g.shot('torch-and-hatchet');
await E(`__pe('pointerdown');0`); await new Promise(r => setTimeout(r, 1500)); say(await E(`TB.torch.classList.contains('alt')`), 'resting on the button turns to the weapon'); await g.tick(1, 1 / 30); await g.shot('resting');
await E(`__pe('pointerup',-40);0`); await adv(); say(await lv('hatchet') == 2 && await lv('torch') == 2, 'and a swipe up raises it');
await E(`G.me.lt=null;G.me.tool={id:779,k:'axe'};refreshHold(G.me);0`); await adv(); say(await E(`!TB.torch.hidden&&TB.torch.dataset.ic=='carrylv'`), 'with an axe the button is the carry button'); await g.tick(1, 1 / 30); await g.shot('axe');
await E(`G.me.tool=null;refreshHold(G.me);0`); await adv(); say(await E('TB.torch.hidden'), 'empty hands: no button');
/* on a keyboard */
await E(`TOUCH=false;DEV='kb';$('touch').hidden=true;G.me.lt={id:777,k:'torch',fuel:200,lit:1};G.me.tool={id:780,k:'shotgun',ammo:2};refreshHold(G.me);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyT'}));0`);
say(await E(`$('tcue').textContent`).then(t => (console.log(t), /Torch/.test(t) && /Hold T/.test(t))), 'the cue names it and says how to move the weapon'); await g.tick(1, 1 / 30); await g.shot('cue');
await g.close();
