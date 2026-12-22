// The monster stream's screens (docs/work/monsters.md): the monster's map (people as areas, a roar narrowing the
// circles, arrows at the edge for far-off people), the Pale One in play (its listening head, its sound sight with
// people walking and a shot), and the end of the night with the map of the night.
// Usage: node scripts/shots-monsters.mjs [out=.shots-monsters] [only=map,pale,night] [q=low]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'map,pale,night').split(',');
const out = arg('out', '.shots-monsters'), q = arg('q', 'low');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
const ok = (c, what) => { console.log((c ? '  ok   ' : '  FAIL ') + what); if (!c) bad++ };

/* 1. the Beast's map: circles, a roar, arrows */
if (only.includes('map')) {
  const g = await boot({out, role: 'm', w: 900, h: 506, day: false, quality: q, pre: "SET.max=6;SET.mon=1;SET.mk=['b','b'];SET.fill=true"});
  const clip = {x: 0, y: 0, width: 200, height: 200};
  /* people: two near (one still, one running), three far off in different directions */
  await g.E(`(()=>{const m=G.me;IN.yaw=0;for(const h of hunters()){h.ai=null;setState(h,'ok')}const H=hunters();const P=[[20,30,0],[-40,10,5],[400,80,0],[-300,-500,1],[60,-420,0]];
    H.forEach((h,i)=>{const p=P[i%P.length];h.pos=[m.pos[0]+p[0],0,m.pos[2]+p[1]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[p[2],0,0];h.mz=null;h.fv=null});return H.length})()`);
  for (let i = 0; i < 40; i++) await g.E(`(()=>{G.t+=.25;for(const h of hunters()){fuzz(h)}drawMap(G.me);return 0})()`);
  await g.tick(2, 1 / 30);
  await g.p.screenshot({path: `${g.out}/map-1-normal.png`, clip, timeout: 400000}); console.log('shot map-1-normal');
  const r0 = await g.E(`hunters()[0].fv*mapShrink(G.me)`);
  await g.E(`emit('snd',{n:'roar',p:[...G.me.pos],id:G.me.id});0`);
  for (let i = 0; i < 12; i++) await g.E(`(()=>{G.t+=.25;for(const h of hunters())fuzz(h);drawMap(G.me);return 0})()`);
  await g.tick(2, 1 / 30);
  await g.p.screenshot({path: `${g.out}/map-2-roar.png`, clip, timeout: 400000}); console.log('shot map-2-roar');
  ok(await g.E(`mapShrink(G.me)`) < .7, 'after a roar the circles are narrower (' + (await g.E(`mapShrink(G.me)`)).toFixed(2) + ' of ' + r0.toFixed(1) + ' m)');
  await g.E(`(()=>{G.t+=12;for(const h of hunters())fuzz(h);drawMap(G.me);return 0})()`);
  ok(await g.E(`mapShrink(G.me)`) == 1, 'the circles ease back after the roar');
  await g.shot('map-3-hud');
  await g.close();
}

/* 2. the Pale One in play: the body moving in the night, its head listening; its own sight with people walking */
if (only.includes('pale')) {
  const g = await boot({out, role: 'h', w: 900, h: 506, day: false, quality: q, pre: "SET.max=3;SET.mon=1;SET.mk=['p','b'];SET.who='ai'"});
  /* watch it from a hunter's eyes, lit by a torch close by */
  await g.E(`(()=>{const m=monsters()[0],h=G.me;m.ai=null;for(const o of hunters())o.ai=null;m.pos=madd(h.pos,[0,0,1],7);m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.yaw=m.look=PI;return 0})()`);
  for (let f = 0; f < 4; f++) {
    await g.tick(12, 1 / 30);
    await g.E(`(()=>{const m=monsters()[0];CAMV.force=[madd(add(m.pos,[0,1.7,0]),[Math.sin(.5),-.05,Math.cos(.5)],4.2),norm([-Math.sin(.5),-.12,-Math.cos(.5)]),.42];return 0})()`);
    await g.tick(1, 1 / 30);
    await g.shot('pale-listen-' + f);
  }
  /* a shot behind it: the head snaps to the sound */
  const y0 = await g.E(`monsters()[0].rig.pty||0`);
  await g.E(`(()=>{const m=monsters()[0];emit('shot',{p:add(m.pos,[6,1.4,-1]),d:[0,0,1],sg:0,id:G.me.id});return 0})()`);
  await g.tick(6, 1 / 30);
  const y1 = await g.E(`monsters()[0].rig.pty||0`);
  ok(abs(y1) > .4 || abs(y1 - y0) > .3, `its head turns to a sound (yaw ${y0.toFixed(2)} -> ${y1.toFixed(2)})`);
  await g.shot('pale-snap');
  await g.close();
}

/* 3. the end of the night: results, then the map of the night */
if (only.includes('night')) {
  const g = await boot({out, role: 'h', w: 1280, h: 720, day: false, quality: q, pre: "SET.max=5;SET.mon=2;SET.mk=['p','b'];SET.who='ai';SET.fill=true"});
  /* let the AI play a few minutes of the night (logic only), with two people dying on the way */
  await g.E(`for(let i=0;i<60*30;i++){T0+=1/30;logic(1/30)}0`);
  await g.E(`(()=>{const H=hunters().filter(h=>h!==G.me&&alive(h));if(H[0]){H[0].life=0;killH(H[0],'claw')}return 0})()`);
  await g.E(`for(let i=0;i<60*30;i++){T0+=1/30;logic(1/30)}0`);
  await g.E(`(()=>{const H=hunters().filter(h=>h!==G.me&&alive(h));if(H[0]){H[0].life=0;killH(H[0],'claw')}return 0})()`);
  await g.E(`for(let i=0;i<30*30;i++){T0+=1/30;logic(1/30)}0`);
  await g.E(`G.winner='dawn';startRise();resScene(result('dawn'),false);0`);
  for (let i = 0; i < 6; i++) await g.E(`draw(.05)`);
  await g.E(`for(const a of document.getAnimations())a.finish();0`);
  ok(await g.p.isVisible('#bNMap'), 'the results offer the map of the night');
  await g.shot('night-1-results');
  await g.E(`$('bNMap').click();0`);
  for (let i = 0; i < 120 && !(await g.E(`!!NMAP.land`)); i++) await sleep(250);
  ok(await g.E(`!!NMAP.land`), 'the land is drawn');
  await g.E(`for(const a of document.getAnimations())a.finish();0`);
  await g.shot('night-2-map');
  await g.E(`$('nmL').querySelector('.nmk').click();0`);
  await g.shot('night-3-picked');
  await g.p.setViewportSize({width: 390, height: 844}); await sleep(300);
  await g.shot('night-4-phone');
  await g.E(`nmClose();0`);
  ok(await g.E(`$('nmap').hidden`), 'Back closes the map');
  await g.close();
}
console.log(bad ? 'FAILED ' + bad : 'monsters shots ok');
process.exit(bad ? 1 : 0);
function abs(x) { return Math.abs(x) }
