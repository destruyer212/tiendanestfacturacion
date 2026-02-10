-- ============================================================================
-- CREAR TABLAS - SISTEMA POS TIENDA PERUANA
-- Base de Datos: tienda_pos
-- Descripción: Crea todas las tablas necesarias antes de insertar datos
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- ELIMINAR TABLAS SI EXISTEN (CUIDADO: Esto borra todos los datos)
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS movimientos_inventario;
DROP TABLE IF EXISTS detalle_venta;
DROP TABLE IF EXISTS ventas;
DROP TABLE IF EXISTS productos;
DROP TABLE IF EXISTS clientes;
DROP TABLE IF EXISTS categorias;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- CREAR TABLA: categorias
-- ============================================================================

CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT NULL,
    activa BOOLEAN DEFAULT TRUE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_categorias_activa (activa),
    INDEX idx_categorias_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CREAR TABLA: productos
-- ============================================================================

CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    stock INT DEFAULT 0,
    codigo VARCHAR(50) NULL,
    codigoBarras VARCHAR(20) NULL UNIQUE,
    activo BOOLEAN DEFAULT TRUE,
    categoriaId INT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_productos_codigo (codigo),
    INDEX idx_productos_codigo_barras (codigoBarras),
    INDEX idx_productos_categoria (categoriaId),
    INDEX idx_productos_activo (activo),
    INDEX idx_productos_stock (stock),
    INDEX idx_productos_nombre (nombre),
    FOREIGN KEY (categoriaId) REFERENCES categorias(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CREAR TABLA: clientes
-- ============================================================================

CREATE TABLE IF NOT EXISTS clientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NULL,
    telefono VARCHAR(20) NULL UNIQUE,
    email VARCHAR(100) NULL UNIQUE,
    direccion VARCHAR(200) NULL,
    activo BOOLEAN DEFAULT TRUE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_clientes_telefono (telefono),
    INDEX idx_clientes_email (email),
    INDEX idx_clientes_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CREAR TABLA: ventas
-- ============================================================================

CREATE TABLE IF NOT EXISTS ventas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numeroFactura VARCHAR(50) UNIQUE NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    impuesto DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    metodoPago VARCHAR(20) DEFAULT 'EFECTIVO',
    observaciones TEXT NULL,
    clienteId INT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ventas_numero_factura (numeroFactura),
    INDEX idx_ventas_cliente (clienteId),
    INDEX idx_ventas_fecha (createdAt),
    FOREIGN KEY (clienteId) REFERENCES clientes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CREAR TABLA: detalle_venta
-- ============================================================================

CREATE TABLE IF NOT EXISTS detalle_venta (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cantidad INT NOT NULL,
    precioUnitario DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    ventaId INT NOT NULL,
    productoId INT NOT NULL,
    INDEX idx_detalle_venta_venta (ventaId),
    INDEX idx_detalle_venta_producto (productoId),
    FOREIGN KEY (ventaId) REFERENCES ventas(id) ON DELETE CASCADE,
    FOREIGN KEY (productoId) REFERENCES productos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CREAR TABLA: movimientos_inventario (Kardex)
-- ============================================================================

CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id INT AUTO_INCREMENT PRIMARY KEY,
    productoId INT NOT NULL,
    tipo ENUM('ENTRADA', 'SALIDA', 'AJUSTE') NOT NULL,
    cantidad INT NOT NULL,
    stockAnterior INT NOT NULL,
    stockNuevo INT NOT NULL,
    precioUnitario DECIMAL(10, 2) NULL,
    motivo TEXT NULL,
    referencia VARCHAR(100) NULL,
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_movimientos_producto (productoId),
    INDEX idx_movimientos_fecha (fecha),
    INDEX idx_movimientos_tipo (tipo),
    INDEX idx_movimientos_referencia (referencia),
    FOREIGN KEY (productoId) REFERENCES productos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- VERIFICACIÓN
-- ============================================================================

SELECT '✓ Tablas creadas exitosamente' AS mensaje;

-- Mostrar tablas creadas
SHOW TABLES;
