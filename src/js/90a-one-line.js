/* ===== A name stays on one line (owner message 353) =====
   Wherever somebody's name or a loadout's is shown, a long one gets smaller letters until it fits its place; it never goes
   on to a second line. Only when it would be smaller than ONEL.min does it end in three dots. A new place for a name needs
   its selector in ONEL.sel and nothing else (css: .one1 in name-rules.css).
   Where the name stands in a sentence (ONEL.say: "... wants to be friends", the title of a pop-up) the sentence may take a second line,
   the name is never broken: it gets smaller until its longest word fits.
   Measured once, just before it is first seen, and again only when its words, its place or the text size change. */
const ONEL = {
  min: 11, was: new WeakMap(), ro: null,
  sel: '#nm,#soloH,.nmbig,#mloName,.loPickN,.loBtnN,.lobloadn,.lobloadw>small,.lobcn,#lobLoDT,.pnm,.pfn,.acn>b,.frt b,.chfrt>b,.chtht>b,.chprn>b,#tbl .ra>b,.mcwho>.mcn,.mcp b,.mcl b,.mcr>b,#enW,#spName,.pct>b,.pfloB,.wnt,.vh>h2:not(.all),.shead>h2',
  say: '.nct>b,#dlgT,#goT,.ogn>b',
};
ONEL.all = ONEL.sel + ',' + ONEL.say;
/* how wide the words are and how much room they have, in the page's own pixels (a pop-up may still be growing). Words with a
   badge beside them (a flex row) are measured without it: the badge goes on */
function oneWide(e, cs) {
  const r = document.createRange(), t = cs.display.endsWith('flex') && [...e.childNodes].find(n => n.nodeType == 3 && n.data.trim()); t ? r.selectNode(t) : r.selectNodeContents(e);
  return r.getBoundingClientRect().width * e.offsetWidth / (e.getBoundingClientRect().width || 1);
}
function oneRoom(e, cs) {
  const n = k => parseFloat(cs[k]) || 0, pad = n('paddingLeft') + n('paddingRight'), w = parseFloat(cs.width);
  return w >= 0 ? w - (cs.boxSizing == 'border-box' ? pad + n('borderLeftWidth') + n('borderRightWidth') : 0) : e.clientWidth - pad;
}
function oneFit(L) {
  const key = e => e.textContent + '|' + e.childElementCount + '|' + e.clientWidth;
  L = L.filter(e => e.isConnected && e.clientWidth && ONEL.was.get(e) != key(e)); if (!L.length) return;
  for (const e of L) { e.classList.add(e.matches(ONEL.say) ? 'one2' : 'one1'); if (e.style.fontSize) e.style.fontSize = e.style.lineHeight = '' }
  let M = L.map(e => { const cs = getComputedStyle(e); return {e, cs, z: parseFloat(cs.fontSize), lh: cs.lineHeight} });
  for (let i = 0; i < 4 && M.length; i++) {   // (once is enough, but for a badge or letters that do not shrink evenly)
    M = M.map(m => ({...m, w: oneWide(m.e, m.cs), room: oneRoom(m.e, m.cs)})).filter(m => m.w > m.room + .05 && m.z > ONEL.min);
    /* its line stays as high as it was: nothing around it moves */
    for (const m of M) { m.z = max(ONEL.min, floor((m.z * m.room / m.w - .02) * 20) / 20); m.e.style.setProperty('font-size', m.z + 'px', 'important'); if (m.lh != 'normal' && !m.e.matches(ONEL.say)) m.e.style.lineHeight = m.lh }
  }
  /* (a game's name of 24 wide letters in a sentence does not fit even so: as large as ever, and broken) */
  for (const e of L) if (e.style.fontSize && e.matches(ONEL.say)) { const cs = getComputedStyle(e); if (oneWide(e, cs) > oneRoom(e, cs) + .5) e.style.fontSize = '' }
  for (const e of L) { e.classList.remove('one2'); ONEL.was.set(e, key(e)) }
}
/* all of them once more: another text size, a turned phone, the letters have loaded
   (those on a page that is closed when it opens) */
function oneAll() { ONEL.was = new WeakMap(); oneFit([...document.querySelectorAll(ONEL.all)]) }
if (typeof ResizeObserver == 'function' && typeof MutationObserver == 'function') {
  const ro = ONEL.ro = new ResizeObserver(L => oneFit(L.map(x => x.target))), see = e => { ro.unobserve(e); ro.observe(e) };
  document.querySelectorAll(ONEL.all).forEach(see);
  /* a name that is new or changed is looked at again before the next picture is drawn */
  new MutationObserver(L => {
    const S = new Set(); for (const m of L) {
      const p = m.target.nodeType == 1 ? m.target : m.target.parentElement, o = p && p.closest(ONEL.all); if (o) S.add(o);
      for (const n of m.addedNodes) if (n.nodeType == 1) { if (n.matches(ONEL.all)) S.add(n); if (n.firstElementChild) for (const q of n.querySelectorAll(ONEL.all)) S.add(q) }
    }
    for (const e of S) if (e.isConnected) see(e);
  }).observe(document.body, {childList: true, subtree: true, characterData: true});
  let t = 0; const later = () => { cancelAnimationFrame(t); t = requestAnimationFrame(oneAll) };
  addEventListener('resize', later); new MutationObserver(later).observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
  document.fonts && document.fonts.addEventListener('loadingdone', later);
}
