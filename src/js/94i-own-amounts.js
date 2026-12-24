/* ===== Your own amounts: Custom in the row "Buildings and gear" (owner messages 153 and 225) =====
   "The custom shouldn't go away ... when you tap custom, it should have that pop up": the last choice of the row, always
   there. A tap opens the six amounts in a pop-up. Done takes them, Cancel (Esc, Back, B, a tap outside) changes nothing.
   They are the same six numbers as in Advanced options (SET.opt.nb ...). Your own set is remembered in SET.mix while one
   of the ready-made amounts is chosen (mixKeep, 94-play-flow), so it is there again the next time. */
const amtsOf = o => { const a = amtUp({...o}); return Object.fromEntries(AMTS.map(([k]) => [k, a[k]])) };
/* "Many weapons, few lights": what is not normal, the first n of it, and how many more */
function mixSay(o, n = 9) {
  const a = amtsOf(o), L = AMTS.filter(([k]) => a[k] != 2).map(([k, t]) => [a[k] ? AMT_N[a[k]].toLowerCase() : 'no', t.toLowerCase()].join(a[k] == 4 ? ' of ' : ' '));
  return (L.slice(0, n).join(', ') + (L.length > n ? ' +' + (L.length - n) : '')).replace(/^./, c => c.toUpperCase());
}
/* under the row, while Custom is chosen: what it is, and Edit; on the button itself its start (wide screens) */
function mixUI(o) {
  const x = amtAll(amtUp({...o})) == 'x', b = $('sAll').querySelector('[data-v=x]'), own = x ? amtsOf(o) : LB.host && SET.mix;
  let s = b.querySelector('small'); if (!s) { s = el('small'); b.append(s) }
  const t = own ? mixSay(own, 1) : 'Your own', full = own ? mixSay(own) : ''; if (s.textContent != t) s.textContent = t;
  b.setAttribute('aria-label', 'Custom' + (full ? ': ' + full : ', your own amounts')); b.setAttribute('aria-haspopup', 'dialog');
  $('mixRow').hidden = !x; $('bMix').hidden = !setting(); if (x) $('mixS').textContent = full;
}
function amtPop() {
  if (!setting()) return;
  const now = amtsOf(SET.opt), d = {...(amtAll(now) != 'x' && SET.mix ? amtsOf(SET.mix) : now)};
  const B = el('div', 'ownb'), rows = [], tile = (g, v, html, say) => { const b = el('button'); b.type = 'button'; b.dataset.v = v; b.innerHTML = html; b.setAttribute('aria-label', say); g.append(b); return b };
  const row = (t, mark, c) => { const f = el('div', 'f ' + c), l = el('span'), g = el('div', 'tl'); l.innerHTML = mark ? artSvg(mark, 24, 24, 'tm') : ''; l.append(t); g.setAttribute('role', 'group'); g.setAttribute('aria-label', t); f.append(l, g); return [f, g] };
  const draw = () => { const v = amtAll({...d}); for (const [k, g] of rows) for (const b of g.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.v == (k ? d[k] : v)) };
  /* all of them at once: back to a ready-made amount. These words also name the columns under them */
  const [fa, ga] = row('Everything', '', 'owna'); ga.append(el('i', 'ownn', 'None'));
  for (const v of [1, 2, 3, 4]) tile(ga, v, '<span class="tn">' + AMT_N[v] + '</span>', 'Everything: ' + AMT_N[v]).onclick = () => { for (const [k] of AMTS) d[k] = v; draw() };
  rows.push(['', ga]); B.append(fa);
  const M = setupMarks(), C = el('div', 'ownc');
  for (const part of [AMTS.slice(0, 3), AMTS.slice(3)]) {
    const p = el('div', 'ownp'), w = el('div', 'ownw'); w.setAttribute('aria-hidden', 'true'); w.append(...AMT_N.map(n => el('span', null, n))); p.append(w);
    for (const [k, n] of part) { const [f, g] = row(n, M['s_' + k], 'ownr'); AMT_N.forEach((t, v) => tile(g, v, artSvg(artPile(v)), n + ': ' + t).onclick = () => { d[k] = v; draw() }); rows.push([k, g]); p.append(f) }
    C.append(p);
  }
  B.append(C); draw();
  const done = () => {
    SET.opt = {...amtUp({...SET.opt}), ...d}; if (amtAll({...d}) == 'x') SET.mix = {...d};
    svL(); setTimeout(() => { if (DEV != 'touch' && !DLG.on && !$('lobby').hidden && !$('mapsec').contains(document.activeElement)) $('sAll').querySelector('[data-v=x]').focus({preventScroll: true}) }, 0);
  };
  dlgOpen({title: 'What do you want to find out there?', body: B, cls: 'ownd', buttons: [['Cancel', 'txt'], ['Done', 'big', done]], focus: DEV == 'touch' ? undefined : rows[1][1].querySelector('[aria-pressed=true]')});
}
$('bMix').onclick = amtPop;
/* Tab goes round inside the pop-up */
addEventListener('keydown', e => {
  if (e.code != 'Tab' || !DLG.on || DLG.on.o.cls != 'ownd') return;
  const L = [...$('dlg').querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled), i = L.indexOf(document.activeElement);
  e.preventDefault(); e.stopImmediatePropagation(); L[(i < 0 ? 0 : i + (e.shiftKey ? -1 : 1) + L.length) % L.length].focus();
}, true);
