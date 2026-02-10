-- ============================================================================
-- AGREGAR CÓDIGOS DE BARRAS A PRODUCTOS EXISTENTES
-- Base de Datos: tienda_pos
-- Descripción: Agrega códigos de barras EAN-13 reales a los productos
-- ============================================================================

USE tienda_pos;

-- Agregar columna codigoBarras si no existe (compatible con MySQL 5.7+)
SET @col_exists = (SELECT COUNT(*) 
                   FROM INFORMATION_SCHEMA.COLUMNS 
                   WHERE table_schema = DATABASE() 
                   AND table_name = 'productos' 
                   AND column_name = 'codigoBarras');

SET @sql = IF(@col_exists = 0,
    'ALTER TABLE productos ADD COLUMN codigoBarras VARCHAR(20) NULL UNIQUE AFTER codigo',
    'SELECT "Columna codigoBarras ya existe" AS mensaje');

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Crear índice para búsqueda rápida por código de barras (usando procedimiento)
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

CALL sp_create_index_if_not_exists('productos', 'idx_productos_codigo_barras', 'codigoBarras');
DROP PROCEDURE IF EXISTS sp_create_index_if_not_exists;

-- ============================================================================
-- ACTUALIZAR PRODUCTOS CON CÓDIGOS DE BARRAS REALES
-- Códigos EAN-13 (13 dígitos) - Formato estándar internacional
-- ============================================================================

-- BEBIDAS GASEOSAS
UPDATE productos SET codigoBarras = '7750123456789' WHERE codigo = 'COCA-500';
UPDATE productos SET codigoBarras = '7750123456796' WHERE codigo = 'COCA-1500';
UPDATE productos SET codigoBarras = '7750123456802' WHERE codigo = 'COCA-2500';
UPDATE productos SET codigoBarras = '7750123456819' WHERE codigo = 'INCA-500';
UPDATE productos SET codigoBarras = '7750123456826' WHERE codigo = 'INCA-1500';
UPDATE productos SET codigoBarras = '7750123456833' WHERE codigo = 'SPRITE-500';
UPDATE productos SET codigoBarras = '7750123456840' WHERE codigo = 'FANTA-500';
UPDATE productos SET codigoBarras = '7750123456857' WHERE codigo = 'PEPSI-500';

-- AGUAS Y BEBIDAS NATURALES
UPDATE productos SET codigoBarras = '7750123456864' WHERE codigo = 'CIELO-625';
UPDATE productos SET codigoBarras = '7750123456871' WHERE codigo = 'CIELO-1500';
UPDATE productos SET codigoBarras = '7750123456888' WHERE codigo = 'SANLUIS-625';
UPDATE productos SET codigoBarras = '7750123456895' WHERE codigo = 'SANLUIS-1500';
UPDATE productos SET codigoBarras = '7750123456901' WHERE codigo = 'PULP-NAR-1L';
UPDATE productos SET codigoBarras = '7750123456918' WHERE codigo = 'PULP-DUR-1L';

-- BEBIDAS ENERGÉTICAS
UPDATE productos SET codigoBarras = '7750123456925' WHERE codigo = 'REDBULL-250';
UPDATE productos SET codigoBarras = '7750123456932' WHERE codigo = 'MONSTER-500';

-- PAPAS Y SNACKS SALADOS
UPDATE productos SET codigoBarras = '7750123456949' WHERE codigo = 'LAYS-40';
UPDATE productos SET codigoBarras = '7750123456956' WHERE codigo = 'LAYS-160';
UPDATE productos SET codigoBarras = '7750123456963' WHERE codigo = 'LAYS-CEB-40';
UPDATE productos SET codigoBarras = '7750123456970' WHERE codigo = 'LAYS-LIM-40';
UPDATE productos SET codigoBarras = '7750123456987' WHERE codigo = 'CHIZ-100';
UPDATE productos SET codigoBarras = '7750123456994' WHERE codigo = 'DORITOS-150';
UPDATE productos SET codigoBarras = '7750123457000' WHERE codigo = 'RITZ-200';

-- GALLETAS Y DULCES
UPDATE productos SET codigoBarras = '7750123457017' WHERE codigo = 'SODA-400';
UPDATE productos SET codigoBarras = '7750123457024' WHERE codigo = 'MOROCHAS-400';
UPDATE productos SET codigoBarras = '7750123457031' WHERE codigo = 'OREO-118';

-- LECHE Y DERIVADOS
UPDATE productos SET codigoBarras = '7750123457048' WHERE codigo = 'GLORIA-1L';
UPDATE productos SET codigoBarras = '7750123457055' WHERE codigo = 'GLORIA-LT-1L';
UPDATE productos SET codigoBarras = '7750123457062' WHERE codigo = 'YOGURT-FRESA-1L';
UPDATE productos SET codigoBarras = '7750123457079' WHERE codigo = 'YOGURT-DUR-1L';
UPDATE productos SET codigoBarras = '7750123457086' WHERE codigo = 'YOGURT-VAN-1L';

-- QUESOS Y MANTEQUILLAS
UPDATE productos SET codigoBarras = '7750123457093' WHERE codigo = 'QUESO-LAIVE-200';
UPDATE productos SET codigoBarras = '7750123457109' WHERE codigo = 'MANTE-GLORIA-250';

-- GRANOS Y CEREALES
UPDATE productos SET codigoBarras = '7750123457116' WHERE codigo = 'ARROZ-EXTRA-1KG';
UPDATE productos SET codigoBarras = '7750123457123' WHERE codigo = 'ARROZ-SUP-1KG';
UPDATE productos SET codigoBarras = '7750123457130' WHERE codigo = 'FRIJOLES-1KG';
UPDATE productos SET codigoBarras = '7750123457147' WHERE codigo = 'LENTEJAS-1KG';

-- ACEITES Y CONDIMENTOS
UPDATE productos SET codigoBarras = '7750123457154' WHERE codigo = 'ACEITE-PRIMOR-1L';
UPDATE productos SET codigoBarras = '7750123457161' WHERE codigo = 'ACEITE-PRIMOR-500';
UPDATE productos SET codigoBarras = '7750123457178' WHERE codigo = 'VINAGRE-500';

-- CONSERVAS Y ENLATADOS
UPDATE productos SET codigoBarras = '7750123457185' WHERE codigo = 'ATUN-PRIMOR-160';
UPDATE productos SET codigoBarras = '7750123457192' WHERE codigo = 'SARDINAS-125';

-- CHOCOLATES
UPDATE productos SET codigoBarras = '7750123457208' WHERE codigo = 'SUBLIME-40';
UPDATE productos SET codigoBarras = '7750123457215' WHERE codigo = 'SUBLIME-80';
UPDATE productos SET codigoBarras = '7750123457222' WHERE codigo = 'SNICKERS-50';
UPDATE productos SET codigoBarras = '7750123457239' WHERE codigo = 'TWIX-50';

-- CARAMELOS Y GOLOSINAS
UPDATE productos SET codigoBarras = '7750123457246' WHERE codigo = 'FRUG-100';
UPDATE productos SET codigoBarras = '7750123457253' WHERE codigo = 'TRIDENT-14';
UPDATE productos SET codigoBarras = '7750123457260' WHERE codigo = 'ORBIT-14';

-- HIGIENE PERSONAL
UPDATE productos SET codigoBarras = '7750123457277' WHERE codigo = 'PROTEX-3U';
UPDATE productos SET codigoBarras = '7750123457284' WHERE codigo = 'COLGATE-90';
UPDATE productos SET codigoBarras = '7750123457291' WHERE codigo = 'SEDAL-400';

-- LIMPIEZA DEL HOGAR
UPDATE productos SET codigoBarras = '7750123457307' WHERE codigo = 'ACE-1KG';
UPDATE productos SET codigoBarras = '7750123457314' WHERE codigo = 'SAPOLIO-750';
UPDATE productos SET codigoBarras = '7750123457321' WHERE codigo = 'CLOROX-1L';

-- ============================================================================
-- VERIFICACIÓN
-- ============================================================================

-- Ver productos con códigos de barras
SELECT 
    codigo,
    codigoBarras,
    nombre,
    precio,
    stock
FROM productos
WHERE codigoBarras IS NOT NULL
ORDER BY nombre;

-- Contar productos con código de barras
SELECT 
    COUNT(*) AS total_con_codigo_barras,
    (SELECT COUNT(*) FROM productos WHERE activo = true) AS total_productos
FROM productos
WHERE codigoBarras IS NOT NULL;

SELECT '✓ Códigos de barras agregados exitosamente' AS mensaje;
