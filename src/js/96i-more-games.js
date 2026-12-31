/* ===== More games by LanTHANZero (owner message 219) =====
   The maker's name, on the main menu and under the news, opens this page: a card for each of the other games, with
   three pictures (231) from the games themselves to flip through (swipe; the arrows beside them; left and right on a keyboard or a
   controller), the game's own icon, and a button that opens its website in a new tab, so this game stays where it is.
   Back, Esc, the controller's B and the browser's Back close it (98-back). The pictures are in assets/games and are
   fetched in a quiet moment on the menu, or as soon as the way in is pointed at.
   They never move by themselves: one of the games is all flicker and stripes. */
const MOREG = [
  {n: 'Ballpit.Party', u: 'https://ballpit.party/', i: 'ballpit', t: 'Roll through huge hand-drawn worlds, alone or with friends, and find the hidden finish flag.', k: ['With friends', 'Platformer'],
    p: ['The ball climbs a stack of crates beside a wooden tower', 'The ball knocks over a pile of crates beside tall crystals', 'The ball leaps over orange autumn trees']},
  {n: 'VisualSuffering.Party', u: 'https://visualsuffering.party/', i: 'visualsuffering', t: 'Eight optical illusions. Your eyes will lie to you. Trust them anyway.', k: ['Illusions', '!Flashing images'],
    /* its own puzzles on Hard, and what each one asks (232) */
    p: ['Ten shaded balls among red, green and blue stripes', 'Black and white bars, and the heart behind them lit up in pink', 'Ten violet bars, one of another shade'],
    q: ['Which ball is a different color?', 'Would you have seen the heart?', 'Which one’s different?']}
];
const MORE_AR = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
/* the pictures of one game: a strip that scrolls sideways and stops on each picture, so a finger can simply swipe it. It goes
   round (235): before the first picture lies the last one once more, and after the last the first; come to rest on one of
   those, the strip stands on the real one at once, which looks the same */
function moreShots(g) {
  const N = g.p.length, box = el('div', 'lzs'), v = el('div', 'lzv'), dots = el('div', 'lzd'), D = [], pic = (i, own) => { const im = el('img'); im.src = 'assets/games/' + g.i + '-' + (i + 1) + '.webp'; im.alt = own ? g.p[i] : ''; im.width = 960; im.height = 540; im.decoding = 'async'; im.draggable = false; if (!own) im.setAttribute('aria-hidden', 'true'); v.append(im) };
  let at = 0, to = null, tm = 0, rest = 0;
  v.tabIndex = 0; v.setAttribute('role', 'group');
  pic(N - 1); g.p.forEach((t, i) => { pic(i, 1); const d = el('button', 'lza'); d.tabIndex = -1; d.onclick = () => go(i); D.push(d); dots.append(d) }); pic(0);
  const arrow = (c, d, x) => { const b = el('button', 'lza lzn ' + c); b.tabIndex = -1; b.innerHTML = MORE_AR(d); b.onclick = () => turn(x); return b };
  const L = arrow('l', 'M15 5 8 12l7 7', -1), R = arrow('r', 'm9 5 7 7-7 7', 1);
  const ask = g.q && el('div', 'lzq'); if (ask) ask.setAttribute('aria-hidden', 'true');
  dots.setAttribute('aria-hidden', 'true'); L.setAttribute('aria-hidden', 'true'); R.setAttribute('aria-hidden', 'true');
  const show = i => { at = i; D.forEach((d, j) => d.classList.toggle('on', j == i)); v.setAttribute('aria-label', 'Pictures of ' + g.n + ', ' + (i + 1) + ' of ' + N + ': ' + g.p[i] + (ask ? '. ' + g.q[i] : '')); if (ask) ask.textContent = g.q[i] };
  const wrap = i => (i + N) % N, jump = x => v.scrollTo({left: x, behavior: 'auto'});
  /* i: -1 and N are the copies at the two ends */
  function go(i) { to = i; show(wrap(i)); clearTimeout(tm); tm = setTimeout(() => { to = null }, 2500); v.scrollTo({left: (i + 1) * v.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}) }
  function turn(x) { const i = to ?? at; if (i < 0 || i >= N) { jump(v.scrollLeft + (i < 0 ? 1 : -1) * N * v.clientWidth); go(wrap(i) + x) } else go(i + x) }
  for (const k of ['pointerdown', 'wheel']) v.addEventListener(k, () => { to = null }, {passive: true});
  /* a finger moved it: the dots follow (while an arrow's slide is under way they already show where it goes) */
  v.addEventListener('scroll', () => {
    const w = max(1, v.clientWidth), i = clamp(round(v.scrollLeft / w) - 1, -1, N), still = abs(v.scrollLeft - (i + 1) * w) < 2; if (to != null) { if (i == to && still) to = null } else if (wrap(i) != at) show(wrap(i));
    clearTimeout(rest); rest = setTimeout(() => { const w = max(1, v.clientWidth), i = round(v.scrollLeft / w) - 1; if (to == null && (i < 0 || i >= N) && abs(v.scrollLeft - (i + 1) * w) < 2) jump((wrap(i) + 1) * w) }, 110);
  }, {passive: true});
  addEventListener('resize', () => { if (!$('more').hidden) jump((at + 1) * v.clientWidth) });
  /* Enter or the controller's A on the pictures: the next one */
  v.onclick = () => turn(1);
  v.addEventListener('keydown', e => { if ((e.key == 'Enter' || e.key == ' ') && e.target == v) { e.preventDefault(); v.click() } });
  /* left and right turn the pictures (padNav, 97-ui-input); up and down move on to what is above and below them */
  v._arrow = x => { turn(x); return true };
  box.append(v, L, R, dots); if (ask) box.append(ask); box._first = () => { to = null; show(0); jump(v.clientWidth) }; show(0);
  return box;
}
let moreFrom = null;
function moreFill() {
  const L = $('moreL'); if (!L.firstChild) for (const g of MOREG) {
    const c = el('article', 'lzg'), h = el('h3', null, g.n), ic = el('img', 'lzi'), k = el('div', 'lzk'), a = el('a', 'lzgo big');
    ic.src = 'assets/games/' + g.i + '-icon.webp'; ic.alt = ''; ic.width = ic.height = 144;
    for (const t of g.k) k.append(t[0] == '!' ? el('em', 'w', t.slice(1)) : el('em', null, t));
    a.href = g.u; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = MORE_AR('M14 5h5v5M19 5l-8 8M17 14v5H5V7h5'); a.prepend(el('span', null, 'Play ' + g.n)); a.setAttribute('aria-label', 'Play ' + g.n + '. Opens in a new tab.');
    const b = el('div', 'lzb'), hd = el('div', 'lzh'), ht = el('div'); ht.append(h, k); hd.append(ic, ht); b.append(hd, el('p', 'lzt', g.t), a);
    c.append(moreShots(g), b); L.append(c);
  }
}
function moreOpen(from) {
  const L = $('moreL'); moreFill();
  moreFrom = from || null; $('more').hidden = false; L.scrollTop = 0; for (const x of L.querySelectorAll('.lzs')) x._first();
  if (DEV != 'touch') { const f = () => $('more').hidden || $('more').contains(document.activeElement) || L.querySelector('.lzv').focus({preventScroll: true}); f(); setTimeout(f, 30) }   // (at once: 96e newsOpen)
}
function moreClose() {
  if ($('more').hidden) return;
  $('more').hidden = true;
  if (DEV != 'touch' && moreFrom && moreFrom.offsetParent) moreFrom.focus({preventScroll: true});
}
for (const b of document.querySelectorAll('[data-lz]')) { b.onclick = () => moreOpen(b); b.onpointerenter = b.onfocus = moreFill }
if (!window.__T) setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (G.phase == 'menu' && !document.hidden && !(navigator.connection && navigator.connection.saveData)) moreFill() }), 20000);
$('bMoreX').onclick = () => moreClose();
addEventListener('keydown', e => {
  if (e.code != 'Escape' || $('more').hidden || DLG.on) return;
  e.preventDefault(); e.stopImmediatePropagation(); moreClose();
}, true);
/* a night started under it (an invite accepted, a party leader starting): the page goes */
setInterval(() => { if (!$('more').hidden && G.phase != 'menu') moreClose() }, 300);
