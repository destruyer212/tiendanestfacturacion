# 🚀 INSTALACIÓN COMPLETA - Sistema POS

## ⚠️ ORDEN CORRECTO DE EJECUCIÓN

### Paso 1: Crear Base de Datos
```sql
CREATE DATABASE IF NOT EXISTS tienda_pos 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;
```

### Paso 2: Crear Tablas (OBLIGATORIO PRIMERO)
```bash
mysql -u root -p tienda_pos < database/create-tables.sql
```

O desde MySQL Workbench:
1. Abre `database/create-tables.sql`
2. Ejecútalo completo

### Paso 3: Cargar Datos
```bash
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql
```

### Paso 4: Agregar Códigos de Barras (Recomendado)
```bash
mysql -u root -p tienda_pos < database/add-codigos-barras.sql
```

### Paso 5: Optimizaciones (Opcional)
```bash
mysql -u root -p tienda_pos < database/schema-structure.sql
```

---

## 📋 RESUMEN DE SCRIPTS

| Script | ¿Qué hace? | ¿Cuándo? |
|--------|------------|----------|
| `create-tables.sql` | **Crea todas las tablas** | **PRIMERO (obligatorio)** |
| `seed-productos-peruanos.sql` | Carga productos y datos | Después de crear tablas |
| `add-codigos-barras.sql` | Agrega códigos de barras | Después de cargar productos |
| `schema-structure.sql` | Optimizaciones avanzadas | Opcional (al final) |

---

## ✅ Verificación

Después de ejecutar todos los scripts:

```sql
-- Verificar tablas
SHOW TABLES;

-- Verificar productos
SELECT COUNT(*) FROM productos;

-- Verificar categorías
SELECT COUNT(*) FROM categorias;

-- Verificar códigos de barras
SELECT COUNT(*) FROM productos WHERE codigoBarras IS NOT NULL;
```

---

## 🎯 Script Todo-en-Uno (Para ejecutar todo de una vez)

Si prefieres ejecutar todo en un solo comando:

```bash
mysql -u root -p tienda_pos < database/create-tables.sql && \
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql && \
mysql -u root -p tienda_pos < database/add-codigos-barras.sql
```

---

## ⚠️ ERRORES COMUNES

### Error: "Table doesn't exist"
**Solución:** Ejecuta primero `create-tables.sql`

### Error: "Duplicate entry"
**Solución:** Los datos ya están cargados, es normal. Puedes continuar.

### Error: "Foreign key constraint fails"
**Solución:** Asegúrate de ejecutar los scripts en el orden correcto.
