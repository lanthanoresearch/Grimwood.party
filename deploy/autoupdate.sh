#!/usr/bin/env bash
# Runs every few minutes from grimwood-update.timer. If GitHub has new game code, update with as little downtime as possible:
#  - only game files changed (index.html, assets, icons...): switch the files; no restart. Players get the new
#    version on their next check (the server tells connected players within seconds).
#  - the game server changed: warn players ("The game is updating", ~20 s), install, restart.
#  - the installer or server setup changed: run the full installer (it warns players too).
set -euo pipefail
cd /opt/grimwood
BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo main)
OLD=$(git rev-parse HEAD)
sudo -u grimwood git fetch -q --depth 1 origin "$BRANCH" || exit 0
NEW=$(git rev-parse FETCH_HEAD)
[ "$OLD" = "$NEW" ] && exit 0
CHANGED=$(git diff --name-only "$OLD" "$NEW" 2>/dev/null || echo FULL)
echo "updating $OLD -> $NEW"
if echo "$CHANGED" | grep -qE '^(FULL|deploy/install\.sh|deploy/.*\.(service|timer|conf)|deploy/autoupdate\.sh)$'; then
  BRANCH=$BRANCH bash /opt/grimwood/deploy/install.sh
  exit 0
fi
sudo -u grimwood git checkout -q -B "$BRANCH" FETCH_HEAD
if echo "$CHANGED" | grep -q '^server/'; then
  curl -fsS -X POST 'http://127.0.0.1:8080/admin/maint?eta=20' >/dev/null 2>&1 && sleep 2 || true
  if echo "$CHANGED" | grep -q '^server/package'; then (cd server && sudo -u grimwood npm ci --omit=dev --no-audit --no-fund --cache /tmp/grimwood-npm); fi
  systemctl restart grimwood
fi
echo "now at $NEW"
