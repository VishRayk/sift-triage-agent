#!/usr/bin/env bash
# The Sentinel story: it catches both problems BEFORE the first complaint.
set -euo pipefail
cd "$(dirname "$0")/.."
echo "21:45 — OTP delivery for VayuNet (north Kerala) has collapsed. No complaints yet."
bash scripts/clock.sh 21:45 && bash scripts/fire.sh sentinel
sleep "${DELAY:-30}"
echo "23:55 — four UPI payments captured with no order. No complaints yet."
bash scripts/clock.sh 23:55 && bash scripts/fire.sh sentinel
sleep "${DELAY:-30}"
echo "08:30 — morning: moving the clock forward for the replay."
bash scripts/clock.sh 08:30
