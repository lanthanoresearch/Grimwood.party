/* ===== Who plays each monster of the night, and which kind it is (owner message 341; docs/work/monster-picker.md) =====
   The rules only: no page, no net (scripts/test-mon-cast.mjs). The screen is 94l-mon-pick, the start of the night castNight.
   A plan has one entry for each monster, the first one first:
     w: who plays it. 'r' anybody by chance among those who may, 'a' the AI, 'm' the host, 'p' somebody (p their account, n
        their name; between pages id, their connection, instead of p)
     k: its kind, by its letter in MTYPES, or 'r' for any of them
     x: numbers of its own, if it has any (39bb-mon-each). c.each false: one level for all of them, the first one's
   The older settings (who, mk, pick) go on working: a plan is read out of them (mcPlan) and written back into them as well
   as they can say it (mcOld). What they cannot say is in cast = {w, k, L}: w and k are what the older ones said when it was
   written, so whoever changes only those has changed the plan too. */
const mcKind = k => MTYPES.findIndex(t => t.k == k);   // -1: any of them
/* has each its own level (SET.each, owner message 428), or one for all of them? What does not say (an older save, what a guest gets) is read from how they are */
const mxEach = c => setMon(c) > 1 && (typeof c.each == 'boolean' ? c.each : (L => L.length > 1 && L.some(s => JSON.stringify(mxClean((s || {}).x)) != JSON.stringify(mxClean((L[0] || {}).x))))((c.cast && Array.isArray(c.cast.L) ? c.cast.L : []).slice(0, setMon(c))));
const mcW = (c, solo) => (solo ? c.soloWho : c.who || 'rand') + '|' + (c.who == 'pick' && !solo ? (c.pick || c.pickIds || []).join() : '');
function mcPlan(c, solo) {
  const n = setMon(c), who = solo ? c.soloWho : c.who || 'rand', mk = mkOf(c), C = c.cast && Array.isArray(c.cast.L) ? c.cast : null, pk = who == 'pick' ? c.pick || c.pickIds || [] : [];
  const W = C && (C.w == null || C.w == mcW(c, solo)) ? C.L : null, K = C && (C.k == null || C.k == c.mk) ? C.L : null;
  const P = Array.from({length: n}, (_, i) => {
    const w = W && W[i], k = K && K[i], x = C && mxClean((C.L[c.each === false ? 0 : i] || {}).x), s = {...(x ? {x} : {}), k: k && mcKind(k.k) >= 0 ? k.k : k ? 'r' : mk == 'o' ? (MTYPES[i] || {k: 'r'}).k : mk};
    if (w && ['r', 'a', 'm'].includes(w.w)) return {...s, w: w.w};
    if (w && w.w == 'p' && (w.p || w.id)) return {...s, w: 'p', ...(w.p ? {p: String(w.p)} : {id: String(w.id)}), n: String(w.n || '')};
    if (who == 'rand') return {...s, w: solo && i ? 'a' : 'r'};
    if (who == 'me' && !i) return {...s, w: 'm'};
    return !W && pk[i] ? {...s, w: 'p', p: String(pk[i]), id: String(pk[i])} : {...s, w: 'a'};
  });
  /* no humans: whoever hosts plays a monster, whatever was chosen; somebody real always plays (owner message 498) */
  if (n && setHn(c) == 0 && !P.some(s => s.w == 'm')) { const i = max(0, P.findIndex(s => s.w != 'p')), {p, id, n: _, ...s} = P[i]; P[i] = {...s, w: 'm'} }
  return P;
}
/* the older settings that say the same as a plan, or the nearest there is. me: the host's account */
function mcOld(L, me, solo) {
  const all = w => L.every(s => s.w == w), ppl = L.filter(s => s.w == 'p' || s.w == 'm'), K = L.map(s => s.k), who = !L.length ? 'rand' : all('a') ? 'ai' : solo ? (ppl.length ? 'me' : 'rand') : L[0].w == 'm' && L.slice(1).every(s => s.w == 'a') ? 'me' : ppl.length ? 'pick' : 'rand';
  return {[solo ? 'soloWho' : 'who']: who, ...(solo ? {} : {pick: who == 'pick' ? ppl.map(s => s.w == 'm' ? me : s.p) : []}),
    mk: K.every(k => k == K[0]) ? MK_KEYS.includes(K[0]) ? K[0] : 'r' : K.every((k, i) => k == (MTYPES[i] || {k: 'r'}).k) ? 'o' : K.includes('r') || new Set(K).size < K.length ? 'r' : 'o'};
}
/* a plan without the names in it, for a saved setup and for a new game: who was named is somebody by chance */
const mcNameless = L => L.map(s => ({w: s.w == 'p' ? 'r' : s.w, k: s.k, ...(s.x ? {x: s.x} : {})}));
/* the kinds the host does not want when the kind is drawn (SET.no, owner message 399), by their letters: what this page knows of them, and
   and at least two stay (owner message 427): with one it would not be random. A kind that is picked by its name is not touched by it */
const mcNo = L => { const A = mtPool().map(t => MTYPES[t].k), N = Array.isArray(L) ? A.filter(k => L.includes(k)) : []; return N.length <= A.length - 2 ? N : [] };
/* ... in words: what Random can be */
function mcNoSay(L) {
  const N = mcNo(L), nm = k => MTYPES[mcKind(k)].n.replace(/^The/, 'the'), A = mtPool().map(t => MTYPES[t].k).filter(k => !N.includes(k)), join = (L, w) => (L.length > 1 ? L.slice(0, -1).join(', ') + w : '') + L[L.length - 1];
  return !N.length ? 'Any of them' : N.length < A.length ? 'Any but ' + join(N.map(nm), ' and ') : join(A.map(k => nm(k).slice(4)), ' or ');
}
/* may be drawn: whoever has not said that they would rather be hunted, and whom the host has not taken out (bar) */
const mcMay = (p, bar) => p.role != 'h' && !(bar || []).includes(p.pid || p.id);
/* the last kind that everybody's page knows (each says its own last one, mk: 39b MKN); me: the host's connection, this very page */
const mcEvery = (P, me) => P.reduce((a, p) => p.id == me ? a : min(a, p.mk | 0), MKN);
/* the draw: [{p: the player or null for the AI, t: the kind's number, x: its own numbers}], one for each monster there will be. P: everybody
   here. o.me the host's connection, o.solo alone with the AI (no wishes then), o.bar, o.no the kinds left out, o.cap how many can be in a night, r the dice.
   - whoever was named and is here is it; whoever was named and has gone is replaced by chance
   - by chance: those who asked for it first, then the others who may. Somebody stays hunted, as long as not everybody
     asked for it; with one person in the game it is the toss of a coin
   - nobody left who may: the AI. It needs a place: with a full table there are fewer AI monsters, but never none at all: then
     somebody is asked after all, those the host has not taken out first
   - a random kind is one that everybody's page knows, without those left out (if that leaves none: all that everybody's page knows); a kind that was picked, and that the page of whoever plays it does not
     know, is the Beast (whoever only sees it sees the Beast there: mtypeOf) */
function mcDraw(L, P, o) {
  const r = o.r || random, key = p => p.pid || p.id, sh = a => a.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]), used = new Set();
  let S = L.map(s => {
    const p = s.w == 'm' ? P.find(p => p.id == o.me) : s.w == 'p' ? P.find(p => key(p) == s.p) : null;
    if (p && !used.has(p)) { used.add(p); return {k: s.k, x: s.x, w: 'p', p} }
    return {k: s.k, x: s.x, w: s.w == 'a' ? 'a' : 'r', p: null};
  });
  const may = P.filter(p => !used.has(p) && (o.solo || mcMay(p, o.bar))), Q = [...sh(may.filter(p => p.role == 'm')), ...sh(may.filter(p => p.role != 'm'))];
  /* more people than there are humans tonight (o.hn): then they have to be monsters, whatever they asked for (owner message 498) */
  const over = () => o.hn != null && P.length - used.size > o.hn;
  for (const s of S) if (s.w == 'r' && !Q.length && over()) Q.push(...sh(P.filter(p => !used.has(p) && !(o.bar || []).includes(key(p)))), ...sh(P.filter(p => !used.has(p) && (o.bar || []).includes(key(p)))));
  for (const s of S) if (s.w == 'r' && Q.length) {
    if (!over() && (o.solo || Q[0].role != 'm') && P.length - used.size < 2 && (P.length > 1 || r() < .5)) break;
    s.p = Q.shift(); used.add(s.p);
  }
  let ai = S.filter(s => !s.p).length; const room = max(0, o.cap - P.length), n = S.length;
  for (const w of ['r', 'a']) for (let i = S.length - 1; i >= 0 && ai > room; i--) if (!S[i].p && S[i].w == w) { S.splice(i, 1); ai-- }
  if (n && !S.length) {
    const any = sh(P).sort((a, b) => (o.bar || []).includes(key(a)) - (o.bar || []).includes(key(b)));
    S = [{k: L[0].k, x: L[0].x, p: L.some(s => s.w != 'a') && P.length > 1 ? any[0] : null}];
  }
  const all = mtPool(mcEvery(P, o.me)), no = mcNo(o.no), fit = all.filter(t => !no.includes(MTYPES[t].k)), pool = fit.length ? fit : all;
  return S.map(s => { const t = mcKind(s.k); return {p: s.p, x: s.x, t: t < 0 ? pool[floor(r() * pool.length)] : s.p && t > mcEvery([s.p], o.me) ? 0 : t} });
}
/* ---------- in words and pictures ---------- */
/* the kinds of a setup, by their letters */
const mcKinds = c => mcPlan(c).map(s => s.k);
const mcAllB = K => K.every(k => k == MTYPES[0].k), ORDS = ['first', 'second', 'third'], NUMS = ['no', 'one', 'two', 'three'];
/* which one of them this is: with one, the monster; with more, the first monster, the second monster */
const mcNth = (i, n) => n > 1 ? 'The ' + (ORDS[i] || 'other') + ' monster' : 'The monster';
