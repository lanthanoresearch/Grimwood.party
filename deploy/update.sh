#!/usr/bin/env bash
# Update to the newest game code and restart. On the server:  bash /opt/grimwood/deploy/update.sh
set -euo pipefail
curl -fsSL "https://raw.githubusercontent.com/lanthanoresearch/Grimwood.party/${BRANCH:-claude/peaceful-pasteur-k1ygtj}/deploy/install.sh" | bash
