/* ===== Someone leaves the night: the AI plays for them (owner message 97) =====
   "whenever a player leaves the game, AI can take over for them, but you see the player's profile and doesn't switch
   to, say, AI profile."
   Whatever way a person goes in the middle of a night (Leave, closing the tab, losing signal, a locked phone or a page
   the phone froze, being removed; hunter or monster, the host or not), the host gives their person to the AI at once,
   from where they are: what they hold, their wounds, their role, look and name stay. Everywhere they are still the
   PLAYER: their name, every list (with a quiet "Away, AI playing"), their own profile, the results and their totals.
   Coming back gives them their person exactly where the AI left it.
   - Gone for good (Leave, a dropped connection, removed): the server's 'bye' (94-play-flow) -> tkTake; e.own goes.
   - Still connected but not there (the page hidden, the phone locked, the page frozen): the page says so ('aw' h),
     or the host hears nothing from it for a few seconds -> tkTake with afk: e.own stays, so the first input from
     that page (or its 'aw' b) gives the person back (tkFree). A page on its pause screen says it is still there
     ('aw' p) and keeps its person (the AI goes on playing it if it was, until Resume).
   - The host's own person while the host's page is hidden: the same, on the host.
   Bots from the start are not people (95c-ai-profiles aiIsBot): this is only ever about people. */
const TKO = {hb: 0, fr: 0, mid: '', seen: new Map()};
const TK_IDLE = 5;   // seconds without a word from a page before the AI plays for its person
const TK_NEW = 30;   // ...for a page not heard from since it (re)joined: building the woods takes a while on a phone

/* host: the AI plays this person from here on. afk: their page is still connected and takes it back by playing. */
function tkTake(e, afk) {
  if (!e) return;
  e.away = true; e.afk = afk ? 1 : 0;
  if (!e.ai) e.ai = e.mon ? mkMonAI(max(0, monsters().indexOf(e))) : mkHumAI(e.id);
  /* nothing they were holding down stays held */
  if (G.rin) delete G.rin[e.id];
  if (G.inp) delete G.inp[e.id];
  if (typeof NSI != 'undefined') NSI.delete(e.id);
}
/* host: the person is played by their player again, from exactly where the AI left them */
function tkFree(e) {
  if (!e) return;
  e.away = false; e.afk = 0; e.ai = null;
  e.tkFrom = G.t; e.tkLive = null;   // the silence count starts again (94c: tkHost)
}
const tkNight = () => !!(G.setup && !G.setup.solo && G.phase == 'play' && !G.winner && G.ents);

/* host, every frame (and in the background, see 90-menu-ui): pages gone quiet, and our own page hidden */
function tkHost() {
  if (!G.host || !tkNight()) return;
  for (const e of G.ents) {
    if (!e.own || e.own == Net.id || e.afk || !alive(e) || e.out) continue;
    if (e.tkFrom == null) e.tkFrom = G.t;
    const heard = max(e.iqT ?? -1e9, e.tkLive ?? -1e9);
    if (heard >= e.tkFrom ? G.t - heard > TK_IDLE : G.t - e.tkFrom > TK_NEW) tkTake(e, 1);
  }
  const me = G.me;
  if (me && me.own == Net.id) {
    if (document.hidden) { if (!me.afk && alive(me) && !me.out) tkTake(me, 1) }
    else if (me.afk && !paused) { tkFree(me); IN.yaw = me.look; IN.pitch = 0 }
  }
}
{ const s0 = nsSend; nsSend = dt => { tkHost(); return s0(dt) } }
/* host: an input from a page the AI was playing for: it is back (not the one 'stand still' a page sends as it pauses, pz) */
{ const i0 = nsInput; nsInput = (e, m, I) => {
  if (G.host && e && e.own) { if ((e.afk || e.ai) && !m.pz) tkFree(e); e.tkLive = G.t }   // heard from (tkHost)
  return i0(e, m, I);
} }
/* host: a page saying where it stands: h hidden (play for me), p paused (I am here), b back (my person, please) */
Net.on.aw = m => {
  if (!LB.host || !tkNight()) return;
  const e = G.ents.find(e => e.own && e.own == m.from); if (!e) return;
  e.tkLive = G.t;
  if (m.st == 'h') { if (!e.afk && alive(e) && !e.out) tkTake(e, 1) }
  else if (m.st == 'b' && e.afk) tkFree(e);
};

/* ---------- a player's page ---------- */
const tkMine = () => !LB.host && tkNight() && !!Net.room && !!G.me;
const tkSay = st => Net.send('aw', {st, to: LB.hostId || undefined});
/* the page goes out of sight: the AI plays for us at once (not a few seconds later) */
function tkHide() { if (tkMine()) { tkSay('h'); TKO.hb = 0 } }
document.addEventListener('visibilitychange', () => { if (document.hidden) tkHide(); else tkClient() });
addEventListener('pagehide', tkHide);
document.addEventListener('freeze', tkHide);
/* in sight: on the pause screen (or a sunset still playing here) we say we are here; playing while the AI still has
   our person, we ask for it back (our inputs do too) */
function tkClient() {
  if (!tkMine() || document.hidden) return;
  const now = performance.now(), me = G.me;
  if (paused || waiting) { if (now - TKO.hb > 1500) { TKO.hb = now; tkSay('p') } return }
  /* (only while this page's frames run: one the browser has stopped drawing is not playing) */
  if (me.afk && now - TKO.hb > 500 && now - TKO.fr < 1000) { TKO.hb = now; tkSay('b') }
}
/* taking our person back: we look where the AI was looking, so nothing turns under us */
{ const n0 = nsSendIn; nsSendIn = (dt, I) => {
  const me = G.me; TKO.fr = performance.now();
  if (I && me && me.afk) { IN.yaw = me.look; IN.pitch = clamp(me.pitch || 0, -1.2, 1.2); I.yaw = IN.yaw; I.pitch = IN.pitch; tkClient() }
  return n0(dt, I);
} }

/* everyone but the host: a person who left is said once (the host says it in 94-play-flow 'bye') */
function tkWatch() {
  if (!G.setup || G.phase == 'menu') { TKO.seen.clear(); return }
  if (TKO.mid != G.setup.mid) { TKO.mid = G.setup.mid; TKO.seen.clear() }
  if (LB.host || G.setup.solo || G.phase != 'play' || G.winner) return;
  for (const e of G.ents) {
    const w = e.away ? e.afk ? 2 : 1 : 0, was = TKO.seen.get(e.id); TKO.seen.set(e.id, w);
    if (was == null || was == w || e === G.me || aiIsBot(e.id)) continue;
    if (w == 1) { toast(cleanName(e.name) + ' left. AI plays for them.', 3); if (typeof modeTone == 'function') modeTone('leave') }
  }
}
/* back on the pause screen while the AI still plays for you: a quiet line says so */
function tkPauseNote() {
  const on = !!(paused && G.me && G.me.afk && tkNight() && !$('pause').hidden);
  let n = $('pAi');
  if (!n) { if (!on) return; const i = $('pinfo'); if (!i) return; n = el('p', 'dim', 'The AI is playing for you while you are away. Resume to take over.'); n.id = 'pAi'; i.after(n) }
  if (n.hidden != !on) n.hidden = !on;
}
setInterval(() => { tkClient(); tkWatch(); tkPauseNote() }, 500);

/* ---------- lists: the people of this night stay themselves ---------- */
/* the person d (from the night's setup) is played by the AI for now */
const tkAway = id => { const e = G.ents && G.ents.find(e => e.id == id); return !!(e && e.away) };
/* the people in this game for the Friends panel (95-friends inGamePeople): those here (L, from the lobby list, with
   their connection id in sid), marked when the AI is playing for them, and in a night those who left too */
function tkPeople(L) {
  const S = G.setup;
  /* (on the results the night is over: those who left are on the results' own rows) */
  if (!S || S.solo || !['cut', 'play', 'over', 'rise'].includes(G.phase) || !Array.isArray(S.ents) || !G.ents) return L;
  const used = new Set();
  for (const p of L) {
    const d = S.ents.find(d => !d.ai && !used.has(d.id) && (d.own && d.own == p.sid || p.fc && d.fc == p.fc));
    if (!d) continue;
    used.add(d.id); p.eid = d.id; p.away = tkAway(d.id);
  }
  for (const d of S.ents) {
    if (d.ai || used.has(d.id) || d.own == Net.id || G.me && G.me.id == d.id || !tkAway(d.id)) continue;
    L.push({name: d.name, fc: /^[A-Z0-9]{6}$/.test(String(d.fc)) ? d.fc : undefined, ap: d.mon ? d.pap : d.ap, eid: d.id, away: true, gone: true});
  }
  return L;
}
/* the line under a person's name in a list */
function tkLine(p) {
  const e = p.eid != null && G.ents ? G.ents.find(e => e.id == p.eid) : null;
  const watch = e && G.me && !alive(G.me) && G.phase == 'play' && CAMV.who == e.id ? 'Watching' : '';
  const away = p.away ? e && alive(e) && !e.out && !G.winner ? 'Away, AI playing' : 'Away' : '';
  return [watch, away, p.host ? 'Hosting' : ''].filter(Boolean).join(' · ');
}
/* the results: someone who left, as themselves (their friend code from the night's setup) */
function tkGone(id) {
  const d = G.setup && Array.isArray(G.setup.ents) && G.setup.ents.find(d => d.id == id);
  if (!d || d.ai || !/^[A-Z0-9]{6}$/.test(String(d.fc))) return null;
  return {fc: d.fc, name: d.name, ap: d.mon ? d.pap : d.ap};
}

/* ---------- the night's end: totals for those who left part way ----------
   The host's results count for their account (the server checks they had a person in this night and are not in the
   game now: someone back in it counts their own night, see 95-friends acctStat). */
function tkCred(R) {
  if (!G.host || !G.setup || G.setup.solo || !R || !G.pids || Net.kind != 'online') return;
  const L = [];
  for (const d of G.setup.ents) {
    const e = G.ents.find(e => e.id == d.id);
    if (d.ai || !e || e.own) continue;   // a bot, or someone here (their page counts it)
    const k = Object.keys(G.pids).find(k => G.pids[k] == d.id && k[0] == 'a'); if (!k) continue;
    const p = R.P.find(p => p.id == d.id), m = R.M.find(p => p.id == d.id), q = p || m; if (!q) continue;
    const mp = R.opt && R.opt.map;
    L.push({k, d: {n: 1, s: p && p.ok ? 1 : 0, k: m ? m.k || 0 : 0, m: m ? 1 : 0, t: +R.t || 0, w: q.wl || 0, x: p ? p.sh || 0 : 0, mp: mp != null ? +mp : 1}});
  }
  if (L.length) Net.send('cred', {L});
}
