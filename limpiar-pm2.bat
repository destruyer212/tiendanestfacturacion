@echo off
title Limpiando PM2 - Tienda POS
color 0E

echo ========================================
echo    LIMPIANDO PROCESOS DE PM2
echo ========================================
echo.

:: Verificar que PM2 esté instalado
where pm2 >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] PM2 no esta instalado
    pause
    exit /b 1
)

echo [1/3] Deteniendo todos los procesos...
call pm2 stop all >nul 2>&1
echo [✓] Procesos detenidos
echo.

echo [2/3] Eliminando procesos...
call pm2 delete all >nul 2>&1
echo [✓] Procesos eliminados
echo.

echo [3/3] Matando daemon de PM2...
call pm2 kill
if errorlevel 1 (
    echo [ADVERTENCIA] No se pudo matar el daemon (puede que no este corriendo)
) else (
    echo [✓] Daemon de PM2 detenido
)
echo.

echo ========================================
echo    LIMPIEZA COMPLETADA
echo ========================================
echo.
echo Ahora puedes ejecutar 'iniciar-pm2.bat' de nuevo
echo.
timeout /t 3 /nobreak >nul
