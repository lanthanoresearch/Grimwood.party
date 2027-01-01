/* ===== The night's weather: wind, rain, fog, storms and the calm, eerie spells =====
   One clock for everything (docs/work/weather.md). The whole night is worked out once from the match seed and written
   into a table with a row every 2 s of match time, so every player, late joiners and a new host all have the same
   weather with no network traffic. 31-weather.js (the clouds over the moon) reads `shut` from it: where rain falls the
   cloud stays closed.
   Per row: wind 0..1, rain 0..1, fog 0..1, storm 0..1, calm 0..1 (an eerie spell), shut 0..1 (cloud deck closed),
   wet 0..1 (how wet things are: fills in the rain, dries slowly after), ph (how far the gusts have travelled, so a
   change of wind never makes the trees jump), hush 0..1 (insects and frogs silent), sn 0..1 (snow falling: winter only).
   Pictures: 31c-weather-draw.js. Who hears and sees what: wxEar, wxSee, wxHeat below, used for players and AI alike. */
const WXK = 10, WXT = 2, WX_MAX = 7200;   // channels per row, seconds per row, longest night in the table (endless modes go round it)
const WX_KINDS = {
  /*        wind   rain    fog    storm  shut */
  still:   [.14, 0, .2, 0, 0],
  broken:  [.42, 0, .05, 0, 0],
  over:    [.36, 0, .1, 0, 1],
  windy:   [.86, 0, 0, 0, .2],
  drizzle: [.32, .3, .2, 0, 1],
  steady:  [.24, .6, .16, 0, 1],
  haze:    [.12, 0, .84, 0, .55],
  rain:    [.32, .72, .12, 0, 1],   // rain is calm: it falls straight and steady. What drives it sideways is a storm
  storm:   [.95, 1, .06, 1, 1],
  fog:     [.07, 0, 1, 0, .55],
  /* winter's own (19-season): the sixth number is the snow. There is no thunder in the snow */
  flurry:  [.26, 0, .12, 0, 1, .3],
  snow:    [.34, 0, .24, 0, 1, .7],
  blizzard:[1, 0, .52, 0, 1, 1],
  sleet:   [.55, .5, .2, 0, 1, .3],
};
const WX_NAMES = ['Changing', 'Clear', 'Rain', 'Storm', 'Fog', 'Snow', 'Blizzard'];   // the setup's Weather choice, G.setup.opt.wx (which season has which: 19-season)
/* what each is like, in a line under the choice (94-play-flow) */
const WX_SAY = ['It can turn during the night: clear, rain, fog or a storm.', 'Dry, with some moon between the clouds.', 'Soft, steady rain without thunder. It hides quiet sounds.',
  'Lightning, thunder and hard gusts that drive the rain sideways. A torch goes out after two to four minutes in the open.', 'Thick fog. Nobody sees far.'];
/* the same choices in winter, and its own two */
const WX_SAYW = {0: 'It can turn during the night: clear, snow, a blizzard or icy fog.', 1: 'Dry and frosty, with some moon.', 2: 'Cold rain with snow in it.', 4: 'Thick icy fog. Nobody sees far.', 5: 'It snows most of the night and fills your tracks.', 6: 'Thick snow in a hard wind. It gets cold fast and hides you.'};
const wxSay = (sea, wx) => sea && WX_SAYW[wx] || WX_SAY[wx] || (sea ? WX_SAYW : WX_SAY)[0];
const WXN = {
  T: null, n: 0, seg: [], calm: [], hush: [], bolts: [], choice: 0,
  force: null,                         // tests: {w, r, f, s, calm, wet, fl, ...} over the schedule
  now: {w: .42, r: 0, f: 0, s: 0, calm: 0, shut: 0, wet: 0, ph: 0, hush: 0, fl: 0, fg: 0, fa: 0, sn: 0}, nowT: null,
  /* uniforms: wind direction, strength, gust phase; wet, rain, flash, low quality; the flash's place in the sky; the roofs near you */
  uW: [1, 0, .42, 0], uF: [0, 0, 0, 0], uL: [0, 1, 0, 0], fD: [0, 1, 0]/* the lightning's light: from where */, fOn: false, uG: [0, 0], uR: [0, 0, 0], RA: new Float32Array(24), RB: new Float32Array(24), RC: new Float32Array(24), RD: new Float32Array(24), RH: new Float32Array(48), rn: 0, rt: -1,
};
const wxChoice = () => { const o = G.setup && G.setup.opt, v = o && +o.wx; return v > 0 && v < WX_NAMES.length ? seaWx(season(), v | 0) : 0 };

/* which weather comes when: [kind, seconds] in order (owner msg 161). A weather that was chosen is there from the first second to
   the last, only stronger and weaker. Changing: it starts as anything, and either stays or turns into something else about half
   way or three quarters through; nine nights in ten bring rain, fog or a storm at some point. */
function wxPlan(r, choice, len) {
  const R = (a, b) => a + (b - a) * r(), pick = a => a[floor(r() * a.length)], out = [], end = len + 300;
  let t = 0; const add_ = (k, s) => { out.push([k, s]); t += s };
  const fair = () => pick(['still', 'broken', 'broken', 'over', 'windy']);
  if (choice) { const K = [0, ['still', 'broken'], ['rain', 'steady'], ['storm'], ['fog', 'haze']][choice]; let i = floor(r() * K.length); while (t < end) add_(K[i++ % K.length], R(110, 260)); return out }
  /* what comes first, and what it turns into */
  const heavy = no => { const q = r(), k = q < .56 ? 'rain' : q < .9 ? 'fog' : 'storm'; return k == no ? (k == 'rain' ? 'fog' : 'rain') : k };
  const none = r() < .1, first = none || r() < .4 ? fair() : heavy(), dry = !/rain|fog|storm/.test(first);
  const then = none ? fair() : dry ? heavy() : r() < .3 ? first : r() < .45 ? fair() : heavy(first);
  /* (a turn takes about a minute: the wind and the clouds first, then drops, then rain) */
  const turn = (a, b) => { if (b == 'storm') { if (a != 'rain') add_('rain', R(50, 80)) } else if (a == 'storm' && b != 'rain') add_('rain', 45); else if (b == 'rain' && a != 'storm' || a == 'rain' && b != 'storm') add_('drizzle', R(35, 60)) };
  const at = len * pick([R(.42, .56), R(.66, .78)]);
  if (then == first) { while (t < end) add_(first, 240); return out }
  add_(first, at); turn(first, then);
  if (WXN.per) { /* an endless night goes round: back to how it began before the table starts again */ add_(then, max(60, len - 110 - t)); turn(then, first); add_(first, end) }
  else while (t < end) add_(then, 240);
  return out;
}
/* the same for a winter night. Snow is what usually falls; sleet and freezing fog are rarer, a blizzard is rare unless asked for */
function wxPlanWinter(r, choice, len) {
  const R = (a, b) => a + (b - a) * r(), pick = a => a[floor(r() * a.length)], k = clamp(len / 1200, .6, 1.5), out = [];
  const quiet = () => [pick(['still', 'still', 'broken', 'broken', 'over', 'windy']), R(110, 230) * k];
  const heavy = q => q == 'blizzard' ? [['flurry', R(30, 60)], ['snow', R(40, 80)], ['blizzard', R(130, 220) * k], ['snow', R(60, 120)]]
    : q == 'fog' ? [['still', R(30, 60)], ['fog', R(200, 340) * k]]
    : q == 'sleet' ? [['flurry', R(40, 80)], ['sleet', R(120, 220) * k], ['snow', R(60, 120)]]
    : [['flurry', R(50, 110)], ['snow', R(150, 300) * k], ['flurry', R(40, 100)]];
  let t = 0; const add_ = L => { for (const s of L) { out.push(s); t += s[1] } };
  if (choice == 1) while (t < len + 300) add_([[pick(['still', 'broken', 'still']), R(120, 260)]]);
  else if (choice == 5) { add_([['flurry', 14]]); while (t < len + 300) add_([['snow', R(180, 320)], ['flurry', R(40, 90)]]) }
  else if (choice == 6) { add_([['snow', 14]]); while (t < len + 300) add_([['blizzard', R(170, 300)], ['snow', R(50, 90)]]) }
  else if (choice == 2) { add_([['over', 14]]); while (t < len + 300) add_([['sleet', R(150, 280)], ['flurry', R(35, 75)]]) }
  else if (choice == 4) while (t < len + 300) add_([['fog', R(220, 380)], ['still', R(40, 80)]]);
  else {
    const q = r(), H = q < .3 ? null : q < .72 ? 'snow' : q < .84 ? 'fog' : q < .92 ? 'sleet' : 'blizzard';
    if (H && r() < .45) add_([[pick(['over', 'windy', 'broken']), R(45, 90)], ...heavy(H)]);
    else { add_([quiet()]); if (H) add_(heavy(H)) }
    while (t < len + 300) { add_([quiet()]); if (r() < .4) add_(heavy(r() < .85 ? 'snow' : 'fog')) }
  }
  return out;
}
/* the whole night's table */
function wxNight(seed, len, choice) {
  const r = rng(codeSeed(String(seed) + 'weather')), R = (a, b) => a + (b - a) * r();
  const L = min(isFinite(len) && len > 0 ? len : 900, WX_MAX), n = WXN.n = ceil((L + 300) / WXT) + 1, T = WXN.T = new Float32Array(n * WXK);
  WXN.choice = choice; WXN.nowT = null; WXN.per = len > WX_MAX ? L : 0;
  const P = (season() == WINTER ? wxPlanWinter : wxPlan)(r, choice, L), wetK = choice == 2 || choice == 3, at = []; let t = 0; for (const s of P) { at.push(t); t += s[1] }
  WXN.seg = P.map((s, i) => ({k: s[0], a: at[i], b: at[i] + s[1]}));
  /* a kind's value at time t, blended over 2h seconds at each change, led by `lead` seconds: the wind picks up and the
     clouds thicken before the first drops */
  const val = (c, t, lead, h) => { let v = WX_KINDS[P[0][0]][c] || 0; for (let i = 1; i < P.length; i++) { const q = at[i] - lead; if (t < q - h) break; v = lerp(v, WX_KINDS[P[i][0]][c] || 0, smooth(q - h, q + h, t)) } return v };
  const s1 = R(0, 99), dawn = t => WXN.per || wetK/* chosen rain rains to the very end */ ? 0 : smooth(L * .925, L * .965, t);
  for (let i = 0; i < n; i++) {
    const t = i * WXT, o = i * WXK, d = dawn(t), slow = noise1(t / 41 + s1), quick = noise1(t / 13 + s1 * 3);
    T[o] = min(1, val(0, t, 28, 22) * (.8 + .4 * slow)) * (1 - .4 * d);
    T[o + 1] = min(1, pow(val(1, t, 0, 26), 1.25) * (.82 + .3 * quick)) * (1 - d);
    T[o + 2] = val(2, t, 0, 45) * (.85 + .15 * slow);
    T[o + 3] = val(3, t, 6, 14) * (1 - d);
    T[o + 5] = max(val(4, t, 46, 18), val(4, t, -26, 18));/* the deck closes before the first drops and opens after the last */
    if (season() == WINTER) T[o + 9] = min(1, val(5, t, 0, 24) * (.85 + .25 * quick)) * (1 - .8 * d);
  }
  /* the calm spells: once or twice in most nights, 40-120 s, where it is not raining if there is such a place */
  WXN.calm = []; const k = r(), nc = k < .1 || wetK/* (a calm spell would stop it) */ ? 0 : L > 540 && k > .5 ? 2 : 1;
  for (let c = 0; c < nc; c++) {
    let best = null, bs = 1e9;
    for (let j = 0; j < 18; j++) {
      const d = R(40, min(120, L * .14)), a = R(max(45, L * .1), L * .86 - d); let q = r() * .25;
      if (WXN.calm.some(x => a < x.b + 140 && a + d > x.a - 140)) q += 9;
      for (let u = a - 10; u < a + d + 10; u += 6) q += T[(u / WXT | 0) * WXK + 1] * .12;
      if (q < bs) { bs = q; best = {a, b: a + d} }
    }
    if (best && bs < 9) WXN.calm.push(best);
  }
  /* and short silences for no reason at all, so nobody can be sure what a silence means */
  WXN.hush = []; for (let t = R(60, 200); t < L; t += R(140, 420)) WXN.hush.push({a: t, b: t + R(12, 28)});
  let wet = smooth(0, .55, T[1])/* (rain that was there before you were) */, ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i * WXT, o = i * WXK; let calm = 0, hush = 0;
    /* a storm comes in squalls: it lets up for a moment, and then the next one hits */
    if (T[o + 3] > .01) { const k = T[o + 3] * (1 - smooth(.25, .7, noise1(t / 17 + s1 * 7))) * (WXN.per ? smooth(0, 24, t) * smooth(0, 24, L - t) : 1)/* an endless night goes round: no step there */; T[o] *= 1 - .22 * k; T[o + 1] *= 1 - .38 * k }
    for (const c of WXN.calm) { calm = max(calm, smooth(c.a, c.a + 14, t) * (1 - smooth(c.b - 4, c.b + 12, t))); hush = max(hush, smooth(c.a - 12, c.a + 12, t) * (1 - smooth(c.b, c.b + 22, t))) }
    for (const c of WXN.hush) hush = max(hush, .97 * smooth(c.a, c.a + 5, t) * (1 - smooth(c.b, c.b + 9, t)));
    T[o] *= 1 - .98 * calm; T[o + 1] *= 1 - calm; T[o + 3] *= 1 - calm; T[o + 9] *= 1 - .9 * calm/* a last few flakes hang in the air */; T[o + 2] = max(T[o + 2], .34 * calm);
    T[o + 4] = calm; T[o + 8] = max(hush, smooth(.12, .4, T[o + 1]));
    const tg = smooth(0, .55, T[o + 1]); wet = wet < tg ? min(tg, wet + .017 * WXT) : max(tg, wet - .0042 * (.6 + T[o]) * WXT);
    T[o + 6] = wet; T[o + 7] = ph; ph += (.3 + .85 * T[o]) * WXT;
  }
  /* lightning while the storm is over the woods: most of it far off, a glow behind the clouds; one in three strikes close by.
     k: how bright (1.5 close, .3 far off). One stroke, or a second, weaker one a good third of a second later: never a
     flicker (nothing here may flash more than three times in a second), and at least six seconds until the next */
  WXN.bolts = [];
  for (let t = R(4, 9); t < L; t += R(6.5, 24)) { const s = T[(t / WXT | 0) * WXK + 3]; if (s < .35 || r() > s) continue;
    const d = r() < .36 ? R(320, 1300) : R(1300, 5200), a = R(0, TAU); WXN.bolts.push({t, d, a, k: lerp(1.5, .3, pow(d / 5200, .5)), n: r() < .45 ? 2 : 1, g: R(.38, .6), s: r()}) }
}
/* smooth value noise in one dimension, 0..1 */
function noise1(x) { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(wxHash(i, 7), wxHash(i + 1, 7), u) }
/* one channel at any time */
function wxCh(c, t) {
  const T = WXN.T; if (!T) return 0;
  if (WXN.per && t > WXN.per) t %= WXN.per;
  const f = clamp(t / WXT, 0, WXN.n - 1.001), i = f | 0, u = f - i; return lerp(T[i * WXK + c], T[(i + 1) * WXK + c], u);
}
/* the light of the lightning at time t: a stroke that dies away; with Soft lightning or Less motion on, one soft swell */
const wxSoft = () => !!(S.softl || S.calm);
function wxFlash(t, soft) {
  let v = 0, a = 0, B = null;
  for (const b of WXN.bolts) {
    const q = t - b.t; if (q < 0 || q > 1.5) continue; let s = 0;
    if (soft) s = .3 * sin(PI * clamp(q / 1.4)) ** 2;
    else for (let i = 0; i < b.n; i++) { const u = q - i * b.g; if (u > 0) s = max(s, (i ? .5 : 1) * min(1, u * 18) * exp(-u * 5.5) * (1 - smooth(.7, .95, u))) }
    s *= b.k; if (s > v) { v = s; a = b.a; B = b }
  }
  wxFlash.a = a; wxFlash.b = B; return v;
}
/* the weather at match time t (default: now). The same object every call: read it, do not keep it */
function wxAt(t = G.t || 0) {
  const N = WXN.now; if (WXN.nowT === t && !WXN.force) return N;
  const on = G.phase == 'play' || G.phase == 'over' || G.phase == 'cut'; if (on) wxKeep(); const live = on && WXN.T;
  const mor = !on && (G.phase == 'rise' || G.phase == 'res') && wxMorning();
  if (mor) { wxMorn(N, mor); WXN.nowT = null }
  else if (!live) { N.w = .42; N.r = N.f = N.s = N.calm = N.shut = N.wet = N.hush = N.fl = N.fg = N.sn = 0; N.ph = T0 * .66; WXN.nowT = null }
  else { N.w = wxCh(0, t); N.r = wxCh(1, t); N.f = wxCh(2, t); N.s = wxCh(3, t); N.calm = wxCh(4, t); N.shut = wxCh(5, t); N.wet = wxCh(6, t); N.ph = wxCh(7, t); N.hush = wxCh(8, t); N.sn = wxCh(9, t); N.fg = min(1, wxFlash(t))/* as it lights the woods for everybody, whatever this page draws: what the AI sees by (53-sense) */; N.fl = wxFlash(t, wxSoft()); N.fa = wxFlash.a; WXN.nowT = t }
  if (WXN.force) { Object.assign(N, WXN.force); if (WXN.force.fl != null) N.fg = min(1, WXN.force.fl) }
  return N;
}

/* ---- the morning after (the sunrise and the results, 92, 92e) ----
   It is the morning of that night: the rain thins out as the sky warms, the wind lies down, what was wet is still wet and
   drips, mist hangs after rain and fog, and after a closed sky the sun is softer. Worked out from the night's own table, so
   it is the same on every page and for a night from the history. */
function wxMorning() {
  const R = G.phase == 'res' ? RS.R || G.R : G.R; if (!R) return null;
  if (WXN.mR === R) return WXN.mV;
  const o = R.opt || {}, c = +o.wx > 0 && +o.wx < 5 ? +o.wx | 0 : 0, L = R.len || G.len || 900;
  if (R.seed != null && !(WXN.T && WXN.kS === R.seed && WXN.kC === c && WXN.kL === L)) { WXN.kS = R.seed; WXN.kC = c; WXN.kL = L; wxInit(R.seed, L); wxNight(R.seed, L, c) }
  const t = R.t || 0, h = i => wxCh(i, t);
  WXN.mR = R; return WXN.mV = {w: h(0), r: h(1), f: max(h(2), .45 * smooth(.1, .8, h(6))), s: h(3), wet: h(6), shut: h(5), ph: h(7)};
}
function wxMorn(N, M) {
  const t = G.phase == 'res' ? 99 : RISE.t, u = smooth(0, 8, t);
  N.w = lerp(M.w, .12 + .14 * M.w, u); N.r = M.r * (1 - smooth(.5, 5.5, t)); N.f = M.f; N.wet = M.wet * lerp(1, .82, u); N.shut = M.shut;
  N.s = N.calm = N.fl = N.fg = 0; N.hush = N.r > .1 ? 1 : 0; N.ph = M.ph + T0 * .5 % 1e4;
}
/* after the stage has set its light: 0 changes nothing (a dry, clear night) */
function wxMorningEnv() {
  const W = wxAt(), s = W.shut * (G.phase == 'res' ? .7 : 1); if (window.DAY) return;
  env.lightC = env.lightC.map((v, i) => v * lerp(1, [.62, .70, .82][i], s)); env.fogC = env.fogC.map((v, i) => v * lerp(1, [.86, .93, 1.02][i], s));
  env.fd *= 1 + .8 * W.f + .5 * W.r;
}

/* ---- the wind ---- */
/* how hard it blows at a place now, in the same gusts that cross the trees (30-render WIND) */
function wxGust(x, z) {
  const W = wxAt(), d = WX.wd, q = x * d[0] + z * d[1], s = z * d[0] - x * d[1], p = W.ph;
  const a = sin(q * .05 - p * 1.29 + sin(s * .034 + p * .32) * 1.6), b = .5 + .5 * sin(p * .21 + 1) * sin(p * .108);
  return W.w * (.67 + (.48 + 2.26 * b) * smooth(-.2, 1, a));
}

/* ---- roofs: nothing is wet, and no rain falls, under one ---- */
/* a roof is a ridge: [structure, half width, half length, height at the walls, height at the ridge] */
/* (a silo's roof is round: half length -1. A car, a privy, the cloth over a stand: a box, no eaves to speak of) */
const WX_BOX = {car: [.62, .82, 1.38], outhouse: [.66, .66, 2.2], stand: [.84, .84, 3.38], silo: [SILO.eave, -1, 0]}, WX_FULL = 1e4;
function wxRoofOf(r) { const H = HOUSE[r.t]; return H ? [H.w, H.l, r.h + H.h, r.h + H.top] : r.t == 'camp' && tentUp(r) ? [1.15, 1.25, r.h + .07, r.h + 1.45] : null }
/* how fast a drop is carried along by the wind at full strength, and how fast it falls (m/s): a storm's drops are heavy
   and flung sideways, plain rain comes down nearly straight */
const wxCarry = () => 3 + 4.4 * wxAt().s, wxFall = () => 8.2 + 1.6 * wxAt().s;
/* how far a drop drifts down the wind for each metre it falls (31c draws them so) */
const wxLean = (x, z) => min(1.6, wxGust(x, z)) * wxCarry() / wxFall();
const wxGapsOf = r => r.t == 'cabin' ? CABIN_ROOF : r.t == 'house' ? FARMH_ROOF : null;
/* is p under a roof? pad widens it to the eaves. Rain leans with the wind, so it is the spot of the roof the drop would have
   come through that counts: a gap in the boards lets it in (and the wind blows it in under the eaves, but not through a wall) */
function wxUnder(p, pad = .1) {
  if (cragIn(p)) return 1; if (siloIn(p)) return 1;   /* under a silo's roof (22e) */
  for (const q of propsAt(p[0], p[2])) { const b = WX_BOX[q.k]; if (b && b[1] > 0) { const [u, w] = pL(q, p[0], p[2]); if (abs(u) < b[0] && abs(w) < b[1] && p[1] < q.y + b[2] - .03) return 1 } }
  const s = structAt(p[0], p[2]); if (!s) return 0; const f = wxRoofOf(s); if (!f) return 0;
  const [u0, w0] = toLoc(s, p[0], p[2]), in0 = abs(u0) < f[0] && abs(w0) < f[1];
  if (s.t == 'house') { if (abs(u0) < FARMH.w + .1 && w0 > FARMH.l && w0 < FARMH.porch + .1) return p[1] < s.h + farmPorchY(w0) ? 1 : 0; if (in0 && farmCeil(u0, w0) && p[1] < s.h + FARMH.h) return 1 }
  if (abs(u0) >= f[0] + pad || abs(w0) >= f[1] + pad) return 0;
  const y = lerp(f[3], f[2], abs(u0) / f[0]); if (p[1] >= y - .05) return 0;
  if (HOUSE[s.t]) { const k = (y - p[1]) * wxLean(p[0], p[2]), q = toLoc(s, p[0] - WX.wd[0] * k, p[2] - WX.wd[1] * k); if (roofOpen(s, q[0], q[1])) return 0 }   /* where it caved in (88m) */
  const H = wxGapsOf(s); if (!H) return 1;
  const k = (y - p[1]) * wxLean(p[0], p[2]), [u, w] = toLoc(s, p[0] - WX.wd[0] * k, p[2] - WX.wd[1] * k);
  if (abs(u) >= f[0] || abs(w) >= f[1]) return in0 ? 1 : abs(u) < f[0] + pad && abs(w) < f[1] + pad ? 1 : 0;
  const i = floor((w - H.z0) / H.dz); return i >= 0 && i < H.n && H.gaps[u > 0 ? 1 : 0] >> i & 1 ? 0 : 1;
}
function wxRoofs(cam) {
  if (WXN.rt > T0 - .5 && WXN.rt <= T0) return; WXN.rt = T0;
  const L = []; for (const r of REGL) { if (!r.S) continue; const d = hypot(r.x - cam[0], r.z - cam[2]); if (d < 70) { const f = wxRoofOf(r); if (f) L.push([d, r, f]) } }
  /* small roofs among the props round you, and the silos */
  for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) for (const p of propsAt(cam[0] + gx * FG, cam[2] + gz * FG)) {
    const b = WX_BOX[p.k]; if (!b || L.some(q => q[1] === p)) continue; const d = hypot(p.x - cam[0], p.z - cam[2]); if (d > 40 || p.k == 'silo' && carG(p) & 4) continue;
    L.push([d, p, p.k == 'silo' ? [b[0], -1, p.y + siloRoof(b[0]), p.y + siloRoof(0)] : [b[0], b[1], p.y + b[2], p.y + b[2]]]) }
  L.sort((a, b) => a[0] - b[0]); WXN.rn = min(6, L.length); WXN.RH.fill(0);
  for (let i = 0; i < WXN.rn; i++) { const [, r, f] = L[i]; WXN.RA.set([r.x, r.z, cos(r.yaw), sin(r.yaw)], i * 4); WXN.RB.set(f, i * 4); const H = wxGapsOf(r); WXN.RC.set(H ? [H.gaps[0], H.gaps[1], H.z0, H.dz] : [0, 0, 0, 0], i * 4);
    /* the farmhouse's ceiling (dry under it whatever the roof lets in): how high, and the part of the front room without one; how many holes the creature made */
    const W = r.S && wallOf(r), Q = (W && W.rf || []).slice(-2); WXN.RD.set([r.t == 'house' ? r.h + FARMH.h : -WX_FULL, -.4, 3.35, Q.length], i * 4); Q.forEach((q, k) => WXN.RH.set(q, i * 8 + k * 4)) }
}

/* ---- what the weather does to the senses (players hear it in their speakers, AI in these numbers) ---- */
/* how far a sound carries, times its usual reach: rain and wind drown it, a calm carries it, thunder covers all */
function wxEar(p) {
  const W = wxAt(), in_ = p && wxUnder(p) ? .55 : 1;
  let k = (1 - .5 * smooth(.05, .9, W.r) * in_) * (1 - .3 * smooth(.45, 1, W.w) * in_) * (1 + .4 * W.calm) * (1 - .3 * W.sn * in_)/* snow in the air swallows it */;
  return k * (1 - .5 * wxThunder());
}
/* thunder rolling over right now (0..1) */
function wxThunder(t = G.t || 0) { let v = 0; for (const b of WXN.bolts) { const q = t - b.t - b.d / 340; if (q > 0 && q < 5) v = max(v, min(1, b.k) * smooth(0, .15, q) * (1 - smooth(1.5, 5, q))) } return v }
/* how far an eye reaches, times its usual reach: fog, and a little in heavy rain */
function wxSee() { const W = wxAt(); return (1 - .72 * smooth(.12, 1, W.f)) * (1 - .2 * W.r) * (1 - .34 * W.sn) }
/* how well heat shows: rain cools and hides it a little, fog too */
function wxHeat() { const W = wxAt(); return (1 - .28 * W.r) * (1 - .22 * smooth(.2, 1, W.f)) * (1 - .2 * W.sn) }
/* insects and frogs near a listener: silent in a hush, in rain, and round a monster (0 singing .. 1 silent) */
function wxHush(p) {
  const W = wxAt(); let h = max(W.hush, .7 * smooth(.6, .95, W.w));
  if (G.phase == 'play') for (const m of monsters()) if (alive(m) && monShown(m)) h = max(h, smooth(52, 24, dist(m.pos, p)));
  return h;
}

/* ---- on the host: what rain does over time ---- */
/* a torch carried in heavy rain hisses down and goes out after a minute and a half in the open (never a flashlight, a lamp
   or a campfire); under a roof or once the rain eases it recovers */
function wxTorch(e, dt) {
  const L = e.lt || e.tool; if (!L || L.k != 'torch' || !L.lit) { if (e.rw) e.rw = 0; return }
  const r = wxAt().r; if (r < .55 && !e.rw) return;
  e.rw = r > .55 && !wxUnder(e.pos) ? (e.rw || 0) + dt * smooth(.5, 1, r) / 80 * (.6 + .4 * canopyAt(e.pos[0], e.pos[2])) : max(0, (e.rw || 0) - dt / 15);
  if (e.rw >= 1) { e.rw = 0; L.lit = 0; emit('snd', {n: 'snuff', p: e.pos}) }
}
