#!/usr/bin/env bash
# Clean demo state. Stop `npm run dev` first (eve dev keeps sessions in memory), then start it again.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf data out
echo "Cleared data/ and out/. Restart the dev server for a clean run."
