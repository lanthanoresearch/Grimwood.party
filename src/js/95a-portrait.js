/* ===== Portraits: anyone's look, drawn by the game's own character renderer =====
   A person with that look is posed (standing, at rest) and drawn off screen with the same lit character shader as
   the menu and the woods, under a small studio of lights: a warm lamp from the front left, a cool moon rim from
   behind, a soft fill. The picture is read back, tone-mapped like the game's own frame, and handed out as a 2D
   canvas the page can show anywhere (the player directory, profiles, the Friends panel).
   Portraits are cached by look and framing, made one at a time between frames (a list of 24 never stalls the
   menu), and the profile's large one can be turned by dragging (drawn again as it turns). */
const PORT = {fb: null, w: 0, h: 0, ms: 0, cache: new Map(), queue: [], busy: false, ent: null, key: ''};
/* framings: where the camera looks (in person heights) and how wide */
const PORT_FRAME = {
  bust: {y: .86, h: .25, d: 2.1, tilt: .02},   // head and shoulders, a touch from above
  full: {y: .53, h: .58, d: 4.2, tilt: .03},   // head to toe
};
/* the tone pass: un-premultiplies the resolved colour, ACES and gamma like the game's frame, flipped so row 0 is the top */
const PORT_TM = `in vec2 v;uniform sampler2D uC;uniform float uEx;out vec4 o;
vec3 aces(vec3 x){x*=uEx;return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 c=texture(uC,vec2(v.x,1.-v.y));float a=min(1.,c.a);if(a<=.002){o=vec4(0);return;}
o=vec4(pow(aces(c.rgb/a),vec3(1./2.2)),a);}`;
const portReady = () => typeof HUM != 'undefined' && HUM && PR && PR.ch && gl && !gl.isContextLost();
/* the off-screen target: multisampled when the GPU allows it, resolved into a plain one to read */
function portTarget(w, h) {
  if (PORT.fb && PORT.w == w && PORT.h == h) return PORT.fb;
  if (PORT.fb) { for (const t of PORT.fb.tx) gl.deleteTexture(t); for (const f of PORT.fb.f) gl.deleteFramebuffer(f); for (const r of PORT.fb.rb) gl.deleteRenderbuffer(r) }
  const F = {tx: [], f: [], rb: []};
  const c = tex2(w, h, gl.RGBA16F), d = tex2(w, h, gl.DEPTH_COMPONENT24, {near: 1});
  F.tx.push(c, d); F.read = fbo([c], d); F.f.push(F.read); F.col = c;
  /* the finished picture: tone-mapped on the GPU into plain bytes, so reading it back is cheap (no float readback) */
  const o8 = tex2(w, h, gl.RGBA8, {near: 1}); F.tx.push(o8); F.out = fbo([o8]); F.f.push(F.out);
  F.px = new Uint8ClampedArray(w * h * 4);
  const n = min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
  if (n > 1) {
    F.ms = gl.createFramebuffer(); F.f.push(F.ms); gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms);
    for (const [a, f] of [[gl.COLOR_ATTACHMENT0, gl.RGBA16F], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) {
      const b = gl.createRenderbuffer(); F.rb.push(b); gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, b);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) != gl.FRAMEBUFFER_COMPLETE) F.ms = null;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  PORT.fb = F; PORT.w = w; PORT.h = h;
  return F;
}
/* a person with this look, standing at rest, turned by yaw (0 faces the camera) */
/* a look's key: a person's look, or a monster's ({mon: 1, sk: its skin}, for an AI monster's profile) */
const portKey = ap => !ap ? '' : ap.mon ? 'mon' + (ap.sk | 0) : JSON.stringify(cleanAp(ap));
function portPerson(ap, yaw) {
  const key = portKey(ap);
  let e = PORT.ent;
  if (!e || PORT.key != key) {
    if (ap.mon) e = mkMonster({id: 9991, skin: clamp(ap.sk | 0, 0, PALM.length - 1), eye: .35});
    else { e = mkHunter0({id: 9990, ap: cleanAp(ap), name: ''}); e.lt = null; e.tool = null; e.nvg = null; e.helm = null; refreshHold(e) }
    PORT.ent = e; PORT.key = key; e.settled = 0;
  }
  e.pos = [0, 0, 0]; e.vel = [0, 0, 0]; e.yaw = e.look = yaw; e.pitch = -.04;
  /* a few steps of the rig at rest, so the stance, the hands and the face settle (the first step places everything) */
  const n = e.settled ? 2 : 24;
  for (let i = 0; i < n; i++) e.rig.update(e, 1 / 30, () => 0);
  e.settled = 1;
  return e;
}
/* how tall a monster stands (its highest joint, a little over for the head), measured once it has settled */
function portMonH(e) {
  if (e.hgt) return e.hgt;
  let y = 0; for (const v of Object.values(e.rig.w || {})) if (Array.isArray(v) || v instanceof Float32Array) if (v.length >= 3 && isFinite(v[1])) y = max(y, v[1]);
  return e.hgt = clamp(y + .25, 1.6, 4.5);
}
/* draws the look into a canvas (w x h CSS pixels at the device's pixel ratio, up to 2) */
function portDraw(ap, o = {}) {
  if (!portReady()) return null;
  const fr = PORT_FRAME[o.frame] || PORT_FRAME.bust, dpr = min(2, o.dpr || devicePixelRatio || 1);
  const W = max(16, round(o.w * dpr)), Hh = max(16, round(o.h * dpr));
  const e = portPerson(ap, o.yaw || 0), k = e.mon ? portMonH(e) : (e.ap && e.ap.h || 1) * HUMAN_H;
  /* the camera, in front of the person (who faces +z at yaw 0), looking a little down */
  const asp = W / Hh, hy = fr.h * 1.2, hx = hy * asp, ty = fr.y * k;
  const cam = [0, ty + fr.d * fr.tilt * 4, fr.d * k / 1.76 + .1];
  const view = M4.look(cam, [0, ty, 0], [0, 1, 0]), proj = M4.persp(hx * .42, hy * .42, .1, 30), VP = M4.mul(proj, view);
  /* the studio: a warm lamp front left, a cool rim behind right, a dim warm fill front right, a low bounce */
  const LP = new Float32Array(32), LC = new Float32Array(24), LD = new Float32Array(32).fill(-2);
  const L = [[[-1.5, 2.2 * k / 1.76 + .3, 2.3], 9, [15, 8.2, 3.6]], [[1.6, 2.0, -1.6], 8, [3.2, 4.4, 7.5]], [[1.9, 1.0, 1.8], 8, [1.7, 1.25, .9]], [[0, -.4, 1.2], 4, [.5, .32, .2]]];
  L.forEach(([p, r, c], i) => { LP.set([...p, r], i * 4); LC.set(c, i * 3); LD.set([0, 0, 0, -2], i * 4) });
  const LU = {uNR: 0, uCam: cam, uSunD: [0, 1, 0], uSunC: [0, 0, 0], uAmU: [.05, .055, .07], uAmD: [.03, .024, .02], uNL: L.length, uLP: LP, uLC: LC, uLD: LD, uTL: -1, uTS: 0,
    uSM: VP, uTM: VP, uShT: T(SH.sun, 3), uToT: T(SH.tor, 4), uTime: 0, uSunS: 0, ...sbUniforms(false), uMk: T(MASKTEX, 8), uMW: MASK_W, uA: T(TA, 0, gl.TEXTURE_2D_ARRAY), uN: T(TN, 1, gl.TEXTURE_2D_ARRAY), uNo: T(TNoise, 2), uVP: VP, uFl: 1};
  const F = portTarget(W, Hh);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms || F.read); gl.viewport(0, 0, W, Hh);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  const hide = CAMV.hide; CAMV.hide = null;
  try { drawChars(PR.ch, VP, null, LU, cam, [e]) } finally { CAMV.hide = hide }
  if (F.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.read); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.COLOR_BUFFER_BIT, gl.NEAREST) }
  /* the game's own tone curve (ACES, then gamma), flipped upright, edges keeping their soft coverage: one pass on
     the GPU into bytes, then a byte readback straight into the canvas (no per-pixel work in script) */
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.out); gl.viewport(0, 0, W, Hh); gl.disable(gl.DEPTH_TEST);
  PORT.tm = PORT.tm || prog(FSV, PORT_TM);
  fsq(PORT.tm, {uC: T(F.col, 0), uEx: o.ex || 1.6});
  gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, F.px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const cv = o.into || document.createElement('canvas'); if (cv.width != W) cv.width = W; if (cv.height != Hh) cv.height = Hh;
  const cx = cv.getContext('2d'), img = new ImageData(F.px, W, Hh);
  cx.putImageData(img, 0, 0);
  return cv;
}
/* a portrait for a look, from the cache or made soon. Calls back with a canvas (null if it cannot be drawn) */
function portrait(ap, o, cb) {
  const key = (o.frame || 'bust') + o.w + 'x' + o.h + portKey(ap);
  const c = PORT.cache.get(key);
  if (c) { PORT.cache.delete(key); PORT.cache.set(key, c); cb(c); return }   // most recently used last
  PORT.queue.push({key, ap, o, cb});
  portPump();
}
function portPump() {
  if (PORT.busy || !PORT.queue.length) return;
  PORT.busy = true;
  /* between frames, as many as fit in a few milliseconds (at least one), so a list fills in quickly and the menu keeps moving */
  setTimeout(() => {
    PORT.busy = false;
    const t0 = performance.now();
    do {
      const j = PORT.queue.shift(); if (!j) break;
      let c = PORT.cache.get(j.key);
      if (!c) {
        try { c = portDraw(j.ap, j.o) } catch (e) { console.warn('portrait:', e && e.message); c = null }
        if (c) { PORT.cache.set(j.key, c); while (PORT.cache.size > 60) PORT.cache.delete(PORT.cache.keys().next().value) }
      }
      try { j.cb(c) } catch (e) {}
    } while (PORT.queue.length && performance.now() - t0 < 8);
    portPump();
  }, 16);
}
/* a portrait element: a box that shows a quiet silhouette until the portrait is ready, then fades it in */
function portEl(ap, o, cls) {
  const box = el('div', 'port' + (cls ? ' ' + cls : ''));
  box.setAttribute('aria-hidden', 'true');
  if (!ap) { box.classList.add('none'); return box }
  portrait(ap, o, c => {
    if (!c) { box.classList.add('none'); return }
    const v = document.createElement('canvas'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0);
    box.append(v); requestAnimationFrame(() => box.classList.add('in'));
  });
  return box;
}
/* the large, turnable portrait of a profile: drag (or a stick, or arrow keys while it has focus) to turn the person */
function portStage(box, ap, o) {
  box.textContent = ''; box.classList.remove('in', 'none');
  const cv = document.createElement('canvas'); box.append(cv);
  const S = {yaw: .32, want: .32, raf: 0, drag: null, ap};
  const draw = () => {
    const r = box.getBoundingClientRect(); if (!r.width || !r.height) return false;
    try { return !!portDraw(S.ap, {...o, w: r.width, h: r.height, yaw: S.yaw, into: cv}) } catch (e) { console.warn('portrait:', e && e.message); return false }
  };
  const spin = () => { S.raf = 0; S.yaw = lerp(S.yaw, S.want, .35); if (abs(S.yaw - S.want) < .002) S.yaw = S.want; draw(); if (S.yaw != S.want) S.raf = requestAnimationFrame(spin) };
  S.turn = d => { S.want += d; if (!S.raf) S.raf = requestAnimationFrame(spin) };
  box.onpointerdown = e => { S.drag = e.clientX; box.setPointerCapture(e.pointerId); box.classList.add('drag') };
  box.onpointermove = e => { if (S.drag == null) return; S.turn((e.clientX - S.drag) * .012); S.drag = e.clientX };
  box.onpointerup = box.onpointercancel = () => { S.drag = null; box.classList.remove('drag') };
  /* keys and the controller: left and right turn the person; up and down move on to the other controls */
  box._arrow = x => { S.turn(x * .4); return true };
  box.onkeydown = e => {
    if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') { e.preventDefault(); S.turn(e.key == 'ArrowLeft' ? -.4 : .4) }
    else if ((e.key == 'ArrowUp' || e.key == 'ArrowDown') && typeof padNav == 'function') { e.preventDefault(); padNav(0, e.key == 'ArrowUp' ? -1 : 1) }
  };
  box.tabIndex = 0; box.dataset.arrows = ''; box.setAttribute('role', 'img');
  /* the first picture once the box has its size (fonts and layout settle first) */
  let tries = 0;
  const first = () => { if (!box.isConnected) return; if (draw()) { requestAnimationFrame(() => box.classList.add('in')); return } if (++tries < 40) setTimeout(first, 50); else box.classList.add('none') };
  requestAnimationFrame(first);
  S.redraw = draw;
  return S;
}
