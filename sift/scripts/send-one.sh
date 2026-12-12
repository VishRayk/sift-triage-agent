#!/usr/bin/env bash
# Send one sample file (e.g. an edge case) to the intake webhook.
#   scripts/send-one.sh samples/followups/dont-accuse-ticket.json
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/common.sh
f="${1:?usage: send-one.sh <sample.json>}"
src="$(json_field "$PWD/$f" source)"
json_field "$PWD/$f" payload | curl -sS -X POST "$BASE/eve/v1/intake/$src" -H 'content-type: application/json' "${AUTH[@]}" --data-binary @-; echo
