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
  const v = [], ix = [], parts = [], NU = 14, NV = 44;
  for (const Rv of RIVERS) {
    const n = Rv.n - 1;
    if (rimDist(Rv.X[n], Rv.Z[n]) < -8) continue;
    const dx = Rv.TX[n], dz = Rv.TZ[n], nx = -dz, nz = dx, L = Rv.L[n];
    /* the lip: where the land under the water first drops away */
    let s0 = -1;
    for (let s = -4; s < 30; s += .5) if (terrainH(Rv.X[n] + dx * s, Rv.Z[n] + dz * s) < L - 1.5) { s0 = s - .5; break }
    if (s0 < -4) continue;
    const lx = Rv.X[n] + dx * s0, lz = Rv.Z[n] + dz * s0, W = Rv.WL[n] + Rv.WR[n], c0 = (Rv.WL[n] - Rv.WR[n]) / 2;
    /* how far it falls: to the floor of the chasm under the curtain */
    let yb = L;
    for (let s = 4; s < 70; s += 4) yb = min(yb, terrainH(lx + dx * s, lz + dz * s));
    const v0 = max(1.6, Rv.V[n]), T = sqrt(2 * max(10, L - yb) / 9.81);
    const b = v.length / 8, xs = [], ys = [], zs = [];
    for (let k = 0; k <= NV; k++) {
      const t = T * pow(k / NV, 1.7);
      /* it spreads as it falls, and drifts out a little faster than it started (air pushed ahead of it) */
      const wt = W * (1 + .22 * t), out = v0 * t + .35 * t * t * .5;
      for (let j = 0; j <= NU; j++) {
        const u = j / NU, lat = c0 + (u - .5) * wt;
        const x = lx + dx * out + nx * lat, z = lz + dz * out + nz * lat;
        let y = L + .02 - 4.905 * t * t;
        const g = terrainH(x, z) + .35;
        if (y < g) y = min(g, L + .02);                           /* sliding down the face where the rock juts out */
        v.push(x, y, z, u, t, wt, k / NV, 0);
        xs.push(x); ys.push(y); zs.push(z);
      }
    }
    const i0 = ix.length;
    for (let k = 0; k < NV; k++) for (let j = 0; j < NU; j++) { const q = b + k * (NU + 1) + j; ix.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2) }
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < xs.length; k++) { cx += xs[k]; cy += ys[k]; cz += zs[k] } cx /= xs.length; cy /= xs.length; cz /= xs.length;
    let r = 0; for (let k = 0; k < xs.length; k++) r = max(r, hypot(xs[k] - cx, ys[k] - cy, zs[k] - cz));
    /* where it lands: the foot of the curtain's last row, for the mist that boils up there */
    const kb = b + NV * (NU + 1) + (NU >> 1), base = [v[kb * 8], v[kb * 8 + 1], v[kb * 8 + 2]], bw = W * (1 + .22 * T);
    parts.push({ o: i0, n: ix.length - i0, x: cx, y: cy, z: cz, r: r + 4, lip: [lx, L, lz], dir: [dx, dz], W, T, base, bw });
  }
  if (!ix.length) return;
  const va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  FALLS = { va, vb, ib, parts };
}

const WFALLV = `layout(location=0)in vec3 aP;layout(location=1)in vec4 aU;uniform mat4 uVP;out vec3 vP;out vec4 vU;
void main(){vP=aP;vU=aU;gl_Position=uVP*vec4(aP,1.);}`;
const WFALLF = `in vec3 vP;in vec4 vU;out vec4 o;uniform sampler2D uWN,uSky;uniform vec2 uFD;uniform float uW;${LIT}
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
void main(){float u=vU.x,t=vU.y,wt=vU.z,k=vU.w;
 vec3 V=normalize(uCam-vP);
 float a0=(u-.5)*uW,y=uTime-t;
 /* density of water along the sheet: broad sheets, finer strands inside them, and fine streaks */
 float s1=streak(a0,y*.9,1.3,1.),s2=streak(a0+.4,y*1.7,.45,2.),s3=streak(a0+.17,y*3.1,.16,3.);
 float m=s1*.5+s2*.32+s3*.18;
 /* the face of the curtain: out from the cliff, ridged across by the strands */
 vec3 N=normalize(vec3(uFD.x,.12,uFD.y)+vec3(-uFD.y,0.,uFD.x)*(s2-s3)*.9);if(dot(N,V)<0.)N=-N;
 /* glassy at the lip, white within the first second */
 float aer=smoothstep(.04,.8,t);
 /* the sheet tears into strands as it falls: it stays whole over the upper part of the drop (a real curtain does not
    open holes just below its lip), then the threshold rises, faster at the edges, whose position itself wanders
    (strands peel off the sides), so the outline is never a straight line */
 float ed=min(u,1.-u)*wt,ew=.6+t*.9,edj=(vn(y*1.1,floor(u*1.99)*13.+7.)-.5)*ew*1.4+(s2-.5)*ew;
 float side=1.-smoothstep(0.,ew,ed+edj);
 float thr=mix(-.3,.6,smoothstep(.3,.95,k)*smoothstep(.4,2.2,t))+side*.75;
 float al=smoothstep(thr-.1,thr+.18,m);
 /* between the strands there is still spray: a thin veil, never a clean hole onto the dark rock */
 al=max(al,(1.-side)*aer*.3*smoothstep(1.,.5,k)*(.6+.4*s1));
 /* mist and spray: a soft veil low down that hides where the strands thin out, thin where the curtain is seen edge-on */
 float mist=smoothstep(1.2,5.,t)*(.16+.34*k)*(.5+.7*s1)*smoothstep(-.5,1.5+t*.5,ed+edj*.5)*smoothstep(.05,.45,abs(dot(normalize(vec3(uFD.x,0.,uFD.y)),V)));
 /* light: white water scatters everything that reaches it, thicker strands more; the glassy tongue mirrors the sky */
 float thick=smoothstep(thr,thr+.45,m);
 vec3 A=vec3(.5,.54,.56)*(.55+.55*thick);vec3 c=lit(vP,N,N,A,.9,1.,.75,.05);
 vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=textureLod(uSky,R.xz/(1.+R.y)*.5+.5,3.).rgb;
 float F=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 glass=sky*F+vec3(.04,.06,.05)*(uAmU*1.5);
 c=mix(glass,c,aer);
 vec3 mc=lit(vP,V,V,vec3(.45,.48,.5),1.,1.,.9,0.);
 float a_=clamp(al*mix(.1+.7*F,.95,aer),0.,1.);
 float am=mist*(1.-a_);
 a_*=smoothstep(1.,.88,k);am*=smoothstep(1.,.7,k);
 o=vec4(c*a_+mc*am,a_+am);}`;

/* mist boiling up where the water lands: soft camera-facing puffs that rise, swell and fade, each on its own cycle */
const WMISTV = `layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uCam,uB;uniform vec2 uFD;uniform float uBW,uTime;out vec2 vU;out float vA;out vec3 vW;
float hm(float n){return fract(sin(n*127.1+uB.x*.013)*43758.5453);}
void main(){float i=float(gl_InstanceID),P=6.+4.*hm(i),ph=fract(uTime/P+hm(i+.5));
 vec3 side=vec3(-uFD.y,0.,uFD.x),fw=vec3(uFD.x,0.,uFD.y);
 vec3 C=uB+side*(hm(i+1.)-.5)*uBW*1.1+fw*(1.5+hm(i+2.)*7.+ph*3.)+vec3(0,ph*(5.+5.*hm(i+3.))+.5,0);
 float sz=(2.5+hm(i+4.)*3.)*(.6+ph*1.2);vec3 f=normalize(uCam-C),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);
 vU=aP;vA=sin(3.1416*ph)*smoothstep(0.,.15,ph);vW=C;gl_Position=uVP*vec4(C+(r*aP.x+u*aP.y)*sz,1.);}`;
const WMISTF = `in vec2 vU;in float vA;in vec3 vW;out vec4 o;uniform sampler2D uWN;uniform vec3 uAmU,uSunC,uSunD;uniform float uTime;
void main(){float r=length(vU);if(r>1.)discard;float n=texture(uWN,vU*.35+vW.xz*.02+vec2(0.,uTime*.02)).b;
 float a=smoothstep(1.,.2,r)*(.55+.9*(n-.5))*vA*.42;vec3 L=uAmU*1.6+uSunC*max(uSunD.y,0.)*.35;o=vec4(L*vec3(.8,.84,.86)*a,a);}`;
function fallsPass(VP, LU, cam, fr) {
  if (!FALLS) return;
  const vis = FALLS.parts.filter(p => hypot(p.x - cam[0], p.z - cam[2]) < Q.R + 600 + p.r && inFr(fr, p.x, p.y, p.z, p.r));
  if (!vis.length) return;
  const P = WW.pfall || (WW.pfall = prog(WFALLV, WFALLF));
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(P.p); setU(P, LU);
  gl.bindVertexArray(FALLS.va);
  for (const p of vis) {
    setU(P, { uVP: VP, uWN: T(WW.wn, 13), uSky: T(WW.sky, 9), uFD: p.dir, uW: p.W });
    gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_INT, p.o * 4); ST.dc++;
  }
  /* the mist at the foot of each falls */
  if (!WW.mva) {
    WW.mva = gl.createVertexArray(); gl.bindVertexArray(WW.mva);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    WW.pmist = WW.pmist || prog(WMISTV, WMISTF);
  }
  const M = WW.pmist; gl.useProgram(M.p); gl.bindVertexArray(WW.mva);
  for (const p of vis) {
    setU(M, { uVP: VP, uCam: cam, uB: p.base, uFD: p.dir, uBW: p.bw, uTime: LU.uTime ?? 0, uWN: T(WW.wn, 13), uAmU: env.amU, uSunC: LU.uSunC, uSunD: LU.uSunD });
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 18); ST.dc++;
  }
  gl.disable(gl.BLEND); gl.depthMask(true);
}
/* where the falls can be heard (added to waterFlowSources) */
function fallsSources(cx, cz, r, out) {
  if (!FALLS) return;
  for (const p of FALLS.parts) { const d = hypot(p.lip[0] - cx, p.lip[2] - cz); if (d < r + 40) out.push({ x: p.lip[0], y: p.lip[1], z: p.lip[2], s: 1, kind: 'rapids', d: max(0, d - 10) }) }
}
