/* ===== Profiles and the player directory =====
   The Friends panel (95-friends) has three views, as tabs: Friends, Find players and Your profile.
   - Find players: everyone who plays, last played first (or who is online, or the newest), a page at a time, and a search that finds
     people by any part of their name or by their friend code. Each row: their look (95a-portrait), name, whether they
     are on (if they show it), and a mark on your friends.
   - A profile: anyone's, opened from a row here, the Friends list, the lobby's people or the results. Their look, lit
     and turnable, the name and friend code, where you stand with them (Add friend, Accept or Decline, Cancel, Join,
     Invite, Mute, Remove, Block), their totals from play, achievements, the build (feats and starting kit), and the
     details they chose to show (when they joined, when they started playing, how many friends they have: all three
     off unless they turn them on).
   - Your profile: the same page with your name (change it here), Change look (Customize), your friend code with Copy
     and Share, and what other people may see.
   The server side is server/social.js (ops 'dir', 'prof', 'pv', 'blk', 'cancel'). Names go through cleanName. */
const PROF = {view: 'friends', ret: null, q: '', sort: 'last', dir: null, dirBusy: 0, dirErr: '', dirT: 0, p: null, want: null, err: '', busy: 0, stage: null, stageKey: '', edit: false, achAll: false};
Object.assign(IC, {
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  pen: '<path d="M14.5 5.5 18.5 9.5 9 19H5v-4z"/><path d="m12.5 7.5 4 4"/>',
  shirt: '<path d="M8.5 4 4 6.5l1.8 4 2.2-1V20h8V9.5l2.2 1 1.8-4L15.5 4c-.6 1.6-2 2.6-3.5 2.6S9.1 5.6 8.5 4z"/>',
  block: '<circle cx="12" cy="12" r="8"/><path d="m6.5 6.5 11 11"/>',
  door: '<path d="M10 4h8.5v16H10M4 12h9.5M10 8.5l3.5 3.5-3.5 3.5"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20.5c.9-4 3.7-6.3 7.2-6.3s6.3 2.3 7.2 6.3"/>',
  medal: '<circle cx="12" cy="14.5" r="5"/><path d="m9 9.8-2.5-6.3h4L12 7m3 2.8 2.5-6.3h-4L12 7"/><path d="m12 12.2.8 1.6 1.7.2-1.3 1.2.4 1.7-1.6-.9-1.6.9.4-1.7-1.3-1.2 1.7-.2z"/>',
  bell0: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 9.9-3.3M17.5 11v5.5l1.5 1.5H5"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0M4 4l16 16"/>'});

/* ---------- the views ---------- */
const frOnline = () => Net.kind == 'online' && ACCT.ready;
function frView(v) {
  const was = PROF.view; PROF.view = v;
  const prof = v == 'prof', mine = !!(prof && PROF.want && PROF.want.me);
  $('frV1').hidden = v != 'friends'; $('frV2').hidden = v != 'find'; $('frV3').hidden = !prof;
  $('fr').dataset.v = v;
  for (const b of $('frTabs').children) { const on = b.dataset.v == v || b.dataset.v == 'me' && mine; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1 }
  $('frH').classList.toggle('all', !prof || !!mine);   // (upright the title stands over the tabs: there it is "People", not the lit tab's name twice)
  $('frH').textContent = v == 'find' ? 'Find players' : mine ? 'Your profile' : prof ? 'Profile' : 'Friends';
  $('frV3').setAttribute('aria-labelledby', mine ? 'frTM' : 'frH');
  if (!prof) stageStop();
  if (v == 'friends') frDraw();
  if (v == 'find') { if (!PROF.dir || was != 'find' && Date.now() - PROF.dirT > 20e3) dirAsk(); dirDraw() }
  if (prof) profDraw();
}
for (const b of $('frTabs').children) b.onclick = () => {
  const v = b.dataset.v;
  PROF.ret = null;   // a tab is a place of its own: Back closes the panel
  if (v == 'me') profOpen('me', true); else frView(v);
  if (v == 'find' && DEV != 'touch') setTimeout(() => $('frQ').focus({preventScroll: true}), 30);
};
/* arrow keys move along the tabs (the usual tab-list keys) */
$('frTabs').onkeydown = e => {
  const T = [...$('frTabs').children], i = T.indexOf(document.activeElement); if (i < 0) return;
  if (e.key == 'ArrowUp' || e.key == 'ArrowDown') { e.preventDefault(); navGo(0, e.key == 'ArrowUp' ? -1 : 1); return }
  if (e.key != 'ArrowLeft' && e.key != 'ArrowRight') return;
  e.preventDefault(); const n = T[(i + (e.key == 'ArrowRight' ? 1 : T.length - 1)) % T.length]; n.focus(); n.click();
};

/* your own small portrait on the "Your profile" tab */
function frMeAv() {
  const b = $('frMeAv'), k = JSON.stringify(ME.ap); if (b.dataset.k == k) return; b.dataset.k = k;
  b.textContent = ''; b.append(portEl(ME.ap, {w: 26, h: 26, frame: 'bust'}, 'mini'));
}

/* ---------- where you stand with someone: from the live lists once they are here (the server's word until then) ---------- */
function relNow(p) {
  if (!p) return '';
  if (p.id && p.id == ME.id || p.fc && p.fc == ME.fc) return 'me';
  if (!FR.got) return p.rel || '';
  if (FR.fr.some(f => f.id == p.id || p.fc && f.fc == p.fc)) return 'fr';
  if ((FR.blk || []).some(b => b.id == p.id)) return 'blk';
  if (FR.rin.some(r => r.id == p.id || p.fc && r.fc == p.fc)) return 'in';
  if (FR.rout.some(r => r.id == p.id || p.fc && r.fc == p.fc) || p.fc && FR.pend[p.fc]) return 'out';
  return '';
}
/* what a row says about how you stand: that it is you, or blocked (a friend shows in the name) */
function relBtn(p) {
  const r = relNow(p);
  if (r == 'me') return el('span', 'frtag', 'You');
  if (r == 'blk') return el('span', 'frtag bad', 'Blocked');
  return null;
}
/* in words: what someone is doing, as much as they let you see */
function prWord(pr) {
  if (!pr) return '';
  if (pr.st == 'off') return ['Offline', lpTxt(pr) || (pr.seen ? 'seen ' + ago(Date.now() - pr.seen) : '')].filter(Boolean).join(' · ');
  if (pr.st == 'on') return ['Online', lpTxt(pr)].filter(Boolean).join(' · ');
  if (pr.st == 'play') return 'Playing';
  return pr.g ? presTxt(pr) : PRES[pr.st] || 'Online';
}
const prDot = pr => !pr ? '' : pr.st == 'play' ? 'night' : pr.st;

/* ---------- Find players ---------- */
function dirAsk(more) {
  clearTimeout(dirAsk.t);
  if (!frOnline()) { dirDraw(); return }
  const d = PROF.dir, same = d && d.q == PROF.q && d.sort == PROF.sort, off = more && same ? d.off : 0;
  if (more && (!same || off >= d.n || PROF.dirBusy)) return;
  PROF.dirBusy = 1; PROF.dirErr = ''; PROF.dirOff = off;
  Net.send('fr', {op: 'dir', q: PROF.q, sort: PROF.sort, off});
  /* no answer (a lost message): let the next scroll or search ask again */
  clearTimeout(dirAsk.w); dirAsk.w = setTimeout(() => { if (PROF.dirBusy) { PROF.dirBusy = 0; dirDraw() } }, 8000);
  dirDraw();
}
function dirGot(m) {
  if (m.err) { PROF.dirBusy = 0; PROF.dirErr = m.err; dirDraw(); clearTimeout(dirAsk.t); dirAsk.t = setTimeout(() => { if (PROF.dirErr) dirAsk() }, 4000); return }
  if (m.q !== PROF.q || m.sort != PROF.sort) return;   // an older search: the newer one is on its way
  const L = Array.isArray(m.L) ? m.L.filter(p => p && typeof p.id == 'string') : [];
  if (!+m.off || !PROF.dir) PROF.dir = {q: m.q, sort: m.sort, n: +m.n || 0, L, off: L.length};   // (off: how far down the server's list we are; somebody who moved up meanwhile is not shown twice)
  else if (+m.off == PROF.dir.off) { PROF.dir.off += L.length || DIR_END; PROF.dir.L.push(...L.filter(p => !PROF.dir.L.some(x => x.id == p.id))); PROF.dir.n = +m.n || 0 }
  if (+m.off == (PROF.dirOff || 0)) PROF.dirBusy = 0;
  PROF.dirT = Date.now();
  dirDraw();
}
const DIR_END = 1e9;   // (an empty page: that was the end)
/* one short line: what they are doing or when they last played; for somebody who shows neither, how much they have played */
function dirLine(p) {
  const pr = p.pr, n = p.n ? p.n + (p.n == 1 ? ' night played' : ' nights played') : 'New here';
  if (!pr) return n;
  if (pr.st != 'off') return prWord(pr);
  return pr.lp === undefined ? n : upper1(lpTxt(pr));
}
function dirRow(p) {
  const r = el('div', 'dr'); r.setAttribute('role', 'listitem'); r.dataset.id = p.id;
  const nm = cleanName(p.name), b = el('button', 'drb');
  b.setAttribute('aria-label', (nm || 'No name yet') + ': open their profile');
  const av = portEl(p.ap, {w: 46, h: 46, frame: 'bust'}, 'av');
  if (p.pr && p.pr.st != 'off') av.append(el('i', 'dot ' + prDot(p.pr)));
  const t = el('div', 'frt');
  t.append(frName(el('b', null, nm || 'No name yet'), p.fc), el('span', null, dirLine(p)));
  b.append(av, t); b.onclick = () => profOpen(p);
  const a = el('div', 'fra'); a.append(relBtn(p) || goSign());
  r.append(b, a);
  return r;
}
function dirDraw() {
  if (PROF.view != 'find' || $('fr').hidden) return;
  const L = $('frDL'), N = $('frDN'), on = frOnline(), d = PROF.dir && PROF.dir.q == PROF.q && PROF.dir.sort == PROF.sort ? PROF.dir : null;
  const searching = !!PROF.q.trim();
  $('frQ').disabled = !on; $('frQX').hidden = !PROF.q;
  $('frSort').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v == PROF.sort); b.disabled = !on || searching });
  $('frSort').classList.toggle('off', searching);
  if (!on) {
    L.textContent = ''; N.className = 'frdn dim';
    N.textContent = Net.kind == 'online' ? 'Signing in...' : Net.kind == 'tabs' ? 'Finding players needs the game server, and there is none here.' : 'You are offline. Finding players needs the game server.';
    return;
  }
  N.className = 'frdn' + (PROF.dirErr ? ' bad' : ' dim');
  N.textContent = PROF.dirErr || (!d ? (searching ? 'Searching...' : 'Looking for players...')
    : searching ? (d.n ? d.n + (d.n == 1 ? ' player' : ' players') + ' found' : 'No one by that name or friend code. Check the spelling, or ask them for their code.')
    : d.n ? d.n + (d.n == 1 ? ' player' : ' players') + (PROF.sort == 'new' ? ', newest first' : PROF.sort == 'on' ? ', online first' : ', last played first') : 'No one else is here yet. Share your friend code to bring people in.');
  N.classList.toggle('none', !!d && !d.n && !PROF.dirErr);
  /* rows already on screen stay (their portraits too); focus and scroll stay where they were */
  const fid = L.contains(document.activeElement) ? document.activeElement.closest('.dr')?.dataset.id : null, st = L.scrollTop;
  const want = d ? d.L : [], have = new Map([...L.querySelectorAll(':scope>.dr')].map(r => [r.dataset.id, r]));
  const keep = new Set(want.map(p => p.id));
  for (const [id, r] of have) if (!keep.has(id)) r.remove();
  L.querySelector(':scope>.drmore')?.remove();
  let prev = null;
  for (const p of want) {
    let r = have.get(p.id);
    if (!r || r.dataset.k != dirKey(p)) { const n = dirRow(p); n.dataset.k = dirKey(p); if (r) r.replaceWith(n); r = n; if (have.has(p.id)) r.style.animation = 'none' }
    else { const a = r.querySelector('.fra'); a.textContent = ''; a.append(relBtn(p) || goSign()); frName(r.querySelector('.frt b'), p.fc) }
    if (prev ? prev.nextSibling !== r : L.firstChild !== r) L.insertBefore(r, prev ? prev.nextSibling : L.firstChild);
    prev = r;
  }
  if (d && d.L.length < d.n && d.off < d.n) {
    const m = el('button', 'sm drmore', PROF.dirBusy ? 'Loading...' : 'Show more (' + d.L.length + ' of ' + d.n + ')');
    m.disabled = !!PROF.dirBusy; m.onclick = () => dirAsk(true); L.append(m);
  }
  L.scrollTop = st;
  if (fid) L.querySelector('.dr[data-id="' + fid + '"] button')?.focus({preventScroll: true});
}
const dirKey = p => JSON.stringify([p.name, p.ap, p.pr && p.pr.st, dirLine(p)]);
/* typing: ask once the typing stops; Enter asks at once */
$('frQ').oninput = () => {
  const v = $('frQ').value; if (Array.from(v).length > 40) $('frQ').value = Array.from(v).slice(0, 40).join('');
  PROF.q = $('frQ').value.slice(0, 40); $('frQX').hidden = !PROF.q;
  clearTimeout(dirAsk.t); dirAsk.t = setTimeout(() => dirAsk(), 280);
};
$('frQ').onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); clearTimeout(dirAsk.t); dirAsk(); $('frQ').blur() } };
$('frQX').onclick = e => { e.preventDefault(); $('frQ').value = ''; PROF.q = ''; dirAsk(); $('frQ').focus({preventScroll: true}) };
$('frSort').onclick = e => { const v = e.target.closest('button[data-v]')?.dataset.v; if (v && v != PROF.sort) { PROF.sort = v; dirAsk() } };
/* near the end of the list: the next page */
$('frDL').addEventListener('scroll', () => { const L = $('frDL'); if (L.scrollTop + L.clientHeight > L.scrollHeight - 120) dirAsk(true) }, {passive: true});

/* ---------- a profile ---------- */
/* who: 'me', or anyone with an id or a friend code (and what we already know: name, look) */
function profOpen(who, tab) {
  const ai = who && who != 'me' && who.ai != null;   // an AI of this game (95c-ai-profiles): made here, nothing to ask the server
  const mine = !ai && (who == 'me' || who && (who.id && who.id == ME.id || who.fc && who.fc == ME.fc));
  const inside = !$('fr').hidden;
  if (!tab) PROF.ret = inside ? (PROF.view == 'prof' ? PROF.ret : PROF.view) : null;   // Back: where it was opened from
  /* opened from the chat (which lies over this page): the chat stands aside, and is there again after Back */
  if (!$('chP').hidden) { if (!inside) PROF.chat = [CHP.thread ? 'dm' : CHP.tab, CHP.thread]; chpClose() }
  PROF.want = ai ? {ai: who.ai, g: aiGame(), name: who.name} : mine ? {me: 1} : {id: who.id || '', fc: who.fc || ''};
  PROF.p = ai ? aiProf(who.ai, PROF.want.g) : mine ? profMine() : {stub: 1, id: who.id, fc: who.fc, name: who.name || '', ap: who.ap, pr: who.pr};
  PROF.err = ''; PROF.edit = false; PROF.achAll = false;
  if (!inside) frOpen('prof'); else frView('prof');
  for (const e of [$('frV3'), ...$('frV3').querySelectorAll('.pf,.pfi')]) e.scrollTop = 0;   // from its top, not where the last one was left
  profAsk();
  /* (looked for when it is time: the server's answer may have drawn the page anew by then) */
  if (DEV != 'touch') setTimeout(() => { const V = $('frV3'), a = document.activeElement; if (PROF.view != 'prof' || $('fr').hidden || DLG.on || V.querySelector('.pfa')?.contains(a)) return; const f = V.querySelector('.pfa button:not(:disabled)') || V.querySelector('.pfi button:not(:disabled)'); f && f.focus({preventScroll: true}) }, 40);
}
/* your own profile from what this device knows (before the server's answer, or offline) */
function profMine() {
  return {id: ME.id, fc: ME.fc, name: ME.name || '', ap: ME.ap, rel: 'me', st: ME.st || {}, ach: typeof achMine == 'function' ? achMine() || {} : {}, pv: ME.pv || {made: 0, first: 0, nfr: 0, on: 'all'},
    made: ME.made, first: ME.st && ME.st.f, nfr: FR.fr.length, local: 1};
}
function profAsk() {
  if (!frOnline()) return;
  const w = PROF.want; if (!w || w.ai != null) return;
  PROF.busy = 1;
  Net.send('fr', w.me ? {op: 'prof', id: ME.id} : w.id ? {op: 'prof', id: w.id} : {op: 'prof', fc: w.fc});
}
function profGot(m) {
  const w = PROF.want; if (!w || w.ai != null) return;
  if (m.err) {
    if (w.me || (m.id && m.id != w.id) || (!m.id && m.fc != w.fc)) return;
    PROF.busy = 0; PROF.err = m.err;
    /* someone no longer to be found: off the player list you have open too, so it does not offer them again */
    if (m.gone && PROF.dir) { const n = PROF.dir.L.length; PROF.dir.L = PROF.dir.L.filter(p => !(m.id && p.id == m.id || m.fc && p.fc == m.fc)); PROF.dir.n = max(0, PROF.dir.n - (n - PROF.dir.L.length)) }
    profDraw(); return;
  }
  const p = m.p; if (!p || typeof p != 'object') return;
  if (w.me ? p.id != ME.id : !(w.id && p.id == w.id || w.fc && p.fc == w.fc)) return;   // an older answer
  if (!w.me) w.id = p.id;
  PROF.busy = 0; PROF.err = ''; PROF.p = p;
  if (w.me && p.pv) ME.pv = p.pv;
  profDraw();
}
/* a change somewhere (a request answered, a friend came online): the profile's buttons follow */
function profSync() { if (!$('fr').hidden && PROF.view == 'prof') profDraw() }

const fmtDay = t => { try { return new Date(t).toLocaleDateString(undefined, {year: 'numeric', month: 'long', day: 'numeric'}) } catch (e) { return '' } };
const fmtMonth = t => { try { return new Date(t).toLocaleDateString(undefined, {year: 'numeric', month: 'long'}) } catch (e) { return '' } };
function fmtTime(s) { s = max(0, +s || 0); if (s < 60) return s ? '<1 min' : '0 min'; const m = round(s / 60); return m < 60 ? m + ' min' : floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') }
/* an achievement's name and words: from the achievements table when the game has one (typeof guards), else its id */
function achName(id) {
  const i = typeof achInfo == 'function' ? achInfo(id) : null;
  if (i && i.name) return i;
  return {name: String(id).replace(/[_.-]+/g, ' ').replace(/^\w/, c => c.toUpperCase())};
}

function profDraw() {
  const V = $('frV3'); if (PROF.view != 'prof' || $('fr').hidden) return;
  let p = PROF.p || {}; const mine = PROF.want && PROF.want.me, ai = PROF.want && PROF.want.ai != null;
  if (mine && p.local) p = PROF.p = {...profMine()};
  if (ai) p = PROF.p = aiProf(PROF.want.ai, PROF.want.g) || {gone: 1, ap: p.ap};   // an AI: as the game stands now
  /* the look: kept between redraws (only drawn again when the look changes) */
  let pf = V.querySelector(':scope>.pf');
  if (!pf) { V.textContent = ''; pf = el('div', 'pf'); const st = el('div', 'pfst'); const info = el('div', 'pfi'); pf.append(st, info); V.append(pf) }
  const stBox = pf.querySelector('.pfst'), info = pf.querySelector('.pfi');
  const ap = mine ? ME.ap : p.ap, key = portKey(ap);
  if (key != PROF.stageKey || !stBox.firstChild) {
    stageStop(); PROF.stageKey = key; stBox.textContent = '';
    const box = el('div', 'port stage'); stBox.append(box);
    if (ap) { PROF.stage = portStage(box, ap, {frame: 'full'}); box.setAttribute('aria-label', (cleanName(p.name) ? cleanName(p.name) + '\'s' : 'Their') + ' look. Drag, or use the arrow keys, to turn.') }
    else box.classList.add(PROF.err ? 'none' : 'wait');
    stBox.append(el('small', 'pfturn', TOUCH ? 'Drag to turn' : 'Drag, or press \u2190 \u2192, to turn'));
    if (ap && window.ResizeObserver) { let w0 = 0; PROF.ro = new ResizeObserver(() => { const w = box.clientWidth + 'x' + box.clientHeight; if (w != w0 && PROF.stage) { w0 = w; PROF.stage.redraw() } }); PROF.ro.observe(box) }
  }
  const sc = info.scrollTop, fk = document.activeElement && info.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  info.textContent = '';
  pf.classList.toggle('ai', ai);
  if (ai) { aiProfBody(info, p.gone ? null : p); info.scrollTop = sc; if (fk) { const b = info.querySelector('[data-k="' + fk + '"]'); b && b.focus({preventScroll: true}) } return }
  if (PROF.err) {
    info.append(el('p', 'eyebrow', 'Profile'), el('h3', 'pfn', cleanName(p.name) || 'This player'), el('p', 'frempty', PROF.err));
    const b = frBtn('Back', 'sm', () => frClose()); info.append(b); return;
  }
  const rel = mine ? 'me' : relNow(p), nm = cleanName(mine ? ME.name : p.name);
  /* name, and what they are doing */
  const head = el('div', 'pfh');
  if (rel == 'in') head.append(el('p', 'eyebrow', 'Wants to be friends'));
  {
    const h = el('h3', 'pfn', nm || 'No name yet');
    if (rel == 'fr') h.append(el('span', 'frtag ok', 'Friend'));
    if (mine) { const e = frBtn('', 'ic1 pfe', () => openNameFlow(), 'pen', 'Change your name'); e.dataset.k = 'name'; h.append(e) }
    head.append(h);
  }
  const pw = mine ? (frOnline() ? (G.phase != 'menu' ? 'Online · In the woods' : 'Online') : Net.kind == 'online' ? 'Signing in...' : 'Offline') : prWord(p.pr);
  const line = [pw, rel == 'fr' && p.since ? 'Friends since ' + fmtMonth(p.since) : ''].filter(Boolean);
  if (line.length) { const l = el('p', 'pfl'); if (!mine && p.pr) l.append(el('i', 'dot ' + prDot(p.pr))); l.append(document.createTextNode(line.join(' · '))); head.append(l) }
  info.append(head);
  /* the friend code: yours with Copy and Share; theirs with Copy */
  const fc = mine ? ME.fc : p.fc;
  if (fc) {
    const c = el('div', 'pfc'); c.append(el('span', null, mine ? 'Your friend code' : 'Friend code'), el('b', 'fcode', fmtFc(fc)));
    const cp = frBtn('Copy', 'sm ico', async () => { try { await navigator.clipboard.writeText(fmtFc(fc)); toast('Copied ' + fmtFc(fc)) } catch (e) { toast('The code is ' + fmtFc(fc)) } }, 'copy'); cp.dataset.k = 'copy';
    c.append(cp);
    if (mine) { const sh = frBtn('Share', 'sm ico', () => frShareMine(), 'share'); sh.dataset.k = 'share'; c.append(sh) }
    info.append(c);
  }
  /* what you can do */
  const A = profActs(p, rel); if (A) info.append(A);
  if (!mine && p.stub && PROF.busy) info.append(el('p', 'frempty', 'Loading their profile...'));
  if (mine && !frOnline()) info.append(el('p', 'frempty', Net.kind == 'tabs' ? 'There is no game server here. Your profile, friends and code live on the game server.' : 'You are offline. Your profile comes up to date when the game reaches its server.'));
  /* totals from play */
  const st = mine ? statWithQueue(p.st || ME.st || {}) : p.st;
  if (st) info.append(sec('Levels'), levelBox(st), el('p', 'pfnote', 'Score, 0 to 100: winning counts most, then staying alive and helping out, or how many you get as the monster. Alone, or against AI set to Weak, only winning counts.'), sec('Nights in the woods'), statTiles(st));
  /* achievements */
  if (p.ach) info.append(...achBlock(p.ach, mine));
  /* your loadouts: look at your person in each one (choosing one makes it the one you play) */
  if (mine && typeof myLoadouts == 'function') {
    const LL = myLoadouts();
    info.append(sec('Loadouts'));
    const lb = el('div', 'pflo'); lb.setAttribute('role', 'group'); lb.setAttribute('aria-label', 'Your loadouts');
    for (const l of LL) {
      const b = el('button', 'sm pfloB', l.name); b.type = 'button'; b.dataset.k = 'lo-' + l.id;
      b.setAttribute('aria-pressed', l.id == ME.cur ? 'true' : 'false');
      b.onclick = () => { if (l.id == ME.cur) return; if (loadoutUse(l.id)) { if (typeof menuSync == 'function') menuSync(); PROF.stageKey = ''; profDraw() } };
      lb.append(b);
    }
    info.append(lb);
  }
  /* the build */
  if (ap) info.append(sec('Build'), buildBlock(ap));
  /* the optional details (theirs: only what they show; yours: with the switches) */
  if (mine) info.append(...privBlock(p));
  else {
    const D = [];
    if (p.made) D.push(['Joined', fmtDay(p.made)]);
    if (p.first) D.push(['Started playing', fmtDay(p.first)]);
    if (p.nfr != null) D.push(['Friends', String(p.nfr)]);
    if (D.length) { info.append(sec('Details')); const g = el('dl', 'pfd'); for (const [k, v] of D) g.append(el('dt', null, k), el('dd', null, v)); info.append(g) }
  }
  info.scrollTop = sc;
  if (fk) { const b = info.querySelector('[data-k="' + fk + '"]'); b && b.focus({preventScroll: true}) }
}
/* the buttons on a profile, for how you stand with them */
function profActs(p, rel) {
  const a = el('div', 'pfa'), nm = cleanName(p.name) || 'them', on = frOnline();
  const B = (t, cls, fn, ic, k) => { const b = frBtn(t, cls + (ic ? ' ico' : ''), fn, ic); b.dataset.k = k; b.disabled = !on && k != 'look'; a.append(b); return b };
  if (rel == 'me') {
    const lk = B('Change look', 'sm go', () => { frClose(true); openCust('body') }, 'shirt', 'look');
    const can = G.phase == 'menu' && !$('menu').hidden && $('mHome') && !$('mHome').hidden;
    lk.disabled = !can; if (!can) a.append(el('small', 'pfa-n', 'Change your look from the main menu.'));
    return a;
  }
  if (!p.id && !p.fc) return null;
  if (rel == 'fr') {
    /* one main button, as on their row in the list: into my game, else into theirs, else a message */
    const f = frById(p.id) || {}; let main = 0; const cls = () => main++ ? 'sm' : 'sm go';
    if (myGameCode() && f.id) { const sent = invOut(f, myGameCode()); if (sent) B('Cancel invite', 'sm', () => { frUninvite(f); profSync() }, 'x', 'uninv'); else B('Invite', cls(), () => { frInvite(f); profSync() }, 'mail', 'inv') }
    if (joinable(f)) B('Join', cls(), () => frJoin(f.code, f.name), 'door', 'join');
    if (f.id && frCanMsg()) { const u = DM.unread[f.id] || 0, b = B('Message', cls(), () => chpShow('dm', f.id), 'msg', 'msg'); if (u) { b.append(el('i', 'badge', String(u))); b.setAttribute('aria-label', 'Message ' + nm + ', ' + u + ' unread') } }
    B(f.mute ? 'Unmute' : 'Mute', 'sm', () => { Net.send('fr', {op: 'mute', id: p.id, v: f.mute ? 0 : 1}); toast(f.mute ? 'You will hear about ' + nm + ' again.' : 'No more notifications about ' + nm + '.') }, f.mute ? 'bell' : 'bell0', 'mute');
    B('Remove friend', 'txt', () => frRemove({id: p.id, name: p.name}), null, 'rm');
  } else if (rel == 'in') {
    const r = FR.rin.find(r => r.id == p.id) || {id: p.id, fc: p.fc, name: p.name};
    B('Accept', 'sm go', () => frAnswer(r, true), 'check', 'ok');
    B('Decline', 'sm', () => { frAnswer(r, false); toast('Declined. ' + (cleanName(p.name) || 'They') + ' is not told.') }, null, 'no');
  } else if (rel == 'out') {
    a.append(el('span', 'frtag', 'Request sent'));
    B('Cancel request', 'sm', () => { Net.send('fr', {op: 'cancel', id: p.id}); FR.rout = FR.rout.filter(x => x.id != p.id); if (p.fc) delete FR.pend[p.fc]; frChanged() }, null, 'cancel');
  } else if (rel == 'blk') {
    a.append(el('span', 'frtag bad', 'Blocked'));
    B('Unblock', 'sm', () => { Net.send('fr', {op: 'blk', id: p.id, v: 0}); FR.blk = (FR.blk || []).filter(x => x.id != p.id); frChanged() }, null, 'unblk');
    return a;
  } else {
    B('Add friend', 'sm go', () => frAddFc(p.fc, p.name), 'addp', 'add').disabled = !on || !p.fc;
  }
  B('Block', 'txt', () => blkAsk(p), null, 'blk');
  /* someone in the game I am in: report them (96f-chat-panel). For a player under 18 this is the only place */
  const w = typeof chpReport == 'function' && p.fc && gameCode() && LB.players.find(x => x.fc == p.fc && x.id != Net.id);
  if (w) B('Report', 'txt', () => chpReport(w.id), null, 'rep');
  return a;
}
function blkAsk(p) {
  const nm = cleanName(p.name) || 'this player';
  dlgOpen({title: 'Block ' + nm + '?', text: 'They cannot join your games, send you friend requests or find you in the player list.' + (relNow(p) == 'fr' ? ' You stop being friends.' : '') + ' They are not told. You can unblock them on their profile.',
    buttons: [['Cancel', 'txt'], ['Block', 'big', () => { Net.send('fr', {op: 'blk', id: p.id, v: 1}); FR.fr = FR.fr.filter(x => x.id != p.id); FR.rin = FR.rin.filter(x => x.id != p.id); FR.rout = FR.rout.filter(x => x.id != p.id); FR.blk = [...(FR.blk || []).filter(x => x.id != p.id), {id: p.id, fc: p.fc, name: p.name, at: Date.now()}]; frChanged() }]], cls: 'ask', focus: 0});
}
/* your totals with the nights still waiting on this device to reach the server (played offline, or just now) */
function statWithQueue(st) {
  const Q = store.get('statq', []).filter(x => x && x.d && (!x.id || x.id == ME.id));
  if (!Q.length) return st;
  let o = {...st, mp: {...(st.mp || {})}};
  for (const {d} of Q) {
    o = {...o, ...levelAdd(o, d)};
    for (const k of ['t', 'w', 'x']) o[k] = (+o[k] || 0) + (+d[k] || 0);
    if (d.mp != null) o.mp[d.mp] = (o.mp[d.mp] || 0) + 1;
  }
  return o;
}
/* the levels (79-levels): one card as a hunter and one as the monster, with what each is made of and what the next one takes, and under
   it the same for every mode played */
const lvGames = L => L.n ? L.n + (L.n == 1 ? ' game, ' : ' games, ') + L.v + ' won (' + L.pct + '%)' : 'No games yet';
function levelBox(st) {
  const old = levelOld(st), box = el('div', 'pflvs');
  for (const r of ['h', 'm']) {
    const L = levelOf(st, r), b = el('div', 'pflv'), t = el('div', 'pflvt'), on = L.i >= 0; b.dataset.role = r;
    t.append(el('span', 'pflvr', r == 'm' ? 'As the monster' : 'As a hunter'), el('b', on ? null : 'no', on ? L.name : 'Too early to tell'), el('span', 'pflvw', on ? L.say : L.left + (L.left == 1 ? ' more game' : ' more games')));
    const bar = el('div', 'pflvb'); bar.setAttribute('aria-hidden', 'true'); bar.append(...LEVELS.map((x, i) => el('i', i <= L.i ? 'on' : '')));
    b.append(t, bar, el('p', 'pflvg', lvGames(L) + (on ? ' · Score ' + L.score : '')), el('p', null, on ? levelNext(L) : 'A level takes ' + LV_FEW + ' games.'));
    const ul = el('ul', 'pflvm'), none = [];
    for (const k in LEVEL_MODES) {
      const M = levelOf(st, r, k); if (!M.n) { none.push(LEVEL_MODES[k]); continue }
      const li = el('li'), up = M.i >= 0; li.dataset.k = k; li.append(el('span', null, LEVEL_MODES[k]), el('b', up ? null : 'no', up ? M.name : 'Too early to tell'), el('small', null, lvGames(M) + (up ? ' · Score ' + M.score : '')), el('small', null, up ? levelNext(M) : M.left + (M.left == 1 ? ' more game' : ' more games')));
      ul.append(li);
    }
    if (ul.firstChild) b.append(ul);
    if (none.length && ul.firstChild) b.append(el('p', 'pflvn', 'Not played yet: ' + none.join(', ')));
    const o = old[r]; if (o) b.append(el('p', 'pflvn', r == 'h' ? 'Counts ' + o + (o == 1 ? ' earlier night, ' : ' earlier nights, ') + old.s + ' lived through. Modes are counted since Dec 31.' : o + (o == 1 ? ' earlier night' : ' earlier nights') + ' not counted: who won was not written down before Dec 31.'));
    box.append(b);
  }
  return box;
}
/* the totals, as tiles: the big number and what it counts */
function statTiles(st) {
  const g = el('div', 'pft'), n = st.n || 0;
  const mp = Object.entries(st.mp || {}).sort((a, b) => b[1] - a[1])[0], map = mp && MAP_TYPES[+mp[0]];
  const T = [[n, n == 1 ? 'Night played' : 'Nights played'], [st.s || 0, 'Survived', n ? round(100 * (st.s || 0) / n) + '% of nights' : ''],
    [st.m || 0, 'Nights as the monster'], [st.k || 0, st.k == 1 ? 'Kill as the monster' : 'Kills as the monster'],
    [fmtTime(st.t), 'Time in the woods'], [fmtDist(st.w || 0), 'Walked'], [st.x || 0, st.x == 1 ? 'Hit landed' : 'Hits landed'], [map ? map[0] : '—', 'Favourite map']];
  for (const [v, k, s] of T) { const t = el('div', 'pftt' + (k == 'Favourite map' ? ' w' : '')); t.append(el('b', null, String(v)), el('span', null, k)); if (s) t.append(el('small', null, s)); g.append(t) }
  if (!n) g.classList.add('zero');
  return g;
}
function achBlock(ach, mine) {
  const L = Object.entries(ach).filter(([id]) => typeof id == 'string').sort((a, b) => (+b[1] || 0) - (+a[1] || 0));
  const all = typeof achTotal == 'function' ? achTotal() : 0;
  const h = sec('Achievements', L.length ? (all ? L.length + ' of ' + all : L.length) : null);
  /* yours: the whole page of them, one press away */
  if (mine && typeof achOpen == 'function') { const m = frBtn('See all', 'sm ico pfmore', () => achOpen(), 'medal', 'Open the achievements page'); m.dataset.k = 'achpage'; h.append(m); h.classList.add('wb') }
  if (!L.length) return [h, el('p', 'frempty', mine ? 'None yet. They come from playing: surviving, the monster, exploring, and many stranger things.' : 'None yet.')];
  const g = el('div', 'pfach'), lim = PROF.achAll ? L.length : 6;
  for (const [id, at] of L.slice(0, lim)) {
    const i = achName(id), c = el('div', 'pfa1');
    const ic = el('i', 'pfai'); ic.innerHTML = i.icon && /^<svg/.test(i.icon) ? i.icon : svg('medal');
    const t = el('div'); t.append(el('b', null, i.name)); t.append(el('span', null, i.desc || (+at > 1 ? fmtDay(+at) : '')));
    c.title = (i.desc ? i.desc + '\n' : '') + (+at > 1 ? 'Unlocked ' + fmtDay(+at) : '');
    c.append(ic, t); g.append(c);
  }
  const out = [h, g];
  if (L.length > lim) { const m = frBtn('Show all ' + L.length, 'sm pfmore', () => { PROF.achAll = true; profDraw() }); m.dataset.k = 'achall'; out.push(m) }
  return out;
}
/* the feats (points on top of average) and what they start the night with */
function buildBlock(ap) {
  const g = el('div', 'pfb');
  for (const [k, n] of FEAT) {
    const v = clamp(round(ap[k] ?? featMid(k)), 0, 5), r = el('div', 'pfbr');
    const pips = el('i', 'pips'); pips.setAttribute('aria-label', v + ' of 5');
    for (let i = 0; i < 5; i++) pips.append(el('u', i < v ? 'on' : ''));
    r.append(el('span', null, n), pips); g.append(r);
  }
  /* the body behind them, in the character screen's own words (93-customize) */
  for (const f of lookFields()) if (f.body) { const r = el('div', 'pfbr kit'); r.append(el('span', null, f.name), el('b', null, f.fmt(f.get ? f.get(ap) : ap[f.k] || 0))); g.append(r) }
  const kit = START_KIT[wornAp(ap).st || 0], c = CARRY[kit];
  const r = el('div', 'pfbr kit'); r.append(el('span', null, 'Starts with'), el('b', null, kit == 'none' ? 'Empty hands' : c ? c.name : kit)); g.append(r);
  return g;
}
/* your own: what other people see (the optional details are off until you turn them on) */
function privBlock(p) {
  const pv = {made: 0, first: 0, nfr: 0, on: 'all', ...(p.pv || ME.pv || {})}, on = frOnline();
  const set = o => { ME.pv = {...pv, ...o}; if (PROF.p) PROF.p.pv = ME.pv; Net.send('fr', {op: 'pv', pv: o}); profDraw() };
  const T = (label, k, val, hint) => {
    const b = el('button', 'tog pftog'); b.dataset.k = 'pv' + k;
    const t = el('span', 'srl'); t.append(el('b', null, label), el('small', null, hint)); b.append(t, el('i'));
    b.setAttribute('aria-pressed', !!pv[k]); b.disabled = !on; b.onclick = () => set({[k]: pv[k] ? 0 : 1});
    return b;
  };
  const nf = p.nfr ?? FR.fr.length;
  const out = [sec('What other players see'), el('p', 'pfnote', 'Your look, name, friend code, totals, achievements and build are on your profile. These are only there if you turn them on.'),
    T('When you joined', 'made', pv.made, p.made ? fmtDay(p.made) : 'The day this account was made'),
    T('When you started playing', 'first', pv.first, p.first ? fmtDay(p.first) : 'Your first night in the woods'),
    T('How many friends you have', 'nfr', pv.nfr, nf + (nf == 1 ? ' friend' : ' friends'))];
  /* who sees that you are online */
  const s = el('div', 'seg pfon'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Who sees when you are online');
  for (const [v, t] of [['all', 'Everyone'], ['fr', 'Friends'], ['no', 'Nobody']]) { const b = el('button', null, t); b.dataset.v = v; b.dataset.k = 'on' + v; b.setAttribute('aria-pressed', pv.on == v); b.disabled = !on; b.onclick = () => { if (pv.on != v) set({on: v}) }; s.append(b) }
  const r = el('div', 'pfonr'); const l = el('span', 'srl'); l.append(el('b', null, 'Who sees when you are online'), el('small', null, pv.on == 'all' ? 'Friends see where you are; everyone else only "Online" or "Playing".' : pv.on == 'fr' ? 'Only friends see that you are on, and where.' : 'You look offline to everyone, friends too.'));
  r.append(l, s); out.push(r);
  return out;
}
/* changing your name right here uses the shared flow (95a-name): it opens over the profile */
function stageStop() { if (PROF.ro) { PROF.ro.disconnect(); PROF.ro = null } PROF.stage = null; PROF.stageKey = null/* (never '': that is somebody without a look, and the last person would stay standing there) */ }

/* ---------- profiles from elsewhere: the lobby's people and the results ---------- */
/* a person's name as a button that opens their profile (only for people with a friend code: everyone online) */
function profNameBtn(p, label, cls) {
  const b = el('button', 'pnb' + (cls ? ' ' + cls : '')); b.append(...(Array.isArray(label) ? label : [label]));
  b.setAttribute('aria-label', 'Profile of ' + (cleanName(p.name) || 'this player'));
  b.onclick = e => { e.stopPropagation(); profOpen({fc: p.fc, name: p.name, ap: p.ap}) };
  return b;
}
