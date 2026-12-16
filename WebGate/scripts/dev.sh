#!/usr/bin/env bash
set -o pipefail
cd "$(dirname "$0")/.."
mkdir -p logs
LOG="logs/dev-$(date +%Y%m%d).log"
printf '\n===== %s dev start =====\n' "$(date '+%F %T')" >> "$LOG"
exec pnpm dev 2>&1 | tee -a "$LOG"
