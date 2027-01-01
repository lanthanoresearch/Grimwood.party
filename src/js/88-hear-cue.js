/* ===== Hearing it (docs/work/body-build.md: the Wits slider, for a player) =====
   How much a person makes of the sounds of the woods is part of who they are. Sharp wits (39-stats hearing) hear steps,
   breath and rustling out there louder, clearer and from further off; the unwary hear them faint, dull and late. It is
   in the sound itself (earFor, used by sfx in 60-audio) and nothing is drawn for it. */
const EAR_OF = new Set(['mstep', 'step', 'land', 'latch', 'leap', 'growl', 'mbreath', 'clicks', 'sniff', 'sense', 'rustle', 'twig', 'bump', 'pstep', 'pcreep', 'pchit', 'pwheeze', 'pclick', 'pclack', 'pclacks', 'skturn', 'skgrowl', 'skrattle', 'skstep', 'skdrag', 'skhum', 'skcall', 'shrattle', 'shhiss', 'shflap', 'shwaft', 'shfold', 'shstoop', 'shcrash', 'shstep']);
/* how good the ears of the person you play are for this sound: 1 is average */
const earFor = n => { const m = G.me; return isPale(m) && alive(m) && (n == 'step' || PALE_LOUD[n] && n != 'shot') ? 1.5 /* the Pale One hears people as sharply as that (53b) */ : EAR_OF.has(n) && G.phase == 'play' && m && !m.mon && alive(m) ? statOf(m, 'hearing') : 1 };
/* Settings, Accessibility, 'See where sounds come from' (off until it is turned on: a night shows nothing on screen).
   When the creature makes a noise your person could hear and you are not looking at it, a soft arc shows for a moment on
   a ring round the middle of the view, on the side it came from. The sharper they are the further off, the narrower and
   the truer. It says where a noise was, not where the creature is now. */
const HEAR = {L: [], box: null, el: []};
/* how far each noise of the creature carries to an average person, in metres */
const HEAR_R = {mstep: 42, land: 50, roar: 130, growl: 26, smash: 60, leap: 36, latch: 30, bump: 40, pclick: 34, skturn: 25, skcall: 60, shflap: 48, shwaft: 22, shstoop: 12, heli: 420/* the helicopter (54i) */};
function hearNote(e) {
  if (!S.hear) return;
  const me = G.me, r0 = e.type == 'snd' ? HEAR_R[e.n] * (clickHard(e) ? 1.8 : 1) : e.type == 'smash' ? HEAR_R.smash : 0;
  if (!r0 || !me || me.mon || !e.p || G.phase != 'play' || !alive(me)) return;
  if (e.n == 'mstep' && !(e.v > .5)) return;                       // it is creeping: nobody hears that
  if (e.n == 'land' || e.n == 'bump') { const m = G.ents.find(x => x.id == e.id); if (!m || !m.mon || !monShown(m)) return }
  const h = statOf(me, 'hearing'), d = dist(e.p, me.pos), R = r0 * h;
  if (d > R || d < 2) return;
  const q = 1 - d / R, last = HEAR.L[HEAR.L.length - 1];
  /* running steps come several a second: one arc follows them instead of a flicker of new ones */
  const off = last && last.n == e.n && T0 - last.t < .8 ? last.off : (random() - .5) * .5 / (h * h) * (.35 + .65 * d / R);
  const o = {n: e.n, p: [...e.p], t: T0, off, w: clamp(.34 / (h * h), .12, .6), k: .3 + .7 * q};
  if (last && last.n == e.n && T0 - last.t < .8) HEAR.L[HEAR.L.length - 1] = {...o, t0: last.t0}; else { HEAR.L.push({...o, t0: T0}); if (HEAR.L.length > 3) HEAR.L.shift() }
}
/* each frame, with the rest of the HUD */
function hearHud(me, al) {
  HEAR.L = HEAR.L.filter(o => T0 - o.t < 1.5 && T0 >= o.t);
  if (!HEAR.L.length && !HEAR.box || !$('hud')) return;
  if (!HEAR.box) {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    s.setAttribute('id', 'hear'); s.setAttribute('viewBox', '-100 -100 200 200'); s.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) { const p = document.createElementNS(NS, 'path'); s.append(p); HEAR.el.push(p) }
    $('hud').append(s); HEAR.box = s;
  }
  for (let i = 0; i < 3; i++) {
    const o = HEAR.L[i], p = HEAR.el[i];
    let a = 0;
    if (o && al && me) {
      const v = sub(o.p, me.pos), D = CAMV.D || dirOf(me.look), yaw = atan2(D[0], D[2]);
      /* 0 straight ahead (up on the ring), clockwise to the right */
      const an = wrapA(yaw - atan2(v[0], v[2])) + o.off;
      /* in plain view in front of you: your eyes have it */
      const seen = abs(an) < .45 && dist(o.p, me.pos) < 60 && los(CAMV.pos || add(me.pos, [0, eyeY(me), 0]), add(o.p, [0, 2, 0]));
      a = seen ? 0 : o.k * smooth(1.5, .4, T0 - o.t) * smooth(0, .12, T0 - o.t0 + .02);
      if (a > .01) {
        const pt = t => (84 * sin(t)).toFixed(2) + ' ' + (-84 * cos(t)).toFixed(2);
        p.setAttribute('d', 'M' + pt(an - o.w) + 'A84 84 0 0 1 ' + pt(an + o.w));
        p.style.strokeWidth = (1.4 + 3.2 * o.k).toFixed(1);
      }
    }
    p.style.opacity = a.toFixed(2);
  }
}
