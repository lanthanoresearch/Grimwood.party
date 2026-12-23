/* ===== The thing you have picked: its own card on the character screen (docs/work/gear-rules.md) =====
   Two parts, never mixed: "You" (93b-stats-panel) is what your body and your clothes make of you; this card is one
   thing, the last one you picked or what is in your hands: its picture, its name and the plain numbers it has. No ups
   and downs here: a gun found in the woods is exactly as good as this one. Another thing, other numbers; a thing never
   shows a number it does not have.
   Every number is read from what the game itself uses (40-sim, 39b-gear, 39d-kit-stats, 53-sense), for the thing alone,
   whoever holds it. */

/* the numbers a thing can have: how they are called and written. m: metres, shown as feet or metres */
const pct = v => round(100 * v) + '%';
const secs = v => (round(v * 10) / 10) + ' s';
const THING_ROWS = {
  dmg: ['Damage', v => String(round(v))], range: ['Range', v => fmtLen(v)], cap: ['Holds', v => String(v)], rate: ['Shots a second', v => String(round(v * 10) / 10)],
  far: ['Reach', v => fmtLen(v)], swing: ['Swing', secs], lit: ['Lights up', v => fmtLen(v)], glow: ['Burns for', v => (round(v / 6) / 10) + ' min'], from: ['Seen from', v => fmtLen(v)],
  setup: ['Set up in', secs], lure: ['Warm for', v => (round(v / 6) / 10) + ' min'], see: ['You see', v => fmtLen(v)], warm: ['Sees warmth', v => fmtLen(v)], bite: ['Stops a bite', pct], ties: ['Wounds', v => String(v)], tie: ['Each takes', secs],
  claw: ['Softens claws', pct], sole: ['Underfoot', pct], hand: ['Hand speed', pct],
  hides: ['Hides you', pct], shows: ['Shows you', pct], cool: ['Hides heat', pct], loud: ['Noise', pct], quiet: ['Quieter', pct], keeps: ['Speed kept', pct], fast: ['Faster', pct], grip: ['Footing', pct], dark: ['Darkens', pct],
  mass: ['Weight', v => metric() ? (round(v * 10) / 10) + ' kg' : (round(v * 22.046) / 10) + ' lb'],
};
/* what is in the hands */
function heldRows(k) {
  const sim = CARRY_TO[k] || k, g = GUNS[sim], W = WPN[sim] || WPN.none, C = CARRY[k] || CARRY.none, o = {};
  if (g) Object.assign(o, {dmg: MON_GUN[sim], range: GUN_R[sim], cap: g.cap, rate: 1 / g.cd});
  else if (k == 'decoy') Object.assign(o, {setup: DECOY_SET, lure: DECOY_T});
  else if (LIGHTK[sim]) Object.assign(o, {lit: LIGHT_R[sim], glow: sim == 'torch' ? TORCH_T : FLASH_T, from: lightSeen(sim)});
  else Object.assign(o, {dmg: hitMon(sim), far: W.r, swing: W.t});
  /* what it costs to carry: how fast you still run with it, or its weight when it costs no speed */
  if (C.spd != 1) o[C.spd > 1 ? 'fast' : 'keeps'] = C.spd > 1 ? C.spd - 1 : C.spd; else if (C.mass) o.mass = C.mass;
  return o;
}
/* clothes, from their entry in WEAR: only what that piece really does. bare: this kind of nothing */
function wearRows(w) {
  const o = {}, h = w.limb ? .75 + .25 * w.limb : w.heat == null ? 1 : Array.isArray(w.heat) ? .25 * w.heat[0] + .5 * w.heat[1] + .25 * w.heat[2] : w.heat;
  if (w.head) o.bite = w.head;
  if (w.claw) o.claw = w.claw; if (w.feet) o.sole = w.feet; if (w.hand) o.hand = w.hand;
  if (w.see && w.see < 1) o.hides = 1 - w.see; if (w.see > 1) o.shows = w.see - 1;
  if (h < 1) o.cool = 1 - h;
  if (w.lens) o.dark = 1 - w.lens;
  if (w.noise) o[w.noise > 0 ? 'loud' : 'quiet'] = abs(w.noise);
  if (w.foot && w.foot != 1) o.grip = w.foot;
  if (w.spd && w.spd != 1) o[w.spd > 1 ? 'fast' : 'keeps'] = w.spd > 1 ? w.spd - 1 : w.spd;
  return o;
}
/* which thing the card is about, for a worn look on a tab: {f: its field, i: the choice, n: its name, m: its mesh or
   null, ic: its line picture, rows: [[key, label, text, value]...]} */
function thingOf(A, tab, last) {
  const pickf = {head: A.sg && last != 'hat' && last != 'tc' ? 'sg' : 'hat', mask: last == 'sc' || last == 'bc' && A.sc ? 'sc' : A.fg && last != 'f' ? 'fg' : !A.f && A.sc && last != 'f' ? 'sc' : 'f', top: 'top', over: 'ol', legs: 'pc', feet: 'sh', hands: 'gl', belt: 'so'}[tab] || 'st';
  const i = A[pickf] | 0, F = lookFields().find(f => f.k == pickf), T = {f: pickf, i, ic: TAB_IC[tab] || TAB_IC.held, m: null, o: {}};
  T.n = ((APN[pickf] || [])[i] || '').replace(/ \(empty\)$/, '');
  if (pickf == 'st') {
    const k = START_KIT[i]; T.n = k == 'none' ? 'Bare hands' : T.n; T.ic = KIT_IC[k]; T.m = k == 'none' ? null : CARRY_TO[k] || k; T.o = heldRows(k);
  } else if (pickf == 'so') {
    const k = BELT_KIT[i]; T.m = k; if (!k) T.n = 'Your belt and a sleeve';
    T.o = {ties: k ? TIES[k] : TIES.own, tie: TIE_T[k || 'own'], ...(k ? {mass: CARRY[k].mass} : {})};
  } else if (pickf == 'sg' || pickf == 'fg') {
    const k = POWER[pickf].keys[i]; T.m = k; T.o = {...(k == 'helm' ? {bite: HELM_GUARD} : k == 'thg' ? {warm: THG_R} : {see: nightReach(1)}), mass: CARRY[k].mass};
  } else if (pickf == 'pc') { T.n = 'Trousers'; T.o = wearRows({see: clamp(.86 + lumOf(TROU[i] || TROU[0]) * 1.6, .86, 1.12)}) }
  else if (pickf == 'top') T.o = wearRows({see: (i == 3 ? .82 : 1) * clamp(.84 + lumOf(CLOTH[A.c1] || CLOTH[0]) * 1.4, .84, 1.2)});
  else {
    const w = {...((WEAR[pickf] || [])[i] || {})};
    if (pickf == 'ol' && w.col) w.see *= colSee(OUTC[A.oc | 0] || OUTC[0]);
    if (!i) T.n = {hat: 'Bare head', f: 'Bare face', sc: 'Bare neck', ol: 'Nothing over it'}[pickf] || T.n;
    T.o = wearRows(w);
    if (pickf == 'sc' && i) T.o.bite = MC.scarf;
  }
  T.rows = Object.keys(THING_ROWS).filter(k => T.o[k] != null).map(k => [k, THING_ROWS[k][0], THING_ROWS[k][1](T.o[k]), T.o[k]]);
  return T;
}
/* the card on the page. Its place and size never change (nothing on this screen moves when you pick something), only
   what is in it */
const THG = {key: '', pic: ''};
function thingUI() {
  const box = $('thing'); if ($('cust').hidden) return;
  const T = thingOf(lookAp(), CUST.tab, CUST.last), key = T.n + '|' + T.rows.map(r => r[1] + r[2]).join('|');
  box.hidden = false;
  if (THG.key != key) {
    THG.key = key; $('thN').textContent = T.n;
    const d = $('thR'); d.textContent = '';
    for (const [k, n, t] of T.rows) { const r = el('div'); r.dataset.k = k; r.append(el('dt', null, n), el('dd', null, t)); d.append(r) }
  }
  /* a carried thing by itself; clothes as they are on you, close up, with nothing over them, fading out at the edges.
     Gloves look the same on everybody and are lost beside a pair of trousers: they have the picture of their own button */
  const own = T.f == 'gl' && picKeyOf('gl', T.i), cl = !T.m && !own && PORT_CLOSE[T.f] ? T.f : '', ap = cl && wornOnly(cl), pk = cl ? cl + portKey(ap) : T.m || T.f + T.i, make = cl || T.m;
  if (THG.pic != pk) {
    THG.pic = pk; const p = $('thPic'), c = make && THPICS.get(pk); p.textContent = ''; p.classList.toggle('worn', !!cl);
    if (own) p.append(picEl(own)); else if (c) p.append(c); else p.innerHTML = '<svg viewBox="0 0 24 24">' + (T.ic || '') + '</svg>';
    /* its picture is made once the page has answered the tap; until then its line picture stands there */
    if (!c && make) thingSoon(pk, () => cl ? clothPic(cl, ap) : thingDraw(T.m));
  }
}
/* a picture of a carried thing: its own mesh under the portraits' studio lights (95a-portrait), made once and kept */
const THPICS = new Map();
/* how each is held up to the camera: turned about the upright axis, then tipped; the camera frames its whole size */
const THVIEW = {torch: [.5, -1.25], flash: [1.05, -.35], revolver: [1.5, -.06], shotgun: [1.32, -.5], lmg: [1.32, -.3], stick: [.6, -.9], rock: [.5, 0], nvg: [.6, -.1], thg: [.6, -.1], helm: [.6, -.12], decoy: [.9, -.5], med: [.5, .5], tq: [.4, .7]};
/* made between frames, once whatever it needs is there (clothes are built a few ms at a time, as for a portrait), unless
   something else has been picked in the meantime */
function thingSoon(pk, make, n = 0) {
  setTimeout(() => {
    if (THG.pic != pk || $('cust').hidden) { if (THG.pic == pk) THG.pic = ''; return }
    let c = null; try { if (portReady()) c = make() } catch (e) { console.warn('thing picture:', e && e.message); return }
    if (!c) { if (n < 400) thingSoon(pk, make, n + 1); return }
    THPICS.set(pk, c); while (THPICS.size > 40) THPICS.delete(THPICS.keys().next().value);
    THG.pic = ''; thingUI();
  }, n ? 16 : 60);
}
/* your look with only this thing of all that could hide it */
const HIDES = {hat: ['sg', 'fg'], f: ['hat', 'sg', 'fg', 'sc'], sc: ['hat', 'sg', 'fg', 'f', 'ol'], top: ['ol', 'sc'], pc: ['ol'], sh: ['ol'], gl: ['ol'], ol: []};
function wornOnly(f) {
  const a = {...ME.ap, ...lookAp()}; for (const k of HIDES[f]) a[k] = 0;
  for (const k in POWER) a[k] = 0; a.st = 1; a.so = 0;
  return cleanAp(a);
}
function clothPic(f, ap) {
  if (!kitHas(wornAp(ap))) { kitPump(6); return null }
  return portDraw(ap, {close: f, w: 88, h: 66, ex: 2.4});
}
/* o: w, h, dpr: another size (scripts/bake-thing-pics.mjs) */
function thingDraw(k, o = {}) {
  const M = k == 'rock' ? MS.rock[0][0] : MS[k]; if (!M) return null;
  const dpr = min(2, o.dpr || devicePixelRatio || 1), W = round((o.w || 88) * dpr), Hh = round((o.h || 66) * dpr), F = portTarget(W, Hh), [ya, pi] = THVIEW[k] || [.6, -.2];
  const q = m3q(m3m(rotYXZ(0, pi, 0), rotYXZ(ya, 0, 0))), B = M.bb || {lo: [-.3, -.3, -.3], hi: [.3, .3, .3]}, mid = mul(add(B.lo, B.hi), .5);
  const R3 = m3m(rotYXZ(0, pi, 0), rotYXZ(ya, 0, 0)), at = m3v(R3, mid);
  /* how much of the picture it takes, both ways, once turned */
  let hx = 0, hy = 0; for (const x of [B.lo[0], B.hi[0]]) for (const y of [B.lo[1], B.hi[1]]) for (const z of [B.lo[2], B.hi[2]]) { const p = sub(m3v(R3, [x, y, z]), at); hx = max(hx, abs(p[0])); hy = max(hy, abs(p[1])) }
  const s = .48 / max(hy, hx * Hh / W), cam = [0, 0, 3], VP = M4.mul(M4.persp(.5 / 3 * W / Hh, .5 / 3, .1, 30), M4.look(cam, [0, 0, 0], [0, 1, 0]));
  iN = 0; push(-at[0] * s, -at[1] * s, -at[2] * s, 1, q, s, s, s, .4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms || F.read); gl.viewport(0, 0, W, Hh);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferData(gl.ARRAY_BUFFER, iA.subarray(0, IF), gl.DYNAMIC_DRAW);
  gl.useProgram(PR.st.p); setU(PR.st, {...portLight(cam, VP, 1), ...wxU(), uMoss: 0, uFR: 0, uTreeS: 0, uBend: 0, uWd: WXN.uW});
  drawI(M, 0, 1);
  return portOut(F, W, Hh, {ex: k == 'nvg' || k == 'thg' ? 5 : 2.6});
}
