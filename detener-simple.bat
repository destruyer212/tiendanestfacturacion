@echo off
title Tienda POS - Deteniendo (Modo Simple)
color 0C

echo ========================================
echo    DETENIENDO TIENDA POS (MODO SIMPLE)
echo ========================================
echo.

echo [1/2] Deteniendo Backend (Puerto 3000)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
    echo [✓] Backend detenido
)

echo [2/2] Deteniendo Frontend (Puerto 4173)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :4173 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
    echo [✓] Frontend detenido
)

echo.
echo ========================================
echo    APLICACION DETENIDA
echo ========================================
timeout /t 3 /nobreak >nul
