# Guía de Uso - PM2 para Tienda POS

## ⚠️ Si tienes problemas con PM2 en Windows

Si el error `EPERM` persiste, usa el **Modo Simple** que no requiere PM2:

```
Doble clic en: iniciar-simple.bat
```

Este modo funciona igual, solo abre 2 ventanas de CMD en lugar de usar PM2.

---

## 📋 Instalación Inicial (Solo la primera vez)

1. **Instalar PM2:**
   ```
   Doble clic en: instalar-pm2.bat
   ```
   Esto instalará PM2 y lo configurará para inicio automático con Windows.

## 🚀 Uso Diario

### Iniciar la Aplicación
```
Doble clic en: iniciar-pm2.bat
```
- Compila el backend y frontend
- Inicia ambos servidores con PM2
- Los procesos se ejecutan en segundo plano

### Ver Estado
```
Doble clic en: ver-estado-pm2.bat
```
Muestra el estado de los procesos (activos, detenidos, etc.)

### Ver Logs
```
Doble clic en: ver-logs-pm2.bat
```
Muestra los logs en tiempo real. Presiona `Ctrl+C` para salir.

### Reiniciar
```
Doble clic en: reiniciar-pm2.bat
```
Detiene y vuelve a iniciar la aplicación.

### Detener
```
Doble clic en: detener-pm2.bat
```
Detiene completamente la aplicación.

## 📝 Comandos PM2 Útiles (Desde CMD)

Si prefieres usar comandos directamente:

```bash
# Ver estado
pm2 status

# Ver logs en tiempo real
pm2 logs

# Ver monitoreo (CPU, RAM)
pm2 monit

# Reiniciar todo
pm2 restart all

# Reiniciar solo backend
pm2 restart tienda-backend

# Reiniciar solo frontend
pm2 restart tienda-frontend

# Detener todo
pm2 stop all

# Eliminar todo
pm2 delete all

# Ver logs de un proceso específico
pm2 logs tienda-backend
pm2 logs tienda-frontend
```

## 🔄 Reinicio Automático

PM2 reinicia automáticamente los procesos si:
- Se cae el programa
- Hay un error
- Se reinicia la computadora (si configuraste el startup)

## 📁 Logs

Los logs se guardan en:
- `logs/backend-error.log` - Errores del backend
- `logs/backend-out.log` - Salida del backend
- `logs/frontend-error.log` - Errores del frontend
- `logs/frontend-out.log` - Salida del frontend

## ⚙️ Configuración

La configuración está en `ecosystem.config.js`. Puedes modificar:
- Puertos
- Número de instancias
- Límites de memoria
- Variables de entorno

## 🆘 Solución de Problemas

### Si PM2 no inicia:
1. Verifica que Node.js esté instalado: `node --version`
2. Reinstala PM2: `npm install -g pm2`
3. Ejecuta `instalar-pm2.bat` de nuevo

### Si los procesos no se inician:
1. Verifica los logs: `pm2 logs`
2. Verifica que los puertos 3000 y 4173 no estén en uso
3. Verifica que las dependencias estén instaladas

### Si quieres desinstalar PM2:
```bash
npm uninstall -g pm2 pm2-windows-startup
```

## 📞 URLs de Acceso

- **Backend API:** http://localhost:3000
- **Frontend:** http://localhost:4173

## ✅ Ventajas de PM2

- ✅ Reinicio automático si se cae
- ✅ Logs organizados
- ✅ Monitoreo de recursos
- ✅ Inicio automático con Windows
- ✅ Control desde una sola terminal
- ✅ No necesitas mantener ventanas abiertas
