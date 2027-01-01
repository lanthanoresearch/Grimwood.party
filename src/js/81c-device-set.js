/* ===== Each way of playing keeps its own feel (owner messages 210, 237: "the ability to change pretty much every control") =====
   Keyboard and mouse, a controller and a touch screen each have their own look speed, flip, and hold or tap for run, crouch
   and aim: S.dv[device][what]. It holds only what was changed; the rest is CTL0. Like the rest of what you play with it stays
   on the device it was set on and does not travel with the account (80 SET_ACC).
   s look speed, y how fast up and down goes next to that, a while aiming, i flipped, ks turning with keys;
   run, crouch, aim: true is a tap on and a tap off (47-input-modes);
   dzm, dzl the dead zones of the walking and the looking stick, trig how far a trigger goes before it counts, swap which
   stick walks (null: as the layout has it) */
const CTL0 = {s: 1, y: 1, a: .6, i: false, ks: 1, run: false, crouch: false, aim: false, dzm: .25/* a clearer push: a worn one walked by itself */, dzl: .17, trig: .12, swap: null};
const ctlDef = (k, d) => k == 'crouch' ? d == 'touch' : CTL0[k];
const ctlOf = (k, d = DEV) => (S.dv && S.dv[d] || {})[k] ?? ctlDef(k, d);
function ctlSet(k, d, v) { const o = {...(S.dv || {})[d]}; if (v == null || v === ctlDef(k, d)) delete o[k]; else o[k] = v; S.dv = {...S.dv, [d]: o}; saveAll() }
/* there was one of each for every way of playing before: what a player had set goes to all three, once */
function ctlMove() {
  if (S.dv && typeof S.dv == 'object') return; S.dv = {};
  const old = {s: S.sens, i: S.inv, run: S.runToggle, crouch: S.crouchToggle, aim: S.aimToggle};
  for (const d of ['kb', 'pad', 'touch']) { const o = {}; for (const k in old) if (old[k] != null && old[k] !== ctlDef(k, d)) o[k] = old[k]; S.dv[d] = o }
}
ctlMove();
/* how much the view turns for what the hand did: [sideways, up and down]. d: 'keys' are the look keys */
function lookBy(d, aim) {
  const D = d == 'keys' ? 'kb' : d, s = ctlOf(d == 'keys' ? 'ks' : 's', D) * (aim ? ctlOf('a', D) : 1);
  return [s, s * ctlOf('y', D) * (ctlOf('i', D) ? -1 : 1)];
}
/* a controller's button or trigger is down. A trigger says how far it is; some only say yes or no */
const padDown = (b, i) => (i == 6 || i == 7) && b.value > 0 && b.value < 1 ? b.value >= ctlOf('trig', 'pad') : b.pressed || b.value > .45;
/* a stick past its dead zone: from nothing at the edge of it to all the way */
const stickOut = (x, y, z0) => { const l = hypot(x, y); if (l < z0) return [0, 0]; const k = min(1, (l - z0) / max(.1, .95 - z0)) / l; return [x * k, y * k] };
/* where a stick rests (owner message 279: "it's making me move when I'm not moving"): a worn one never comes back to the
   middle. What it says when the controller is first seen, and whatever small tilt it keeps without the least movement for
   three seconds (no thumb is that steady), is its middle from then on; nearer to the real one, that one counts at once.
   s: 0 the left stick, 1 the right one */
const PREST = [null, null];
function padRest(g, s) {
  const x = g.axes[s * 2] || 0, y = g.axes[s * 2 + 1] || 0, k = g.index + ':' + g.id, l = hypot(x, y), t = performance.now(); let r = PREST[s];
  if (!r || r.k != k) r = PREST[s] = {k, x, y, t, o: l < .35 ? [x, y] : [0, 0]};
  if (abs(x - r.x) > .012 || abs(y - r.y) > .012) { r.x = x; r.y = y; r.t = t }
  if (l < hypot(...r.o) || l < .35 && t - r.t > 3000) r.o = [x, y];
  return [x - r.o[0], y - r.o[1]];
}

/* ---------- the top of each list in Settings, Controls: the everyday ones, More, and the way back ---------- */
const CTLM = {open: {}};
const pct = x => round(x * 100) + '%', times = x => x.toFixed(2).replace(/0$/, '') + 'x';
function ctlEvery(d) {
  const n = d == 'kb' ? 'the mouse' : d == 'pad' ? 'the stick' : 'your finger', t = (k, l, neg, h) => togCtl(l, neg ? !ctlOf(k, d) : ctlOf(k, d), v => ctlSet(k, d, neg ? !v : v), h);
  return [
    sldCtl('Look speed', .2, 4, .05, ctlOf('s', d), v => ctlSet('s', d, v), times, `How fast the view turns with ${n}.`),
    t('i', 'Flip up and down', 0, ['Push up to look down, like a flight stick.', 'Push up to look up.']),
    t('run', 'Hold to run', 1, ['You run while you hold the run button.', 'Tap the run button once to run, again to stop.']),
    /* on a controller every press is a step (47) */ ...(d == 'pad' ? [] : [t('crouch', 'Tap to crouch', 0, ['Each tap goes stand, crouch, lie down.', 'Hold to crouch. Tap twice quickly to lie down.'])]),
    ...(d == 'touch' ? [] : [t('aim', 'Hold to aim', 1, ['You aim a gun while you hold aim.', 'Tap aim once to raise a gun, again to lower it.'])])];
}
/* the rest, folded away. more: what only this device has */
function ctlRest(p, d, more = []) {
  const on = !!CTLM.open[d], b = el('button', 'sr cmore'); b.append(el('span', 'srl', on ? 'Less' : 'More')); b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>');
  b.setAttribute('aria-expanded', on); b.dataset.hint = 'Finer settings: up and down, aiming, and what only this has.'; b.onclick = () => { CTLM.open[d] = !on; drawSet() }; p.append(b);
  if (on) p.append(
    sldCtl('Up and down speed', .3, 2, .05, ctlOf('y', d), v => ctlSet('y', d, v), pct, 'How fast the view tilts, next to how fast it turns.'),
    sldCtl('Speed while aiming', .1, 1.5, .05, ctlOf('a', d), v => ctlSet('a', d, v), pct, 'How fast the view turns while you aim, next to the look speed. Lower is steadier.'), ...more);
}
const CTLN = {kb: 'the keyboard and mouse', pad: 'the controller', touch: 'the touch screen'};
function ctlBack(p, d) {
  p.append(btnCtl('Everything for ' + CTLN[d], 'Back to standard', () => dlgOpen({title: 'Back to standard?', text: `Everything you changed for ${CTLN[d]} goes back to how the game comes.`,
    buttons: [['Cancel', 'txt'], ['Back to standard', 'big', () => { ctlStd(d); drawSet(); toast('Back to standard.', 3) }]], focus: 0}), 'All of this list, as the game comes. Your other ways of playing stay as they are.'));
}
function ctlStd(d) {
  S.dv = {...S.dv, [d]: {}};
  if (d == 'touch') { Object.assign(S, JSON.parse(JSON.stringify({tly: lefty() ? 'left' : 'std', ...TLY[lefty() ? 'left' : 'std'][1], posU: {}, x: {}, grp: SET0.grp, op: SET0.op, vis: SET0.vis}))); saveAll(); buildTouch(); return }
  const o = d == 'kb' ? 'pad' : 'kb', s = {}; if (d == 'kb') S.kbl = SET0.kbl; else { S.ply = SET0.ply; S.vib = SET0.vib }
  /* a job with a control of its own keeps it only where the other device was given one for it */
  for (const id in S.sep || {}) if (JOB[id] && bindMine(o, JOB[id].own)) s[id] = 1;
  S.sep = s; bindReset(d);
}
