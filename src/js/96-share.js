/* ===== Share Game =====
   One press, one way, stopping at the first that works:
     1. the phone's or browser's own share panel (closing it is not a failure: nothing else happens);
     2. otherwise copy the link, and say so;
     3. otherwise a small popup with the link and a Copy text button;
     4. and if even that cannot be shown, "Can't share right now."
   shareText() is the same chain for anything else worth sharing (a game's code, from the pause screen). */
const SHARE = {last: null};
/* the game's address: this server when served over http(s), otherwise the public site */
const shareUrl = () => /^https?:$/.test(location.protocol) ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://grimwood.party/';
async function shareText(d = {}) {
  const url = d.url || shareUrl(), data = {title: d.title || 'Grimwood.Party', text: d.text || '', url};
  const done = how => { SHARE.last = how; return how };
  /* 1. the share panel */
  if (typeof navigator.share == 'function') {
    let can = true;
    try { if (typeof navigator.canShare == 'function' && !navigator.canShare(data)) can = false } catch (e) { can = false }
    if (can) {
      try { await navigator.share(data); return done('shared') }
      catch (e) { if (e && e.name == 'AbortError') return done('dismissed') }
    }
  }
  /* 2. copy */
  const txt = d.copy || url;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText == 'function') {
      await navigator.clipboard.writeText(txt);
      toast(d.copied || 'Link copied', 2.4); return done('copied');
    }
  } catch (e) {}
  /* 3. a popup with the text and a button */
  try { if (shareFallbackShow(txt, d)) return done('popup') } catch (e) {}
  /* 4. nothing works */
  try { toast('Can\'t share right now.') } catch (e) {}
  return done('failed');
}
function shareGame() {
  audioInit();
  return shareText({title: 'Grimwood.Party', text: 'One of us is the thing in the trees. Come and play Grimwood.Party with me.'});
}
/* the popup: the link in a field you can select, and a Copy text button that tries the clipboard, then the old way */
function shareFallbackShow(txt, d = {}) {
  const box = el('div', 'shbox'), i = el('input'), b = el('button', 'sm', 'Copy text');
  i.type = 'text'; i.readOnly = true; i.value = txt; i.setAttribute('aria-label', d.label || 'Link to the game');
  i.onfocus = () => i.select(); i.onclick = () => i.select();
  b.onclick = async () => {
    let ok = false;
    try { if (navigator.clipboard && typeof navigator.clipboard.writeText == 'function') { await navigator.clipboard.writeText(txt); ok = true } } catch (e) {}
    if (!ok) try { i.focus(); i.select(); i.setSelectionRange(0, txt.length); ok = !!document.execCommand('copy') } catch (e) {}
    b.textContent = ok ? 'Copied' : 'Select it and copy';
    b.classList.toggle('ok', ok);
    if (!ok) { i.focus(); i.select() }
  };
  box.append(i, b);
  const shown = dlgOpen({title: d.popTitle || 'Share the game', text: d.popText || 'Send this link to your friends.', body: box, buttons: [['Close', 'txt']], cls: 'share', focus: b});
  if (shown) setTimeout(() => { try { i.select() } catch (e) {} }, 40);
  return shown;
}
function shareFallbackHide() { if (DLG.on && DLG.on.o.cls == 'share') dlgClose(true) }
$('bShare').onclick = () => shareGame();
