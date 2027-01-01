/* ===== AI teammates with minds of their own (docs/work/ai.md) =====
   Every AI hunter has a personality (bold, cautious, curious or loyal: mkHumAI seeds the traits) and belongs to a
   crew: a small group of AI that travels, searches and rests together. A crew picks its own goals from what the
   night offers: scout the next landmark, search a building for things, hold a lit spot for a while, go to someone
   who is down or hurt, meet up with another crew when it is scared or when there are too many crews.
   One crew of everybody at the start; it splits up after a while. In a big game the AI keeps 2-3 crews (sometimes
   a loner), and crews split and merge again over the night.
   Players are never followed by default. Tap Use (E / the pad's Use / the Use button) looking at an AI teammate:
   "Follow me", tap again: "Go on your own". A loyal AI sometimes tags along with a player who is hanging about,
   for a while. Anyone following keeps a respectful distance, never stands in front of you, and stops following
   if you keep running away from them (or, tagging along, if you wander far from their crew): you can get away.
   Runs on the host, like all AI. Clients get e.fw (who an AI follows) and whether it is an AI (packTeam) for the
   prompts, and the AI's spoken replies as 'team' events.
   A.why says why an AI stands still on purpose; scripts/test-ai-stuck.mjs allows that, for a limited time. */

const CREW = {night: null, L: [], nx: 0, nid: 1, sp: 0, mg: 0, want: 1, wt: G.t + 8};
const ent = id => G.ents.find(x => x.id === id);
const crewOf = e => e && e.ai && CREW.L.find(c => c.id === e.ai.cr) || null;
/* the trait that stands out most */
function persOf(A) {
  const t = [['bold', A.brave], ['cautious', A.care], ['curious', A.cur ?? .5], ['loyal', A.loyal]];
  return t.sort((a, b) => b[1] - a[1])[0][0];
}
const isAIh = h => G.host ? !!h.ai : !!h.ia;
const upright = h => alive(h) && !h.kst && (h.state == 'ok' || h.state == 'down') && legs(h) == 2;
const humansH = () => hunters().filter(h => !h.ai && !h.away && alive(h) && !h.kst);

/* ---------- crews: forming, goals, splitting and merging (once a second, host) ---------- */
function newCrew(M) {
  const c = {id: CREW.nid++, m: M.map(h => h.id), lead: M[0].id, g: null, vis: new Set(), born: G.t};
  for (const h of M) h.ai.cr = c.id;
  CREW.L.push(c); pickLead(c); return c;
}
function pickLead(c) {
  const ok = h => h && upright(h) && !h.fw;
  if (ok(ent(c.lead)) && c.m.includes(c.lead)) return;
  const M = c.m.map(ent).filter(ok).sort((a, b) => (b.ai.brave + (b.ai.cur ?? .5)) - (a.ai.brave + (a.ai.cur ?? .5)));
  c.lead = M.length ? M[0].id : c.m[0];
}
/* how many groups the AI wants now (asked again every few minutes, so groups split and merge over the night) */
function wantCrews(n, was) {
  const r = r01();
  /* few of them, and a player who is on the move: rather with them, all together, than here and there (55i helpAlong) */
  if (n <= 4 && helpMoving()) return n > 2 && r < .2 ? 2 : 1;
  /* something to be found that nobody knows the place of: they spread out */
  if (n > 2 && hunters().every(h => !h.ai || !alive(h) || knowSeeks(h))) return n <= 4 ? r < .75 ? 2 : 1 : r < .45 ? 3 : 2;
  /* a big game: usually the other of 2 and 3 from last time, so the groups really do split and merge */
  if (n > 6 && (was == 2 || was == 3)) return r < (was == 3 ? .6 : .75) ? 5 - was : was;
  return n <= 2 ? 1 : n <= 4 ? (r < .45 ? 2 : 1) : n <= 6 ? (r < .75 ? 2 : r < .9 ? 1 : 3) : n <= 8 ? (r < .55 ? 2 : 3) : (r < .3 ? 2 : 3);
}
/* the crew's average of a trait */
const crewT = (c, k) => { const M = c.m.map(ent).filter(Boolean); return M.length ? M.reduce((s, h) => s + (h.ai[k] ?? .5), 0) / M.length : .5 };

/* where to go next: a place they know of (55h) and have not been to, near enough, not where another crew is going; the curious go
   further, the cautious and the scared like a lit place. While there is a job to find, places come first, those the words name most of
   all, and nobody stays long. No such place: on along a trail or into ground not walked yet (seekSpot), or up somewhere high (51b) */
function pickGoal(c, L, avoid) {
  const cur = crewT(c, 'cur'), care = crewT(c, 'care'), fear = crewT(c, 'fear'), others = CREW.L.filter(o => o !== c);
  /* someone's torch is burning out with no flame near: a lit place */
  const needFire = c.m.some(id => { const h = ent(id); return h && h.ai.fireW > G.t - 30 });
  /* someone has a good flame: a cold campfire is a place they can light up (54-fires) */
  const flame = c.m.some(id => { const h = ent(id); return h && h.lt && h.lt.k == 'torch' && h.lt.lit && h.lt.fuel > 40 });
  const K = knowOf(L), sk = knowSeeks(L), hint = sk ? knowHint(K) : '';
  if (c.vst !== KN.stT) { c.vst = KN.stT; if (sk) c.vis.clear() }   /* a new job: it may be where they have been */
  const w_ = helpGoal(c, L, K) || lookoutGoal(c, L, sk); if (w_) return w_;
  let best = null, bs = -1e9;
  for (const [r, kr] of K.P) {
    const d = hypot(r.x - L.pos[0], r.z - L.pos[2]);
    if (d < 12 || d > 330 + 260 * cur || rimDist(r.x, r.z) > -40) continue;
    let s = -d / (110 + 170 * cur) + r01() * .8;
    s += sk ? .6 + (r.t == hint ? 1.2 : 0) : .35;
    if (c.vis.has(r) || sk && kr.v >= KN.stT) s -= 2.4;
    const lit = r.t == 'lamp' || r.t == 'camp' && campLit(r);
    if (lit) s += care * .6 + fear * 1.2 + (needFire && r.t == 'camp' ? 2.5 : 0);
    if (HOUSE[r.t] || r.t == 'wreck') s += cur * .5;
    if (flame && campCold(r)) s += .5 + care * .4 + fear * .6;
    for (const o of others) {
      if (o.g && hypot(o.g.p[0] - r.x, o.g.p[2] - r.z) < 90) s -= 1.3;
      const OL = ent(o.lead); if (OL && hypot(OL.pos[0] - r.x, OL.pos[2] - r.z) < 50) s -= .6;
    }
    if (avoid && hypot(avoid[0] - r.x, avoid[2] - r.z) < 90) s -= 1.2;
    if (s > bs) { bs = s; best = r }
  }
  let k = 'scout', p;
  const go_ = seekSpot(c, L, avoid);
  if (go_ && (!best || bs < go_.s * .35 - .8)) {
    c.hdg = atan2(go_.p[0] - L.pos[0], go_.p[2] - L.pos[2]);
    return {k: 'seek', p: go_.p, r: null, at: null, until: G.t + 25 + dist2(go_.p, L.pos) * 1.1, dw: go_.way ? .4 + r01() * 2 : 2.5 + r01() * 5};
  }
  if (best) {
    c.hdg = atan2(best.x - L.pos[0], best.z - L.pos[2]);
    c.vis.add(best);
    const lit = best.t == 'lamp' || best.t == 'camp' && campLit(best);
    k = (lit || flame && campCold(best)) && (care + fear > .85 || needFire || !lit || r01() < .4) ? 'hold' : HOUSE[best.t] || best.t == 'wreck' ? 'search' : 'scout';
    const B = HOUSE[best.t];
    const [x, z] = best.t == 'camp' ? toW(best, 2.9, 2.6) : best.t == 'lamp' ? toW(best, 1.3, .9) : B ? toW(best, 0, B.l + 3) : toW(best, 0, 3.5);
    p = [x, surf(x, z, best.h + 2), z];
  } else {
    /* nowhere left: a long walk somewhere new, away from the rim */
    const a = r01() * TAU, R = 90 + r01() * 60;
    let x = L.pos[0] + sin(a) * R, z = L.pos[2] + cos(a) * R;
    if (rimDist(x, z) > -60) { x = L.pos[0] * .5; z = L.pos[2] * .5 }
    p = [x, surf(x, z, 500), z];
  }
  const d = dist2(p, L.pos);
  return {k, p, r: best, at: null, until: G.t + 50 + d * 1.1,
    dw: sk ? k == 'hold' ? 6 + 10 * care + 6 * fear : k == 'search' ? 9 + r01() * 7 : 3 + r01() * 4 : k == 'hold' ? 25 + 35 * care + r01() * 15 : k == 'search' ? 25 + 20 * cur + r01() * 10 : 5 + r01() * 8};
}

function crewTick() {
  if (CREW.night !== G.setup) Object.assign(CREW, {night: G.setup, L: [], nx: 0, nid: 1, sp: G.t + 22 + r01() * 16, mg: 0, want: 1, wt: G.t + 8});
  if (G.t < CREW.nx) return;
  CREW.nx = G.t + 1;
  const AI = hunters().filter(h => h.ai && alive(h) && !h.kst);
  for (const c of CREW.L) c.m = c.m.filter(id => AI.some(h => h.id === id));
  CREW.L = CREW.L.filter(c => c.m.length);
  /* newcomers (the start of the night, someone who joined, a player the AI took over): the nearest crew close by,
     else a crew of their own */
  for (const h of AI) if (!crewOf(h)) {
    let b = null, bd = 35;
    for (const c of CREW.L) { const L = ent(c.lead); if (L) { const d = dist2(L.pos, h.pos); if (d < bd) { bd = d; b = c } } }
    if (b) { b.m.push(h.id); h.ai.cr = b.id } else newCrew([h]);
  }
  if (G.t > CREW.wt) { CREW.wt = G.t + 100 + r01() * 80; CREW.want = wantCrews(AI.length, CREW.want) }
  const H = hunters().filter(h => alive(h) && !h.kst);
  const danger = c => c.m.some(id => { const h = ent(id), T = h && h.ai.threat; return T && G.t - T.t < 8 && dist2(T.p, h.pos) < 35 });
  for (const c of CREW.L) {
    pickLead(c);
    const L = ent(c.lead); if (!L) continue;
    /* someone down, crawling or bleeding nearby, with nobody at their side: go to them */
    if (!danger(c) && (!c.g || c.g.k != 'check')) {
      /* (someone already checked on is left for a while: crawling or bleeding with nothing to bind it, they stay like that) */
      c.chk = c.chk || {};
      const hurt = H.filter(h => (h.state == 'down' || h.state == 'crawl' || bleeding(h)) && !(c.chk[h.id] > G.t && h.state != 'down') && dist2(h.pos, L.pos) < 65 && !H.some(o => o !== h && legs(o) == 2 && dist2(o.pos, h.pos) < 3.5))
        .sort((a, b) => dist2(a.pos, L.pos) - dist2(b.pos, L.pos))[0];
      if (hurt) { c.g = {k: 'check', id: hurt.id, p: [...hurt.pos], at: null, until: G.t + 45, dw: 14}; c.chk[hurt.id] = G.t + 100 }
    }
    /* frightened and few: find the others */
    if ((!c.g || c.g.k != 'meet') && c.m.length <= 2 && CREW.L.length > 1 && (crewT(c, 'fear') > .42 || danger(c))) {
      const o = nearestCrew(c, L); if (o) c.g = {k: 'meet', cid: o.id, p: [...ent(o.lead).pos], at: null, until: G.t + 60, dw: 0, run: 1};
    }
    /* a loner gets lonely: after a while on their own (longer for the bold and curious) they go and find the others */
    if (c.m.length == 1 && CREW.L.length > 1 && !L.fw && (!c.g || c.g.k != 'meet' && c.g.k != 'check')) {
      c.lone ??= G.t + 60 + r01() * 70 + 70 * L.ai.brave * (L.ai.cur ?? .5);
      if (G.t > c.lone) { const o = nearestCrew(c, L); if (o) c.g = {k: 'meet', cid: o.id, p: [...ent(o.lead).pos], at: null, until: G.t + 90, dw: 0} }
    }
    const g = c.g;
    if (g && g.k == 'check') { const h = ent(g.id); if (!h || !alive(h) || !(h.state == 'down' || h.state == 'crawl' || bleeding(h))) c.g = null; else g.p = [...h.pos] }
    if (g && g.k == 'meet') {
      const o = CREW.L.find(x => x.id === g.cid), OL = o && ent(o.lead);
      if (!OL) c.g = null; else { g.p = [...OL.pos]; if (dist2(OL.pos, L.pos) < 12) { mergeCrew(o, c); continue } }
    }
    /* still looking, and another crew in sight: over to them, to ask (55h knowTalk: what they know they say) */
    if (c.g && (c.g.k == 'ask' || c.g.k == 'tell')) { const o = ent(c.g.id), q = c.g.k == 'tell' ? knowOf(L).S.get(c.g.id) : null; if (!o || !alive(o) || o.out) c.g = null; else if (c.g.k == 'ask') c.g.p = [...o.pos]; else if (q) c.g.p = [...q.p] }
    else if (c.g && /seek|scout|search/.test(c.g.k) && G.t - c.born > 60 && knowSeeks(L) && !danger(c)) {
      const o = CREW.L.map(q => q !== c && ent(q.lead)).find(h => h && !((c.ak ||= {})[h.ai.cr] > G.t) && dist2(h.pos, L.pos) < 45 && dist2(h.pos, L.pos) > 12 && eyeLine(add(L.pos, [0, 1.6, 0]), add(h.pos, [0, 1.3, 0])));
      if (o) { c.ak[o.ai.cr] = G.t + 150; c.g = {k: 'ask', id: o.id, p: [...o.pos], at: null, until: G.t + 25, dw: 3}; teamSay(L, 0, 'ask') }
    }
    if (!c.g || G.t > c.g.until || c.g.at != null && G.t > c.g.at + c.g.dw) { c.g = pickGoal(c, L); crewSay(c, L) }
    if (c.g.at == null && dist2(c.g.p, L.pos) < (c.g.k == 'hold' ? 4 : 7)) c.g.at = G.t;
  }
  /* split the biggest crew when there are fewer crews than this game wants */
  if (G.t > CREW.sp) {
    CREW.sp = G.t + 35 + r01() * 45;
    if (CREW.L.length < CREW.want) {
      const c = CREW.L.filter(c => c.m.length >= 2 && !danger(c) && G.t - c.born > 20).sort((a, b) => b.m.length - a.m.length)[0];
      if (c) splitCrew(c);
    }
  }
  /* too many crews: the smallest one goes to meet the nearest */
  if (G.t > CREW.mg && CREW.L.length > CREW.want) {
    CREW.mg = G.t + 25;
    const c = CREW.L.filter(c => G.t - c.born > 40 && (!c.g || c.g.k != 'meet' && c.g.k != 'check')).sort((a, b) => a.m.length - b.m.length)[0];
    const L = c && ent(c.lead), o = L && nearestCrew(c, L);
    if (o) c.g = {k: 'meet', cid: o.id, p: [...ent(o.lead).pos], at: null, until: G.t + 90, dw: 0};
  }
  /* crews that run into each other sometimes join up (and split again later) */
  for (const c of CREW.L) for (const o of CREW.L) {
    if (c.id >= o.id || G.t - c.born < 45 || G.t - o.born < 45) continue;
    const a = ent(c.lead), b = ent(o.lead);
    if (a && b && dist2(a.pos, b.pos) < 9 && r01() < .06) { mergeCrew(c.m.length >= o.m.length ? c : o, c.m.length >= o.m.length ? o : c); CREW.sp = max(CREW.sp, G.t + 30); return }
  }
  tagAlong(AI);
}
function nearestCrew(c, L) {
  let b = null, bd = 1e9;
  for (const o of CREW.L) { if (o === c) continue; const OL = ent(o.lead); if (!OL) continue; const d = dist2(OL.pos, L.pos); if (d < bd) { bd = d; b = o } }
  return b;
}
function mergeCrew(into, c) {
  if (into === c || !CREW.L.includes(into)) return;
  for (const id of c.m) { into.m.push(id); const h = ent(id); if (h) h.ai.cr = into.id }
  for (const r of c.vis) into.vis.add(r);
  CREW.L = CREW.L.filter(x => x !== c);
  teamSay(ent(into.lead), 0, 'meet');
}
/* the adventurous leave; two make a loner; the leader and anyone following a player stay */
function splitCrew(c) {
  const M = c.m.map(ent).filter(h => h && upright(h));
  if (M.length < 2) return;
  const lone = M.length == 2 || M.length <= 4 && r01() < .3 || r01() < .15;
  const k = lone ? 1 : floor(M.length / 2);
  const S = M.filter(h => h.id !== c.lead && !h.fw).map(h => [(h.ai.cur ?? .5) + h.ai.brave - h.ai.loyal * .6 + r01() * .5, h])
    .sort((a, b) => b[0] - a[0]).slice(0, k).map(a => a[1]);
  if (!S.length || S.length >= c.m.length) return;
  c.m = c.m.filter(id => !S.some(h => h.id === id));
  const n = newCrew(S);
  for (const r of c.vis) n.vis.add(r);
  n.g = pickGoal(n, ent(n.lead), c.g && c.g.p);
  n.born = c.born = G.t;
  teamSay(ent(n.lead), 0, 'split');
}

/* is p inside the walls of a building, a wreck or a camp? */
function inFoot(p) {
  const r = structNear(p[0], p[2], 14), F = r && footOf(r); if (!F) return false;
  const [u, w] = toLoc(r, p[0], p[2]); return abs(u - F[0]) < F[2] + .35 && abs(w - F[1]) < F[3] + .35;
}
/* the leader says where they are going next (heard only near the player: teamFx) */
function crewSay(c, L) {
  if (!(G.t > (c.say || 0)) || !c.g || c.m.length < 2) return;
  c.say = G.t + 40 + r01() * 50;
  const k = c.g.k == 'search' ? 'search' : c.g.k == 'hold' ? (campCold(c.g.r) ? 'fire' : 'hold') : 'scout';
  emit('team', {id: L.id, to: 0, k, n: floor(r01() * 4), r: c.g.r ? c.g.r.t : ''});
}

/* ---------- following a player ---------- */
function startFollow(h, P, kind) {
  const A = h.ai;
  h.fw = P.id; A.fk = kind; A.lag = 0; A.fs = G.t; A.fe = G.t + 35 + r01() * 50; A.an = null; A.hd = null;
  /* asked along: they say what they know of the job, and no more (55h); else a plain yes */
  if (kind == 'cmd' && askedOf(h, P, 1)) return;
  teamSay(h, P.id, kind == 'cmd' ? 'fol' : 'tag');
}
function letGo(h, why) {
  const A = h.ai, P = h.fw;
  if (P) { (A.lg = A.lg || {})[P] = G.t; if (why) teamSay(h, P, why) }
  h.fw = 0; A.fk = null; A.lag = 0; A.an = null;
  /* far from my crew: join whichever crew is nearest (or be on my own) */
  const c = crewOf(h), L = c && ent(c.lead);
  if (!c || !L || L === h || dist2(L.pos, h.pos) < 90) return;
  let b = null, bd = 90;
  for (const o of CREW.L) { const OL = ent(o.lead); if (OL && OL !== h) { const d = dist2(OL.pos, h.pos); if (d < bd) { bd = d; b = o } } }
  c.m = c.m.filter(id => id !== h.id);
  if (b) { b.m.push(h.id); A.cr = b.id } else newCrew([h]);
}
/* a loyal teammate sometimes keeps a player company for a while: one who is hanging about, hurt, or alone */
function tagAlong(AI) {
  for (const P of humansH()) {
    if (P.mon || legs(P) < 2) continue;
    const n = AI.filter(h => h.fw === P.id).length;
    if (n >= (AI.length > 6 ? 2 : 1)) continue;
    const pv = hypot(P.vel[0], P.vel[2]);
    if (pv > 2.2) continue;
    const alone = !hunters().some(o => o !== P && alive(o) && dist2(o.pos, P.pos) < 18), hurt = bleeding(P) || P.life < 50;
    for (const h of AI) {
      const A = h.ai, c = crewOf(h);
      if (h.fw || h.state != 'ok' || dist2(h.pos, P.pos) > 14 || (A.lg && A.lg[P.id] > G.t - 150)) continue;
      if (c && c.g && (c.g.k == 'check' || c.g.k == 'meet')) continue;
      if (A.threat && G.t - A.threat.t < 10) continue;
      const p = (A.loyal > .5 ? .006 * A.loyal : 0) + (hurt ? .03 * A.care : 0) + (alone ? .005 : 0);
      if (r01() < p) { startFollow(h, P, 'self'); break }
    }
  }
}
/* behind and to one side of where they are going, 3.5-5 m off; out of their way; never racing ahead */
function followMove(e, A, I, P, face, scan, dt) {
  A.why = 'follow';
  const d = dist2(P.pos, e.pos), pv = hypot(P.vel[0], P.vel[2]);
  const away = pv > .5 ? (P.vel[0] * (P.pos[0] - e.pos[0]) + P.vel[2] * (P.pos[2] - e.pos[2])) / (pv * max(d, .1)) : 0;
  /* are they trying to lose me? Keeping up with someone who runs is fine; the gap growing and growing is not:
     a player who keeps running off gets away (owner message 64), after half a minute or so */
  const gap = d - (A.pd ?? d); A.pd = d;
  if (d > 13 && away > .25 && gap > -.02) A.lag += dt * (d > 30 ? 1.6 : 1);
  else if (d < 10) A.lag = max(0, A.lag - dt * .3);
  if (d > 60) A.lag += dt * 2;
  if (A.lag > (A.fk == 'cmd' ? 16 : 6)) { letGo(e, 'lost'); return }
  if (A.fk == 'self') {
    const c = crewOf(e), L = c && ent(c.lead);
    if (G.t > A.fe || L && L !== e && dist2(L.pos, P.pos) > 85) { letGo(e, 'back'); return }
  }
  /* they are up a ladder: wait below, a few steps off, not at its foot */
  if (highOn(P)) { A.why = 'guard'; const f = highFoot(highOn(P)), a = A.off * 2, q = [f[0] + (f[0] - highOn(P).x) * .8 + sin(a) * 2, f[1], f[2] + (f[2] - highOn(P).z) * .8 + cos(a) * 2]; if (dist2(q, e.pos) > 2.5) go(e, I, q, d > 14 && e.en > 25, 1); scan(); return }
  const R = 3.4 + 1.4 * (1 - A.loyal);
  if (pv > .9) A.hd = dampA(A.hd ?? P.yaw, atan2(P.vel[0], P.vel[2]), 1.6, dt);
  if (!A.an || dist2(A.an, P.pos) > 2.6) { A.an = [...P.pos]; A.sw = (A.off % 2 < 1 ? 1 : -1) * (.55 + .35 * sin(A.off + floor(G.t / 23))) }
  const bk = (A.hd ?? P.yaw) + PI + (A.sw || .6);
  let T = [A.an[0] + sin(bk) * R + P.vel[0] * .4, P.pos[1], A.an[2] + cos(bk) * R + P.vel[2] * .4];
  if (inFoot(T) && !inFoot(P.pos)) T = madd(P.pos, norm([e.pos[0] - P.pos[0], 0, e.pos[2] - P.pos[2]]), 3);
  /* in front of them, or in their way: step aside */
  const f = dirOf(P.look), v = sub(e.pos, P.pos), ahead = d > .1 ? (v[0] * f[0] + v[2] * f[2]) / d : 0;
  if (d < 3 && ahead > .4 || d < 1.6) { const s = (v[0] * f[2] - v[2] * f[0]) > 0 ? 1 : -1; T = [P.pos[0] + f[2] * s * 3.2 - f[0] * 1.2, P.pos[1], P.pos[2] - f[0] * s * 3.2 - f[2] * 1.2] }
  const q = dist2(T, e.pos);
  if (q > 1.4 || A.mvg && q > .6) { A.mvg = 1; go(e, I, T, d > 9 && e.en > 25 || d > 16 && e.en > 6, .5) } else A.mvg = 0;
  /* glance at them now and then, otherwise watch the dark */
  if (sin(A.clk * .45 + A.off) > .8 && d < 12) face(P.pos, 1.5); else scan();
}

/* ---------- moving with the crew: humAI calls this when nothing more pressing is going on ---------- */
function crewMove(e, A, I, face, scan, dt) {
  const P = e.fw && ent(e.fw);
  if (e.fw && (!P || !alive(P) || P.mon || P.kst)) letGo(e, 0);
  else if (P) { followMove(e, A, I, P, face, scan, dt); return }
  const c = crewOf(e), g = c && c.g, L = c && ent(c.lead);
  if (!c || !g || !L) { A.why = 'wait'; scan(); return }
  const there = g.at != null;
  if (L === e) {
    /* wait for the ones who fell behind (not for long) */
    const slow = !there && g.k != 'check' && g.k != 'meet' && c.m.some(id => { const o = ent(id); return o && o !== e && !o.fw && o.state == 'ok' && dist2(o.pos, e.pos) > 22 && dist2(o.pos, e.pos) < 80 });
    A.wf = slow ? (A.wf || 0) + dt : max(0, (A.wf || 0) - dt * 2);
    if (slow && A.wf < 9) { A.why = 'wait'; scan(); return }
    if (!there || g.k == 'meet' || g.k == 'check') {
      const stop = g.k == 'check' ? 2.2 : g.k == 'hold' ? 1.5 : 4;
      if (dist2(g.p, e.pos) > stop) {
        A.why = 'lead';
        go(e, I, g.p, g.run || g.k == 'check' && dist2(g.p, e.pos) > 10 && e.en > 20 ? 1 : 0, stop);
        /* the way there is blocked: somewhere else */
        if (A.nogo > G.t - .1 && g.k != 'check' && g.k != 'meet') c.g = pickGoal(c, e);
        scan(); return
      }
      if (g.k == 'check') { A.why = 'help'; face(g.p, .3); return }
    }
    return dwell(e, A, I, c, g, face, scan);
  }
  /* a member: with the leader on the way there, around the place once there */
  /* (up on something to look round: they wait below, some steps off) */
  const hi = highOn(L); if (hi) { A.why = 'guard'; const f = highFoot(hi), a = A.off * 2, q = [f[0] + (f[0] - hi.x) * .8 + sin(a) * 2, f[1], f[2] + (f[2] - hi.z) * .8 + cos(a) * 2]; if (dist2(q, e.pos) > 2.5) go(e, I, q, 0, 1); scan(); return }
  const dl = dist2(L.pos, e.pos);
  if (dl > 45) { A.why = 'group'; go(e, I, L.pos, e.en > 20, 4); scan(); return }
  if (there && g.k != 'meet' && g.k != 'check') return dwell(e, A, I, c, g, face, scan);
  const R = 2.2 + 1.9 * (1 - A.loyal) + (L.state != 'ok' ? 1 : 0), lv = hypot(L.vel[0], L.vel[2]);
  /* the spot only changes when the leader has walked somewhere; turning round on the spot moves nobody */
  if (lv > .9) A.hd = dampA(A.hd ?? L.yaw, atan2(L.vel[0], L.vel[2]), 1.6, dt);
  if (!A.an || dist2(A.an, L.pos) > 2.6 || A.al != L.id) { A.an = [...L.pos]; A.al = L.id; A.sw = sin(A.off + floor(G.t / 23) * .7) * 1.15 }
  const bk = (A.hd ?? L.yaw) + PI + (A.sw || 0);
  let T = [A.an[0] + sin(bk) * R + L.vel[0] * .5, L.pos[1], A.an[2] + cos(bk) * R + L.vel[2] * .5];
  /* a spot inside a wall (the leader is by a building): just keep close to the leader */
  if (inFoot(T) && !inFoot(L.pos)) T = madd(L.pos, norm([e.pos[0] - L.pos[0], 0, e.pos[2] - L.pos[2]]), 1.8);
  const q = dist2(T, e.pos);
  if (q > 1.5 || A.mvg && q > .6) { A.mvg = 1; A.why = 'group'; go(e, I, T, q > 7 && (e.en > 35 || A.r2) && (A.r2 = e.en > 8), .5) }
  else { A.mvg = 0; A.why = 'buddy' }
  scan();
}
/* at the place: searching walks round it, holding and scouting stand watch in a ring (some sit) */
function dwell(e, A, I, c, g, face, scan) {
  const r = g.r, ctr = g.p;
  if (g.k == 'search') {
    if (!A.sx || A.spc !== g || dist2(A.sx, e.pos) < 1.6 || G.t > A.spt || A.nogo > G.t - .1) {
      const a = r01() * TAU, R = (r ? r.R || 8 : 8) * (.5 + r01() * .7), B = r && HOUSE[r.t];
      let x = (r ? r.x : ctr[0]) + sin(a) * R, z = (r ? r.z : ctr[2]) + cos(a) * R;
      /* a building: in through the door to look inside, then round the outside walls (never a spot inside a wall) */
      if (B) { const P = r.t == 'house' ? [[0, 2.6], [1.2, 1.2], [-1.6, -2.6], [2.2, -2.8], [-.6, -1.6], [0, 6], [6, 2], [-6.2, 4], [2, -7.5]] : [[0, B.l * .3], [0, -B.l * .5], [B.w + 2.2, 0], [-B.w - 2.2, 0], [0, -B.l - 2.4], [B.w + 1.8, B.l + 2.6], [-B.w - 1.8, B.l + 2.6]], q = P[floor(r01() * P.length)];
        [x, z] = toW(r, q[0] + (r01() - .5) * .8, q[1] + (r01() - .5) * .8) }
      A.sx = [x, surf(x, z, ctr[1] + 2), z]; A.spc = g; A.spt = G.t + 6 + r01() * 5;
    }
    A.why = 'search'; go(e, I, A.sx, 0, 1.2); scan(); return;
  }
  /* a spot on a ring round the place, facing out; the cautious sit when there is a seat */
  /* (each takes a spot round the place and moves to another now and then: people do not stand like posts) */
  if (!(A.rs > G.t) || A.rsg !== g) { A.rs = G.t + 18 + r01() * 20; A.rsg = g; A.ro = (r01() - .5) * (g.k == 'watch' ? 4.5 : 1.6) }   /* (a long wait: further round) */
  const n = c.m.length, k = c.m.indexOf(e.id), a = (k / max(1, n)) * TAU + c.id + A.ro, R = g.k == 'hold' ? 2.6 + (k % 2) * 1.4 : 3 + (k % 3);
  const T = [ctr[0] + sin(a) * R, ctr[1], ctr[2] + cos(a) * R];
  /* a sit, not the whole stay: up again after half a minute or so, to stand a turn on watch */
  if (e.seat) {
    if (!A.sut || G.t - A.sut.at > 1) A.sut = {t: G.t + 20 + r01() * 25}; A.sut.at = G.t;
    /* (and a turn on watch at another part of the ring, not beside the seat) */
    if (G.t > A.sut.t) { I.jump = 1; A.sut = null; A.nsit = G.t + 25 + r01() * 20; A.ro = (A.ro || 0) + PI * (r01() < .5 ? .6 : -.6) }
    A.sgo = null;
    A.why = 'seat'; scan(); return
  }
  if (g.k == 'hold' && A.care > .45 && (A.sb ??= r01() < .6) && A.fear < .35 && !(A.nsit > G.t)) {
    const s = seatNear(e.pos, 6);
    /* (Use there does something else first, a rock or a thing on the ground, or the seat cannot be got to: stand instead) */
    if (s) {
      if (A.sgo && dist2(A.sgo.s, s) < .3) { if (G.t > A.sgo.t) { A.nsit = G.t + 60; A.sgo = null } } else A.sgo = {s, t: G.t + 8};
      if (dist2(s, e.pos) < 1.2) { face(s, 0); I.use = A.clk % .4 < .2 ? 1 : 0 } else go(e, I, s, 0, .7); A.why = 'seat'; return
    }
  }
  if (dist2(T, e.pos) > 1.3) { go(e, I, T, 0, .6); scan(); return }
  A.why = 'guard';
  /* look outward, and around */
  if (A.lt <= 0) { A.lt = 1.5 + r01() * 3; A.so = (r01() - .5) * 2.4; A.sp0 = (r01() - .4) * .3 }
  A.wy = atan2(e.pos[0] - ctr[0], e.pos[2] - ctr[2]) + (A.so || 0); A.wp = A.sp0 || 0;
}

/* ---------- the command: hold Use at an AI teammate ---------- */
/* the AI teammate e is looking at, close enough to talk to (any side can ask: host or client, for the prompt) */
function teamFor(e) {
  if (!e || e.mon || e.ai || e.state != 'ok') return null;
  const f = dirOf(e.look);
  let b = null, bd = 6.5;
  for (const h of hunters()) {
    if (h === e || !isAIh(h) || !alive(h) || h.kst || h.state != 'ok' && h.state != 'crawl') continue;
    /* talking distance; your own follower keeps a few metres back, so a little further for them */
    const v = sub(h.pos, e.pos), d = hypot(v[0], v[2]), R = h.fw === e.id ? 6.5 : 4.2;
    if (d > R || abs(v[1]) > 1.8 || (d > .7 && (v[0] * f[0] + v[2] * f[2]) / d < .5)) continue;
    const sc = d - (h.fw === e.id ? 2.3 : 0);
    if (sc < bd) { b = h; bd = sc }
  }
  return b;
}
const teamVerb = (me, h) => h.fw === me.id ? 'Unfollow' : 'Follow';
/* Use at an AI teammate (msg 247): held a moment they follow you, or stop; where they carry a light you have not got, a short press
   asks for it instead. A short press beside one who has nothing to ask for does the same as holding: nobody needs to know */
const TEAM_T = .32;
/* host: a player told h to follow them, or to go on their own */
function teamCmd(by, h) {
  if (!h || !h.ai || !alive(h) || by.mon) return;
  if (h.fw === by.id) {
    letGo(h, 'solo'); h.ai.lg[by.id] = G.t + 60;
    /* told to go their own way: somewhere else than where you are heading (a crew of its own picks a new goal) */
    const c = crewOf(h);
    if (c && c.lead === h.id && c.m.length == 1) c.g = pickGoal(c, h, madd(by.pos, dirOf(by.look), 45));
  }
  else { if (h.fw) letGo(h, 0); startFollow(h, by, 'cmd') }
}

/* ---------- what they say (a short line over their head, for the player it is meant for or anyone near) ---------- */
const TEAM_LINES = {
  fol: ['Right behind you.', 'Lead the way.', "Okay, I'm with you.", 'Go on, I\'ve got your back.'],
  solo: ["Okay. I'll look around.", "Fine, I'll go my own way.", 'Sure. Shout if you need me.', 'Alright. Be careful.'],
  tag: ['Mind if I stick with you?', "I'll come with you for a bit.", "Wait up, I'm coming.", 'Safer with two.'],
  back: ["I'm going back to the others.", "I'll find the others.", 'Heading back to my group.', "I'll catch up with the rest."],
  lost: ["Slow down! ...Fine, go on then.", "I can't keep up. Go on.", 'Hey! ...Okay, on your own then.', 'Wait! ...Forget it.'],
  split: ["Let's split up.", "We'll check over there.", 'We\'ll take the other way.', 'Meet you later.'],
  meet: ['There you are.', 'Good, more of us.', 'Stay together now.', 'Glad to see you.'],
  search: ["Let's check %.", "We'll look through %.", 'Might be something useful in %.', 'Come on, % first.'],
  hold: ["Let's stay by % a while.", "We'll wait at %. It's lit.", 'Stick close to %.', '% for now. Keep your eyes open.'],
  fire: ["Let's get a fire going at %.", 'I can light %. Come on.', "We'll make some light at %.", "I've got a flame. To %."],
  /* what they have seen, or been told (55h). %: which way, '' when they cannot say */
  seen: ['There. A light.', 'Look, over there.', 'I see something.', "There's something over there."],
  told: ['I saw a light to the %.', "There's something to the %.", 'Try the %. I saw something.', 'It should be to the %.'],
  none: ["I haven't seen anything yet.", 'No idea. Still looking.', 'Nothing so far.', "I don't know where it is."],
  ask: ['Seen anything?', 'Found anything yet?', 'Anything over there?', 'Any luck?'],
  up: ["I'll have a look from up there.", 'I can see more from up there.', 'Wait, let me climb up.', 'Up there. We need a better view.'],
  scout: ['This way.', "Let's keep moving.", 'Over here, come on.', "Let's see what's out there."],
};
function teamSay(h, to, k) { if (h && TEAM_LINES[k]) emit('team', {id: h.id, to: to || 0, k, n: floor(r01() * 4)}) }
function teamFx(ev) {
  const me = G.me, h = ent(ev.id), L = TEAM_LINES[ev.k];
  if (!me || !h || !L || me.mon) return;
  /* told to follow, or to go: a nod and a murmur. What they come out with themselves is a murmur too:
     over people in play stand only names and what one can do (msg 238), words only for those who asked to see sounds */
  const ans = ev.k == 'fol' || ev.k == 'solo' || !!ev.q; if (!ans || ev.to !== me.id) atAnswer(h, ans ? 'yes' : 'talk');
  if (ev.to ? ev.to !== me.id : dist(h.pos, me.pos) > 16) return;
  const where = {barn: 'the barn', cabin: 'the cabin', house: 'the farmhouse', wreck: 'the old car', camp: ev.k == 'fire' ? 'the campsite' : 'the fire', lamp: 'the lamp'}[ev.r] || 'over there';
  let line = L[ev.n % L.length].replace('%', ev.w != null ? WAYNM[ev.w % 8] : where); line = line[0].toUpperCase() + line.slice(1);
  if (ans) atAnswer(h, 'yes', line); else if (S.hear) ASKUI.msg = {id: h.id, line, until: T0 + 3};
}
/* network (70-net packEnt / unpack): whether a hunter is AI, and whom it follows */
const packTeam = e => e.mon || !e.ai ? 0 : [e.fw || 0];
function unpackTeam(e, t) { if (e.mon) return; e.ia = t ? 1 : 0; e.fw = t ? t[0] : 0 }
