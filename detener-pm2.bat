@echo off
title Tienda POS - Deteniendo con PM2
color 0C

echo ========================================
echo    DETENIENDO TIENDA POS (PM2)
echo ========================================
echo.

:: Verificar que PM2 esté instalado
where pm2 >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] PM2 no esta instalado
    pause
    exit /b 1
)

echo [1/2] Deteniendo todos los procesos...
call pm2 stop all
if errorlevel 1 (
    echo [ADVERTENCIA] No se encontraron procesos activos
) else (
    echo [✓] Procesos detenidos
)
echo.

echo [2/2] Eliminando procesos de PM2...
call pm2 delete all
if errorlevel 1 (
    echo [ADVERTENCIA] No habia procesos para eliminar
) else (
    echo [✓] Procesos eliminados
)
echo.

echo ========================================
echo    APLICACION DETENIDA
echo ========================================
echo.
timeout /t 3 /nobreak >nul
