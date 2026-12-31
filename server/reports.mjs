#!/usr/bin/env node
// Reports from players (owner msg 87): read them, and act on them. Run on the server:
//
//   node /opt/grimwood/server/reports.mjs                 the newest reports, and who is reported most
//   node /opt/grimwood/server/reports.mjs all             every report
//   node /opt/grimwood/server/reports.mjs of <account>    the reports about one account
//   node /opt/grimwood/server/reports.mjs ban <account> [why]   keep them out of game chat and voice
//   node /opt/grimwood/server/reports.mjs unban <account>
//   node /opt/grimwood/server/reports.mjs bans            who is kept out
//   node /opt/grimwood/server/reports.mjs boots           who is out of public games for a week (booted by three people within a day)
//   node /opt/grimwood/server/reports.mjs letin <account> let them into public games again now
//
// Reports are in data/reports.jsonl (written by chat.js). A ban goes into data/chat-bans.json; the running server
// reads it again within 10 seconds (no restart). Banned players still play; they cannot send or read game chat,
// and nobody gets their voice. The weeks out of public games are in data/public-boots.json (boots.js), read again at once. DATA_DIR changes the data folder, as for the server.
import {readFileSync, writeFileSync, renameSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const DATA = process.env.DATA_DIR || join(dirname(fileURLToPath(import.meta.url)), 'data');
const REP = join(DATA, 'reports.jsonl'), BANS = join(DATA, 'chat-bans.json'), BOOTS = join(DATA, 'public-boots.json');
const WHY = {harass: 'harassment', hate: 'hate', sexual: 'sexual talk', personal: 'personal details', minor: 'seems under 18', cheat: 'cheating', spam: 'spam', other: 'other'};
const [cmd = 'new', arg, ...rest] = process.argv.slice(2);

const reports = () => existsSync(REP) ? readFileSync(REP, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : [];
const bansRead = () => { try { return JSON.parse(readFileSync(BANS, 'utf8')); } catch (e) { return {byAcc: {}}; } };
const bansWrite = j => { const t = BANS + '.tmp'; writeFileSync(t, JSON.stringify(j, null, 1)); renameSync(t, BANS); };
const who = (id, name, fc) => `${name || '(no name)'} [${id}${fc ? ' ' + fc : ''}]`;
function show(r) {
  console.log(`${r.at.replace('T', ' ').slice(0, 16)}  ${who(r.of, r.ofName, r.ofFc)}  for ${WHY[r.why] || r.why}  (by ${who(r.by, r.byName)}${r.code ? ', game ' + r.code : ''})`);
  if (r.note) console.log('    note: ' + r.note);
  for (const l of r.lines || []) console.log('    | ' + l);
}

if (cmd === 'new' || cmd === 'all') {
  const R = reports(), B = bansRead().byAcc || {};
  if (!R.length) { console.log('No reports.'); process.exit(0); }
  for (const r of cmd === 'all' ? R : R.slice(-20)) show(r);
  /* who is reported most, by how many different people */
  const by = new Map();
  for (const r of R) { const o = by.get(r.of) || {name: r.ofName, n: 0, from: new Set()}; o.n++; o.from.add(r.by); by.set(r.of, o); }
  console.log('\nMost reported:');
  for (const [id, o] of [...by].sort((a, b) => b[1].from.size - a[1].from.size || b[1].n - a[1].n).slice(0, 10))
    console.log(`  ${who(id, o.name)}  ${o.n} report${o.n > 1 ? 's' : ''} from ${o.from.size} ${o.from.size > 1 ? 'people' : 'person'}${B[id] ? '  (banned)' : ''}`);
  console.log(`\n${R.length} report${R.length > 1 ? 's' : ''} in all. Ban someone from chat and voice:  node ${process.argv[1]} ban <account>`);
} else if (cmd === 'of' && arg) {
  const R = reports().filter(r => r.of === arg || r.ofFc === arg);
  if (!R.length) console.log('No reports about ' + arg + '.'); else R.forEach(show);
} else if (cmd === 'ban' && arg) {
  const j = bansRead(); j.byAcc = j.byAcc || {};
  const r = reports().find(r => r.of === arg || r.ofFc === arg), id = r ? r.of : arg;
  j.byAcc[id] = {at: new Date().toISOString(), why: rest.join(' ') || 'reports', name: r ? r.ofName : ''};
  bansWrite(j); console.log(`${who(id, r && r.ofName)} is kept out of game chat and voice (within 10 s).`);
} else if (cmd === 'unban' && arg) {
  const j = bansRead(); if (j.byAcc && j.byAcc[arg]) { delete j.byAcc[arg]; bansWrite(j); console.log(arg + ' may chat and talk again.'); } else console.log(arg + ' was not banned.');
} else if (cmd === 'bans') {
  const B = Object.entries(bansRead().byAcc || {});
  if (!B.length) console.log('Nobody is banned.'); else for (const [id, b] of B) console.log(`  ${who(id, b.name)}  since ${b.at.slice(0, 10)}: ${b.why}`);
} else if (cmd === 'boots' || cmd === 'letin' && arg) {
  let j = {}; try { j = JSON.parse(readFileSync(BOOTS, 'utf8')); } catch (e) {}
  const by = j.by || {};
  if (cmd === 'boots') {
    const L = Object.entries(by).filter(([, e]) => e.till > Date.now()).sort((a, b) => a[1].till - b[1].till);
    if (!L.length) console.log('Nobody is out of public games.');
    for (const [k, e] of L) console.log(`  ${e.name || '(no name)'} [${k.replace(/^a/, '')}]  until ${new Date(e.till).toISOString().slice(0, 16).replace('T', ' ')} UTC`);
  } else {
    const k = ['a' + arg, arg].find(k => Object.hasOwn(by, k));
    if (!k) console.log(arg + ' is not out of public games.');
    else { delete by[k]; writeFileSync(BOOTS + '.tmp', JSON.stringify(j)); renameSync(BOOTS + '.tmp', BOOTS); console.log(arg + ' may play public games again.'); }
  }
} else {
  console.log('Usage: node reports.mjs [all | of <account> | ban <account> [why] | unban <account> | bans | boots | letin <account>]'); process.exit(1);
}
