@echo off
title Tienda POS - Reiniciando con PM2
color 0E

echo ========================================
echo    REINICIANDO TIENDA POS (PM2)
echo ========================================
echo.

:: Verificar que PM2 esté instalado
where pm2 >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] PM2 no esta instalado
    echo Por favor ejecuta primero 'instalar-pm2.bat'
    pause
    exit /b 1
)

echo [1/2] Deteniendo aplicacion...
call pm2 stop all >nul 2>&1
call pm2 delete all >nul 2>&1
timeout /t 2 /nobreak >nul
echo [✓] Aplicacion detenida
echo.

echo [2/2] Reiniciando aplicacion...
call pm2 start ecosystem.config.js
if errorlevel 1 (
    echo [ERROR] Error al reiniciar
    pause
    exit /b 1
)

call pm2 save

echo.
echo ========================================
echo    APLICACION REINICIADA
echo ========================================
echo.
call pm2 status
echo.
pause
