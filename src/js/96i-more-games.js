/* ===== More games by LanTHANZero (owner message 219) =====
   The maker's name, on the main menu and under the news, opens this page: a card for each of the other games, with its
   own picture. A card opens the game's website in a new tab, so this game stays where it is. Back, Esc, the
   controller's B and the browser's Back close it (98-back). The pictures are the games' own (assets/games). */
const MOREG = [
  {n: 'Ballpit.Party', u: 'https://ballpit.party/', i: 'ballpit', c: '#a45fe0', t: 'Race friends across huge hand-drawn worlds as a rolling ball.', k: ['With friends', 'Platformer']},
  {n: 'VisualSuffering.Party', u: 'https://visualsuffering.party/', i: 'visualsuffering', c: '#0a0f1c', t: 'Eight optical illusions. Your eyes will lie to you. Trust them anyway.', k: ['Illusions', 'Flashing images']}
];
let moreFrom = null;
function moreOpen(from) {
  const L = $('moreL');
  if (!L.firstChild) for (const g of MOREG) {
    const a = el('a', 'lzg'); a.href = g.u; a.target = '_blank'; a.rel = 'noopener'; a.style.setProperty('--gc', g.c);
    const im = el('img'); im.src = 'assets/games/' + g.i + '.webp'; im.alt = ''; im.width = 800; im.height = 420; im.decoding = 'async'; im.onerror = () => im.remove();
    const b = el('span', 'lzb'), k = el('span', 'lzk'); for (const t of g.k) k.append(el('em', null, t));
    b.append(el('b', null, g.n), el('span', 'lzt', g.t), k); a.append(im, b, el('span', 'lzgo', 'Play'));
    a.setAttribute('aria-label', g.n + '. ' + g.t + ' Opens in a new tab.');
    L.append(a);
  }
  moreFrom = from || null; $('more').hidden = false; L.scrollTop = 0;
  if (DEV != 'touch') setTimeout(() => L.firstChild.focus({preventScroll: true}), 30);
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
