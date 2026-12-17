#!/usr/bin/env bash
# Pull the newest game and restart the server. Run on the server:  sudo /opt/grimwood/deploy/update.sh
set -euo pipefail
cd /opt/grimwood
sudo -u grimwood git pull --ff-only
cd server && sudo -u grimwood npm ci --omit=dev --silent
systemctl restart grimwood
sleep 1
curl -fsS http://127.0.0.1:8080/healthz && echo "  <- server is up"
