#!/usr/bin/env bash
# Runs every few minutes from grimwood-update.timer. If GitHub has new game code, update with as little downtime as possible:
#  - only game files changed (index.html, assets, icons...): switch the files; no restart. Players get the new
#    version on their next check (the server tells connected players within seconds).
#  - the game server changed: warn players ("The game is updating", ~20 s), install, restart.
#  - the installer or server setup changed: run the full installer (it warns players too).
set -euo pipefail
cd /opt/grimwood
# git runs as the owner of the checkout (git refuses a checkout owned by someone else)
G="sudo -u grimwood git -C /opt/grimwood"
BRANCH=$($G rev-parse --abbrev-ref HEAD 2>/dev/null || true)
case "$BRANCH" in ""|HEAD) BRANCH=claude/peaceful-pasteur-k1ygtj;; esac
OLD=$($G rev-parse HEAD)
$G fetch -q --depth 2 origin "$BRANCH" || exit 0
NEW=$($G rev-parse FETCH_HEAD)
[ "$OLD" = "$NEW" ] && exit 0
CHANGED=$($G diff --name-only "$OLD" "$NEW" 2>/dev/null || echo FULL)
[ -n "$CHANGED" ] || CHANGED=FULL
echo "updating $OLD -> $NEW"
if echo "$CHANGED" | grep -qE '^(FULL|deploy/install\.sh|deploy/.*\.(service|timer|conf)|deploy/autoupdate\.sh)$'; then
  BRANCH=$BRANCH bash /opt/grimwood/deploy/install.sh
  exit 0
fi
$G checkout -q -B "$BRANCH" FETCH_HEAD
if echo "$CHANGED" | grep -q '^server/'; then
  curl -fsS -X POST 'http://127.0.0.1:8080/admin/maint?eta=20' >/dev/null 2>&1 && sleep 2 || true
  if echo "$CHANGED" | grep -q '^server/package'; then (cd server && sudo -u grimwood npm ci --omit=dev --no-audit --no-fund --cache /tmp/grimwood-npm); fi
  systemctl restart grimwood
fi
echo "now at $NEW"
