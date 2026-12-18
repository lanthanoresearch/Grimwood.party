// Shared by the AI tests (scripts/test-ai-stuck.mjs, scripts/test-ai-teammates.mjs): whole solo nights in Node
// (scripts/lib-node-sim.mjs, no browser: light on a machine short of memory), a sampler that records every AI
// every half second of game time, and ways to drive the local player's own person.
import {nodeNight} from './lib-node-sim.mjs';

/* in the game's scope: drive the player's person, sample everyone */
const SAMPLER = `
globalThis.__AIT = {
  S: [], me: 'idle', next: 0, cmd: null,
  start(me, scatter) {
    this.S = []; this.next = 0; this.me = me;
    const m = G.me;
    if (me == 'ai' && m) m.ai = m.mon ? mkMonAI(0) : mkHumAI(m.id);
    if (scatter) { /* people dropped all over the map: near water, buildings, props and the rim */
      for (const e of G.ents) { if (e.mon || e === G.me && me == 'run') continue; for (let k = 0; k < 40; k++) { const a = random() * TAU, r = 60 + sqrt(random()) * (WORLD_R - 120);
        const x = cos(a) * r, z = sin(a) * r; if (worldAvoid(x, z) || wBad(e, x, z)) continue; e.pos = [x, surf(x, z, 500), z]; e.vel = [0, 0, 0]; break } } }
    /* the player's own input: idle, or walking/running off in one direction and never looking back */
    readInput = e => {
      const I = {...IDLE, yaw: e.look, pitch: 0};
      if (this.cmd) { Object.assign(I, this.cmd); this.cmd = null }
      if (this.me == 'run' || this.me == 'walk') {
        this.ra ??= random() * TAU;
        /* turn away from water and the rim as a player would */
        for (let k = 0; k < 12; k++) { const x = e.pos[0] + sin(this.ra) * 12, z = e.pos[2] + cos(this.ra) * 12; if (!worldAvoid(x, z) && !wBad(e, x, z) && rimDist(x, z) < -80) break; this.ra += .5 }
        const a = this.ra; I.mx = sin(a); I.mz = cos(a); I.yaw = a; I.run = this.me == 'run' && e.en > 10 ? 1 : 0;
      }
      return I;
    };
  },
  run(secs, dt, every) {
    const end = G.t + secs;
    while (G.t < end && !G.winner) {
      T0 += dt; logic(dt);
      if (G.t >= this.next) { this.next = G.t + (every || .5); this.sample() }
    }
    return G.winner ? 'over' : 'ok';
  },
  sample() {
    const H = hunters(), live = H.filter(h => alive(h) && !h.kst).length, me = G.me;
    for (const e of G.ents) {
      if (!e.ai || !alive(e)) continue;
      const A = e.ai, I = A.I || {};
      /* the nearest dead or downed person, and whether this one is looking straight at it */
      let body = null, bd = 99;
      for (const h of H) if (h !== e && (h.state == 'dead' || h.state == 'down' || h.kst)) { const d = dist(h.pos, e.pos); if (d < bd) { bd = d; body = h } }
      let face = 0;
      if (body && bd < 7) { const a = atan2(body.pos[0] - e.pos[0], body.pos[2] - e.pos[2]); face = abs(wrapA(a - e.look)) < .55 ? 1 : 0 }
      const c = !e.mon && typeof crewOf == 'function' ? crewOf(e) : null;
      this.S.push([+G.t.toFixed(2), e.id, e.mon ? 1 : 0, e.state, e.mon ? A.mode : (c && c.g && c.g.k) || '', +e.pos[0].toFixed(2), +e.pos[2].toFixed(2),
        +hypot(e.vel[0], e.vel[2]).toFixed(2), +hypot(I.mx || 0, I.mz || 0).toFixed(2), live, +bd.toFixed(1), face, A.why || '', A.tg ?? '', body ? body.state : '', e.seat ? 1 : 0,
        me && e.fw === me.id ? 1 : 0, c ? c.id : 0, me ? +dist(me.pos, e.pos).toFixed(1) : 0, e === me ? 1 : 0]);
    }
  },
};0`;

export const F = {t: 0, id: 1, mon: 2, st: 3, mode: 4, x: 5, z: 6, v: 7, inp: 8, live: 9, bd: 10, face: 11, why: 12, tg: 13, bst: 14, seat: 15, fol: 16, crew: 17, dme: 18, me: 19};

/* a solo night in Node, with the sampler loaded */
/* post: game code run once the night has begun (set up a situation: bodies lying about, people hiding...) */
export function night({role = 'h', pre = '', me = 'idle', scatter = 0, seed, post = ''} = {}) {
  const N = nodeNight({role, pre, seed});
  N.E(SAMPLER);
  N.E(`__AIT.start(${JSON.stringify(me)},${scatter ? 1 : 0});0`);
  if (post) N.E(`{${post}}0`);
  return {
    E: N.E,
    run: (secs, every = .5) => N.E(`__AIT.run(${secs},1/30,${every})`),
    samples: () => N.E('__AIT.S'),
    clear: () => N.E('__AIT.S=[];0'),
  };
}
