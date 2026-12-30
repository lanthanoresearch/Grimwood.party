/* ===== Playing the Skinwalker (53e-skin-form): its view, its controls and the few words it is told =====
   As a person it has a person's camera, dot and hands: whatever asks for the player's own body gets the one it has now. Its
   sight is the same in either shape and all through the change: no colour, no blur, nothing at the edges. */
IC.shape = '<circle cx="12" cy="8.700" r="2.200"/><path d="M8 16.600c.2-3.100 1.700-4.800 4-4.800s3.800 1.700 4 4.800M3.300 11.200A8.900 8.900 0 0 1 17.600 5M18.200 1.900l-.4 3.400-3.400-.4M20.700 12.800A8.900 8.900 0 0 1 6.400 19M5.800 22.100l.4-3.400 3.400.4"/>';
/* the camera of the body it has: from one to the other it glides */
{ const f = camFor; camFor = (e, dt) => {
  if (!isSkin(e)) return f(e, dt);
  const p = skinMan(e), own = G.me; let r; if (p && own === e) G.me = p; try { r = f(p || e, dt) } finally { G.me = own } if (p && CAMV.hide === p) CAMV.hide = e;
  /* its head hangs far out before it: through its own eyes the view is in front of it, not in its neck */
  if (CAMV.hide === e && !p && e.rig.w.hea && e.state == 'ok') { const y = e.look ?? e.yaw, w = [sin(y), 0, cos(y)], a = (e.rig.w.hea[0] - r[0][0]) * w[0] + (e.rig.w.hea[2] - r[0][2]) * w[2] + .46, q = CAMV.skF = CAMV.skId === e.id ? damp(CAMV.skF || 0, clamp(a, 0, .8), 9, dt) : clamp(a, 0, .8), t = madd(r[0], w, q); r[0] = madd(r[0], w, q * sweep(r[0], t, .15)) }
  /* the change bends it double: from behind its own player sees it from a little farther off, all of it */
  else if (CAMV.hide !== e && r[1]) { const f = e.fm || 0, c = smooth(.15, .4, f) * smooth(1, .85, f); if (c > .01) { const t = madd(r[0], r[1], -2.2 * c); t[1] -= .9 * c; r[0] = mix3(r[0], t, sweep(r[0], t, .2)); r[0][1] = max(r[0][1], terrainH(r[0][0], r[0][2]) + .25) } }
  const o = sub(r[0], e.pos), k = p ? 1 : 0; if (CAMV.skId !== e.id) { CAMV.skId = e.id; CAMV.skK = k; CAMV.skO = null }
  if (CAMV.skK !== k) { CAMV.skK = k; if (CAMV.skL) CAMV.skO = sub(CAMV.skL, o) }
  if (CAMV.skO) { CAMV.skO = mul(CAMV.skO, exp(-4.5 * dt)); if (len(CAMV.skO) < .01) CAMV.skO = null; else { const q = add(r[0], CAMV.skO); q[1] = max(q[1], terrainH(q[0], q[2]) + .2); r[0] = q } }
  CAMV.skL = sub(r[0], e.pos); return r;
} }
/* its hands and its controls */
{ const f = useKind; useKind = e => f(skinNow(e)) }
{ const f = readInput; readInput = e => { const I = f(skinNow(e)); if (I && isSkin(e)) skinTell(e, I); return I } }
/* what it is told: why it cannot change, once in a while what a person cannot do, and the first time what the change is */
const SKW_TRY = ['roar', 'grab', 'dodge'], SKT = {t: {}, p: 0};
function skinTell(me, I) {
  const tell = (k, w, s) => { if (!(SKT.t[k] > T0)) { SKT.t[k] = T0 + s; say(w, 3) } };
  if (I.q && alive(me) && !monAsleep()) { const w = skinNo(me); if (w.trim()) say(w, 1.6); else if (!w && !me.form) tell('c', 'The change can be heard.', 90) }
  else if (skinHeld(me) && SKW_TRY.some(k => I[k])) tell('a', 'Not as a person.', 4);
  const p = (me.fm || 0) >= 1; if (p && !SKT.p) tell('p', 'From afar you look like a person. You hit like one, too.', 90); SKT.p = p;
}
/* planks, ropes and logs give under it, and creak, only as much as under whoever it looks like (88-crossings, 88d) */
{ const f = spansStep; spansStep = dt => skinSeen(() => f(dt)) }
{ const f = spansFx; spansFx = dt => G.ents ? skinSeen(() => f(dt)) : f(dt) }
