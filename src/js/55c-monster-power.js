/* ===== The monster's power (docs/work/mode-rules.md; more monsters: docs/work/three-monsters.md) =====
   Every kind of monster has one power of its own, and a game can be played with or without it. Game setup shows it in
   the monster's own section, by its name; the monster player's button, How to play and the first lessons are there only
   while it has it, and an AI monster does without it too (its senses ask m.pow, which nothing turns on then).
   opt: the setting that takes it away (false; anything else is on, also in setups from before). key: the button it is on.
   A new kind of monster adds its power here and its kind to MON_PWR. */
const POWERS = {heat: {n: 'Heat vision', opt: 'mnv', key: 'sight', ic: 'heat'}, echo: {n: 'Sound vision', opt: 'mnv', key: 'sight', ic: 'echo'},
  form: {n: 'Change shape', opt: 'mnv', key: 'sight', ic: 'shape'},
  fly: {n: 'Fly', opt: 'mnv', key: 'sight', ic: 'wings'}};
const MON_PWR = ['heat', 'echo', 'form', 'fly'];   // by kind of monster (39b-monsters)
/* the other button of the monster's: its voice, by kind and by what the night lets it do. The Beast roars; the Pale One clicks to see (53b), and shrieks
   where there is no sound sight tonight */
const CALLS = {screech: {n: 'Screech', ic: 'roar', w: 'Screech. Everybody near hears it, and some scream'}, roar: {n: 'Roar', ic: 'roar', w: 'Roar. Everybody near hears it, and some scream'}, click: {n: 'Click', ic: 'click', w: 'Click, again and again if you like: each one shows you more of the woods, and who moves. They hear it too'}, shriek: {n: 'Shriek', ic: 'roar', w: 'Shriek. Everybody near hears it, and some scream'}};
const callOf = m => CALLS[isShrike(m) ? 'screech' : !isPale(m) ? 'roar' : clicker(m) ? 'click' : 'shriek'];
/* ... in words for the lists: in a night yours, in the menus both */
const callWord = () => G.phase != 'menu' && G.me && G.me.mon ? callOf(G.me).n : 'Roar or click';
/* not yet again: its button is dim (a click goes again as soon as it is pressed) */
const callWait = m => !clicker(m) && m.roarT > 0;
const powerOf = m => POWERS[MON_PWR[mtypeOf(m)]];
/* is its power a sight of its own, that can be on (m.pow)? */
const powerEyes = m => ['heat', 'echo'].includes(MON_PWR[mtypeOf(m)]);
const powerOn = (P, o) => o ? o[P.opt] !== false : monSightOn(G.me);
/* the powers a setup's monsters can have (one line each in the monster's section). K: the kinds (39ba mcKinds) */
const powersIn = K => MTYPES.map((t, i) => (K || ['b']).some(k => k == t.k || k == 'r' && !t.soon) && POWERS[MON_PWR[i]]).filter((p, i, A) => p && A.indexOf(p) == i);
/* a line of How to play or a lesson about a button: not when the button does nothing tonight */
const powerKey = k => { const P = Object.values(POWERS).find(p => p.key == k); return !P || powerOn(P) };
