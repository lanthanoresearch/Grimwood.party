/* ===== What you carry, and where (owner messages 241, 242; docs/work/slots.md) =====
   "Don't make it where you can pick up like 2 rifles or whatever. You should trade the rifles you have in your hands. You
   can put other stuff on your back that you're not going to be actively using ... have it where you have a certain number
   of slots."
   - e.tool, e.lt   the two hands (a long thing takes both)
   - e.back         one long thing across the back
   - e.hip          one small thing at the belt
   - e.pk           pouches: first-aid kits, tourniquets, flares. They never take a hand until they are used.
   Taking something up puts what is in the way in its own free slot by itself, a long thing on the back and a small one at
   the belt. No free slot: it is traded, and lies at your feet. Two rifles, or two of the same thing, are always traded;
   a second revolver is the one exception, one in the hand and one at the belt. */
const BACK_OK = {shotgun: 1, axe: 1, fork: 1, spear: 1, bar: 1, bat: 1};
const HIP_OK = {revolver: 1, knife: 1, machete: 1, stick: 1, rock: 1, decoy: 1, flash: 1};
/* only one of these on a person, wherever it is */
const LONG_GUN = {shotgun: 1, lmg: 1};
const SLOT_N = {back: 'back', hip: 'belt'};
const slotFits = (k, s) => !!(s == 'back' ? BACK_OK : HIP_OK)[k];
const slotOf = k => BACK_OK[k] ? 'back' : HIP_OK[k] ? 'hip' : null;

/* the slot whose thing a new one of kind k takes the place of (two rifles, two of a kind), or null */
function tradeSlot(e, k) {
  for (const s of ['tool', 'back', 'hip']) {
    const t = e[s]; if (!t) continue;
    if (LONG_GUN[k] ? LONG_GUN[t.k] : t.k == k && k != 'revolver' && !LIGHTK[k]) return s;
  }
  return k == 'revolver' && e.tool && e.tool.k == k && e.hip && e.hip.k == k ? 'tool' : null;
}
/* a thing out of the back or the belt falls from there, not from the hand */
function slotDrop(e, s) {
  const it = dropItem(e, s), W = e.rig && e.rig.w;
  if (it && (s == 'back' || s == 'hip') && W && W.pel) it.p = s == 'back' && W.che ? madd([...W.che], W.fw || [0, 0, 1], -.3) : [...W.pel];
  return it;
}
/* put what is in slot s of the hands (tool, lt) away; false when there is no place for it */
function slotStow(e, s) {
  const t = e[s]; if (!t) return true;
  const to = slotOf(t.k); if (!to || e[to]) return false;
  if (t.k == 'flash') t.lit = 0;
  e[to] = t; e[s] = null; return true;
}
const slotFree = (e, s) => { slotStow(e, s) || slotDrop(e, s) };
/* room in the hands for something of kind k (40-sim takeItem): the rest is put away or traded */
function slotRoom(e, k) {
  const tr = tradeSlot(e, k); if (tr) slotDrop(e, tr);
  const two = TWO[k] || arms(e) < 2;
  if (LIGHTK[k]) { if (e.lt) slotFree(e, 'lt'); if (e.tool && (TWO[e.tool.k] || arms(e) < 2)) slotFree(e, 'tool') }
  else { if (e.tool) slotFree(e, 'tool'); if (e.lt && two) slotFree(e, 'lt') }
}
/* what the Back or the Belt button would do now: {in: what comes to the hand, out: what goes there, drop: what falls}, or null */
function slotPlan(e, s) {
  if (e.mon || !arms(e) || e.state != 'ok' && !(e.state == 'crawl' && s == 'hip')) return null;
  const x = e[s], t = e.tool;
  if (!x) {
    if (t && slotFits(t.k, s)) return {out: t};
    return s == 'hip' && !t && e.lt && e.lt.k == 'flash' ? {out: e.lt, lt: 1} : null;
  }
  if (TWO[x.k] && arms(e) < 2) return null;   // one arm does not lift it off
  if (LIGHTK[x.k]) return {in: x, out: e.lt && slotFits(e.lt.k, s) ? e.lt : null, lt: 1, drop: e.lt && !slotFits(e.lt.k, s) ? e.lt : null};
  const o = t && slotFits(t.k, s) ? t : null, other = s == 'back' ? 'hip' : 'back';
  return {in: x, out: o, drop: t && !o && !(slotFits(t.k, other) && !e[other]) ? t : null};
}
/* the move itself, half way through the reach (40-sim useStep) */
function slotSwap(e, s) {
  const p = slotPlan(e, s); if (!p) return false;
  if (e.fh) { if (e.fh.k == 'flare') dropItem(e, 'fh'); else fhAway(e) }
  const h = p.lt ? 'lt' : 'tool', x = e[s];
  e[s] = null;
  if (p.out) { e[s] = p.out; e[h] = null; if (p.out.k == 'flash') p.out.lit = 0 }
  if (x) {
    slotRoom(e, x.k); e[h] = x;
    if (x.k == 'flash') x.lit = 1;
  }
  e.cd = max(e.cd || 0, .3); e.rl = 0;
  refreshHold(e); emit('snd', {n: x && !LIGHTK[x.k] ? 'pick' : 'cloth', p: e.pos, id: e.id});
  return true;
}
const SLOT_T = {back: .62, hip: .44};
/* the two buttons (40-sim miscKeys): I.sb the back, I.sh the belt */
function slotKeys(e, I) {
  if (e.mon) return;
  const s = I.sb ? 'back' : I.sh ? 'hip' : null; if (!s) return;
  I.sb = I.sh = 0; slotStart(e, s);
}
function slotStart(e, s) {
  if (e.act || e.use || e.anim || e.brb || e.ov || e.dis > 0 || !slotPlan(e, s)) return false;
  const w = okL(e, 1) ? 1 : 0;
  e.act = {k: 'swap', sl: s, t: 0, len: SLOT_T[s], w}; e.aim = false;
  emit('snd', {n: 'cloth', p: e.pos, id: e.id}); return true;
}
/* where the hand goes meanwhile, [side, up, forward] from the shoulder (11-rig): over the shoulder, or down to the hip */
const slotReach = (s, sg) => s == 'back' ? [sg * .06, .16, -.13] : [sg * .10, -.50, .03];

/* what the prompt says before something is taken: what would be left lying here for it */
function takeCost(e, k) {
  const tr = tradeSlot(e, k); if (tr) return {trade: e[tr]};
  const used = {}, stow = t => { const s = slotOf(t.k); if (s && !e[s] && !used[s]) { used[s] = 1; return true } return false };
  const two = TWO[k] || arms(e) < 2, out = [];
  if (LIGHTK[k]) { if (e.lt && !stow(e.lt)) out.push(e.lt); if (e.tool && (TWO[e.tool.k] || arms(e) < 2) && !stow(e.tool)) out.push(e.tool) }
  else { if (e.tool && !stow(e.tool)) out.push(e.tool); if (e.lt && two && !stow(e.lt)) out.push(e.lt) }
  return {drop: out};
}
function takeSay(e, it, base) {
  const c = takeCost(e, it.k);
  if (c.trade) return (c.trade.k == it.k ? 'Trade your ' + NAMES[it.k] + ' for this one' : 'Trade your ' + NAMES[c.trade.k] + ' for the ' + NAMES[it.k]) + (it.ammo > 0 ? ' (' + it.ammo + ')' : it.ammo === 0 ? ' (empty)' : '');
  if (!c.drop.length) return base;
  const lt = c.drop.find(t => LIGHTK[t.k]), tl = c.drop.find(t => !LIGHTK[t.k]);
  return base + (tl ? ' and leave the ' + NAMES[tl.k] : '') + (lt ? ' and drop your light' : '');
}

/* AI people: the creature close and a loaded gun on the back or at the belt, and none in the hand: out with it */
function slotAI(e) {
  const A = e.ai, t = e.tool; if (!A || !A.threat || G.t - A.threat.t > 3 || t && GUNS[t.k] && t.ammo > 0 || !canUse(e)) return;
  for (const s of ['back', 'hip']) if (e[s] && e[s].ammo > 0 && !(TWO[e[s].k] && arms(e) < 2)) { slotStart(e, s); return }
}

/* at the belt, on the side of the free hand (85 heldProps): head up at the hip and the handle down the thigh, a handgun and a
   blade point down as in a holster; a rock is in the pocket */
function hipProp(e, P, props) {
  const t = e.hip; if (!t || !P.pel || t.k == 'rock') return;
  const f = norm([P.fw[0], 0, P.fw[2]]), i = e.hold[1] && e.hold[1].r == 'tool' ? 0 : 1, sd = i ? 1 : -1, r = [-f[2] * sd, 0, f[0] * sd];
  const down = t.k == 'revolver' || t.k == 'knife' || t.k == 'machete' || t.k == 'flash', w = (e.ap && e.ap.h || 1) * .19;
  const g = norm(down ? [f[0] * .12, -1, f[2] * .12] : add([0, 1, 0], add(mul(f, .22), mul(r, .1))));
  props.push({m: t.k == 'flash' ? 'flash' : IM[t.k] || t.k, p: add(P.pel, add(mul(r, w), down ? mul(f, -.03) : mul(g, t.k == 'decoy' ? -.1 : -.42))), q: dirQ(g), ts: 1});
}
/* and across the back, its head up over the left shoulder */
function backProp(e, P, props) {
  const t = e.back; if (!t || !P.che) return;
  const fw = P.fw || [0, 0, 1], sd = norm(cross([0, 1, 0], fw)), g = norm(add([0, 1, 0], mul(sd, -.55)));
  const mid = {shotgun: 0, axe: -.22, fork: -.45, spear: -.55, bar: -.12, bat: -.2}[t.k] || 0;
  props.push({m: IM[t.k] || t.k, p: add(madd(madd(P.che, fw, -.16), g, mid), [0, -.12, 0]), q: dirQ(g, mul(fw, -1)), ts: 1});
}
