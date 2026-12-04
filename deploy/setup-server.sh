#!/usr/bin/env bash
# Contabo + aaPanel: use setup-aapanel.sh instead of a raw Nginx install.
# This wrapper keeps older docs/commands working.
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "aaPanel detected workflow — running setup-aapanel.sh"
exec bash "$DIR/setup-aapanel.sh"
