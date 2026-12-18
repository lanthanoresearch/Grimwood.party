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
        if (y < g) y = g;                           /* sliding down the face where the rock juts out */
        v.push(x, y, z, u, t, wt, k / NV, 0);
        xs.push(x); ys.push(y); zs.push(z);
      }
    }
    const i0 = ix.length;
    for (let k = 0; k < NV; k++) for (let j = 0; j < NU; j++) { const q = b + k * (NU + 1) + j; ix.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2) }
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < xs.length; k++) { cx += xs[k]; cy += ys[k]; cz += zs[k] } cx /= xs.length; cy /= xs.length; cz /= xs.length;
    let r = 0; for (let k = 0; k < xs.length; k++) r = max(r, hypot(xs[k] - cx, ys[k] - cy, zs[k] - cz));
    parts.push({ o: i0, n: ix.length - i0, x: cx, y: cy, z: cz, r: r + 4, lip: [lx, L, lz], dir: [dx, dz], W, T });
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
const WFALLF = `in vec3 vP;in vec4 vU;out vec4 o;uniform sampler2D uWN,uSky;uniform vec2 uFD;${LIT}
float hz(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
/* strands of falling water: columns across the curtain (fixed in metres) that the water runs down; each column has
   its own speed wobble so the sheet never moves as one piece */
float strands(float a,float t,float sc){float col=floor(a/sc),f=fract(a/sc);float r=hz(vec2(col,sc*17.)),sp=.85+.3*r;
 float tt=(t-uTime*sp)*1.35+r*9.;vec4 n1=texture(uWN,vec2(a/(sc*6.),tt*.23));vec4 n2=texture(uWN,vec2(a/(sc*2.3)+.37,tt*.61+r));
 float body=smoothstep(.0,.35,f)*smoothstep(1.,.65,f);return clamp(n1.b*.9+n2.a*.55-.2+body*.25,0.,1.4);}
void main(){float u=vU.x,t=vU.y,wt=vU.z,k=vU.w,a=(u-.5)*wt;
 vec3 V=normalize(uCam-vP);
 /* the face of the curtain: out from the cliff, bent by the strands */
 float s1=strands(a,t,.55),s2=strands(a+.21,t,.23);
 vec3 N=normalize(vec3(uFD.x,.15,uFD.y)+vec3(-uFD.y,0.,uFD.x)*(s1-s2)*.6);if(dot(N,V)<0.)N=-N;
 /* how aerated (white) it is: glassy at the lip, white within the first second */
 float aer=smoothstep(.05,.9,t)*(.7+.3*s1);
 /* how much of it is still water and not air: a sheet, then strands, then spray and mist */
 float brk=smoothstep(.35,3.5,t),cov=mix(1.,.0,brk);float m=s1*.6+s2*.5;
 float al=smoothstep(cov-.35,cov+.15,m*(1.-brk*.35)+(1.-brk)*.5);
 /* ragged edges, more so as it spreads */float ew=.3+t*.35;al*=smoothstep(.0,ew,min(u,1.-u)*wt+(s2-.5)*ew*1.6+(s1-.5)*ew);
 /* mist: soft at the sides and patchy, and thin where the curtain is seen edge-on, so it never shows the mesh's outline */
 float mist=smoothstep(2.,7.,t)*.22*(1.-k*.4)*smoothstep(.0,2.+t*.6,min(u,1.-u)*wt)*(.45+.6*s2)*smoothstep(.05,.45,abs(dot(normalize(vec3(uFD.x,0.,uFD.y)),V)));
 /* light: white water scatters everything that reaches it; the glassy tongue mirrors the sky */
 vec3 A=vec3(.62,.66,.68);vec3 c=lit(vP,N,N,A,.9,1.,.75,.05);
 vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=textureLod(uSky,R.xz/(1.+R.y)*.5+.5,3.).rgb;
 float F=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 glass=sky*F+vec3(.05,.08,.07)*(uAmU*1.5);
 c=mix(glass,c*(.62+.5*s1*s2+.2*s2),aer);
 /* the glassy tongue is clear water: it shows mostly as reflection, not as a grey film */
 float a_=clamp(al*mix(.08+.7*F,1.,aer)+mist,0.,1.)*smoothstep(1.,.86,k);
 o=vec4(mix(glass*al,c*a_,aer),a_);}`;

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
    setU(P, { uVP: VP, uWN: T(WW.wn, 13), uSky: T(WW.sky, 9), uFD: p.dir });
    gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_INT, p.o * 4); ST.dc++;
  }
  gl.disable(gl.BLEND); gl.depthMask(true);
}
/* where the falls can be heard (added to waterFlowSources) */
function fallsSources(cx, cz, r, out) {
  if (!FALLS) return;
  for (const p of FALLS.parts) { const d = hypot(p.lip[0] - cx, p.lip[2] - cz); if (d < r + 40) out.push({ x: p.lip[0], y: p.lip[1], z: p.lip[2], s: 1, kind: 'rapids', d: max(0, d - 10) }) }
}
