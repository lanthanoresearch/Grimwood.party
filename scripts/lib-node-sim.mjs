// Runs the game's simulation (people, the creature, rigs and ragdolls, water, AI) in Node without a browser:
// the world code from lib-node-world plus a solo match set up the way startMatch does it, stepped the way logic()
// steps it on the host (simStep, then every rig). No drawing, no sound, no DOM: fast and light, so gameplay tests
// run reliably on a crowded machine where headless browsers get killed for memory.
// Usage: const S = nodeSim({seed:'ESC1', land:1, ai:0}); S.ev('G.me.pos'); S.step(30, {mz:1});
import {nodeWorld} from './lib-node-world.mjs';
export function nodeSim({seed = 'TEST', land = 1, ai = 0, monsters = 1, hunters = 1, rand, wx = 0, sea = 0} = {}) {
  /* rand: a number makes Math.random repeatable (S.rand(n) starts it again) */
  const W = nodeWorld({seed: rand});
  const ev = W.ev;
  ev('gl=document;audioInit=()=>{};0');
  const ents = [{id: 1, own: 'me', name: 'Me', ap: {}}];
  for (let i = 1; i < hunters; i++) ents.push({id: 1 + i, ai: 1, name: 'H' + i, ap: {}});
  for (let i = 0; i < monsters; i++) ents.push({id: 50 + i, mon: 1, ai: 1, name: 'M' + i});
  ev(`Net.id='me';LB.host=true;startMatch({seed:${JSON.stringify(seed)},opt:{land:${land},sea:${sea}},solo:1,len:900,a:0,humans:1,ents:${JSON.stringify(ents)}});
    G.phase='play';G.host=1;window.__I={};0`);
  /* a plain, dry night with some moon, so that tests of clothes, sight and hearing do not hang on the seed's weather
     (wx: 1 for the night's own: test-weather, test-darkness) */
  if (!wx) ev(`wxKeep();WX.force=1-.7/wxThick();/* SENSE.moon: .3 */WXN.force={r:0,w:.42,f:0,s:0,calm:0,shut:0,wet:0,hush:0,fl:0};0`);
  /* everyone else out of the way and idle unless asked for */
  if (!ai) ev(`G.ents.forEach(e=>{if(e!==G.me){e.pos=[e.pos[0]+300,0,e.pos[2]+300];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai=null}});0`);
  /* one host frame: input for me, the sim, then the rigs (as logic() does) */
  ev(`window.__frame=(dt,I)=>{const me=G.me;T0+=dt;const inp={};if(me)inp[me.id]={...IDLE,yaw:me.look,pitch:me.pitch||0,...I};simStep(dt,inp);
    grips();for(const e of G.ents){if(e.state=='dead'&&e.frozen)continue;if(e.ap)e.fat=e.ap.b;e.rig.update(e,dt,surf);
     if(e.state=='dead'){const W=e.rig&&e.rig.w,hi=W&&W.hea&&W.che&&W.pel?Math.max(W.hea[1],W.che[1],W.pel[1])-surf(e.pos[0],e.pos[2],e.pos[1]+.35):9;if(e.frozen&&hi>.45)e.frozen=0;else if((e.rig.rag&&e.rig.rag.still>.8&&(e.deadT||0)>2.5||(e.deadT||0)>14&&!(e.stir>G.t))&&hi<.45&&!wDrift(e))e.frozen=1}}};0`);
  return {
    ev, W, rand: W.rand, randAt: W.randAt,
    /* n frames of 1/30 s with my input I (world-axis move mx/mz, run, jump, stance...) */
    step: (n = 1, I = {}) => ev(`for(let i=0;i<${n};i++)__frame(1/30,${JSON.stringify(I)});0`),
    json: s => JSON.parse(ev(`JSON.stringify(${s})`)),
  };
}

// Runs whole solo nights of the game's simulation (AI, bodies, rigs, water) in Node, without a browser:
// the browser-only parts are the do-nothing stubs of lib-node-world.mjs. Light and fast enough for long AI tests
// (scripts/test-ai-stuck.mjs, scripts/test-ai-teammates.mjs) on a machine short of memory.
// Usage: const N = nodeNight({role: 'h', pre: 'SET.max=8;SET.mon=1'}); N.run(10); N.E('G.t')

export function nodeNight({role = 'h', pre = '', seed} = {}) {
  const W = nodeWorld({seed}), E = W.ev;
  E('gl=document;0');   // the renderer's handle: a stub
  E(`LB.host=true;LB.solo=true;LB.players=[{id:Net.id,pid:'me',name:'Me',ap:ME.ap,role:'${role}'}];` +
    `SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';SET.opt={...SET.opt};${process.env.MK ? `SET.mk='${process.env.MK}';` : ''/* MK=p: with the Pale One (39b-monsters) */}${pre};0`);
  E(`{const r=castNight();startMatch(r.setup)}G.ct=CUTL;T0+=.05;logic(.05);0`);
  return {
    E,
    /* secs of game time in steps of dt (the sim, rigs and effects, as the frame loop would) */
    run: (secs, dt = 1 / 30) => E(`{const end=G.t+${secs};while(G.t<end&&!G.winner){T0+=${dt};logic(${dt})}}G.winner||''`),
  };
}
