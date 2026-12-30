/* ===== Noise: what is heard in the woods, and who made it =====
   Owner message 115: animals "are heat, life and noise", so no sign is certain. An animal's steps, wing beats, calls and
   splashes are noises like anybody's: noiseMade(p, R, k, o) says that something at p could be heard R metres away.
   Every machine works out the same animals (34-wildlife), so every machine makes the same noises; only the host's AI
   acts on them. Who hears:
   - a creature a person plays: rings on its map, the same ones people's steps make from as far as the AI would hear them;
   - the AI creature: with nobody in sight it may go and look (wildCurio). A real look tells it what it is, and then it
     leaves that group alone for a good while. Where animals took fright it searches: somebody may have scared them;
   - AI hunters: a crack in the brush or birds going up make them look, and a little more afraid;
   - a Pale One a person plays: waves in its own sight (echoAdd, 87c-echo), and the loud sounds as rings on its map too. */
const NOISE = {rings: [], T: 2.2, by: null, h: {}};
/* k: 'steps', 'fright' (animals off in a panic), 'call', 'splash'. o: g the group (0-5) or a name, by the id of who scared them */
function noiseMade(p, R, k, o = {}) {
  R *= typeof wxEar == 'function' ? wxEar(p) : 1; if (!(R > 0)) return;
  echoAdd(p, min(R * .5, 60), k == 'steps' ? .6 : 1, k == 'splash' ? 3 : 0, k == 'steps' ? 'wild' + o.g : null);
  const me = G.me; if (me && me.mon && alive(me)) { const d = dist2(p, me.pos); if (d < R) noiseRing(p, d) }
  if (G.host && G.phase == 'play' && k != 'call') for (const e of G.ents) if (e.ai && alive(e)) { const d = dist2(p, e.pos); if (d < R && d > 1) noiseHeard(e, {p, k, d, ...o}) }
}
/* heard is not seen: a ring lands a little beside the truth, more so further off */
function noiseRing(p, d) {
  const a = random() * TAU, j = random() * d * (isPale(G.me) ? .035 : .12), q = [p[0] + sin(a) * j, p[2] + cos(a) * j];
  NOISE.rings.push({p: q, t: G.t}); if (NOISE.rings.length > 24) NOISE.rings.shift();
}
/* a loud sound people make, as a ring on the Pale One's map (87c-echo): it hears where it came from */
function paleMap(e) {
  const me = G.me; if (!isPale(me) || !alive(me) || !e.p) return;
  const by = e.id != null ? G.ents.find(x => x.id === e.id) : null; if (by && by.mon) return;
  const r = e.type == 'shot' ? PALE_LOUD.shot : e.type == 'snd' ? (PALE_LOUD[e.n] || 0) * min(1.2, e.v ?? 1) : 0, d = dist(e.p, me.pos);
  if (r && d > 2 && d < r * wxEar(e.p)) noiseRing(e.p, d);
}
/* on the creature's map (86-hud-touch): P turns a place into a point on it, k is pixels a metre */
function noiseMap(c, P, k) {
  NOISE.rings = NOISE.rings.filter(q => G.t >= q.t && G.t - q.t < NOISE.T);
  for (const q of NOISE.rings) { const a = (G.t - q.t) / NOISE.T, [x, y] = P([q.p[0], 0, q.p[1]]); c.strokeStyle = `rgba(214,205,176,${.8 * (1 - a)})`; c.lineWidth = 2.2; c.beginPath(); c.arc(x, y, 4 + a * 16 * k / .7, 0, TAU); c.stroke() }
}
/* people's steps on the map of a creature a person plays: heard from as far as the AI creature hears them (noiseOf) */
function noiseSteps() {
  const me = G.me; if (!me || !me.mon || !alive(me)) return;
  for (const h of hunters()) {
    const v = hypot(h.vel[0], h.vel[2]); if (!alive(h) || v < .4) continue;
    const n = floor(G.t / (v > 3.2 ? .42 : .75) + h.id * .37); if (NOISE.h[h.id] == n) continue; NOISE.h[h.id] = n;
    const d = dist2(h.pos, me.pos); if (d < noiseOf(h) * mtOf(me).hear) noiseRing(h.pos, d);
  }
}

/* --- animals --- */
/* how far each kind is heard, metres: running off, walking about, and as it takes fright (a deer's blow, a bark) */
const WILD_LOUD = {deer: [45, 13, 62], fox: [14, 5, 34], rabbit: [9, 3, 12], coon: [16, 7, 26]};
/* the steps of the groups that are awake: one noise about every half second for a group on the run, from each in turn
   (called every frame by wilTick, after everyone's place is known) */
function wildNoise() {
  if (G.phase != 'play') return; noiseSteps();
  for (const g of WIL.g) {
    if (!g || !g.awake) continue;
    const run = g.an.filter(q => q.ok && !q.gone && q.o.v > 3), go = run.length ? run : g.an.filter(q => q.ok && !q.gone && q.o.v > .3); if (!go.length) continue;
    const n = floor(G.t / (run.length ? .45 : 1.3)); if (g.nz == n) continue; g.nz = n;
    const q = go[n % go.length], wet = wilWet(q.o.x, q.o.z) > .08, L = WILD_LOUD[WILS[g.i].k];
    noiseMade([q.o.x, terrainH(q.o.x, q.o.z), q.o.z], wet ? max(L[0], 30) : L[run.length ? 0 : 1], wet ? 'splash' : 'steps', {g: g.i});
  }
}
/* their hearts: small ones fainter and faster, and faster still when they run or have just seen something */
const WILD_HEART = {deer: [66, 190, .55], fox: [100, 240, .34], rabbit: [190, 310, .18], coon: [110, 230, .30]};
function wilLifeOf() {
  if (!this.ok || this.gone) return null;
  const o = this.o, H = WILD_HEART[this.c.k], g = WIL.g[this.i], w = o.act == 'flee' ? 1 : o.act == 'back' || g && g.D && G.t > g.tf && G.t < g.tf + g.D ? .55 : o.v > .3 ? .15 : 0;
  const dt = clamp(G.t - (this.ht ?? -9), 0, 9); this.ht = G.t; this.hb = this.hb == null ? w : damp(this.hb, w, w > this.hb ? 2 : .06, dt);
  return {p: [o.x, terrainH(o.x, o.z) + .75 * WILD_SP[this.c.k].nk[0][1] / .8 * this.c.sc, o.z], bpm: lerp(H[0], H[1], this.hb), k: H[2] * (.55 + .45 * this.hb) * (this.c.sex == 'fawn' ? .6 : 1)};
}
const WILD_OWL = {owl: 1, life: () => { const O = WLF.owl; return O && G.t > O.t + O.T ? {p: add(O.b, [0, .24, 0]), bpm: 210, k: .1} : null }};
LIFE_SRC.push(() => { const L = []; for (const g of WIL.g) if (g && g.awake) for (const q of g.an) if (q.ok && !q.gone) L.push(q); if (WLF.owl) L.push(WILD_OWL); return L });

/* --- the AI --- */
/* what a creature makes of the animals. known: a group -> until when it does not fall for it; dice: when it next wonders about
   it; go: the noise it is on its way to; gl: what it turns its head to; see, sp: it is looking at one right now */
const wildMind = A => A.wild && A.wild.known instanceof Map ? A.wild : (A.wild = {known: new Map(), dice: new Map(), go: null, gl: null, see: 0, n: 0});
/* one of the AI's people or creatures hears it */
function noiseHeard(e, n) {
  const A = e.ai, T = G.t;
  if (!e.mon) {
    if (A.gz || A.nzT > T || A.threat && T - A.threat.t < 5) return;
    A.nzT = T + 5 + r01() * 6; if (n.k != 'fright' && r01() < .55) return;
    A.gz = {p: [n.p[0], n.p[1] + .6, n.p[2]], t: 1.1 + r01() * .9}; if (n.k == 'fright' && !noMon()) A.fear = min(1, A.fear + .07 * (1.4 - A.brave)); return;
  }
  const W = wildMind(A), k = n.g;
  if (W.known.get(k) > T) return;                                                         // it knows those: only animals
  const scared = n.k == 'fright' && n.by != null && !(ent(n.by) && ent(n.by).mon);         // not when it was a creature that scared them
  W.gl = {p: n.p, t: T};
  if (W.go) { if (W.go.g === k && !W.go.fr && T - W.go.t0 < 8) W.go.p = noiseAbout(n); return }
  if (W.dice.get(k) > T) return; W.dice.set(k, T + 25);
  if (r01() < [.85, .7, .55, .4][hardOf()] + (scared ? .2 : 0)) W.go = {g: k, p: noiseAbout(n), t0: T, until: T + 24, fr: scared ? 1 : 0};
}
const noiseAbout = n => { const er = n.d * .12; return [n.p[0] + (r01() - .5) * er, n.p[1], n.p[2] + (r01() - .5) * er] };
/* a real look at an animal: near enough for what light there is (its heat sight sees further), before its eyes, nothing between */
function wildSeen(m, q) {
  const o = q.o, d = hypot(o.x - m.pos[0], o.z - m.pos[2]), R = (m.pow > 0 ? isPale(m) ? 12 : 30 : 13 + 22 * senseMoon(m.pos)) * (q.c.k == 'deer' ? 1 : .55) * (o.act == 'flee' ? 1.7 : 1); if (d > R) return 0;
  const f = dirOf(m.look), fc = ((o.x - m.pos[0]) * f[0] + (o.z - m.pos[2]) * f[2]) / max(.1, d); if (fc < .3 && d > 4) return 0;
  const l = lifeOf(q); return l && los(add(m.pos, [0, m.crouch ? 2 : 2.6, 0]), l.p) ? 1 : 0;
}
/* it knows what they are now. Each time it was fooled by the same ones it falls for them later */
function wildKnow(W, g) { W.known.set(g, G.t + 150 * (1 + W.n * .5)); W.n++; if (W.go && W.go.g === g) W.go = null }
/* the AI creature prowls with no idea where anybody is: is there something out there worth a look? true: it is busy with it.
   K: what it knows of the one it is after (50-ai) */
function wildCurio(m, A, I, K, face) {
  const W = wildMind(A), T = G.t;
  if (!(W.tk > T)) {
    W.tk = T + .35;
    for (const g of WIL.g) {
      if (!g || !g.awake || W.known.get(g.i) > T) continue;
      const q = g.an.find(q => q.ok && !q.gone && wildSeen(m, q));
      if (q) { const go = W.go; wildKnow(W, g.i); W.see = T + .9; W.sp = lifeOf(q).p; if (go && go.g === g.i && go.fr) wildHint(K, go.p); break }
      /* a warm shape between the trees, too far off to say what it is */
      if (m.pow > 0 && !isPale(m) && !W.go && WILS[g.i].k == 'deer' && !(W.dice.get(g.i) > T)) {
        const p = g.an.find(q => { if (!q.ok || q.gone) return false; const l = lifeOf(q), v = sub(l.p, m.pos), d = hypot(v[0], v[2]); return d < 60 && dot(norm([v[0], 0, v[2]]), dirOf(m.look)) > .7 && los(add(m.pos, [0, 2.6, 0]), l.p) });
        if (p) { W.dice.set(g.i, T + 25); if (r01() < [.7, .5, .35, .2][hardOf()]) W.go = {g: g.i, p: [p.o.x, terrainH(p.o.x, p.o.z), p.o.z], t0: T, until: T + 20, fr: 0} }
      }
    }
  }
  if (W.see > T) { A.why = 'animal'; I.mx = I.mz = 0; face(W.sp, 0); return true }           // so that is what it was
  const g = W.go; if (!g) return false;
  const D = dist2(g.p, m.pos);
  if (D > 3 && !(A.nogo > T - .1) && T < g.until) { A.why = 'noise'; go(m, I, g.p, D > 32, 2); I.crouch = D < 22 ? 1 : 0; g.w = null; A.wy = atan2(I.mx, I.mz) + sin(A.mt * .9 + A.idx) * .5; A.wp = -.05; return true }
  /* there: stand, listen and look round. Nobody: prints and droppings tell it the rest */
  if (g.w == null) { g.w = T; g.y = m.look } A.why = 'noise'; I.mx = I.mz = 0; I.crouch = 1; A.wy = g.y + sin((T - g.w) * 1.7) * 1.4; A.wp = -.1;
  if (T - g.w > 2.4) { wildKnow(W, g.g); if (g.fr) wildHint(K, g.p) }
  return true;
}
/* something frightened them right here: its search (53-sense monSearch) starts from this place, as from a sound */
function wildHint(K, p) { if (K.q > 0 || K.lt != null && G.t - K.lt < 20) return; K.lp = [...p]; K.lt = G.t }
/* it turns its head after hooves and wings for a moment, wherever it is lurking */
function wilGlance(e, A) {
  const W = A.wild, g = W && W.gl; if (!g || G.t - g.t > 1.4 || A.mode != 'prowl' && A.mode != 'ambush' || A.why == 'noise' || A.why == 'watched' || W.see > G.t) return;
  if (dist2(g.p, e.pos) > 55) return; A.wy = atan2(g.p[0] - e.pos[0], g.p[2] - e.pos[2]); A.wp = -.05;
}
