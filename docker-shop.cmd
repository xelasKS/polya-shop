@echo off
setlocal
cd /d "%~dp0"
docker info >nul 2>&1
if errorlevel 1 (
  echo Start Docker Desktop and wait until the engine is running.
  pause
  exit /b 1
)
docker compose up -d --build || goto failed
curl.exe --retry 30 --retry-delay 2 --retry-all-errors -fsS http://127.0.0.1:8000/api/products/ -o NUL || goto failed
docker compose exec -T web python manage.py test || goto failed
echo Shop is ready: http://127.0.0.1:8000/
echo Stop with docker compose down
pause
exit /b 0
:failed
docker compose logs --tail 30 web
pause
exit /b 1
