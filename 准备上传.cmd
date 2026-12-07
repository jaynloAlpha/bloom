@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
node tools\prepare-upload.js
set "release_result=%errorlevel%"
echo.
pause
exit /b %release_result%
