/* ===== Your stats =====
   The panel beside your person on the character screen. Nothing on that screen says what a thing does (owner message
   108): you change it and watch the numbers here. They come from heroStats (39-stats, 39d-kit-stats), the function the
   game itself plays by, for the person as they are this moment, so they move while a slider moves.
   What a change did is marked at the end of its line for a moment: a tick for better or a cross for worse, the amount
   with its sign, and the piece of the bar it gained or lost. A mark always says exactly the difference between the two
   numbers shown. While a slider is held the marks count from where it was picked up, so they grow and shrink calmly
   with it and never blink; a pick is measured against what was there before it.
   Nothing here changes its height or its place (scripts/test-cust-still.mjs), and every line is always in sight
   (scripts/shots-show-stats.mjs): the lines share the room there is, however many stats there are (--n and --m). */
const kitOfAp = ap => [START_KIT[ap.st] || 'none', ...(ap.sg == 1 ? ['nvg'] : ap.sg == 2 ? ['helm'] : []), ...(ap.so == 1 ? ['tq'] : ap.so == 2 ? ['med'] : [])];
/* the order on the panel: your body, your head, then how you are found, then your things. A stat not named here comes
   last; one that is told by another line (39-stats 'in') is not shown */
const STAT_ORDER = ['speed', 'stamina', 'health', 'strength', 'footing', 'night', 'hearing', 'calm', 'hide', 'seen', 'noise', 'heat', 'guard', 'hit', 'far', 'shot', 'range', 'mag', 'from', 'glow', 'lure', 'ties', 'tie'];
const STAT_LOWER_BETTER = {noise: 1, seen: 1, heat: 1};
/* a full bar, for the stats that do not bring their own (39d): fixed, so a bar only ever moves because you changed */
const STAT_TOP = {speed: 7.5, noise: 160, seen: 160, heat: 160, hide: 160};
const statTop = s => s.top || STAT_TOP[s.k] || (s.k == 'guard' ? 60 : 140);
const statLower = s => !!(s.lo || STAT_LOWER_BETTER[s.k]);
/* a hit runs from a slap to an axe: its bar is drawn by the root, so the small ones differ too */
const statShare = (s, v) => clamp(s.k == 'hit' ? sqrt(max(0, v) / statTop(s)) : v / statTop(s), 0, 1);
/* a stat as it is shown: the number, rounded as it is written, and its unit */
function statShown(s, v) {
  const [x, u] = statVal(s, v), t = statNum(s, x);
  return {n: +t, u, t};
}
/* with its decimals only where they tell something: 8.2 ft, but 230 ft; 5.5 min, but 5 min. A speed always keeps its
   one, so it does not jump about while a slider moves */
const statNum = (s, x) => { const t = x.toFixed(s.unit == 'm' && abs(x) >= 10 ? 0 : s.fmt); return s.unit == 'm/s' ? t : t.replace(/\.0$/, '') };
/* now: what is shown; base: what the marks count from; held: a finger on a slider; slide: the slider being moved */
const STP = {now: null, base: null, held: false, slide: null, settle: 0, fade: 0, tidy: 0, rows: null};
const STP_ICON = {good: '<path d="M1.6 5.6 4 8l4.6-5.6"/>', bad: '<path d="m2 2 6 6M8 2 2 8"/>'};
/* a fresh start, nothing marked (the screen opens) */
function statsReset() { clearTimeout(STP.settle); clearTimeout(STP.fade); STP.now = STP.base = STP.slide = null; STP.held = false; if (STP.rows) for (const k in STP.rows) statMark(STP.rows[k], null); statsTidy() }

function statsBuild(L) {
  const box = $('stats'); box.textContent = ''; STP.rows = {};
  box.style.setProperty('--n', L.length); box.style.setProperty('--m', ceil(L.length / 2));
  for (const s of L) {
    const r = el('div', 'st'); r.dataset.k = s.k;
    const val = el('b', 'stv'), d = el('i', 'std'), bar = el('div', 'sbar'), fill = el('i', 'sb0'), part = el('i', 'sb1');
    d.setAttribute('aria-hidden', 'true'); bar.append(fill, part);
    r.append(el('span', 'stn', s.name), d, val, bar); box.append(r);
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
  o.d.innerHTML = '<svg viewBox="0 0 10 10">' + (QB.on ? QB_ARROW[m.t[0] == '+' ? 'up' : 'down'] : STP_ICON[m.cls]) + '</svg>'; o.d.append(m.t);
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
  const box = $('stats'); if (!box || $('cust').hidden) return;
  const all = heroStats(custAp(), kitOfAp(custAp())).list.filter(s => !s.in), at = s => { const i = STAT_ORDER.indexOf(s.k); return i < 0 ? 99 : i };
  const L = all.map((s, i) => [s, at(s) + i / 100]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  if (!STP.rows || box.childElementCount != L.length) statsBuild(L);
  const P = {}; for (const s of L) P[s.k] = s;
  const prev = STP.now, changed = prev && L.some(s => prev[s.k] && statShown(s, s.total).t != statShown(s, prev[s.k].total).t);
  /* a new choice counts from just before it; a slider from where it was picked up (statsSlide has set that) */
  if (changed && !STP.slide) STP.base = prev;
  STP.now = P;
  for (const s of L) {
    const o = STP.rows[s.k], v = statShown(s, s.total), was = STP.base && STP.base[s.k] ? STP.base[s.k].total : s.total, w = statShown(s, was);
    const t = v.t + v.u; if (o.val.textContent != t) o.val.textContent = t;
    o.r.classList.toggle('nil', !v.n);
    const dv = +(v.n - w.n).toFixed(s.fmt), a = statShare(s, was), b = statShare(s, s.total);
    statMark(o, dv ? {cls: (dv > 0) != statLower(s) ? 'good' : 'bad', t: (dv > 0 ? '+' : '−') + statNum(s, abs(dv))} : null);
    /* the bar: what is there, and the piece that came or went (left alone while it fades, see statMark) */
    o.fill.style.width = 100 * min(a, b) + '%';
    if (dv) { o.part.style.left = 100 * min(a, b) + '%'; o.part.style.width = 100 * abs(a - b) + '%'; o.part.classList.toggle('gone', b < a) }
  }
  if (changed) statsLater();
}
/* once nothing has changed for a moment and no finger is on a slider: say it, and a little later clear the marks */
function statsLater() {
  clearTimeout(STP.settle); clearTimeout(STP.fade);
  if (STP.held) return;
  STP.settle = setTimeout(() => {
    statsSay(); STP.slide = null;
    STP.fade = setTimeout(() => { STP.base = STP.now; statsUI() }, 2200);
  }, 600);
}
/* for a screen reader, once per change and never on every step of a drag: the few biggest changes, "Run speed 12.7 mph,
   up 0.4" */
function statsSay() {
  if (!STP.base || !STP.now) return;
  const D = [];
  for (const k in STP.now) {
    const s = STP.now[k], z = STP.base[k]; if (!z) continue;
    const v = statShown(s, s.total), dv = +(v.n - statShown(s, z.total).n).toFixed(s.fmt);
    if (dv) D.push([abs(statShare(s, s.total) - statShare(s, z.total)), s.name + ' ' + v.t + v.u + ', ' + (dv > 0 ? 'up ' : 'down ') + statNum(s, abs(dv))]);
  }
  D.sort((a, b) => b[0] - a[0]);
  $('sSay').textContent = D.slice(0, 4).map(x => x[1]).join('. ') + (D.length > 4 ? '. And ' + (D.length - 4) + ' more.' : D.length ? '.' : '');
}
/* sliders: these run before the slider's own handler (capture), so the marks know where it was when it was picked up */
{
  const body = $('cbody'), slider = e => e.target.matches && e.target.matches('input[type=range]') ? e.target : null;
  const start = i => { STP.slide = i; STP.base = STP.now };
  body.addEventListener('pointerdown', e => { const i = slider(e); if (i) { clearTimeout(STP.settle); clearTimeout(STP.fade); STP.held = true; start(i) } }, true);
  body.addEventListener('input', e => { const i = slider(e); if (i && STP.slide != i) start(i) }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (STP.held) { STP.held = false; statsLater() } });
}
