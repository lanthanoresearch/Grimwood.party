// For the voice tests (test-voice-echo.mjs, test-chat-voice.mjs) on a busy machine.
import {spawnSync, execFileSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
/* RT=1 (root): the browser's audio and call threads run at a real-time priority, as they do on a player's machine, so
   a machine busy with other work does not tear the sound apart (an echo canceller cannot follow that) */
export function audioRT() {
  if (!process.env.RT) return;
  const ps = execFileSync('ps', ['-eo', 'pid=,ppid=']).toString().trim().split('\n').map(l => l.trim().split(/\s+/).map(Number)), mine = new Set([process.pid]);
  for (let grew = true; grew;) { grew = false; for (const [p, pp] of ps) if (mine.has(pp) && !mine.has(p)) { mine.add(p); grew = true } }
  mine.delete(process.pid); let n = 0;
  for (const p of mine) try { const svc = /AudioService/.test(readFileSync(`/proc/${p}/cmdline`, 'utf8')); for (const t of readdirSync(`/proc/${p}/task`)) if ((svc || /audio|rtc/i.test(readFileSync(`/proc/${p}/task/${t}/comm`, 'utf8'))) && !spawnSync('chrt', ['-r', '-p', '2', t]).status) n++ } catch (e) {}
  console.log('real-time priority for', n, 'audio threads');
}
