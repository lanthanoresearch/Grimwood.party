/* ===== Names above heads (docs/work/names.md, owner msgs 122, 224) =====
   Settings, Game, 'Names above heads': When close (the way the game ships), When you look, Always, Off. Only for the hunted:
   the monster never sees a name and never has one. A name shows only over somebody alive you could make out yourself: in front of you, a
   clear line to their head, not in the dark or the fog, not somebody hiding (low in the brush, lying under a table).
   When close: over everyone within 9 m, looked at or not. When you look: within 12 m, over the one you look at, after a
   moment. Always: over everyone within 40 m.
   The name stands on a line of its own over the head, what you can do with them on lines of its own under it (52v). Neither
   ever lies on a face: with no room over the head they go beside it. They keep clear of the buttons of a touch screen.
   Plain small letters that stay put over the head (they do not bob with every step), get smaller further off down to a size
   that can still be read, and never lie over each other or the edge of the screen. A friend has the sign they have
   in every list (95-friends frSign). */
const NAH = {L: new Map(), box: null, on: 0, who: null, t: 0}, NAH_CLOSE = 9, NAH_LOOK = 12, NAH_FAR = 40;
/* what is chosen: 0 off, 1 when you look, 2 always, 3 when close. (Realistic mode leaves nothing on the screen: 86f.) */
const headsVal = () => S.heads == 'look' || S.heads == 'always' || S.heads == 'off' ? S.heads : 'close';
const headsMode = () => S.realistic ? 0 : {off: 0, look: 1, always: 2, close: 3}[headsVal()];

/* could me make e out from here, well enough to know them? cam: where the picture is seen from */
function nahClear(me, e, cam) {
  if (!alive(e) || e.kst || e.out) return false;
  const d = dist(me.pos, e.pos), sh = senseShape(e), own = !!(e.lt && e.lt.lit), low = e.crouch || e.prone || e.state == 'crawl' || e.state == 'down';
  /* hiding, or half in the brush: their name would give them away (not to somebody right beside them, who can already help
     them up or talk to them: 52v) */
  if (!own && !(ATP.who === e && ATP.a > .5 && d < 2.6)) { const cov = max(nookCover(e, sh.ht), senseCover(e.pos, sh.ht / sizeOf(e))); if (cov > (low ? .25 : .55)) return false }
  /* the light on them, the fog between */
  let L = senseLight(e); if (me.nvg) L = nvgLight(L, senseMoon(e.pos));
  /* (well short of what an eye could still make out as somebody there, 53 seeReach: this is far enough to know who it is) */
  if (d > 1.6 && !own && d > (1.2 + 45 * max(0, L - .06)) * wxSee() * clothSeen(senseCloth(e))) return false;
  if (d > LIGHT_FAR * wxSee()) return false;
  const h = headAt(e), q = mix3(cam, h, .5); if (!los(cam, h)) return false;
  /* brush in the way: on the line, half way and just before them */
  const g = p => { const y = p[1] - terrainH(p[0], p[2]); return y < 2.2 ? senseCover(p, max(.3, y)) : 0 }, D = dist(cam, h);
  if (D > 3 && (g(q) > .6 || g(mix3(cam, h, 1 - 1.2 / D)) > .6)) return false;
  return true;
}
/* hidden behind somebody else's body, or in third person behind my own (the line to their head passes through that one's
   head, chest or hips) */
function nahBehind(o, e, cam) {
  const W = o.rig && o.rig.w; if (!W || !W.hea || !W.pel || dist(cam, W.hea) < .7) return false;
  const h = headAt(e), D = sub(h, cam), L = len(D), g = o.mon ? 1.7 : 1; if (L < 1) return false;
  for (const [p, q] of [[W.hea, .2], [W.che || W.hea, .3], [W.pel, .28]]) { const r = q * g; const v = sub(p, cam), t = dot(v, D) / L; if (t > .3 && t < L - .3 && dot(v, v) - t * t < r * r) return true }
  return false;
}
const headAt = e => e.rig && e.rig.w && e.rig.w.hea ? e.rig.w.hea : add(e.pos, [0, 1.6, 0]);
/* the point over someone's head their name stands on: it follows them, not every nod. Kept per person, once a frame */
function headTop(e, dt) {
  const h = headAt(e), o = [h[0] - e.pos[0], h[1] - e.pos[1], h[2] - e.pos[2]], a = e._ht || (e._ht = {o, f: -1}); if (a.f === frameNo) return a.p;
  if (frameNo - a.f > 30 || dist(a.o, o) > 1.5) a.o = o; else { const k = 1 - exp(-9 * (dt || .017)); a.o = mix3(a.o, o, k) }
  a.f = frameNo; return a.p = add(e.pos, [a.o[0], a.o[1] + .27 * ((e.rig && e.rig.k) || 1), a.o[2]]);
}

/* ---------- where words about somebody stand on the screen ---------- */
/* a point on the screen, though it lies outside of it (null: behind the eye) */
function nahPix(p) {
  const v = sub(p, CAMV.pos), z = dot(v, CAMV.D); if (z < .12) return null;
  return [(dot(v, CAMV.rt) / (z * CAMV.hx) * .5 + .5) * innerWidth, (.5 - dot(v, CAMV.up) / (z * CAMV.hy) * .5) * innerHeight, .5 * innerHeight / (z * CAMV.hy)];
}
/* the face of somebody, as a box [left, top, right, bottom] in px */
function faceBox(e) {
  const k = (e.rig && e.rig.k) || 1, s = nahPix(add(headAt(e), [0, .03 * k, 0])); if (!s) return null;
  const r = (e.mon ? .26 : .135) * k * s[2]; return [s[0] - r, s[1] - r * 1.15, s[0] + r, s[1] + r * 1.15];
}
/* every face in the picture near enough to be one, worked out once a frame: [[who, box]] */
function facesNow() {
  if (NAH.ff === frameNo) return NAH.fc; NAH.ff = frameNo; const L = NAH.fc = [];
  for (const e of G.ents) { if (e === CAMV.hide || !e.rig || e.kst || e.out) continue; const v = sub(headAt(e), CAMV.pos); if (dot(v, CAMV.D) < .4 || len(v) > 16) continue; const b = faceBox(e); if (b) L.push([e, b]) }
  return L;
}
const boxHit = (a, b, g = 0) => a[0] < b[2] + g && b[0] < a[2] + g && a[1] < b[3] + g && b[1] < a[3] + g;
/* what is in the way whoever stands there: the buttons of a touch screen, the list of who is talking (measured now and then) */
function hudBoxes() {
  const now = performance.now() / 1000; if (NAH.bx && now - NAH.bt < .5) return NAH.bx; NAH.bt = now; const L = [];
  /* every line and button that has a place of its own there (86c), so a new one is never forgotten (322) */
  if (TOUCH && HUDP.on) for (const [id] of HUDT) { const e = $(id); if (hudSeen(e) && e.style.visibility != 'hidden') { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1) L.push([r.left, r.top, r.right, r.bottom]) } }
  if (document.querySelectorAll) for (const x of document.querySelectorAll('#touch .tb,#touch .tfb,#vB,button.ic,#vT>*,#kitr,#chB,#prt' + (S.stick == 'fixed' ? ',#stk' : ''))) { if (x.hidden || !x.offsetParent && getComputedStyle(x).position != 'fixed') continue; const r = x.getBoundingClientRect(); if (r.width > 1 && r.height > 1) L.push([r.left, r.top, r.right, r.bottom]) }
  return NAH.bx = L;
}
/* a block of w by h whose bottom edge would have its middle at x, y: the nearest place on the screen where it lies on nothing
   in O. Returns [x, y], or null if that is further off than far */
function clearSpot(x, y, w, h, O, far) {
  const W = innerWidth, H = innerHeight, l = TOUCH && TLAY.L ? TLAY.L.B : [6, 6, W - 6]/* (clear of the notch) */, bx = (x, y) => [x - w / 2, y - h, x + w / 2, y], fit = (x, y) => [w + l[0] + W - l[2] > W ? W / 2 : clamp(x, w / 2 + l[0], l[2] - w / 2), clamp(y, h + l[1], H * .8)];
  const T = [fit(x, y)], free = ([x, y]) => { const b = bx(x, y); return !O.some(o => boxHit(b, o, 2)) }; if (free(T[0])) return T[0];
  let best = null, bd = far + .01;
  /* over, beside or under each thing in the way, and once more from there */
  for (let n = 0, m = 1, r = 0; r < 2; r++, m = T.length) for (; n < m; n++) {
    const b = bx(...T[n]); for (const o of O) if (boxHit(b, o, 2)) for (const q of [[T[n][0], o[1] - 3], [o[0] - w / 2 - 3, T[n][1]], [o[2] + w / 2 + 3, T[n][1]], [T[n][0], o[3] + h + 3]]) {
      const c = fit(...q), d = hypot(c[0] - T[0][0], (c[1] - T[0][1]) * (c[1] > T[0][1] ? 1.5 : 1)); if (d >= bd) continue; if (free(c)) { best = c; bd = d } else if (T.length < 40) T.push(c);
    }
  }
  return best;
}
/* where the words about e stand this frame: the name, and under it what can be done with them (52v), as one block over the
   head; on the ground, over the middle of them; with no room over the head, beside the face. {x, y: its bottom edge, pr: room
   the lines under the name take, w, h} or null */
function wordSpot(e, O = null, far = 1e4) {
  if (e._ws && e._ws.f === frameNo) return e._ws.s;
  const n = NAH.L.get(e.id), nm = n && n.w && (n.a > .02 || n.want) ? n : null, at = ATP.who === e && ATP.sz && ATP.a > .02 ? ATP.sz : null;
  const pr = at ? (at[1] + 4) * smooth(0, .8, ATP.a) : 0, w = max(nm ? nm.w : 0, at ? at[0] : 0), h = max(8, (nm ? nm.h : 0) + pr);
  if (!O) O = facesNow().filter(q => q[0] !== e).map(q => q[1]);
  const p = nahPix(at && ATP.at == 'body' ? add(tagPos(e), [0, .34, 0]) : headTop(e)); let s = null;
  if (p) {
    const F = [...hudBoxes(), ...O], f = faceBox(e); if (f && f[3] > 0) F.push(f);
    const q = clearSpot(p[0], p[1], w, h, F, far);
    if (q) {
      /* (what moves it out of the way comes in softly; where nothing does, it follows the head to the pixel) */
      const o = e._wo && frameNo - e._wo.f < 4 ? e._wo : (e._wo = {x: q[0] - p[0], y: q[1] - p[1]}), k = 1 - exp(-16 * (NAH.dt || .017)); o.f = frameNo; o.x = lerp(o.x, q[0] - p[0], k); o.y = lerp(o.y, q[1] - p[1], k);
      s = {x: p[0] + o.x, y: p[1] + o.y, pr, w, h};
    }
  }
  e._ws = {f: frameNo, s}; return s;
}
/* each frame (85 draw, once the camera stands) */
function namesHud() {
  const now = performance.now() / 1000, dt = NAH.dt = clamp(now - (NAH.t || now), 0, .1); NAH.t = now;
  const me = G.me, m = headsMode(), on = m && G.phase == 'play' && !paused && !G.winner && me && !me.mon && alive(me) && !me.out && CAMV.rt && !$('hud').hidden && !TAG.look;
  if (!on) { if (NAH.on) { NAH.on = 0; for (const n of NAH.L.values()) n.el.remove(); NAH.L.clear() } return }
  NAH.on = 1; if (!NAH.box) { NAH.box = el('div'); NAH.box.id = 'nah'; NAH.box.setAttribute('aria-hidden', 'true'); document.body.append(NAH.box) }
  const cam = CAMV.pos, D = CAMV.D, C = [], F = facesNow(), tp = CAMV.hide !== me;
  for (const e of G.ents) {
    if (e === me || e.mon || !alive(e) || e.kst || e.out || !e.name) continue;
    const v = sub(headAt(e), cam), z = dot(v, D), dc = len(v); if (z < .4) continue;
    const n = NAH.L.get(e.id), far = (m == 1 ? NAH_LOOK : m == 3 ? NAH_CLOSE : NAH_FAR) + (n && n.want ? m == 3 ? 1 : 1.5 : 0), d = dist(e.pos, me.pos); if (d > far) continue;
    C.push({e, d, z, dc, off: acos(clamp(z / (dc || 1), -1, 1))});
  }
  /* the one looked at: nearest the middle, within what their body fills of the view (kept a little longer than taken) */
  let who = null; if (m == 1) { let b = 9; for (const c of C) { const lim = atan2(.75, c.z) + .035, k = c.off / (lim * (NAH.who == c.e.id ? 1.35 : 1)); if (k < 1 && k < b) { b = k; who = c } } NAH.who = who ? who.e.id : null }
  const L = m == 1 ? who ? [who] : [] : C, keep = new Set();
  /* who can be made out is worked out for two people a frame, in turn */
  L.sort((a, b) => a.d - b.d); let budget = 2;
  for (const c of L) {
    let n = NAH.L.get(c.e.id); if (!n) { n = {el: el('b'), a: 0, want: 0, at: -9, since: now, s: ''}; NAH.L.set(c.e.id, n); NAH.box.append(n.el) }
    keep.add(c.e.id); c.n = n; n.d = c.d; n.e = c.e;
  }
  for (const c of [...L].sort((a, b) => a.n.at - b.n.at)) {
    if (budget-- <= 0 || now - c.n.at < .12) break; c.n.at = now;
    const w = nahClear(me, c.e, cam) && !F.some(([o]) => o !== c.e && o !== me && dist(headAt(o), cam) < c.dc - .4 && nahBehind(o, c.e, cam)) ? 1 : 0; if (w != c.n.want) { c.n.want = w; c.n.since = now }
  }
  /* first the one something can be done with (their lines go with the name), then from the nearest on */
  const box = [], at = ATP.a > .02 && ATP.sz ? ATP.who : null;
  if (at && !keep.has(at.id)) { const s = wordSpot(at); if (s) box.push([s.x - s.w / 2, s.y - s.h, s.x + s.w / 2, s.y]) }
  for (const [id, n] of [...NAH.L].sort((a, b) => (b[1].e === at) - (a[1].e === at) || a[1].d - b[1].d)) {
    const live = keep.has(id) && n.want && !(tp && n.e !== at && nahBehind(me, n.e, cam)) && now - n.since > (m == 1 ? .18 : .05); let show = live;
    if (n.e && G.ents.includes(n.e)) {
      const fr = LB && LB.players && n.e.own ? LB.players.find(q => q.id == n.e.own) : null, s = cleanName(n.e.name), f = fr && typeof frRel == 'function' && frRel(fr.fc) == 'friend';
      const z = round(2 * clamp(17 * pow(5 / max(3, n.d), .3), 13, 18)) / 2;   /* (bigger: msg 248) */
      if (n.s != s + f + z) { n.s = s + f + z; n.el.textContent = s; n.el.classList.toggle('fr', !!f); if (f) n.el.prepend(frSign()); n.el.style.fontSize = z + 'px'; n.w = n.el.offsetWidth; n.h = n.el.offsetHeight }
      const p = live || n.a > .02 ? askProject(headTop(n.e, dt)) || n.e === at : null;
      /* nobody's name over another's or over a face; it is left out if there is no room near its own head */
      const q = p ? wordSpot(n.e, [...box, ...F.filter(q => q[0] !== n.e).map(q => q[1])], n.e === at ? 1e4 : n.h * 3.3) : null;
      if (q) {
        const x = q.x, y = q.y - q.pr; if (live || n.a > .1) box.push([q.x - q.w / 2, q.y - q.h, q.x + q.w / 2, q.y]);
        n.y = y; n.x = x; const t = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)'; if (n.t != t) { n.t = t; n.el.style.transform = t }
      } else show = false;
    } else show = false;
    n.a = clamp(n.a + (show ? dt / .22 : -dt / .16)); const o = (n.a * clamp(1.25 - n.d / NAH_FAR * .5, .7, 1)).toFixed(2); if (n.o != o) { n.o = o; n.el.style.opacity = o }
    if (!keep.has(id) && n.a <= 0 || !n.e || !alive(n.e)) { n.el.remove(); NAH.L.delete(id) }
  }
}
