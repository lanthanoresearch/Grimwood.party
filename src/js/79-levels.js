/* ===== Levels (owner message 370; docs/work/levels.md) =====
   Newcomer ... Tracker ... Legend, from three things: how often somebody wins, how many games they have played, and the mode
   they play most (its games count twice in the win rate, and its name stands beside the level: "Tracker, Hunt").
   Every level has a least number of games and a least win rate. A handful of games says little, so the win rate starts out as an
   ordinary one and only the games themselves move it.
   One function works it out (levelOf), for the lobby, the profile and the tests. The totals {n, s, k, m, g, v, md} are the server's
   (server/social.js stOf and statAdd do the same as levelSt and levelAdd; scripts/test-levels.mjs compares them):
   n nights, s survived, k kills as the monster, m nights as the monster; g games with a winner, v how many of them were won,
   md the same two for each mode {hunt: {n, v}}. */

/* name, games at least, win rate at least */
const LEVELS = [
  ['Newcomer', 0, 0],
  ['Wanderer', 5, 0],
  ['Woodsman', 15, .15],
  ['Tracker', 35, .30],
  ['Nightwatch', 70, .38],
  ['Survivor', 120, .45],
  ['Old Hand', 200, .52],
  ['Legend', 350, .58],
];
const LEVEL_MID = .4, LEVEL_PULL = 20;   // everybody starts as if they had won 40 % of 20 games
const LEVEL_MODE = 3;                    // so many games in a mode before it is somebody's own
const LEVEL_KILLS = 2;                   // nights before wins were counted: so many kills as the monster are one win
/* the modes, as short as they stand beside a level */
const LEVEL_MODES = {classic: 'Last standing', night: 'Survive', hunt: 'Hunt', reach: 'Escape', obj: 'Objectives'};

/* totals from anywhere (an old page, an old server, another player): whole numbers, never more wins than games. Totals from before
   wins were counted: the nights survived are the wins, and as the monster every two kills, one win a night at most */
function levelSt(st) {
  const ob = v => v && typeof v == 'object' && !Array.isArray(v) ? v : {}, c = v => { v = Math.floor(+v); return Number.isFinite(v) ? Math.max(0, Math.min(1e9, v)) : 0 };
  st = ob(st);
  const o = {n: c(st.n), s: c(st.s), k: c(st.k), m: c(st.m), g: 0, v: 0, md: {}}, least = Math.min;
  if (st.g == null) {
    const s = least(o.s, o.n), m = least(st.m == null ? o.n - s : o.m, o.n - s);
    o.g = o.n; o.v = s + least(m, Math.floor(o.k / LEVEL_KILLS));
  } else { o.g = least(c(st.g), o.n); o.v = least(c(st.v), o.g) }
  let left = o.g, won = o.v;   // (nor more games in the modes than there were)
  for (const [k, x] of Object.entries(ob(st.md)).slice(0, 12)) {
    if (!/^[a-z]{2,12}$/.test(k) || !left) continue;
    const n = least(c(ob(x).n), left), v = least(c(ob(x).v), n, won); if (!n) continue;
    o.md[k] = {n, v}; left -= n; won -= v;
  }
  return o;
}
/* one night more. d.v: 1 won, 0 not, -1 nobody could win it (no monster); missing: from a page that did not know yet. d.mo: the mode */
function levelAdd(st, d) {
  const o = levelSt(st), v = d.v == null ? (d.s || d.m && d.k >= LEVEL_KILLS ? 1 : 0) : +d.v;
  o.n++; o.s += d.s ? 1 : 0; o.k += +d.k || 0; o.m += d.m ? 1 : 0;
  if (v < 0) return o;
  o.g++; o.v += v ? 1 : 0;
  const had = Object.hasOwn(o.md, d.mo);
  if (/^[a-z]{2,12}$/.test(d.mo || '') && (had || Object.keys(o.md).length < 12)) { const x = o.md[d.mo] = had ? o.md[d.mo] : {n: 0, v: 0}; x.n++; x.v += v ? 1 : 0 }
  return o;
}
/* the mode played most, once it is more than a try or two: {k, name, n, v}, else null */
function levelMode(o) {
  let b = null; for (const k in LEVEL_MODES) { const x = o.md[k]; if (x && x.n >= LEVEL_MODE && (!b || x.n > b.n || x.n == b.n && x.v > b.v)) b = {k, name: LEVEL_MODES[k], n: x.n, v: x.v} }
  return b;
}
/* somebody's level: {i, name, tag (with the mode), g, v, pct (0 to 100, null before the first game), mode, next, need: {g, w, short, rate}}.
   need: play g more games and win w of them. It is made of a pace somebody can keep: never more than two wins in three */
function levelOf(st) {
  const o = levelSt(st), mode = levelMode(o), g = o.g + (mode ? mode.n : 0) + LEVEL_PULL, v = o.v + (mode ? mode.v : 0) + LEVEL_MID * LEVEL_PULL;
  const has = (i, dg = 0, dv = 0) => o.g + dg >= LEVELS[i][1] && (v + dv) / (g + dg) >= LEVELS[i][2] - 1e-9;
  let i = 0; while (i + 1 < LEVELS.length && has(i + 1)) i++;
  let need = null;
  if (i + 1 < LEVELS.length) {
    const t = LEVELS[i + 1][2], wins = n => Math.max(0, Math.ceil(t * (g + n) - v - 1e-9), Math.ceil((t * (g + 2 * n) - v) / 2 - 1e-9));   // (true whether they play their own mode, which counts twice, or others)
    let n = Math.max(1, LEVELS[i + 1][1] - o.g); while (n < 1e5 && wins(n) > Math.ceil(n * 2 / 3)) n++;
    const all = Math.max(o.g, LEVELS[i + 1][1]);   // rate: of so many games in all, with the start everybody has taken in
    need = {g: n, w: wins(n), short: all - o.g, rate: Math.ceil(100 * (t * (all + LEVEL_PULL) - LEVEL_MID * LEVEL_PULL) / all - 1e-9)};
  }
  return {i, name: LEVELS[i][0], tag: LEVELS[i][0] + (mode ? ', ' + mode.name : ''), g: o.g, v: o.v, pct: o.g ? Math.round(100 * o.v / o.g) : null, mode, next: need ? LEVELS[i + 1][0] : '', need};
}
/* what is missing to the next level, in a few plain words */
function levelNext(L) {
  if (!L.need) return 'The highest level there is.';
  const {g, w, short, rate} = L.need, far = w && g > 60;   // (a long way: what the level takes, not a sum)
  if (far) return 'Next: ' + L.next + '. ' + (short ? 'It takes ' + (L.g + short) + ' games, at least ' + rate + '% of them won.' : 'Win more often: at least ' + rate + '% of all your games.');
  return 'Next: ' + L.next + '. ' + (!w ? 'Play ' + g + ' more ' + (g == 1 ? 'game.' : 'games.') : g == 1 ? 'Win your next game.' : 'Win ' + w + ' of your next ' + g + ' games.');
}

/* who won a night, for the totals: 1 this player did, 0 they did not, -1 nobody could (no monster in it, or everyone's line was gone).
   A person wins when they are alive at the end of a night that went well for the people: dawn, the last ones standing, the monster
   dead or gone. In Escape and Objectives they have to be out (or the monster dead); in Hunt every hunter wins when it dies, also one
   who is down just then. The monster wins when it is alive at the end and nobody got away, the hunt ran out, or it got at least half
   of the people (its share, with two of them). Leaving early is never a win */
function nightWin(R, id) {
  const p = R.P.find(p => p.id == id), m = R.M.find(m => m.id == id), mo = R.md && R.md.m;
  if (!R.M.length || R.w == 'away' || mo == 'roam' || !p && !m) return -1;
  if (m) return !m.ok || m.lv ? 0 : ['monster', 'time', 'lost'].includes(R.w) || (m.k || 0) * 2 * R.M.length >= R.P.length && R.P.length ? 1 : 0;
  if (p.how == 'left' || ['monster', 'time', 'lost'].includes(R.w)) return 0;
  return (R.w == 'esc' ? p.out : R.w == 'people' && mo == 'hunt' || p.ok) ? 1 : 0;
}
