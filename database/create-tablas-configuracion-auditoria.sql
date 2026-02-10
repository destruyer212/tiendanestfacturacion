-- ============================================================================
-- CREAR TABLAS DE CONFIGURACIÓN Y AUDITORÍA - SISTEMA POS TIENDA PERUANA
-- Base de Datos: tienda_pos
-- Descripción: Crea las tablas para configuración avanzada y auditoría
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- ELIMINAR TABLAS SI EXISTEN (CUIDADO: Esto borra todos los datos)
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS auditoria_logs;
DROP TABLE IF EXISTS configuracion_impresoras;
DROP TABLE IF EXISTS metodos_pago;
DROP TABLE IF EXISTS configuracion_impuestos;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- CREAR TABLA: configuracion_impuestos
-- ============================================================================

CREATE TABLE IF NOT EXISTS configuracion_impuestos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    porcentaje DECIMAL(5, 2) NOT NULL,
    activo BOOLEAN DEFAULT TRUE,
    descripcion TEXT NULL,
    aplicaPorDefecto BOOLEAN DEFAULT FALSE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_impuestos_activo (activo),
    INDEX idx_impuestos_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar IGV por defecto
INSERT INTO configuracion_impuestos (nombre, codigo, porcentaje, activo, descripcion, aplicaPorDefecto) VALUES
('IGV', 'IGV', 18.00, TRUE, 'Impuesto General a las Ventas', TRUE);

-- ============================================================================
-- CREAR TABLA: metodos_pago
-- ============================================================================

CREATE TABLE IF NOT EXISTS metodos_pago (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    tipo ENUM('EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'CHEQUE', 'CREDITO', 'MONEDERO', 'OTRO') NOT NULL,
    activo BOOLEAN DEFAULT TRUE,
    requiereReferencia BOOLEAN DEFAULT FALSE,
    permiteCambio BOOLEAN DEFAULT TRUE,
    descripcion TEXT NULL,
    orden INT DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_metodos_activo (activo),
    INDEX idx_metodos_tipo (tipo),
    INDEX idx_metodos_orden (orden)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar métodos de pago por defecto
INSERT INTO metodos_pago (nombre, codigo, tipo, activo, requiereReferencia, permiteCambio, descripcion, orden) VALUES
('Efectivo', 'EFECTIVO', 'EFECTIVO', TRUE, FALSE, TRUE, 'Pago en efectivo', 1),
('Tarjeta de Débito', 'TARJETA_DEBITO', 'TARJETA', TRUE, TRUE, FALSE, 'Pago con tarjeta de débito', 2),
('Tarjeta de Crédito', 'TARJETA_CREDITO', 'TARJETA', TRUE, TRUE, FALSE, 'Pago con tarjeta de crédito', 3),
('Transferencia Bancaria', 'TRANSFERENCIA', 'TRANSFERENCIA', TRUE, TRUE, FALSE, 'Transferencia bancaria', 4),
('Yape', 'YAPE', 'MONEDERO', TRUE, TRUE, FALSE, 'Pago con Yape', 5),
('Plin', 'PLIN', 'MONEDERO', TRUE, TRUE, FALSE, 'Pago con Plin', 6),
('Cheque', 'CHEQUE', 'CHEQUE', TRUE, TRUE, FALSE, 'Pago con cheque', 7),
('Crédito', 'CREDITO', 'CREDITO', TRUE, FALSE, FALSE, 'Venta a crédito', 8);

-- ============================================================================
-- CREAR TABLA: configuracion_impresoras
-- ============================================================================

CREATE TABLE IF NOT EXISTS configuracion_impresoras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    tipo ENUM('TERMICA', 'A4', 'ETIQUETA') NOT NULL,
    activa BOOLEAN DEFAULT TRUE,
    nombreImpresora VARCHAR(200) NULL,
    anchoPapel INT DEFAULT 80 COMMENT 'Ancho en mm',
    altoPapel INT DEFAULT 200 COMMENT 'Alto en mm (para tickets)',
    margenSuperior INT DEFAULT 0,
    margenInferior INT DEFAULT 0,
    margenIzquierdo INT DEFAULT 0,
    margenDerecho INT DEFAULT 0,
    fuente VARCHAR(50) DEFAULT 'Arial',
    tamanoFuente INT DEFAULT 12,
    cortarAutomatico BOOLEAN DEFAULT TRUE,
    abrirCajon BOOLEAN DEFAULT FALSE,
    plantilla TEXT NULL COMMENT 'Plantilla de impresión en HTML o texto',
    configuracion JSON NULL COMMENT 'Configuración adicional en JSON',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_impresoras_activa (activa),
    INDEX idx_impresoras_tipo (tipo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar configuración por defecto
INSERT INTO configuracion_impresoras (nombre, tipo, activa, anchoPapel, altoPapel, cortarAutomatico, abrirCajon) VALUES
('Impresora Térmica Principal', 'TERMICA', TRUE, 80, 200, TRUE, TRUE),
('Impresora A4 Principal', 'A4', TRUE, 210, 297, FALSE, FALSE);

-- ============================================================================
-- CREAR TABLA: auditoria_logs
-- ============================================================================

CREATE TABLE IF NOT EXISTS auditoria_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuarioId INT NULL,
    usuarioNombre VARCHAR(150) NULL,
    modulo VARCHAR(50) NOT NULL COMMENT 'Módulo donde ocurrió la acción',
    accion VARCHAR(50) NOT NULL COMMENT 'Tipo de acción: CREATE, UPDATE, DELETE, LOGIN, LOGOUT, etc.',
    entidad VARCHAR(50) NULL COMMENT 'Tipo de entidad afectada',
    entidadId INT NULL COMMENT 'ID de la entidad afectada',
    descripcion TEXT NULL COMMENT 'Descripción de la acción',
    datosAnteriores JSON NULL COMMENT 'Datos antes del cambio (para UPDATE)',
    datosNuevos JSON NULL COMMENT 'Datos después del cambio (para UPDATE)',
    ipAddress VARCHAR(45) NULL COMMENT 'Dirección IP del usuario',
    userAgent TEXT NULL COMMENT 'User agent del navegador',
    exito BOOLEAN DEFAULT TRUE COMMENT 'Si la acción fue exitosa',
    mensajeError TEXT NULL COMMENT 'Mensaje de error si falló',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_auditoria_usuario (usuarioId),
    INDEX idx_auditoria_modulo (modulo),
    INDEX idx_auditoria_accion (accion),
    INDEX idx_auditoria_entidad (entidad),
    INDEX idx_auditoria_fecha (createdAt),
    INDEX idx_auditoria_exito (exito)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- FIN DEL SCRIPT
-- ============================================================================
