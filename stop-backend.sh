#!/usr/bin/env bash
# Stops the services started by start-backend.sh
cd "$(dirname "$0")/logs" 2>/dev/null || { echo "Nothing to stop"; exit 0; }
for f in *.pid; do
  [ -e "$f" ] || continue
  kill "$(cat "$f")" 2>/dev/null && echo "■ Stopped ${f%.pid}"
  rm -f "$f"
done
