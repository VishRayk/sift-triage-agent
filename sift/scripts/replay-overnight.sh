#!/usr/bin/env bash
# Replay the overnight reports into the intake webhooks.
#   scripts/replay-overnight.sh          all 21 messages (8 sources, incl. the 14 OTP chats)
#   scripts/replay-overnight.sh 02       only files starting with "02"
#   DELAY=15 scripts/replay-overnight.sh slower (free Gemini keys have per-minute limits)
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/common.sh
DELAY="${DELAY:-10}"
FILTER="${1:-}"
for f in samples/overnight/*.json; do
  name="$(basename "$f")"
  if [ -n "$FILTER" ] && [[ "$name" != "$FILTER"* ]]; then continue; fi
  src="$(json_field "$PWD/$f" source)"
  printf '%-36s → ' "$name"
  json_field "$PWD/$f" payload | curl -sS -X POST "$BASE/eve/v1/intake/$src" -H 'content-type: application/json' "${AUTH[@]}" --data-binary @-
  echo
  sleep "$DELAY"
done
echo "Done. Watch the Board: $BASE/eve/v1/qa/board"
