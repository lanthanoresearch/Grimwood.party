/* ===== The open map as a sheet of paper (owner message 352) =====
   "It should look natural in your hands. And during rain, it should have noticeable wet spots, but still remain mostly readable, but
   get worse the more you have it out in the rain. And the wind should tug at the corners and stuff."
   mapSkin says where any point of the sheet is: creased where it was folded, a little bowed, held in one or two places that stay where
   the hands are; what is far from the hands moves in the wind, the corners the most. The hands (36d mapHand) and what is drawn
   (mapSheet) both ask it, so they cannot come apart. Positions are in widths of the sheet: x to the right and y up from -.5 to .5, z to the eyes.
   Wet: `wet` (0 dry .. 1 soaked) and `stn` (the wettest it has ever been) are on the item, in hundredths, so they go wherever it goes: to the
   other pages, latecomers, saved nights, whoever has it next. The host counts them (mapWet). The spots themselves are one small picture, the
   same everywhere (mapSpots): how wet the sheet has to be for each point of it to be wet. */
const MAPW = {id: new Map(), full: 130, dry: 300, fire: 45};   // (full: seconds of the hardest rain until about two thirds of it are wet)
const mapTri = v => abs(frac(v + .5) - .5) * 2;

/* ---------- where it is held ---------- */
/* hand i (1 the right one); tall: your own view on an upright screen, where the sheet is as wide as the picture: then the hands
   have it by its lower edge, or they would be out of sight. one: the other hand has a light in it */
const mapHoldAt = (i, tall, one) => { const g = i ? 1 : -1; return tall ? [g * (one ? .24 : .32), -.5] : [g * .5, one ? -.275 : -.17] };

/* ---------- its shape ---------- */
/* K: hs where it is held (one or two places, [x, y]), one 0..1 by one hand only, fo and th how far it is still folded (sideways, in half),
   g how hard the wind pulls (0..1), wn, wx, wy where to (out of the page, along it), ph how far its waves have run, L how limp it is, st dried wrinkles, sd its own number */
function mapSkin(x, y, K) {
  const a = K.hs[0], b = K.hs[1] || a, near = min(hypot(x - a[0], y - a[1]), hypot(x - b[0], y - b[1])), t = b === a ? 0 : clamp((x - a[0]) / (b[0] - a[0]));
  /* free: 0 at the hands and little between them, where it is drawn tight; 1 far from both */
  const line = hypot(x - lerp(a[0], b[0], t), y - lerp(a[1], b[1], t)), F = smooth(.05, .72, lerp(line, near, .22)), c = max(0, abs(x) + abs(y) - .66) / .34, C = c * c * smooth(.05, .4, near);
  const A = mapTri(x * 2), B = mapTri(y * 2), L = K.L, up = max(0, y - a[1]), one = K.one || 0, far = one * max(0, .22 - x * Math.sign(a[0] || 1));
  let X = x, Y = y, Z = (.011 * A - .007 * B) * (1 - .5 * L) + .075 * x * x - .012;
  Z -= (.045 + .11 * L + .04 * one) * up * up + .03 * max(0, a[1] - y); Y -= L * (.022 * (1 - 4 * x * x) * F + .05 * C * (y > 0 ? 1 : .3));   // the top leans back; wet, it sags between the hands and the corners hang
  if (far) { Z -= .17 * far * far * (1 + L); Y -= .10 * far * far * (1 + .8 * L) }
  Z += (.05 * L + .035 * K.st) * C + (.3 * L + .7 * K.st) * .0034 * (sin(x * 27 + K.sd) * sin(y * 21 + K.sd * 1.7) + .6 * sin(x * 47 - y * 31 + K.sd));   // curled corners, cockles
  const g = K.g; if (g > .004) {
    const p = (x * K.wx + y * K.wy) * 8.5 - K.ph, k = F * g * (.005 + .0125 * g), q = C * g * (.030 + .098 * g) * (.6 * K.wn + .72 * sin(K.ph * 1.63 + (x > 0 ? 1.9 : 0) + (y > 0 ? .8 : 4)));
    Z += K.wn * g * F * F * .062 + k * (sin(p) + .5 * sin(p * 2.3 + x * 4 + K.sd)) + q; X += K.wx * g * F * F * .011 - Math.sign(x) * abs(q) * .62; Y += K.wy * g * F * F * .008 - Math.sign(y) * abs(q) * .62;
  }
  if (K.fo > 0) { X *= cos(K.fo); Z += (A - .5) * .25 * sin(K.fo) }   // drawn together like an accordion
  if (K.th > 0 && y > 0) { Z -= Y * sin(K.th); Y *= cos(K.th) }       // and its upper half folded down behind
  return [X, Y, Z];
}

/* ---------- how it is moved ---------- */
/* the wind that gets at somebody's sheet: the night's own gusts (31b), little of it under a roof or behind a wall, less between trees */
function mapAir(e) {
  const p = e.pos, c = e.mpc && e.mpc.t > T0 && e.mpc.t < T0 + 1 ? e.mpc : e.mpc = {t: T0 + .5, u: wxUnder(add(p, [0, 1.3, 0])) || shelterAt(e) == 2, c: canopyAt(p[0], p[2])};
  return c.u ? 0 : wxGust(p[0], p[2]) * (shelterAt(e) ? .3 : 1) * lerp(.55, 1, c.c);
}
/* once a frame, from the rig (11-rig): how far it is up (0..1), and everything that moves it. The paper follows: nothing jumps */
function mapRise(R, e, dt) {
  const on = mapUp(e), k = R.mpK = clamp((R.mpK || 0) + (on ? dt / .62 : -dt / .4)); if (!(k > .2)) R.mpG = null; if (!(k > 0)) { R.mpS = R.mpO = null; return 0 }
  const own = !!(e.fpv && CAMV.eo), t = e.tool && e.tool.k == 'map' ? e.tool : null, S = R.mpS || (R.mpS = {g: 0, ph: (e.id || 0) * 1.7, L: t ? t.wet || 0 : 0, W: t ? t.wet || 0 : 0, st: t ? t.stn || 0 : 0, sd: t ? hsh(t.id | 0, 5, 9) * 6 : 0, y: IN.yaw, ly: 0, w: 0, b: 0, one: 0, hs: []});
  const g0 = mapAir(e), g = 1 - exp(-.95 * g0); S.g = damp(S.g, g, 5, dt); S.ph += dt * (3.6 + 15 * S.g); S.g0 = g0;
  if (t) { S.W = damp(S.W, t.wet || 0, 1.6, dt); S.st = max(S.W, t.stn || 0); S.L = smooth(.12, 1, S.W); S.id = t.id }
  S.tall = own && (CAMV.hx || .74) < (CAMV.hy || .74); const h = e.hold || [], lamp = [0, 1].map(i => !!(h[i] && h[i].r == 'light')), ok_ = i => !e.limb || okL(e, i), m_ = handI(e), i1 = lamp[m_] || !ok_(m_) ? 1 - m_ : m_, one = lamp[0] || lamp[1] || !ok_(0) || !ok_(1);   // (the other hand has a light in it, or that arm is broken or gone)
 
  S.one = damp(S.one, one ? 1 : 0, 10, dt); S.hs = one ? [mapHoldAt(i1, S.tall, 1)] : [mapHoldAt(0, S.tall), mapHoldAt(1, S.tall)];
  /* first up and out of its fold, then drawn open by both hands */
  S.th = 2.9 * (1 - smooth(.12, .62, k)); S.fo = 1.42 * (1 - smooth(.34, .98, k));
  /* breath, steps, and it comes with your arms, a moment after your eyes when you turn (as fast as the body does: 40-sim), never faster than hands can follow */
  const v = min(hypot(e.vel[0], e.vel[2]), 2), c = R.clk || 0; S.w += v * dt * 4.4; S.b = damp(S.b, v / 1.35, 6, dt);
  if (own) { const d = wrapA(IN.yaw - S.y); S.y = IN.yaw; const p = clamp(IN.pitch, -.95, .02), u = p - (S.p ?? p); S.p = p; S.ly = clamp(damp(S.ly - d, 0, 11, dt), -1.4, 1.4); S.lp = clamp(damp((S.lp || 0) - u, 0, 14, dt), -.6, .6) } else { S.ly = S.lp = 0; S.p = null }
  S.mv = [S.b * .004 * sin(S.w) + .0012 * sin(c * .83), .0028 * sin(c * 1.35) + S.b * .0055 * sin(S.w * 2 + .6) + S.g * .002 * sin(S.ph * .5), S.b * .010 * sin(S.w) + .004 * sin(c * .7 + 1) + S.g * .008 * sin(S.ph * .37), .010 * sin(c * 1.35 + .5)];
  return k;
}
/* that on the frame the sheet hangs in (36d mapFrame, mapChest), and its wind as the page sees it */
function mapMoved(f, S) {
  const [x, y, r, t] = S.mv, d = WX.wd || [1, 0], c = cos(r), s = sin(r); let R = add(mul(f.R, c), mul(f.U, s)), U = add(mul(f.U, c), mul(f.R, -s)), N = f.N;
  N = norm(madd(N, U, t)); U = norm(madd(U, N, -dot(U, N)));
  S.wn = N[0] * d[0] + N[2] * d[1]; S.wx = R[0] * d[0] + R[2] * d[1]; S.wy = U[0] * d[0] + U[2] * d[1];
  return {c: madd(madd(madd(f.c, f.R, x), f.U, y), N, 0), R, U, N, s: f.s};
}
/* a point of it in the world, and which way its paper runs there */
const mapPut = (f, q) => madd(madd(madd(f.c, f.R, q[0] * f.s), f.U, q[1] * f.s), f.N, q[2] * f.s);
function mapEdge(f, S, h) { const o = mapSkin(h[0], h[1], S), e = .03, X = sub(mapSkin(h[0] - e * Math.sign(h[0]), h[1], S), o), Y = sub(mapSkin(h[0], h[1] + e, S), o), w = v => norm(add(add(mul(f.R, v[0]), mul(f.U, v[1])), mul(f.N, v[2]))); return {p: mapPut(f, o), in: w(X), up: w(Y)} }

/* ---------- drawn ---------- */
/* a grid of its own for each sheet that is open near you, bent anew every frame: a few hundred points */
const MAPG = {n: 18, M: [], at: 0};
function mapGrid() {
  const n = MAPG.n, m = new Mesh();
  for (const s of [0, 1]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) m.vt([i / n - .5, j / n - .5, 0], [0, 0, s ? -1 : 1], i / n, 1 - j / n, 1, 0, 51, s);
  const w = n + 1, o = w * w; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i; m.i.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); m.i.push(o + a, o + a + w + 1, o + a + 1, o + a, o + a + w, o + a + w + 1) }
  const k = m.pack0(); m.pack(k, 0, m.n); const g = m.put(k); gl.bindVertexArray(g.va); g.vb = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING); gl.bindVertexArray(null); g.P = k; return g;
}
const _mpv = new Float32Array(19 * 19 * 3);
function mapBend(i, S) {
  const g = MAPG.M[i] || (MAPG.M[i] = mapGrid()), n = MAPG.n, w = n + 1, o = w * w, {f, b} = g.P, V = _mpv; MS['mapO' + i] = g;
  for (let j = 0, q = 0; j < w; j++) for (let k = 0; k < w; k++, q += 3) { const p = mapSkin(k / n - .5, j / n - .5, S); V[q] = p[0]; V[q + 1] = p[1]; V[q + 2] = p[2] }
  for (let j = 0; j < w; j++) for (let k = 0; k < w; k++) {
    const q = j * w + k, l = (q - (k ? 1 : 0)) * 3, r = (q + (k < n ? 1 : 0)) * 3, d = (q - (j ? w : 0)) * 3, u = (q + (j < n ? w : 0)) * 3;
    const ax = V[r] - V[l], ay = V[r + 1] - V[l + 1], az = V[r + 2] - V[l + 2], bx = V[u] - V[d], by = V[u + 1] - V[d + 1], bz = V[u + 2] - V[d + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const m = hypot(x, y, z) || 1; x /= m; y /= m; z /= m;
    for (const s of [1, -1]) { const v = s > 0 ? q : q + o, F = v * 7, B = v * 28 + 12; f[F] = V[q * 3] + x * s * .0009; f[F + 1] = V[q * 3 + 1] + y * s * .0009; f[F + 2] = V[q * 3 + 2] + z * s * .0009; b[B] = x * s * 127; b[B + 1] = y * s * 127; b[B + 2] = z * s * 127 }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bufferData(gl.ARRAY_BUFFER, g.P.buf, gl.DYNAMIC_DRAW); return 'mapO' + i;
}
/* what the shader is told of one sheet, folded or open: its wet and the most it ever was, in one number, and which way round its spots lie */
const mapTold = (w, st) => 1 + floor(clamp(w) * 100) + 128 * floor(clamp(st) * 100), mapTurn = id => (hsh(id | 0, 6, 9) * 8 | 0) / 8 + .06;
/* folded, in a hand or on the ground */
const mapWetLook = t => t.k == 'map' && t.stn ? {w: mapTold(t.wet || 0, t.stn), sd: mapTurn(t.id)} : null;
/* how wet the sheet has to be (0..1) before each point of it is: drops that fall one after the other, each spreading from then on until they
   join. Made once, with the drawing. n x n bytes, 255: never */
function* mapSpots(n = 192) {
  const D = new Uint8Array(n * n).fill(255), N = 90, R = (i, k) => frac(sin(i * 12.9898 + k * 78.233) * 43758.5453);
  for (let i = 0; i < N; i++) {
    const w0 = .012 + .84 * pow(i / N, 1.6), x = R(i, 1) * n, y = R(i, 2) * n, r0 = (.007 + .017 * R(i, 3) ** 2) * n, gr = (.035 + .15 * R(i, 4) ** 1.5) * n, m = r0 + gr * (1 - w0) + 2, a1 = R(i, 5) * TAU, a2 = R(i, 6) * TAU, M = m * 1.4;
    for (let v = max(0, floor(y - M)); v < min(n, y + M); v++) for (let u = max(0, floor(x - M)); u < min(n, x + M); u++) {
      const dx = u + .5 - x, dy = v + .5 - y, a = atan2(dy, dx), d = hypot(dx, dy) / (1 + .20 * sin(a * 2 + a1) + .12 * sin(a * 5 + a2) + .06 * sin(a * 9 + a1 * 3)), w = w0 + max(0, d - r0) / gr; if (w < 1) { const o = v * n + u; D[o] = min(D[o], w * 254) }
    }
    if (i % 6 == 5) yield;
  }
  return D;
}
function mapSpotTex() {
  if (MAPT.sp) return MAPT.sp; const t = MAPT.sp = gl.createTexture(), D = MAPT.spd, n = D ? sqrt(D.length) : 1; gl.activeTexture(gl.TEXTURE0 + 13); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, D || new Uint8Array([255])); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
}

/* ---------- the rain ---------- */
/* how much of the rain, and of the snow, falls on somebody: none under a roof, next to none under thick crowns */
function mapRain(e) { const W = wxAt(); if (!(W.r > .03 || W.sn > .03)) return [0, 0]; mapAir(e); const k = e.mpc.u ? 0 : (.03 + .97 * smooth(.30, .72, e.mpc.c)) * (shelterAt(e) ? .5 : 1); return [W.r * k, W.sn * k] }
/* the host's, every step, for every map a person has on them. Only open does it get wet, unless they swim with it */
function mapWet(e, dt) {
  if (!G.host) return;
  if (mapHeld(e)) mapWetOne(e, e.tool, dt, mapUp(e)); if (e.hip) for (const t of e.hip) if (t.k == 'map') mapWetOne(e, t, dt, false);
}
function mapWetOne(e, t, dt, open) {
  let v = MAPW.id.get(t.id); const w = t.wet || 0; if (v == null || abs(v - w) > .011) v = w; if (!v && !open && !e.wsw) return;
  const [r, sn] = open ? mapRain(e) : [0, 0];
  if (e.wsw) v += dt / 3; else if (r > .02) v += dt * r * (1 - .6 * v) / MAPW.full; else if (sn > .02) v += v < .4 ? dt * sn / 420 : 0;
  else { const W = wxAt(), in_ = !(W.r > .05) || (mapAir(e), e.mpc.u); v -= dt * (open ? 1 : .5) * ((in_ ? 1 / MAPW.dry : 0) + min(1, heatAt(e) / FIRE.heat) / MAPW.fire) }
  v = clamp(v); if (MAPW.id.size > 60) MAPW.id.clear(); MAPW.id.set(t.id, v); const q = round(v * 100) / 100; if (q != w) { t.wet = q; if (q > (t.stn || 0)) t.stn = q }
}

/* ---------- its sound ---------- */
/* a gust gets at a sheet near you: it flaps, softly */
function mapFlap(e) {
  const S = e.rig && e.rig.mpS; if (!S || !(e.rig.mpK > .9) || S.g < .34) return; if (S.nx > T0 && S.nx < T0 + 6) return;
  if (S.nx) sfx('papflap', madd(e.pos, [0, 1, 0], .1), clamp(.12 + .9 * (S.g - .34) ** 1.2) * (1 - .4 * S.L)); S.nx = T0 + .55 + (.4 + 2.4 * random()) * (1.15 - S.g);
}
