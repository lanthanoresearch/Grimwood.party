/* ===== One grid over all the woods (owner message 314) =====
   "Make sure the phone shows some kind of GPS units, like H1 or H7 or A9 ... and then the maps you have, that show the whole map,
   show coordinates ... you can look at your phone and then look at the map, and it tells you a pretty wide area you're in. It
   shouldn't be precise ... it's not like a map that shows you exactly where you're at."
   Ten by ten squares over exactly what the sheet shows (36c INK_SHEET), so each is 244 m (800 ft) wide: letters from west to east,
   numbers from north to south. It hangs on the sheet and nothing else: the same for everybody, in every night, saved ones too. The phone
   (96h) says which square its holder is in and no more; every map of the whole land has the lines, the letters and the numbers. Nowhere
   else on the screen is there a word about where you are */
const GRID_N = 10, GRID_A = 'ABCDEFGHIJ', GRID_M = 2 * INK_SHEET / GRID_N;
const gridAt = v => clamp(floor((v + INK_SHEET) / GRID_M), 0, GRID_N - 1);
const gridNm = (i, j) => GRID_A[i] + (j + 1);
const gridOf = (x, z) => isFinite(x + z) ? gridNm(gridAt(x), gridAt(z)) : '';
/* the piece of the world a square is: [x0, z0, x1, z1], null for what is none */
const gridBox = nm => { const m = /^([A-J])(\d+)$/.exec(nm || ''), i = m ? GRID_A.indexOf(m[1]) : -1, j = m ? m[2] - 1 : -1; return i < 0 || j < 0 || j >= GRID_N ? null : [i, j, i + 1, j + 1].map(v => v * GRID_M - INK_SHEET) };
/* what the phone says at (x, z) when it said was a moment ago: on a line between two squares it keeps to the one it had until you are
   GRID_SLK metres past it, so that it does not go to and fro */
const GRID_SLK = 9;
function gridKeep(was, x, z) { const b = gridBox(was); return b && x > b[0] - GRID_SLK && x < b[2] + GRID_SLK && z > b[1] - GRID_SLK && z < b[3] + GRID_SLK ? was : gridOf(x, z) || was || '' }

/* ---------- on the sheet ----------
   Ruled by hand in the same ink, thin and light, so that the drawing stays in front; the letters along the top and the bottom, the
   numbers down both sides, just inside the border, on clean paper. (X, Y): the sheet's corner on the canvas, W: how wide it is there */
const gridIn = u => 13.4 * u, gridH = (W, u) => clamp(W * .029, 7.5 * u, 12.5 * u);   // the border's inner line; how high the letters are
function gridRule(c, X, Y, W, u) {
  const cw = c.canvas.width, ch = c.canvas.height, e = gridIn(u), h = gridH(W, u), s = W / GRID_N, wob = (i, t, d) => (sin(t * .013 + i * 2.7 + d) * .5 + sin(t * .041 + i * 5.1) * .22) * u;
  c.save(); c.fillStyle = INK; c.globalAlpha = .40; c.beginPath();
  /* only what lies on the canvas: brought near, the sheet is many times as large */
  const run = (o, n) => [clamp(e, -o - 20, n - o + 20), clamp(W - e, -o - 20, n - o + 20)];
  for (let i = 1; i < GRID_N; i++) for (const up of [1, 0]) {
    const at = (up ? X : Y) + i * s; if (at < -4 * u || at > (up ? cw : ch) + 4 * u) continue; const [a, b] = run(up ? Y : X, up ? ch : cw), P = []; if (b - a < 2) continue;
    /* (what it wavers by hangs on the place on the sheet, so a line is the same however near the map is) */
    const st = max(16 * u, (b - a) / 400), g = 2440 / W; for (let t = a; ; t += st) { const q = min(t, b), w = at + wob(i, q * g, up); up ? P.push(w, Y + q) : P.push(X + q, w); if (q >= b) break }
    inkPen(c, P, .95 * u, 0, 0, i * 2 + up);
  }
  c.fill(); c.globalAlpha = 1;
  /* a letter or number stands in the middle of its square, as much of it as lies inside the border (the first and the last a little further in:
     two of them share each corner) */
  const L = []; for (let i = 0; i < GRID_N; i++) { const m = (max(i * s, e) + min((i + 1) * s, W - e)) / 2 + (i ? i == GRID_N - 1 ? -.62 * h : 0 : .62 * h); for (const t of [GRID_A[i], '' + (i + 1)]) { const w = inkWide(t, h), nu = t != GRID_A[i]; for (const far of [0, 1]) { const o = far ? W - e - 3.2 * u - (nu ? w : h) : e + 3.2 * u; L.push(nu ? [t, X + o, Y + m - h / 2, w, i, far] : [t, X + m - w / 2, Y + o, w, i, far]) } } }
  const V = L.filter(q => q[1] > -4 * h && q[2] > -4 * h && q[1] < cw + 4 * h && q[2] < ch + 4 * h);
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#000'; c.lineWidth = 7 * u; inkCut(c, () => { for (const q of V) { c.beginPath(); inkWrite(c, q[0], q[1], q[2], h, .15 * h, q[4] * 3 + q[5]); c.stroke() } });
  inkFill(c, () => { for (const q of V) inkWrite(c, q[0], q[1], q[2], h, .15 * h, q[4] * 3 + q[5]) }); c.restore(); return L;
}
/* where the letters stand, for whatever is written on the sheet after them: boxes round its four edges, in px of the canvas */
const gridRim = (W, u) => { const d = gridIn(u) + gridH(W, u) + 6 * u; return [[0, 0, W, d], [0, W - d, W, d], [0, 0, d, W], [W - d, 0, d, W]] };
