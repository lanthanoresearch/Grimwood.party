/* ===== The parts of the setup screen (owner message 217: "different sections need to be obviously different sections") =====
   Mode, Map, People, Monsters, Who can join: each is a card of its own with a heading that also says what is chosen in it.
   On a phone the card folds: folded, the whole setup is a few lines that can be read at a glance; open, the choices. More
   than one can be open, and it stays the way the player left it. On bigger screens everything shows and nothing folds. */
const PART_ORDER = ['modesec', 'mapsec', 'psec', 'monsec', 'gsec'];
const LOB_FOLD = matchMedia('(max-height:500px) and (min-aspect-ratio:4/5),(max-width:699.98px)');
const partOpen = {modesec: 1, ...store.get('parts', {})};
function partHeads() {
  const IC = {modesec: ACH_IC.flag, mapsec: ACH_IC.map, psec: ACH_IC.people, monsec: artMon(), gsec: ACH_IC.door};
  for (const id of PART_ORDER) {
    const h = $(id).querySelector(':scope>h3'), b = el('button', 'osh'), t = el('span', 'ost', h.textContent), w = el('span', 'osw');
    b.type = 'button'; b.innerHTML = artSvg(IC[id], 24, 24, 'tm'); w.append(t, el('small', 'osv')); b.append(w);
    b.insertAdjacentHTML('beforeend', '<svg class="osc" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
    b.onclick = () => { partOpen[id] = partOpen[id] ? 0 : 1; store.set('parts', partOpen); partFold(); if (partOpen[id]) $(id).scrollIntoView({block: 'nearest'}) };
    h.textContent = ''; h.append(b);
  }
  LOB_FOLD.addEventListener?.('change', partFold); partFold();
}
function partFold() {
  for (const id of PART_ORDER) {
    const f = LOB_FOLD.matches, open = !f || !!partOpen[id], b = $(id).querySelector('.osh'); if (!b) return;
    $(id).classList.toggle('shut', !open); b.disabled = !f; b.setAttribute('aria-expanded', open);
  }
}
/* what is chosen in each part, in a few words; the monster's first, as it is what people look for */
const WHO_SAY = {rand: 'random', me: 'you play it', pick: 'you pick who', ai: 'AI plays it'}, WHO_ALONE = {ai: 'AI plays it', me: 'you play it', rand: 'you or the AI'};
function partSay(id, c, o, max, who, al) {
  const nm = setMon(c), up = s => s.replace(/^./, x => x.toUpperCase());
  if (id == 'modesec') return [MODES[c.mode] ? MODES[c.mode].n : MODES.classic.n, ownTxt(c)];
  if (id == 'mapsec') { const v = amtAll(amtUp({...o})); return [(MAP_TYPES[o.map ?? 1] || MAP_TYPES[1])[0], v == 'x' ? mixSay(o, 2).replace(/^./, x => x.toLowerCase()) : v == 2 ? 'normal amount of things' : AMT_N[v].toLowerCase() + ' things'] }
  if (id == 'psec') return [max + ' players', al || c.fill ? 'bots fill empty places' : 'no bots'];
  if (id == 'monsec') return nm ? [up(monTxt(nm)), (al ? WHO_ALONE : WHO_SAY)[who], setWake(c) ? 'wakes ' + wakeTxt(setWake(c)) : 'awake at once'] : ['No monster'];
  return [c.open ? 'Anyone' : 'Only with the code', c.late === false || !modeOf(c).late ? 'before the night' : 'also mid-game'];
}
function partsUI(c, o, max, who, al) {
  for (const id of PART_ORDER) { const e = $(id).querySelector('.osv'), t = partSay(id, c, o, max, who, al).filter(Boolean).join(' \u00b7 '); if (e && e.textContent != t) e.textContent = t }
  $('bMonAdv').hidden = !setMon(c);
  $('monStr').textContent = [tileName($('sTough').querySelector(`[data-v="${o.tough ?? 1}"]`)), powersIn().filter(p => powerOn(p, o)).map(p => p.n.toLowerCase()).join(', ') || 'no power'].join(', ');
}
$('bMonAdv').onclick = () => openAdv('advMon');

/* ---------- the lobby: the rules as they are, for everybody (nobody can change them any more) ----------
   The picture over them says the mode, the land and how many (94g toniteUI). Under it what every night has besides, in small
   pictures, and then only what is not the usual: the weather, what you start with, what is switched off. */
function rulesUI(c, o, max, who) {
  const nm = setMon(c), L = setupArt.L || (setupArt.L = setupArtList()), am = amtAll(amtUp({...o})), nameOf = (id, v) => tileName($(id).querySelector(`[data-v="${v}"]`));
  const R = [nm && [nm > 1 ? 'Who plays them' : 'Who plays it', L.sWho[who], {rand: 'Random', me: 'The host', pick: 'Host picks', ai: 'AI'}[who] || 'Random'], nm && ['It wakes', artSvg(ACH_IC.moon), setWake(c) ? wakeTxt(setWake(c)) : 'At once'], nm && ['Strength', L.sTough[o.tough ?? 1], nameOf('sTough', o.tough ?? 1)],
    ['Buildings, gear', L.sAll[am], nameOf('sAll', am)], ['Bots', L.sComp[o.comp ?? 1], c.fill ? nameOf('sComp', o.comp ?? 1) : 'None'], ['The night', L.sDark[o.dark ?? 1], nameOf('sDark', o.dark ?? 1)],
    o.wx | 0 && ['Weather', L.sWx[o.wx | 0], nameOf('sWx', o.wx | 0)], o.kit | 0 && ['You start with', L.sKit[o.kit | 0], nameOf('sKit', o.kit | 0)]].filter(Boolean);
  const it = o.items || {}, off = ITEM_GROUPS.flatMap(g => g[1]).filter(([k]) => it[k] === false).map(x => x[1].toLowerCase()), pw = nm ? powersIn().filter(p => !powerOn(p, o)).map(p => p.n.toLowerCase()) : [];
  const X = [am == 'x' && 'Buildings and gear: ' + mixSay(o).replace(/^./, x => x.toLowerCase()) + '.', off.length && 'Not out there: ' + off.join(', ') + '.', pw.length && 'The monster has no ' + pw.join(', ') + '.', o.ff === false && 'No friendly fire.', nm && o.specM === false && 'The dead cannot watch the monster.'].filter(Boolean).join(' ');
  const T = $('rulT'), k = JSON.stringify([R.map(r => [r[0], r[2]]), am, who]); if ($('rulX').textContent != X) $('rulX').textContent = X;
  if (T.dataset.k == k) return; T.dataset.k = k; T.textContent = '';
  for (const [n, art, v] of R) { const d = el('div', 'ru'); d.innerHTML = art || ''; const w = el('span', 'ruw', v); w.prepend(el('small', null, n)); d.append(w); T.append(d) }
}
