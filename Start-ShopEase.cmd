@echo off
setlocal
cd /d "%~dp0"
if not exist "app.cjs" goto extract
if not exist "source\index.html" goto extract
node -e "if(Number(process.versions.node.split('.')[0])<24)process.exit(1)" >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 24 or newer from https://nodejs.org/ and reopen this file.
 pause
 exit /b 1
)
node app.cjs --open
pause

exit /b
:extract
echo ShopEase needs the complete project folder.
echo Right-click ShopEase-Project.zip and choose Extract All.
echo Run Start-ShopEase.cmd from the extracted folder.
pause
exit /b 1
