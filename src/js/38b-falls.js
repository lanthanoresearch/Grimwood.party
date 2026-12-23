/* ===== Waterfalls: where a river pours over the rim into the chasm =====
   Every river ends at the rim (35-rivers). From its lip the water leaves the land as a curtain: each row of the curtain
   mesh is one moment of the fall (t seconds after the lip), placed on the real ballistic path (out at the river's own
   speed, down at g) and kept off the cliff face where the rock reaches out under it. Because rows are moments of time,
   the shader moves its streaks by exactly t - time: water accelerates and stretches the way falling water does, with no
   scrolling texture and no resets. Near the lip it is a glassy tongue; within a second it is aerated white water, and
   further down it breaks into ragged strands and spray, then mist. Lit by the moon, the sky and any light nearby.
   buildFalls() is called from buildWater (38-water-pass); fallsPass() from waterPass. */

let FALLS = null;
function buildFalls() {
  if (FALLS) { gl.deleteVertexArray(FALLS.va); gl.deleteBuffer(FALLS.vb); gl.deleteBuffer(FALLS.ib); FALLS = null }
  const v = [], ix = [], parts = [], NU = 26;
  for (const Rv of RIVERS) {
    const n = Rv.n - 1;
    if (rimDist(Rv.X[n], Rv.Z[n]) < -8) continue;
    const L = Rv.L[n], D = max(.5, Rv.D[n]), a0 = atan2(Rv.Z[n], Rv.X[n]), Ln = rimLine().out, da = .3 / WORLD_R;
    const lip = a => { const c = cos(a), s = sin(a), r = rimR(c * WORLD_R, s * WORLD_R) + rimAt(Ln, a); return [c * r, s * r] };
    /* its mouth: the stretch of the broken lip (21c) that has water standing at it, whichever way the river comes to it */
    const wet = a => { const [x, z] = lip(a), k = 1 - .8 / hypot(x, z), l = waterAt(x * k, z * k); return l != null && l > hFeat(x * k, z * k, 1) - .02 };
    let am = null; for (let q = 0; q < 80 && am == null; q++) for (const g of [1, -1]) if (am == null && wet(a0 + g * q * da)) am = a0 + g * q * da;
    if (am == null) continue;
    let aA = am, aB = am; while (aA > am - 200 * da && wet(aA - da)) aA -= da; while (aB < am + 200 * da && wet(aB + da)) aB += da;
    aA -= da * .7; aB += da * .7;
    const P0 = lip((aA + aB) / 2), rl = hypot(P0[0], P0[1]), ux = P0[0] / rl, uz = P0[1] / rl, W = (aB - aA) * rl, tx = -uz, tz = ux;
    /* it leaves the way it was flowing, turned toward the drop */
    const [dx, , dz] = norm([Rv.TX[n] + ux * 1.1, 0, Rv.TZ[n] + uz * 1.1]);
    const lp = [], NC = NU; for (let j = 0; j <= NC; j++) lp.push(lip(lerp(aA, aB, j / NC)));
    const sm = lp.map((q, j) => { const A = lp[max(0, j - 1)], B = lp[min(NC, j + 1)]; return [(A[0] + 2 * q[0] + B[0]) / 4, (A[1] + 2 * q[1] + B[1]) / 4] }), mid = sm[NC >> 1];
    const v0 = clamp(Rv.V[n], 2.4, 4.2), T = 5.6, xs = [], ys = [], zs = [], i0 = ix.length;
    /* a river is as thick as it is deep: the top of the water flies furthest, what ran along the bed drops almost at once.
       Three sheets one behind the other, so from the side it is a body of water and not a sheet of glass */
    for (let sh = 2; sh >= 0; sh--) {
      const vs = v0 * [1, .7, .42][sh], y0 = L - D * [0, .34, .7][sh], b = v.length / 8, R = sh ? [] : [-6.5, -4.6, -3, -1.8, -.9, -.3].map(q => q / v0), NV = 38;
      for (let k = 0; k <= NV; k++) R.push(T * pow(k / NV, 1.8));
      for (const t of R) {
        const k = max(0, t) / T, tt = max(0, t), wt = W * (1 + .16 * tt), out = vs * t + .16 * tt * tt;
        for (let j = 0; j <= NU; j++) {
          const u = j / NU, lat = (u - .5) * (wt - W);
          let x = sm[j][0] + dx * out + tx * lat, z = sm[j][1] + dz * out + tz * lat;
          /* (the surface already sinks a little where it feels the edge) */
          const y = y0 + (t < 0 ? .035 : .035 - .1 * min(1, tt * 6)) - 4.905 * tt * tt, p = [x, y, z];
          if (tt > .1) { rimClear(p, .25 + .1 * (2 - sh)); x = p[0]; z = p[2] }
          v.push(x, y, z, u, t, wt, k, sh); xs.push(x); ys.push(y); zs.push(z);
        }
      }
      for (let k = 0; k < R.length - 1; k++) for (let j = 0; j < NU; j++) { const q = b + k * (NU + 1) + j; ix.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2) }
    }
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < xs.length; k++) { cx += xs[k]; cy += ys[k]; cz += zs[k] } cx /= xs.length; cy /= xs.length; cz /= xs.length;
    let r = 0; for (let k = 0; k < xs.length; k++) r = max(r, hypot(xs[k] - cx, ys[k] - cy, zs[k] - cz));
    /* the spray hangs round the upper fall: at the lip, some way down, and far below */
    const at = t => [mid[0] + dx * v0 * t, L - 4.905 * t * t, mid[1] + dz * v0 * t];
    parts.push({ o: i0, n: ix.length - i0, x: cx, y: cy, z: cz, r: r + 4, lip: at(0), dir: [dx, dz], W, T, D, v0, mist: [[...at(.55), .34, W], [...at(1.5), .7, W * 1.15], [...at(2.9), 1.3, W * 1.4]] });
  }
  if (!ix.length) return;
  const va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  FALLS = { va, vb, ib, parts };
}

const WFALLV = `layout(location=0)in vec3 aP;layout(location=1)in vec4 aU;layout(location=2)in float aH;uniform mat4 uVP;uniform vec3 uCam;out vec3 vP;out vec4 vU;out float vH;
void main(){vP=aP;vU=aU;vH=aH;gl_Position=uVP*vec4(aP,1.);/* it runs over the last of the river's own surface, waves and all: never cut by them */vec4 q=uVP*vec4(mix(aP,uCam,min(.05,.35/max(distance(aP,uCam),.1))*step(aU.y,.12)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`;
const WFALLF = `in vec3 vP;in vec4 vU;in float vH;out vec4 o;uniform sampler2D uWN,uSky;uniform vec2 uFD;uniform float uW,uV0;${LIT}
float hz(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
/* smooth 1D noise: a random value every unit, eased between */
float vn(float x,float s){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hz(vec2(i,s)),hz(vec2(i+1.,s)),f);}
/* Streaks of falling water. a: metres across the sheet as it left the lip (so streaks fan out as the sheet spreads),
   y: when this water left the lip (uTime - t), so every pattern rides down with its own water and stretches as it
   speeds up. Each column w metres wide has its own speed and rhythm; neighbouring columns blend, so nothing repeats. */
float streak(float a,float y,float w,float sd){float c=a/w-.5,ci=floor(c),cf=smoothstep(0.,1.,fract(c)),acc=0.;
 for(int k=0;k<2;k++){float id=ci+float(k),r=hz(vec2(id,sd)),q=y*(1.3+1.4*r)+r*37.;
  float v=vn(q,id+sd)*.62+vn(q*2.9+5.,id+sd+11.)*.38;acc+=v*(k==0?1.-cf:cf);}
 return acc;}
void main(){float u=vU.x,t=vU.y,wt=vU.z,k=vU.w,sh=vH;
 vec3 V=normalize(uCam-vP);
 float a0=(u-.5)*uW+sh*3.7,y=uTime-t;
 /* density of water along the sheet: broad sheets, finer strands inside them, and fine streaks */
 float s1=streak(a0,y*.9,1.3,1.),s2=streak(a0+.4,y*1.7,.45,2.),s3=streak(a0+.17,y*3.1,.16,3.);
 float m=s1*.5+s2*.32+s3*.18;
 /* the face of the curtain: out from the cliff, ridged across by the strands */
 vec3 N=normalize(vec3(uFD.x,.12,uFD.y)+vec3(-uFD.y,0.,uFD.x)*(s2-s3)*.9);N=normalize(mix(vec3(uFD.x*.12,1.,uFD.y*.12),N,smoothstep(-.10,.35,t)));if(dot(N,V)<0.)N=-N;
 /* glassy at the lip, white within the first second */
 float aer=smoothstep(-.9,.12,t);
 /* the sheet tears into strands as it falls: it stays whole over the upper part of the drop (a real curtain does not
    open holes just below its lip), then the threshold rises, faster at the edges, whose position itself wanders
    (strands peel off the sides), so the outline is never a straight line */
 float ed=min(u,1.-u)*wt,ew=.6+max(t,0.)*.9,edj=(vn(y*1.1,floor(u*1.99)*13.+7.)-.5)*ew*1.4+(s2-.5)*ew;
 float side=1.-smoothstep(0.,ew,ed+edj);
 float thr=mix(-.3,.6,smoothstep(.3,.95,k)*smoothstep(.4,2.2,t))+side*.75;
 float al=smoothstep(thr-.1,thr+.18,m);
 /* before the lip: the river quickens and tears into long white streaks, more of them the nearer the edge */
 float tv=t*uV0,upk=smoothstep(-6.4,-.1,tv),alu=smoothstep(.86-.62*upk,1.06-.62*upk,m+.12*vn(a0*.7,9.))*smoothstep(-6.5,-3.,tv)*(1.-side);al=mix(alu,al,smoothstep(-.12,.10,t));
 /* between the strands there is still spray: a thin veil, never a clean hole onto the dark rock */
 al=max(al,(1.-side)*aer*.3*smoothstep(1.,.5,k)*(.6+.4*s1));
 /* mist and spray: a soft veil low down that hides where the strands thin out, thin where the curtain is seen edge-on */
 float mist=smoothstep(1.2,5.,t)*(.16+.34*k)*(.5+.7*s1)*smoothstep(-.5,1.5+t*.5,ed+edj*.5)*smoothstep(.05,.45,abs(dot(normalize(vec3(uFD.x,0.,uFD.y)),V)));
 /* light: white water scatters everything that reaches it, thicker strands more; the glassy tongue mirrors the sky */
 float thick=smoothstep(thr,thr+.45,m);
 vec3 A=vec3(.36,.39,.41)*(.16+1.*pow(smoothstep(.22,.72,m),1.5))*(1.-.22*sh);vec3 c=lit(vP,N,N,A,.9,1.,.75,.05);
 vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=textureLod(uSky,R.xz/(1.+R.y)*.5+.5,3.).rgb;
 float F=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 glass=sky*F+vec3(.04,.06,.05)*(uAmU*1.5);
 c=mix(glass,c,aer);
 vec3 mc=lit(vP,V,V,vec3(.45,.48,.5),1.,1.,.9,0.);
 float a_=clamp(al*mix(.35+.6*F,.96,aer),0.,1.);
 float am=mist*(1.-a_);
 a_*=smoothstep(1.,.88,k);am*=smoothstep(1.,.7,k);

#ifdef WINTER
 /* the sides of it have frozen to the rock: columns of ice that reach in unevenly, the water runs between them */
 float iw=.35+1.5*vn(vP.y*.31,floor(u*1.99)+3.)+.5*vn(a0*1.7,8.),fz=smoothstep(.12,-.1,ed-iw)*smoothstep(-.15,.1,t)*smoothstep(1.,.7,k);
 if(fz>.01){float c1=vn(a0*2.7,3.)*.6+vn(a0*7.3+.2*sin(vP.y*2.),5.)*.4,c2=vn(a0*2.7+.12,3.)*.6+vn(a0*7.3+.8+.2*sin(vP.y*2.),5.)*.4;
  vec3 Ni=normalize(vec3(uFD.x,.1,uFD.y)+vec3(-uFD.y,0.,uFD.x)*(c1-c2)*4.);if(dot(Ni,V)<0.)Ni=-Ni;
  vec3 ci=lit(vP,Ni,Ni,mix(vec3(.10,.13,.155),vec3(.25,.27,.295),smoothstep(.3,.75,c1)),.28,1.,.35,.35);c=mix(c,ci,fz);a_=max(a_,fz*.96);am*=1.-fz;}
#endif
 o=vec4(c*a_+mc*am,a_+am);}`;

/* the spray that hangs round it: soft camera-facing puffs carried out and down with the water, swelling and thinning,
   each on its own cycle. uS: how big; uB: the middle of the cloud */
const WMISTV = `layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uCam,uB;uniform vec2 uFD;uniform float uBW,uTime,uSz;out vec2 vU;out float vA;out vec3 vW;
float hm(float n){return fract(sin(n*127.1+uB.x*.013)*43758.5453);}
void main(){float i=float(gl_InstanceID),P=2.6+2.6*hm(i)+uSz,ph=fract(uTime/P+hm(i+.5));
 vec3 side=vec3(-uFD.y,0.,uFD.x),fw=vec3(uFD.x,0.,uFD.y);
 vec3 C=uB+side*(hm(i+1.)-.5)*uBW*1.15+fw*(hm(i+2.)*2.4+ph*2.6-.4)*(.5+uSz)+vec3(0.,(hm(i+3.)-.35-ph*1.1)*(2.+7.*uSz),0.);
 float sz=(1.1+hm(i+4.)*1.5)*(.7+uSz*1.7)*(.55+ph*1.1);vec3 f=normalize(uCam-C),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);
 vU=aP;vA=sin(3.1416*ph)*smoothstep(0.,.15,ph)*smoothstep(1.2,4.5,distance(uCam,C));vW=C;gl_Position=uVP*vec4(C+(r*aP.x+u*aP.y)*sz,1.);}`;
const WMISTF = `in vec2 vU;in float vA;in vec3 vW;out vec4 o;uniform sampler2D uWN;uniform vec3 uAmU,uSunC,uSunD,uEdA,uEdB;uniform vec2 uEdg;uniform float uTime;
void main(){float r=length(vU);if(r>1.)discard;float n=texture(uWN,vU*.35+vW.xz*.02+vec2(0.,uTime*.02)).b;
 /* (faint until the sky below is in sight: no pale ball over the bank from inland) */float r2=mix(.3,1.,uEdg.y);
 float a=smoothstep(1.,.2,r)*r2*(.55+.9*(n-.5))*vA*.20;vec3 L=uAmU*1.6+uSunC*max(uSunD.y,0.)*.35+mix(uEdA,uEdB,.5+.5*vU.x)*uEdg.y*.16;o=vec4(L*vec3(.8,.84,.86)*a,a);}`;
function fallsPass(VP, LU, cam, fr) {
  if (!FALLS) return;
  const vis = FALLS.parts.filter(p => hypot(p.x - cam[0], p.z - cam[2]) < Q.R + 600 + p.r && inFr(fr, p.x, p.y, p.z, p.r));
  if (!vis.length) return;
  const P = SEA.n && WIN.P.fall || WW.pfall || (WW.pfall = prog(WFALLV, WFALLF));
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(P.p); setU(P, LU);
  gl.bindVertexArray(FALLS.va);
  for (const p of vis) {
    setU(P, { uVP: VP, uWN: T(WW.wn, 13), uSky: T(WW.sky, 9), uFD: p.dir, uW: p.W, uV0: p.v0 });
    gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_INT, p.o * 4); ST.dc++;
  }
  /* the spray round each falls */
  if (!WW.mva) {
    WW.mva = gl.createVertexArray(); gl.bindVertexArray(WW.mva);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    WW.pmist = WW.pmist || prog(WMISTV, WMISTF);
  }
  const M = WW.pmist; gl.useProgram(M.p); gl.bindVertexArray(WW.mva);
  for (const p of vis) {
    for (const [x, y, z, s, w] of p.mist) {
      setU(M, { uVP: VP, uCam: cam, uB: [x, y, z], uFD: p.dir, uBW: w, uSz: s, uTime: LU.uTime ?? 0, uWN: T(WW.wn, 13), uAmU: env.amU, uSunC: LU.uMoC || LU.uSunC, uSunD: LU.uSunD, uEdg: LU.uEdg || [0, 0], uEdA: LU.uEdA || [0, 0, 0], uEdB: LU.uEdB || [0, 0, 0] });
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Q === QUAL.low ? 9 : 16); ST.dc++;
    }
  }
  gl.disable(gl.BLEND); gl.depthMask(true);
}
/* where the falls can be heard (added to waterFlowSources) */
function fallsSources(cx, cz, r, out) {
  if (!FALLS) return;
  for (const p of FALLS.parts) { const d = hypot(p.lip[0] - cx, p.lip[2] - cz); if (d < r + 40) out.push({ x: p.lip[0], y: p.lip[1], z: p.lip[2], s: 1, kind: 'rapids', d: max(0, d - 10) }) }
}
