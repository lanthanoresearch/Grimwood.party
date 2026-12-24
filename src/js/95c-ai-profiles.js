/* ===== AI people's profiles (owner message 70) =====
   "Each player has to have a profile except for AIs. You can just look at their profile, it says AI, it shows you how
   they looked, all their stats and stuff, but it's very clear it's an AI. Their profile is not going to stick around."
   Bots and AI monsters have no account, so nothing about them is kept. While their game lives you can still open one
   (from the Friends panel's "In this game" during a night, while watching others, and from the results): marked AI
   all over, their look, and how their night is going (or went). No friend code and nothing to add or block. It is
   made from the game itself, on the spot, and goes with the game: back at the main menu, or once the next night
   starts, it can no longer be opened, and one left open says it is gone.
   The profile view itself is 95b-profiles (profOpen / profDraw call in here when the person is an AI). */

/* an AI from the start of the night (a bot, or an AI monster), never a person who is disconnected or left */
function aiIsBot(id) {
  const d = G.setup && Array.isArray(G.setup.ents) && G.setup.ents.find(d => d.id == id);
  return !!(d && d.ai);
}
/* the game AI profiles belong to: this night, while it, its sunrise or its results are showing (a past night opened
   from the list of nights is not a live game: nothing there) */
function aiGame() {
  if (!G.setup || !G.setup.mid || G.phase == 'menu') return null;
  if (G.phase == 'res' && (RS.hist || !RS.R)) return null;
  return G.setup.mid;
}
/* the AI people of this game, for lists: [{ai: id, name, ap, mon}] (ap is {mon: 1, sk} for a monster) */
function aiPeople() {
  if (!aiGame()) return [];
  const L = [];
  if (G.phase == 'res') {
    const R = RS.R;
    for (const p of R.P) if (p.ai || aiIsBot(p.id)) L.push({ai: p.id, name: cleanName(p.n) || 'AI', ap: p.ap, mon: 0});
    R.M.forEach((m, i) => { if (aiIsBot(m.id)) L.push({ai: m.id, name: cleanName(m.n) || monName(m.sk ?? i, R.M.length), ap: {mon: 1, sk: m.sk || 0}, mon: 1}) });
    return L;
  }
  const M = G.ents.filter(e => e.mon);
  for (const e of G.ents) {
    if (!aiIsBot(e.id)) continue;
    L.push(e.mon ? {ai: e.id, name: cleanTitle(e.name) /* 'The second monster': longer than a player's name may be */ || monName(M.indexOf(e), M.length), ap: {mon: 1, sk: e.skin || 0}, mon: 1}
      : {ai: e.id, name: cleanName(e.name) || 'AI', ap: e.ap, mon: 0});
  }
  return L;
}

/* one AI's profile, as it stands now: null once their game is over */
function aiProf(id, g) {
  if (!g || aiGame() != g) return null;
  const who = aiPeople().find(p => p.ai == id); if (!who) return null;
  const p = {ai: id, name: who.name, ap: who.ap, mon: who.mon, done: G.phase == 'res'};
  if (p.done) {
    /* the results: the night's record */
    const R = RS.R, r = (who.mon ? R.M : R.P).find(x => x.id == id); if (!r) return null;
    if (who.mon) { p.fate = monFate(r); p.ok = !!r.ok; p.tiles = monStats(r).map(t => t[1] == 'life left' ? [round(100 * r.lf / max(1, r.ml)) + '%', 'life left'] : t) }
    else { p.fate = fate(r, R); p.ok = !!r.ok; p.tiles = resStats(r) }
    p.t = R.t;
    return p;
  }
  /* a night going on: from the person as they are */
  const e = G.ents.find(x => x.id == id); if (!e) return null;
  const T = G.t || 0, km_ = v => fmtDist(v || 0), ck = v => floor(v / 60) + ':' + String(floor(v % 60)).padStart(2, '0');
  p.ok = alive(e);
  if (e.mon) {
    const k = G.ents.filter(h => !h.mon && (!alive(h) || h.kst) && (h.kst ? h.by == e.id : h.lastMon == e.id)).length, ml = maxLife(e), lf = max(0, ceil(e.life));
    p.fate = !p.ok ? 'Killed' : lf > ml * .8 ? 'Hunting, barely hurt' : lf > ml * .4 ? 'Hunting, wounded' : 'Hunting, nearly dead';
    p.tiles = [[k, k == 1 ? 'kill' : 'kills'], [e.sl || 0, e.sl == 1 ? 'limb taken' : 'limbs taken'], [round(e.sd || 0), 'damage dealt'], [km_(e.wl), 'covered'], p.ok ? [round(100 * lf / max(1, ml)) + '%', 'life left'] : ['Dead', '']];
  } else {
    const lf = round(max(0, e.life)), ml = round(maxLife(e)) || 100;
    p.fate = !p.ok ? e.how == 'fell' && rimOver(e.pos) ? 'Fell off the world' : dieTxt(e) : e.kst || e.state == 'held' ? 'In the monster\'s grip' : legs(e) < 2 ? 'Crawling, a leg gone' : lf > ml * .85 ? 'Alive, unhurt' : lf > ml * .4 ? 'Alive, hurt' : 'Alive, badly hurt';
    p.tiles = [[round(e.sd || 0), 'damage dealt'], [e.sh || 0, e.sh == 1 ? 'hit landed' : 'hits landed'], [km_(e.wl), 'on foot'], p.ok ? [lf, 'life left'] : [ck(e.deadAt || T), 'lasted']];
    const tl = e.tool && CARRY[e.tool.k]; if (p.ok && tl) p.hold = tl.name;
    /* who died is found out in the woods, not here (52t-tag-look): for the living, no word on how anyone else is */
    if (G.me && alive(G.me) && G.phase == 'play') { p.ok = true; p.fate = 'Somewhere out there'; p.tiles = []; delete p.hold }
  }
  p.t = T;
  return p;
}

/* the profile's page for an AI (info is the right-hand column; the look is drawn by profDraw) */
function aiProfBody(info, p) {
  if (!p) {
    info.append(el('p', 'eyebrow', 'AI'), el('h3', 'pfn', cleanName(PROF.want.name) || 'AI player'),
      el('p', 'frempty', 'That game is over. AI players have no account, so their profile goes with the game.'));
    info.append(frBtn('Back', 'sm', () => frClose()));
    return;
  }
  const head = el('div', 'pfh');
  head.append(el('p', 'eyebrow', p.mon ? 'AI monster' : 'AI player'));
  const h = el('h3', 'pfn', p.name); h.append(el('span', 'aibadge', 'AI')); head.append(h);
  head.append(el('p', 'pfl', 'Played by the computer · ' + (p.done ? 'this game only' : 'in this game')));
  info.append(head);
  /* the plain words: what this is, and that it will not stay */
  const n = el('div', 'pfainote');
  /* "The monster" reads badly as a subject ("The monster is a monster..."): say "This monster" then */
  const who = p.mon && /^the monster$/i.test(p.name) ? 'This monster' : p.name + (p.mon ? ', a monster,' : ', a hunter,');
  n.append(el('i', 'aibadge big', 'AI'), el('p', null, who + ' is played by the computer, not a person. AI players have no account, friend code or friends, and this profile is gone when the game ends.'));
  info.append(n);
  /* their night */
  info.append(sec(p.done ? 'This night' : 'Tonight so far'));
  const f = el('p', 'pffate' + (p.ok ? ' ok' : ' gone'), p.fate + (p.hold ? ' · holding ' + (/^[aeiou]/i.test(p.hold) ? 'an ' : 'a ') + p.hold.toLowerCase() : ''));
  info.append(f);
  const g = el('div', 'pft');
  for (const [v, k] of p.tiles) { const t = el('div', 'pftt'); t.append(el('b', null, String(v)), el('span', null, k || '')); g.append(t) }
  info.append(g);
  /* a hunter's build, like anyone's */
  if (!p.mon && p.ap) info.append(sec('Build'), buildBlock(p.ap));
}
/* an AI profile left open during a night follows the night (once a second); it says so when the game ends */
setInterval(() => {
  if ($('fr').hidden || PROF.view != 'prof' || !PROF.want || !PROF.want.ai) return;
  if (PROF.p && PROF.p.done && aiGame() == PROF.want.g) return;   // the results do not change
  profDraw();
}, 1000);
