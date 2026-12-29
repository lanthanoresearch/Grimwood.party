/* ===== The lobby people area =====
   Ranks (a simple name from the nights a player has played, survived and won as the monster), and the open lobby as a
   place: everyone in it stands together in the lamp's clearing in the woods, in the loadout they picked, facing you.
   The camera frames the group and pulls back as more people come (one or two fill the frame; twelve stand in rows).
   Each player has a tag over their head with their name, rank and loadout (the loadout name goes through the same
   family-friendly filter as everywhere else). The people list on the left carries the same rank and loadout.
   The scene only lives while the lobby is open: the menu's own person and monster are kept as they are and restored
   when it closes. */

const LOB_RANKS = [
  {name: 'Newcomer', at: 0},
  {name: 'Wanderer', at: 30},
  {name: 'Woodsman', at: 80},
  {name: 'Tracker', at: 160},
  {name: 'Nightwatch', at: 280},
  {name: 'Survivor', at: 440},
  {name: 'Old Hand', at: 650},
  {name: 'Legend', at: 900},
];
function lobStClean(st) {
  st = st && typeof st == 'object' ? st : {};
  const c = v => { const n = Math.floor(+v); return Number.isFinite(n) ? Math.max(0, Math.min(1e9, n)) : 0 };
  return {n: c(st.n), s: c(st.s), k: c(st.k)};
}
/* your own totals, with the nights still waiting on this device to reach the server */
function lobStMine() {
  let st = typeof ME == 'object' && ME ? ME.st : null;
  try { if (typeof statWithQueue == 'function') st = statWithQueue(st || {}); } catch (e) {}
  return lobStClean(st);
}
/* nights played count, and surviving and killing as the monster count more */
function lobRank(st) {
  const s = lobStClean(st), pts = s.n * 6 + s.s * 8 + s.k * 10;
  let i = 0; while (i + 1 < LOB_RANKS.length && pts >= LOB_RANKS[i + 1].at) i++;
  const cur = LOB_RANKS[i], next = LOB_RANKS[i + 1] || null;
  const pct = next ? Math.max(0, Math.min(1, (pts - cur.at) / (next.at - cur.at))) : 1;
  return {name: cur.name, tier: i, pts, next: next ? next.name : '', pct, n: s.n, s: s.s, k: s.k};
}
const lobRankName = st => lobRank(st).name;
/* a loadout name as it is shown in the lobby (family-friendly mode hides rude names here too) */
function lobLoadTxt(p) {
  if (!p || !p.load) return '';
  const s = typeof cleanTitle == 'function' ? cleanTitle(p.load) : cleanName(p.load);
  return limitText(s || '', TITLE_MAX);
}

const LOB_SC = {on: 0, sig: '', roster: null, ents: new Map(), mine: null, seq: 0, tagSig: '', tags: [], d: 0, cols: 1, rows: 1, stageKey: '', orb: {yaw: 0, pitch: 0}};
const LOB_SPX = 1.28, LOB_ROWZ = 1.52, LOB_FRONT = 3.3;

function lobSceneActive() {
  return typeof LB == 'object' && LB && typeof $ == 'function' && $('lobby') && $('lobStage')
    && !$('lobby').hidden && $('lobby').classList.contains('inlobby')
    && typeof G == 'object' && G.phase == 'menu' && Array.isArray(G.ents) && G.ents.length >= 2 && G.ents[0] && G.ents[0].mon && G.ents[1];
}
function lobRoster() {
  const P = Array.isArray(LB.players) ? LB.players.slice(0, GAME_MAX) : [], me = typeof Net == 'object' ? Net.id : null;
  const say = p => p.id == me ? (typeof myName == 'function' ? myName() : p.name) : (p.name || '');
  return P.map(p => ({id: String(p.id), me: p.id == me, name: say(p) || '', ap: p.ap && typeof p.ap == 'object' ? p.ap : (p.id == me ? ME.ap : null), load: p.load || '', st: lobStClean(p.st)}))
    .sort((a, b) => (a.me ? 0 : 1) - (b.me ? 0 : 1));
}
/* a group photo in the clearing: one row for a few, then staggered rows that the raised camera can see over.
   On a tall narrow phone stage the group gets fewer columns (rows of labels need room); on a short wide sideways
   stage a big group goes into two long rows so the labels stay side by side. */
function lobGrid(n, r) {
  const W = innerWidth, H = innerHeight;
  const narrow = W < H && r && r.width < 460, shortWide = W > H && r && r.height < 360;
  if (narrow) {
    if (n <= 3) return {cols: Math.max(1, n), rows: 1};
    if (n == 4) return {cols: 2, rows: 2};
    return {cols: 3, rows: Math.ceil(n / 3)};
  }
  if (shortWide && n > 8) return {cols: Math.ceil(n / 2), rows: 2};
  if (n <= 4) return {cols: Math.max(1, n), rows: 1};
  if (n <= 6) return {cols: 3, rows: 2};
  if (n <= 8) return {cols: 4, rows: 2};
  return {cols: n <= 9 ? 3 : 4, rows: 3};
}
function lobSlot(i, n, cols) {
  const g = lobGrid(n), row = Math.floor(i / cols), col = i % cols, inRow = Math.min(cols, n - row * cols);
  const x = (col - (inRow - 1) / 2) * LOB_SPX + (row % 2 ? LOB_SPX * .5 : 0), z = LOB_FRONT - row * LOB_ROWZ;
  return menuAt(x, z);
}
/* who is in the lobby now, matched to the figures in the scene */
function lobSceneSync() {
  if (!lobSceneActive()) { lobSceneClear(); return }
  const P = lobRoster();
  if (!P.length) { lobSceneClear(); return }
  const own = G.ents[1];
  if (!LOB_SC.on) {
    LOB_SC.on = 1;
    LOB_SC.mine = {e: own, pos: [...own.pos], yaw: own.yaw, look: own.look, apSig: ''};
    if (typeof MENU == 'object' && MENU) MENU.swap = null;
  } else if (!LOB_SC.mine || LOB_SC.mine.e !== own) {
    /* the menu stage was built again (after a night): this is the person to dress and put back */
    LOB_SC.mine = {e: own, pos: [...own.pos], yaw: own.yaw, look: own.look, apSig: ''};
    for (const h of LOB_SC.ents.values()) if (G.ents.includes(h)) G.ents = G.ents.filter(e => e !== h);
    LOB_SC.ents.clear();
  }
  const sig = P.map(p => [p.id, p.name, p.load, JSON.stringify(p.st), JSON.stringify(p.ap || null)].join('|')).join('~');
  LOB_SC.roster = P; LOB_SC.sig = sig;
  const stR = $('lobStage').hidden ? null : $('lobStage').getBoundingClientRect();
  const g = lobGrid(P.length, stR); LOB_SC.cols = g.cols; LOB_SC.rows = g.rows;
  const lb = $('lobby'); if (lb) lb.classList.toggle('lobmore', P.length > 6);
  const keep = new Set();
  P.forEach((p, idx) => {
    const ap = cleanAp(p.ap || (p.me ? ME.ap : AP0 || {}));
    const apSig = JSON.stringify(ap);
    if (p.me) {
      keep.add('me');
      if (LOB_SC.mine.apSig !== apSig) {
        LOB_SC.mine.apSig = apSig;
        own.ap = wornAp(ap); own.lt = null; own.tool = null;
        if (typeof menuEquip == 'function') menuEquip(own, own.ap.st, true);
        if (typeof menuHeadGear == 'function') menuHeadGear(own);
        if (typeof refreshHold == 'function') refreshHold(own);
      }
      return;
    }
    keep.add(p.id);
    let h = LOB_SC.ents.get(p.id);
    if (!h || !G.ents.includes(h)) {
      if (h) { G.ents = G.ents.filter(e => e !== h); LOB_SC.ents.delete(p.id) }
      h = mkHunter({id: 300 + (++LOB_SC.seq), ap, name: '', show: 1});
      const q0 = lobSlot(idx, P.length, g.cols); h.pos = [q0[0], q0[1], q0[2]]; h.look = h.yaw = PI;
      h._lob = 1; h.state = 'ok'; h.ground = true; h.vel = [0, 0, 0];
      h._apSig = apSig;
      G.ents.push(h); LOB_SC.ents.set(p.id, h);
      if (typeof menuEquip == 'function') menuEquip(h, h.ap.st, true);
      if (typeof menuHeadGear == 'function') menuHeadGear(h);
      if (typeof refreshHold == 'function') refreshHold(h);
    } else if (h._apSig !== apSig) {
      h._apSig = apSig; h.ap = wornAp(ap); h.lt = null; h.tool = null;
      if (typeof menuEquip == 'function') menuEquip(h, h.ap.st, true);
      if (typeof menuHeadGear == 'function') menuHeadGear(h);
      if (typeof refreshHold == 'function') refreshHold(h);
    }
  });
  for (const [id, h] of [...LOB_SC.ents]) if (!keep.has(id)) { G.ents = G.ents.filter(e => e !== h); LOB_SC.ents.delete(id) }
}
function lobSceneClear() {
  if (LOB_SC.on && typeof G == 'object' && Array.isArray(G.ents)) {
    const own = LOB_SC.mine && LOB_SC.mine.e;
    G.ents = G.ents.filter(e => !e._lob);
    if (own && G.phase == 'menu' && G.ents[1] === own) {
      own.pos = [...LOB_SC.mine.pos]; own.yaw = LOB_SC.mine.yaw; own.look = LOB_SC.mine.look; own.vel = [0, 0, 0];
      delete own._lq; if (own.rig) own.rig.first = 1;
      if (typeof menuSync == 'function' && (!G.ents[0] || true)) { try { menuSync() } catch (e) {} }
    }
  }
  LOB_SC.ents.clear(); LOB_SC.on = 0; LOB_SC.sig = ''; LOB_SC.tagSig = ''; LOB_SC.roster = null; LOB_SC.mine = null; LOB_SC.tags = []; LOB_SC.d = 0; LOB_SC.orb.yaw = 0; LOB_SC.orb.pitch = 0;
  const lb = $('lobby'); if (lb) lb.classList.remove('lobmore');
  const box = $('lobTags'); if (box) box.textContent = '';
}
function lobScenePlayerEnt(p) {
  return p.me ? (G.ents && G.ents[1]) : LOB_SC.ents.get(p.id);
}

/* the camera for the lobby people scene: called from menuCam while the open lobby is on screen */
function lobCamTick(dt) {
  const P = LOB_SC.roster || (lobSceneSync(), LOB_SC.roster) || [];
  const own = G.ents[1]; if (!own) return {cam: [0, 10, 20], D: [0, 0, -1], fov: .5, foc: own};
  const n = P.length, stage = $('lobStage'), r = stage && stage.getBoundingClientRect ? stage.getBoundingClientRect() : null;
  const g = lobGrid(n, r && r.width > 40 && r.height > 30 ? r : null), cols = LOB_SC.cols = g.cols, rows = LOB_SC.rows = g.rows;
  setEnv(1, -.2);
  const W = innerWidth, H = innerHeight;
  const has = r && r.width > 40 && r.height > 30;
  const sw = has ? r.width : W * .58, sh = has ? r.height : H * .76;
  /* the group sits a little low in the stage: each row of tags gets a band of its own above the heads */
  const aimF = clamp(.38 + rows * 46 / max(1, sh), .58, .78);
  const scx = has ? r.left + r.width / 2 : W * .66, scy = has ? r.top + r.height * aimF : H * .5;
  /* the lens is the screen's own (draw works out hx, hy from the screen), so fit the group to the stage in screen terms */
  const fov = .5; let hy = fov, hx = fov * (W / max(1, H)); if (W / max(1, H) < 1) { hy = fov * 1.18; hx = hy * (W / max(1, H)) }
  const frW = sw / W, frH = sh / H;
  const halfW = ((cols - 1) * LOB_SPX + (cols > 1 ? LOB_SPX * .5 : 0)) / 2 + .78;
  const halfH = .98 + (rows - 1) * .58;
  const want = clamp(max(halfW / (hx * frW * .86), halfH / (hy * frH * .82)) + (rows - 1) * .35, 2.85, 40);
  LOB_SC.d = LOB_SC.d ? damp(LOB_SC.d, want, 2.4, dt || .016) : want;
  const d = LOB_SC.d;
  const midZ0 = LOB_FRONT - (rows - 1) * LOB_ROWZ / 2, m0 = menuAt(0, midZ0), gY = terrainH(m0[0], m0[2]);
  /* the camera walks around the group: a drag on the people area turns it, and everyone turns to face it */
  const orb = LOB_SC.orb, R = .85 + d + (rows - 1) * LOB_ROWZ * .5;
  const cp = menuAt(sin(orb.yaw) * R, midZ0 + cos(orb.yaw) * R);
  let cam = [cp[0], gY + 1.5 + (rows - 1) * 1.0 + d * .04 + orb.pitch * R * .8, cp[2]];
  cam[1] = max(cam[1], terrainH(cam[0], cam[2]) + .45);
  /* the figures stand in rows, turned to the camera */
  P.forEach((p, i) => {
    const e = lobScenePlayerEnt(p); if (!e) return;
    const q = lobSlot(i, n, cols), y = terrainH(q[0], q[2]);
    /* a new place in the group (first call, or someone joined or left): let the legs stand there, not walk after old feet */
    if (!e._lq || hypot(e._lq[0] - q[0], e._lq[2] - q[2]) > .04) { e._lq = [q[0], q[2]]; if (e.rig) e.rig.first = 1 }
    e.pos = [q[0], y, q[2]]; e.vel = [0, 0, 0]; e.state = 'ok'; e.ground = true;
    const face = atan2(cam[0] - q[0], cam[2] - q[2]), sway = sin(T0 * .31 + i * 1.7) * .045;
    e.yaw = face + sway; e.look = face + sway * .4; e.pitch = .02 * sin(T0 * .37 + i); e.tt = 0;
  });
  if (P.length == 1) { own.yaw = own.look = atan2(cam[0] - own.pos[0], cam[2] - own.pos[2]) + sin(T0 * .3) * .05 }
  /* aim so the middle of the group sits in the middle of the stage */
  const midX = 0, midZ = midZ0, mp = m0;
  const T = [mp[0], terrainH(mp[0], mp[2]) + .9, mp[2]];
  const dtc = len(sub(T, cam)), nx = (scx / W) * 2 - 1, ny = 1 - (scy / H) * 2;
  /* turn the camera until the middle of the group lands on the middle of the stage (a few small corrections) */
  let D = norm(sub(T, cam));
  for (let q = 0; q < 6; q++) {
    const Rq = norm(cross(D, [0, 1, 0])), Uq = cross(Rq, D), vv = sub(T, cam), zq = dot(vv, D);
    if (zq < .2) break;
    const cx = dot(vv, Rq) / (zq * hx), cy = dot(vv, Uq) / (zq * hy), ex = cx - nx, ey = cy - ny;
    if (abs(ex) + abs(ey) < .0002) break;
    D = norm(add(D, add(mul(Rq, ex * hx * .85), mul(Uq, ey * hy * .85))));
  }
  MENU.camInfo = {cam, D, hx, hy};
  DOF.focus = dtc; DOF.amt = 0; DOF.on = 1;
  const m = G.ents[0];
  if (m && typeof monTick == 'function') { try { monTick(m, cam, dt) } catch (e) {} }
  return {cam, D, fov, foc: own};
}

/* warm light over the whole group and a cool rim from behind, on top of the menu's own lights */
function lobLights(LC) {
  if (!LOB_SC.roster || !LOB_SC.roster.length) return;
  const rows = LOB_SC.rows || 1, cols = LOB_SC.cols || 1;
  const mp = menuAt(0, LOB_FRONT - (rows - 1) * LOB_ROWZ / 2), y = terrainH(mp[0], mp[2]);
  LC.push({p: [mp[0] + sin(menuYaw0) * 1.6, y + 4.2, mp[2] + cos(menuYaw0) * 1.6], c: [6.4, 4.9, 3.4], r: 16 + cols * 2.2});
  LC.push({p: [mp[0] - sin(menuYaw0) * 2.6, y + 3.1, mp[2] - cos(menuYaw0) * 2.6], c: [2.1, 2.9, 4.4], r: 15 + cols});
}

/* the labels over their heads: name, rank, loadout (redrawn only when the people change) */
function lobTagsTick() {
  if (!lobSceneActive()) { if (LOB_SC.on) lobSceneClear(); else { const b = $('lobTags'); if (b && b.childElementCount) b.textContent = ''; LOB_SC.tags = []; LOB_SC.tagSig = '' } return }
  const stage = $('lobStage'), box = $('lobTags'), P = LOB_SC.roster; if (!stage || !box || !P || !P.length) return;
  if (LOB_SC.tagSig != LOB_SC.sig || box.childElementCount != P.length) {
    LOB_SC.tagSig = LOB_SC.sig; box.textContent = ''; LOB_SC.tags = [];
    for (const p of P) {
      const d = el('div', 'ltag' + (p.me ? ' me' : ''));
      d.append(el('b', 'lnm', cleanName(p.name) || 'Stranger'));
      d.append(el('span', 'lrk', lobRankName(p.st)));
      const ld = lobLoadTxt(p);
      /* your own tag is the loadout switch: tap the arrows, or swipe it left and right, or use the arrow keys */
      if (p.me && typeof lobLoadCycle == 'function') {
        d.classList.add('myload'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Your loadout: ' + (ld || 'Loadout'));
        const row = el('div', 'lsw');
        const prev = el('button', 'lswB', '\u2039'), next = el('button', 'lswB', '\u203a');
        prev.type = next.type = 'button';
        prev.setAttribute('aria-label', 'Previous loadout'); next.setAttribute('aria-label', 'Next loadout');
        prev.onclick = e => { e.stopPropagation(); lobLoadCycle(-1) };
        next.onclick = e => { e.stopPropagation(); lobLoadCycle(1) };
        row.append(prev);
        try {
          const L = lobLoadList(), cur = lobLoadNow(), i = Math.max(0, L.indexOf(cur));
          if (cur && typeof loIconPick == 'function') {
            const ic = el('span', 'lswI'); ic.setAttribute('aria-hidden', 'true');
            ic.innerHTML = '<svg viewBox="0 0 24 24">' + loIconPick(cur, i)[2] + '</svg>'; row.append(ic);
          }
        } catch (e) {}
        const nm = el('span', 'lswN', ld || 'Loadout'); nm.title = ld || 'Loadout'; row.append(nm, next);
        d.append(row);
        let sx = 0, sy = 0, on = false;
        d.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('button')) return; on = true; sx = e.clientX; sy = e.clientY });
        d.addEventListener('pointerup', e => {
          if (!on) return; on = false;
          const dx = e.clientX - sx, dy = e.clientY - sy;
          if (abs(dx) > 26 && abs(dx) > abs(dy) * 1.15) lobLoadCycle(dx < 0 ? 1 : -1);
        });
        d.addEventListener('pointercancel', () => { on = false });
      } else if (ld) d.append(el('span', 'lld', ld));
      box.append(d); LOB_SC.tags.push(d);
    }
  }
  const r = stage.getBoundingClientRect(); if (r.width < 2 || r.height < 2) { for (const d of LOB_SC.tags) d.style.display = 'none'; return }
  if (typeof nahPix != 'function' || !CAMV.rt) return;
  let maxH = 34;
  for (const d of LOB_SC.tags) { d.style.display = ''; if (!d._tw || !d._th) { d._tw = d.offsetWidth || 100; d._th = d.offsetHeight || 38 } if (d._th > maxH) maxH = d._th }
  const cols = LOB_SC.cols || 1, step = maxH + 3, placed = [];
  /* rows get their own bands of labels when seen from the front or the back; from the side they stand in one line */
  const band = typeof LOB_SC.orb == 'object' && LOB_SC.orb ? abs(cos(LOB_SC.orb.yaw)) : 1;
  /* a tall narrow phone stage: the labels stand in a neat grid across the top, with the figures below */
  if (innerWidth < innerHeight && r.width < 460) {
    const cell = r.width / cols;
    for (let i = 0; i < P.length && i < LOB_SC.tags.length; i++) {
      const d = LOB_SC.tags[i], row = Math.floor(i / cols), col = i % cols, hw = d._tw / 2;
      const x = clamp((col + .5) * cell, hw + 2, r.width - hw - 2), y = 4 + row * step + maxH;
      d.style.display = '';
      d.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)';
    }
    return;
  }
  for (let i = 0; i < P.length; i++) {
    const p = P[i], d = LOB_SC.tags[i], e = lobScenePlayerEnt(p);
    if (!d) continue;
    if (!e || !e.pos) { d.style.display = 'none'; continue }
    const hp = [e.pos[0], e.pos[1] + sizeOf(e) * 1.96 + .16, e.pos[2]], q = nahPix(hp);
    if (!q) { d.style.display = 'none'; continue }
    const x = q[0] - r.left; let y = q[1] - r.top;
    if (x < 12 || x > r.width - 12 || y > r.height + 20) { d.style.display = 'none'; continue }
    /* a label for a row further back stands a band higher, so rows of labels never sit on top of each other */
    y -= Math.floor(i / cols) * step * band;
    const hw = d._tw / 2, hh = d._th;
    let tries = 0;
    while (tries++ < 4 && placed.some(b => x - hw < b[2] + 3 && b[0] - 3 < x + hw && y - hh < b[3] + 2 && b[1] - 2 < y)) y -= 9;
    if (y - hh < 2) { d.style.display = 'none'; continue }
    placed.push([x - hw, y - hh, x + hw, y]);
    d.style.display = '';
    d.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)';
  }
}

/* pick the next or the previous saved loadout: from your tag over your head, its arrows, or the arrow keys */
function lobLoadCycle(dir) {
  if (typeof lobLoadList != 'function' || typeof lobbyPickLoadout != 'function') return;
  const L = lobLoadList(); if (!L.length) return;
  const cur = typeof lobLoadNow == 'function' ? lobLoadNow() : null;
  let i = cur ? L.findIndex(l => String(l.id) === String(cur.id)) : 0;
  if (i < 0) i = 0;
  const next = L[(i + (dir > 0 ? 1 : -1) + L.length) % L.length];
  if (next) lobbyPickLoadout(next.id);
}

/* the camera walks around the group: drag the people area to see everyone from every side */
(function lobOrbitBind() {
  const st = $('lobStage'); if (!st || st._orb) return; st._orb = 1;
  let drag = null;
  st.addEventListener('pointerdown', e => {
    if (e.button != null && e.button !== 0) return;
    if (e.target.closest && e.target.closest('#lobTags,button')) return;
    drag = {id: e.pointerId, x: e.clientX, y: e.clientY, yaw: LOB_SC.orb.yaw, pitch: LOB_SC.orb.pitch};
    st.classList.add('dragging');
    try { st.setPointerCapture(e.pointerId) } catch (err) {}
    e.preventDefault();
  });
  st.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    LOB_SC.orb.yaw = drag.yaw - dx * .006;
    LOB_SC.orb.pitch = clamp(drag.pitch - dy * .0035, -.5, .55);
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null; st.classList.remove('dragging');
  };
  st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  st.addEventListener('dblclick', () => { LOB_SC.orb.yaw = 0; LOB_SC.orb.pitch = 0 });
})();

/* with nothing else in hand, the left and right arrow keys turn your loadout over */
addEventListener('keydown', e => {
  if (e.key != 'ArrowLeft' && e.key != 'ArrowRight' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!lobSceneActive() || (typeof DLG == 'object' && DLG && DLG.on)) return;
  if (typeof $ == 'function' && ($('lobby').classList.contains('showset') || ($('lobLo') && !$('lobLo').hidden) || ($('lobLoD') && !$('lobLoD').hidden))) return;
  const ae = document.activeElement;
  if (ae && (ae.matches && ae.matches('input,textarea,select') || ae.isContentEditable)) return;
  if (ae && ae !== document.body && !(ae.closest && ae.closest('#lobTags'))) return;
  e.preventDefault(); lobLoadCycle(e.key == 'ArrowRight' ? 1 : -1);
});
