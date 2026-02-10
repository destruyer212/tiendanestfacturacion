@echo off
title Tienda POS - Iniciando con PM2
color 0A

echo ========================================
echo    TIENDA POS - INICIANDO CON PM2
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

:: Verificar que Node.js esté instalado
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

:: Detener procesos anteriores si existen
echo [3/4] Deteniendo procesos anteriores (si existen)...
call pm2 kill >nul 2>&1
timeout /t 2 /nobreak >nul
call pm2 delete all >nul 2>&1
echo.

:: Iniciar con PM2
echo [4/4] Iniciando aplicacion con PM2...
call pm2 start ecosystem.config.js
if errorlevel 1 (
    echo.
    echo [ADVERTENCIA] Error al iniciar con PM2. Intentando solucionar...
    echo.
    echo [INFO] Matando procesos de PM2 anteriores...
    call pm2 kill >nul 2>&1
    timeout /t 3 /nobreak >nul
    echo [INFO] Reintentando inicio...
    call pm2 start ecosystem.config.js
    if errorlevel 1 (
        echo.
        echo [ERROR] No se pudo iniciar PM2
        echo.
        echo ========================================
        echo    SOLUCION ALTERNATIVA DISPONIBLE
        echo ========================================
        echo.
        echo PM2 tiene problemas en tu sistema.
        echo Puedes usar el modo simple que NO requiere PM2:
        echo.
        echo   1. Ejecuta: iniciar-simple.bat
        echo   2. O ejecuta este script como Administrador
        echo   3. O reinicia la computadora y vuelve a intentar
        echo.
        echo El modo simple funciona igual, solo abre 2 ventanas
        echo en lugar de usar PM2 para gestionar procesos.
        echo.
        pause
        exit /b 1
    )
)

:: Guardar configuración de PM2
call pm2 save

echo.
echo ========================================
echo    APLICACION INICIADA CORRECTAMENTE
echo ========================================
echo.
echo Backend:  http://localhost:3000
echo Frontend: http://localhost:4173
echo.
echo Comandos utiles:
echo   pm2 status    - Ver estado de los procesos
echo   pm2 logs      - Ver logs en tiempo real
echo   pm2 monit     - Ver monitoreo de recursos
echo   pm2 restart all - Reiniciar todo
echo   pm2 stop all  - Detener todo
echo.
echo Presiona cualquier tecla para ver el estado...
pause >nul

call pm2 status
echo.
echo Presiona cualquier tecla para cerrar...
pause >nul
