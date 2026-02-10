# Base de Datos - Sistema POS

## 📊 Estructura de la Base de Datos

### Tablas Principales

1. **categorias** - Categorías de productos (14 categorías)
2. **productos** - Productos del inventario (60+ productos)
3. **clientes** - Clientes del sistema
4. **ventas** - Registro de ventas
5. **detalle_venta** - Detalles de cada venta
6. **movimientos_inventario** - Kardex de movimientos de inventario

### Relaciones

```
categorias (1) ──→ (N) productos
productos (1) ──→ (N) detalle_venta
productos (1) ──→ (N) movimientos_inventario
clientes (1) ──→ (N) ventas
ventas (1) ──→ (N) detalle_venta
```

## 📁 Scripts Disponibles

### 1. seed-productos-peruanos.sql
Script profesional para cargar datos completos:
- **14 categorías** bien estructuradas
- **60+ productos peruanos** de ejemplo
- **6 clientes** de ejemplo
- **Movimientos iniciales** de inventario
- **Índices** para optimización
- **Reportes** de verificación

#### Categorías incluidas:
- Bebidas Gaseosas (8 productos)
- Aguas y Bebidas Naturales (6 productos)
- Bebidas Energéticas (2 productos)
- Papas y Snacks Salados (7 productos)
- Galletas y Dulces (3 productos)
- Leche y Derivados (5 productos)
- Quesos y Mantequillas (2 productos)
- Granos y Cereales (4 productos)
- Aceites y Condimentos (3 productos)
- Conservas y Enlatados (2 productos)
- Chocolates (4 productos)
- Caramelos y Golosinas (3 productos)
- Higiene Personal (3 productos)
- Limpieza del Hogar (3 productos)

### 2. schema-structure.sql
Script de optimización y estructura:
- **Índices** para mejorar rendimiento
- **Vistas** para reportes comunes
- **Procedimientos almacenados** útiles
- **Triggers** para validación y auditoría

## 🚀 Cómo Ejecutar los Scripts

### ⭐ OPCIÓN RECOMENDADA: Script Único

**Usa solo `seed-productos-peruanos.sql`** - Incluye todo lo necesario:
```bash
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql
```

### Opción 2: Scripts Separados

**PASO 1:** Cargar datos (OBLIGATORIO)
```bash
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql
```

**PASO 2:** Optimizaciones avanzadas (OPCIONAL)
```bash
mysql -u root -p tienda_pos < database/schema-structure.sql
```

### Opción 3: Instalación Completa Unificada

Si prefieres un solo script con todo:
```bash
mysql -u root -p tienda_pos < database/install-completo.sql
```

> **📋 Ver `INSTRUCCIONES.md` para más detalles sobre qué script usar**

## 📈 Características Profesionales

### Índices Creados
- Índices en códigos de producto
- Índices en categorías
- Índices en fechas de ventas
- Índices en movimientos de inventario
- Índices en clientes

### Vistas Disponibles
- `vw_inventario_completo` - Vista completa del inventario
- `vw_ventas_por_producto` - Resumen de ventas por producto
- `vw_kardex_resumen` - Resumen de kardex
- `vw_clientes_resumen` - Resumen de clientes

### Procedimientos Almacenados
- `sp_estadisticas_inventario()` - Estadísticas generales
- `sp_productos_por_stock(min, max)` - Productos por rango de stock
- `sp_kardex_por_fechas(fecha_inicio, fecha_fin)` - Kardex por fechas

### Triggers
- Validación de stock no negativo
- Validación de precio positivo
- Actualización automática de fechas

## 📝 Notas Importantes

- ✅ Los precios están en **Soles Peruanos (S/)**
- ✅ El script usa **transacciones** para garantizar integridad
- ✅ Los productos incluyen **códigos únicos** y descriptivos
- ✅ Se incluyen **movimientos iniciales** de inventario
- ✅ **Índices optimizados** para consultas rápidas
- ✅ **Validaciones** automáticas con triggers
- ✅ **Reportes** incluidos para verificación

## 🔍 Verificación de Datos

Después de ejecutar el script, puedes verificar:

```sql
-- Total de productos
SELECT COUNT(*) FROM productos WHERE activo = true;

-- Productos por categoría
SELECT c.nombre, COUNT(p.id) 
FROM categorias c 
LEFT JOIN productos p ON c.id = p.categoriaId 
GROUP BY c.nombre;

-- Valor total del inventario
SELECT SUM(stock * precio) AS valor_total 
FROM productos WHERE activo = true;
```
