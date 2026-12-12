#!/usr/bin/env bash
# Fire a schedule once (eve dev never runs schedules on their own): sentinel | morning-summary | intake-doctor | close-the-loop
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/common.sh
curl -sS -X POST "$BASE/eve/v1/dev/schedules/${1:?usage: fire.sh <schedule-name>}"; echo
