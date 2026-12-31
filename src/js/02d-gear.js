/* ===== The things people hold, as real models (owner message 196): shotgun, revolver, axe, crowbar, pitchfork, flashlight, torch =====
   assets/models/gear.bin holds the shapes, gear_c.webp their colours, gear_n.webp their slope, roughness and metal, all made by
   scripts/gear (the axe and the crowbar from Poly Haven, CC0; the others modelled there). Two more layers of the texture arrays
   (01-gl-textures) take the pictures; material numbers 36 and 37 (GEARM on) read them. They arrive after the page: until they do, or if
   they never do, the plain ones of 02-meshes are held. Every hold point and muzzle is where it was on those. */
const GEARM = 36, GEARL = 6, GEARV = 2;
/* the packs: file name, first of its two texture layers, what its things are called among the meshes; farm is the tractor and the pickup (22e), house the furniture (22f) */
const GEARP = [{f: 'gear', at: 0, k: k => k}, {f: 'farm', at: 2, k: k => 'p_' + k}, {f: 'house', at: 4, k: k => 'p_' + k}];
let GEARB = null, gearN = 0; const GEARC = new Map();
function gearFetch() {
  if (GEARB) return GEARB;
  const v = location.protocol == 'file:' ? '' : '?v=' + GEARV, pic = b => createImageBitmap(new Blob([b], {type: 'image/webp'}), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'});
  return GEARB = GEARP.map(P => { const m = 'assets/models/' + P.f, r = Promise.all([loadBin(m + '.bin' + v), loadBin(m + '_c.webp' + v).then(pic), loadBin(m + '_n.webp' + v).then(pic)]); r.catch(() => { GEARB = null }); return r });
}
async function gearLoad(S) {
  const me = ++gearN;
  const F = gearFetch();
  for (let i = 0; i < GEARP.length; i++) try { const [bin, c, n] = await F[i]; if (me != gearN) return; gearPaint(S, c, n, GEARP[i].at); gearParse(bin, GEARP[i]) }
  catch (x) { console.warn('Grimwood.Party: plain ' + GEARP[i].f + ' models are used:', x && x.message) }
}
/* the two pictures into the last layers, at whatever size this machine keeps its textures */
function gearPaint(S, c, n, at) {
  const up = i => { const t = tex2(i.width, i.height, gl.RGBA8, {mips: 4}); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); return t };
  const C = up(c), G_ = up(n), f = gl.createFramebuffer(), P = PR.gear || (PR.gear = prog(FSV, `in vec2 v;layout(location=0)out vec4 a;layout(location=1)out vec4 n;uniform sampler2D uC,uG;uniform float uP;
  float g(float x,float y){return texture(uG,vec2((uP+(v.x+x)*.5)*.5,(v.y+y)*.5)).r;}
  void main(){a=vec4(texture(uC,vec2(v.x,(v.y+uP)*.5)).rgb,1.);n=vec4(g(0.,0.),g(1.,0.),g(0.,1.),g(1.,1.));}`));
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  for (let p = 0; p < 2; p++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, TA, 0, L.N + at + p); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, TN, 0, L.N + at + p); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    fsq(P, {uC: T(C, 0), uG: T(G_, 1), uP: p});
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(C); gl.deleteTexture(G_);
  for (const t of [TA, TN]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY) }
}
function gearParse(buf, P) {
  const dv = new DataView(buf), hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))); let o = 8 + hl;
  for (const h of H.things) {
    const m = new Mesh(), n = h.nv, p = new Uint16Array(buf, o, n * 3), u = new Uint16Array(buf, o += n * 6, n * 2), I = new Uint16Array(buf, o += n * 4, h.ni), N = new Int8Array(buf, o += h.ni * 2, n * 3); o += n * 3; o += 3 & -o;
    for (let i = 0; i < n; i++) m.vt([0, 1, 2].map(k => h.lo[k] + p[i * 3 + k] / 65535 * (h.hi[k] - h.lo[k])), N[i * 3] || N[i * 3 + 1] || N[i * 3 + 2] ? [N[i * 3] / 127, N[i * 3 + 1] / 127, N[i * 3 + 2] / 127] : [0, 1, 0]/* (a point that faces nowhere lit up like a hole in the picture) */, u[i * 2] / 65535, u[i * 2 + 1] / 65535, 1, 0, GEARM + P.at + h.page);
    m.i = Array.from(I); if (h.k == 'flash') m.tube([[0, 0, .1195], [0, 0, .1202]], [.0242, .0242], 20, 26/* (25, a lit screen, shone though it was off) */, {ur: 1, cap: 26}); if (h.k == 'bed') bedSoft(m);
    if (P.f == 'house' || P.f == 'farm') { GEARC.set(h.k, m); PIECES.delete(h.k); vehNew(h.k) }   /* (what the creature takes apart: 88g) */
    MS[P.k(h.k)] = Object.assign(m.build(), {box: [h.lo, h.hi]});
  }
}
