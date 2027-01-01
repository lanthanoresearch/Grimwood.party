/* ===== A map in ink (owner messages 214 and 216) =====
   Any stretch of the woods as somebody good with a pen would have drawn it: jet black on nothing (the paper lies under
   it: inkPaper), no colours. The land is not copied tree by tree: groups of small inked trees stand for a wood, open
   ground stays empty, thin broken form lines and hatching show the hills; the rivers, ponds, creeks, the road, the
   trails, bridges, houses and landmarks are where they really are, from the world's own lines (21-layout, 35-rivers,
   22b, 20-world), so it is cheap: nothing is read back from the graphics card and no trees are built.
   It needs only the world that is loaded, and is used by the results (92b) and by the map people carry (36d): one drawing, the same sheet.
   inkGen(c, V, u): the drawing in small pieces (yields after each), on the context c, which covers V = {x0, z0, w, h}
   (metres, z down the picture); u: how many pixels a line of 1 is. inkMap(V, pw, ph, u): all at once, a canvas.
   What people jot on it by hand is here too: inkWrite (words) and inkStain (blood that dried on it). */
const INK = '#0c0a08', INK_WASH = .34;   // (water: the same ink, thinned)
/* one stroke of a pen along P = [x, y, x, y, ...]: a little thicker here, thinner there, and pointed at its ends (a, b: how
   far in from each end, in px). Adds to the path that is open; many strokes, one fill */
function inkPen(c, P, w, a = 0, b = 0, sd = 0) {
  const n = P.length >> 1, pu = c.penU || 1; if (n < 2) return; const R = []; let s = 0, L = 0;
  if (a || b) for (let i = 2; i < P.length; i += 2) L += hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
  for (let i = 0; i < n; i++) {
    const x = P[i * 2], y = P[i * 2 + 1], p = max(0, i - 1) * 2, q = min(n - 1, i + 1) * 2; if (i) s += hypot(x - P[i * 2 - 2], y - P[i * 2 - 1]);
    let dx = P[q] - P[p], dy = P[q + 1] - P[p + 1]; const l = hypot(dx, dy) || 1; dx /= l; dy /= l;
    let h = w * .5 * (1 + .30 * sin(s / pu * .11 + sd * 7) * sin(s / pu * .037 + sd * 3 + 1)); if (a) h *= .15 + .85 * min(1, s / a); if (b) h *= .15 + .85 * min(1, (L - s) / b);
    i ? c.lineTo(x - dy * h, y + dx * h) : c.moveTo(x - dy * h, y + dx * h); R.push(x + dy * h, y - dx * h);
  }
  for (let i = R.length - 2; i >= 0; i -= 2) c.lineTo(R[i], R[i + 1]); c.closePath();
}
/* a line through all its points without corners: more points, on a Catmull-Rom curve */
function inkCurve(P, m = 3) {
  const n = P.length >> 1; if (n < 3) return P; const O = [];
  for (let i = 0; i < n - 1; i++) {
    const g = j => { const q = clamp(j, 0, n - 1) * 2; return [P[q], P[q + 1]] }, [ax, ay] = g(i - 1), [bx, by] = g(i), [cx, cy] = g(i + 1), [dx, dy] = g(i + 2);
    for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); O.push(f(ax, bx, cx, dx), f(ay, by, cy, dy)) }
  }
  O.push(P[n * 2 - 2], P[n * 2 - 1]); return O;
}
const inkFill = (c, f) => { c.beginPath(); f(); c.fill() };
/* take the ink away again (the paper shows): what lies on top of something is drawn on clean paper */
const inkCut = (c, f) => { c.globalCompositeOperation = 'destination-out'; f(); c.globalCompositeOperation = 'source-over' };
const inkPath = (c, P) => { c.beginPath(); c.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]) };

/* ---------- by hand ----------
   Quick field capitals, each stroke a pen's: points on a grid 4 wide and 6 high, strokes apart by a space. No two alike */
const INK_ABC = {A: '062046 1434', B: '0006 003041423303 3344453606', C: '4130100105163645', D: '002042442606 0006', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '2026', J: '3035261605', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026', U: '000516364540', V: '002640', W: '0016233640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '103041453616050110', 1: '112026', 2: '01103041420646', 3: '01103041423323 334445361605', 4: '300444 3036', 5: '400002324345361605', 6: '30100105163645443303', 7: '004016', 8: '103041423313020110 1304051636454433', 9: '4233130201103041453616', ':': '2122 2425', '?': '01103041422324 2526', '.': '2526', "'": '2021', '-': '1333'};
const inkWide = (t, h) => { let w = 0; for (const ch of t) w += (ch == ' ' ? .42 : ch == 'I' || ch == '1' || ch == "'" || ch == '.' || ch == ':' ? .5 : .82) * h; return w };
/* t in capitals h high, its top left at (x, y), into the open path of c */
function inkWrite(c, t, x, y, h, w, sd = 0) {
  let n = 0; for (const ch of t) {
    const G = INK_ABC[ch], r = i => hsh(n * 7 + i, sd | 0, 41) - .5, nar = ch == 'I' || ch == '1' || ch == "'" || ch == '.' || ch == ':', sw = .148 * h, dy = r(1) * .12 * h, sc = 1 + r(2) * .14, ox = x - (nar ? .13 * h : 0);
    if (G) for (const s of G.split(' ')) { const P = []; for (let i = 0; i < s.length; i += 2) { const px = +s[i] * sw * (1 + r(3) * .12), py = +s[i + 1] / 6 * h * sc; P.push(ox + px + (h - py) * .13 + r(i + 5) * .07 * h, y + py + dy + r(i + 6) * .07 * h) } const Q = []; for (let i = 0; i < P.length - 2; i += 2) for (let j = 0; j < 4; j++) Q.push(lerp(P[i], P[i + 2], j / 4), lerp(P[i + 1], P[i + 3], j / 4)); Q.push(P[P.length - 2], P[P.length - 1]); inkPen(c, Q, w, h * .08, h * .2, n + sd) }   // (points between, so only the ends are thin)
    x += inkWide(ch, h); n++;
  }
}
/* blood that fell on the sheet, soaked in and dried: a pool with a dark rim and an uneven edge, where it ran, and drops round
   it. (x, y), r in px; k: how much of it (1; less is smaller and paler; 0 none) */
function inkStain(c, x, y, r, sd, k = 1) {
  if (!(k > 0)) return; const R = i => hsh(i, sd | 0, 57), dir = R(1) * TAU, st = 1 + R(2) * .5, a = c.globalAlpha; r *= (.72 + .5 * R(3)) * lerp(.6, 1, k);
  const blob = (X, Y, q, n, s) => { const P = [], m = 26; for (let i = 0; i <= m; i++) { const t = i % m / m * TAU, e = 1 + .16 * sin(t * 2 + R(n) * 9) + .11 * sin(t * 3 + R(n + 1) * 9) + .07 * sin(t * 5 + R(n + 2) * 9) + .05 * sin(t * 9 + R(n + 3) * 9), u = cos(t) * q * e * s, v = sin(t) * q * e; P.push(X + cos(dir) * u - sin(dir) * v, Y + sin(dir) * u + cos(dir) * v) } inkPath(c, inkCurve(P, 3)) };
  const fill = (A, f) => { c.globalAlpha = a * A * lerp(.45, 1, k); c.fillStyle = f; c.fill() };
  blob(x, y, r * 1.16, 5, st); fill(.15, '#6b3418');                                  // (what the paper drew out of it)
  blob(x, y, r, 5, st); fill(.62, '#64170d'); c.globalAlpha = a * .5 * k; c.strokeStyle = '#380905'; c.lineWidth = max(.8, r * .06); c.stroke();
  blob(x + (R(9) - .5) * r * .5, y + (R(10) - .5) * r * .5, r * .56, 11, st); fill(.42, '#430c07');
  for (let i = 0; i < 9; i++) { const t = dir + (R(20 + i) - .5) * (i < 5 ? 1.5 : 6), d = r * (1.25 + 1.5 * R(30 + i) * R(40 + i) + (i < 5 ? .3 : 0)), q = r * (.03 + .13 * R(50 + i) ** 2); c.beginPath(); c.ellipse(x + cos(t) * d, y + sin(t) * d, q * (1 + R(60 + i)), q, t, 0, TAU); fill(.62, '#5c150c') }
  if (R(4) > .45) { const P = []; for (let i = 0; i < 5; i++) P.push(x + cos(dir) * r * st * (.6 + i * .32) + (R(70 + i) - .5) * r * .2, y + sin(dir) * r * st * (.6 + i * .32) + (R(80 + i) - .5) * r * .2); c.beginPath(); inkPen(c, inkCurve(P, 4), r * .2, 0, r * .9, sd); fill(.46, '#57140b') }
  c.globalAlpha = a;
}

/* ---------- small signs ---------- */
/* a tree, its foot at (x, y), s high. k: 0 a fir, 1 a broad crown, 2 a bare one, 3 a low bush. A few strokes each */
function inkTree(c, x, y, s, k, q, u) {
  const r = n => frac(q * n), L = [], pen = (P, w) => L.push([P, w]);
  if (k == 0) {
    const w = s * (.24 + .07 * r(13)), n = 4; pen([x, y, x + s * .02 * (r(3) - .5), y - s], .7);
    for (let i = 1; i <= n; i++) { const t = i / n, Y = y - s * (1 - t * .86), W = w * (.35 + .75 * t) * (.85 + .3 * r(17 * i)); pen([x, Y - s * .05, x - W * .6, Y + s * .035, x - W, Y + s * .10], .75); pen([x, Y - s * .05, x + W * .6, Y + s * .035, x + W, Y + s * .10], .95) }
    inkCut(c, () => { c.beginPath(); c.moveTo(x, y - s * 1.08); c.lineTo(x + w * 1.15, y); c.lineTo(x - w * 1.15, y); c.fill() });
  } else if (k == 1) {
    /* (its outline goes in small bows) */
    const R = s * .34, cy = y - s * .62, n = 6 + r(31) * 2 | 0, P = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = (i + j / 4) / n * TAU + r(5) * 6, q = R * (.84 + .26 * sin(PI * j / 4)) * (.93 + .14 * r(7 + i)); P.push(x + cos(a) * q, cy + sin(a) * q * .88) }
    P.push(P[0], P[1]);
    inkCut(c, () => { c.beginPath(); c.arc(x, cy, R * 1.12, 0, TAU); c.fill() });
    pen(P, .72); pen([x, cy + R * .9, x + s * .015, y], .95);
    for (let i = 0; i < 3; i++) { const a = .1 + i * .42; pen([x + cos(a) * R * .35, cy + sin(a) * R * .55, x + cos(a) * R * .88, cy + sin(a) * R * .72], .55) }
  } else if (k == 2) {
    const t = (r(3) - .5) * .16 * s; pen([x, y, x + t * .5, y - s * .5, x + t, y - s * .95], .85);
    for (let i = 0; i < 4; i++) { const h = .38 + .15 * i + .06 * r(11 + i), g = i & 1 ? 1 : -1, l = s * (.26 - .04 * i) * (.7 + .6 * r(23 + i)); pen([x + t * h, y - s * h, x + t * h + g * l * .6, y - s * h - l * .45, x + t * h + g * l * .8, y - s * h - l * 1.05], .6) }
  } else { for (let i = 0; i < 3; i++) pen([x + (i - 1) * s * .10, y, x + (i - 1) * s * .3 + (r(5 + i) - .5) * s * .1, y - s * (.34 + .12 * r(9 + i))], .6) }
  c.globalAlpha = .8; inkFill(c, () => { for (const [P, w] of L) inkPen(c, P, w * u, 0, 2 * u, q) }); c.globalAlpha = 1;
}
/* what a tree looks like on the map, from its kind in the woods (02-meshes TREES) */
const inkKind = sp => { const T = TREES[sp]; return T.dead ? 2 : T.f ? 1 : T.H > 12 ? 0 : 1 };
/* a hill's slope: short strokes down it. x, y: px; dx, dy: which way is down */
const inkHatch = (c, x, y, dx, dy, l, w, sd) => { const b = (sd - .5) * .35, X = dx - dy * b, Y = dy + dx * b; inkPen(c, [x, y, x + X * l * .5 + dy * l * .04, y + Y * l * .5 - dx * l * .04, x + X * l, y + Y * l], w, 0, l * .75, sd) };

/* ---------- the drawing ----------
   V.pu (the end of a night, 92b; owner message 422): how much bigger than drawn it is looked at. u grows with it, so every stroke, tree and sign is the same one at the same
   place, only bigger or smaller, however near the map is brought */
function* inkGen(c, V, u = 1) {
  const pw = c.canvas.width, ph = c.canvas.height, k = pw / V.w, X = x => (x - V.x0) * k, Y = z => (z - V.z0) * k, x1 = V.x0 + V.w, z1 = V.z0 + V.h, m = 40 * u / k, pu = V.pu || 1; c.penU = pu;
  if (![k, V.x0, V.z0, V.w, V.h].every(isFinite) || !(k > 0)) return;
  const inn = (x, z, r = m) => x > V.x0 - r && x < x1 + r && z > V.z0 - r && z < z1 + r, wet = (x, z) => waterAt(x, z) != null;
  const px = L => { const O = []; for (const p of L) O.push(X(p[0]), Y(p[1])); return O }, seen = L => L.some(p => inn(p[0], p[1], 60 + m));
  c.setTransform(1, 0, 0, 1, 0, 0); c.lineCap = c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = INK;

  /* --- the hills: heights on a grid, then broken form lines through equal heights, and hatching where it is steep --- */
  const g = max(3, 7 * u / k, V.pu ? 8/* (the same at every zoom, and not too fine for the whole sheet) */ : sqrt(V.w * V.h / 30000)), nx = ceil(V.w / g) + 3, nz = ceil(V.h / g) + 3, H = new Float32Array(nx * nz), ox = V.pu ? floor(V.x0 / g) * g - g * .5 : V.x0 - g * .5, oz = V.pu ? floor(V.z0 / g) * g - g * .5 : V.z0 - g * .5, E = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const x = ox + i * g, z = oz + j * g, r = rimDist(x, z); E[j * nx + i] = r; H[j * nx + i] = r > 6 ? 0 : terrainH(x, z) } yield }
  /* the pen follows the land, not every bump: smoothed twice */
  for (let n = 0; n < 2; n++) { const A = H.slice(), w = i => A[i]; for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = j * nx + i; if (E[o] < -3 * g) H[o] = (w(o) * 4 + (w(o - 1) + w(o + 1) + w(o - nx) + w(o + nx)) * 2 + w(o - nx - 1) + w(o - nx + 1) + w(o + nx - 1) + w(o + nx + 1)) / 16 } yield }
  const steep = (o, n) => hypot(H[o + 1] - H[o], H[o + nx] - H[o]) / g > n;
  const kd = k / pu, step = kd > 1.1 ? 2.5 : kd > .45 ? 5 : kd > .2 ? 10 : 20, big = step * 5;
  for (let j = 0; j < nz - 1; j++) {
    for (const main of [0, 1]) {
      c.beginPath();
      for (let i = 0; i < nx - 1; i++) {
        const o = j * nx + i; if (E[o] > -8 || steep(o, main ? .5 : .34)) continue;   /* (there the hatching says it) */
        const a = H[o], b = H[o + 1], d = H[o + nx], e = H[o + nx + 1], lo = min(a, b, d, e), hi = max(a, b, d, e);
        for (let l = ceil(lo / step) * step; l < hi; l += step) {
          if ((abs(l / big - round(l / big)) < .01) != !!main) continue;
          const wx = ox + i * g, wz = oz + j * g; if (n2(wx * k / u / 46 + l, wz * k / u / 46) < (main ? -.42 : -.12)) continue;   // (the pen is lifted now and then)
          const Q = []; if (a < l != b < l) Q.push(wx + g * (l - a) / (b - a), wz); if (b < l != e < l) Q.push(wx + g, wz + g * (l - b) / (e - b)); if (d < l != e < l) Q.push(wx + g * (l - d) / (e - d), wz + g); if (a < l != d < l) Q.push(wx, wz + g * (l - a) / (d - a));
          for (let q = 0; q + 3 < Q.length; q += 4) { c.moveTo(X(Q[q]), Y(Q[q + 1])); c.lineTo(X(Q[q + 2]), Y(Q[q + 3])) }
        }
      }
      c.lineWidth = (main ? .62 : .42) * u; c.globalAlpha = main ? .62 : .46; c.stroke(); c.globalAlpha = 1;   // (thin ink: the land lies behind what is to be read)
    }
    if (j % 3 == 2) yield;
  }
  const hs = 6 * u / k, h0 = floor(V.z0 / hs), h1 = ceil(z1 / hs), w0 = floor(V.x0 / hs), w1 = ceil(x1 / hs);
  for (let j = h0; j <= h1; j++) {
    c.beginPath();
    for (let i = w0; i <= w1; i++) {
      const x = (i + hsh(i, j, 71) * .8) * hs, z = (j + hsh(i, j, 72) * .8) * hs, a = clamp(floor((x - ox) / g), 0, nx - 2), b = clamp(floor((z - oz) / g), 0, nz - 2), o = b * nx + a; if (E[o] > -9) continue;
      const gx = (H[o + 1] - H[o] + H[o + nx + 1] - H[o + nx]) / (2 * g), gz = (H[o + nx] - H[o] + H[o + nx + 1] - H[o + 1]) / (2 * g), s = hypot(gx, gz); if (s < .32 || hsh(i, j, 73) > (s - .26) * 3.4) continue;
      inkHatch(c, X(x), Y(z), -gx / s, -gz / s, (5 + 6 * min(1, s)) * u, (.5 + .7 * min(1, s * .9)) * u, hsh(i, j, 74));
    }
    c.fill(); if (j % 4 == 0) yield;
  }

  /* --- fields: their edges, and rows for what grows on them --- */
  if (FLD.on) for (const f of FLD.F) {
    if (!f.k) continue; const C = [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]].map(q => fldW(...q)); if (!C.some(q => inn(q[0], q[1])) || rimDist(...C[0]) > -20 || rimDist(...C[2]) > -20) continue;
    inkCut(c, () => { c.globalAlpha = .8; inkPath(c, px(C)); c.fill(); c.globalAlpha = 1 });
    const al = f.x1 - f.x0 > f.z1 - f.z0, rows = [0, 6, 9, 7, 5, 0, 0][f.k] * u / k;
    if (rows) { c.beginPath(); const a0 = al ? f.z0 : f.x0, a1 = al ? f.z1 : f.x1, b0 = al ? f.x0 : f.z0, b1 = al ? f.x1 : f.z1; for (let a = a0 + rows; a < a1 - rows * .5; a += rows) { const A = fldW(...(al ? [b0 + 3, a] : [a, b0 + 3])), B = fldW(...(al ? [b1 - 3, a] : [a, b1 - 3])); c.moveTo(X(A[0]), Y(A[1])); c.lineTo(X(B[0]), Y(B[1])) } c.lineWidth = .42 * u; c.setLineDash(f.k == 3 ? [9 * u, 2 * u] : f.k == 2 ? [1 * u, 5 * u] : [2.4 * u, 2.6 * u]); c.stroke(); c.setLineDash([]) }
    inkFill(c, () => { for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) & 3], P = []; for (let t = 0; t <= 6; t++) P.push(X(lerp(a[0], b[0], t / 6)) + (hsh(t, i, 5) - .5) * u, Y(lerp(a[1], b[1], t / 6)) + (hsh(t, i, 6) - .5) * u); inkPen(c, P, .8 * u, 0, 0, i) } }); yield;
  }

  /* --- water: the banks firmly, and finer lines inside that follow them --- */
  for (const R of RIVERS) {
    const L = [], S = []; for (let i = 0; i < R.n; i += i + 2 < R.n || i == R.n - 1 ? 2 : 1) if (inn(R.X[i], R.Z[i], 50 + m)) { const l = S.length; if (!l || i - S[l - 1][S[l - 1].length - 1] > 2) S.push([i]); else S[l - 1].push(i) }
    for (const I of S) {
      if (I.length < 2) continue; const side = f => { const P = []; for (const i of I) { const w = f < 0 ? R.WR[i] : R.WL[i], q = max(w, 2.3 * u / k) * f; P.push(X(R.X[i] - R.TZ[i] * q), Y(R.Z[i] + R.TX[i] * q)) } return inkCurve(P, 2) }, A = side(1), B = side(-1), hw = R.WL[I[I.length >> 1]] * k / u;
      inkCut(c, () => { inkPath(c, A); for (let i = B.length - 2; i >= 0; i -= 2) c.lineTo(B[i], B[i + 1]); c.fill() }); c.globalAlpha = INK_WASH; c.fill(); c.globalAlpha = 1;
      inkFill(c, () => { inkPen(c, A, 1.6 * u, 0, 0, 1); inkPen(c, B, 1.6 * u, 0, 0, 2) }); yield;
      const fine = (f, w, d) => { inkPath(c, side(f)); c.lineWidth = w * u; c.setLineDash(d.map(v => v * u)); c.lineDashOffset = f * 31 * u; c.stroke(); c.setLineDash([]) };
      if (hw > 3) { fine(1 - 1.9 / hw, .5, [26, 3, 9, 4]); fine(-1 + 1.9 / hw, .5, [22, 4, 12, 3]) } if (hw > 5.5) { fine(1 - 4.2 / hw, .36, [14, 6, 5, 9]); fine(-1 + 4.2 / hw, .36, [12, 7, 7, 8]) } if (hw > 9) { fine(.12, .32, [9, 14]); fine(-.2, .32, [7, 17]) } yield;
    }
  }
  for (const C of CREEKS) { if (!seen(C.pts)) continue; const P = inkCurve(px(C.pts), 3), w = clamp((C.segs[0] ? C.segs[C.segs.length >> 1].wb : 1) * k * .5, .9 * u, 2.4 * u); inkCut(c, () => { inkPath(c, P); c.lineWidth = w + 4 * u; c.stroke() }); inkFill(c, () => inkPen(c, P, w, 60 * u, 0, 3)); yield }
  const pond = (P, f) => { const O = []; for (let i = 0; i <= 18; i++) { const a = i % 18 / 18 * TAU; let r = P.R; for (let n = 0; n < 6; n++) r = lerp(r, P.R / (1 + .12 * n2((P.x + cos(a) * r) / 9 + P.k, (P.z + sin(a) * r) / 9)), .6); O.push(X(P.x + cos(a) * r * f), Y(P.z + sin(a) * r * f)) } return inkCurve(O, 4) };
  for (const P of PONDS) {
    if (!inn(P.x, P.z, P.R * 1.4 + m)) continue; const r = P.R * k / u; inkCut(c, () => { inkPath(c, pond(P, 1)); c.fill() }); c.globalAlpha = INK_WASH; c.fill(); c.globalAlpha = 1;
    inkFill(c, () => inkPen(c, pond(P, 1), 1.3 * u, 0, 0, P.k)); for (const [d, w, D] of [[2, .5, [30, 3]], [4.6, .4, [18, 6, 7, 5]], [8, .34, [12, 11]], [12.5, .3, [8, 17]]]) if (r > d + 2) { inkPath(c, pond(P, 1 - d / r)); c.lineWidth = w * u; c.setLineDash(D.map(v => v * u)); c.stroke(); c.setLineDash([]) } yield;
  }

  /* --- the woods: rows of small trees from the back to the front, in groups with room between them --- */
  const tx = 9.6 * u / k, tz = 7.6 * u / k, i0 = floor(V.x0 / tx) - 1, i1 = ceil(x1 / tx) + 1, j0 = floor(V.z0 / tz) - 1, j1 = ceil(z1 / tz) + 2, way = (x, z) => maskAt(x, z, 0) > .15 || maskAt(x, z, 2) > .15 || maskAt(x, z, 1) > .45;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if ((i & 7) == 0) yield;
    const x = (i + (j & 1) * .5 + (hsh(i, j, 81) - .5) * .7) * tx, z = (j + (hsh(i, j, 82) - .5) * .6) * tz, q = hsh(i, j, 83), s = (9.5 + 4.5 * hsh(i, j, 84)) * u; if (rimDist(x, z) > -10) continue;
    /* is it wooded here? a few of the world's own trees in reach say so, and of what kind */
    let n = 0, sp = 0, D = 0; const R = max(TS, tx * .55); for (let t = 0; t < 4; t++) { const T_ = treeAt(floor((x + (hsh(i, j, 85 + t) - .5) * 2 * R) / TS), floor((z + (hsh(j, i, 85 + t) - .5) * 2 * R) / TS)); if (T_) { n++; if (n == 1 || q < .5) sp = T_.sp } }
    const gap = n2(x * k / u / 44 + 7, z * k / u / 34) + .45 * n2(x * k / u / 19, z * k / u / 17 + 5), y = Y(z);   // (groups of them with room between, never one even carpet)
    if (n < 1 || n == 1 && q > .5 || gap < .07) { if (n < 2 && q < .035 && !way(x, z) && !wet(x, z)) inkTree(c, X(x), y, s * .8, 3, q, u); continue }
    if ([0, .4, .8].some(f => way(x, z - f * s / k)) || [-.3, .3].some(f => way(x + f * s / k, z - .1 * s / k)) || wet(x, z)) continue;
    const r = regAt(x, z, 9 * u / k); if (r) continue;
    inkTree(c, X(x), y, s, hsh(i, j, 91) < .6 && inkKind(sp) == 2 && q < .34 ? 0 : inkKind(sp), q, u);
  }

  /* --- the road, the trails, bridges --- */
  if (ROAD && seen(ROAD.pts)) { const P = inkCurve(px(ROAD.pts), 2), w = max(ROAD.w * 1.7 * k, 3.4 * u); inkPath(c, P); c.lineWidth = w + 2.1 * u; c.stroke(); inkCut(c, () => { inkPath(c, P); c.lineWidth = w; c.stroke() }); yield }
  for (const T_ of TRAILS) { if (!seen(T_.pts)) continue; const P = inkCurve(px(T_.pts), 3); inkCut(c, () => { c.globalAlpha = .8; inkPath(c, P); c.lineWidth = 4.6 * u; c.stroke(); c.globalAlpha = 1 }); inkPath(c, P); c.lineWidth = 1.05 * u; c.setLineDash([4.6 * u, 3.4 * u]); c.stroke(); c.setLineDash([]); yield }
  for (const S of SPANS) {
    if (!inn(S.x, S.z)) continue; c.save(); c.translate(X(S.x), Y(S.z)); const [ax, az] = [S.s, S.c]; c.rotate(atan2(az, ax));   // (along the bridge)
    const l = max(S.hl * k, 5 * u), w = max(S.hw * k, 1.9 * u); inkCut(c, () => c.fillRect(-l, -w, 2 * l, 2 * w)); inkFill(c, () => { for (const s of [-1, 1]) inkPen(c, [-l - 2.4 * u, s * (w + 2.4 * u), -l, s * w, l, s * w, l + 2.4 * u, s * (w + 2.4 * u)], 1.2 * u, 0, 0, s) });
    c.beginPath(); for (let x = -l + 2 * u; x < l; x += 2.6 * u) { c.moveTo(x, -w); c.lineTo(x, w) } c.lineWidth = .45 * u; c.stroke(); c.restore();
  }
  yield;

  /* --- cliffs, and the edge of the world --- */
  for (const C of CLIFFS) {
    if (!inn(C.x, C.z, C.R + m)) continue; const P = [], n = 26, T_ = []; for (let i = 0; i <= n; i++) { const a = C.a + (i / n * 2 - 1) * C.hs, x = C.x + cos(a) * C.R, z = C.z + sin(a) * C.R; P.push(X(x), Y(z)) }
    inkFill(c, () => { inkPen(c, P, 1.7 * u, 8 * u, 8 * u, C.k); const di = max(.4, 3.1 * u / (C.R * C.hs * 2 / n * k)); for (let i = 1; i < n; i += di) { const a = C.a + (i / n * 2 - 1) * C.hs, s = terrainH(C.x + cos(a) * (C.R + 9), C.z + sin(a) * (C.R + 9)) < terrainH(C.x + cos(a) * (C.R - 9), C.z + sin(a) * (C.R - 9)) ? 1 : -1, e = 1 - abs(i / n * 2 - 1); inkHatch(c, X(C.x + cos(a) * C.R), Y(C.z + sin(a) * C.R), cos(a) * s, sin(a) * s, (3 + 7 * e * (.7 + .5 * hsh(i * 7 | 0, C.R | 0, 3))) * u, .85 * u, hsh(i * 7 | 0, C.R | 0, 4)) } }); yield;
  }
  { const n = ceil(TAU * WORLD_R * k / (4.2 * u)), L = []; let S = null;
    const s0 = atan2(z1 - V.h / 2, x1 - V.w / 2) + PI;   // (it starts on the far side of the world, where this map is not)
    for (let i = 0; i <= n; i++) { const a = s0 + i / n * TAU, r = rimR(cos(a), sin(a)), x = cos(a) * r, z = sin(a) * r; if (!inn(x, z)) { S = null; continue } if (!S) L.push(S = []); S.push([X(x), Y(z), cos(a), sin(a), i]) }
    for (const S of L) { inkFill(c, () => { inkPen(c, S.flatMap(q => [q[0], q[1]]), 2 * u, 0, 0, 5); for (const [x, y, a, b, i] of S) { inkHatch(c, x, y, a, b, (7 + 9 * hsh(i, 1, 7)) * u, 1.15 * u, hsh(i, 1, 8)); if (i % 3 == 0) inkHatch(c, x + a * (17 + 6 * hsh(i, 2, 7)) * u, y + b * (17 + 6 * hsh(i, 2, 7)) * u, a, b, 7 * u, .6 * u, hsh(i, 2, 8)) } }); yield } }

  /* --- what stands there: each on clean paper --- */
  const uS = u * signSize(k / u), own = signsShown(uS / k, u > uS);   // (many places on a small sheet: smaller signs, and none on another, 20c)
  for (const p of PROPS) { if (!p.off && inn(p.x, p.z, 0) && INK_MARK[p.k] && (!own || own(p.x, p.z))) inkThing(c, X(p.x), Y(p.z), p.yaw, k, uS, p.k, V.pu ? hsh(p.x * 9 | 0, p.z * 9 | 0, 3) : null) }
  yield;
  for (const r of REGL) if (r.S && inn(r.x, r.z, 0) && (!own || own(r))) inkPlace(c, X(r.x), Y(r.z), r, k, uS);
}
/* beside a house or a camp? (no trees over it) */
const regAt = (x, z, m) => { if (XS.on) return sitesAt(x, z).find(r => !r.gn && hypot(x - r.x, z - r.z - m * .35) < (HOUSE[r.t] ? HOUSE[r.t].l : 3) + m) || null;/* (places everywhere: 20c) */ const i = round(x / REG), j = round(z / REG); for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { const r = reg(a, b); if (r && r.S && hypot(x - r.x, z - r.z - m * .35) < (HOUSE[r.t] ? HOUSE[r.t].l : 3) + m) return r } return null };
/* the landmarks worth a sign, of everything that stands about: its half sizes in metres, 0 for a round one */
const INK_MARK = {silo: [2.6, 0], tractor: [.9, 1.5], pickup: [1, 2.3], wagon: [1, 2], car: [1, 2.2], carFlip: [1, 2.2], outhouse: [.8, .8], stand: [1, 1], tower: [2.5, 2.5], well: [1, 0], fence: [1.7, 0], fenceB: [1.7, 0], den: [6, 0], crack: [4, 0], arch: [6.5, 0], pillar: [3.4, 0], cleft: [7, 0], slabs: [7, 0]};
function inkThing(c, x, y, yaw, k, u, kind, hs) {
  if (kind == 'fence' || kind == 'fenceB') {/* a rail with its posts: lengths in a row make one line. (a broken length: only the posts) */
    const l = 1.75 * k, dx = cos(yaw) * l, dy = -sin(yaw) * l, p = 1.7 * u; c.beginPath(); if (kind == 'fence') { c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy) } if (l > 2 * u || (hs ?? hsh(x | 0, y | 0, 3)) < .5) { c.moveTo(x - dy / l * p, y + dx / l * p); c.lineTo(x + dy / l * p, y - dx / l * p) } c.lineWidth = .7 * u; c.stroke(); return;
  }
  if (CRAG[kind]) {/* rock (22i): a crooked outline with its shaded side hatched; a cave shows its black mouth, a way through stays open */
    const w = max(INK_MARK[kind][0] * k, 2.6 * u), S = CRAG[kind], P = []; for (let i = 0; i <= 9; i++) { const q = i % 9, A = q / 9 * TAU, r = w * (.8 + .34 * frac(sin(q * 7.3 + S.seed) * 43.7)); P.push(sin(A) * r, cos(A) * r) }
    c.save(); c.translate(x, y); c.rotate(-yaw); inkCut(c, () => { c.beginPath(); for (let i = 0; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.lineWidth = 2.5 * u; c.stroke(); c.fill() });
    inkFill(c, () => { inkPen(c, P, 1.15 * u, 0, 0, S.seed); for (let i = 0; i < 4; i++) { const q = (i - 1.2) * w * .36; inkPen(c, [q + w * .05, -w * .62, q + w * .34, -w * .12], .7 * u) } });
    if (kind == 'den' || kind == 'crack') { const m = w * (kind == 'den' ? .46 : .3); c.beginPath(); c.arc(0, w * .82, m, PI, TAU); c.fill() }
    else if (S.ends) inkCut(c, () => { c.beginPath(); c.moveTo(0, -w * 1.15); c.lineTo(0, w * 1.15); c.lineWidth = max(1.3 * u, w * .22); c.stroke() });
    c.restore(); return;
  }
  const [a, b] = INK_MARK[kind], w = max(a * k, (kind == 'silo' ? 3.4 : b ? 1.7 : 2) * u), l = b && w * b / a;
  c.save(); c.translate(x, y); c.rotate(-yaw); const box = f => { c.beginPath(); b ? c.rect(-w * f, -l * f, 2 * w * f, 2 * l * f) : c.arc(0, 0, w * f, 0, TAU) };
  inkCut(c, () => { box(1); c.lineWidth = 3 * u; c.stroke(); c.fill() }); c.lineWidth = .95 * u; box(1); c.stroke();
  if (kind == 'silo') { c.beginPath(); c.arc(0, 0, w * .45, 0, TAU); c.lineWidth = .5 * u; c.stroke() } else if (kind == 'well') { c.beginPath(); c.arc(0, 0, w * .35, 0, TAU); c.fill() }
  else if (kind == 'stand' || kind == 'tower') { c.beginPath(); c.moveTo(-w, -l); c.lineTo(w, l); c.moveTo(w, -l); c.lineTo(-w, l); c.lineWidth = .7 * u; c.stroke() } else if (kind == 'outhouse') { c.beginPath(); c.rect(-w * .8, -l * .8, 1.6 * w, 1.6 * l); c.fill() }
  else { c.beginPath(); c.moveTo(-w, -l * .3); c.lineTo(w, -l * .3); c.lineWidth = .7 * u; c.stroke() }
  c.restore();
}
/* houses as plans at their true size (never too small to see): walls, the ridge, the shaded half hatched, the door open */
function inkPlace(c, x, y, r, k, u) {
  const B = HOUSE[r.t]; c.save(); c.translate(x, y);
  if (B) {
    c.rotate(-r.yaw); const q = max(k, 5.6 * u / B.w), w = B.w * q, l = B.l * q, d = (B.door || .8) * q;
    inkCut(c, () => { c.beginPath(); c.rect(-w, -l, 2 * w, 2 * l); c.lineWidth = 4.5 * u; c.stroke(); c.fill() });
    c.beginPath(); c.rect(0, -l, w, 2 * l); c.fill();   // (one half of the roof lies in the shade)
    inkFill(c, () => { inkPen(c, [0, -l, 0, l], 1 * u); for (const P of [[-d, l, -w, l, -w, -l, w, -l, w, l, d, l]]) for (let i = 0; i < P.length - 2; i += 2) inkPen(c, [P[i], P[i + 1], P[i + 2], P[i + 3]], (i > 3 ? 2.2 : 1.6) * u, 0, 0, i) });
  } else if (r.t == 'camp') {
    const s = 4.6 * u; inkCut(c, () => { c.beginPath(); c.arc(0, -s * .2, s * 1.5, 0, TAU); c.fill() });
    inkFill(c, () => { inkPen(c, [-s, s * .7, -s * .1, -s, s, s * .7], 1.3 * u, 0, 0, 1); inkPen(c, [-s * 1.2, s * .72, s * 1.2, s * .7], 1.1 * u, 0, 0, 2); inkPen(c, [-s * .1, -s * .9, s * .12, s * .7], .8 * u); inkPen(c, [-s * .1, -s, -s * .3, -s * 1.35], .8 * u) });
  } else if (r.t == 'lamp') {
    inkCut(c, () => { c.beginPath(); c.arc(0, 0, 5 * u, 0, TAU); c.fill() }); inkFill(c, () => { c.arc(0, 0, 1.7 * u, 0, TAU); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; inkPen(c, [cos(a) * 3 * u, sin(a) * 3 * u, cos(a) * 5.4 * u, sin(a) * 5.4 * u], .8 * u) } });
  } else if (r.t == 'wreck') { c.restore(); inkThing(c, x, y, r.yaw, k, u, 'car'); return }
  else { inkCut(c, () => { c.beginPath(); c.arc(0, 0, 4 * u, 0, TAU); c.fill() }); inkFill(c, () => c.arc(0, 0, 2 * u, 0, TAU)) }
  c.restore();
}
function inkMap(V, pw, ph, u = 1) { const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; for (const _ of inkGen(cv.getContext('2d'), V, u)); return cv }

/* ---------- the paper ----------
   Warm and light, its fibres, a little darker toward the edges. Drawn small and once; w, h in px */
function* inkPaperGen(w, h, edge = 1) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), I = c.createImageData(w, h), D = I.data;
  for (let y = 0; y < h; y++) { if (y % 4 == 0) yield; for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4, a = n3(x / 90, y / 90, 3.3), b = n3(x / 31 + 9, y / 31, 7.1), f = n3(x / 2.1, y / 9, 1.7) * .5 + n3(x / 11, y / 2.3, 5.2) * .5, e = edge * (1 - smooth(0, .16, min(x, w - x) / w)) + edge * (1 - smooth(0, .16, min(y, h - y) / h));
    const v = 1 + a * .045 + b * .022 + f * .012 + (h3(x, y, 2) - .5) * .02 - .10 * e * (1 + a * .5), t = 1 + max(0, a - .28) * .10 + .05 * e;   // (stains are a little browner)
    D[o] = 233 * v; D[o + 1] = 221 * v / lerp(1, t, .5); D[o + 2] = 194 * v / t; D[o + 3] = 255;
  } }
  c.putImageData(I, 0, 0); return cv;
}
function inkPaper(w, h, edge) { const it = inkPaperGen(w, h, edge); let r; do r = it.next(); while (!r.done); return r.value }
/* what a sheet that lies at (X, Y), W x H px, has been through out in the field: the folds (how many fields across and down),
   where water dried on it, mud off a thumb, creases, worn through where two folds cross. u: px of a line of 1. The same
   places every time, so whatever part of a sheet is looked at, it is that sheet */
function inkWear(c, X, Y, W, H, u, fold) {
  const R = i => hsh(i, 3, 83), m = min(W, H), cw = c.canvas.width, ch = c.canvas.height, off = (x, y, r) => x < -r || y < -r || x > cw + r || y > ch + r; c.save(); c.lineJoin = 'round';
  const line = (x, y, l, up) => { const h = 9 * u, a = up ? x : y; if (a < -h || a > (up ? cw : ch) + h) return; const g = up ? c.createLinearGradient(x - h, 0, x + h, 0) : c.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, 'rgba(90,66,34,0)'); g.addColorStop(.46, 'rgba(90,66,34,.15)'); g.addColorStop(.5, 'rgba(255,250,232,.5)'); g.addColorStop(.56, 'rgba(90,66,34,.12)'); g.addColorStop(1, 'rgba(90,66,34,0)'); c.fillStyle = g; up ? c.fillRect(x - h, y, h * 2, l) : c.fillRect(x, y - h, l, h * 2) };
  for (let i = 1; i < fold[0]; i++) line(X + W * i / fold[0], Y, H, 1); for (let i = 1; i < fold[1]; i++) line(X, Y + H * i / fold[1], W, 0);
  for (let i = 0; i < 6; i++) { const x = X + W * R(i), y = Y + H * R(i + 10), r = m * (.03 + .19 * R(i + 20) ** 2 + (i < 3 ? .04 : 0)), P = []; if (off(x, y, r * 1.8)) continue; for (let j = 0; j <= 40; j++) { const t = j % 40 / 40 * TAU, q = r * (1 + .13 * sin(t * 2 + i) + .08 * sin(t * 5 + i * 3) + .05 * sin(t * 7 + i * 5)); P.push(x + cos(t) * q * 1.25, y + sin(t) * q) } inkPath(c, inkCurve(P, 4)); c.fillStyle = 'rgba(120,88,44,.05)'; c.fill(); c.strokeStyle = 'rgba(104,72,34,.22)'; c.lineWidth = 1.1 * u; c.stroke(); c.strokeStyle = 'rgba(104,72,34,.08)'; c.lineWidth = 4.5 * u; c.stroke() }
  for (let i = 0; i < 26; i++) { const e = i < 8 ? i % 4 : 4, a = R(i + 30), d = .05 + .05 * R(i + 40), x = X + W * (e == 0 ? d : e == 1 ? 1 - d : a), y = Y + H * (e == 2 ? d : e == 3 ? 1 - d : e == 4 ? R(i + 200) : a), r = m * (e == 4 ? .003 + .011 * R(i + 50) ** 2 : .018 + .02 * R(i + 50)), A = e == 4 ? .30 : .24; if (off(x, y, r * 2)) continue; const g = c.createRadialGradient(x, y, 0, x, y, r * 1.5); g.addColorStop(0, `rgba(70,50,28,${A})`); g.addColorStop(.6, `rgba(70,50,28,${A * .55})`); g.addColorStop(1, 'rgba(70,50,28,0)'); c.fillStyle = g; c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4) }
  for (let i = 0; i < 16; i++) { let x = X + W * R(i + 60), y = Y + H * R(i + 260); const a = R(i + 80) * TAU, L = m * (.05 + .2 * R(i + 90)), P = [x, y]; if (off(x, y, L)) continue; for (let j = 0; j < 4; j++) { const b = a + (R(i * 4 + j + 100) - .5) * .7; x += cos(b) * L / 4; y += sin(b) * L / 4; P.push(x, y) } inkPath(c, P); c.strokeStyle = 'rgba(86,62,30,.19)'; c.lineWidth = u; c.stroke(); c.translate(.8 * u, .8 * u); inkPath(c, P); c.strokeStyle = 'rgba(255,250,234,.36)'; c.stroke(); c.translate(-.8 * u, -.8 * u) }
  for (let i = 1; i < fold[0]; i++) for (let j = 1; j < fold[1]; j++) { const x = X + W * i / fold[0], y = Y + H * j / fold[1], r = 3.4 * u * (1 + 1.2 * R(i * 5 + j + 140)); if (off(x, y, r * 3)) continue; c.beginPath(); c.moveTo(x - r * 2.1, y); c.quadraticCurveTo(x, y - r * .3, x + r * .2, y - r * 1.8); c.quadraticCurveTo(x + r * .4, y, x + r * 2, y + r * .2); c.quadraticCurveTo(x, y + r * .4, x - r * .3, y + r * 1.9); c.quadraticCurveTo(x - r * .3, y + r * .2, x - r * 2.1, y); c.fillStyle = 'rgba(58,42,22,.5)'; c.fill() }
  c.restore();
}

/* ---------- the sheet ----------
   The one map there is of these woods (owner message 223): the land in ink, a drawn border, north, the scale, folds and wear,
   all of it at its own place on the sheet. The map people carry (36d) shows the whole of it, the end of a night (92b) the part
   where the night was; both draw it here and nowhere else, so they cannot differ. On nothing: bare paper lies under it. In slices */
const INK_SHEET = 1220;   // half as wide as the sheet, in metres: all the woods there are, to their edge
function* inkSheetGen(c, V, u = 1) {
  yield* inkGen(c, V, u); const k = c.canvas.width / V.w, X = (-INK_SHEET - V.x0) * k, Y = (-INK_SHEET - V.z0) * k, W = 2 * INK_SHEET * k; c.save(); c.strokeStyle = c.fillStyle = INK;
  /* its corners lie outside the round of the woods */
  const m = 9 * u; c.lineWidth = 1.5 * u; c.strokeRect(X + m, Y + m, W - 2 * m, W - 2 * m); c.lineWidth = .7 * u; c.strokeRect(X + m + 3.4 * u, Y + m + 3.4 * u, W - 2 * m - 6.8 * u, W - 2 * m - 6.8 * u);
  /* the grid (36f), and north and the scale clear of its letters */
  yield; gridRule(c, X, Y, W, u); yield; const gl_ = gridH(W, u) + 5 * u;
  const x = X + W - m - 24 * u - gl_, y = Y + m + 39 * u + gl_; inkCut(c, () => { c.beginPath(); c.arc(x, y - 4 * u, 27 * u, 0, TAU); c.fill() }); inkFill(c, () => { c.moveTo(x, y - 26 * u); c.lineTo(x + 7 * u, y + 5 * u); c.lineTo(x, y); c.lineTo(x - 7 * u, y + 5 * u); c.closePath(); inkWrite(c, 'N', x - 5 * u, y + 9 * u, 12 * u, 1.7 * u) });
  const ft = S.units != 'met', M = ft ? 1000 : 300, L = M / (ft ? 3.28084 : 1) * k, t = M + (ft ? ' FT' : ' M'), h = 9 * u, a = X + m + 10 * u + gl_, b = Y + W - m - 10 * u - gl_;
  inkCut(c, () => c.fillRect(a - 3 * u, b - 21 * u, max(L, inkWide(t, h)) + 6 * u, 25 * u));
  c.fillRect(a, b, L, 1.3 * u); c.fillRect(a, b - 2.4 * u, L / 2, 3 * u); for (const q of [0, .5, 1]) c.fillRect(a + L * q - .6 * u, b - 5 * u, 1.2 * u, 6 * u); inkFill(c, () => inkWrite(c, t, a + max(0, (L - inkWide(t, h)) / 2), b - 18 * u, h, 1.25 * u)); yield;
  c.globalCompositeOperation = 'destination-over'; inkWear(c, X, Y, W, W, u, [4, 4]); c.restore(); yield;
}
