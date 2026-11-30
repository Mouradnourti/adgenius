@echo off
title AdGenius
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22.13 or newer is required: https://nodejs.org & pause & exit /b 1)
if not exist node_modules (echo Installing packages, the first time only... & call npm install || (pause & exit /b 1))
echo Building the app...
call npx vite build --logLevel warn || (pause & exit /b 1)
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:5180"
node server/index.js
pause
