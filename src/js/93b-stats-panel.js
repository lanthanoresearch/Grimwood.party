/* ===== You: your stats =====
   The panel beside your person on the character screen: what your body, your points and what you wear make of you.
   What you hold or carry has its own card, with its picture and its name (93c-thing-card), and is never mixed in here.
   Nothing on that screen says what a thing does (owner messages 108 and 149): you change it and watch the numbers here. They come from heroStats (39-stats, 39d-kit-stats), the function the
   game itself plays by, for the person as they are this moment, so they move while a slider moves.
   Every line that is not average is marked at its end, all the time: a tick for better or a cross for worse, the amount
   with its sign, and the piece of the bar. The marks always count from the same person (BASE_AP: an average body, no
   points moved, nothing special on), never from the choice before, so two choices can be told apart by looking (owner
   message 149). What you hold or carry has no numbers here: they never change, and they are not yours.
   Nothing here changes its height or its place (scripts/test-cust-still.mjs), and every line is always in sight
   (scripts/shots-show-stats.mjs): the lines share the room there is, however many stats there are (--n and --m). */
const headKit = ap => headPicks(ap);
const kitOfAp = ap => [START_KIT[ap.st] || 'none', ...headKit(ap), ...(BELT_KIT[ap.so | 0] ? [BELT_KIT[ap.so | 0]] : []), ...(BELT_OUT[ap.bo | 0] ? [BELT_OUT[ap.bo | 0]] : [])];
/* the person themselves: with what they wear on their head, and nothing in their hands to change the numbers. ap here is
   always a worn look (39e wornAp) */
const kitOfYou = ap => ['you', ...headKit(ap)];
/* what every mark counts from: a plain average person */
const BASE_AP = cleanAp({});
const yourStats = ap => heroStats(ap, kitOfYou(ap)).list.filter(s => !s.in);
/* Simple: the big things; Detailed: every number that is yours, including Eyesight (which Night sight comes from).
   What you hold or carry (in: 'thing') stays on the thing's own card, never here. */
const STAT_SIMPLE = ['speed', 'stamina', 'health', 'strength', 'footing', 'warm', 'noise', 'guard'];
const statsAll = ap => heroStats(ap, kitOfYou(ap)).list.filter(s => !s.in || s.in == 'night');
const viewStats = (ap, view) => { const L = statsAll(ap); return view == 'detailed' ? L : L.filter(s => STAT_SIMPLE.includes(s.k)) };
/* the order on the panel: your body, your head, then how you are found. A stat not named here comes last; one that is
   told elsewhere (39-stats 'in': a thing's numbers, in: 'thing') is not shown */
const STAT_ORDER = ['speed', 'stamina', 'health', 'strength', 'footing', 'sight', 'warm', 'reach', 'hands', 'night', 'hearing', 'calm', 'hide', 'seen', 'noise', 'heat', 'guard'];
const STAT_LOWER_BETTER = {noise: 1, seen: 1, heat: 1};
/* a full bar, for the stats that do not bring their own (39d): fixed, so a bar only ever moves because you changed */
const STAT_TOP = {speed: 7.5, stamina: 220, noise: 160, seen: 160, heat: 160, hide: 160, warm: 60};
const statTop = s => s.top || STAT_TOP[s.k] || (s.k == 'guard' ? 60 : 140);
const statLower = s => !!(s.lo || STAT_LOWER_BETTER[s.k]);
const statShare = (s, v) => clamp(v / statTop(s), 0, 1);
/* a stat as it is shown: the number, rounded as it is written, and its unit */
function statShown(s, v) {
  if (s.k == 'warm' && round(v) >= WARM_ALL) return {n: WARM_ALL, u: '', t: 'all night'};
  const [x, u] = statVal(s, v), t = statNum(s, x);
  return {n: +t, u, t};
}
/* with its decimals only where they tell something: 8.2 ft, but 230 ft; 5.5 min, but 5 min. A speed always keeps its
   one, so it does not jump about while a slider moves */
const statNum = (s, x) => { const t = x.toFixed(s.unit == 'm' && abs(x) >= 10 ? 0 : s.fmt); return s.unit == 'm/s' ? t : t.replace(/\.0$/, '') };
/* a word for how quiet your walk is: the same number the woods use, lower is quieter (39-stats noise) */
const noiseWord = v => v <= 88 ? 'Quiet' : v > 108 ? 'Loud' : 'Steady';
/* now: what is shown; base: the average person the marks count from; from: before the change being made (said aloud);
   held: a finger on a slider */
const STP = {now: null, base: null, from: null, held: false, settle: 0, tidy: 0, rows: null, view: (() => { try { return store.get('statview', 'simple') == 'detailed' ? 'detailed' : 'simple' } catch (e) { return 'simple' } })()};
const STP_ICON = {good: '<path d="M1.6 5.6 4 8l4.6-5.6"/>', bad: '<path d="m2 2 6 6M8 2 2 8"/>'};
/* a fresh start, nothing marked (the screen opens) */
function statsReset() { clearTimeout(STP.settle); STP.now = STP.from = null; STP.held = false; if (STP.rows) for (const k in STP.rows) statMark(STP.rows[k], null); statsTidy() }

/* small sideways phones show short stat names, so the numbers stay readable beside the person */
const STAT_SHORT = {speed: 'Speed', stamina: 'Stamina', health: 'Life', strength: 'Strength', footing: 'Footing', sight: 'Sight', warm: 'Warmth', reach: 'Reach', hands: 'Hands', night: 'Night', hearing: 'Hearing', calm: 'Nerve', hide: 'Hiding', seen: 'Seen', noise: 'Noise', heat: 'Heat', guard: 'Guard'};
const compactStats = () => innerHeight <= 500 && innerWidth > innerHeight;
function statsTabsUI() {
  const box = $('stTabs'); if (!box) return;
  box.querySelectorAll('button[data-v]').forEach(b => { const on = b.dataset.v == STP.view; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1 });
}
function statsSetView(v) {
  if (v != 'simple' && v != 'detailed' || v == STP.view) return;
  STP.view = v; try { store.set('statview', v) } catch (e) {}
  STP.now = STP.from = null;
  statsTabsUI(); statsUI();
}
/* On a computer the stats are always there (its button is hidden). On a phone they would stand where your person does, so a small button opens and
   closes them, as you left it last time. While they are closed the button itself says for a moment what a choice changed most */
function statsShow(v) {
  STP.open = !!v; store.set('statopen', STP.open ? 1 : 0); statsShut(); statsUI(); MENU.freeT = 0;
}
function statsShut() {
  const v = STP.open; $('cust').dataset.stats = v ? 'open' : 'shut';
  $('stBtn').setAttribute('aria-expanded', v ? 'true' : 'false'); statsBrief(null);
}
function statsBrief(d) {
  clearTimeout(STP.brief); const b = $('stBtn'), t = d ? d.s.name.replace(/^(Run|Winter|Walking) (.)/, (m, w, c) => c.toUpperCase()) + ' ' + (d.dv > 0 ? '+' : '−') + statNum(d.s, abs(d.dv)) : 'Stats', T = $('stBtnT');
  if (T.textContent != t) T.textContent = t;
  b.classList.toggle('good', !!d && d.dv > 0 != statLower(d.s)); b.classList.toggle('bad', !!d && d.dv > 0 == statLower(d.s));
  if (d) STP.brief = setTimeout(() => statsBrief(null), 2600);
}
function statsBuild(L) {
  const box = $('stats'); box.textContent = ''; STP.rows = {};
  const sh = compactStats(); box.dataset.compact = sh ? '1' : ''; box.dataset.view = STP.view;
  box.style.setProperty('--n', L.length); box.style.setProperty('--m', ceil(L.length / 2));
  for (const s of L) {
    const r = el('div', 'st'); r.dataset.k = s.k;
    const val = el('b', 'stv'), d = el('i', 'std'), bar = el('div', 'sbar'), fill = el('i', 'sb0'), part = el('i', 'sb1');
    d.setAttribute('aria-hidden', 'true'); bar.append(fill, part);
    r.append(el('span', 'stn', sh ? STAT_SHORT[s.k] || s.name : s.name), d, val, bar); box.append(r);
    STP.rows[s.k] = {r, val, d, fill, part, sig: ''};
  }
}
/* the mark on one line: null takes it away; only what differs from the mark already there is touched.
   A mark goes away by fading as it is: its colour, its words and its piece of the bar stay what they were until nothing
   of them shows (statsTidy), or a piece that was lost would light up for a moment as if it had come back */
function statMark(o, m) {
  const sig = m ? m.t + m.cls : ''; if (o.sig == sig) return; o.sig = sig;
  o.r.classList.toggle('on', !!m);
  if (!m) { clearTimeout(STP.tidy); STP.tidy = setTimeout(statsTidy, 400); return }
  o.r.classList.toggle('good', m.cls == 'good'); o.r.classList.toggle('bad', m.cls == 'bad');
  o.d.innerHTML = '<svg viewBox="0 0 10 10">' + STP_ICON[m.cls] + '</svg>'; o.d.append(m.t);
}
/* what a faded mark leaves behind, put away unseen: the next piece of the bar grows from where the bar ends now */
function statsTidy() {
  clearTimeout(STP.tidy);
  for (const k in STP.rows) {
    const o = STP.rows[k]; if (o.sig) continue;
    o.r.classList.remove('good', 'bad'); o.d.textContent = '';
    o.part.classList.remove('gone'); o.part.style.left = o.fill.style.width; o.part.style.width = '0%';
  }
}
function statsUI() {
  statsTabsUI();
  const box = $('stats'); if (!box || $('cust').hidden) return;
  const all = viewStats(lookAp(), STP.view), at = s => { const i = STAT_ORDER.indexOf(s.k); return i < 0 ? 99 : i };
  const L = all.map((s, i) => [s, at(s) + i / 100]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  if (!STP.rows || box.childElementCount != L.length || box.dataset.compact != (compactStats() ? '1' : '') || box.dataset.view != STP.view) statsBuild(L);
  const P = {}; for (const s of L) P[s.k] = s;
  const prev = STP.now, changed = prev && L.some(s => prev[s.k] && statShown(s, s.total).t != statShown(s, prev[s.k].total).t);
  if (!STP.base) { STP.base = {}; for (const s of statsAll(BASE_AP)) STP.base[s.k] = s }
  if (changed && !STP.from) STP.from = prev;
  STP.now = P;
  for (const s of L) {
    const o = STP.rows[s.k], v = statShown(s, s.total), was = STP.base && STP.base[s.k] ? STP.base[s.k].total : s.total, w = statShown(s, was);
    const t = v.t + v.u + (s.k == 'noise' && !compactStats() ? ' · ' + noiseWord(s.total) : ''); if (o.val.textContent != t) o.val.textContent = t;
    o.r.classList.toggle('nil', !v.n);
    const dv = +(v.n - w.n).toFixed(s.fmt), a = statShare(s, was), b = statShare(s, s.total);
    statMark(o, dv ? {cls: (dv > 0) != statLower(s) ? 'good' : 'bad', t: (dv > 0 ? '+' : '−') + statNum(s, abs(dv))} : null);
    /* the bar: what is there, and the piece that came or went (left alone while it fades, see statMark) */
    o.fill.style.width = 100 * min(a, b) + '%';
    if (dv) { o.part.style.left = 100 * min(a, b) + '%'; o.part.style.width = 100 * abs(a - b) + '%'; o.part.classList.toggle('gone', b < a) }
  }
  if (changed) { statsLater(); if (!STP.open) statsBrief(statsDiff()[0]) }
  statsFit(); thingUI();
}
/* the letters are as large as the lines are tall and the longest line is wide: its name, the biggest mark there can be and
   its number, side by side, at any text size and on any screen. So a mark never touches a name */
function statsFit() {
  const box = $('stats'), W = box.clientWidth; if (!W) return;
  const key = [W, innerWidth, innerHeight, S.txt, S.units, box.childElementCount].join(); if (STP.fit == key) return; STP.fit = key;
  const cs = getComputedStyle(document.documentElement), cx = (statsFit.c = statsFit.c || document.createElement('canvas').getContext('2d'));
  const em = (font, t) => { cx.font = '100px ' + font; return cx.measureText(t).width / 100 };
  const sans = cs.getPropertyValue('--sans'), serif = cs.getPropertyValue('--serif'), row = box.firstElementChild, rs = getComputedStyle(row);
  let most = 0;
  for (const k in STP.now) {
    const s = STP.now[k], [, u] = statVal(s, s.total), big = s.unit == 'm/s' ? '88.8' : s.k == 'noise' ? '188% · Steady' : '188';
    const nm = compactStats() ? (STAT_SHORT[k] || s.name) : s.name, vb = compactStats() && s.k == 'noise' ? '188' : big;
    most = max(most, em(sans, nm) + .92 * (em(sans, '+' + (s.unit == 'm/s' ? '8.8' : '88')) + .72) + 1.1 * em(serif, s.k == 'warm' && !compactStats() ? 'all night' : vb + u));
  }
  const cols = max(1, round(W / row.getBoundingClientRect().width));
  const room = (W - (cols - 1) * (parseFloat(getComputedStyle(box).columnGap) || 0)) / cols - parseFloat(rs.paddingLeft) - parseFloat(rs.paddingRight) - parseFloat(rs.marginLeft) - parseFloat(rs.marginRight) - 2 * parseFloat(rs.columnGap) - 6;
  box.style.setProperty('--fit', (floor(room / most * 10) / 10) + 'px');
}
/* once nothing has changed for a moment and no finger is on a slider: say what it did */
function statsLater() {
  clearTimeout(STP.settle);
  if (STP.held) return;
  STP.settle = setTimeout(() => { statsSay(); STP.from = null }, 600);
}
/* what the change being made does to each stat, the biggest first */
function statsDiff() {
  const D = [];
  if (STP.from && STP.now) for (const k in STP.now) {
    const s = STP.now[k], z = STP.from[k]; if (!z) continue;
    const v = statShown(s, s.total), dv = +(v.n - statShown(s, z.total).n).toFixed(s.fmt);
    if (dv) D.push({s, v, dv, by: abs(statShare(s, s.total) - statShare(s, z.total))});
  }
  return D.sort((a, b) => b.by - a.by);
}
/* for a screen reader, once per change and never on every step of a drag: the few biggest changes, "Run speed 12.7 mph,
   up 0.4" */
function statsSay() {
  const D = statsDiff(); if (!STP.from) return;
  $('sSay').textContent = D.slice(0, 4).map(x => x.s.name + ' ' + x.v.t + x.v.u + ', ' + (x.dv > 0 ? 'up ' : 'down ') + statNum(x.s, abs(x.dv))).join('. ') + (D.length > 4 ? '. And ' + (D.length - 4) + ' more.' : D.length ? '.' : '');
}
/* while a finger is on a slider nothing is said */
{
  const body = $('cbody');
  body.addEventListener('pointerdown', e => { if (e.target.matches && e.target.matches('input[type=range]')) { clearTimeout(STP.settle); STP.held = true } }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (STP.held) { STP.held = false; if (STP.from) statsLater() } });
}
STP.open = !!store.get('statopen', 0); statsShut();
$('stBtn').onclick = () => statsShow(!STP.open);
/* Simple / Detailed: the chosen tab is kept for next time */
{
  const tabs = $('stTabs');
  if (tabs) {
    tabs.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button[data-v]'); if (b) statsSetView(b.dataset.v) });
    tabs.addEventListener('keydown', e => {
      if (!/^Arrow(Left|Right)$/.test(e.code) && e.key != 'Home' && e.key != 'End') return;
      e.preventDefault();
      const b = tabs.querySelector('button[data-v="' + (STP.view == 'simple' ? 'detailed' : 'simple') + '"]');
      if (b) { statsSetView(b.dataset.v); b.focus() }
    });
    statsTabsUI();
  }
}
