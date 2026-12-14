#!/usr/bin/env bash
# Builds all services once, then starts the four of them in the background.
# Usage:  ./start-backend.sh        Stop with:  ./stop-backend.sh
set -e
cd "$(dirname "$0")/backend"

# Local development values only (Docker uses the files in secrets/ instead).
# Matches the user created by database/local-dev-user.sql.
export DB_PASSWORD="${DB_PASSWORD:-chargeway}"
export JWT_SECRET="${JWT_SECRET:-chargeway-local-dev-secret-change-me-2026}"

echo "▶ Building services (first run downloads dependencies, takes a few minutes)…"
mvn -q clean install -DskipTests

mkdir -p ../logs
for svc in user-service station-service booking-service charging-service; do
  echo "▶ Starting $svc"
  nohup java -jar "$svc/target/$svc.jar" > "../logs/$svc.log" 2>&1 &
  echo $! > "../logs/$svc.pid"
  sleep 4   # give the user service a head start so the demo user gets id 1
done

echo ""
echo "✔ All four services are starting. Logs are in ./logs"
echo "  Next: cd frontend && npm install && npm run dev  → open http://localhost:5173"
