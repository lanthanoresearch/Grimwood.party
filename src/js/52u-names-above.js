/* ===== Names above heads (docs/work/names.md, owner msg 122) =====
   Settings, Game, 'Names above heads': Off (the way the game ships), When you look, Always. Only for the hunted: the monster
   never sees a name and never has one. A name shows only over somebody alive you could make out yourself: in front of you, a
   clear line to their head, not in the dark or the fog, not somebody hiding (low in the brush, lying under a table).
   When you look: within 12 m, over the one you look at, after a moment. Always: over everyone within 40 m.
   Plain small letters that stay put over the head (they do not bob with every step), get smaller further off down to a size
   that can still be read, and never lie over each other or the edge of the screen. A friend has a small mark. */
const NAH = {L: new Map(), box: null, on: 0, who: null, t: 0}, NAH_LOOK = 12, NAH_FAR = 40;
/* what is chosen: 0 off, 1 when you look, 2 always. (Realistic, when it is there, leaves nothing on the screen.) */
const headsVal = () => S.heads == 'look' || S.heads == 'always' ? S.heads : 'off';
const headsMode = () => S.realistic ? 0 : {off: 0, look: 1, always: 2}[headsVal()];

/* could me make e out from here, well enough to know them? cam: where the picture is seen from */
function nahClear(me, e, cam) {
  if (!alive(e) || e.kst || e.out) return false;
  const d = dist(me.pos, e.pos), sh = senseShape(e), own = !!(e.lt && e.lt.lit), low = e.crouch || e.prone || e.state == 'crawl' || e.state == 'down';
  /* hiding, or half in the brush: their name would give them away */
  if (!own) { const cov = max(nookCover(e, sh.ht), senseCover(e.pos, sh.ht / sizeOf(e))); if (cov > (low ? .25 : .55)) return false }
  /* the light on them, the fog between */
  let L = senseLight(e); if (me.nvg) L = nvgLight(L, senseMoon(e.pos));
  if (d > 1.6 && !own && d > seeReach(L) * wxSee() * clothSeen(senseCloth(e)) * .8) return false;
  if (d > LIGHT_FAR * wxSee()) return false;
  const h = headAt(e), q = mix3(cam, h, .5); if (!los(cam, h)) return false;
  /* brush in the way: on the line, half way and just before them */
  const g = p => { const y = p[1] - terrainH(p[0], p[2]); return y < 2.2 ? senseCover(p, max(.3, y)) : 0 }, D = dist(cam, h);
  if (D > 3 && (g(q) > .6 || g(mix3(cam, h, 1 - 1.2 / D)) > .6)) return false;
  return true;
}
/* in third person: hidden behind my own back (the line to their head passes through my head, chest or hips) */
function nahBehind(me, e, cam) {
  const W = me.rig && me.rig.w; if (!W || !W.hea || !W.pel || dist(cam, W.hea) < .7) return false;
  const h = headAt(e), D = sub(h, cam), L = len(D); if (L < 1) return false;
  for (const [p, r] of [[W.hea, .2], [W.che || W.hea, .3], [W.pel, .28]]) { const v = sub(p, cam), t = dot(v, D) / L; if (t > .3 && t < L - .3 && dot(v, v) - t * t < r * r) return true }
  return false;
}
const headAt = e => e.rig && e.rig.w && e.rig.w.hea ? e.rig.w.hea : add(e.pos, [0, 1.6, 0]);
/* the point over someone's head their name stands on: it follows them, not every nod. Kept per person, once a frame */
function headTop(e, dt) {
  const h = headAt(e), o = [h[0] - e.pos[0], h[1] - e.pos[1], h[2] - e.pos[2]], a = e._ht || (e._ht = {o, f: -1}); if (a.f === frameNo) return a.p;
  if (frameNo - a.f > 30 || dist(a.o, o) > 1.5) a.o = o; else { const k = 1 - exp(-9 * (dt || .017)); a.o = mix3(a.o, o, k) }
  a.f = frameNo; return a.p = add(e.pos, [a.o[0], a.o[1] + .27 * ((e.rig && e.rig.k) || 1), a.o[2]]);
}
/* each frame (85 draw, once the camera stands) */
function namesHud() {
  const me = G.me, m = headsMode(), on = m && G.phase == 'play' && !paused && !G.winner && me && !me.mon && alive(me) && !me.out && CAMV.rt && !$('hud').hidden && !TAG.look;
  if (!on) { if (NAH.on) { NAH.on = 0; for (const n of NAH.L.values()) n.el.remove(); NAH.L.clear() } return }
  NAH.on = 1; const now = performance.now() / 1000, dt = clamp(now - (NAH.t || now), 0, .1); NAH.t = now;
  if (!NAH.box) { NAH.box = el('div'); NAH.box.id = 'nah'; NAH.box.setAttribute('aria-hidden', 'true'); document.body.append(NAH.box) }
  const cam = CAMV.pos, D = CAMV.D, C = [];
  for (const e of G.ents) {
    if (e === me || e.mon || !alive(e) || e.kst || e.out || !e.name) continue;
    const n = NAH.L.get(e.id), far = (m == 1 ? NAH_LOOK : NAH_FAR) + (n && n.want ? 1.5 : 0), d = dist(e.pos, me.pos); if (d > far) continue;
    const v = sub(headAt(e), cam), z = dot(v, D); if (z < .4) continue;
    C.push({e, d, z, off: acos(clamp(z / (len(v) || 1), -1, 1))});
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
  for (const c of [...L].sort((a, b) => a.n.at - b.n.at)) { if (budget-- <= 0 || now - c.n.at < .12) break; c.n.at = now; const w = nahClear(me, c.e, cam) ? 1 : 0; if (w != c.n.want) { c.n.want = w; c.n.since = now } }
  const box = [], W = innerWidth, H = innerHeight;
  for (const [id, n] of [...NAH.L].sort((a, b) => a[1].d - b[1].d)) {
    const live = keep.has(id) && n.want && !nahBehind(me, n.e, cam) && now - n.since > (m == 1 ? .18 : .05); let show = live;
    const p = n.e && G.ents.includes(n.e) ? askProject(headTop(n.e, dt)) : null;
    if (p) {
      const fr = LB && LB.players && n.e.own ? LB.players.find(q => q.id == n.e.own) : null, s = cleanName(n.e.name), f = fr && typeof frRel == 'function' && frRel(fr.fc) == 'friend';
      const z = round(2 * clamp(14.5 * pow(5 / max(3, n.d), .3), 11, 15)) / 2;
      if (n.s != s + f + z) { n.s = s + f + z; n.el.textContent = s; n.el.classList.toggle('fr', !!f); n.el.style.fontSize = z + 'px'; n.w = n.el.offsetWidth; n.h = n.el.offsetHeight }
      let x = clamp(p[0], n.w / 2 + 6, W - n.w / 2 - 6), y = max(p[1] - atLift(n.e), n.h + 6);
      /* nobody's name over another's: the further one moves up, and is left out if there is no room */
      let up = 0; for (let i = 0; i < box.length && up < 99; i++) { const b = box[i]; if (abs(b[0] - x) < (b[2] + n.w) / 2 + 4 && y > b[1] - b[3] - 1 && y - n.h < b[1] + 1) { const q = b[1] - b[3] - 2; up += y - q; y = q; i = -1 } }
      if (up > n.h * 3.3 || y < n.h + 4 || abs(x - p[0]) > n.w) show = false; else if (live || n.a > .1) box.push([x, y, n.w, n.h]);
      n.y = y; const t = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)'; if (n.t != t) { n.t = t; n.el.style.transform = t }
    } else show = false;
    n.a = clamp(n.a + (show ? dt / .22 : -dt / .16)); const o = (n.a * clamp(1.25 - n.d / NAH_FAR * .5, .7, 1)).toFixed(2); if (n.o != o) { n.o = o; n.el.style.opacity = o }
    if (!keep.has(id) && n.a <= 0 || !n.e || !alive(n.e)) { n.el.remove(); NAH.L.delete(id) }
  }
}
