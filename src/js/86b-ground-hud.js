/* ===== On the ground: what the screen tells you (owner message 74) =====
   While you are down or crawling a small panel low in the middle of the screen says so, and what is going on:
   getting your breath back (with a bar), ready to get up, getting up, a try that failed, or that you cannot stand.
   On a touch screen there is a Get up button under it; on a keyboard or a controller the panel names the key.
   Getting up is the jump input (42-body downStep, 42b-ground). Called every frame from hud() (86-hud-touch). */
const GH = {s: '', el: null, btn: null};

function groundHudEls() {
  if (GH.el) return;
  const p = document.createElement('div'); p.id = 'gnd'; p.hidden = true;
  p.innerHTML = '<b></b><span></span><i><u></u></i>';
  $('hud').append(p); GH.el = p;
  /* the touch button: pressing it is the jump/get-up input, held for as long as the finger stays */
  const b = document.createElement('button'); b.id = 'gup'; b.className = 'gup'; b.hidden = true; b.innerHTML = '<span>Get up</span>' + svg('stand');
  b.setAttribute('aria-label', 'Get up');
  /* (also when the button goes while the finger is still on it, or the jump stayed held: 322) */
  const up = ev => { if (ev) ev.stopPropagation(); if (b._pid == null || ev && ev.pointerId != b._pid) return; b._pid = null; IN.d.jump = 0; b.classList.remove('on') }; b._off = up;
  b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); try { b.setPointerCapture(ev.pointerId) } catch (_) {} b._pid = ev.pointerId; IN.e.jump = 1; IN.d.jump = 1; b.classList.add('on') });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, up);
  $('touch').append(b); GH.btn = b;
}

function groundHud(me) {
  const g = me && G.phase == 'play' && !me.tb/* (still falling: nothing to read yet) */ ? groundInfo(me) : null;
  /* a twisted ankle: said once, for a few seconds */
  const an = me && G.phase == 'play' && me.state == 'ok' && me.ank > 0; if (!an) GH.an = null; else if (GH.an == null) GH.an = G.t;
  if (!g && an && G.t - GH.an < 5) { groundHudEls(); if (GH.s != 'ank') { GH.s = 'ank'; GH.el.hidden = false; GH.el.classList.remove('no'); GH.btn.hidden = true; GH.el.querySelector('b').textContent = 'Twisted ankle'; GH.el.querySelector('span').textContent = 'You cannot run on it for a while'; GH.el.querySelector('i').hidden = true } return }
  /* who can only crawl is told so once, for a moment, and again only when they try to get up; then the screen is clear (owner message 478) */
  const low = !!g && me.state == 'crawl'; if (!low) GH.cr = null; else if (GH.cr == null || GH.cw != g.why || G.t < GH.cr) { GH.cr = G.t; GH.cw = g.why }
  const told = low && g.k != 'nostand' && G.t - GH.cr > 2.5; if (told) stanceSet(0);
  if (!g || told) { if (GH.el && !GH.el.hidden) { GH.el.hidden = true; GH.btn.hidden = true; GH.btn._off(); GH.s = ''; document.body.classList.remove('onground') } return }
  groundHudEls();
  /* a crouch or lie-down stance left latched would swallow the first press (85 readInput): getting up is to your feet */
  stanceSet(0);
  const key = TOUCH ? '' : jobLbl('getup');
  const how = TOUCH ? 'Tap Get up' : 'Press ' + key + ' to get up';
  let t = me.wL != null && me.wd > .25 ? 'In the water' : 'On the ground', s = '', bar = -1, can = 1;
  switch (g.k) {
    case 'fall': s = me.wcar ? 'The current has you' : ''; can = 0; break;
    case 'wait': s = 'Getting your breath back'; bar = g.u; break;
    case 'early': s = 'Not yet. You are still winded'; can = 0; break;
    case 'ready': s = how; break;
    case 'up': s = TOUCH ? 'Getting up. Keep pressing' : 'Getting up. Keep pressing ' + key; bar = g.u; break;
    case 'fail': s = 'Your strength gives out. Try again'; can = 0; break;
    case 'leg': t = 'You cannot stand'; s = 'Your leg will not take your weight. Crawl'; can = 0; break;
    case 'arms': t = 'You cannot stand'; s = 'You cannot push yourself up. Crawl'; can = 0; break;
    case 'nostand': t = 'You cannot stand'; s = g.why == 'leg' ? 'Your leg gives way under you' : 'Your arms give way under you'; can = 0; break;
  }
  const sig = t + '|' + s + '|' + can;
  if (sig != GH.s) {
    GH.s = sig; GH.el.hidden = false;
    GH.el.querySelector('b').textContent = t; GH.el.querySelector('span').textContent = s;
    GH.el.classList.toggle('no', !can); GH.btn.classList.toggle('off', !can);
    document.body.classList.add('onground');
  }
  const i = GH.el.querySelector('i'); i.hidden = bar < 0; if (bar >= 0) i.firstChild.style.width = (clamp(bar) * 100).toFixed(1) + '%';
  /* the button stays while you may get up, also for a try too soon. Who cannot stand has none: it could not do anything (owner message 429) */
  const sb = !TOUCH || g.k == 'fall' || me.state == 'crawl' || g.k == 'nostand'; if (GH.btn.hidden != sb) { GH.btn.hidden = sb; if (sb) GH.btn._off() }
}
