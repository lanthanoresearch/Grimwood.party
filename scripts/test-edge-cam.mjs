// What you see while you fall off the edge of the world: node scripts/test-edge-cam.mjs [seed] [places=4]
// The shortest and the tallest person walk, and crawl, over the lip: through their own eyes, from behind, and watched by
// somebody else. The view must never leap (a change of speed from one frame to the next), never rise again, never be inside
// the rock, never swing round; and the body must stay where the person is (whoever crawled over was once drawn 35 m further down).
// No browser needed.
import { nodeNight } from './lib-node-sim.mjs';
const arg = (k, d) => +((process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d);
const seed = +process.argv[2] || 5, n = arg('places', 4); let bad = 0;
for (const [who, h] of [['short', .827], ['tall', 1.173]]) for (const [how, low] of [['eyes', 0], ['eyes', 2], ['behind', 0], ['behind', 2], ['watched', 0]]) {
  const N = nodeNight({ role: 'h', pre: `ME.ap={...AP0,h:${h}};LB.players[0].ap=ME.ap;SET.max=4;SET.mon=1`, seed });
  const rows = JSON.parse(N.E(`(()=>{clingTry=()=>false;/* (nobody catches the edge here: test-wells looks at that) */
    canvas = { clientWidth: 1280, clientHeight: 720, style: {} }; paused = false; S.fp = ${how == 'eyes'}; const dt = 1 / 30, out = [];
    let e = G.me; ${how == 'watched' ? 'e=G.ents.find(q=>q!==G.me&&!q.mon);e.ap={...G.me.ap};' : ''}
    for (const q of G.ents) { q.ai = null; if (q !== e) q.pos = [0, terrainH(0, 0), 0] }
    for (let i = 0; i < ${n}; i++) {
      const a = (i + .5) / ${n} * TAU + .21, c = cos(a), s = sin(a); let R = rimR(c * WORLD_R, s * WORLD_R) - 7, lip = terrainH(c * R, s * R);
      while (terrainH(c * (R + .5), s * (R + .5)) > lip - 1.5 && R < 1300) { R += .5; lip = terrainH(c * R, s * R) } R -= 1.2;
      e.state = 'ok'; e.life = 100; e.deadT = 0; e.deadAt = undefined; e.frozen = 0; e.overV = 0; e.fallK = null; e.rig.rag = null; e.rig.first = 1; e.vel = [0, 0, 0]; e.prone = ${!!low};
      e.pos = [c * R, terrainH(c * R, s * R) + .05, s * R]; CAMV.bp = CAMV.y = null; IN.yaw = atan2(c, s); IN.pitch = -.15;
      const inp = { ...IDLE, mx: c, mz: s, yaw: IN.yaw, stance: ${low} }, r = { place: +a.toFixed(1), leap: 0, turn: 0, rock: 9, up: 0, body: 0, dead: 0 }; let C0, D0, V0, low = 1e9;
      for (let t = 0; t < 9 && !(e.deadT > 2.5); t += dt) {
        T0 += dt; simStep(dt, { [e.id]: inp }); if (!e.frozen) e.rig.update(e, dt, surf); const [C, D] = camFor(e, dt); CAMV.pos = C; CAMV.D = D;
        if (t < .4) { C0 = C; D0 = D; continue }
        const V = mul(sub(C, C0), 1 / dt); if (V0) r.leap = max(r.leap, len(sub(V, V0))); r.turn = max(r.turn, acos(clamp(dot(D, D0), -1, 1)) / dt); V0 = V; C0 = C; D0 = D;
        const q = rimBy(C[0], C[2]), dn = q.y - C[1]; if (dn > 0 && !(q.j < 0 && C[1] > terrainH(C[0], C[2]) + .1)) r.rock = min(r.rock, q.j - rimFace(q.a, dn));
        if (rimOver(e.pos)) { r.up = max(r.up, C[1] - low); low = min(low, C[1]) }
        if (e.state == 'dead') r.dead = 1; else r.body = max(r.body, dist(e.rig.w.hea, e.pos));
      }
      for (const k in r) r[k] = +r[k].toFixed(2); out.push(r);
    }
    return JSON.stringify(out) })()`));
  const f = rows.filter(r => !r.dead || r.leap > 40 || r.turn > 4 || r.rock < .1 || r.up > .3 || r.body > 2.6), top = k => Math.max(...rows.map(r => r[k])); bad += f.length;
  console.log(`${f.length ? 'FAIL' : 'ok  '} ${who} ${low ? 'crawling' : 'walking'}, ${how}: leap ${top('leap')} m/s, turn ${top('turn')} a second, ${Math.min(...rows.map(r => r.rock))} m clear of the rock, up ${top('up')}, head from feet ${top('body')}`);
  for (const r of f) console.log('    ', JSON.stringify(r));
}
console.log(bad ? bad + ' FAILED' : 'edge view ok'); process.exit(bad ? 1 : 0);
