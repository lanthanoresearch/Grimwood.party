/* ===== Water: the creek and the ponds =====
   Flat sheets at the water line; the ground (21-layout) is carved below them, so the banks hide the edges.
   The surface is dark and still-ish, mirrors the night sky and the moon, and catches lamps and torches. */
let WATER = null;
const WVS = `layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}`;
const WFS = `in vec3 vP;out vec4 o;uniform sampler2D uNo;${LIT}${SKY}
void main(){vec2 p=vP.xz;float t=uTime;
 /* three octaves of slow ripples */
 vec2 g=(texture(uNo,p*.07+vec2(t*.011,t*.008)).rg-.5)*.5+(texture(uNo,p*.23-vec2(t*.019,-t*.015)).gb-.5)*.32+(texture(uNo,p*.9+vec2(t*.045,t*.03)).rg-.5)*.14;
 vec3 N=normalize(vec3(g.x*.32,1.,g.y*.32));vec3 V=normalize(uCam-vP);float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);
 vec3 Rf=reflect(-V,N);Rf.y=abs(Rf.y);vec3 sk=skyG(Rf)*1.5;float m=max(dot(Rf,uMD),0.);
 sk+=(vec3(1.5,1.55,1.6)*pow(m,1400.)*6.+vec3(.05,.06,.075)*pow(m,40.))*uDk;
 /* the far bank and the trees darken what the water mirrors near the horizon */
 sk*=mix(.25,1.,smoothstep(.02,.35,Rf.y));
 vec3 deep=vec3(.004,.007,.0065);vec3 l=lit(vP,N,N,deep,.07,1.,0.,1.);
 o=vec4(mix(deep*.4+l,sk,F)*mix(.6,1.,shSun(vP,vec3(0,1,0))),1.);}`;

function buildWater() {
  if (WATER) { gl.deleteVertexArray(WATER.va); gl.deleteBuffer(WATER.vb); gl.deleteBuffer(WATER.ib); WATER = null }
  const v = [], ix = [];
  for (const C of CREEKS) {
    const P = C.pts, n = P.length, b = v.length / 3;
    for (let i = 0; i < n; i++) {
      const a = P[max(0, i - 1)], c = P[min(n - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = hypot(dx, dz) || 1;
      const s = C.segs[min(i, C.segs.length - 1)], w = (i < C.segs.length ? s.wa : s.wb) + 1.3;
      const y = C.lvs[i];
      v.push(P[i][0] - dz / l * w, y, P[i][1] + dx / l * w, P[i][0] + dz / l * w, y, P[i][1] - dx / l * w);
    }
    for (let i = 0; i < n - 1; i++) { const k = b + i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  for (const P of PONDS) {
    const b = v.length / 3, S = 48;
    v.push(P.x, P.L, P.z);
    for (let i = 0; i <= S; i++) { const a = i / S * TAU; v.push(P.x + cos(a) * (P.R + 5), P.L, P.z + sin(a) * (P.R + 5)) }
    for (let i = 0; i < S; i++) ix.push(b, b + 2 + i, b + 1 + i);
  }
  if (!ix.length) return;
  const va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  WATER = { va, vb, ib, n: ix.length };
}
function drawWater(LU) {
  if (!WATER) return;
  gl.useProgram(PR.wa.p); setU(PR.wa, LU); setU(PR.wa, { uSD: env.sunD, uMD: env.moonD, uDk: env.dk, uDawn: 0 });
  gl.bindVertexArray(WATER.va); gl.drawElements(gl.TRIANGLES, WATER.n, gl.UNSIGNED_INT, 0); ST.dc++;
}
