// Where your eyes are in first person, for the shortest, an average and the tallest person: node scripts/test-eyes.mjs
// Standing, running, crouched, lying, crawling and sitting: the view is where the head is (never in the back of the shirt),
// clear of the ground, in front of the neck when you look down (else you look into your own open collar), what you hold
// is in a hand that lies on the ground and not in it when you crawl, and going from one to the other takes a moment instead of happening from one frame to the next.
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
    /* straight down: the eyes against the neck, and the hand with a tool in it */
    IN.pitch = -1.25; e.tool = {id: 71, k: 'axe'}; e.lt = {id: 72, k: 'torch', fuel: 300, lit: 1}; refreshHold(e);
    const down = (name, n, I, hand) => {
      const r = { name, neck: 9, hand: 9 };
      for (let i = 0; i < n; i++) {
        T0 += dt; simStep(dt, { [e.id]: { ...IDLE, yaw: IN.yaw, pitch: IN.pitch, ...I } }); e.rig.update(e, dt, surf); const [C] = camFor(e, dt), W = e.rig.w, H = W.hea; CAMV.pos = C; if (i < n / 2) continue;
        r.neck = min(r.neck, (C[0] - H[0]) * sin(IN.yaw) + (C[2] - H[2]) * cos(IN.yaw)); r.hand = min(r.hand, W.haR[1] - terrainH(W.haR[0], W.haR[2]));
      }
      for (const k in r) if (k != 'name') r[k] = +r[k].toFixed(3); out.push(r);
    };
    down('standing', 80, {}); down('walking', 90, go); down('running', 90, { ...go, run: 1 }); down('crouched', 90, { stance: 1 }); down('crouch-walking', 90, { ...go, stance: 1 }); down('lying', 120, { stance: 2 }); down('crawling', 120, { ...go, stance: 2 });
    return JSON.stringify(out) })()`));
  for (const r of R) {
    if (r.neck != null) {
      const low = /lying|crawling/.test(r.name), ok = low ? r.hand > 0 : r.neck > .15; if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${who} ${r.name}, looking down: ${low ? 'the hand with the axe ' + r.hand + ' m off the ground' : 'eyes ' + r.neck + ' m in front of the neck'}`); continue;
    }
    const ok = r.leap < .27 && r.low > .1 && r.off < .36; if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${who} ${r.name}: eyes ${r.eye} m up, ${r.off} m from the neck, at least ${r.low} m off the ground, at most ${r.leap} m in a frame`);
  }
}
console.log(bad ? bad + ' FAILED' : 'eyes ok'); process.exit(bad ? 1 : 0);
