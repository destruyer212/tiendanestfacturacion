-- ============================================================================
-- SCRIPT DE CARGA DE DATOS - SISTEMA POS TIENDA PERUANA
-- Base de Datos: tienda_pos
-- Versión: 2.0
-- Descripción: Script profesional con estructura relacional completa
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- CONFIGURACIÓN INICIAL
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET AUTOCOMMIT = 0;
START TRANSACTION;
SET time_zone = "+00:00";

-- ============================================================================
-- LIMPIEZA DE DATOS EXISTENTES (OPCIONAL - DESCOMENTAR SI ES NECESARIO)
-- ============================================================================

-- DELETE FROM movimientos_inventario;
-- DELETE FROM detalle_venta;
-- DELETE FROM ventas;
-- DELETE FROM productos;
-- DELETE FROM clientes;
-- DELETE FROM categorias;

-- ============================================================================
-- 1. INSERCIÓN DE CATEGORÍAS
-- ============================================================================

INSERT INTO categorias (nombre, descripcion, activa, createdAt, updatedAt) VALUES
-- Bebidas
('Bebidas Gaseosas', 'Gaseosas y refrescos carbonatados', true, NOW(), NOW()),
('Aguas y Bebidas Naturales', 'Aguas minerales, jugos y bebidas naturales', true, NOW(), NOW()),
('Bebidas Energéticas', 'Bebidas energéticas y deportivas', true, NOW(), NOW()),

-- Snacks
('Papas y Snacks Salados', 'Papas fritas, chizitos y snacks salados', true, NOW(), NOW()),
('Galletas y Dulces', 'Galletas, galletas dulces y snacks dulces', true, NOW(), NOW()),

-- Lácteos
('Leche y Derivados', 'Leche, yogurt y productos lácteos', true, NOW(), NOW()),
('Quesos y Mantequillas', 'Quesos, mantequillas y cremas', true, NOW(), NOW()),

-- Abarrotes
('Granos y Cereales', 'Arroz, frijoles, lentejas y cereales', true, NOW(), NOW()),
('Aceites y Condimentos', 'Aceites, vinagres y condimentos', true, NOW(), NOW()),
('Conservas y Enlatados', 'Conservas, enlatados y productos enlatados', true, NOW(), NOW()),

-- Dulces y Golosinas
('Chocolates', 'Chocolates y barras de chocolate', true, NOW(), NOW()),
('Caramelos y Golosinas', 'Caramelos, chicles y golosinas', true, NOW(), NOW()),

-- Higiene y Limpieza
('Higiene Personal', 'Productos de higiene personal', true, NOW(), NOW()),
('Limpieza del Hogar', 'Productos de limpieza para el hogar', true, NOW(), NOW())
ON DUPLICATE KEY UPDATE 
    descripcion = VALUES(descripcion),
    updatedAt = NOW();

-- ============================================================================
-- 2. OBTENER IDs DE CATEGORÍAS
-- ============================================================================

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

-- ============================================================================
-- 3. INSERCIÓN DE PRODUCTOS PERUANOS
-- ============================================================================

INSERT INTO productos (nombre, descripcion, precio, stock, codigo, activo, categoriaId, createdAt, updatedAt) VALUES

-- ===== BEBIDAS GASEOSAS =====
('Coca Cola 500ml', 'Gaseosa Coca Cola botella personal', 3.50, 120, 'COCA-500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Coca Cola 1.5L', 'Gaseosa Coca Cola botella familiar', 7.50, 80, 'COCA-1500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Coca Cola 2.5L', 'Gaseosa Coca Cola botella grande', 10.00, 60, 'COCA-2500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Inca Kola 500ml', 'Gaseosa Inca Kola botella personal', 3.50, 110, 'INCA-500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Inca Kola 1.5L', 'Gaseosa Inca Kola botella familiar', 7.50, 75, 'INCA-1500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Sprite 500ml', 'Gaseosa Sprite botella personal', 3.50, 90, 'SPRITE-500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Fanta Naranja 500ml', 'Gaseosa Fanta sabor naranja', 3.50, 85, 'FANTA-500', true, @cat_bebidas_gaseosas, NOW(), NOW()),
('Pepsi 500ml', 'Gaseosa Pepsi botella personal', 3.00, 70, 'PEPSI-500', true, @cat_bebidas_gaseosas, NOW(), NOW()),

-- ===== AGUAS Y BEBIDAS NATURALES =====
('Agua Cielo 625ml', 'Agua mineral natural Cielo', 2.50, 150, 'CIELO-625', true, @cat_aguas, NOW(), NOW()),
('Agua Cielo 1.5L', 'Agua mineral natural Cielo grande', 4.00, 100, 'CIELO-1500', true, @cat_aguas, NOW(), NOW()),
('Agua San Luis 625ml', 'Agua mineral San Luis', 2.00, 140, 'SANLUIS-625', true, @cat_aguas, NOW(), NOW()),
('Agua San Luis 1.5L', 'Agua mineral San Luis grande', 3.50, 90, 'SANLUIS-1500', true, @cat_aguas, NOW(), NOW()),
('Jugo Pulp Naranja 1L', 'Jugo Pulp sabor naranja', 4.50, 65, 'PULP-NAR-1L', true, @cat_aguas, NOW(), NOW()),
('Jugo Pulp Durazno 1L', 'Jugo Pulp sabor durazno', 4.50, 60, 'PULP-DUR-1L', true, @cat_aguas, NOW(), NOW()),

-- ===== BEBIDAS ENERGÉTICAS =====
('Red Bull 250ml', 'Bebida energética Red Bull', 8.00, 45, 'REDBULL-250', true, @cat_energeticas, NOW(), NOW()),
('Monster Energy 500ml', 'Bebida energética Monster', 7.50, 40, 'MONSTER-500', true, @cat_energeticas, NOW(), NOW()),

-- ===== PAPAS Y SNACKS SALADOS =====
('Papas Lays Clásicas 40g', 'Papas fritas Lays sabor clásico personal', 1.50, 200, 'LAYS-40', true, @cat_papas, NOW(), NOW()),
('Papas Lays Clásicas 160g', 'Papas fritas Lays sabor clásico', 4.50, 120, 'LAYS-160', true, @cat_papas, NOW(), NOW()),
('Papas Lays Cebolla 40g', 'Papas fritas Lays sabor cebolla', 1.50, 180, 'LAYS-CEB-40', true, @cat_papas, NOW(), NOW()),
('Papas Lays Limón 40g', 'Papas fritas Lays sabor limón', 1.50, 170, 'LAYS-LIM-40', true, @cat_papas, NOW(), NOW()),
('Chizitos Donofrio 100g', 'Snack de maíz sabor queso Donofrio', 3.00, 150, 'CHIZ-100', true, @cat_papas, NOW(), NOW()),
('Doritos Nacho 150g', 'Tortillas de maíz sabor nacho', 5.00, 100, 'DORITOS-150', true, @cat_papas, NOW(), NOW()),
('Ritz Crackers 200g', 'Galletas saladas Ritz', 4.00, 80, 'RITZ-200', true, @cat_papas, NOW(), NOW()),

-- ===== GALLETAS Y DULCES =====
('Galletas Soda Field 400g', 'Galletas Soda Field', 3.50, 90, 'SODA-400', true, @cat_galletas, NOW(), NOW()),
('Galletas Morochas 400g', 'Galletas Morochas', 3.50, 85, 'MOROCHAS-400', true, @cat_galletas, NOW(), NOW()),
('Oreo 118g', 'Galletas Oreo', 4.50, 110, 'OREO-118', true, @cat_galletas, NOW(), NOW()),

-- ===== LECHE Y DERIVADOS =====
('Leche Gloria Entera 1L', 'Leche evaporada Gloria entera', 4.80, 80, 'GLORIA-1L', true, @cat_leche, NOW(), NOW()),
('Leche Gloria Light 1L', 'Leche evaporada Gloria light', 4.80, 70, 'GLORIA-LT-1L', true, @cat_leche, NOW(), NOW()),
('Yogurt Gloria Fresa 1L', 'Yogurt Gloria sabor fresa', 5.50, 60, 'YOGURT-FRESA-1L', true, @cat_leche, NOW(), NOW()),
('Yogurt Gloria Durazno 1L', 'Yogurt Gloria sabor durazno', 5.50, 55, 'YOGURT-DUR-1L', true, @cat_leche, NOW(), NOW()),
('Yogurt Gloria Vainilla 1L', 'Yogurt Gloria sabor vainilla', 5.50, 50, 'YOGURT-VAN-1L', true, @cat_leche, NOW(), NOW()),

-- ===== QUESOS Y MANTEQUILLAS =====
('Queso Crema Laive 200g', 'Queso crema Laive', 6.50, 40, 'QUESO-LAIVE-200', true, @cat_quesos, NOW(), NOW()),
('Mantequilla Gloria 250g', 'Mantequilla Gloria', 5.00, 45, 'MANTE-GLORIA-250', true, @cat_quesos, NOW(), NOW()),

-- ===== GRANOS Y CEREALES =====
('Arroz Costeño Extra 1kg', 'Arroz extra Costeño', 4.20, 100, 'ARROZ-EXTRA-1KG', true, @cat_granos, NOW(), NOW()),
('Arroz Costeño Superior 1kg', 'Arroz superior Costeño', 5.00, 90, 'ARROZ-SUP-1KG', true, @cat_granos, NOW(), NOW()),
('Frijoles Canarios 1kg', 'Frijoles canarios', 6.50, 70, 'FRIJOLES-1KG', true, @cat_granos, NOW(), NOW()),
('Lentejas 1kg', 'Lentejas', 5.50, 65, 'LENTEJAS-1KG', true, @cat_granos, NOW(), NOW()),

-- ===== ACEITES Y CONDIMENTOS =====
('Aceite Primor 1L', 'Aceite vegetal Primor', 6.50, 80, 'ACEITE-PRIMOR-1L', true, @cat_aceites, NOW(), NOW()),
('Aceite Primor 500ml', 'Aceite vegetal Primor', 3.50, 100, 'ACEITE-PRIMOR-500', true, @cat_aceites, NOW(), NOW()),
('Vinagre Don Vittorio 500ml', 'Vinagre de alcohol Don Vittorio', 2.50, 60, 'VINAGRE-500', true, @cat_aceites, NOW(), NOW()),

-- ===== CONSERVAS Y ENLATADOS =====
('Atún Primor en Lata 160g', 'Atún en agua Primor', 4.50, 90, 'ATUN-PRIMOR-160', true, @cat_conservas, NOW(), NOW()),
('Sardinas Primor 125g', 'Sardinas en aceite Primor', 3.50, 85, 'SARDINAS-125', true, @cat_conservas, NOW(), NOW()),

-- ===== CHOCOLATES =====
('Chocolate Sublime 40g', 'Chocolate Sublime tableta', 2.00, 150, 'SUBLIME-40', true, @cat_chocolates, NOW(), NOW()),
('Chocolate Sublime 80g', 'Chocolate Sublime tableta grande', 3.50, 120, 'SUBLIME-80', true, @cat_chocolates, NOW(), NOW()),
('Chocolate Snickers 50g', 'Chocolate Snickers', 3.00, 100, 'SNICKERS-50', true, @cat_chocolates, NOW(), NOW()),
('Chocolate Twix 50g', 'Chocolate Twix', 3.00, 95, 'TWIX-50', true, @cat_chocolates, NOW(), NOW()),

-- ===== CARAMELOS Y GOLOSINAS =====
('Caramelos Frugelé 100g', 'Caramelos Frugelé surtidos', 1.80, 200, 'FRUG-100', true, @cat_caramelos, NOW(), NOW()),
('Chicles Trident 14g', 'Chicles Trident sabor menta', 1.50, 180, 'TRIDENT-14', true, @cat_caramelos, NOW(), NOW()),
('Chicles Orbit 14g', 'Chicles Orbit', 1.50, 170, 'ORBIT-14', true, @cat_caramelos, NOW(), NOW()),

-- ===== HIGIENE PERSONAL =====
('Jabón Protex 3 unidades', 'Jabón antibacterial Protex', 4.50, 60, 'PROTEX-3U', true, @cat_higiene, NOW(), NOW()),
('Pasta Dental Colgate 90g', 'Pasta dental Colgate', 5.00, 70, 'COLGATE-90', true, @cat_higiene, NOW(), NOW()),
('Shampoo Sedal 400ml', 'Shampoo Sedal', 8.50, 50, 'SEDAL-400', true, @cat_higiene, NOW(), NOW()),

-- ===== LIMPIEZA DEL HOGAR =====
('Detergente Ace 1kg', 'Detergente en polvo Ace', 6.50, 55, 'ACE-1KG', true, @cat_limpieza, NOW(), NOW()),
('Lavavajillas Sapolio 750ml', 'Lavavajillas Sapolio', 4.50, 65, 'SAPOLIO-750', true, @cat_limpieza, NOW(), NOW()),
('Lejía Clorox 1L', 'Lejía Clorox', 3.50, 60, 'CLOROX-1L', true, @cat_limpieza, NOW(), NOW())

ON DUPLICATE KEY UPDATE 
    descripcion = VALUES(descripcion),
    precio = VALUES(precio),
    stock = VALUES(stock),
    categoriaId = VALUES(categoriaId),
    updatedAt = NOW();

-- ============================================================================
-- 4. INSERCIÓN DE CLIENTES DE EJEMPLO
-- ============================================================================

INSERT INTO clientes (nombre, apellido, telefono, email, direccion, activo, createdAt, updatedAt) VALUES
('Juan', 'Pérez', '987654321', 'juan.perez@email.com', 'Av. Arequipa 123, Lima', true, NOW(), NOW()),
('María', 'García', '987654322', 'maria.garcia@email.com', 'Jr. Los Olivos 456, Lima', true, NOW(), NOW()),
('Carlos', 'Rodríguez', '987654323', 'carlos.rodriguez@email.com', 'Av. Javier Prado 789, Lima', true, NOW(), NOW()),
('Ana', 'López', '987654324', 'ana.lopez@email.com', 'Calle Las Flores 321, Lima', true, NOW(), NOW()),
('Luis', 'Martínez', '987654325', 'luis.martinez@email.com', 'Av. Brasil 654, Lima', true, NOW(), NOW()),
('Cliente', 'Frecuente', '987654326', NULL, NULL, true, NOW(), NOW())
ON DUPLICATE KEY UPDATE 
    nombre = VALUES(nombre),
    apellido = VALUES(apellido),
    updatedAt = NOW();

-- ============================================================================
-- 5. CREACIÓN DE ÍNDICES PARA MEJOR RENDIMIENTO
-- Compatible con MySQL 5.7+ (sin IF NOT EXISTS)
-- ============================================================================

-- Función auxiliar para crear índices de forma segura
DELIMITER //

DROP PROCEDURE IF EXISTS sp_create_index_if_not_exists//
CREATE PROCEDURE sp_create_index_if_not_exists(
    IN p_table_name VARCHAR(64),
    IN p_index_name VARCHAR(64),
    IN p_index_columns VARCHAR(255)
)
BEGIN
    DECLARE index_exists INT DEFAULT 0;
    
    SELECT COUNT(*) INTO index_exists
    FROM INFORMATION_SCHEMA.STATISTICS
    WHERE table_schema = DATABASE()
    AND table_name = p_table_name
    AND index_name = p_index_name;
    
    IF index_exists = 0 THEN
        SET @sql = CONCAT('CREATE INDEX ', p_index_name, ' ON ', p_table_name, '(', p_index_columns, ')');
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END//

DELIMITER ;

-- Crear índices en productos
CALL sp_create_index_if_not_exists('productos', 'idx_productos_codigo', 'codigo');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_categoria', 'categoriaId');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_activo', 'activo');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_stock', 'stock');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_nombre', 'nombre');

-- Crear índices en categorías
CALL sp_create_index_if_not_exists('categorias', 'idx_categorias_activa', 'activa');
CALL sp_create_index_if_not_exists('categorias', 'idx_categorias_nombre', 'nombre');

-- Crear índices en clientes
CALL sp_create_index_if_not_exists('clientes', 'idx_clientes_telefono', 'telefono');
CALL sp_create_index_if_not_exists('clientes', 'idx_clientes_email', 'email');
CALL sp_create_index_if_not_exists('clientes', 'idx_clientes_activo', 'activo');

-- Limpiar procedimiento temporal
DROP PROCEDURE IF EXISTS sp_create_index_if_not_exists;

-- ============================================================================
-- 6. INSERCIÓN DE MOVIMIENTOS INICIALES DE INVENTARIO (KARDEX)
-- ============================================================================

-- Obtener algunos productos para crear movimientos iniciales
SET @prod_coca_500 = (SELECT id FROM productos WHERE codigo = 'COCA-500' LIMIT 1);
SET @prod_inca_500 = (SELECT id FROM productos WHERE codigo = 'INCA-500' LIMIT 1);
SET @prod_lays_40 = (SELECT id FROM productos WHERE codigo = 'LAYS-40' LIMIT 1);
SET @prod_gloria_1l = (SELECT id FROM productos WHERE codigo = 'GLORIA-1L' LIMIT 1);
SET @prod_arroz_1kg = (SELECT id FROM productos WHERE codigo = 'ARROZ-EXTRA-1KG' LIMIT 1);

-- Insertar movimientos iniciales de entrada
INSERT INTO movimientos_inventario (productoId, tipo, cantidad, stockAnterior, stockNuevo, precioUnitario, motivo, referencia, fecha) VALUES
(@prod_coca_500, 'ENTRADA', 120, 0, 120, 3.50, 'Compra inicial de inventario', 'COMPRA-INICIAL-001', DATE_SUB(NOW(), INTERVAL 30 DAY)),
(@prod_inca_500, 'ENTRADA', 110, 0, 110, 3.50, 'Compra inicial de inventario', 'COMPRA-INICIAL-001', DATE_SUB(NOW(), INTERVAL 30 DAY)),
(@prod_lays_40, 'ENTRADA', 200, 0, 200, 1.50, 'Compra inicial de inventario', 'COMPRA-INICIAL-001', DATE_SUB(NOW(), INTERVAL 30 DAY)),
(@prod_gloria_1l, 'ENTRADA', 80, 0, 80, 4.80, 'Compra inicial de inventario', 'COMPRA-INICIAL-001', DATE_SUB(NOW(), INTERVAL 30 DAY)),
(@prod_arroz_1kg, 'ENTRADA', 100, 0, 100, 4.20, 'Compra inicial de inventario', 'COMPRA-INICIAL-001', DATE_SUB(NOW(), INTERVAL 30 DAY))
ON DUPLICATE KEY UPDATE fecha = VALUES(fecha);

-- ============================================================================
-- 7. VERIFICACIÓN Y REPORTES
-- ============================================================================

-- Reporte de productos insertados
SELECT 
    'RESUMEN DE PRODUCTOS' AS reporte,
    COUNT(*) AS total_productos,
    SUM(stock) AS total_stock,
    SUM(stock * precio) AS valor_total_inventario,
    COUNT(DISTINCT categoriaId) AS total_categorias
FROM productos
WHERE activo = true;

-- Productos por categoría
SELECT 
    c.nombre AS categoria,
    COUNT(p.id) AS cantidad_productos,
    SUM(p.stock) AS stock_total,
    ROUND(SUM(p.stock * p.precio), 2) AS valor_total
FROM categorias c
LEFT JOIN productos p ON c.id = p.categoriaId AND p.activo = true
GROUP BY c.id, c.nombre
ORDER BY valor_total DESC;

-- Top 10 productos más valiosos
SELECT 
    p.codigo,
    p.nombre,
    c.nombre AS categoria,
    p.precio,
    p.stock,
    ROUND(p.stock * p.precio, 2) AS valor_total
FROM productos p
LEFT JOIN categorias c ON p.categoriaId = c.id
WHERE p.activo = true
ORDER BY valor_total DESC
LIMIT 10;

-- Productos con stock bajo (menos de 50 unidades)
SELECT 
    p.codigo,
    p.nombre,
    c.nombre AS categoria,
    p.stock,
    p.precio
FROM productos p
LEFT JOIN categorias c ON p.categoriaId = c.id
WHERE p.activo = true AND p.stock < 50
ORDER BY p.stock ASC;

-- ============================================================================
-- FINALIZACIÓN DE TRANSACCIÓN
-- ============================================================================

COMMIT;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- MENSAJE FINAL
-- ============================================================================

SELECT 
    '✓ Script ejecutado exitosamente' AS estado,
    NOW() AS fecha_ejecucion,
    'Base de datos cargada con productos peruanos' AS mensaje;
