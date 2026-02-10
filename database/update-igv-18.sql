-- ============================================================================
-- ACTUALIZAR IGV DE 16% A 18%
-- Base de Datos: tienda_pos
-- Descripción: Actualiza el porcentaje de IGV de 16% a 18% en la configuración
-- ============================================================================

USE tienda_pos3;

-- Actualizar el IGV a 18% si existe
UPDATE configuracion_impuestos 
SET porcentaje = 18.00 
WHERE codigo = 'IGV' AND porcentaje = 16.00;

-- Si no existe, insertarlo con 18%
INSERT INTO configuracion_impuestos (nombre, codigo, porcentaje, activo, descripcion, aplicaPorDefecto)
SELECT 'IGV', 'IGV', 18.00, TRUE, 'Impuesto General a las Ventas', TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM configuracion_impuestos WHERE codigo = 'IGV'
);

-- Verificar el cambio
SELECT id, nombre, codigo, porcentaje, activo, aplicaPorDefecto 
FROM configuracion_impuestos 
WHERE codigo = 'IGV';
