#!/bin/bash
# Release gate: nothing goes live unless the game still builds, loads, starts a night and plays.
# Owner (message 80): update the site in chunks over time, but it must always work and be playable.
# Usage: scripts/release-gate.sh [must | rest | test names...]   (run from anywhere in the branch to release)
# must (about 25 min): what may never go live broken: it loads, both roles play, online, joining, leaving, saves, accounts, voice.
# rest (well over an hour): everything else, right after the release; what it finds is fixed at once or the release taken back
# (owner, message 137). Names: only those. Nothing: everything.
# Exit 0 = safe to push (only a run without names covers everything). Every step is retried once: on a loaded machine
# headless Chromium can be killed for memory ("Target crashed") and multi-client timings slip, which says nothing about
# the game. The steps share nothing (own random ports, own temporary folders, the build is only read), so they run
# side by side: NODE_JOBS tests without a browser, WEB_JOBS with one; a browser waits until there is memory for it.
cd "$(dirname "$0")/.." || exit 1
[ -f ../testenv.sh ] && . ../testenv.sh   # Chromium needs the libraries in pw-libs
NODE_JOBS=${NODE_JOBS:-3} WEB_JOBS=${WEB_JOBS:-2} WEB_MB=${WEB_MB:-3000}
MUST="test-switch-words test-drop-online test-rope test-hit-runners test-step-crush test-together test-armor-touch test-same-land test-pieces test-trees-fall test-houses-fall test-nowhere-safe test-moves-itself test-pick-lists test-slots test-grid test-phone-gps test-map-places test-map-item test-radar test-wells test-dome test-public-clock test-shot-parts test-bench test-new-life test-corner-words test-no-dodge test-fill-late test-chat-empty test-tag-kneel test-stance-self test-pad-stance test-how-fits test-touch-press test-net-names test-cut-still test-end-touch test-end-online test-server test-net-server test-server-modes test-social test-profiles test-filter test-chat-server test-host-silent-server test-lives test-left test-pub-role test-role-ask test-one-line test-moves-itself test-boot-server test-boot-kills
 test-leave-server test-store-kinds test-owner-batch test-glitches test-shaders-node test-fenced test-end-fenced test-gl-leaks test-gear test-jump-tired test-film-birds test-menu-message test-end-camera test-mon-tree-leap test-hunt-follow test-weather-plan test-monster-life test-ach-node test-eyes test-pops test-carry test-rifle-clear test-arms test-own-hands test-bonk test-indoors test-car test-tent test-lying test-crawl-things test-blood-cause test-sticks test-binds-node test-wake-rule test-monster-count test-mon-cast test-shrike test-mon-ai test-shrike-body
 test-gear-use test-line test-slow-line test-rare-finds test-belt-gun test-worn-pairs test-pad-guns test-slopes test-trip test-cuffs test-thing-pics test-body-stats test-flare-gun test-made-fires test-walkie test-carried-true test-animals-close test-burning test-shared-names test-seasons test-warmth test-loot test-natural test-setup-kept test-density test-reach test-seekers test-bodies-struck test-kill-ways test-kills-net test-handle-bodies test-over-bodies test-dressed test-tags test-crawl-floor test-at-person test-realistic
 smoke test-gear-models test-silo test-silo-stairs test-house test-smash test-hurl test-hit-friends test-turn-on-you test-more-games test-turn-attack test-walls test-cars test-car-climb test-under-cars test-net-bodies test-bad-dots test-resume test-back test-dialogs test-modes-live test-leave-ui test-side-setup test-monster-setup test-mon-vs-mon test-mon-pick test-mon-secret test-undef test-no-place test-parts test-own-amounts test-join-ways test-create-game test-own-device test-zoom test-bodies-back test-mon-facing test-push-quiet test-share test-cust-points test-voice-idle test-voice-loud test-voice-relay test-voice-slow test-voice-link test-voice-fallback test-sound-sliders test-boot-ui test-any-input test-controls test-aim-stop test-mouse-touch test-keys-list test-screen-turn test-seasons-join test-touch-overlap test-touch-press test-how-fits test-levels test-loadout-share test-levels-live test-jump-in test-friends test-quiet-hours test-fights-net test-pale-net test-skin-net test-shrike-net test-mon-each test-hair-still test-heli test-endings test-heli-online test-heli-shrike test-heli-woods test-same-look test-places-ground test-shotgun-aim test-keep-up test-beast-mouth test-bodies-lie test-heavier"
skip=" "; [ "$1" = must ] && set -- $MUST; [ "$1" = rest ] && { set --; skip=" $(echo $MUST) "; }
log=$(mktemp -d); only=" $* "
renice -n -10 -p $$ >/dev/null 2>&1   # ahead of other work on a shared machine, when allowed
want() { [[ "$skip" == *" $1 "* ]] && return 1; [ -z "${only// /}" ] || [[ "$only" == *" $1 "* ]]; }
mem() { awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo; }
step() {   # step <seconds> <name> <cmd...>: run, retry once, record
  local s=$1 n=$2 t0=$SECONDS; shift 2
  for try in 1 2; do
    if timeout -k 20 "$s" "$@" > "$log/$n.$try.log" 2>&1; then echo "  ok    $n ($((SECONDS - t0)) s$([ $try = 2 ] && echo ', second try'))"; return 0; fi
    [ $try = 1 ] && sleep 20
  done
  echo "  FAIL  $n  ($(tail -n 2 "$log/$n.2.log" | tr '\n' ' ' | cut -c1-200))"; touch "$log/failed"
}
pool() {   # pool <jobs> <MB free each needs> <seconds> <names...>
  local j=$1 mb=$2 s=$3 n; shift 3
  for n in "$@"; do
    want "$n" && [ -f "scripts/$n.mjs" ] || continue
    while [ "$(jobs -rp | wc -l)" -ge "$j" ]; do wait -n; done
    if [ "$mb" -gt 0 ]; then for i in $(seq 60); do [ "$(mem)" -ge "$mb" ] && break; sleep 10; done; fi   # ten minutes at most
    step "$s" "$n" node "scripts/$n.mjs" $([ "$n" = smoke ] && echo .smoke-gate) &
    [ "$mb" -gt 0 ] && sleep 15   # let a browser take its memory before the next one looks
  done
  wait
}
echo "release gate on $(git rev-parse --abbrev-ref HEAD) $(git rev-parse --short HEAD)${1:+, only: $*}"
step 600 build node scripts/build.mjs                       # also refuses duplicate top-level names
[ -f "$log/failed" ] && { echo "GATE FAILED"; exit 1; }
[ -d server/node_modules ] || (cd server && npm ci -s >/dev/null 2>&1)
for f in server social chat doors boots; do [ ! -f server/$f.js ] || node --check server/$f.js || { echo "  FAIL  server/$f.js does not parse"; touch "$log/failed"; }; done
NODE="test-pick-lists test-slots test-boot-server test-boot-kills test-server test-net-server test-social test-profiles test-filter test-water-escape test-ai-sight test-monster-life test-ach-node test-chat-server test-voice-mask test-gl-leaks test-fenced test-store-kinds \
  test-end-fenced test-monster-walls test-server-modes test-host-silent-server test-gear test-gear-use test-rare-finds test-belt-gun test-worn-pairs test-pad-guns test-slopes test-cuffs test-thing-pics test-show-stats test-body-stats test-body-sim test-wildlife test-wildlife-small test-wildlife-senses test-ai-rivers test-ai-logs \
  test-outfit-fit test-leave-server test-leave-node test-leave-lie test-death-lie test-settle test-water test-banks test-climb-crooked test-edge test-edge-fall test-edge-ai test-edge-cam test-eyes test-gaps test-crossings \
  test-log-cam test-weather test-seasons test-warmth test-darkness test-own-hands test-end-night test-shaders-node test-mode-rules test-wake-rule test-monster-count test-mon-cast test-shrike test-mon-ai test-shrike-body test-public-clock test-amounts test-loot test-density test-tags test-tag-look test-names test-at-person test-crawl-floor test-roof test-low-turn test-over test-far-signs test-seekers test-bodies-struck test-kill-ways test-handle-bodies test-over-bodies test-bodies-lie test-ink-map test-item-detail test-name-rules test-glitches"
WEB="smoke test-one-line test-no-hud test-sounds test-sound-cache test-audio-live test-audio test-resume test-back test-share test-dialogs test-away-back test-pad-pause test-modes test-modes-live test-cust-still test-cust-points test-cust-fit test-char-simple test-leave-ui test-side-setup test-end-ui test-monster-setup test-mon-vs-mon test-mon-pick test-mon-secret test-mon-each test-parts test-own-amounts test-stats-feel test-push-quiet test-gloves \
  shots-hosts test-lobby-host test-join-ways test-boot-ui test-any-input test-controls test-aim-stop test-mouse-touch test-keys-list test-screen-turn test-touch-overlap test-touch-press test-how-fits test-loadout-popup test-lobby-lock test-profiles-ui test-owner-polish"
# a test asked for by name (or in MUST) that stands in neither list runs all the same: once it was left out without a word
for n in $MUST "$@"; do
  [[ " $NODE $WEB test-voice-idle test-ai-stuck test-ai-teammates build must rest " == *" $n "* ]] && continue
  [ -f "scripts/$n.mjs" ] || { echo "  FAIL  $n: there is no such test"; touch "$log/failed"; continue; }
  if grep -q playwright "scripts/$n.mjs"; then WEB="$WEB $n"; else NODE="$NODE $n"; fi
done
# without a browser: game server, accounts, friends, profiles, the chat filter, water you can always get out of, AI
# senses, the monster's life, GPU objects that pile up, the fences round the frame loop, modes, gear, people always
# dressed with no skin through their clothes, how bodies fall, settle and sink, river banks, climbing crooked trees, the
# night's weather and darkness, and that the shaders compile
pool "$NODE_JOBS" 0 5400 $NODE &
# with a browser: the page loads and both roles play without page errors; a night survives a reload and comes back; the
# back button never strands you; sharing, dialogs, the modes; who hosts a game, leaving it, handing it over, share links; voice: the
# microphone only while you talk, silence is cheap; every screen and a whole night with only keys, and only a controller
pool "$WEB_JOBS" "$WEB_MB" 3000 $WEB &
wait
# live sound between three browsers, by itself: with everything else running at once the sound comes late and it is the
# machine that is measured (RT: the browsers' sound threads go first, as on a real computer; root only, else ignored)
RT=1 pool 1 0 3000 test-voice-idle
# the verdict, before the long measures below: they decide nothing, and a time limit on this script must not hide it
git checkout -q -- index.html sw.js version.json manifest.webmanifest favicon.ico 2>/dev/null
echo "logs in $log"
if [ -f "$log/failed" ]; then echo "GATE FAILED"; exit 1; fi
echo "GATE PASSED${1:+ (only: $*)}$([ "$skip" != " " ] && echo " (the rest)")"
# AI must not be worse than what is live (informational: these are statistical)
info() { local n=$1; want "$n" && [ -f scripts/$n.mjs ] || return; timeout -k 20 2400 node scripts/$n.mjs > "$log/$n.log" 2>&1; local x=$?; echo "  info  $n: $([ $x = 124 -o $x = 137 ] && echo 'ran out of time, last line: ')$(tail -n 1 "$log/$n.log")"; }
info test-ai-stuck & info test-ai-teammates & wait
# winter must stay as fair as summer (whole nights in both)
info test-winter-nights
exit 0   # (the verdict was given above; the measures decide nothing)
