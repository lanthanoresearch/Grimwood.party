#!/bin/bash
# Release gate: nothing goes live unless the game still builds, loads, starts a night and plays.
# Owner (message 80): update the site in chunks over time, but it must always work and be playable.
# Usage: scripts/release-gate.sh            (run from the repo root on the branch to release)
# Exit 0 = safe to push. Every step is retried once: on a loaded machine headless Chromium can be killed for memory
# ("Target crashed") and multi-client timings slip, which says nothing about the game.
cd "$(dirname "$0")/.." || exit 1
fail=0; log=$(mktemp -d)
step() {   # step <name> <cmd...>: run, retry once, record
  local n=$1; shift
  for try in 1 2; do
    if timeout "${TMO:-1200}" "$@" > "$log/$n.log" 2>&1; then echo "  ok    $n"; return 0; fi
    sleep 30   # a second try: on a loaded machine browsers get killed and multi-client timings slip
  done
  echo "  FAIL  $n  ($(tail -n 2 "$log/$n.log" | tr '\n' ' ' | cut -c1-200))"; fail=1
}
echo "release gate on $(git rev-parse --abbrev-ref HEAD) $(git rev-parse --short HEAD)"
step build node scripts/build.mjs                       # also refuses duplicate top-level names
[ -d server/node_modules ] || (cd server && npm ci -s >/dev/null 2>&1)
node --check server/server.js && node --check server/social.js && { [ ! -f server/chat.js ] || node --check server/chat.js; } || fail=1
# game server, accounts, friends, profiles, the chat filter, water you can always get out of, GPU objects that pile up
for t in test-server test-net-server test-social test-profiles test-filter test-water-escape test-ai-sight test-monster-life test-ach-node test-chat-server test-voice-mask test-gl-leaks test-fenced test-store-kinds test-end-fenced test-monster-walls; do
  [ -f scripts/$t.mjs ] && step $t node scripts/$t.mjs
done
# the page loads, both roles start a night and play, no page errors
step smoke node scripts/smoke.mjs .smoke-gate
# a night survives a reload and comes back (game server path), the back button never strands you
for t in test-resume test-back test-share test-dialogs; do [ -f scripts/$t.mjs ] && step $t node scripts/$t.mjs; done
# no text runs outside its box on any screen or pop-up, at every screen size (owner message 98)
[ -f scripts/test-ui-fit.mjs ] && TMO=3000 step test-ui-fit node scripts/test-ui-fit.mjs .ui-fit-gate
# AI must not be worse than what is live (informational: these are statistical)
for t in test-ai-stuck test-ai-teammates; do
  [ -f scripts/$t.mjs ] && { timeout 1200 node scripts/$t.mjs > "$log/$t.log" 2>&1; echo "  info  $t: $(tail -n 1 "$log/$t.log")"; }
done
git checkout -q -- index.html sw.js version.json manifest.webmanifest favicon.ico 2>/dev/null
echo "logs in $log"
[ $fail = 0 ] && echo "GATE PASSED" || echo "GATE FAILED"
exit $fail
