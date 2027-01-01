// Walking off the edge of the world: node scripts/test-edge-fall.mjs [seed]
// A person and a monster walk over the lip at twenty places each. Each must die of it, and the body must only ever go down:
// never thrown back up by the rock, never caught on the face, far below the lip in the end. No browser needed.
import { nodeNight } from './lib-node-sim.mjs';
const seed = +process.argv[2] || 11; let bad = 0;
for (const role of ['h', 'm']) {
  const N = nodeNight({ role, pre: 'SET.max=8;SET.mon=1', seed }), rows = [];
  for (let i = 0; i < 20; i++) rows.push(JSON.parse(N.E(`(()=>{clingTry=()=>false;/* (nobody catches the edge here: test-wells looks at that) */
    paused = false; const e = G.me, a = ${i} / 20 * TAU + .03, c = cos(a), s = sin(a);
    for (const q of G.ents) if (q !== e) { q.ai = null; q.pos = [0, terrainH(0, 0), 0] }
    /* out to the lip: the last ground before the drop */
    let R = rimR(c * WORLD_R, s * WORLD_R) - 7, lip = terrainH(c * R, s * R);
    while (terrainH(c * (R + .5), s * (R + .5)) > lip - 1.5 && R < 1300) { R += .5; lip = terrainH(c * R, s * R) }
    R -= 2; e.state = 'ok'; e.life = 100; e.deadT = 0; e.frozen = 0; e.rig.rag = null; e.rig.first = 1; e.vel = [0, 0, 0];
    e.pos = [c * R, terrainH(c * R, s * R) + .05, s * R];
    const inp = { ...IDLE, mx: c, mz: s, yaw: atan2(c, s), pitch: 0, run: 0 }; let low = 1e9, rise = 0, dead = 0;
    for (let t = 0; t < 16; t += .05) {
      simStep(.05, { [e.id]: inp }); if (!e.frozen) e.rig.update(e, .05, surf);
      const P = e.rig.w.pel; if (e.state == 'dead' && P) { dead = dead || t; low = min(low, P[1]); rise = max(rise, P[1] - low) }
    }
    return JSON.stringify({ a: +a.toFixed(2), dead: +dead.toFixed(1), rise: +rise.toFixed(1), end: +(e.rig.w.pel[1] - lip).toFixed(0) });
  })()`)));
  const f = rows.filter(r => !r.dead || r.rise > .5 || r.end > -120); bad += f.length;
  for (const r of f) console.log('FAIL', role, JSON.stringify(r));
  console.log(`${role}: ${rows.length - f.length} of ${rows.length} fell clean, ends ${Math.max(...rows.map(r => r.end))} m or lower`);
}
console.log(bad ? bad + ' FAILED' : 'edge fall ok'); process.exit(bad ? 1 : 0);
