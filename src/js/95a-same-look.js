/* ===== One person and one set of loadouts for all devices of an account (owner message 394) =====
   "Make sure devices sharing a profile keep the body and loadouts the same, but the settings for stuff can be changed." The account
   keeps the body and every loadout with the time they last changed (server/social.js lo); the newest count. A change goes to your other
   open devices at once, and to the rest when they come back. Controls, graphics, sound and screen are never sent along. */
/* take them over. Never under somebody's hands: not in a night, and not over changes that are not saved yet */
function lookTake(lo, must) {
  if (!lo || !Array.isArray(lo.L) || !lo.L.length) return false;
  if (!must && (G.phase != 'menu' || lookDirty())) { ME.loWait = lo; return false }
  ME.loWait = null; const L = losOf(JSON.parse(JSON.stringify(lo.L))), cur = (L.find(l => l.id == lo.cur) || L[0]).id, was = lookSig();
  ME.loadouts = L; ME.cur = cur; const h = ME.ap.lh; ME.ap = joinAp(handKeep(lo.p && typeof lo.p == 'object' ? lo.p : {}), L.find(l => l.id == cur).ap); lookAdopt(); if (ME.ap.lh != h) { touchHand(ME.ap.lh); store.set('set', S) }   // (80e)
  ME.lat = +lo.at || 1; store.set('lat', ME.lat); ME.lks = lookSig(); lookStore();
  if (ME.lks != was && typeof menuSync == 'function') menuSync(); return true;
}
setInterval(() => { const l = ME.loWait; if (!l) return; if (l.at > (ME.lat || 0)) lookTake(l); else ME.loWait = null }, 1500);
/* what the account has against what is here: true when this device's are to be sent. sign: just signed in, the account's count */
function lookSync(me, sign, newer) {
  const lo = me.lo; if (!lo || !Array.isArray(lo.L) || !lo.L.length) { ME.lat = ME.lat || ME.at || 1; store.set('lat', ME.lat); return true }
  if (sign) { lookTake(lo, 1); return false }
  if (ME.lat) { if (lo.at > ME.lat) lookTake(lo); return lo.at < ME.lat }
  return lookJoin(lo, newer);
}
/* the first time two devices of one account meet: each had loadouts of its own. None is lost: what only this one has comes behind the
   account's, as far as there is room (the rest stays on this device, kept as 'loleft') */
function lookJoin(lo, newer) {
  const p = newer ? splitAp(ME.saved || ME.ap).p : lo.p || {}, L = losOf(JSON.parse(JSON.stringify(lo.L))), key = a => JSON.stringify(splitAp(joinAp(p, a)).l), left = []; let cur = L.some(l => l.id == lo.cur) ? lo.cur : L[0].id, n = 0;
  for (const l of JSON.parse(JSON.stringify(ME.savedLo || ME.loadouts))) {
    let q = L.find(x => key(x.ap) == key(l.ap));
    if (!q) { if (L.length >= LO_MOST) { left.push(l); continue } n++; while (L.some(x => x.id == l.id)) l.id = 'l' + rid(5); if (L.some(x => x.name == l.name)) { let i = 2; const b = l.name.replace(/ \d+$/, ''); while (L.some(x => x.name == b + ' ' + i)) i++; l.name = (b + ' ' + i).slice(0, TITLE_MAX) } L.push(q = l) }
    if (newer && l.id == (ME.savedCur || ME.cur) || newer && q !== l && (ME.savedLo || ME.loadouts).find(x => x.id == (ME.savedCur || ME.cur) && key(x.ap) == key(q.ap))) cur = q.id;
  }
  if (left.length) store.set('loleft', left); loOnClean(L); const send = n > 0 || !!newer; lookTake({at: send ? Date.now() : lo.at, p, L, cur}, 1); return send;
}
