/* ===== The Skinwalker: drawing it (docs/work/skinwalker-body.md) =====
   The true form (SKN, 19w) and the person it goes about as (e.rig.hu, drawn by drawChars like anybody, 12-human), either or, in the
   change, the one giving way to the other. Everything follows from e.fm, e.dis, how far away the eye is and how it moves (11g). */

/* when the person is under the hide, and how much of it still wears the hide's own look */
const SKIN_OWN = [.40, .56, .86];   // from here the person is drawn; to here it is all hide; from here none of it
const skinGone = f => clamp((f - .44) / .30);
/* its clothes and hair are ready to be drawn */
const skinReady = e => { const A = e.dis; return !!A && (!!KITQ.now || !kitWait(A)) };

function drawSkinwalker(P, K, e, main, d) {
  const f = clamp(e.fm || 0), F = skinOf(P), r = e.rig, ready = f > 0 && r.hu && skinReady(e);
  if (F && SKN.body && (f < .75 || !ready) && f < 1) {
    gl.useProgram(F.p);
    try {
      if (K.sfr !== F) { K.sfr = F; if (K.LU) setU(F, K.LU); if (K.heat) setU(F, K.heat); setU(F, {uVP: K.vp, uHairT: T(HAIRT, 11), uTime: performance.now() / 1000}) }
      gl.vertexAttrib4f(5, 0, 0, 0, 0); gl.vertexAttrib4f(9, 0, 0, 0, 0);
      setU(F, {uB: CHNB >= BN ? r.B : r.B.subarray(0, CHNB * 16), uCard: 0, uFm: ready ? skinGone(f) : 0, uTwist: r.curl > .02 && f < 1 ? r.curl * (1 - .75 * f) : 0});
      if (main) setU(F, {uBlood: (e.gore || 0) * goreK('skin'), uLess: lessGore() ? 1 : 0, uSee: seeU(e), uRw: wxBody(e), uFine: Q === QUAL.low ? 0 : 1, uTint: [1, .82, 1.18][(e.skin || 0) % 3]});
      const part = m => { gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, m.t || gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += m.n / 3 };
      const head = !e.noHead && !(main && e === CAMV.hide), fine = main && d < 14 && SKN.bodyF;
      part(fine ? SKN.bodyF : SKN.body); if (head) part(fine ? SKN.headF : SKN.head);
      if (d < (main ? 60 : 14)) { part(fine && SKN.claws || SKN.clawsC); if (head) part(fine && SKN.mouth || SKN.mouthC) }
      /* its hair: all of it close by, the longest locks from afar. Not in the heat: hair is cold */
      const hr = SKN.hair; if (hr && P !== PR.chH && d < (main ? 70 : 22) && !(main && e === CAMV.hide)) {
        const n = floor(hr.n / 3 * (main ? lerp(1, .35, smooth(7, 40, d)) * (Q === QUAL.low ? .7 : 1) : .5)) * 3, s = hairSway(e), a2c = main && Q.ms;
        setU(F, {uCard: 1, uSway: s}); if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(hr.va); gl.drawElements(gl.TRIANGLES, n, hr.t, 0); if (a2c) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); ST.dc++; ST.tri += n / 3;
      }
    } finally { gl.useProgram(P.p) }
  }
  if (!ready || f < SKIN_OWN[0]) return;
  /* as a person: the same as everybody from afar, in its own shaders once anything about it is wrong */
  const h = r.hu, w = r.wrong, hid = 1 - smooth(SKIN_OWN[1], SKIN_OWN[2], f), own = main && P === PR.ch && (w > 0 || hid > 0), V = own ? SKNV : P;
  if (!V) return;
  h.pos = e.pos; h.yaw = e.yaw; h.vel = e.vel; h.gore = e.gore; h.chr = e.chr; h.show = e.show; h.rw = e.rw;
  if (own) { for (const X of [V, FURP.get(V)]) { gl.useProgram(X.p); setU(X, {uWr: w, uHid: hid}) } }
  /* through heat goggles a dead thing in clothes is as cold as it was before */
  const H_ = K.heat && K.heat.uHeat; if (H_) { const w0 = H_[3]; H_[3] *= .7; setU(V, {uHeat: H_}); drawChars(V, K.vp, null, K.LU, K.cam, [h]); H_[3] = w0; setU(V, {uHeat: H_}) } else
  drawChars(V, K.vp, null, K.LU, K.cam, [h]);
  gl.useProgram(P.p); if (main) for (const l of [3, 4, 5, 6, 13]) gl.vertexAttrib3f(l, 0, 0, 0);
}

/* its picture for the tiles and the pages about monsters: the look a portrait asks for (95a). person: as a person, seen close */
const skinPort = person => ({mon: 1, mt: 2, sk: 0, fm: person ? 1 : 0});
