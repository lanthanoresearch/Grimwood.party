// A week out of public games for whoever is booted by three different people within a day (owner message 372;
// docs/PROTOCOL.md "Three boots"). Only this server writes it down, and only when doors.js saw all of it: a public game's
// night, a kill its host reported, an attack of theirs before it, and the answer of the one who died.
//
// Kept in data/public-boots.json: {salt, by: {key: {name, dv, L: [{at, a, d, ip}], at, till}}}. key: 'a' + account id, or the
// page's device id for somebody without an account. L: who booted them within the last day (account, device and address are
// kept as salted hashes, only to tell whether two of them are the same person). When the week is over the entry goes, so
// they start again from nothing. The file is read again whenever it changed: `node server/reports.mjs letin <account>`
// lifts a week at once, without a restart.
import {readFileSync, writeFileSync, renameSync, statSync, mkdirSync} from 'node:fs';
import {createHash, randomBytes} from 'node:crypto';
import {join} from 'node:path';

export const BOOTS_OUT = 3, BOOTS_IN = 864e5, OUT_FOR = 7 * 864e5;

/** @param o.madeAt  account id -> when that account was made (ms), 0 if there is none */
export function makeBoots({DATA, log, madeAt = () => 0}) {
  const FILE = join(DATA, 'public-boots.json');
  let S = {salt: '', by: {}}, seen = -1;
  const mtime = () => { try { const s = statSync(FILE); return s.mtimeMs + s.size / 1e7; } catch (e) { return 0; } };
  const fresh = () => ({salt: randomBytes(12).toString('hex'), by: {}});
  function load() {
    const t = mtime(); if (t === seen) return; seen = t;
    if (!t) { S = fresh(); return; }
    try { const j = JSON.parse(readFileSync(FILE, 'utf8')); S = {salt: String(j.salt || '') || fresh().salt, by: j.by && typeof j.by === 'object' ? j.by : {}}; }
    catch (e) { log('boots: could not read public-boots.json', e.message); if (!S.salt) S = fresh(); }
  }
  function save() {
    try { mkdirSync(DATA, {recursive: true}); writeFileSync(FILE + '.tmp', JSON.stringify(S)); renameSync(FILE + '.tmp', FILE); seen = mtime(); }
    catch (e) { log('boots: could not save public-boots.json', e.message); }
  }
  const h = v => v ? createHash('sha256').update(S.salt + v).digest('hex').slice(0, 24) : '';
  /* one home's address: with IPv6 every device there has its own, and only the first half is the home's */
  const net = ip => { ip = String(ip || '').replace(/^::ffff:/, ''); return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip; };
  const mark = (acc, dv, ip) => ({a: h(acc && 'a' + acc), d: h(dv && 'd' + dv), ip: h(net(ip) && 'i' + net(ip))});
  const one = (x, y) => !!(x.a && x.a === y.a || x.d && x.d === y.d || x.ip && x.ip === y.ip);
  function tidy(now) {
    let n = 0;
    for (const [k, e] of Object.entries(S.by)) {
      if (e.till) { if (e.till <= now) { delete S.by[k]; n++; } continue; }
      const L = (e.L || []).filter(b => now - b.at < BOOTS_IN); if (L.length === (e.L || []).length && L.length) continue;
      n++; if (L.length) e.L = L; else delete S.by[k];
    }
    return n;
  }
  /* until when this one is out of public games (ms), 0: they are not. dv: the device they are on. An account made after
     the week began, on a device of somebody who is out, is that somebody; another person's own account there is not */
  function till(key, acc, dv) {
    load(); const now = Date.now(), e = S.by[key]; if (e && e.till > now) return e.till;
    if (dv) { const d = h('d' + dv); for (const e of Object.values(S.by)) if (e.till > now && e.dv && e.dv === d && (!acc || madeAt(acc) > e.at)) return e.till; }
    return 0;
  }
  /* k booted by v (each {key, acc, dv, ip}). {n: how many different people within a day, till} */
  function add(k, v, name) {
    load(); const now = Date.now(); tidy(now);
    const e = S.by[k.key] || (S.by[k.key] = {L: []}); if (e.till) return {n: BOOTS_OUT, till: e.till};
    const m = mark(v.acc, v.dv, v.ip), same = one(m, mark(k.acc, k.dv, k.ip));   // (the same home as the booted: no word against them)
    if (!same && !e.L.some(b => one(b, m))) e.L.push({at: now, ...m});
    e.name = name || e.name || ''; if (k.dv) e.dv = h('d' + k.dv);
    if (e.L.length >= BOOTS_OUT) { e.at = now; e.till = now + OUT_FOR; e.L = []; log('game', 'booted by three people within a day: out of public games for a week'); }
    if (!e.L.length && !e.till) delete S.by[k.key];
    save(); return {n: e.till ? BOOTS_OUT : e.L.length, till: e.till || 0};
  }
  load(); if (tidy(Date.now())) save();
  setInterval(() => { load(); if (tidy(Date.now())) save(); }, 3600e3).unref();
  return {till, add};
}
