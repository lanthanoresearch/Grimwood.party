/* ===== The people on the monster's radar (owner messages 178, 296) =====
   Circles that overlap are one shape: filled once, with a line only round the very edge of all of them together, so it
   never says how many are in there or which of them is the one that moves. Somebody shows again when they come out of it. The
   dead keep their circle like anyone lying still; whoever comes back somewhere else (55-modes respawnH) leaves the one where
   they died behind for a while, or its going would tell. */
const RDR = {c: null, keep: 90};
/* the circle of the life that is over, kept with the new one (replaceEnt) */
function radarKeep(old, e) { if (old && e && !old.mon && !e.mon && !alive(old)) e.mg = {p: old.mz || [old.pos[0], old.pos[2]], r: old.fv || old.fr || 40, t: G.t} }
function radarPeople(c, P, k, H) {
  const L = [], lim = H - 22;
  const add_ = (h, p, fv) => {
    let [x, y] = P([p[0], 0, p[1]]); const d = hypot(x, y); if (d > lim) { x *= lim / d; y *= lim / d }
    /* a pinpoint for someone running, a circle that grows fainter the less it knows */
    L.push({h, x, y, pin: smooth(5, 2, fv), R: d > lim ? clamp(fv * k * .6, 8, 20) : max(9, fv * k), a: lerp(.9, .45, smooth(15, 60, fv))});
  };
  for (const h of hunters()) {
    if (h.mg) { if (G.t - h.mg.t < RDR.keep) add_(null, h.mg.p, max(h.mg.r, 6)); else h.mg = null }
    if (h.out || h.left || h.kst) continue;
    const f = fuzz(h); h.mz = h.mz ? [lerp(h.mz[0], f[0], .12), lerp(h.mz[1], f[1], .12)] : f; h.fv = lerp(h.fv || h.fr, h.fr, .15);
    add_(h, h.mz, h.fv);
  }
  const C = L.filter(q => q.pin < .5), round_ = (g, q, r) => { g.moveTo(q.x + r, q.y); g.arc(q.x, q.y, r, 0, TAU) };
  if (C.length) {
    /* one path for all of them: where they overlap it is filled once */
    c.fillStyle = 'rgba(205,48,28,.24)'; c.beginPath(); for (const q of C) round_(c, q, q.R); c.fill();
    /* the edge: every ring, and then the inside of every circle taken out again */
    if (!RDR.c) { const e = document.createElement('canvas'); e.width = e.height = H * 2; RDR.c = e.getContext('2d') }
    const g = RDR.c; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, H * 2, H * 2); g.setTransform(c.getTransform());
    for (const q of C) { g.fillStyle = 'rgba(232,84,56,' + q.a + ')'; g.beginPath(); round_(g, q, q.R + 1.2); g.fill() }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); for (const q of C) round_(g, q, max(1, q.R - 1.2)); g.fill();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(g.canvas, 0, 0); c.restore();
  }
  for (const q of L) {
    if (!q.h) continue;
    /* running inside somebody else's circle: it cannot be told apart in there */
    const hid = C.some(o => o !== q && hypot(o.x - q.x, o.y - q.y) < o.R); q.h.pv = lerp(q.h.pv ?? (hid ? 0 : 1), hid ? 0 : 1, .3);
    const a = q.pin * q.h.pv; if (a < .02) continue;
    c.globalAlpha = a; c.fillStyle = '#f0583a'; c.beginPath(); c.arc(q.x, q.y, 11, 0, TAU); c.fill(); c.strokeStyle = 'rgba(13,9,7,.8)'; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
  }
}
