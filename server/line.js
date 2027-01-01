// The line to each player: nobody falls further behind than their own line is slow.
// Snapshots ('s') are only ever the newest state. On a link that cannot keep up (a phone on a weak signal) they would queue, later and
// later: night vision came on 20 to 30 s after the tap (owner message 482). So while a line is behind, new ones are not queued for it
// but put together into one that says it all, and that goes the moment the line has caught up.
// How much waits cannot be read off the socket: the system's own buffers and the web server in front take megabytes before bufferedAmount
// sees anything. A ping goes behind everything that waits, and every browser answers it by itself. A line is behind exactly while
// the oldest answer still to come is overdue: by WAIT more than this line takes when nothing waits (the quickest of the last
// seconds). There is no "slow mode" to get stuck in: one lost packet on a good line holds things back for just that moment. Where the
// answers stay late for seconds on end the line really carries too little: then less and less may wait on it, down to LEAST, and a
// second or so of quick answers gives it all its room again.
const SLOW_BUF = 48 << 10, WAIT = 250, LEAST = 50, GREW = 250, GAP = 80, BUCKET = 4000, BUCKETS = 5, LINE_V = 150, LIST = 24, MUCH = 4000;
// of an input: what goes on all the time (looking, walking), and the buttons that count once (the page's EDGE, 85; lc: a leap let go)
const LOOSE_IN = new Set(['yaw', 'pitch', 'at', 'mx', 'mz', 'vt', 'ao', 'ad']), EDGES = ['us', 'atk', 'thr', 'jump', 'f', 'g', 'x', 'n', 'q', 'roar', 'grab', 'canc', 'fk', 'hk', 'sb', 'sh', 'lc'];

export function makeLine({send, now = Date.now, log = () => {}}) {
  function flow(c) {
    if (c.flow) return c.flow;
    const F = c.flow = {w: [], n: 0, at: 0, got: 0, first: 0, lo: [], hold: null, held: 0, ins: new Map(), wait: WAIT, cut: 0};
    c.on('pong', d => { try { pong(c, F, String(d)) } catch (e) { F.hold = null; F.ins.clear(); log('line', 'answer', e && e.message) } });
    return F;
  }
  function pong(c, F, d) {
    if (d[0] !== 'f') return; const n = +d.slice(1), i = F.w.findIndex(x => x.n === n); if (i < 0) return;
    const t = now(), rtt = t - F.w[i].t, alone = F.w[i].e, b = Math.floor(t / BUCKET), L = F.lo; F.w.splice(0, i + 1);   // (an answer may stand for those before it)
    if (L.length && L[L.length - 1].b === b) L[L.length - 1].v = Math.min(L[L.length - 1].v, rtt); else { L.push({b, v: rtt}); if (L.length > BUCKETS) L.shift(); }
    /* (asked with nothing of ours on the way: that is how long the line is now, also where it has grown) */
    F.first = F.got && !alone ? Math.min(F.first, rtt) : rtt; F.got = 1;
    if (rtt < base(F) + 120) F.wait = Math.min(WAIT, F.wait + 15); else if (rtt > base(F) + 180 && t - F.cut > 300) { F.cut = t; F.wait = Math.max(LEAST, F.wait * .75); }
    if (!behind(c, t)) free(c, t);
  }
  // what this line takes with nothing waiting. A line may get longer in the middle of a night, but what piles up must not pass for that
  const base = F => Math.min(F.first + GREW, ...F.lo.map(x => x.v));
  const behind = (c, t) => { const F = c.flow; return c.bufferedAmount > SLOW_BUF || !!(F && F.got && F.w.length && t - F.w[0].t > base(F) + F.wait); };
  function ask(c, t = now(), must) { const F = flow(c); if (!must && t - F.at < GAP || F.w.length > 400) return; F.at = t; F.w.push({n: ++F.n, t, e: !F.w.length}); try { c.ping('f' + F.n); } catch (e) { F.w.pop(); } }
  // everything that waits, in order
  function free(c, t = now()) { const F = c.flow; if (!F) return; let any = 0; for (const id of [...F.ins.keys()]) any |= freeIn(c, id); if (F.hold) { const h = F.hold; F.hold = null; any = 1; send(c, h); } if (any) ask(c, t, 1); }
  function freeIn(c, id) { const F = c.flow, L = F && F.ins.get(id); if (!L) return 0; F.ins.delete(id); for (const o of L) send(c, o.raw); return 1; }

  function snapTo(c, m, raw) {
    if (c.readyState !== 1) return; const t = now(), F = flow(c), late = behind(c, t);
    if (!Array.isArray(m.E)) { if (!late) send(c, raw); return; }
    if (F.hold && F.hold.code !== m.code) F.hold = null;
    if (!late && !F.hold) { send(c, raw); return ask(c, t); }
    F.held++; if (F.hold) snapJoin(F.hold, m); else { F.hold = JSON.parse(raw); F.hold.f = m.n; }
    if (!late || F.hold.E.length > MUCH || F.hold.D && F.hold.D.length > MUCH) free(c, t);
  }
  // what the players do, on its way to a host whose line is behind: it waits in order, every press and every change at its own time. Of a
  // stretch in which only the eyes and the legs went on, the first and the last stay
  function inTo(c, from, m, raw) {
    const t = now(), F = flow(c); if (!m.I || typeof m.I !== 'object' || Array.isArray(m.I)) return send(c, raw);
    const L = F.ins.get(from.id), late = behind(c, t); if (!late && !L) { send(c, raw); return ask(c, t); }
    const o = {raw, k: kind(m), e: EDGES.some(k => m.I[k] != null) || !!m.pz, mx: +m.I.mx || 0, mz: +m.I.mz || 0}, Q = F.ins.get(from.id) || []; F.ins.set(from.id, Q);
    const a = Q[Q.length - 1], b = Q[Q.length - 2], same = (x, y) => x && !x.e && !y.e && x.k === y.k && Math.hypot(x.mx - y.mx, x.mz - y.mz) < .3;
    if (same(a, o) && same(b, o)) Q[Q.length - 1] = o; else Q.push(o);
    if (Q.length > LIST) { const i = Q.findIndex(x => !x.e); Q.splice(i < 0 ? 0 : i, 1); }
    if (!late) free(c, t);
  }
  const kind = m => { const I = m.I; let s = m.eid + '|'; for (const k of Object.keys(I).sort()) if (!LOOSE_IN.has(k)) { const v = I[k]; if (v && typeof v !== 'object') s += k + v + ' '; } return s; };
  return {
    snapTo, inTo, ask, free, behind: c => behind(c, now()),
    // something else from the host (from: null) or a player goes to c: what waited from them goes before it
    before(c, id) { const F = c.flow; if (!F) return; if (id == null) { if (F.hold) { const h = F.hold; F.hold = null; send(c, h); ask(c, now(), 1); } } else if (freeIn(c, id)) ask(c, now(), 1); },
    drop(c) { const F = c.flow; if (F) { F.hold = null; F.ins.clear(); } },
  };
}

// two snapshots as one: what changed in either, the newer one wins; f: the first one in it (the page then knows nothing is
// missing). Times that run on by themselves are carried on to the newer moment
const num = v => typeof v === 'number' && isFinite(v) ? v : 0;
export function snapJoin(P, m) {
  const dt = num(m.gt) - num(P.gt), by = new Map();
  for (const e of P.E) {
    if (!e || typeof e !== 'object') continue; by.set(e.i, e); if (!(dt > 0 && dt < 5)) continue;
    if (typeof e.st === 'number') e.st += dt; if (e.a && typeof e.a.t === 'number') e.a = {...e.a, t: e.a.t + dt}; if (typeof e.ia === 'number') e.ia += dt * 1000;
  }
  if (m.k) { P.E = m.E.map(e => ({...e})); P.k = 1; }
  else for (const e of m.E) { if (!e || typeof e !== 'object') continue; const o = by.get(e.i); if (o) Object.assign(o, e); else { const c = {...e}; P.E.push(c); by.set(e.i, c); } }
  if (Array.isArray(m.D) && m.D.length) { const D = new Map([...(Array.isArray(P.D) ? P.D : []), ...m.D].filter(Array.isArray).map(d => [d[0], d])); P.D = [...D.values()]; }
  if (Array.isArray(m.V) && m.V.length) { P.V = [...(Array.isArray(P.V) ? P.V : []), ...m.V]; if (P.V.length > LINE_V) { let over = P.V.length - LINE_V; P.V = P.V.filter(e => !(over > 0 && e && (e.type === 'snd' || e.type === 'burst') && over--)); } }
  P.gt = m.gt; P.n = m.n; return P;
}
