/* ===== Where you hold your torch =====
   A torch held in front of the chest puts its flame right in your own eyes. People hold one up and out
   to the side, above the shoulder, so the light falls ahead of them and the flame stays out of their
   line of sight. Three heights:
     0 Low     out in front at the waist: lights your feet (and you see its glare)
     1 Side    up and out beside the head: the default
     2 Raised  high overhead: throws the light farther
   Running, the arm comes forward and low (unless you are deliberately holding it raised).
   The resting height is a setting (S.torch); the mouse wheel, the torch key (S.keys.torch, T) and the
   D-pad right raise and lower it in play, and looking well down or up moves it too (touch has no extra button). The level travels to the host in the input (I.th) and on to
   everyone in the snapshot (e.th), so other players see where you hold it. */

const TORCH_LV = {low: 0, side: 1, raised: 2};
/* hand offsets in the chest frame [out to the side, up, forward] and the shaft's tilt [out, up, forward] */
const TORCH_POSE = [
  {t: [.34, -.24, .27], g: [.14, 1, .26]},
  {t: [.40, .27, .15], g: [.28, 1, .06]},
  {t: [.27, .64, .20], g: [.10, 1, .10]},
];
const TORCH_RUN = {t: [.33, -.10, .42], g: [.10, 1, .55]};

/* the local player's current level (starts at the setting, nudged in play) */
const TQ = {lv: null, pad: 0};
const torchRest = () => TORCH_LV[S.torch] ?? 1;
function torchLevel() { if (TQ.me !== G.me) { TQ.me = G.me; TQ.lv = null } if (TQ.lv == null) TQ.lv = torchRest(); return TQ.lv }
function torchNudge(d, wrap) {
  const e = G.me; if (!e || e.mon || !e.lt || e.lt.k != 'torch' || paused) return;
  const v = torchLevel() + d;
  TQ.lv = wrap ? (v + 3) % 3 : clamp(v, 0, 2);
}

/* called by readInput (85): the level the player wants this frame */
function torchInput(e) {
  if (e.mon) return undefined;
  /* D-pad right steps the torch up, wrapping round to low */
  if (typeof padOf == 'function' && DEV == 'pad') { const g = padOf(), b = !!(g && g.buttons[15] && g.buttons[15].pressed); if (b && !TQ.pad) torchNudge(1, 1); TQ.pad = b }
  return torchLevel();
}

addEventListener('wheel', ev => {
  if (!playing() || paused || !G.me || G.phase != 'play' || !$('set').hidden) return;
  if (abs(ev.deltaY) < 1) return;
  /* one notch per gesture: trackpads send a stream of small deltas */
  const now = performance.now(); if (now - (TQ.wt || 0) < 180) return; TQ.wt = now;
  torchNudge(ev.deltaY < 0 ? 1 : -1);
}, {passive: true});
addEventListener('keydown', ev => {
  if (ev.repeat || !S.keys.torch || ev.code != S.keys.torch || /INPUT/.test(ev.target.tagName) || capt) return;
  if (playing() && G.phase == 'play') torchNudge(1, 1);
});

/* the rig asks where the torch hand goes (11-rig, role 'light'). R is the rig, sg the side (+1 left),
   run 0..1, sw the walking arm swing, c the rig clock */
function torchHold(R, e, sg, run, sw, c, fpv, dt) {
  /* looking down at your feet brings the torch down to light them; looking up lifts it a little. This is
     the quick way on a touch screen, and it is what anyone holding a torch does without thinking */
  const pt = e.pitch || 0, look = -smooth(.35, .8, -pt) * 1.1 + smooth(.3, .7, pt) * .6;
  /* your own torch answers your input at once, without waiting for the host's echo */
  const own = G.me && e.id === G.me.id && G.phase != 'menu' ? torchLevel() : null;
  const lv = clamp((own ?? e.th ?? (G.phase == 'menu' ? torchRest() : 1)) + look, 0, 2);
  /* the arm moves between heights, it does not jump */
  R.thS = R.thS == null ? lv : damp(R.thS, lv, 4.5, dt);
  const L = clamp(R.thS, 0, 2), i = min(1, floor(L)), u = smooth(0, 1, L - i), A = TORCH_POSE[i], B = TORCH_POSE[i + 1];
  const t = mix3(A.t, B.t, u), g = mix3(A.g, B.g, u);
  /* at a run the torch comes forward and low, out of the legs' way, unless deliberately held high */
  const rk = run * (1 - smooth(1.3, 1.9, L));
  const T = mix3(t, TORCH_RUN.t, rk), Gr = mix3(g, TORCH_RUN.g, rk);
  /* the arm is alive: a slow drift, the stride's swing, a held-up arm tiring a little over time */
  const hi = smooth(.8, 2, L);
  T[0] += .015 * sin(c * 1.3); T[1] += .012 * sin(c * 2.1) - .03 * hi * (e.tired ? 1 : 0); T[2] += sw * (.04 + .06 * rk);
  /* standing about, now and then the arm is shifted: lifted a little, the grip eased, and settled again */
  if ((R.idl || 0) > 2) { R.fgT = (R.fgT ?? 3 + random() * 4) - dt; if (R.fgT < 0) { R.fgT = 6 + random() * 7; R.fg = 0 } }
  R.fg = (R.fg ?? 9) + dt; const fk = R.fg < 1.6 ? sin(PI * R.fg / 1.6) ** 2 : 0;
  T[1] += .05 * fk; T[0] += .025 * fk; T[2] -= .02 * fk;
  /* first person: the arm sits further out, so the torch is at the edge of the view rather than a big hand
     and a flame in front of your eyes; held high it goes up and out of sight and only its light shows */
  if (fpv) { T[2] += .12 * (1 - rk) - .06 * hi; T[0] += .12 * hi + .1 * rk + .05 * (1 - hi); T[1] += .1 * hi }
  T[0] *= sg;
  return {t: T, g: Gr};
}
