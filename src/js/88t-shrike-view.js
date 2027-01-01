/* ===== Playing the Shrike (53g-shrike-fly, docs/work/shrike.md): its view, its controls and the few words it is told ===== */
IC.wings = '<path d="M12 9.600C10 6.900 6.600 5.100 2 5.200c1.300 1.500 1.700 3 1.500 4.800 1.500-.2 2.500.3 3 1.500 1.400-.4 2.600 0 3.300 1.200L12 19l2.200-6.300c.7-1.200 1.900-1.600 3.300-1.200.5-1.200 1.500-1.700 3-1.500-.2-1.800.2-3.300 1.500-4.800-4.600-.1-8 1.700-10 4.400z"/>';
const flying = e => !!e && isShrike(e) && e.state != 'dead' && !!wingOf(e).air, falling = e => !!e && isShrike(e) && alive(e) && !!wingOf(e).hit && !e.ground && e.state == 'ok', flyMine = () => { const m = G.me; return !!m && isShrike(m) && monSightOn(m) };
/* the camera hangs on it a little softer in the air: it never jolts where it stops, and it stays out of the leaves it is in */
{ const f = camFor; camFor = (e, dt) => {
  if (!isShrike(e)) return f(e, dt);
  const own = G.me === e, a = CAMV.wgA = CAMV.wgId === e.id ? damp(CAMV.wgA || 0, flying(e) ? 1 : 0, 5, dt) : flying(e) ? 1 : 0; CAMV.wgId = e.id; const r = f(e, dt); if (!r || !r[1] || a < .01) return r;
  /* through its own eyes, looking down or falling: they are at the front of its head, or it would look at its own back */
  const W = e.rig && e.rig.w; if (own && fpNow(e) && W && W.hea && W.Rh && alive(e)) {
    const k = CAMV.wgE = damp(CAMV.wgE || 0, max(wingOf(e).dive ? 1 : 0, smooth(.15, .75, -r[1][1])), 7, dt) * a, h = sub(add(W.hea, m3v(W.Rh, [0, .10, .34])), e.pos), o = CAMV.wgH = CAMV.wgH && len(sub(h, CAMV.wgH)) < 2.5 ? CAMV.wgH.map((q, i) => damp(q, h[i], 14, dt)) : h;
    if (k > .001) { const t = add(e.pos, madd(madd(o, r[1], .22), dirOf(e.yaw), .3)); r[0] = mix3(r[0], t, k * sweep(r[0], t, .15)) }
  }
  return r;
} }
/* in the air (owner message 399): it goes where you look, forwards and back, and to the sides; level as long as you look about level. Its
   ability beats its wings, and so does Jump; there is no up or down to press. I.fd, I.fl: 53g flyMove */
{ const f = readInput; readInput = e => {
  const up = e && isShrike(e) && flying(e); if (up) IN.cr = false; const I = f(e); if (!I || !e || !isShrike(e)) return I;
  if (up) {
    const D = CAMV.D || aimDir(e), y = IN.yaw, a = D[1], c = max(.05, hypot(D[0], D[2])), v = sign(a) * max(0, abs(a) - .1) / .9 * (I.fw < 0 ? .5 : 1), h = sqrt(max(0, 1 - v * v)) / c;
    let d = [D[0] * h * I.fw - cos(y) * I.sd, v * I.fw, D[2] * h * I.fw + sin(y) * I.sd]; const l = len(d); if (l > 1) d = mul(d, 1 / l); I.fd = d.map(q => round(q * 100) / 100);
    if (I.jump) I.q = 1; I.fl = IN.d.sight || IN.d.jump ? 1 : 0; I.jump = I.jumpHeld = I.crouch = 0;
  } else I.fd = I.fl = 0;
  shrikeTell(e, I); return I;
} }
/* what it is told: why it cannot take off, and the first times how the air works */
const SHT = {t: {}, a: 0, h: 0};
function shrikeTell(me, I) {
  const tell = (k, w, s, l = 3) => { if (!(SHT.t[k] > T0)) { SHT.t[k] = T0 + s; say(w, l) } }, w = wingOf(me), key = a => TOUCH ? '' : bindLbl(a);
  if (I.q && alive(me) && !monAsleep() && !w.air && !w.perch && me.state == 'ok') { const n = flyNo(me); if (n.trim()) say(n, 1.6) }
  if (w.air && !SHT.a && !coach.on) tell('up', 'You fly where you look. ' + (TOUCH ? 'The wings button' : key('sight')) + ' beats your wings. Come down slowly to land.', 240, 5);
  SHT.a = w.air; const hd = w.air && me.state == 'hold' ? 1 : 0; if (hd && !SHT.h) tell('carry', 'Lift them, then let go.', 120); SHT.h = hd;
}
/* somebody under it that it would fall on, or can reach with its claws: said at the bottom, a few times a second */
const SHP = {t: 0, s: ''};
function shrikeSay(me) {
  const w1 = (k, w) => TOUCH ? '~' + w : '#' + k + '|' + w, lit = v => { if (TB.use) TB.use.classList.toggle('can', v == 'd'); if (TB.throw) TB.throw.classList.toggle('can', v == 'g') };   // (on touch the button for it is lit, and there is only the word)
  if (falling(me)) { lit('d'); return w1(bindLbl('sight'), 'Beat your wings to catch yourself sooner') }
  if (!flying(me)) return ''; if (me.state == 'hold') { lit('g'); return w1(jobLbl('slam'), 'Let go of them') }
  if (T0 > SHP.t) { SHP.t = T0 + .12; const was = me.at, ao = me.aimO; if (CAMV.pos && CAMV.D) { me.at = aimUnder(me).p; me.aimO = [...CAMV.pos] } const w = wingOf(me); SHP.s = w.dive || me.anim ? '' : airTarget(me, 7) ? 'g' : diveAim(me) ? 'd' : ''; me.at = was; me.aimO = ao }
  lit(SHP.s); return SHP.s == 'g' ? w1(bindLbl('grab'), 'Snatch them up') : SHP.s == 'd' ? w1(jobLbl('claw'), 'Dive at them') : '';
}
/* the touch buttons: nothing to leap or to pick up in the air, and the wings beat with their own */
function flyBtns(on) {
  const s = on ? 1 : 0; if (TB.jump._fly === s) return; TB.jump._fly = s; if (on) IN.d.jump = 0;
  for (const b of [TB.act, TB.jump]) if (b) b.style.display = on ? 'none' : '';
  if (TB.sight) TB.sight.setAttribute('aria-label', on ? 'Beat your wings' : powerOf(G.me).n);
  if (!on) for (const b of [TB.use, TB.throw]) if (b) b.classList.remove('can');
}
