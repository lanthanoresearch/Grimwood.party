/* ===== Hit from where (owner message 239) =====
   For whoever plays the creature: a blow, a shot or a thrown thing that lands on it shows a short red arrow on a ring round the
   middle of the view, on the side it came from. It points to where they stood then, not to where they go. People get nothing
   of the kind. */
const HITF = {L: [], box: null, el: []};
function hitFrom(ev) {
  const me = G.me; if (!me || !me.mon || ev.id != me.id || !ev.from || G.phase != 'play') return;
  const l = HITF.L.find(o => dist2(o.p, ev.from) < 3); if (l) { l.p = [...ev.from]; l.t = T0; return }
  HITF.L.push({p: [...ev.from], t: T0}); if (HITF.L.length > 3) HITF.L.shift();
}
function hitFromHud(me, al) {
  HITF.L = HITF.L.filter(o => T0 - o.t < 2.4 && T0 >= o.t);
  if (!HITF.L.length && !HITF.box || !$('hud')) return;
  if (!HITF.box) {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    s.setAttribute('id', 'hitf'); s.setAttribute('viewBox', '-100 -100 200 200'); s.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M0 -98L15 -70L0 -78L-15 -70Z'); s.append(p); HITF.el.push(p) }
    $('hud').append(s); HITF.box = s;
  }
  const D = CAMV.D || dirOf(me ? me.look : 0), yaw = atan2(D[0], D[2]);
  for (let i = 0; i < 3; i++) {
    const o = al && me && me.mon ? HITF.L[i] : null, p = HITF.el[i];
    p.style.opacity = o ? smooth(2.4, 1.2, T0 - o.t).toFixed(2) : 0;
    if (o) p.setAttribute('transform', 'rotate(' + (wrapA(yaw - atan2(o.p[0] - me.pos[0], o.p[2] - me.pos[2])) * 180 / PI).toFixed(1) + ')');
  }
}
