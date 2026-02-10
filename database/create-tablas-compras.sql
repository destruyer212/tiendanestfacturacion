-- ============================================================================
-- CREAR TABLAS DE COMPRAS - SISTEMA POS TIENDA PERUANA
-- Base de Datos: tienda_pos
-- Descripción: Crea las tablas para gestión de proveedores y compras
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- ELIMINAR TABLAS SI EXISTEN (CUIDADO: Esto borra todos los datos)
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS pagos_proveedor;
DROP TABLE IF EXISTS compras;
DROP TABLE IF EXISTS detalles_orden_compra;
DROP TABLE IF EXISTS ordenes_compra;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- CREAR TABLA: ordenes_compra
-- ============================================================================

CREATE TABLE IF NOT EXISTS ordenes_compra (
    id INT AUTO_INCREMENT PRIMARY KEY,
    proveedorId INT NOT NULL,
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    estado ENUM('BORRADOR', 'APROBADA', 'RECIBIDA', 'ANULADA') DEFAULT 'BORRADOR',
    observaciones TEXT NULL,
    subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0,
    impuesto DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ordenes_proveedor (proveedorId),
    INDEX idx_ordenes_estado (estado),
    INDEX idx_ordenes_fecha (fecha),
    FOREIGN KEY (proveedorId) REFERENCES proveedores(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CREAR TABLA: detalles_orden_compra
-- ============================================================================

CREATE TABLE IF NOT EXISTS detalles_orden_compra (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ordenId INT NOT NULL,
    productoId INT NOT NULL,
    cantidad INT NOT NULL,
    precioUnitario DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    INDEX idx_detalles_orden (ordenId),
    INDEX idx_detalles_producto (productoId),
    FOREIGN KEY (ordenId) REFERENCES ordenes_compra(id) ON DELETE CASCADE,
    FOREIGN KEY (productoId) REFERENCES productos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CREAR TABLA: compras
-- ============================================================================

CREATE TABLE IF NOT EXISTS compras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    proveedorId INT NOT NULL,
    ordenId INT NULL,
    numeroDocumento VARCHAR(50) NOT NULL,
    tipoDocumento ENUM('FACTURA', 'BOLETA', 'OTRO') DEFAULT 'FACTURA',
    fechaEmision DATETIME NOT NULL,
    fechaRegistro DATETIME DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(10, 2) NOT NULL,
    impuesto DECIMAL(10, 2) NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    estado ENUM('PENDIENTE', 'PAGADA', 'ANULADA') DEFAULT 'PENDIENTE',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_compras_proveedor (proveedorId),
    INDEX idx_compras_orden (ordenId),
    INDEX idx_compras_estado (estado),
    INDEX idx_compras_numero_documento (numeroDocumento),
    INDEX idx_compras_fecha_emision (fechaEmision),
    FOREIGN KEY (proveedorId) REFERENCES proveedores(id) ON DELETE RESTRICT,
    FOREIGN KEY (ordenId) REFERENCES ordenes_compra(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CREAR TABLA: pagos_proveedor
-- ============================================================================

CREATE TABLE IF NOT EXISTS pagos_proveedor (
    id INT AUTO_INCREMENT PRIMARY KEY,
    proveedorId INT NOT NULL,
    compraId INT NULL,
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    monto DECIMAL(10, 2) NOT NULL,
    metodoPago VARCHAR(30) NOT NULL,
    referencia VARCHAR(100) NULL,
    observaciones TEXT NULL,
    INDEX idx_pagos_proveedor (proveedorId),
    INDEX idx_pagos_compra (compraId),
    INDEX idx_pagos_fecha (fecha),
    FOREIGN KEY (proveedorId) REFERENCES proveedores(id) ON DELETE RESTRICT,
    FOREIGN KEY (compraId) REFERENCES compras(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- FIN DEL SCRIPT
-- ============================================================================
