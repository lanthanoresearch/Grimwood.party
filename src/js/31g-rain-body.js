/* ===== Rain that hits people (owner message 156: "make sure the rain ... still hits you") =====
   Small splashes on the head, the shoulders, the arms and the hands of whoever stands in it near the camera, water that runs
   off a hat's brim, a torch that hisses, the patter on what you have on your head when you look out from under it. They are a
   few more of the spots the splashes on the ground stand on (31c wxSpots), put on the bodies anew each frame, so they move
   along; a spot's fourth number says what it is: up to 1 the ground, 1 to 2 a body, 2 to 3 a drop falling from a brim.
   And water in the eyes, small and rare: only looking steeply up into heavy rain, in first person, with nothing over the face. */
const RAINB = {eye: 0, wet: 0, blur: 0, lid: 0, next: 0, t: 0, hd: 0, U: [0, 0], L: []};
const RB_BRIM = [0, 0, 1, 0, 2, 0, 1, 2, 3];   // how a hat (39b order) sheds water: 1 a peak in front, 2 a brim all round, 3 a peak behind
const RB_PARTS = [['hea', null, .2], ['hea', null, .2], ['shL', null, .06], ['shR', null, .06], ['shL', 'elL', .045], ['shR', 'elR', .045], ['elL', 'wrL', .04], ['elR', 'wrR', .04], ['wrL', 'haL', .04], ['wrR', 'haR', .04]];
/* the last M spots of S (N in all) onto the bodies near the camera; t: the shader's clock */
function rainSpots(S, N, M, cam, t) {
  const L = RAINB.L; L.length = 0;
  for (const e of G.ents) if (!e.out && e.rig && e.rig.w && e.rig.w.hea && dist2(e.pos, cam) < 9 && !wxUnder(e.pos)) L.push(e);
  for (let k = 0; k < M; k++) {
    const o = (N - M + k) * 4, e = L.length ? L[k % L.length] : null; S[o + 3] = 0; if (!e) continue;
    const f = .05 + .9 * wxHash(k, 77), n = floor(t * (1.5 + f) + f * 37), h = q => wxHash(k * 13 + q, n), W = e.rig.w, z = e.mon ? MK : sizeOf(e);
    const own = e === CAMV.hide, brim = e.mon || !e.ap || own ? 0 : RB_BRIM[e.ap.hat | 0] || 0;
    if (brim && k % 4 == 3) {/* a drop gathers at the edge of the brim and falls */
      const w = W.fw || dirOf(e.yaw), a = brim == 2 ? h(1) * TAU : (h(1) - .5) * 1.5 + (brim == 3 ? PI : 0), r = brim == 2 ? .175 : .165, c = cos(a), s = sin(a);
      S[o] = W.hea[0] + (w[0] * c + w[2] * s) * r * z; S[o + 1] = W.hea[1] + .11 * z; S[o + 2] = W.hea[2] + (w[2] * c - w[0] * s) * r * z; S[o + 3] = 2 + f; continue;
    }
    const P = RB_PARTS[own ? 6 + floor(h(2) * 4) : floor(h(2) * 10)], A = W[P[0]], B = P[1] && W[P[1]]; if (!A) continue;
    const u = B ? h(3) : 0, j = (P[0] == 'hea' ? .075 : .03) * z;
    S[o] = (B ? lerp(A[0], B[0], u) : A[0]) + (h(4) - .5) * 2 * j; S[o + 1] = (B ? lerp(A[1], B[1], u) : A[1]) + P[2] * z; S[o + 2] = (B ? lerp(A[2], B[2], u) : A[2]) + (h(5) - .5) * 2 * j; S[o + 3] = 1 + f;
  }
}
/* what is over the face or stands out over it: a hood, a brim or a peak in front, a mask that covers the eyes, goggles, a helmet */
const faceOpen = e => { const a = e.ap || {}; return !(e.nvg || e.helm || [2, 3, 4, 6, 7].includes(a.hat | 0) || a.f && a.f != 1 && a.f != 4 || a.ol == 2 && !a.hat) };
/* once a frame, with the weather (31c wxDrawTick) */
function rainFeel(cam, dt) {
  const B = RAINB, W = wxAt(), me = G.me, r = W.r, t = T0;
  /* the patter on a hood or a hat, heard from under it (60-audio) */
  const from = me && alive(me) && !me.mon && S.fp ? me : null, on = from && r > .05 && !wxUnder(from.pos) && ((from.ap && from.ap.hat) || from.helm || from.ap && from.ap.ol);
  B.hd = damp(B.hd, on ? .16 * pow(r, .65) : 0, 3, dt);
  /* drops that find a flame */
  if (r > .35 && G.phase == 'play' && random() < dt * 2.2 * r) for (const e of G.ents) { const l = e.mon ? e.tool : e.lt; if (l && l.k == 'torch' && l.lit && e.lp && dist(e.lp, cam) < 12 && !wxUnder(e.pos)) { sfx('snuff', e.lp, .05 + .09 * random()); break } }
  /* water in the eyes: it takes a few seconds of looking up, comes over the sight softly, and a blink or two clears it. Not
     with Less motion on, and never while anything is going on */
  const calm = me && alive(me) && !me.mon && me.state == 'ok' && !me.aim && !me.anim && !(G.t - (me.hurtT ?? -99) < 8) && !monsters().some(m => alive(m) && dist2(m.pos, me.pos) < 32);
  const up = calm && S.fp && !S.calm && r > .6 && (me.pitch || 0) > .55 && t > B.next && !wxUnder(me.pos) && WXD.open > .45 && faceOpen(me);
  if (B.wet > 0) {
    B.wet += dt; if (!calm) B.wet = max(B.wet, 2.6);
    B.blur = B.wet < 2.6 ? .8 * smooth(0, .9, B.wet) : B.blur * exp(-14 * dt);
    const q = B.wet - 2.45; B.lid = calm ? max(0, 1 - abs(q - .09) / .09, .85 * (1 - abs(q - .42) / .08)) : 0;
    if (B.wet > 3.3) { B.wet = B.blur = B.lid = 0; B.t = 0; B.next = t + 40 + 40 * random() }
  } else { B.blur = B.lid = 0; B.t = up ? B.t + dt * r : max(0, B.t - dt * 2); if (B.t > 2.6) B.wet = .001 }
  B.U[0] = B.blur; B.U[1] = clamp(B.lid);
}
/* GLSL for the last pass: the soft sight, and the lids that clear it. (uC: the picture; only the difference is added, so bloom and the rest stay) */
function eyeWaterGLSL() {
  return `if(uEye.x>.002){vec2 w=vec2(.011,.016)*uEye.x*(.7+.5*sin(v.x*5.+v.y*4.+uTime*.9));float j=fract(sin(dot(v,vec2(91.7,47.3))+uTime)*4375.5);vec3 s=vec3(0);/* (turned by a grain of its own at each point, or eight ghosts would show) */for(int i=0;i<8;i++){float a=(float(i)+j)*2.4,k=sqrt((float(i)+j)*.125);s+=texture(uC,u+vec2(cos(a),sin(a))*w*k).rgb;}c=max(vec3(0),c+(s*.125-texture(uC,u).rgb)*min(1.,uEye.x*1.6));}`;
}
