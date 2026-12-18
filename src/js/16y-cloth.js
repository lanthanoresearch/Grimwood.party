/* ===== The thermal poncho as real cloth on a fallen body =====
   Standing, the poncho is skinned like every worn thing (16w-wear.js buildPoncho). Once the body goes
   limp (the ragdoll, 41-ragdoll.js) a skinned garment can only follow bones, and a poncho does not: it
   falls, drapes over whatever lies under it and spreads on the ground. So from the moment of the fall a
   coarse grid of the poncho's outer layer (columns round the body x rows from the collar to the hem) is
   simulated here: verlet particles held by stretch, shear and bend links, the collar pinned to the neck,
   pushed out of capsules round the ragdoll's trunk and limbs and kept above the ground. The grid goes to
   the shader as a small float texture (positions, then normals) and every vertex of the real mesh is
   placed by bilinear interpolation in it, plus its own fold detail along the normal (cU, charVS). When
   the body stands up again the cloth blends back into the skinned poncho.
   Cost: one grid of PCL_NU x PCL_NV particles per fallen poncho wearer, only while drawn. */

const PCL_NU = 48, PCL_NV = 13, PCL_SU = 2, PCL_SV = 3;   // grid size, and the fine mesh's steps per grid cell
let PCL_T0 = null;                                         // a 1x1 stand-in texture for unit 13 when no cloth is drawn
function clothTex0() {
  if (!PCL_T0) { gl.activeTexture(gl.TEXTURE13); PCL_T0 = tex2(1, 1, gl.RGBA32F, {near: 1}); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)) }
  return PCL_T0;
}

/* Called from buildPoncho with the outer layer's rest positions (NU x NV grid, column-major: i * NV + j)
   and skin weights: picks the simulated particles and their rest links. */
function ponchoClothSpec(rest, skins, NU, NV) {
  const n = PCL_NU * PCL_NV, P = new Float32Array(n * 3), S = [];
  for (let r = 0; r < PCL_NV; r++) for (let c = 0; c < PCL_NU; c++) {
    const v = (c * PCL_SU) * NV + r * PCL_SV, k = r * PCL_NU + c;
    P.set(rest.subarray(v * 3, v * 3 + 3), k * 3); S.push(skins[v]);
  }
  /* links: [a, b, rest length, stretch stiffness, squash stiffness] */
  const L = [], id = (r, c) => r * PCL_NU + ((c % PCL_NU) + PCL_NU) % PCL_NU;
  const link = (a, b, ks, kc) => L.push([a, b, hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]), ks, kc]);
  for (let r = 0; r < PCL_NV; r++) for (let c = 0; c < PCL_NU; c++) {
    const a = id(r, c);
    /* cloth hardly stretches or squashes along itself: to get shorter it has to fold, out of its plane */
    link(a, id(r, c + 1), 1, .8);                          // round the body
    if (r + 1 < PCL_NV) {
      link(a, id(r + 1, c), 1, .8);                        // down the cloth
      link(a, id(r + 1, c + 1), .6, .25); link(id(r, c + 1), id(r + 1, c), .6, .25);   // shear
    }
    if (r + 2 < PCL_NV) link(a, id(r + 2, c), .2, .06);    // bend: soft, so it folds rather than creases
    link(a, id(r, c + 2), .2, .06);
  }
  return {P, S, L, n};
}

/* a point of the rest pose skinned on the CPU as the shader does (dual quaternions in _dq; dqOf must have run for
   this rig). limp: worn things on a limp body follow the torso (as uRag in charVS) */
function clothSkin(p, s, k, limp, out, o) {
  const Q = _dq, rm = b => !limp ? b : (b >= 5 && b <= 10 || b >= 18) ? 2 : (b >= 11 && b <= 16) ? 0 : b;
  const b0 = rm(s[4]) * 8; let x = 0, y = 0, z = 0, w = 0, dx = 0, dy = 0, dz = 0, dw = 0;
  for (let j = 0; j < 4; j++) {
    let ww = s[j] / 255; if (!ww) continue;
    const q = rm(s[4 + j]) * 8;
    if (Q[q] * Q[b0] + Q[q + 1] * Q[b0 + 1] + Q[q + 2] * Q[b0 + 2] + Q[q + 3] * Q[b0 + 3] < 0) ww = -ww;
    x += Q[q] * ww; y += Q[q + 1] * ww; z += Q[q + 2] * ww; w += Q[q + 3] * ww;
    dx += Q[q + 4] * ww; dy += Q[q + 5] * ww; dz += Q[q + 6] * ww; dw += Q[q + 7] * ww;
  }
  const l = hypot(x, y, z, w) || 1; x /= l; y /= l; z /= l; w /= l; dx /= l; dy /= l; dz /= l; dw /= l;
  const vx = p[0], vy = p[1], vz = p[2];
  /* v + 2 q.xyz x (q.xyz x v + w v) */
  const cx = y * vz - z * vy + w * vx, cy = z * vx - x * vz + w * vy, cz = x * vy - y * vx + w * vz;
  const rx = vx + 2 * (y * cz - z * cy), ry = vy + 2 * (z * cx - x * cz), rz = vz + 2 * (x * cy - y * cx);
  const tx = 2 * (w * dx - dw * x + y * dz - z * dy), ty = 2 * (w * dy - dw * y + z * dx - x * dz), tz = 2 * (w * dz - dw * z + x * dy - y * dx);
  out[o] = k * (rx + tx); out[o + 1] = k * (ry + ty); out[o + 2] = k * (rz + tz);
}

/* the body under the cloth as capsules in world space [ax, ay, az, bx, by, bz, r] from the ragdoll's joints */
function clothBody(e, A) {
  const r = e.rig.rag, k = e.rig.k || 1, W = q => mul(r ? r.p[q] : e.rig.P[q], k);
  const bw = clamp(A.bw || 0, -1, 1), mu = clamp(A.mu || 0, -1, 1), fem = isFem(A) ? 1 : 0, g = (1 + .14 * bw + .05 * mu) * k;
  /* [.., friction]: the trunk holds the cloth; arms and legs slide out from under it instead of dragging it along */
  const C = [], cap = (a, b, rad, fr = .06) => C.push([a[0], a[1], a[2], b[0], b[1], b[2], rad * g, fr]);
  /* (the trunk is its own outline: clothTrunk) */
  const h = mix3(W('hea'), (r ? r.p.top : e.rig.P.top) ? W('top') : W('hea'), .45); C.push([h[0], h[1], h[2], h[0], h[1], h[2], .1 * k, .5]);
  for (const S of ['L', 'R']) {
    cap(W('sh' + S), W('el' + S), .055 - .006 * fem); cap(W('el' + S), W('wr' + S), .043 - .005 * fem); cap(W('wr' + S), W('ha' + S), .038);
    cap(mix3(W('hi' + S), W('kn' + S), .15), W('kn' + S), .078 + .008 * fem); cap(W('kn' + S), W('an' + S), .055); cap(W('an' + S), W('ba' + S), .045);
  }
  return C;
}

/* The trunk as its real outline: each of the pelvis, spine and chest bones carries its band of the rest-pose outline
   (a radius per angle and height round the poncho's axis). A particle is taken back into each bone's rest space, and
   if it falls in that bone's band and inside the outline it is pushed out level from the axis there. */
const _tq = new Float32Array(3 * 7);
function trunkBones(k) {
  for (let b = 0; b < 3; b++) {
    const o = b * 8, x = _dq[o], y = _dq[o + 1], z = _dq[o + 2], w = _dq[o + 3], dx = _dq[o + 4], dy = _dq[o + 5], dz = _dq[o + 6], dw = _dq[o + 7];
    _tq.set([x, y, z, w, 2 * (w * dx - dw * x + y * dz - z * dy), 2 * (w * dy - dw * y + z * dx - x * dz), 2 * (w * dz - dw * z + x * dy - y * dx)], b * 7);
  }
}
const _rp = [0, 0, 0];
/* rotate v by quaternion (x, y, z, w) (sign s = -1: by its inverse) into out */
function qRot(x, y, z, w, s, vx, vy, vz, out) {
  x *= s; y *= s; z *= s;
  const cx = y * vz - z * vy + w * vx, cy = z * vx - x * vz + w * vy, cz = x * vy - y * vx + w * vz;
  out[0] = vx + 2 * (y * cz - z * cy); out[1] = vy + 2 * (z * cx - x * cz); out[2] = vz + 2 * (x * cy - y * cx);
}
/* pushes P[o..o+2] out of the trunk; returns true when it moved */
function clothTrunk(T, P, o, k, pad) {
  for (let b = 0; b < 3; b++) {
    const q = b * 7, X = P[o] / k - _tq[q + 4], Y = P[o + 1] / k - _tq[q + 5], Z = P[o + 2] / k - _tq[q + 6];
    qRot(_tq[q], _tq[q + 1], _tq[q + 2], _tq[q + 3], -1, X, Y, Z, _rp);
    const y = _rp[1];
    if (y < T.y0 || y > T.y1 || (b == 0 ? y > T.b1 + .02 : b == 1 ? y < T.b1 - .02 || y > T.b2 + .02 : y < T.b2 - .02)) continue;
    const dx = _rp[0] - T.c[0], dz = _rp[2] - T.c[1], rr = hypot(dx, dz), R = T.r(atan2(dx, dz), y) + pad;
    if (rr >= R || rr < 1e-5) continue;
    const m = R / rr; _rp[0] = T.c[0] + dx * m; _rp[2] = T.c[1] + dz * m;
    qRot(_tq[q], _tq[q + 1], _tq[q + 2], _tq[q + 3], 1, _rp[0], _rp[1], _rp[2], _rp);
    P[o] = k * (_rp[0] + _tq[q + 4]); P[o + 1] = k * (_rp[1] + _tq[q + 5]); P[o + 2] = k * (_rp[2] + _tq[q + 6]);
    return true;
  }
  return false;
}

/* Steps a fallen person's poncho cloth (once a frame, from drawWear) and returns the uniforms that place the
   poncho by it, or null while it is skinned as usual. w: the poncho item (w.cloth from ponchoClothSpec). */
function ponchoCloth(e, A, w) {
  const rig = e.rig, sp = w && w.cloth; if (!rig || !sp) return null;
  let s = rig._cloth;
  const limp = !!rig.rag;
  if (!limp) {
    /* standing again: the cloth fades back into the skinned poncho over a moment, still falling as it goes */
    if (!s || s.w !== w) return null;
    if (s.f != frameNo) { s.f = frameNo; s.mix = max(0, s.mix - clamp(T0 - s.t, 0, .1) / .45); if (s.mix <= 0) { clothFree(rig); return null } clothStep(e, A, s, 0) }
    return clothU(s);
  }
  if (!s || s.w !== w) {
    clothFree(rig);
    const n = sp.n, k = rig.k || 1;
    s = rig._cloth = {w, p: new Float32Array(n * 3), o: new Float32Array(n * 3), tg: new Float32Array(n * 3), tg0: null, t: T0, f: -1, mix: 1, quiet: 0,
      buf: new Float32Array(PCL_NU * PCL_NV * 2 * 4), tex: (gl.activeTexture(gl.TEXTURE13), tex2(PCL_NU, PCL_NV * 2, gl.RGBA32F, {near: 1})), L: sp.L.map(l => [l[0], l[1], l[2] * k, l[3], l[4]])};
    /* it starts where the skinned poncho was drawn, moving as the body moves */
    for (let i = 0; i < n; i++) clothSkin(sp.P.subarray(i * 3), sp.S[i], k, false, s.p, i * 3);
    const r = rig.rag, v = r && r.o.che ? sub(r.p.che, r.o.che).map(x => x * 90 * k) : [0, 0, 0];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) s.o[i * 3 + c] = s.p[i * 3 + c] - v[c] / 60;
  }
  if (s.f != frameNo) { s.f = frameNo; s.mix = 1; clothStep(e, A, s, 1) }
  return clothU(s);
}
function clothFree(rig) { const s = rig._cloth; if (s && s.tex) gl.deleteTexture(s.tex); rig._cloth = null }
const clothU = s => ({uCloth: s.mix, uClothT: T(s.tex, 13), uClothG: [PCL_NU, PCL_NV, 0, 0]});

function clothStep(e, A, s, limp) {
  const sp = s.w.cloth, n = sp.n, k = e.rig.k || 1, P = s.p, O = s.o, TG = s.tg;
  const dt = clamp(T0 - s.t, 0, 1 / 20); s.t = T0;
  if (!(dt > 0)) return;
  /* where the skinned poncho would be now: the collar is pinned there; standing up, everything is drawn there */
  const tg0 = s.tg0 || (s.tg0 = new Float32Array(TG.length));
  tg0.set(TG);
  for (let i = 0; i < n; i++) clothSkin(sp.P.subarray(i * 3), sp.S[i], k, limp, TG, i * 3);
  if (s.f0 == null) { s.f0 = 1; tg0.set(TG) }
  /* a sleeping cloth on a body lying still costs nothing */
  if (limp && e.rig.rag.still > 1.2 && s.quiet > 40) return;
  const C = clothBody(e, A), pad = .013 * k, TR = sp.trunk; if (TR) trunkBones(k);
  /* the ground under the body: a few samples round the pelvis, bilinear */
  const pc = mul(e.rig.rag ? e.rig.rag.p.pel : e.rig.P.pel, k), GS = .6, gy = [];
  for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const x = pc[0] + (a - 1.5) * GS, z = pc[2] + (b - 1.5) * GS; gy.push(typeof surf == 'function' ? surf(x, z, pc[1] + .5) : -1e9) }
  const ground = (x, z) => {
    const u = clamp((x - pc[0]) / GS + 1.5, 0, 2.999), v = clamp((z - pc[2]) / GS + 1.5, 0, 2.999), i = floor(u), j = floor(v), fu = u - i, fv = v - j;
    return lerp(lerp(gy[j * 4 + i], gy[j * 4 + i + 1], fu), lerp(gy[j * 4 + 4 + i], gy[j * 4 + 5 + i], fu), fv);
  };
  const steps = 2, h = dt / steps, g = 9.8 * h * h, damp_ = .975;   // (air drag: a light cloth does not fly about)
  let moved = 0;
  for (let st = 0; st < steps; st++) {
    const f = (st + 1) / steps;
    /* integrate (the collar rows are placed, not integrated) */
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      if (limp && i < PCL_NU) { for (let c = 0; c < 3; c++) { O[o + c] = P[o + c]; P[o + c] = lerp(tg0[o + c], TG[o + c], f) } continue }
      for (let c = 0; c < 3; c++) { const v = (P[o + c] - O[o + c]) * damp_; O[o + c] = P[o + c]; P[o + c] += v }
      P[o + 1] -= g;
    }
    for (let it = 0; it < 6; it++) {
      for (const [a, b, L0, ks, kc] of s.L) {
        const ao = a * 3, bo = b * 3, x = P[bo] - P[ao], y = P[bo + 1] - P[ao + 1], z = P[bo + 2] - P[ao + 2], d = sqrt(x * x + y * y + z * z) || 1e-6;
        const kk = d > L0 ? ks : kc, wa = limp && a < PCL_NU ? 0 : 1, wb = limp && b < PCL_NU ? 0 : 1; if (!(wa + wb)) continue;
        const m = (d - L0) / d * kk / (wa + wb);
        P[ao] += x * m * wa; P[ao + 1] += y * m * wa; P[ao + 2] += z * m * wa; P[bo] -= x * m * wb; P[bo + 1] -= y * m * wb; P[bo + 2] -= z * m * wb;
      }
      /* the yoke rests on the shoulders: the second row is held near where the skinned cloth sits */
      if (limp) for (let i = PCL_NU; i < PCL_NU * 2; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] += (lerp(tg0[i * 3 + c], TG[i * 3 + c], f) - P[i * 3 + c]) * .15;
      /* a poncho hangs from the shoulders and cannot ride up the body: no point of it gets nearer the collar (along
         its own column) than where the fitted poncho has it, less a little slack. It still folds, swings and drapes
         sideways and down; it only cannot bunch up round the head when the body lies head-down */
      if (limp) for (let i = PCL_NU * 2; i < n; i++) {
        const o = i * 3, q = o - PCL_NU * 3, dx = TG[o] - TG[q], dy = TG[o + 1] - TG[q + 1], dz = TG[o + 2] - TG[q + 2], dl = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const sl = (.03 + .05 * floor(i / PCL_NU) / PCL_NV) * k, a_ = ((P[o] - TG[o]) * dx + (P[o + 1] - TG[o + 1]) * dy + (P[o + 2] - TG[o + 2]) * dz) / dl + sl;
        if (a_ < 0) { const m = -a_ / dl; P[o] += dx * m; P[o + 1] += dy * m; P[o + 2] += dz * m }
      }
      /* standing up: drawn toward the skinned poncho */
      if (!limp) for (let i = 0; i < n * 3; i++) P[i] += (TG[i] - P[i]) * .25;
      /* out of the body, above the ground */
      for (let i = limp ? PCL_NU : 0; i < n; i++) {
        const o = i * 3; let px = P[o], py = P[o + 1], pz = P[o + 2];
        /* the ground first, then the body: cloth caught under a body lying on it is pressed down a little into the
           ground (hidden under the body) rather than up through the body */
        const gy_ = ground(px, pz) + .01 * k;
        if (py < gy_) { py = gy_; O[o] += (px - O[o]) * .4; O[o + 2] += (pz - O[o + 2]) * .4; O[o + 1] = py }
        /* (the trunk holds the cloth: nylon on cotton grips, it does not slide off a sloping back) */
        P[o] = px; P[o + 1] = py; P[o + 2] = pz;
        if (TR && clothTrunk(TR, P, o, k, pad)) { px = P[o]; py = P[o + 1]; pz = P[o + 2]; O[o] += (px - O[o]) * .8; O[o + 1] += (py - O[o + 1]) * .8; O[o + 2] += (pz - O[o + 2]) * .8 }
        for (const q of C) {
          const ax = q[3] - q[0], ay = q[4] - q[1], az = q[5] - q[2], ll = ax * ax + ay * ay + az * az;
          const t = ll > 1e-9 ? clamp(((px - q[0]) * ax + (py - q[1]) * ay + (pz - q[2]) * az) / ll, 0, 1) : 0;
          const dx = px - q[0] - ax * t, dy = py - q[1] - ay * t, dz = pz - q[2] - az * t, d2 = dx * dx + dy * dy + dz * dz, R = q[6] + pad;
          if (d2 < R * R) {
            const d = sqrt(d2) || 1e-6, m = (R - d) / d; px += dx * m; py += dy * m; pz += dz * m;
            /* friction: cloth on a body does not slide off like ice */
            const fr = q[7]; O[o] += (px - O[o]) * fr; O[o + 1] += (py - O[o + 1]) * fr; O[o + 2] += (pz - O[o + 2]) * fr;
          }
        }
        if (py < gy_ - .04 * k) py = gy_ - .04 * k;
        P[o] = px; P[o + 1] = py; P[o + 2] = pz;
      }
    }
  }
  for (let i = 0; i < n * 3; i++) moved = max(moved, abs(P[i] - O[i]));
  s.quiet = moved < .0008 ? s.quiet + 1 : 0;
  clothTex(s);
}

/* positions and normals into the texture (rows 0..NV-1 positions, NV..2NV-1 normals) */
function clothTex(s) {
  const P = s.p, b = s.buf, at = (r, c) => (r * PCL_NU + ((c % PCL_NU) + PCL_NU) % PCL_NU) * 3;
  for (let r = 0; r < PCL_NV; r++) for (let c = 0; c < PCL_NU; c++) {
    const i = at(r, c), o = (r * PCL_NU + c) * 4;
    b[o] = P[i]; b[o + 1] = P[i + 1]; b[o + 2] = P[i + 2]; b[o + 3] = 1;
    const u0 = at(r, c - 1), u1 = at(r, c + 1), v0 = at(max(0, r - 1), c), v1 = at(min(PCL_NV - 1, r + 1), c);
    const ux = P[u1] - P[u0], uy = P[u1 + 1] - P[u0 + 1], uz = P[u1 + 2] - P[u0 + 2], vx = P[v1] - P[v0], vy = P[v1 + 1] - P[v0 + 1], vz = P[v1 + 2] - P[v0 + 2];
    /* outward: (down the cloth) x (round the body) */
    let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const l = hypot(nx, ny, nz) || 1;
    const q = ((PCL_NV + r) * PCL_NU + c) * 4; b[q] = nx / l; b[q + 1] = ny / l; b[q + 2] = nz / l; b[q + 3] = 0;
  }
  gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PCL_NU, PCL_NV * 2, gl.RGBA, gl.FLOAT, b);
}

/* the same placement on the CPU (tests): world position of poncho vertex v with cloth coordinates u = cU */
function clothVert(s, u, k, out) {
  const b = s.buf, X = (u[1] + PI) / TAU * PCL_NU, V = clamp(u[0], 0, 1) * (PCL_NV - 1);
  const i0 = floor(X), j0 = min(floor(V), PCL_NV - 2), fu = X - i0, fv = V - j0, i1 = i0 + 1;
  const g = (r, c) => ((r * PCL_NU) + ((c % PCL_NU) + PCL_NU) % PCL_NU) * 4;
  const off = u[3] * k + (u[2] < 0 ? -.005 * k : 0);
  const bl = (r0, o) => lerp(lerp(b[g(r0 + j0, i0) + o], b[g(r0 + j0, i1) + o], fu), lerp(b[g(r0 + j0 + 1, i0) + o], b[g(r0 + j0 + 1, i1) + o], fu), fv);
  const nn = norm([bl(PCL_NV, 0), bl(PCL_NV, 1), bl(PCL_NV, 2)]);
  for (let c = 0; c < 3; c++) out[c] = bl(0, c) + nn[c] * off;
}
