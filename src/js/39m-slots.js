/* ===== What you carry, and where: hands, back, belt (docs/work/slots.md; owner messages 241, 242, 318 to 324) =====
   One place for the truth, for everybody: players, AI people, the host and every guest's page.
   - e.tool   what is in the hands; e.lt the light in the other one
   - e.back   one long thing across the back
   - the belt has BELT_N loops, one kind of thing to a loop:
       to pull out      e.hip [{k, ...}] revolver, knife, flashlight, heat decoy; e.pk.fg the flare gun (its shells); e.pk.hf flares;
                        e.pk.fkit the fire kit (its fires): out in the hand only while it is used (54d), and its loop stays kept for it
       for when hurt    e.pk.med, e.pk.tq: they wait there until somebody bleeds, and are never among the things to pull out
   - e.pk.walkie  a walkie-talkie, clipped to the chest: no loop, never in the hands (39o)
   - e.wt     the main weapon while something else has the hands: it hangs on the body and comes back by itself (settle)
   - .o on a thing in the hand: it came off the belt, and its loop is kept for it
   - e.fh     the flare gun or a burning flare in the hand (54c), in front of e.tool
   Only the host decides (hunterStep); the wire carries hp (e.hip) and wt beside what it always did (70-net). */
const BELT_N = 5;
/* what goes across the back, and what hangs in a loop of the belt. Two rifles are never carried (GUN1) */
const LONGT = {shotgun: 1, axe: 1, fork: 1, spear: 1, bar: 1, bat: 1, machete: 1, lmg: 1}, SMALLT = {revolver: 1, knife: 1, flash: 1, decoy: 1, map: 1}, GUN1 = {shotgun: 1, lmg: 1};
/* a stick or a stone: no weapon to keep a place for. Picked up beside a main weapon it is for the moment (.o), and that hangs meanwhile; with
   nothing better it is what they have, and waits like one while something off the belt is out */
const JUNKT = {stick: 1, rock: 1};
/* the things to pull out, in the order they are always shown. On the wire (I.sh) a number: 1 is a plain press of Belt, 2 the first of these */
const OUTK = ['revolver', 'flash', 'flaregun', 'knife', 'decoy', 'flare', 'map', 'fkit'];   // (new ones go at the end: the numbers already handed out stay)
const beltCode = k => OUTK.indexOf(k) + 2;
const hipOf = e => e.hip || (e.hip = []);
const hipAt = (e, k) => hipOf(e).findIndex(t => t.k == k);
/* how many loops are taken */
function loopsOf(e) {
  const p = pkOf(e); return (p.med > 0) + (p.tq > 0) + (p.fkit > 0) + fgHas(e) + (hfN(e) > 0) + hipOf(e).length + (e.tool && e.tool.o && SMALLT[e.tool.k] ? 1 : 0) + (e.lt && e.lt.o ? 1 : 0);
}
/* the main weapon, in the hands or waiting; a stick or a stone is none, and nor is what came off the belt */
const mainOf = e => [e.wt, e.tool].find(t => t && !t.o && !JUNKT[t.k]) || null;
/* everything on the belt to pull out, also what is out of its loop just now */
function beltList(e) {
  if (e.mon || !e.pk) return [];
  return OUTK.filter(k => k == 'flaregun' ? fgHas(e) : k == 'flare' ? hfN(e) > 0 || e.fh && e.fh.k == 'flare' : k == 'fkit' ? kitN(e) > 0 || e.tool && e.tool.o && e.tool.k == 'fkit' : hipAt(e, k) >= 0 || e.tool && e.tool.o && e.tool.k == k || k == 'flash' && e.lt && e.lt.o);
}
/* where a thing of kind k is: 'tool', 'wt', 'back', 'lt', the number of its place in e.hip, or null */
function whereIs(e, k) {
  for (const s of ['tool', 'wt', 'back', 'lt']) if (e[s] && (typeof k == 'string' ? e[s].k == k : k[e[s].k])) return s;
  const i = hipOf(e).findIndex(t => typeof k == 'string' ? t.k == k : k[t.k]); return i < 0 ? null : i;
}
const atPlace = (e, s) => typeof s == 'number' ? hipOf(e)[s] : e[s];

/* ---------- the moves everything is made of ---------- */
/* something small into its loop */
function toHip(e, t) { delete t.o; if (t.k == 'flash') t.lit = 0; hipOf(e).push(t); pkOf(e).l = t.k }
/* the main weapon comes back into empty hands. A long one waits as long as the other hand has a light; without two arms it
   goes on the back, or it falls */
function settle(e) {
  const w = e.wt, t = e.tool;
  if (t && TWO[t.k] && arms(e) < 2) { if (e.back) dropItem(e, 'tool'); else { e.tool = null; e.back = t } }
  if (w && !e.tool && arms(e)) {
    if (TWO[w.k] && arms(e) < 2) { e.wt = null; if (!e.back) e.back = w; else { e.tool = w; dropItem(e, 'tool') } }
    else if (!e.lt || !TWO[w.k] && arms(e) > 1) { e.wt = null; e.tool = w }
  }
  refreshHold(e);
}
/* what came off the belt goes back there (a stick or a stone falls) */
function toolAway(e) {
  const t = e.tool; if (!t) return;
  if (t.k == 'fkit') { e.tool = null; settle(e); return }   // the fire kit goes back into its pouch (54d)
  if (SMALLT[t.k] && (t.o || loopsOf(e) < BELT_N)) { e.tool = null; toHip(e, t) } else dropItem(e, 'tool');
  settle(e);
}
/* an unlit flare goes back into its pocket; a burning flare cannot be put away: it falls and burns on */
function fhOff(e) {
  if (!e.fh) return;
  if (e.fh.k == 'flare') { if (!e.fh.lit && hfN(e) < HFL.max) { e.pk.hf = hfN(e) + 1; fhAway(e) } else dropItem(e, 'fh') }
  else fhAway(e);
}
/* the light out of the hand: a flashlight into its loop, a torch to the ground */
function ltAway(e) {
  const t = e.lt; if (!t) return;
  if (t.k == 'flash' && (t.o || loopsOf(e) < BELT_N)) { e.lt = null; toHip(e, t) } else dropItem(e, 'lt');
  settle(e);
}
/* hands free of whatever the belt or the ground lent them: only the main weapon is left in them */
function handsBack(e) { fhOff(e); if (e.tool && e.tool.o) toolAway(e) }

/* ---------- Belt ---------- */
/* hands that can do any of this now. Swimming they are busy; held, down and climbing over something nobody gets here */
const slotsFree = e => canUse(e) && !e.wsw && !e.act && !e.use && !e.anim && !e.brb && !e.ov;
/* what Belt would do now, code as on the wire: {k, away: it goes back to its loop} or null */
function beltPlan(e, code = 1) {
  if (e.mon || !e.pk || !arms(e)) return null;
  const L = beltList(e), t = e.tool, isOut = k => e.fh ? e.fh.k == k : t && t.o && t.k == k || k == 'flash' && e.lt && e.lt.o;
  /* the belt item that is out in the hands just now (not the main weapon hanging on the body) */
  const cur = e.fh ? e.fh.k : t && t.o && (SMALLT[t.k] || t.k == 'fkit') ? t.k : e.lt && e.lt.o ? 'flash' : !t && e.wt && e.lt && e.lt.o ? 'flash' : null;
  if (code > 1) {
    const k = OUTK[code - 2]; if (!k) return null;
    if (isOut(k)) return {k, away: 1};
    if (L.includes(k)) return {k};
    /* (one that is a main weapon, or a light taken up, goes there too) */
    return (t && t.k == k && SMALLT[k] || k == 'flash' && e.lt && e.lt.k == k) && loopsOf(e) < BELT_N ? {k, away: 1} : null;
  }
  /* one plain press of Belt steps through every belt item in turn: with one out, the next one comes out
     (the one out goes back in its loop first); if it is the only one, it goes away and the main weapon returns. */
  if (cur) {
    const i = L.indexOf(cur), n = L.length;
    if (n > 1) for (let q = 1; q < n; q++) { const k = L[(i + q + n) % n]; if (k && k != cur) return {k, swap: 1} }
    return {k: cur, away: 1};
  }
  if (!L.length) return e.lt && e.lt.k == 'flash' && (e.lt.o || loopsOf(e) < BELT_N) ? {k: 'flash', away: 1} : t && SMALLT[t.k] && loopsOf(e) < BELT_N ? {k: t.k, away: 1} : null;
  /* nothing out of the belt yet: the first thing there is */
  return {k: L[0]};
}
function beltAway(e, k) {
  if (e.fh && e.fh.k == k) fhOff(e);
  else if (k == 'fkit') { if (e.tool && e.tool.k == 'fkit') { e.tool = null; settle(e) } }
  else if (e.tool && e.tool.k == k) toolAway(e);
  else if (k == 'flash') ltAway(e);
  else if (e.lt && e.lt.k == k) ltAway(e);
  settle(e);
}
function beltDo(e, code) {
  const P = beltPlan(e, code); if (!P) return false; const k = P.k;
  if (P.away) { beltAway(e, k); emit('snd', {n: 'cloth', p: e.pos, id: e.id}); return true; }
  /* switching straight from one belt item to the next: put the old one back first */
  if (P.swap) { const cur = e.fh ? e.fh.k : e.tool && e.tool.o && (SMALLT[e.tool.k] || e.tool.k == 'fkit') ? e.tool.k : e.lt && e.lt.o ? 'flash' : null; if (cur) beltAway(e, cur); }
  const one = arms(e) < 2; handsBack(e);
  if (k == 'flare') {
    /* pulled out unlit: it only burns when it is used (54c fhAttack) */
    if (hfN(e) < 1) return false;
    if (one && e.lt) ltAway(e);
    e.pk.hf--; e.fh = {id: G.nid++, k: 'flare', fuel: HFL.T, lit: 0, o: 1}; e.fgT = 0; e.pk.u = k;
  } else if (k == 'flash') {
    if (e.lt) ltAway(e);
    const it = hipOf(e).splice(hipAt(e, k), 1)[0]; if (!it) return false; it.o = 1; it.lit = 1; e.lt = it; e.pk.u = k;
    if (e.tool && (one || TWO[e.tool.k])) { e.wt = e.tool; e.tool = null }
  } else if (k == 'fkit') {
    /* the tin stays in its pouch; it is in the hand only while it is used (54d), and what was in the hand waits */
    if (kitN(e) < 1) return false;
    if (one && e.lt) ltAway(e);
    if (e.tool) { e.wt = e.tool; e.tool = null }
    e.tool = {id: G.nid++, k: 'fkit', o: 1}; e.pk.u = k;
  } else {
    if (one && e.lt) ltAway(e);
    if (k == 'flaregun') { e.fh = {k}; e.fgT = 0; e.pk.u = k }
    else { const it = hipOf(e).splice(hipAt(e, k), 1)[0]; if (!it) return false; if (e.tool) e.wt = e.tool; it.o = 1; e.tool = it; e.pk.u = k }
  }
  e.cd = max(e.cd || 0, .25); e.rl = 0; refreshHold(e);
  /* tell this player what is in their hands now (85-fx-camera-input 'hand') */
  emit('hand', {id: e.id, k: (inHand(e) || e.lt || {}).k || ''});
  if (k != 'flare') emit('snd', {n: 'pick', p: e.pos, id: e.id});
  return true;
}

/* ---------- Back ---------- */
/* what Back would do now: {in: what comes to the hands, out: what goes on the back, small: ... or to the belt, drop: what is let go} or null */
function backPlan(e) {
  if (e.mon || !arms(e)) return null;
  const B = e.back, M = mainOf(e), lent = e.fh || e.tool && e.tool.o || e.wt && !e.tool;
  if (lent && M) return {in: M, m: 1};
  if (lent && e.wt) return {in: e.wt, m: 1};
  if (B) {
    if (TWO[B.k] && arms(e) < 2) return null;
    const o = {in: B}; if (M) LONGT[M.k] ? o.out = M : loopsOf(e) < BELT_N && SMALLT[M.k] ? o.small = M : o.drop = M;
    return o;
  }
  if (!M) return e.fh && e.fh.k == 'flaregun' ? {small: e.fh, m: 1} : e.tool && e.tool.o ? {small: e.tool, m: 1} : null;
  return LONGT[M.k] ? {out: M} : SMALLT[M.k] && loopsOf(e) < BELT_N ? {small: M} : null;
}
function backDo(e) {
  const P = backPlan(e); if (!P) return false;
  handsBack(e);
  if (P.m) { if (e.wt && !e.tool && e.lt) ltAway(e) }
  else {
    const M = e.tool; e.back = null; if (P.in) { e.tool = null; if (P.out) e.back = M; else if (P.small) toHip(e, M); else if (M) { e.tool = M; dropItem(e, 'tool') } } else { e.tool = null; if (P.out) e.back = M; else toHip(e, M) }
    if (P.in) { e.tool = P.in; if (e.lt && (TWO[P.in.k] || arms(e) < 2)) ltAway(e) }
  }
  settle(e); e.cd = max(e.cd || 0, .3); e.rl = 0; emit('snd', {n: P.in ? 'pick' : 'cloth', p: e.pos, id: e.id}); return true;
}

/* ---------- the two buttons (40-sim miscKeys) ---------- */
const SLOT_T = {back: .62, belt: .44};
/* I.sb: Back. I.sh: Belt, with the code of a thing (or 1). I.fk and I.hk: the flare keys of a page from before */
function slotKeys(e, I) {
  if (e.mon) return;
  const c = I.sh | 0 || (I.fk ? beltCode('flaregun') : I.hk ? beltCode('flare') : 0), b = I.sb, hk = I.hk; I.sb = I.sh = I.fk = I.hk = 0;
  /* (the flare key of old throws the one that burns) */
  if (hk && e.fh && e.fh.k == 'flare') { if (e.cd <= 0 && slotsFree(e)) throwTool(e); return }
  if (b || c) { const q = b ? 0 : c; if (!slotStart(e, q)) { /* a press during a shot or another short action in a standing walk is kept for a moment: the hands are busy only for a blink (never while down, held or crawling) */ if (e.state == 'ok' && canUse(e) && (e.anim || e.act || e.use || e.brb || e.ov) && (b || beltPlan(e, q))) e.slQ = { c: q, t: G.t } } }
}
/* the reach over the shoulder or down to the hip; the thing changes half way through it (40-sim useStep). c 0: the back */
function slotStart(e, c) {
  if (!slotsFree(e) || !(c ? beltPlan(e, c) : backPlan(e))) return false;
  e.act = {k: 'swap', c, sl: c ? 'belt' : 'back', t: 0, len: c ? SLOT_T.belt : SLOT_T.back, w: okL(e, 1) ? 1 : 0}; e.aim = false;
  emit('snd', {n: 'cloth', p: e.pos, id: e.id, v: .6}); return true;
}
/* something done with the hands that slows the legs and holds the body where it is turned: all but this reach (40-sim, 40b-aim-turn) */
const stillAct = e => e.act && e.act.k != 'swap';
const slotDo = (e, A) => A.c ? beltDo(e, A.c) : backDo(e);
/* where the hand goes meanwhile, from the chest: [side, up, forward] (11-rig) */
const slotReach = (sl, sg) => sl == 'back' ? [sg * .13, .24, -.13] : [sg * .23, -.52, .05];

/* every step of somebody alive (40-sim hunterStep), before anything else: what waits comes back when the hands are empty, however that
   came about, and what an older night has in the hands is put where it belongs (e.old: 70-net unpack) */
function slotsStep(e) {
  const t = e.tool;
  /* swimming takes both arms: a long thing goes on the back by itself, if there is room (else it slips away now and then: 46-water-body) */
  if (e.wsw && t && TWO[t.k] && !e.back && !e.act && !e.use) { e.tool = null; e.back = t; refreshHold(e); emit('snd', {n: 'cloth', p: e.pos, id: e.id}) }
  if (e.ai) slotAI(e);
  if (e.old) { e.old = 0; slotsOld(e) }
  if (e.slQ) { if (e.state != 'ok' || G.t - e.slQ.t > .8) e.slQ = null; else if (slotsFree(e)) { const q = e.slQ.c; e.slQ = null; slotStart(e, q) } }
  if ((e.wt && !e.tool || e.tool && TWO[e.tool.k] && arms(e) < 2) && !e.act && !e.use && !e.anim && (e.state == 'ok' || e.state == 'crawl')) settle(e);
}
/* a night or a page from before the belt: a decoy, a tourniquet in the hands (and a flare gun without its loop) */
function slotsOld(e) {
  if (e.mon) return e; const t = e.tool, p = pkOf(e);
  if (t && t.k == 'tq') { e.tool = null; if (pkTq(e) < PK_MAX.tq && (pkTq(e) || loopsOf(e) < BELT_N)) p.tq = pkTq(e) + 1; else { e.tool = t; dropItem(e, 'tool') } }
  else if (t && t.k == 'decoy') { if (hipAt(e, 'decoy') < 0 && loopsOf(e) < BELT_N) { e.tool = null; toHip(e, t) } else t.o = 1 }
  settle(e); return e;
}

/* ---------- taking something up ----------
   takePlan says where a thing would go and what would be left lying where it lay; the prompt says it (takeSay), takeItem does it and
   the AI asks it. null: it is of no use to them, and is not offered.
   {to: 'tool' | 'back' | 'lt' | 'fh' | 'belt' | 'load' | 'head' | 'amr' | a number in e.hip, out: [places whose things are left there], away: what is
   in the way goes to its own place first} */
function beltVictim(e) {
  const p = pkOf(e), l = p.l, H = hipOf(e);
  if (l == 'flare' && hfN(e) > 0 || l == 'flaregun' && fgHas(e)) return l;
  const i = hipAt(e, l); if (i >= 0) return i;
  return H.length ? H.length - 1 : hfN(e) > 0 ? 'flare' : fgHas(e) ? 'flaregun' : e.tool && e.tool.o ? 'tool' : e.lt && e.lt.o ? 'lt' : null;
}
function takePlan(e, it) {
  const k = it.k, p = pkOf(e), one = arms(e) < 2, M = mainOf(e), room = loopsOf(e) < BELT_N;
  if (k == 'armor') return armWants(e, it) ? {to: 'amr', out: e.amr ? ['amr'] : []} : null;
  if (HEADK[k]) return {to: 'head', out: e[HEADK[k]] ? [HEADK[k]] : []};
  if (k == 'fshell' ? flareFull(e, it) : AMMO_FOR[k] && beltFull(e, it)) return null;
  if (k == 'fshell' || AMMO_FOR[k]) return {to: 'load', out: []};
  if (k == 'flare' && it.lit) return {to: 'fh', out: []};
  const belt = has => { if (has || room) return {to: 'belt', out: []}; const v = beltVictim(e); return v == null ? null : {to: 'belt', out: [v]} };
  if (k == 'med') return p.med >= PK_MAX.med ? null : belt(p.med > 0);
  if (k == 'tq') return pkTq(e) >= PK_MAX.tq ? null : belt(pkTq(e) > 0);
  if (k == 'fkit') return kitFull(e) ? null : belt(kitN(e) > 0);
  if (k == 'walkie') return p.walkie ? null : belt(1);
  if (k == 'flare') return !(it.fuel > 0) || hfN(e) >= HFL.max ? null : belt(hfN(e) > 0);
  if (k == 'flaregun') return fgHas(e) ? it.ammo > 0 && fgN(e) < FLG.max ? {to: 'load', out: []} : null : belt(0);
  const w = whereIs(e, GUN1[k] ? GUN1 : k), mine = w == null ? null : atPlace(e, w);
  if (k == 'map') return mine ? null : !M && !(one && e.lt) ? {to: 'tool', out: []} : belt(0);
  if (k == 'decoy') return mine ? null : belt(0);
  if (k == 'flash') {
    if (mine) return it.fuel > (mine.fuel ?? 0) + 30 ? {to: w, out: [w], same: 1} : null;
    /* a free hand takes it, and it is light at once; else it goes to its loop */
    return !e.lt && !(M && (one || TWO[M.k])) && !(e.tool && one) ? {to: 'lt', out: []} : belt(0);
  }
  if (k == 'torch') {
    if (M && (one || TWO[M.k])) return SMALLT[M.k] && room ? {to: 'lt', out: [], put: 'hip'} : LONGT[M.k] && !e.back ? {to: 'lt', out: [], put: 'back'} : {to: 'lt', out: [e.wt ? 'wt' : 'tool']};
    return {to: 'lt', out: e.lt && e.lt.k == 'torch' ? ['lt'] : []};
  }
  if (JUNKT[k]) return {to: 'tool', out: [], junk: 1};
  /* a gun you have already: the better loaded one, in the same place. A second one of anything small is of no use */
  if (mine && (GUN1[k] || k == 'revolver')) return k == mine.k && !(it.ammo > (mine.ammo | 0)) || k == 'lmg' && one ? null : one && TWO[k] && w != 'back' ? null : {to: w, out: [w], same: 1};
  if (SMALLT[k]) return mine ? null : !M && !(one && e.lt) ? {to: 'tool', out: []} : belt(0);
  if (one && TWO[k]) return !e.back && k != 'lmg' ? {to: 'back', out: []} : null;
  const lt = e.lt && (TWO[k] || one), O = e.lt && e.lt.k == 'torch' ? ['lt'] : [];
  if (!M && !lt) return {to: 'tool', out: []};
  if (!e.back) return {to: 'back', out: []};
  if (!M) return {to: 'tool', out: O};
  if (M.k == k) return null;
  return SMALLT[M.k] && room ? {to: 'tool', out: lt ? O : [], put: 'hip'} : {to: 'tool', out: [e.wt ? 'wt' : 'tool', ...(lt ? O : [])]};
}
/* a thing that is given up for another lies where that one lay */
function layAt(e, s, at) {
  let L;
  if (s == 'flaregun') { L = [{id: G.nid++, k: s, ammo: fgN(e)}]; if (e.fh && e.fh.k == s) fhAway(e); delete e.pk.fg }
  else if (s == 'flare') { L = [...Array(hfN(e))].map(() => ({id: G.nid++, k: s, fuel: HFL.T, lit: 0})); e.pk.hf = 0 }
  else if (typeof s == 'number') L = hipOf(e).splice(s, 1);
  else { L = [e[s]]; e[s] = null }
  L.forEach((t, i) => { if (!t) return; delete t.o; if (t.k == 'flash') t.lit = 0; const a = (at.yaw || 0) + i * 1.3; t.d = norm([sin(a), .02, cos(a)]); t.yaw = a; t.lean = 0; t.p = add(at.p, [i * .05, .07 + i * .03, 0]); t.v = [0, .15, 0]; t.w = .4; launchItem(t, e.id) });
}
/* it is theirs: out of the woods and into its place (40-sim doUse, 52-ask) */
function takeItem(e, it) {
  const P = takePlan(e, it); if (!P) return false;
  const at = {p: it.p ? [...it.p] : add(e.pos, [0, .5, 0]), yaw: it.yaw}, k = it.k, p = pkOf(e);
  G.items = G.items.filter(x => x !== it); G.dirty.set(it.id, null); it.fly = 0; it.lean = 0; it.q = null; it.stuck = 0; delete it.o; delete it.thr;
  if (P.to == 'head') { for (const s of P.out) layAt(e, s, at); if (HEADK[k] == 'nvg') { it.up = 1; delete it.hv } else delete it.up; e[HEADK[k]] = it }
  else if (P.to == 'amr') { for (const s of P.out) layAt(e, s, at); it.a = it.a || [...ARM_FULL]; e.amr = it; emit('snd', {n: 'clang', p: e.pos, id: e.id, v: .5}) }
  else if (P.to == 'load') { if (k == 'flaregun') { const n = min(it.ammo, FLG.max - fgN(e)); p.fg = fgN(e) + n; it.ammo -= n; G.items.push(it); G.dirty.set(it.id, it); emit('snd', {n: 'load', p: e.pos, id: e.id}) } else beltTake(e, it) }
  else if (P.to == 'fh') { handsBack(e); if (e.lt && arms(e) < 2) ltAway(e); e.fh = it; e.fgT = 0 }
  else if (P.same) { const m = atPlace(e, P.to), o = m.o, l = m.lit; layAt(e, P.to, at); if (o) it.o = o; if (k == 'flash') it.lit = l; if (typeof P.to == 'number') hipOf(e).splice(P.to, 0, it); else e[P.to] = it }
  else {
    for (const s of P.out) layAt(e, s, at);
    if (P.to == 'belt') { if (k == 'med') p.med = (p.med | 0) + 1; else if (k == 'tq') p.tq = pkTq(e) + 1; else if (k == 'fkit') kitTakes(e, it); else if (k == 'walkie') p.walkie = 1; else { if (k == 'flare') p.hf = hfN(e) + 1; else if (k == 'flaregun') p.fg = it.ammo ?? 0; else toHip(e, it); p.l = k } }
    else if (P.to == 'back') e.back = it;
    else {
      if (P.to == 'tool') { if (P.junk) { fhOff(e); if (e.tool && (e.tool.o || JUNKT[e.tool.k])) toolAway(e); if (e.tool) { e.wt = e.tool; e.tool = null } } else handsBack(e) }
      else if (e.fh && arms(e) < 2) fhOff(e);
      if (P.put) { const s = e.wt ? 'wt' : 'tool', M = e[s]; if (M) { e[s] = null; P.put == 'back' ? e.back = M : toHip(e, M) } }
      if (P.to == 'lt') { if (e.lt) ltAway(e); if (arms(e) < 2 && e.tool) toolAway(e); e.lt = it; if (k == 'flash') it.lit = 1 }
      else { if (e.lt && (TWO[k] || arms(e) < 2)) ltAway(e); if (e.tool) toolAway(e); if (P.junk && e.wt) it.o = 1; e.tool = it }
    }
  }
  settle(e); if (P.to != 'load') emit('snd', {n: 'pick', p: e.pos}); return true;
}
/* what the prompt says: what is picked up, and what is dropped for it (owner: "pick up this, drop that") */
function takeSay(e, it, P) {
  const n = NAMES[it.k] + (it.ammo > 0 && it.k != 'flaregun' ? ' (' + it.ammo + ')' : it.ammo === 0 ? ' (empty)' : ''), b = takeTxt(it);
  const nameAt = o => { const m = typeof o == 'string' && OUTK.includes(o) ? o : (atPlace(e, o) || {}).k; return m ? NAMES[m] || m : '' };
  const drops = (places) => [...new Set(places.map(nameAt).filter(Boolean))];
  if (P.to == 'head') {
    const w = e[HEADK[it.k]]; if (w && w.k == it.k) return 'You already have ' + (it.k == 'helm' ? 'a helmet' : NAMES[it.k]);
    const d = w ? drops([HEADK[it.k]]) : [];
    return d.length ? 'Pick up ' + n + ', drop ' + d.join(' and ') : b || 'Pick up ' + n;
  }
  if (P.to == 'load') return it.k == 'flaregun' ? 'Load the flare gun' : b;
  const d = P.out.length ? drops(P.out) : [];
  return d.length ? 'Pick up ' + n + ', drop ' + d.join(' and ') : b || 'Pick up ' + n;
}

/* ---------- losing things ---------- */
/* a hand is hurt or gone (40-sim breakLimb, wound): what it held falls, and what takes two of them; what hangs or is in a loop stays */
function handLost(e, i) {
  const r = (e.hold[i] || 0).r;
  if (r == 'light') dropItem(e, 'lt');
  if (r == 'tool' || r == 'off' || !arms(e)) { if (e.fh) fhOff(e); else if (e.tool) dropItem(e, 'tool') }
  if (!arms(e) && e.lt) dropItem(e, 'lt');
}
/* a thing off the back or the belt falls from there */
function slotDrop(e, s, v) {
  let t;
  if (s == 'back' || s == 'wt') { t = e[s]; e[s] = null } else if (typeof s == 'number') t = hipOf(e).splice(s, 1)[0]; else t = s;
  if (!t) return null; delete t.o; const W = e.rig && e.rig.w, at = s == 'back' && W && W.che ? W.che : W && W.pel ? W.pel : add(e.pos, [0, .9, 0]), a = random() * TAU;
  if (t.k == 'flash') t.lit = 0;
  t.p = madd([...at], [sin(a), 0, cos(a)], .16); t.d = norm([cos(a), .2, -sin(a)]); t.lean = 0; t.v = v || [e.vel[0] * .6 + sin(a) * .8, .4, e.vel[2] * .6 + cos(a) * .8]; t.w = 1.2;
  launchItem(t, e.id); return t;
}
/* the dead leave everything they had, wherever it was, with its true count: whoever finds it can take it (owner message 147; 40-sim killH, 55e coldDie, 94c) */
function slotsLeave(e) {
  if (e.mon) return; const p = pkOf(e), a0 = random() * TAU; let n = 0;
  /* they roll out all round, so that each can be seen and none lies on another */
  const out = () => { const a = a0 + n++ * 2.4, q = 1.3 + (n % 3) * .35; return [e.vel[0] * .6 + sin(a) * q, .6, e.vel[2] * .6 + cos(a) * q] };
  if (e.fh) fhOff(e);
  if (e.tool && e.tool.k == 'fkit') e.tool = null;   // the tin goes with its pouch (54d)
  for (const s of ['tool', 'lt']) if (e[s]) { if (e[s].k == 'flash') e[s].lit = e[s].lit ? 1 : 0; dropItem(e, s) }
  for (const s of ['wt', 'back']) if (e[s]) slotDrop(e, s, out());
  while (hipOf(e).length) slotDrop(e, 0, out());
  if (fgHas(e)) { slotDrop(e, {id: G.nid++, k: 'flaregun', ammo: fgN(e)}, out()); delete p.fg }
  for (; p.hf > 0; p.hf--) slotDrop(e, {id: G.nid++, k: 'flare', fuel: HFL.T, lit: 0}, out());
  for (; p.med > 0; p.med--) slotDrop(e, {id: G.nid++, k: 'med'}, out());
  for (; p.tq > 0; p.tq--) slotDrop(e, {id: G.nid++, k: 'tq'}, out());
  if (p.walkie) wkDrop(e, out());
  /* the tin with the fires left in it, loose rounds and shells (an older night's), and what was on the head */
  for (const [c, k] of [['fkit', 'fkit'], ['rv', 'rounds'], ['sg', 'shells']]) if (p[c] > 0) { slotDrop(e, {id: G.nid++, k, n: p[c]}, out()); p[c] = 0 }
  for (const s of ['nvg', 'helm', 'amr']) if (e[s]) { delete e[s].up; dropItem(e, s) }
  refreshHold(e);
}
/* a hard blow of the creature tears loose what hangs on the back or the belt, now and then (46c) */
function slotTorn(e, dir) {
  const v = [dir[0] * 3.5, 2.6, dir[2] * 3.5], H = hipOf(e);
  if (e.back && random() < .22) return slotDrop(e, 'back', v);
  if (e.pk && e.pk.walkie && random() < .1) return wkDrop(e, v);
  if (H.length && random() < .15) return slotDrop(e, floor(random() * H.length), v);
}

/* ---------- AI people ----------
   The same rules and the same two moves. How good a thing is to fight with does not depend on where it hangs, so nobody ever swaps back
   and forth: the best one is in the hands when the creature is about, and stays there. */
const FIGHT = {lmg: 11, shotgun: 9, revolver: 8, axe: 6, fork: 6, spear: 6, machete: 5.4, bat: 4.4, bar: 4.2, knife: 3.4, stick: 2.5, rock: 1.5};
const fightVal = t => !t ? 0 : GUNS[t.k] && !(t.ammo > 0) ? 3 : FIGHT[t.k] || 0;
/* the best weapon anywhere on them */
const bestOn = e => max(fightVal(e.tool), fightVal(e.wt), fightVal(e.back), ...hipOf(e).map(fightVal), 0);
function slotAI(e) {
  const A = e.ai; if (!A || e.human || !slotsFree(e) || A.fgo || (A.slT || 0) > G.t) return; A.slT = G.t + .3;
  if (e.fh) { if (e.fh.k == 'flaregun') slotStart(e, 1); return }
  const t = e.tool, h = fightVal(t), near = A.mad || A.threat && G.t - A.threat.t < 3 && dist(A.threat.p, e.pos) < 45;
  /* what waits is better than what is out (a stone, the decoy when the creature comes, a flashlight with the rifle on its strap) */
  if (e.wt && near && fightVal(e.wt) > h) { slotStart(e, 0); return }
  if (t && t.k == 'decoy') { if (near) slotStart(e, 1); return }
  const b = e.back && !(TWO[e.back.k] && (arms(e) < 2 || e.lt && !near)) ? fightVal(e.back) : 0;
  let hb = 0, hk = null; for (const t of hipOf(e)) if (fightVal(t) > hb && (t.ammo > 0 || !(fightVal(e.wt) > fightVal(t)))) { hb = fightVal(t); hk = t.k }
  /* with nothing about, only a thing that is better in every way is taken in hand (just found, both hands free) */
  if (max(b, hb) < h + (near ? .7 : 1.5)) {
    /* a light off the belt when theirs is out and the hands have room for it */
    if (!near && !(A.hide > 0) && hipAt(e, 'flash') >= 0 && !(e.lt && e.lt.lit) && arms(e) == 2 && !(e.tool && TWO[e.tool.k]) && !e.wt) slotStart(e, beltCode('flash'));
    return;
  }
  slotStart(e, b >= hb ? 0 : beltCode(hk));
}
