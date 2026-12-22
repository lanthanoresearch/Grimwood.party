/* ===== What you see while hidden (world-buildings.md: hiding must feel like hiding) =====
   Tucked into a hiding place, your eye sits just inside its opening and the place itself frames the view: the gap
   between a wardrobe's doors, a locker's vents, the confessional's grille, the underside of a bed or a table with its
   legs, the boards and joists over you under a trailer or a porch, the round mouth of a hollow log, the slab of rock
   over you, leaves and twigs all round you in a thicket, the canvas of a tent round its door. You can turn your head
   only as far as the opening lets you see out (bldHideCam).
   Drawn once per kind and screen size as a 2D layer between the 3D view and the HUD; it costs nothing per frame. */

/* which frame a hiding place gets */
const HV_KIND = {wardrobe: 'slit', closet: 'slit', locker: 'vent', confess: 'grille', bed: 'bed', bunk: 'bed', table: 'table', tablec: 'table',
  desk: 'table', bench: 'table', wagon: 'table', trailer: 'joists', porch: 'joists', pew: 'pew', hlog: 'log', shelter: 'rock', thicket: 'leaves', tent: 'tent', ditch: 'ditch', outhouse: 'slit'};
const HV = {el: null, key: '', on: 0};

/* how far the view may turn from straight out of the opening, by kind: [yaw, pitch down, pitch up] (radians) */
const HV_LOOK = {slit: [.45, .35, .3], vent: [.5, .3, .25], grille: [.6, .35, .3], bed: [1.0, .15, .3], table: [1.2, .2, .45], joists: [1.1, .1, .3],
  pew: [.9, .15, .4], log: [.4, .2, .2], rock: [1.0, .25, .3], leaves: [1.4, .5, .6], tent: [.7, .3, .35], ditch: [1.3, .1, .7]};
function hvClampDir(h, D) {
  const L = HV_LOOK[HV_KIND[h.k]] || [1, .4, .4];
  const yaw = atan2(D[0], D[2]), pit = asin(clamp(D[1], -1, 1));
  const y = h.yaw + clamp(wrapA(yaw - h.yaw), -L[0], L[0]), p = clamp(pit, -L[1], L[2]);
  return [sin(y) * cos(p), sin(p), cos(y) * cos(p)];
}

function hvDraw(kind, W, H) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), R = rng(kind.length * 131 + 7), m = min(W, H);
  const dark = a => `rgba(5,5,4,${a})`;
  /* a soft dark edge: fill path p with near-black, blurred so the opening's rim is not a cut-out */
  const mass = (path, col = dark(.97), blur = .02) => { g.save(); g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = m * blur; g.fillStyle = col; g.beginPath(); path(); g.fill(); g.restore() };
  /* faint grain on a dark surface: lines along a direction, a little light caught on them */
  const grain = (x0, y0, x1, y1, n, horiz, a = .05) => { g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.strokeStyle = `rgba(120,95,70,${a})`; g.lineWidth = max(1, m / 500);
    for (let i = 0; i < n; i++) { g.beginPath(); if (horiz) { const y = y0 + R() * (y1 - y0); g.moveTo(x0, y); g.bezierCurveTo(x0 + (x1 - x0) * .3, y + (R() - .5) * m * .02, x0 + (x1 - x0) * .7, y + (R() - .5) * m * .02, x1, y + (R() - .5) * m * .01) } else { const x = x0 + R() * (x1 - x0); g.moveTo(x, y0); g.bezierCurveTo(x + (R() - .5) * m * .02, y0 + (y1 - y0) * .3, x + (R() - .5) * m * .02, y0 + (y1 - y0) * .7, x + (R() - .5) * m * .01, y1) } g.stroke() } g.restore() };
  /* everything outside the opening a little darker toward the corners */
  const vign = (a = .55) => { const v = g.createRadialGradient(W / 2, H / 2, m * .3, W / 2, H / 2, Math.hypot(W, H) * .6); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H) };
  if (kind == 'slit' || kind == 'vent' || kind == 'grille') {
    /* two doors pulled almost shut: a tall gap of light between them, the doors' edges just catching it */
    const gw = W * (kind == 'slit' ? .075 : .05), cx = W * .5 + (R() - .5) * W * .03;
    mass(() => { g.moveTo(0, 0); g.lineTo(cx - gw / 2, 0); g.lineTo(cx - gw / 2 - W * .006, H); g.lineTo(0, H) });
    mass(() => { g.moveTo(W, 0); g.lineTo(cx + gw / 2, 0); g.lineTo(cx + gw / 2 + W * .01, H); g.lineTo(W, H) });
    grain(0, 0, cx - gw / 2, H, 60, 0); grain(cx + gw / 2, 0, W, H, 60, 0);
    g.strokeStyle = 'rgba(150,130,100,.12)'; g.lineWidth = max(1, m / 300); g.beginPath(); g.moveTo(cx - gw / 2, 0); g.lineTo(cx - gw / 2 - W * .006, H); g.moveTo(cx + gw / 2, 0); g.lineTo(cx + gw / 2 + W * .01, H); g.stroke();
    if (kind == 'vent') {
      /* a locker: no gap, but louvred vents across the door at eye height */
      mass(() => g.rect(cx - gw / 2 - 2, 0, gw + W * .012, H), dark(.97), 0);
      for (let i = 0; i < 6; i++) { const y = H * (.3 + i * .065); g.clearRect(W * .22, y, W * .56, H * .022); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(W * .22, y + H * .014, W * .56, H * .008) }
    }
    if (kind == 'grille') {
      /* the confessional: a lattice window in its door */
      mass(() => g.rect(cx - gw / 2 - 2, 0, gw + W * .012, H), dark(.97), 0);
      const x0 = W * .3, x1 = W * .7, y0 = H * .22, y1 = H * .62, s = m * .055;
      g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.clearRect(x0, y0, x1 - x0, y1 - y0);
      g.strokeStyle = dark(.95); g.lineWidth = s * .32; for (let t = -H; t < W + H; t += s) { g.beginPath(); g.moveTo(t, y0 - 10); g.lineTo(t + (y1 - y0) + 20, y1 + 10); g.stroke(); g.beginPath(); g.moveTo(t, y1 + 10); g.lineTo(t + (y1 - y0) + 20, y0 - 10); g.stroke() }
      g.restore();
    }
    vign(.4);
  } else if (kind == 'bed' || kind == 'table' || kind == 'joists' || kind == 'pew') {
    /* lying under it: its underside fills the top of the view, its legs stand at the sides, the floor runs away */
    const top = H * (kind == 'pew' ? .5 : kind == 'bed' ? .4 : kind == 'joists' ? .33 : .3);
    if (kind == 'bed') {
      /* slats and the sagging mattress, the blanket hanging down in folds at the front */
      mass(() => { g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, top * .7); for (let x = W; x >= 0; x -= W / 40) g.lineTo(x, top * .7 + top * (.18 + .12 * sin(x / W * 23 + R())) + R() * top * .05); g.lineTo(0, top) });
      grain(0, 0, W, top * .7, 30, 1, .04);
      g.fillStyle = 'rgba(60,45,35,.25)'; for (let i = 0; i < 9; i++) g.fillRect(0, top * (.08 + i * .07), W, top * .012);
    } else if (kind == 'joists') {
      /* boards over you with light between them, heavy joists across */
      mass(() => g.rect(0, 0, W, top));
      for (let i = 0; i < 5; i++) mass(() => g.rect(W * (.05 + i * .23), 0, W * .05, top * 1.25));
      g.fillStyle = 'rgba(140,120,90,.07)'; for (let i = 0; i < 12; i++) g.fillRect(W * R(), 0, max(1, m / 400), top);
      /* the skirt boards on the far side, light only between them */
      mass(() => { g.rect(0, H * .52, W, H * .1) }, dark(.85), .01); for (let i = 0; i < 18; i++) g.clearRect(W * (i + .5) / 18, H * .53, W * .006, H * .08);
    } else {
      /* a table, a desk, a workbench, a cart: the top's underside, a stretcher rail, two legs */
      mass(() => g.rect(0, 0, W, top));
      mass(() => g.rect(0, top * .95, W, top * .12), dark(.9), .01);
      grain(0, 0, W, top, 26, 1, .045);
    }
    const lg = kind == 'pew' ? 0 : W * .07;
    if (lg) { mass(() => g.rect(W * .04, 0, lg, H * .82)); mass(() => g.rect(W * .96 - lg, 0, lg, H * .78)) }
    if (kind == 'pew') { mass(() => g.rect(0, 0, W, top)); grain(0, 0, W, top, 30, 1, .05); for (const x of [.15, .85]) mass(() => g.rect(W * x - W * .03, top * .9, W * .06, H * .35)) }
    /* the floor close under your face */
    const fl = g.createLinearGradient(0, H * .78, 0, H); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, 'rgba(8,6,5,.85)'); g.fillStyle = fl; g.fillRect(0, H * .78, W, H * .22);
    vign(.5);
  } else if (kind == 'log') {
    /* inside a hollow log: a rough round mouth, rotten wood and moss round its rim */
    g.fillStyle = dark(.98); g.fillRect(0, 0, W, H);
    g.save(); g.globalCompositeOperation = 'destination-out'; g.shadowColor = '#000'; g.shadowBlur = m * .05; g.beginPath();
    const rx = m * .36, ry = m * .3, cx = W * .5, cy = H * .55;
    for (let a = 0; a <= TAU + .01; a += TAU / 48) { const k = 1 + .07 * sin(a * 5 + 1) + .05 * sin(a * 11) + (R() - .5) * .04; const x = cx + cos(a) * rx * k, y = cy + sin(a) * ry * k; a ? g.lineTo(x, y) : g.moveTo(x, y) }
    g.fill(); g.restore();
    /* the inside of the bark, rings of it running away from you */
    g.strokeStyle = 'rgba(90,70,50,.12)'; g.lineWidth = max(1, m / 260); for (let i = 1; i < 6; i++) { g.beginPath(); g.ellipse(cx, cy, rx * (1 + i * .18), ry * (1 + i * .2), 0, 0, TAU); g.stroke() }
    g.fillStyle = 'rgba(40,55,25,.35)'; for (let i = 0; i < 70; i++) { const a = PI * (1.05 + R() * .9), r = 1 + R() * .12; g.beginPath(); g.arc(cx + cos(a) * rx * r, cy + sin(a) * ry * r, m * (.004 + R() * .01), 0, TAU); g.fill() }
  } else if (kind == 'rock') {
    /* under a rock shelter: the slab over you, its broken lip, the rock wall beside you, grit by your face */
    mass(() => { g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H * .3); for (let x = W; x >= 0; x -= W / 26) g.lineTo(x, H * (.3 + .09 * (x / W)) + (R() - .5) * H * .05); g.lineTo(0, H * .44) });
    mass(() => { g.moveTo(0, H * .4); g.lineTo(W * .16 + R() * W * .02, H * .45); for (let y = H * .45; y < H; y += H / 12) g.lineTo(W * (.12 + .06 * R()) + (y / H) * W * .05, y); g.lineTo(0, H) });
    g.fillStyle = 'rgba(120,115,100,.06)'; for (let i = 0; i < 400; i++) { const x = R() * W, y = R() * H * .4; g.fillRect(x, y, max(1, m / 400), max(1, m / 400)) }
    g.fillStyle = 'rgba(50,60,35,.25)'; for (let i = 0; i < 40; i++) { const x = R() * W, y = H * (.3 + .1 * x / W) + (R() - .3) * H * .05; g.beginPath(); g.arc(x, y, m * (.004 + R() * .012), 0, TAU); g.fill() }
    const fl = g.createLinearGradient(0, H * .82, 0, H); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, 'rgba(8,7,5,.8)'); g.fillStyle = fl; g.fillRect(0, H * .82, W, H * .18);
    vign(.5);
  } else if (kind == 'leaves') {
    /* deep in a thicket: leaves and twigs all round you, thicker the nearer the edge, a few right across the view */
    const leaf = (x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .45, s, 0); g.quadraticCurveTo(0, s * .45, -s, 0); g.fill(); g.restore() };
    g.strokeStyle = 'rgba(10,9,6,.95)';
    for (let i = 0; i < 26; i++) { const e = R() < .5, x0 = e ? (R() < .5 ? 0 : W) : R() * W, y0 = e ? R() * H : (R() < .5 ? 0 : H); g.lineWidth = m * (.004 + R() * .007); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(W * (.3 + R() * .4), H * (.3 + R() * .4), W * R(), H * R()); g.stroke() }
    for (let i = 0; i < 900; i++) {
      const x = R() * W, y = R() * H, d = Math.hypot((x - W / 2) / W, (y - H * .5) / H) * 2;
      if (R() > d * d * 1.6 + .04) continue;
      const s = m * (.02 + R() * .06) * (.6 + d), l = R();
      leaf(x, y, s, R() * TAU, `rgba(${4 + 10 * l | 0},${7 + 16 * l | 0},${3 + 6 * l | 0},${.85 + .15 * R()})`);
    }
    vign(.6);
  } else if (kind == 'ditch') {
    /* lying in a ditch: the banks rise either side, branches and brush across the sky over you */
    mass(() => { g.moveTo(0, H); g.lineTo(0, H * .25); for (let y = H * .25; y < H; y += H / 14) g.lineTo(W * (.16 + .05 * sin(y * .03)) + R() * W * .02 + (y / H - .25) * W * .06, y); g.lineTo(W * .26, H) });
    mass(() => { g.moveTo(W, H); g.lineTo(W, H * .22); for (let y = H * .22; y < H; y += H / 14) g.lineTo(W * (.84 - .05 * sin(y * .03)) - R() * W * .02 - (y / H - .22) * W * .06, y); g.lineTo(W * .74, H) });
    g.strokeStyle = 'rgba(6,5,4,.96)';
    for (let i = 0; i < 9; i++) { const y = H * (.02 + R() * .3); g.lineWidth = m * (.008 + R() * .014); g.beginPath(); g.moveTo(-10, y + (R() - .5) * H * .1); g.quadraticCurveTo(W * .5, y + (R() - .5) * H * .08, W + 10, y + (R() - .5) * H * .1); g.stroke() }
    for (let i = 0; i < 60; i++) { const x = R() * W, y = H * (R() * .3); g.lineWidth = m * .003; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * m * .12, y + (R() - .3) * m * .08); g.stroke() }
    vign(.5);
  } else if (kind == 'tent') {
    /* inside a tent: the canvas walls slope up to the ridge, the door open in a triangle, its flap tied back */
    g.fillStyle = 'rgba(28,22,14,.96)'; g.fillRect(0, 0, W, H);
    g.save(); g.globalCompositeOperation = 'destination-out'; g.shadowColor = '#000'; g.shadowBlur = m * .03; g.beginPath(); g.moveTo(W * .5, H * .08); g.lineTo(W * .82, H * 1.02); g.lineTo(W * .2, H * 1.02); g.closePath(); g.fill(); g.restore();
    /* the flap tied back on one side, folds in the canvas */
    mass(() => { g.moveTo(W * .5, H * .08); g.quadraticCurveTo(W * .3, H * .45, W * .27, H * 1.02); g.lineTo(W * .2, H * 1.02); g.closePath() }, 'rgba(40,30,18,.97)', .01);
    g.strokeStyle = 'rgba(120,90,55,.08)'; g.lineWidth = max(1, m / 200); for (let i = 0; i < 14; i++) { const x = W * R(); g.beginPath(); g.moveTo(W * .5, 0); g.quadraticCurveTo(x * .8 + W * .1, H * .4, x, H); g.stroke() }
    vign(.45);
  }
  return cv;
}
/* every frame (85 camFor sets CAMV.hide to you while hidden): show the frame for your hiding place, or none */
function hvTick() {
  const me = G.me, h = me && me.hide, kind = h && !me.mon && alive(me) && G.phase == 'play' ? HV_KIND[h.k] : null;
  if (!kind) { if (HV.el && HV.on) { HV.el.style.opacity = 0; HV.on = 0 } return }
  if (!HV.el) {
    const c = document.createElement('canvas'); c.id = 'hideV';
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;transition:opacity .35s;opacity:0';
    const gc = $('c'); if (gc && gc.after) gc.after(c); else document.body.append(c); HV.el = c;
  }
  /* drawn at the screen's size (no sharper than 1.5x: these are soft shapes) */
  const dpr = min(1.5, window.devicePixelRatio || 1), W = round(innerWidth * dpr), H = round(innerHeight * dpr), key = kind + W + 'x' + H;
  if (HV.key != key) {
    HV.key = key; const src = hvDraw(kind, W, H);
    HV.el.width = W; HV.el.height = H; const g = HV.el.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(src, 0, 0); src.width = 0;
  }
  if (!HV.on) { HV.el.style.opacity = 1; HV.on = 1 }
}
