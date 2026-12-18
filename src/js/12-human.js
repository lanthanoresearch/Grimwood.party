/* People: the body is the CC0 MakeHuman base mesh, baked by scripts/human/bake_human.py into
   assets/models/human.bin (+ human-morphs.bin): skinned to 48 bones with the arms down, shape morphs,
   region fields and 4 levels of detail. 16-body.js shapes and dresses one body per appearance.
   This file loads the model, compiles the character programs and draws every character
   (people with their kit, hair and name tags, and the monster). */
let HUM = null;
let HUMF = .002, HUMNECK = 1.45, HUMSPLIT = 1.05, HUMEYE = null, HUMLAND = null;
const HUMVER = 2;                    // bump whenever human.bin is re-baked (assets are cached for a day)
const HGRIP = {L: [0, 0, 1], R: [0, 0, 1]};  // rest-pose direction a held rod runs through each fist
let HFING = null;                    // finger chains per hand, rest pose: [{j:[3 joints], a:[3 axes]}] x5
let CHNB = BN;                       // bones the shader skins with (always all of them: two vec4 each)
const KITV = 28;                     // bytes per vertex of kit and monster meshes (see sdfMesh)

/* fetch with progress; file:// pages (tests) fall back to XHR */
function loadBin(url, prog) {
  const xhr = () => new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer';
    x.onprogress = e => e.total && prog && prog(e.loaded / e.total);
    x.onload = () => x.response && (x.status == 200 || x.status == 0) ? res(x.response) : rej(Error('could not load ' + url));
    x.onerror = () => rej(Error('could not load ' + url)); x.send();
  });
  if (location.protocol == 'file:') return xhr();
  return (async () => {
    const r = await fetch(url); if (!r.ok) throw Error('could not load ' + url + ' (' + r.status + ')');
    const n = +r.headers.get('content-length') || 0; if (!r.body || !n) return r.arrayBuffer();
    const rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length; prog && prog(min(1, got / n)) }
    const o = new Uint8Array(got); let k = 0; for (const p of parts) { o.set(p, k); k += p.length } return o.buffer;
  })();
}

/* kit and monster meshes: one interleaved stream (position, normal+AO, material, weights, bones) */
function charVAO(vtx, idx) {
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, vtx, gl.STATIC_DRAW);
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, KITV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, KITV, 24);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null); return va;
}
/* what attributes read when a mesh has no stream for them: "no garment, no hair, no region" */
function charDefaults() {
  gl.vertexAttrib4f(3, -127, -127, -127, -127); gl.vertexAttrib4f(4, -127, -127, -127, 0); gl.vertexAttrib4f(5, 0, 0, 0, 0);
  gl.vertexAttrib4f(9, -100, -100, -100, -100); gl.vertexAttrib4f(10, -100, -100, -100, -100);
  gl.vertexAttrib4f(11, 0, 0, 0, 0); gl.vertexAttrib4f(12, 0, 0, 0, 0); gl.vertexAttrib3f(13, 0, 0, 0);
}

/* builds every character mesh and program; called from buildAssets */
async function buildCharacters(tick) {
  await tick('Waking people', .55);
  const v = location.protocol == 'file:' ? '' : '?v=' + HUMVER;
  let got = [0, 0]; const pr = () => { $('lt').textContent = 'Waking people ' + round((got[0] * .65 + got[1] * .35) * 100) + '%' };
  const [buf, mbuf] = await Promise.all([loadBin('assets/models/human.bin' + v, f => { got[0] = f; pr() }), loadBin('assets/models/human-morphs.bin' + v, f => { got[1] = f; pr() })]);
  parseBody(buf, mbuf);
  HUM = {lods: BODY.lods, nv: BODY.nv, head: BODY.H};
  makeCharTextures(); tagInit();
  const low = Q === QUAL.low ? 'LOWQ' : '', a2c = Q.ms ? 'A2C' : '';
  PR.ch = prog(charVS(), charFS(), [low, a2c].filter(Boolean).join()); PR.chD = prog(charVS(), charFS(), 'DEPTH'); PR.chM = prog(charVS(), charFS(), 'MASK');
  bodyUpload();
  kitCache.clear();
  await tick('Waking something else', .85);
  MS.mon = monMesh(monsterBody(), Q.res * 1.5); MS.monH = monMesh(monsterHead(), Q === QUAL.high ? .0085 : .0105);
  /* a finer sculpt for close up (the coarse one carries the fur shells, shadows and distance) */
  if (Q !== QUAL.low) { $('lt').textContent = 'Waking the thing in the woods'; await new Promise(r => setTimeout(r, 0)); MS.monD = monMesh(monsterBody(), Q.res * (Q === QUAL.high ? .95 : 1.1)); MS.monHD = monMesh(monsterHead(), Q === QUAL.high ? .0062 : .0075) }
  else MS.monD = MS.monHD = null;
  monsterExtras();
}

/* the garment and style numbers the body shader reads */
const styOf = A => [A.top | 0, A.jk | 0, A.pt | 0, A.bt | 0];
function sty2Of(A) {
  const ht = A.hat | 0, fc = A.f | 0, covered = ht == 3 || fc == 4 || fc == 9 || ghillieOn(A);
  let hs = covered ? 0 : A.hair | 0; if (hs >= 2 && !hairStyleHasCards(hs)) hs = 1;
  return [A.gl | 0, A.tpt | 0, fc, hs];
}
/* beard, hat, (scarf: now its own mesh, 16w-wear.js), ghillie colour scheme + 1 */
const sty3Of = A => { const fc = A.f | 0, masked = fc == 2 || fc == 3 || fc == 4 || fc == 9 || scarfUpOn(A); return [masked || isFem(A) && !(A.beard > 0) ? 0 : A.beard | 0, A.hat | 0, 0, ghillieOn(A) ? (A.oc | 0) + 1 : 0] };

let _drawFrame = -1, _warmFrame = -1;
/* draws characters for one pass. P is PR.ch (lit), PR.chD (depth only) or PR.chM; LU are the lighting uniforms */
function drawChars(P, vp, f, LU, cam, ents) {
  if (_drawFrame != frameNo) { _drawFrame = frameNo; BODY.queue = 0; BODY.hq = 0; tagFrameStart() }
  /* the first frame of a match (behind the world's own warm-up) builds everyone's body, hair and worn things
     at once, so none of them is built later in play, a frame at a time, as a hitch */
  if (G && G.warm && _warmFrame != frameNo) { _warmFrame = frameNo; warmPeople(G.ents) }
  gl.useProgram(P.p); if (LU) setU(P, LU);
  setU(P, {uVP: vp, uSh: 0, uHairT: T(HAIRT, 11), uClothT: T(clothTex0(), 13), uCloth: 0});
  if (LU) setU(P, {uFab: T(FABT, 10, gl.TEXTURE_2D_ARRAY), uTagT: T(TAGT, 12)});
  charDefaults();
  const main = !!LU, hq = Q === QUAL.high;
  for (const e of ents) {
    if (f && !f(e)) continue;
    const r = e.rig; if (!r || !r.B) continue;
    const d = cam ? dist(e.pos, cam) : 0;
    /* only your own first-person view hides your head, and only once the camera is inside it */
    const W = r.w, hide = main && e === CAMV.hide && W && W.hea && dist(cam, W.hea) < .5 * (r.k || 1) ? 1 : 0;
    const k = dqOf(r.B);
    setU(P, {uQ: _dq, uK: k, uHide: hide, uCut: e.cut || [0, 0, 0, 0], uOnly: e.only ?? -1, uTorn: 0, uPart: e.part || [0, 0, 0, 0], uRag: r.rag ? 1 : 0});
    if (e.mon) { drawMonster(e, P, main, d); continue }
    const A = e.ap || AP0, B = bodyOf(A, G && G.phase == 'menu');
    if (!B) continue;
    if (r.setJ) r.setJ(B.J, B);
    /* a new height rescales the space the rig poses in: plant the feet afresh (the menu changes it live) */
    if (r._h !== (A.h || 1)) { if (r._h) { r.first = 1; r.drop = 0 } r._h = A.h || 1 }
    if (main) {
      const tg = tagOf(e, d, cam);
      setU(P, {uPal: palOf(A), uSty: styOf(A), uSty2: sty2Of(A), uSty3: sty3Of(A), uBlood: e.gore || 0, uIris: irisOf(A), uLook: r.look || [0, 0, 1, 0],
        uFem: isFem(A) ? 1 : 0, uAge: clamp(A.ag ?? .15, 0, 1), uLand: B.land, uEyeL: [...B.eyes.L, 0], uEyeR: [...B.eyes.R, 0], uTagA: tg ? tg.a : 0,
        uWet: wetOf(e), uMud: mudOf(e)});
      if (tg) setU(P, {uTag: tg.uv, uTagC: [...B.tag.c, 0], uTagU: [...B.tag.u, 0], uTagV: [...B.tag.v, 0]});
    }
    setU(P, {uKind: 0, uBlink: r.blink || 0, uBlinkU: BODY.H.blinkUnit});
    let lod = main ? (d < (hq ? 6 : 3.5) ? 0 : d < 15 ? 1 : d < 38 ? 2 : 3) : (d < 9 ? 2 : 3);
    if (main && Q === QUAL.low) lod = max(lod, 1);
    const body = () => { const L = BODY.lods[lod]; gl.bindVertexArray(B.va); gl.drawElements(gl.TRIANGLES, L[1], gl.UNSIGNED_SHORT, L[0] * 2); ST.dc++; ST.tri += L[1] / 3 };
    const kit = () => {
      if (!main && d > 14) return;
      const km = kitFor(A, B); if (km && km.n) { setU(P, {uKind: 1}); gl.bindVertexArray(km.va); gl.drawElements(gl.TRIANGLES, km.n, km.t, 0); ST.dc++; ST.tri += km.n / 3 }
      drawWear(e, A, B, P, main, d);
      if (main && d < 9 && !hide) drawShells(A, B, P, d);
      if (d < (main ? 30 : 10)) drawHair(e, A, B, P, main, d);
      setU(P, {uKind: 0});
    };
    if (e.only >= 0) { body(); continue }
    if (e.gib == 'head') { setU(P, {uPart: [2, 0, 0, 0]}); body(); kit(); continue }
    if (e.headless) { setU(P, {uPart: [-2, 0, 0, 0]}); body(); continue }
    if (e.torn) { setU(P, {uTorn: 1, uPart: [1, HUMSPLIT + .01, .05, 0]}); body(); setU(P, {uPart: [-1, HUMSPLIT - .01, .05, 0]}); body(); setU(P, {uTorn: 0, uPart: [0, 0, 0, 0]}); kit(); continue }
    body(); kit();
  }
}
