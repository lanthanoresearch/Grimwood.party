/* ===== The Skinwalker: drawing it (docs/work/skinwalker-body.md) =====
   The true form (SKN.body and so on, 19w) and the person (SKN.man, 19wm), in one and the same hide. In the change only the true form is
   drawn, every point of it on its way to the person's place; when they are all there the person's own mesh comes out of it, and
   the other way about. Everything follows from e.fm, how far away the eye is and how it moves (11g). */
const SKIN_OWN = [.90, .985];   // between these the person's own mesh comes through what the true form has become
const SKIN_EYE0 = [.058 * SKIN_HS, SKINJ.hea[1] + .049 * SKIN_HS, SKINJ.hea[2] + .124 * SKIN_HS];

function drawSkinwalker(P, K, e, main, d) {
  const f = clamp(e.fm || 0), F = skinOf(P), r = e.rig, C = f > 0 && r.huOn && r.hum.B, hide = main && e === CAMV.hide; if (!F || !SKN.body) return;
  gl.useProgram(F.p);
  try {
    if (K.sfr !== F) { K.sfr = F; if (K.LU) setU(F, K.LU); if (K.heat) setU(F, K.heat); setU(F, {uVP: K.vp, uHairT: T(HAIRT, 11), uTime: performance.now() / 1000}) }
    for (const l of [3, 5, 9]) gl.vertexAttrib4f(l, 0, 0, 0, 0); gl.vertexAttrib4f(4, 0, 0, 1, 1);
    const tn = [1, .82, 1.18][(e.skin || 0) % 3];
    if (main) setU(F, {uBlood: (e.gore || 0) * goreK('skin'), uLess: lessGore() ? 1 : 0, uSee: seeU(e), uRw: wxBody(e), uFine: Q === QUAL.low ? 0 : 1, uTint: tn * lerp(1, .87, smooth(.55, .92, f))/* (by the time the person's own mesh comes, as dark as that) */});
    const part = m => { gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, m.t || gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += m.n / 3 }, bones = B => CHNB >= BN ? B : B.subarray(0, CHNB * 16);
    if (f < 1 || !C) {
      setU(F, {uB: bones(r.B), uCard: 0, uFm: 1, uMan: 0, uEye: SKIN_EYE0, uSink: .030 * smooth(SKIN_OWN[0], SKIN_OWN[1], f), uTwist: f > 0 ? r.curl || 0 : 0, uTwP: (r.twp || 0) % 5711});
      const head = !e.noHead && !hide, fine = main && d < 14 && SKN.bodyF;
      part(fine ? SKN.bodyF : SKN.body); if (head) part(fine ? SKN.headF : SKN.head);
      if (d < (main ? 60 : 14)) { part(fine && SKN.claws || SKN.clawsC); if (head) part(fine && SKN.mouth || SKN.mouthC) }
      /* its hair: all of it close by, the longest locks from afar; it draws in under the hide. Not in the heat: hair is cold */
      const hr = SKN.hair; if (hr && P !== PR.chH && f < SKIN_OWN[0] && d < (main ? 70 : 22) && !hide) {
        const n = floor(hr.n / 3 * (main ? lerp(1, .35, smooth(7, 40, d)) * (Q === QUAL.low ? .7 : 1) : .5)) * 3, s = hairSway(e).map((v, i) => i == 3 ? v : v * (1 - f)), a2c = main && Q.ms;
        setU(F, {uCard: 1, uSway: s, uTwist: 0}); if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(hr.va); gl.drawElements(gl.TRIANGLES, n, hr.t, 0); if (a2c) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); ST.dc++; ST.tri += n / 3;
      }
    }
    if (C && f > SKIN_OWN[0]) {
      const W = r.w, own = hide && W && W.hea && dist(K.cam, W.hea) < .5, N = SKN.manF, near = main && N && (d < (Q === QUAL.low ? 7 : 12) || own);
      setU(F, {uB: bones(C), uCard: 0, uFm: smooth(SKIN_OWN[0], SKIN_OWN[1], f), uMan: 1, uSink: 0, uTwist: 0, ...(main ? {uTint: tn} : {})});
      if (near) { part(N.body); for (const m of N.hand) part(m); if (!own) part(N.head) } else if (!own) part(SKN.man);
    }
  } finally { gl.useProgram(P.p); if (main) for (const l of [3, 4, 5, 6, 13]) gl.vertexAttrib3f(l, 0, 0, 0) }
}

/* its picture for the tiles and the pages about monsters: the look a portrait asks for (95a). person: as a person, seen close */
const skinPort = person => ({mon: 1, mt: 2, sk: 0, fm: person ? 1 : 0});
