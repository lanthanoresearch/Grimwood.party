/* ===== The names people wear (docs/work/names.md section 1) =====
   Everyone wears their name twice: a sewn tag on the chest, on whatever is outermost there, and a small steel tag on a
   ball chain round the neck. Both are part of the person: lit by the scene, dirtied and bloodied with them, there when
   they lie dead. All names of a game are drawn once into one small texture; the chest tag is drawn by the character
   shader itself (it is cloth on that cloth: it bends with it and cannot float or poke through), the necklaces of
   everyone go into one buffer (15s-worn-fit laces): no draw call per person. The monsters wear none. */
const TAGN = {
  tx: null, slots: [], map: new Map(), dirty: 0, cols: 4, rows: 8, sw: 256, sh: 72, unit: 11,   // (texture unit)
  w: .0250, h: .0152,                  // half the steel tag, metres
  pw: .060, ph: .0215,                 // half the chest tag
  /* reads the name in a slot at q (-1..1 over the text's own box): tx here, txr and txu a hair to the right and up.
     lod: from how much of the box one pixel covers */
  glsl: (q, slot, px) => `
   vec2 tq_=${q};float lo_=log2(max(1.,(${px})*${(256 / 2).toFixed(1)}))-.4;vec2 to_=vec2(mod(${slot},${'4.'}),floor(${slot}/4.));
   vec2 tu_=(to_+vec2(tq_.x*.5+.5,.5-tq_.y*.5))/vec2(4.,8.);float in_t=step(max(abs(tq_.x),abs(tq_.y)),1.);
   float tx=textureLod(uTagT,tu_,lo_).r*in_t,txr=textureLod(uTagT,tu_+vec2(.0013,0.),lo_).r*in_t,txu=textureLod(uTagT,tu_-vec2(0.,.0023),lo_).r*in_t;`,
};
const tagTex = () => {
  if (!TAGN.tx) {
    TAGN.tx = tex2(TAGN.cols * TAGN.sw, TAGN.rows * TAGN.sh, gl.R8, {mips: 6}); TAGN.map.clear(); TAGN.slots = Array.from({length: TAGN.cols * TAGN.rows}, () => ({k: null, u: -1}));
    gl.bindTexture(gl.TEXTURE_2D, TAGN.tx); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TAGN.cols * TAGN.sw, TAGN.rows * TAGN.sh, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(TAGN.cols * TAGN.sw * TAGN.rows * TAGN.sh)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D);
  }
  return T(TAGN.tx, TAGN.unit);
};
/* what the tag says: the name as this page may show it (71-filter), in capitals, long ones cut with a dot */
const tagWords = n => [...cleanName(n || '')].join('').toLocaleUpperCase();
function tagPaint(i, name) {
  const {sw: W, sh: H} = TAGN, c = TAGN.cv || (TAGN.cv = document.createElement('canvas')); c.width = W; c.height = H; const g = TAGN.g || (TAGN.g = c.getContext('2d', {willReadFrequently: true}));
  const font = s => g.font = `700 ${s}px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,"Noto Sans","Noto Sans CJK JP","Noto Sans Arabic","Noto Sans Hebrew","Noto Sans Devanagari",sans-serif`;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  /* it fills the tag: as tall as it can be, and no narrower than it must (letters may close up a little, then shrink) */
  let t = name, L = [...name], fs = 72, sx = 1; const wide = W - 10;
  for (;;) { fs = 72; font(fs); const m = g.measureText(t), h = (m.actualBoundingBoxAscent || fs * .72) + (m.actualBoundingBoxDescent || 0); fs *= min(1.12, (H - 10) / h); font(fs); let w = g.measureText(t).width; if (w > wide) { sx = max(.74, wide / w); fs *= min(1, wide / (w * sx)); font(fs) } else sx = 1; if (fs >= 36 || L.length < 4) break; L.pop(); t = L.join('').trimEnd() + '.' }
  const m = g.measureText(t), a = m.actualBoundingBoxAscent || fs * .72, d = m.actualBoundingBoxDescent || 0;
  g.save(); g.translate(W / 2, H / 2 + (a - d) / 2); g.scale(sx, 1); g.fillText(t, 0, 0); g.restore();
  const px = g.getImageData(0, 0, W, H).data, r = new Uint8Array(W * H); for (let k = 0; k < r.length; k++) r[k] = px[k * 4];
  gl.activeTexture(gl.TEXTURE0 + TAGN.unit); gl.bindTexture(gl.TEXTURE_2D, TAGN.tx); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, (i % TAGN.cols) * W, floor(i / TAGN.cols) * H, W, H, gl.RED, gl.UNSIGNED_BYTE, r); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); TAGN.dirty = 1;
}
/* the slot a person's name is in, -1: they have none. Written when first asked for (as they join) and kept; when all are
   taken, the one not asked for the longest goes */
function tagSlot(e) {
  if (e.mon || !e.name) return -1;
  const fam = typeof familyOn == 'function' && familyOn() ? 1 : 0; let k = e._tgk; if (e._tgn !== e.name || e._tgf !== fam) { e._tgn = e.name; e._tgf = fam; k = e._tgk = tagWords(e.name) } if (!k) return -1;
  tagTex(); let i = TAGN.map.get(k);
  if (i == null) { i = 0; for (let j = 1; j < TAGN.slots.length; j++) if (TAGN.slots[j].u < TAGN.slots[i].u) i = j; const S = TAGN.slots[i]; if (S.k != null) TAGN.map.delete(S.k); S.k = k; TAGN.map.set(k, i); tagPaint(i, k) }
  TAGN.slots[i].u = frameNo; return i;
}
/* once a pass, after the names of those drawn were asked for */
function tagReady(ents) { for (const e of ents) if (!e.mon) tagSlot(e); if (TAGN.dirty) { TAGN.dirty = 0; gl.activeTexture(gl.TEXTURE0 + TAGN.unit); gl.bindTexture(gl.TEXTURE_2D, TAGN.tx); gl.generateMipmap(gl.TEXTURE_2D) } }

/* which side is a person's own best hand: 1 the right one, -1 the left (docs/work/worn-gear.md section 3) */
const mainSide = e => e && e.ap && e.ap.lh ? -1 : 1;
/* ---------- the chest tag ----------
   Above the breast pocket on the left of the chest (on the right of a left-handed person: the side the sling leaves
   free; a scarf's end hangs over the left: then it is on the right, lower than the sling). Its place is kept in the character shader's own rest coordinates; the way its two edges run is measured on the
   wearer's own shape, so the tag is the same size on everyone. */
const TAG_AT = {x: .095, y: 1.357};
const chestTag = (A, sd) => wornFit(A, 'chest' + sd, S => {
  const at = (x, y) => wornRay(S, [x, y, .45], [0, 0, -1]), c = A.sc ? [-.128, sd > 0 ? 1.285 : TAG_AT.y] : [sd * TAG_AT.x, TAG_AT.y], m = at(...c); if (!m) return null;
  const e = .034, f = .012, a = at(c[0] - e, c[1]), b = at(c[0] + e, c[1]), u = at(c[0], c[1] + f), v = at(c[0], c[1] - f); if (!a || !b || !u || !v) return null;
  /* one metre of tag to the reader's right (the wearer's left) and up, as steps in rest coordinates */
  const X = mul(sub(b.r, a.r), 1 / dist(b.p, a.p)), Y = mul(sub(u.r, v.r), 1 / dist(u.p, v.p)), xx = dot(X, X), xy = dot(X, Y), yy = dot(Y, Y), D = xx * yy - xy * xy;
  /* the other way round: from a rest coordinate to metres on the tag */
  return {cloth: m.cloth, c: m.r, u: mul(sub(mul(X, yy), mul(Y, xy)), 1 / D), v: mul(sub(mul(Y, xx), mul(X, xy)), 1 / D)};
});
const TAG_OFF = {uTag: [-1, 0, 0, 0]};
/* the uniforms for the body (cloth 0) or the outfit (1) of e */
function tagUni(e, A, cloth) {
  const s = tagSlot(e); if (s < 0) return TAG_OFF; const q = chestTag(A, mainSide(e));
  return q && q.cloth == cloth ? {uTag: [s, 1, 0, 0], uTagC: q.c, uTagU: q.u, uTagV: q.v} : TAG_OFF;
}
/* in the character shader, on cloth, before blood and wet: a woven tape sewn on, its name embroidered, a bound edge */
const TAG_FS = () => `
 if(uTag.x>-.5&&!gore&&!skin&&p.z>0.&&!(uKind==1&&(M==22||M==23))){vec3 d_=p-uTagC;vec2 q=vec2(dot(d_,uTagU),dot(d_,uTagV));const vec2 hs=vec2(${TAGN.pw.toFixed(4)},${TAGN.ph.toFixed(4)});
  if(abs(q.x)<hs.x+.004&&abs(q.y)<hs.y+.004&&dot(d_,d_)<.011){vec2 b_=abs(q)-(hs-.003);float sd=length(max(b_,0.))+min(max(b_.x,b_.y),0.)-.003;
   A*=1.-.45*smoothstep(.0030,.0,sd)*step(0.,sd);
   if(sd<0.){${TAGN.glsl('q/(hs-vec2(.0045,.0040))', 'uTag.x', 'px/.0555')}
    float bd_=smoothstep(-.0030,-.0024,sd),tw_=sin((q.x+q.y)*3100.)*FD(4400.),st_=sin((q.y*1.1+q.x*.35)*5200.)*FD(5400.),pr_=sin((abs(b_.x)>abs(b_.y)?q.y:q.x)*2900.+sd*900.)*FD(2900.);
    vec3 tape=vec3(.017,.019,.016)*(1.+.22*tw_)*(.82+.3*fb(p*55.)),thr=vec3(.80,.76,.64)*(1.+.13*st_);
    A=mix(mix(tape,vec3(.105,.105,.082)*(1.+.3*pr_),bd_),thr,smoothstep(.25,.75,tx)*(1.-bd_));A*=.86+.2*fb(p*31.+7.);
    /* the relief: the tape stands a little off the cloth, thread stands off the tape */
    vec2 gr_=vec2(tx-txr,tx-txu)*1.5*FD(2000.);gr_+=normalize(q/hs+1e-4)*(smoothstep(-.0012,0.,sd)-.6*smoothstep(-.0034,-.0026,sd)*(1.-smoothstep(-.0026,-.0020,sd)))*.8;
    g=g*.35+mapG(q,-gr_,Ng)*1.2;R=.86;sp=.035;tr=.08;}}}`;

/* ---------- the necklace ----------
   A ball chain lies round the foot of the neck; from the collarbones it hangs free to the tag, a small weight that
   swings, knocks against the chest and lies on it, wherever down is. */
const NECK = {drop: .135, off: .0028};
const neckFit = A => wornFit(A, 'neck', (S, A) => {
  /* it rests where the neck widens into the shoulders (outside a collar): going down from the jaw, the first place that
     wide, all round, evened out */
  const cz = -.012, N = 27, rr = S.length > 1 && A.ol && A.ol != 2 ? .104 : .089, Y = [], ring = [], dirs = [], at = (d, y) => wornRay(S, [d[0] * .4, y, cz + d[2] * .4], [-d[0], 0, -d[2]], .39);
  for (let i = 0; i < N; i++) {
    const a = .44 + (TAU - .88) * i / (N - 1), d = [sin(a), 0, cos(a)], w = rr * (1 - .10 * abs(d[0])); let y = 1.44; dirs.push(d);
    for (let v = 1.575; v > 1.43; v -= .0065) { const h = at(d, v); if (h && hypot(h.p[0], h.p[2] - cz) >= w) { y = v; break } }
    Y.push(clamp(y, 1.445, A.ol ? 1.56 : 1.476 + .084 * smooth(.92, .25, d[2])));   // (low in front: over the collarbones, not up the throat)
  }
  for (let n = 0; n < 3; n++) for (let i = 1, p = Y[0]; i < N - 1; i++) { const q = Y[i]; Y[i] = (p + 2 * q + Y[i + 1]) / 4; p = q }
  for (let i = 0; i < N; i++) { const h = at(dirs[i], Y[i]); if (h) { h.back = [1, 3, 4, 5, 6].includes(A.ol | 0) && dirs[i][2] < .86 ? 1 : 0; ring.push(h) } }   // (back: under the collar or the hood)
  if (ring.length < 15) return null;
  /* the chest as heights: how far forward its surface is at each place, in rest coordinates (bone 2 carries it whole) */
  const X0 = -.13, Y0 = 1.10, D = .02, NX = 14, NY = 21, H = new Float32Array(NX * NY).fill(-9);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const h = wornRay(S, [X0 + i * D, Y0 + j * D, .45], [0, 0, -1], .55); if (h) H[j * NX + i] = h.p[2] }
  /* no steps in it (the edge of a vest or a collar): a tag lies across them */
  for (let n = 0; n < 2; n++) { const q = H.slice(); for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const o = j * NX + i; if (q[o] < -8) continue; let s = 0, w = 0; for (const [d, k] of [[0, 2], [1, 1], [-1, 1], [NX, 1], [-NX, 1]]) if (q[o + d] > -8) { s += q[o + d] * k; w += k } H[o] = max(q[o] - .002, s / w) } }
  return {ring, H, X0, Y0, D, NX, NY, sc: A.sc, off: (A.ol | 0) == 2 ? .013 : NECK.off};   // (over a ghillie suit's strips)
});
function chestZ(F, x, y) {
  const u = clamp((x - F.X0) / F.D, 0, F.NX - 1.001), v = clamp((y - F.Y0) / F.D, 0, F.NY - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * F.NX + i, H = F.H;
  return lerp(lerp(H[q], H[q + 1], a), lerp(H[q + F.NX], H[q + F.NX + 1], a), b);
}
/* out of the chest's own frame and into it (bone 2, uniformly scaled) */
const boneTo = (B, b, p) => { const o = b * 16; return [0, 1, 2].map(a => B[o + a] * p[0] + B[o + 4 + a] * p[1] + B[o + 8 + a] * p[2] + B[o + 12 + a]) };
const boneIn = (B, b, p) => { const o = b * 16, d = [p[0] - B[o + 12], p[1] - B[o + 13], p[2] - B[o + 14]], s = B[o] ** 2 + B[o + 1] ** 2 + B[o + 2] ** 2; return [0, 1, 2].map(k => (B[o + k * 4] * d[0] + B[o + k * 4 + 1] * d[1] + B[o + k * 4 + 2] * d[2]) / s) };
/* one step of the weight: it falls, is held by both ends of the chain, and is kept out of the chest and the ground */
function neckStep(K, F, B, k, a, b, br, dt, gy) {
  const L = NECK.drop * k, v = mul(sub(K.p, K.o), exp(-1.6 * dt)); K.o = K.p; let p = add(K.p, v); p[1] -= 9.8 * dt * dt;
  const la = K.la * k, lb = K.lb * k; let hit = 0;
  for (let n = 0; n < 3; n++) {
    for (const [q, l] of [[a, la], [b, lb]]) { const d = sub(p, q), D = len(d); if (D > l) p = madd(q, d, l / D) }
    const q = boneIn(B, 2, p), h = chestZ(F, q[0], q[1]) + F.off + .0016 + .95 * br; q[1] = min(q[1], 1.475); if (F.sc) q[0] = min(q[0], -.013);   // (upside down it stops at the chin; a scarf's hanging end keeps it to one side)
    if (q[2] < h && q[2] > h - .3) { q[2] = h; hit = 1 } p = boneTo(B, 2, q);
    if (p[1] < gy) { p[1] = gy; hit = 1 }
  }
  K.p = p; if (hit) K.o = mix3(K.o, K.p, min(1, 14 * dt)); K.hit = damp(K.hit || 0, hit, 12, dt); void L;
}
function neckDraw(e, cam, d) {
  const r = e.rig, B = r.B, A = e.ap; const own = e === CAMV.hide; if (e.headless && e.gib || d > 14) return;
  /* your own: seen when you look down at yourself, standing; never in front of your eyes else */
  if (own && !(e.fpv && (e.pitch || 0) < -.55 && e.state == 'ok' && !e.prone && !e.wsw)) return;
  const F = neckFit(A); if (!F) return;
  const k = r.k || 1, br = r.bre || 0, R_ = F.ring, P = R_.map(q => wornAt(B, q, F.off, br)), a = P[0], b = P[P.length - 1];
  let K = e._nk; const at0 = () => { const m = boneIn(B, 2, mix3(a, b, .5)); m[1] -= NECK.drop; m[2] = chestZ(F, m[0], m[1]) + .006; return boneTo(B, 2, m) };
  /* the two ends' lengths of chain: enough to reach the tag's place with a little to spare */
  if (!K || K.F !== F) { const p = at0(); K = e._nk = {F, p, o: [...p], t: T0, la: dist(a, p) / k + .003, lb: dist(b, p) / k + .003, n: null, see: 0, hit: 1} }
  if (dist(K.p, a) > .6 * k) { K.p = at0(); K.o = [...K.p]; K.n = null }
  if (T0 - K.t > .5) K.see = 0;   // (out of sight for a while: let go of)
  let dt = clamp(T0 - K.t, 0, .1); K.t = T0; const g0 = r.gnd ? r.gnd(K.p[0], K.p[2], K.p[1] + .5) + .006 : -1e9;
  /* the first moments of someone new: let it come to rest unseen */
  if (!K.n) for (let i = 0; i < 50; i++) neckStep(K, F, B, k, a, b, br, 1 / 40, g0);
  for (let n = ceil(dt / .017), i = 0; i < n; i++) neckStep(K, F, B, k, a, b, br, dt / n, g0);
  const q = boneIn(B, 2, K.p), zx = (chestZ(F, q[0] + .02, q[1]) - chestZ(F, q[0] - .02, q[1])) / .04, zy = (chestZ(F, q[0], q[1] + .018) - chestZ(F, q[0], q[1] - .018)) / .036;
  const rot = v => norm(sub(boneTo(B, 2, v), boneTo(B, 2, [0, 0, 0]))), nb = rot([-clamp(zx, -.5, .5), -clamp(zy, -.6, .45), 1]), top = mix3(a, b, .5);
  let up = norm(sub(top, K.p)); const n0 = K.n || nb, tn = nb; K.n = norm(mix3(n0, tn, dt > 0 && K.n ? 1 - exp(-(6 + 14 * K.hit) * dt) : K.n ? 0 : 1));
  let N = K.n, c = K.p, sc = k, slack = 0;
  /* the dead: looked at from close by, the tag comes up on its chain and turns to the one who looks */
  K.see = damp(K.see, tagAsk(e) ? 1 : 0, tagAsking === e ? 4 : G.me && G.me.use ? 16 : 9, dt); if (K.see < .002) K.see = 0;
  if (K.see > 0) { const s = smooth(0, 1, K.see), V = tagView(cam, K.p); c = mix3(c, V.p, s); N = norm(mix3(N, V.n, s)); up = norm(mix3(up, V.u, s)); sc = lerp(sc, TAGR.s, s); slack = s }
  N = norm(madd(N, up, -dot(N, up)));
  const rt = cross(up, N), w = TAGN.w * sc, h = TAGN.h * sc;
  /* stiff as it is, it lies on what stands out furthest under it (never with a corner in the cloth) */
  if (!slack) { let o = 0; for (const [x, y] of [[-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1], [0, .5]]) { const v = boneIn(B, 2, madd(madd(c, rt, x * w), up, y * h)), z = chestZ(F, v[0], v[1]) + .0016 + (F.off > .01 ? .010 : 0) + br - v[2]; if (z < .08) o = max(o, z) } c = add(c, mul(sub(boneTo(B, 2, [0, 0, 1]), boneTo(B, 2, [0, 0, 0])), o)) }
  const ring = madd(c, up, h - .0042 * sc), slot = tagSlot(e);
  /* the chain: round the neck, then down on both sides, lying on the chest where there is chest */
  if (d < 9) {
    const side = (q0, l) => { const o = [], D = dist(q0, ring), sag = slack > 0 ? 0 : sqrt(max(0, (l * k) ** 2 - D * D)) * .28; for (let i = 1; i < 9; i++) { const t = i / 9; let p = mix3(q0, ring, t); p[1] -= sag * sin(PI * t); if (!slack) { const v = boneIn(B, 2, p), z = chestZ(F, v[0], v[1]) + F.off + .95 * br; if (v[2] < z && v[2] > z - .2) { v[2] = lerp(v[2], z, t < .12 ? t / .12 : 1); p = boneTo(B, 2, v) } } else p[1] -= .22 * slack * D * t * (1 - t); o.push(p) } return o };
    const s1 = side(a, K.la), s2 = side(b, K.lb); const up_ = R_.findIndex(q => q.back), dn_ = R_.findLastIndex(q => q.back), s_ = s1.reverse();
    if (up_ < 0) laceChain([ring, ...s_, ...P, ...s2, ring], .00125 * k, cam); else { laceChain([ring, ...s_, ...P.slice(0, up_ + 1)], .00125 * k, cam); laceChain([...P.slice(dn_), ...s2, ring], .00125 * k, cam) }
  }
  /* the tag: two faces and the edge between them */
  if (!laceRoom(24, 36)) return;
  const th = .0009 * sc, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const s of [1, -1]) { const n = mul(N, s), v = C.map(([x, y]) => laceV(madd(madd(madd(c, rt, x * w), up, y * h), N, th * s), n, up, x * TAGN.w * s, y * TAGN.h, 1, slot, 1 + slack)); laceT(v[0], v[1], v[2]); laceT(v[0], v[2], v[3]) }
}
/* ---------- reading a dead person's tag ----------
   You learn who it was by looking at them from close by, standing still: the tag comes up and turns to you. */
let tagAsking = null;
function tagAsk(e) {
  const me = G.me; if (!me || me.mon || me === e || me.use || me.act || e.state != 'dead' || !alive(me) || G.phase != 'play') { if (tagAsking === e) tagAsking = null; return false }
  const c = e._nk.p, D = CAMV.D, d = hypot(c[0] - me.pos[0], c[2] - me.pos[2]), v = sub(c, CAMV.pos), a = D ? dot(v, D) / (len(v) || 1) : 0, on = tagAsking === e, hz = D ? ((c[0] - me.pos[0]) * D[0] + (c[2] - me.pos[2]) * D[2]) / max(.25, d * hypot(D[0], D[2])) : 0;   // (in third person the camera is behind you: they must be in front of you, too)
  const ok = d < (on ? 2.1 : 1.7) && abs(c[1] - me.pos[1]) < 1.7 && a > (on ? .80 : .88) && (hz > (on ? .35 : .5) || d < .3) && hypot(me.vel[0], me.vel[2]) < (on ? 2 : .8) && me.state == 'ok' && !monNear(me);
  if (ok && !on && tagAsking && tagAsking.state == 'dead' && tagAsking._nk && dist(tagAsking._nk.p, me.pos) < d) return false;   // the nearer one
  if (ok) tagAsking = e; else if (on) tagAsking = null; return ok;
}
/* where it is held to be read: lifted off the chest on its chain and a little toward you, a bit larger than life. It stays
   at the body, in the body's light; it is your view that goes in to it (tagEye) */
const TAGR = {s: 1.3, up: .30, to: .62, w: 86, wd: 150};   // (w, wd: how wide a name on a chest, on a steel tag is to be on the screen, of 720 lines)
function tagView(cam, p) {
  let up = add(p, [0, TAGR.up, 0]), v = sub(cam, up), d = len(v) || 1, q = madd(up, v, min(S.fp ? TAGR.to : 1.5, max(0, d - (S.fp ? .46 : .95))) / d), D = CAMV.D, U = CAMV.up || [0, 1, 0], X = CAMV.rt || norm(cross(D, U)), w = sub(q, cam), z = dot(w, D);
  /* to where you look, just under the middle of the picture, clear of the words below it; no further from the body than an arm reaches */
  if (z > .2) { const x = dot(w, X) / z, y = dot(w, U) / z, o = add(mul(X, (clamp(x, -.10, .10) - x) * z), mul(U, (clamp(y, -.075, .04) - y) * z)); q = madd(q, o, min(1, .8 / (len(o) || 1))) }
  const n = norm(sub(cam, q)), r = norm(cross(CAMV.up || [0, 1, 0], n));
  return {p: q, n: norm(add(n, mul(r, .12 * sin(T0 * .9)))), u: norm(cross(n, r))};
}
/* ---------- your eyes on a name ----------
   Look at the tag on someone's chest from nearby and stand still: after a moment your eyes narrow on it, as far as the
   name needs and no further, and open again as soon as you do anything else. The same for a dead person's tag. */
const TAGE = {k: 0, f: .6, t: 0, id: 0, los: 0, at: 0};
function tagEye(e, own, fov, cam, dt) {
  let q = null, w = TAGN.pw * 2, wait = .45, W = TAGR.w; const D = CAMV.D;
  if (own && D && e.state == 'ok' && !e.aim && !e.use && !e.act && !e.anim && hypot(e.vel[0], e.vel[2]) < .5 && G.phase == 'play' && !monNear(e)) {
    if (tagAsking && tagAsking._nk && tagAsking._nk.see > .3) { q = tagView(cam, tagAsking._nk.p).p; w = TAGN.w * 2 * TAGR.s; wait = 0; W = TAGR.wd }
    else {
      let b = TAGE.k > .1 ? .990 : .9955; const A = AIMD.a && AIMD.a.p, D2 = A ? norm(sub(A, cam)) : D;   // (the middle of the view, or the aim dot, 87)
      for (const o of G.ents) {
        if (o === e || o.mon || o.state != 'ok' || o.prone || !o.name || !o.rig || !o.rig.W || !o.rig.W.che || dist(o.pos, e.pos) > 3.6) continue;
        const p = boneTo(o.rig.B, 2, [mainSide(o) * TAG_AT.x, TAG_AT.y, .11]), v = sub(p, cam), d = len(v), a = max(dot(v, D), dot(v, D2)) / d; if (a < b) continue;
        const f = norm(sub(boneTo(o.rig.B, 2, [0, 0, 1]), boneTo(o.rig.B, 2, [0, 0, 0]))); if (-dot(f, v) / d < .45) continue;
        b = a; q = p; if (TAGE.id != o.id) { TAGE.id = o.id; TAGE.t = 0 } TAGE.o = o;
      }
      if (q && T0 > TAGE.at) { TAGE.at = T0 + .25; TAGE.los = los(cam, q) } if (!TAGE.los) q = null;
    }
  }
  TAGE.t = q ? TAGE.t + dt : 0; const on = q && TAGE.t >= wait; if (on) TAGE.f = clamp(w * 720 / (2 * W * dist(q, cam)), .22, 1);
  TAGE.k = damp(TAGE.k, on ? 1 : 0, on ? 4 : 9, dt); if (TAGE.k < .002) TAGE.k = 0; CAMV.lean = damp(CAMV.lean || 0, q && !wait ? 1 : 0, 5, dt);
  return lerp(fov, min(fov, TAGE.f), smooth(0, 1, TAGE.k));
}
