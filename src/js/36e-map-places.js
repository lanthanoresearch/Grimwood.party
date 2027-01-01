/* ===== What the map of the area has marked on it (owner message 290) =====
   "Make sure any maps that anybody starts with do happen to show objectives. Like it'll show missions or the beacon or stuff
   like that. Things that don't move for that map."
   So whoever drew the map knew what there is tonight and where: every task and its place, the ways out, the drop zone, where
   people set out and the fires that burn. (Not the old gun crates: finding what lies in one is luck, 40b.) A small plain sign each, and a word. Struck through once it is
   done, as far as whoever holds the map would know: what is found or finished is told to everybody, that a place was empty
   only to whoever searched it. Which places are empty is never on it, and never anything that moves: people, the creature, things
   lying about or carried.
   nightPlaces(): all of it, from the night's own plan (55-modes), the same on every page, also for somebody who came late.
   mapShows(e): what e can read off the map they have on them, [] without one. AI people know the places of the night from
   that, or from their own eyes, and from nowhere else (owner message 289):
     k    'start', 'task', 'drop' (carry it there), 'out' (a way out) or 'fire'
     p    where, [x, y, z];  w: the word on the map ('' none);  n: it in a few words ('the cabin')
     st, i  of a task: its stage (G.mp.S) and its number there;  done: struck through */
const MAP_SEARCH = {fuse: 'FUSES?', part: 'PARTS?', sup: 'SUPPLIES?', pack: 'PACK?', keys: 'KEYS?'};
const MAP_JOB = {case: 'CASE', box: 'BURIED BOX', crate: 'CRATE', gen: 'GENERATOR', valve: 'GAS VALVE', line: 'PHONE LINE', beacon: 'BEACON', fire: 'CAMPFIRE', find: 'SEARCH', take: 'CASE', radio: 'RADIO', car: 'CAR'};
const MAP_ROAM = 3;   // the public game goes on for ever: its map has the task there is now, and so many of the last ones, struck through
const MAP_FIX = [[/radio|call for/, 'RADIO'], [/generator/, 'GENERATOR'], [/telephone/, 'PHONE LINE'], [/valve/, 'GAS VALVE'], [/dig/, 'BURIED BOX'], [/beacon/, 'BEACON'], [/\bcar\b/, 'CAR'], [/truck/, 'TRUCK'], [/engine/, 'ENGINE']];   // (by what there is to do there: 55-modes, 55b goalJobs)
const mapWord = (S, x) => x.j ? MAP_JOB[x.j] || 'CASE' : x.k == 'search' ? MAP_SEARCH[S.what] || 'SEARCH' : x.k == 'fire' ? 'LIGHT FIRE' : x.dp ? 'DROP-OFF' : x.k == 'reach' ? S.esc ? 'WAY OUT' : 'FLARES' : x.k == 'board' ? S.veh == 'car' ? 'CAR' : 'TRUCK'
  : (MAP_FIX.find(q => q[0].test(x.w || '')) || [0, 'FIX'])[1];
/* that a place was searched and empty (d 2): only whoever looked knows. Kept on every page, by who it was (modeFx 'empty') */
function mapEmpty(i, id) { const D = G.md; if (D && id != null) (D.em ||= {})[D.st + '|' + i] = id }
function nightPlaces(e) {
  const L = [], D = G.md, P = G.mp, seen = []; if (!G.setup) return L;
  const add_ = (k, p, w, n, o) => { L.push({k, p, w, n, done: false, ...o}); return L[L.length - 1] };
  if (D && P) {
    curStage(); const roam = modeId() == 'roam';
    P.S.forEach((S, st) => {
      if (S.Z) add_('drop', S.Z, 'DROP ZONE', 'the drop zone', {st, i: -1});
      if (!S.T || roam && (st > D.st || st < D.st - MAP_ROAM)) return;
      S.T.forEach((x, i) => {
        if (x.k == 'piece') return;   // (what somebody dropped is on no map)
        const d = D.d[i], done = st < D.st || st == D.st && (d == 1 || d == 2 && !!e && (D.em || {})[st + '|' + i] === e.id), out = x.k == 'board' || x.k == 'reach' && !!S.esc;
        /* what is fixed, started and left from one spot is one place with one word on it, done when all of it is */
        const was = !roam && seen.find(q => q.k == (out ? 'out' : 'task') && dist2(q.p, x.p) < 1.5 || q.k == 'task' && out && dist2(q.p, x.p) < 1.5);
        if (was && was.st != st) { if (was.done) Object.assign(was, {st, i, done}); if (out) { was.k = 'out'; was.w = mapWord(S, x) } return }
        seen.push(add_(out ? 'out' : 'task', x.p, mapWord(S, x), x.nm || 'there', {st, i, done}));
      });
    });
  }
  const free = p => !L.some(q => dist2(q.p, p) < 7);
  add_('start', [-4.2, terrainH(-4.2, 0), 0], 'START', 'where you set out');
  for (const r of REGL) if (r.t == 'camp' && r.S && (coldOn() || !r.cold && hsh(r.i, r.j, 77) < .7)) { const p = fireP(r); if (free(p)) add_('fire', p, 'FIRE', 'a campfire') }
  for (const p of PLIGHTS) if (p.fire) { const q = [p.x, p.y, p.z]; if (free(q)) add_('fire', q, 'FIRE', 'a fire') }
  return L;
}
/* the map somebody has on them: in a hand, open or folded */
const mapOn = e => mapHeld(e) && G.phase != 'menu';
const mapShows = e => mapOn(e) ? nightPlaces(e) : [];

/* ---------- on the sheet ----------
   In the same ink and hand as the rest of it, over the land (36d mapTex puts it on). V: what c covers, u: px of a line of 1; keep: boxes
   [x, y, w, h] where nothing may be written */
function mapMark(c, k, x, y, u) {
  const pen = (P, w) => inkPen(c, P, w * u, 0, 0, x + P[0]), ring = (r, w) => { const P = []; for (let i = 0; i <= 18; i++) { const a = -2 + i / 18 * (TAU + .35), q = r * u * (1 + .03 * sin(a * 3 + x)); P.push(x + cos(a) * q, y + sin(a) * q) } inkPen(c, inkCurve(P, 3), w * u, 4 * u, 6 * u, 3) }, at = L => L.map((v, i) => (i & 1 ? y : x) + v * u);
  if (k == 'task') ring(8.6, 1.7);
  else if (k == 'rare') { const q = RARE_R * c.canvas.width / MAP_V.w / u; ring(q, 1.3); ring(q * .94, 1) }   // (as wide on the land as it says: 39q)
  else if (k == 'drop') { for (const P of [[-7.5, -7.5, 7.5, -7.2], [7.5, -7.5, 7.2, 7.5], [7.5, 7.5, -7.5, 7.2], [-7.5, 7.5, -7.2, -7.5]]) pen(at(P), 1.9); pen(at([-4, -4, 4, 4]), 1.5); pen(at([4, -4, -4, 4]), 1.5) }
  else if (k == 'out') { ring(8.6, 1.7); pen(at([-5, 0, 5.4, 0]), 1.9); pen(at([1, -4.2, 5.6, 0, 1, 4.2]), 1.9) }
  else if (k == 'start') { pen(at([-3, 7, -3, -7.5]), 1.7); c.moveTo(...at([-3, -7.5])); c.lineTo(...at([6.5, -4.2])); c.lineTo(...at([-3, -1])); c.closePath() }
  else if (k == 'fire') { const P = inkCurve(at([0, 4, -3.4, 2, -3, -1.4, -.6, -3.4, -.4, -7, 2.6, -3.6, 3.6, -.2, 3, 2.6, 0, 4]), 4); pen(P, 1.3); pen(at([-4.4, 5.6, 4.4, 5]), 1.4) }
}
const MAP_R = {rare: 9.5, task: 9.5, out: 9.5, drop: 9.5, start: 8.5, fire: 7}, MAP_H = {rare: 8.4, task: 9, out: 9, drop: 9, start: 8.4, fire: 7.6};
function mapPlaces(c, V, u, L, keep = []) {
  const n = c.canvas.width, s = n / V.w, B = keep.map(b => [...b]), e_ = 12 * u, over = (b, q) => b[0] < q[0] + q[2] && q[0] < b[0] + b[2] && b[1] < q[1] + q[3] && q[1] < b[1] + b[3], hit = b => b[0] < e_ || b[1] < e_ || b[0] + b[2] > n - e_ || b[1] + b[3] > n - e_ || B.some(q => over(b, q));
  /* where there are fires everywhere (A lot of places, 20c) the little flame says it: smaller, and the word is not written fifty times */
  const lots = L.filter(q => q.k == 'fire').length > 24, uF = q => lots && q.k == 'fire' ? .7 * u : u;
  /* tasks first: theirs is the place and the word that must be there */
  const o = ['task', 'out', 'drop', 'start', 'rare', 'fire'], M = L.map(q => ({q, x: (q.p[0] - V.x0) * s, y: (q.p[2] - V.z0) * s, r: q.k == 'rare' ? RARE_R * s : MAP_R[q.k] * uF(q)})).filter(m => isFinite(m.x + m.y)).sort((a, b) => o.indexOf(a.q.k) - o.indexOf(b.q.k)), out = [];
  for (const m of M) { const b = [m.x - m.r, m.y - m.r, 2 * m.r, 2 * m.r]; if (m.q.k == 'fire' && hit(b)) continue; if (m.q.k != 'rare') B.push(b); out.push(m) }   // (a wide ring is no sign: words may stand in it)
  /* the words: right beside their sign where there is room, else further off with a line to it. No word on another, none on a sign, and no
     line through a word. Who has the least room round them chooses first, what is
     done last. If nothing is free, the line may go over a sign */
  const W = [], room = m => out.filter(a => a.q.k != 'fire' && hypot(a.x - m.x, a.y - m.y) < 60 * u).length;
  for (const m of [...out].sort((a, b) => (a.q.k == 'fire') - (b.q.k == 'fire') || a.q.done - b.q.done || room(b) - room(a))) {
    const {q, x, y, r} = m, h = m.h = MAP_H[q.k] * u, w = m.w = inkWide(q.w, h); m.at = null; if (!q.w || lots && q.k == 'fire') continue;
    for (const f of q.k == 'fire' ? [0] : [0, 10, 20, 32, 46, 62, 80, 100, 125, 150, 180, -20, -46, -80, -125, -170, -210]) {
      const f_ = abs(f), no = f < 0 ? W : B;
      for (let i = 0; i < 24 && !m.at; i++) {
        const a = (i & 1 ? -1 : 1) * ((i + 1) >> 1) * PI / 12, C = cos(a), S_ = sin(a), d = r + (3 + f_) * u, X = x + C * d + (C - 1) / 2 * w, Y = y + S_ * d + (S_ - 1) / 2 * h, b = [X - 2 * u, Y - 2 * u, w + 4 * u, h + 4 * u]; if (hit(b)) continue;
        /* the line to it, a little box at every few steps */
        const T = [], x1 = clamp(x, X, X + w), y1 = clamp(y, Y - u, Y + h + u), l = hypot(x1 - x, y1 - y) || 1; if (f) for (let t = r; t < l; t += 2.5 * u) T.push([x + (x1 - x) / l * t - u, y + (y1 - y) / l * t - u, 2 * u, 2 * u]);
        if (T.some(t => no.some(k => !(x > k[0] && x < k[0] + k[2] && y > k[1] && y < k[1] + k[3]) && over(t, k)))) continue;
        m.at = [X, Y]; if (f) m.li = [x + (x1 - x) / l * r, y + (y1 - y) / l * r, x1, y1]; B.push(b, ...T); W.push(b);
      }
      if (m.at) break;
    }
  }
  /* clean paper round all of it first, then the ink, so that no sign wipes out part of the next */
  c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = PAPER; c.fillStyle = INK;
  const go = m => { const {q, x, y} = m; c.beginPath(); mapMark(c, q.k, x, y, uF(q)); if (m.at) inkWrite(c, q.w, m.at[0], m.at[1], m.h, 1.55 * u, x | 0); if (m.li) inkPen(c, m.li, u) };
  c.lineWidth = 4.6 * u; c.globalAlpha = .94; for (const m of out) { go(m); c.stroke() } c.globalAlpha = 1;
  for (const m of out) {
    go(m); c.fill(); if (!m.q.done) continue; const {x, y, r, h, w, at} = m;
    c.beginPath(); inkPen(c, [x - r * .95, y + r * .8, x + r * .1, y, x + r * .95, y - r * .85], 1.9 * u, 2 * u, 5 * u, 1); inkPen(c, [x - r * .9, y - r * .8, x, y + r * .05, x + r * .9, y + r * .8], 1.8 * u, 3 * u, 4 * u, 2);
    if (at) inkPen(c, [at[0] - 3 * u, at[1] + h * .62, at[0] + w * .5, at[1] + h * .45, at[0] + w + 3 * u, at[1] + h * .5], 1.6 * u, 3 * u, 6 * u, 4); c.fill();
  }
  c.restore(); return out;
}
