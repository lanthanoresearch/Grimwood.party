/* ===== Each monster with numbers of its own (owner message 373; docs/work/mon-each.md) =====
   What the host set for one monster goes with it, m.mx (and x in a plan, 39ba; mx in the night's setup). Every number is a step, 0 to 3:
     l  its difficulty: that step for everything that has no step of its own
     h  how clever the AI plays it (hardOf)       t  how much life (monLife)      d  how hard its blows land (monBlow)
     r  how fast it runs, walks and climbs (monMul)      s  how far it sees and hears (monSen)
   and yes or no, 1 or 0:  p  it has its power (monSightOn)      b  it comes back after it was killed (monReturnOn, Survive the night)
   What is missing is as the game has it. A monster without any, and every monster of a page from before, plays as it always did. */
const MXK = {h: 3, t: 3, d: 3, r: 3, s: 3, p: 1, b: 1}, MXL = ['h', 't', 'd', 'r', 's'];
const MX_BLOW = [.7, 1, 1.25, 1.6], MX_RUN = [.9, 1, 1.07, 1.15], MX_SEN = [.75, 1, 1.25, 1.5];
/* only what is known and in its limits: from a save, another page, anything. undefined: nothing of its own */
function mxClean(x) {
  if (!x || typeof x != 'object') return undefined; const o = {}, st = (k, n) => { const v = x[k]; if (Number.isInteger(v) && v >= 0 && v <= n) o[k] = v };
  st('l', 3); for (const k in MXK) st(k, MXK[k]); return Object.keys(o).length ? o : undefined;
}
/* one number of a monster's (m, or what the setup has of it); undefined: as the game has it */
const mxV = (m, k) => { const x = m && m.mx; return x ? x[k] ?? (MXL.includes(k) ? x.l : undefined) : undefined };
const mxMul = (m, k, T) => T[mxV(m, k) ?? 1] ?? 1, monBlow = m => mxMul(m, 'd', MX_BLOW), monRun = m => mxMul(m, 'r', MX_RUN), monSen = m => mxMul(m, 's', MX_SEN);
/* what somebody's page has to know to play it (px, sent on joining): one from before moves and sees as it always did, so
   those two stay as they were for it; the rest the host decides */
const MX_PAGE = 1, mxFor = (x, p, mine) => { x = mxClean(x); return x && p && !mine && !(p.px >= MX_PAGE) ? {...x, r: 1, s: 1} : x };
