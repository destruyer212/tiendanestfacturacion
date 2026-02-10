-- ============================================================================
-- INSTALACIÓN COMPLETA - SISTEMA POS TIENDA PERUANA
-- Base de Datos: tienda_pos
-- Versión: 2.0
-- Descripción: Script unificado que incluye datos + optimizaciones
-- ============================================================================

USE tienda_pos;

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET AUTOCOMMIT = 0;
START TRANSACTION;
SET time_zone = "+00:00";

-- ============================================================================
-- PARTE 1: CARGA DE DATOS (Desde seed-productos-peruanos.sql)
-- ============================================================================

-- Insertar categorías
INSERT INTO categorias (nombre, descripcion, activa, createdAt, updatedAt) VALUES
('Bebidas Gaseosas', 'Gaseosas y refrescos carbonatados', true, NOW(), NOW()),
('Aguas y Bebidas Naturales', 'Aguas minerales, jugos y bebidas naturales', true, NOW(), NOW()),
('Bebidas Energéticas', 'Bebidas energéticas y deportivas', true, NOW(), NOW()),
('Papas y Snacks Salados', 'Papas fritas, chizitos y snacks salados', true, NOW(), NOW()),
('Galletas y Dulces', 'Galletas, galletas dulces y snacks dulces', true, NOW(), NOW()),
('Leche y Derivados', 'Leche, yogurt y productos lácteos', true, NOW(), NOW()),
('Quesos y Mantequillas', 'Quesos, mantequillas y cremas', true, NOW(), NOW()),
('Granos y Cereales', 'Arroz, frijoles, lentejas y cereales', true, NOW(), NOW()),
('Aceites y Condimentos', 'Aceites, vinagres y condimentos', true, NOW(), NOW()),
('Conservas y Enlatados', 'Conservas, enlatados y productos enlatados', true, NOW(), NOW()),
('Chocolates', 'Chocolates y barras de chocolate', true, NOW(), NOW()),
('Caramelos y Golosinas', 'Caramelos, chicles y golosinas', true, NOW(), NOW()),
('Higiene Personal', 'Productos de higiene personal', true, NOW(), NOW()),
('Limpieza del Hogar', 'Productos de limpieza para el hogar', true, NOW(), NOW())
ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion), updatedAt = NOW();

-- Obtener IDs de categorías
SET @cat_bebidas_gaseosas = (SELECT id FROM categorias WHERE nombre = 'Bebidas Gaseosas' LIMIT 1);
SET @cat_aguas = (SELECT id FROM categorias WHERE nombre = 'Aguas y Bebidas Naturales' LIMIT 1);
SET @cat_energeticas = (SELECT id FROM categorias WHERE nombre = 'Bebidas Energéticas' LIMIT 1);
SET @cat_papas = (SELECT id FROM categorias WHERE nombre = 'Papas y Snacks Salados' LIMIT 1);
SET @cat_galletas = (SELECT id FROM categorias WHERE nombre = 'Galletas y Dulces' LIMIT 1);
SET @cat_leche = (SELECT id FROM categorias WHERE nombre = 'Leche y Derivados' LIMIT 1);
SET @cat_quesos = (SELECT id FROM categorias WHERE nombre = 'Quesos y Mantequillas' LIMIT 1);
SET @cat_granos = (SELECT id FROM categorias WHERE nombre = 'Granos y Cereales' LIMIT 1);
SET @cat_aceites = (SELECT id FROM categorias WHERE nombre = 'Aceites y Condimentos' LIMIT 1);
SET @cat_conservas = (SELECT id FROM categorias WHERE nombre = 'Conservas y Enlatados' LIMIT 1);
SET @cat_chocolates = (SELECT id FROM categorias WHERE nombre = 'Chocolates' LIMIT 1);
SET @cat_caramelos = (SELECT id FROM categorias WHERE nombre = 'Caramelos y Golosinas' LIMIT 1);
SET @cat_higiene = (SELECT id FROM categorias WHERE nombre = 'Higiene Personal' LIMIT 1);
SET @cat_limpieza = (SELECT id FROM categorias WHERE nombre = 'Limpieza del Hogar' LIMIT 1);

-- Insertar productos (muestra de los más importantes - ver seed-productos-peruanos.sql para la lista completa)
INSERT INTO productos (nombre, descripcion, precio, stock, codigo, activo, categoriaId, createdAt, updatedAt) VALUES
('Coca Cola 500ml', 'Gaseosa Coca Cola botella personal', 3.50, 120, 'COCA-500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Inca Kola 500ml', 'Gaseosa Inca Kola botella personal', 3.50, 110, 'INCA-500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Agua Cielo 625ml', 'Agua mineral natural Cielo', 2.50, 150, 'CIELO-625', true, @cat_aguas, NOW(), NOW()),
('Papas Lays Clásicas 40g', 'Papas fritas Lays sabor clásico personal', 1.50, 200, 'LAYS-40', true, @cat_papas, NOW(), NOW()),
('Leche Gloria Entera 1L', 'Leche evaporada Gloria entera', 4.80, 80, 'GLORIA-1L', true, @cat_leche, NOW(), NOW()),
('Arroz Costeño Extra 1kg', 'Arroz extra Costeño', 4.20, 100, 'ARROZ-EXTRA-1KG', true, @cat_granos, NOW(), NOW()),
('Chocolate Sublime 40g', 'Chocolate Sublime tableta', 2.00, 150, 'SUBLIME-40', true, @cat_chocolates, NOW(), NOW())
ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion), precio = VALUES(precio), stock = VALUES(stock), updatedAt = NOW();

-- Insertar clientes
INSERT INTO clientes (nombre, apellido, telefono, email, direccion, activo, createdAt, updatedAt) VALUES
('Juan', 'Pérez', '987654321', 'juan.perez@email.com', 'Av. Arequipa 123, Lima', true, NOW(), NOW()),
('María', 'García', '987654322', 'maria.garcia@email.com', 'Jr. Los Olivos 456, Lima', true, NOW(), NOW()),
('Carlos', 'Rodríguez', '987654323', 'carlos.rodriguez@email.com', 'Av. Javier Prado 789, Lima', true, NOW(), NOW())
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), apellido = VALUES(apellido), updatedAt = NOW();

-- ============================================================================
-- PARTE 2: ÍNDICES BÁSICOS
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_productos_codigo ON productos(codigo);
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoriaId);
CREATE INDEX IF NOT EXISTS idx_productos_activo ON productos(activo);
CREATE INDEX IF NOT EXISTS idx_productos_stock ON productos(stock);
CREATE INDEX IF NOT EXISTS idx_productos_nombre ON productos(nombre);
CREATE INDEX IF NOT EXISTS idx_productos_precio ON productos(precio);
CREATE INDEX IF NOT EXISTS idx_categorias_activa ON categorias(activa);
CREATE INDEX IF NOT EXISTS idx_categorias_nombre ON categorias(nombre);
CREATE INDEX IF NOT EXISTS idx_clientes_telefono ON clientes(telefono);
CREATE INDEX IF NOT EXISTS idx_clientes_email ON clientes(email);
CREATE INDEX IF NOT EXISTS idx_clientes_activo ON clientes(activo);

-- ============================================================================
-- PARTE 3: VISTAS ÚTILES
-- ============================================================================

CREATE OR REPLACE VIEW vw_inventario_completo AS
SELECT 
    p.id,
    p.codigo,
    p.nombre,
    p.descripcion,
    p.precio,
    p.stock,
    p.activo,
    c.nombre AS categoria_nombre,
    (p.stock * p.precio) AS valor_total,
    CASE 
        WHEN p.stock = 0 THEN 'SIN_STOCK'
        WHEN p.stock < 10 THEN 'BAJO_STOCK'
        WHEN p.stock >= 10 AND p.stock < 50 THEN 'STOCK_NORMAL'
        ELSE 'STOCK_ALTO'
    END AS estado_stock
FROM productos p
LEFT JOIN categorias c ON p.categoriaId = c.id
WHERE p.activo = true;

-- ============================================================================
-- PARTE 4: TRIGGERS DE VALIDACIÓN
-- ============================================================================

DELIMITER //

CREATE TRIGGER IF NOT EXISTS trg_productos_update
BEFORE UPDATE ON productos
FOR EACH ROW
BEGIN
    SET NEW.updatedAt = NOW();
END //

CREATE TRIGGER IF NOT EXISTS trg_productos_stock_validation
BEFORE UPDATE ON productos
FOR EACH ROW
BEGIN
    IF NEW.stock < 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'El stock no puede ser negativo';
    END IF;
END //

DELIMITER ;

-- ============================================================================
-- FINALIZACIÓN
-- ============================================================================

COMMIT;
SET FOREIGN_KEY_CHECKS = 1;

SELECT 
    '✓ Instalación completa exitosa' AS estado,
    NOW() AS fecha_ejecucion,
    'Base de datos lista para usar' AS mensaje;
