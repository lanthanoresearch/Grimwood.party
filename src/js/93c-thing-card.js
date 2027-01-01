/* ===== The thing you have picked: its own card on the character screen (docs/work/gear-rules.md) =====
   Two parts, never mixed: "You" (93b-stats-panel) is what your body and your clothes make of you, and the only place with
   numbers; this card is one thing, the last one you picked or what is in your hands: its picture and its full name, and
   nothing else (owner message 149: no stats of things at all, only your own). */


/* which thing the card is about, for a worn look on a tab: {f: its field, i: the choice, n: its name, m: its mesh or
   null, ic: its line picture} */
function thingShown(A, tab, last) {
  /* (a gun is its own pick on the held tab: the card must show the gun, not whatever is in the other hand) */
  const pickf = {head: A.sg ? 'sg' : [2, 3, 4, 9].includes(A.f | 0) ? 'f' : 'hat', mask: last == 'sc' || last == 'bc' && A.sc ? 'sc' : A.fg ? 'fg' : !A.f && A.sc && last != 'f' ? 'sc' : 'f', top: last == 'ol' || last == 'oc' || !last && A.ol ? 'ol' : 'top', legs: 'pc', feet: 'sh', hands: 'gl', belt: last == 'bo' || !last && !A.so && A.bo ? 'bo' : 'so', held: last == 'hp' ? 'hp' : 'st'}[tab] || 'st';
  const i = A[pickf] | 0, F = lookFields().find(f => f.k == pickf), T = {f: pickf, i, ic: TAB_IC[tab] || TAB_IC.held, m: null};
  T.n = ((APN[pickf] || [])[i] || '').replace(/ \(empty\)$/, '');
  if (pickf == 'hp') {
    const k = gunKit(i) || 'none'; T.n = k == 'none' ? 'Bare hands' : T.n.replace(/ \(empty\)$/, ''); T.ic = KIT_IC[k]; T.m = k == 'none' ? null : CARRY_TO[k] || k;
  } else if (pickf == 'st') {
    const k = START_KIT[i]; T.n = k == 'none' ? 'Bare hands' : T.n; T.ic = KIT_IC[k]; T.m = k == 'none' ? null : CARRY_TO[k] || k;
  } else if (pickf == 'so') {
    const k = BELT_KIT[i]; T.m = k; if (!k) T.n = 'Nothing on your belt';
  } else if (pickf == 'bo') {
    T.m = BELT_OUT[i]; if (!i) T.n = 'Nothing to pull out';
  } else if (pickf == 'sg' || pickf == 'fg') {
    T.m = GEAR_ON[pickf][i];
  } else if (pickf == 'pc') { T.n = 'Trousers' }
  else if (!i) T.n = {hat: 'Bare head', f: 'Bare face', sc: 'Bare neck', ol: 'Nothing over it'}[pickf] || T.n;
  return T;
}
/* the card on the page. Its place and size never change (nothing on this screen moves when you pick something), only
   what is in it */
const THG = {key: '', pic: '', stats: ''};
/* What a thing does, read from the same tables the woods use (owner request: show the damage of a bat or a gun,
   protection, warmth, weight and how loud it is while you walk). Every number comes from 39-stats, 39b-gear, 39w,
   39d-kit-stats, 40-sim and 40d-arms, never a copy. */
const TSTAT_F = {ol: 1, hat: 1, f: 1, sc: 1, sh: 1, gl: 1, top: 1};
const _tn1 = v => (round(v * 10) / 10).toString().replace(/\.0$/, '');
function thingStats(T) {
  const out = [], put = (l, v, good) => { if (v != null && v !== '') out.push({l, v: String(v), good: good || 0}) };
  const m = T.m;
  /* clothes, shoes, gloves, masks: the real difference this piece makes on an average person */
  if (!m && TSTAT_F[T.f] && (T.i || T.f == 'sh')) {
    /* (shoes are compared with bare feet, the quietest: so every shoe says how much louder it is) */
    const bi = T.f == 'sh' ? (T.i == 3 ? 0 : 3) : 0;
    const base = cleanAp({...AP0, [T.f]: bi}), cur = cleanAp({...AP0, [T.f]: T.i});
    const a = heroStats(wornAp(base), []).by, b = heroStats(wornAp(cur), []).by;
    const g = round(b.guard.total - a.guard.total); if (g) put('Protection', (g > 0 ? '+' : '−') + abs(g) + '%', g > 0 ? 1 : -1);
    const w = b.warm.total - a.warm.total;
    if (b.warm.total >= WARM_ALL && a.warm.total < WARM_ALL) put('Warmth', 'all night', 1);
    else if (abs(w) >= .05) put('Warmth', (w > 0 ? '+' : '−') + _tn1(abs(w)) + ' min', w > 0 ? 1 : -1);
    const n = b.noise.total - a.noise.total;
    if (abs(n) >= .05) put('Walking noise', (n < 0 ? '−' : '+') + _tn1(abs(n)) + '%', n < 0 ? 1 : -1);
    const en = b.stamina.total - a.stamina.total;
    if (abs(en) >= .5) put('Stamina', (en > 0 ? '+' : '−') + round(abs(en)) + '%', en > 0 ? 1 : -1);
    const sp = b.speed.total - a.speed.total;
    if (abs(sp) >= .02) put('Speed', (sp > 0 ? '+' : '−') + fmtSpeed(abs(sp)), sp > 0 ? 1 : -1);
    const se = b.seen.total - a.seen.total;
    if (abs(se) >= .05) put('Easy to see', (se > 0 ? '+' : '−') + _tn1(abs(se)) + '%', se < 0 ? 1 : -1);
    const ht = b.heat.total - a.heat.total;
    if (abs(ht) >= .05) put('Body heat', (ht > 0 ? '+' : '−') + _tn1(abs(ht)) + '%', ht < 0 ? 1 : -1);
    const si = b.sight.total - a.sight.total;
    if (abs(si) >= .05) put('Night sight', (si > 0 ? '+' : '−') + _tn1(abs(si)) + '%', si > 0 ? 1 : -1);
    return out;
  }
  if (!m || m == 'none') return out;
  const ck = CARRY[m] ? m : (CARRY_OF[m] || m), c = CARRY[ck] || CARRY.stick;
  /* what it weighs, and what carrying it does to how loud your steps are */
  if (c.mass) put('Weight', fmtMass(c.mass));
  const loud = (c.noise || 0) + min(.3, c.mass * .02);
  if (loud > .005) put('Walking noise', '+' + round(loud * 100) + '%', -1);
  if (m == 'flaregun') { put('Damage', FLG.dmg); put('Burns people', FLG.hurt); put('Flares', FLG.n) }
  else if (GUNS[m]) {
    put('Shot damage', MON_GUN[m] ?? 0); if (GUN_R[m]) put('Gun reach', fmtLen(GUN_R[m]));
    put('Holds', GUNS[m].cap); if (WPN[m]) put('Swing', WPN[m].d);
  } else if (WPN[m] && !['tq', 'map', 'decoy', 'walkie'].includes(m)) {
    put('Damage', WPN[m].d); put('Reach', fmtLen(WPN[m].r)); if (THROWD[m]) put('Throw', THROWD[m]);
  }
  if (m == 'torch' || m == 'flash') { put('Seen from', fmtLen(lightSeen(m))); put('Lasts', _tn1((m == 'torch' ? TORCH_T : FLASH_T) / 60) + ' min') }
  if (m == 'nvg') put('Night sight', fmtLen(nightReach(true, null)));
  if (m == 'thg') put('Sees', 'body heat');
  if (m == 'helm') put('Protection', '+' + round(biteGuard(AP0, true, 0) * GUARD_K.bite * 100) + '%', 1);
  if (m == 'decoy') put('Lasts', _tn1(DECOY_T / 60) + ' min');
  if (m == 'med') { put('Bandages', TIES.med); put('Time', _tn1(TIE_T.med) + ' s') }
  if (m == 'tq') { put('Bandages', TIES.tq); put('Time', _tn1(TIE_T.tq) + ' s') }
  if (m == 'map') put('Opens', 'the paper map');
  if (m == 'flare') { put('Burns people', FLG.hurt); put('Lasts', round(FLG.hang) + ' s') }
  if (m == 'walkie') { put('Your voice', 'ten times as far'); put('To', 'others with one'); put('Use', 'none, just talk') }
  if (m == 'fkit') { put('Lights', 'a fire'); put('Fires', MKF.kit); put('Use', 'off the belt, with a stick') }
  return out;
}
function thingUI() {
  const box = $('thing'); if ($('cust').hidden) return;
  const T = thingShown(lookAp(), CUST.tab, CUST.last);
  box.hidden = false; THG.T = T;
  if (THG.key != T.n) { THG.key = T.n; $('thN').textContent = T.n }
  { const o = $('thOpen'); if (o) { o.setAttribute('aria-label', T.n + ': details'); o.title = T.n + ': details' } }
  if (THG.open == T.n) thingPopName(T.n);
  const S = thingStats(T), sk = T.n + '|' + S.map(s => s.l + s.v).join(',');
  if (THG.stats != sk) {
    THG.stats = sk; const sb = $('thS'); sb.textContent = '';
    for (const q of S) { const sp = el('span', q.good > 0 ? 'g' : q.good < 0 ? 'b' : ''); sp.append(el('b', null, q.l), q.v); sb.append(sp) }
    if (!S.length) sb.append(el('span', 'tnone', 'Changes none of your stats'));
  }
  /* a carried thing has the picture of its own button, and so have gloves (they look the same on everybody and are lost
     beside a pair of trousers); clothes are shown as they are on you, close up, with nothing over them, fading out at the edges */
  const pic = picKeyOf(T.f, T.i), has = THPIC.of.includes(pic), own = has && (T.m || T.f == 'gl') && pic, cl = !T.m && !own && PORT_CLOSE[T.f] ? T.f : '', ap = cl && wornOnly(cl), pk = cl ? cl + portKey(ap) : T.m || T.f + T.i, make = cl || !own && T.m;
  if (THG.pic != pk) {
    THG.pic = pk; const p = $('thPic'), c = make && THPICS.get(pk); p.textContent = ''; p.classList.toggle('worn', !!cl);
    if (!c && has) p.append(picEl(pic)); else if (c) p.append(c); else p.innerHTML = '<svg viewBox="0 0 24 24">' + (T.ic || '') + '</svg>';
    /* its picture is made once the page has answered the tap; until then the picture of its button (or its line picture) stands there */
    if (!c && make) thingSoon(pk, () => cl ? clothPic(cl, ap) : thingDraw(T.m));
  }
}
/* the full card of the thing you picked, in a pop-up: on a phone the card is a small button with its picture and name
   (so the person has the room), and a tap opens this (93c-thing-card; owner: docking and pop-ups) */
function thingPopName(n) { const h = $('dlgT'); if (h && DLG.on && DLG.on.o.cls == 'thingpop') h.textContent = n }
function thingPop() {
  const T = THG.T; if (!T) return;
  const body = el('div', 'tpop'), pic = $('thPic');
  if (pic && pic.firstChild) {
    const p = el('span', 'tpic'); p.setAttribute('aria-hidden', 'true');
    const c = pic.querySelector('canvas');
    if (c) { try { const im = new Image(); im.alt = ''; im.src = c.toDataURL('image/png'); p.append(im) } catch (e) {} }
    else { p.append(pic.firstElementChild.cloneNode(true)) }
    if (p.firstChild) body.append(p);
  }
  const sb = $('thS'), w = el('div', 'tstats');
  for (const q of sb.children) w.append(q.cloneNode(true));
  body.append(w);
  THG.open = T.n;
  dlgOpen({ title: T.n, body, buttons: [['Close', 'txt']], cls: 'thingpop', focus: 0,
    closed: () => { THG.open = '' } });
}
if ($('thOpen')) $('thOpen').onclick = () => { if (G.phase == 'menu' && !$('cust').hidden) thingPop() };
/* a picture of a carried thing: its own mesh under the portraits' studio lights (95a-portrait), made once and kept */
const THPICS = new Map();
/* how each is held up to the camera: turned about the upright axis, then tipped; the camera frames its whole size */
const THVIEW = {knife: [1.45, -.5], machete: [1.45, -.6], spear: [1.3, -.85], bat: [.9, -.8], bar: [1.35, -.7], fork: [.9, -.95], axe: [1.4, -.7], torch: [.5, -1.25], flash: [1.05, -.35], revolver: [1.5, -.06], shotgun: [1.32, -.5], rifle: [1.32, -.3], flaregun: [1.5, -.06], flare: [.9, -.6], lmg: [1.32, -.3], stick: [.6, -.9], rock: [.5, 0], nvg: [.6, -.1], thg: [.6, -.1], helm: [.6, -.12], decoy: [.9, -.5], med: [.5, .5], tq: [.4, .7], fkit: [.55, .75], walkie: [.5, .1]};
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
  const a = {...custAp(), ...lookAp()}; for (const k of HIDES[f]) a[k] = 0;
  a.sg = a.fg = a.pg = a.bo = a.so = 0; a.st = 1;
  return cleanAp(a);
}
function clothPic(f, ap) {
  if (!dressed(wornAp(ap))) { kitPump(6); return null }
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
  return portOut(F, W, Hh, {ex: k == 'nvg' || k == 'thg' || k == 'duo' ? 5 : 2.6});
}
