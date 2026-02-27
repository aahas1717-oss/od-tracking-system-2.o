@echo off
rem start-all.bat - Batch helper to install and start server and client
rem Usage: run from smart-od-system folder

where npm >nul 2>&1
if errorlevel 1 (
  echo npm not found. Please install Node.js LTS from https://nodejs.org/ and ensure npm is in PATH.
  pause
  exit /b 1
)

echo Installing server dependencies...
cd server
npm install
cd ..

echo Installing client dependencies...
cd client
npm install
cd ..

echo Starting server and client in new windows...
start "Smart OD Server" powershell -NoExit -Command "cd '%~dp0server'; npm run dev"
start "Smart OD Client" powershell -NoExit -Command "cd '%~dp0client'; npm start"

echo Started. Close this window.
