-- ============================================================================
-- CREAR TABLA DE USUARIOS Y DATOS DE EJEMPLO
-- Base de Datos: tienda_pos
-- Descripción: Crea la tabla de usuarios con roles y usuarios de ejemplo
-- ============================================================================

USE tienda_pos;

-- Crear tabla usuarios si no existe
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NULL,
    telefono VARCHAR(20) NULL,
    rol ENUM('ADMIN', 'VENDEDOR', 'CAJERO', 'SUPERVISOR') NOT NULL DEFAULT 'CAJERO',
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_rol (rol),
    INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- USUARIOS DE EJEMPLO
-- Contraseñas: Todas son "123456" (encriptadas con bcrypt)
-- ============================================================================

-- Contraseña "123456" encriptada con bcrypt (10 rounds)
-- Hash generado: $2b$10$D7uXTHg2es8ZKuhHu7Nlle8KzobsQ0immm5Glrw24TLA8TV5lxOVy
SET @password_hash = '$2b$10$D7uXTHg2es8ZKuhHu7Nlle8KzobsQ0immm5Glrw24TLA8TV5lxOVy';

-- Usuario ADMINISTRADOR
INSERT INTO usuarios (username, email, password, nombre, apellido, telefono, rol, activo) VALUES
('admin', 'admin@tienda.com', @password_hash, 'Administrador', 'Sistema', '999999999', 'ADMIN', TRUE);

-- Usuario SUPERVISOR
INSERT INTO usuarios (username, email, password, nombre, apellido, telefono, rol, activo) VALUES
('supervisor', 'supervisor@tienda.com', @password_hash, 'Carlos', 'Mendoza', '987654321', 'SUPERVISOR', TRUE);

-- Usuarios VENDEDORES
INSERT INTO usuarios (username, email, password, nombre, apellido, telefono, rol, activo) VALUES
('vendedor1', 'vendedor1@tienda.com', @password_hash, 'María', 'González', '987654322', 'VENDEDOR', TRUE),
('vendedor2', 'vendedor2@tienda.com', @password_hash, 'Juan', 'Pérez', '987654323', 'VENDEDOR', TRUE),
('vendedor3', 'vendedor3@tienda.com', @password_hash, 'Ana', 'Rodríguez', '987654324', 'VENDEDOR', TRUE);

-- Usuarios CAJEROS
INSERT INTO usuarios (username, email, password, nombre, apellido, telefono, rol, activo) VALUES
('cajero1', 'cajero1@tienda.com', @password_hash, 'Luis', 'Torres', '987654325', 'CAJERO', TRUE),
('cajero2', 'cajero2@tienda.com', @password_hash, 'Carmen', 'Vargas', '987654326', 'CAJERO', TRUE),
('cajero3', 'cajero3@tienda.com', @password_hash, 'Pedro', 'Silva', '987654327', 'CAJERO', TRUE);

-- Usuario INACTIVO (ejemplo)
INSERT INTO usuarios (username, email, password, nombre, apellido, telefono, rol, activo) VALUES
('inactivo', 'inactivo@tienda.com', @password_hash, 'Usuario', 'Inactivo', '987654328', 'CAJERO', FALSE);

-- ============================================================================
-- NOTA IMPORTANTE: CONTRASEÑAS
-- ============================================================================
-- Todas las contraseñas de ejemplo son: "123456"
-- 
-- Para generar nuevas contraseñas encriptadas, puedes usar:
-- 1. Node.js: const bcrypt = require('bcryptjs'); bcrypt.hash('tu-password', 10)
-- 2. O dejar que el sistema las encripte automáticamente al crear usuarios
--
-- USUARIOS DE PRUEBA:
-- - admin / 123456 (ADMIN)
-- - supervisor / 123456 (SUPERVISOR)
-- - vendedor1 / 123456 (VENDEDOR)
-- - cajero1 / 123456 (CAJERO)
-- ============================================================================

-- Verificar usuarios creados
SELECT 
    id,
    username,
    email,
    nombre,
    apellido,
    rol,
    activo,
    createdAt
FROM usuarios
ORDER BY rol, nombre;

SELECT '✓ Tabla de usuarios creada y datos de ejemplo insertados' AS mensaje;
