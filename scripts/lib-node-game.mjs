// A whole night of the game in Node, without a browser: the world, the people, the creature, the sim, the rigs and
// the camera maths all run; anything drawn or heard goes to do-nothing stubs. For numerical gameplay tests that need
// no pictures; light on memory and fast. Same shape as lib-gp's boot (E evaluates inside the game's scope).
// Usage: const g = await bootNode({role: 'h'}); await g.E('G.me.pos'); await g.close();
import {nodeWorld} from './lib-node-world.mjs';
export async function bootNode({role = 'h'} = {}) {
  const W = nodeWorld();
  const E = async s => W.ev(s);
  /* the renderer and the page are stubs: the night starts as it does in the browser */
  await E(`gl=document;canvas=canvas||document;window.__T=1;SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1);const __r=castNight();startMatch(__r.setup);0`);
  for (let i = 0; i < 60 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
  /* nothing has focus in Node: the game thinks it is paused */
  await E('paused=false;0');
  return {
    E, errs: [], out: null,
    logic: (frames = 1, dt = 1 / 30) => E(`for(let i=0;i<${frames};i++){T0+=${dt};logic(${dt})}0`),
    close: async () => {},
  };
}
