/* ===== Rare finds: body armour, and night and heat vision in one pair of goggles (owner messages 133, 146) =====
   Only ever found, never chosen, and nobody starts with them (they are not in the character screen, cleanAp knows no such thing).
   The host lays them out when the night begins and tells everybody, like the fire kits (54d): the suit in one of the old crates far
   from the start (40b), the goggles on a table, a seat or a shelf a long way out. They and the Gatling gun (40b) are the legendary things:
   as it is usually set one of them lies somewhere on the whole map in a night, now and then two (message 383). One setting of the host says
   how many, and each has a switch in the list of things to find (94 ITEM_GROUPS), the gun too (message 479). By the world's own number. */
const RARE_K = ['lmg', 'armor', 'duo'], RARE_ID = 350000;
/* which of them lie out there tonight. Never the gun by luck in a game without guns or without ammunition out there; a host who picked Often or
   All has it all the same */
function rareSet(o) {
  o = o || {}; const h = k => hsh(SEED & 4095, (SEED >> 12) & 4095, k), its = o.items || {}, n = mgOdds(o), noGuns = its.shotgun === false && its.revolver === false && its.rifle === false || o.guns === false || !ammoOf(o);
  return RARE_K.map((k, i) => [h(961 + i), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]).filter(k => its[k] !== false && !(k == 'lmg' && noGuns && n < 2)).slice(0, floor(n) + (h(951) < n % 1 ? 1 : 0));
}
/* the places the goggles can lie at, tonight's first */
const duoPlaces = () => REGL.map((r, n) => [hsh(n, 5, 954), r, n]).filter(([, r]) => r.S && ['house', 'cabin', 'barn', 'camp', 'wreck'].includes(r.t) && rimDist(r.x, r.z) < (XS.v > 4 ? -140 : -40) && hypot(r.x, r.z) > 200).sort((a, b) => a[0] - b[0]);
function rareLay(all) {
  const o = G.setup && G.setup.opt || {}, L0 = rareSet(o), on = k => (all ? (o.items || {})[k] !== false : L0.includes(k)) && !G.items.some(i => i.k == k);
  if (G.items.some(i => i.id > RARE_ID && i.id < RARE_ID + 10)) return;
  const put = it => { G.items.push(it); G.dirty.set(it.id, it) };
  if (on('armor') && GCRATES.length) {
    /* what else lay in that crate makes room; never the crate with the big gun */
    const L = GCRATES.map((c, i) => [hsh(i, SEED & 4095, 953), c]).sort((a, b) => a[0] - b[0]).map(q => q[1]), inn = c => G.items.filter(i => hypot(i.p[0] - c.x, i.p[2] - c.z) < .8), c = L.find(c => !inn(c).some(i => i.k == 'lmg'));
    if (c) { for (const i of inn(c)) { G.items = G.items.filter(x => x !== i); G.dirty.set(i.id, null) } const w = pW(c, 0, 0); put({id: RARE_ID + 1, k: 'armor', p: [w[0], c.y + .19, w[1]], yaw: c.yaw, a: [...ARM_FULL]}) }
  }
  if (on('duo')) {
    const L = duoPlaces();
    for (const [, r, n] of L) {
      const P = {W: (u, w) => toW(r, u, w), yaw: r.yaw, y: r.h, gu: 0, gw: 0};
      for (const [, s] of LSC[r.t].filter(s => s[3] == 1 && typeof s[2] == 'number' && s[2] > .02).map((s, j) => [hsh(n, j, 955), s]).sort((a, b) => a[0] - b[0])) {
        const q = lootSet(P, s, 'nvg', 0, n * 31 + 5); if (!q || G.items.some(i => abs(i.p[1] - q.p[1]) < .4 && hypot(i.p[0] - q.p[0], i.p[2] - q.p[2]) < .34)) continue;
        put({id: RARE_ID + 2, k: 'duo', ...q}); return;
      }
    }
  }
}
/* what somebody before them pencilled on the paper maps (owner message 475: there has to be a way to find it): a wide ring round where the
   crate with the big gun or the suit stands. Only roughly: the crate is somewhere in the ring, not in its middle. By the world's own
   number, so every sheet has the same; it stays when the thing is long gone, whoever drew it does not know */
const RARE_R = 65;
function rareMarks() {
  const o = G.setup && G.setup.opt; if (!o) return [];
  const n = mgLuck(o) ? floor(hsh(SEED & 4095, 5, 78) * GCRATES.length) : -1, M = [], mark = (c, w, k) => { const a = hsh(SEED & 4095, k, 956) * TAU, d = (.25 + .55 * hsh(SEED & 4095, k, 957)) * RARE_R; M.push({k: 'rare', w, p: [c.x + cos(a) * d, 0, c.z + sin(a) * d], done: 0}) };
  if (n >= 0) mark(GCRATES[n], 'BIG GUN?', 1);
  if (GCRATES.length && rareSet(o).includes('armor')) { const L = GCRATES.map((c, i) => [hsh(i, SEED & 4095, 953), c, i]).sort((a, b) => a[0] - b[0]).find(q => q[2] != n); if (L) mark(L[1], 'ARMOR?', 2) }
  if (XS.v > 4 && rareSet(o).includes('duo')) { const L = duoPlaces()[0]; if (L) mark(L[1], 'GOGGLES?', 3) }
  return M;
}
/* ---------- the suit: putting it on and off ---------- */
/* worth taking up: they have none, or this one is in clearly better shape */
const armWants = (e, it) => arms(e) > 0 && e.state == 'ok' && armSum(it.a || ARM_FULL) > 0 && (!e.amr || armSum(it.a || ARM_FULL) > armSum(e.amr.a) + 60);
/* off again: with empty hands Drop does it, and so does the key for goggles and helmet once those are off (40-sim miscKeys) */
const armCanOff = e => armOn(e) && !e.mon && !e.tool && !e.lt && !e.fh && !e.wt && !e.act && !e.use && e.state == 'ok' && !e.wsw && !(G.t - (e.wkHt || -9) < 1.5);
function armOff(e) {
  if (!armOn(e) || e.act || e.use || e.state != 'ok' || e.wsw) return;
  e.act = {k: 'drop', sl: 'amr', t: 0, len: 1.9, w: workI(e)}; emit('snd', {n: 'cloth', p: e.pos, id: e.id});
}
