/* ===== The monster: long matted hair and tufts as cards =====
   The coat itself is shells (19m-monster-shader.js); these cards give it a ragged silhouette and hair that
   moves: a long matted mane from the crown down the neck, back and shoulders, a crest down the spine, long
   fringes hanging off the backs of the arms and thighs, and short tufts all over the coat. Strands grow
   from the coarse sculpt's own vertices where the coat is thick (cM.y), fall under gravity and are kept out
   of the body by the sculpt's grid (monMesh keeps it). Each card is skinned with its root's bones and drawn
   with the hair-card rules (uKind 3, material 30: the monster's colours).
   MFUR.n: all cards, in ranges (see the end of monsterFur): body then head, the long hair first in each (what is
   drawn far off and into shadows). */
let MFUR = null;
function monsterFur() {
  const meshes = [MS.mon, MS.monH].filter(Boolean), rnd = rng32(4242), Q_ = Q === QUAL.low ? .42 : Q === QUAL.med ? .6 : .75;
  /* the body as the strands see it: the nearer of the body's and the head's fields */
  const sd = p => { let d = 9, m_ = null; for (const m of meshes) { const e = m.G(p[0], p[1], p[2]); if (e < d) { d = e; m_ = m } } return [d, m_] };
  const pushOut = (p, off) => { for (let it = 0; it < 3; it++) { const [d, m] = sd(p); if (d >= off || !m) return; const g = m.grad(p[0], p[1], p[2]); for (let k = 0; k < 3; k++) p[k] += g[k] * (off - d) } };
  /* body and head apart (the head's hair is hidden with the head in its own first-person view), long hair first in each */
  const G_ = {body: {long: [], short: []}, head: {long: [], short: []}};
  for (const m of meshes) {
    const f = new Float32Array(m.bytes.buffer), i8 = new Int8Array(m.bytes.buffer), u8 = m.bytes, FW = KITV / 4, head = m === MS.monH;
    for (let i = 0; i < m.nv; i++) {
      const fur = m.fur[i]; if (fur < .55) continue;
      const o = i * KITV, p = [f[i * FW], f[i * FW + 1], f[i * FW + 2]], n = norm([i8[o + 12], i8[o + 13], i8[o + 14]]);
      const bone = u8[o + 24], [x, y, z] = p, ax = abs(x);
      /* where on the body: decides how long the hair grows here, and how often a strand roots */
      let kind, L, keep;
      if (head) { const hy = (y - 2.02) / MON_HS, hz = (z - .16) / MON_HS; if (hz > -.03 && hy < .11) continue; kind = 'mane'; L = .1 + .12 * smooth(.06, .16, hy) + .05 * rnd(); keep = .4 }
      else if (y > 1.72 && (z < .02 || y > 1.92 && z < .1) && ax < .27) {   // (not down the throat: long locks hanging over the chest read as pale hands on it)
        kind = 'mane'; L = .14 + .14 * rnd() * smooth(1.72, 1.95, y); keep = .32 }
      else if (y > 1.7 && ax < .48) { kind = 'fringe'; L = .06 + .05 * rnd(); keep = .3 }   // shoulders: shorter, so they keep their slope (a long mane over them squared them off)
      else if (ax < .15 && z < -.1 && y > 1.05) { kind = 'crest'; L = .1 + .08 * rnd(); keep = .45 }
      else if ((bone == 5 || bone == 6 || bone == 8 || bone == 9) && z < -.07) { kind = 'fringe'; L = .07 + .09 * rnd() * smooth(.7, 1.3, y); keep = .4 }
      else if ((bone == 11 || bone == 14) && z < -.02) { kind = 'fringe'; L = .06 + .06 * rnd(); keep = .3 }
      else if (y < 1.25 && z > -.02 && ax < .3) { kind = 'tuft'; L = .035 + .03 * rnd(); keep = .12 }   // the front of the hips: short, few (no skirt)
      else { kind = 'tuft'; L = .04 + .05 * rnd(); keep = .25 }
      if (rnd() > keep * 1.25 * Q_ * smooth(.55, .8, fur)) continue;
      L *= .8 + .4 * fur;
      /* grow: off the skin a little, then down and back under the hair's weight; matted locks wave slowly */
      const seg = L > .14 ? 6 : L > .07 ? 4 : 3, sl = L / seg, ph = rnd() * 6, wv = kind == 'tuft' ? .2 : .35;
      const lift = kind == 'tuft' ? .16 : kind == 'mane' ? .2 : .14, off = .005 + .004 * rnd();
      /* the head's hair lies back over the skull and down the neck; elsewhere it falls */
      const fall = head ? [0, -.35, -1] : [0, -1, -.25];
      let d = norm(madd(madd(fall, n, lift * (head ? 1 : 2.2)), [rnd() - .5, 0, rnd() - .5], .4));
      const r0 = madd(p, n, -.004), pts = [r0];
      let q = [...r0];
      for (let k = 1; k <= seg; k++) {
        const t = k / seg;
        d = norm(madd(madd(d, head ? [0, -.5, -.6] : [0, -1, -.12], .25 + .25 * t), [sin(ph + t * 5), 0, cos(ph + t * 4)], wv * .3));
        q = madd(q, d, sl); pushOut(q, off * (1 + 2 * t)); pts.push([...q]);
      }
      /* the card faces the body (covers it) or stands out of it (a ragged edge on the silhouette) */
      const sideT = norm(cross(d, n)), sideN = norm(sub(n, mul(d, dot(n, d)))), fin = rnd();
      const side = norm(madd(mul(sideT, 1 - fin), sideN, fin * .9));
      /* a long lock is either a matted clump (wavy strands packed tight, narrow) or loose hairs straggling off it
         (the atlas's sparse column, wider): never a solid ribbon */
      const loose = kind == 'tuft' || rnd() < .6, col = loose ? 3 : 1;   // (tufts over the coat as flat clumps read as shingles)
      const w = (kind == 'mane' ? .011 : kind == 'crest' ? .01 : kind == 'fringe' ? .009 : .008) * (.7 + .6 * rnd()) * (loose ? 1.6 : 1);
      const s = {pts, side, n, w, col, bones: [u8[o + 24], u8[o + 25], u8[o + 26], u8[o + 27]], wts: [u8[o + 20], u8[o + 21], u8[o + 22], u8[o + 23]], rid: floor(rnd() * 250) - 125};
      G_[head ? 'head' : 'body'][kind == 'tuft' ? 'short' : 'long'].push(s);
    }
  }
  /* shuffled within each group, so a prefix of either is an even thinning */
  const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const bL = shuf(G_.body.long), bS = shuf(G_.body.short), hL = shuf(G_.head.long), hS = shuf(G_.head.short);
  const strands = [...bL, ...bS, ...hL, ...hS], ends = [bL.length, bL.length + bS.length, bL.length + bS.length + hL.length].map(k => k - 1), cut = [];
  let nv = 0, ni = 0; for (const s of strands) { nv += s.pts.length * 2; ni += (s.pts.length - 1) * 6 }
  const buf = new ArrayBuffer(nv * HAIRV), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), FW = HAIRV / 4;
  const big = nv > 65535, idx = big ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, ii = 0;
  strands.forEach((s, si) => {
    const P = s.pts, m = P.length;
    for (let k = 0; k < m; k++) {
      const t = k / (m - 1), d = norm(sub(P[min(m - 1, k + 1)], P[max(0, k - 1)])), w = s.w * (1 - (s.col == 3 ? .5 : .9) * pow(t, 1.4));   // a matted lock: full at the root, a point at the tip
      for (let e = 0; e < 2; e++) {
        const q = madd(P[k], s.side, (e - .5) * w), o = v * HAIRV;
        f[v * FW] = q[0]; f[v * FW + 1] = q[1]; f[v * FW + 2] = q[2];
        i8[o + 12] = s.n[0] * 127; i8[o + 13] = s.n[1] * 127; i8[o + 14] = s.n[2] * 127; i8[o + 15] = (.5 + .5 * t) * 127;
        u8[o + 16] = 30; u8[o + 19] = 255;
        for (let j = 0; j < 4; j++) { u8[o + 20 + j] = s.wts[j]; u8[o + 24 + j] = s.bones[j] }
        u8[o + 28] = e * 255; u8[o + 29] = round(t * 255); u8[o + 30] = s.col * 85; u8[o + 31] = round(t * 255);
        i8[o + 32] = d[0] * 127; i8[o + 33] = d[1] * 127; i8[o + 34] = d[2] * 127; i8[o + 35] = s.rid;
        v++;
      }
      if (k < m - 1) { const a = v - 2; idx[ii++] = a; idx[ii++] = a + 1; idx[ii++] = a + 2; idx[ii++] = a + 1; idx[ii++] = a + 3; idx[ii++] = a + 2 }
    }
    for (let k = 0; k < 3; k++) if (si == ends[k]) cut[k] = ii;
  });
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, HAIRV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, HAIRV, 24);
  at(5, 4, gl.UNSIGNED_BYTE, true, 28); at(9, 4, gl.BYTE, true, 32);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  for (let k = 0; k < 3; k++) if (cut[k] == null) cut[k] = k ? cut[k - 1] : 0;
  /* ranges in the index buffer: the body's long hair [0, bM), its tufts [bM, bN); the head's long hair [bN, hM), its tufts [hM, n) */
  MFUR = {va, n: ni, bM: cut[0], bN: cut[1], hM: cut[2], t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, count: strands.length};
}
/* draw the cards: all of them close up, the long hair only further off and into shadows; the head's only while the
   head is drawn */
function drawMonsterFur(e, P, main, d, head = true) {
  if (!MFUR || !MFUR.n || d > (main ? 70 : 30)) return;
  const F = MFUR, sz = F.t === gl.UNSIGNED_INT ? 4 : 2;
  /* how much of a range [a, m) long hair + [m, b) tufts to draw at this distance */
  const cnt = (a, m, b) => !main || d > 22 ? m - a : d > 10 ? m - a + floor((b - m) * .5 / 6) * 6 : b - a;
  setU(P, {uKind: 3, uSway: monSway(e), uAge: 0});
  const a2c = main && Q.ms;
  if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.bindVertexArray(F.va);
  const nb = cnt(0, F.bM, F.bN); if (nb > 0) { gl.drawElements(gl.TRIANGLES, nb, F.t, 0); ST.dc++; ST.tri += nb / 3 }
  const nh = head ? cnt(F.bN, F.hM, F.n) : 0; if (nh > 0) { gl.drawElements(gl.TRIANGLES, nh, F.t, F.bN * sz); ST.dc++; ST.tri += nh / 3 }
  if (a2c) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  setU(P, {uKind: 2});
}
