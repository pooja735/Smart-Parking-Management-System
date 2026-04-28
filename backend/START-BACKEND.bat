@echo off
echo ========================================
echo Smart Parking System - Backend Server
echo ========================================
echo.
echo Starting Express server...
echo Server will run on http://localhost:5000
echo.
echo Press Ctrl+C to stop the server
echo ========================================
echo.

cd /d "%~dp0"
npm start
