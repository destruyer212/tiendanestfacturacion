@echo off
title Tienda POS - Actualizando Cambios
color 0B

echo ========================================
echo    ACTUALIZANDO CAMBIOS - TIENDA POS
echo ========================================
echo.

:: Detener procesos anteriores
echo [1/5] Deteniendo procesos anteriores...
call detener-simple.bat >nul 2>&1
timeout /t 2 /nobreak >nul
echo [✓] Procesos detenidos
echo.

:: Compilar Backend
echo [2/5] Compilando Backend...
cd backend
call npm run build
if errorlevel 1 (
    echo [ERROR] Error al compilar el backend
    pause
    exit /b 1
)
echo [✓] Backend compilado correctamente
cd ..
echo.

:: Compilar Frontend
echo [3/5] Compilando Frontend...
cd frontend
call npm run build
if errorlevel 1 (
    echo [ERROR] Error al compilar el frontend
    pause
    exit /b 1
)
echo [✓] Frontend compilado correctamente
cd ..
echo.

:: Iniciar Backend
echo [4/5] Iniciando Backend...
cd backend
start "Tienda POS - Backend" cmd /k "title Backend - Puerto 3000 && npm run start:prod"
cd ..
timeout /t 3 /nobreak >nul
echo [✓] Backend iniciado
echo.

:: Iniciar Frontend
echo [5/5] Iniciando Frontend...
cd frontend
start "Tienda POS - Frontend" cmd /k "title Frontend - Puerto 4173 && npm run preview"
cd ..
echo [✓] Frontend iniciado
echo.

echo ========================================
echo    ACTUALIZACION COMPLETA
echo ========================================
echo.
echo Backend:  http://localhost:3000
echo Frontend: http://localhost:4173
echo.
echo Presiona cualquier tecla para cerrar...
pause >nul
