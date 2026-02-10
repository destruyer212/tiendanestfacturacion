-- ============================================================================
-- AGREGAR CAMPO nombreNormalizado A CATEGORIAS
-- Base de Datos: tienda_pos
-- ============================================================================

USE tienda_pos;

-- Verificar si la columna ya existe antes de agregarla
SET @col_exists = (
    SELECT COUNT(*) 
    FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'categorias'
      AND COLUMN_NAME = 'nombreNormalizado'
);

-- Agregar columna solo si no existe
SET @sql = IF(@col_exists = 0,
    'ALTER TABLE categorias ADD COLUMN nombreNormalizado VARCHAR(100) NULL AFTER nombre',
    'SELECT "La columna nombreNormalizado ya existe" AS mensaje'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Normalizar nombres existentes (eliminar tildes y convertir a mayúsculas)
UPDATE categorias
SET nombreNormalizado = UPPER(
    REPLACE(
        REPLACE(
            REPLACE(
                REPLACE(
                    REPLACE(
                        REPLACE(
                            REPLACE(
                                REPLACE(
                                    REPLACE(
                                        REPLACE(
                                            REPLACE(
                                                REPLACE(
                                                    REPLACE(
                                                        REPLACE(
                                                            REPLACE(
                                                                REPLACE(
                                                                    REPLACE(
                                                                        REPLACE(
                                                                            REPLACE(
                                                                                REPLACE(
                                                                                    TRIM(nombre),
                                                                                    'á', 'A'
                                                                                ),
                                                                                'é', 'E'
                                                                            ),
                                                                            'í', 'I'
                                                                        ),
                                                                        'ó', 'O'
                                                                    ),
                                                                    'ú', 'U'
                                                                ),
                                                                'ñ', 'N'
                                                            ),
                                                            'Á', 'A'
                                                        ),
                                                        'É', 'E'
                                                    ),
                                                    'Í', 'I'
                                                ),
                                                'Ó', 'O'
                                            ),
                                            'Ú', 'U'
                                        ),
                                        'Ñ', 'N'
                                    ),
                                    '  ', ' '
                                ),
                                '  ', ' '
                            ),
                            '  ', ' '
                        ),
                        '  ', ' '
                    ),
                    '  ', ' '
                ),
                '  ', ' '
            ),
            '  ', ' '
        ),
        '  ', ' '
    )
)
WHERE nombreNormalizado IS NULL OR nombreNormalizado = '';

-- Eliminar duplicados (mantener el más antiguo)
DELETE c1 FROM categorias c1
INNER JOIN categorias c2
WHERE c1.id > c2.id
AND c1.nombreNormalizado = c2.nombreNormalizado
AND c1.nombreNormalizado IS NOT NULL
AND c1.nombreNormalizado != '';

-- Verificar si el índice ya existe antes de agregarlo
SET @idx_exists = (
    SELECT COUNT(*) 
    FROM information_schema.STATISTICS 
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'categorias'
      AND INDEX_NAME = 'idx_categorias_nombre_normalizado'
);

-- Agregar índice único solo si no existe
SET @sql = IF(@idx_exists = 0,
    'ALTER TABLE categorias ADD UNIQUE INDEX idx_categorias_nombre_normalizado (nombreNormalizado)',
    'SELECT "El índice ya existe" AS mensaje'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Asegurar que todos los registros tengan nombreNormalizado
UPDATE categorias 
SET nombreNormalizado = UPPER(TRIM(nombre)) 
WHERE nombreNormalizado IS NULL OR nombreNormalizado = '';

-- Hacer NOT NULL (solo si la columna aún permite NULL)
SET @sql = IF(@col_exists = 0 OR @col_exists IS NULL,
    'ALTER TABLE categorias MODIFY COLUMN nombreNormalizado VARCHAR(100) NOT NULL',
    'SELECT "La columna ya es NOT NULL o no existe" AS mensaje'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
