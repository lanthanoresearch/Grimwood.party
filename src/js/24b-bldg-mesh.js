/* ===== Building meshes: walls laid course by course round the openings, roofs, porches, chimneys, doors =====
   For every plan (24-bldg) this builds, once at load:
   - shell: everything that never changes, with holes where breakable parts go;
   - full: the shell with every part whole (what an untouched building draws: one mesh, one draw call);
   - per breakable opening: a whole part (the wall round a door or window with its frame, or the rotten patch) and a
     torn part (splintered stubs round the hole and boards on the floor);
   - per roof spot: the patch whole, and the hole with broken rafters and hanging shingles;
   - door leaves (they swing on their hinges, or slide on a rail).
   Walls are real courses (logs, laps of clapboard, planks, stone blocks, metal siding) cut exactly round each hole. */

const wP = (W, c, y, o) => [W.a[0] + W.d[0] * c + W.n[0] * o, y, W.a[1] + W.d[1] * c + W.n[1] * o];
/* box axes on a wall: x along it, y up (leaning out by t), z out of the wall */
const wR = (W, t = 0) => { const ct = cos(t), st = sin(t); return [W.d[0], 0, W.d[1], W.n[0] * st, ct, W.n[1] * st, W.n[0] * ct, -st, W.n[1] * ct] };
const wBox = (m, W, c, y, o, hc, hy, ho, layer, opt = {}, t = 0) => box(m, wP(W, c, y, o), [hc, hy, ho], wR(W, t), layer, opt);
/* interval [a,b] minus the cuts */
function ivSub(iv, cuts) {
  let out = [iv];
  for (const [a, b] of cuts) { const n = []; for (const [x, y] of out) { if (b <= x || a >= y) n.push([x, y]); else { if (a > x) n.push([x, a]); if (b < y) n.push([b, y]) } } out = n }
  return out.filter(q => q[1] - q[0] > .04);
}
/* where along [c0,c1] the wall reaches at least height y (gable ends narrow as they rise) */
function ivTop(c0, c1, top, y) {
  const out = []; let s = null;
  for (let c = c0; c <= c1 + 1e-6; c += .07) { const ok = top(min(c, c1)) >= y; if (ok && s == null) s = c; if (!ok && s != null) { out.push([s, c - .035]); s = null } }
  if (s != null) out.push([s, c1]);
  return out;
}
const opHole = o => [o.c - o.hw, o.c + o.hw, o.y0, o.y1];
const opTorn = o => [o.c - o.tw, o.c + o.tw, o.t == 'door' || o.t == 'frame' ? -1 : .18, o.ty];

/* --- one wall region in its material ---
   R: {c0, c1, y0, top(c), holes: [[c0,c1,y0,y1]], rot (a rotten patch: darker, gaps), outer: draw the corner overhangs} */
function bmFill(m, P, W, R, r) {
  const mat = W.s == 'i' ? (P.mat == 'log' || P.mat == 'stone' ? 'board' : P.mat) : P.mat;
  const cutsAt = (y0, y1) => R.holes.filter(h => h[2] < y1 - .02 && h[3] > y0 + .02).map(h => [h[0], h[1]]);
  /* horizontal courses: logs, laps, stone blocks, siding */
  const courses = (dh, off, draw, yMax = 1e9) => {
    for (let k = 0; ; k++) {
      const ya = R.y0 + off + k * dh, yb = ya + dh;
      if (ya > min(yMax, 12) || ya > 20) break;
      if (yb <= R.y0 + .01) continue;
      for (const span of ivTop(R.c0, R.c1, c => min(yMax, R.top(c)), ya + dh * .55))
        for (const iv of ivSub(span, cutsAt(ya, yb))) draw(iv[0], iv[1], ya, yb, k);
    }
  };
  /* vertical boards across [c0,c1], cut round the holes */
  const boards = (bw, draw, yMax = 1e9) => {
    const br = [R.c0, R.c1]; for (const h of R.holes) br.push(clamp(h[0], R.c0, R.c1), clamp(h[1], R.c0, R.c1));
    const xs = [...new Set(br.map(v => +v.toFixed(3)))].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1]; if (b - a < .03) continue;
      const n = max(1, round((b - a) / bw)), w = (b - a) / n;
      for (let j = 0; j < n; j++) {
        const c = a + (j + .5) * w, cuts = R.holes.filter(h => h[0] < c && h[1] > c).map(h => [h[2], h[3]]);
        for (const iv of ivSub([R.y0, min(yMax, R.top(c))], cuts)) draw(c, w, iv[0], iv[1]);
      }
    }
  };
  const rotL = R.rot ? MAT.BOARDG : null, side = W.s == 'r' || W.s == 'l';
  if (mat == 'log') {
    const lay = rotL || L.OAK;
    courses(.27, side ? .135 : 0, (a, b, ya, yb, k) => {
      const rr = .14 * (.9 + .18 * r()) * (R.rot ? .85 : 1), y = (ya + yb) / 2 + (R.rot ? -.02 : 0);
      const ea = R.outer && a < .05 ? -.24 - r() * .1 : 0, eb = R.outer && b > W.len - .05 ? .24 + r() * .1 : 0;
      const A = wP(W, a + ea, y, 0), B = wP(W, b + eb, y, 0), M = mix3(A, B, .5); M[1] -= .012 * (b - a) / 3;
      m.tube([A, M, B], [rr, rr * .97, rr * .94], 8, lay, {ur: 2, vs: .5, cap: L.RINGS});
      /* chinking between the logs */
      if (!R.rot && b - a > .3) wBox(m, W, (a + b) / 2, ya + .005, 0, (b - a) / 2, .03, .09, MAT.LGREY, {us: 1.5});
    }, min(P.h, 99));
    /* the gable above the logs: weathered boards */
    if (P.roof == 'gable' && !side && W.s != 'i') {
      boards(.21, (c, w, y0, y1) => { if (y1 > P.h) wBox(m, W, c, (max(y0, P.h - .05) + y1) / 2, .02, w / 2 - .006, (y1 - max(y0, P.h - .05)) / 2, .02, MAT.BOARD, {ou: r(), us: .8}) }, 99);
    }
  } else if (mat == 'board' || mat == 'barn') {
    const lay = rotL || (mat == 'barn' ? MAT.BARNRED : P.boardL || MAT.BOARD);
    boards(.22, (c, w, y0, y1) => {
      if (!R.part && r() < .025) return;                                     /* a missing board here and there */
      const t1 = y1 - (r() < .06 ? r() * .4 : 0), t0 = y0 + (R.rot ? r() * .25 : 0);
      if (t1 - t0 < .05) return;
      wBox(m, W, c, (t0 + t1) / 2, W.th - .014, w / 2 - .007, (t1 - t0) / 2, .014, lay, {ou: r(), us: .9, ao: .92}, (r() - .5) * .012);
      if (r() < .5) wBox(m, W, c + w / 2, (t0 + t1) / 2, W.th + .01, .025, (t1 - t0) / 2 - .02, .012, lay, {ou: r(), us: .9});
    });
    /* girts inside: two rails the boards are nailed to */
    for (const y of [.95, 2.05]) if (y < P.h - .2) for (const iv of ivSub([R.c0, R.c1], cutsAt(y - .05, y + .05))) if (!R.part) wBox(m, W, (iv[0] + iv[1]) / 2, y, -W.th + .04, (iv[1] - iv[0]) / 2, .05, .035, L.PLANK, {us: .8});
  } else if (mat == 'clap') {
    const lay = rotL || P.paint || MAT.WHITEP;
    courses(.18, 0, (a, b, ya, yb) => wBox(m, W, (a + b) / 2, (ya + yb) / 2, W.th - .016, (b - a) / 2, .1, .016, lay, {ou: r(), us: .7}, -.07));
    /* plank lining inside */
    courses(.6, 0, (a, b, ya, yb) => wBox(m, W, (a + b) / 2, (ya + yb) / 2, -W.th + .012, (b - a) / 2, .3 - .004, .012, MAT.STAIN, {ou: r(), us: .6}));
  } else if (mat == 'stone') {
    courses(.3, 0, (a, b, ya, yb, k) => {
      let c = a;
      while (c < b - .04) {
        const l = min(b - c, .26 + r() * .4), top = R.top(c + l / 2), crumble = P.roof == 'none' && yb > top - .35 && r() < .45;
        /* rough field stones, not cut blocks: uneven sizes, set in and out of the face, tilted; fire-blackened more the
           higher they are (the roof burnt above them), rock-grey low down */
        if (!crumble) {
          const sh = (r() - .5) * .07, hy = .118 + r() * .03, soot = r() < .25 + .6 * clamp(ya / 2.4);
          box(m, wP(W, c + l / 2, (ya + yb) / 2 + (r() - .5) * .04, sh), [l / 2 - .02 - r() * .02, hy, W.th + .01 + r() * .05],
            m3m(wR(W, (r() - .5) * .05), rotYXZ((r() - .5) * .12, (r() - .5) * .1, (r() - .5) * .08)), soot ? MAT.SOOT : L.ROCK, {ou: r(), us: .5});
          /* dark mortar in the joint behind it */
          if (r() < .5) wBox(m, W, c + l / 2, ya + .01, -.02, l / 2, .03, W.th - .02, MAT.BLACK);
        }
        c += l;
      }
    });
  } else if (mat == 'metal') {
    courses(.3, 0, (a, b, ya, yb) => wBox(m, W, (a + b) / 2, (ya + yb) / 2, W.th - .012, (b - a) / 2, .152, .012, ya > .9 && ya < 1.3 ? MAT.METAL : MAT.LGREY, {us: .4}, -.03));
    courses(.6, 0, (a, b, ya, yb) => wBox(m, W, (a + b) / 2, (ya + yb) / 2, -W.th + .012, (b - a) / 2, .3 - .004, .012, MAT.STAIN, {ou: r(), us: .6}));
  }
}

/* --- frames and what fills an opening --- */
function bmFrame(m, P, W, o, r) {
  const trim = P.mat == 'clap' ? MAT.WHITEP : P.mat == 'metal' ? MAT.LGREY : P.mat == 'stone' ? L.STONE : P.mat == 'barn' ? MAT.WHITEP : L.PLANK;
  const d = W.th + .03, hw = o.hw, y0 = o.y0, y1 = o.y1;
  if (o.t == 'gap' || o.glassless && P.mat == 'stone') return;
  /* jambs and the head (a pointed head on the chapel's windows) */
  for (const s of [-1, 1]) wBox(m, W, o.c + s * (hw + .045), (y0 + y1) / 2, 0, .045, (y1 - y0) / 2 + .045, d, trim, {us: .8});
  if (o.arch) { const an = atan2(hw * .9, hw + .04); for (const s of [-1, 1]) { const A = wP(W, o.c + s * (hw + .04), y1, 0), B = wP(W, o.c, y1 + hw * .9, 0); box(m, mix3(A, B, .5), [hypot(hw + .04, hw * .9) / 2 + .05, .045, d], m3m(wR(W), rotYXZ(0, 0, -s * an)), trim) } }
  else wBox(m, W, o.c, y1 + .045, 0, hw + .09, .045, d, trim, {us: .8});
  if (o.t == 'win') {
    wBox(m, W, o.c, y0 - .03, .05, hw + .1, .03, d + .05, trim, {us: .8});                     /* sill */
    if (o.glassless) return;
    /* sash with a cross of glazing bars, panes whole, cracked or gone with shards in the corners */
    const nx = o.arch ? 2 : 2, ny = o.arch ? 4 : 2;
    for (let i = 1; i < nx; i++) wBox(m, W, o.c - hw + 2 * hw * i / nx, (y0 + y1) / 2, 0, .02, (y1 - y0) / 2, .025, trim);
    for (let j = 1; j < ny; j++) wBox(m, W, o.c, y0 + (y1 - y0) * j / ny, 0, hw, .02, .025, trim);
    if (!o.board) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const cx = o.c - hw + (i + .5) * 2 * hw / nx, cy = y0 + (j + .5) * (y1 - y0) / ny, hx = hw / nx - .02, hy = (y1 - y0) / ny / 2 - .02, q = r();
      if (q < .7) wBox(m, W, cx, cy, -.005, hx, hy, .004, MAT.GLASS);
      /* a pane gone: one jagged shard left in a corner, tucked into the bars (it never floats in the hole) */
      else { const sx = r() < .5 ? -1 : 1, sy = r() < .5 ? -1 : 1, a = .3 + r() * .25;
        box(m, wP(W, cx + sx * hx, cy + sy * hy, -.005), [hx * a, hy * a * .8, .004], m3m(wR(W), rotYXZ(0, 0, PI / 4 * sx * sy)), MAT.GLASS) }
    }
    if (o.board) for (let k = 0; k < 3; k++) { const y = y0 + .2 + k * (y1 - y0 - .4) / 2; box(m, wP(W, o.c, y, d + .02), [hw + .14, .085, .014], m3m(wR(W), rotYXZ(0, 0, (r() - .5) * .35)), MAT.BOARD, {ou: r()}) }
    if (o.curtain) for (const s of [-1, 1]) wBox(m, W, o.c + s * (hw - .16 - r() * .1), (y0 + y1) / 2 + .05, -W.th - .04, .16 + r() * .08, (y1 - y0) / 2 + .05, .01, s < 0 ? MAT.RED : MAT.WHITE, {us: 1});
    /* a shutter on a log cabin, one of them hanging by a hinge */
    if (P.mat == 'log' && !o.board) for (const s of [-1, 1]) { const hang = s > 0 && r() < .6; box(m, wP(W, o.c + s * (hw + .1 + hw / 2), (y0 + y1) / 2 - (hang ? .15 : 0), d + .03), [hw / 2, (y1 - y0) / 2, .02], m3m(wR(W), rotYXZ(0, 0, hang ? s * .35 : 0)), MAT.GREEN, {ou: r(), us: .9}) }
  }
}
/* torn edges: stubs of what was there, splinters, and wreckage on the floor both sides */
function bmTorn(m, P, W, o, r) {
  const [c0, c1, ya, yb] = opTorn(o), y0 = max(ya, 0), mat = P.mat, lay = mat == 'log' ? L.OAK : mat == 'barn' ? MAT.BARNRED : mat == 'clap' ? (P.paint || MAT.WHITEP) : mat == 'metal' ? MAT.LGREY : mat == 'stone' ? MAT.SOOT : P.boardL || MAT.BOARD;
  if (mat == 'board' || mat == 'barn') {
    for (let c = c0 + .11; c < c1; c += .22) {
      const lb = r() * .6, lt = r() * .5;
      if (lb > .08) wBox(m, W, c, y0 + lb / 2, W.th - .014, .1, lb / 2, .014, lay, {ou: r()}, (r() - .5) * .3);
      if (lt > .08) box(m, wP(W, c, yb - lt / 2, W.th - .014), [.1, lt / 2, .014], m3m(wR(W), rotYXZ(0, (r() - .5) * .4, (r() - .5) * .5)), lay, {ou: r()});
    }
  } else {
    const dh = mat == 'log' ? .27 : mat == 'stone' ? .3 : mat == 'metal' ? .3 : .18;
    for (let y = y0 + dh / 2; y < yb; y += dh) for (const s of [-1, 1]) {
      const l = .08 + r() * (mat == 'stone' ? .2 : .45), c = s < 0 ? c0 + l / 2 : c1 - l / 2;
      if (mat == 'log') { const A = wP(W, s < 0 ? c0 - .02 : c1 + .02, y, 0), B = wP(W, s < 0 ? c0 + l : c1 - l, y - r() * .08, (r() - .5) * .1); m.tube([A, B], [.13, .1], 7, L.OAK, {ur: 2, cap: MAT.ASH}) }
      else box(m, wP(W, c, y, W.th * .5), [l / 2, dh * .45, mat == 'stone' ? W.th : .016], m3m(wR(W), rotYXZ((r() - .5) * .3, (r() - .5) * .2, (r() - .5) * .25)), lay, {ou: r()});
    }
    /* a few pieces left hanging from the top */
    for (let i = 0; i < 3; i++) { const c = lerp(c0, c1, .15 + r() * .7), l = .3 + r() * .5; box(m, wP(W, c, yb - l * .4, W.th * .3), [.05, l / 2, .02], m3m(wR(W), rotYXZ(0, (r() - .5) * .5, (r() - .5) * .8)), lay, {ou: r()}) }
  }
  /* the frame split: a jamb hanging off one side */
  if (o.t == 'door' || o.t == 'win' || o.t == 'frame') box(m, wP(W, c0 + .08, y0 + .7, 0), [.045, .7, W.th], m3m(wR(W), rotYXZ(0, 0, .35)), L.PLANK);
  /* splinters and boards on the floor, inside and out */
  for (let i = 0; i < 9; i++) {
    const c = lerp(c0 - .3, c1 + .3, r()), o_ = (r() - .5) * 3.2, a = r() * TAU, l = .2 + r() * .7;
    const p = wP(W, c, mat == 'stone' ? .1 : .03, o_); p[1] = (o_ > 0 ? -.05 : .02) + r() * .04;
    box(m, p, mat == 'stone' ? [.15 + r() * .1, .1, .12 + r() * .1] : [l / 2, .012, .05 + r() * .04], rotYXZ(a, (r() - .5) * .3, (r() - .5) * .2), lay, {ou: r()});
  }
}

/* --- roofs ---
   a slope: positions o + D*t + A*a for t in [0, Lt] down the slope and a in [a0, a1] along it; N its outward normal.
   keep(t, a): this bit is drawn here (holes and patches go to their parts) */
function bmSlope(m, P, S, keep, r, rot) {
  const {o, D, A, N, Lt, a0, a1} = S, Rm = [...A, ...N, ...D];
  const at = (t, a, n) => [o[0] + D[0] * t + A[0] * a + N[0] * n, o[1] + D[1] * t + A[1] * a + N[1] * n, o[2] + D[2] * t + A[2] * a + N[2] * n];
  const runs = (t) => { const out = []; let s = null; for (let a = a0; a <= a1 + 1e-6; a += .08) { const k = keep(t, min(a, a1)); if (k && s == null) s = a; if (!k && s != null) { out.push([s, a - .04]); s = null } } if (s != null) out.push([s, a1]); return out.filter(q => q[1] - q[0] > .1) };
  const runsT = (a) => { const out = []; let s = null; for (let t = 0; t <= Lt + 1e-6; t += .08) { const k = keep(min(t, Lt), a); if (k && s == null) s = t; if (!k && s != null) { out.push([s, t - .04]); s = null } } if (s != null) out.push([s, Lt]); return out.filter(q => q[1] - q[0] > .1) };
  if (P.rmat == 'shingle') {
    for (let t = .12; t < Lt; t += .21) for (const [a, b] of runs(t)) {
      const lay = rot ? MAT.BOARDG : MAT.SHINGLE;
      if (rot && r() < .3) continue;
      box(m, at(t, (a + b) / 2, -.03 + (r() - .5) * .006), [(b - a) / 2, .018, .13], m3m(Rm, rotYXZ(0, 0, 0)), lay, {ou: r(), us: .9});
    }
  } else {
    for (let a = a0 + .43; a < a1; a += .86) for (const [t0, t1] of runsT(a)) {
      if (rot && r() < .25) continue;
      const c = at((t0 + t1) / 2, a, -.03 + r() * .015), lay = L.RUST;
      box(m, c, [.43, .01, (t1 - t0) / 2 + .02], Rm, lay, {ou: r(), us: .35});
      for (const q of [-.29, 0, .29]) box(m, add(c, mul(A, q)), [.022, .018, (t1 - t0) / 2 + .02], Rm, lay, {ou: r(), us: .35});
    }
  }
  /* boards under it, and the rafters you see from inside */
  for (let t = .3; t < Lt; t += .6) for (const [a, b] of runs(t)) box(m, at(t, (a + b) / 2, -.075), [(b - a) / 2, .012, .295], Rm, L.PLANK, {ou: r(), us: .7});
  for (let a = a0 + .15; a < a1; a += .62) for (const [t0, t1] of runsT(a)) box(m, at((t0 + t1) / 2, a, -.16), [.035, .07, (t1 - t0) / 2], Rm, L.PLANK, {us: .6});
}
/* the slopes of a plan's roof */
function bmSlopes(P) {
  const ov = .45, out = [];
  if (P.roof == 'gable') {
    const A_ = atan2(P.top - P.h, P.w), ca = cos(A_), sa = sin(A_), Lt = (P.w + ov) / ca;
    for (const s of [-1, 1]) out.push({o: [0, P.top + .14, 0], D: [s * ca, -sa, 0], A: [0, 0, 1], N: [s * sa, ca, 0], Lt, a0: -P.l - ov, a1: P.l + ov, uv: (t, a) => [s * t * ca, a]});
  } else if (P.roof == 'shed') {
    const k = (P.top - P.h) / (2 * P.l), B_ = Math.atan(k), cb = cos(B_), sb = sin(B_), y0 = P.h + k * (2 * P.l + ov) + .1;
    out.push({o: [0, y0, P.l + ov], D: [0, -sb, -cb], A: [1, 0, 0], N: [0, cb, -sb], Lt: (2 * P.l + 2 * ov) / cb, a0: -P.w - ov, a1: P.w + ov, uv: (t, a) => [a, P.l + ov - t * cb]});
  }
  return out;
}
const rfIn = (q, u, w, m = 0) => abs(u - q.u) < q.hu + m && abs(w - q.w) < q.hw + m;
function bmRoof(m, P, r, sel) {
  /* sel: null = the shell (no spot at all), {i, rot}: only that spot's patch */
  if (P.roof == 'flat') { bmFlatRoof(m, P, r, sel); return }
  for (const S of bmSlopes(P)) {
    const keep = (t, a) => { const [u, w] = S.uv(t, a); return sel ? rfIn(P.rf[sel.i], u, w) : !P.rf.some(q => rfIn(q, u, w)) };
    bmSlope(m, P, S, keep, r, sel && sel.rot);
  }
  if (sel) return;
  /* ridge cap, and the barge boards up the gable edges */
  if (P.roof == 'gable') {
    box(m, [0, P.top + .2, 0], [.12, .04, P.l + .5], I3, P.rmat == 'tin' ? L.RUST : L.PLANK, {us: .6});
    const A_ = atan2(P.top - P.h, P.w), Lt = (P.w + .45) / cos(A_);
    for (const s of [-1, 1]) for (const e of [-1, 1]) box(m, [s * Lt * cos(A_) / 2, P.top + .1 - Lt * sin(A_) / 2, e * (P.l + .47)], [Lt / 2, .09, .025], rotYXZ(0, 0, -s * A_), P.mat == 'clap' ? MAT.WHITEP : L.PLANK);
  }
}
/* a trailer's roof: a gently rounded metal skin with a rolled edge and a vent */
function bmFlatRoof(m, P, r, sel) {
  const y = P.h + .06, ov = .06;
  if (sel) {
    const q = P.rf[sel.i];
    box(m, [q.u, y + .05, q.w], [q.hu * .6, .07, q.hw * .6], I3, MAT.LGREY); box(m, [q.u, y + .13, q.w], [q.hu * .7, .015, q.hw * .7], rotYXZ(0, .05, 0), MAT.METAL);
    box(m, [q.u, y + .01, q.w], [q.hu, .035, q.hw], I3, MAT.LGREY);
    return;
  }
  const cuts = P.rf.map(q => [q.w - q.hw, q.w + q.hw, q]);
  for (let u = -P.w - ov + .15; u < P.w + ov; u += .3) {
    const bow = .06 * (1 - (u / P.w) ** 2);
    for (const [a, b] of ivSub([-P.l - ov, P.l + ov], cuts.filter(c => abs(u - c[2].u) < c[2].hu).map(c => [c[0], c[1]])))
      box(m, [u, y + bow, (a + b) / 2], [.155, .03, (b - a) / 2], I3, MAT.LGREY, {us: .3});
  }
  for (const s of [-1, 1]) m.tube([[s * (P.w + ov), y - .02, -P.l - ov], [s * (P.w + ov), y - .02, P.l + ov]], [.05, .05], 6, MAT.LGREY, {ur: 1});
  for (const s of [-1, 1]) m.tube([[-P.w - ov, y - .02, s * (P.l + ov)], [P.w + ov, y - .02, s * (P.l + ov)]], [.05, .05], 6, MAT.LGREY, {ur: 1});
  /* inside: a panelled ceiling */
  box(m, [0, P.h - .02, 0], [P.w - P.th, .015, P.l - P.th], I3, MAT.WHITEP, {us: .5});
}
/* a roof spot that has given way: broken rafters, shingles hanging into the room, wreckage on the floor below */
function bmRoofTorn(m, P, q, r) {
  const y = bldRoofY({P, st: {rf: []}}, q.u, q.w, 0) - .1, lay = P.rmat == 'shingle' ? MAT.SHINGLE : P.rmat == 'tin' ? L.RUST : MAT.LGREY;
  for (let i = 0; i < 7; i++) { const s = r() < .5 ? -1 : 1, ax = r() < .5, u = ax ? q.u + s * q.hu * (.75 + r() * .2) : q.u + (r() - .5) * 2 * q.hu, w = ax ? q.w + (r() - .5) * 2 * q.hw : q.w + s * q.hw * (.75 + r() * .2);
    box(m, [u, y - .15 - r() * .2, w], [.2 + r() * .2, .015, .1], rotYXZ(r() * 6, (r() - .5) * 1.4, (r() - .5) * 1.4), lay, {ou: r()}) }
  for (let i = 0; i < 3; i++) box(m, [q.u + (r() - .5) * q.hu, y - .25, q.w + (r() - .5) * q.hw], [.035, .06, .4 + r() * .3], rotYXZ(r() * 6, .5 + r() * .4, 0), L.PLANK);
  for (let i = 0; i < 8; i++) box(m, [q.u + (r() - .5) * q.hu * 2.2, .03 + r() * .05, q.w + (r() - .5) * q.hw * 2.2], [.15 + r() * .25, .015, .08 + r() * .05], rotYXZ(r() * 6, (r() - .5) * .3, (r() - .5) * .3), r() < .4 ? L.PLANK : lay, {ou: r()});
}

/* --- everything else of the shell --- */
function bmExtras(m, P, r) {
  const ins = [P.w - P.th, P.l - P.th];
  /* floor */
  if (P.k == 'barn' || P.k == 'ruin') {
    box(m, [0, -.04, 0], [P.w, .05, P.l], I3, L.DIRT, {us: .4});
    for (let i = 0; i < (P.k == 'barn' ? 26 : 10); i++) box(m, [(r() - .5) * 2 * ins[0], .005, (r() - .5) * 2 * ins[1]], [.2 + r() * .4, .01, .2 + r() * .4], rotYXZ(r() * 6, 0, 0), P.k == 'barn' ? MAT.HAY : L.STONE, {ou: r()});
  } else for (let u = -P.w + .09; u < P.w; u += .18) box(m, [u, -.025, 0], [.088, .025, P.l - .02], rotYXZ(0, 0, (r() - .5) * .01), L.PLANK, {ou: r(), us: .8});
  /* the foundation, deep enough for any slope it is set on */
  for (const W of P.walls) if (W.ext) wBox(m, W, W.len / 2, -.85, P.mat == 'metal' ? .02 : .03, W.len / 2 + (P.mat == 'metal' ? .02 : .1), .82, P.mat == 'metal' ? .02 : W.th + .05, P.mat == 'metal' ? MAT.METAL : L.STONE, {us: .5});
  /* porch: deck, posts, a lean-to roof, a rail, steps */
  const pc = P.porch;
  if (pc) {
    const z0 = P.l, z1 = P.l + pc.d, x = P.w + .05;
    if (pc.mat == 'stone') { box(m, [0, -.25, (z0 + z1) / 2], [1.6, .24, pc.d / 2], I3, L.STONE, {us: .5}); box(m, [0, -.55, z1 + .25], [1.2, .2, .28], I3, L.STONE, {us: .5}) }
    else {
      for (let z = z0 + .08; z < z1; z += .16) box(m, [0, -.045, z], [x, .022, .075], rotYXZ(0, 0, (r() - .5) * .01), L.PLANK, {ou: r(), us: .8});
      for (const s of [-1, 1]) box(m, [s * (x - .05), -.5, (z0 + z1) / 2], [.05, .45, pc.d / 2], I3, L.PLANK);
      for (const [y, d] of [[-.18, .12], [-.42, .4]]) box(m, [0, y, z1 + d], [.95, .03, .14], I3, L.PLANK, {ou: r()});
      for (const s of [-1, 1]) box(m, [s * .95, -.35, z1 + .3], [.03, .2, .3], rotYXZ(0, -.6, 0), L.PLANK);
    }
    if (pc.roof) {
      const yA = P.h - .05, yB = P.h - .55, z2 = z1 + .35, a = atan2(yA - yB, z2 - z0), Ls = hypot(z2 - z0, yA - yB);
      for (const s of [-1, 1]) box(m, [s * (x - .07), (yB - .1) / 2, z1 - .07], [.065, (yB - .1) / 2 + .05, .065], I3, L.PLANK, {us: .8});
      box(m, [0, yB - .12, z1 - .07], [x + .1, .08, .06], I3, L.PLANK);
      for (let i = 0; i < 6; i++) { const t = (i + .5) / 6; box(m, [0, lerp(yA, yB, t) + .03, lerp(z0, z2, t)], [x + .25, .018, Ls / 12 + .03], rotYXZ(0, a, 0), P.rmat == 'shingle' ? MAT.SHINGLE : L.RUST, {ou: r(), us: .9}) }
      for (let u = -x; u <= x + .01; u += .7) box(m, [u, (yA + yB) / 2 - .1, (z0 + z2) / 2], [.03, .05, Ls / 2], rotYXZ(0, a, 0), L.PLANK);
    }
    if (pc.rail) for (const s of [-1, 1]) {
      box(m, [s * (x - .07), .9, (z0 + z1) / 2], [.03, .03, pc.d / 2], I3, L.PLANK);
      box(m, [s * (x + .95) / 2, .9, z1 - .07], [(x - .95) / 2, .03, .03], I3, L.PLANK);
      for (let k = 0; k < 4; k++) { box(m, [s * (x - .07), .45, z0 + .3 + k * (pc.d - .4) / 3], [.022, .45, .022], I3, L.PLANK); box(m, [s * (.95 + (x - .95) * k / 3), .45, z1 - .07], [.022, .45, .022], I3, L.PLANK) }
    }
  }
  /* a chimney up the outside of a wall (the ruin's stands alone, blackened, with its hearth) */
  if (P.chim) {
    const s = P.chim.s, at = P.chim.at, W = P.walls['frbl'.indexOf(s)];
    const c = s == 'f' ? at + P.w : s == 'r' ? P.l - at : s == 'b' ? P.w - at : at + P.l, top = P.roof == 'gable' ? P.top + .7 : P.h + 1.2;
    for (let y = -1.2; y < top; y += .3) for (const q of [-1, 1]) wBox(m, W, c + q * .24, y + .15, W.th + .32, .23 + (y > P.h ? -.04 : 0) * 0, .145, .3 - (y > P.h - .4 ? .06 : 0), L.STONE, {ou: r(), us: .5}, (r() - .5) * .02);
    wBox(m, W, c, top + .05, W.th + .3, .52, .05, .32, L.STONE);
    if (P.chim.burnt) { wBox(m, W, c, .55, W.th - .2, .45, .55, .1, MAT.BLACK); wBox(m, W, c, 1.2, W.th - .15, .55, .1, .2, L.STONE) }
    else wBox(m, W, c, .5, -W.th - .02, .4, .45, .02, MAT.BLACK);
  }
  /* a belfry on the ridge, louvred, with a spire and an iron cross */
  if (P.belfry) {
    const z = P.l - 1.6, b = P.top - .4, hw = .75;
    for (let y = b; y < b + 2.3; y += .18) for (const [s, ax] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const open = y > b + 1 && y < b + 1.9; if (open) continue; box(m, ax ? [0, y + .09, z + s * hw] : [s * hw, y + .09, z], ax ? [hw + .02, .095, .016] : [.016, .095, hw + .02], rotYXZ(0, ax ? s * .07 : 0, ax ? 0 : -s * .07), MAT.WHITEP, {ou: r(), us: .7}) }
    for (const [s, ax] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) for (let k = 0; k < 5; k++) { const y = b + 1.05 + k * .17; box(m, ax ? [0, y, z + s * (hw - .02)] : [s * (hw - .02), y, z], ax ? [hw - .05, .015, .07] : [.07, .015, hw - .05], rotYXZ(0, ax ? -s * .6 : 0, ax ? 0 : s * .6), MAT.WHITEP) }
    box(m, [0, b + 1.4, z], [hw - .1, .5, hw - .1], I3, MAT.BLACK);
    bmPyramid(m, [0, b + 2.3, z], hw + .12, 3.2, MAT.SHINGLE);
    box(m, [0, b + 5.85, z], [.03, .45, .03], I3, MAT.IRON); box(m, [0, b + 5.95, z], [.22, .03, .03], I3, MAT.IRON);
  }
  /* a trailer: a hitch, a gas bottle, a skirt to the ground, metal steps at the door */
  if (P.k == 'trailer') {
    m.tube([[-.6, -.25, P.l], [0, -.3, P.l + 1.5], [.6, -.25, P.l]], [.05, .05, .05], 6, MAT.IRON, {ur: 1});
    m.tube([[0, -.3, P.l + 1.5], [0, -.75, P.l + 1.5]], [.05, .05], 6, MAT.IRON, {ur: 1});
    m.tube([[.4, -.1, P.l + .45], [.4, .55, P.l + .45]], [.17, .17], 10, MAT.WHITE, {ur: 1, cap: MAT.LGREY});
    const sd = P.stoop.s == 'r' ? 1 : -1, W = P.walls[P.stoop.s == 'r' ? 1 : 3], c = P.l - P.stoop.at;
    const cc = sd > 0 ? c : P.stoop.at + P.l;
    for (const [o, y] of [[.25, -.06], [.72, -.34]]) wBox(m, W, cc, y, o, .6, .03, .22, MAT.IRON);
    for (const s of [-1, 1]) wBox(m, W, cc + s * .6, -.35, .5, .02, .35, .45, MAT.IRON);
  }
  /* washing line: two weathered T-posts and a sagging wire between them (the washing is cloth: 26-cloth) */
  if (P.line) {
    const [a, b] = P.line, y = P.lineY;
    for (const [u, w] of P.line) { m.tube([[u, -1.2, w], [u, y + .08, w]], [.055, .045], 7, L.DEAD, {ur: 1, cap: L.RINGS}); box(m, [u, y + .02, w], [.35, .035, .035], I3, L.DEAD) }
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([lerp(a[0], b[0], t), y - .12 * 4 * t * (1 - t), lerp(a[1], b[1], t)]) }
    m.tube(pts, pts.map(() => .006), 4, MAT.IRON, {ur: 1});
  }
  /* a ranger station's sign over the porch and the flagpole by the steps */
  if (P.flag) {
    box(m, [0, P.h - .25, P.l + .17], [1.1, .2, .03], I3, L.PLANK, {us: .5}); box(m, [0, P.h - .25, P.l + .205], [.95, .12, .005], I3, MAT.WHITEP);
    m.tube([[P.w + 1.4, -1, P.l + P.porch.d + 1.3], [P.w + 1.4, 7.2, P.l + P.porch.d + 1.3]], [.045, .03], 8, MAT.LGREY, {ur: 1, cap: MAT.LGREY});
  }
  /* inside touches: a rag rug, a cross and a runner in the chapel, a map on the ranger's wall */
  if (P.k == 'cabin') box(m, [0, .012, 0], [.8, .006, 1.1], rotYXZ(.1, 0, 0), MAT.RED, {us: 1});
  if (P.k == 'church') { box(m, [0, .012, .5], [.5, .006, P.l - 1.6], I3, MAT.RED, {us: 1}); box(m, [0, 3.1, -P.l + P.th + .04], [.06, .8, .03], I3, MAT.STAIN); box(m, [0, 3.4, -P.l + P.th + .04], [.45, .06, .03], I3, MAT.STAIN) }
  if (P.k == 'ranger') { box(m, [0, 1.6, P.l - P.th - .02], [.6, .45, .01], I3, MAT.WHITE); box(m, [0, 1.6, P.l - P.th - .03], [.65, .5, .01], I3, L.PLANK) }
  /* every opening's sill and lintel, and the gaps' rough edges, belong to the shell */
}

/* a four-sided spire */
function bmPyramid(m, c, hw, h, layer) {
  const T = [c[0], c[1] + h, c[2]], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [c[0] + x * hw, c[1], c[2] + z * hw]);
  for (let i = 0; i < 4; i++) {
    const a = C[i], b = C[(i + 1) % 4], n = norm(cross(sub(b, a), sub(T, a))), k = m.n, L_ = hypot(hw, h);
    m.vt(a, n, 0, 0, 1, 0, layer); m.vt(b, n, 2 * hw, 0, 1, 0, layer); m.vt(T, n, hw, L_, 1, 0, layer);
    m.i.push(k, k + 2, k + 1, k, k + 1, k + 2);
  }
}
/* --- door leaves: hinge at the origin, the leaf along +x, its face toward +z --- */
function bmLeaf(P, o, k) {
  const m = new Mesh(), r = rng(o.id * 17 + 5), w = k == 'slide' || k == 'double' ? o.hw : o.hw * 2, h = o.y1 - .02;
  if (k == 'plank' || k == 'slide') {
    const lay = k == 'slide' ? MAT.BARNRED : MAT.BOARD, n = max(3, round(w / .14));
    for (let i = 0; i < n; i++) box(m, [(i + .5) * w / n, h / 2, 0], [w / n / 2 - .004, h / 2 - (r() < .2 ? r() * .03 : 0), .02], I3, lay, {ou: r(), us: .9});
    const tr = k == 'slide' ? MAT.WHITEP : lay;
    for (const y of [.25, h - .25]) box(m, [w / 2, y, .03], [w / 2 - .03, .06, .015], I3, tr);
    const a = atan2(h - .5, w - .1); box(m, [w / 2, h / 2, .03], [hypot(w - .1, h - .5) / 2, .055, .015], rotYXZ(0, 0, a), tr);
    if (k == 'slide') { const a2 = -a; box(m, [w / 2, h / 2, .032], [hypot(w - .1, h - .5) / 2, .055, .015], rotYXZ(0, 0, a2), tr); box(m, [w / 2, h + .04, .02], [w / 2, .03, .03], I3, MAT.IRON) }
    else m.tube([[w - .12, 1.0, .03], [w - .12, 1.0, .07]], [.015, .015], 5, MAT.IRON, {ur: 1});
  } else if (k == 'panel' || k == 'double') {
    const lay = k == 'double' ? MAT.STAIN : (P.paint == 42 ? MAT.GREEN : MAT.WHITEP);
    box(m, [w / 2, h / 2, 0], [w / 2, h / 2, .022], I3, lay, {us: .7});
    for (const [y, hh] of [[h * .28, h * .2], [h * .7, h * .2]]) for (const x of k == 'double' ? [w / 2] : [w * .28, w * .72]) box(m, [x, y, .024], [(k == 'double' ? w * .38 : w * .18), hh, .008], I3, lay, {us: .7});
    if (k == 'panel') box(m, [w / 2, h * .78, .015], [w * .3, h * .12, .005], I3, MAT.GLASS);
    m.tube([[w - .08, 1.0, .02], [w - .08, 1.0, .07]], [.02, .025], 6, MAT.IRON, {ur: 1, cap: MAT.IRON});
  } else {   /* metal */
    box(m, [w / 2, h / 2, 0], [w / 2, h / 2, .02], I3, MAT.LGREY, {us: .4});
    box(m, [w / 2, h * .72, .015], [w * .28, h * .12, .005], I3, MAT.GLASS);
    for (let i = 0; i < 6; i++) box(m, [w / 2, .2 + i * .12, .022], [w * .4, .012, .004], I3, MAT.METAL);
    m.tube([[w - .1, .95, .02], [w - .1, .95, .06]], [.012, .012], 5, MAT.IRON, {ur: 1});
  }
  return m;
}

/* --- all of a plan's meshes --- */
/* copy a mesh's triangles into another */
function bmAppend(d, m) { const o = d.n, v = m.v, I = m.i; for (let k = 0; k < v.length; k++) d.v.push(v[k]); for (let k = 0; k < I.length; k++) d.i.push(I[k] + o); d.n += m.n }
function bldMeshes(P) {
  if (P.ms) return P.ms;
  const r = rng(P.key.length * 131 + P.v * 7 + P.k.charCodeAt(0));
  const shell = new Mesh();
  /* walls, with every breakable rectangle and every gap cut out of the shell */
  P.walls.forEach((W, wi) => {
    const ops = P.ops.filter(o => o.wi == wi);
    const holes = ops.map(o => BLD_TORN[o.t] ? opTorn(o) : opHole(o));
    const top = c => { const p = bpAt(W, c); return W.h ?? W.top(p[0], p[1]) };
    bmFill(shell, P, W, {c0: 0, c1: W.len, y0: 0, top, holes, outer: W.ext}, r);
    for (const o of ops) if (!BLD_TORN[o.t]) bmFrame(shell, P, W, o, r);
  });
  /* roof (without its spots) and the rest */
  bmRoof(shell, P, r, null);
  bmExtras(shell, P, r);
  const full = new Mesh(); bmAppend(full, shell);
  /* breakable parts: whole and torn */
  const op = [];
  for (const o of P.ops) {
    if (!BLD_TORN[o.t]) { op.push(null); continue }
    const W = P.walls[o.wi], [c0, c1, ya, yb] = opTorn(o), top = c => { const p = bpAt(W, c); return min(yb, W.h ?? W.top(p[0], p[1])) };
    const a = new Mesh(), b = new Mesh();
    bmFill(a, P, W, {c0, c1, y0: max(0, ya), top, holes: o.t == 'weak' ? [] : [opHole(o)], rot: o.t == 'weak', part: 1}, r);
    if (o.t != 'weak') bmFrame(a, P, W, o, r);
    /* the rotten patch reads as rotten: boards nailed across it */
    else for (let k = 0; k < 2; k++) box(a, wP(W, o.c + (r() - .5) * .4, .5 + k * .6 + r() * .2, W.th + .03), [o.tw * .7, .08, .015], m3m(wR(W), rotYXZ(0, 0, (r() - .5) * .3)), L.PLANK, {ou: r()});
    bmTorn(b, P, W, o, r);
    bmAppend(full, a);
    op.push({a: a.build(), b: b.build()});
  }
  const rf = P.rf.map((q, i) => {
    const a = new Mesh(), b = new Mesh();
    bmRoof(a, P, r, {i, rot: 1}); bmRoofTorn(b, P, q, r);
    bmAppend(full, q.open ? b : a);
    return {a: a.build(), b: b.build()};
  });
  const leaves = P.ops.map(o => {
    if (o.t != 'door') return null;
    const k = o.dk || 'plank';
    if (k == 'double') return [bmLeaf(P, o, 'double').build(), bmLeaf(P, o, 'double').build()];
    if (k == 'slide') { const l = bmLeaf(P, o, 'slide').build(); return [l, l] }
    return [bmLeaf(P, o, k).build()];
  });
  return P.ms = {shell: shell.build(), full: full.build(), op, rf, leaves};
}
/* meshes are made for the plans a world uses, when it is made (not in Node tests: BLD.warm stays 0 there) */
function buildBldMeshes() { MS.bdeb = bmDebrisMesh(L.PLANK).build(); MS.bdebS = bmDebrisMesh(L.STONE).build(); MS.bdebM = bmDebrisMesh(MAT.LGREY).build(); BLD.warm = 1; for (const B of BLD.list) bldMeshes(B.P) }
/* one loose board for flying wreckage (scaled per piece) */
function bmDebrisMesh(l) { const m = new Mesh(); box(m, [0, 0, 0], [.5, .5, .5], I3, l, {us: .6}); return m }
