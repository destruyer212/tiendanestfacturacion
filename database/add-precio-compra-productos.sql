-- ============================================================================
-- MIGRACIÓN: Agregar campo precioCompra a productos
-- Base de Datos: tienda_pos
-- Descripción: Agrega el último precio de compra (costo) al catálogo de productos
-- ============================================================================

USE tienda_pos;

-- ============================================================================
-- AGREGAR CAMPO A: productos
-- ============================================================================

ALTER TABLE productos
ADD COLUMN precioCompra DECIMAL(10,2) NULL AFTER precio;

-- ============================================================================
-- COMENTARIOS
-- ============================================================================
-- - Este campo se usa para guardar el último precio al que se compró el producto.
-- - Es NULL por defecto para no romper productos existentes.
-- - El backend actualiza este campo automáticamente cuando se recibe una orden de compra.
-- ============================================================================

