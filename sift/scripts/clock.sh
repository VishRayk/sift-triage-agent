#!/usr/bin/env bash
# Set the story clock that Sentinel and lookups treat as "now".
#   scripts/clock.sh 21:45        (times before noon are taken as 2026-12-12, after noon as 2026-12-11)
#   scripts/clock.sh 2026-12-12T08:30:00+05:30
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/common.sh
t="${1:?usage: clock.sh HH:MM | ISO-time}"
if [[ "$t" =~ ^[0-9]{2}:[0-9]{2}$ ]]; then
  if [ "${t%%:*}" -lt 12 ]; then t="2026-12-12T${t}:00+05:30"; else t="2026-12-11T${t}:00+05:30"; fi
fi
curl -sS -X POST "$BASE/eve/v1/qa/clock" -H 'content-type: application/json' "${QA[@]}" -d "{\"now\":\"$t\"}"; echo
