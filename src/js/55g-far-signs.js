/* ===== What shows from far off (owner messages 155 to 161 and 224) =====
   "Just make sure like the flares leave smoke rising to the sky or something, and they give off more light, something so
   that they're visible from afar. That's what a flare does. You don't have HUD elements telling you where to go."
   So nothing on the screen points anywhere. The place itself shows, over the trees:
   - red flares: a thick column of smoke that the flares light red from below, leaning with the wind, a hard glare
     at its foot, and now and then one shot up high that hangs under its small parachute and burns its way down.
   - a job to do: its lantern, a column of blue smoke, and a thin beam of light straight up into the sky.
   Not from everywhere: among the trunks you see little of it; from open ground, a hill, a tower or a tree you do.
   All of it comes from the clock of the night (G.t), so everybody sees the same column and the same rocket. */
const SKYS = {top: 125, puffs: 36, rise: 5.2, every: 48, up: 3.2, hang: 26, high: 165};
/* how much of something this far off is left to see: d metres through the night's fog and rain */
const farClear = (d, r, thick) => { const W = wxAt(), R = lerp(r, thick, clamp(max(W.f, W.r * .8))); return clamp(1.15 - d / R) };
function flareSigns(p, d, cam, parts, LC, i) {
  const wd = WX.wd, W = wxAt(), lean = .1 + .55 * clamp(W.w), k = farClear(d, 1500, 170), fl = .88 + .12 * sin(T0 * 6.1 + i * 2) * sin(T0 * 2.3 + i);
  if (k > .01) {
    /* the column: puffs that rise, spread, lean and thin out; red from the fire below, then grey against the sky */
    for (let n = 0; n < SKYS.puffs; n++) {
      const u = frac(G.t * SKYS.rise / SKYS.top + n / SKYS.puffs + i * .37), y = u * SKYS.top, a = smooth(0, .05, u) * (1 - smooth(.55, 1, u)), g = hsh(n, i, 91), h = hsh(n, i, 92);
      const x = lean * y * (.6 + .4 * u) + (g - .5) * 3 * u, z = (h - .5) * 3 * u + sin(y * .05 + G.t * .1) * 1.6 * u, red = exp(-y / 34) * fl, lit = .02 + .03 * u;
      parts.push({p: [p[0] + wd[0] * x - wd[1] * z, p[1] + .6 + y, p[2] + wd[1] * x + wd[0] * z], s: .7 + 7.5 * u ** .8, t: 3, r: 1.25, a: (g - .5) * 1.2, sd: h, c: [lit + .95 * red, lit + .075 * red, lit * 1.1 + .04 * red, .8 * a * k]});
    }
    /* the glare of the fire itself, small and bright (message 227: a distinct thing, never a red morning in the forest) */
    const q = k * smooth(10, 60, d) * fl;
    if (q > .01) for (const [y, s, c] of [[2, 3.2, 1.1], [6, 5, .4], [13, 7, .16]]) parts.push({p: [p[0] + wd[0] * lean * y * .5, p[1] + y, p[2] + wd[1] * lean * y * .5], s, t: 0, c: [c * q, c * .09 * q, c * .05 * q, 1]});
  }
  /* the one shot up high */
  const t = (G.t + 20 + i * 19) % SKYS.every, k2 = farClear(d, 2400, 330);
  if (t > SKYS.up + SKYS.hang || k2 < .01) return;
  const rising = t < SKYS.up, v = rising ? 1 - (1 - t / SKYS.up) ** 2 : 1, dn = rising ? 0 : (t - SKYS.up) / SKYS.hang, y = SKYS.high * v - 78 * dn, dr = (rising ? 0 : (t - SKYS.up)) * (1 + 3 * clamp(W.w));
  const P = [p[0] + wd[0] * dr + (rising ? 0 : sin(T0 * 1.1) * .5), p[1] + y, p[2] + wd[1] * dr], b = (rising ? .55 : 1 - smooth(.86, 1, dn)) * (.85 + .15 * sin(T0 * 31) * sin(T0 * 9.7)), dc = dist(P, cam);
  parts.push({p: P, s: .22 + dc * .0062, t: 0, c: [9 * b * k2, 1.1 * b * k2, .45 * b * k2, 1]}, {p: P, s: .08 + dc * .0016, t: 0, c: [30 * b, 11 * b, 6 * b, 1]}, {p: P, s: 3 + dc * .012, t: 0, c: [.6 * b * k2, .06 * b * k2, .03 * b * k2, 1]});
  for (let n = 1; n < 7; n++) parts.push({p: [P[0] - wd[0] * n * .3 * (rising ? 0 : 1), P[1] + (rising ? -n * 4.5 : n * 2.6), P[2]], s: .5 + n * .42, t: 3, r: 1, a: n, sd: n * .13, c: [.32 * b / n, .035 * b / n, .02 * b / n, .3 * k2 * (1 - n / 7.5)]});
  /* it lights the woods under it red */
  if (dc < 180) LC.push({p: P, c: [80 * b, 9 * b, 3.8 * b], r: 130, i: 900 + i});
}
/* over a job to do (message 225: "It's probably not red smoke, but like blue smoke or like beams of light in the sky showing
   where the tasks have been dropped"): whoever left the lantern there set off blue smoke, and stood a strong lamp on the
   ground that points straight up. The beam is thin and pale, best seen in fog and mist, and swings a very little */
function taskSigns(p, d, cam, parts, LC, i, warm) {
  const wd = WX.wd, W = wxAt(), k = farClear(d, 900, 150), lean = .12 + .6 * clamp(W.w), fl = .92 + .08 * sin(T0 * 3.3 + i * 2);
  if (k < .01) return;
  const N = 26, top = 80;
  if (!warm) for (let n = 0; n < N; n++) {
    const u = frac(G.t * 4.2 / top + n / N + i * .41), y = u * top, a = smooth(0, .06, u) * (1 - smooth(.5, 1, u)), g = hsh(n, i, 93), h = hsh(n, i, 94), x = lean * y * (.6 + .4 * u) + (g - .5) * 4 * u, z = (h - .5) * 4 * u, lit = .018 + .025 * u, b = exp(-y / 30) * fl;
    parts.push({p: [p[0] + wd[0] * x - wd[1] * z, p[1] + .4 + y, p[2] + wd[1] * x + wd[0] * z], s: .55 + 5.5 * u ** .8, t: 3, r: 1.25, a: (g - .5) * 1.2, sd: h, c: [lit + .06 * b, lit + .24 * b, lit + .8 * b, .75 * a * k]});
  }
  /* the beam: long thin glows one over the other, dying away upwards */
  const c = warm ? [.5, .3, .12] : [.22, .42, .75], th = .9 + .5 * clamp(W.f), q = k * smooth(6, 26, d) * fl, sx = sin(T0 * .21 + i) * .02, sz = cos(T0 * .17 + i) * .02;
  if (q > .01) for (let n = 0; n < 14; n++) { const y = 3 + n * 9, w = .55 + n * .16 + d * .0012, e = q * th * .34 * (1 - n / 14) ** 1.4; parts.push({p: [p[0] + sx * y, p[1] + y, p[2] + sz * y], s: w, r: 9 / w, a: 0, t: 0, c: [c[0] * e, c[1] * e, c[2] * e, 1]}) }
  if (d < 90) LC.push({p: [p[0], p[1] + 1.6, p[2]], c: warm ? [9 * fl, 5 * fl, 2 * fl] : [3.5 * fl, 8 * fl, 17 * fl], r: 17, i: 940 + i});
}

/* ---- the goal in words ----
   In the corner for a few seconds when it is new or something of it is done, while there is something to say about it, and
   for as long as a clock is running that decides the night. Then the screen is empty again: the pause screen has it. */
const GOAL_S = 9;
function goalShown(S, st) {
  const D = G.md, k = D.st + '|' + st + '|' + D.d.join() + '|' + (modeId() == 'classic' && G.inf ? lastLeft() : 0);
  if (goalShown.md !== D || goalShown.k != k) { goalShown.md = D; goalShown.k = k; goalShown.u = T0 + GOAL_S }
  /* (a cold campfire right in front of you: what it needs) */
  if (S && S.k == 'fire' && st == 'play' && openTasks(S).some(x => dist2(x.p, G.me.pos) < 6)) return true;
  return st == 'out' || st == 'dead' || !!S && (S.k == 'wait' || S.k == 'board') || T0 < goalShown.u || !!(modeNote.n && T0 < modeNote.n.u);
}
