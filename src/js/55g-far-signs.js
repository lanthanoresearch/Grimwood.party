/* ===== What shows from far off (owner messages 155 to 161 and 224) =====
   "Just make sure like the flares leave smoke rising to the sky or something, and they give off more light, something so
   that they're visible from afar. That's what a flare does. You don't have HUD elements telling you where to go."
   So nothing on the screen points anywhere. The place itself shows, over the trees:
   - red flares burning on the ground: a hard glare, and a thick column of smoke over them that they light red from below,
     leaning with the wind.
   - a job to do: its lamp, and a column of blue smoke lit by it.
   Nothing hangs in the sky by itself (message 230).
   Not from everywhere: among the trunks you see little of it; from open ground, a hill, a tower or a tree you do.
   All of it comes from the clock of the night (G.t), so everybody sees the same column. */
const SKYS = {top: 125, puffs: 36, rise: 5.2};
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
}
/* over a job to do: whoever left the lamp there set off blue smoke beside it (messages 225, 230) */
function taskSigns(p, d, cam, parts, LC, i, warm) {
  const wd = WX.wd, W = wxAt(), k = farClear(d, 900, 150), lean = .12 + .6 * clamp(W.w), fl = .92 + .08 * sin(T0 * 3.3 + i * 2);
  if (k < .01) return;
  const N = 26, top = 80;
  if (!warm) for (let n = 0; n < N; n++) {
    const u = frac(G.t * 4.2 / top + n / N + i * .41), y = u * top, a = smooth(0, .06, u) * (1 - smooth(.5, 1, u)), g = hsh(n, i, 93), h = hsh(n, i, 94), x = lean * y * (.6 + .4 * u) + (g - .5) * 4 * u, z = (h - .5) * 4 * u, lit = .018 + .025 * u, b = exp(-y / 30) * fl;
    parts.push({p: [p[0] + wd[0] * x - wd[1] * z, p[1] + .4 + y, p[2] + wd[1] * x + wd[0] * z], s: .55 + 5.5 * u ** .8, t: 3, r: 1.25, a: (g - .5) * 1.2, sd: h, c: [lit + .06 * b, lit + .24 * b, lit + .8 * b, .75 * a * k]});
  }
  /* the lamp at its foot, small and bright */
  const c = warm ? [1, .6, .24] : [.3, .62, 1.15], q = k * smooth(5, 30, d) * fl;
  if (q > .01) for (const [y, s, b] of [[1.6, 2.2, .8], [5, 4, .24]]) parts.push({p: [p[0], p[1] + y, p[2]], s, t: 0, c: [c[0] * b * q, c[1] * b * q, c[2] * b * q, 1]});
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
