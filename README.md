# Sistema POS - Tienda NestJS

Sistema de Punto de Venta (POS) desarrollado con NestJS para gestión de tienda.

## 🚀 Características

- **Gestión de Productos**: CRUD completo de productos con control de stock
- **Gestión de Categorías**: Organización de productos por categorías
- **Gestión de Clientes**: Registro y administración de clientes
- **Sistema de Ventas**: Procesamiento de ventas con cálculo automático de totales e impuestos
- **Control de Stock**: Actualización automática de inventario al realizar ventas
- **Inventario**: Vista completa del inventario con resumen y filtros
- **Kardex**: Registro y consulta de movimientos de inventario (entradas, salidas, ajustes)
- **Frontend Separado**: React + Vite (en migración) y frontend HTML/CSS/JS como referencia estática
- **Base de Datos MySQL**: Integración con TypeORM y MySQL

## 📋 Requisitos Previos

- Node.js (v18 o superior)
- npm o yarn
- MySQL (v8.0 o superior)

## 🔧 Instalación

1. Instalar dependencias:
```bash
cd backend
npm install
```

2. Configurar variables de entorno:
```bash
cd backend
cp env.example .env
```

Editar el archivo `.env` con tus credenciales de base de datos:
```
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=root
DB_DATABASE=tienda_pos
PORT=3000
```

3. Crear la base de datos en MySQL:
```sql
CREATE DATABASE tienda_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

4. (Opcional) Cargar productos de ejemplo:
```bash
# Ejecutar el script SQL desde MySQL Workbench o línea de comandos
mysql -u root -p tienda_pos < database/seed-productos-peruanos.sql
```

5. Ejecutar la aplicación:
```bash
# Modo desarrollo
cd backend
npm run start:dev

# Modo producción
npm run build
npm run start:prod
```

La aplicación estará disponible en:
- **Backend API**: `http://localhost:3000/api`
- **Frontend estático (legado)**: `http://localhost:3000/`
- **Frontend React (dev)**: `http://localhost:5173/`

## 🧭 Frontend React (migración)

```bash
cd frontend
npm install
npm run dev
```

El frontend React usa proxy a `/api` hacia `http://localhost:3000`.

## 📚 Endpoints API

### Productos
- `GET /api/productos` - Listar todos los productos
- `GET /api/productos/:id` - Obtener un producto
- `GET /api/productos/codigo/:codigo` - Buscar producto por código
- `POST /api/productos` - Crear producto
- `PATCH /api/productos/:id` - Actualizar producto
- `DELETE /api/productos/:id` - Eliminar producto (soft delete)

### Categorías
- `GET /api/categorias` - Listar todas las categorías
- `GET /api/categorias/:id` - Obtener una categoría
- `POST /api/categorias` - Crear categoría
- `PATCH /api/categorias/:id` - Actualizar categoría
- `DELETE /api/categorias/:id` - Eliminar categoría (soft delete)

### Clientes
- `GET /api/clientes` - Listar todos los clientes
- `GET /api/clientes/:id` - Obtener un cliente
- `POST /api/clientes` - Crear cliente
- `PATCH /api/clientes/:id` - Actualizar cliente
- `DELETE /api/clientes/:id` - Eliminar cliente (soft delete)

### Ventas
- `GET /api/ventas` - Listar todas las ventas
- `GET /api/ventas/:id` - Obtener una venta con detalles
- `POST /api/ventas` - Crear una nueva venta

### Inventario
- `GET /api/inventario` - Obtener inventario completo con resumen
- `GET /api/inventario/categoria/:categoriaId` - Inventario por categoría
- `GET /api/inventario/bajo-stock?limite=10` - Productos con stock bajo

### Kardex
- `GET /api/kardex` - Listar todos los movimientos
- `GET /api/kardex?productoId=1` - Movimientos por producto
- `GET /api/kardex?fechaInicio=2024-01-01&fechaFin=2024-12-31` - Movimientos por rango de fechas
- `GET /api/kardex?resumen=true` - Obtener resumen con estadísticas
- `GET /api/kardex/producto/:productoId` - Kardex completo de un producto con resumen
- `GET /api/kardex/resumen` - Resumen general del kardex
- `GET /api/kardex/:id` - Obtener un movimiento específico
- `POST /api/kardex` - Crear nuevo movimiento (ENTRADA, SALIDA, AJUSTE)

### Inventario (Mejorado)
- `GET /api/inventario` - Inventario completo con estadísticas avanzadas
- `GET /api/inventario/categoria/:categoriaId` - Inventario por categoría
- `GET /api/inventario/bajo-stock?limite=10` - Productos con stock bajo
- `GET /api/inventario/sin-stock` - Productos sin stock
- `GET /api/inventario/rango-stock?min=10&max=50` - Productos por rango de stock
- `GET /api/inventario/mas-vendidos?limite=10` - Productos más vendidos

## 📝 Ejemplo de Creación de Venta

```json
POST /api/ventas
{
  "clienteId": 1,
  "metodoPago": "EFECTIVO",
  "observaciones": "Venta al contado",
  "detalles": [
    {
      "productoId": 1,
      "cantidad": 2,
      "precioUnitario": 50.00
    },
    {
      "productoId": 2,
      "cantidad": 1,
      "precioUnitario": 100.00
    }
  ]
}
```

## 🛠️ Scripts Disponibles

- Ejecutar desde `backend/`
- `npm run start` - Iniciar aplicación
- `npm run start:dev` - Iniciar en modo desarrollo (watch)
- `npm run start:prod` - Iniciar en modo producción
- `npm run build` - Compilar proyecto
- `npm run test` - Ejecutar tests
- `npm run lint` - Ejecutar linter

## 📦 Estructura del Proyecto

```
├── backend/               # Backend (NestJS)
│   ├── src/
│   │   ├── categorias/
│   │   ├── clientes/
│   │   ├── productos/
│   │   ├── ventas/
│   │   ├── inventario/
│   │   ├── kardex/
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── package.json
│   └── env.example
│
├── frontend/              # Frontend React (Vite + TypeScript)
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
├── frontend-static/       # Frontend actual (HTML/CSS/JS) - legado
│   ├── index.html
│   ├── inventario.html
│   ├── kardex.html
│   ├── ventas.html
│   ├── css/
│   └── js/
│
├── database/              # Scripts SQL
│   ├── create-database.sql
│   ├── create-tables.sql
│   └── seed-productos-peruanos.sql
│
└── docs/                  # Documentación
    ├── AUTENTICACION-README.md
    └── SOLUCION-CONEXION.md
```

## 🖥️ Vistas del Frontend

### Inventario (Mejorado)
- Vista completa del inventario con resumen estadístico avanzado
- Indicadores visuales: Total productos, Stock total, Valor total, Productos bajo/sin stock
- Productos más valiosos destacados
- Estadísticas por categoría
- Filtros por categoría y búsqueda de productos
- Exportación a CSV
- Diseño profesional con gradientes y animaciones

### Kardex (Mejorado)
- Registro de movimientos de inventario (entradas, salidas, ajustes)
- Resumen estadístico con totales de entradas/salidas y valores
- Filtros avanzados por producto, fecha y tipo de movimiento
- Historial completo de movimientos con detalles
- Kardex por producto con cálculo de stock inicial y actual
- Exportación a CSV
- Interfaz moderna y profesional

### Punto de Venta
- Interfaz para realizar ventas
- Búsqueda de productos
- Carrito de compras con cálculo automático
- Procesamiento de ventas

## 📦 Productos de Ejemplo

El sistema incluye un script SQL con **14 productos peruanos** de ejemplo:

### Bebidas (4 productos)
- Agua Cielo 625ml
- Coca Cola 500ml
- Inca Kola 500ml
- Agua San Luis 625ml

### Snacks (4 productos)
- Papas Lays Clásicas 160g
- Papas Lays Clásicas 40g
- Chizitos Donofrio 100g
- Doritos Nacho 150g

### Lácteos (2 productos)
- Leche Gloria Entera 1L
- Yogurt Gloria Fresa 1L

### Abarrotes (2 productos)
- Arroz Costeño 1kg
- Aceite Primor 1L

### Dulces (2 productos)
- Chocolate Sublime 40g
- Caramelos Frugelé 100g

**Nota:** Los precios están en Soles Peruanos (S/)

## 🔒 Notas de Seguridad

- En producción, configurar `NODE_ENV=production` y desactivar `synchronize` en TypeORM
- Usar variables de entorno para credenciales sensibles
- Implementar autenticación y autorización según necesidades

## 📄 Licencia

MIT
