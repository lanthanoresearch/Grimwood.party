/* ===== How hard a night is: one choice for every mode (docs/work/hard-find.md, owner message 155) =====
   Easy, Normal, Difficult, Gut-wrenching, Insane. A level is nothing but the settings below, all of them settings you can
   see and change one by one (the monster's own section, Advanced options): there is nothing hidden in it. Change one and
   the choice says Custom, and Custom keeps your own numbers for when you come back to it.
   Each line: the setting, and its value from Easy to Insane. The numbers were set with nights played by AI people
   (scripts/measure-levels.mjs; the table and the results are in the work file). */
const LV_N = ['Easy', 'Normal', 'Difficult', 'Gut-wrenching', 'Insane'];
const LV_ALL = {
  hard: [0, 1, 2, 3, 3],         // how well an AI monster plays
  tough: [0, 1, 1, 2, 3],        // its strength (its life)
  wake: [60, 0, 0, 0, 0],        // when it wakes, seconds
  comp: [2, 1, 1, 1, 0],         // the bots on your side
  nb: [2, 2, 2, 2, 2], nw: [3, 2, 2, 1, 1], na: [3, 2, 1, 1, 1], nm: [3, 2, 1, 1, 0], ng: [3, 2, 1, 1, 0], nl: [3, 2, 2, 1, 1],   // how much there is to find
  dark: [0, 1, 1, 2, 3],
};
const LV_MODE = {
  reach: {far: [0, 1, 2, 2, 3], way: [0, 1, 2, 3, 3]},
  obj: {goals: [3, 4, 5, 6, 8], spr: [0, 1, 1, 2, 2], way: [0, 1, 2, 3, 3]},
  night: {cold: [0, 1, 1, 2, 2]},
  hunt: {howl: [0, 1, 1, 2, 2]},
};
const LV_TOP = ['wake', 'goals'];   // (these stand beside opt in a setup, the others in it)
const LV_DEF = {far: 1, way: 1, spr: 1, cold: 1, howl: 1, hard: 1, tough: 1, comp: 1, dark: 1, wake: 0, goals: 4};
const lvTable = mode => ({...LV_ALL, ...LV_MODE[mode]});
const lvGet = (s, k) => LV_TOP.includes(k) ? +(s[k] ?? LV_DEF[k]) : +((s.opt || {})[k] ?? LV_DEF[k] ?? 2);
/* the level a setup is (0 to 4), or -1 when it is nobody's but your own */
function levelOf(s) {
  const T = Object.entries(lvTable(modeId(s)));
  for (let l = 0; l < LV_N.length; l++) if (T.every(([k, v]) => lvGet(s, k) == v[l])) return l;
  return -1;
}
/* a setup's own numbers of what a level sets, and a setup with these (or a level's) numbers in it */
const lvPick = s => Object.fromEntries(Object.keys(lvTable(modeId(s))).map(k => [k, lvGet(s, k)]));
const lvNums = (mode, l) => Object.fromEntries(Object.entries(lvTable(mode)).map(([k, v]) => [k, v[l]]));
function lvPut(s, N) { s.opt = {...s.opt}; for (const [k, v] of Object.entries(N)) if (LV_TOP.includes(k)) s[k] = v; else s.opt[k] = v }
/* its name, for a title and the list of open games ('' for your own mix and for a game from before this) */
const lvTxt = m => m && m.lv != null && LV_N[m.lv] ? LV_N[m.lv] : '';

/* ---------- what these settings do in the night ---------- */
/* how far from the middle the tasks of Objectives are spread, how fast the cold comes, how often the hunted monster howls */
const sprK = () => [.62, 1, 1.45][optN('spr', 2) ?? 1];
const coldK = () => [.6, 1, 1.6][optN('cold', 2) ?? 1];
const howlK = () => [.65, 1, 1.9][optN('howl', 2) ?? 1];
