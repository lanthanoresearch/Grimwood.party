/* ===== The power weapon: nobody goes on a hunt without a gun (docs/work/hunt-chat.md, owner message 152) =====
   Everyone has a power weapon of their own in their look (ap.pw, an index in APN.pw), picked on the character screen
   beside what they hold, random for someone new, and never "nothing". In Hunt the monster everyone starts with it,
   loaded, with some spare ammo on the belt, next to the light or the thing they picked for their hand; the same when
   they come back after dying, come in late, or are played by the AI. In every other mode it plays no part.
   The host decides in the setup, in Hunt only (opt.arm): their own pick, everyone the same gun, or no guns. That one
   choice rules the guns of a hunt, so the two general ones never say otherwise: "What people start with" (opt.kit) rules
   the rest of what they bring there (its "No guns" is not offered in a hunt), and "Things to find" what lies in the woods.
   A gun picked for the hand (ap.st) is an ordinary, empty one: in a hunt a torch takes its place, beside the loaded one. */
const PW_KEYS = ['revolver', 'shotgun'];                     // in the order of APN.pw: a new gun joins both, and HUNT_SPARE
/* spare ammo on the belt at the start of a hunt, besides a full gun */
const HUNT_SPARE = {revolver: 6, shotgun: 2};
/* the monster's life in a hunt, times what its strength gives it (40-sim MON_TOUGH), against one person, and how much of
   that again for each one more: everyone is armed there and comes back, so the usual life would be gone within a minute
   of the first meeting (measured: scripts/test-hunt-arms.mjs, docs/work/hunt-chat.md). It heals no faster for it. */
const HUNT_LIFE = 2.4, HUNT_MORE = .35;

/* the gun this look starts a night with: null when the night is no hunt, '' when the host says no guns */
function huntGun(ap, s) {
  s = s || G.setup; if (!s || modeId(s) != 'hunt') return null;
  const r = (s.opt && s.opt.arm) | 0;
  return r == 3 ? '' : PW_KEYS[r ? r - 1 : (ap && ap.pw) | 0] || PW_KEYS[0];
}
/* is this a hunt where people start with guns? (a setup, or the one being set up) */
const huntArmed = s => !!s && modeId(s) == 'hunt' && ((s.opt && s.opt.arm) | 0) != 3;
const huntLife = () => huntArmed(G.setup) ? HUNT_LIFE : 1;
const huntMore = n => huntArmed(G.setup) ? HUNT_MORE * clamp(n - 1, 0, 9) : 0;   // on top of monBonus (94)
/* what it heals by: its usual life */
const huntHeal = m => huntArmed(G.setup) ? monLife() / HUNT_LIFE : m.maxLife;
/* the life a setup gives it, for the words beside its strength */
const huntShow = (c, t) => round((MON_TOUGH[t] || MON_TOUGH[1]) * (huntArmed(c) ? HUNT_LIFE * (1 + HUNT_MORE * clamp((+c.max || 6) - (+c.mon || 1) - 1, 0, 9)) : 1) / 10) * 10;

/* give them the gun (39b giveStartKit has filled their hands). A shotgun needs both hands, so with a light or a thing in
   them it goes over the back; a revolver goes in the free hand, or in its holster when a tool is there */
function armFor(e, k) {
  if (!k) return;
  const g = {id: 46000 + e.id, k, ammo: GUNS[k].cap};
  if (e.tool || TWO[k] && e.lt) e.back = g; else e.tool = g;
  pkOf(e)[PK_OF[k]] = HUNT_SPARE[k];
}

/* ---------- who has which ---------- */
/* a look from before there were power weapons gets one at random, once. was: what this device already gave it */
function pwGive(ap, was) { if (ap && typeof ap == 'object' && ap.pw == null) ap.pw = was ?? floor(random() * PW_KEYS.length); return ap }
/* someone new: everything about them is random, their belt and head gear too, so they are ready for any mode */
function newAp() { const p = a => a[floor(random() * a.length)]; return cleanAp({...randAp(), so: p([0, 1, 2]), sg: p([0, 0, 1, 2])}) }

/* ---------- the setup ---------- */
/* the row "Everyone starts with", in Hunt only, and what the rows beside it say meanwhile (from 94b modesUI) */
function armUI(c) {
  const o = c.opt || {}, on = modeId(c) == 'hunt';
  $('armRow').hidden = !on; pressed('sArm', o.arm | 0);
  /* "What people start with": in a hunt it is about everything but the gun, and has no "No guns" */
  const kit = $('sKit'), lab = kit.parentNode.querySelector('span'), t0 = lab.dataset.t0 || (lab.dataset.t0 = lab.textContent);
  lab.textContent = on ? 'What else people start with' : t0;
  kit.querySelector('[data-v="1"]').hidden = on;
  if (on && (o.kit | 0) == 1) pressed('sKit', 0);
  /* the monster's life, as it will be in this night */
  $('sTough').querySelectorAll('button[data-v]').forEach(b => { const s = b.querySelector('small'); if (s && MON_TOUGH[+b.dataset.v]) s.textContent = huntShow(c, +b.dataset.v) + ' life' });
}

/* ---------- the character screen: the one you pick shows on your person while you are at Kit ---------- */
function pwShow(on) { const m = menuChar(); if (m) m.back = on ? {k: PW_KEYS[ME.ap.pw | 0]} : null }

/* ---------- how it is carried ---------- */
/* a revolver at the right hip, barrel down (the shotgun over the back: 85 heldProps); not when dead: it hangs on nothing then */
function holsterGun(e, P, props) {
  if (!P.pel || e.state == 'dead') return;
  const f = norm([P.fw[0], 0, P.fw[2]]), r = [-f[2], 0, f[0]], w = sizeOf(e) * .19;
  props.push({m: 'revolver', p: add(P.pel, add(mul(r, w), mul(f, .05))), q: dirQ(norm([f[0] * .12, -1, f[2] * .12])), ts: 1});
}
