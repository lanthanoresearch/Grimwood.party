/* ===== Each monster with numbers of its own (owner message 373; docs/work/mon-each.md) =====
   What the host set for one monster goes with it, m.mx (and x in a plan, 39ba; mx in the night's setup). Every number is a step, 0 to 3:
     h  how clever the AI plays it (hardOf)       t  how much life (monLife)
   (Blows, speed, eyes and ears are the kind's own and nobody sets them: owner message 438. An older save's d, r and s are left out, and its l, one step for everything, is its h and t)
   and yes or no, 1 or 0:  p  it has its power (monSightOn)      b  it comes back after it was killed (monReturnOn, Survive the night)
   What is missing is as the game has it. A monster without any, and every monster of a page from before, plays as it always did. */
const MXK = {h: 3, t: 3, p: 1, b: 1};
/* only what is known and in its limits: from a save, another page, anything. undefined: nothing of its own */
function mxClean(x) {
  if (!x || typeof x != 'object') return undefined; const o = {}, st = (k, n) => { const v = x[k]; if (Number.isInteger(v) && v >= 0 && v <= n) o[k] = v };
  st('l', 3); if (o.l != null) { o.h = o.l; o.t = o.l; delete o.l } for (const k in MXK) st(k, MXK[k]); return Object.keys(o).length ? o : undefined;
}
/* one number of a monster's (m, or what the setup has of it); undefined: as the game has it */
const mxV = (m, k) => { const x = m && m.mx; return x ? x[k] : undefined };
