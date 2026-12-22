/* ===== The monster's map (docs/work/monsters.md, DESIGN "Monster quality") =====
   A small round map turned with the view. People on it are never points, only areas: a big circle for someone
   keeping still, a smaller one for someone walking, nearly a dot for someone running (50-ai fuzz). Anyone off the
   map shows as an arrow at its edge, pointing to where they roughly are, with a wide arc for the general area,
   so the monster is not hunting the whole woods but gets a fair hint.
   A roar (either monster) narrows every circle for a while: the woods go quiet and still and it hears better.
   A scream, a shout or a shot shrinks that person's circle for a few seconds (46d-screams, 50-ai fuzz). The Pale One also sees where loud
   sounds came from, as rings on its map. */
const MMAP = {R: 150, pings: []};
/* how much the circles shrink after a roar: down to 62% for seven seconds, easing back over four */
function mapShrink(m) { const a = G.t - (m && m.roarMap != null ? m.roarMap : -99); return a < 0 || a > 11 ? 1 : 1 - .38 * (a < 7 ? 1 : smooth(11, 7, a)) }
/* sound events (87c-echo wraps fxHook) */
function mapEv(e) {
  if (!G.ents || G.phase == 'menu') return;
  const by = e.id != null ? G.ents.find(x => x.id === e.id) : null;
  if (e.type == 'snd' && e.n == 'roar' && by && by.mon) by.roarMap = G.t;
  /* the Pale One: where a sound came from, as a ring on the map (loud ones from far, footsteps from near) */
  const me = G.me;
  if (!isPale(me) || !alive(me) || !e.p || by && by.mon) return;
  const r = e.type == 'shot' ? 400 : e.type != 'snd' ? 0 : e.n == 'step' ? ((e.v ?? 1) < .25 ? 0 : (e.v ?? 1) < .7 ? 34 : 70) : (PALE_LOUD[e.n] || 0) * 1.3;
  const d = dist(e.p, me.pos);
  if (!r || d > r) return;
  const j = d * .03, a = random() * TAU;
  MMAP.pings.push({p: [e.p[0] + cos(a) * j, e.p[2] + sin(a) * j], t: G.t, k: e.type == 'shot' ? 1 : e.n == 'step' ? 0 : 2});
  if (MMAP.pings.length > 24) MMAP.pings.shift();
}
function drawMap(me) {
  const c = mapC, S = 392, H = S / 2, R = MMAP.R, k = (H - 14) / R, lim = H - 24, sh = mapShrink(me);
  c.clearRect(0, 0, S, S); c.save();
  /* the disc: dark, a little lighter toward the middle, faint range rings */
  c.beginPath(); c.arc(H, H, H - 4, 0, TAU);
  const g = c.createRadialGradient(H, H, 10, H, H, H); g.addColorStop(0, 'rgba(18,22,17,.82)'); g.addColorStop(1, 'rgba(6,8,6,.86)'); c.fillStyle = g; c.fill(); c.clip();
  c.strokeStyle = 'rgba(200,190,160,.07)'; c.lineWidth = 1.5; for (const q of [50, 100]) { c.beginPath(); c.arc(H, H, q * k, 0, TAU); c.stroke() }
  c.translate(H, H); c.rotate(PI + IN.yaw);
  const P = p => [(p[0] - me.pos[0]) * k, (p[2] - me.pos[2]) * k];
  /* clearings and the places in the woods (lit lamps and fires glow) */
  for (const r of REGL) {
    const cl = RT[r.t].clr; if (!cl) continue;
    const [x, y] = P([r.x, 0, r.z]); if (hypot(x, y) > H + 60) continue;
    c.fillStyle = 'rgba(120,130,96,.15)'; c.beginPath(); c.arc(x, y, cl * k, 0, TAU); c.fill();
    if (r.S) { c.save(); c.translate(x, y); c.rotate(-r.yaw); c.fillStyle = r.t == 'lamp' || r.t == 'camp' && campLit(r) ? '#d9a24c' : '#8b8876'; r.t == 'barn' ? c.fillRect(-6, -9, 12, 18) : r.t == 'wreck' ? c.fillRect(-3, -6, 6, 12) : (c.beginPath(), c.arc(0, 0, 5, 0, TAU), c.fill()); c.restore() }
  }
  /* weapons and gear lying about */
  c.strokeStyle = '#cfc9b8'; c.lineWidth = 2;
  for (const i of G.items) if (/fork|axe|shotgun|revolver|nvg|helm/.test(i.k)) { const [x, y] = P(i.p); if (hypot(x, y) < H) { c.beginPath(); c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.moveTo(x + 5, y - 5); c.lineTo(x - 5, y + 5); c.stroke() } }
  /* the Pale One: rings where sounds came from */
  MMAP.pings = MMAP.pings.filter(q => G.t - q.t < 2.2);
  for (const q of MMAP.pings) {
    const a = (G.t - q.t) / 2.2; let [x, y] = P([q.p[0], 0, q.p[1]]); const d = hypot(x, y);
    if (d > lim) { x *= lim / d; y *= lim / d }
    c.strokeStyle = q.k == 1 ? `rgba(255,214,160,${.9 * (1 - a)})` : `rgba(190,225,255,${.85 * (1 - a)})`; c.lineWidth = 2.5;
    c.beginPath(); c.arc(x, y, 4 + a * (q.k == 1 ? 34 : 22), 0, TAU); c.stroke();
  }
  /* people: an area each; off the map, an arrow at the edge and an arc for the general direction */
  for (const h of hunters()) {
    if (!alive(h) || h.kst) continue;
    const f = fuzz(h); h.mz = h.mz ? [lerp(h.mz[0], f[0], .12), lerp(h.mz[1], f[1], .12)] : f;
    let [x, y] = P([h.mz[0], 0, h.mz[1]]); const d = hypot(x, y), dw = d / k;
    h.fv = lerp(h.fv || h.fr, h.fr, .15);
    const rw = h.fv * sh * (1.2 + dw / 260);                       // bigger and vaguer the further off they are
    c.lineWidth = 2;
    if (d <= lim) {
      /* a pinpoint for someone running, a circle that grows fainter the less it knows */
      const pin = smooth(5, 2, h.fv);
      if (pin < 1) {
        c.globalAlpha = 1 - pin; c.fillStyle = 'rgba(205,48,28,.22)'; c.strokeStyle = `rgba(232,84,56,${lerp(.9, .45, smooth(15, 60, h.fv))})`;
        c.beginPath(); c.arc(x, y, max(9, rw * k), 0, TAU); c.fill(); c.stroke();
      }
      if (pin > 0) { c.globalAlpha = pin; c.fillStyle = '#f0583a'; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); c.strokeStyle = 'rgba(13,9,7,.8)'; c.stroke() }
      c.globalAlpha = 1;
    } else {
      const a = atan2(y, x), w = clamp(Math.atan(rw / max(dw, 1)), .1, .55), ex = cos(a) * lim, ey = sin(a) * lim;
      c.strokeStyle = 'rgba(232,84,56,.5)'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, lim + 9, a - w, a + w); c.stroke();
      c.save(); c.translate(ex, ey); c.rotate(a); c.fillStyle = 'rgba(240,96,64,.95)';
      c.beginPath(); c.moveTo(14, 0); c.lineTo(-4, -10); c.lineTo(1, 0); c.lineTo(-4, 10); c.closePath(); c.fill(); c.restore();
    }
  }
  fenced('mode map', () => modeMap(c, P, H));                         // the mode's own places (55-modes)
  c.restore();
  /* you, and the rim: orange while your sight is on, pulsing red while a roar has the woods holding their breath */
  c.fillStyle = '#f1ead9'; c.beginPath(); c.moveTo(H, H - 11); c.lineTo(H + 7, H + 8); c.lineTo(H, H + 4); c.lineTo(H - 7, H + 8); c.fill();
  const ro = sh < .999 ? (1 - sh) / .38 : 0;
  c.strokeStyle = ro > 0 ? `rgba(220,50,30,${.45 + .4 * ro * (.6 + .4 * sin(G.t * 6))})` : me.pow > 0 ? '#e8692b' : 'rgba(236,229,214,.22)';
  c.lineWidth = ro > 0 || me.pow > 0 ? 5 : 2; c.beginPath(); c.arc(H, H, H - 4, 0, TAU); c.stroke();
}
