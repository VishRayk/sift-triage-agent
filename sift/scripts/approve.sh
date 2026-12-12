#!/usr/bin/env bash
# Divya answers approvals from the terminal (same as the Board's buttons).
#   scripts/approve.sh               list what's waiting
#   scripts/approve.sh 1 approve     approve item 1
#   scripts/approve.sh 2 deny        deny item 2
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/common.sh
state="$(curl -sS "$BASE/eve/v1/qa/state" "${QA[@]}")"
if [ $# -lt 2 ]; then
  echo "$state" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const a=JSON.parse(s).approvals;if(!a.length)return console.log("Nothing waiting.");a.forEach((x,i)=>console.log(`${i+1}. [${x.caseId??"?"}] ${x.toolName??"approval"}\n   ${(x.prompt??"").replace(/\n/g,"\n   ")}\n`))})'
  exit 0
fi
pick="$(echo "$state" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const a=JSON.parse(s).approvals[Number(process.argv[1])-1];if(!a){process.exit(1)}process.stdout.write(JSON.stringify({sessionId:a.sessionId,interactionId:a.interactionId,decision:process.argv[2]}))})' "$1" "$2")" || { echo "No approval #$1"; exit 1; }
curl -sS -X POST "$BASE/eve/v1/qa/respond" -H 'content-type: application/json' "${QA[@]}" -d "$pick"; echo
