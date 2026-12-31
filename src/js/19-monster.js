/* ===== The Pale One: drawing =====
   Sculpt (monsterBody/monsterHead, monMesh) is in 19s-monster-sculpt.js, its surface in 19m-monster-shader.js, its few
   long hairs in 19f-monster-fur.js. Here: building it, breathing, eyes that glow white while it sees sound (e.eye
   eases to 1 while e.pow > 0), twitching lips, ears that turn, and strands of drool from the lips.
   It is built only when something shows it (a game that is set to have one, its picture): paleBuild. MS.pale: 1 there is enough to draw,
   2 the fine parts for close up are there too. */
const PALE_SKIN = [[1, 1, 1], [.80, .74, .64], [.62, .66, .72]].map(t => { const a = new Float32Array(48); a.set([.135 * t[0], .112 * t[1], .098 * t[2]]); return a });/* white; the second of its kind yellowed like old bone, the third grey */
let paleP = null;
const paleBuild = () => paleP || (paleP = monsterBuild(() => { monsterExtras(); MS.pale = 1 }).then(() => { MS.pale = 2 }).catch(x => { paleP = null; oops('pale one', x) }));
let MDROOL = null;
/* drool: thin wet ribbons hanging from the corners of the mouth, skinned to the jaw, swinging like hair */
function monsterExtras() {
  const strands = [];
  const rnd = rng32(7);
  for (const sx of [1, -1]) for (let k = 0; k < (sx > 0 ? 3 : 2); k++) {
    /* from the lower jaw's edge, just behind the fangs (head joint at 0, 2.02, .16) */
    const zl = .13 + .07 * rnd(), xl = lerp(.031, .012, (zl - .12) / .11) + .007, L = .07 + .13 * rnd(), c = [sx * xl * MON_HS, 2.02 - .04 * MON_HS, .16 + (.1 + (zl - .1) * MON_ZC) * MON_HS], pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([c[0] + sx * .01 * t, c[1] - L * t, c[2] + .012 * sin(t * PI) - .01 * t * t]) }
    strands.push({pts, w: .0022 + .0014 * rnd(), wb: 1 + rnd() * 1.5});
  }
  let nv = 0, ni = 0; for (const s of strands) { nv += s.pts.length * 2; ni += (s.pts.length - 1) * 6 }
  const buf = new ArrayBuffer(nv * HAIRV), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), idx = new Uint16Array(ni), FW = HAIRV / 4;
  let v = 0, ii = 0;
  for (const s of strands) {
    const m = s.pts.length;
    for (let k = 0; k < m; k++) {
      const t = k / (m - 1), w = s.w * (1 - .6 * sin(t * PI)) * (k == m - 1 ? s.wb : 1);   // thin in the middle, a drop at the end
      for (let e = 0; e < 2; e++) {
        const o = v * HAIRV, q = s.pts[k];
        f[v * FW] = q[0] + (e - .5) * w; f[v * FW + 1] = q[1]; f[v * FW + 2] = q[2];
        i8[o + 12] = 0; i8[o + 13] = 0; i8[o + 14] = 127; i8[o + 15] = 127;
        u8[o + 16] = 13; u8[o + 19] = 255; u8[o + 20] = 255; u8[o + 24] = 17;
        u8[o + 28] = e * 255; u8[o + 29] = round(t * 255); u8[o + 31] = round(max(.02, t) * 255);
        i8[o + 32] = 0; i8[o + 33] = -127; i8[o + 34] = 0;
        v++;
      }
      if (k < m - 1) { const a = v - 2; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], ii); ii += 6 }
    }
  }
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, HAIRV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, HAIRV, 24);
  at(5, 4, gl.UNSIGNED_BYTE, true, 28); at(9, 4, gl.BYTE, true, 32);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  MDROOL = {va, n: ni};
  monsterFur();
  /* the sculpt's grids were kept for the hair to grow against: let them go */
  for (const m of [MS.mon, MS.monH, MS.monD, MS.monHD]) if (m) m.G = m.grad = null;
}

/* its hair lags behind the body as people's does */
function monSway(e) {
  const s = hairSway(e);
  return [s[0] * 1.6, s[1] * 1.2, s[2] * 1.6, s[3]];
}
function drawMonster(e, P, main, d) {
  const t = performance.now() / 1000, sd = ((e.id || 0) * 1.7) % 6.28;
  const run = clamp(hypot(e.vel ? e.vel[0] : 0, e.vel ? e.vel[2] : 0) / 6, 0, 1);
  /* breathing: slow and deep at rest, fast and shallow when it has been running */
  const rate = lerp(.28, 1.1, run), br = .5 + .5 * sin(t * TAU * rate + sd);
  const twL = sin(t * 7.3 + sd) * pow(max(0, sin(t * .9 + sd)), 12);
  /* its ears: turned one way, held, then the other, quick as a cat's; flat back in a rush */
  const ec = t * .55 + sd, ei = floor(ec), eh = i => (sin(i * 91.7 + sd * 7) * 437.5 % 1 + 1) % 1 * 2 - 1, twE = lerp(eh(ei), eh(ei + 1), smooth(0, .12, ec - ei)) * (1 - .6 * run) + .5 * sin(t * 31) * pow(max(0, sin(t * .83 + sd * 2)), 18);
  /* (uSee: see-through where it hides your target, 87-aim-dot) */
  if (main) setU(P, {uSee: seeU(e), uPal: PALE_SKIN[e.skin || 0] || PALE_SKIN[0], uBlood: (e.gore || 0) * goreK('skin'), uLess: lessGore() ? 1 : 0, uEye: clamp(e.eye || 0, 0, 1), uRw: wxBody(e), uMonSelf: e === G.me ? 1 : 0, uMonQ: Q === QUAL.high ? 2 : Q === QUAL.med ? 1 : 0});
  setU(P, {uKind: 2, uBlink: 0, uBreath: [br * (1 - .5 * run), run, twL, twE], uSway: monSway(e)});
  const part = m => { gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, m.t || gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += m.n / 3 };
  const head = !e.noHead && !(main && e === CAMV.hide);
  if (main && d < 14 && MS.monD) { part(MS.monD); if (head) part(MS.monHD) } else { part(MS.mon); if (head) part(MS.monH) }
  /* teeth, claws and spurs: their own small mesh, drawn as far as they can be made out (the long claws and fangs are
     the silhouette's worst part: they must not pop off), and into shadows close by */
  if (d < (main ? 60 : 14)) { const fine = main && d < 14; part(fine && MS.monK || MS.monKc); if (head) part(fine && MS.monKH || MS.monKHc) }
  if (main && head && MDROOL && d < 12) part(MDROOL);
  drawMonsterFur(e, P, main, d, head);
}
