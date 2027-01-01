/* ===== Wild life: the small things =====
   An owl on a dead limb that turns its head after you and glides off without a sound; birds that burst out of a tree when
   somebody runs under it or a gun goes off; crows over the trees at sunset and dawn; bats over the clearings and ponds;
   fish holding in the current of clear water, darting from feet and light, one that jumps; frogs at the ponds that go
   quiet as you come near and plop in; fireflies by the water and moths round the lamps.
   What matters to more than one player comes from the host as a short 'wl' event (the owl's next perch, a burst of birds);
   the rest is worked out from the seed, the night's clock and where the people are, the same on every machine.
   All of it is drawn in one small instanced shader: a body, wings that beat and bend, a head that turns, a tail that sways. */
const WLF = {owl: null, burst: [], fish: [], fc: 0, frogs: null, on: {}, used: [], tk: 0, N: 0, A: new Float32Array(120 * 12), P: null, m: {}, snd: {}, calls: null, crows: null, calm: null, ci: 0};
function wilLifeReset() { WLF.owl = null; WLF.burst = []; WLF.fish = []; WLF.fc = 0; WLF.frogs = null; WLF.used = []; WLF.snd = {}; WLF.oT = 20 + 30 * h3(7, 1, WIL.seed & 4095); WLF.near = 0; WLF.jump = {}; WLF.calls = WLF.crows = WLF.calm = null }
/* the owl is the only one with a lasting place: [time, from xyz, to xyz] in decimetres */
const wilLifeState = () => WLF.owl ? WLF.owl.r : 0;
function wilLifeApply(r) { wilOwl(r) }
function wilOwl(r) { const v = i => [r[i] / 10, r[i + 1] / 10, r[i + 2] / 10]; WLF.owl = {r, t: r[0], a: v(1), b: v(4), T: max(1.2, dist(v(1), v(4)) / 7.5), yw: WLF.owl ? WLF.owl.yw : 0, y: r[7] / 100} }

/* --- meshes: position, normal, (across the wing -1..1, part), colour; 12 floats a corner. Parts: 0 body, 1 wing, 2 head, 3 tail of a fish --- */
function wlfMesh() {
  const v = [], o = {
    tri(a, b, c, n, u, p, col) { const N = n || norm(cross(sub(b, a), sub(c, a))); [a, b, c].forEach((q, i) => v.push(...q, ...N, Array.isArray(u) ? u[i] : u, p, ...(Array.isArray(col[0]) ? col[i] : col), 1)) },
    /* an egg: centre, half sizes, colour by direction */
    egg(c, r, p, col, S = 9, R = 6, tp = 0) {
      const at = (i, j) => { const a = i / R * PI, b = j / S * TAU, d = [sin(a) * cos(b), cos(a), sin(a) * sin(b)], k = 1 - tp * (d[2] * .5 + .5); return {p: [c[0] + d[0] * r[0] * k, c[1] + d[1] * r[1] * k, c[2] + d[2] * r[2]], n: norm([d[0] / r[0], d[1] / r[1], d[2] / r[2]]), c: col(d)} };
      for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; for (const t of [[0, 2, 1], [0, 3, 2]]) if (!(i == 0 && t[1] == 3) && !(i == R - 1 && t[1] == 2)) t.forEach(k => v.push(...q[k].p, ...q[k].n, 0, p, ...q[k].c, 1)) }
      return o;
    },
    /* a smooth body along z from oval rings [z, half width, half height, y], front to back */
    loft(G, p, col, S = 9) {
      const at = (i, j) => { const [z, w, h, y] = G[i], b = j / S * TAU, a = [sin(b), cos(b)], q = G[min(G.length - 1, i + 1)], o = G[max(0, i - 1)], sl = ((q[1] + q[2]) - (o[1] + o[2])) / 2 / (q[0] - o[0] || 1); return {p: [a[0] * w, y + a[1] * h, z], n: norm([a[0] / max(w, .004), a[1] / max(h, .004), -sl / max((w + h) / 2, .004)]), c: col(a[1], z, a[0])} };
      for (let i = 0; i < G.length - 1; i++) for (let j = 0; j < S; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; for (const k of [0, 1, 2, 0, 2, 3]) v.push(...q[k].p, ...q[k].n, 0, p, ...q[k].c, 1) }
      return o;
    },
    /* a flat feathered sheet from two edges of points (front, back), on both sides of the body */
    wing(F, B, p, col, span) { for (const s of [1, -1]) for (let i = 0; i < F.length - 1; i++) { const m = q => [q[0] * s, q[1], q[2]], u = k => s * F[k][0] / span, c = k => col(F[k][0] / span, 0), d = k => col(F[k][0] / span, 1); o.tri(m(F[i]), m(B[i]), m(F[i + 1]), [0, 1, 0], [u(i), u(i), u(i + 1)], p, [c(i), d(i), c(i + 1)]); o.tri(m(F[i + 1]), m(B[i]), m(B[i + 1]), [0, 1, 0], [u(i + 1), u(i), u(i + 1)], p, [c(i + 1), d(i), d(i + 1)]) } return o },
    build() { const va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      for (const [l, s, f] of [[0, 3, 0], [1, 3, 3], [2, 2, 6], [3, 4, 8]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 48, f * 4) }
      gl.bindBuffer(gl.ARRAY_BUFFER, WLF.ib); for (let k = 4; k < 7; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1) } gl.bindVertexArray(null); return {va, n: v.length / 12} },
  };
  return o;
}
function wilLifeBuild() {
  WLF.P = prog(`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aE;layout(location=4)in vec4 iP;layout(location=5)in vec4 iQ;layout(location=6)in vec4 iS;
uniform mat4 uVP;out vec3 vP,vN,vC,vR;out float vK;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 p=aP,n=aN;/* iS: the wing's angle, how far it is folded, the head's turn or the tail's sway, brightness */
 if(aU.y>.5&&aU.y<1.5){float s=sign(aU.x),u=abs(aU.x),a=iS.x*(.75+.5*u),f=iS.y;p.x*=1.-.72*f*u;p.z-=f*u*abs(aP.x)*.6;float r=p.x*s;p.x=s*r*cos(a);p.y+=r*sin(a)-.10*r*u*(1.-f);n=vec3(-s*sin(a),cos(a),0.);}
 else if(aU.y>1.5&&aU.y<2.5){float c=cos(iS.z),s=sin(iS.z);p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);n.xz=vec2(c*n.x+s*n.z,-s*n.x+c*n.z);}
 else if(aU.y>2.5){float k=max(0.,.35-aP.z);p.x+=sin(iS.z-aP.z*5.)*k*k*.30;}
 vR=aU.y>2.5?aP+7.:aP;vP=iP.xyz+qr(iQ,p*iP.w);vN=qr(iQ,n);vC=aE.rgb;vK=iS.w;gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN,vC,vR;in float vK;out vec4 o;${LIT}
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;float g=v3(vR*vec3(60.,44.,48.));vec3 A=vC*vC*vK*(.75+.5*g);float th=.25;
 if(vR.x>3.){th=0.;A*=mix(.35,1.,smoothstep(.34,.42,v3(vR*vec3(38.,38.,30.))));}/* a fish: spots, and no light through it as through a feather */
 o=vec4(lit(vP,N,N,A,.7,.9,th,.05),1.);}`, Q === QUAL.low ? 'LOWQ' : '');
  WLF.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, WLF.ib); gl.bufferData(gl.ARRAY_BUFFER, WLF.A.byteLength, gl.DYNAMIC_DRAW);
  const s3 = (a, b, t) => mix3(a, b, clamp(t)), M = WLF.m = {};
  /* the owl (a barred owl, 50 cm): brown and streaked, a pale face with dark rings and black eyes, no neck to speak of */
  const br = [.40, .31, .23], pl = [.74, .67, .57], dk = [.22, .165, .12], streak = d => { const k = sin(atan2(d[0], d[2]) * 11) * .5 + .5; return d[2] > .1 ? s3(pl, br, smooth(.55, .8, k) * smooth(.75, .2, d[1])) : s3(br, dk, .5 + .5 * sin(d[1] * 14)) };
  const face = d => { const f = d[2], e = min(hypot(d[0] - .38, d[1] - .08), hypot(d[0] + .38, d[1] - .08)); return f > .42 ? (e < .13 ? [.03, .02, .02] : s3(s3(pl, br, .35 + .35 * sin(e * 34)), dk, smooth(.75, .95, hypot(d[0], d[1] * 1.05)))) : s3(br, dk, .5 + .5 * sin(d[1] * 16)) };
  const owlHead = (m, y, z) => { m.egg([0, y, z], [.098, .088, .085], 2, face, 14, 10); m.egg([0, y - .018, z + .084], [.012, .022, .014], 2, () => [.62, .50, .22], 5, 4) };
  let m;
  const feather = (a, b) => (u, e) => s3(a, b, e * .75 + (.5 + .5 * sin(u * 26)) * .3);
  m = wlfMesh(); m.egg([0, 0, 0], [.085, .080, .19], 0, streak, 10, 7); owlHead(m, .03, .17); m.wing([[.05, .02, .10], [.22, .02, .13], [.42, .015, .10], [.58, .01, .01]], [[.05, .02, -.13], [.22, .02, -.15], [.42, .015, -.14], [.56, .01, -.10]], 1, feather(br, dk), .58); m.wing([[0, .01, -.15], [.07, .01, -.15]], [[0, .01, -.33], [.10, .01, -.31]], 0, feather(br, dk), .2); M.owlf = m.build();
  /* a small dark bird: a thrush from below, a crow four times as heavy */
  const bk = [.20, .17, .15], cr = [.085, .085, .10];
  const bird = c => { const m = wlfMesh(); m.egg([0, 0, 0], [.036, .036, .085], 0, d => s3(c, [.42, .37, .31], c === bk ? smooth(-.1, -.7, d[1]) : 0), 7, 6); m.egg([0, .016, .085], [.027, .027, .032], 0, () => c, 6, 5); m.tri([.007, .015, .108], [-.007, .015, .108], [0, .012, .137], [0, 1, 0], 0, 0, [.12, .1, .08]); m.wing([[.02, .008, .05], [.085, .008, .068], [.19, .008, .015]], [[.02, .008, -.045], [.085, .008, -.042], [.175, .008, -.03]], 1, feather(c, c), .19); m.wing([[0, .004, -.06], [.018, .004, -.06]], [[0, .004, -.155], [.032, .004, -.15]], 0, feather(c, c), .2); return m.build() };
  M.bird = bird(bk); M.crow = bird(cr);
  /* a bat: skin stretched over long fingers, scalloped behind */
  m = wlfMesh(); const bt = [.17, .125, .10]; m.egg([0, 0, 0], [.018, .018, .038], 0, () => bt, 6, 5); m.egg([0, .006, .038], [.013, .013, .015], 0, () => bt, 5, 4); for (const s of [1, -1]) m.tri([s * .004, .015, .036], [s * .014, .013, .034], [s * .012, .034, .032], [0, 0, 1], 0, 0, bt);
  m.wing([[.012, .004, .024], [.055, .004, .046], [.10, .004, .030], [.150, .004, -.012]], [[.012, .004, -.034], [.050, .004, -.018], [.092, .004, -.034], [.148, .004, -.020]], 1, feather(bt, [.10, .07, .06]), .15); M.bat = m.build();
  /* a trout, 1 long: blunt head, deep shoulders, a thin wrist before the tail; nearly black from above, brown sides with dark
     spots, pale only underneath, where nobody on the bank sees it */
  m = wlfMesh(); m.loft([[.50, .004, .004, -.008], [.485, .026, .026, -.006], [.44, .046, .052, 0], [.36, .062, .082, .002], [.24, .072, .104, .002], [.08, .070, .108, 0], [-.08, .056, .092, 0], [-.22, .036, .062, .002], [-.33, .018, .036, .002], [-.38, .011, .034, .002]], 3, (u, z) => s3(s3([.235, .20, .15], [.105, .095, .075], smooth(-.05, .6, u)), [.60, .55, .46], smooth(-.45, -.9, u)), 10);
  const fin = [.15, .125, .095]; for (const [a, b, c] of [[[0, .03, -.36], [0, .11, -.52], [0, .0, -.46]], [[0, -.03, -.36], [0, 0, -.46], [0, -.11, -.52]], [[0, .03, -.36], [0, 0, -.46], [0, -.03, -.36]], [[0, .10, .10], [0, .165, -.01], [0, .085, -.09]], [[0, -.075, -.14], [0, -.13, -.24], [0, -.055, -.24]]]) m.tri(a, b, c, [1, 0, 0], 0, 3, fin); for (const s of [1, -1]) { m.tri([s * .055, -.05, .28], [s * .15, -.075, .17], [s * .055, -.055, .20], [0, 1, 0], 0, 3, fin); m.tri([s * .04, -.08, -.02], [s * .095, -.10, -.10], [s * .035, -.075, -.08], [0, 1, 0], 0, 3, fin) } M.fish = m.build();
  /* a frog, sitting: 1 = 8 cm */
  m = wlfMesh(); const fg = d => s3([.235, .225, .125], [.50, .47, .35], smooth(-.2, -.7, d[1])), th = d => s3([.17, .16, .09], [.29, .275, .16], .5 + .5 * sin(d[2] * 9)); m.egg([0, .36, .02], [.30, .24, .46], 0, fg, 9, 7); m.egg([0, .46, .38], [.23, .16, .22], 0, fg, 8, 6); for (const s of [1, -1]) { m.egg([s * .30, .22, -.20], [.13, .17, .32], 0, th, 7, 5); m.egg([s * .36, .06, .02], [.09, .05, .27], 0, th, 6, 4); m.egg([s * .23, .17, .34], [.06, .19, .07], 0, th, 6, 4); m.egg([s * .15, .60, .40], [.075, .08, .08], 0, d => d[2] > .3 && d[1] > -.3 ? [.04, .035, .02] : [.34, .34, .18], 6, 5) } M.frog = m.build();
}

/* --- where they are: gathered every frame into WLF.list --- */
const wlfQ = (y, p, r = 0) => m3q(rotYXZ(y, -p, r));   // nose up by p
function wlfPut(k, p, s, q, a = 0, b = 0, c = 0, d = 1) { (WLF.list[k] || (WLF.list[k] = [])).push(p[0], p[1], p[2], s, q[0], q[1], q[2], q[3], a, b, c, d); WLF.N++ }
/* how close the creature is to a spot (1 right there, 0 far): the forest holds its breath around it */
function wilHush(p) { let h = 0; if (G.phase == 'play') for (const m of monsters()) if (alive(m) && monShown(m)) h = max(h, smooth(52, 34, dist2(m.pos, p))); return h }
const wlfNear = (x, z, r) => G.ents.map(skinNow).some(e => e.state != 'dead' && hypot(e.pos[0] - x, e.pos[2] - z) < r * (e.mon ? 2.2 : e.crouch || e.prone ? .6 : 1));

/* the animals' own clock. The night's clock (G.t) stands still in the films: it starts after the sunset and has stopped by the
   sunrise. Theirs runs through both, and meets the night's exactly when the sunset ends */
const wlfNow = () => G.phase == 'cut' ? G.t + min(0, (G.ct || 0) - CUTL) : G.phase == 'rise' ? G.t + RISE.t : G.t;
function wilLife(dt) {
  WLF.list = {}; WLF.N = 0; WLF.sit = null; if (!wilOn() || !WIL.s) return;
  const cam = CAMV.pos || [0, 0, 0], t = wlfNow(), T = T0, low = Q === QUAL.low, dawn = clamp((t / (G.len || 900) - .93) / .07);
  /* --- the owl --- */
  const O = WLF.owl;
  if (O) {
    const u = (t - O.t) / O.T, mid = mix3(O.a, O.b, .5);
    if (dist(mid, cam) < 120 && u > 0) {
      if (u < 1) {/* lets itself drop, glides, swings up to the next perch: three slow beats at the start, no sound at all */
        const w = smooth(0, 1, u) * .35 + u * .65, sag = min(2.6, dist(O.a, O.b) * .10), at = w => { const p = mix3(O.a, O.b, w); p[1] -= sag * sin(PI * pow(w, .8)); p[1] = max(p[1], terrainH(p[0], p[2]) + 1.2); return p };
        const p = at(w), d = sub(at(min(1, w + .02)), at(max(0, w - .02))), y = atan2(d[0], d[2]); O.yw = y;
        wlfPut('owlf', p, 1, wlfQ(y, atan2(d[1], hypot(d[0], d[2])) + smooth(.88, 1, u) * .7), u < .3 ? .55 * sin(u * O.T * 13) : u > .86 ? .5 * sin(u * O.T * 14) : .10 + .03 * sin(T * 3), 0, 0, 1);
      } else {
        /* it watches whoever is nearest, turning only its head; otherwise it looks about in sudden turns */
        let e = null, b = 26; for (const q of G.ents) if (q.state != 'dead') { const d = dist(q.pos, O.b); if (d < b) { b = d; e = q } }
        const k = floor(t * .31), want = e ? wrapA(atan2(e.pos[0] - O.b[0], e.pos[2] - O.b[2]) - O.y) : (h3(k, 5, WIL.seed & 4095) - .5) * 4.4; O.h = damp(O.h || 0, clamp(want, -2.6, 2.6), 7, dt); WLF.sit = {p: O.b, y: O.y, h: O.h, B: wlfSit(O)};
      }
    }
  }
  /* --- birds bursting from a roost: each its own way, up and out, gone in a few seconds --- */
  for (const B of WLF.burst) {
    const u = t - B.t; if (u < 0 || u > 7 || dist(B.p, cam) > 160) continue; const n = low ? B.n >> 1 : B.n;
    for (let i = 0; i < n; i++) {
      const r = k => h3(i, k, B.s), w = u - r(1) * .9; if (w < 0) continue; const a = B.a + (r(2) - .5) * 3.6, v = 7.5 + r(3) * 4, s = v * (w - .35 * (1 - exp(-w * 2.6))), x = B.p[0] + (r(4) - .5) * 2.4 + sin(a) * s + sin(w * 3 + i) * .3, z = B.p[2] + (r(5) - .5) * 2.4 + cos(a) * s, y = B.p[1] + (r(6) - .5) * 2 + w * (2.2 + r(7) * 2.4) + .35 * sin(w * 5 + i * 2);
      wlfPut(B.c ? 'crow' : 'bird', [x, y, z], B.c ? 2.1 : 1.05 + r(8) * .3, wlfQ(a, .35, sin(w * 2 + i) * .3), (B.c ? .75 : .95) * sin(w * TAU * (B.c ? 4.6 : 9 + r(9) * 3)), .1, 0, 1);
    }
  }
  WLF.burst = WLF.burst.filter(B => t - B.t < 8);
  /* --- crows on their way over: soon after sunset and at first light --- */
  if (wlfStale()) wlfCalls();
  for (const F of WLF.crows) {
    const u = t - F.t; if (u < 0 || u > 34) continue; const a = F.a, c = F.c || (F.c = [round(cam[0] / 40) * 40, 0, round(cam[2] / 40) * 40]);
    for (let i = 0; i < F.n; i++) {
      const r = q => h3(i, q, 40 + F.k), s = (u - 13) * 9.5 - i * 3.4 - r(1) * 3, l = (i % 2 ? 1 : -1) * i * 1.7 + r(2) * 2, x = c[0] + sin(a) * s + cos(a) * l, z = c[2] + cos(a) * s - sin(a) * l, y = (c[1] || terrainH(c[0], c[2]) + 27) + r(3) * 7 + sin(u * .7 + i) * .8; wlfPut('crow', [x, y, z], 2.3, wlfQ(a, .03, .1 * sin(u + i)), .55 * sin(u * TAU * (3 + r(4) * .5) + i), 0, 0, 1);
      /* one or another of them caws */
      const j = floor(u / 2.2); if (i == floor(F.q[j % 12] * F.n) && F.j != j && u % 2.2 > F.q[(j + 5) % 12] * 1.6) { F.j = j; if (F.q[(j + 3) % 12] < .6 && !wilHush([x, y, z])) sfx('caw', [x, y, z], 1) }
    }
  }
  /* --- bats over the open places, once it is dark --- */
  const bats = SEA.n ? 0 : smooth(.45, .75, env.dk) * smooth(.5, .3, dawn);   // (they come down out of the sky as it gets dark, and go up into it before the light)
  if (bats > 0) {
    let n = low ? 2 : 5; for (const r of WLF.air || (WLF.air = [])) { if (n <= 0) break; const d = hypot(r.x - cam[0], r.z - cam[2]); if (d > 85) continue;
      for (let i = 0; i < 2 && n > 0; i++, n--) { const q = k => h3(r.i, i * 7 + k, WIL.seed & 4095), w = t * .62 + q(1) * 50, R_ = min(r.R, 14), at = w => [r.x + R_ * (sin(w * 1.1 + q(2) * 6) * .7 + .4 * sin(w * 2.7 + q(3) * 6)), 0, r.z + R_ * (cos(w * .9 + q(4) * 6) * .7 + .4 * sin(w * 3.1 + q(5) * 6))]; const p = at(w), a = at(w + .05), h = terrainH(r.x, r.z) + 5 + 2.2 * sin(w * 1.9 + i) + .7 * sin(w * 7.1) + 16 * (1 - bats); p[1] = h; wlfPut('bat', p, 1.15 * smooth(0, .3, bats), wlfQ(atan2(a[0] - p[0], a[2] - p[2]), .1 + .3 * cos(w * 1.9), .5 * sin(w * 3.3)), 1.0 * sin(t * TAU * 8.5 + i * 2) + .15, .12, 0, 1) } }
  }
  wlfWater(dt, cam, t, low);
  wlfVoices(dt, cam, t, dawn);
}
/* the open places of this night, for the bats; the ponds' shores, for the frogs (once a night, a little a frame) */
function wlfPlaces() {
  WLF.air = REGL.filter(r => RT[r.t].clr > 14 && h3(r.i, r.j, WIL.seed & 1023) < .5).map((r, k) => ({x: r.x, z: r.z, R: clrOf(r) * .6, i: k})); PONDS.forEach((P, k) => WLF.air.push({x: P.x, z: P.z, R: P.R, i: 90 + k}));
  WLF.frogs = [];
  PONDS.forEach((P, k) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + h3(k, i, 5) * .8; let r = P.R * .3, x, z, ok = 0; for (; r < P.R * 1.8; r += .25) { x = P.x + sin(a) * r; z = P.z + cos(a) * r; if (!waterInfo(x, z)) { ok = 1; break } } if (!ok || structNear(x, z, 8)) continue; WLF.frogs.push({x: x + sin(a) * .25, z: z + cos(a) * .25, y: 0, a: a + PI, wx: x - sin(a) * .8, wz: z - cos(a) * .8, i, k, gone: -99, q: 0}) } });
  for (const f of WLF.frogs) f.y = terrainH(f.x, f.z);
}
/* fish in the clear shallows, frogs on the bank */
function wlfWater(dt, cam, t, low) {
  if (!WLF.frogs) wlfPlaces(); if (SEA.n) return;   // (winter: under the ice, asleep in the mud)
  const me = G.me, lights = []; for (const h of hunters()) if (h.lt && h.lt.lit && h.lp && dist(h.lp, cam) < 45) lights.push(h);
  if ((WLF.fc -= dt) <= 0) {/* which fish are near enough to matter: one place looked at per cell of 7 m */
    WLF.fc = .7; const C = 7, R = low ? 2 : 3, cx = floor(cam[0] / C), cz = floor(cam[2] / C), keep = new Map(WLF.fish.map(f => [f.id, f])), out = [];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = cx + i, Z = cz + j, id = X + '_' + Z; if (keep.has(id)) { out.push(keep.get(id)); continue } if (hsh(X, Z, 311) > .55) continue; const x = (X + hsh(X, Z, 312)) * C, z = (Z + hsh(X, Z, 313)) * C, w = waterInfo(x, z); if (!w || w.d < .28 || w.turb > .4 || w.spd > 1.8) continue; const n = 1 + floor(hsh(X, Z, 314) * 3); out.push({id, x, z, L: w.L, d: w.d, yaw: w.spd > .05 ? atan2(-w.vx, -w.vz) : hsh(X, Z, 315) * TAU, sp: w.spd, F: Array.from({length: n}, (_, k) => ({ox: 0, oz: 0, tx: 0, tz: 0, s: .26 + .20 * hsh(X, Z, 320 + k), k, ph: k * 2, fr: -99, yw: null}))}) }
    WLF.fish = out;
  }
  for (const S of WLF.fish) for (const f of S.F) {
    /* it holds its place, nose to the current; feet or a bright light send it off, and it comes back when all is still */
    const hx = S.x + (f.k - 1) * .55 + .10 * sin(t * .7 + f.k * 3), hz = S.z + (f.k % 2) * .5 + .12 * sin(t * .53 + f.k), x = hx + f.ox, z = hz + f.oz; let fx = 0, fz = 0;
    for (const e of G.ents) { const d = hypot(e.pos[0] - x, e.pos[2] - z); if (d < 3.2 && abs(e.pos[1] - S.L) < 2.5) { fx += (x - e.pos[0]) / (d + .1); fz += (z - e.pos[2]) / (d + .1) } }
    for (const h of lights) { if (h.lt.k != 'flash' || !h.ld || h.ld[1] > -.05) continue; const k = (h.lp[1] - S.L) / -h.ld[1], bx = h.lp[0] + h.ld[0] * k, bz = h.lp[2] + h.ld[2] * k, d = hypot(bx - x, bz - z); if (k < 16 && d < 1.3) { fx += (x - bx) / (d + .1); fz += (z - bz) / (d + .1) } }
    if ((fx || fz) && t - f.fr > .5) { const l = hypot(fx, fz) || 1, a = atan2(fx / l, fz / l) + (h3(t * 9 | 0, f.k, 2) - .5) * 1.6; for (const D of [3.4, 2, 1]) { const X = x + sin(a) * D, Z = z + cos(a) * D, w = waterInfo(X, Z); if (w && w.d > .2) { f.tx = X - hx; f.tz = Z - hz; break } } f.fr = t; waterDisturb(x, z, .22, .16) }
    if (t - f.fr > 7 + f.k * 2) f.tx = f.tz = 0;
    const q = t - f.fr < 1.5 ? 7 : .7, ox = f.ox, oz = f.oz; f.ox = damp(f.ox, f.tx, q, dt); f.oz = damp(f.oz, f.tz, q, dt); const vx = f.ox - ox, vz = f.oz - oz, v = hypot(vx, vz) / max(dt, .001), w = waterInfo(x, z); if (!w || w.d < .12) continue;
    const yaw = v > .15 ? atan2(vx, vz) : S.yaw + .15 * sin(t * .4 + f.k); f.yw = f.yw == null ? yaw : f.yw + wrapA(yaw - f.yw) * (1 - exp(-8 * dt)); f.ph += dt * (5 + S.sp * 5 + v * 8);
    wlfPut('fish', [x, w.L - clamp(w.d - .14, .12, .7), z], f.s, wlfQ(f.yw, 0), 0, 0, f.ph, 1);
  }
  /* now and then one jumps: every pond has its own rhythm */
  PONDS.forEach((P, k) => { if (hypot(P.x - cam[0], P.z - cam[2]) > 75) return; const sd = WIL.seed & 1023, n = 38 + 40 * h3(k, 3, 77 + sd), c = floor(t / n), u = t - c * n - h3(c, k, 78 + sd) * (n - 3), a = h3(c, k, 79 + sd) * TAU, r = P.R * .45 * h3(c, k, 80 + sd), x = P.x + sin(a) * r, z = P.z + cos(a) * r, w = waterInfo(x, z); if (u < 0 || u > .9 || !w || w.d < .3 || wlfNear(x, z, 7)) return; const J = WLF.jump || (WLF.jump = {}), T = .62, L = w.L, h = 4 * .5 * (u / T) * (1 - u / T), l = (u / T - .5) * .9, px = x + sin(a * 3) * l, pz = z + cos(a * 3) * l;
    if (J[k] != c) { J[k] = c; waterSplash(px, L, pz, .28); sfx('plop', [px, L, pz], .7); noiseMade([px, L, pz], 18, 'splash', {g: 'fish'}) } if (u < T) wlfPut('fish', [px, L + h - .05, pz], .34, wlfQ(a * 3, atan2(1 - 2 * u / T, .55), .5), 0, 0, t * 26, 1.2); else if (J[k + 'e'] != c) { J[k + 'e'] = c; waterSplash(px, L, pz, .5); sfx('plop', [px, L, pz], 1) } });
  /* frogs */
  for (const f of WLF.frogs) {
    const d = hypot(f.x - cam[0], f.z - cam[2]); if (d > 60) continue;
    if (wlfNear(f.x, f.z, 13)) f.q = t; const scare = wlfNear(f.x, f.z, 3.4);
    if (scare && t > f.gone) { if (!f.j) f.j = t }
    if (f.j) {/* one long jump into the water */const u = (t - f.j) / .42; if (u < 0) f.j = 0; else if (u >= 1) { f.gone = t + 45; f.j = 0; const L = waterAt(f.wx, f.wz); if (L != null && d < 40) { waterSplash(f.wx, L, f.wz, .3); sfx('plop', [f.wx, L, f.wz], .8); noiseMade([f.wx, L, f.wz], 12, 'splash', {g: 'frog' + f.k}) } } else if (d < 26) wlfPut('frog', [lerp(f.x, f.wx, u), f.y + .5 * u * (1 - u) * 2.2, lerp(f.z, f.wz, u)], .085, wlfQ(f.a, .5 - u), 0, 0, 0, 1); continue }
    if (t < f.gone) continue; if (d < 26) wlfPut('frog', [f.x, f.y, f.z], .075 + .02 * h3(f.i, f.k, 4), wlfQ(f.a, .12), 0, 0, 0, 1);
    const n = 2.6 + 2.4 * h3(f.i, f.k, 6), c = floor((t + f.i) / n); if (f.c != c) { f.c = c; if (t - f.q > 9 && !wilHush([f.x, 0, f.z]) && wilCalm(cam) < .3 && h3(floor(t / 23), f.k, 9 + (WIL.seed & 1023)) < .5 && h3(c, f.i, 10 + (WIL.seed & 1023)) < .5) sfx(f.i % 3 ? 'frog' : 'frogb', [f.x, f.y, f.z], .8) }
  }
}
/* far voices. The whole night's calls are drawn up at its start from the seed: other hours every night, the same for everyone
   in it, and long stretches with nothing at all. The owl hoots a few times and is then quiet for minutes */
/* (a game without an end, like the open woods, is drawn up twenty minutes at a time, each stretch from the seed and its number) */
const WLF_SPAN = 1200, wlfStale = () => !WLF.calls || G.inf && floor(G.t / WLF_SPAN) != WLF.cn;
function wlfCalls() {
  const cn = WLF.cn = G.inf ? floor(G.t / WLF_SPAN) : 0, r = rng((WIL.seed ^ 0x5bd1e995 ^ cn * 7919) >>> 0), len = G.inf ? WLF_SPAN : G.len || 900, L = [], u = (a, b) => a + (b - a) * r();
  for (let t = u(70, 260); t < len; t += u(190, 480)) L.push({t, k: 'coyote', a: r() * TAU, n: u(140, 190)});
  for (let t = u(60, 300); t < len; t += u(180, 460)) L.push({t, k: 'fox', a: r() * TAU, n: u(100, 140)});
  for (let t = u(35, 170); t < len; t += u(110, 290)) for (let i = 0, n = 1 + floor(r() * 2.6), w = 0; i < n; i++, w += u(9, 17)) L.push({t: t + w, k: 'owl'});
  /* crows go home across the sunset, in the film before the night (92: it looks to -x), and cross over twice in the first light */
  WLF.crows = [[0, 0], [1, len * u(.935, .957)], [2, len * u(.962, .983)]].map(([k, t]) => ({k, t, a: r() * TAU, n: 4 + floor(r() * 6), q: Array.from({length: 12}, () => r()), c: null}));
  { const F = WLF.crows[0], s = F.a > PI ? 1 : -1; F.t = -23 - F.q[0]; F.a = -PI / 2 + s * (.55 + .3 * F.q[1]); F.c = [-60, terrainH(6, 1) + 11, (F.q[2] - .5) * 8] }
  /* the woods hold their breath: a few spells in which nothing calls, not even the insects */
  WLF.calm = []; for (let t = u(90, 240); t < len * .93; t += u(170, 330)) { const d = u(35, 95); WLF.calm.push([t, t + d]); t += d }
  if (G.inf) { WLF.crows = WLF.crows.slice(0, cn ? 0 : 1); const o = cn * WLF_SPAN; for (const c of L) c.t += o; for (const c of WLF.calm) { c[0] += o; c[1] += o } }
  WLF.calls = L.sort((a, b) => a.t - b.t); WLF.ci = 0;
}
/* how silent the animals are at a moment, 0..1. With weather (31-weather) its calm spells are theirs too */
function wilCalm(p) {
  if (typeof wxHush == 'function') return wxHush(p); let c = 0; for (const [a, b] of WLF.calm || []) c = max(c, smooth(a, a + 5, G.t) * smooth(b + 9, b, G.t)); return c;
}
/* silent as well while the creature is close */
function wlfVoices(dt, cam, t, dawn) {
  if (wlfStale()) wlfCalls(); const hush = max(wilHush(cam), wilCalm(cam));
  while (WLF.ci < WLF.calls.length && WLF.calls[WLF.ci].t <= t) {
    const c = WLF.calls[WLF.ci++]; if (G.phase != 'play' || t - c.t > 1.5 || hush > .3) continue;
    if (c.k == 'owl') { const O = WLF.owl; if (O && t > O.t + O.T && !wilHush(O.b) && !wlfNear(O.b[0], O.b[2], 12)) { sfx('owl', O.b, 1.15); noiseMade(O.b, 60, 'call', {g: 'owl'}) } continue }
    const g = WIL.g[2], q = c.k == 'fox' && g && g.awake && g.an[0].ok ? g.an[0].o : null, p = q ? [q.x, terrainH(q.x, q.z), q.z] : [cam[0] + sin(c.a) * c.n, cam[1] + 6, cam[2] + cos(c.a) * c.n]; sfx(c.k, p, 1); if (q) noiseMade(p, 70, 'call', {g: 2});
  }
  const song = G.phase == 'cut' ? 1 - smooth(2, 9, G.ct || 0) : G.phase == 'over' ? 0 : dawn; if (song > .1 && hush < .3 && random() < dt * (SEA.n ? .1 : .52) * song) sfx('song', [cam[0] + (random() - .5) * 60, cam[1] + 8 + random() * 6, cam[2] + (random() - .5) * 60], .5 + .5 * song);
}
/* fireflies over the wet grass by ponds, moths that circle a lit lamp: points of light, nothing else (called with the frame's lights) */
function wilSparks(cam, parts, LC) {
  if (SEA.n || !wilOn() || !WIL.s || env.dk < .4) return; const t = wlfNow(), n = Q === QUAL.low ? 5 : 12;
  PONDS.forEach((P, k) => { if (hypot(P.x - cam[0], P.z - cam[2]) > 60 + P.R) return; for (let i = 0; i < n; i++) { const r = q => h3(i, q, 60 + k), a = r(1) * TAU, R = P.R * (.95 + r(2) * .9), x = P.x + sin(a + sin(t * .05 + i) * .25) * R + sin(t * .4 + i * 2) * 1.2, z = P.z + cos(a + sin(t * .05 + i) * .25) * R + cos(t * .33 + i) * 1.2, u = frac(t * (.16 + r(3) * .08) + r(4)), g = smooth(0, .06, u) * smooth(.24, .10, u); if (g < .02) continue; const p = [x, max(terrainH(x, z), P.L || -99) + .5 + r(5) * 1.4 + u * 1.2, z], d = dist(p, cam); parts.push({p, s: .035 + d * .0032, t: 0, c: [.75 * g, 1.15 * g, .16 * g, 1]}) } });
  let m = Q === QUAL.low ? 3 : 8; for (const L of LC) { if (m <= 0) break; if (L.fl || L.d || L.c[0] < 12 || L.r < 30 || dist(L.p, cam) > 26) continue; for (let i = 0; i < 4 && m > 0; i++, m--) { const w = T0 * (2.1 + i * .37) + i * 9, R = .28 + .22 * sin(w * .37 + i), p = add(L.p, [sin(w) * R + .1 * sin(w * 3.7), .1 + .25 * sin(w * 1.31 + i), cos(w * 1.13) * R]); parts.push({p, s: .016 + .006 * sin(T0 * 60 + i), t: 2, c: [.8, .62, .4, .9]}) } }
}

/* --- drawing --- */
function wilSmallDraw(VP, LU) {
  if (!WLF.P || !WLF.N || !WLF.list) return;
  let A = WLF.A, n = 0; const at = []; if (WLF.N * 12 > A.length) A = WLF.A = new Float32Array(WLF.N * 18);
  for (const k in WLF.list) { const l = WLF.list[k]; at.push([k, n, l.length / 12]); A.set(l, n * 12); n += l.length / 12 }
  gl.bindBuffer(gl.ARRAY_BUFFER, WLF.ib); gl.bufferData(gl.ARRAY_BUFFER, A.subarray(0, n * 12), gl.DYNAMIC_DRAW);
  gl.useProgram(WLF.P.p); setU(WLF.P, LU); setU(WLF.P, {uVP: VP});
  for (const [k, o, c] of at) { const m = WLF.m[k]; if (!m) continue; gl.bindVertexArray(m.va); for (let j = 0; j < 3; j++) gl.vertexAttribPointer(4 + j, 4, gl.FLOAT, false, 48, o * 48 + j * 16); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, c); ST.dc++; ST.tri += m.n / 3 * c }
  gl.bindVertexArray(null);
}
/* warm birds in the creature's heat sight */
function wilSmallHeat(glow) { const l = WLF.list || {}; if (WLF.sit) glow(add(WLF.sit.p, [0, .24, 0]), .24, .5); for (const k of ['owlf', 'bird', 'crow', 'bat']) if (l[k]) for (let i = 0; i < l[k].length; i += 12) glow([l[k][i], l[k][i + 1], l[k][i + 2]], k == 'bat' || k == 'bird' ? .10 : .16, .5) }

/* --- the host's part --- */
function wilLifeHost(E, loud) {
  E = E.map(skinNow); const T = G.t, H = E.filter(e => !e.mon); if (!H.length) return;
  /* birds: somebody runs under a roost, or a gun goes off near one. A tree in twenty is one, each only once a night */
  const roost = (x, z, R) => { let b = null, bd = R; for (const [a, c] of R > 12 ? [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]] : [[0, 0]]) treesNear(x + a, z + c, t => { if (t.H < 8 || TREES[t.sp].dead || hsh(t.i, t.j, 401) > .05) return; const d = hypot(t.x - x, t.z - z), id = t.i + '_' + t.j; if (d < bd && !WLF.used.includes(id)) { bd = d; b = t } }); return b };
  const go = (t, x, z, e) => { WLF.used.push(t.i + '_' + t.j); WLF.bT = T + 14; const crow = hsh(t.i, t.j, 402) < .25; emit('wl', {i: 21, r: [r2(T), round(t.x * 10), round((t.y + min(t.H * .62, 11)) * 10), round(t.z * 10), round(atan2(t.x - x, t.z - z) * 100), crow ? 5 : 9 + floor(hsh(t.i, t.j, 403) * 8), crow ? 1 : 0, e ? e.id : -1]}) };
  if (T > (WLF.bT || 0)) { for (const e of E) { const v = hypot(e.vel[0], e.vel[2]); if (v < (e.mon ? 3 : 3.6)) continue; const t = roost(e.pos[0], e.pos[2], e.mon ? 6 : 4.5); if (t) { go(t, e.pos[0], e.pos[2], e); break } } for (const q of loud) if (q.r > 60 && T > (WLF.bT || 0)) { const t = roost(q.p[0], q.p[2], 26); if (t) go(t, q.p[0], q.p[2]) } }
  /* the owl: leaves when somebody comes close, and turns up again near people later */
  const O = WLF.owl; let scared = 0, far = 1; if (O) { if (T < O.t + O.T) return; for (const e of E) { const d = dist(e.pos, O.b), v = hypot(e.vel[0], e.vel[2]); if (d < (e.mon ? 24 : v > 3 ? 15 : e.crouch ? 6 : 8.5)) scared = e; if (d < 70) far = 0 } for (const q of loud) if (dist(q.p, O.b) < q.r * .6) scared = scared || {pos: q.p} }
  if (!scared && !(far && T > WLF.oT)) return; WLF.oT = T + 25 + random() * 40;
  const c = scared ? O.b : H[floor(random() * H.length)].pos, P = wlfPerch(c, scared ? 24 : 14, scared ? 70 : 42, E); if (!P) return;
  const a = scared ? O.b : add(P.p, [(random() - .5) * 50, 9, (random() - .5) * 50]), k = v => round(v * 10); emit('wl', {i: 20, r: [r2(T), ...a.map(k), ...P.p.map(k), round(P.y * 100)]});
}
/* a dead limb or the broken top of a snag r0..r1 metres away, not next to anybody */
function wlfPerch(c, r0, r1, E) {
  for (let k = 0; k < 14; k++) {
    const a = random() * TAU, r = lerp(r0, r1, random()), x = c[0] + sin(a) * r, z = c[2] + cos(a) * r; let p = null, y = 0;
    treesNear(x, z, t => { if (!p && TREES[t.sp].dead == 2 && t.H > 2.2 && t.H < 9) { const K = trunkOf(t), n = K.p.length - 1; p = add(K.p[n], [0, -.03, 0]) } });
    if (!p) { const b = branchesNear([x, terrainH(x, z) + 2, z], 7).filter(b => b.kind == 'branch' && b.dir[1] < .35 && b.len > 1).sort((a, b) => b.pos[1] - a.pos[1])[0]; if (b) p = branchTop(b, .42) }
    if (!p || E.some(e => dist(e.pos, p) < 13)) continue; const e = E[0]; y = atan2(e.pos[0] - p[0], e.pos[2] - p[2]) + (random() - .5) * 1.4; return {p, y};
  }
  return null;
}
/* the perched owl's two bones (its mesh is with the big animals' in wild.bin, drawn by wilDraw): the head turns on the neck */
function wlfSit(O) {
  const B = WLF.sb || (WLF.sb = new Float32Array(WBN.N * 12)), put = (b, y, c) => { const s = sin(y), k = cos(y), q = b * 12, r = WLF.bob || 0; B.set([k, 0, s, O.b[0] - k * c[0] - s * c[2] + c[3], 0, 1, 0, O.b[1] + r * c[4], -s, 0, k, O.b[2] + s * c[0] - k * c[2] + c[5]], q) };
  WLF.bob = .012 * smooth(.8, 1, sin(T0 * .9)); const n = .012; put(0, O.y, [0, 0, 0, 0, 0, 0]); put(WBN.head, O.y + O.h, [0, 0, n, sin(O.y) * n, 1, cos(O.y) * n]); return B;
}
/* what the host said about them (from wilEvent) */
function wilSmallEvent(e) {
  const r = e.r; if (e.i == 20) { const O = WLF.owl; wilOwl(r); if (O) WLF.owl.h = O.h; return }
  if (e.i == 21) { const B = {t: r[0], p: [r[1] / 10, r[2] / 10, r[3] / 10], a: r[4] / 100, n: r[5], c: r[6], s: (r[1] & 255) + (r[3] & 255)}; WLF.burst.push(B); sfx('burstb', B.p, B.c ? 1.1 : .9); if (B.c) sfx('caw', B.p, 1); noiseMade(B.p, 75, 'fright', {g: 'birds' + r[1], by: r[7]}) }
}
/* sounds of the group's news: the deer's blow as it bolts, a fox's bark */
function wilCue(i, r, o) {
  if (r.m != 1 || o && o.n == r.n) return; const k = WILS[i].k, p = [r.x[0] / 10, 0, r.x[1] / 10]; p[1] = terrainH(p[0], p[2]); noiseMade(p, WILD_LOUD[k][2], 'fright', {g: i, by: r.w >= 0 || r.w < -1 ? r.w : null});
  if (r.k) sfx('rustle', p, .7, {k: 'amb'}); if (k == 'deer') sfx('blow', p, 1); else if (k == 'fox' && h3(r.n, 3, 9) < .4) sfx('fox', p, .7); else if (k == 'coon') sfx('chitter', p, .8);
}
/* hooves and paws as they land */
function wilSteps(q, R, d, flee) {
  const deer = q.c.k == 'deer'; if (!deer && (d > 16 || !flee)) return;
  for (let k = 0; k < 4; k++) { const f = R.feet[k]; if (f.hit !== R.t || f.sw || f.hs === f.hit) continue; f.hs = f.hit; if (deer && flee) sfx('hoof', [f.x, f.y, f.z], .9); else if (deer && d < 24 && q.o.v > .2) sfx('rustle', [f.x, f.y, f.z], .16, {k: 'amb'}); else if (!deer && k % 2) sfx('rustle', [f.x, f.y, f.z], .3, {k: 'amb'}) }
}
