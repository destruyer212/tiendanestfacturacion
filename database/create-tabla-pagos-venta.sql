-- ============================================================================
-- CREAR TABLA DE PAGOS MÚLTIPLES DE VENTA - SISTEMA POS TIENDA PERUANA
-- Base de Datos: tienda_pos
-- Descripción: Permite múltiples métodos de pago por venta
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- ELIMINAR TABLA SI EXISTE (CUIDADO: Esto borra todos los datos)
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS pagos_venta;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- CREAR TABLA: pagos_venta
-- ============================================================================

CREATE TABLE IF NOT EXISTS pagos_venta (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ventaId INT NOT NULL,
    metodoPago VARCHAR(30) NOT NULL COMMENT 'EFECTIVO, YAPE, PLIN, TRANSFERENCIA, TARJETA',
    monto DECIMAL(10, 2) NOT NULL,
    referencia VARCHAR(100) NULL COMMENT 'Número de operación para Yape/Plin/Transferencia/Tarjeta',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pagos_venta (ventaId),
    INDEX idx_pagos_metodo (metodoPago),
    FOREIGN KEY (ventaId) REFERENCES ventas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- FIN DEL SCRIPT
-- ============================================================================
