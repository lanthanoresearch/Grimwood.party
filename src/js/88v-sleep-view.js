/* ===== What a sleeping monster's player sees (owner message 433) =====
   In third person they look round it as they like: it lies there and does not turn (42e). In first person they look out of its own eyes, where its head
   lies: only as far round as eyes go, and through lids that are half shut, fall to, and open a little again. Waking they open. */
const SLV = {o: 1, on: 0};
/* the way its eyes look: what the player asks for, no more than SLV_A away from where its face points */
const SLV_A = .75;
function sleepLook(e, D) {
  const R = e.rig.w.Rh; if (!R) return D; const f = m3v(R, [0, 0, 1]), y0 = atan2(f[0], f[2]), d = clamp(wrapA(IN.yaw - y0), -SLV_A, SLV_A);
  /* (the view itself stops there: turning back answers at once) */
  IN.yaw = y0 + d; IN.pitch = clamp(IN.pitch, -.35, .5); const y = IN.yaw, p = IN.pitch; return norm([sin(y) * cos(p), sin(p), cos(y) * cos(p)]);
}
/* how far open the lids are: 0 shut. They sink, shut for a moment, and come up again about half */
const sleepLids = t => { const u = t % 7.4, s = smooth(4.6, 5.6, u) * smooth(7.3, 6.5, u); return (.50 + .08 * sin(t * .7)) * (1 - s) };
function sleepView(e, dt) {
  const el = $('lids'); if (!el) return; const on = !!(e && e.mon && e === G.me && sleepsNow(e) && fpNow(e));
  if (!on && !SLV.on) return;
  if (on && !SLV.on) { SLV.o = 0; SLV.on = 1; el.hidden = false }
  SLV.o = on ? damp(SLV.o, sleepLids(T0), 5, dt) : SLV.o + dt * 2.2;
  if (!on && SLV.o >= 1) { SLV.on = 0; el.hidden = true; return }
  el.style.setProperty('--o', SLV.o.toFixed(3));
}
/* (with every picture, not with the player's own camera: a night left or over while asleep opens them too) */
{ const f = draw; draw = dt => { const r = f(dt); sleepView(G.phase == 'play' || G.phase == 'over' ? G.me : null, dt); return r } }
