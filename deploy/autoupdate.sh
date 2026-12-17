#!/usr/bin/env bash
# Runs every few minutes from grimwood-update.timer. If GitHub has new game code, update and restart.
set -euo pipefail
BRANCH=$(git -C /opt/grimwood rev-parse --abbrev-ref HEAD 2>/dev/null || echo main)
cd /opt/grimwood
OLD=$(git rev-parse HEAD)
sudo -u grimwood git fetch -q --depth 1 origin "$BRANCH" || exit 0
NEW=$(git rev-parse FETCH_HEAD)
[ "$OLD" = "$NEW" ] && exit 0
echo "updating $OLD -> $NEW"
BRANCH=$BRANCH bash /opt/grimwood/deploy/install.sh
