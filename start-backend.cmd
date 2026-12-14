@echo off
REM Builds all services once, then opens one window per service.
REM Usage: double-click, or run  start-backend.cmd  from a terminal.
cd /d "%~dp0backend"

REM Local development values only (Docker uses the files in secrets\ instead).
REM Matches the user created by database\local-dev-user.sql.
if not defined DB_PASSWORD set "DB_PASSWORD=chargeway"
if not defined JWT_SECRET set "JWT_SECRET=chargeway-local-dev-secret-change-me-2026"

echo Building services (first run downloads dependencies, takes a few minutes)...
call mvn -q clean install -DskipTests
if errorlevel 1 (
  echo Build failed. Check that Java 21 and Maven are installed.
  pause
  exit /b 1
)

start "ChargeWay - user-service :8081"     cmd /k java -jar user-service\target\user-service.jar
timeout /t 5 /nobreak > nul
start "ChargeWay - station-service :8082"  cmd /k java -jar station-service\target\station-service.jar
start "ChargeWay - booking-service :8083"  cmd /k java -jar booking-service\target\booking-service.jar
start "ChargeWay - charging-service :8084" cmd /k java -jar charging-service\target\charging-service.jar

echo.
echo All four services are starting in their own windows. Close a window to stop that service.
echo Next: cd frontend ^&^& npm install ^&^& npm run dev   then open http://localhost:5173
