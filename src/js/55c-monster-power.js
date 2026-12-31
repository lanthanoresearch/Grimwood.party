/* ===== The monster's power (docs/work/mode-rules.md; more monsters: docs/work/three-monsters.md) =====
   Every kind of monster has one power of its own, and a game can be played with or without it. Game setup shows it in
   the monster's own section, by its name; the monster player's button, How to play and the first lessons are there only
   while it has it, and an AI monster does without it too (its senses ask m.pow, which nothing turns on then).
   opt: the setting that takes it away (false; anything else is on, also in setups from before). key: the button it is on.
   A new kind of monster adds its power here and its kind to MON_PWR. */
const POWERS = {heat: {n: 'Heat vision', opt: 'mnv', key: 'sight', ic: 'eye'}, echo: {n: 'Sound vision', opt: 'mnv', key: 'sight', ic: 'echo'}};
const MON_PWR = ['heat', 'echo'];   // by kind of monster (39b-monsters)
const powerOf = m => POWERS[MON_PWR[mtypeOf(m)]];
const powerOn = (P, o) => (o || G.setup && G.setup.opt || {})[P.opt] !== false;
/* the powers a setup's monsters can have (one line each in the monster's section). K: the kinds (39ba mcKinds) */
const powersIn = K => MTYPES.map((t, i) => (K || ['b']).some(k => k == t.k || k == 'r') && POWERS[MON_PWR[i]]).filter((p, i, A) => p && A.indexOf(p) == i);
/* a line of How to play or a lesson about a button: not when the button does nothing tonight */
const powerKey = k => { const P = Object.values(POWERS).find(p => p.key == k); return !P || powerOn(P) };
