@echo off
title Instalando PM2 para Tienda POS
color 0B

echo ========================================
echo    INSTALANDO PM2 Y CONFIGURACION
echo ========================================
echo.

:: Verificar Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js no esta instalado
    echo Por favor instala Node.js desde https://nodejs.org
    pause
    exit /b 1
)

echo [1/3] Instalando PM2 globalmente...
call npm install -g pm2
if errorlevel 1 (
    echo [ERROR] Error al instalar PM2
    pause
    exit /b 1
)
echo [✓] PM2 instalado correctamente
echo.

echo [2/3] Instalando PM2 Windows Startup...
call npm install -g pm2-windows-startup
if errorlevel 1 (
    echo [ADVERTENCIA] No se pudo instalar pm2-windows-startup
    echo Esto no es critico, puedes configurarlo manualmente despues
)
echo.

echo [3/3] Configurando PM2 para inicio automatico...
call pm2 startup
echo.

echo ========================================
echo    INSTALACION COMPLETADA
echo ========================================
echo.
echo PM2 esta listo para usar!
echo.
echo Siguiente paso: Ejecuta 'iniciar-pm2.bat'
echo.
pause
