/* ===== Achievements: what unlocks them (the table is 96a-ach-data.js, the page and the toast 96c-ach-page.js) =====
   Everything comes from the host's game, never from this page's guesses:
   - the host's simulation notes the moments that matter with achNote(person, kind, data) (40-sim: using things,
     hurting or killing the monster, shooting or hitting people with thrown things). That is an 'ach' event, sent
     to every page with the night's other events; each page only looks at the ones about its own person.
   - the night's own events ('dead', 'mdead', 'askr', 'end' with the results) arrive the same way.
   - a few times a second this page looks at its own person as the host last sent it (where they are, what they
     hold, swimming, hiding, up a tree) for the things that are about being somewhere or doing something for a while.
   Kept on the device (store 'ach': {id: when}, 'achc': counters, 'achs': sets) and on the account when there is
   one (op 'ach' in server/social.js, and with every night's totals). Never lost: unlocks only ever add up. */
const ACHS = {got: store.get('ach', {}), c: store.get('achc', {}), sets: store.get('achs', {}), N: null, saveT: 0, syncT: 0, acc: 0, slow: 0};
if (!ACHS.got || typeof ACHS.got != 'object') ACHS.got = {};
if (!ACHS.c || typeof ACHS.c != 'object') ACHS.c = {};
if (!ACHS.sets || typeof ACHS.sets != 'object') ACHS.sets = {};
/* "no hat" was once counted as a hat for Hat Collector: take it out of the count (an unlock already earned stays) */
if (ACHS.sets.hats && ACHS.sets.hats[0]) { delete ACHS.sets.hats[0]; ACHS.c.hats = Object.keys(ACHS.sets.hats).length }

/* ---------- the store ---------- */
function achSave() {
  clearTimeout(ACHS.saveT);
  ACHS.saveT = setTimeout(() => { store.set('ach', ACHS.got); store.set('achc', ACHS.c); store.set('achs', ACHS.sets) }, 400);
}
const achHas = id => !!ACHS.got[id];
/* how many are unlocked (the table's own ones; the last, "every other", does not count itself) */
const achDone = () => ACH.reduce((n, a) => n + (ACHS.got[a.id] && a.id != 'n_achall' ? 1 : 0), 0);
/* unlock one. quiet: no toast (one that came from another device of this account) */
function achGet(id, quiet) {
  const a = ACH_BY[id];
  if (!a || ACHS.got[id]) return false;
  ACHS.got[id] = Date.now(); achSave();
  if (!quiet && typeof achToast == 'function') achToast(a);
  achCheck('ach');
  achSyncSoon();
  if (typeof achPageSync == 'function') achPageSync();
  return true;
}
/* a counter: add to it, keep the best, or count the different things in a set */
const achVal = k => k == 'ach' ? achDone() : +ACHS.c[k] || 0;
function achCount(k, v = 1) { if (!(v > 0)) return; ACHS.c[k] = (+ACHS.c[k] || 0) + v; achSave(); achCheck(k) }
function achBest(k, v) { if (!(v > (+ACHS.c[k] || 0))) return; ACHS.c[k] = v; achSave(); achCheck(k) }
function achMark(k, item) {
  const s = ACHS.sets[k] = ACHS.sets[k] || {};
  if (item == null || s[item]) return;
  s[item] = 1; ACHS.c[k] = Object.keys(s).length; achSave(); achCheck(k);
}
/* every achievement on this counter that has reached its number */
function achCheck(k) { const v = achVal(k); for (const a of ACH) if (a.c == k && a.n && v >= a.n) achGet(a.id) }

/* ---------- for the profiles page (95b-profiles reads these through typeof guards) ---------- */
function achInfo(id) {
  const a = ACH_BY[id]; if (!a) return null;
  return {name: a.name, desc: achDesc(a), icon: achIcon(a, true), cat: a.cat};
}
const achTotal = () => ACH.length;
function achMine() { const o = {}; for (const id in ACHS.got) if (ACH_BY[id]) o[id] = ACHS.got[id]; return o }
/* the words, with distances in the player's units ({d:1609} is a distance in metres) */
const achDesc = a => a.desc.replace(/\{d:(\d+)\}/g, (_, m) => typeof fmtDist == 'function' ? (+m < 200 ? fmtLen(+m) : fmtDist(+m)) : m + ' m');
/* the icon: the glyph on a medallion (a dim one while locked) */
function achIcon(a, on) {
  return '<svg viewBox="0 0 24 24" class="achg' + (on ? ' on' : '') + '" aria-hidden="true">' + (ACH_IC[a.ic] || ACH_IC.star) + '</svg>';
}

/* ---------- the account ---------- */
function achSyncSoon() { clearTimeout(ACHS.syncT); ACHS.syncT = setTimeout(achSync, 3000) }
/* send this device's, get back every one the account has */
function achSync() {
  try {
    if (typeof ACCT == 'undefined' || !ACCT.ready || !ME.tok || Net.kind != 'online') return;
    acct('ach', {ach: achMine()});
  } catch (e) {}
}
/* the server's answer (95-friends passes it here): unlocks from the account's other devices, without toasts */
function achFromServer(m) {
  if (!m || !m.ok || !m.ach || typeof m.ach != 'object') return;
  let n = 0;
  for (const [id, at] of Object.entries(m.ach)) if (ACH_BY[id] && !ACHS.got[id]) { ACHS.got[id] = +at > 1 ? +at : Date.now(); n++ }
  if (n) { achSave(); achCheck('ach'); if (typeof achPageSync == 'function') achPageSync() }
}

/* ---------- the host notes a moment (40-sim). Only real people: the AI earns nothing ---------- */
function achNote(e, k, o) {
  if (!e || e.ai || !G.host || G.phase != 'play') return;
  emit('ach', {...o, id: e.id, k});
}

/* ---------- this night ---------- */
function achNight() {
  const me = G.me, s = G.setup;
  if (!me || !s) return null;
  const mid = s.mid || s.seed || 'night';
  if (ACHS.N && ACHS.N.mid == mid) return ACHS.N;
  /* a new night (or this page has just come into one: joining, coming back) */
  const N = ACHS.N = {mid, t0: G.t, late: G.t > 25 && !G.host, host: !!G.host, pos0: [...me.pos], last: [...me.pos], lit: 0, held: 0,
    kills: [], lieT: 0, nearT: 0, hidT: 0, hidAt: -9, low: 0, close: 0, dmg: 0, treeAt: -99, wasTree: 0, walk: 0, swim: 0, ended: 0, deadT: 0, mon: !!me.mon};
  /* how they came: their look and their kit */
  const ap = me.ap || ME.ap || {};
  if (!me.mon) {
    if (ap.top == 3) achGet('l_camo');
    if (ap.f == 2) achGet('l_hockey');
    if (ap.f == 9) achGet('l_sack');
    if (ap.hat | 0) achMark('hats', ap.hat | 0);   // 0 is no hat at all
    achMark('kits', ap.st | 0);
    if (tallOf(ap) >= 1 + TALL_SPAN * .95) achGet('l_tall');
    if (ap.h && tallOf(ap) <= 1 - TALL_SPAN * .95) achGet('l_short');
  }
  return N;
}
const achAlive = e => e && typeof alive == 'function' && alive(e);
const achD2 = (a, b) => hypot(a[0] - b[0], a[2] - b[2]);
/* a burning campfire near a place */
function achCampAt(p, R = 7) {
  try { const r = structNear(p[0], p[2], 12); if (r && r.t == 'camp' && campLit(r)) { const f = fireP(r); return achD2(f, p) < R } if (madeFires(p, R)) return true } catch (e) {}
  return false;
}

/* a few times a second (85-fx-camera-input's tick calls this): where your own person is and what they are doing */
function achTick(dt) {
  try {
    if (G.phase != 'play' || !G.me || !G.setup) return;
    const N = achNight(); if (!N) return;
    ACHS.acc += dt; N.time = (N.time || 0) + dt;
    if (ACHS.acc < .25) return;
    const t = ACHS.acc; ACHS.acc = 0;
    achLook(N, G.me, t);
  } catch (e) { if (!achTick.warned) { achTick.warned = 1; console.warn('achievements:', e && e.message) } }
}
function achLook(N, me, t) {
  const P = me.pos;
  if (!achAlive(me)) {
    /* watching the rest of the night after dying */
    if (!me.mon && me.state == 'dead') { N.deadT += t; if (N.deadT >= 180) achGet('so_ghost') }
    N.last = [...P]; return;
  }
  /* distance on foot or swimming (a jump of more than a few metres is being moved, not walking) */
  const step = achD2(P, N.last); N.last = [...P];
  if (step < 4 + 12 * t) { if (me.wsw) N.swim += step; else if (!me.mon && me.ground) N.walk += step }
  if ((ACHS.slow += t) >= 5) {
    ACHS.slow = 0;
    if (N.walk > .5) { achCount('walk', round(N.walk)); N.walk = 0 }
    if (N.swim > .5) { achCount('swim', round(N.swim)); N.swim = 0 }
    achCount('time', 5);
    achFriendNight();
  }
  if (me.wsw) achGet('e_swim');
  if (me.wclb) N.climbOut = 1;
  /* the rim, and how far from where the night began */
  const rd = rimDist(P[0], P[2]);
  /* the word of it never comes over the sky itself: it waits until you turn or step away from it (31e-rim-sky) */
  if (rd > -12) N.rimQ = ((round(atan2(P[2], P[0]) / (PI / 2)) % 4) + 4) % 4;
  if (N.rimQ != null) {
    const D = CAMV.D, out = D ? (D[0] * P[0] + D[2] * P[2]) / (hypot(P[0], P[2]) || 1) : 0;
    N.rimA = RSK.seen > 4 && out < -.15 ? (N.rimA || 0) + t : 0;
    if ((N.rimT = (N.rimT || 0) + t) > 60 || N.rimA > .6 || rd < -14) achRim(N);
  }
  if (achD2(P, N.pos0) > 800) achGet('e_far');
  if (me.mon) { achMonLook(N, me); return }
  /* what they carry */
  const lt = me.lt, tl = me.tool;
  if (lt && lt.lit) N.lit = 1;
  if (lt || tl) N.held = 1;
  for (const it of [lt, tl]) if (it && it.k) { achMark('items', it.k); if (it.k == 'shotgun') achGet('e_gun'); if (it.k == 'lamp') N.lamp = 1 }
  if (me.nvg) { achMark('items', me.nvg.k == 'duo' ? 'nvg' : me.nvg.k); if (me.nvg.k != 'thg') achGet('e_nvg') }
  if (me.helm) { achMark('items', 'helm'); achGet('e_helm') }
  if (me.brb) achGet('e_branch');
  /* places: once a second is enough */
  N.pl = (N.pl || 0) + t;
  if (N.pl >= 1) { N.pl = 0; achPlace(N, me) }
  /* hurt */
  if (me.life <= 25) N.low = 1;
  /* lying flat, and hiding in tall grass with the monster close */
  if (me.prone) N.lieT += t; else N.lieT = 0;
  if (N.lieT >= 60) achGet('s_still');
  const M = monsters().filter(m => achAlive(m) && monShown(m)/* (nothing says that it is there while it looks like a person: 53e) */);
  let md = 1e9; for (const m of M) md = min(md, achD2(m.pos, P));
  N.md = md;
  if (md < 3) N.close = 1;
  const low = me.prone || me.crouch;
  const cover = low && typeof senseCover == 'function' ? senseCover(P, me.prone ? .35 : .95) : 0;
  if (cover > .55) { N.hidAt = G.t; if (md < 8 && me.state == 'ok') { N.hidT += t; if (N.hidT >= 1.5) achGet('s_grass') } } else N.hidT = 0;
  /* close to the others */
  let near = 0, crowd = 0;
  for (const h of hunters()) if (h !== me && achAlive(h)) { const d = achD2(h.pos, P); if (d < 12) near++; if (d < 8) crowd++ }
  if (near) { N.nearT += t; if (N.nearT >= 300) achGet('t_near') }
  if (crowd >= 3) achGet('t_crowd');
}
/* the places of the map (barns, cabins, wrecks, campsites, lamps) and their roofs, and the water */
function achPlace(N, me) {
  const P = me.pos, s = structAt(P[0], P[2]);
  if (s && s.t == 'house' && achD2([s.x, 0, s.z], P) < 8) achGet('e_house');
  if (s && /^(barn|cabin|wreck|camp|lamp)$/.test(s.t) && achD2([s.x, 0, s.z], P) < (s.t == 'barn' ? 6.5 : 8)) {
    achMark('places', s.t); achGet('e_' + s.t);
    const B = typeof HOUSE != 'undefined' && HOUSE[s.t];
    if (B && me.ground && P[1] > s.h + B.h - .3) achGet('e_roof');
  }
  if (typeof waterInfo == 'function') {
    const w = waterInfo(P[0], P[2]);
    if (w && P[1] < w.L - .15) {
      if (w.kind == 'river' || w.kind == 'creek') achGet('e_wade');
      if (w.kind == 'river' && w.turb > .4) achGet('e_rapid');
    }
  }
}
/* a friend (95-friends) is in this game with you */
function achFriendNight() {
  try {
    if (typeof LB == 'undefined' || typeof frByFc != 'function' || Net.kind != 'online') return;
    if (LB.players.some(p => p.id != Net.id && p.fc && frByFc(p.fc))) achGet('so_frnight');
  } catch (e) {}
}
function achMonLook(N, me) {
  const tree = me.state == 'tree';
  if (tree && !N.wasTree) { achGet('m_climb'); achCount('climbs') }
  if (tree) N.treeAt = G.t;
  N.wasTree = tree;
}

/* ---------- the night's events (every page gets them: fxHook in 85-fx-camera-input, wrapped below) ---------- */
function achEv(e) {
  if (G.phase != 'play' && e.type != 'end') return;
  const me = G.me; if (!me) return;
  const N = achNight(); if (!N) return;
  switch (e.type) {
    case 'ach':
      if (e.id === me.id) achMine1(N, me, e);
      else if (e.k == 'u' && e.a == 'relight' && e.f === me.id && !me.mon) achGet('t_lend');   // someone lit their torch from yours
      break;
    case 'askr': if (e.ok) { if (e.b === me.id) { achGet('t_give'); achCount('gives') } else if (e.a === me.id) achGet('t_ask') } break;
    case 'dead': achDead(N, me, e); break;
    case 'mdead': if (e.id === me.id) achMonDead(N, me); break;
    case 'end': if (e.R) achEnd(N, me, e.R); break;
  }
}
/* the host noted something you did */
function achMine1(N, me, e) {
  if (e.k == 'u') {
    if (e.a == 'treat' && e.h != null) { achGet('t_treat'); achCount('treats') }
    if (e.a == 'self') achGet('s_selfbind');
    if (e.a == 'kindle' || e.a == 'mkfire') { achGet('t_kindle'); achCount('kindles') }
    if (e.a == 'lightit') achGet('t_light');
    if (e.a == 'relight' && e.f != null) achGet('t_borrow');
  } else if (e.k == 'hm') {
    if (me.mon) return;
    N.dmg = 1; achGet('t_hit'); achCount('mdmg', +e.d || 0);
    if (e.w == 'shotgun' || e.w == 'revolver') achGet('t_shoot');
    if (e.kh) achGet('t_save');
    if (e.w == 'struggle') achGet('s_free');
  } else if (e.k == 'mk') {
    if (me.mon) return;
    achGet('t_kill'); if (e.w == 'throw') achGet('x_david');
    const K = {shotgun: 't_kgun', revolver: 't_krev', axe: 't_kaxe', stick: 't_kstick', none: 'x_fist'}[e.w];
    if (K) achGet(K);
  } else if (e.k == 'sp') {
    const t = G.ents.find(x => x.id === e.t); if (t && !t.mon) achGet('x_ffshot');
  } else if (e.k == 'th') {
    const t = G.ents.find(x => x.id === e.t);
    if (me.mon && t && !t.mon && e.it == 'shotgun') achGet('m_gun');
  }
}
/* the kinds of death, by the cause the game records (90-menu-ui DIE has the words) */
const ACH_DIE = {head: 'd_head', half: 'd_half', neck: 'd_neck', claw: 'd_claw', backhand: 'd_claw', stomp: 'd_stomp', crush: 'd_crush', pounce: 'd_crush', ram: 'd_ram', trample: 'd_ram', pulled: 'd_head', swiped: 'd_head', rent: 'd_half', nape: 'd_neck', bled: 'd_bled', bledA: 'd_bledA', bledL: 'd_bledL', drowned: 'd_drown', shot: 'd_shot', t_boulder: 'd_boulder', limb: 'x_branch', t_torch: 'x_torch', sky: 'd_crush', dropped: 'd_fell', wing: 'd_claw', peck: 'd_claw', speared: 'd_neck', beaked: 'd_claw', ripped: 'd_half'/* the Shrike's own (46f) */};
/* any way a monster of any kind kills (46c MON_DIE: a Skinwalker's as a person too, 53e), or lets somebody bleed out */
const achMonHow = how => isMonHow(how) || /^bled/.test(how), ACH_TOOL = /^(mb_|sk_(?!none))/;   // ACH_TOOL: with something it picked up
function achDead(N, me, e) {
  const v = G.ents.find(x => x.id === e.id), how = String(e.how || ''), p = e.p || (v && v.pos) || [0, 0, 0];
  if (e.id === me.id) { if (!me.mon) achDie(N, me, how, p); return }
  if (!v || v.mon) return;
  /* one of your own, killed by you (a shot, something thrown, a swing) */
  if (!me.mon && v.killer === me.id && /^(shot|t_|m_)/.test(how)) achGet('x_traitor');
  if (!me.mon || !achAlive(me)) return;
  /* was it you? Held in your jaws, or you are the monster nearest to them */
  let mine = v.by === me.id;
  if (!mine && (achMonHow(how) || /^(t_|fell|drowned)/.test(how))) {
    const M = monsters().filter(m => m !== me && achAlive(m));
    const d = achD2(me.pos, p), far = /^bled/.test(how) ? 40 : 14;
    mine = d < far && M.every(m => achD2(m.pos, p) > d) && !(v.killer != null && G.ents.some(x => x.id === v.killer && !x.mon));
  }
  if (mine) achKill(N, me, v, how, p);
}
function achRim(N) { achGet('e_rim'); achMark('rims', N.rimQ); N.rimQ = null; N.rimT = 0 }
function achDie(N, me, how, p) {
  let id = ACH_DIE[how];
  if (/^bled/.test(how)) achGet('d_bled');
  if (N.rimQ != null) achRim(N);
  if (how == 'fell' || how == 'over') id = rimDist(p[0], p[2]) > -3 || me.offEdge ? 'd_rim' : 'd_fell';
  if (/^t_/.test(how) && how != 't_boulder' && how != 't_torch') {
    const k = me.killer != null && G.ents.find(x => x.id === me.killer);
    id = k && !k.mon ? null : 'd_thrown';
  }
  if (how == 't_boulder' || how == 't_torch') { const k = me.killer != null && G.ents.find(x => x.id === me.killer); if (!k || k.mon) achGet('d_thrown') }
  if (ACH_TOOL.test(how)) id = 'd_bash';
  if (id) { achGet(id); achMark('dkinds', id) }
  achCount('deaths');
  /* when and where */
  const H = hunters();
  if (H.length >= 3 && !H.some(h => h !== me && !achAlive(h))) achGet('d_first');
  if (G.t < 60) achGet('d_quick');
  if (G.len && G.len - G.t < 30 && G.len - G.t >= -1) achGet('d_dawn');
  if (achCampAt(p)) achGet('d_camp');
  if (G.t - N.hidAt < 1.5 && me.prone) achGet('d_grass');
  if ((me.wsw || me.under > .3) && achMonHow(how)) achGet('d_swim');
  if (me.limb && me.limb.filter(x => !x).length >= 2) achGet('d_limbs');
}
/* you, the monster, got someone */
function achKill(N, me, v, how, p) {
  achGet('m_1'); achCount('kills');
  N.kills.push(G.t);
  if (N.kills.length >= 2 && G.t - N.kills[N.kills.length - 2] <= 20) achGet('m_double');
  if (N.kills.length >= 5) achGet('m_five');
  const K = {head: 'm_head', half: 'm_half', stomp: 'm_stomp', crush: 'm_crush', pounce: 'm_crush', ram: 'm_ram', trample: 'm_ram', sky: 'm_crush', pulled: 'm_head', swiped: 'm_head', rent: 'm_half'}[how];
  if (K) achGet(K);
  if (/^t_/.test(how)) { achGet('m_throw'); if (how == 't_boulder') achGet('m_boulder') }
  if (ACH_TOOL.test(how)) achGet('m_bash');
  if (!hunters().some(h => h !== v && achAlive(h) && achD2(h.pos, p) < 40)) achGet('m_alone');
  if (achCampAt(p)) achGet('m_camp');
  if (v.wsw || v.under > .3) achGet('m_water');
  if (G.t - N.treeAt < 4) achGet('m_tree');
}
function achMonDead(N, me) {
  achGet('d_mon'); achMark('dkinds', 'd_mon'); achCount('deaths');
  if (rimDist(me.pos[0], me.pos[2]) > -3) achGet('x_leap');
  else if (me.drown || me.under > .5 || me.wsw) achGet('x_sink');
}
/* dawn, or the night is decided: the results (the same ones the end screen shows) */
function achEnd(N, me, R) {
  if (N.ended) return; N.ended = 1;
  if (N.rimQ != null) achRim(N);   // the night ended while they were still looking
  const P = R.P || [], M = R.M || [], s = G.setup || {}, opt = s.opt || {};
  const p = P.find(x => x.id === me.id), m = M.find(x => x.id === me.id);
  if (!p && !m) return;
  achGet('n_1'); achCount('nights');
  if (N.walk > .5) { achCount('walk', round(N.walk)); N.walk = 0 }
  if (opt.map != null) achMark('maps', +opt.map);
  /* who was there */
  const real = P.filter(x => !x.ai).length + M.filter(x => x.n).length;
  if (s.solo) achGet('so_solo');
  if (real >= 2) { achGet('so_online'); if (N.host) achGet('so_host'); else achGet('so_join'); achFriendNight() }
  if (N.late) achGet('so_late');
  if (s.open) achGet('so_open');
  const dawn = R.w == 'dawn';
  /* a night that ended because players left it or lost their connection is nobody's win, and someone leaving the game is
     nobody's kill (94c-leave) */
  if (R.w == 'mleft' || R.w == 'away') return;
  if (m) {
    achCount('monn');
    const won = R.w == 'monster' && P.some(x => !x.ok && x.how != 'left');
    if (won) { achGet('m_sweep'); if (R.t < (R.len || 1200) / 2) achGet('m_fast'); if (M.length >= 2) achGet('m_pack') }
    if (dawn && m.ok) {
      if (!m.k) achGet('x_veg');
      if (me.state == 'tree') achGet('x_treedawn');
      if (m.ml && m.lf < m.ml * .5) achGet('m_hide');
    }
    return;
  }
  if (R.w == 'people' && N.dmg) { achGet('t_mob'); if (monsters().length ? monsters().every(m => (mxV(m, 't') ?? opt.tough) == 3) : opt.tough == 3) achGet('t_ridic') }
  if (!lived(p) || !M.length) return;   // (nothing was out there: nothing survived)
  /* you saw the morning */
  achGet('s_1'); achCount('surv');
  const others = P.filter(x => x !== p);
  const L = others.filter(x => x.how != 'left');
  if (L.length >= 2 && L.every(x => !x.ok)) achGet('s_last');
  if (P.length >= 3 && P.every(lived)) achGet('s_all');
  if (!N.lit) achGet('s_dark');
  if (!N.held) achGet('x_empty');
  if (N.low || p.lf < 30) achGet('s_thread');
  if (p.lb && p.lb.some(x => !x)) achGet('s_limb');
  if ((R.len || R.t) >= 2700) achGet('s_long');
  if (M.length >= 2) achGet('s_two');
  if (M.some(x => !x.n) && M.every(x => x.n || (mxV(G.ents.find(e => e.id == x.id), 'h') ?? opt.hard) == 3)) achGet('s_brutal');
  if (N.close) achGet('s_close');
  if (N.md < 6) achGet('x_photo');
  if (N.lieT >= 60) achGet('x_sleep');
}

/* every event of the night passes here too (after the game's own handling; nothing here can break it) */
{
  const f0 = fxHook;
  fxHook = e => { f0(e); try { achEv(e) } catch (err) { if (!achEv.warned) { achEv.warned = 1; console.warn('achievements:', err && err.message) } } };
}

/* ---------- outside the woods: your look and name, friends, sharing (once a second, cheap) ---------- */
function achMenu() {
  try {
    const ap = JSON.stringify(ME.ap || {}), nm = ME.name || '';
    const was = store.get('achap', null), wasN = store.get('achnm', null);
    if (was == null) store.set('achap', ap); else if (was != ap && G.phase == 'menu') {
      achGet('l_look'); store.set('achap', ap);
      /* a feat raised to the top by the player (the look a new player is dealt can have one there already: that is not theirs) */
      let W = {}; try { W = JSON.parse(was) || {} } catch (e) {}
      const A = ME.ap || {};
      if (['sp', 'str', 'ey', 'tg', 'sta', 'ft'].some(k => A[k] >= 5 && !(W[k] >= 5))) achGet('l_feat');
    }
    if (wasN == null) store.set('achnm', nm); else if (wasN != nm && nm) { achGet('l_name'); store.set('achnm', nm) }
    if (typeof FR != 'undefined' && FR.fr) { const n = FR.fr.length; achBest('friends', n); if (n) achGet('so_friend') }
  } catch (e) {}
}
setInterval(achMenu, 1000);
for (const id of ['bShare', 'pcShare', 'bShareG', 'bFrShare']) { const b = $(id); if (b) b.addEventListener('click', () => achGet('so_share')) }
/* counters that were already reached (an achievement added to the table after the counter passed it) */
setTimeout(() => { for (const k of Object.keys(ACHS.c)) achCheck(k); achCheck('ach') }, 3000);
