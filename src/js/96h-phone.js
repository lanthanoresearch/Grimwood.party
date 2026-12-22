/* ===== The phone in your hand (owner msg 94) =====
   In a night, game chat is a worn old mobile phone held in your hand at the side of the screen: a chunky handset of
   our own design (the "Corvid", graphite plastic, a small amber-lit screen, a cracked corner, rubber keys). The game
   never pauses: you see the woods past it and can walk while it is up.
   - It moves: sways with walking and more with running, bobs with breathing, shakes when you are hurt or the monster
     is near, lags behind the look, slides up when opened and down when put away.
   - Messages are bubbles on its little screen; what you type shows on it (a phone's own keyboard types into it).
   - Opening it: the chat key (Enter, 96b) types at once; Enter sends and keeps it up so you can walk and read; Enter
     again types; Esc puts it away. Touch: the chat button types (system keyboard), the soft keys close or send, a
     tap on the screen types again. Controller: View (Back/Share) takes it out with ready-made texts; the d-pad
     picks, A sends, B puts it away; the sticks still move and look.
   - A line that comes in while it is down: the phone lifts into view for a few seconds with a short quiet beep.
   - Lit, it is a very dim light: the AI monster's eyes count it (53-sense senseLight, G.phLit), and everyone sees a
     faint glow at your hands ('phl' messages, relayed by the server to the game).
   - Monsters have no phone (chatMon, 96b). In the lobby and on the results chat is the panel (96f).
   DOM and CSS only (one transform a frame while it is in view; nothing at all while it is put away). */
const PH = {st: 'down', slide: 1, sv: 0, peekT: 0, idleT: 0, sel: 0, t: 0, step: 0, yawP: null, pitP: null, lag: [0, 0], lagV: [0, 0], hurt: 0, fear: 0, life: null, key: '', raf: 0, last: 0, buzz: 0, lit: 0, sentLit: 0, litAt: 0, geo: null};
/* ready-made texts for a controller (no keyboard to type with) */
const PH_QUICK = ['Over here!', 'Help me!', 'I see it!', 'Run!', 'Where are you?', 'On my way.', 'Found something.', 'Stay together.', 'I\'m hurt.', 'Behind you!'];
/* the handset's drawing: everything in one viewBox; the lit screen (real text) sits over the window at LCD */
const PH_VB = [-56, -24, 344, 640], PH_LCD = [30, 58, 172, 192];   // viewBox x, y, w, h; the LCD: x, y, w, h
function phSvg() {
  const keys = [['1', '.,?'], ['2', 'abc'], ['3', 'def'], ['4', 'ghi'], ['5', 'jkl'], ['6', 'mno'], ['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz'], ['*', '+'], ['0', '⎵'], ['#', '⇧']];
  /* worn keys: the most pressed ones have lost most of their print */
  const wear = {'2': .35, '5': .25, '6': .5, '8': .4, '0': .55};
  let K = '';
  keys.forEach(([n, l], i) => {
    const c = i % 3, r = Math.floor(i / 3), x = 30 + c * 60, y = 364 + r * 34, o = 1 - (wear[n] || 0);
    K += `<rect x="${x}" y="${y}" width="52" height="27" rx="12" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/><path d="M${x + 8} ${y + 3.5}h36" stroke="#6d7172" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>`;
    K += `<text x="${x + 17}" y="${y + 18.5}" font-size="13" fill="#c9c6bc" fill-opacity="${.75 * o}" text-anchor="middle" font-family="ui-sans-serif,Arial,sans-serif" font-weight="700">${n}</text><text x="${x + 37}" y="${y + 18}" font-size="8" fill="#a9a69d" fill-opacity="${.6 * o}" text-anchor="middle" font-family="ui-sans-serif,Arial,sans-serif">${l}</text>`;
  });
  /* scuffs on the plastic: short pale scratches and a chipped corner */
  const scr = [[8, 120, 22, 116], [206, 300, 214, 318], [12, 330, 6, 352], [150, 18, 176, 14], [40, 486, 58, 490], [196, 452, 204, 470], [178, 330, 188, 334]];
  let Sc = scr.map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}" stroke="#cfd2cf" stroke-opacity=".16" stroke-width="1"/>`).join('');
  return `<svg class="phv" viewBox="${PH_VB.join(' ')}" aria-hidden="true"><defs>
<linearGradient id="pgB" x1="0" x2="1"><stop offset="0" stop-color="#121314"/><stop offset=".1" stop-color="#2e3132"/><stop offset=".5" stop-color="#222526"/><stop offset=".9" stop-color="#1a1c1d"/><stop offset="1" stop-color="#0b0c0c"/></linearGradient>
<linearGradient id="pgT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
<linearGradient id="pgK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b4f50"/><stop offset="1" stop-color="#2a2d2e"/></linearGradient>
<radialGradient id="pgN" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#55595a"/><stop offset="1" stop-color="#222526"/></radialGradient>
<linearGradient id="pgSk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3024"/><stop offset=".4" stop-color="#22150f"/><stop offset="1" stop-color="#0f0907"/></linearGradient>
<linearGradient id="pgF" x1="0" x2="1"><stop offset="0" stop-color="#0c0806" stop-opacity="0"/><stop offset=".35" stop-color="#140d09"/><stop offset=".7" stop-color="#3b2a21"/><stop offset=".9" stop-color="#6e5040"/><stop offset="1" stop-color="#83604c"/></linearGradient>
<linearGradient id="pgTh" x1="0" y1="280" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8e6a56"/><stop offset=".18" stop-color="#5b4033"/><stop offset=".5" stop-color="#271a13"/><stop offset="1" stop-color="#0e0907"/></linearGradient>
<clipPath id="pgC"><rect x="0" y="0" width="232" height="540" rx="38"/></clipPath>
<filter id="pgNz" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55 .9" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .78  0 0 0 0 .78  0 0 0 0 .74  .9 0 0 0 -.5"/><feComposite operator="in" in2="SourceGraphic"/></filter>
<filter id="pgBl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="pgGl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffc77a" stop-opacity=".55"/><stop offset="1" stop-color="#ffc77a" stop-opacity="0"/></radialGradient>
</defs>
<g class="phpalm"><path d="M214 410C262 418 286 470 290 540L292 640H150C168 590 196 520 214 410Z" fill="url(#pgSk)"/></g>
<path d="M150 -14h46a8 8 0 0 1 8 8v14h-62v-14a8 8 0 0 1 8-8z" fill="#1d1f20" stroke="#0a0b0b" stroke-width="2"/>
<rect x="0" y="0" width="232" height="540" rx="38" fill="url(#pgB)" stroke="#0a0b0b" stroke-width="3"/>
<rect x="0" y="0" width="232" height="540" rx="38" fill="url(#pgT)"/>
<rect x="0" y="0" width="232" height="540" rx="38" filter="url(#pgNz)" opacity=".2"/>
<path d="M4 96V38A34 34 0 0 1 38 4h52M228 440v62a34 34 0 0 1-34 34h-40" fill="none" stroke="#8d918d" stroke-opacity=".22" stroke-width="2.2" stroke-dasharray="14 3 22 5 9 4"/>
<rect x="7" y="7" width="218" height="526" rx="32" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="1.5"/>
<ellipse cx="116" cy="170" rx="170" ry="200" fill="url(#pgGl)" opacity=".28" clip-path="url(#pgC)"/>
<path d="M232 470l-10 34 -16 4 6 -22z" fill="#5a5e5e" fill-opacity=".5"/>
${Sc}
<rect x="88" y="26" width="56" height="7" rx="3.5" fill="#0b0c0c"/><g fill="#2a2d2e">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${96 + i * 8}" cy="29.5" r="1.3"/>`).join('')}</g>
<circle cx="190" cy="30" r="3" fill="#1a0d06" stroke="#000" stroke-width=".8"/><circle cx="190" cy="30" r="1.6" class="phled"/>
<rect x="${PH_LCD[0] - 10}" y="${PH_LCD[1] - 12}" width="${PH_LCD[2] + 20}" height="${PH_LCD[3] + 24}" rx="14" fill="#070807" stroke="#000" stroke-width="2"/>
<rect x="${PH_LCD[0] - 10}" y="${PH_LCD[1] - 12}" width="${PH_LCD[2] + 20}" height="${PH_LCD[3] + 24}" rx="14" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="1"/>
<text x="116" y="278" font-size="10" fill="#9da1a0" fill-opacity=".45" text-anchor="middle" font-family="ui-sans-serif,Arial,sans-serif" letter-spacing="3.5" font-weight="700">CORVID</text>
<path d="M26 292q4-6 14-6h28q6 0 6 6v4q0 6-8 7l-30 4q-10 1-10-8z" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/>
<path d="M206 292q-4-6-14-6h-28q-6 0-6 6v4q0 6 8 7l30 4q10 1 10-8z" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/>
<circle cx="116" cy="318" r="33" fill="url(#pgN)" stroke="#0c0d0d" stroke-width="2"/><circle cx="116" cy="318" r="14" fill="#2f3233" stroke="#0c0d0d" stroke-width="1.5"/>
<g fill="#9fa3a2" fill-opacity=".45"><path d="M116 290l-4 5h8z"/><path d="M116 346l-4-5h8z"/><path d="M88 318l5-4v8z"/><path d="M144 318l-5-4v8z"/></g>
<rect x="24" y="314" width="50" height="22" rx="11" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/><path d="M41 325c3-5 13-5 16 0" stroke="#6fa06a" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<rect x="158" y="314" width="50" height="22" rx="11" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/><path d="M175 323c3 5 13 5 16 0" stroke="#b25a4a" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/>
${K}
<g class="phfing">${[[232, 25, -4], [262, 26, -7], [293, 25, -10], [323, 22, -13]].map(([y, h, r], i) => `<g transform="rotate(${r} 6 ${y + h / 2})"><path d="M-44 ${y}H${4 - i * 2}a${h / 2} ${h / 2} 0 0 1 0 ${h}H-44z" fill="url(#pgF)"/><path d="M-14 ${y + 3.5}H${2 - i * 2}" stroke="#ffd2ac" stroke-opacity="${.16 - i * .03}" stroke-width="1.2" stroke-linecap="round"/></g>`).join('')}</g>
<g class="phthumb"><path d="M346 618C306 528 268 428 234 364C222 342 206 324 204 308C202 294 214 286 226 291C242 298 258 324 274 348C306 398 350 478 390 568L390 640L346 640Z" fill="#000" fill-opacity=".45" filter="url(#pgBl)"/><path d="M340 610C300 520 262 420 228 356C216 334 200 316 198 300C196 286 208 278 220 283C236 290 252 316 268 340C300 390 344 470 384 560L384 640L340 640Z" fill="url(#pgTh)"/>
<path d="M222 284C238 292 254 318 270 342C300 388 330 440 352 492" stroke="#ffcf9a" stroke-opacity=".2" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<ellipse cx="212" cy="298" rx="9" ry="12" transform="rotate(-32 212 298)" fill="#b88a72" fill-opacity=".5" stroke="#4a2c1f" stroke-opacity=".6" stroke-width="1"/><path d="M206 290c3-4 8-5 12-3" stroke="#ffe0c4" stroke-opacity=".4" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<path d="M222 344q12-2 20-12" stroke="#0b0705" stroke-opacity=".45" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>
</svg>`;
}
/* the crack in the glass, over the lit screen, from a knock at its top right corner */
const PH_CRACK = `<svg class="phx" viewBox="0 0 172 192" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M172 6L150 20L139 17L121 34L108 31M150 20L146 41L131 52L127 70M139 17L133 4M146 41L163 52L172 50M121 34L118 46" stroke="#1d0f05" stroke-opacity=".45" stroke-width="2.2"/>
<path d="M172 6L150 20L139 17L121 34L108 31M150 20L146 41L131 52L127 70M139 17L133 4M146 41L163 52L172 50M121 34L118 46" stroke="#fff6e0" stroke-opacity=".7" stroke-width=".8"/>
<path d="M161 0l-3 11 6 4z" fill="#fff4d8" fill-opacity=".18" stroke="none"/></g></svg>`;
{
  const R = el('div', 'ph'); R.id = 'ph'; R.hidden = true;
  R.innerHTML = '<div class="phm" id="phM"><div class="phb" id="phB">' + phSvg() +
    '<div class="phs" id="phS"><div class="phst"><i class="phsig" id="phSig"><b></b><b></b><b></b><b></b></i><span class="phop">GRIMNET</span><span id="phClk">21:00</span><i class="phbat"><b></b><b></b></i></div>' +
    '<div class="phh" id="phH">Messages</div><div class="phl" id="phL" role="log" aria-live="polite" aria-label="Game chat"></div><ol class="phq" id="phQ" hidden></ol>' +
    '<form class="phc" id="phC" autocomplete="off"><input id="phI" type="text" maxlength="' + CHAT_MAX + '" enterkeyhint="send" spellcheck="true" aria-label="Write a message to everyone in this game"><span class="phn" id="phN"></span></form>' +
    '<div class="phsk"><button type="button" id="phK1">Back</button><button type="button" id="phK2">Write</button></div>' + PH_CRACK + '<i class="phgl"></i></div>' +
    '</div></div>';
  document.body.append(R);
  /* a focused input inside would scroll its box to show itself: the phone places itself, never scrolled */
  R.addEventListener('scroll', () => { R.scrollTop = 0; R.scrollLeft = 0 });
}
const phNight = () => chatNight() && G.phase == 'play' && !G.winner;
/* can the phone be out right now: a night, playing, someone to chat with, no menu over the game */
function phCan() {
  return phNight() && !chatWhy() && typeof playing == 'function' && playing() && !paused && $('pause').hidden && $('set').hidden && $('how').hidden && !DLG.on && $('chP').hidden;
}
/* take it out: 'type' (typing at once), 'up' (held, reading), 'peek' (lifted for a moment by a new line) */
function phOpen(st) {
  const why = chatWhy(); if (why) { toast(why, 4); return }
  if (!phCan()) return;
  audioInit && audioInit();
  const was = PH.st;
  PH.st = st; PH.idleT = 0; CHAT.unread = 0;
  if (was == 'down' || was == 'peek') { phBeep('open'); if (typeof IN != 'undefined' && st == 'type') IN.d = {} }
  phWake(); phDraw();   // shown and drawn first: a hidden input cannot take the focus (nor bring up a phone's keyboard)
  if (st == 'type') { const i = $('phI'); if (document.activeElement != i) i.value = PH.draft || ''; i.focus({preventScroll: true}); IN.d = {}; phDraw() }
  else $('phI').blur();
  chatButtons();
}
function phClose() {
  if (PH.st == 'down') return;
  const typed = $('phI').value; PH.draft = typed;
  PH.st = 'down'; $('phI').blur(); phBeep('close'); phWake(); chatButtons();
}
/* a line came in (or went out): true when the phone shows it (in a night), so the fading lines stay away */
function phLine(l) {
  if (!phNight() || chatMon()) return false;
  if (!l.me) {
    phBeep('in');
    const B = $('phB'); B.classList.remove('new'); void B.offsetWidth; B.classList.add('new');   // the little light blinks
    if (PH.st == 'down' && vcs('feed') && phCan()) { PH.st = 'peek'; PH.peekT = 5.5; PH.buzz = 1; phWake(); CHAT.unread = 0; if (DEV == 'pad' && typeof rumble == 'function') rumble(.25, 120); else if (DEV == 'touch' && S.shake && navigator.vibrate) try { navigator.vibrate(35) } catch (e) {} }
    else if (PH.st == 'peek') { PH.peekT = Math.max(PH.peekT, 4); PH.buzz = 1 }
    else if (PH.st != 'down') PH.buzz = .5;
  }
  if (PH.st != 'down') CHAT.unread = 0;
  phDraw();
  return true;
}
/* ---------- the screen ---------- */
const phClock = () => {
  /* 21:00 at nightfall, 05:30 at dawn */
  const k = G.len ? clamp(G.t / G.len) : 0, m = Math.round(21 * 60 + k * 510) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
function phDraw() {
  const L = $('phL'); if (!L || $('ph').hidden && PH.st == 'down') return;
  const dead = chatDead(), lines = CHAT.L.slice(-24);
  $('phH').textContent = dead ? 'The dead only' : 'Messages';
  $('phH').classList.toggle('dead', dead);
  const k = lines.map(l => (l.n || l.at) + l.st).join() + '|' + lines.length;
  if (k != PH.key) {
    PH.key = k; L.textContent = '';
    if (!lines.length) L.append(el('p', 'phe', 'No messages yet.'));
    let last = '';
    for (const l of lines) {
      const b = el('div', 'phm1' + (l.me ? ' me' : '') + (l.k == 'dead' ? ' dead' : '') + (l.st == 'err' ? ' bad' : l.st == 'send' ? ' wait' : ''));
      if (!l.me && l.id != last) b.append(el('b', null, l.name + (l.k == 'dead' ? ' (dead)' : '')));
      last = l.id;
      b.append(el('span', null, chatText(l)));
      if (l.st == 'err') b.append(el('small', null, l.err || 'Not sent.'));
      L.append(b);
    }
    L.scrollTop = L.scrollHeight;
  }
  /* the controller's ready-made texts, or the line being typed */
  const pad = DEV == 'pad' && PH.st == 'up';
  const Q = $('phQ'); Q.hidden = !pad;
  if (pad) {
    if (Q.childElementCount != PH_QUICK.length) { Q.textContent = ''; PH_QUICK.forEach(t => Q.append(el('li', null, t))) }
    [...Q.children].forEach((li, i) => li.classList.toggle('on', i == PH.sel));
    const on = Q.children[PH.sel]; if (on) on.scrollIntoView({block: 'nearest'});
  }
  $('phC').hidden = pad;
  const typing = PH.st == 'type', v = $('phI').value;
  $('phC').classList.toggle('on', typing);
  $('phI').placeholder = typing ? (dead ? 'To the dead...' : 'Write a message') : DEV == 'touch' ? 'Tap to write' : 'Press ' + keyName(chatKey()) + ' to write';
  $('phN').textContent = typing ? Array.from(v).length + '/' + CHAT_MAX : '';
  $('phK1').textContent = PH.st == 'type' ? 'Back' : 'Close';
  $('phK2').textContent = pad ? 'Send' : typing ? 'Send' : 'Write';
  $('phB').classList.toggle('pad', pad);
}
/* the status bar: the clock of the night, fewer bars deep in the woods */
function phStatus() {
  const c = phClock(); if ($('phClk').textContent != c) $('phClk').textContent = c;
  const me = G.me, d = me ? Math.hypot(me.pos[0], me.pos[2]) : 0, n = clamp(4 - Math.floor(d / 140), 1, 4);
  const S = $('phSig'); if (S.dataset.n != n) { S.dataset.n = n; [...S.children].forEach((b, i) => b.classList.toggle('off', i >= n)) }
}
/* ---------- sending ---------- */
function phSend(text) {
  const why = chatSend(text);
  if (why) { phErr(why); return false }
  phBeep('send'); PH.draft = ''; return true;
}
function phErr(why) {
  const L = $('phL'); const p = el('p', 'pherr', why); L.append(p); L.scrollTop = L.scrollHeight; PH.key = '';
  $('phB').classList.remove('no'); void $('phB').offsetWidth; $('phB').classList.add('no'); phBeep('err');
}
$('phC').onsubmit = e => {
  e.preventDefault();
  const i = $('phI');
  if (!i.value.trim()) { phOpen('up'); return }
  if (phSend(i.value)) { i.value = ''; phOpen(DEV == 'touch' ? 'type' : 'up') }   // on a phone the keyboard stays for the next line
};
$('phI').addEventListener('keydown', e => {
  if (e.code == 'Escape') { e.preventDefault(); e.stopPropagation(); phClose(); return }
  if (!e.repeat && !/Enter|Backspace|Delete|Arrow/.test(e.code) && e.key.length == 1) phBeep('key');
  e.stopPropagation();
});
$('phI').addEventListener('input', () => { PH.idleT = 0; PH.draft = $('phI').value; phDraw() });
/* the system keyboard went away (or a click elsewhere): still held, no longer typing */
$('phI').addEventListener('blur', () => setTimeout(() => { if (PH.st == 'type' && document.activeElement != $('phI')) { PH.st = 'up'; phDraw() } }, 120));
$('phI').addEventListener('focus', () => { if (PH.st != 'type' && phCan()) { PH.st = 'type'; IN.d = {}; phDraw() } });
$('phK1').onclick = () => phClose();
$('phK2').onclick = () => { if (DEV == 'pad' && PH.st == 'up') phSend(PH_QUICK[PH.sel]); else if (PH.st == 'type' && $('phI').value.trim()) $('phC').requestSubmit(); else phOpen('type') };
$('phL').onclick = () => { if (PH.st != 'type') phOpen('type') };
/* keys while it is held (not typing): Enter types, Esc puts it away (before the pause screen takes Esc) */
addEventListener('keydown', e => {
  if (PH.st == 'down' || PH.st == 'type' || e.repeat) return;
  const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  if (e.code == 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); phClose() }
}, true);
/* the controller: View takes it out or puts it away; while it is up, the d-pad, A and B are the phone's */
let phPadB = [];
function phPad(B, was) {
  const P = i => B[i] && !was[i];
  if (P(8)) { if (PH.st == 'down' || PH.st == 'peek') phOpen('up'); else phClose(); return PH.st != 'down' }
  if (PH.st == 'down' || PH.st == 'peek') return false;
  if (PH.st == 'up') {
    if (P(12)) { PH.sel = (PH.sel + PH_QUICK.length - 1) % PH_QUICK.length; PH.idleT = 0; phBeep('key'); phDraw() }
    if (P(13)) { PH.sel = (PH.sel + 1) % PH_QUICK.length; PH.idleT = 0; phBeep('key'); phDraw() }
    if (P(0)) { phSend(PH_QUICK[PH.sel]); PH.idleT = 0 }
    if (P(1)) phClose();
  }
  return true;
}

/* ---------- beeps: short and quiet, like an old handset's ---------- */
function phBeep(k) {
  const c = AU.ctx; if (!c || c.state != 'running' || !AU.m) return;
  const now = c.currentTime, out = c.createGain(); out.gain.value = k == 'key' ? .035 : .07; out.connect(AU.m);
  const tone = (f, t0, d, type = 'square') => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, now + t0); g.gain.linearRampToValueAtTime(1, now + t0 + .004); g.gain.setValueAtTime(1, now + t0 + d - .01); g.gain.linearRampToValueAtTime(0, now + t0 + d);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;   // a tiny speaker
    o.connect(g); g.connect(lp); lp.connect(out); o.start(now + t0); o.stop(now + t0 + d + .02);
  };
  if (k == 'key') tone(1400 + Math.random() * 120, 0, .03);
  else if (k == 'in') { tone(1318, 0, .07); tone(1760, .1, .09) }
  else if (k == 'send') { tone(1046, 0, .05); tone(1568, .07, .07) }
  else if (k == 'open') tone(1174, 0, .045);
  else if (k == 'close') tone(784, 0, .05);
  else if (k == 'err') { tone(392, 0, .09); tone(330, .11, .12) }
  setTimeout(() => out.disconnect(), 600);
}

/* ---------- where it sits and how it moves ---------- */
/* the size and resting place, from the visible part of the page (the system keyboard takes some of it) */
function phGeo() {
  const vv = window.visualViewport, W = innerWidth, V = vv ? vv.height : innerHeight, top0 = vv ? vv.offsetTop : 0;
  const typingTouch = PH.st == 'type' && DEV == 'touch' && V < innerHeight * .8;
  /* the lit screen: about a third of the height (never too small to read), the handset no wider than 60% */
  let lcdH = typingTouch ? V * .82 : clamp(V * .26, 150, 300);
  let s = Math.min(lcdH / PH_LCD[3], W * .58 / 232);
  lcdH = PH_LCD[3] * s;
  const H = PH_VB[3] * s, Wd = PH_VB[2] * s;
  /* the screen's bottom edge rests above the bottom, with the soft keys showing */
  const lcdBot = typingTouch ? top0 + V - 6 : top0 + V - Math.max(64, V * .2);
  const y = lcdBot - (PH_LCD[1] + PH_LCD[3] - PH_VB[1]) * s;
  const portrait = W < V;
  /* on a touch screen held sideways it keeps clear of the column of buttons at the right edge (attack, light, drop) */
  const x = portrait ? W - Wd * .86 : DEV == 'touch' ? W - Wd * .86 - Math.max(96, W * .12) : W - Wd - W * .045;
  return {s, H, Wd, x, y, V: top0 + V, lcdH};
}
function phWake() {
  const R = $('ph');
  if (PH.st != 'down') R.hidden = false;
  if (!PH.raf) { PH.last = performance.now(); PH.raf = requestAnimationFrame(phFrame) }
}
/* a little noise that is smooth in time (sums of sines) */
const phN = (t, a) => Math.sin(t * 1.7 + a) * .5 + Math.sin(t * 2.9 + a * 2.1) * .3 + Math.sin(t * 5.3 + a * .7) * .2;
function phFrame(now) {
  PH.raf = 0;
  const dt = Math.min(.05, (now - PH.last) / 1000); PH.last = now; PH.t += dt;
  const R = $('ph'), M = $('phM');
  /* put it away when a menu comes up or the night ends */
  if (PH.st != 'down' && !phCan()) { PH.st = 'down'; $('phI').blur() }
  if (PH.st == 'peek') { PH.peekT -= dt; if (PH.peekT <= 0) PH.st = 'down' }
  if (PH.st == 'up' && DEV != 'pad') { PH.idleT += dt; if (PH.idleT > 30) PH.st = 'down' }
  /* the slide: 0 up, 1 out of sight; a spring, so it lifts with a little overshoot and drops with weight */
  const want = PH.st == 'down' ? 1 : PH.st == 'peek' ? .34 : 0;
  PH.sv += ((want - PH.slide) * 140 - PH.sv * 19) * dt; PH.slide += PH.sv * dt;
  if (PH.st == 'down' && PH.slide > .99 && Math.abs(PH.sv) < .05) { PH.slide = 1; PH.sv = 0; R.hidden = true; phLit(0); phTouchClear(false); return }
  R.hidden = false;
  const g = PH.geo = phGeo(), me = G.me;
  /* walking and running: the hand swings with each step */
  let sp = 0, run = 0;
  if (me && alive(me)) { sp = Math.hypot(me.vel[0], me.vel[2]); run = clamp((sp - 3.2) / 2.5) }
  const mv = clamp(sp / 3.2);
  PH.step += dt * (sp > .3 ? 4.4 + sp * .9 : 0);
  /* hurt: a jolt when life drops; fear: a tremble that grows as the monster comes near */
  if (me) { if (PH.life != null && me.life < PH.life - .5) PH.hurt = Math.min(1.4, PH.hurt + .5 + (PH.life - me.life) * .04); PH.life = me.life }
  PH.hurt = Math.max(0, PH.hurt - dt * 1.6);
  let fear = 0;
  if (me && alive(me) && G.ents) for (const m of G.ents) if (m.mon && alive(m)) { const d = dist(m.pos, me.pos); fear = Math.max(fear, clamp(1 - (d - 4) / 26)) }
  PH.fear += (fear * fear - PH.fear) * Math.min(1, dt * 2);
  /* the look: the phone lags behind where you turn, then settles */
  const yaw = IN.yaw, pit = IN.pitch;
  let dy = PH.yawP == null ? 0 : wrapA(yaw - PH.yawP), dp = PH.pitP == null ? 0 : pit - PH.pitP; PH.yawP = yaw; PH.pitP = pit;
  const kx = clamp(-dy / Math.max(dt, .008) * 9, -60, 60), ky = clamp(dp / Math.max(dt, .008) * 9, -40, 40);
  for (const [i, k] of [[0, kx], [1, ky]]) { PH.lagV[i] += ((k - PH.lag[i]) * 60 - PH.lagV[i] * 12) * dt; PH.lag[i] += PH.lagV[i] * dt }
  const s = g.s, t = PH.t, st = PH.step;
  const amp = (.5 + .5 * mv + run * .9) * s;
  let x = Math.sin(st) * 7 * amp * mv + PH.lag[0] * s * .6;
  let y = Math.abs(Math.cos(st)) * 9 * amp * mv - 4 * amp * mv + Math.sin(t * 1.55) * 2.2 * s + PH.lag[1] * s * .5;
  let rz = -4.5 + Math.sin(st) * 1.6 * mv * (1 + run) + Math.sin(t * 1.55 + 1) * .35 + PH.lag[0] * .045;
  let ry = PH.lag[0] * .16, rx = 4 - PH.lag[1] * .12;
  /* the tremble (fear) and the jolt (hurt) */
  const tr = PH.fear * 2.6 + PH.hurt * 7;
  if (tr > .01) { x += phN(t * 9, 1) * tr * s; y += phN(t * 10, 4) * tr * s; rz += phN(t * 8, 7) * tr * .45 }
  /* a new line: the handset buzzes */
  if (PH.buzz > 0) { PH.buzz = Math.max(0, PH.buzz - dt * 2.2); x += Math.sin(t * 95) * 2.2 * PH.buzz * s; rz += Math.sin(t * 80) * .8 * PH.buzz }
  /* off the bottom while it slides; a little turn as it comes up */
  y += PH.slide * (g.V - g.y + 30);
  rz += PH.slide * 9; rx += PH.slide * 10;
  M.style.cssText = `width:${g.Wd.toFixed(1)}px;height:${g.H.toFixed(1)}px;--fs:${Math.max(11, 12.2 * s).toFixed(1)}px;transform:translate3d(${(g.x + x).toFixed(1)}px,${(g.y + y).toFixed(1)}px,0) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
  if (Math.floor(PH.t * 4) != Math.floor((PH.t - dt) * 4)) { phStatus(); phTouchClear(DEV == 'touch' && PH.slide < .9) }
  phLit(PH.slide < .6 ? 1 : 0);
  PH.raf = requestAnimationFrame(phFrame);
}
/* on a touch screen the buttons the phone lies over are put aside while it is out (the stick and the rest stay) */
function phTouchClear(on) {
  const T = $('touch'); if (!T) return;
  const r = on ? $('phB').getBoundingClientRect() : null;
  for (const b of T.querySelectorAll('.tb')) {
    let hit = false;
    /* the handset itself: from 16% to 84% of its box across (the box also holds the hand) */
    if (r) { const q = b.getBoundingClientRect(), L = r.left + r.width * .14, Rt = r.left + r.width * .86; hit = q.right > L && q.left < Rt && q.bottom > r.top + 10 && q.top < r.bottom }
    if (b.classList.contains('phoff') != hit) b.classList.toggle('phoff', hit);
  }
}
/* ---------- a lit phone is a very dim light in the woods ---------- */
/* for the AI monster (53-sense senseLight reads G.phLit) and a glow everyone sees at the hands */
G.phLit = G.phLit || {};
function phLit(on) {
  if (!G.me || !phNight()) on = 0;
  if (G.me) { if (on) G.phLit[G.me.id] = performance.now(); else delete G.phLit[G.me.id] }
  /* tell the others when it changes, and every few seconds while it stays lit */
  const now = performance.now();
  if (Net.kind == 'online' && chatGame() && G.me && (on != PH.sentLit || on && now - PH.litAt > 3000)) { PH.sentLit = on; PH.litAt = now; Net.send('phl', {e: G.me.id, on}) }
}
Net.on.phl = m => {
  if (!G.ents || !phNight()) return;
  const e = G.ents.find(e => e.id == m.e && e.own == m.from); if (!e || e.mon) return;
  if (m.on) G.phLit[e.id] = performance.now(); else delete G.phLit[e.id];
};
/* who has a lit phone now (a lit one not heard of for 5 s is put away) */
const phLitOn = e => { const t = G.phLit && G.phLit[e.id]; return !!t && performance.now() - t < 5000 && alive(e) && !e.mon };
/* the faint glow at their hands, each frame (FX.lights is read by the renderer) */
const PHG = new Map();
setInterval(() => {
  if (typeof G == 'undefined' || !G.ents || !phNight() || typeof FX == 'undefined') { PHG.clear(); return }
  for (const e of G.ents) {
    if (!phLitOn(e)) { PHG.delete(e.id); continue }
    const y = e.yaw || 0, p = [e.pos[0] + Math.sin(y) * .32, e.pos[1] + (e.state == 'crawl' || e.state == 'down' ? .35 : 1.18), e.pos[2] + Math.cos(y) * .32];
    let L = PHG.get(e.id);
    if (!L || !FX.lights.includes(L)) { L = {p, c: [1.5, 1.05, .5], r: 4.5, t: .2}; FX.lights.push(L); PHG.set(e.id, L) }
    L.p = p; L.t = .2;
  }
}, 100);
