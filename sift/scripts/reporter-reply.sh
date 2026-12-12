#!/usr/bin/env bash
# A reporter answers Sift's question; the reply lands in the SAME session.
#   scripts/reporter-reply.sh samples/followups/neha-correct-screenshot.json
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/common.sh
f="${1:?usage: reporter-reply.sh <followup.json>}"
src="$(json_field "$PWD/$f" source)"; thread="$(json_field "$PWD/$f" threadId)"
json_field "$PWD/$f" reply | curl -sS -X POST "$BASE/eve/v1/intake/$src/$thread/reply" -H 'content-type: application/json' "${AUTH[@]}" --data-binary @-; echo
