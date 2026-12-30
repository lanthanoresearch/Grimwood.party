/* ===== The part of a page that scrolls =====
   It fades out where more follows, above (mup) and below (mdn), and --sw is how wide its scrollbar is, so that what is in
   it ends at the header's line with a scrollbar or without one (ui-pages.css). */
function pageEdge(k) {
  if (!k.clientHeight) return;
  k.classList.toggle('mup', k.scrollTop > 4); k.classList.toggle('mdn', k.scrollTop + k.clientHeight < k.scrollHeight - 4);
  k.style.setProperty('--sw', k.offsetWidth - k.clientWidth + 'px');
}
for (const i of ['pane', 'hwK', 'newsL', 'achL', 'achCats', 'moreL', 'hl']) {
  const k = $(i), f = () => pageEdge(k); k.addEventListener('scroll', f, {passive: true});
  /* (its room changes with the screen and the size of the text, what is in it with every choice) */
  if (typeof ResizeObserver == 'function') new ResizeObserver(f).observe(k);
  if (typeof MutationObserver == 'function') new MutationObserver(f).observe(k, {childList: true, subtree: true});
}
