// Owner batch (2026-12-28): Survive the Night ends when the monster is killed (returns only with the Advanced toggle),
// guns can start full, everyone can start with their own chosen gun, belt cycles through every item, and a pulled
// flare stays unlit until it is used. Node only: fast and light. Usage: node scripts/test-owner-batch.mjs
import {nodeSim, nodeNight} from './lib-node-sim.mjs';
let fails = 0;
const ok = (c, what, more) => { console.log((c ? '  ok    ' : '  FAIL  ') + what + (!c && more !== undefined ? ' :: ' + JSON.stringify(more) : '')); if (!c) fails++ };

/* 1. Survive the Night: killing the monster wins the night by default and it never comes back */
{
  const pre = "SET.mode='night';SET.mon=1;SET.len=2;SET.fill=true;SET.who='ai';SET.soloWho='ai';SET.wake=0;SET.monBack=false;";
  const N = nodeNight({role: 'h', pre});
  ok(N.E('G.setup.mode') == 'night' && N.E('G.setup.monBack') === false, 'night: killing it wins by default (monBack is off)');
  N.E(`for(const m of monsters()){m.life=0;m.state='dead';m.deadAt=G.t;}`);
  const w = N.run(2);
  ok(w == 'people', 'night: when the monster dies the night ends in the players\' favour (' + w + ')');
  ok(N.E(`monsters().every(m=>m.state=='dead')`), 'night: the dead monster never comes back by default');

  /* the Advanced toggle: it comes back after about a minute (not sooner) */
  const N2 = nodeNight({role: 'h', pre: pre.replace('SET.monBack=false', 'SET.monBack=true')});
  ok(N2.E('G.setup.monBack') === true, 'night: the Advanced toggle lets the monster come back');
  N2.E(`for(const m of monsters()){m.life=0;m.state='dead';m.deadAt=G.t;}`);
  ok(N2.run(2) == '' && N2.E(`monsters()[0].state=='dead'`), 'night: with the toggle on, killing it does not end the night');
  N2.E('G.t+=31'); N2.run(1);
  ok(N2.E(`monsters()[0].state=='dead'`), 'night: with the toggle on, it is not back before a minute');
  N2.E('G.t+=31'); N2.run(2);
  ok(N2.E(`alive(monsters()[0])`) && N2.E('G.winner||""') == '', 'night: with the toggle on, it comes back after about a minute');
}

/* 2. Start kits: full guns, and everybody gets the gun they chose for this loadout */
{
  const kit = (mode, k, gunfull, hp = 2) => nodeNight({role: 'h', pre:
    `SET.mode='${mode}';SET.len=20;SET.fill=true;SET.who='ai';SET.soloWho='ai';SET.mon=0;SET.opt={...SET.opt,kit:${k},gunfull:${gunfull}};` +
    `LB.players[0].ap={...LB.players[0].ap,hp:${hp},pg:0,st:3};`});
  const own = N => N.E(`JSON.stringify((()=>{const h=hunters().find(h=>h.own);return{tool:h.tool&&h.tool.k,ammo:h.tool&&h.tool.ammo}})())`);
  const a = JSON.parse(own(kit('classic', 0, false)));
  ok(a.tool != 'revolver' && a.tool != 'shotgun' && !a.ammo, 'starting guns are still empty by default (' + JSON.stringify(a) + ')');
  const b = JSON.parse(own(kit('classic', 9, false, 2)));
  ok(b.tool == 'shotgun' && b.ammo === 0, 'Everyone gets a gun: the shotgun chosen in this loadout, still empty unless full guns is on', b);
  const c = JSON.parse(own(kit('classic', 9, true, 2)));
  ok(c.tool == 'shotgun' && c.ammo === 2, 'Start their guns full: the chosen shotgun starts with both shells', c);
  const d = JSON.parse(own(kit('classic', 9, true, 1)));
  ok(d.tool == 'revolver' && d.ammo === 6, 'Start their guns full: the chosen revolver starts with all six rounds', d);
  const e = JSON.parse(own(kit('hunt', 0, false, 2)));
  ok(e.tool == 'shotgun' && e.ammo === 0, 'Hunt with full guns turned off: everybody still gets their gun, with an empty chamber', e);
  const f = JSON.parse(own(kit('hunt', 0, true, 2)));
  ok(f.tool == 'shotgun' && f.ammo == 2, 'Hunt with full guns left on: the shotgun starts loaded', f);
}

/* 3. Belt cycles through every item; a pulled flare stays unlit until Use lights it */
{
  const S = nodeSim({seed: 'OWNER', land: 1, ai: 0, rand: 3}), E = S.ev, J = S.json;
  const mk = (k, ex = '') => `{id:G.nid++,k:'${k}'${ex}}`;
  const set = o => E(`(()=>{const h=G.me;G.items=[];G.ev=[];Object.assign(h,{vel:[0,0,0],ground:true,state:'ok',life:100,en:100,limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],torn:null,headless:0,seat:null,act:null,use:null,anim:null,cd:0,fh:null,lt:null,back:null,wt:null,hip:[],pk:{},fk:0});Object.assign(h,${o});refreshHold(h);return 0})()`);
  const step = (n = 1, I = {}) => E(`(()=>{const h=G.me;for(let i=0;i<${n};i++)simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,...${JSON.stringify(I)},...(i&&${n}>1?{sb:0,sh:0,g:0,x:0,f:0,thr:0,atk:0}:{})}});return 0})()`);
  const belt = (c = 1) => { step(1, {sh: c}); step(22) };
  const hands = () => J(`(()=>{const h=G.me;return{k:(h.fh||h.tool||h.lt||{}).k||'',lit:h.fh&&h.fh.k=='flare'?h.fh.lit:null,hf:hfN(h),ev:G.ev.filter(e=>e.type=='hand').map(e=>e.k)}})()`);

  await set(`{tool:${mk('shotgun')},hip:[${mk('knife')},${mk('decoy')}],pk:{fg:3,hf:1}}`);
  const seen = [];
  for (let i = 0; i < 4; i++) { belt(); seen.push((await hands()).k) }
  ok(seen.join() == 'flaregun,knife,decoy,flare', 'each press of Belt steps to the next thing: all of them, not just two (' + seen.join(', ') + ')');
  await set(`{tool:${mk('shotgun')},hip:[${mk('knife')},${mk('decoy')}],pk:{fg:3,hf:1}}`);
  /* what the card says is read off what is carried (86f grabHave, grabPick) */
  const said = []; for (let i = 0; i < 3; i++) { E('globalThis.__w=grabHave(G.me);0'); belt(); said.push(J('grabPick(__w,grabHave(G.me))')) }
  ok(said[0] && said[0][0] == 'flaregun' && said[0][1] === '', 'pulling something off the belt shows what is in your hands', said);
  ok(said.map(q => q && q[0]).join() == 'flaregun,knife,decoy' && (await hands()).k == 'decoy', 'it follows each thing off the belt', said);

  await set(`{tool:${mk('axe')},pk:{hf:2}}`);
  belt(); const f0 = await hands();
  ok(f0.k == 'flare' && f0.lit === 0 && f0.hf === 1, 'a flare pulled from the belt is in the hand but not lit yet', f0);
  await step(1, {atk: 1}); await step(22);
  const f1 = await hands();
  ok(f1.k == 'flare' && f1.lit === 1 && f1.hf === 1, 'using the held flare lights it (the flame starts on Use)', f1);
  await step(1, {thr: 1}); await step(30);
  const f2 = await hands();
  ok(f2.k == 'axe', 'once burning, the flare can be thrown and the axe comes back', f2);
  await set(`{tool:${mk('axe')},pk:{hf:2}}`);
  belt(); step(1, {thr: 1}); step(30);
  const f3 = await hands();
  const thrown = await J(`(()=>{const i=G.items.filter(i=>i.k=='flare');return{n:i.length,lit:i.some(i=>i.lit),flying:i.some(i=>i.fly||i.v&&i.v.some(x=>x))}})()`);
  ok(f3.k == 'axe' && f3.lit === null && thrown.n >= 1 && !thrown.lit, 'an unlit flare can be thrown too: it leaves the hand dark and the axe comes back', [f3, thrown]);
  await set(`{tool:${mk('axe')},hip:[${mk('knife')}],pk:{hf:1}}`);
  belt(); belt(); const f4 = await hands();
  ok(f4.k == 'flare' && f4.lit === 0, 'with only one other belt item, Belt still reaches the last flare (not stuck between the first two)', f4);
  belt(); const f5 = await hands(); belt(); const f6 = await hands();
  ok(f5.k == 'knife' && f6.k == 'flare', 'and keeps cycling knife -> flare -> knife', [f5, f6]);
}

console.log(fails ? 'FAILED (' + fails + ')' : 'owner batch ok');
process.exit(fails ? 1 : 0);
