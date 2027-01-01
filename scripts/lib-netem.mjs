// A TCP proxy that makes a fast local link behave like a phone network: one-way delay with jitter, a bandwidth limit,
// and lost packets (TCP hides a loss as a stall of about two round trips while the segment is sent again, and
// everything behind it waits: head-of-line blocking). Order is always kept, as TCP keeps it.
// Used by scripts/net-lag.mjs between the browsers and server/server.js.
//   const px = await netem({port, target, prof})  ->  {port, on, prof, stats, close()}
//   prof: {down: {ms, jit, loss, kbps}, up: {...}}   (down = server to player, up = player to server)
//   px.on = false lets everything straight through (page loads), true shapes it.
import net from 'node:net';

export const PROFILES = {
  lan: null,
  wifi: {down: {ms: 8, jit: 6, loss: 0, kbps: 30000}, up: {ms: 8, jit: 6, loss: 0, kbps: 15000}},
  // a phone on 4G: 80-150 ms round trips, jitter, 1% loss, a few Mbit/s down and about one up
  phone4g: {down: {ms: 45, jit: 35, loss: .01, kbps: 4000}, up: {ms: 45, jit: 35, loss: .01, kbps: 1000}},
  // a phone on a middling link: about 150 ms round trips, 1.5 Mbit down
  phone150: {down: {ms: 75, jit: 25, loss: .005, kbps: 1500}, up: {ms: 75, jit: 25, loss: .005, kbps: 750}},
  // less than the game needs: everything waits in line, nothing is lost (owner message 482)
  weak: {down: {ms: 40, jit: 15, loss: 0, kbps: 60}, up: {ms: 40, jit: 15, loss: 0, kbps: 60}},
  // a poor connection: 3G-like
  phone3g: {down: {ms: 110, jit: 70, loss: .02, kbps: 1600}, up: {ms: 110, jit: 70, loss: .02, kbps: 750}},
};

/* one direction of one connection: chunks leave in order at their release time */
function pipe(src, dst, P, dir, stats) {
  const q = []; let busy = 0, last = 0, timer = null;
  const flush = () => {
    timer = null; const now = performance.now();
    while (q.length && q[0].at <= now + .5) { const c = q.shift(); if (!dst.destroyed) dst.write(c.b) }
    if (q.length) timer = setTimeout(flush, Math.max(0, q[0].at - now));
  };
  src.on('data', b => {
    stats[dir] += b.length;
    const p = P.on && P.prof && P.prof[dir];
    const now = performance.now();
    let at = now;
    if (p) {
      // serialisation on the narrow link, then the trip itself (with jitter); a loss stalls this chunk for about two
      // round trips (a retransmission) and everything queued behind it
      busy = Math.max(busy, now) + b.length * 8 / p.kbps;
      at = busy + p.ms + Math.random() * p.jit;
      if (Math.random() < p.loss) at += Math.max(200, 4 * p.ms);
    }
    at = Math.max(at, last); last = at;
    q.push({at, b});
    if (!timer) timer = setTimeout(flush, Math.max(0, q[0].at - now));
  });
  src.on('end', () => { const end = () => q.length ? setTimeout(end, 20) : dst.end(); end() });
  src.on('error', () => dst.destroy());
}

export function netem({port = 0, target, prof = null}) {
  const P = {on: false, prof, stats: {down: 0, up: 0}};
  const srv = net.createServer(c => {
    c.setNoDelay(true);
    const s = net.connect(target, '127.0.0.1'); s.setNoDelay(true);
    pipe(c, s, P, 'up', P.stats); pipe(s, c, P, 'down', P.stats);
    c.on('close', () => s.destroy()); s.on('close', () => c.destroy());
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => { P.port = srv.address().port; P.close = () => srv.close(); r(P) }));
}
