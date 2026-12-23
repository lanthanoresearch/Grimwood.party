// For the voice tests (test-voice-echo.mjs, test-chat-voice.mjs) on a busy machine.
import {spawnSync, execFileSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
/* RT=1 (root): the browser's audio and call threads run at a real-time priority, as they do on a player's machine, so
   a machine busy with other work does not tear the sound apart (an echo canceller cannot follow that). RT=all: the whole
   browser and the server, for a machine so busy that the pages themselves hardly run (they then drop out of the game). */
export function audioRT() {
  if (!process.env.RT) return;
  const ps = execFileSync('ps', ['-eo', 'pid=,ppid=']).toString().trim().split('\n').map(l => l.trim().split(/\s+/).map(Number)), mine = new Set([process.pid]);
  for (let grew = true; grew;) { grew = false; for (const [p, pp] of ps) if (mine.has(pp) && !mine.has(p)) { mine.add(p); grew = true } }
  mine.delete(process.pid); let n = 0; const all = process.env.RT == 'all';
  for (const p of mine) try { const svc = /AudioService/.test(readFileSync(`/proc/${p}/cmdline`, 'utf8')); for (const t of readdirSync(`/proc/${p}/task`)) { const snd = svc || /audio|rtc/i.test(readFileSync(`/proc/${p}/task/${t}/comm`, 'utf8')); if ((snd || all) && !spawnSync('chrt', ['-r', '-p', snd ? '2' : '1', t]).status) n++ } } catch (e) {}
  console.log('real-time priority for', n, all ? 'threads' : 'audio threads');
}
