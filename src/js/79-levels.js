/* ===== Levels (owner messages 370, 372; docs/work/levels.md) =====
   How good somebody is, for telling people who they are; it changes nothing in the game. A level as a hunter and one as the monster,
   and under each one for every mode they play. All of it comes from the table here: the server (server/social.js) only counts what
   happened, night by night, so a number can be changed later and every account is right again.

   The score, 0 to 100, is the average of the points of somebody's games in that role: */
const LV_PTS = {
  /* a hunter */
  h: {won: 60,    // winning is what a game is about: most of the points
    alone: 50,    // won with nobody else there: AI is easier than people, so good at most, however many. Nothing else counts then
    more: 20,     // lived through it on one life: with unlimited lives nearly everybody is alive at the end
    part: 20},    // did something for it: hit the monster three times, dressed or helped up somebody, or did a task. Hiding is not all there is
  /* the monster */
  m: {won: 50,    // (less than a hunter's: getting half of them is a win already, and is counted again in the next line)
    alone: 50,
    more: 20,     // got at least half of the people
    part: 30},    // got all of them: rare, and what the best do
};
const LV_FEW = 5;                    // fewer games than this in a role or a mode say nothing yet: no level at all
const LV_START = 35, LV_PULL = 10;   // everybody starts with 10 ordinary games of 35 points, so a few lucky ones move it a little
/* games at least, score at least, modes with LV_FEW games at least (only for the level of the whole role: one mode over and over is that
   mode's level, not everything there is to a hunter); the word for it, and the names. The games double, about: the higher, the surer */
const LEVELS = [
  [5, 0, 0, 'Struggling', 'Lost Camper', 'Cub'],
  [5, 26, 0, 'Learning', 'Camper', 'Prowler'],
  [10, 34, 0, 'Fair', 'Scout', 'Stalker'],
  [20, 42, 0, 'Good', 'Tracker', 'Predator'],
  [40, 50, 0, 'Very good', 'Survivor', 'Slayer'],
  [80, 58, 2, 'Great', 'Veteran', 'Terror'],
  [150, 66, 3, 'One of the best', 'Legend', 'Nightmare'],
];
const LV_ROLE = {h: 'hunter', m: 'monster'};
/* the modes, as short as they stand beside a level */
const LEVEL_MODES = {night: 'Survive', reach: 'Escape', obj: 'Objectives', hunt: 'Hunt', classic: 'Last standing'};
const LV_MO = /^[a-z]{2,12}$/;
const LEVEL_KILLS = 2;               // nights before wins were counted: so many kills as the monster are one win (the old totals, g and v)

/* ---------- the totals ----------
   n nights, s survived, k kills as the monster, m nights as the monster; g games with a winner, v how many of them were won, md the same
   two for each mode. rl, since message 372: {c: [n, s, m, k, g] the same since then (what is more than that is from before), h: {mode:
   [games, won, won alone, more, part]} as a hunter, m: the same as the monster}. The server's stOf, rlOf and statAdd do the same as
   levelSt, levelRl and levelAdd here (scripts/test-levels.mjs compares them). */
const lvOb = v => v && typeof v == 'object' && !Array.isArray(v) ? v : {}, lvInt = v => { v = Math.floor(+v); return Number.isFinite(v) ? Math.max(0, Math.min(1e9, v)) : 0 };
/* totals from anywhere (an old page, an old server, another player): whole numbers, never more wins than games. Totals from before
   wins were counted: the nights survived are the wins, and as the monster every two kills, one win a night at most */
function levelSt(st) {
  const ob = lvOb, c = lvInt, least = Math.min;
  st = ob(st);
  const o = {n: c(st.n), s: c(st.s), k: c(st.k), m: c(st.m), g: 0, v: 0, md: {}, rl: levelRl(st.rl)};
  if (st.g == null) {
    const s = least(o.s, o.n), m = least(st.m == null ? o.n - s : o.m, o.n - s);
    o.g = o.n; o.v = s + least(m, Math.floor(o.k / LEVEL_KILLS));
  } else { o.g = least(c(st.g), o.n); o.v = least(c(st.v), o.g) }
  let left = o.g, won = o.v;   // (nor more games in the modes than there were)
  for (const [k, x] of Object.entries(ob(st.md)).slice(0, 12)) {
    if (!LV_MO.test(k) || !left) continue;
    const n = least(c(ob(x).n), left), v = least(c(ob(x).v), n, won); if (!n) continue;
    o.md[k] = {n, v}; left -= n; won -= v;
  }
  return o;
}
function levelRl(rl) {
  rl = lvOb(rl); const A = v => Array.isArray(v) ? v : [], o = {c: [0, 1, 2, 3, 4].map(i => lvInt(A(rl.c)[i])), h: {}, m: {}};
  for (const r of ['h', 'm']) for (const [k, x] of Object.entries(lvOb(rl[r])).slice(0, 12)) {
    const n = lvInt(A(x)[0]); if (!LV_MO.test(k) || !n) continue;
    const v = Math.min(n, lvInt(x[1])), a = Math.min(v, lvInt(x[2])); o[r][k] = [n, v, a, Math.min(n - a, lvInt(x[3])), Math.min(n - a, lvInt(x[4]))];
  }
  return o;
}
/* one night more. d.v: 1 won, 0 not, -1 nobody could win it (no monster); missing: from a page that did not know yet. d.mo: the mode.
   d.a: 1 with nobody else there, d.l, d.e: more and part (above), d.c 0: no game for the levels (nightRole says all four) */
function levelAdd(st, d) {
  const o = levelSt(st), v = d.v == null ? (d.s || d.m && d.k >= LEVEL_KILLS ? 1 : 0) : +d.v, c = o.rl.c;
  o.n++; o.s += d.s ? 1 : 0; o.k += +d.k || 0; o.m += d.m ? 1 : 0;
  const named = LV_MO.test(d.mo || '');   // (from a page that does not say the mode: like an earlier night)
  if (named) { c[0]++; c[1] += d.s ? 1 : 0; c[2] += d.m ? 1 : 0; c[3] += +d.k || 0 }
  if (v < 0) return o;
  o.g++; o.v += v ? 1 : 0; if (named) c[4]++;
  const room = q => named && (Object.hasOwn(q, d.mo) || Object.keys(q).length < 12);
  if (room(o.md)) { const x = o.md[d.mo] = Object.hasOwn(o.md, d.mo) ? o.md[d.mo] : {n: 0, v: 0}; x.n++; x.v += v ? 1 : 0 }
  const q = o.rl[d.m ? 'm' : 'h'];
  if (d.c !== 0 && room(q)) {
    const x = q[d.mo] = Object.hasOwn(q, d.mo) ? q[d.mo] : [0, 0, 0, 0, 0], a = d.a == null || !!d.a;   // (a page that does not say: as if alone)
    x[0]++; x[1] += v ? 1 : 0; if (a) x[2] += v ? 1 : 0; else { x[3] += d.l ? 1 : 0; x[4] += d.e ? 1 : 0 }
  }
  return o;
}
/* the mode played most, once it is more than a try or two: {k, n, v}, else null (what pages and hosts from before 372 show) */
function levelMode(o) {
  let b = null; for (const k in LEVEL_MODES) { const x = o.md[k]; if (x && x.n >= 3 && (!b || x.n > b.n || x.n == b.n && x.v > b.v)) b = {k, n: x.n, v: x.v} }
  return b;
}
/* what is from before the roles were counted apart. As a hunter it is true and used: the nights, and those lived through (they count like
   nights won alone, as nobody knows any more who was there). As the monster nobody wrote down which were won: only said, never counted */
function levelOld(st) {
  const o = levelSt(st), c = o.rl.c, m = Math.max(0, o.m - c[2]), h = Math.max(0, Math.min(o.g - c[4], o.n - c[0]) - m);
  return {h, s: Math.min(h, Math.max(0, o.s - c[1])), m, k: m ? Math.max(0, o.k - c[3]) : 0};
}

/* ---------- a level ----------
   Of a role ('h', 'm'), or of one mode in it: {role, mode, n, v, pct (null before the first game), i (-1: too early to tell), left (games
   until there is one), name, say ('Good hunter'), score, next, need: {g, score, modes}} (need: what the next one takes in all) */
function levelOf(st, role, mode) {
  const o = levelSt(st), Q = o.rl[role], T = mode ? [Q[mode]].filter(Boolean) : Object.values(Q), x = [0, 0, 0, 0, 0], P = LV_PTS[role];
  for (const t of T) t.forEach((v, i) => x[i] += v);
  if (!mode && role == 'h') { const q = levelOld(st); x[0] += q.h; x[1] += q.s; x[2] += q.s }
  const [n, v, a, l, e] = x, score = Math.floor((P.won * (v - a) + P.alone * a + P.more * l + P.part * e + LV_START * LV_PULL) / (n + LV_PULL) + 1e-9);
  const many = T.filter(t => t[0] >= LV_FEW).length, has = L => n >= L[0] && score >= L[1] && (mode || many >= L[2]);
  const L = {role, mode: mode || '', n, v, pct: n ? Math.round(100 * v / n) : null, i: -1, left: Math.max(0, LV_FEW - n), name: '', say: '', score, many, next: '', need: null};
  while (L.i + 1 < LEVELS.length && has(LEVELS[L.i + 1])) L.i++;
  const at = LEVELS[L.i], up = LEVELS[L.i + 1], nm = role == 'm' ? 5 : 4;
  if (at) { L.name = at[nm]; L.say = at[3] + ' ' + LV_ROLE[role] + (L.i == LEVELS.length - 1 ? 's' : '') }
  if (at && up) { L.next = up[nm]; L.need = {g: up[0], score: up[1], modes: mode ? 0 : up[2]} }
  return L;
}
/* what is missing to the next level, in a few plain words */
function levelNext(L) {
  if (L.i < 0) return 'Too early to tell. ' + L.left + ' more ' + (L.left == 1 ? 'game.' : 'games.');
  if (!L.need) return 'The highest level there is.';
  const {g, score, modes} = L.need, W = [];
  if (L.n < g) W.push(g + ' games');
  if (L.score < score) W.push('a score of ' + score);
  if (L.many < modes) W.push(LV_FEW + ' games in each of ' + modes + ' modes');
  return 'Next: ' + L.next + ', at ' + (W.length > 2 ? W[0] + ', ' + W[1] + ' and ' + W[2] : W.join(' and ')) + '.';
}
/* the one that stands beside a name: for this role in this mode, else for the role, else the one with the most games behind it */
function levelFor(st, role, mode) {
  const L = role ? [mode && levelOf(st, role, mode), levelOf(st, role)] : [];
  return [...L, ...[levelOf(st, 'h'), levelOf(st, 'm')].sort((a, b) => b.n - a.n)].find(l => l && l.i >= 0) || null;
}
function levelTag(st, role, mode) {
  const L = levelFor(st, role, mode);
  return L ? L.name + ', ' + LV_ROLE[L.role] + (L.mode ? ' (' + LEVEL_MODES[L.mode] + ')' : '') : levelSt(st).n < LV_FEW ? 'New player' : 'Too early to tell';
}

/* who won a night, for the totals: 1 this player did, 0 they did not, -1 nobody could (no monster in it, or everyone's line was gone).
   A person wins when they are alive at the end of a night that went well for the people: dawn, the last ones standing, the monster
   dead or gone. In Escape and Objectives they have to be out (or the monster dead); in Hunt every hunter wins when it dies, also one
   who is down just then. The monster wins when it is alive at the end and nobody got away, the hunt ran out, or it got at least half
   of the people (its share, with two of them). Leaving early is never a win */
function nightWin(R, id) {
  const p = R.P.find(p => p.id == id), m = R.M.find(m => m.id == id), mo = R.md && R.md.m;
  if (!R.M.length || !R.P.length || R.w == 'away' || mo == 'roam' || !p && !m) return -1;
  if (m) return !m.ok || m.lv ? 0 : ['monster', 'time', 'lost'].includes(R.w) || (m.k || 0) * 2 * R.M.length >= R.P.length && R.P.length ? 1 : 0;
  if (p.how == 'left' || ['monster', 'time', 'lost'].includes(R.w)) return 0;
  if (R.w == 'set') return 1;   // (all the pieces: everybody's, also of who died for it, 55f)
  return (R.w == 'esc' ? p.out : R.w == 'people' && mo == 'hunt' || p.ok) ? 1 : 0;
}
/* the same night for the levels: {a, l, e, c} as levelAdd takes them. wake: the seconds the monster slept at the start.
   A win by waiting (morning, or the time is up) says nothing when the monster was awake for less than three minutes: no game */
const LV_WAIT = 180, LV_HITS = 3;
function nightRole(R, id, wake) {
  const p = R.P.find(p => p.id == id), m = R.M.find(m => m.id == id), up = ['dawn', 'time'].includes(R.w), k = m && m.k || 0;
  const real = [...R.P.filter(x => !x.ai && (x.how != 'left' || x.at >= LV_WAIT)), ...R.M.filter(x => x.n)].some(x => x.id != id);
  const weak = !m && R.M.every(x => !x.n && (x.tf ?? (R.opt && R.opt.tough)) === 0);   // (AI set to Weak is as easy with friends as alone; tf: how much life it had of its own, 39bb)
  return {a: real && !weak ? 0 : 1, c: up && (R.t || 0) - (+wake || 0) < LV_WAIT ? 0 : 1,
    l: m ? k && k * 2 * R.M.length >= R.P.length ? 1 : 0 : lived(p) && p.how != 'left' ? 1 : 0,
    e: m ? k && k * R.M.length >= R.P.length ? 1 : 0 : p && p.how != 'left' && ((p.sh || 0) >= LV_HITS || p.gd > 0) ? 1 : 0};
}
