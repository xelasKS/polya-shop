@echo off
setlocal
cd /d "%~dp0" || goto missing
if not exist "compose.yaml" goto missing
if not exist "docker\start.sh" goto missing
if not exist "manage.py" goto missing
if not exist "static\book.js" goto missing
echo Starting Polya Shop from "%CD%"
docker info >nul 2>&1
if errorlevel 1 (
  echo Cannot connect to Docker Desktop. Wait until the engine is running.
  pause
  exit /b 1
)
docker compose -f "%CD%\compose.yaml" -p polya-shop up -d --build web || goto failed
echo Waiting for the shop at http://127.0.0.1:8000/ ...
for /L %%I in (1,1,30) do (
  curl.exe --max-time 4 -fs http://127.0.0.1:8000/api/products/ -o NUL && goto ready
  timeout /t 2 /nobreak >nul
)
goto failed
:ready
docker compose -f "%CD%\compose.yaml" -p polya-shop exec -T web python manage.py test || goto failed
echo Shop is ready: http://127.0.0.1:8000/
echo To stop it, run this command from the shop folder:
echo docker compose -f compose.yaml -p polya-shop down
pause
exit /b 0
:missing
echo Polya Shop files not found. No Docker commands were run.
echo Extract the entire project ZIP and run docker-shop.cmd from the folder with manage.py.
pause
exit /b 1
:failed
docker compose -f "%CD%\compose.yaml" -p polya-shop logs --tail 30 web
pause
exit /b 1
