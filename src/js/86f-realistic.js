/* ===== What a player lets the game tell them (owner messages 121 and 383; docs/work/immersion.md) =====
   Three things that belong together, each player's own, kept on the device they were set on:
   - Realistic mode (S.realistic, off): nothing over the woods while you play. No words, names, prompts, icons, bars or counters, no
     dot. You look at your hands. Pausing shows what you carry and how you are.
   - Things you can pick up light up (S.glow, off): something near that you could take brightens softly and fades again, on its own
     surface only (30-render, vE.w).
   - Show what you take in your hands (S.grab, on): its name and picture for two seconds.
   Realistic mode goes before every single switch that shows something: ask tells(k), never S[k] itself, and it is right by itself. The
   switches keep their own value, so turning it off brings back what the player had.
   How it hides: the class 'real' on the page while a night is played. ui-real.css then hides everything over the woods that is not on its
   short list, so whatever is added later is hidden without anybody thinking of it. On the list: the pause button and the touch controls,
   questions and pages, a lost connection, chat when you open it, your own open microphone, and the monster's own display (message 239:
   never taken away; only its words of help go). */
const tells = k => !S.realistic && !!S[k];
const RLM = {on: null, mon: null, look: null, hid: 0, ht: 0, cov: 0};
function realTick(dt) {
  const me = G.me, on = !!S.realistic && (G.phase == 'play' || G.phase == 'cut') && !paused, mon = on && !!me && !!me.mon && alive(me);
  if (on !== RLM.on || mon !== RLM.mon) { RLM.on = on; RLM.mon = mon; document.body.classList.toggle('real', on); document.body.classList.toggle('realm', mon); document.body.classList.toggle('ears', !!S.hear); TLAY.n++ }
  realSigns(me, on && !!me && !me.mon && alive(me), dt);
}
/* ---------- signs in place of words ----------
   Most of what the words say is there to be seen or heard anyway: blood, a limp, panting, frost, the dry click of an empty gun, the bell of
   a task done. What was told by words alone gets a sign here:
   - something you could take: your head turns to it a little
   - hidden (in the brush, under a table): the edges of the picture close in softly
   - nothing in the place you searched: you shake your head and mutter */
function realSigns(me, on, dt) {
  const x = on && ATP.x, p = x && (x.p || x.it && x.it.p); let n = null;
  if (p && !me.act && !me.use) { const v = sub(p, headAt(me)), h = hypot(v[0], v[2]); n = [clamp(atan2(-v[1], h) * .4, -.1, .42), clamp(wrapA(atan2(v[0], v[2]) - (me.look ?? me.yaw)) * .6, -.45, .45)] }
  const o = RLM.look; if (n || o) { const a = o || [0, 0], b = n || [0, 0]; RLM.look = [damp(a[0], b[0], 5, dt), damp(a[1], b[1], 5, dt)]; if (!n && abs(RLM.look[0]) + abs(RLM.look[1]) < .004) RLM.look = null }
  if (on && (RLM.ht -= dt) <= 0) { RLM.ht = .3; RLM.cov = hiddenIn(me) }
  RLM.hid = on ? damp(RLM.hid, RLM.cov, 2.2, dt) : 0;
}
const lookOwn = e => RLM.look && G.me && e.id === G.me.id ? RLM.look : null;   // (for the rig, whose own G is the ground: 11)
/* how well hidden, 0..1 (the same cover that keeps a name off you: 52u nahClear) */
function hiddenIn(e) {
  const low = e.crouch || e.prone || e.state == 'crawl' || e.state == 'down', sh = senseShape(e), c = max(nookCover(e, sh.ht), senseCover(e.pos, sh.ht / sizeOf(e)));
  return low ? smooth(.2, .5, c) : 0;
}
const realNo = e => { if (S.realistic && e === G.me) { e.nod = {k: 'no', t: G.t}; sfx('no', headAt(e), .7, {id: e.id}) } };

/* ---------- a thing near you brightens ----------
   How bright this one is now, 0..1. Slow (once in about three seconds, dark for a good part of it), only what is of use to you, only from
   near: nobody finds their way by it, and nothing round it is lit */
const GLOWR = 6, GLOWU = new Map();   // (thing's id -> [until when, of use to you?]: never on the thing itself, which goes to the others and into the saved night)
function glowNow(it, me) {
  if (!tells('glow') || !me || me.mon || !alive(me) || it.fly || it.lit || it.k == 'stick' || it.k == 'boulder' || decoyStands(it) || G.phase != 'play') return 0;
  const d = dist2(it.p, me.pos), g = d < GLOWR ? sin(((T0 * .34 + (it.id % 5) * .04) % 1) * PI * 1.55) : 0; if (g < .02) return 0;
  let u = GLOWU.get(it.id); if (!u || u[0] < T0 || u[0] > T0 + 1) { if (GLOWU.size > 200) GLOWU.clear(); GLOWU.set(it.id, u = [T0 + .5, !!takePlan(me, it)]) }
  if (!u[1]) return 0;
  return g * g * smooth(GLOWR, GLOWR * .55, d);
}

/* ---------- what you just took in your hands ----------
   Read off what is carried, frame by frame, so it is right however it came about: the Belt and Back buttons, a thing picked up, traded,
   handed over, or the main weapon that comes back by itself. One card, never two: the next thing takes the place of the one before. */
const GRB = {me: null, s: '', w: null, el: null, t: 0}, GRB_T = 2;
const GRB_AT = {back: 'On your back', belt: 'On your belt', chest: 'On your chest', head: 'On your head', load: 'Loaded'};
function grabHave(e) {
  const p = pkOf(e), H = [], R = {}, N = {}, A = {}, put = (k, at, n = 1) => { if (n > 0) { N[k] = (N[k] || 0) + n; R[k] = at } }, at = t => t && put(t.k, LONGT[t.k] ? 'back' : 'belt');
  for (const t of [e.fh || e.tool, e.lt]) if (t) { H.push([t.k, t.k + ':' + (t.id ?? '')]); N[t.k] = (N[t.k] || 0) + 1 }
  at(e.back); at(e.fh ? e.tool : e.wt); for (const t of hipOf(e)) put(t.k, 'belt');
  put('med', 'belt', p.med | 0); put('tq', 'belt', pkTq(e)); put('flare', 'belt', hfN(e)); put('fkit', 'belt', kitN(e)); put('walkie', 'chest', p.walkie ? 1 : 0);
  if (fgHas(e) && !(e.fh && e.fh.k == 'flaregun')) put('flaregun', 'belt');
  if (e.helm) put('helm', 'head'); if (e.nvg) put(e.nvg.k, 'head');
  for (const t of [e.tool, e.wt, e.back, ...hipOf(e)]) if (t && t.ammo != null && t.k != 'flaregun') A[t.id] = [t.k, t.ammo | 0]; if (fgHas(e)) A.fg = ['flaregun', fgN(e)];
  return {H, R, N, A};
}
/* what to say about the change from a to b: [kind, where] or null */
function grabPick(a, b) {
  const h = b.H.find(q => !a.H.some(o => o[1] == q[1])); if (h) return [h[0], ''];
  for (const k in b.N) if (b.N[k] > (a.N[k] || 0)) return [k, b.R[k] || ''];
  for (const i in b.A) if (a.A[i] && b.A[i][1] > a.A[i][1]) return [{revolver: 'rounds', shotgun: 'shells', rifle: 'rrounds', flaregun: 'fshell'}[b.A[i][0]] || b.A[i][0], 'load'];
  const w = a.H.find(q => b.R[q[0]] && b.N[q[0]] >= a.N[q[0]] && !b.H.some(o => o[1] == q[1])); return w ? [w[0], b.R[w[0]]] : null;
}
function grabTick(me, al) {
  if (!al || !me || me.mon || G.phase != 'play' || me.out) { GRB.me = null; grabShow(null); return }
  const i = t => t ? t.k + (t.id ?? '') + '.' + (t.ammo ?? '') : '', p = pkOf(me), s = [me.fh, me.tool, me.lt, me.back, me.wt, me.helm, me.nvg].map(i).join() + '|' + hipOf(me).map(i).join() + '|' + [p.med, p.tq, p.fg, p.hf, p.fkit, p.walkie].join();
  if (GRB.me !== me) { GRB.me = me; GRB.s = s; GRB.w = grabHave(me); return }
  if (s != GRB.s) { const b = grabHave(me), q = grabPick(GRB.w, b); if (b.H[0] && !GRB.w.H.some(o => o[1] == b.H[0][1])) GRB.up = T0; GRB.s = s; GRB.w = b; if (q) grabShow(q) }
  if (GRB.t && (performance.now() - GRB.t > GRB_T * 1000 || !tells('grab'))) grabShow(null);
}
function grabShow(q) {
  if (!q || !tells('grab')) { if (GRB.t) { GRB.t = 0; GRB.el.hidden = true } return }
  if (!GRB.el) { const d = GRB.el = el('div'); d.id = 'grb'; d.setAttribute('role', 'status'); $('hud').append(d) }
  const [k, at] = q, d = GRB.el, n = el('b', null, upA(NAMES[k] || k)); if (at) n.append(el('small', null, GRB_AT[at]));
  HUDG[1] = S.swap ? 0 : 1; d.textContent = ''; d.append(slotPic(k), n); d.hidden = false; GRB.t = performance.now(); d.classList.remove('in'); void d.offsetWidth; d.classList.add('in');
}
/* ... and in your own view the hand brings it up for a look, for a second or so, then down to where it is carried (191: it is not held up
   all the time). With realistic mode on this is all there is. q: how far up, 0..1; not in the middle of a blow */
const grabLift = e => { const u = T0 - (GRB.up ?? -9); return u > 1.9 || u < 0 || !G.me || e.id !== G.me.id || e.anim || e.use || e.state != 'ok' ? 0 : smooth(0, .32, u) * smooth(1.9, 1.35, u) };
function grabLook(V, sg, big, q, t, grip, pole) {
  const x = (V.tall ? .42 : TOUCH ? .1 : .46) - (big ? .16 : 0)/* (clear of the buttons of a touch screen) */, at = big ? V.at(-sg * x, -.6, .42) : V.at(-sg * x, -.5, .46), up = big && V.tall/* (a narrow picture: a long thing stands up in it) */, g = norm(add(add(mul(V.F, big ? .45 : .6), mul(V.U, up ? 1.2 : big ? .3 : .62)), mul(V.R, sg * (up ? .3 : big ? 1 : .5))));
  return [mix3(t, at, q), norm(mix3(grip, g, q)), mix3(pole, add(mul(V.R, -sg * .5), mul(V.U, -1)), q)];
}
const upA = s => s[0].toUpperCase() + s.slice(1);
/* on a touch screen: right by the Belt and Back buttons, on nothing else (86c hudPack) */
const HUDG = ['grb', 1, (h, o) => { const r = TLAY.L && (TLAY.L.R.flare || TLAY.L.R.use); return r ? r[1] - h - 10 : o.H * .5 }]; HUDT.push(HUDG);

/* ---------- the pause page: what you carry, by place, and how you are ---------- */
const GUNRD = {revolver: ['round', 'rounds'], shotgun: ['shell', 'shells'], rifle: ['round', 'rounds'], lmg: ['round', 'rounds'], flaregun: ['flare', 'flares']};
function carryAll(e) {
  const L = carryList(e).map(([n, T]) => [n, T.map(([k, c]) => [k, c, carryAmmo(e, k)])]), W = [e.helm, e.nvg].filter(Boolean).map(t => [t.k, 1, '']);
  return W.length ? [...L, ['Worn', W]] : L;
}
/* what is in a gun: on this page only, where nobody shoots */
function carryAmmo(e, k) {
  if (!GUNRD[k]) return ''; const w = k == 'flaregun' ? null : whereIs(e, k), n = k == 'flaregun' ? fgN(e) : w == null ? 0 : (atPlace(e, w) || {}).ammo | 0;
  return n ? n + ' ' + GUNRD[k][n == 1 ? 0 : 1] : 'Empty';
}
/* how they are, in one line, the worst first */
function howYouAre(e) {
  const l = lifeSeen(e) / maxLife(e), w = e.wound || [], L = [], c = e.cold || 0, lg = legs(e), bad = (w[2] || 0) > .2 || (w[3] || 0) > .2;
  L.push(l < .3 ? 'badly hurt' : l < .6 ? 'hurt' : l < .88 ? 'a little hurt' : 'not hurt');
  if (bleeding(e)) L.push('bleeding'); if (arms(e) < 2) L.push(arms(e) ? 'one arm only' : 'no use of your arms'); if (e.ank > 0) L.push('a twisted ankle'); else if (lg < 2) L.push(lg ? 'a leg that will not carry you' : 'no use of your legs'); else if (bad) L.push('a bad leg');
  const s = e.en / enMax(e); if (e.tired || s < .2) L.push('out of breath'); else if (s < .55) L.push('short of breath');
  if (c > .9) L.push('freezing'); else if (c > .6) L.push('very cold'); else if (c > .3) L.push('cold'); if ((e.wet || 0) > .4) L.push('wet');
  const h = upA(L[0]) + (L.length > 1 ? ', ' + L.slice(1).join(', ') : '');
  return L.length > 1 && l >= .88 ? upA(L.slice(1).join(', ')) : h;
}
function carryShow(e) {
  const on = e && !e.mon && G.phase == 'play', al = on && alive(e) && !e.out, L = al ? carryAll(e) : [], w = $('pcar');
  const you = al ? howYouAre(e) : on && !alive(e) && comingBack(e) ? 'Dead. Back in ' + max(1, ceil(livesWait() - (e.deadT || 0))) + ' seconds, somewhere else' : '', s = JSON.stringify([L, you]);
  w.hidden = !you; if (w.dataset.s == s) return; w.dataset.s = s; w.textContent = ''; if (!you) return;
  const row = (n, ...c) => { const r = el('div', 'pcr'); r.append(el('b', null, n), ...c); w.append(r) };
  row('You', el('span', 'pcy', you));
  if (al && !L.length) row('Hands', el('span', 'pcy', 'Empty, and nothing on you'));
  for (const [n, T] of L) {
    const q = el('span'); q.setAttribute('role', 'list');
    for (const [k, c, a] of T) {
      const i = el('span', 'pci'), t = el('span', 'pcn', upA(NAMES[k]) + (c > 1 ? ' (' + c + ')' : '')); i.setAttribute('role', 'listitem'); i.title = NAMES[k];
      if (a) t.append(el('small', null, a)); i.append(slotPic(k), t); q.append(i);
    }
    row(n, q);
  }
}

/* ---------- the settings ---------- */
/* a switch that realistic mode goes before: it stays where it is and keeps its value, and says why it does nothing now */
function realOver(r) {
  if (!S.realistic) return r;
  r.classList.add('over'); r.dataset.hint = 'Off while realistic mode is on.';
  for (const b of [r, ...r.querySelectorAll('button')]) if (b.tagName == 'BUTTON') { b.setAttribute('aria-disabled', 'true'); b.onclick = () => {} }
  return r;
}
const realRow = sv => togCtl('Realistic mode', S.realistic, sv(v => S.realistic = v), ['Nothing on your screen while you play. Pause to see what you carry.', 'Your screen shows what you choose below.']);
const realRows = sv => [realOver(togCtl('Show what you can pick up', S.pick, sv(v => S.pick = v), ['You see when you can pick up, climb or use something.', 'Nothing tells you when you can pick up, climb or use something.'])),
  realOver(togCtl('Things you can pick up light up', S.glow, sv(v => S.glow = v), ['Something near you that you can take brightens softly for a moment.', 'Things you can take look like everything else.'])),
  realOver(togCtl('Show what you take in your hands', S.grab, sv(v => S.grab = v), ['Its name and picture for a moment, when you take or swap something.', 'Nothing shows when you take or swap something.'])),
  realOver(togCtl('Show what is on your belt', S.kitw, sv(v => S.kitw = v), ['In words in a corner: what you carry on your belt and your back.', 'You look down at yourself to see what you carry.']))];
