# 🔧 Solución: Login se Queda Cargando

## 🔴 Problema
El formulario de login se queda en "Iniciando sesión..." y no avanza.

## ✅ Solución Aplicada

1. **Agregado timeout de 10 segundos**: Si el servidor no responde, mostrará un error claro
2. **Mejorado manejo de errores**: Muestra mensajes más específicos
3. **Agregado logging**: Para depuración en la consola del navegador

## 🔍 Diagnóstico

### Paso 1: Verificar que el servidor esté corriendo

Abre la consola del navegador (F12) y verifica:
- Si hay errores de red (Failed to fetch)
- Si la petición está pendiente

### Paso 2: Verificar el endpoint

Abre otra pestaña y prueba:
```
http://localhost:3000/api/auth/login
```

Deberías ver un error (eso es normal, significa que el servidor responde).

### Paso 3: Verificar en la terminal del servidor

Si hay errores, aparecerán en la terminal donde corre `npm run start:dev` (en `backend/`).

## 🚀 Soluciones

### Si el servidor no responde:

1. **Verifica que esté corriendo:**
   ```powershell
   netstat -ano | findstr :3000
   ```

2. **Reinicia el servidor:**
   - Detén con Ctrl+C
   - Inicia: `cd backend` y luego `npm run start:dev`

### Si hay error de conexión a la base de datos:

1. **Verifica que MySQL esté corriendo:**
   ```powershell
   Get-Service | Where-Object {$_.Name -like "*mysql*"}
   ```

2. **Verifica que los usuarios existan:**
   ```sql
   SELECT username, rol, activo FROM usuarios;
   ```

### Si el usuario no existe:

Ejecuta el script SQL:
```sql
-- Desde MySQL Workbench o línea de comandos
source database/create-usuarios.sql
```

O desde PowerShell:
```powershell
& "C:\Program Files\MySQL\MySQL Server 9.5\bin\mysql.exe" -u root -proot tienda_pos < database/create-usuarios.sql
```

## 📝 Usuarios de Prueba

Todos con contraseña: **123456**

- `admin` - ADMIN
- `supervisor` - SUPERVISOR  
- `vendedor1` - VENDEDOR
- `cajero1` - CAJERO

## 🔍 Verificar en el Navegador

1. Abre las **Herramientas de Desarrollador** (F12)
2. Ve a la pestaña **Network** (Red)
3. Intenta hacer login
4. Busca la petición a `/api/auth/login`
5. Revisa:
   - **Status**: Debe ser 200 (éxito) o 401 (credenciales inválidas)
   - **Response**: Ver qué devuelve el servidor
   - **Time**: Cuánto tarda

## ⚠️ Errores Comunes

### "Failed to fetch"
- El servidor no está corriendo
- Problema de CORS (poco probable en localhost)

### "401 Unauthorized"
- Usuario o contraseña incorrectos
- Usuario inactivo

### "500 Internal Server Error"
- Error en el servidor
- Revisa los logs en la terminal

### Timeout (10 segundos)
- El servidor está muy lento
- Problema de conexión a MySQL
- Revisa los logs del servidor
