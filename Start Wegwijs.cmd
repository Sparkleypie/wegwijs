@echo off
title Wegwijs
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist dist call npm run build
echo.
echo Wegwijs draait zolang dit venster open blijft.
echo.
node server/index.js --open
pause
