@echo off
cd /d "%~dp0.."
if not exist logs mkdir logs
set LOG=logs\dev-%DATE:~0,4%%DATE:~5,2%%DATE:~8,2%.log
echo ===== %DATE% %TIME% dev start ===== >> "%LOG%"
powershell -NoProfile -Command "pnpm dev 2>&1 | Tee-Object -FilePath '%LOG%'"
