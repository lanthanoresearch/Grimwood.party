/* ===== How to play =====
   A page like the others (ui-pages.css): what to do tonight, then every control in groups, each with the key, button or
   touch button it is on right now, then what the busy ones (Use, Pick up...) do, job by job (80b-jobs).
   On a first night it comes by itself with the basics alone, and two buttons: learn as you go, or skip.
   Opened from the main menu it can show either side; in a night it shows yours. */
const bindTxt = a => {
  if (devShown() == 'touch') return a == 'phone' ? chatWhy() ? 'Phone button' : 'Chat button' : null;
  /* the keys and buttons as they are set (81-binds) */
  if (a == 'move') return devShown() == 'pad' ? (padSwap() ? 'Right stick' : 'Left stick') : ['fwd', 'left', 'back', 'right'].map(bindLbl).join(' ');
  if (a == 'look') return devShown() == 'pad' ? (padSwap() ? 'Left stick' : 'Right stick') : 'Mouse';
  const d = devShown() == 'pad' ? 'pad' : 'kb', t = bindsOf(d, a).find(Boolean); return (bindHeld(d, a, t) ? 'Hold ' : '') + tokName(d, t);
};
/* a control's touch button */
const howIcon = (a, mon) => a == 'aim' ? mon ? 'grab' : 'throw' : a == 'use' ? mon ? 'claw' : 'hit' : a == 'act' ? mon ? 'climb' : 'grab' : a == 'cancel' ? 'callof' : a == 'gogg' ? 'goggles' : a == 'light' ? 'snuff' : a == 'sight' && mon && G.me && G.phase != 'menu' ? powerOf(G.me).ic : a == 'roar' && mon ? callOf(G.me).ic : TIC[a] || a;
const howThumb = a => (a == 'move') != !!S.swap ? 'Left thumb' : 'Right thumb';
/* one control, for the tips of a first night (coach) */
function bindEl(a) {
  const t = bindTxt(a); if (t != null) return el('b', null, t);
  const q = el('b', 'bi'); if (a == 'move' || a == 'look') q.textContent = howThumb(a); else q.innerHTML = svg(howIcon(a, G.me && G.me.mon)); return q;
}
/* the same as key caps */
function howCaps(a, mon) {
  const w = el('span', 'kcs'), cap = (t, c) => w.append(el('kbd', 'kcap' + (c ? ' ' + c : ''), t));
  if (devShown() == 'touch') {
    if (a == 'move' || a == 'look') cap(howThumb(a));
    else { const k = el('kbd', 'kcap ti'), i = !/^(use|act|roar|sight)$/.test(a) && TIC[a] || howIcon(a, mon); k.innerHTML = svg(IC[i] ? i : 'more'); w.append(k) }
    return w;
  }
  const d = devShown() == 'pad' ? 'pad' : 'kb';
  if (a == 'move' && d == 'kb') for (const k of ['fwd', 'left', 'back', 'right']) cap(tokName(d, bindsOf(d, k).find(Boolean)));
  else if (a == 'move' || a == 'look') cap(bindTxt(a));
  else {
    const t = bindsOf(d, a).find(Boolean), i = d == 'pad' && /^b[0-3]$/.test(t || '') ? +t.slice(1) : -1;
    if (bindHeld(d, a, t)) w.append(el('i', null, 'Hold'));
    if (i >= 0) w.append(navGlyph(i)); else cap(tokName(d, t), t ? '' : 'none');
  }
  return w;
}
/* what somebody needs in the first minutes, in a few plain words each: the basics of a first night, and the words of these controls in the full list */
const HOWP = [['move', 'Walk'], ['look', 'Look around'], ['run', 'Run. It is loud, and it tires you'], ['jump', 'Jump'], ['crouch', () => devShown() == 'pad' || crouchToggles() ? 'Crouch, crawl, stand' : 'Hold: crouch. Tap twice: crawl'], ['act', 'Pick up, open, help somebody'], ['use', () => devShown() == 'touch' ? 'Use what you hold. A gun or a throw: hold to aim, let go' : 'Use what you hold: swing, fire, throw'], ['aim', 'Hold to aim'], ['bind', 'Tie off your own wound']];
/* what each kind is told of itself (39b MTYPES, in that order; its name comes from there): a line about it, its own button there and in the first steps. w0: the line for a night without its power (55c) */
const KIND_SAY=[{w:'',how:'Night sight. They can see your eyes',tip:'to see in the dark. Your eyes will shine.',ok:m=>m.pow>0},
 {w:'Your eyes are poor. You hear far better than the Beast, and with your sight on you are faster too, but a bullet hurts you more. ',w0:'Your eyes are poor. You hear far better than the Beast, but a bullet hurts you more. ',how:'Sound sight: all white, but for who makes a noise. Click to outline the woods and everybody in the open. Without a click you are silent, and nearly blind',tip:'to see sound. Click to find whoever keeps quiet.',ok:m=>m.pow>0},
 {w:'You can take the shape of a person. From afar they see one of their own; close by they see what is wrong. In that shape you are slow, and hit harder than any person, but not with your full strength. ',w0:'You are slow, but you take more to kill than the Beast, and you hit harder. ',how:'Change shape. It takes a moment, and they can hear it',tip:'to look like a person. Do it where nobody sees you.',ok:m=>!!m.form||(m.fm||0)>0},
 {w:'You fly where you look, for as long as you like. You are the weakest, so come from above: fall on somebody, from as high as you can. A roof stops you, and so do thick trees. ',w0:'You are the weakest, but you can jump down on people. ',how:'Take off. In the air: beat your wings, to climb and go faster. They hear it',tip:'to take off. To land, come down slowly.',ok:m=>!!wingOf(m).air}];
const kindSay=()=>KIND_SAY[mtypeOf(G.me)]||KIND_SAY[0];
const howFly = () => isShrike(G.me || {}) && monSightOn(G.me);
const HOWM = [['move', () => howFly() ? 'Walk, silently. In the air: fly where you look' : 'Walk. It is silent'], ['look', 'Look around'], ['run', () => howFly() ? 'Run. In the air: fly fast' : isShrike(G.me || {}) ? 'Run' : 'Gallop'], ['jump', () => howFly() ? 'Hold, then let go: a long leap. In the air: beat your wings' : 'Hold, then let go: a long leap'], ['crouch', () => howFly() ? 'Creep' : ''], ['use', () => howFly() ? 'Claws, three in a row. In the air: dive at your dot' : isPale(G.me) ? 'Slash, three in a row. Hold: rear up, then fold over them' : 'Strike. Hold: a heavy smash'], ['aim', () => howFly() ? 'Grab somebody. From the air: snatch them up' : 'Grab somebody'], ['act', 'Climb, or pick things up'], ['sight', () => kindSay().how], ['roar', () => G.phase == 'menu' ? 'Roar: everybody near hears it. The Pale One clicks instead: the sound shows it the woods' : callOf(G.me).w]];
/* what the night asks of you */
function howGoal(mon) {
  if (mon) return (G.inf ? 'Kill everyone.' : 'Kill everyone before dawn.') + ' The red circles on your map are only guesses, so use your ears. ' + (powerOn(powerOf(G.me || {})) ? kindSay().w : kindSay().w0 || '') + 'Enough blades and bullets can kill you.';
  const m = modeId(), fire = ' Light a torch at any fire, or make your own with a fire kit and a stick.', r = startRule(G.setup && G.setup.opt), gun = r == START_ANY || r == START_GUN;
  const cold = coldOn() ? ' It is winter: fire, shelter and moving keep the cold off. Jumping helps a little.' : '';
  if (noMon()) return ({classic: lastN() ? 'Outlast the others.' + (coldOn() ? ' It only gets colder.' : '') : 'Walk where you like.', night: 'Stay alive until dawn' + (coldOn() ? ', by the fires.' : '.'), reach: 'Get to the red flares' + (heliNight(G.setup) ? ' and wait there until the helicopter sees you.' : '.'), obj: pcS() ? pcHow() : 'Do the objectives and get out.'}[m] || '') + ' There is no monster tonight.' + fire + cold;
  return (m == 'classic' && G.inf ? 'Outlast the others, or find weapons and kill it.' : m == 'hunt' ? (gun ? 'You start with your gun. Find it' : 'Find weapons') + ' and kill it before the night is over.' : m == 'reach' ? 'Get to the red flares' + (heliNight(G.setup) ? ' and wait there until the helicopter sees you' : '') + ', or kill it.' : m == 'obj' ? pcS() ? pcHow() + ' Killing it wins the night too.' : 'Do the objectives and get out, or kill it.' : 'Stay alive until dawn' + (monReturnOn() ? monsters().every(monReturnOn) ? '. If you kill it, it comes back a minute later.' : ', or find weapons and kill the monsters. Not all of them stay dead.' : ', or find weapons and kill it.')) + (G.ents && monKnown().length && monsters().every(m => isPale(m) && monKnown().includes(m)) ? '' : ' It sees light and hears running.') + (G.ents && monKnown().some(isPale) ? ' The Pale One hears far.' + (monKnown().some(m => isPale(m) && monSightOn(m)) ? ' While its eyes shine white it sees only what moves or makes a noise: keep still.' : '') : '') + (G.ents && monKnown().some(m => isSkin(m) && monSightOn(m)) ? ' The Skinwalker can look like one of you. Up close you can tell.' : '') + (G.ents && monKnown().some(isShrike) ? (monKnown().some(m => isShrike(m) && monSightOn(m)) ? ' The Shrike flies. When you hear wings, get under a roof or thick trees.' : ' The Shrike jumps down on people.') : '') + ' If it grabs you, fight.' + fire + cold;
}
/* the groups: [heading, rows of [control, words, more words]]; the lists of 81-binds and, on a touch screen, the buttons of 86 */
const HOWG = {'Move': 'Move and look', 'Look': 'Move and look', 'Talk': 'Phone and menu', 'Menu': 'Phone and menu', 'Watching others, after you die': 'After you die'};
function howGroups(mon) {
  const M = new Map(), put = (g, r) => { g = HOWG[g] || g; if (!M.has(g)) M.set(g, []); M.get(g).push(r) }, B = mon ? HOWM : HOWP, word = a => { const t = B.find(b => b[0] == a); return t && (typeof t[1] == 'function' ? t[1]() : t[1]) };
  put('Move', ['move', word('move')]); put('Move', ['look', word('look')]);
  if (devShown() == 'touch') {
    const on = tBtns(mon, 1), g = i => /^(run|jump|crouch|prone|view|mview)$/.test(i) ? 'Move' : /^(light|torch|gog|dropl|mkfire)$/.test(i) ? 'Light and gear' : /^(sight|roar|map)$/.test(i) ? 'The monster' : 'Hands';
    for (const i of on) if (i != 'more') put(g(i), [i, word(i) || TNM[i], i == 'flare' ? ACT.flare.d.replace(/ 1 to 5.*/, '') : i == 'sback' ? ACT.sback.d : '']);
    const off = ['drop', 'throw', 'light', 'bind', 'view', 'prone', 'ask', 'dropl', 'mkfire', 'roar', 'map'].filter(i => !on.includes(i) && (mon ? /^(drop|roar|map|view)$/.test(i) : !/^(roar|map)$/.test(i)));
    if (!mon && chatWhy()) put('Talk', ['phone', 'Your phone', 'Its button is at the top, beside the menu.']);
    if (off.length) M.set('Extra buttons', off.map(i => [i, TNM[i]])), M.get('Extra buttons').say = 'Off until you turn them on in Settings, Controls. The others already do all of this.';
    return M;
  }
  for (const A of ACTS) {
    if (/^(fwd|back|left|right|look.)$/.test(A.id) || !jobShown(A) || !(mon ? /[amu]/ : /[ahus]/).test(A.c) || mon && !powerKey(A.id) || ageMinor() && /^(phone|talk)$/.test(A.id)) continue;   // (no chat under 18: nothing about it either)
    /* (nothing is on it, and another control does the same: Crouch lies down, the light higher goes round) */
    if (/^(prone|torchDn)$/.test(A.id) && !bindsOf(devShown() == 'pad' ? 'pad' : 'kb', A.id).some(Boolean)) continue;
    const J = jobsOf(A.id, devShown()).filter(j => howJob(j, mon)); if (!J.length && JOBS.some(j => jobOf(j).includes(A.id) && j.fix) && !A.d) continue;
    /* (the monster has one use for some of these, and it is not what they are called) */
    const only = mon && !word(A.id) && J.length == 1 && J[0];
    put(A.job ? ACT[jobOf(JOB[A.job])[0]].g : A.g, [A.id, word(A.id) || (only || A).n, A.job ? JOB[A.job].w : only ? only.w : A.d || (J.length == 1 && J[0].n != A.n ? J[0].w : '')]);
  }
  return M;
}
const howJob = (j, mon) => (mon ? /[am]/ : /[ah]/).test(j.r) && (j.fix || jobHere(j.id));
/* what a busy control does, job by job */
const howBusy = mon => ACTS.filter(A => !A.job && (mon ? /[amu]/ : /[ahu]/).test(A.c) && (devShown() != 'touch' || tBtns(mon, 1).includes(A.id))).map(A => [A, jobsOf(A.id, devShown()).filter(j => howJob(j, mon))]).filter(([A, L]) => L.length > 1);

function howDraw() {
  const mon = howDraw.mon = G.me && G.phase != 'menu' ? !!G.me.mon : !!howDraw.side, first = openHow.f, k = $('hwK'); k.textContent = '';
  const row = (a, t, more, lbl) => { const r = el('div', 'hwr'), w = el('span', 'hwx', t); if (more) w.append(el('small', null, more)); r.append(howCaps(a, mon), w); return r };
  const lead = el('div', 'hwl'), h = el('h3', null, mon ? 'You are ' + (G.phase != 'menu' && G.me ? lowA(monCalled(G.me)) : 'the monster') : 'You are being hunted'); h.id = 'hwW'; lead.append(h);
  if (G.phase == 'menu' && !first) {
    const s = el('div', 'seg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Which side');
    for (const [v, t] of [[0, 'Hunted'], [1, 'Monster']]) { const b = el('button', null, t); b.dataset.v = v; b.setAttribute('aria-pressed', !!v == mon); b.onclick = () => { howDraw.side = !!v; howDraw(); if (DEV != 'touch') $('hwK').querySelector('.seg [aria-pressed=true]').focus({preventScroll: true}) }; s.append(b) }
    lead.append(s);
  }
  const p = el('p', null, howGoal(mon)); p.id = 'hwG'; lead.append(p); k.append(lead);
  const G_ = el('div', 'hwgs'), group = (t, rows, say) => { const g = el('section', 'hwg'); g.append(el('h3', 'sh', t)); if (say) g.append(el('p', 'dim', say)); g.append(...rows); G_.append(g) };
  if (first) {
    k.append(el('h3', 'sh hwb', 'The basics')); G_.classList.add('one'); G_.append(...(mon ? HOWM : HOWP).filter(([a, t]) => !(typeof t == 'function' && !t()) && !(mon && !powerKey(a)) && !(a == 'roar' && !clicker(G.me)) && !(devShown() == 'touch' && (a == 'bind' || a == 'aim' && !mon && !S.x.throw))/* (Pick up does the first there, Use the second) */).map(([a, t]) => row(a, typeof t == 'function' ? t() : t)));
    k.append(G_, el('p', 'dim hwn', 'Every control is under Menu, How to play. Your control type, and every key and button: Settings, Controls.'));
  } else {
    for (const [t, L] of howGroups(mon)) group(t, L.map(r => row(...r)), L.say);
    k.append(G_);
    const B = howBusy(mon); if (B.length) {
      const W = el('div', 'hwgs'); k.append(el('h3', 'sh hwb', 'One control, many jobs'), el('p', 'dim', 'The game works out which one you mean.'), W);
      for (const [A, L] of B) {
        const g = el('section', 'hwg'), u = el('ul'), t = el('div', 'hwr b'); t.append(howCaps(A.id, mon), el('b', 'hwx', A.n));
        for (const j of L) { const i = el('li', null, j.n); if (j.w) i.append(el('small', null, j.w)); u.append(i) }
        g.append(t, u); W.append(g);
      }
    }
    k.append(el('p', 'dim hwn', 'Control type: ' + (ctype() == 'auto' ? 'Automatic, now ' : '') + ctypeName(devShown()) + '. Change it, or any of these, in Settings, Controls.'));
  }
  k.dataset.dev = devShown(); k.scrollTop = 0;
}
/* somebody puts the mouse down and takes the controller: the page shows that one's buttons (a moment later, so that the press
   that changed it still lands on what it was meant for) */
function howDev() {
  clearTimeout(howDev.t);
  howDev.t = setTimeout(() => {
    const k = $('hwK'); if ($('how').hidden || k.dataset.dev == devShown()) return;
    const y = k.scrollTop, at = k.contains(document.activeElement); howDraw(); k.scrollTop = y;
    if (at) (k.querySelector('.seg [aria-pressed=true]') || $('hwB')).focus({preventScroll: true});
  }, 350);
}
function openHow(first) {
  openHow.f = first; openHow.ret = document.activeElement;
  $('how').hidden = false; $('hwB').hidden = !!first; $('hwS').parentElement.hidden = !first;
  howDraw(); if (first) paused = true; freePtr();
  /* nothing of the sunset stays on screen behind it */
  if (typeof skipBtn == 'function') skipBtn(0); $('touch').hidden = true; $('pz').hidden = true;
  if (DEV != 'touch') { const f = () => { const a = document.activeElement; if (!$('how').hidden && (!$('how').contains(a) || !a.getClientRects().length)) (first ? $('hwY') : $('hwB')).focus({preventScroll: true}) }; f(); setTimeout(f, 30) }
}
function closeHow(learn) {
  $('how').hidden = true;
  if (!openHow.f) { const r = !$('pause').hidden ? $('bHowP') : openHow.ret; if (DEV != 'touch' && r && r.isConnected && r.focus) r.focus({preventScroll: true}); return }
  openHow.f = 0; paused = false; S.tut = 1; saveAll(); if (learn) coach.start(); $('touch').hidden = !TOUCH; $('pz').hidden = !TOUCH;
  /* the sound too: away and back while the card was up (97-life) left it off, and only Resume turned it on again */
  if (AU.ctx && AU.ctx.state != 'running') AU.ctx.resume(); lifeUnmute(); lockPtr();
}
$('hwY').onclick = () => closeHow(1); $('hwS').onclick = $('hwB').onclick = () => closeHow(0);
