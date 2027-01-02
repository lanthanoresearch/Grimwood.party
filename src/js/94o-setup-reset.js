/* ===== How a game is set up stays as it was, on every device its own, until somebody puts it back (owner message 489) =====
   SET is kept on the device with every change (94-play-flow saveSet): the next game there begins as the last one was set up. Nothing but these two puts it
   back: the main options, and the ones under Advanced. They are on the setup itself and in Settings, Game.
   (Its name, who can join and what you want to be are not options: they stay.) */
const MAIN_KEYS = ['mode', 'len', 'last', 'goals', 'flares', 'wake', 'monBack', 'max', 'hn', 'mon', 'mk', 'who', 'soloWho', 'pick', 'cast', 'bar', 'no', 'sec', 'fill', 'late'], MAIN_OPT = ['map', 'sea', 'wx', 'tough', 'hard', ...AMTS.map(a => a[0])];
const sameMain = s => MAIN_KEYS.every(k => k == 'pick' || k == 'max' || k == 'hn' && setHn(s) == setHn(SET_DEF) || JSON.stringify(s[k] ?? null) == JSON.stringify(SET_DEF[k] ?? null) || k == 'cast' && mcDef(s)) && MAIN_OPT.every(k => (s.opt[k] ?? SET_DEF.opt[k]) == SET_DEF.opt[k]) && !s.each && s.opt.mnv == null;
/* one Beast, anybody's, with nothing of its own changed (the setup writes its monsters down as soon as it is looked at) */
const mcDef = s => { const L = s.cast && s.cast.L; return !L || L.length == 1 && L[0].k == 'b' && /^[ra]$/.test(L[0].w || 'r') && !Object.keys(L[0].x || {}).length };
/* the player's own setup: while they run a game that is not theirs it waits in LB.mine */
const setupMine = () => LB.mine || SET;
/* part 'main' or 'adv' of a setup, as the game comes */
function setupStd(s, part) {
  const o = {...s.opt}, D = JSON.parse(JSON.stringify(SET_DEF));
  if (part == 'main') { for (const k of MAIN_KEYS) s[k] = D[k]; delete s.each; for (const k of MAIN_OPT) o[k] = D.opt[k]; delete o.mnv; delete o.obj; const g = (s.gf || {})[s.mode]; o.gunfullSet = typeof g == 'boolean'; o.gunfull = o.gunfullSet ? g : false }
  else { for (const k of ADV_KEYS) o[k] = D.opt[k]; for (const k of ['ff', 'ffm', 'boot', 'autob', 'specM', 'items']) delete o[k]; delete s.gf; o.gunfull = s.mode == 'hunt'; o.gunfullSet = false }
  s.opt = o; return s;
}
function setupReset(part) {
  const s = setupMine(); if (s === SET && LB.host && LB.code && setLocked()) { toast('Not while your game is open. Close it first.', 4); return }
  if (s === SET) { mixKeep(); mxWas = null } setupStd(s, part);
  if (s === SET && LB.host && !$('lobby').hidden) svL(); else saveSet();
  toast(part == 'adv' ? 'Advanced options are back to the defaults' : 'The game setup is back to the defaults');
}
const setupAsk = (part, then) => dlgOpen({title: part == 'adv' ? 'Reset the advanced options?' : 'Reset the game setup?', text: part == 'adv' ? 'Everything under Advanced options goes back to how the game comes. The main options stay.' : 'Mode, map, humans and monsters go back to how the game comes. The advanced options and your saved setups stay.',
  buttons: [['Cancel', 'txt'], ['Reset', 'big', () => { setupReset(part); then && then() }]], cls: 'ask', focus: 0});

/* ---------- in Settings, Game ---------- */
/* what Settings itself goes back to. The controls have a button of their own for each way of playing (81c); words and blood, the hand you use, the
   account and who may write to you are left alone */
const SETS_STD = ['realistic', 'glow', 'grab', 'pick', 'kitw', 'heads', 'hear', 'units', 'bright', 'zoomp', 'zoomm', 'full', 'turn', 'ori', 'fp', 'torch', 'vol', 'volSfx', 'volAmb', 'volMusic', 'mono', 'txt', 'calm', 'softl', 'shake'];
function setsReset() {
  for (const k of SETS_STD) if (k in SET0) S[k] = JSON.parse(JSON.stringify(SET0[k])); S.gfx = {p: 'auto'}; saveAll(); accApply(); gfxApply(); scrSet(false); if (typeof menuSync == 'function') menuSync(); drawSet(); toast('Your settings are back to the defaults');
}
function resetRows() {
  return [setHead('Back to the defaults'),
    btnCtl('Game setup', 'Reset', () => setupAsk('main'), 'Mode, map, humans and monsters of the games you make. They stay as you left them on this device until you reset them.'),
    btnCtl('Advanced options of a game', 'Reset', () => setupAsk('adv'), 'Everything under Advanced options when you make a game.'),
    btnCtl('All settings', 'Reset', () => dlgOpen({title: 'Reset all settings?', text: 'Game, graphics, display, audio and accessibility go back to how the game comes, on this device. Your controls, your account and your person stay.', buttons: [['Cancel', 'txt'], ['Reset', 'big', setsReset]], cls: 'ask', focus: 0}), 'Everything here on this device. Each way of playing has its own button under Controls.')];
}
