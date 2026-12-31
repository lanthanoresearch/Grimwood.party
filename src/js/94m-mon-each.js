/* ===== Each monster's own difficulty, on its card (owner message 373; docs/work/mon-each.md) =====
   One row of choices with the names the game's own strength has, and More: everything of this one monster that can be set.
   What is chosen is x in its entry of the plan (39bb-mon-each has the numbers, 39ba the plan). Same: as the game has it. */
const MX_N = ['Weak', 'Normal', 'Tough', 'Ridiculous'], MX_KN = {h: ['easy', 'normal', 'hard', 'brutal'], t: ['weak', 'normal', 'tough', 'ridiculous'], d: ['light', 'normal', 'hard', 'brutal'], r: ['slow', 'normal', 'fast', 'very fast'], s: ['dull', 'normal', 'sharp', 'very sharp']};
const mxUp = s => s.replace(/^./, c => c.toUpperCase()), mxC = () => LB.host ? SET : LB.cfg || {};
/* does the AI play it: 1 yes, 0 no, .5 perhaps */
const mxAI = s => s.w == 'a' ? 1 : mcWho(s) ? 0 : .5;
/* a step as it is for a plan's monster, the game's own with it */
const mxNow = (s, k) => { const o = mxC().opt || {}; return mxV({mx: s.x}, k) ?? (k == 't' ? o.tough ?? 1 : k == 'h' ? o.hard ?? 1 : k == 'p' ? +(o.mnv !== false) : k == 'b' ? +!!mxC().monBack : 1) };
/* the rows of More: letter, name, its choices. Only what does something here */
function mxRows(s) {
  const P = powersIn([s.k]), R = [['t', 'Life'], ['d', 'How hard it hits'], ['r', 'Speed'], ['s', 'Eyes and ears'], ...(mxAI(s) ? [['h', 'How clever']] : [])].map(([k, n]) => [k, n, MX_KN[k].map(mxUp)]);
  R.push(['p', P.length == 1 ? P[0].n : 'Its power', ['Off', 'On']]); if (mxC().mode == 'night') R.push(['b', 'Comes back when killed', ['No', 'Yes']]); return R;
}
/* what it comes to, in numbers where there are any (a random kind: the Beast's, and it says so) */
function mxSay(s, k) {
  const v = mxNow(s, k), T = MTYPES[mcKind(s.k)] || MTYPES[0], pc = (x, a, b) => x == 1 ? 'As usual' : round(abs(x - 1) * 100) + '% ' + (x > 1 ? a : b);
  const by = mcKind(s.k) < 0 ? ' as ' + lowA(MTYPES[0].n) : '';
  if (k == 't') return 'About ' + round((MON_TOUGH[v] || MON_TOUGH[1]) * T.life) + by;
  if (k == 'r') return 'Runs ' + fmtSpeed(MONSTER_STATS.run * T.run * MX_RUN[v]) + by;
  if (k == 'd') return pc(MX_BLOW[v], 'more harm', 'less harm'); if (k == 's') return pc(MX_SEN[v], 'further', 'less far');
  return k == 'h' ? (mxAI(s) == 1 ? 'The AI plays it' : 'If the AI plays it') + ': ' + MX_KN.h[v] : k == 'b' ? v ? 'A minute later' : 'Killed, it stays dead' : v ? 'It can use it' : 'Not tonight';
}
/* what of it was set apart from its difficulty, in a few words */
function mxOwn(s) {
  const x = s.x || {}, W = {t: v => 'life ' + MX_KN.t[v], d: v => MX_KN.d[v] + ' blows', r: v => v == 1 ? 'normal speed' : MX_KN.r[v], s: v => MX_KN.s[v] + ' senses', h: v => MX_KN.h[v] + ' AI', p: v => v ? 'has its power' : 'no power', b: v => v ? 'comes back' : 'stays dead'};
  return mxRows(s).filter(([k]) => x[k] != null).map(([k]) => W[k](x[k]));
}
const mxLevel = s => s.x && s.x.l != null ? MX_N[s.x.l] : '';
/* all of it on one line, for whoever only reads: 'Same as the game', 'Weak, fast' */
const mxLine = s => { const L = [mxLevel(s) || 'Same as the game', ...mxOwn(s)]; return L.join(', ') };
const mxAny = c => mcPlan(c).some(s => s.x);
/* a saved setup's difficulty in a word: the game's (t), or that its monsters have their own */
const mxWord = (c, t) => { const L = mcPlan(c); return !L.some(s => s.x) ? t : L.length > 1 ? 'Mixed' : mxOwn(L[0]).length ? 'Changed' : mxLevel(L[0]) };
function mxPut(i, k, v) {
  if (!mcCan()) return; const L = mcNow(), s = L[i]; if (!s) return; const x = {...s.x}; if (k == null) for (const q in x) delete x[q]; else if (v == null) delete x[k]; else x[k] = v;
  const c = mxClean(x), o = {...s}; delete o.x; L[i] = c ? {...o, x: c} : o; mcSet(L);
}
/* a row of choices: Same, then the steps */
function mxSeg(names, say, fn) {
  const g = el('div', 'tl num mxs'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', say);
  ['Same', ...names].forEach((n, i) => { const b = el('button', null, n); b.type = 'button'; b.dataset.v = i - 1; if (!i) b.setAttribute('aria-label', 'Same as the game'); b.onclick = () => fn(i ? i - 1 : null); g.append(b) }); return g;
}
const mxMark = (g, v, can) => { for (const b of g.children) { b.setAttribute('aria-pressed', b.dataset.v == (v ?? -1)); b.disabled = !can } };
/* the part of a card (94l mcCards) */
function mxCard(i) {
  const c = el('div', 'mxc'), h = el('span', 'mxh', 'Difficulty'), n = el('small', 'mxn'), g = mxSeg(MX_N, '', v => mxPut(i, 'l', v)), b = el('button', 'sm mxm', 'More');
  b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.onclick = () => mxAsk(i); c.append(h, n, b, g); return c;
}
function mxCardUI(c, s, nm, can) {
  const [, n, b, g] = c.children, own = mxOwn(s), t = can ? own.length ? 'Changed: ' + own.join(', ') : mxLevel(s) ? '' : 'Same as the game' : s.k == '?' ? 'Secret' : mxLine(s);
  c.classList.toggle('ro', !can); g.hidden = b.hidden = b.disabled = !can; g.setAttribute('aria-label', nm + ', difficulty'); mxMark(g, s.x && s.x.l, can);
  b.setAttribute('aria-label', 'More about ' + lowA(nm)); if (n.textContent != t) n.textContent = t; n.classList.toggle('own', !!own.length);
}
/* everything about one monster */
function mxAsk(i) {
  if (!mcCan() || !mcNow()[i]) return; const s = mcNow()[i], B = el('div', 'mxl');
  for (const [k, n, C] of mxRows(s)) { const r = el('div', 'mxr'), t = el('span', 'mcpt'); r.dataset.k = k; t.append(el('b', null, n), el('small')); r.append(t, mxSeg(C, n, v => mxPut(i, k, v))); B.append(r) }
  B.dataset.i = i; mxAskUI(B);
  dlgOpen({title: mcNth(i, mcNow().length) + (mcKind(s.k) >= 0 ? ': ' + mcKindN(s.k) : ''), text: ' ', body: B, buttons: [['Put all back', 'txt', () => { mxPut(i); return false }], ['Done', 'big']], cls: 'ask mxd', focus: DEV == 'touch' ? undefined : B.querySelector('button[aria-pressed=true]')});
  mxAskUI(B);
}
function mxAskUI(B) {
  const s = mcNow()[+B.dataset.i]; if (!s || !mcCan()) { if (DLG.on && B.isConnected) dlgClose(); return }
  for (const r of B.children) { const k = r.dataset.k, t = r.querySelector('small'), x = mxSay(s, k); mxMark(r.querySelector('.mxs'), (s.x || {})[k], true); if (t.textContent != x) t.textContent = x }
  if (B.isConnected) { const t = 'Same: ' + (mxLevel(s) ? 'as its difficulty says (' + mxLevel(s).toLowerCase() + ').' : 'as the game has it.'); if ($('dlgP').textContent != t) $('dlgP').textContent = t }
}
