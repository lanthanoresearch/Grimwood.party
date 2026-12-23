// Where your eyes are in first person, for the shortest, an average and the tallest person: node scripts/test-eyes.mjs
// Standing, running, crouched, lying, crawling and sitting: the view is where the head is (never in the back of the shirt),
// clear of the ground, and going from one to the other takes a moment instead of happening from one frame to the next.
// No browser needed.
import { nodeNight } from './lib-node-sim.mjs';
let bad = 0;
for (const [who, h] of [['short', .827], ['average', 1], ['tall', 1.173]]) {
  const N = nodeNight({ role: 'h', pre: `ME.ap={...AP0,h:${h}};LB.players[0].ap=ME.ap;SET.max=2;SET.mon=1`, seed: 5 });
  const R = JSON.parse(N.E(`(()=>{
    canvas = { clientWidth: 1280, clientHeight: 720, style: {} }; paused = false; S.fp = true; S.shake = 1; const e = G.me, dt = 1 / 30, out = [];
    for (const q of G.ents) if (q !== e) { q.ai = null; q.pos = [300, terrainH(300, 300), 300] }
    IN.yaw = 1; IN.pitch = -.1; let C0 = null;
    const run = (name, n, I, seat) => {
      const r = { name, leap: 0, low: 9, off: 0 }; if (seat) e.seat = [e.pos[0], e.pos[1] + .44, e.pos[2], 1];
      for (let i = 0; i < n; i++) {
        T0 += dt; simStep(dt, { [e.id]: { ...IDLE, yaw: IN.yaw, pitch: IN.pitch, ...I } }); e.rig.update(e, dt, surf); const [C] = camFor(e, dt), H = e.rig.w.hea; CAMV.pos = C;
        if (C0) r.leap = max(r.leap, dist(C, C0)); C0 = C; r.low = min(r.low, C[1] - terrainH(C[0], C[2]));
        if (i > n - 10) r.off = max(r.off, hypot(C[0] - H[0], C[2] - H[2]));
      }
      r.eye = C0[1] - e.pos[1]; for (const k in r) if (k != 'name') r[k] = +r[k].toFixed(2); out.push(r);
    };
    const go = { mx: sin(1), mz: cos(1) };
    run('standing', 40, {}); run('running', 50, { ...go, run: 1 }); run('stopped', 40, {}); run('crouched', 45, { stance: 1 }); run('lying', 60, { stance: 2 });
    run('crawling', 60, { ...go, stance: 2 }); run('up again', 60, {}); run('sitting', 45, {}, 1); run('and up', 45, { jump: 1 });
    return JSON.stringify(out) })()`));
  for (const r of R) {
    const ok = r.leap < .27 && r.low > .1 && r.off < .36; if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${who} ${r.name}: eyes ${r.eye} m up, ${r.off} m from the neck, at least ${r.low} m off the ground, at most ${r.leap} m in a frame`);
  }
}
console.log(bad ? bad + ' FAILED' : 'eyes ok'); process.exit(bad ? 1 : 0);
