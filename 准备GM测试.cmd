@echo off
chcp 65001 >nul
cd /d "%~dp0"
call npm run build:dev
if errorlevel 1 goto failed
echo.
echo GM测试工程已准备：%~dp0dist\dev
echo 请自行导入微信开发者工具，点击顶部 GM 测试。
echo 此工程仅用于测试，不要上传。上传仍使用 准备上传.cmd 和 dist\release。
pause
exit /b 0
:failed
echo GM测试工程准备失败，请检查上方错误。
pause
exit /b 1
