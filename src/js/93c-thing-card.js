/* ===== The thing you have picked: its own card on the character screen (docs/work/gear-rules.md) =====
   Two parts, never mixed: "You" (93b-stats-panel) is what your body and your clothes make of you, and the only place with
   numbers; this card is one thing, the last one you picked or what is in your hands: its picture and its full name, and
   nothing else (owner message 149: no stats of things at all, only your own). */


/* which thing the card is about, for a worn look on a tab: {f: its field, i: the choice, n: its name, m: its mesh or
   null, ic: its line picture} */
function thingShown(A, tab, last) {
  const pickf = {head: A.sg ? 'sg' : 'hat', mask: last == 'sc' || last == 'bc' && A.sc ? 'sc' : A.fg ? 'fg' : !A.f && A.sc && last != 'f' ? 'sc' : 'f', top: last == 'ol' || last == 'oc' || !last && A.ol ? 'ol' : 'top', legs: 'pc', feet: 'sh', hands: 'gl', belt: last == 'bo' || !last && !A.so && A.bo ? 'bo' : 'so'}[tab] || 'st';
  const i = A[pickf] | 0, F = lookFields().find(f => f.k == pickf), T = {f: pickf, i, ic: TAB_IC[tab] || TAB_IC.held, m: null};
  T.n = ((APN[pickf] || [])[i] || '').replace(/ \(empty\)$/, '');
  if (pickf == 'st') {
    const k = START_KIT[i]; T.n = k == 'none' ? 'Bare hands' : T.n; T.ic = KIT_IC[k]; T.m = k == 'none' ? null : CARRY_TO[k] || k;
  } else if (pickf == 'so') {
    const k = BELT_KIT[i]; T.m = k; if (!k) T.n = 'Your belt and a sleeve';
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
const THG = {key: '', pic: ''};
function thingUI() {
  const box = $('thing'); if ($('cust').hidden) return;
  const T = thingShown(lookAp(), CUST.tab, CUST.last);
  box.hidden = false;
  if (THG.key != T.n) { THG.key = T.n; $('thN').textContent = T.n }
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
const THVIEW = {knife: [1.45, -.5], machete: [1.45, -.6], spear: [1.3, -.85], bat: [.9, -.8], bar: [1.35, -.7], fork: [.9, -.95], axe: [1.4, -.7], torch: [.5, -1.25], flash: [1.05, -.35], revolver: [1.5, -.06], shotgun: [1.32, -.5], flaregun: [1.5, -.06], flare: [.9, -.6], lmg: [1.32, -.3], stick: [.6, -.9], rock: [.5, 0], nvg: [.6, -.1], thg: [.6, -.1], helm: [.6, -.12], decoy: [.9, -.5], med: [.5, .5], tq: [.4, .7], fkit: [.55, .75]};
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
  return portOut(F, W, Hh, {ex: k == 'nvg' || k == 'thg' ? 5 : 2.6});
}
