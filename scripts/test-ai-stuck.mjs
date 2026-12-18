// Long headless nights that look for AI that gets stuck (docs/work/ai.md).
// Runs several solo nights (player as a hunter, idle or AI-driven; player as the monster, AI-driven) with
// different team sizes, monster counts and difficulties, samples every AI every 0.5 s of game time and flags:
//   monster: holding a 2 m spot > 6 s while living hunters exist (unless its AI says it is deliberately
//            waiting, A.why, and then only up to that design's limit), facing a dead or downed body > 4 s
//            (outside a kill), switching between two modes back and forth, pushing into something, circling
//   hunters: pushing into something, circling, standing with no goal and nobody to be with for long
// Prints a summary table, exits non-zero on failures.
// Usage: node scripts/test-ai-stuck.mjs [--quick] [--only name] [--secs n]
import {boot} from './lib-gp.mjs';

const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1] };
const quick = args.includes('--quick'), only = arg('--only'), secsArg = +arg('--secs') || 0;

/* me: 'ai' gives the local player's character an AI too, 'idle' leaves it standing, 'run' walks it away from everyone */
const SCEN = [
  {name: 'hunt-4-idle', role: 'h', pre: 'SET.max=4;SET.mon=1;SET.opt.hard=1;SET.opt.comp=1;SET.len=10', me: 'idle', secs: 300},
  {name: 'hunt-6-ai-hard', role: 'h', pre: 'SET.max=6;SET.mon=1;SET.opt.hard=3;SET.opt.comp=0;SET.len=5', me: 'ai', secs: 300},
  {name: 'mon-6-ai', role: 'm', pre: 'SET.max=6;SET.mon=1;SET.opt.hard=2;SET.opt.comp=1;SET.len=6', me: 'ai', secs: 300},
  {name: 'hunt-12-2mon', role: 'h', pre: 'SET.max=12;SET.mon=2;SET.opt.hard=2;SET.opt.comp=2;SET.len=8', me: 'ai', secs: 300},
  {name: 'mon-10-2mon-scatter', role: 'm', pre: 'SET.max=10;SET.mon=2;SET.opt.hard=3;SET.opt.comp=1;SET.len=5', me: 'ai', scatter: 1, secs: 300},
  {name: 'hunt-8-easy-scatter', role: 'h', pre: 'SET.max=8;SET.mon=1;SET.opt.hard=0;SET.opt.comp=2;SET.len=20', me: 'idle', scatter: 1, secs: 240},
];

/* the in-page sampler: runs the sim by hand and records every AI every half second */
const PAGE = `
window.__AIT = {
  S: [],
  start(me, scatter) {
    this.S = []; this.next = 0;
    const m = G.me;
    if (me == 'ai' && m) m.ai = m.mon ? mkMonAI(0) : mkHumAI(m.id);
    if (scatter) { /* people dropped all over the map: near water, buildings, props and the rim */
      for (const e of G.ents) { if (e.mon) continue; for (let k = 0; k < 40; k++) { const a = random() * TAU, r = 60 + sqrt(random()) * (WORLD_R - 120);
        const x = cos(a) * r, z = sin(a) * r; if (worldAvoid(x, z) || wBad && wBad(e, x, z)) continue; e.pos = [x, surf(x, z, 500), z]; e.vel = [0, 0, 0]; break } } }
  },
  run(secs, dt) {
    const end = G.t + secs;
    while (G.t < end && !G.winner) {
      T0 += dt; logic(dt);
      if (G.t >= this.next) { this.next = G.t + .5; this.sample() }
    }
    return G.winner ? 'over' : 'ok';
  },
  sample() {
    const H = hunters(), live = H.filter(h => alive(h) && !h.kst).length;
    for (const e of G.ents) {
      if (!e.ai || !alive(e)) continue;
      const A = e.ai, I = A.I || {};
      /* the nearest dead or downed person, and whether this one is looking straight at it */
      let body = null, bd = 99;
      for (const h of H) if (h !== e && (h.state == 'dead' || h.state == 'down' || h.kst)) { const d = dist(h.pos, e.pos); if (d < bd) { bd = d; body = h } }
      let face = 0;
      if (body && bd < 7) { const a = atan2(body.pos[0] - e.pos[0], body.pos[2] - e.pos[2]); face = abs(wrapA(a - e.look)) < .55 ? 1 : 0 }
      this.S.push([+G.t.toFixed(2), e.id, e.mon ? 1 : 0, e.state, e.mon ? A.mode : (A.goal && A.goal.k) || A.job || '', +e.pos[0].toFixed(2), +e.pos[2].toFixed(2),
        +hypot(e.vel[0], e.vel[2]).toFixed(2), +hypot(I.mx || 0, I.mz || 0).toFixed(2), live, +bd.toFixed(1), face, A.why || '', A.tg ?? '', body ? body.state : '', e.seat ? 1 : 0, A.follow ? 1 : 0]);
    }
  },
};0`;

const F = {t: 0, id: 1, mon: 2, st: 3, mode: 4, x: 5, z: 6, v: 7, inp: 8, live: 9, bd: 10, face: 11, why: 12, tg: 13, bst: 14, seat: 15, fol: 16};

/* how long a deliberate hold may last, by the reason the AI gives (A.why); anything else counts after 6 s */
const HOLD_OK = {stalk: 14, watched: 9, ambush: 40, lure: 75, rest: 45, hide: 30, guard: 60, wait: 40, seat: 60, help: 40, treat: 40, feed: 9, mourn: 8, follow: 999, buddy: 999, ask: 12, light: 25, item: 10};

function analyse(S) {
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
        const why = seg[seg.length - 1][F.why], lim = why ? (HOLD_OK[why] ?? 6) : mon ? 6 : 30;
        if (!ok && span > lim) issues.push({id, mon, kind: 'hold', t: s0[F.t], span: +span.toFixed(1), why: why || '-', mode: s0[F.mode]});
        i0 = i;
      }
    }
    /* 2. staring at a body (not during its own kill) */
    let run = 0, rs = 0;
    for (const s of L) {
      const stare = s[F.face] && s[F.bd] < 7 && s[F.v] < .8 && s[F.st] == 'ok' && (mon || s[F.bst] == 'dead');
      if (stare) { if (!run) rs = s[F.t]; run += .5 } else { if (run > (mon ? 4 : 10)) issues.push({id, mon, kind: 'stare', t: rs, span: run, why: s[F.why] || '-', mode: s[F.mode]}); run = 0 }
    }
    if (run > (mon ? 4 : 10)) issues.push({id, mon, kind: 'stare', t: rs, span: run, why: '-', mode: L[L.length - 1][F.mode]});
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

const all = [];
for (const sc of SCEN) {
  if (only && !sc.name.includes(only)) continue;
  const secs = secsArg || (quick ? 90 : sc.secs);
  /* a fresh browser for every night: the test machine is short of memory */
  let g;
  for (let k = 0; k < 3 && !g; k++) try { g = await boot({out: '.smoke-ai', role: sc.role, day: false, pre: sc.pre}) } catch (e) { console.log('boot failed, retrying', e.message); await new Promise(r => setTimeout(r, 30000)) }
  await g.E(PAGE);
  await g.E(`__AIT.start('${sc.me}',${sc.scatter ? 1 : 0});0`);
  const t0 = Date.now();
  let res = 'ok';
  for (let t = 0; t < secs && res == 'ok'; t += 15) res = await g.E(`__AIT.run(15,1/30)`);
  const S = await g.E(`__AIT.S`);
  const iss = analyse(S);
  const st = await g.E(`JSON.stringify({t:Math.round(G.t),dead:hunters().filter(h=>!alive(h)).length,n:hunters().length,mon:monsters().map(m=>m.state+':'+Math.round(m.life))})`);
  console.log(`\n== ${sc.name}: ${(Date.now() - t0) / 1000 | 0}s real, ${res}, ${st}, ${S.length} samples, ${iss.length} issues`);
  for (const k of ['hold', 'stare', 'push', 'flip', 'circle']) {
    const L = iss.filter(q => q.kind == k);
    if (L.length) console.log(`  ${k.padEnd(6)} ${String(L.length).padStart(3)}  ` + L.slice(0, 6).map(q => `${q.mon ? 'M' : 'h'}${q.id}@${q.t}s ${q.span}s ${q.mode || ''}${q.why ? '(' + q.why + ')' : ''}`).join(' | '));
  }
  all.push({sc: sc.name, iss});
  if (process.env.DUMP) (await import('node:fs')).writeFileSync(`.smoke-ai/${sc.name}.json`, JSON.stringify(S));
  await g.close();
}
console.log('\nSUMMARY');
console.log('scenario'.padEnd(24) + ['hold', 'stare', 'push', 'flip', 'circle'].map(k => k.padStart(7)).join(''));
let fail = 0;
for (const r of all) {
  const c = k => r.iss.filter(q => q.kind == k).length;
  const mc = k => r.iss.filter(q => q.kind == k && q.mon).length;
  console.log(r.sc.padEnd(24) + ['hold', 'stare', 'push', 'flip', 'circle'].map(k => `${mc(k)}/${c(k)}`.padStart(7)).join(''));
  fail += r.iss.length;
}
console.log('(monster/all)');
if (fail) { console.log(`FAIL: ${fail} stuck states`); process.exitCode = 1 } else console.log('no stuck AI');
