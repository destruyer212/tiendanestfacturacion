@echo off
title Tienda POS - Estado PM2
color 0B

echo ========================================
echo    ESTADO DE LA APLICACION (PM2)
echo ========================================
echo.

:: Verificar que PM2 esté instalado
where pm2 >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] PM2 no esta instalado
    pause
    exit /b 1
)

call pm2 status
echo.
echo ========================================
echo.
echo Comandos utiles:
echo   pm2 logs      - Ver logs en tiempo real
echo   pm2 monit     - Ver monitoreo de recursos
echo   pm2 restart all - Reiniciar todo
echo   pm2 stop all  - Detener todo
echo.
pause
