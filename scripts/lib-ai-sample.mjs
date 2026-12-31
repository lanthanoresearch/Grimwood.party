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
    /* the first night's how-to-play card pauses the game (no player input): close it */
    paused = false; G.howNext = 0;
    const m = G.me;
    if (me == 'ai' && m) m.ai = m.mon ? mkMonAI(0) : mkHumAI(m.id);
    if (scatter) { /* people dropped all over the map: near water, buildings, props and the rim */
      for (const e of G.ents) { if (e.mon || e === G.me && me == 'run') continue; for (let k = 0; k < 40; k++) { const a = random() * TAU, r = 60 + sqrt(random()) * (WORLD_R - 120);
        const x = cos(a) * r, z = sin(a) * r; if (worldAvoid(x, z) || wBad(e, x, z)) continue; e.pos = [x, surf(x, z, 500), z]; e.vel = [0, 0, 0]; break } } }
    /* the player's own input: idle, or walking/running off in one direction and never looking back */
    readInput = e => {
      const I = {...IDLE, yaw: e.look, pitch: 0};
      if (this.cmd) { Object.assign(I, this.cmd); this.cmd = null }
      /* a short tap of Use, and looking at someone */
      if (this.tapT > G.t) I.use = 1;
      if (this.face != null) { const o = G.ents.find(x => x.id == this.face); if (o) { I.yaw = atan2(o.pos[0] - e.pos[0], o.pos[2] - e.pos[2]); return I } }
      /* wandering: walk a while one way, stop a while, another way */
      if (this.me == 'wander') { if (!(this.wt > G.t)) { this.wt = G.t + 10 + random() * 15; this.wgo = !this.wgo; this.ra = random() * TAU } if (!this.wgo) return I }
      if (this.me == 'run' || this.me == 'walk' || this.me == 'wander') {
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

/* stuck states in a night's samples (see scripts/test-ai-stuck.mjs) */
/* how long a deliberate hold may last, by the reason the AI gives (A.why); anything else counts after 6 s */
export const HOLD_OK = {group: 20, lead: 12, search: 12, fight: 30, bait: 42, climb: 4, stalk: 14, watched: 9, ambush: 40, lure: 75, rest: 45, hide: 30, guard: 60, wait: 40, seat: 60, help: 40, treat: 40, feed: 9, mourn: 8, follow: 999, buddy: 999, ask: 12, light: 25, item: 10,
  /* over somebody on the ground, not sure of them (50d, owner message 360): on purpose, and never one thing for long (test-over-dead) */ over: 100};
const STARE = s => s[F.why] == 'over' ? 25 : 4;

export function analyse(S) {
  const by = new Map();
  for (const s of S) { if (!by.has(s[F.id])) by.set(s[F.id], []); by.get(s[F.id]).push(s) }
  const issues = [];
  for (const [id, L] of by) {
    const mon = L[0][F.mon];
    /* 1. holding one spot */
    let i0 = 0;
    for (let i = 1; i <= L.length; i++) {
      const s0 = L[i0], s = L[i];
      const moved = !s || Math.hypot(s[F.x] - s0[F.x], s[F.z] - s0[F.z]) > 2 || s[F.st] != s0[F.st] || s[F.t] - L[i - 1][F.t] > 1;
      if (moved) {
        const span = L[i - 1][F.t] - s0[F.t], seg = L.slice(i0, i);
        const ok = seg.every(q => q[F.st] == 'tree' || q[F.st] == 'kill' || q[F.st] == 'down' || q[F.st] == 'crawl' || q[F.st] == 'held' || q[F.st] == 'pinned' || q[F.live] == 0);
        /* the reason it gave most often while there */const wc = {}; for (const q of seg) if (q[F.why]) wc[q[F.why]] = (wc[q[F.why]] || 0) + 1;
        const why = Object.keys(wc).sort((a, b) => wc[b] - wc[a])[0] || '', lim = why ? (HOLD_OK[why] ?? 6) : mon ? 6 : 30;
        if (!ok && span > lim) issues.push({id, mon, kind: 'hold', t: s0[F.t], span: +span.toFixed(1), why: why || '-', mode: s0[F.mode]});
        i0 = i;
      }
    }
    /* 2. staring at a body (not during its own kill) */
    let run = 0, rs = 0, mx = 4;
    for (const s of L) {
      const stare = s[F.face] && s[F.bd] < 7 && s[F.v] < .8 && s[F.st] == 'ok' && (mon || s[F.bst] == 'dead');
      if (stare) { if (!run) { rs = s[F.t]; mx = 4 } mx = Math.max(mx, STARE(s)); run += .5 } else { if (run > (mon ? mx : 10)) issues.push({id, mon, kind: 'stare', t: rs, span: run, why: s[F.why] || '-', mode: s[F.mode]}); run = 0 }
    }
    if (run > (mon ? mx : 10)) issues.push({id, mon, kind: 'stare', t: rs, span: run, why: '-', mode: L[L.length - 1][F.mode]});
    /* 3. pushing into something: wants to move, does not */
    run = 0;
    for (const s of L) {
      if (s[F.inp] > .5 && s[F.v] < .25 && s[F.st] == 'ok' && !s[F.seat]) { if (!run) rs = s[F.t]; run += .5 } else { if (run > 3) issues.push({id, mon, kind: 'push', t: rs, span: run, mode: s[F.mode]}); run = 0 }
    }
    /* 4. back and forth between two modes */
    if (mon) {
      for (let i = 0; i < L.length; i++) {
        const w = L.filter(q => q[F.t] >= L[i][F.t] && q[F.t] < L[i][F.t] + 12);
        let sw = 0; for (let j = 1; j < w.length; j++) if (w[j][F.mode] != w[j - 1][F.mode]) sw++;
        if (sw >= 7) { issues.push({id, mon, kind: 'flip', t: L[i][F.t], span: 12, mode: [...new Set(w.map(q => q[F.mode]))].join('/')}); i += w.length; }
      }
    }
    /* 5. circling: a long walk that ends where it started */
    for (let i = 0; i + 40 < L.length; i += 10) {
      const w = L.slice(i, i + 40); let path = 0, mx = 0;
      for (let j = 1; j < w.length; j++) path += Math.hypot(w[j][F.x] - w[j - 1][F.x], w[j][F.z] - w[j - 1][F.z]);
      for (const q of w) mx = Math.max(mx, Math.hypot(q[F.x] - w[0][F.x], q[F.z] - w[0][F.z]));
      if (path > 45 && mx < 5 && w.every(q => q[F.st] == 'ok') && w[0][F.live] > 0) { issues.push({id, mon, kind: 'circle', t: w[0][F.t], span: 20, mode: w[0][F.mode]}); i += 30 }
    }
  }
  return issues;
}

