/* ===== Portraits: anyone's look, drawn by the game's own character renderer =====
   A person with that look is posed (standing, at rest) and drawn off screen with the same lit character shader as
   the menu and the woods, under a small, bright studio of lights: a soft white key from the front left, a cool fill
   from the front right, a gentle rim from behind and plenty of base light, so the face, clothes and legs show
   clearly from every side. The picture is read back, tone-mapped like the game's own frame, and handed out as a 2D
   canvas the page can show anywhere (the player directory, profiles, the Friends panel).
   Portraits are cached by look and framing, on this device too (portKeep), made one at a time between frames (a list of 24 never stalls the
   menu), and the profile's large one can be turned by dragging (drawn again as it turns). */
const PORT = {fbs: new Map(), cache: new Map(), queue: [], busy: false, ent: null, key: ''};
/* framings: where the camera looks (in person heights) and how wide */
const PORT_FRAME = {
  bust: {y: .86, h: .25, d: 2.1, tilt: .02},   // head and shoulders, a touch from above
  full: {y: .55, h: .60, d: 4.2, tilt: .03},   // head to toe, with room above for a torch held up
};
/* close pictures of one thing someone wears (93c-thing-card): where it is on them (a share of their height, or a joint
   of the rig), half the height of the picture in metres, and from which side; far: nothing further behind it than this is
   drawn (a hand by itself, without the hip it hangs beside) */
const PORT_CLOSE = {
  hat: {y: .945, h: .165, yaw: .55, tilt: .1}, f: {y: .915, h: .15, yaw: .4, tilt: .02}, sc: {y: .8, h: .27, yaw: .3, tilt: .05},
  top: {y: .69, h: .33, yaw: .3, tilt: .05}, ol: {y: .6, h: .62, yaw: .35, tilt: .06}, pc: {y: .27, h: .5, yaw: .35, tilt: .06},
  gl: {at: 'haL', off: 0, h: .125, yaw: 1.25, tilt: .05, far: .045}, sh: {y: .055, h: .2, yaw: .8, tilt: .35},
};
/* the tone pass: un-premultiplies the resolved colour, ACES and gamma like the game's frame, flipped so row 0 is the top */
const PORT_TM = `in vec2 v;uniform sampler2D uC;uniform float uEx;out vec4 o;
vec3 aces(vec3 x){x*=uEx;return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 c=texture(uC,vec2(v.x,1.-v.y));float a=min(1.,c.a);if(a<=.002){o=vec4(0);return;}
o=vec4(pow(aces(c.rgb/a),vec3(1./2.2)),a);}`;
const portReady = () => typeof HUM != 'undefined' && HUM && PR && PR.ch && gl && !gl.isContextLost();
/* the off-screen target: multisampled when the GPU allows it, resolved into a plain one to read */
function portTarget(w, h) {
  /* a few sizes are kept (the list's small ones, the profile's large one and its lighter one while it turns) */
  const id = w + 'x' + h, had = PORT.fbs.get(id);
  if (had) { PORT.fbs.delete(id); PORT.fbs.set(id, had); return had }
  while (PORT.fbs.size >= 3) {
    const [k, o] = PORT.fbs.entries().next().value; PORT.fbs.delete(k);
    for (const t of o.tx) gl.deleteTexture(t); for (const f of o.f) gl.deleteFramebuffer(f); for (const r of o.rb) gl.deleteRenderbuffer(r);
  }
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
  PORT.fbs.set(id, F);
  return F;
}
/* everything they carry, as in the woods and on the main menu: what is in their hands (with its light spot), on the belt and on the
   head (85 heldProps). They are things, not clothes, and drawn like the things in the woods. */
function portProps(e, LU) {
  const L = []; heldProps(e, L); if (!L.length) return;
  gl.useProgram(PR.st.p); setU(PR.st, {...LU, ...wxU(), uMoss: 0, uFR: 0, uTreeS: 0, uBend: 0, uWd: WXN.uW});
  for (const p of L) {
    const M = MS[p.m]; if (!M) continue;
    iN = 0; push(p.p[0], p.p[1], p.p[2], 1, p.q, ...(p.s || [1, 1, 1]), .4);
    gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferData(gl.ARRAY_BUFFER, iA.subarray(0, IF), gl.DYNAMIC_DRAW); drawI(M, 0, 1);
  }
}
/* a lit torch in a hand is drawn as fire too: the flame in the game is a billboard that only the full scene draws, so here
   it is painted on the finished picture at the wick's place, softly, in the same warm colours */
function portFlame(cv, e, VP, W, Hh) {
  const p = e.lp; if (!p || !cv || !cv.getContext) return;
  const pr = q => { const w = VP[3] * q[0] + VP[7] * q[1] + VP[11] * q[2] + VP[15]; if (w <= .01) return null; return [(VP[0] * q[0] + VP[4] * q[1] + VP[8] * q[2] + VP[12]) / w, (VP[1] * q[0] + VP[5] * q[1] + VP[9] * q[2] + VP[13]) / w] };
  const a = pr(p), b = pr([p[0], p[1] + .30, p[2]]); if (!a || !b) return;
  const sx = (a[0] + 1) / 2 * W, sy = (1 - a[1]) / 2 * Hh, h = abs((1 - b[1]) / 2 * Hh - sy);
  if (!(h > 1.2) || sx < -h * 2 || sx > W + h * 2 || sy < -h || sy > Hh + h * 2) return;
  const c = cv.getContext('2d'); if (!c) return;
  const w = h * .27, shape = (k, yo) => {
    c.beginPath(); c.moveTo(sx - w * k, sy - h * .02 + yo);
    c.bezierCurveTo(sx - w * k * 1.25, sy - h * .42 + yo, sx - w * k * .35, sy - h * .72 + yo, sx + w * k * .10, sy - h * 1.02 + yo);
    c.bezierCurveTo(sx + w * k * .55, sy - h * .66 + yo, sx + w * k * 1.25, sy - h * .36 + yo, sx + w * k, sy - h * .02 + yo);
    c.closePath(); c.fill();
  };
  c.save(); c.globalCompositeOperation = 'lighter';
  const halo = c.createRadialGradient(sx, sy - h * .38, 0, sx, sy - h * .38, h * 1.25);
  halo.addColorStop(0, 'rgba(255,150,50,.5)'); halo.addColorStop(.45, 'rgba(255,110,25,.2)'); halo.addColorStop(1, 'rgba(255,90,10,0)');
  c.fillStyle = halo; c.beginPath(); c.arc(sx, sy - h * .38, h * 1.25, 0, TAU); c.fill();
  const outer = c.createLinearGradient(0, sy, 0, sy - h);
  outer.addColorStop(0, 'rgba(255,205,120,.95)'); outer.addColorStop(.4, 'rgba(255,150,45,.9)'); outer.addColorStop(.8, 'rgba(255,95,20,.55)'); outer.addColorStop(1, 'rgba(255,70,10,0)');
  c.fillStyle = outer; shape(1, 0);
  const inner = c.createLinearGradient(0, sy, 0, sy - h * .75);
  inner.addColorStop(0, 'rgba(255,250,225,.95)'); inner.addColorStop(.5, 'rgba(255,225,150,.7)'); inner.addColorStop(1, 'rgba(255,160,60,0)');
  c.fillStyle = inner; shape(.48, 0);
  c.restore();
}
/* a person with this look, standing at rest, facing +z. To be seen from another side the camera and the lights go round
   them (portDraw's yaw): turned themselves, a step at a time with no time to follow, their hips, legs and arms were still
   on the way round when the picture was made, twisted at the elbows and knees, and the clothes with them (owner message 246) */
/* a look's key: a person's look, or a monster's ({mon: 1, sk: its skin}, for an AI monster's profile) */
const portKey = ap => !ap ? '' : ap.mon ? 'mon' + (ap.sk | 0) + (ap.mt == 2 ? 's' + (MS.skin | 0) + (ap.fm | 0) : ap.mt == 3 ? 'f' + shrikeReady() : ap.mt ? 'p' + (MS.pale | 0) : '') : JSON.stringify(cleanAp(ap));
function portPerson(ap) {
  const key = portKey(ap);
  let e = PORT.ent;
  if (!e || PORT.key != key) {
    if (ap.mon) { e = mkMonster({id: 9991, mtype: mtypeOf(ap), skin: clamp(ap.sk | 0, 0, PALM.length - 1), eye: .35}); if (isShrike(e)) e.look = (e.yaw || 0) + .8/* a beak is seen from the side */; if (isSkin(e) && ap.fm) Object.assign(e, {fm: 1, form: 1, dis: ap.dis || AP0, wrD: 4}) }
    else { e = mkHunter0({id: 9990, ap: cleanAp(ap), name: '', show: 1}); menuEquip(e, e.ap.st, true) }   // (dressed, with what they start with in hand and on the belt, as on the main menu)
    PORT.ent = e; PORT.key = key; e.settled = 0;
  }
  e.pos = [0, 0, 0]; e.vel = [0, 0, 0]; e.yaw = e.look = 0; e.pitch = -.04;
  /* a few steps of the rig at rest, so the stance, the hands and the face settle (the first step places everything); then
     they hold still: every side of them is a side of one figure, and turning them costs the drawing only */
  if (!e.settled) for (let i = 0; i < 24; i++) { if (e.ap) e.fat = e.ap.b; e.rig.update(e, 1 / 30, () => 0) }
  e.settled = 1;
  return e;
}
/* how big a monster is, measured once it has settled from its joints (fur and claws a little past them): its height,
   and how far it reaches out to the side or forward (a monster is broad, and leans its head out in front) */
function portMonSize(e) {
  if (e.msz) return e.msz;
  let y = 0, r = 0;
  for (const v of Object.values(e.rig.w || {})) if (v && typeof v == 'object' && v.length >= 3 && isFinite(v[0]) && isFinite(v[1]) && isFinite(v[2]) && v[1] > .02) { y = max(y, v[1]); r = max(r, hypot(v[0], v[2])) }
  return e.msz = {h: clamp(y + .3, 1.6, 4.5), r: clamp(r + .3, .6, 2.5)};
}
/* the studio: a soft white key front left, a cool fill front right, a gentle rim behind, a low bounce and a bright
   base light. up: how tall what stands in it is (1: a person of 1.76 m); mon: a monster's size (0: no monster);
   turn: goes round with the camera */
function portLight(cam, VP, up, mon = 0, turn = v => v) {
  const LP = new Float32Array(32), LC = new Float32Array(24), LD = new Float32Array(32).fill(-2);
  const L = [[[-1.6, 2.1 * up + .4, 2.4], 10, [12.5, 11.6, 10.2]], [[1.7, 1.8 * up + .1, 2.0], 10, [4.6, 4.8, 5.2]], [[1.4, 2.1, -1.6], 9, [3.8, 4.3, 5.2]], [[0, -.2, 1.5], 5, [1.3, 1.05, .8]]];
  /* a monster is bigger and the camera further back: the studio grows with it (same light on it as on a person) */
  const ls = mon || 1;
  L.forEach(([p, r, c], i) => { LP.set([...turn([p[0] * ls, i ? p[1] * ls : p[1], p[2] * ls]), r * ls], i * 4); LC.set(c.map(v => v * (mon ? ls * ls * .8 : 1)), i * 3); LD.set([0, 0, 0, -2], i * 4) });
  return {uNR: 0, uCam: cam, uSunD: [0, 1, 0], uSunC: [0, 0, 0], uAmU: [.15, .16, .185], uAmD: [.085, .085, .09], uNL: L.length, uLP: LP, uLC: LC, uLD: LD, uTL: -1, uTS: 0,
    uSM: VP, uTM: VP, uShT: T(SH.sun, 3), uToT: T(SH.tor, 4), uTime: 0, uSunS: 0, ...sbUniforms(false), uMk: T(MASKTEX, 8), uPap: T(mapTex(), 14), uWsp: T(mapSpotTex(), 13), uMW: MASK_W, uA: T(TA, 0, gl.TEXTURE_2D_ARRAY), uN: T(TN, 1, gl.TEXTURE_2D_ARRAY), uNo: T(TNoise, 2), uVP: VP, uFl: 1};
}
/* the picture drawn in F, as a 2D canvas (o.into: that one) */
function portOut(F, W, Hh, o = {}) {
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
/* draws the look into a canvas (w x h CSS pixels at the device's pixel ratio, up to 2) */
function portDraw(ap, o = {}) {
  if (!portReady()) return null;
  const fr = PORT_FRAME[o.frame] || PORT_FRAME.bust, dpr = min(2, o.dpr || devicePixelRatio || 1);
  const W = max(16, round(o.w * dpr)), Hh = max(16, round(o.h * dpr));
  const e = portPerson(ap), asp = W / Hh, yw = -(o.yaw || 0), turn = v => [v[0] * cos(yw) + v[2] * sin(yw), v[1], v[2] * cos(yw) - v[0] * sin(yw)];
  let k = sizeOf(e) * HUMAN_H, ty = fr.y * k;
  let hz = 0, hs = 0;   // hz, hs: how far before and beside its feet the head hangs
  if (skinIs(e)) { k = HUMAN_H; ty = fr.y * k }
  else if (e.mon) {
    /* a monster: the whole of it in the frame, as wide as it is (a tall narrow box backs the camera off) */
    const m = portMonSize(e), full = fr == PORT_FRAME.full, fit = full ? 1.02 * m.r / (fr.h * 1.2 * asp) : 0;
    k = max(m.h * (full ? 1.1 : 1), fit); ty = full ? .49 * m.h : fr.y * m.h;
    /* (the Skinwalker's head hangs low and far out before it: its picture is of that) */
    if (isSkin(e) && !full) { const h = e.rig.w.hea; ty = h[1] - .02 * k; hz = h[2] + 1.7; hs = h[0] * .8 }
    /* (the Shrike's is small, on a neck like a bird's: nearer) */
    if (isShrike(e) && !full) { const h = e.rig.w.hea; k = 1.12 * m.h; ty = h[1] - .07 * k; hz = h[2]; hs = h[0] + e.rig.w.Rh[6] * .24 }
  }
  /* the camera, in front of the person (who faces +z), looking a little down; yaw: how far they are turned in the picture (0: to the camera) */
  const hy = fr.h * 1.2, hx = hy * asp;
  let cam = turn([hs, ty + fr.d * fr.tilt * 4, fr.d * k / 1.76 + .1 + hz]), at = turn([hs, ty, min(hz, 1)]), half = hy * .42;
  const cl = PORT_CLOSE[o.close];
  if (cl) {
    at = cl.at && e.rig.w && e.rig.w[cl.at] ? add(e.rig.w[cl.at], [cl.off || 0, 0, 0]) : [0, cl.y * k, 0];
    cam = add(at, turn(mul(norm([sin(cl.yaw), cl.tilt, cos(cl.yaw)]), 2))); half = cl.h / 2 * 1.02;
  }
  const view = M4.look(cam, at, [0, 1, 0]), proj = M4.persp(half * asp, half, .1, cl && cl.far ? 2 + cl.far : 30), VP = M4.mul(proj, view);
  const LU = portLight(cam, VP, k / 1.76, e.mon ? max(1, k / HUMAN_H) : 0, turn);
  const F = portTarget(W, Hh);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms || F.read); gl.viewport(0, 0, W, Hh);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  const hide = CAMV.hide; CAMV.hide = null; KITQ.now = 1;   /* a picture that is kept: the fine kit, now */
  try { drawChars(PR.ch, VP, null, LU, cam, [e]); if (!e.mon) portProps(e, LU) } finally { CAMV.hide = hide; KITQ.now = 0 }
  const out = portOut(F, W, Hh, o);
  if (!e.mon && e.lt && e.lt.lit && e.lt.k == 'torch') { try { portFlame(out, e, VP, W, Hh) } catch (x) {} }
  return out;
}
/* Portraits stay on this device from one visit to the next: to dress somebody takes a second or so each, and a list of
   friends is full of them. One made by an older version of the game is shown at once and quietly made again */
const PKEEP = {db: null, n: 0, max: 160, wait: 1500, v: (document.querySelector('meta[name=gw-build]') || {}).content || '', off: typeof indexedDB == 'undefined' || !!window.__T && !window.__PKEEP};
const portDb = () => PKEEP.db ||= new Promise(ok => {
  const no = () => { PKEEP.off = true; ok(null) }, tm = setTimeout(no, PKEEP.wait);   // (a slow device: this one is drawn; when it does open, it is used after all)
  try { const r = indexedDB.open('gw-port', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', {keyPath: 'k'}).createIndex('at', 'at'); r.onsuccess = () => { clearTimeout(tm); PKEEP.off = false; PKEEP.db = Promise.resolve(r.result); ok(r.result) }; r.onerror = r.onblocked = no } catch (e) { no() }
});
async function portKept(k) {
  const db = await portDb(), q = db && await new Promise(ok => { const r = db.transaction('p').objectStore('p').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null) }); if (!q) return null;
  const im = await createImageBitmap(q.b), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); im.close(); return {c, old: q.v != PKEEP.v};
}
function portKeep(k, c) {
  if (PKEEP.off) return;
  c.toBlob(async b => { try {
    const db = b && await portDb(); if (!db) return; const s = db.transaction('p', 'readwrite').objectStore('p'); s.put({k, b, v: PKEEP.v, at: Date.now()});
    /* the oldest go */
    if (PKEEP.n++ % 20 == 0) s.count().onsuccess = e => { let n = e.target.result - PKEEP.max; if (n > 0) s.index('at').openCursor().onsuccess = e => { const q = e.target.result; if (q && n-- > 0) { q.delete(); q.continue() } } };
  } catch (e) {} }, 'image/webp', .92);
}
const portPut = (k, c) => { PORT.cache.set(k, c); while (PORT.cache.size > 60) PORT.cache.delete(PORT.cache.keys().next().value) };
/* a portrait for a look, from the cache or made soon. Calls back with a canvas (null if it cannot be drawn), and once more
   when an old one has been made again */
function portrait(ap, o, cb) {
  const key = (o.frame || 'bust') + o.w + 'x' + o.h + portKey(ap);
  const c = PORT.cache.get(key);
  if (c) { PORT.cache.delete(key); PORT.cache.set(key, c); cb(c); return }   // most recently used last
  const j = {key, ap, o, cb}, make = () => { PORT.queue.push(j); portPump() }; if (PKEEP.off) return make();
  portKept(key).catch(() => null).then(h => { if (h) { portPut(key, h.c); try { cb(h.c) } catch (e) {} if (!h.old) return; j.again = 1 } make() });
}
function portPump() {
  if (PORT.busy || !PORT.queue.length) return;
  PORT.busy = true;
  /* between frames, as many as fit in a few milliseconds (at least one), so a list fills in quickly and the menu keeps moving */
  setTimeout(() => {
    PORT.busy = false;
    const t0 = performance.now();
    do {
      const at = max(0, PORT.queue.findIndex(j => !j.again)), j = PORT.queue[at]; if (!j) break;   // (what has a picture already comes last)
      let c = j.again ? null : PORT.cache.get(j.key);
      /* the fine worn things are built a few ms at a time first (made all at once, they held the page for a second
         or more on a phone, in the middle of a night if the list was opened from the pause menu) */
      if (!c && j.ap && !j.ap.mon) { const A = wornAp(cleanAp(j.ap)); if (!dressed(A)) { kitPump(max(1, 8 - (performance.now() - t0))); if (!dressed(A)) break } }
      PORT.queue.splice(at, 1);
      if (!c) {
        try { c = portDraw(j.ap, j.o) } catch (e) { console.warn('portrait:', e && e.message); c = null }
        if (c) { portPut(j.key, c); portKeep(j.key, c) } else if (j.again) continue;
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
  let now = 1;   // (one that is there already does not fade in again each time its list is filled)
  portrait(ap, o, c => {
    if (!c) { box.classList.add('none'); return }
    const was = box.querySelector('canvas'); if (was) { was.width = c.width; was.height = c.height; was.getContext('2d').drawImage(c, 0, 0); return }
    const v = document.createElement('canvas'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0);
    box.append(v); if (now) { v.style.transition = 'none'; box.classList.add('in') } else requestAnimationFrame(() => box.classList.add('in'));
  });
  now = 0; return box;
}
/* the large, turnable portrait of a profile: drag (or a stick, or arrow keys while it has focus) to turn the person */
function portStage(box, ap, o) {
  box.textContent = ''; box.classList.remove('in', 'none');
  /* two canvases: the sharp one at rest, and a lighter one (fewer pixels to draw and read back) shown while the
     person turns, so dragging stays smooth on a phone; the sharp one comes back once they stop */
  const cv = document.createElement('canvas'), lo = document.createElement('canvas'); lo.className = 'lo'; lo.hidden = true; box.append(cv, lo);
  const S = {yaw: .32, want: .32, raf: 0, drag: null, ap};
  const draw = fast => {
    const r = box.getBoundingClientRect(); if (!r.width || !r.height) return false;
    const dpr = min(2, devicePixelRatio || 1);
    fast = fast && dpr > 1;   // at one pixel per point the sharp one is already light
    try {
      const ok = !!portDraw(S.ap, {...o, w: r.width, h: r.height, yaw: S.yaw, into: fast ? lo : cv, dpr: fast ? 1 : dpr});
      if (ok) { lo.hidden = !fast; cv.style.visibility = fast ? 'hidden' : '' }
      return ok;
    } catch (e) { console.warn('portrait:', e && e.message); return false }
  };
  const spin = () => {
    S.raf = 0; S.yaw = lerp(S.yaw, S.want, .35); if (abs(S.yaw - S.want) < .002) S.yaw = S.want;
    const moving = S.yaw != S.want || S.drag != null;
    draw(moving);
    if (S.yaw != S.want) S.raf = requestAnimationFrame(spin);
    else if (moving) { clearTimeout(S.rest); S.rest = setTimeout(() => { if (!S.raf && S.drag == null && box.isConnected) draw(false) }, 120) }
  };
  S.turn = d => { S.want += d; if (!S.raf) S.raf = requestAnimationFrame(spin) };
  /* the class while turning is "turning", not "drag": the menu's "Drag to turn" hint is styled by a page-wide .drag
     rule (placed at the bottom of the screen, faded in, hidden on phones), which made the figure jump away and fade
     out, or vanish outright on a phone, for as long as it was being turned (owner message 79) */
  box.onpointerdown = e => { S.drag = e.clientX; try { box.setPointerCapture(e.pointerId) } catch (x) {} box.classList.add('turning') };
  box.onpointermove = e => { if (S.drag == null) return; S.turn((e.clientX - S.drag) * .012); S.drag = e.clientX };
  box.onpointerup = box.onpointercancel = box.onlostpointercapture = () => { if (S.drag == null) return; S.drag = null; box.classList.remove('turning'); if (!S.raf) { S.raf = requestAnimationFrame(spin) } };
  /* keys and the controller: left and right turn the person; up and down move on to the other controls */
  box._arrow = x => { S.turn(x * .4); return true };
  box.onkeydown = e => {
    if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') { e.preventDefault(); S.turn(e.key == 'ArrowLeft' ? -.4 : .4) }
    else if ((e.key == 'ArrowUp' || e.key == 'ArrowDown')) { e.preventDefault(); navGo(0, e.key == 'ArrowUp' ? -1 : 1) }
  };
  box.tabIndex = 0; box.dataset.arrows = ''; box.setAttribute('role', 'img');
  /* the first picture once the box has its size (fonts and layout settle first) */
  let tries = 0, late = 0; const A = ap.mon ? null : wornAp(cleanAp(ap));
  const first = () => { if (!box.isConnected) return; if (A && !dressed(A) && ++late < 600) { kitPump(8); setTimeout(first, 16); return } if (draw()) { requestAnimationFrame(() => box.classList.add('in')); return } if (++tries < 40) setTimeout(first, 50); else box.classList.add('none') };
  requestAnimationFrame(first);
  S.redraw = () => draw(false);
  return S;
}
