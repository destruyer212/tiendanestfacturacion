# 📊 Códigos de Barras - Sistema POS

## ✅ ¿La base de datos está lista para pistolas de código de barras?

**SÍ**, ahora está completamente lista. He agregado:

### 1. Campo `codigoBarras` en la base de datos
- Campo único para códigos de barras EAN-13
- Índice optimizado para búsqueda rápida
- Compatible con pistolas de código de barras estándar

### 2. Endpoints API para código de barras
- `GET /api/productos/buscar/:codigo` - Busca por código de barras O código interno
- `GET /api/productos/barras/:codigoBarras` - Busca específicamente por código de barras
- `GET /api/productos/codigo/:codigo` - Busca por código interno

### 3. Códigos de barras reales agregados
- Todos los productos tienen códigos EAN-13 (13 dígitos)
- Formato estándar internacional
- Listos para escanear con pistolas

## 🚀 Cómo usar con pistola de código de barras

### Opción 1: Desde el Frontend (Ventas)
```javascript
// Cuando escaneas un código de barras, se busca automáticamente
const codigoEscaneado = '7750123456789'; // Código de la pistola
const producto = await productosAPI.buscarPorCodigo(codigoEscaneado);
```

### Opción 2: Desde la API directamente
```bash
# Buscar producto por código de barras escaneado
GET /api/productos/buscar/7750123456789

# O específicamente por código de barras
GET /api/productos/barras/7750123456789
```

## 📝 Ejecutar script de códigos de barras

Si ya ejecutaste `seed-productos-peruanos.sql`, ejecuta este para agregar los códigos:

```bash
mysql -u root -p tienda_pos < database/add-codigos-barras.sql
```

O desde MySQL Workbench:
1. Abre `add-codigos-barras.sql`
2. Ejecútalo

## 🔍 Verificar códigos de barras

```sql
-- Ver todos los productos con código de barras
SELECT codigo, codigoBarras, nombre, precio 
FROM productos 
WHERE codigoBarras IS NOT NULL 
ORDER BY nombre;
```

## 📱 Integración con pistola de código de barras

### En el punto de venta (ventas.html):

1. **Conectar pistola USB/HID**: La pistola actúa como teclado
2. **Escaneo automático**: Al escanear, el código se ingresa automáticamente
3. **Búsqueda automática**: El sistema busca el producto

### Ejemplo de implementación:

```javascript
// En ventas.html, agregar listener para código de barras
let codigoBarrasBuffer = '';
let ultimoTiempo = 0;

document.addEventListener('keypress', async (e) => {
    const ahora = Date.now();
    
    // Si pasó más de 100ms, es un nuevo código
    if (ahora - ultimoTiempo > 100) {
        codigoBarrasBuffer = '';
    }
    
    codigoBarrasBuffer += e.key;
    ultimoTiempo = ahora;
    
    // Si presiona Enter o el código tiene 13 dígitos (EAN-13)
    if (e.key === 'Enter' || codigoBarrasBuffer.length >= 13) {
        const codigo = codigoBarrasBuffer.trim();
        if (codigo.length >= 8) { // Código válido
            try {
                const producto = await productosAPI.buscarPorCodigo(codigo);
                agregarAlCarrito(producto.id);
                codigoBarrasBuffer = '';
            } catch (error) {
                alert('Producto no encontrado: ' + codigo);
                codigoBarrasBuffer = '';
            }
        }
    }
});
```

## ✅ Productos con códigos de barras

Todos los 60+ productos peruanos tienen códigos de barras asignados:
- ✅ Coca Cola, Inca Kola, Sprite, etc.
- ✅ Agua Cielo, Agua San Luis
- ✅ Papas Lays, Chizitos, Doritos
- ✅ Leche Gloria, Yogurt Gloria
- ✅ Arroz Costeño, Aceite Primor
- ✅ Chocolate Sublime, Snickers
- ✅ Y todos los demás productos

## 🎯 Resumen

✅ **Base de datos lista** para pistolas de código de barras
✅ **Códigos EAN-13** asignados a todos los productos
✅ **API preparada** para búsqueda por código de barras
✅ **Índices optimizados** para búsqueda rápida
✅ **Frontend compatible** con escáneres USB/HID

**¡Tu sistema POS está listo para usar con pistolas de código de barras!** 🎉
