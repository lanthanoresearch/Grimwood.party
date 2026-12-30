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
  if (id == 'mapsec') { const v = amtAll(amtUp({...o})); return [(MAP_TYPES[o.map ?? 1] || MAP_TYPES[1])[0], seaOf(o) ? 'winter' : 'summer', v == 'x' ? mixSay(o, 2).replace(/^./, x => x.toLowerCase()) : v == 2 ? 'normal amount of things' : AMT_N[v].toLowerCase() + ' things'] }
  if (id == 'psec') return [max + ' players', al || c.fill ? 'bots fill empty places' : 'no bots'];
  if (id == 'monsec') return nm ? [up(mkOf(c) == 'b' ? monTxt(nm) : mkTxt(c)), (al ? WHO_ALONE : WHO_SAY)[who], setWake(c) ? 'wakes ' + wakeTxt(setWake(c)) : 'awake at once'] : ['No monster'];
  return [!lateOn(c) || !modeOf(c).late ? 'before the night' : 'also mid-game'];   // (who can join is chosen only when a game is made: never shown or changed in the settings)
}
function partsUI(c, o, max, who, al) {
  for (const id of PART_ORDER) { const e = $(id).querySelector('.osv'), t = partSay(id, c, o, max, who, al).filter(Boolean).join(' \u00b7 '); if (e && e.textContent != t) e.textContent = t }
  $('bMonAdv').hidden = !setMon(c);
  $('monStr').textContent = [tileName($('sTough').querySelector(`[data-v="${o.tough ?? 1}"]`)), (P => P.length > 2 ? 'powers on' : P.map(p => p.n.toLowerCase()).join(', '))(powersIn(mkOf(c)).filter(p => powerOn(p, o))) || 'no power'].join(', ');
}
$('bMonAdv').onclick = () => openAdv('advMon');
