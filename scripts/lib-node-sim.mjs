// Runs whole solo nights of the game's simulation (AI, bodies, rigs, water) in Node, without a browser:
// the browser-only parts are the do-nothing stubs of lib-node-world.mjs. Light and fast enough for long AI tests
// (scripts/test-ai-stuck.mjs, scripts/test-ai-teammates.mjs) on a machine short of memory.
// Usage: const N = nodeNight({role: 'h', pre: 'SET.max=8;SET.mon=1'}); N.run(10); N.E('G.t')
import {nodeWorld} from './lib-node-world.mjs';

export function nodeNight({role = 'h', pre = '', seed} = {}) {
  const W = nodeWorld({seed}), E = W.ev;
  E('gl=document;0');   // the renderer's handle: a stub
  E(`LB.host=true;LB.solo=true;LB.players=[{id:Net.id,pid:'me',name:'Me',ap:ME.ap,role:'${role}'}];` +
    `SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';SET.opt={...SET.opt};${pre};0`);
  E(`{const r=castNight();startMatch(r.setup)}G.ct=CUTL;T0+=.05;logic(.05);0`);
  return {
    E,
    /* secs of game time in steps of dt (the sim, rigs and effects, as the frame loop would) */
    run: (secs, dt = 1 / 30) => E(`{const end=G.t+${secs};while(G.t<end&&!G.winner){T0+=${dt};logic(${dt})}}G.winner||''`),
  };
}
