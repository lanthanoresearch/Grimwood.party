/* ===== The public game in the page (its clock and its rules: 55d-public) =====
   - What is on: the server's word when people are in it (who.pg: which game and how long until the next), else the clock's.
     Shown on Play and at the top of the open list, in a place of its own.
   - Whoever goes in first starts it; when it is over everyone sees the results for a moment and the next one starts by
     itself. Somebody who comes too near the end waits on the way in, sees the time, and is in the next one.
   - Nobody really there any more (the page hidden, or nothing touched for a long while): no next one is started. */
const PB = {idle: 0, again: 0, lag: 0, on: 0, off: 0, at: 0, wait: null, used: performance.now()};
/* the server's clock in seconds (the page's own when it has not said) */
const pubTime = () => (Date.now() + (PB.off || 0)) / 1000;
/* the game's name and land in a few words */
const pubName = g => MODES[g.mode].n, pubLand = g => (MAP_TYPES[g.map] || [''])[0], pubTxt = g => pubName(g) + ' · ' + pubLand(g);
/* what is on: game n, seconds until the next, how many people */
function pubNow() {
  const w = Net.who, pg = w && w.pub && w.pg;
  /* nobody in it: the one that begins when somebody goes in (never one that is nearly over: 55d) */
  if (!pg && !(w && w.pub)) { const q = pubStartAt(pubTime()); return {n: q.n, left: q.len + PUB_REST, ppl: 0, fresh: 1} }
  const c = pubClock(pubTime());
  return pg ? {n: pg.n, left: max(0, pg.left - (performance.now() - PB.on) / 1000), ppl: w.pub, shut: pg.shut, mo: pg.mo} : {...c, ppl: w && w.pub || 0};
}
const pubNextN = P => max(P.n + 1, pubClock(pubTime() + P.left + 1).n);
const pubMin = s => s > 90 ? round(s / 60) + ' min left' : 'Nearly over';

/* ---------- the card: on Play, and first in the open list ---------- */
function pubCard(b) {
  const P = pubNow(), on = Net.kind == 'online', any = on || Net.kind == 'tabs', g = pubGame(P.n), x = pubGame(pubNextN(P));
  const T = [any ? pubTxt(g) : 'Needs the game server', any ? P.fresh ? 'Starts when you jump in' : (P.shut ? 'Nearly over' : pubMin(P.left)) + (P.ppl ? ' · ' + P.ppl + ' playing' : '') : '', any ? 'Next: ' + pubTxt(x) : ''];
  if (!b.querySelector('.pbt')) {
    b.textContent = ''; const ic = el('span', 'pbi'), t = el('span', 'pbt'); ic.setAttribute('aria-hidden', 'true');
    t.append(el('b', null, 'The public game'), el('span', 'pb0'), el('span', 'pb1'), el('span', 'pb2'));
    const go = el('i', 'go', 'Jump in'); go.setAttribute('aria-hidden', 'true'); b.append(ic, t, go);
  }
  { const e = b.querySelector('.go'), s = P.shut ? 'Join next' : 'Jump in'; if (e.textContent != s) e.textContent = s }
  T.forEach((s, i) => { const e = b.querySelector('.pb' + i); if (e.textContent != s) e.textContent = s; e.hidden = !s });
  /* the land's picture, the same as in game setup */
  const ic = b.querySelector('.pbi'); if (ic.dataset.m != g.map) { ic.dataset.m = g.map; const s = $('sMap').querySelector(`button[data-v="${g.map}"] svg`); ic.textContent = ''; if (s) ic.append(s.cloneNode(true)) }
  b.disabled = !any;
}
const PBL = el('button', 'choice pub inlist'); PBL.setAttribute('role', 'listitem'); PBL.dataset.code = 'pub';
$('cPub').onclick = PBL.onclick = () => pubFind();
function pubUI() { if ($('play').hidden) return; if (pView == 'open') pubCard(PBL); else pubCard($('cPub')) }
{ const o0 = openList; openList = rooms => {
  const f = document.activeElement == PBL;
  o0(rooms && rooms.filter(r => !r.pub)); if (Net.kind != 'online') return;
  pubCard(PBL); $('olist').prepend(PBL); if (f) PBL.focus({preventScroll: true});
} }
{ const w0 = Net.on.who; Net.on.who = m => {
  w0(m); if (!Net.who) return;
  PB.on = performance.now(); if (+m.at > 1e12) PB.off = +m.at - Date.now();
  Net.who.pub = +m.pub || 0; const g = m.pg; Net.who.pg = g && +g.n >= 0 && +g.left >= 0 ? {n: +g.n, left: min(+g.left, 3600), shut: +g.shut || 0, mo: +g.mo >= 0 ? +g.mo : undefined} : null;
  pubUI();
} }
{ const n0 = netUI; netUI = () => { n0(); pubUI() } }
{ const v0 = playView; playView = v => { v0(v); pubUI() } }

/* ---------- the host: casting it, and what the lobby line says about it ---------- */
/* the night's own woods and its end (before the rest of the night is set up) */
function pubCast(s) {
  if (!LB.pub || LB.solo) return;
  const n = LB.pn || 0, len = floor(clamp(PUB_SLOT * (n + 1) - pubTime() - PUB_REST, PUB_MIN, PUB_SLOT - PUB_REST));
  s.seed = pubGame(n).seed; s.pub = {n, end: len}; if (modeOf(s).own == 'len') s.len = len;
}
/* which game it is, and the seconds until the next one begins */
function pubCfg() {
  if (!LB.pub) return {};
  const left = PB.at ? (PB.at - performance.now()) / 1000 : pubEndT() ? pubLeft() + PUB_REST : PUB_SLOT;
  /* shut: it is nearly over and takes nobody in any more; the next one begins as soon as it is over (left: at the latest) */
  const shut = !PB.at && G.phase == 'play' && pubEndT() && !modeLateOK() ? 1 : 0;
  return {pn: LB.pn || 0, left: max(0, round(left)), ...(shut ? {shut} : {})};
}

/* ---------- from one game to the next ---------- */
const pubHere = () => !LB.solo && !!LB.code && !LB.gone && !!(LB.host ? LB.pub : LB.cfg && LB.cfg.pub);
/* is somebody really at this page? */
for (const e of ['pointerdown', 'keydown', 'touchstart', 'pointermove', 'wheel']) addEventListener(e, () => { PB.used = performance.now() }, {passive: true, capture: true});
const pubPad = () => { try { return [...navigator.getGamepads()].some(p => p && (p.buttons.some(b => b.pressed) || p.axes.some(a => abs(a) > .4))) } catch (e) { return false } };
const pubIdle = () => document.hidden || performance.now() - PB.used > 10 * 60e3;
function pubNext() {
  const c = pubStartAt(pubTime(), LB.pn || 0);
  pubOn(c.n); PB.at = 0; playAgain();
}
function pubTick() {
  if (pubPad()) PB.used = performance.now();
  /* waiting on the way in: how long still */
  if (PB.wait && LB.joining && LB.hold && pView == 'go' && G.phase == 'menu') {
    const s = max(0, ceil((PB.wait.at - performance.now()) / 1000));
    joinMsg(PB.wait.shut && s > 150 ? 'This one is nearly over. You are in the next one, as soon as it ends.' : s > 2 ? 'Begins in ' + clk(s) + (PB.wait.shut ? ', or sooner' : '') : 'Beginning now...', 'wait'); $('goM').textContent = pubTxt(pubGame(PB.wait.n));
  }
  /* waiting for the next one when the others left: this page has it now, so it begins (it is never left standing in
     the menus) */
  if (LB.host && LB.pub && !LB.solo && LB.code && !LB.pubGo && G.phase == 'menu') { if (++PB.idle > 3) { PB.idle = 0; pubOn(pubStartAt(pubTime(), LB.pn || 0).n); startNight() } return }
  PB.idle = 0;
  if (!pubHere() || G.phase == 'menu') { PB.at = 0; pubEndUI(); return }
  /* the next one is on and this page is still in the last one (its line was down as it began): in after them */
  if (!LB.host && G.setup && G.setup.pub && LB.cfg && +LB.cfg.pn > +G.setup.pub.n && G.phase != 'cut' && !RS.hist) {
    PB.lag = PB.lag || performance.now();
    if (performance.now() - PB.lag > 8000) { const c = LB.code; PB.lag = PB.at = 0; pubEndUI(); LB.code = ''; menuScene(); joinCode(c); GOV.title = 'The public game'; goHead(); return }
  } else PB.lag = 0;
  const end = G.winner || G.phase == 'rise' || G.phase == 'res';
  if (!end) { PB.at = PB.saw = 0; pubEndUI(); return }
  if (!PB.at) PB.at = performance.now() + PUB_REST * 1000;
  /* (whoever comes to the results late still has a while with them; the host's clock is the one that counts) */
  if (G.phase == 'res' && !PB.saw) { PB.saw = 1; PB.at = max(PB.at, performance.now() + 20e3) }
  const s = (PB.at - performance.now()) / 1000; pubEndUI(s);
  if (s > 0) return;
  if (pubIdle()) { leaveGame(); toast('You were away, so you left the public game.', 6); return }
  /* still in the sunrise (a page that was slow, or did not draw for a while): on to the results first */
  if (G.phase == 'rise' && s < -3) { capHide(); skipBtn(false); fenced('results', resScene, G.R || result('last'), false); return }
  if (G.phase != 'res') return;
  if (LB.host) pubNext();
}
setInterval(pubTick, 500);
/* the results: what comes next and when, in the place of Play again */
const PBE = el('div', 'pbnext'); PBE.append(el('b'), el('span')); PBE.setAttribute('role', 'timer'); $('bAgain').before(PBE); PBE.hidden = true;
function pubEndUI(s) {
  const on = s != null && G.phase == 'res' && !RS.hist; if (PBE.hidden == on) PBE.hidden = !on;
  if (!on) return;
  $('bAgain').hidden = $('bLobby').hidden = true;
  const n = LB.host ? LB.pn || 0 : LB.cfg && +LB.cfg.pn || 0, x = pubGame(pubStartAt(pubTime() + max(0, s), n).n);
  PBE.firstChild.textContent = 'Next: ' + pubTxt(x); PBE.lastChild.textContent = s > 1 ? 'Begins in ' + clk(ceil(s)) : 'Beginning now';
}
{ const e0 = endButtons; endButtons = h => { e0(h); if (!h && pubHere()) $('bAgain').hidden = $('bLobby').hidden = true } }

/* ---------- on the way in ---------- */
/* held until the next one: when it begins (the host says how long the one that is on still has) */
{ const h0 = Net.on.hold; Net.on.hold = m => {
  h0(m); if (!LB.joining || !LB.hold) return;
  if (m.left == null || m.pn == null) { PB.wait = null; return }
  LB.jt0 = Date.now(); PB.wait = {n: pubStartAt(pubTime() + (+m.left || 0), +m.pn || 0).n, at: performance.now() + clamp(+m.left || 0, 0, 3600) * 1000, shut: +m.shut || 0}; pubTick();
} }
/* the one we were on the way to closed or filled up just now: the server knows where to go instead */
{ const n0 = Net.on.no; Net.on.no = m => {
  const pub = GOV.title == 'The public game' && LB.joining && pView == 'go' && G.phase == 'menu' && (m.why == 'none' || m.why == 'full') && PB.again < 3;
  if (!pub) { n0(m); return }
  PB.again++; joinStop(); LB.code = ''; Net.room = null; setTimeout(() => { if (pView == 'go' && !LB.code && !LB.joining && G.phase == 'menu') pubFind() }, 1200);
} }
{ const p0 = $('cPub').onclick; $('cPub').onclick = PBL.onclick = () => { PB.again = 0; p0() } }
{ const s0 = joinStop; joinStop = (...a) => { PB.wait = null; return s0(...a) } }
/* the way in says which game it is */
{ const g0 = goHead; goHead = bad => {
  g0(bad); if (bad || GOV.title != 'The public game') return;
  $('goM').textContent = pubTxt(pubGame(PB.wait ? PB.wait.n : LB.pubGo ? LB.pn || 0 : pubNow().n));
} }
