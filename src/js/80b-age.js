/* ===== Under 18 or not: what this device knows, and what follows from it (owner msgs 182-183) =====
   The question, the parent's code and the talk with the server are in 96a-age.js. Everything else asks only:
   - ageMinor(): is whoever plays here under 18? Then there is no chat of any kind (96b-chat vcs and chatGame), rude
     words are always hidden (71-filter familyOn) and there is less blood and gore;
   - lessGore(): less blood and no bone (always under 18; grown-ups by the switch in Settings, Accessibility). It only
     changes what is drawn, never what happens: the creature smells the same blood (53-sense) in every game.
   What is kept, on this device ('age') and in the account (server/social.js); nothing here says who anybody is:
   v: 'a' 18 or older, 'm' under 18, '' not answered yet
   at: from an older version, which asked for the birthday: the month they turn 18, when it opens by itself
   k: the hash of the stretched code a parent set here (it can check a code, not open an account)
   p: the account has a parent's code        n: how often a code has opened the account        acc: that account
   lk: this device said 18 or older, but the account with this id is under 18: locked while that account is in use
   d: the account has not heard this answer yet        o: opened here without a connection: the key, until the account has it
   w: when wrong codes were tried */
const AGE = {v: '', at: '', k: '', p: 0, n: 0, acc: '', lk: '', d: 0, o: '', w: []};
function ageLoad(a) {
  if (!a || a.v != 'a' && a.v != 'm') return;
  const hex = x => typeof x == 'string' && /^[0-9a-f]{64}$/.test(x) ? x : '', id = x => typeof x == 'string' ? x : '';
  Object.assign(AGE, {v: a.v, at: a.v == 'm' && /^\d{4}-\d{2}-\d{2}$/.test(a.at) ? a.at : '', k: hex(a.k), p: a.p ? 1 : 0, n: +a.n || 0,
    acc: id(a.acc), lk: id(a.lk), d: a.d ? 1 : 0, o: hex(a.o), w: Array.isArray(a.w) ? a.w.filter(isFinite).slice(-40) : []});
}
ageLoad(store.get('age', null));
function ageSave() { const o = {}; for (const k in AGE) if (Array.isArray(AGE[k]) ? AGE[k].length : AGE[k]) o[k] = AGE[k]; if (AGE.v) store.set('age', o); else store.del('age') }
const ageToday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
/* (the day of an older answer has come) */
function ageDue() { if (AGE.v == 'm' && AGE.at && AGE.at <= ageToday()) { AGE.v = 'a'; AGE.at = ''; AGE.n++; ageSave() } }
ageDue();
const ageMinor = () => AGE.v == 'm' || !!AGE.lk && AGE.lk == ME.id;
/* 'a', 'm' or '' */
const ageState = () => ageMinor() ? 'm' : AGE.v;
const lessGore = () => ageMinor() || !!S.less;
/* how much of the blood is drawn */
const GOREK = {drop: .55, stain: .5, skin: .32};
const goreK = k => lessGore() ? GOREK[k] : 1;
