/* ===== How bodies in water look: wading and swimming poses, ripples, splashes, bubbles, the view from under =====
   Runs on every client from what it can see (positions, the posed rig, the few water fields 70-net sends),
   so nothing here needs to cross the network. 11-rig asks Rig.water() for the pose; logic() (85) calls
   waterFx() once a frame; draw() calls waterView() for the camera. */

/* ---------- the pose ---------- */
/* Returns null on dry land, else a small object the rig consults: extra knee lift, the swim blend and
   pose (body, head, legs, arms), arms out for balance and hands held up out of deep water. Rig units:
   divided by the rig scale k like everything else in the rig. */
Rig.prototype.water = function (e, dt) {
  const k = this.k || 1, M = this.mon, J = this.J;
  const q = wQ(e.pos[0] * k, e.pos[2] * k);
  const S = this.ws || (this.ws = Object.assign(Object.create(WPOSE), {sw: 0, wd: 0, ph: 0, ph0: 0, mv: 0, st: 0, Lr: 0, p: 0, cx: 0, cz: 0, bob: 0, lift: 0, hp: 0, cpT: 0}));
  if (q) { S.Lr = q.L / k; S.cx = q.vx; S.cz = q.vz }
  const hip = J.pel[1], im = q ? (S.Lr - e.pos[1]) / hip : 0;
  const swim = e.wsw && !e.wclb ? 1 : 0;
  S.sw = damp(S.sw, swim, swim ? 3.2 : 5, dt);
  S.wd = damp(S.wd, swim ? 0 : clamp(im, 0, 1.6), 8, dt);
  if (!q && S.sw < .01 && S.wd < .01 && !e.wclb) { S.sw = S.wd = 0; return null }
  S.bob = damp(S.bob, (e.wbob || 0) / k, 8, dt);
  /* how hard the current leans on a wader (worked out here too, so every client sees the same lean) */
  S.p = q && !swim ? wPress(e.mon ? WBODY_M : wBody(e), im * hip * k, q.spd) : 0;
  /* stroke rhythm: treading water, swimming, a hard crawl, tired, panicking */
  const rel = hypot(e.vel[0] * k - S.cx, e.vel[2] * k - S.cz);
  S.mv = damp(S.mv, smooth(.15, .7, rel), 3, dt);
  S.st = damp(S.st, e.drown ? 1 : e.tired || (e.under || 0) > .4 ? .7 : 0, 3, dt);
  const fq = M ? .75 + .45 * S.mv : lerp(.42, rel > 1.3 ? 1.15 : .78, S.mv) * (1 - .25 * S.st) + 1.1 * S.st * S.st;
  S.ph = frac(S.ph + dt * fq);
  if (S.ph < S.ph0) { /* one stroke: a sound for it */ if (S.sw > .5) { const p = e.pos; wEv({t: 'swim', x: p[0] * k, y: S.Lr * k, z: p[2] * k, s: (M ? 1 : .5) * (.5 + .5 * S.mv)}) } }
  S.ph0 = S.ph;
  /* wading: high steps up to the knee, pushing through beyond it */
  const r = S.wd;
  S.lift = M ? .3 * smooth(.08, .4, r) * (1 - smooth(.6, 1, r)) : .2 * smooth(.08, .4, r) * (1 - smooth(.62, 1.05, r));
  S.e = e;
  return S;
};
const WPOSE = {
  /* the trunk: inclined and afloat when swimming, leaning into the current and over the water when wading */
  body(R, e, pel, cp, pr, fw, lf, walk, dt) {
    const M = R.mon, J = R.J, S = this, sw = S.sw;
    if (S.wd > .02 && sw < .99) {
      /* lean into the current, and forward to push through deep water */
      const ca = atan2(S.cx, S.cz) - e.yaw, k = .3 * smooth(.15, 1, S.p);
      cp += (-cos(ca) * k + .14 * smooth(.3, .9, S.wd) * walk) * (1 - sw);
      pr += sin(ca) * k * .8 * (1 - sw);
    }
    if (sw > .005) {
      const struggle = S.st, spine = J.hea[1] - J.pel[1];
      const th = M ? lerp(.55, .95, S.mv) : lerp(lerp(.36, 1.12, S.mv), .3, struggle);
      S.cpT = th;
      /* breathing rhythm: the head rises on the pull and settles on the glide */
      const ph = S.ph, br = M ? .03 * sin(ph * TAU * 2) : .05 * S.mv * smooth(.05, .3, ph) * smooth(.62, .4, ph);
      const y = S.Lr + (M ? .04 : .09) - spine * cos(th) + br - S.bob - .06 * struggle * sin(ph * TAU * 2);
      const back = spine * sin(th) * .55;
      const tg = [pel[0] - fw[0] * back, y, pel[2] - fw[2] * back];
      pel = mix3(pel, tg, sw);
      cp = lerp(cp, th, sw);
      pr = lerp(pr, (M ? .12 : .08) * sin(ph * TAU) * (1 - S.mv * .5) + .15 * struggle * sin(ph * TAU * 1.5), sw);
      S.hp = M ? -.15 : lerp(-.1 - .12 * S.mv, -.5, struggle);
    }
    return {pel, cp, pr};
  },
  /* legs: a frog kick when swimming (the creature paddles), eggbeater circles when treading water */
  leg(R, i, sg, hip, fw, lf) {
    const S = this, M = R.mon, Ls = R.l[2] + R.l[3], th = S.cpT, ph = S.ph;
    const along = [-fw[0] * sin(th), -cos(th), -fw[2] * sin(th)], dn = [0, -1, 0], out = mul(lf, sg);
    const at = (a, o, d) => add(hip, add(mul(along, a * Ls), add(mul(out, o * Ls), mul(dn, d * Ls))));
    let an, toe, pole;
    if (M) {
      const a = ph * TAU + i * PI;
      an = at(.78 + .12 * sin(a), .12, .14 * cos(a));
      toe = norm(add(along, mul(dn, .4 + .4 * cos(a)))); pole = add(mul(fw, .3), dn);
    } else {
      /* breaststroke: glide, draw the heels up, kick round and back, glide */
      const K = [[.97, .05, .04], [.5, .25, .25], [.86, .42, .1], [.97, .05, .04]];
      const u = ph < .36 ? 0 : ph < .56 ? smooth(.36, .56, ph) : ph < .72 ? 1 + smooth(.56, .72, ph) : ph < .86 ? 2 + smooth(.72, .86, ph) : 3;
      const j = min(2, floor(u)), f = u - j, A = K[j], B = K[j + 1];
      const sw = at(lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f));
      /* treading: slow circles under the hips, knees forward */
      const w = ph * TAU * (1 + S.st) + i * PI;
      const tr = add(hip, add(mul(fw, (.18 + .12 * cos(w)) * Ls), add(mul(out, (.2 + .09 * sin(w)) * Ls), [0, -.72 * Ls, 0])));
      const m = S.mv * (1 - S.st);
      an = mix3(tr, sw, m);
      const flex = j == 0 ? f : j == 1 ? 1 - f * .7 : .3 * (1 - f);
      toe = norm(mix3(mix3(add(fw, [0, -.4, 0]), along, m), add(out, dn), flex * m * .6));
      pole = norm(mix3(add(fw, [0, .2, 0]), add(dn, mul(out, .45)), m));
    }
    return [an, madd(an, toe, len(R.ah)), pole];
  },
  /* arms: breaststroke (a stroke at a time), sculling when still, flailing when tired or drowning,
     a light held up out of the water; wading deep, arms go out for balance and hands come up */
  arm(R, e, i, sg, sh, t, pole, grip, CR, hold, fw, lf, c) {
    const S = this, M = R.mon, sw = S.sw, A = R.l[0] + R.l[1], out = mul(lf, sg), up = [0, 1, 0], role = hold && hold.r;
    const at = (f, o, u) => add(sh, add(mul(fw, f * A), add(mul(out, o * A), mul(up, u * A))));
    if (S.wd > .02 && sw < .99) {
      /* wading: arms out for balance in deep or fast water, hands up out of water at the waist */
      const k = max(.8 * smooth(.5, 1.05, S.wd), smooth(.25, 1, S.p)) * (1 - sw);
      if (k > .01) {
        const g = CR(M ? [sg * .9, -.35 + .06 * sin(c * 1.7 + i * 2), .45] : [sg * .46, -.1 + .05 * sin(c * 1.9 + i * 2), .24]);
        const hi = S.Lr + (M ? .2 : .1);
        if (S.wd > .75 && g[1] < hi) g[1] = lerp(g[1], hi, smooth(.75, 1.05, S.wd));
        t = mix3(t, g, k * (role == 'light' ? .25 : role ? .5 : 1));
      }
    }
    if (sw > .005) {
      const ph = S.ph, st = S.st;
      let g, gr = null, pl = add(mul(out, .6), [0, -.6, 0]);
      if (M) {
        /* dog paddle: each arm reaches, catches and pulls under the chest */
        const a = ph * TAU + i * PI;
        g = at(.55 + .38 * cos(a), .36, -.5 + .3 * sin(a)); pl = add(mul(out, .7), mul(fw, -.4));
      } else if (role == 'light') {
        /* the light stays up out of the water */
        g = at(.42, .24, .72 + .04 * sin(c * 2.3)); gr = hold.k == 'flash' && grip || [0, 1, 0]; pl = add(out, [0, -.3, -.3]);
      } else {
        const K = [[1.02, .12, -.28], [.82, .78, -.36], [.36, .3, -.7], [.48, .02, -.26], [1.02, .12, -.28]];
        const u = ph < .2 ? smooth(0, .2, ph) : ph < .35 ? 1 + smooth(.2, .35, ph) : ph < .5 ? 2 + smooth(.35, .5, ph) : ph < .68 ? 3 + smooth(.5, .68, ph) : 4;
        const j = min(3, floor(u)), f = u - j, P = K[j], Q = K[j + 1];
        const stroke = at(lerp(P[0], Q[0], f), lerp(P[1], Q[1], f), lerp(P[2], Q[2], f));
        const w = ph * TAU * 2;
        const scull = at(.5, .52 + .22 * sin(w + i * .4), -.62);
        g = mix3(scull, stroke, S.mv);
        /* tired, panicking: reaching up, slapping at the surface */
        if (st > .01) { const z = ph * TAU * 2.3 + i * 2.1; g = mix3(g, at(.42 + .2 * sin(z), .5 + .22 * cos(z * .8), .05 + .5 * max(0, sin(z))), st) }
        if (role == 'tool') g = mix3(g, at(.6, .22, -.3), .55), gr = grip;
      }
      /* the creature swiping from the water (46c monSwimStrike): its arms leave the stroke for the blow and go back to it */
      const a_ = M && e.anim && e.anim.n == 'claw' ? e.anim : null, ws = sw * (a_ ? 1 - smooth(0, .14, a_.t) * (1 - smooth(a_.len - .25, a_.len, a_.t)) : 1);
      t = mix3(t, g, ws); pole = norm(mix3(pole, pl, ws)); grip = gr && ws > .5 ? gr : ws > .5 ? null : grip;
    }
    /* climbing out: both hands on the edge */
    const C = e.wclb;
    if (C && C.e && C.t < .8) {
      const k = R.k || 1, q = smooth(0, .12, C.t) * smooth(.8, .62, C.t);
      const h = [C.e[0] / k + out[0] * (M ? .4 : .2), C.e[1] / k + .02, C.e[2] / k + out[2] * (M ? .4 : .2)];
      t = mix3(t, h, q); grip = null;
    }
    return [t, pole, grip];
  },
};

/* ---------- ripples, splashes, bubbles: every frame, from the posed bodies and the items ---------- */
const WFX_K = ['anL', 'anR', 'knL', 'knR', 'haL', 'haR', 'pel', 'che', 'hea'];
const WFX_M = {rock: 1.2, boulder: 3, axe: 1.3, bar: 1, shotgun: 1.1, rifle: 1.1, fork: 1, revolver: .6, flash: .5, torch: .8, stick: .7, helm: .8, nvg: .5, thg: .6, duo: .6, armor: 2, tq: .3};
function waterFx(dt) {
  if (!(dt > 0) || !G.ents) return;
  const cam = CAMV.pos || [0, 0, 0];
  for (const e of G.ents) {
    const W = e.rig && e.rig.w;
    if (!W || !W.pel || dist2(e.pos, cam) > 80) { e._wf = null; continue }
    const q = wQ(W.pel[0], W.pel[2]) || wQ(e.pos[0], e.pos[2]);
    if (!q) { e._wf = null; continue }
    const L = q.L, big_ = e.mon && monShown(e), mk = big_ ? 2.2 : 1, sp = hypot(e.vel[0], e.vel[2]);
    let F = e._wf;
    const first = !F;
    if (!F) F = e._wf = {y: new Float32Array(27), cd: new Float32Array(9), ft: [-1, -1], bt: 0, ut: 0, sw: e.wsw || 0};
    for (let n = 0; n < WFX_K.length; n++) {
      const P = W[WFX_K[n]]; if (!P) continue;
      const o = n * 3, px = F.y[o], py = F.y[o + 1], pz = F.y[o + 2];
      F.y[o] = P[0]; F.y[o + 1] = P[1]; F.y[o + 2] = P[2];
      F.cd[n] = max(0, F.cd[n] - dt);
      if (first) continue;
      const vy = (P[1] - py) / dt, vx = (P[0] - px) / dt, vz = (P[2] - pz) / dt, vh = hypot(vx, vz);
      if (vh > 30 || abs(vy) > 40) continue;                                   // teleported, not moving
      const big = n >= 6 ? 1.5 : 1;
      if (py > L && P[1] <= L && vy < -.7 && F.cd[n] <= 0) {
        /* into the water: the faster and heavier, the bigger */
        const s = clamp((-vy - .4) * .15 * mk * big, .06, 1.6);
        wSplash(P[0], L, P[2], s, vx * .5, vz * .5); F.cd[n] = .15;
        if (s > .6 && n >= 6) wEv({t: 'plunge', x: P[0], y: L, z: P[2], s: min(1, s / 1.4)});
      } else if (py < L && P[1] >= L && vy > .9 && F.cd[n] <= 0) {
        /* out of it: water streams off */
        wSplash(P[0], L, P[2], clamp(vy * .05 * mk * big, .04, .5), vx * .4, vz * .4); F.cd[n] = .2;
      } else if (abs(P[1] - L) < (n >= 6 ? .4 : .22) * mk && vh > .2) {
        /* moving through the surface: a wake */
        wDisturb(P[0], P[2], min(1, vh * .1 * mk * big), .16 * mk * big, 1);
      }
    }
    /* footfalls in the water: a step you can hear, a ring where it lands */
    const R = e.rig;
    if (R.ft && !e.wsw) for (let i = 0; i < 2; i++) {
      const s = R.ft[i].s, A = W[i ? 'anR' : 'anL'];
      if (F.ft[i] >= 0 && s < 0 && A && A[1] < L + .05) {
        const d = L - A[1], st = clamp(.2 + sp * .15 + d * .4, 0, 1) * (big_ ? 1.6 : 1);
        wEv({t: 'wade', x: A[0], y: L, z: A[2], s: st});
        wDisturb(A[0], A[2], min(1, .25 + sp * .1), .22 * mk);
        if (d < .3 && sp > 2.2) wSplash(A[0], L, A[2], clamp(.1 + sp * .05, .1, .5) * (big_ ? 1.5 : 1), e.vel[0] * .4, e.vel[2] * .4);
      }
      F.ft[i] = s;
    }
    /* swimming: the bow wave at the chest */
    if (e.wsw && W.che) wDisturb(W.che[0], W.che[2], min(1, .12 + sp * .25), .4 * mk, 1);
    /* under: bubbles from the mouth; up again: a gasp */
    const un = e.under || 0;
    if (un > .5 && e.state != 'dead' && W.hea) {
      F.ut += dt; F.bt -= dt;
      if (F.bt <= 0) {
        F.bt = e.drown ? .07 + random() * .12 : .35 + random() * .7;
        const h = W.hea, n = e.drown ? 4 : 1 + floor(random() * 3);
        for (let j = 0; j < n; j++) { const v = 1.1 + random() * .9, y = h[1] + .05; part({p: [h[0] + (random() - .5) * .06, y, h[2] + (random() - .5) * .06], v: [(random() - .5) * .2, v, (random() - .5) * .2], life: clamp((L - y) / v, .05, 1.6), s: .006 + .012 * random(), t: 2, c: [.16, .19, .2, .8]}) }
        wDisturb(h[0], h[2], .1 + .1 * n, .1);
        wEv({t: 'bubbles', x: h[0], y: L, z: h[2], s: e.drown ? 1 : .3});
      }
    } else if (un < .2) {
      if (F.ut > 2.5 && e.state != 'dead') { const h = W.hea || e.pos; wEv({t: 'gasp', x: h[0], y: h[1], z: h[2], s: clamp(F.ut / 30, .2, 1)}); wSplash(h[0], L, h[2], .25, 0, 0) }
      F.ut = 0;
    }
    F.sw = e.wsw || 0;
  }
  /* things in the water: a splash going in, a rocking wake while they drift */
  for (const it of G.items) {
    const py = it._wy, pl = it._wl; it._wy = it.p[1]; it._wl = it.lit;
    if (dist2(it.p, cam) > 70) continue;
    const q = wQ(it.p[0], it.p[2]);
    if (!q || py == null) continue;
    if (py > q.L && it.p[1] <= q.L + .02) {
      const v = max(0, (py - it.p[1]) / dt), m = WFX_M[it.k] || .5;
      wSplash(it.p[0], q.L, it.p[2], clamp(.08 + v * .06 * m, .06, 1.4));
    }
    if (pl && !it.lit && it.k == 'torch' && it.p[1] < q.L + .2) {
      /* a hiss and a puff of steam */
      for (let j = 0; j < 5; j++) part({p: [it.p[0] + (random() - .5) * .2, q.L + .05, it.p[2] + (random() - .5) * .2], v: [(random() - .5) * .3, .5 + random() * .5, (random() - .5) * .3], life: 1.2 + random(), s: .1 + random() * .1, gr: .3, t: 3, c: [.07, .07, .075, .3]});
      wEv({t: 'bubbles', x: it.p[0], y: q.L, z: it.p[2], s: .5});
    }
    if (it.wf) { it._wr = (it._wr || 0) - dt; if (it._wr <= 0) { it._wr = .2 + random() * .2; wDisturb(it.p[0], it.p[2], .06 + .04 * q.spd, .14) } }
  }
}

/* blood that falls in water does not pool: a dark thread drifts off with the current and thins out */
function waterBlood(p, r) {
  const q = wQ(p[0], p[2]);
  if (!q || q.d < .04 || p[1] > q.L + .15) return false;
  for (let i = 0; i < 2 + r * 3; i++) part({p: [p[0] + (random() - .5) * r, q.L - .03, p[2] + (random() - .5) * r], v: [q.vx * .85, 0, q.vz * .85], life: 3 + 4 * random(), s: .08 + .2 * random() * min(1, r + .3), gr: .22, t: 3, c: [.022, .0015, .0012, .3 * goreK('drop')]});
  return true;
}

/* ---------- the view ---------- */
/* The camera under the surface: murk that swallows the light within a few metres, a cold green-black tint,
   blur. Your own face under (even seen from behind): the view darkens and swims, and as the breath runs
   out the edges close in and pulse; drowning, it goes red-black. Coming up: panic breathing in the vignette. */
function waterView(e, cam, D, post, dt) {
  const q = wQ(cam[0], cam[2]), me = G.me, mine = me && e === me && alive(me);
  const camU = q ? smooth(-.02, .12, q.L - cam[1]) : 0;
  const face = mine ? me.under || 0 : 0;
  const fm = max(camU, S.fp && mine ? face : 0);
  WB.uv = damp(WB.uv || 0, fm, fm > (WB.uv || 0) ? 12 : 4, dt);
  WB.ff = damp(WB.ff || 0, face, face > (WB.ff || 0) ? 9 : 3, dt);
  const u = WB.uv, f = WB.ff;
  if (u > .005) {
    const d = q ? clamp((q.L - cam[1]) / 3) : 0;
    env.fogC = mix3(env.fogC, [.0032 * (1 - d * .5), .0085 * (1 - d * .5), .0080 * (1 - d * .5)], u);
    env.fd = lerp(env.fd, .42, u); env.ex *= lerp(1, .72, u); post.dz = max(post.dz || 0, .45 * u);
  }
  if (f > .005) { post.dz = max(post.dz || 0, .28 * f); env.ex *= lerp(1, .82, f) }
  if ((u > .3 || f > .5) && random() < dt * 9) {
    /* bubbles going past the eyes */
    const r = CAMV.rt || [1, 0, 0], p = madd(madd(cam, D, .35 + random() * .4), r, (random() - .5) * .5);
    part({p: [p[0], p[1] - .2 - random() * .2, p[2]], v: [(random() - .5) * .1, .5 + random() * .5, (random() - .5) * .1], life: .5 + random() * .5, s: .003 + random() * .006, t: 2, c: [.25, .3, .32, .9]});
  }
  if (!mine) return;
  const MX = me.mon ? WBODY_M.air : wBody(me).air, a = clamp((me.brth ?? MX) / MX);
  const low = (1 - smooth(.04, .5, a)) * smooth(.2, .7, f);
  if (low > .01) {
    post.tir = max(post.tir || 0, low);
    post.hurt = max(post.hurt || 0, .85 * low);
    env.ex *= lerp(1, .45, low * low);
  }
  if (me.drown) { post.blood = max(post.blood || 0, .45 + .2 * sin(T0 * 4.1)); env.ex *= .75 + .15 * sin(T0 * 3) }
  if (me.pant > 0 && !me.mon) post.tir = max(post.tir || 0, .55 * smooth(0, 5, me.pant));
}
