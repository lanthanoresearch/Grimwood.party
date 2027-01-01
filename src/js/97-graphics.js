/* ===== Graphics settings: quality presets and individual options =====
   S.gfx (this device only: not part of the account sync) = {p:'auto'|'battery'|'low'|'med'|'high'|'custom', o:{...}} (o only for 'custom').
   A preset fills every option; changing one option makes it 'custom'. Most options apply at once by adjusting the
   live renderer numbers in Q (30-render: sc, l0, l1, ug, nl, ao); detail, shadow detail and smooth edges are built
   into textures and shaders when the game loads, so they apply after a restart (the settings screen offers one).
   GFX.fps is the frame rate limit (frame() in 85), GFX.dyn the dynamic resolution switch, GFX.dof menu depth of field. */
const GFXB = {low: {...QUAL.low}, med: {...QUAL.med}, high: {...QUAL.high}};   // the renderer's own numbers per tier
const GFX = {fps: 0, dyn: true, dof: true, big: false, boot: null};
const GFX_SH = {low: [1024, 1024], med: [1536, 1024], high: [2048, 2048]};      // sun and torch shadow map sizes
const GFX_ON = [[true, 'On'], [false, 'Off']];
/* [key, name, what it does, choices, applies at once] */
const GFXO = [
  ['tier', 'Detail', 'Textures, models and the monster. Higher needs a stronger device.', [['low', 'Low'], ['med', 'Medium'], ['high', 'High']], 0],
  ['scale', 'Resolution', 'How sharp the picture is. Lower runs faster and keeps a phone cooler.', [[.5, '50%'], [.6, '60%'], [.75, '75%'], [.85, '85%'], [1, '100%']], 1],
  ['aa', 'Smooth edges', 'Anti-aliasing: smooth, steady edges on branches and leaves.', [[0, 'Off'], [2, '2x'], [4, '4x']], 0],
  ['view', 'Detail distance', 'How far away trees keep their full detail.', [[.7, 'Near'], [1, 'Normal'], [1.35, 'Far']], 1],
  ['plants', 'Ground plants', 'How far around you ferns and bushes grow.', [[.7, 'Fewer'], [1, 'Normal'], [1.3, 'More']], 1],
  ['dof', 'Depth of field', ['A soft blur behind your character in the menus.', 'Everything behind your character in the menus is sharp.'], GFX_ON, 1],
  ['fps', 'Frame rate limit', '30 saves battery and heat, and is where every preset starts on a phone. No limit follows your screen.', [[30, '30'], [60, '60'], [0, 'No limit']], 1],
  ['dyn', 'Keep it smooth', ['The resolution goes down for a moment when the game starts to slow down.', 'The resolution always stays the same, even when the game slows down.'], GFX_ON, 1],
  ['lights', 'Lights at once', 'How many torches and lamps light the scene together.', [[4, '4'], [6, '6'], [7, '7'], [8, '8']], 1],
  ['shadow', 'Shadow detail', 'Sharper shadows from the moon and from torches.', [['low', 'Low'], ['med', 'Medium'], ['high', 'High']], 0],
  ['ao', 'Contact shadows', ['Soft shade where things meet the ground and each other.', 'No extra shade where things meet.'], GFX_ON, 1],
];
/* the headings over them in Settings: before which option each stands */
const GFXH = {tier: 'Picture', fps: 'Speed', lights: 'Light and shadow'};
const GFXP = [['auto', 'Auto'], ['battery', 'Battery saver'], ['low', 'Low'], ['med', 'Medium'], ['high', 'High']];
const GFXP_HINT = {auto: 'Picks what suits this device: on phones, low settings at 30 frames a second, to stay cool.', battery: 'The longest battery life and the coolest phone. Still looks like the woods at night.', low: 'For phones and older computers.', med: 'For most laptops, and strong phones.', high: 'For a strong computer.', custom: 'Your own mix of the options below.'};

/* the tier Auto picks for this device: phones run cool on low (the player can still choose more) */
function gfxAutoTier() { return TOUCH0 ? 'low' : GFX.big ? 'high' : 'med' }
/* every option, for a preset. Every preset starts phones at 30 frames a second, to stay cool and save the battery;
   Frame rate limit (Custom) is the way past it. */
function gfxPreset(p) {
  const base = t => ({tier: t, scale: GFXB[t].sc, fps: TOUCH0 ? 30 : 0, dyn: true, view: 1, plants: 1, lights: GFXB[t].nl, shadow: t, aa: GFXB[t].ms, ao: true, dof: true});
  if (p == 'battery') return {...base('low'), scale: .6, fps: 30, view: .7, plants: .7, lights: 4, ao: false, dof: false};
  if (GFXB[p]) return base(p);
  return base(gfxAutoTier());
}
const gfxPre = () => S.gfx && (S.gfx.p == 'custom' || GFXP.some(x => x[0] == S.gfx.p)) ? S.gfx.p : 'auto';
function gfxCur() { const p = gfxPre(); return p == 'custom' ? {...gfxPreset('auto'), ...S.gfx.o} : gfxPreset(p) }

/* at load (boot in 90-menu-ui): the renderer tier to build with, plus the options that are built in */
function gfxBoot(big) {
  GFX.big = !!big;
  /* older saves kept only the tier, as gw_q */
  if (!S.gfx || typeof S.gfx != 'object') { const q = store.get('q', null); S.gfx = GFXB[q] ? {p: q} : {p: 'auto'} }
  const o = gfxCur(), t = GFXB[o.tier] ? o.tier : 'med', B = QUAL[t];
  const sh = GFX_SH[o.shadow] || GFX_SH[t]; B.sh = sh[0]; B.tsh = sh[1];
  B.ms = o.aa | 0;
  GFX.boot = {tier: t, shadow: o.shadow, aa: B.ms};
  Q = B; gfxApply();
  return t;
}
/* the options that apply at once */
function gfxApply() {
  if (!GFX.boot) return;
  const o = gfxCur(), B = GFXB[GFX.boot.tier];
  Q.sc = o.scale; Q.l0 = B.l0 * o.view; Q.l1 = B.l1 * o.view; Q.ug = B.ug * o.plants; Q.nl = clamp(o.lights | 0, 1, 8); Q.ao = o.ao ? B.ao : 0;
  GFX.fps = o.fps | 0; GFX.dyn = !!o.dyn; GFX.dof = !!o.dof;
  if (!GFX.dyn && typeof dynScale != 'undefined') dynScale = 1;
}
/* ---------- keeping up ----------
   How long a picture takes, measured all the time. While it takes too long the resolution goes down, by more the slower it is;
   once it has been quick for a while it comes back up, and waits longer each time it turns out to be too much.
   This ran in the woods only: in the lobby, where every person who comes adds what a night has far fewer of so near, a graphics
   card that could not keep up was never helped, and the page stood still (owner message 387: frozen with about five people).
   There, when the resolution alone does not do it, everybody is drawn as they are seen from that far in the woods (PACE.lite, 94j). */
const PACE = {a: 16, n: 0, t: 0, hid: 0, lite: 0, wait: 8000, okT: 0, upT: -1e9};
/* pictures a second at most: the choice in Settings; while people wait 60 are enough on any screen, and 30 under an open page of settings */
const paceLim = (page = !$('set').hidden) => { const m = G.phase == 'menu' || G.phase == 'res', l = m ? page ? 30 : 60 : 0; return GFX.fps && l ? min(GFX.fps, l) : GFX.fps || l };
if (typeof document.addEventListener == 'function') document.addEventListener('visibilitychange', () => { PACE.hid = 1 });
function pace(raw, fk, t = performance.now()) {
  if (document.hidden === true) return; if (PACE.hid) { PACE.hid = 0; PACE.n = 0; PACE.t = t; return }   // (the first picture after another tab says nothing)
  if (!(raw > 4)) return;
  const menu = G.phase == 'menu'; PACE.a = lerp(PACE.a, min(raw / fk, 250), raw > 120 ? .12 : .04);   // (one long moment, somebody's clothes being made, is not a slow card)
  if (++PACE.n < 70 && !(PACE.n > 7 && t - PACE.t > 1600)) return; PACE.n = 0; PACE.t = t;
  const a = PACE.a, low = .5;
  if (GFX.dyn && a > 27) {
    PACE.okT = t; if (t - PACE.upT < 15000) PACE.wait = min(120000, PACE.wait * 2);
    if (dynScale > low) dynScale = max(low, dynScale - (a > 70 ? .3 : a > 45 ? .2 : .1)); else if (menu) PACE.lite = 1;
    if (menu && a > 70) PACE.lite = 1;
  } else if (a > 45 && Q !== QUAL.low && !menu && !G.slowMsg) { G.slowMsg = 1; say('Running slowly? Lower the graphics: menu, Settings, Graphics.', 6) }
  else if (a > 18.5) PACE.okT = t;
  else if (dynScale < 1 && t - PACE.okT > (a < 13.5 ? 1000 : PACE.wait)) { dynScale = min(1, dynScale + (a < 13.5 ? .05 : .1)); PACE.okT = PACE.upT = t }
}
/* ---------- if the game stops by itself ----------
   While it runs, a line about now is kept on this device: where, how many people, how quick. Whoever closes the page takes it away again; one that
   is still there at the next start was left by a page that stood still or was thrown out. Settings, Graphics shows it, so that a
   player can say what happened (owner message 387). Nothing of it is sent anywhere. */
const BEAT = {gpu: '', was: null, n: 0, lost: 0};
function beatNow() {
  if (document.hidden === true) return store.set('beat', 0);   // (a phone may throw out a page nobody looks at: that is no fault)
  store.set('beat', {at: Date.now(), ph: (LB.in || LB.code) && G.phase == 'menu' ? 'lobby' : G.phase == 'menu' ? 'menu' : 'night', n: G.phase == 'menu' ? LB.players.length : G.ents.length, ms: Math.round(PACE.a), sc: +dynScale.toFixed(2), set: $('set').hidden ? 0 : 1, q: GFX.boot && GFX.boot.tier, lost: BEAT.lost});
}
function beatStart(gpu) {
  BEAT.gpu = String(gpu || '').slice(0, 120); const b = store.get('beat', 0); store.set('beat', 0);
  if (b && b.at && Date.now() - b.at < 12 * 3600e3) store.set('froze', {...b, gpu: BEAT.gpu});
  if (typeof window.__T == 'undefined' || window.__BEAT) { setInterval(() => fenced('beat', beatNow), 2000); addEventListener('pagehide', () => store.set('beat', 0)); document.addEventListener('visibilitychange', () => fenced('beat', beatNow)) }
}
/* the line in Settings, or nothing: for a week */
function frozeLine() {
  const f = store.get('froze', null); if (!f || !f.at || Date.now() - f.at > 7 * 864e5) return '';
  return 'The game last stopped by itself ' + new Date(f.at).toLocaleString([], {weekday: 'short', hour: 'numeric', minute: '2-digit'}) + ', ' + (f.ph == 'lobby' ? 'in a lobby of ' + f.n : f.ph == 'night' ? 'in a night with ' + f.n : 'in the menu') + (f.set ? ', settings open' : '')
    + '. ' + Math.round(1000 / max(1, f.ms)) + ' pictures a second' + (f.lost ? ', the graphics card had reset' : '') + '. ' + (f.gpu ? f.gpu.replace(/^ANGLE \(|\)$/g, '') : '') + '. If it happens again, a lower choice above helps.';
}
/* is something waiting for a restart? */
const gfxPending = () => { if (!GFX.boot) return false; const o = gfxCur(); return o.tier != GFX.boot.tier || o.shadow != GFX.boot.shadow || (o.aa | 0) != GFX.boot.aa };
function gfxSet(p) { S.gfx = {p}; saveAll(); gfxApply() }
function gfxOpt(k, v) { S.gfx = {p: 'custom', o: {...gfxCur(), [k]: v}}; saveAll(); gfxApply() }
/* restart now: the same path the game uses to come back into a night after a reload (90-menu-ui setQuality) */
function gfxRestart() { setQuality(gfxCur().tier) }
