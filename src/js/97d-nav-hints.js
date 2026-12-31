/* ===== The controller's buttons, at the foot of the screen =====
   What A, B and the shoulders do here, with the symbols of the controller in use (Xbox letters or PlayStation shapes).
   Only for a controller. It covers nothing: while it shows, every screen ends a little higher, as it does over a phone's
   own bar (html.hints raises --sb, nav.css). */
const NH = {box: null, k: ''};
const NH_PS = ['<path d="m6 6 12 12M18 6 6 18"/>', '<circle cx="12" cy="12" r="7"/>', '<rect x="5.500" y="5.500" width="13" height="13"/>', '<path d="M12 4.500 20 18.500H4z"/>'];
/* one button's own symbol */
function navGlyph(i) {
  const n = i == 'rs' ? 'Right stick' : padName(i), b = el('b', 'pg pg' + i);
  if (/^(Cross|Circle|Square|Triangle)$/.test(n)) b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + NH_PS[i] + '</svg>';
  else { b.textContent = n; if (n.length > 1) b.classList.add('w') }
  return b;
}
function navHintList() {
  if (OSK.on && !OSK.ph) return [[[0], 'Type'], [[2], 'Delete'], [[3], 'Space'], [[9], oskWord(OSK.on)], [[1], 'Close']];
  const T = navTop(), a = document.activeElement; if (!T || !T.list.length) return [];
  const H = [], N = navTabs(), deep = navDeep() || T.screen.id == 'pause' || T.root != T.screen;
  H.push([[0], navText(a) ? 'Write' : a && a.type == 'range' ? '' : 'Select']);
  if (deep && !DLG.on?.o.two) H.push([[1], 'Back']);
  if (N[0]) H.push([[4, 5], 'Tabs']); if (N[1]) H.push([[6, 7], 'Parts']);
  /* a long page: Start goes to the button it is for */
  const g = T.list.length > 12 && T.list.find(e => e.matches('.big')); if (g && g !== a && g.textContent.length < 24) H.push([[9], g.textContent.trim()]);
  if (T.screen.id == 'menu' && MENU.mode == 'cust' && CUST.tab != 'name') H.push([[3], 'Random']);
  if (padTalkOk()) { const t = bindsOf('pad', 'talk').find(t => t && t[0] == 'b'); if (t) H.push([[+t.slice(1)], PTK.on || VC.ptt ? 'Talking' : vcs('mode') == 'ptt' ? 'Hold to talk' : 'Talk']) }
  if (lobTurns()) H.push([['rs'], 'Look round']);
  return H.filter(h => h[1]);
}
function navHints() {
  /* (Controller chosen: they stay while the mouse helps out) */
  const on = (NV.mode == 'pad' || ctype() == 'pad' && !NV.mode && !!padOf()) && (navUi() || OSK.on && !OSK.ph), L = on ? navHintList() : [];
  let H = NH.box; if (!H) { if (!L.length) return; H = NH.box = el('div'); H.id = 'navH'; H.setAttribute('aria-hidden', 'true'); document.body.append(H) }
  const k = L.length ? JSON.stringify(L) + padName(0) : '';
  if (k != NH.k) { NH.k = k; H.textContent = ''; for (const [B, t] of L) { const s = el('span'); s.append(...B.map(navGlyph), t); H.append(s) } }
  H.hidden = !k; document.documentElement.classList.toggle('hints', !!k); H.className = OSK.on && !OSK.ph ? 'mid' : '';
}
setInterval(() => { if (NV.mode == 'pad' || S.input == 'pad' || NH.box && !NH.box.hidden) navHints() }, 200);
