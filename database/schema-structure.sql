-- ============================================================================
-- ESTRUCTURA DE BASE DE DATOS - SISTEMA POS TIENDA PERUANA
-- Base de Datos: tienda_pos
-- Versión: 2.0
-- Descripción: Estructura profesional con índices y constraints
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- ÍNDICES Y OPTIMIZACIONES
-- ============================================================================

-- Índices para mejorar rendimiento en consultas frecuentes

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

-- Productos
CALL sp_create_index_if_not_exists('productos', 'idx_productos_codigo', 'codigo');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_categoria', 'categoriaId');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_activo', 'activo');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_stock', 'stock');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_nombre', 'nombre');
CALL sp_create_index_if_not_exists('productos', 'idx_productos_precio', 'precio');

-- Categorías
CALL sp_create_index_if_not_exists('categorias', 'idx_categorias_activa', 'activa');
CALL sp_create_index_if_not_exists('categorias', 'idx_categorias_nombre', 'nombre');

-- Clientes
CALL sp_create_index_if_not_exists('clientes', 'idx_clientes_telefono', 'telefono');
CALL sp_create_index_if_not_exists('clientes', 'idx_clientes_email', 'email');
CALL sp_create_index_if_not_exists('clientes', 'idx_clientes_activo', 'activo');
CALL sp_create_index_if_not_exists('clientes', 'idx_clientes_nombre', 'nombre');

-- Ventas
CALL sp_create_index_if_not_exists('ventas', 'idx_ventas_numero_factura', 'numeroFactura');
CALL sp_create_index_if_not_exists('ventas', 'idx_ventas_cliente', 'clienteId');
CALL sp_create_index_if_not_exists('ventas', 'idx_ventas_fecha', 'createdAt');
CALL sp_create_index_if_not_exists('ventas', 'idx_ventas_metodo_pago', 'metodoPago');

-- Detalle Venta
CALL sp_create_index_if_not_exists('detalle_venta', 'idx_detalle_venta_venta', 'ventaId');
CALL sp_create_index_if_not_exists('detalle_venta', 'idx_detalle_venta_producto', 'productoId');

-- Movimientos Inventario (Kardex)
CALL sp_create_index_if_not_exists('movimientos_inventario', 'idx_movimientos_producto', 'productoId');
CALL sp_create_index_if_not_exists('movimientos_inventario', 'idx_movimientos_fecha', 'fecha');
CALL sp_create_index_if_not_exists('movimientos_inventario', 'idx_movimientos_tipo', 'tipo');
CALL sp_create_index_if_not_exists('movimientos_inventario', 'idx_movimientos_referencia', 'referencia');

-- Limpiar procedimiento temporal
DROP PROCEDURE IF EXISTS sp_create_index_if_not_exists;

-- ============================================================================
-- VISTAS ÚTILES PARA REPORTES
-- ============================================================================

-- Vista: Inventario Completo
CREATE OR REPLACE VIEW vw_inventario_completo AS
SELECT 
    p.id,
    p.codigo,
    p.nombre,
    p.descripcion,
    p.precio,
    p.stock,
    p.activo,
    c.id AS categoria_id,
    c.nombre AS categoria_nombre,
    c.descripcion AS categoria_descripcion,
    (p.stock * p.precio) AS valor_total,
    CASE 
        WHEN p.stock = 0 THEN 'SIN_STOCK'
        WHEN p.stock < 10 THEN 'BAJO_STOCK'
        WHEN p.stock >= 10 AND p.stock < 50 THEN 'STOCK_NORMAL'
        ELSE 'STOCK_ALTO'
    END AS estado_stock,
    p.createdAt,
    p.updatedAt
FROM productos p
LEFT JOIN categorias c ON p.categoriaId = c.id
WHERE p.activo = true;

-- Vista: Resumen de Ventas por Producto
CREATE OR REPLACE VIEW vw_ventas_por_producto AS
SELECT 
    p.id AS producto_id,
    p.codigo,
    p.nombre AS producto_nombre,
    c.nombre AS categoria,
    SUM(dv.cantidad) AS total_vendido,
    SUM(dv.subtotal) AS total_ingresos,
    AVG(dv.precioUnitario) AS precio_promedio,
    COUNT(DISTINCT dv.ventaId) AS numero_ventas
FROM productos p
LEFT JOIN detalle_venta dv ON p.id = dv.productoId
LEFT JOIN categorias c ON p.categoriaId = c.id
WHERE p.activo = true
GROUP BY p.id, p.codigo, p.nombre, c.nombre;

-- Vista: Kardex Resumido por Producto
CREATE OR REPLACE VIEW vw_kardex_resumen AS
SELECT 
    p.id AS producto_id,
    p.codigo,
    p.nombre AS producto_nombre,
    mi.tipo,
    SUM(CASE WHEN mi.tipo = 'ENTRADA' THEN mi.cantidad ELSE 0 END) AS total_entradas,
    SUM(CASE WHEN mi.tipo = 'SALIDA' THEN mi.cantidad ELSE 0 END) AS total_salidas,
    SUM(CASE WHEN mi.tipo = 'AJUSTE' THEN 1 ELSE 0 END) AS total_ajustes,
    COUNT(mi.id) AS total_movimientos,
    MIN(mi.fecha) AS primer_movimiento,
    MAX(mi.fecha) AS ultimo_movimiento
FROM productos p
LEFT JOIN movimientos_inventario mi ON p.id = mi.productoId
WHERE p.activo = true
GROUP BY p.id, p.codigo, p.nombre, mi.tipo;

-- Vista: Clientes con Resumen de Compras
CREATE OR REPLACE VIEW vw_clientes_resumen AS
SELECT 
    c.id,
    CONCAT(c.nombre, ' ', IFNULL(c.apellido, '')) AS nombre_completo,
    c.telefono,
    c.email,
    COUNT(v.id) AS total_ventas,
    SUM(v.total) AS total_compras,
    AVG(v.total) AS promedio_compra,
    MAX(v.createdAt) AS ultima_compra
FROM clientes c
LEFT JOIN ventas v ON c.id = v.clienteId
WHERE c.activo = true
GROUP BY c.id, c.nombre, c.apellido, c.telefono, c.email;

-- ============================================================================
-- PROCEDIMIENTOS ALMACENADOS ÚTILES
-- ============================================================================

DELIMITER //

-- Procedimiento: Obtener estadísticas de inventario
CREATE PROCEDURE IF NOT EXISTS sp_estadisticas_inventario()
BEGIN
    SELECT 
        COUNT(*) AS total_productos,
        SUM(stock) AS total_stock,
        SUM(stock * precio) AS valor_total_inventario,
        AVG(precio) AS precio_promedio,
        COUNT(CASE WHEN stock = 0 THEN 1 END) AS productos_sin_stock,
        COUNT(CASE WHEN stock < 10 THEN 1 END) AS productos_bajo_stock,
        COUNT(CASE WHEN stock >= 50 THEN 1 END) AS productos_stock_alto
    FROM productos
    WHERE activo = true;
END //

-- Procedimiento: Obtener productos por rango de stock
CREATE PROCEDURE IF NOT EXISTS sp_productos_por_stock(
    IN p_min_stock INT,
    IN p_max_stock INT
)
BEGIN
    SELECT 
        p.codigo,
        p.nombre,
        c.nombre AS categoria,
        p.stock,
        p.precio,
        (p.stock * p.precio) AS valor_total
    FROM productos p
    LEFT JOIN categorias c ON p.categoriaId = c.id
    WHERE p.activo = true 
    AND p.stock BETWEEN p_min_stock AND p_max_stock
    ORDER BY p.stock ASC;
END //

-- Procedimiento: Obtener movimientos de kardex por rango de fechas
CREATE PROCEDURE IF NOT EXISTS sp_kardex_por_fechas(
    IN p_fecha_inicio DATE,
    IN p_fecha_fin DATE
)
BEGIN
    SELECT 
        mi.id,
        p.codigo,
        p.nombre AS producto,
        mi.tipo,
        mi.cantidad,
        mi.stockAnterior,
        mi.stockNuevo,
        mi.precioUnitario,
        mi.motivo,
        mi.referencia,
        mi.fecha
    FROM movimientos_inventario mi
    INNER JOIN productos p ON mi.productoId = p.id
    WHERE DATE(mi.fecha) BETWEEN p_fecha_inicio AND p_fecha_fin
    ORDER BY mi.fecha DESC;
END //

DELIMITER ;

-- ============================================================================
-- TRIGGERS PARA AUDITORÍA Y VALIDACIÓN
-- ============================================================================

DELIMITER //

-- Trigger: Actualizar fecha de modificación en productos
CREATE TRIGGER IF NOT EXISTS trg_productos_update
BEFORE UPDATE ON productos
FOR EACH ROW
BEGIN
    SET NEW.updatedAt = NOW();
END //

-- Trigger: Validar stock no negativo
CREATE TRIGGER IF NOT EXISTS trg_productos_stock_validation
BEFORE UPDATE ON productos
FOR EACH ROW
BEGIN
    IF NEW.stock < 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'El stock no puede ser negativo';
    END IF;
END //

-- Trigger: Validar precio positivo
CREATE TRIGGER IF NOT EXISTS trg_productos_precio_validation
BEFORE INSERT ON productos
FOR EACH ROW
BEGIN
    IF NEW.precio <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'El precio debe ser mayor a cero';
    END IF;
END //

DELIMITER ;

-- ============================================================================
-- FINALIZACIÓN
-- ============================================================================

SELECT 'Estructura de base de datos optimizada exitosamente' AS mensaje;
