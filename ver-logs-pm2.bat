@echo off
title Tienda POS - Logs PM2
color 0B

echo ========================================
echo    LOGS DE LA APLICACION (PM2)
echo ========================================
echo.
echo Presiona Ctrl+C para salir de los logs
echo.

:: Verificar que PM2 esté instalado
where pm2 >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] PM2 no esta instalado
    pause
    exit /b 1
)

call pm2 logs
