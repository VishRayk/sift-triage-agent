#!/usr/bin/env bash
# Mark an issue fixed and released (then fire close-the-loop to tell the reporters).
#   scripts/mark-fixed.sh 312 4.9.1
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/common.sh
curl -sS -X POST "$BASE/eve/v1/qa/issues/${1:?issue number}/fixed" -H 'content-type: application/json' "${QA[@]}" -d "{\"version\":\"${2:?fixed version}\"}"; echo
