// How the AI plays each of the four monsters (owner message 401): many nights in Node without drawing, everybody an AI, the same woods for
// every kind. For each kind and difficulty: who wins, how many die and when, how it stands about, gets stuck, walks or flies into things, goes round in circles, loses
// somebody it had in sight, hangs over the dead, uses its own power, and how often each of its blows is used and lands.
// Usage: node scripts/measure-mon-ai.mjs [kinds=b,p,s,f] [hard=0,1,2] [seeds=1,2,3] [secs=360] [ppl=6] [cpu=90: stop after so many seconds of work]
//        [out=file: each night is added there as a line; a night that is in it already is not played again] [sum=file,..: only add up] [say=1: what happened] [dt=.05]
import {existsSync, readFileSync, appendFileSync} from 'node:fs';
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d }, L = (k, d) => arg(k, d).split(',').filter(Boolean);
const NAME = {b: 'Beast', p: 'Pale One', s: 'Skinwalker', f: 'Shrike'}, HARD = ['Easy', 'Normal', 'Hard', 'Brutal'], secs = +arg('secs', 360), ppl = +arg('ppl', 6), out = arg('out', ''), say = +arg('say', 0), T0 = Date.now();
const read = f => existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
let R = L('sum', '').flatMap(read), left = 0; if (out) R.push(...read(out));
if (!arg('sum', '')) for (const seed of L('seeds', '1,2,3').map(Number)) for (const hard of L('hard', '0,1,2').map(Number)) for (const k of L('kinds', 'b,p,s,f')) {
  if (R.some(r => r.k == k && r.hard == hard && r.seed == seed)) continue; if (Date.now() - T0 > +arg('cpu', 90) * 1000) { left++; continue }
  const t1 = Date.now(), N = nodeNight({role: 'h', seed, pre: `SET.mk='${k}';SET.max=${ppl + 1};SET.mon=1;SET.len=20;SET.wake=0;SET.mode='night';SET.opt.hard=${hard}`});
  const r = JSON.parse(N.E(`(${night})(${secs},${+arg('dt', .05)},${say})`)); Object.assign(r, {k, hard, seed, cpu: Math.round((Date.now() - t1) / 1000)}); R.push(r);
  if (say) { for (const l of r.say) console.log('   ', l) } delete r.say; if (out) appendFileSync(out, JSON.stringify(r) + '\n'); else console.log(NAME[k], HARD[hard], seed, JSON.stringify(r));
}
if (left) console.log(left + ' nights still to play (run it again with the same out=)');
/* one night, inside the game */
function night(secs, dt, say) {
  paused = false; G.howNext = 0; G.me.ai = mkHumAI(G.me.id); const m = monsters()[0], A = m.ai, H = hunters(), t0 = G.t, L = [], near = () => H.filter(alive).reduce((b, h) => Math.min(b, dist(h.pos, m.pos)), 999), T = () => round(G.t - t0);
  const r = {meet: null, kill: null, dead: 0, dmg: 0, hits: 0, still: 0, stillMax: 0, stuck: 0, bump: 0, circ: 0, lost: 0, over: 0, overMax: 0, far: 0, stray: 0, on: 0, flip: 0, seenFlip: 0, asP: 0, click: 0, air: 0, sit: 0, dive: 0, dhit: 0, dmiss: 0, dtree: 0, crash: 0, wipe: 0, hard: 0, snatch: 0, shot: 0, down: 0, attack: 0, tree: 0, roar: 0, blows: {}, kills: {}, modes: {}, say: L}, inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n };
  const f0 = fxHook; fxHook = e => { if (e.n == 'pclick' && e.v > 1.2) r.click++; if (e.n == 'roar' && e.id == m.id) r.roar++; f0(e) };
  /* what only somebody looking would notice is left out, and the limbs of whoever is far from it move in bigger steps: a night takes half as long */
  waterFx = () => {}; wilRigs = () => {}; dripFx = () => {}; mgFx = () => {}; store.set = () => {}; let fr = 0;
  for (const h of H) { const u = h.rig.update; let o = 0; h.rig.update = function (e, dt, s) { o += dt; if ((fr + e.id) % 4 && o < .3 && e.state == 'ok' && dist(e.pos, m.pos) > 30) return; const q = o; o = 0; return u.call(this, e, q, s) } }
  /* how fast it goes into something in the air: from 6.5 m/s it costs the Shrike its wings */
  if (isShrike(m) && typeof flyCrash == 'function') { const f = flyCrash; flyCrash = (e, v, v0) => { r.wipe++; if (say) L.push(T() + ' WIPES OUT at ' + v.toFixed(1) + ' as ' + (wingOf(e).dive ? 'dive' : A.sk && A.sk.k)); return f(e, v, v0) } }
  if (isShrike(m)) { const f = flyGo; flyGo = (e, dt, down) => { const v = [...e.vel], dv = wingOf(e).dive, q = f(e, dt, down), l = Math.hypot(v[0] - e.vel[0], q.floor ? 0 : v[1] - e.vel[1], v[2] - e.vel[2]); if ((q.hit || q.crown) && !dv) { if (l > 6.5 && !(r.ct > G.t)) { r.crash++; r.ct = G.t + 1; if (say) L.push(T() + ' flies into ' + (q.crown ? 'a crown' : 'something') + ' at ' + l.toFixed(1) + ' as ' + (A.sk && A.sk.k) + ' ' + [m.pos[1] - terrainH(m.pos[0], m.pos[2])].map(x => x.toFixed(1))) } else if (l > 2 && !(r.ct2 > G.t)) { r.hard++; r.ct2 = G.t + 1 } } return q } }
  let n = 0, p1 = [...m.pos], t1 = G.t, st = 0, wn = 0, got = 0, an = null, form = 0, was = {}, ov = 0, seen = null, life = H.map(h => h.life), ll = m.life, trail = [], at = -99; const al = new Set(H.map(h => h.id));
  while (G.t - t0 < secs && !G.winner && alive(m)) {
    T0 += dt; logic(dt); n++; fr++; const w = isShrike(m) ? wingOf(m) : null, I = A.I || {}, d = near(), h = H.find(x => x.id == A.tg), K = h && A.know.get(h.id), free = m.state == 'ok' && !m.anim && !(w && (w.stun || w.hit));
    if (r.meet == null && d < 22 && [...A.know.values()].some(k => k.q && G.t - k.t < 1)) r.meet = T();
    inc(r.modes, skinIs(m) ? 'person' : w && (w.air || w.perch) ? 'sky ' + (A.sk ? A.sk.k : '') : A.mode, dt); r.stray += Math.min(d, 300) * dt; if (d > 90) r.far += dt; if (m.pow > 0) r.on += dt; if (skinIs(m)) r.asP += dt; if (m.state == 'tree') r.tree += dt;
    const over = A.mu || A.mode == 'over' || H.some(h => !alive(h) && dist2(h.pos, m.pos) < 3.5); if (over) { r.over += dt; ov += dt; r.overMax = Math.max(r.overMax, ov) } else ov = 0;
    /* once a second: did it go where it wanted to? */
    wn += Math.hypot(I.mx || 0, I.mz || 0) > .4 && free ? dt : 0;
    if (G.t - t1 >= 1) { const go = dist(p1, m.pos); if (free && wn > .85 && go < .35 && m.state != 'tree') { r.stuck++; st++; if (say > 1) L.push(T() + ' stuck ' + A.mode + ' ' + A.why + ' ' + m.pos.map(x => x.toFixed(0))) } else if (free && wn > .85 && go < 1.1) r.bump++;
      if (free && go < .3 && !over && !(w && w.perch) && m.state != 'tree') { r.still++; got++; r.stillMax = Math.max(r.stillMax, got); if (say > 1 && got == 8) L.push(T() + ' stands still ' + A.mode + ' ' + A.why) } else got = 0;
      trail.push([m.pos[0], m.pos[2], go]); if (trail.length > 30) trail.shift();
      /* thirty seconds of walking that end where they began, after nobody and with nobody there */
      if (trail.length == 30 && !over && A.mode != 'strike') { const s = trail.reduce((a, q) => a + q[2], 0), R = Math.max(...trail.map(q => Math.hypot(q[0] - m.pos[0], q[1] - m.pos[2]))); if (s > 70 && R < 20) { r.circ++; trail = []; if (say) L.push(T() + ' round in circles ' + A.mode + ' ' + A.why) } }
      p1 = [...m.pos]; t1 = G.t; wn = 0 }
    if (K && K.q == 2 && G.t - K.t < .3) seen = {id: h.id, t: G.t}; else if (seen && G.t - seen.t > 3) { const o = H.find(x => x.id == seen.id); if (o && alive(o) && A.mode == 'strike') { r.lost++; if (say > 1) L.push(T() + ' loses ' + o.id) } seen = null }
    if (m.anim && m.anim !== an) inc(r.blows, m.anim.n == 'kill' ? 'kill ' + (m.anim.way || m.anim.v || 0) : m.anim.n == 'claw' ? ['claw', 'claw 2', 'claw 3'][m.anim.v || 0] || 'claw' : m.anim.n); an = m.anim;
    if (A.mode == 'strike' && was.mode != 'strike' || w && A.sk && A.sk.k == 'at' && was.sk != 'at') { if (G.t - at > 8) r.attack++; at = G.t }
    if (isSkin(m) && (m.form || 0) != form) { form = m.form || 0; r.flip++; const s = H.filter(h => alive(h) && senseSee(h, m) > .04).length; if (form && s) r.seenFlip++; if (say) L.push(T() + (form ? ' a person now, ' : ' itself again, ') + 'nearest ' + d.toFixed(0) + ' m, seen by ' + s) }
    if (w) { if (w.air) r.air += dt; else if (w.perch) r.sit += dt; if (w.dive && !was.dive) { r.dive++; if (say) L.push(T() + ' falls from ' + w.from + ' on ' + w.at) } if (was.dive && !w.dive) { const k = w.stun ? 'dmiss' : w.air || w.hit ? 'dtree' : 'dhit'; r[k]++; if (say) L.push(T() + {dmiss: ' missed', dtree: ' caught in a tree', dhit: ' hit'}[k]) } if (m.state == 'hold' && was.st != 'hold' && w.air) r.snatch++; if (w.hit && !was.hit) r.shot++ }
    if (m.state == 'down' && was.st != 'down') r.down++; was = {st: m.state, mode: A.mode, dive: w && w.dive, hit: w && w.hit, sk: A.sk && A.sk.k};
    H.forEach((h, i) => { if (h.life < life[i] - 1) { const by = h.lastMon === m.id; if (by) { r.hits++; r.dmg += life[i] - Math.max(0, h.life) } } life[i] = h.life; if (al.has(h.id) && !alive(h)) { al.delete(h.id); r.dead++; if (r.kill == null) r.kill = T(); inc(r.kills, h.how || h.lastHow || '?'); if (say) L.push(T() + ' dead ' + h.id + ' ' + (h.how || h.lastHow)) } });
  }
  const t = G.t - t0; for (const k of ['stray', 'on', 'asP', 'air', 'sit', 'far', 'tree']) r[k] = Math.round((k == 'stray' ? 1 : 100) * r[k] / t); for (const k of ['over', 'overMax', 'dmg']) r[k] = Math.round(r[k]); for (const k in r.modes) r.modes[k] = Math.round(100 * r.modes[k] / t); delete r.ct; delete r.ct2;
  r.t = Math.round(t); r.n = H.length; r.life = Math.round(100 * m.life / m.maxLife); r.w = alive(m) ? H.some(alive) ? '' : 'mon' : 'ppl'; r.errs = [...OOPS.values()].map(o => o.msg + ' ' + o.stack.split('\n')[1]); return JSON.stringify(r);
}
/* the nights added up */
const av = (S, f) => S.length ? S.reduce((a, r) => a + (f(r) || 0), 0) / S.length : 0, f1 = x => x.toFixed(1), top = (S, k) => { const o = {}; for (const r of S) for (const q in r[k]) o[q] = (o[q] || 0) + r[k][q] / S.length; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([q, v]) => q + ' ' + f1(v)).join(', ') };
for (const k of L('kinds', 'b,p,s,f')) for (const hard of L('hard', '0,1,2').map(Number)) {
  const S = R.filter(r => r.k == k && r.hard == hard); if (!S.length) continue; const m = f => f1(av(S, r => r[f])), some = f => { const Q = S.filter(r => r[f] != null); return Q.length ? f1(av(Q, r => r[f]) / 60) + ' min (' + Q.length + ' of ' + S.length + ')' : 'never' };
  const se = Math.sqrt(av(S, r => (r.dead - av(S, q => q.dead)) ** 2) / S.length);
  console.log(`\n${NAME[k]}, ${HARD[hard]}, ${S.length} nights: dead ${m('dead')} (+-${f1(se)}) of ${S[0].n}; all dead ${S.filter(r => r.w == 'mon').length}, monster killed ${S.filter(r => r.w == 'ppl').length}; its life ${m('life')} %; first met ${some('meet')}, first kill ${some('kill')}`);
  console.log(`  attacks ${m('attack')}, hits ${m('hits')}, damage ${m('dmg')}; stood ${m('still')} s (longest ${Math.max(...S.map(r => r.stillMax))}), stuck ${m('stuck')}, slowed by things ${m('bump')}, circles ${m('circ')}, lost ${m('lost')}, over bodies ${m('over')} s (longest ${Math.max(...S.map(r => r.overMax))}), knocked down ${m('down')}; ${m('stray')} m from the nearest, far off ${m('far')} %`);
  if (k == 'b') console.log(`  heat sight on ${m('on')} %, in trees ${m('tree')} %, roars ${m('roar')}`); if (k == 'p') console.log(`  its sight on ${m('on')} %, clicks at will ${m('click')}, in trees ${m('tree')} %`);
  if (k == 's') console.log(`  a person ${m('asP')} %, changes ${m('flip')} (${m('seenFlip')} into one with somebody looking)`);
  if (k == 'f') console.log(`  in the air ${m('air')} %, sitting ${m('sit')} %; falls ${m('dive')}: hit ${m('dhit')}, missed ${m('dmiss')}, into a tree ${m('dtree')}; wiped out ${f1(av(S, r => r.wipe || 0))}, flew into things hard ${m('crash')}, touched ${m('hard')}; snatches ${m('snatch')}, struck down ${m('shot')}`);
  console.log(`  blows: ${top(S, 'blows')}\n  deaths: ${top(S, 'kills')}\n  time %: ${top(S, 'modes')}`); const E = new Set(S.flatMap(r => r.errs)); for (const e of E) console.log('  ERR ' + e);
}
process.exit(0);
