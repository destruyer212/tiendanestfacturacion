@echo off
title Tienda POS - Iniciando (Modo Simple)
color 0A

echo ========================================
echo    TIENDA POS - INICIANDO (MODO SIMPLE)
echo ========================================
echo.
echo Este modo NO usa PM2, pero es mas confiable en Windows
echo.

:: Verificar Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js no esta instalado
    pause
    exit /b 1
)

:: Crear carpeta de logs si no existe
if not exist "logs" mkdir logs

:: Compilar Backend
echo [1/4] Compilando Backend...
cd backend
if not exist "node_modules" (
    echo [INFO] Instalando dependencias del backend...
    call npm install
)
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
echo [2/4] Compilando Frontend...
cd frontend
if not exist "node_modules" (
    echo [INFO] Instalando dependencias del frontend...
    call npm install
)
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
echo [3/4] Iniciando Backend (Puerto 3000)...
cd backend
start "Tienda POS - Backend" cmd /k "title Backend - Puerto 3000 && npm run start:prod"
cd ..
timeout /t 3 /nobreak >nul
echo [✓] Backend iniciado
echo.

:: Iniciar Frontend
echo [4/4] Iniciando Frontend (Puerto 4173)...
cd frontend
start "Tienda POS - Frontend" cmd /k "title Frontend - Puerto 4173 && npm run preview"
cd ..
echo [✓] Frontend iniciado
echo.

echo ========================================
echo    APLICACION INICIADA CORRECTAMENTE
echo ========================================
echo.
echo Backend:  http://localhost:3000
echo Frontend: http://localhost:4173
echo.
echo NOTA: Este modo abre 2 ventanas de CMD
echo       Cierra las ventanas para detener los servidores
echo.
echo Presiona cualquier tecla para cerrar esta ventana...
pause >nul
