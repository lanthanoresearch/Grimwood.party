/* ===== The Shrike: the skin of its wings, and drawing it (docs/work/shrike-body.md) =====
   Built each time it has moved, from where its bones are (11h P, W): between the four fingers, from the last of them to the
   flank and the knee behind the arm, a small piece in front of the elbow, and from the stump of its tail to the thighs. The skin has a size of its own (SHR_WID):
   what it has too much of as the wing closes stands up in pleats between the fingers and hangs in a fold at its side; in the
   air it bellies against the way the wing goes. All in the world's metres. */
const SHR_NU = 8, SHR_NV = 7, SHR_PU = 9, SHR_PV = 12, SHR_RS = 6;   // how finely: across and along between fingers, the same at the body, round a finger
const SHR_FLANK = [[2, [.150, 1.55, -.075]], [1, [.092, 1.17, -.065]], [0, [.110, .985, -.045]], [11, [.125, .80, .035]], [11, [.150, .545, .105]]];
const SHR_TAIL = [[[0, [0, .93, -.02]], [0, [0, .75, -.150]], [0, [0, .55, -.212]]], [[11, [.075, .90, .0]], [11, [.128, .74, .045]], [11, [.150, .535, .090]]]];
const SHR_NVERT = 3 * (SHR_NU + 1) * (SHR_NV + 1) + (SHR_PU + 1) * (SHR_PV + 1) + 5 * 4 + 36 + 4 * 9 * SHR_RS, SHR_IDX = (() => {
  const I = [], grid = (o, a, b) => { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const p = o + i * (b + 1) + j; I.push(p, p + 1, p + b + 1, p + 1, p + b + 2, p + b + 1) } };
  for (let w = 0; w < 2; w++) { let o = w * SHR_NVERT; for (let n = 0; n < 3; n++) { grid(o, SHR_NU, SHR_NV); o += (SHR_NU + 1) * (SHR_NV + 1) } grid(o, SHR_PU, SHR_PV); o += (SHR_PU + 1) * (SHR_PV + 1); grid(o, 4, 3); o += 20; grid(o, 5, 5); o += 36;
    for (let n = 0; n < 4; n++) { for (let r = 0; r < 8; r++) for (let s = 0; s < SHR_RS; s++) { const a = o + r * SHR_RS + s, b = o + r * SHR_RS + (s + 1) % SHR_RS; I.push(a, b, a + SHR_RS, b, b + SHR_RS, a + SHR_RS) } o += 9 * SHR_RS } }
  return new Uint16Array(I) })();
/* how wide the skin between two fingers is at each step out along them: as far apart as they stand in the open wing */
const SHR_WID = [0, 1, 2].map(n => { const A = SHR_FIN[n], B = SHR_FIN[n + 1]; return Array.from({length: SHR_NV + 1}, (_, j) => { const v = j / SHR_NV; return hypot(A.l * v * cos(A.o) - B.l * v * cos(B.o), A.l * v * sin(A.o) - B.l * v * sin(B.o)) * MK * 1.05 }) });

/* a place to put it: kept with the rig, taken over from one that has not been drawn for some seconds */
const SHRM = [];
function shrWingMesh(r, d = 0) {
  const t = performance.now(); let m = SHRM.find(q => q.r === r); if (!m) m = SHRM.find(q => t - q.t > 4000);
  if (!m) {
    const f = new Float32Array(2 * SHR_NVERT * SHRWV / 4); m = {f, i8: new Int8Array(f.buffer), u8: new Uint8Array(f.buffer), va: gl.createVertexArray(), vb: gl.createBuffer(), n: SHR_IDX.length}; SHRM.push(m);
    gl.bindVertexArray(m.va); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, f.byteLength, gl.DYNAMIC_DRAW); for (const [l, n, ty, nm, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 2, gl.FLOAT, false, 16], [3, 4, gl.UNSIGNED_BYTE, true, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, ty, nm, SHRWV, o) }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, SHR_IDX, gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  if (m.r !== r) { m.r = r; m.s = -1 } m.t = t;
  /* (far off, every second picture will do: it is half a millisecond of work) */
  if (m.s !== r.wn && !(d > 24 && m.s === r.wn - 1)) { m.s = r.wn; shrWingFill(m, r); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.f) }
  return m;
}
function shrWingFill(m, r) {
  const W = r.w, f = m.f, i8 = m.i8, u8 = m.u8, F = SHRWV / 4, g = r.wg || [-1e9, 0, 0, 0, 0], c = r.clk || 0, air = r.wa || 0, B = r.B; let v = 0;
  const put = (p, qx, qy, e, k, rb, ao) => { const o = v++ * F, y = g[0] + g[1] * (p[0] - g[3]) + g[2] * (p[2] - g[4]) + .02; f[o] = p[0]; f[o + 1] = p[1] < y ? y + .004 * (v % 3) : p[1]; f[o + 2] = p[2]; f[o + 4] = qx; f[o + 5] = qy; const b = o * 4 + 24; u8[b] = clamp(e / .3) * 255; u8[b + 1] = k * 255; u8[b + 2] = clamp(rb) * 255; u8[b + 3] = clamp(ao) * 255 };
  const nrm = (o, n) => { const b = o * SHRWV + 12; i8[b] = n[0] * 127; i8[b + 1] = n[1] * 127; i8[b + 2] = n[2] * 127 };
  /* which way each point of a sheet faces, from its neighbours */
  const faces = (o, a, b, nf) => { const at = (i, j) => { const q = (o + i * (b + 1) + j) * F; return [f[q], f[q + 1], f[q + 2]] }; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const d1 = sub(at(min(a, i + 1), j), at(max(0, i - 1), j)), d2 = sub(at(i, min(b, j + 1)), at(i, max(0, j - 1))), n = cross(d1, d2), l = len(n); let q = l > 1e-7 ? mul(n, 1 / l) : nf; if (dot(q, nf) < 0) q = mul(q, -1); nrm(o + i * (b + 1) + j, q) } };
  const along = (L, t) => { let i = 0; const n = L.length - 1, x = clamp(t) * n; i = min(n - 1, floor(x)); return mix3(L[i], L[i + 1], x - i) };
  for (let w = 0; w < 2; w++) {
    const s = w ? 'R' : 'L', N = W['fxN' + s] || [0, 1, 0], ld = r.wfx ? r.wfx[w] : 0, FI = SHR_FIN.map((_, n) => [0, 1, 2, 3].map(j => W['w' + w + n + j])), fin = (n, t) => { let q = clamp(t), j = 0; while (j < 2 && q > SHR_PH[j]) { q -= SHR_PH[j]; j++ } return mix3(FI[n][j], FI[n][j + 1], q / SHR_PH[j]) };
    /* ---- between the fingers ---- */
    for (let n = 0; n < 3; n++) {
      const o = v, LA = SHR_FIN[n].l * MK, LB = SHR_FIN[n + 1].l * MK;
      for (let i = 0; i <= SHR_NU; i++) {
        const u = i / SHR_NU, bow = 4 * u * (1 - u), cut = .36 * pow(bow, .8) + .040 * sin(u * 17 + n * 2 + w), end = 1 - max(0, cut) * min(1, bow * 2);
        for (let j = 0; j <= SHR_NV; j++) {
          const t = j / SHR_NV * end, a = fin(n, t), b = fin(n + 1, t), ch = dist(a, b), wd = SHR_WID[n], x = t * SHR_NV, j0 = min(SHR_NV - 1, floor(x)), w0 = lerp(wd[j0], wd[j0 + 1], x - j0), sl = sqrt(max(0, w0 * w0 - ch * ch));
          let p = mix3(a, b, u); const pl = min(.085, sl / 8) * sin(u * PI * 4) , bel = (.045 + .60 * ld) * w0 * .5 * sin(PI * u) * smooth(0, .35, ch / max(w0, .01)) * (.35 + .65 * air) + air * .010 * sin(c * 27 + u * 8 + n * 2 + t * 5) * t * t;
          p = madd(p, N, pl + clamp(bel, -.16, .16) - min(.05, sl / 14) * sin(PI * u)); const L = lerp(LA, LB, u);
          put(p, n * .9 + 3 * w + u * w0 + .35 * n * (1 - t), t * L, (end - t) * L, 0, 1 - bow, lerp(1, .72, min(1, sl * 3)) * (1 - .25 * max(0, sin(u * PI * 4 + PI)) * min(1, sl * 5)));
        }
      }
      faces(o, SHR_NU, SHR_NV, N);
    }
    /* ---- from arm and last finger to its side ---- */
    { const m_ = q => w ? [-q[0], q[1], q[2]] : q, body = SHR_FLANK.map(([b, q]) => skinAt(B, w && b > 4 ? b + 3 : b, m_(q))), sh = W['sh' + s], el = W['el' + s], wr = W['wr' + s];
      const arm = [mix3(body[0], sh, .5), mix3(sh, el, .5), el, mix3(el, wr, .5), wr, FI[3][1], FI[3][2], FI[3][3]], o = v, mid = along(arm, .62), n0 = cross(sub(mid, body[0]), sub(body[3], body[0])); let nf = len(n0) > 1e-4 ? norm(n0) : N; if (dot(nf, N) < 0 && air > .3 || w == 0 && air <= .3 && 0) nf = mul(nf, -1); r.wpn = r.wpn || [null, null]; { const q = r.wpn[w]; if (q && dot(q, nf) < 0) nf = mul(nf, -1); r.wpn[w] = nf }
      const down = [0, -1, 0];
      for (let i = 0; i <= SHR_PU; i++) {
        const u = i / SHR_PU, bow = 4 * u * (1 - u), end = 1 - (.24 * bow + .05 * max(0, sin(u * 15 + w))) * min(1, bow * 2);
        for (let j = 0; j <= SHR_PV; j++) {
          const t = j / SHR_PV * end, a = along(arm, t), b = along(body, t), ch = dist(a, b), w0 = MK * (.10 + 1.02 * sin(min(1, t * 1.02) * PI * .55)), sl = sqrt(max(0, w0 * w0 - ch * ch)); let p = mix3(a, b, u);
          const sag = min(.42, sl * .36) * sin(PI * u) * (1 - .75 * air), pl = min(.055, sl / 11) * sin(u * PI * 5 + t * 3) * min(1, bow * 1.6), bel = air * (.05 + .55 * ld) * w0 * .45 * sin(PI * u) + air * .012 * sin(c * 24 + u * 7 + t * 6) * t * t;
          p = madd(madd(p, down, sag), nf, pl); p = madd(p, N, clamp(bel, -.2, .2)); put(p, 7 + 3 * w + u * w0, t * 1.5 * MK, (end - t) * 1.5 * MK, 0, max(1 - bow, 0) * .8, lerp(1, .66, min(1, sl * 1.6)) * (.75 + .25 * abs(u * 2 - 1)));
        }
      }
      faces(o, SHR_PU, SHR_PV, nf);
      /* ---- in front of the elbow ---- */
      const o2 = v, fr = mix3(sh, W.nec, .25), nk = [fr, mix3(fr, wr, .33), mix3(fr, wr, .66), wr], hk = [sh, mix3(sh, el, .75), mix3(el, wr, .3), wr];
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) { const u = i / 4, a = hk[j], b0 = nk[j], b = mix3(a, b0, min(1, .20 * MK / max(.01, dist(a, b0)))); put(mix3(a, b, u), 12 + 3 * w + j * .2, u * .25, 1, 0, 1 - u * .6, 1) }
      faces(o2, 4, 3, N);
      /* ---- between the legs (thick: hardly any light comes through it) ---- */
      const o3 = v, [tl, th] = SHR_TAIL.map(Q_ => Q_.map(([b, q]) => skinAt(B, w && b > 4 ? b + 3 : b, m_(q)))), Rp = boneF(B, 0), nb = norm([Rp[6], Rp[7], Rp[8]]);
      for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) { const u = i / 5, bow = 4 * u * (1 - u), t = j / 5 * (1 - .16 * bow - .03 * sin(u * 13 + w)), a = along(tl, t), b = along(th, t), sl = max(0, .30 * MK * t - dist(a, b)); put(madd(madd(mix3(a, b, u), [0, -1, 0], .3 * sl * bow), nb, .035 * MK * t * sin(u * PI * 3) * bow), 15 + 3 * w + u * .3, t * .55, (1 - t) * .55, 0, 1 - bow, .55) }
      faces(o3, 5, 5, nb);
    }
    /* ---- the fingers themselves: a bone with a knuckle at each joint, and past the edge of the skin a claw like a scythe ---- */
    for (let n = 0; n < 4; n++) {
      const T = [0, .025, .30, SHR_PH[0], .56, SHR_PH[0] + SHR_PH[1], .88, .965, 1.0], o = v, rr = [.018, .0165, .0105, .0145, .0085, .0118, .0066, .0088, .0008];
      for (let k = 0; k < 9; k++) {
        const p = k == 8 ? add(fin(n, 1), add(mul(norm(sub(FI[n][3], FI[n][2])), .20 - .02 * n), mul(N, -.075))) : fin(n, T[k]), d = norm(sub(fin(n, min(1, T[k] + .05)), fin(n, max(0, T[k] - .05)))), sd = norm(cross(N, d)), nn = cross(d, sd), R = rr[k] * MK * (1 - .10 * n);
        for (let q = 0; q < SHR_RS; q++) { const a = q / SHR_RS * TAU, dr = add(mul(sd, cos(a)), mul(nn, sin(a))); nrm(v, dr); put(madd(p, dr, R), q * .02, T[k] * SHR_FIN[n].l * MK, 1, k > 6 ? 1 : .5, 1, 1) }
      }
    }
  }
}

/* called for every pass (12-human drawChars): picture, shadow, heat, echo */
function drawShrike(P, K, e, main, d) {
  if (!shrikeReady()) { shrikeBuild(); return } const S = shrOf(P), r = e.rig; if (!S || !SHN.body) return; const [F, G_] = S;
  try {
    if (K.fvr !== S) { K.fvr = S; for (const X of S) { gl.useProgram(X.p); if (K.LU) setU(X, K.LU); if (K.heat) setU(X, K.heat); setU(X, {uVP: K.vp, uTime: performance.now() / 1000}) } }
    const M = main ? {uBlood: (e.gore || 0) * goreK('skin'), uSee: seeU(e), uRw: wxBody(e), uFine: Q === QUAL.low ? 0 : 1, uTint: [1, .84, 1.16][(e.skin || 0) % 3]} : null, me = main && e === CAMV.hide;
    gl.useProgram(F.p); gl.vertexAttrib4f(5, 0, 0, 0, 0); gl.vertexAttrib4f(9, 0, 0, 0, 0);
    setU(F, {uHairT: T(HAIRT, 11), uB: CHNB >= BN ? r.B : r.B.subarray(0, CHNB * 16), uCard: 0, uFm: 0, uTwist: 0}); if (M) setU(F, M);
    /* through its own eyes: the neck goes with the head, drawn in to where it leaves the chest (its bones have no size). In the air the trunk
       goes too: it hangs under those eyes, and what it falls on would be behind its own back. Its wings and its feet are there */
    const own = me || e.noHead, fly = own && e.wing && e.wing.k > .15, NB = [...(CHNB >= BN ? [SHRB.n2, SHRB.n3] : [3]), ...(fly ? [0, 1, 2, 3] : [])].filter((b, i, A) => A.indexOf(b) == i), keep = own && NB.map(b => r.B.slice(b * 16, b * 16 + 16));
    if (own) { const o = r.B.subarray(3 * 16, 3 * 16 + 16), J = CHNB >= BN ? SHR_N2 : SHRJ.nec, q = [0, 1, 2].map(i => o[i] * J[0] + o[4 + i] * J[1] + o[8 + i] * J[2] + o[12 + i]); if (fly && r.w.che) q.splice(0, 3, ...madd(r.w.che, dirOf(e.yaw), -.3)); for (const b of NB) { r.B.fill(0, b * 16, b * 16 + 12); r.B.set(q, b * 16 + 12); r.B[b * 16 + 15] = 1 } setU(F, {uB: CHNB >= BN ? r.B : r.B.subarray(0, CHNB * 16)}); NB.forEach((b, i) => r.B.set(keep[i], b * 16)) }
    const part = m => { gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, m.t || gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += m.n / 3 }, head = !e.noHead && !me, fine = main && d < 14 && SHN.bodyF;
    part(fine ? SHN.bodyF : SHN.body); if (head) part(fine ? SHN.headF : SHN.head);
    if (d < (main ? 60 : 14)) { part(fine && SHN.claws || SHN.clawsC); if (head) { part(fine && SHN.mouth || SHN.mouthC); if (SHN.teeth && main && d < 25) part(SHN.teeth) } } else if (head && main) part(SHN.mouthC);
    const hr = SHN.hair, a2c = main && Q.ms;
    if (hr && P !== PR.chH && d < (main ? 60 : 14) && !me) { const n = floor(hr.n / 3 * (main ? lerp(1, .3, smooth(7, 40, d)) * (Q === QUAL.low ? .7 : 1) : .5)) * 3; setU(F, {uCard: 1, uSway: hairSway(e)}); if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(hr.va); gl.drawElements(gl.TRIANGLES, n, hr.t, 0); if (a2c) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); ST.dc++; ST.tri += n / 3 }
    /* the wings: seen from both sides */
    if (r.wn && !e.noWing) {
      gl.useProgram(G_.p); if (M) setU(G_, M); const m = shrWingMesh(r, d), cu = gl.isEnabled(gl.CULL_FACE); if (cu) gl.disable(gl.CULL_FACE); if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += m.n / 3; if (a2c) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); if (cu) gl.enable(gl.CULL_FACE);
    }
  } finally { gl.useProgram(P.p) }
}
