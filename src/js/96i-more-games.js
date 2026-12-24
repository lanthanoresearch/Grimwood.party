/* ===== More games by LanTHANZero (owner message 219) =====
   The maker's name, on the main menu and under the news, opens this page: a card for each of the other games, with
   three pictures (231) from the games themselves to flip through (swipe; the arrows beside them; left and right on a keyboard or a
   controller), the game's own icon, and a button that opens its website in a new tab, so this game stays where it is.
   Back, Esc, the controller's B and the browser's Back close it (98-back). The pictures are in assets/games and are
   fetched when the page first opens. They never move by themselves: one of the games is all flicker and stripes. */
const MOREG = [
  {n: 'Ballpit.Party', u: 'https://ballpit.party/', i: 'ballpit', t: 'Roll through huge hand-drawn worlds, alone or with friends, and find the hidden finish flag.', k: ['With friends', 'Platformer'],
    p: ['The ball climbs a stack of crates beside a wooden tower', 'The ball knocks over a pile of crates beside tall crystals', 'The ball leaps over orange autumn trees']},
  {n: 'VisualSuffering.Party', u: 'https://visualsuffering.party/', i: 'visualsuffering', t: 'Eight optical illusions. Your eyes will lie to you. Trust them anyway.', k: ['Illusions', '!Flashing images'],
    /* its own puzzles on Hard, and what each one asks (232) */
    p: ['Ten shaded balls among red, green and blue stripes', 'Black and white bars, and the heart behind them lit up in pink', 'Ten violet bars, one of another shade'],
    q: ['Which ball is a different color?', 'Would you have seen the heart?', 'Which one’s different?']}
];
const MORE_AR = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
/* the pictures of one game: a strip that scrolls sideways and stops on each picture, so a finger can simply swipe it */
function moreShots(g) {
  const N = g.p.length, box = el('div', 'lzs'), v = el('div', 'lzv'), dots = el('div', 'lzd'), D = [];
  let at = 0, to = -1, tm = 0;
  v.tabIndex = 0; v.setAttribute('role', 'group');
  g.p.forEach((t, i) => {
    const im = el('img'); im.src = 'assets/games/' + g.i + '-' + (i + 1) + '.webp'; im.alt = t; im.width = 960; im.height = 540; im.decoding = 'async'; im.draggable = false; v.append(im);
    const d = el('button', 'lza'); d.tabIndex = -1; d.onclick = () => go(i); D.push(d); dots.append(d);
  });
  const arrow = (c, d, x) => { const b = el('button', 'lza lzn ' + c); b.tabIndex = -1; b.innerHTML = MORE_AR(d); b.onclick = () => go((to < 0 ? at : to) + x); return b };
  const L = arrow('l', 'M15 5 8 12l7 7', -1), R = arrow('r', 'm9 5 7 7-7 7', 1);
  const ask = g.q && el('div', 'lzq'); if (ask) ask.setAttribute('aria-hidden', 'true');
  dots.setAttribute('aria-hidden', 'true'); L.setAttribute('aria-hidden', 'true'); R.setAttribute('aria-hidden', 'true');
  const show = i => { at = i; D.forEach((d, j) => d.classList.toggle('on', j == i)); L.disabled = !i; R.disabled = i == N - 1; v.setAttribute('aria-label', 'Pictures of ' + g.n + ', ' + (i + 1) + ' of ' + N + ': ' + g.p[i] + (ask ? '. ' + g.q[i] : '')); if (ask) ask.textContent = g.q[i] };
  function go(i) { i = clamp(i, 0, N - 1); to = i; show(i); clearTimeout(tm); tm = setTimeout(() => { to = -1 }, 700); v.scrollTo({left: i * v.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}) }
  /* a finger moved it: the dots follow (while an arrow's slide is under way they already show where it goes) */
  v.addEventListener('scroll', () => { const i = clamp(round(v.scrollLeft / max(1, v.clientWidth)), 0, N - 1); if (to >= 0) { if (i == to && abs(v.scrollLeft - i * v.clientWidth) < 2) to = -1 } else if (i != at) show(i) }, {passive: true});
  addEventListener('resize', () => { if (!$('more').hidden) v.scrollTo({left: at * v.clientWidth, behavior: 'auto'}) });
  /* Enter or the controller's A on the pictures: the next one, and from the last back to the first */
  v.onclick = () => go(at == N - 1 ? 0 : at + 1);
  v.addEventListener('keydown', e => { if ((e.key == 'Enter' || e.key == ' ') && e.target == v) { e.preventDefault(); v.click() } });
  /* left and right turn the pictures (padNav, 97-ui-input); past the last one the focus moves on to what is beside them */
  v._arrow = x => { const i = (to < 0 ? at : to) + x; if (i < 0 || i >= N) return false; go(i); return true };
  box.append(v, L, R, dots); if (ask) box.append(ask); box._first = () => { to = -1; v.scrollTo({left: 0, behavior: 'auto'}); show(0) }; show(0);
  return box;
}
let moreFrom = null;
function moreOpen(from) {
  const L = $('moreL'), fresh = !L.firstChild;
  if (fresh) for (const g of MOREG) {
    const c = el('article', 'lzg'), h = el('h3', null, g.n), ic = el('img', 'lzi'), k = el('div', 'lzk'), a = el('a', 'lzgo');
    ic.src = 'assets/games/' + g.i + '-icon.webp'; ic.alt = ''; ic.width = ic.height = 144;
    for (const t of g.k) k.append(t[0] == '!' ? el('em', 'w', t.slice(1)) : el('em', null, t));
    a.href = g.u; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = MORE_AR('M14 5h5v5M19 5l-8 8M17 14v5H5V7h5'); a.prepend(el('span', null, 'Play ' + g.n)); a.setAttribute('aria-label', 'Play ' + g.n + '. Opens in a new tab.');
    const b = el('div', 'lzb'), hd = el('div', 'lzh'), ht = el('div'); ht.append(h, k); hd.append(ic, ht); b.append(hd, el('p', 'lzt', g.t), a);
    c.append(moreShots(g), b); L.append(c);
  }
  moreFrom = from || null; $('more').hidden = false; L.scrollTop = 0; if (!fresh) for (const x of L.querySelectorAll('.lzs')) x._first();
  if (DEV != 'touch') setTimeout(() => L.querySelector('.lzv').focus({preventScroll: true}), 30);
}
function moreClose() {
  if ($('more').hidden) return;
  $('more').hidden = true;
  if (DEV != 'touch' && moreFrom && moreFrom.offsetParent) moreFrom.focus({preventScroll: true});
}
for (const b of document.querySelectorAll('[data-lz]')) b.onclick = () => moreOpen(b);
$('bMoreX').onclick = () => moreClose();
addEventListener('keydown', e => {
  if (e.code != 'Escape' || $('more').hidden || DLG.on) return;
  e.preventDefault(); e.stopImmediatePropagation(); moreClose();
}, true);
/* a night started under it (an invite accepted, a party leader starting): the page goes */
setInterval(() => { if (!$('more').hidden && G.phase != 'menu') moreClose() }, 300);
