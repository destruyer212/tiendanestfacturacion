# 📋 INSTRUCCIONES DE INSTALACIÓN DE BASE DE DATOS

## 🎯 ¿Cuál script usar y en qué orden?

### **OPCIÓN 1: Script Único (RECOMENDADO) ⭐**

Usa solo `seed-productos-peruanos.sql` - Este script ya incluye:
- ✅ Carga de datos (productos, categorías, clientes)
- ✅ Índices básicos
- ✅ Movimientos iniciales

**Ejecutar:**
```bash
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql
```

### **OPCIÓN 2: Scripts Separados (Para optimizaciones avanzadas)**

Si quieres las optimizaciones avanzadas (vistas, procedimientos, triggers):

**PASO 1:** Cargar datos primero
```bash
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql
```

**PASO 2:** Agregar optimizaciones (OPCIONAL)
```bash
mysql -u root -p tienda_pos < database/schema-structure.sql
```

---

## 📊 ¿Qué hace cada script?

### `seed-productos-peruanos.sql` (OBLIGATORIO)
**Propósito:** Cargar datos iniciales

**Incluye:**
- ✅ 14 categorías
- ✅ 60+ productos peruanos
- ✅ 6 clientes de ejemplo
- ✅ Movimientos iniciales de inventario
- ✅ Índices básicos
- ✅ Reportes de verificación

**Cuándo usar:** Siempre, para tener datos de ejemplo

---

### `schema-structure.sql` (OPCIONAL)
**Propósito:** Optimizaciones avanzadas

**Incluye:**
- ✅ Índices adicionales
- ✅ Vistas para reportes (`vw_inventario_completo`, etc.)
- ✅ Procedimientos almacenados (`sp_estadisticas_inventario`, etc.)
- ✅ Triggers de validación

**Cuándo usar:** Si necesitas:
- Reportes avanzados con vistas
- Procedimientos almacenados
- Validaciones automáticas con triggers

---

## 🚀 ORDEN RECOMENDADO

### ⚠️ IMPORTANTE: Crear tablas primero

**PASO 1:** Crear las tablas (OBLIGATORIO)
```bash
mysql -u root -p tienda_pos < database/create-tables.sql
```

**PASO 2:** Cargar datos
```bash
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql
```

**PASO 3:** Agregar códigos de barras (OPCIONAL pero recomendado)
```bash
mysql -u root -p tienda_pos < database/add-codigos-barras.sql
```

### Para empezar rápido (Todo en orden):
```bash
# 1. Crear tablas
mysql -u root -p tienda_pos < database/create-tables.sql

# 2. Cargar datos
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql

# 3. Agregar códigos de barras
mysql -u root -p tienda_pos < database/add-codigos-barras.sql
```

### Para producción completa (Máximo rendimiento):
```bash
# Paso 1: Cargar datos
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql

# Paso 2: Optimizaciones (opcional pero recomendado)
mysql -u root -p tienda_pos < database/schema-structure.sql
```

---

## ⚠️ IMPORTANTE

1. **Nunca ejecutes `schema-structure.sql` primero** - Necesita que existan los datos
2. **Los índices son seguros** - Usan `IF NOT EXISTS`, no hay problema si se ejecutan dos veces
3. **Las vistas y procedimientos** se pueden recrear sin problemas

---

## ✅ Verificación

Después de ejecutar, verifica que todo esté bien:

```sql
-- Ver productos cargados
SELECT COUNT(*) AS total_productos FROM productos WHERE activo = true;

-- Ver categorías
SELECT COUNT(*) AS total_categorias FROM categorias WHERE activa = true;

-- Ver clientes
SELECT COUNT(*) AS total_clientes FROM clientes WHERE activo = true;

-- Verificar índices (si ejecutaste schema-structure.sql)
SHOW INDEX FROM productos;
```

---

## 📝 Resumen

| Script | Obligatorio | Qué hace | Cuándo usar |
|--------|-------------|----------|-------------|
| `seed-productos-peruanos.sql` | ✅ SÍ | Carga datos | Siempre |
| `schema-structure.sql` | ❌ NO | Optimizaciones | Si necesitas vistas/procedimientos |

**En conclusión:** Usa `seed-productos-peruanos.sql` primero (y es suficiente). Si quieres optimizaciones avanzadas, ejecuta `schema-structure.sql` después.
