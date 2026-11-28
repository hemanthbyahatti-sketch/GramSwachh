@echo off
title GramSwachh PHP Backend Server (XAMPP MySQL)
echo.
echo  ============================================
echo   GramSwachh - Rural Waste Management Backend
echo   PHP + MySQL (XAMPP) at http://127.0.0.1:8080
echo  ============================================
echo.

REM --- Locate PHP from XAMPP or PATH ---
set "PHP_BIN=php"
if exist "C:\xampp\php\php.exe" (
    set "PHP_BIN=C:\xampp\php\php.exe"
    echo [OK] Found XAMPP PHP at C:\xampp\php\php.exe
) else (
    echo [INFO] Using PHP from system PATH
)

REM --- Check XAMPP MySQL is running ---
echo.
echo [CHECK] Make sure XAMPP MySQL is running!
echo         Open XAMPP Control Panel and start MySQL.
echo.

REM --- Start built-in PHP server ---
echo [START] Launching PHP dev server...
echo         Open http://127.0.0.1:8080 in your browser.
echo         Press Ctrl+C to stop.
echo.
"%PHP_BIN%" -S 127.0.0.1:8080 -t "%~dp0."
pause
