# 🔧 Solución: Error de Conexión Rechazada

## Problema
```
ERR_CONNECTION_REFUSED
La página localhost ha rechazado la conexión
```

## ✅ Solución

### 1. Verificar que el servidor esté corriendo

El servidor NestJS debe estar ejecutándose. Para iniciarlo:

```bash
cd backend
npm run start:dev
```

### 2. Verificar el puerto

El servidor debe estar escuchando en el puerto 3000. Verifica con:

```bash
netstat -ano | findstr :3000
```

### 3. Verificar archivo .env

Asegúrate de que existe el archivo `.env` con:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=root
DB_DATABASE=tienda_pos
PORT=3000
NODE_ENV=development
JWT_SECRET=tu-secret-key-super-segura-cambiar-en-produccion
```

### 4. Verificar que MySQL esté corriendo

El servidor necesita MySQL. Verifica que esté activo:

```bash
# En Windows, verifica el servicio MySQL
services.msc
```

### 5. Verificar errores de compilación

Si hay errores de TypeScript, el servidor no iniciará. Revisa la consola donde ejecutaste `npm run start:dev` (en `backend/`).

### 6. Verificar que la base de datos existe

```sql
SHOW DATABASES LIKE 'tienda_pos';
```

Si no existe, créala:

```sql
CREATE DATABASE tienda_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## 🚀 Pasos Rápidos

1. **Abrir una terminal en la carpeta `backend/`**
2. **Ejecutar:**
   ```bash
   npm run start:dev
   ```
3. **Esperar a ver:**
   ```
   🚀 Aplicación POS corriendo en: http://localhost:3000
   📊 API disponible en: http://localhost:3000/api
   🌐 Frontend disponible en: http://localhost:3000/
   ```
4. **Abrir el navegador en:**
   ```
   http://localhost:3000/login.html
   ```

## ⚠️ Problemas Comunes

### Puerto 3000 ya en uso
```bash
# Windows: Encontrar proceso usando el puerto
netstat -ano | findstr :3000
# Matar el proceso (reemplaza PID con el número)
taskkill /PID <PID> /F
```

### Error de conexión a MySQL
- Verifica que MySQL esté corriendo
- Verifica las credenciales en `.env`
- Verifica que la base de datos `tienda_pos` exista

### Error de compilación TypeScript
- Verifica que todas las dependencias estén instaladas (en `backend/`): `npm install`
- Revisa los errores en la consola
- Verifica que todos los archivos estén guardados

## 📞 Si el problema persiste

1. Detén el servidor (Ctrl+C)
2. Limpia y reinstala dependencias:
   ```bash
   cd backend
   rm -rf node_modules
   npm install
   ```
3. Vuelve a iniciar:
   ```bash
   cd backend
   npm run start:dev
   ```
