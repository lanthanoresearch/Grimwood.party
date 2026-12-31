/* ===== Footprints and tracks in the snow (winter only: 19-season) =====
   Whoever and whatever moves over snow leaves its mark: boots, bare feet, the creature's feet and the hands it runs on,
   hoofs, paws, the trough of somebody crawling or dragged, the shape of a fall, blood. Every page makes them from the
   movement it already gets, by the same rules, so everyone sees the same trails; whoever joins late gets the newest from
   the host (trkPack). Falling snow fills them: how deep one still is follows from how much has fallen since, out of the
   night's weather table, the same on every page.
   A fixed ring of TRK.N marks (oldest go first), drawn from straight above into two pictures that travel with the camera:
   a fine one round you (3 cm a pixel) and a coarse one for trails seen from afar. The ground's shader (20d snowGround)
   reads them as dents: real slopes that catch the light, never a patch of colour. */
const TRK = {N: 12000, A: null, n: 0, up: 0, near: null, far: null, P: null, cum: null, cumT: null, last: new Map()};
/* kinds of marks */
const TK = {boot: 0, bare: 1, claw: 2, hand: 3, drag: 4, fall: 5, hoof: 6, paw: 7, knee: 8, drop: 9};
function trkReset() { TRK.n = TRK.up = 0; TRK.cum = TRK.cumT = null; TRK.last.clear(); for (const m of [TRK.near, TRK.far]) if (m) m.c = null }

/* metres of new snow since the night began: 10 cm in four minutes of blizzard */
function snowFell(t) {
  const W = WXN.T; if (WXN.force) return (WXN.force.sn || 0) * .00042 * t; if (!W) return 0;
  if (TRK.cumT !== W) { TRK.cumT = W; const n = W.length / WXK | 0, C = TRK.cum = new Float32Array(n + 1); for (let i = 0; i < n; i++) C[i + 1] = C[i] + W[i * WXK + 9] * WXT * .00042 }
  const C = TRK.cum, n = C.length - 1, u = max(0, t) / WXT, k = floor(u / n), i = floor(u - k * n), f = u - floor(u); return k * C[n] + lerp(C[i], C[min(n, i + 1)], f);
}
/* one mark: where, which way it points, its kind (negative side: the left foot), half its length in metres (1 = as the kind is), how deep,
   blood on it 0..1 */
function trkAdd(x, z, yaw, kind, side, size, dep, blood, fell) {
  if (!TRK.A) TRK.A = new Float32Array(TRK.N * 8);
  TRK.A.set([x, z, yaw, kind * 2 + (side < 0 ? 1 : 0), size, dep, fell ?? snowFell(G.t), blood || 0], TRK.n % TRK.N * 8); TRK.n++;
}
/* how deep the newest snow still leaves mark i */
const trkLeft = i => { const A = TRK.A, o = i * 8; return max(0, A[o + 5] - .9 * max(0, snowFell(G.t) - A[o + 6])) };

/* ---------- who leaves them ---------- */
/* what someone treads with; bare feet and a missing boot show */
const trkSole = e => e.mon ? TK.claw : e.ap && e.ap.bf ? TK.bare : TK.boot;
const trkBleeds = e => e.mon ? 0 : clamp((e.wound ? e.wound.reduce((a, b) => a + b, 0) : 0) * .6 + (lifeSeen(e) < 35 && e.state != 'ok' ? .4 : 0));
const trkGrounded = (e, x, y, z) => y - terrainH(x, z) < .3;
/* each frame, for every person and creature on this page, after their legs have moved (85 frame) */
function trkStep(dt) {
  if (SEA.n != WINTER || !(dt > 0) || G.phase != 'play' && G.phase != 'over') return;
  for (const e0 of G.ents) { const e = skinNow(e0);/* a person's prints from a person's feet (53e) */
    if (e.out || e.away || !e.rig || !e.rig.w || e.climb || e.tree || e.state == 'seat') continue; const R = e.rig, p = e.pos;
    let S = TRK.last.get(e.id); if (!S || S.r !== R || hypot(p[0] - S.x, p[2] - S.z) > 6) { TRK.last.set(e.id, S = {r: R, x: p[0], z: p[2], f: [1, 1], h: [1, 1], st: e.state, d: 0, dn: 1}); continue }
    const lying = e.state != 'ok' && e.state != 'kill' && e.state != 'hold' && !(e.state == 'held'), low = lying || e.prone, bl = trkBleeds(e), k = e.mon ? 1 : sizeOf(e);
    if (low) {
      /* crawling, dragged or sliding: one long trough; and where they went down, the shape of the body */
      const q = R.w.pel || p, d = hypot(q[0] - S.x, q[2] - S.z), dep = snowQ(q[0], q[2]);
      if (!S.dn && e.ground !== false && trkGrounded(e, q[0], q[1] - .5, q[2])) { S.dn = 1; S.x = q[0]; S.z = q[2]; const h = R.w.hea || q; if (dep > .03) trkAdd((q[0] + h[0]) / 2, (q[2] + h[2]) / 2, atan2(h[0] - q[0], h[2] - q[2]), TK.fall, 1, e.mon ? 1.6 : k, dep * .8, bl) }
      else if (S.dn && d > .42 && trkGrounded(e, q[0], q[1] - .5, q[2])) { if (dep > .02) trkAdd((q[0] + S.x) / 2, (q[2] + S.z) / 2, atan2(q[0] - S.x, q[2] - S.z), TK.drag, ++S.d & 1 ? 1 : -1, e.mon ? 1.7 : k, dep * .7, max(bl, e.state == 'ok' ? 0 : .25 * (e.gore || 0))); S.x = q[0]; S.z = q[2] }
      /* a body rolls and slides a little before it lies still: its shape is pressed in where it came to rest, too */
      if (S.dn && lying) {
        const h = R.w.hea || q, x = (q[0] + h[0]) / 2, z = (q[2] + h[2]) / 2, a = atan2(h[0] - q[0], h[2] - q[2]); S.rt = S.mx != null && hypot(x - S.mx, z - S.mz) < .15 * dt + .002 ? (S.rt || 0) + dt : 0; S.mx = x; S.mz = z;
        if (S.rt > .5 && !S.rs) { S.rs = 1; const g = snowQ(x, z); if (g > .03 && trkGrounded(e, q[0], q[1] - .5, q[2])) trkAdd(x, z, a, TK.fall, 1, e.mon ? 1.6 : k, g * .8, bl) } else if (S.rt == 0 && S.rs && d > .3) S.rs = 0;
      }
      continue;
    }
    S.dn = S.rs = 0; S.x = p[0]; S.z = p[2]; if (!e.ground || !trkGrounded(e, p[0], p[1], p[2])) { S.f[0] = S.f[1] = S.h[0] = S.h[1] = 0; continue }
    for (let i = 0; i < 2; i++) {
      /* where the foot really is, from the drawn bones (the rig plans its steps in its own scale) */
      const F = R.ft[i], on = F.s < 0 && !F.air, W = R.w, c = i ? 'R' : 'L', a = W['an' + c], b = W['ba' + c]; if (on && !S.f[i] && a && b) { const x = lerp(a[0], b[0], .5), z = lerp(a[2], b[2], .5), q = hypot(x - p[0], z - p[2]) < 2.5 ? snowQ(x, z) : 0; if (q > .018) trkAdd(x, z, atan2(b[0] - a[0], b[2] - a[2]), trkSole(e), i ? 1 : -1, isShrike(e) ? .68 : k, q * (e.mon ? 1 : .86), bl * (i ? 1 : .5)) } S.f[i] = on ? 1 : 0;
      if (e.mon && R.quad > .5) { const H = R.hd[i], hn = H.s < 0; if (hn && !S.h[i] && W['ha' + c]) { const h = W['ha' + c], q = hypot(h[0] - p[0], h[2] - p[2]) < 3 ? snowQ(h[0], h[2]) : 0; if (q > .018) trkAdd(h[0], h[2], e.yaw, TK.hand, i ? 1 : -1, isShrike(e) ? .6 : 1, q * .9, clamp((e.gore || 0) * .3)) } S.h[i] = hn ? 1 : 0 }
    }
  }
  /* a thing thrown or dropped sinks in where it lands */
  for (const i of G.items) if (i.fly) i.trf = 1; else if (i.trf) { i.trf = 0; const q = i.p && i.p[1] - terrainH(i.p[0], i.p[2]) < .4 ? snowQ(i.p[0], i.p[2]) : 0; if (q > .03) trkAdd(i.p[0], i.p[2], i.y || 0, TK.knee, 1, .8, q * .6, 0) }
  /* the animals near you (34c): a line of hoof or paw prints, one side and then the other */
  for (const g of WIL.g) if (g && g.awake) for (const q of g.an) {
    if (!q.ok || !q.o || q.d > 70) continue; const o = q.o, d = q.tx == null ? 9 : hypot(o.x - q.tx, o.z - q.tz), hoof = q.c.k == 'deer', st = q.c.k == 'rabbit' ? .3 : hoof ? .42 : .26;
    if (d > 4) { q.tx = o.x; q.tz = o.z; continue } if (d < st) continue;
    const a = atan2(o.x - q.tx, o.z - q.tz), s = (q.ts = -(q.ts || 1)), w = (hoof ? .1 : .055) * s, x = o.x + cos(a) * w, z = o.z - sin(a) * w, h = snowQ(x, z); q.tx = o.x; q.tz = o.z;
    if (h > .02) trkAdd(x, z, a, hoof ? TK.hoof : TK.paw, s, (hoof ? 1 : q.c.k == 'rabbit' ? .7 : 1) * (q.c.sc || 1), h * .6, 0);
  }
}

/* ---------- for whoever joins late: the newest 2500, 10 bytes each ---------- */
function trkPack() {
  if (SEA.n != WINTER || !TRK.A || !TRK.n) return 0; const n = min(TRK.n, TRK.N, 2500), B = new Uint8Array(n * 10), V = new DataView(B.buffer), now = snowFell(G.t); let m = 0;
  for (let j = TRK.n - n; j < TRK.n; j++) { const i = j % TRK.N, o = i * 8, A = TRK.A; if (trkLeft(i) < .01) continue; const q = m++ * 10;
    V.setInt16(q, round(A[o] * 32)); V.setInt16(q + 2, round(A[o + 1] * 32)); B[q + 4] = round(frac(A[o + 2] / TAU) * 256); B[q + 5] = A[o + 3]; B[q + 6] = clamp(A[o + 4] * 60, 0, 255); B[q + 7] = clamp(A[o + 5] * 400, 0, 255); B[q + 8] = clamp((now - A[o + 6]) * 600, 0, 255); B[q + 9] = A[o + 7] * 255 }
  let s = ''; for (let i = 0; i < m * 10; i += 4000) s += String.fromCharCode(...B.subarray(i, min(m * 10, i + 4000))); return btoa(s);
}
function trkUnpack(s) {
  if (SEA.n != WINTER || typeof s != 'string') return; let b; try { b = atob(s) } catch (e) { return } const now = snowFell(G.t), V = new DataView(Uint8Array.from(b, c => c.charCodeAt(0)).buffer);
  for (let q = 0; q + 10 <= min(b.length, 25000); q += 10) trkAdd(V.getInt16(q) / 32, V.getInt16(q + 2) / 32, V.getUint8(q + 4) / 256 * TAU, min(V.getUint8(q + 5), 19), 1, V.getUint8(q + 6) / 60, V.getUint8(q + 7) / 400, V.getUint8(q + 9) / 255, now - V.getUint8(q + 8) / 600), TRK.A[(TRK.n - 1) % TRK.N * 8 + 3] = min(V.getUint8(q + 5), 19);
}

/* ---------- drawing them into the two pictures ---------- */
/* r how deep (0.4 m = 1), g the raised edge, b blood, a how trodden. MAX blending: the order never matters */
const TRK_VS = `layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform vec4 uW;uniform float uNow,uC;out vec2 q;flat out vec4 k;flat out float gK;
const vec2 SZ[10]=vec2[](vec2(.12,.23),vec2(.12,.22),vec2(.27,.38),vec2(.27,.34),vec2(.52,.52),vec2(.62,1.15),vec2(.09,.10),vec2(.08,.09),vec2(.16,.18),vec2(.10,.10));
void main(){float kd=floor(a0.w*.5+.01),sd=a0.w-kd*2.>.5?-1.:1.,left=max(0.,a1.y-.9*max(0.,uNow-a1.z));vec2 s=SZ[int(kd)]*a1.x;float g=1.;if(uC>0.){s=max(s*1.15,vec2(.42));g=1.+(uC*.75+.3)/min(s.x,s.y);}
 vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c*(uC>0.?vec2(g):s/a1.x);vec2 l=c*s*g;float C=cos(a0.z),S=sin(a0.z);vec2 p=a0.xy+vec2(l.x*C+l.y*S,-l.x*S+l.y*C);q.x*=sd;k=vec4(left/.4,a1.w,a0.x,a0.y);gK=kd;
 vec2 n=(p-uW.xy)/uW.z*2.;gl_Position=left>.004||a1.w>.02&&left>.001?vec4(n,0.,1.):vec4(2.,2.,2.,1.);}`;
/* every kind as a distance to its outline (metres, below 0 inside) and how deep each part of it goes */
const TRK_FS = `in vec2 q;flat in vec4 k;flat in float gK;uniform float uC;uniform sampler2D uNo;out vec4 o;
float el(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return(length(d)-1.)*min(r.x,r.y);}
float cp(vec2 p,vec2 a,vec2 b,float r){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-r;}
void main(){
 if(uC>0.){float r=smoothstep(1.,.25,length(q));/* green: something is near here. Where it is not, the ground does not look at the fine picture at all */o=vec4(k.x*r*.6,1.,k.y*r,r*min(1.,k.x*4.));return;}
 vec2 p=q;float n=texture(uNo,(p+k.zw)*3.1).g-.5,n2=texture(uNo,(p+k.zw)*.9).r-.5,d=9.,h=1.;p+=n*.012;int K=int(gK);
 if(K==0){d=min(el(p,vec2(.004,.055),vec2(.052,.105)),el(p,vec2(-.002,-.10),vec2(.038,.045)));d=min(d,cp(p,vec2(0.,-.08),vec2(0.,.02),.030));float t=abs(fract(p.y*42.+.2*sin(p.x*90.))-.5)*2.;h=.86+.14*smoothstep(.25,.6,t)*step(-.055,p.y)+.05*step(p.y,-.055);}
 else if(K==1){d=min(el(p,vec2(.006,.045),vec2(.044,.062)),el(p,vec2(0.,-.095),vec2(.030,.036)));d=min(d,cp(p,vec2(.014,-.08),vec2(.018,.02),.022));h=.92;for(int i=0;i<5;i++){float f=float(i);float t=el(p,vec2(-.030+f*.0165,.128-.0052*f*f*.55+(i==0?-.004:0.)),vec2(.0125-.0014*f,.016-.0014*f));d=min(d,t);}}
 else if(K==2){d=el(p,vec2(0.,-.02),vec2(.105,.16));d=min(d,el(p,vec2(0.,-.17),vec2(.07,.08)));h=.9;for(int i=0;i<4;i++){float a=(float(i)-1.5)*.34;vec2 e=vec2(sin(a),cos(a));d=min(d,cp(p,e*.10,e*.235,.034));float c=cp(p,e*.25,e*.33,.011);if(c<d){d=c;h=.55;}}}
 else if(K==3){d=el(p,vec2(0.,-.06),vec2(.085,.085));h=.8;for(int i=0;i<4;i++){float a=(float(i)-1.5)*.30-.05;vec2 e=vec2(sin(a),cos(a));d=min(d,cp(p,vec2(0.,-.04)+e*.06,vec2(0.,-.04)+e*.27,.019));}d=min(d,cp(p,vec2(-.05,-.08),vec2(-.17,.0),.022));}
 else if(K==4){float w=.23+.06*n2;d=abs(p.x)-w;d=max(d,abs(p.y)-.44+.1*n);h=.62+.38*smoothstep(.22,.05,abs(p.x))+.25*n2;}
 else if(K==5){d=min(el(p,vec2(0.,.05),vec2(.30,.55)),el(p,vec2(.0,.74),vec2(.13,.15)));d=min(d,min(cp(p,vec2(.2,.35),vec2(.44,-.05),.075),cp(p,vec2(-.2,.35),vec2(-.40,.62),.075)));d=min(d,min(cp(p,vec2(.12,-.4),vec2(.20,-1.),.10),cp(p,vec2(-.12,-.4),vec2(-.16,-.98),.10)));d+=n2*.06;h=.75+.3*n2;}
 else if(K==6){d=min(el(p,vec2(.017,.0),vec2(.015,.040)),el(p,vec2(-.017,.0),vec2(.015,.040)));}
 else if(K==7){d=el(p,vec2(0.,-.016),vec2(.021,.018));for(int i=0;i<4;i++){float a=(float(i)-1.5)*.42;d=min(d,el(p,vec2(sin(a)*.042,cos(a)*.036-.004),vec2(.0095,.013)));}}
 else if(K==8){d=el(p,vec2(0.),vec2(.10,.13));h=.8;}
 else{d=el(p,vec2(0.),vec2(.05))+n*.05;h=0.;}
 /* deep prints open wider at the top, and push up a crumbly edge */
 float w=.010+.045*k.x,i=smoothstep(w,-w*.6,d),g=smoothstep(.055+.05*k.x,.0,abs(d-w*1.2-.012))*(.55+n*1.3)*(K==9?0.:1.);
 vec2 e=abs(q)/vec2(K==4?.52:K==5?.62:.27,K==4?.52:K==5?1.15:.38);float b=k.y*smoothstep(.03,-.03,d-.05*n2-.02*k.y+.02)*(.65+n*1.2);
 o=vec4(k.x*h*i,clamp(g*min(1.,k.x*5.)*(1.-i),0.,1.),clamp(b,0.,1.),i*min(1.,k.x*6.));}`;
function trkMap(N, W, step) { const t = tex2(N, N, gl.RGBA8, {}); return {t, f: fbo([t]), N, W, step, c: null, n: 0, at: 0} }
/* once a frame before the ground is drawn: usually only the new marks go in; all of them when the picture moves on or
   some snow has fallen in them */
function trkDraw(cam) {
  const low = Q === QUAL.low; if (TRK.q !== Q) { for (const m of [TRK.near, TRK.far]) if (m) { gl.deleteTexture(m.t); gl.deleteFramebuffer(m.f) } TRK.q = Q; TRK.near = low ? trkMap(512, 24, 3) : trkMap(1024, 32, 2); TRK.far = trkMap(low ? 256 : 512, 160, 10) }
  if (!TRK.A) return; if (!TRK.P) { TRK.P = prog(TRK_VS, TRK_FS); TRK.b = gl.createBuffer(); TRK.va = gl.createVertexArray(); gl.bindVertexArray(TRK.va); gl.bindBuffer(gl.ARRAY_BUFFER, TRK.b); gl.bufferData(gl.ARRAY_BUFFER, TRK.A.byteLength, gl.DYNAMIC_DRAW); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1) } gl.bindVertexArray(null) }
  const N = TRK.N, fell = snowFell(G.t);
  if (TRK.up < TRK.n) { gl.bindBuffer(gl.ARRAY_BUFFER, TRK.b); let a = max(TRK.up, TRK.n - N); while (a < TRK.n) { const i = a % N, m = min(N - i, TRK.n - a); gl.bufferSubData(gl.ARRAY_BUFFER, i * 32, TRK.A, i * 8, m * 8); a += m } TRK.up = TRK.n }
  let on = 0;
  for (const m of [TRK.near, TRK.far]) {
    const x = round(cam[0] / m.step) * m.step, z = round(cam[2] / m.step) * m.step, all = !m.c || m.c[0] != x || m.c[1] != z || abs(fell - m.fl) > .003 || TRK.n - m.n > N; if (!all && m.n == TRK.n) continue;
    if (!on) { on = 1; gl.useProgram(TRK.P.p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.MAX); gl.bindVertexArray(TRK.va); gl.bindBuffer(gl.ARRAY_BUFFER, TRK.b) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.N, m.N); if (all) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); m.c = [x, z]; m.fl = fell; m.n = max(0, TRK.n - N) }
    setU(TRK.P, {uW: [x, z, m.W, 0], uNow: m.fl, uC: m === TRK.far ? m.W / m.N : 0/* how big a pixel of the coarse one is, m */, uNo: T(TNoise, 2)});
    while (m.n < TRK.n) { const i = m.n % N, c = min(N - i, TRK.n - m.n); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, i * 32); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, i * 32 + 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c); m.n += c; ST.dc++ }
  }
  if (on) { gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null) }
}
/* what the ground's shader needs of them (its winter build only) */
const trkU = () => { const a = TRK.near, b = TRK.far, ok = TRK.A && a && a.c; return {uTk: T(ok ? a.t : TNoise, 10), uTf: T(ok && b.c ? b.t : TNoise, 11), uTw: ok ? [a.c[0], a.c[1], a.W, 1] : [0, 0, 1, 0], uTv: ok ? [b.c[0], b.c[1], b.W, a.W / a.N] : [0, 0, 1, .03]} };

/* ---------- for the game: is there a trail here that somebody can follow? ---------- */
/* the newest marks of person or creature `kind` test within R of p, newer than `than`; [x, z, number, yaw]; walks the ring back from the newest */
function trkFind(p, R, test, back = 2500) {
  if (!TRK.A) return null; const A = TRK.A; let b = null, bd = R * R;
  for (let j = TRK.n - 1, e = max(0, TRK.n - min(back, TRK.N)); j >= e; j--) { const o = j % TRK.N * 8, dx = A[o] - p[0], dz = A[o + 1] - p[2], d = dx * dx + dz * dz; if (d < bd && test(A[o + 3] >> 1) && trkLeft(j % TRK.N) > .02) { bd = d; b = j } }
  return b == null ? null : b;
}
